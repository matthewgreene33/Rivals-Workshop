// Offline DOM adapter for the strip packing logic. Browser decoding is out of scope.
const fs=require("node:fs"),vm=require("node:vm"),assert=require('node:assert/strict')
const path=require('node:path')
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'../.claude/skills/build-roa-fighter/assets/strip-studio.html'),'utf8')
const nodes={},saved=[]
function node(){const ops=[];return {value:'',getContext:()=>({clearRect(){},fillRect(){},drawImage:(img,x,y)=>ops.push([img.name,x,y])}),toDataURL(){return [ops,this.width,this.height]},click(){saved.push([this.download,this.href])}}}
for(const m of html.matchAll(/ id="([^"]+)"/g))nodes[m[1]]=node()
nodes.name.value='jab'
const context={document:{getElementById:id=>nodes[id],createElement:node},clearInterval, setInterval,createImageBitmap:async f=>f}
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],context)
async function test(){
 const data=['02.png','01.png'].map(name=>({name,width:16,height:20,type:'image/png'}))
 nodes.poses.files=data
 await nodes.poses.onchange()
 assert.equal(nodes.frame.textContent,'1 / 2')
 nodes.next.onclick()
 assert.equal(nodes.frame.textContent,'2 / 2')
 nodes.masks.files=data.slice(1)
 await nodes.masks.onchange()
 assert(nodes.hurt.disabled)
 nodes.masks.files=data
 await nodes.masks.onchange()
 assert(!nodes.hurt.disabled)
 assert(nodes.gml.textContent.includes('"jab_hurt", 8, 19'))
 nodes.art.onclick()
 nodes.hurt.onclick()
 for(const [i,fn] of ['jab_strip2.png','jab_hurt_strip2.png'].entries()){
   assert.deepEqual(saved[i],[fn,[[['01.png',0,0],['02.png',16,0]],32,20]])
 }
 nodes.poses.files=[data[0],{...data[1],width:12}]
 await nodes.poses.onchange()
 assert(nodes.art.disabled&&nodes.hurt.disabled)
 assert.match(nodes.msg.textContent,/mismatch/)
 console.log('Strip layout, frame navigation, masks, naming and size checks passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
