// Offline test of the actual entry point, without credentials, storage or network.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
module.exports=function execute(run,source){
const nodes=new Map(), node=()=>({innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},querySelectorAll(){return []},addEventListener(){}});
const ctx=vm.createContext({console,assert,URL,queueMicrotask,nodes,setTimeout(fn){return fn.name==='syncSave'?0:(queueMicrotask(fn),0)},clearTimeout,setInterval(){},clearInterval(){},addEventListener(){},scrollTo(){},confirm:()=>true,
 localStorage:{getItem(){},setItem(){}},fetch(){throw Error('Unexpected fetch')},
 document:{body:node(),documentElement:node(),querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}}});
ctx.window=ctx;
const html=source||fs.readFileSync('index.html','utf8');
for(const [,attr,body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
 if(attr.includes('module'))continue;
 const file=attr.match(/src="\.\/(paldea\/\w+\.js)/)?.[1];
 vm.runInContext(file?fs.readFileSync(file,'utf8'):body,ctx,{filename:file||'index.html'});
}
return vm.runInContext('('+run.toString()+')()',ctx);
}
