import csv, json, subprocess, tempfile, unittest, sys, os
from pathlib import Path
from copy import deepcopy
from contextlib import redirect_stdout
from io import StringIO
root=Path(__file__).resolve().parents[1]
skill=Path(os.environ.get('ROA_TEST_PATH',root/'.claude/skills/build-roa-fighter'))
sys.path.insert(0,str(skill/'scripts'))
import forge, workshop, frames

def example():
    d=forge.plan('Fixture','Test only')
    box=dict(HG_HITBOX_TYPE=1,HG_WINDOW=2,HG_WINDOW_CREATION_FRAME=0,HG_LIFETIME=2,
        HG_HITBOX_X=12,HG_HITBOX_Y=-30,HG_WIDTH=12,HG_HEIGHT=9,HG_SHAPE=2,HG_PRIORITY=1,
        HG_HITBOX_GROUP=1,HG_DAMAGE=1,HG_ANGLE=70,HG_BASE_KNOCKBACK=4,HG_KNOCKBACK_SCALING=.4)
    d['moves']['jab'].update(mode='grid',action='timing fixture',grid=dict(
        attack=dict(AG_CATEGORY=0,AG_SPRITE={'sprite':'jab'},AG_HURTBOX_SPRITE={'sprite':'jab_hurt'}),
        windows=[dict(AG_WINDOW_LENGTH=n,AG_WINDOW_ANIM_FRAME_START=i,AG_WINDOW_ANIM_FRAMES=1)
                 for i,n in enumerate([13,2,2,20])],
        boxes=[box,dict(box,HG_WINDOW=3,HG_HITBOX_GROUP=2),dict(box,HG_HITBOX_TYPE=2,HG_HITBOX_GROUP=-1,
          HG_PROJECTILE_SPRITE={'sprite':'fixture'},HG_PROJECTILE_HSPEED=4,HG_LIFETIME=40)]))
    return d

class Workshop(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.p=Path(tmp.name)
        stream=redirect_stdout(StringIO())
        stream.__enter__()
        self.addCleanup(stream.__exit__,None,None,None)
    def item(self,kind,**kw):
        return workshop.compile_item(dict(deepcopy(workshop.MAPS[kind]),name='x',idea='test',kind=kind,**kw),forge.SLOTS)[0]
    def test_coverage(self):
        self.assertEqual(len(frames.CAST),18)
        for d in frames.CAST.values():self.assertTrue(set(forge.SLOTS[:-1])<=d['moves'].keys())
        self.assertEqual(sum(len(v) for d in frames.CAST.values() for v in d['moves'].values()),380)
        self.assertEqual(sum(len(v['parts']) for d in frames.CAST.values() for rows in d['moves'].values() for v in rows),778)
    def test_hybrid(self):
        a=frames.reference('Raster','forward smash')
        b=frames.reference('Edelus','neutral B')
        self.assertEqual(a['archive_variants'][0]['parts'][0]['startup'],13)
        self.assertEqual(b['archive_variants'][0]['parts'][0]['endlag'],20)
        a['archive_variants'].clear()
        self.assertTrue(frames.reference('Wrastor','Fstrong')['archive_variants'])
        with self.assertRaises(ValueError):frames.move('guess')
    def test_comparisons(self):
        r=frames.summary('forward tilt')
        self.assertEqual((r['coverage'],sum(r['rows'].values()),r['median'],r['maximum']),(18,138,7.5,['Hodan']))
        self.assertEqual(frames.summary('ftilt',archive=True)['rows']['Hodan'],17)
        self.assertIn('Olympia',frames.summary('dstrong')['excluded'])
        for m in forge.SLOTS:
            for field in frames.METRICS:
                r=frames.summary(m,field)
                self.assertEqual(len(r['excluded'])+r['coverage'],18)
    def test_grid(self):
        forge.create(self.p/'src',example())
        forge.build(self.p/'src',self.p/'build')
        text=(self.p/'build/attacks/jab.gml').read_text()
        self.assertIn('set_num_hitboxes(AT_JAB, 3)',text)
        self.assertIn('HG_PROJECTILE_SPRITE, sprite_get("fixture")',text)
        with (self.p/'build/timeline.csv').open() as f:rows=list(csv.DictReader(f))
        self.assertEqual([(r['first_game_frame'],r['last_game_frame_inclusive']) for r in rows[-3:]],[('14','15'),('16','17'),('14','53')])
    def test_guards(self):
        for k,v in [('HG_WINDOW',5),('HG_LIFETIME',3),('HG_WINDOW_CREATION_FRAME',2),('HG_HITBOX_X',{'sprite':'jab'}),('HG_UNKNOWN',0),('HG_PRIORITY',0)]:
            d=example()
            d['moves']['jab']['grid']['boxes'][0][k]=v
            with self.assertRaises(ValueError):forge.validate(d)
    def test_projects(self):
        for k in workshop.MAPS:
            p=self.p/k
            workshop.new_item(p,k,'item','literal',forge.write,forge.table,forge.fresh)
            forge.build(p,self.p/(k+'-test'))
            self.assertEqual(json.loads((self.p/(k+'-test')/'snapshot.json').read_text())['idea'],'literal')
            self.assertFalse(list(p.rglob('*.gml')))
    def test_modes(self):
        finish=dict(article=3,event='first_contact',layout='aether')
        with self.assertRaises(ValueError):self.item('mode',host='buddy',finish=finish)
        with self.assertRaises(ValueError):self.item('stage',format='standard',rules={'time':0})
        self.assertIn('stocks="0"',self.item('stage',format='advanced',layers=['a_ground.png'],rules={'stocks':0})['stage-settings.txt'])
        self.assertIn('is_aether_stage()',self.item('mode',host='stage',finish=finish)['merge/article3_update.gml'])
    def test_skin(self):
        change=dict(slot='jab',field='HG_DAMAGE',index=1,value=4)
        with self.assertRaises(ValueError):self.item('skin',advanced=False,character='test',changes=[change])
        self.assertIn('HG_DAMAGE',self.item('skin',advanced=True,character='test',changes=[change])['merge/attacks/jab.gml'])
        change.update(field='HG_HIT_SFX',value={'sound':'test'})
        self.assertIn('sound_get("test")',self.item('skin',advanced=False,character='test',changes=[change])['merge/attacks/jab.gml'])
    def test_palette_buddy(self):
        gr=dict(shade=0,colors={'0':[0,100,220]},range=[4,5,6])
        self.assertIn('set_color_profile_slot_range',self.item('palette',groups=[gr])['merge/colors.gml'])
        with self.assertRaises(ValueError):self.item('palette',groups=[gr,gr])
        self.assertIn('pet_w = 40',self.item('buddy',settings={'pet_w':40})['merge/init.gml'])
    def test_integrity(self):
        assets=skill/'assets/pixelfx'
        for file in assets.glob('*.json'):
            for key,text in json.loads(file.read_text(encoding='utf8')).items():
                self.assertEqual(text,(root/'vendor/pixelfx'/key).read_text(encoding='utf8'))
