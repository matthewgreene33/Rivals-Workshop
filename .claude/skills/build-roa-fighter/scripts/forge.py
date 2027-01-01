"""Offline RoA 1 design, grid generation and local folder checks. Python 3.10+."""
import argparse
import configparser
import csv
import json
import math
from pathlib import Path
import re
import struct
import sys

SLOTS = """jab dattack ftilt utilt dtilt nair fair bair uair dair fstrong ustrong
dstrong nspecial fspecial uspecial dspecial taunt""".split()
AIR = set("nair fair bair uair dair".split())
STATS = "dash_speed air_max_speed jump_speed gravity_speed max_fall knockback_adj".split()
UI = dict(charselect=(102,72),hud=(48,32),hurt=(48,32),icon=(15,15),
          offscreen=(34,34),portrait=(350,350),preview=(960,540),result_small=(79,31))
POSES = """idle walk walkturn jump jumpstart walljump doublejump airdodge plat dash
dashstart dashstop dashturn land landinglag waveland pratfall crouch tech roll_forward
roll_backward parry hurt""".split()
EXTRAS = """wallcling bighurt hurtground bouncehurt spinhurt uphurt downhurt
airdodge_forward airdodge_back airdodge_up airdodge_upforward airdodge_upback
airdodge_down airdodge_downforward airdodge_downback""".split()
MASKS = "hurtbox crouchbox hurtbox_air hitstun_hurtbox".split()

def write(p, s):
    p.parent.mkdir(parents=True, exist_ok=True)
    with p.open("x",encoding="utf-8",newline="\n") as f:
        f.write(s.rstrip()+"\n")

def table(p, rows):
    with p.open("x",encoding="utf-8",newline="") as f:
        csv.writer(f).writerows(rows)

def fresh(p):
    if p.exists() or p.is_symlink():
        raise ValueError(f"Destination exists. Keep edits safe and pick a new directory: {p}")
    p.mkdir(parents=True)

def plan(name, idea):
    moves = {slot:dict(mode="undecided",role="",action="",response="",timing=None,
        poses=None,box=None,damage=None,angle=None,base=None,growth=None,pause=None,
        landing=None,velocity=None) for slot in SLOTS}
    return dict(name=name, idea=idea, loop="", weakness="", silhouette="",
                stats=dict.fromkeys(STATS), moves=moves)

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def validate(d):
    def num(v):
        return type(v) in (float,int) and math.isfinite(v)
    for key in ("name","idea","loop","weakness","silhouette"):
        require(isinstance(d[key],str),key+" must be text")
    require(d["name"].strip() and d["idea"].strip(),"Give a name and an idea")
    require(isinstance(d["stats"],dict) and isinstance(d["moves"],dict),"Expected stats and moves objects")
    require(set(d["stats"])==set(STATS) and all(n is None or (num(n) and n>0) for n in d["stats"].values()),"Check movement fields")
    require(set(d["moves"])==set(SLOTS),"Keep all 18 move keys. Use custom or inherit to skip generation.")
    for slot,m in d["moves"].items():
        require(isinstance(m,dict),slot+" move fields")
        require(m["mode"] in ("undecided","simple","inherit","custom"),slot+" mode")
        for k in ("role","action","response"):
            require(isinstance(m[k],str),slot+" "+k)
        if m["mode"]!="simple":
            continue
        require(bool(m["action"].strip()),slot+" needs an approved action")
        for k in ("timing","poses"):
            require(isinstance(m[k],list),slot+" needs three values for "+k)
            require(len(m[k])==3 and all(type(x)==int and x>0 for x in m[k]),slot+" "+k)
        require(all(p<=t for p,t in zip(m["poses"],m["timing"])),slot+" has more poses than game frames")
        for k,n in (("box",4),("velocity",2)):
            require(isinstance(m[k],list) and len(m[k])==n and all(num(v) for v in m[k]),slot+" "+k)
        require(all(num(m[k]) and m[k]>=0 for k in ("damage","angle","base","growth","pause","landing")),slot+" numeric fields")
        require(m["angle"]<=361 and type(m["landing"])==int,slot+" angle or landing")
        require(slot in AIR or m["landing"]==0,slot+" landing applies only to aerials")
        require(slot=="taunt" or min(m["box"][2:])>0,slot+" hitbox dimensions")
        require(slot!="taunt" or m["damage"]==0,"Use custom for damaging taunts")
        require(slot!="uspecial" or m["velocity"][1]<0,"Give simple recovery an upward impulse")

