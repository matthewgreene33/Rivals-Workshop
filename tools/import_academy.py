"""Summarize numeric facts in a local checkout of Rivals Academy data/rivals.
Maintainer-only dependency: PyYAML. Review the revision and patch before use.
"""
import json
import sys
from pathlib import Path
import yaml

NAMES='absa clairen elliana etalus forsburn hodan kragg maypul mollo olympia orcane ori pomme ranno shovel-knight sylvanos wrastor zetterburn'.split()
INPUT='jab dashAttack forwardTilt upTilt downTilt neutralAir forwardAir backAir upAir downAir forwardStrong upStrong downStrong neutralSpecial sideSpecial upSpecial downSpecial taunt'.split()
OUTPUT='jab dattack ftilt utilt dtilt nair fair bair uair dair fstrong ustrong dstrong nspecial fspecial uspecial dspecial taunt'.split()
FIELDS=dict(startup='startup',active='active',endlag='endlag',firstActiveFrame='faf',landingLag='landing',damage='damage',angle='angle',angleFlipper='flipper',knockback='kb',hitpause='pause',hitstunModifier='stun',priority='priority',hitLockout='lockout',cooldown='cooldown',intangible='intangible',cancellable='cancel',refresh='refresh')
def clean(v):
    if isinstance(v,dict):
        return {k:clean(x) for k,x in v.items() if k not in ('notes','image','description','baseRes','highRes')}
    if isinstance(v,list):
        return [clean(x) for x in v]
    if isinstance(v,str) and (len(v)>65 or 'http' in v):
        return None
    return v

def extract(directory):
    result={}
    for id in NAMES:
        raw=yaml.safe_load((directory/(id+'.yaml')).read_text(encoding='utf8').expandtabs())
        data={'name':raw['name'],'stats':clean(raw['stats']),'hurtbox':clean(raw['hurtbox']),'traits':{k:clean(raw[k]) for k in 'wrap fire float heat ice sein grass'.split() if raw.get(k)},'moves':{}}
        for key,slot in zip(INPUT,OUTPUT):
            if key=='taunt' and key not in raw:
                continue
            variants=[]
            for v in raw[key]:
                rows=[]
                for h in v['hitboxes']:
                    row={FIELDS.get(k,k):clean(x) for k,x in h.items() if k not in ('notes','image','name')}
                    if 'FAF' in row and 'faf' not in row:row['faf']=row.pop('FAF')
                    if 'cost' in v:row['cost']=clean(v['cost'])
                    if h.get('name'):
                        row['part']=clean(h['name'])
                    rows.append(row)
                variants.append({'variant':clean(v.get('name','')),'parts':rows})
            data['moves'][slot]=variants
        result[id]=data
    return result

if __name__=='__main__':
    if len(sys.argv)!=3:sys.exit('Pass a local data/rivals directory and a fresh destination JSON file')
    facts=extract(Path(sys.argv[1]))
    with Path(sys.argv[2]).open('x',encoding='utf8') as out:
        json.dump(facts,out,separators=(',',':'),ensure_ascii=False)
        out.write('\n')
