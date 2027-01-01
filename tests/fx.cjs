const fs=require('node:fs'),{join}=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{execFileSync,spawnSync}=require('node:child_process')
const skill=process.env.ROA_TEST_PATH||join(__dirname,'../.claude/skills/build-roa-fighter')
const file=join(skill,'scripts/fx.mjs'),tmp=fs.mkdtempSync(join(os.tmpdir(),'fx-check-'))
const run=(...args)=>execFileSync(process.execPath,[file,...args],{encoding:'utf8'})
try{
 assert.equal(run('list').trim().split('\n').length,244)
 const local=join(tmp,'source')
 run('unpack',local)
 for(const [id,basename] of [['fire/torch','fx_torch'],['ice/snowflake-burst','fx_snow']]){
   const folder=join(tmp,basename)
   const d=JSON.parse(run('export',id,folder,basename,'{}',...(basename==='fx_snow'?[local]:[])))
   assert.equal(fs.existsSync(join(folder,'init-fragment.gml')),!d.loop)
   const image=join(folder,basename+'_strip'+d.poses+'.png')
   const size=execFileSync(process.env.PYTHON||'python3',['-c','import sys,pathlib; sys.path.insert(0,sys.argv[1]);import workshop; print(*workshop.png_size(pathlib.Path(sys.argv[2])))',join(skill,'scripts'),image],{encoding:'utf8'})
   assert.equal(size.trim(),d.frame[0]*d.poses+' '+d.frame[1])
 }
 assert.notEqual(spawnSync(process.execPath,[file,'unpack',local]).status,0)
 assert.notEqual(spawnSync(process.execPath,[file,'export','fire/torch',join(tmp,'bad'),'../bad']).status,0)
 console.log('244 definitions, edited-source path, PNG strips, loop/one-shot and destination guards passed')
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
