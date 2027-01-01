// Offline adapter for the pinned MIT PixelFX sources. Uses only Node built-ins.
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const assets=fileURLToPath(new URL('../assets/pixelfx/',import.meta.url))
const read=p=>readFileSync(p,'utf8')
const need=(ok,msg)=>{if(!ok)throw Error(msg)}
function extract(root){
  for(const name of readdirSync(assets).filter(n=>n.endsWith('.json'))){
    for(const [rel,data] of Object.entries(JSON.parse(read(join(assets,name))))){
      need(rel.split('/').every(p=>/^[\w.-]+$/.test(p)&&p!=='.'&&p!=='..'),'Bad path')
      const f=join(root,rel)
      mkdirSync(dirname(f),{recursive:true})
      writeFileSync(f,data,{flag:'wx'})
    }
  }
}
let temp
async function run(){
  const [cmd,id,out,base,opt='{}',custom]=process.argv.slice(2)
  if(cmd==='unpack'&&id){mkdirSync(id);extract(id);return}
  need(cmd==='list'||cmd==='export','Use list [words], unpack NEW_DIR or export id NEW_DIR basename [JSON] [trusted_local_source]')
  const root=cmd==='export'&&custom?resolve(custom):(temp=mkdtempSync(join(tmpdir(),'roafx-')))
  if(!custom)extract(root)
  const {allIds,loadEffect,renderFrames,contactSheet,canvas}=await import(pathToFileURL(join(root,'tools/lib/fxlib.mjs')))
  const ids=allIds()
  if(cmd==='list'){
    const terms=process.argv.slice(3).join(' ').toLowerCase().split(/\s+/)
    for(const key of ids){
      const {meta:m}=await loadEffect(key)
      if(terms.every(t=>[key,m.name,m.desc,...m.tags].join(' ').toLowerCase().includes(t)))
        console.log(key,m.size.join('x'),m.duration+'s',m.loop?'loop':'once')
    }
    return
  }
  need(ids.includes(id)&&out&&base&&/^[a-z][a-z0-9_]*$/.test(base)&&!/_strip|_hurt/.test(base),'Check ID, directory and lowercase FX name')
  const fx=await loadEffect(id), m=fx.meta, options=JSON.parse(opt)
  need(options&&Object.getPrototypeOf(options)===Object.prototype,'Expected a JSON object')
  for(const [k,v] of Object.entries(options)){
    need((Object.hasOwn(m.options,k)||['palette','light','seed','angle','flip'].includes(k))&&!['actor','constructor','__proto__','prototype'].includes(k),'Unsupported option '+k)
    need(typeof v==='boolean'||(Number.isFinite(v)&&Math.abs(v)<=10000)||(typeof v==='string'&&v.length<128)||(Array.isArray(v)&&v.length<=64&&v.every(c=>/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))),'Check option value')
  }
  need(m.size[0]*m.size[1]*(m.duration*m.fps+2)<12500000,'Reduce frame size or sampling in a local copy')
  const r=renderFrames(fx,{bg:'none',actor:false,options})
  const sheet=canvas(r.w*r.n,r.h,[0,0,0,0])
  // Copy straight RGBA exactly. Blending onto transparent black would darken edges.
  r.frames.forEach((frame,i)=>{
    for(let j=0;j<r.h;j++)sheet.data.set(frame.clear.subarray(j*r.w*4,(j+1)*r.w*4),(j*r.n+i)*r.w*4)
  })
  const manifest={id,base,options,frame:[r.w,r.h],origin:m.origin,poses:r.n,fps:r.fps,loop:m.loop,seconds:m.duration,
    nominalGameFrames:Math.round(m.duration*60),width:sheet.w,source:'https://github.com/patch-gg/pixelfx',revision:custom?'edited local copy':'5294518ce7c72e48b6100a744596e0acf57f2826',
    review:'Check size, clipping, motion, transparency, pivot, mirrored playback and target texture limits in game.'}
  const files={[base+'_strip'+r.n+'.png']:sheet.png(),'contact.png':contactSheet(fx,r,{max:6,width:760,zoom:1}),
    'fx.json':JSON.stringify(manifest,null,2),'LICENSE-PixelFX.txt':read(join(root,'LICENSE')),
    'load-fragment.gml':'sprite_change_offset("'+base+'", '+m.origin.join(', ')+');\n'}
  if(!m.loop)files['init-fragment.gml']='roa_'+base+' = hit_fx_create(sprite_get("'+base+'"), '+Math.max(1,manifest.nominalGameFrames)+');\n'
  mkdirSync(out)
  for(const [file,data] of Object.entries(files))writeFileSync(join(out,file),data,{flag:'wx'})
  console.log(JSON.stringify(manifest))
}
try{await run()}catch(e){console.error(e.message);process.exitCode=1}finally{if(temp)rmSync(temp,{recursive:true,force:true})}
