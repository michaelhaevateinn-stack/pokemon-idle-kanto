const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},querySelectorAll(){return []},addEventListener(){}});
const nodes=new Map(),ctx=vm.createContext({console,assert,nodes,URL,setTimeout(fn){return fn.name==='syncSave'?0:setTimeout(fn,0)},setInterval(){},clearTimeout,clearInterval(){},scrollTo(){},addEventListener(){},fetch(){throw Error('unexpected network')},localStorage:{getItem(){},setItem(){}},document:{body:node(),documentElement:node(),querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}}});ctx.window=ctx;
for(const s of fs.readFileSync('index.html','utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!s[1].includes('module')&&!s[1].includes('src='))vm.runInContext(s[2],ctx);
vm.runInContext(`(async()=>{
cloudReady=true;state={...fresh(),step:3,activeRegion:'galar',galarStage:27,galarMax:[...GAL.maxIds]};
let count=0,empty=0;
const cases=GAL.dexIds.map(id=>({id}));
cases.push({id:888,crowned:true},{id:889,crowned:true},{id:898,ride:10193},{id:898,ride:10194});
const mon=(id,uid)=>({uid,id,auto:true,lv:100,moves:[],shiny:false});
state.owned=[mon(896,'horse1'),mon(897,'horse2')];
for(const [i,info] of cases.entries()){
 const p={...mon(info.id,'target'),...info};
 state.owned[2]=p;
 const id=galarForm(p);
 const levels=new Set([100,90,70,65,50,40,35,30,20,15,10]);
 for(const lv of levels){
  p.lv=lv;
  const unit=await fighter(p.id,lv,p.uid);
  await editMoves(p.uid);
  assert.ok(nodes.get('#modalContent').innerHTML.includes(name(id)),id);
  const offered=window._moveList;
  if(!offered.length){empty++;continue}
  assert.ok(!nodes.get('#modalContent').innerHTML.includes('Lv.0で おぼえる'));
  assert.equal(window._moveSelected.join(','),unit.moves.map(m=>m.slug).join(','),id+' Lv.'+lv);
  assert.equal(new Set(window._moveSelected).size,window._moveSelected.length);
  assert.ok(unit.moves.length<=4);
  for(const key of galarMaxFor(unit)){
   if(offered.some(m=>galarMatches(m,key)))assert.ok(unit.moves.some(m=>galarMatches(m,key)),key+' Lv.'+lv);
  }
  count++;
 }
}
const groups=galarImageGroups(),files=groups.flatMap(([,xs])=>xs);
for(const [title,key] of files){
 assert.ok(title&&!title.startsWith('#'),[title,key].join());
 assert.equal(galarFileKey(key+'.png'),key);
}
assert.equal(new Set(files.map(x=>x[1])).size,files.length);
console.log('PASS picker = battle',count,'loadouts,',empty,'without selectable moves;',files.length,'mapped artwork slots');
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
