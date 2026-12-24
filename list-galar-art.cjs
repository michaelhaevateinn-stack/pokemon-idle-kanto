const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},querySelectorAll(){return []},addEventListener(){}});
const nodes=new Map(),ctx=vm.createContext({console,assert,nodes,URL,setTimeout(fn){return fn.name==='syncSave'?0:setTimeout(fn,0)},setInterval(){},clearTimeout,clearInterval(){},scrollTo(){},addEventListener(){},fetch(){throw Error('unexpected network')},localStorage:{getItem(){},setItem(){}},document:{body:node(),documentElement:node(),querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}}});ctx.window=ctx;
for(const s of fs.readFileSync('index.html','utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!s[1].includes('module')&&!s[1].includes('src='))vm.runInContext(s[2],ctx);
const rows=vm.runInContext(`
galarImageGroups().flatMap(([group,items])=>items.map(([label,key])=>{
 const max=key.startsWith('max-'),trainer=key.startsWith('trainer-');
 const id=max?Number(key.slice(4)):Number(key);
 const base=id===10191&&max?892:id;
 const who=trainer?label:name(base);
 const usage=trainer?'会話・対戦・入場':max?'キョダイ技のカットイン':GAL.dexIds.includes(id)?'図鑑・手持ち・育成・対戦':'敵・特殊形態';
 const forms=max?(id===10191?'れんげき':id===892?'いちげき':label):'';
 const extra=trainer?'':max?'max-shiny-'+id+'.png':['shiny-','art-','back-','art-shiny-','back-shiny-'].map(p=>p+id+'.png').join(' / ');
 return [group,who,trainer?'':base,forms,key+'.png',usage,extra,'未収録・代替表示'];
}))`,ctx);
assert.equal(rows.length,233);
assert.equal(new Set(rows.map(row=>row[4])).size,233);
assert.ok(rows.every(r=>r[1]&&!r[1].startsWith('#')));
const headers=['分類','対象','ゲーム内ID','技名または型','必要ファイル名','用途','追加候補（該当時のみ）','正式素材'];
process.stdout.write('\ufeff'+[headers,...rows].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
