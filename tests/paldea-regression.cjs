// Compare against the user's v8.0.19 commit. Offline Kanto and Johto use their normal offline move fallback.
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict'),run=require('./idle-vm.cjs');
const base=execFileSync('git',['show','e2f8d39aeefc2227f27a7854b9480d298c2b271b:index.html'],{encoding:'utf8',maxBuffer:5000000});
(async()=>{
 const results=await Promise.all([run(oldChapters,base),run(oldChapters)]);
 const [previous,latest]=results.map(r=>JSON.parse(JSON.stringify(r)));
 for(const [key,source] of Object.entries(previous)){
  for(const [k,value] of Object.entries(source)){
   const now=latest[key][k];
   if(value!==now){
    const pos=Array.from(value).findIndex((v,i)=>v!==now[i]);
    throw Error(key+' '+k+' differs at '+pos+' '+value.slice(Math.max(0,pos-38),pos+80)+' >>> '+now.slice(Math.max(0,pos-38),pos+80));
   }
  }
 }
 console.log('PASS v8.0.19 comparison: 8 regions, 6 screens each, saves, initial encounters and battle actions');
 await run(saves);
})().catch(e=>{console.error(e);process.exitCode=1});
async function oldChapters(){
 const result={};Math.random=()=>.43;Date.now=()=>1800000000000;
 const normal=html=>html.replace(/v(?:8\.0\.19|9\.0\.0(?:-beta\.\d+)?)/g,'VERSION');
 for(const [key,id] of Object.entries({kanto:1,johto:152,hoenn:252,sinnoh:387,unova:495,kalos:650,alola:722,galar:810})){
  const x=result[key]={};
  const data={...fresh(),activeRegion:key,starter:id,player:'なつ',step:3,regions:{walletsMigrated:true},team:[key],owned:[{id,uid:key,lv:12,auto:true,moves:[]}],seen:[id],energy:423,events:{test:true}};
  if(key!=='kanto')data[key+'Stage']=0;
  if(key==='alola')data.alolaVersion='unified';
  cloudLoad({uid:'qa'},data);
  enterRegion(key);
  for(const f of [renderHome,renderStory,renderTeam,renderEggs,renderAdventure,renderDex])x[f.name]=normal(f());
  x.config=JSON.stringify([currentIncome(),moveLearnVersion(),activeRegionKey(),levelCap()]);
  x.snapshot=JSON.stringify(regionSnapshot());
  await startBattle();
  if(!battle&&isAlola()){const b=sinnohCurrent();state.events['trial_'+alolaTrialKey(b)]=true;await startBattle()}
  assert(battle,'initial battle '+key);
  const b=battle;b.awaitingIntro=false;await battleIntro(b);
  x.battle=normal(renderBattle());
  const a=activeMon('allies'),e=activeMon('enemies');
  await playerAttack(0);
  x.turn=JSON.stringify([b.turn,b.log,a.hp,e.hp,a.stages,e.stages]);
  battle=null;
 }
 return result;
}
async function saves(){
 const clone=x=>JSON.parse(JSON.stringify(x)),user={uid:'qa'};Date.now=()=>1800000000000;
 const saves={},regions={walletsMigrated:true},start={kanto:1,johto:152,hoenn:252,sinnoh:387,unova:495,kalos:650,alola:722,galar:810};
 for(const [key,id] of Object.entries(start)){
  const s={...fresh(),player:'ゆう',step:3,starter:id,cleared:8,energy:500+id,team:[key],seen:[id],events:{flag:key},owned:[{id,uid:key,lv:65,shiny:true,moves:[],auto:true}],shinySeen:[id],hallOfFame:{player:'ゆう',team:[]}};
  if(key!=='kanto')s[key+'Stage']=({johto:JOHTO_ORDER.length,hoenn:HOENN_ROUTE.length,sinnoh:SIN.story.length,unova:UNI.story.length,kalos:KAL.story.length,alola:ALO.story.length,galar:22})[key];
  // Post-game snapshots already contain rewards restored by the v8 repair routines.
  if(key==='sinnoh'){
   for(const id of [483,484]){
    s.events['sg_meet_'+(id===483?'dialga':'palkia')]=true;
    s.seen.push(id);s.owned.push({id,uid:'legend'+id,lv:50,moves:[],auto:true});
   }
  }
  if(key==='alola')Object.assign(s,{alolaVersion:'unified',zRing:true,zCrystals:['grass',...ALOLA_STARTER_Z]});
  if(key==='galar')Object.assign(s,{galarSoup:2,galarMax:[812]});
  delete s.admin;regions[key+'Save']=s;
 }
 saves.normal={...regions.galarSave,regions,activeRegion:'galar',admin:false};
 const before=clone(regions);
 window.firebaseBridge={read:async mode=>saves[mode]?clone(saves[mode]):null,write:async(s,mode)=>{saves[mode]=clone(s)}};
 cloudLoad(user,clone(saves.normal));
 assert.equal(energyGiftTarget(state,'paldea').reason,'notStarted');
 openPaldea();pickSinnohStarter(912);state.paldeaStage=12;state.last-=7200000;save();
 await syncSave();assert.equal(saves.normal.energy,220);assert.equal(energyGiftTarget(state,'paldea').path,'save.energy');
 await switchSaveMode('admin');assert(state.admin&&saveMode==='admin');openPaldea();pickSinnohStarter(906);
 state.energy=720;save();await switchSaveMode('normal');assert(!state.admin);assert.equal(state.starter,912);assert.equal(saves.admin.starter,906);
 assert.equal(saves.normal.energy,220);assert.equal(saves.admin.energy,720);
 for(const key of Object.keys(start)){
  enterRegion(key);assert.equal(activeRegionKey(),key);
  assert.deepEqual(regionSnapshot(),before[key+'Save'],key);
  assert.equal(energyGiftTarget(state,'paldea').path,'save.regions.paldeaSave.energy');
  await syncSave();cloudLoad(user,clone(saves.normal));openPaldea();assert.equal(state.starter,912);assert.equal(state.energy,220);assert.equal(sinnohStage(),12);
 }
 const original=clone(state);state.energy=222;save();cloudUpdate(original,'normal');assert.equal(state.energy,222);
 await syncSave();cloudUpdate(original,'admin');assert.equal(state.energy,222);cloudUpdate(original,'normal');assert.equal(state.energy,220);
 const legacy={...fresh(),activeRegion:'johto',energy:422,player:'ゆう',step:3,regions:{kantoSave:fresh()}};
 cloudLoad(user,legacy);assert.equal(state.regions.kantoSave.energy,422);assert.equal(state.energy,100);assert(!paldeaUnlocked());
 console.log('PASS all 8 wallets, legacy migration, normal/admin, 2h idle, pending-write and mode guards (isolated bridge)');
}
