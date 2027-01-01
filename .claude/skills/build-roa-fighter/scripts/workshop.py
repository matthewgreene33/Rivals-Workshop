"""Workshop item-specific draft compilers. No automatic publishing or installation."""
import csv, math, json, re, struct, zlib
from pathlib import Path
INDEX=json.loads((Path(__file__).resolve().parents[1]/'data/grids.json').read_text())
MAPS={
 'stage':dict(format=None,layers=[],markers=[],spawners=[],rules={}),
 'mode':dict(host=None,objective='',scoring='',tie='',reset='',rules={},finish=None,markers=[],spawners=[]),
 'skin':dict(character='',advanced=None,replacements=[],changes=[]),
 'buddy':dict(settings={}),
 'palette':dict(count=None,groups=[]),
}
UI={'buddy':{'icon':(15,15),'preview':(960,540)},'stage':{'thumb':(56,40),'thumb_big':(242,130),'preview':(960,540)}}
UI['mode']=UI['stage']
BUDDY=['idle','run','wait','ledge','taunt','turn']
def need(ok,msg):
    if not ok:raise ValueError(msg)
def integer(n,lo=0,hi=1000000):
    return type(n)==int and lo<=n<=hi
def isnum(v):
    return type(v) in (float,int) and math.isfinite(v)
def sprite(v):
    need(isinstance(v,str) and re.fullmatch('[A-Za-z_][A-Za-z0-9_]*',v),'Invalid asset identifier')
    return v
def arg(v):
    if isnum(v):return str(v)
    if isinstance(v,dict) and len(v)==1:
        k,x=next(iter(v.items()))
        if k in ['sprite','sound','asset']:return f'{k}_get("{sprite(x)}")'
        if k=='effect':return 'vfx_'+sprite(x)
    raise ValueError('Use a finite number or a sprite/sound identifier')
def emit(what,slot,row,idx=None):
    need(isinstance(row,dict) and set(row)<=set(INDEX[what]),'Unknown or misplaced '+what+' field')
    for k,v in row.items():
        if isnum(v):continue
        expected='sound' if k in ('HG_HIT_SFX','AG_WINDOW_SFX') else 'sprite' if k.endswith('_SPRITE') or k=='HG_PROJECTILE_MASK' else 'effect' if k in ('HG_VISUAL_EFFECT','HG_PROJECTILE_DESTROY_EFFECT') else None
        need(expected and isinstance(v,dict) and set(v) in ([{'sound'},{'asset'}] if expected=='sound' else [{expected}]), 'Wrong value type for '+k)
    where='' if idx is None else str(idx)+', '
    return [f'set_{what}_value(AT_{slot.upper()}, {where}{k}, {arg(v)});' for k,v in row.items()]
