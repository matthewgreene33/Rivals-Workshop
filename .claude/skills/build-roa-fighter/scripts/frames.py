"""Offline Rivals 1 frame comparisons. No project writes."""
import copy
import argparse, json, re, statistics
from pathlib import Path
DATA=Path(__file__).resolve().parent.parent/'data'/'academy.json'
CAST=json.loads(DATA.read_text(encoding='utf8'))
BASE='Rivals Academy / Sector 7-G · 2.1.5.6'
PATCH='https://rivalsofaether.com/rivals-of-aether-balance-patch-2-1-6-0/'
EDITS={('hodan','ftilt','startup'):14}
WARN={
 ('hodan','ftilt'):'2.1.6.0 changed startup from 17 to 14 and changed sour KB. Old hitbox coordinates in time are historical.',
 ('olympia','dstrong'):'2.1.6.0 says 24 to 18. Academy lists 23 before frame 24. Counting convention uncertain. Excluded from adjusted startup comparisons.',
 ('hodan','uair'):'2.1.6.0 reports landing lag 4 to 7 and later-hit KB changes. Check the exact landing condition.',
 ('ranno','dair'):'2.1.6.0 raised landing lag. 2.1.8.0 reverted to 6 and changed hitstun.',
 ('ranno','uair'):'2.1.6.0 changed hit-one hitstun.',
 ('shovel-knight','ftilt'):'2.1.8.0 added on-hit cancel routes.',
 ('pomme','nspecial'):'2.1.8.0 added a note cooldown of 30 frames after throwing or losing notes.',
 ('hodan','nspecial'):'Later spin behavior and hitboxes changed. See 2.1.7.3 and 2.1.9.0.',
 ('wrastor','fspecial'):'2.1.8.1 changed cooldown on early destruction.',
 ('hodan','fspecial'):'2.1.8.0 changed cooldown.',
 ('olympia','jab'):'Academy lists FAF 10 for Jab 1, but 4 startup, 3 active and 12 recovery frames give 20. Probably a typing error in the source.',
 ('sylvanos','ustrong'):'Academy lists hitpause scaling 90 on one box beside neighbors at 1. Probably a typing error in the source.',
}
ALIASES={'raster':'wrastor','wraster':'wrastor','rastor':'wrastor','edelus':'etalus','etalis':'etalus',
         'oriandsein':'ori','orisein':'ori','sk':'shovel-knight','zetter':'zetterburn'}
def norm(s):
    return re.sub('[^a-z0-9]','',s.lower().replace("'s","").replace("’s",""))
def character(name):
    k=norm(name)
    key=ALIASES.get(k,k)
    for id,d in CAST.items():
        if norm(key) in (norm(id),norm(d['name'])):return id
    raise ValueError('Unrecognized fighter '+name)
MOVES={'jab':'jab','jab1':'jab','dashattack':'dattack','da':'dattack','dattack':'dattack','taunt':'taunt'}
for prefix,dirs in [('f',['f','forward','side']),('d',['d','down']),('u',['u','up']),('n',['n','neutral']),('b',['back','b'])]:
    for direction in dirs:
        for suffix in ('air','aerial'):
            MOVES[direction+suffix]=prefix+'air'
        if prefix!='b':
            for suffix in ('b','special','spec'):
                MOVES[direction+suffix]=prefix+'special'
        if prefix in 'fdu':
            MOVES[direction+'tilt']=prefix+'tilt'
            for suffix in ('smash','strong'):
                MOVES[direction+suffix]=prefix+'strong'
def move(s):
    if norm(s) not in MOVES:raise ValueError('Unrecognized move '+s)
    return MOVES[norm(s)]
def url(k):return f'https://rivals.academy/library/{k}/'
def reference(who,action,archive=False):
    k,m=character(who),move(action)
    vs=CAST[k]['moves'].get(m)
    if not vs:raise ValueError('No indexed data for that input')
    changes={} if archive else {field:v for (a,b,field),v in EDITS.items() if (a,b)==(k,m)}
    return dict(fighter=CAST[k]['name'],slot=m,source=url(k),baseline=BASE,
                patch_notice=WARN.get((k,m)),separate_corrections=changes,archive_variants=copy.deepcopy(vs))

