const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},querySelectorAll(){return []},addEventListener(){}});
const nodes=new Map(),ctx=vm.createContext({focus:process.argv[3]==='water',starter:Number(process.argv[2]||810),console,assert,nodes,URL,setTimeout(fn){return fn.name==='syncSave'?0:Promise.resolve().then(fn)},setInterval(){},clearTimeout,clearInterval(){},scrollTo(){},addEventListener(){},fetch(){throw Error('unexpected network')},localStorage:{getItem(){},setItem(){}},document:{body:node(),documentElement:node(),querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}}});ctx.window=ctx;
for(const s of fs.readFileSync('index.html','utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!s[1].includes('module')&&!s[1].includes('src='))vm.runInContext(s[2],ctx);
vm.runInContext(`(async()=>{
// Exercise normal wallets, level costs, rewards and income with a simulated clock.
// No free energy. Rotate the lead on loss and train from actual earnings.
let seq=starter;Math.random=()=>((seq=seq*16807%2147483647)/2147483647);
let ticks=1000000000;Date.now=()=>ticks;
cloudReady=true;state={...fresh(),step:3,activeRegion:'alola',alolaVersion:'unified',hallOfFame:{test:true}};
openGalar();pickSinnohStarter(starter);
assert.equal(state.energy,100);assert.ok(!state.admin);
const members=()=>state.team.map(byUid);
let losses=0,wait=0,spent=0,earned=0,refund=0,passive=0,eggs=0;
function train(b,attempt){
 const target=Math.min(levelCap(),b.lv+2+Math.floor(attempt/2)*2);
 const team=members();
 for(let n=0;n<100;n++){
  const order=p=>focus&&b.key==='kabu'&&p.id>=816&&p.id<=818?-1:p.lv;
  const p=team.filter(x=>x.lv<target).sort((x,y)=>order(x)-order(y))[0];
  if(!p)break;
  const c=cost(p.lv);
  const projected=galarTrainingQuote(p,p.lv+1);
  assert.equal(projected.needed,c);
  assert.equal(projected.minutes,Math.max(0,Math.ceil((c-state.energy)*60/currentIncome())));
  if(c>state.energy){
   if(attempt<3)break;
   const ms=Math.ceil((c-state.energy)*3600000/currentIncome())+1;
   wait+=ms;ticks+=ms;const before=state.energy;earn();passive+=state.energy-before;
  }
  const before=state.energy;levelUp(p.uid,1);assert.ok(Math.abs(before-state.energy-c)<.001);
  spent+=c;
  while(GAL.evo[p.id]&&GAL.evo[p.id][1]<=p.lv){const old=p.id;evolve(p.uid);finishEvolution();assert.notEqual(p.id,old)}
 }
 for(const p of team)if(sinnohStage()>=5&&GAL.maxIds.includes(p.id))galarUseSoup(p.id);
}
let totalTurns=0,wins=0;
async function run(b,i=null){

 let retries=0;
 do{
  train(b,retries);const before=state.energy;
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
  if(i===null?sinnohCurrent()!==b:!sinnohSpecialOpen(b)){
   const gain=b.raid?0:b.lv*10;assert.ok(Math.abs(state.energy-before-gain)<.001,b.key);earned+=gain;
   if(i===null)console.log(starter,b.key,b.lv,members().map(x=>x.lv).join('/'),Math.floor(state.energy),currentIncome(),retries,(wait/36e5).toFixed(1));
   break;
  }
  losses++;refund+=b.lv*5;
  assert.ok(Math.abs(state.energy-before-b.lv*5)<.001,b.key);
  state.team.unshift(state.team.pop());
  if(++retries>12)throw Error('Could not beat '+b.key+' with '+state.owned.map(x=>name(x.id)+' Lv.'+x.lv));
 }while(true);
 wins++;
}
for(const b of GAL.story){
 await run(b);
 for(const j of [0,1]){
  const e=GAL.gifts[j];if(sinnohGiftOpen(e))claimSinnohGift(j,GAL.starters.find(x=>!sinnohSeen(x)));
 }
 // Reserve a single hatch per newly unlocked egg after the three starters join.
 if(sinnohStage()>=2&&eggs<GAL.eggs.length&&state.energy>=10){
  const before=state.energy;hatchSinnoh(eggs);assert.equal(before-state.energy,10);eggs++;
 }
 for(const [i,x] of GAL.special.entries())if(sinnohSpecialOpen(x))await run(x,i);
}
assert.equal(wins,50);assert.equal(sinnohStage(),27);assert.equal(state.galarSoup,15);assert.equal(eggs,GAL.eggs.length);
assert.equal(currentIncome(),130);
assert.ok(Math.abs(state.energy-(100+earned+refund+passive-spent-eggs*10))<.01);
console.log('PASS wallet',JSON.stringify({starter,focus,wins,totalTurns,losses,eggs,earned,refund,spent,passive,waitHours:wait/36e5,remaining:state.energy}));
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