def compile_grid(slot,m):
    g=m['grid']
    need(set(g)-{'chain'}=={'attack','windows','boxes'},slot+' expects attack, windows and boxes')
    a,w,h=g['attack'],g['windows'],g['boxes']
    need(isinstance(w,list) and w and isinstance(h,list),'Use ordered windows and boxes')
    chain=g.get('chain',[])
    need(isinstance(chain,list) and all(integer(n,1,len(w)-1) for n in chain) and chain==sorted(set(chain)),'Combo stops must be rising window numbers before the last')
    need('AG_NUM_WINDOWS' not in a and integer(a['AG_CATEGORY'],0,2),'Window count is automatic. Check category')
    for key in ['AG_SPRITE','AG_HURTBOX_SPRITE']:
        need(a[key]=={'sprite':slot+('_hurt' if 'HURT' in key else '')},'Use matching slot and hurt sprites')
    if a['AG_CATEGORY']==2:
        need(a.get('AG_AIR_SPRITE')==a['AG_SPRITE'] and a.get('AG_HURTBOX_AIR_SPRITE')==a['AG_HURTBOX_SPRITE'],'Use shared air art or custom code')
    if 'AG_STRONG_CHARGE_WINDOW' in a:need(integer(a['AG_STRONG_CHARGE_WINDOW'],1,len(w)),'Charge window out of bounds')
    lines=emit('attack',slot,dict(a,AG_NUM_WINDOWS=len(w)))
    poses=total=0
    for i,row in enumerate(w,1):
        n,s,p=[row['AG_WINDOW_'+f] for f in ('LENGTH','ANIM_FRAME_START','ANIM_FRAMES')]
        need(integer(n,1) and integer(s) and integer(p,1,n),f'{slot} window {i} invalid duration or pose range')
        need(integer(row.get('AG_WINDOW_TYPE',0)) and row.get('AG_WINDOW_TYPE',0) in [0,7,8,9,10],'Window type')
        total+=n
        poses=max(poses,s+p)
        lines+=emit('window',slot,row,i)
    lines.append(f'set_num_hitboxes(AT_{slot.upper()}, {len(h)});')
    for i,row in enumerate(h,1):
        t,j,start,life=[row['HG_'+f] for f in ('HITBOX_TYPE','WINDOW','WINDOW_CREATION_FRAME','LIFETIME')]
        need(integer(t,1,2) and integer(j,1,len(w)) and integer(life,1),'Check type, window and lifetime')
        length=w[j-1]['AG_WINDOW_LENGTH']
        need(integer(start,0,length-1) and (t==2 or start+life<=length),f'{slot} box {i} outside window')
        for key in ['HG_WIDTH','HG_HEIGHT']:
            need(isnum(row[key]) and row[key]>0,'Box needs positive dimensions')
        for key in ['HG_HITBOX_X','HG_HITBOX_Y','HG_DAMAGE','HG_ANGLE','HG_BASE_KNOCKBACK','HG_KNOCKBACK_SCALING']:
            need(isnum(row[key]),key+' needs a number')
        need(integer(row['HG_PRIORITY'],1,10) and integer(row['HG_SHAPE'],0,2),'Check priority and shape')
        if t==1:
            need(integer(row['HG_HITBOX_GROUP'],-1),'Set physical group')
            need(not any(k.startswith('HG_PROJECTILE_') for k in row),'Projectile flag on melee box')
        else:
            need(row.get('HG_HITBOX_GROUP',-1)==-1,'Projectile group must be -1')
            need(isinstance(row.get('HG_PROJECTILE_SPRITE'),dict) and 'sprite' in row['HG_PROJECTILE_SPRITE'],'Projectile sprite needed')
        if 'HG_PARENT_HITBOX' in row:need(integer(row['HG_PARENT_HITBOX'],0,i-1),'Circular or forward inheritance')
        lines+=emit('hitbox',slot,row,i)
    return '\n'.join(lines),poses,total

def new_item(p,kind,name,idea,write,table,fresh):
    need(name.strip() and idea.strip(),'Missing brief')
    fresh(p)
    d=dict(kind=kind,name=name,idea=idea,**MAPS[kind])
    write(p/'mod.json',json.dumps(d,ensure_ascii=False,indent=2))
    write(p/'progress.md',f'# {name} · {kind}\n\n{idea}\n\nCurrent step · Brief captured\n\nCreative choices · Only those supplied\n\nGame testing · Pending\n\nNext · Await creator direction\n\n## Decisions, evidence and revisions')
    write(p/'art-direction.md','# Visual direction\n\nDefault · Rivals 1. Respect explicit overrides.\n\n## Approved references and assets')
    table(p/'trials.csv',[['build','layout','players','test','expected','observed','retest']])
    table(p/'credits.csv',[['file_or_feature','creator','source','permission_or_license','release_check']])
    print('Created',p)