def metric_one(k,m,field,archive=False):
    """One comparable opening per fighter. Never average over the individual boxes."""
    vs=CAST[k]['moves'].get(m)
    if not vs:return None
    parts=vs[0]['parts']
    if not archive:
        if (k,m,field) in EDITS:return EDITS[k,m,field]
        if (k,m)==('olympia','dstrong') and field=='startup':return None
        if (k,m)==('hodan','uair') and field.startswith('landing'):return None
        if ((k,m)==('hodan','ftilt') or (k,m)==('olympia','dstrong')) and field=='faf':return None
    if field=='startup':
        v=parts[0].get(field)
        if isinstance(v,dict) and set(v)<= {'initial','loop'}:v=v.get('initial')
        return v if type(v)==int else None
    key,_,condition=field.partition('.')
    values=[]
    for h in parts:
        if key not in h:continue
        v=h[key]
        if isinstance(v,dict):v=v.get(condition)
        if type(v) not in (int,float):return None
        values.append(v)
    return values[0] if len(set(values))==1 else None

METRICS=['startup','endlag.hit','endlag.whiff','landing.hit','landing.whiff','faf']
def summary(action,field='startup',archive=False):
    m=move(action)
    if field not in METRICS:raise ValueError('Choose '+', '.join(METRICS))
    values={k:metric_one(k,m,field,archive) for k in CAST}
    matched=sorted((v,CAST[k]['name']) for k,v in values.items() if v is not None)
    nums=[v for v,n in matched]
    scope='archive' if archive else 'selected patch checks'
    return dict(slot=m,metric=field,source=BASE,scope=scope,coverage=len(matched),
        mean=round(statistics.mean(nums),4) if nums else None,median=statistics.median(nums) if nums else None,
        minimum=[n for v,n in matched if v==nums[0]],maximum=[n for v,n in matched if v==nums[-1]],
        rows={n:v for v,n in matched},excluded=[CAST[k]['name'] for k,v in values.items() if v is None],
        cautions=[f'{CAST[k]["name"]} · {t}' for (k,slot),t in WARN.items() if slot==m])

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--archive',action='store_true',help='unadjusted Academy values')
    sub=ap.add_subparsers(dest='cmd',required=True)
    for cmd in ['show','stats','rank','mix']:
        p=sub.add_parser(cmd)
        if cmd!='rank':p.add_argument('fighter')
        if cmd!='stats':p.add_argument('move')
        if cmd=='rank':p.add_argument('metric',choices=METRICS,default='startup',nargs='?')
        if cmd=='mix':
            p.add_argument('second')
            p.add_argument('second_move')
    a=ap.parse_args()
    if a.cmd=='show':out=reference(a.fighter,a.move,a.archive)
    elif a.cmd=='stats':
        k=character(a.fighter)
        out={v:CAST[k][v] for v in ('name','stats','hurtbox','traits')}
        out.update(source=url(k),baseline=BASE)
    elif a.cmd=='rank':out=summary(a.move,a.metric,a.archive)
    else:
        out={}
        for label,w,m,fields in [('startup',a.fighter,a.move,['startup']),('recovery',a.second,a.second_move,['endlag','landing','faf'])]:
            ref=reference(w,m,a.archive)
            for v in ref['archive_variants']:
                v['parts']=[{f:h[f] for f in ['part']+fields if f in h} for h in v['parts'] if any(f in h for f in fields)]
            out[label]=ref
        out['status']='References only. Conditional timings stay separate. No active duration assumed.'
    print(json.dumps(out,ensure_ascii=False,indent=2))
if __name__=='__main__':
    try:main()
    except ValueError as e:raise SystemExit(str(e))
