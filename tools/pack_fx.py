"""Rebuild readable offline assets from the audited vendor tree."""
import json,sys
from pathlib import Path
repo=Path(__file__).resolve().parents[1]
root=repo/'vendor/pixelfx'
out=(Path(sys.argv[1]) if len(sys.argv)>1 else repo/'.claude/skills/build-roa-fighter')/'assets/pixelfx'
out.mkdir(exist_ok=True)
groups={}
for p in sorted(root.rglob('*')):
    if not p.is_file():continue
    rel=p.relative_to(root)
    if rel.parts[0] not in ('src','tools','skills','docs','README.md','LICENSE','package.json'):continue
    key=rel.parts[2] if rel.parts[:2]==('src','fx') else '_base'
    groups.setdefault(key,{})[rel.as_posix()]=p.read_text(encoding='utf8')
for k,v in groups.items():
    (out/(k+'.json')).write_text(json.dumps(v,ensure_ascii=False,indent=1),encoding='utf8')
(out/'LICENSE').write_bytes((root/'LICENSE').read_bytes())
(out/'METHOD.md').write_bytes((root/'skills/pixelfx/SKILL.md').read_bytes())
