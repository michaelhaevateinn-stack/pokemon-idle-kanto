const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const node=()=>({innerHTML:'',dataset:{},style:{},classList:{add(){},remove(){},toggle(){}},scrollIntoView(){},querySelectorAll(){return []},addEventListener(){}});
const nodes=new Map(),ctx=vm.createContext({console,assert,nodes,URL,setTimeout(fn){return fn.name==='syncSave'?0:setTimeout(fn,0)},setInterval(){},clearTimeout,clearInterval(){},scrollTo(){},addEventListener(){},fetch(){throw Error('unexpected network')},localStorage:{getItem(){},setItem(){}},document:{body:node(),documentElement:node(),querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s)},querySelectorAll(){return []},getElementById(){return null},addEventListener(){}}});ctx.window=ctx;
for(const s of fs.readFileSync('index.html','utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!s[1].includes('module')&&!s[1].includes('src='))vm.runInContext(s[2],ctx);
vm.runInContext(`(async()=>{
Math.random=()=>.42;
cloudReady=true;
state={...fresh(),step:3,activeRegion:'galar',galarStage:27,galarMax:[...GAL.maxIds]};
const ally=await fighter(812,50),enemy=await fighter(831,50);
let a,e,b;
function reset(){
 a={...ally,hp:300,maxHp:600,stages:{...ally.stages}};
 e={...enemy,hp:1200,maxHp:1200,stages:{...enemy.stages}};
 b=battle={turn:2,allies:[a],ai:0,enemies:[e],ei:0,boss:{},log:[]};
}
function maxMove(k,power=80){
 return galarConvert(k,{power,type:GAL_MAX[k][1],category:'physical',slug:'test-base'});
}
function effect(k){galarMaxEffect(a,e,maxMove(k))}
const all=Object.keys(GAL_MAX).map(Number);
assert.equal(all.length,23);
for(const k of all){
 reset();
 const m=maxMove(k);
 assert.equal(m.name,GAL_MAX[k][0]);assert.equal(idleAccuracyLabel(m),'必中');
 assert.ok(moveExplanation(m).includes(GAL_MAX[k][2]));
 assert.equal(m.power,[812,815,818].includes(k)?160:130);
 assert.equal(galarConvert(k,{type:m.type,category:'status',power:0}),null);
 assert.equal(galarConvert(k,{type:'typeless',category:'physical',power:70}),null);
 // A target without immunities lets every attack run through the common damage code.
 e.types=['water'];attack(a,e,m);assert.ok(e.hp<1200,k);assert.ok(b.playerMaxUsed);
 const hp=e.hp;attack(a,e,m);assert.equal(e.hp,hp,'second Max '+k);
}
console.log('23 Max move conversions, names, explanations, attack and single-use checks PASS');
for(const k of [812,841,892,10191]){
 reset();e.protecting=true;
 attack(a,e,maxMove(k));const n=1200-e.hp;
 assert.equal(e.stages.evasion,0);
 reset();attack(a,e,maxMove(k));const full=1200-e.hp;
 assert.equal(n,[892,10191].includes(k)?full:Math.max(1,Math.floor(full/4)));
}
reset();b.screens={enemies:{reflect:5},allies:{reflect:5}};b.galarHazards={allies:'steel',enemies:'rock'};
effect(823);assert.ok(!idleScreenActive(e,'reflect')&&idleScreenActive(a,'reflect'));assert.equal(Object.keys(b.galarHazards).length,0);
reset();e.types=['flying'];const ground={type:'ground',accuracy:60};
assert.equal(eff(ground,e),0);effect(826);assert.equal(eff(ground,e),1);assert.equal(hitChance(a,e,ground),100);
b.turn+=5;assert.equal(eff(ground,e),0);assert.equal(hitChance(a,e,ground),60);
for(const k of [834,879]){
 reset();effect(k);galarEntry(e);assert.equal(e.hp,1050);galarEntry(e);assert.equal(e.hp,900);e.hp=2;galarEntry(e);assert.equal(e.hp,1);
}
for(const k of [839,6]){
 reset();effect(k);for(let i=0;i<5;i++){galarTick();b.turn++}assert.equal(e.hp,400);
 reset();effect(k);e.types=[GAL_MAX[k][1]];galarTick();assert.equal(e.hp,1200);
}
reset();effect(841);assert.equal(e.stages.evasion,-1);
reset();a.status='burn';b.allies.push({status:'poison'});effect(842);assert.ok(b.allies.every(x=>!x.status));
for(const k of [844,851]){
 reset();effect(k);assert.ok(idleSwitchLocked(e));e.types=['ghost'];assert.ok(!idleSwitchLocked(e));
 for(let i=0;i<4;i++){endTurnEffects();b.turn++}assert.equal(e.hp,600);assert.equal(e.trapped,null);
}
reset();effect(849);assert.equal(e.status,'poison');
reset();e.types=['steel'];effect(849);assert.equal(e.status,null);
reset();Math.random=()=>.8;effect(849);assert.equal(e.status,'paralysis');Math.random=()=>.42;
reset();effect(858);assert.ok(e.confusionTurns>0);
reset();effect(861);galarTick();assert.equal(e.status,null);b.turn++;galarTick();assert.equal(e.status,'sleep');
reset();effect(869);assert.equal(a.hp,400);
reset();e.id=812;b.boss.maxId=812;
e.moves=[{type:'grass',slug:'test-base',category:'physical',power:70}];
b.turnMoveChoices=new Map([[e,maxMove(812)]]);effect(884);
assert.equal(e.maxSealed,'test-base');assert.ok(!idleMoveOnCooldown(e,e.moves[0]));
b.turn++;assert.ok(idleMoveOnCooldown(e,e.moves[0]));assert.ok(!galarEnemyMove(b,e,{}).galarMax);
assert.match(galarMaxReason(b,e),/いまは/);
b.turn++;assert.ok(galarEnemyMove(b,e,{}).galarMax);
reset();effect(68);assert.equal(a.maxFocus,true);galarEntry(a);assert.equal(a.maxFocus,false);
reset();effect(94);assert.ok(idleSpiritBound(e));a.hp=0;assert.ok(!idleSpiritBound(e));
reset();effect(131);assert.equal(idleScreenMultiplier(a,maxMove(812),false),.5);assert.equal(idleScreenMultiplier(a,maxMove(812),true),1);
b.turn+=5;assert.equal(idleScreenMultiplier(a,maxMove(812),false),1);
console.log('Additional effects, immunities, Protect, duration, cooldown and switch checks PASS');
reset();e.barrier=2;
assert.equal(galarHit(e,{},100),25);assert.equal(e.barrier,1);
assert.equal(galarHit(e,{},20000),1199);assert.equal(e.barrier,0);
assert.equal(e.stages.defense,-1);assert.equal(e.stages['special-defense'],-1);
reset();e.barrier=2;galarHit(e,maxMove(812),100);assert.equal(e.barrier,0);
reset();a.flinched=true;await animatedAttack(a,e,maxMove(812),b);assert.ok(!b.playerMaxUsed);
a.status='sleep';a.statusTurns=2;await animatedAttack(a,e,maxMove(812),b);assert.ok(!b.playerMaxUsed);
await animatedAttack(a,e,maxMove(812),b);assert.ok(b.playerMaxUsed);
reset();b.enemies.push({...e});b.ei=1;assert.ok(!galarLast(b));b.enemies[1].hp=0;b.ei=0;assert.ok(galarLast(b));
reset();b.sinnoh=true;b.boss=GAL.story[0];e.hp=0;b.enemies.push({...enemy,hp:100,stages:{...enemy.stages}});
b.maxResidual={allies:{type:'fire',name:'test',until:b.turn+2}};
a.drowsy=b.turn;
await animatedSwitchCheck(b);
assert.equal(b.ei,1);assert.equal(a.hp,200);assert.equal(a.status,'sleep');
galarTick();assert.equal(a.hp,200);
console.log('KO and switch resolve residual damage and sleep exactly once PASS');
console.log('Barrier, last enemy after a pivot, sleep and flinch PASS');
})()`,ctx).catch(e=>{console.error(e);process.exitCode=1});