def grid(slot,m):
    """Emit only allowlisted identifiers and validated numbers."""
    at="AT_"+slot.upper()
    lines=["// Prototype. Check art origins, movement and contact in Practice."]
    def setv(k,v):
        lines.append(f"set_attack_value({at}, AG_{k}, {v});")
    def win(i,k,v):
        lines.append(f"set_window_value({at}, {i}, AG_WINDOW_{k}, {v});")
    cat=2 if slot.endswith("special") else int(slot in AIR)
    setv("CATEGORY",cat)
    setv("NUM_WINDOWS",3)
    for k,suffix in [("SPRITE",""),("HURTBOX_SPRITE","_hurt")]:
        setv(k,f'sprite_get("{slot}{suffix}")')
        if cat==2:
            setv(k.replace("SPRITE","AIR_SPRITE"),f'sprite_get("{slot}{suffix}")')
    if slot in AIR:
        setv("HAS_LANDING_LAG",int(m["landing"]>0))
        setv("LANDING_LAG",m["landing"])
    if slot.endswith("strong"):
        setv("STRONG_CHARGE_WINDOW",1)
    offset=0
    for i,(time,poses) in enumerate(zip(m["timing"],m["poses"]),1):
        win(i,"TYPE",7 if slot=="uspecial" and i==3 else 0)
        win(i,"LENGTH",time)
        win(i,"ANIM_FRAME_START",offset)
        win(i,"ANIM_FRAMES",poses)
        offset+=poses
    for axis,v in zip("HV",m["velocity"]):
        if v:
            win(2,axis+"SPEED_TYPE",2)
            win(2,axis+"SPEED",v)
    lines.append(f"set_num_hitboxes({at}, {int(slot!='taunt')});")
    if slot!="taunt":
        x,y,w,h=m["box"]
        fields=dict(HITBOX_TYPE=1,WINDOW=2,WINDOW_CREATION_FRAME=0,LIFETIME=m["timing"][1],
            HITBOX_X=x,HITBOX_Y=y,WIDTH=w,HEIGHT=h,SHAPE=2,HITBOX_GROUP=1,PRIORITY=1,
            DAMAGE=m["damage"],ANGLE=m["angle"],BASE_KNOCKBACK=m["base"],
            KNOCKBACK_SCALING=m["growth"],BASE_HITPAUSE=m["pause"],HITPAUSE_SCALING=0)
        lines.extend(f"set_hitbox_value({at}, 1, HG_{k}, {v});" for k,v in fields.items())
    return "\n".join(lines)

def read_plan(p):
    d=json.loads((p/"fighter.json").read_text(encoding="utf-8-sig"))
    validate(d)
    return d

