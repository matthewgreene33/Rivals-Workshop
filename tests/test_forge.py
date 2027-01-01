import csv
import io
import json
import os
from pathlib import Path
import re
import struct
import zlib
import sys
import tempfile
import unittest
from contextlib import redirect_stdout

ROOT=Path(__file__).resolve().parents[1]
SKILL=Path(os.environ.get("ROA_TEST_PATH", ROOT/".claude/skills/build-roa-fighter"))
sys.path.insert(0,str(SKILL/"scripts"))
import forge as f

class ToolTests(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.base=Path(t.name)
        self.p=self.base/"project"
        self.o=self.base/"out"
        self.d=f.plan("Untitled","exact words")
        capture=redirect_stdout(io.StringIO())
        capture.__enter__()
        self.addCleanup(capture.__exit__,None,None,None)

    def render(self):
        f.create(self.p,self.d)
        f.build(self.p,self.o)

    def simple(self,slot='jab'):
        m=self.d["moves"][slot]
        m.update(mode="simple",action="test",timing=[4,2,8],poses=[2,1,3],damage=0 if slot=='taunt' else 3,
                 box=[20,-32,18,22],base=4,growth=.55,angle=60,pause=5,landing=8 if slot in f.AIR else 0,
                 velocity=[0,-11] if slot=='uspecial' else [0,0])
        return m

    def test_blank(self):
        self.render()
        self.assertEqual(self.d,f.read_plan(self.p))
        self.assertTrue(all(v is None for v in self.d['stats'].values()))
        self.assertEqual(len(self.d["moves"]),18)
        self.assertFalse(list(self.o.rglob('*.gml')))
        self.assertIn('exact words',(self.p/'progress.md').read_text())

    def test_approved_only(self):
        self.simple()
        self.d['moves']['fair']['mode']='custom'
        self.d['moves']['nspecial']['mode']='inherit'
        self.d['stats']['dash_speed']=6.4
        self.render()
        self.assertEqual([p.name for p in (self.o/'attacks').iterdir()],['jab.gml'])
        self.assertEqual((self.o/'movement.gml').read_text().count('='),1)
        jab=(self.o/'attacks/jab.gml').read_text()
        for part in ['3, AG_WINDOW_ANIM_FRAME_START, 3','HG_LIFETIME, 2','HG_WINDOW_CREATION_FRAME, 0','HG_DAMAGE, 3']:
            self.assertIn(part,jab)
        self.assertIn("jab_hurt_strip6.png",(self.o/'art.csv').read_text())
        with (self.o/'frames.csv').open() as handle:
            rows=list(csv.reader(handle))
        self.assertTrue(all(len(row)==12 for row in rows))
        self.assertEqual(rows[1][5],"14")

    def test_all_slots(self):
        for slot in f.SLOTS:
            self.simple(slot)
        self.render()
        self.assertEqual(len(list((self.o/'attacks').glob('*.gml'))),18)
        def g(k):
            return (self.o/'attacks'/(k+'.gml')).read_text()
        self.assertIn('AT_TAUNT, 0', g('taunt'))
        self.assertNotIn('set_hitbox_value',g('taunt'))
        self.assertIn('AG_STRONG_CHARGE_WINDOW',g('fstrong'))
        self.assertIn('AG_LANDING_LAG, 8',g('fair'))
        self.assertIn('AG_WINDOW_VSPEED, -11',g('uspecial'))
        self.assertIn('AG_HURTBOX_AIR_SPRITE',g('nspecial'))

    def test_preserve(self):
        self.render()
        with self.assertRaises(ValueError):
            f.build(self.p,self.o)
        with self.assertRaises(ValueError):
            f.create(self.p,self.d)

    def test_invalid(self):
        for key,v in [('box',[0,0,-2,1]),('timing',[0,2,8]),('poses',[1,3,1]),('growth',float('nan')),('damage','code'),('action','')]:
            self.simple()[key]=v
            with self.assertRaises(ValueError):
                f.validate(self.d)

    def test_header_checks(self):
        def header(w,h):
            def chunk(tag,data):
                return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data))
            return (bytes.fromhex('89504e470d0a1a0a')+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+
                    chunk(b'IDAT',zlib.compress(bytes((4*w+1)*h)))+chunk(b'IEND',b''))
        f.write(self.p/'config.ini','[general]\ntype="0"\nname="Test"\nurl="123"')
        f.write(self.p/'scripts/init.gml','// test')
        (self.p/'sprites').mkdir()
        strip=self.p/'sprites/jab_strip3.png'
        strip.write_bytes(header(96,20))
        self.assertEqual(f.check(self.p),0)
        strip.write_bytes(header(96,20)[:-1])
        self.assertEqual(f.check(self.p),1)
        strip.write_bytes(header(97,20))
        (self.p/'scripts/init.gml').write_text(' ')
        (self.p/'hud.png').write_bytes(header(30,30))
        self.assertEqual(f.check(self.p),3)
        (self.p/'config.ini').write_text('[general]\ntype="1"')
        with self.assertRaises(ValueError):
            f.check(self.p)

    def test_sources(self):
        text=(SKILL/'references/sources.md').read_text()
        self.assertEqual(len(re.findall(r'^\| \d\.\d+ \|',text,re.M)),27)
        self.assertIn('set_hud_element/',text)
        for resource in re.findall(r'\]\(((?:references|assets)/[^)]+)\)',(SKILL/'SKILL.md').read_text()):
            self.assertTrue((SKILL/resource).is_file())