def compile_item(d,slots):
    kind=d['kind']
    need(kind in MAPS,'Unknown kind')
    need(set(d)==set(MAPS[kind])|{'kind','name','idea'},'Unexpected or missing mod fields')
    files={}
    notes=[f'# {d["name"]} · {kind}',d['idea'],'Partial draft. Review before merging.']
    for k,v in d.items():
        if k not in ('kind','name','idea'):notes.append(f'**{k}**\n\n'+(json.dumps(v,ensure_ascii=False) if v not in (None,[],{},'') else 'Open'))
    art=[['path','requirement']]
    if kind=='stage' and d['format']=='standard':art.append(['Stage Editor','Verify tiles and player spawns'])
    else:
        for k,(w,h) in UI.get(kind,{}).items():art.append([k+'.png',f'{w}x{h}' if k!='preview' else '16:9'])
    if kind in ('stage','mode'):
        if kind=='stage':
            need(d['format'] in (None,'standard','advanced'),'Unknown stage format')
            for layer in d['layers']:
                need(d['format']=='advanced' and re.fullmatch(r'(a_)?(ground|bg[0-9]+|fg[0-9]+)(_strip[1-9][0-9]*)?\.png',layer),'Confirm advanced format and layer filename')
                for prefix,cap in [('bg',6),('fg',2)]:
                    indices={re.sub('^a_','',v).split('_')[0].split('.')[0] for v in d['layers'] if re.match('^(a_)?'+prefix,v)}
                    need(len(indices)<=cap,'Too many layers')
                art.append(['sprites/'+layer,'Check editor layer and offset'])
            scripted=d['format']=='advanced' and bool(d['markers'] or d['spawners'] or d['rules'])
        else:
            need(d['host'] in (None,'stage','buddy'),'Unknown mode host')
            scripted=d['host']=='stage'
        need(scripted or not (d['markers'] or d['spawners'] or d['rules'] or d.get('finish')),'These fields require a scripted stage')
        if scripted:
            rules=['[scripting_overrides]']
            for k,v in d['rules'].items():
                need(k in ('stocks','time','teams') and integer(v,-1,1 if k=='teams' else 100000),'Check override '+k)
                rules.append(f'{k}="{v}"')
            files['stage-settings.txt']='Set scripting="1" in the stage configuration. Merge into the existing section.\n'+'\n'.join(rules)
        if d.get('finish') is not None:
            x=d['finish']
            need(set(x)=={'article','event','layout'} and x['event']=='first_contact' and integer(x['article'],1) and x['layout'] in ('both','basic','aether'),'Requires explicit first_contact event, article number and layout')
            prefix=f'merge/article{x["article"]}'
            gate={'both':'','basic':' && !is_aether_stage()','aether':' && is_aether_stage()'}[x['layout']]
            files[prefix+'_init.gml']='roa_goal_done = false;'
            files[prefix+'_update.gml']=('if (!roa_goal_done'+gate+') {\n    var entrant = instance_place(x, y, oPlayer);\n'
                '    if (entrant != noone) {\n        roa_goal_done = true;\n        end_match(entrant.player);\n    }\n}')
            notes.append('Requires exactly one editor-spawned goal with a tested collision mask. First detected overlap wins. Simultaneous entrants, teams and custom tiebreaks require separate handling.')
        if kind=='mode' and d['host']!='stage':
            art=[art[0]]+([['icon.png','15x15'],['preview.png','16:9']] if d['host']=='buddy' else [])
            notes.append('No stage overrides. Author host logic only after confirming the intended rules.')
    if kind=='buddy':
        for s in BUDDY:art.append(['sprites/'+s+'_stripN.png','Confirm mapping'])
        lines=[]
        for k,v in d['settings'].items():
            need((k=='type' and integer(v,0,1)) or (k in ('pet_w','run_speed','max_run_dist') and isnum(v) and v>0),'Check buddy setting '+k)
            lines.append(f'{k} = {v};')
        if lines:files['merge/init.gml']='\n'.join(lines)
    if kind=='skin':
        need(d['advanced'] is None or type(d['advanced'])==bool,'Choose basic or advanced explicitly')
        if d['changes'] or d['replacements']:need(d['character'].strip() and d['advanced'] is not None,'Confirm skin target and type')
        for name in d['replacements']:
            need(re.fullmatch(r'(?:sprites/|sounds/)?[\w.-]+\.(?:png|ogg)',name) and '..' not in name,'Check replacement path')
            art.append([name,'Compare template size, timing and origin'])
        buffers={}
        for change in d['changes']:
            slot,field,value=change['slot'],change['field'],change['value']
            need(slot in slots and (d['advanced'] or field in INDEX['basicSkin']),'Unknown slot or noncosmetic basic skin edit')
            table=next((k for k in ('attack','window','hitbox') if field in INDEX[k]),None)
            need(table,'Unknown field')
            idx=change.get('index')
            need((table=='attack' and idx is None) or (table!='attack' and integer(idx,1)),'Check index')
            buffers.setdefault(slot,[]).extend(emit(table,slot,{field:value},idx))
        for slot,lines in buffers.items():files['merge/attacks/'+slot+'.gml']='\n'.join(lines)
    if kind=='palette':
        lines=[]
        if d['count'] is not None:
            need(integer(d['count'],6,16),'Palette count outside documented helper range')
            lines.append(f'set_num_palettes({d["count"]});')
        seen=set()
        for group in d['groups']:
            s=group['shade']
            need(integer(s,0,7) and s not in seen and '0' in group['colors'],'Missing base, duplicate or invalid shade')
            seen.add(s)
            for idx,rgb in group['colors'].items():
                need(str(int(idx))==idx and integer(int(idx),0,(d['count'] or 6)-1) and len(rgb)==3 and all(integer(c,0,255) for c in rgb),'Invalid slot or RGB')
                lines.append(f'set_color_profile_slot({int(idx)}, {s}, {rgb[0]}, {rgb[1]}, {rgb[2]});')
            h,a,b=group['range']
            need(integer(h,0,360) and integer(a,0,100) and integer(b,0,100),'HSV range')
            lines.append(f'set_color_profile_slot_range({s}, {h}, {a}, {b});')
        if lines:files['merge/colors.gml']='\n'.join(lines)
    files['review.md']='\n\n'.join(notes)
    return files,art

