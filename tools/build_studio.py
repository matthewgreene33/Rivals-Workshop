"""Build the one-file Fighter Studio page and its cast table from the checked-in sources."""
import json,re,statistics,sys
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
def page(cast):
    src=skill/'studio'
    core=re.sub(r'^export ','',(src/'core.mjs').read_text(encoding='utf8'),flags=re.M)
    dump=lambda v:json.dumps(v,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
    html=(src/'page.html').read_text(encoding='utf8')
    parts={'/*STYLE*/':(src/'style.css').read_text(encoding='utf8'),'/*CAST*/null':dump(cast),'/*FIELDS*/null':dump(json.loads((skill/'data/grids.json').read_text())),
           '/*CORE*/':core,'/*APP*/':(src/'app.js').read_text(encoding='utf8')}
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
