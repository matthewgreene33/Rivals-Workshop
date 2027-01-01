"""Emit the offline reference browser from the exact data and metrics used in chat."""
import sys,json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'.claude/skills/build-roa-fighter/scripts'))
import frames as f
names="Jab|Dash attack|Forward tilt|Up tilt|Down tilt|Neutral air|Forward air|Back air|Up air|Down air|Forward strong|Up strong|Down strong|Neutral special|Side special|Up special|Down special|Taunt".split('|')
slots=dict(zip(f.CAST['kragg']['moves'],names))
assert slots['ftilt']=='Forward tilt' and slots['nspecial']=='Neutral special'
data=dict(cast=f.CAST,slots=slots,metrics=f.METRICS,notes={k+'-'+m:t for (k,m),t in f.WARN.items()},results=[{m:{x:f.summary(m,x,bool(i)) for x in f.METRICS} for m in slots} for i in (0,1)])
html=(root/'tools/view.template').read_text(encoding='utf8').replace('/*DATA*/',json.dumps(data,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c'))
Path(sys.argv[1]).write_text(html,encoding='utf8')
