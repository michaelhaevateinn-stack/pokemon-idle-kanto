// Exhaustive type chart plus a smoke execution of every move the regional engine exposes.
require('./idle-vm.cjs')(run);
async function run(){
 cloudLoad({uid:'qa'},{...fresh(),step:3,player:'試験',activeRegion:'paldea',regions:{walletsMigrated:true},starter:906,paldeaStage:39,owned:[{id:908,uid:'a',lv:85,auto:true,moves:[]}],team:['a'],seen:[906,907,908]});
 const table={
  normal:['','rock steel','ghost'],
  fire:['grass ice bug steel','fire water rock dragon'],
  water:['fire ground rock','water grass dragon'],
  grass:['water ground rock','fire grass poison flying bug dragon steel'],
  electric:['water flying','electric grass dragon','ground'],
  ice:['grass ground flying dragon','fire water ice steel'],
  fighting:['normal ice rock dark steel','poison flying psychic bug fairy','ghost'],
  poison:['grass fairy','poison ground rock ghost','steel'],
  ground:['fire electric poison rock steel','grass bug','flying'],
  flying:['grass fighting bug','electric rock steel'],
  psychic:['fighting poison','psychic steel','dark'],
  bug:['grass psychic dark','fire fighting poison flying ghost steel fairy'],
  rock:['fire ice flying bug','fighting ground steel'],
  ghost:['psychic ghost','dark','normal'],
  dragon:['dragon','steel','fairy'],
  dark:['psychic ghost','fighting dark fairy'],
  steel:['ice rock fairy','fire water electric steel'],
  fairy:['fighting dragon dark','fire poison steel']
 };
 const types=Object.keys(table);
 const compare=(x,y)=>{const i=table[x].findIndex(row=>row.split(' ').includes(y));return [2,.5,0][i]??1};
 Math.random=()=>.34;
 const a=await fighter(908,85),d=await fighter(1007,85);
 const b=battle={boss:PAL.story[6],allies:[a],enemies:[d],ai:0,ei:0,busy:false,log:[],turn:1,sinnoh:true};
 let cases=0;
 for(const x of types){
  const m={type:x,slug:'test',category:'physical',power:66,accuracy:100};
  for(const [i,y] of types.entries())for(const z of [null,...types.slice(i+1)]){
   const mult=compare(x,y)*(z?compare(x,z):1);d.types=[y,z].filter(Boolean);
   const detail=x+' vs '+d.types.join('/');
   assert.equal(eff(m,d),mult,detail);
   assert.equal(!palTeraReason(b,a,d,m),mult>1,detail);
   assert.equal(eff({...m,palBurst:true},d),mult>1?mult*2:mult,detail);
   assert(palTeraReason(b,a,d,{...m,category:'status'}));cases++;
  }
 }
 console.log('PASS',cases,'single and dual chart entries, Tera eligibility and multipliers');
 const roster=Object.keys(PAL_DATA.pokemon).map(Number);
 const checked=new Map();
 for(const id of roster){
  const known=await learnable(id,100,'scarlet-violet',true,true);
  assert(known.some(m=>m.power>0),id+' no attacks');
  const mon=await fighter(id,100);
  assert.deepEqual(mon.types,PAL_DATA.pokemon[id].types);assert(!mon.moves.some(m=>m.slug.startsWith('fallback-')));
  for(const m of known)if(!checked.has(m.slug))checked.set(m.slug,[id,m]);
 }
 for(const item of PAL.story.filter(v=>PAL_ACE_MOVES[v.n])){
  const ace=await fighter(item.team.at(-1),item.lv),team=[a,d,ace];
  palBattleSetup(item,[a],team);
  const m=ace.moves[0];assert.equal(m.slug,PAL_ACE_MOVES[item.n]);
  if(item.star){assert.equal(ace.types[0],m.type);assert.equal(ace.types.length,1);assert.equal(PAL_DATA.pokemon[966].types.length,2)}
  checked.set(m.slug,[ace.id,m]);
 }
 for(const m of Object.values(PAL_DATA.moves))if(isSupported(m))assert(checked.has(m.slug),'missing '+m.slug);
 let attacks=0;
 for(const [slug,[id,m]] of checked){
  assert(types.includes(m.type),slug);assert(m.name&&Number.isFinite(m.accuracy),slug);
  for(const side of ['allies','enemies']){
   const user=await fighter(id,80),other=await fighter(908,80);
   other.types=[types.find(t=>compare(m.type,t)===1)];other.hp=other.maxHp=6000;
   user.hp=Math.floor(user.maxHp/2);user.moves=[m];other.moves=[PAL_DATA.moves.scratch];
   battle={ai:0,ei:0,allies:[side==='allies'?user:other],enemies:[side==='allies'?other:user],boss:PAL.story[3],turn:1,log:[],sinnoh:true,turnMoveChoices:new Map([[user,m],[other,other.moves[0]]])};
   if(slug==='comeuppance')user.directHit={source:other,damage:30,turn:1};
   if(slug==='dream-eater')other.status='sleep';
   const explanation=moveExplanation(m);
   assert(explanation&&!/undefined|NaN/.test(explanation),slug);
   assert(Number.isFinite(battlePriority(m)),slug);
   attack(user,other,m);if(user.chargedMove)attack(user,other,m);
   if(slug==='comeuppance')assert.equal(other.hp,5955);
   for(const p of [user,other]){
    assert(Number.isFinite(p.hp)&&p.hp<=p.maxHp&&p.hp>=0,slug+' hp '+p.hp);
    assert(Object.values(ensureStages(p)).every(v=>Number.isInteger(v)&&v>=-6&&v<=6),slug);
   }
   assert(!/undefined|NaN/.test(battle.log.join('')),slug);attacks++;
  }
 }
 console.log('PASS',roster.length,'fighter records,',checked.size,'supported moves,',attacks,'side-specific calls; no claim of every chance branch');
}
