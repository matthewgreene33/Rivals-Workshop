"""Build the one-file Fighter Studio page and its cast table from the checked-in sources."""
import base64,json,re,statistics,sys,zlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
skill=root/'.claude/skills/build-roa-fighter'
sys.path.insert(0,str(skill/'scripts'))
import frames as f
# Workshop variable: path in the Academy stats
PATHS=dict(walk_speed='walk.speed',walk_accel='walk.accel',initial_dash_speed='initialDash.speed',initial_dash_time='initialDash.time',
    dash_speed='run.speed',dash_turn_time='run.turn.time',dash_turn_accel='run.turn.accel',dash_stop_time='run.stop.time',ground_friction='groundFriction',
    jump_speed='fullhop.speed',short_hop_speed='shorthop.speed',djump_speed='doubleJump.speed',max_djumps='doubleJump.amount',max_jump_hsp='maxJumpHorizontalSpeed',
    walljump_hsp='walljump.speed.horizontal',walljump_vsp='walljump.speed.vertical',air_max_speed='maxAirSpeed',air_accel='airAccel',air_friction='airFriction',
    gravity_speed='gravityAccel',max_fall='maxFallSpeed',fast_fall='fastfallSpeed',air_dodge_speed='airdodge.speed',knockback_adj='knockbackAdjustment',
    hitstun_grav='hitstunGravityAccel',roll_forward_max='roll.speed',techroll_speed='techRoll.speed',land_time='landTime',prat_land_time='pratfall.landTime',
    prat_fall_accel='pratfall.adjust',wave_land_time='waveland.time',wave_friction='waveland.friction')
def stat(c,key):
    v=c['stats']
    for part in PATHS[key].split('.'):v=v[part]
    if key=='max_djumps':v+=sum(k in c['stats'] for k in ('tripleJump','quadrupleJump'))
    return v if v is not None and v>=0 else None # Absa rises by acceleration and is listed as -1
def table():
    stats={}
    for k in PATHS:
        rows={c['name']:v for c in f.CAST.values() if (v:=stat(c,k)) is not None}
        stats[k]=dict(median=statistics.median_low(rows.values()),rows=rows)
    slots=list(f.CAST['kragg']['moves'])
    moves={m:{x:f.summary(m,x)['rows'] for x in ('startup','faf')} for m in slots}
    records={c['name']:{m:vs for m,vs in c['moves'].items()} for c in f.CAST.values()}
    notes={f.CAST[k]['name']+'/'+m:t for (k,m),t in f.WARN.items()}
    return dict(source=f.BASE,stats=stats,moves=moves,records=records,notes=notes)
def factory(path,code):
    """One PixelFX module as a function body. req(path) returns another module, exp collects exports."""
    here=path.rsplit('/',1)[0].split('/')
    def full(rel):
        out=here[:]
        for part in rel.split('/'):
            if part=='..':out.pop()
            elif part!='.':out.append(part)
        return json.dumps('/'.join(out))
    names=lambda s:[[x.strip() for x in n.split(' as ')] for n in s.split(',') if n.strip()]
    late=[]
    def brace(m):
        pairs=', '.join(': '.join(n) for n in names(m[1]))
        return f'const {{ {pairs} }} = req({full(m[2])});'
    def again(m):
        return f'{{ const from = req({full(m[2])}); '+' '.join(f'exp.{n[-1]} = from.{n[0]};' for n in names(m[1]))+' }'
    def own(m):
        late.append(m[2]);return m[1]+' '+m[2]
    code=re.sub(r'^import \{([^}]*)\} from "([^"]+)";',brace,code,flags=re.M)
    code=re.sub(r'^import \* as (\w+) from "([^"]+)";',lambda m:f'const {m[1]} = req({full(m[2])});',code,flags=re.M)
    code=re.sub(r'^export \* from "([^"]+)";',lambda m:f'Object.assign(exp, req({full(m[1])}));',code,flags=re.M)
    code=re.sub(r'^export \{([^}]*)\} from "([^"]+)";',again,code,flags=re.M)
    code=re.sub(r'^export \{([^}]*)\};',lambda m:late.extend(n[0] for n in names(m[1])) or '',code,flags=re.M)
    code=re.sub(r'^export (function\*?|const|let|class) (\w+)',own,code,flags=re.M)
    assert not re.search(r'^(import|export)\b',code,flags=re.M),path
    return '"use strict";\n'+code+'\n'+''.join(f'exp.{n} = {n};' for n in late)
def effects():
    src=root/'vendor/pixelfx/src'
    return {p:factory(p,(src/p).read_text(encoding='utf8')) for p in sorted(x.relative_to(src).as_posix() for x in src.rglob('*.js'))}
def packed():
    """Deflated, so the page stays one file of reasonable size. Kept as it is while the sources are unchanged."""
    text=json.dumps(effects(),separators=(',',':'),ensure_ascii=False)
    old=skill/'assets/fighter-studio.html'
    found=old.exists() and re.search(r'const EFFECTS = "([^"]*)"',old.read_text(encoding='utf8'))
    if found and zlib.decompress(base64.b64decode(found[1])).decode()==text:return found[1]
    return base64.b64encode(zlib.compress(text.encode(),9)).decode()
def page(cast):
    src=skill/'studio'
    core=''.join(re.sub(r'^export ','',(src/n).read_text(encoding='utf8'),flags=re.M) for n in ('core.mjs','effects.mjs'))
    dump=lambda v:json.dumps(v,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
    html=(src/'page.html').read_text(encoding='utf8')
    parts={'/*STYLE*/':(src/'style.css').read_text(encoding='utf8'),'/*CAST*/null':dump(cast),'/*FIELDS*/null':dump(json.loads((skill/'data/grids.json').read_text())),
           '/*EFFECTS*/null':json.dumps(packed()),'/*CORE*/':core,'/*APP*/':(src/'app.js').read_text(encoding='utf8')}
    for k,v in parts.items():
        assert html.count(k)==1,k
        html=html.replace(k,v)
    return html
def outputs():
    cast=table()
    html=page(cast)
    return {skill/'studio/cast.json':json.dumps(cast,separators=(',',':'),ensure_ascii=False)+'\n',skill/'assets/fighter-studio.html':html,root/'docs/Fighter-Studio.html':html}
if __name__=='__main__':
    for p,s in outputs().items():p.write_text(s,encoding='utf8',newline='\n')
    print('Built Fighter Studio')
