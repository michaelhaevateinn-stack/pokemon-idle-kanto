require('./idle-vm.cjs')(run);
async function run(){
 const dump=()=>JSON.parse(JSON.stringify(state)),user={uid:'local'};
 let seed=187;Math.random=()=>((seed=(seed*16807)%2147483647)/2147483647);
 const old=()=>({...fresh(),player:'旅人',step:3,activeRegion:'galar',regions:{walletsMigrated:true,alolaSave:{hallOfFame:{}}},galarStage:21,galarMax:[815],galarSoup:1,starter:813,owned:[{id:815,lv:65,uid:'a',moves:[],auto:true}],team:['a'],seen:[813,814,815]});
 cloudLoad(user,old());openPaldea();assert(isGalar());assert(!state.regions.paldeaSave);
 const seen=new Set([...PAL.starters,...PAL.eggs.flatMap(e=>e.ids),...PAL.gifts.map(e=>e.id).filter(Boolean),...PAL.special.map(e=>e.id),...Object.keys(PAL.parents).map(Number)]);
 assert.equal(seen.size,124);assert.deepEqual([...seen].sort(),[...PAL.dexIds].sort());
 assert.equal(PAL.eggs.flatMap(e=>e.ids).length,new Set(PAL.eggs.flatMap(e=>e.ids)).size);
 assert.equal(PAL.gyms.length,8);assert.equal(PAL.story.filter(b=>b.titan).length,5);
 assert.equal(PAL.story.filter(b=>b.star).length,5);assert.equal(PAL.special.length,8);
 assert.equal(PAL.special.filter(b=>b.shrine).length,4);
 assert.equal(PAL.story.length,41);
 assert(PAL.gifts.every(g=>g.before&&g.where&&g.unlockHint));
 const menu=()=>nodes.get('#modalContent').innerHTML;
 for(const starter of PAL.starters){
  cloudLoad(user,{...old(),galarStage:22,hallOfFame:{test:true}});openPaldea();
  assert(isPaldea());assert.match(menu(),/クラベル/);assert.equal(state.energy<101,true);
  pickSinnohStarter(starter);assert.equal(state.owned.length,1);assert.equal(own(starter).lv,10);
  assert.equal(currentIncome(),1);assert.equal(state.galarMax,undefined);
  assert.deepEqual(state.regions.galarSave.galarMax,[815]);
  let prev=0;const caught=new Set();const levels=[];
  for(let n=0;n<=41;n++){
   assert.equal(sinnohStage(),n);assert.equal(currentIncome(),n?n*5:1);assert(currentIncome()>prev);prev=currentIncome();
   for(const f of [renderHome,renderTeam,renderDex,renderStory,renderEggs,renderAdventure]){
    const text=f();assert(!/undefined|NaN|#\d{4} /.test(text.replace(/#[a-fA-F0-9]{3,8}/g,'')),f.name+' '+n);
   }
   for(const id of PAL.dexIds)assert(dexAcquisition(id),id+' no acquisition hint');
   for(const [i,g] of PAL.gifts.entries()){
    if(!sinnohGiftOpen(g))continue;
    assert.equal(g.n,n);openSinnohGift(i);assert(menu().includes('Lv.'+g.lv));
    const id=g.starterPool?PAL.starters.filter(x=>!sinnohSeen(x)).at(-1):g.id;
    if(g.starterPool){claimSinnohGift(i,starter);assert(sinnohGiftOpen(g));levels.push(g.lv)}
    claimSinnohGift(i,id);assert.equal(own(id)?.lv,g.lv, 'gift '+id);
    const l=state.owned.length;claimSinnohGift(i,id);assert.equal(state.owned.length,l);
    assert(!sinnohGiftOpen(g));
   }
   if(n===13){assert(palCoinReady());assert(palEvolutionGate(999));palCoins();assert(!palCoinReady())}
   for(const [i,egg] of PAL.eggs.entries()){
    if(egg.island>n){
     const l=state.owned.length;hatchSinnoh(i);assert.equal(state.owned.length,l);continue;
    }
    let max=egg.ids.length+1;
    while(!eggComplete(egg)){
     const count=state.owned.length;assert(max-- >0,'egg '+i);
     hatchSinnoh(i);assert.equal(state.owned.length,count+1);assert.equal(state.owned.at(-1).lv,egg.lv);
    }
    const v=state.energy;hatchSinnoh(i);assert.equal(state.energy,v);
   }
   if(n===4){assert.equal(palCountCharcadet(),2);evolve(own(935).uid,936);assert(!own(936))}
   if(n===8){
    for(const next of [936,937]){
     const uid=own(935).uid;evolve(uid,next);finishEvolution();assert.equal(byUid(uid).id,next);
     if(next===936){evolve(own(935).uid,936);assert(own(935))}
     assert(eggComplete(PAL.eggs[4]));
    }
   }
   if(n===31){evolve(own(1011).uid);assert(own(1011))}
   if(n===34){
    for(const id of PAL_MASKS){
     const p=own(1017);palSetMask(p.uid,id);assert.equal(partySpecies(p),id);
     const mon=await fighter(1017,p.lv,p.uid);assert.equal(mon.id,id);assert.deepEqual(mon.types,PAL_DATA.pokemon[id].types);
     assert.equal((await learnable(id,80)).find(m=>m.slug==='ivy-cudgel').type,mon.types.at(-1));
    }
   }
   for(const mon of state.owned){
    let evo;
    while((evo=PAL.evo[mon.id])&&mon.id!==935&&!palEvolutionGate(mon.id)&&mon.lv>=evo[1]&&state.energy>=50){
     const next=evo[0];evolve(mon.uid);finishEvolution();assert.equal(mon.id,next,'evolution '+mon.id);
    }
    assert(PAL.dexIds.includes(mon.id));
   }
   for(const [i,b] of PAL.special.entries()){
    if(!sinnohSpecialOpen(b))continue;
    await startSinnohSpecial(i);assert.equal(battle.boss,b);assert.equal(battle.enemies.length,1);
    assert(battle.enemies[0].palBoss);winSinnohBattle();assert.equal(own(b.id).lv,b.lv);assert(!sinnohSpecialOpen(b));assert.equal(sinnohStage(),n);
    const l=state.owned.length;await startSinnohSpecial(i);assert(!battle);assert.equal(state.owned.length,l);caught.add(b.key);
   }
   if([1,4,8,27,34,39,41].includes(n)){
    const data=dump();cloudLoad(user,data);openPaldea();assert.equal(sinnohStage(),n);
    if(n===34)assert.equal(partySpecies(own(1017)),10275);
   }
   const b=sinnohCurrent();
   if(n===41){assert(!b);break}
   assert.equal(b.team.length,b.wild&&b.n!==33?1:3);assert.equal(new Set(b.team).size,b.team.length);
   await startSinnohBattle();
   assert(battle&&battle.boss===b,b.name);assert.equal(battle.enemies.length,b.team.length);
   for(const foe of battle.enemies){
    assert(foe.stats.hp>0&&foe.moves.length>0);
    assert(!foe.moves.some(m=>m.slug.startsWith('fallback-')),b.name+' '+foe.id+' fallback');
   }
   const was=state.energy;
   winSinnohBattle();assert(!battle);
   assert(state.energy>=was+b.lv*10);assert.equal(!!state.hallOfFame,n>=26);
  }
  assert.equal(caught.size,8);assert.deepEqual(levels,[15,20]);assert.equal(sinnohNoticeCount(),0);
  // Simulate the training budget without modifying any persisted user data.
  state.energy=250000;
  for(const p of state.owned){
   while(PAL.evo[p.id]){
    const [to,lv]=PAL.evo[p.id];
    if(lv>p.lv)levelUp(p.uid,lv-p.lv);evolve(p.uid);finishEvolution();assert.equal(p.id,to);
   }
  }
  assert.equal(palDexCount(),124,JSON.stringify(PAL.dexIds.filter(i=>!sinnohSeen(i))));
  assert.equal(state.seen.length,124);assert.equal(new Set(state.owned.map(p=>p.uid)).size,state.owned.length);
  assert(palComplete());palEnding();assert.match(menu(),/124 \/ 124/);assert(state.events.palEnding);
  assert.equal(currentIncome(),205);
  const stored=dump();openGalar();assert(isGalar());assert.equal(state.galarSoup,1);assert.equal(state.starter,813);
  assert(!state.paldeaStage);openPaldea();assert.equal(palDexCount(),124);assert.deepEqual(state.events,stored.events);
  console.log('PASS',starter,41,'story + 8 special, 124 dex, evolution, masks, income, save round trips');
 }
}
