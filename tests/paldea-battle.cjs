require('./idle-vm.cjs')(run);
async function run(){
 cloudLoad({uid:'qa'},{...fresh(),step:3,player:'テスト',activeRegion:'paldea',regions:{walletsMigrated:true},starter:906,owned:[{id:908,lv:50,uid:'a',moves:[],auto:true}],team:['a'],seen:[906,907,908],paldeaStage:2});
 let a,d,b;
 const m=(slug,id=a.id)=>{assert(PAL_DATA.moves[slug],slug);return palConfigureMove(id,normalizeMoveSecondary({...PAL_DATA.moves[slug]}))};
 Math.random=()=>.4;
 async function pair(x=908,y=911){
  a=await fighter(x,55);d=await fighter(y,55);
  for(const mon of [a,d])mon.maxHp=mon.hp=8000;
  b=battle={boss:PAL.story[6],allies:[a],enemies:[d],turn:1,ai:0,ei:0,log:[],sinnoh:true};
 }
 await pair();
 const leaf=m('flower-trick'),before=JSON.stringify(leaf);
 state.paldeaStage=1;d.types=['water'];assert.match(palTeraReason(b,a,d,leaf),/カエデ/);
 state.paldeaStage=2;
 assert.equal(palFinal(906),false);assert.equal(palFinal(935),false);assert.equal(palFinal(1011),false);
 assert.equal(palFinal(908),true);assert.equal(palFinal(1019),true);assert.equal(palFinal(950),true);
 assert(palTeraReason(b,a,d,m('tail-whip')));
 for(const types of [['grass'],['dragon','fire'],['normal']]){
  d.types=types;assert(palTeraReason(b,a,d,leaf));
 }
 d.types=['ghost'];assert(palTeraReason(b,a,d,m('scratch')));
 for(const base of [2,4]){
  await pair();d.types=base===2?['water']:['water','ground'];a.moves=[leaf,m('tail-whip')];
  assert.equal(palTeraReason(b,a,d),'');assert.equal(eff(leaf,d),base);
  const ordinary=damage(a,d,leaf,true);
  const boosted=damage(a,d,{...leaf,palBurst:true},true);
  assert.equal(eff({...leaf,palBurst:true},d),base*2);
  assert(Math.abs(boosted-ordinary*2)<=1);
  const types=[...a.types],cast={...leaf,palBurst:true};
  a.flinched=true;attack(a,d,cast);assert(!b.palUsed);assert.equal(d.hp,8000);
  attack(a,d,cast);assert(b.palUsed);assert.equal(b.palCast.from,base);assert.equal(8000-d.hp,boosted);
  assert.match(b.log.join(''),/テラバースト/);assert(palTeraReason(b,a,d,leaf));assert.deepEqual(a.types,types);
  const hp=d.hp;attack(a,d,cast);assert.equal(hp-d.hp,ordinary);assert.equal(JSON.stringify(leaf),before);
 }
 await pair();
 const song=m('torch-song',911);d.moves=[song];a.types=['grass','bug'];
 const first=await fighter(950,35);first.moves=[song];b.enemies.unshift(first);
 assert(!palEnemyChoice(b,first,song).palBurst);
 b.ei=1;const cast=palEnemyChoice(b,d,song);assert(cast.palBurst);
 a.types=['water'];attack(d,a,cast);assert(!b.palEnemyUsed);
 a.types=['grass','bug'];attack(d,a,cast);
 assert(b.palEnemyUsed&&!b.palUsed);assert.equal(b.palCast.from,4);assert(!palEnemyChoice(b,d,song).palBurst);
 assert.equal(ensureStages(d)['special-attack'],2);
 // A faster priority action can KO a charging player before the boost is ever spent.
 await pair();a.moves=[leaf];a.hp=1;d.types=['water'];d.moves=[m('quick-attack')];a.types=['grass'];b.palPreview=true;
 await playerAttack(0);assert(!b.palUsed);assert.equal(a.hp,0);assert.equal(d.hp,d.maxHp);
 await pair(964,950);
 const dolphin=a;const extra=await fighter(923,40);
 b.allies.push(extra);palBattleSetup(b.boss,b.allies,b.enemies);
 assert.equal(a.id,964);b.ai=1;enterBattleMon(extra);b.ai=0;enterBattleMon(dolphin);
 assert.equal(dolphin.id,10256);assert.equal(dolphin.stats.attack,statsFor(PAL_DATA.pokemon[10256],55).attack);
 await pair(1017);
 const p={id:1017,uid:'pon',lv:72,moves:['ivy-cudgel'],auto:false};state.owned.push(p);
 palSetMask(p.uid,10275);assert(!p.mask);
 for(const id of [10250,10251,10252])assert.equal(m('raging-bull',id).type,PAL_DATA.pokemon[id].types.at(-1));
 for(const slug of ['self-destruct','explosion','misty-explosion']){
  d.moves=[{slug,type:'normal',power:200,category:'physical'}];assert(!selfKoMove(idleSelectedEnemyMove(d)));
 }
 console.log('PASS Tera eligibility/2→4/4→8/once/priority/change of target, enemy ace, masks, hero and solo AI');
 for(const [slug,side,stat,delta] of [['torch-song',0,'special-attack',1],['aqua-step',0,'speed',1],['make-it-rain',0,'special-attack',-1],['spin-out',0,'speed',-2],['armor-cannon',0,'defense',-1],['armor-cannon',0,'special-defense',-1],['lumina-crash',1,'special-defense',-2]]){
  await pair();d.types=['normal'];attack(a,d,m(slug));assert.equal(ensureStages([a,d][side])[stat],delta,slug);
  assert.equal(ensureStages([a,d][1-side])[stat],0,slug);
  if(side===0){d.hp=1;attack(a,d,m(slug));assert.equal(ensureStages(a)[stat],delta*2,slug+' KO')}
 }
 await pair(959,950);const hammer=m('gigaton-hammer');
 attack(a,d,hammer);assert(idleMoveOnCooldown(a,hammer));
 const keep=d.hp;attack(a,d,hammer);assert.equal(keep,d.hp);attack(a,d,m('scratch'));assert(!idleMoveOnCooldown(a,hammer));
 for(const [slug,hits] of [['population-bomb',10],['triple-dive',3],['twin-beam',2],['tachyon-cutter',2]]){
  await pair();d.types=['normal'];attack(a,d,m(slug));assert.equal(d.palHits,hits,slug);
  assert.equal(palMovePower(d,m('rage-fist')),Math.min(350,(hits+1)*50));
 }
 await pair();a.hp=4000;attack(a,d,m('bitter-blade'));assert(a.hp>4000);
 await pair();d.hp=101;attack(a,d,m('ruination'));assert.equal(d.hp,51);
 await pair();d.types=['water'];attack(a,d,m('salt-cure'));let hp=d.hp;palResidual();assert.equal(hp-d.hp,2000);enterBattleMon(d);assert(!d.salt);
 attack(a,d,m('syrup-bomb'));for(let i=0;i<4;i++)palResidual();assert.equal(d.stages.speed,-3);
 await pair();attack(a,d,m('glaive-rush'));assert(a.exposed);const raised=damage(d,a,m('tackle'));attack(a,d,m('scratch'));assert(!a.exposed);
 assert(Math.abs(raised-2*damage(d,a,m('tackle')))<=1);
 for(const slug of ['mighty-cleave','hyper-drill']){
  await pair();d.types=['normal'];d.protecting=true;attack(a,d,m(slug));assert(d.hp<d.maxHp,slug);
 }
 await pair();d.types=['water'];const shot=m('electro-shot');
 attack(a,d,shot);assert(a.chargedMove&&a.stages['special-attack']===1&&d.hp===8000);
 attack(a,d,shot);assert(!a.chargedMove&&a.stages['special-attack']===1&&d.hp<8000);
 await pair();b.weather='rain';attack(a,d,shot);assert(!a.chargedMove&&d.hp<8000);
 await pair(923,950);attack(a,d,m('double-shock'));assert(!a.types.includes('electric'));
 hp=d.hp;attack(a,d,m('double-shock'));assert.equal(d.hp,hp);enterBattleMon(a);assert(a.types.includes('electric'));
 console.log('PASS signature effects, KOs, hits, cooldown, drain, residuals, charge/weather, protection and switch reset');
}
