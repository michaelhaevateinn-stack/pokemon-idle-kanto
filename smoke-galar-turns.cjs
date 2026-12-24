const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},querySelectorAll(){return []},addEventListener(){}});
const nodes=new Map(),ctx=vm.createContext({console,assert,nodes,URL,setTimeout(fn){return fn.name==='syncSave'?0:setTimeout(fn,0)},setInterval(){},clearTimeout,clearInterval(){},scrollTo(){},addEventListener(){},fetch(){throw Error('unexpected network')},localStorage:{getItem(){},setItem(){}},document:{body:node(),documentElement:node(),querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}}});ctx.window=ctx;
for(const s of fs.readFileSync('index.html','utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!s[1].includes('module')&&!s[1].includes('src='))vm.runInContext(s[2],ctx);
vm.runInContext(`(async()=>{
// Resolve every fight using the real move, switch, damage and reward handlers.
// A test clock funds training, and the team is trained to the current cap.
// Enemy stats/HP, win conditions and unlock flags are never modified.
let seq=73;Math.random=()=>((seq=seq*16807%2147483647)/2147483647);
let ticks=1000000000;Date.now=()=>ticks;
cloudReady=true;state={...fresh(),step:3,activeRegion:'alola',alolaVersion:'unified',hallOfFame:{test:true}};
openGalar();pickSinnohStarter(810);
const train=()=>{
 ticks+=86400000*30;earn();
 for(const p of state.owned){
  if(![810,811,812,813,814,815,816,817,818].includes(p.id))continue;
  levelUp(p.uid,levelCap()-p.lv);
  while(GAL.evo[p.id]&&GAL.evo[p.id][1]<=p.lv){evolve(p.uid);finishEvolution()}
  if(sinnohStage()>=5&&GAL.maxIds.includes(p.id))galarUseSoup(p.id);
 }
};
let totalTurns=0,wins=0;
async function run(b,i=null){
 train();
 let retries=0;
 do{
  if(i===null)await startSinnohBattle();else await startSinnohSpecial(i);
  assert.equal(battle?.boss,b);
  beginGymBattle();while(battle.busy)await battleWait(1);
  for(let n=0;battle&&n<120;n++){
   if(battle.awaitingVictorySwitch){await chooseVictorySwitch(-1);continue}
   if(battle.awaitingReplacement){await chooseFaintedReplacement(nextAlive(battle.allies));continue}
   const a=activeMon('allies'),e=activeMon('enemies');
   if(!galarMaxReason(battle,a))toggleGalarMax(a.id);
   const moves=idleBattleMoves(a);
   const scores=moves.map(m=>{
    if(idleMoveOnCooldown(a,m)||idleSoundBlocked(a,m))return -100;
    const move=galarPreview(battle,a,m)||m;
    if(move.category==='status')return -1;
    if(['u-turn','volt-switch','flip-turn'].includes(move.slug))return 0;
    return (move.power||1)*(a.types.includes(move.type)?1.5:1)*eff(move,e);
   });
   const j=scores.indexOf(Math.max(...scores));
   const action=playerAttack(j);
   while(battle?.busy&&!battle.awaitingReplacement&&!battle.awaitingVictorySwitch){
    if(battle.movePivot)chooseMovePivot(-1);
    await battleWait(1);
   }
   await action;totalTurns++;
  }
  assert.equal(battle,null,'battle did not end: '+b.key);
  if(i===null?sinnohCurrent()!==b:!sinnohSpecialOpen(b))break;
  state.team.unshift(state.team.pop());
  if(++retries>6)throw Error('Could not beat '+b.key+' with '+state.owned.map(x=>name(x.id)+' Lv.'+x.lv));
 }while(true);
 wins++;
}
for(const b of GAL.story){
 await run(b);
 for(const j of [0,1]){
  const e=GAL.gifts[j];if(sinnohGiftOpen(e))claimSinnohGift(j,GAL.starters.find(x=>!sinnohSeen(x)));
 }
 for(const [i,x] of GAL.special.entries())if(sinnohSpecialOpen(x))await run(x,i);
}
assert.equal(wins,50);assert.equal(sinnohStage(),27);assert.equal(state.galarSoup,15);
assert.equal(currentIncome(),130);
console.log('PASS:',wins,'battles,',totalTurns,'attacks, real damage, trained to level cap');
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