def png_size(path):
    """Check PNG structure, checksums, compressed stream and row sizes for noninterlaced files."""
    def ok(x):need(x,'Unreadable or inconsistent PNG '+str(path))
    ok(45<=path.stat().st_size<=64*1024*1024)
    buf=path.read_bytes()
    ok(buf[:8]==b'\x89PNG\r\n\x1a\n')
    pos=8
    start=True
    packed=bytearray()
    palette=False
    while pos+12<=len(buf):
        n,tag=struct.unpack_from('>I4s',buf,pos)
        ok(n<=len(buf)-pos-12)
        chunk=buf[pos+8:pos+8+n]
        ok(zlib.crc32(tag+chunk)==struct.unpack_from('>I',buf,pos+8+n)[0])
        pos+=12+n
        if start:
            ok(tag==b'IHDR' and n==13)
            w,h,depth,typ,comp,fil,inter=struct.unpack('>IIBBBBB',chunk)
            ok(w*h>0 and typ in (0,2,3,4,6) and inter<=1 and comp==fil==0)
            ok(depth in {0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]}[typ])
            bits=depth*{0:1,2:3,3:1,4:2,6:4}[typ]
            start=False
        elif tag==b'PLTE':palette=True
        elif tag==b'IDAT':packed.extend(chunk)
        elif tag==b'IEND':
            ok(not n and pos==len(buf) and packed and (typ!=3 or palette))
            passes=[(0,0,8,8),(4,0,8,8),(0,4,4,8),(2,0,4,4),(0,2,2,4),(1,0,2,2),(0,1,1,2)] if inter else [(0,0,1,1)]
            sizes=[]
            for x,y,sx,sy in passes:
                if x<w and y<h:sizes.append((1+(((w-x+sx-1)//sx)*bits+7)//8,(h-y+sy-1)//sy))
            limit=sum(a*b for a,b in sizes)
            ok(limit<=128*1024*1024 and h<=1000000)
            stream=zlib.decompressobj()
            try:raw=stream.decompress(packed,limit+1)
            except zlib.error:ok(False)
            ok(stream.eof and not stream.unused_data and len(raw)==limit)
            i=0
            for row,count in sizes:
                ok(all(raw[j]<=4 for j in range(i,i+row*count,row)))
                i+=row*count
            return w,h
        else:ok(tag!=b'IHDR')
    ok(False)

def inspect_item(folder,section,kind,ui,slots,strict=False,project=None):
    errors,warnings=[],[]
    def cfg(k):return section.get(k,'').strip('" ')
    if kind=='auto':
        kind='skin' if cfg('character') else {'0':'fighter','1':'buddy','2':'stage'}.get(cfg('type'))
    need(kind in ('fighter','skin','stage','mode','buddy'),'Specify an item kind or check type')
    if kind!='skin':
        need(cfg('type')=={'fighter':'0','buddy':'1','stage':'2','mode':'2'}[kind],'Unexpected type for '+kind)
    elif not cfg('character'):errors.append('Missing target character')
    if not cfg('name'):errors.append('Missing name')
    if cfg('url'):warnings.append('Existing Workshop ID. Preserve only for authorized updates.')
    if cfg('finished')=='1':warnings.append('Finished tag set')
    if kind=='mode' and cfg('scripting')!='1':errors.append('Stage mode needs scripting enabled')
    if kind=='stage' and (folder/'scripts').exists() and cfg('scripting')!='1':warnings.append('Confirm scripting setting for stage scripts')
    if kind=='fighter':
        for f in ('scripts/init.gml','scripts/load.gml','scripts/attacks','sprites'):
            if not (folder/f).exists():warnings.append('Review missing '+f)
    def readpng(p):
        try:return png_size(p)
        except ValueError as e:errors.append(str(e))
    for name,dim in (ui if kind=='fighter' else UI.get(kind,{})).items():
        p=folder/(name+'.png')
        if not p.is_file():
            warnings.append('Review UI '+p.name)
            continue
        size=readpng(p)
        if size and ((size[0]*9!=size[1]*16) if name=='preview' else size!=dim):
            errors.append(f'{p.name} is {size}. Expected '+('16:9' if name=='preview' else str(dim)))
    strips={}
    for p in sorted((folder/'sprites').rglob('*')):
        if not p.is_file() or p.suffix.lower()!='.png':continue
        size=readpng(p)
        if not size:continue
        stem=p.stem.lower()
        m=re.fullmatch(r'(.+)_strip(\d+)',stem)
        if '_strip' in stem and not m:
            errors.append('Malformed strip '+p.name)
            continue
        key,n=(m[1],int(m[2])) if m else (stem,1)
        if not n or size[0]%n:
            errors.append('Strip divisibility '+p.name)
            continue
        ident=(p.parent,key)
        if ident in strips:errors.append('Duplicate sprite '+key)
        strips[ident]=(n,size[0]//n,size[1])
    top={k:v for (parent,k),v in strips.items() if parent==folder/'sprites'}
    if kind=='fighter':
        for slot in slots:
            if slot not in top:warnings.append('Check sprite mapping '+slot)
            elif top[slot]!=top.get(slot+'_hurt'):warnings.append('Check hurt strip '+slot)
            if not (folder/'scripts/attacks'/(slot+'.gml')).is_file():warnings.append('Check attack mapping '+slot)
    if kind=='buddy':
        for s in BUDDY:
            if s not in top:warnings.append('Check buddy sprite mapping '+s)
    for p in sorted((folder/'scripts').rglob('*.gml')):
        s=p.read_text(encoding='utf-8-sig',errors='replace')
        if not s.strip():errors.append('Empty script '+p.name)
        clean=re.sub(r'/\*.*?\*/|//[^\n]*','',s,flags=re.S)
        if kind=='skin' and cfg('advanced')!='1':
            if p.parent.name!='attacks' and p.stem not in ('init','colors','load'):
                warnings.append('Basic skin may ignore '+p.name)
            for field in re.findall(r'\bset_(?:window|hitbox|attack)_value\s*\([^;]*?\b([AH]G_[A-Z_]+)\s*,',clean):
                if field not in INDEX['basicSkin']:warnings.append('Basic skin ignores '+field+' in '+p.name)
    if project is not None:
        need(kind=='fighter','Use a fighter project for comparison')
        for slot,m in project['moves'].items():
            if m['mode'] not in ('simple','grid'):continue
            n=sum(m['poses']) if m['mode']=='simple' else compile_grid(slot,m)[1]
            if top.get(slot,(0,))[0]!=n or top.get(slot)!=top.get(slot+'_hurt'):
                errors.append(f'{slot} needs {n} matching visible and hurt poses')
    for p in (folder/'sounds').rglob('*'):
        if p.is_file() and p.suffix.lower()!='.ogg':warnings.append('Check sound '+p.name)
    for level,issues in (('ERROR',errors),('REVIEW',warnings)):
        for issue in issues:print(level,issue)
    print(f'{kind} · {len(errors)} errors, {len(warnings)} review items. Structural checks only.')
    return len(errors)+(len(warnings) if strict else 0)
