const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},querySelectorAll(){return []},addEventListener(){}});
const nodes=new Map(),ctx=vm.createContext({console,assert,nodes,URL,setTimeout(fn){return fn.name==='syncSave'?0:setTimeout(fn,0)},setInterval(){},clearTimeout,clearInterval(){},scrollTo(){},addEventListener(){},fetch(){throw Error('unexpected network')},localStorage:{getItem(){},setItem(){}},document:{body:node(),documentElement:node(),querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}}});ctx.window=ctx;
for(const s of fs.readFileSync('index.html','utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!s[1].includes('module')&&!s[1].includes('src='))vm.runInContext(s[2],ctx);
vm.runInContext(`(async()=>{
Math.random=()=>0.42;
cloudReady=true;state={...fresh(),step:3,energy:245,activeRegion:'unova'};assert.equal(kalosUnlocked(),false);openKalos();assert.equal(activeRegionKey(),'unova');state.hallOfFame={test:true};openKalos();assert.equal(activeRegionKey(),'kalos');
assert.match(nodes.get('#modalContent').innerHTML,/サナ/);pickSinnohStarter(650);hatchSinnoh(0);
assert.ok(state.owned.every(p=>p.lv===10));assert.equal(KAL.gyms.map(g=>g.lv).join(','),'10,15,20,25,30,35,40,45');
for(const b of KAL.story){
 assert.equal(sinnohCurrent(),b);assert.match(renderSinnohStory(),new RegExp(b.name));
 if(b.key==='tower-trial'){
  await startSinnohBattle();assert.equal(battle,null);
  claimSinnohGift(2,448);assert.equal(kalosTowerReady(),true);
  if(!state.team.includes(own(448).uid))state.team.at(-1) && (state.team[state.team.length-1]=own(448).uid);
 }
 await startSinnohBattle();assert.equal(battle.boss,b);assert.equal(battle.enemies.length,b.team.length);
 beginGymBattle();while(battle.busy)await battleWait(1);
 if(b.key==='viola'){
  const i=idleBattleMoves(activeMon('allies')).findIndex(m=>m.slug==='vine-whip');
  assert.ok(i>=0);const hp=activeMon('enemies').hp;await playerAttack(i);assert.ok(activeMon('enemies').hp<hp);
 }
 if(b.mega){for(let j=0;j<2;j++){activeMon('enemies').hp=0;endCheck()}assert.equal(activeMon('enemies').id,b.mega)}
 if(b.key==='tower-trial'||b.key==='diantha'){
  battle.awaitingVictorySwitch=false;battle.ai=battle.allies.findIndex(p=>p.id===448);
  assert.match(renderBattle(),/メガシンカ！/);megaEvolveKalos();assert.equal(activeMon('allies').id,10059);
  assert.equal(kalosMegaReady(battle,activeMon('allies')),false);
 }
 for(const enemy of battle.enemies)enemy.hp=0;assert.equal(endCheck(),true);
}
assert.ok(state.hallOfFame.team.some(p=>p.id===448));assert.ok(!state.hallOfFame.team.some(p=>p.id===10059));assert.equal(currentIncome(),100);
assert.match(hallRecordHtml(),/カロス でんどういり/);showKalosEpilogue();assert.match(nodes.get('#modalContent').innerHTML,/フラエッテ/);
for(let i=0;i<KAL.special.length;i++){const b=KAL.special[i];assert.equal(sinnohSpecialOpen(b),true);await startSinnohSpecial(i);winSinnohBattle();assert.ok(own(b.id));assert.equal(sinnohSpecialOpen(b),false)}
const reach=new Set([...KAL.starters,...KAL.eggs.flatMap(e=>e.ids),...KAL.gifts.map(e=>e.id),...KAL.special.map(e=>e.id)]);
for(let i=0;i<3;i++)for(const [a,[b]] of Object.entries(KAL.evo))if(reach.has(+a))reach.add(b);
assert.deepEqual(Array.from({length:72},(_,i)=>i+650).filter(i=>!reach.has(i)),[]);
state.regions.sinnohSave={...fresh(),hallOfFame:{test:true}};openUnova();assert.equal(activeRegionKey(),'unova');assert.equal(Math.floor(state.energy),245);openKalos();assert.equal(sinnohBadges(),8);
console.log('Kalos flow, Megas, parade, 72 acquisition paths, save isolation: PASS');
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
