// Full battle loops. Only prompts, animations and idle time are automated; no victory shortcuts.
require('./idle-vm.cjs')(run);
async function run(){
 showMovePivotPicker=()=>chooseMovePivot(-1);
 for(const starter of PAL.starters){
  let seed=starter,losses=0,turns=0,elapsed=0,allyTera=0,foeTera=0,special=0,shifts=0;
  Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  cloudLoad({uid:'sim'},{...fresh(),player:'テスト',step:3,activeRegion:'galar',regions:{walletsMigrated:true},galarStage:22,starter:810,hallOfFame:{test:true}});
  openPaldea();pickSinnohStarter(starter);
  const starters=[own(starter)];
  for(let i=0;i<3;i++)hatchSinnoh(0);
  function train(p,lv){
   lv=Math.min(levelCap(),lv);
   if(p.lv<lv){
    const need=(lv*(lv+1)-p.lv*(p.lv+1))/2;
    if(need>state.energy){
     const h=Math.ceil((need-state.energy)/currentIncome());
     elapsed+=h;state.last-=3600000*h;earn(true);
    }
    levelUp(p.uid,lv-p.lv);assert.equal(p.lv,lv);
   }
   while(PAL.evo[p.id]&&p.lv>=PAL.evo[p.id][1]&&state.energy>=50){
    const id=p.id;evolve(p.uid);finishEvolution();assert.notEqual(p.id,id);
   }
  }
  async function challenge(b,index){
   const stage=sinnohStage();
   for(let attempt=0;attempt<9;attempt++){
    const party=[...new Set([...starters,...state.owned])].slice(0,3);
    for(const p of party)train(p,b.lv+attempt*3);
    if(attempt)party.push(...party.splice(0,attempt%3));
    state.team=party.map(p=>p.uid);
    if(index!=null)await startSinnohSpecial(index);else await startSinnohBattle();
    const current=battle;assert(current&&current.boss===b);
    current.awaitingIntro=false;await battleIntro(current);assert(!current.busy);
    let count=0;
    while(battle){
     if(++count>70)throw Error(JSON.stringify([b.name,attempt,battle.turn,battle.log.slice(-6),activeMon('allies').moves.map(m=>m.slug)]));
     if(battle.awaitingVictorySwitch){await chooseVictorySwitch(-1);continue}
     if(battle.awaitingReplacement){await chooseFaintedReplacement(nextAlive(battle.allies));continue}
     assert(!battle.busy);
     const a=activeMon('allies'),d=activeMon('enemies');
     const moves=idleBattleMoves(a);
     const scores=moves.map(m=>{
      if(moveConditionLocked(a,m)||idleSoundBlocked(a,m)||idleMoveOnCooldown(a,m)||m.slug==='double-shock'&&!a.types.includes('electric'))return -1;
      const bonus=!palTeraReason(battle,a,d,m)?2:1;
      return m.category==='status'?0:m.power*(m.accuracy||100)/100*eff(m,d)*bonus*(a.types.includes(m.type)?1.5:1)*(m.minHits||1);
     });
     const best=Math.max(...scores),mi=scores.indexOf(best);
     if(best<=0&&battle.allies.some((p,i)=>i!==battle.ai&&p.hp>0&&p.moves.some(m=>m.power&&eff(m,d)))){
      shifts++;await switchPoke(battle.allies.findIndex((p,i)=>i!==battle.ai&&p.hp>0&&p.moves.some(m=>m.power&&eff(m,d))));
     }else{
      if(!palTeraReason(battle,a,d,moves[mi]))palToggle();
      await playerAttack(mi);
     }
     turns++;
    }
    allyTera+=Number(!!current.palUsed);foeTera+=Number(!!current.palEnemyUsed);
    if(index!=null?!sinnohSpecialOpen(b):sinnohStage()===stage+1)return;
    losses++;
   }
   throw Error('Could not defeat '+b.name+' with '+starter);
  }
  for(let n=0;n<=41;n++){
   for(const [i,g] of PAL.gifts.entries()){
    if(!sinnohGiftOpen(g))continue;
    const id=g.starterPool?PAL.starters.find(x=>!sinnohSeen(x)):g.id;
    claimSinnohGift(i,id);if(g.starterPool)starters.push(own(id));
   }
   for(const [i,b] of PAL.special.entries())if(sinnohSpecialOpen(b)){
    await challenge(b,i);assert(own(b.id));special++;
   }
   if(n<41)await challenge(sinnohCurrent());
  }
  assert.equal(sinnohStage(),41);assert.equal(special,8);
  assert(allyTera&&foeTera);assert(own(1025));assert(state.hallOfFame);
  console.log('PASS campaign',starter,JSON.stringify({victories:49,losses,turns,allyTera,foeTera,shifts,simulatedIdleHours:elapsed,energy:Math.floor(state.energy)}));
 }
}