def build(p,out):
    d=read_plan(p)
    fresh(out)
    lines=[f'# {d["name"]}',d["idea"],'Game plan · '+d["loop"],'Weakness · '+d["weakness"],
           'Silhouette · '+d["silhouette"],'## Moves','Numbers reflect recorded parameters. A custom or inherited row is a design target only. Timing lists startup, active and recovery in game frames.']
    frames=[["slot","mode","startup","active","recovery","nominal_total","damage","angle","base","growth","landing","poses"]]
    art=[["layer","basename","frames or size","task"]]
    for name,(w,h) in UI.items():
        art.append(["root",name+".png",f"{w}x{h}","16:9 recommended size" if name=="preview" else "UI"])
    for group,names in [("motion",POSES),("check template masks",MASKS),("optional",EXTRAS)]:
        art.extend([group,n,"match source","record origin and verify in Practice"] for n in names)
    for slot in SLOTS:
        m=d["moves"][slot]
        if m["mode"]!="simple":
            lines.extend([f'### {slot} · {m["mode"]}',m["role"],m["action"],m["response"]])
            frames.append([slot,m["mode"]]+[""]*10)
            art.append([m["mode"],slot,"","await direction" if m["mode"]=="undecided" else "review manually"])
            continue
        a,b,c=m["timing"]
        n=sum(m["poses"])
        frames.append([slot,m["mode"],a,b,c,a+b+c,m["damage"],m["angle"],m["base"],m["growth"],m["landing"],n])
        lines.extend([f'### {slot} · {m["role"]} ({m["mode"]})',m["action"] or "Action undecided.",
                      "Counterplay · "+(m["response"] or "Needs a punish or escape test."),
                      f'{a} / {b} / {c} frames · {m["damage"]} damage · {n} poses'])
        write(out/"attacks"/(slot+".gml"),grid(slot,m))
        for suffix,job in [("","windup → contact → settle"),("_hurt","vulnerable silhouette")]:
            art.append(["sprites",f"{slot}{suffix}_strip{n}.png",n,job])
    write(out/"moves.md","\n\n".join(lines))
    if any(v is not None for v in d["stats"].values()):
        write(out/"movement.gml","// Merge into scripts/init.gml after checking existing assignments.\n"+"\n".join(f'{k} = {d["stats"][k]};' for k in STATS if d["stats"][k] is not None))
    table(out/"frames.csv",frames)
    table(out/"art.csv",art)
    count=sum(m["mode"]=="simple" for m in d["moves"].values())
    print(f"{count} grid drafts in {out}. No runtime assets copied. This folder is not a playable item.")

def config(folder):
    cfg=configparser.ConfigParser(interpolation=None,strict=True)
    with (folder/"config.ini").open(encoding="utf-8-sig") as f:
        cfg.read_file(f)
    section=next((cfg[s] for s in cfg.sections() if s.lower()=="general"),None)
    require(section is not None,"Expected a [general] character config. Check the template.")
    require(section.get("type","").strip('" ' )=="0","Expected type 0")
    return section

def png(p):
    with p.open("rb") as f:
        header=f.read(24)
    require(len(header)==24 and header[:8]==b"\x89PNG\r\n\x1a\n" and header[12:16]==b"IHDR",f"invalid PNG header {p}")
    w,h=struct.unpack(">II",header[16:])
    require(w and h,f"zero dimension {p}")
    return w,h

