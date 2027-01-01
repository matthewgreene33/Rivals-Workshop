const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync(require('node:path').join(__dirname,'../docs/Rivals-Frame-Desk.html'),'utf8')
class Node{
 constructor(){this.children=[];this.style={};this.value='0'}
 add(x){this.children.push(x)}
 appendChild(x){this.add(x)}
 replaceChildren(){this.children=[]}
 get selectedOptions(){return this.children.filter(x=>x.value===this.value)}
}
const nodes={}
for(const m of html.matchAll(/ id="([^"]+)"/g))nodes[m[1]]=new Node()
nodes.condition.value='hit';nodes.active.value=''
const document={createElement:()=>new Node(),getElementById:id=>nodes[id]}
class Option{constructor(text,value){this.value=value;this.text=text}}
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0]+`
assert.match($('summary').textContent,/Mean 7.67/)
assert.match($('mix').textContent,/Startup 13 · first active 14 · endlag 20 · total open/)
$('ds').value='-2';$('active').value='2';$('active').oninput()
assert.match($('mix').textContent,/first active 12 · endlag 20 · total 33 · FAF 34/)
$('ds').value='-100';calculate();assert.match($('mix').textContent,/Use whole frames/)
$('ds').value='0';$('active').value=''
assert.equal($('rows').children.length,18)
$('rows').children[17].onclick()
assert.equal(a.fighter.value,'hodan')
$('archive').value='1';$('archive').onchange()
assert.match($('summary').textContent,/Mean 7.83/)
for(const m of Object.keys(slots)){
  for(const v of data.metrics){
    $('slot').value=m;$('metric').value=v;draw()
  }
  for(const k of Object.keys(cast)){b.fighter.value=k;b.input.value=m;b.show()}
}
`,{document,Option,assert})
console.log('Frame desk comparison, archive, metrics and all fighter/input pairs passed')
