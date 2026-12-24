const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},querySelectorAll(){return []},addEventListener(){}});
const nodes=new Map(),ctx=vm.createContext({console,assert,nodes,URL,setTimeout(fn){return fn.name==='syncSave'?0:setTimeout(fn,0)},setInterval(){},clearTimeout,clearInterval(){},scrollTo(){},addEventListener(){},fetch(){throw Error('unexpected network')},localStorage:{getItem(){},setItem(){}},document:{body:node(),documentElement:node(),querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}}});ctx.window=ctx;
for(const s of fs.readFileSync('index.html','utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!s[1].includes('module')&&!s[1].includes('src='))vm.runInContext(s[2],ctx);
vm.runInContext(`(async()=>{
Math.random=()=>0.42;
let stamp=100000000000; Date.now=()=>stamp;
const resume=()=>cloudLoad({uid:'fixture'},JSON.parse(JSON.stringify(state)));
cloudLoad({uid:'fixture'},{...fresh(),player:'テスト',step:3,energy:245,activeRegion:'alola',alolaStage:0,alolaVersion:'unified',zCrystals:[],regions:{walletsMigrated:true,kalosSave:{...fresh(),hallOfFame:{test:true}}}});
assert.equal(galarUnlocked(),false);openGalar();assert.equal(activeRegionKey(),'alola');
state.hallOfFame={test:true};openGalar();
assert.equal(activeRegionKey(),'galar');assert.equal(state.energy,100);
assert.match(nodes.get('#modalContent').innerHTML,/ダンデ/);
pickSinnohStarter(810);assert.equal(currentIncome(),1);
assert.equal(GAL.dexIds.length,108);assert.equal(new Set(GAL.dexIds).size,108);
assert.equal(GAL.maxIds.length,18);assert.equal(GAL.special.filter(x=>x.raid).length,14);
assert.ok(GAL.eggs.every(e=>e.ids.length>=3&&e.ids.length<=5));
assert.equal(GAL.story.map(b=>b.lv).join(','),'10,15,20,25,30,35,35,40,45,45,50,55,55,57,57,59,59,61,61,63,65,70,75,80,80,85,90');
assert.equal(GAL.income.join(','),'1,4,10,15,21,26,32,38,43,48,52,56,60,64,68,72,76,81,86,91,96,100,105,110,115,120,125,130');
for(const id of GAL.dexIds){
 assert.ok(!name(id).startsWith('#'),id);
 assert.ok(galarDexHint(id),id);
 assert.ok((await learnable(id,100,'sword-shield',true)).length>0,'no moves '+id);
}
for(const b of [...GAL.story,...GAL.special])for(const id of b.team){
 assert.ok(GAL_DATA.pokemon[id],id);assert.ok(ownedLoadedTypes(id).length,id);
 assert.ok(!name(id).startsWith('#'),id);
}
const initial=state.energy;hatchSinnoh(1);assert.equal(state.energy,initial);
stamp+=3600000;earn();assert.equal(state.energy,101);
// Reload, switch away for two hours and return at the same timestamp.
resume();assert.equal(state.energy,101);
openAlola();const alolaWallet=state.energy,alolaRate=currentIncome();
stamp+=2*3600000;openGalar();assert.equal(state.energy,103);
assert.equal(state.regions.alolaSave.energy,alolaWallet+alolaRate*2);
resume();earn();save();assert.equal(state.energy,103);
console.log('Idle income for two regions, reload and repeated save PASS');
function collect(){
 for(const [i,e] of GAL.eggs.entries()){
  if(i>sinnohStage())continue;
  for(let tries=0;tries<6&&!eggComplete(e);tries++)hatchSinnoh(i);
  assert.ok(eggComplete(e),e.name);
 }
 for(const [i,e] of GAL.gifts.entries()){
  if(!sinnohGiftOpen(e))continue;
  const id=e.starterPool?GAL.starters.find(s=>!sinnohSeen(s)):e.id;
  openSinnohGift(i);claimSinnohGift(i,id);assert.ok(own(id),id);
  const n=state.owned.length;claimSinnohGift(i,id);assert.equal(state.owned.length,n);
 }
}
function evolveAll(){
 for(const p of state.owned){
  p.lv=100;
  for(let j=0;j<3&&GAL.evo[p.id];j++){
   const old=p.id,to=(GAL.branch[old]||[GAL.evo[old]]).find(([id])=>!sinnohSeen(id))?.[0];
   assert.ok(to,old);
   evolve(p.uid,to);finishEvolution();assert.equal(p.id,to,old+' -> '+to);
  }
 }
}
collect();
assert.ok(state.owned.every(p=>p.lv===10));assert.equal(state.owned.length,4);
console.log('Galar data, offline species, unlock and opening eggs PASS');
for(const [index,b] of GAL.story.entries()){
 assert.equal(sinnohCurrent(),b);assert.ok(renderStory().includes(b.name));assert.ok(renderHome().includes('ガラル'));
 assert.doesNotMatch(renderAdventure(),/undefined/);
 assert.doesNotMatch(renderEggs(),/undefined/);
 assert.doesNotMatch(renderDex(),/undefined/);
 await startSinnohBattle();assert.equal(battle.boss,b);assert.equal(battle.enemies.length,b.team.length);
 if(b.maxId)assert.ok(galarEnemyMove(battle,battle.enemies.at(-1),{}).galarMax,b.key);
 beginGymBattle();while(battle.busy)await battleWait(1);
 if(index===0){
  const a=activeMon('allies'),e=activeMon('enemies'),i=a.moves.findIndex(m=>m.power);
  assert.ok(i>=0);const hp=e.hp;await playerAttack(i);assert.ok(e.hp<hp);
 }
 const wallet=state.energy;stamp+=3600000;
 for(const enemy of battle.enemies)enemy.hp=0;
 assert.equal(endCheck(),true);assert.equal(battle,null);assert.equal(sinnohStage(),index+1);
 assert.equal(state.energy,wallet+GAL.income[index]+b.lv*10+(b.bonusEnergy||0),'old rate at '+b.key);
 const paid=state.energy;stamp+=3600000;earn();earn();
 assert.equal(state.energy,paid+GAL.income[index+1],'new rate at '+b.key);
 assert.equal(currentIncome(),GAL.income[index+1]);
 if(index===4)assert.equal(state.galarSoup,3);
 if(index===20){assert.equal(state.hallOfFame.team.length,3);assert.match(hallRecordHtml(),/ガラル でんどういり/)}
 collect();
 if(index===21){
  assert.equal(galarCount(10164),2);const kub=own(891);evolve(kub.uid);assert.equal(kub.id,891);
 }
 for(const [i,x] of GAL.special.entries()){
  if(!sinnohSpecialOpen(x))continue;
  const oldEnergy=state.energy,soup=state.galarSoup,n=state.owned.length;
  await startSinnohSpecial(i);assert.equal(battle.boss,x);
  if(x.raid){
   const e=activeMon('enemies');
   assert.equal(e.barrier,2);assert.equal(galarHit(e,{},100),25);assert.equal(e.barrier,1);
   assert.equal(galarHit(e,{},100),25);assert.equal(e.barrier,0);
   assert.ok(galarEnemyMove(battle,e,{}).galarMax,x.name);
  }
  winSinnohBattle();
  if(x.raid){
   assert.equal(state.owned.length,n);assert.equal(state.energy,oldEnergy);assert.equal(state.galarSoup,soup+1);
  }else assert.ok(own(x.id));
  assert.equal(sinnohSpecialOpen(x),false);await startSinnohSpecial(i);assert.equal(battle,null);
 }
 if(index===20){
  const snapshot=JSON.parse(JSON.stringify(state));evolveAll();
  assert.equal(galarDexCount(),94);state=snapshot;
 }
 if(index%5===0)resume();
}
assert.equal(currentIncome(),130);assert.equal(state.galarSoup,18);
assert.equal(sinnohBadges(),10);assert.equal(sinnohStage(),27);
assert.equal(own(893),undefined);evolveAll();
assert.equal(galarDexCount(),107);collect();assert.equal(galarDexCount(),108);
assert.ok(state.seen.every(id=>GAL.dexIds.includes(id)));
console.log('27 story wins, 14 raids, 9 legends, 94 + 14 species, no duplicate rewards PASS');
for(const id of GAL.maxIds){
 assert.ok(own(id),id);const old=state.galarSoup;galarUseSoup(id);galarUseSoup(id);assert.equal(state.galarSoup,old-1);
 const a=await fighter(id,100,own(id).uid);
 for(const k of galarMaxFor(a)){
  const attackMove=a.moves.find(m=>galarMatches(m,k));
  assert.ok(attackMove,'no max base move '+k+' '+a.moves.map(m=>m.name));
  const b={allies:[a],ai:0,turn:1};assert.equal(galarMaxReason(b,a),'');
  b.maxPreview=k;assert.equal(galarPreview(b,a,attackMove).name,GAL_MAX[k][0]);
  b.playerMaxUsed=true;assert.match(galarMaxReason(b,a),/もう/);
 }
}
assert.equal(state.galarSoup,0);
for(const id of [888,889]){
 galarCrown(id);assert.equal((await fighter(id,90,own(id).uid)).id,id+9300);
}
galarRide(10193);assert.equal(galarForm(own(898)),10193);
galarRide(10194);assert.equal((await fighter(898,90,own(898).uid)).id,10194);
resume();assert.equal(state.galarMax.length,18);assert.equal(sinnohStage(),27);
const energy=state.energy;openAlola();assert.equal(state.energy,245+100*(1+2+2*GAL.story.length));assert.equal(state.seen.length,0);
stamp+=2*3600000;openGalar();assert.equal(state.energy,energy+260);
assert.equal(galarForm(own(898)),10194);assert.ok(own(888).crowned);
assert.equal(sinnohNoticeCount(),0);
console.log('All 18 soup unlocks, both Urshifu moves, permanent forms, resume and wallet isolation PASS');

// Earn using the appropriate regional rate. No actual cloud writes.
assert.equal(energyGiftTarget(state,'galar').path,'save.energy');
assert.equal(energyGiftTarget(state,'alola').path,'save.regions.alolaSave.energy');
for(const key of ['kanto','johto','hoenn','sinnoh','unova','kalos','alola']){
 const saveKey=key+'Save';
 state.regions[saveKey]={...fresh(),step:3,johtoStage:JOHTO_ORDER.length,energy:154,player:'テスト',hallOfFame:{test:true},alolaVersion:'unified'};
}
for(const key of ['kanto','johto','hoenn','sinnoh','unova','kalos','alola']){
 enterRegion(key);assert.equal(activeRegionKey(),key);
 assert.equal(state.energy,154);assert.equal(state.owned.length,0);
 assert.ok(renderTitle().includes('ガラル'));
 openGalar();assert.equal(galarDexCount(),108);assert.equal(currentIncome(),130);
}
console.log('Seven legacy region snapshots and wallet destinations PASS');
// Make both a voluntary switch and a healing item trigger the opposing raid move exactly once.
const raid=GAL.special[0];
for(const action of ['potion','switch']){
 delete state.events['ss_'+raid.key];
 await startSinnohSpecial(0);beginGymBattle();while(battle.busy)await battleWait(1);
 if(action==='switch')await switchPoke(1);else await useBattlePotion(0);
 assert.ok(battle.enemyMaxUsed,action);assert.ok(!battle.busy);
 assert.equal(galarEnemyMove(battle,battle.enemies[0],{}).galarMax,undefined);
 battle=null;
}
console.log('Raid attacks on switch and potion turns PASS');
const missing={id:812,moves:[{slug:'tackle',power:40,type:'normal',category:'physical'}]};
assert.match(galarMaxReason({},missing),/くさ/);
state.galarMax=[];
assert.match(galarMaxReason({},missing),/ダイスープ/);
console.log('Missing base move and soup lock messages PASS');
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