def check(folder):
    errors=[]
    warnings=[]
    section=config(folder)
    if not section.get("name","").strip('" '):
        errors.append("Missing character name")
    if section.get("url","").strip('" '):
        warnings.append("Existing item ID. Clear for a new item. Confirm ownership for an update.")
    if section.get("finished","").strip('" ')=="1":
        warnings.append("Finished tag set. Review before release.")
    for f in ("scripts/init.gml","scripts/load.gml","scripts/attacks","sprites"):
        if not (folder/f).exists():
            warnings.append("Review missing "+f)
    for p in (folder/"scripts").rglob("*.gml"):
        if not p.read_bytes().removeprefix(b"\xef\xbb\xbf").strip():
            errors.append(f"Empty script {p.name}")
    for name,dim in UI.items():
        p=folder/(name+".png")
        if not p.is_file():
            warnings.append("Missing UI "+p.name)
        else:
            w,h=png(p)
            if (w*9!=h*16 if name=="preview" else (w,h)!=dim):
                errors.append(f"{name} has {w}x{h}. Check {dim} or preview aspect ratio.")
    strips={}
    for p in (folder/"sprites").glob("*.png"):
        w,h=png(p)
        m=re.fullmatch(r"(.+)_strip(\d+)",p.stem)
        if "_strip" in p.stem and not m:
            errors.append("Malformed strip suffix "+p.name)
        key,n=(m[1],int(m[2])) if m else (p.stem,1)
        if n<1 or w%n:
            errors.append("Invalid strip count "+p.name)
            continue
        if key in strips:
            errors.append("Duplicate sprite "+key)
        strips[key]=(n,w//n,h)
    for slot in SLOTS:
        if slot not in strips:
            warnings.append("Check sprite mapping for "+slot)
        elif strips.get(slot+"_hurt")!=strips[slot]:
            warnings.append("Review matching hurt strip for "+slot)
        if not (folder/"scripts"/"attacks"/(slot+".gml")).is_file():
            warnings.append("Check script mapping for "+slot)
    for p in (folder/"sounds").glob("*"):
        if p.is_file() and p.suffix.lower()!=".ogg":
            warnings.append("Check custom sound "+p.name)
    for level,issues in (("ERROR",errors),("REVIEW",warnings)):
        for issue in issues:
            print(level,issue)
    print(f"{len(errors)} errors, {len(warnings)} review items. Structural checks only.")
    return len(errors)

def create(p,d):
    validate(d)
    fresh(p)
    write(p/"fighter.json",json.dumps(d,indent=2,ensure_ascii=False))
    write(p/"art-direction.md", "# Art direction\n\n## Creator instructions\n\n## Approved references and palette\n\n## Pose list and origins\n\n## Open decisions\n")
    write(p/"progress.md",f"""# {d['name']} · session handoff

{d['idea']}

Current step · 1 Concept
Next · Record the creator’s next direction. No creative choices assumed.
Last tested build · none
Unverified · all in-game behavior

## Milestones

- [ ] 1 Concept, play loop and counterplay
- [ ] 2 Silhouette, scale, palette and kit outline
- [ ] 3 Local template loads and F5 shows a change
- [ ] 4 Movement, body masks and first strike
- [ ] 5 Recovery and signature mechanic survive interruption
- [ ] 6 Complete moveset and timing review
- [ ] 7 Finished art, UI, palettes, CPU and audio
- [ ] 8 Balance comparisons and regression pass
- [ ] 9 Clean release candidate and credits

## Creative authority

Creator controls all decisions. Offer no creative suggestions unless requested.
Record specific requests for assistance here. Keep suggestions separate from approvals.

## Decisions and revisions

Record choices, deferred questions, file paths, changes and evidence by build.
Keep one current step and one next action. Mark blocked game checks pending.
""")
    table(p/"trials.csv",[["build","slot","opponent","stage","position","start_pct","DI","scenario","expected","observed","change","retest"]])
    table(p/"credits.csv",[["file_or_feature","creator","source","permission_or_license","release_check"]])
    print("Created",p)

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    sub=ap.add_subparsers(dest="command",required=True)
    new=sub.add_parser("new")
    new.add_argument("project",type=Path)
    new.add_argument("--name",default="Untitled")
    new.add_argument("--idea",required=True)
    gen=sub.add_parser("build")
    gen.add_argument("project",type=Path)
    gen.add_argument("out",type=Path)
    ck=sub.add_parser("check")
    ck.add_argument("folder",type=Path)
    args=ap.parse_args()
    if args.command=="new":
        create(args.project,plan(args.name,args.idea))
    elif args.command=="build":
        build(args.project,args.out)
    elif args.command=="check":
        return int(bool(check(args.folder)))
    return 0

if __name__=="__main__":
    try:
        sys.exit(main())
    except (ValueError,KeyError,TypeError,IndexError,OverflowError,OSError,configparser.Error) as exc:
        sys.exit(f"Check input: {exc}")
