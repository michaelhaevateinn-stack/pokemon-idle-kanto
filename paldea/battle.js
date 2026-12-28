// Tera Burst is a one-action multiplier here, not a replacement move or a new type.
function palFinal(id){
 return !PAL.evo[id]&&!PAL.branch[id]&&![216,548,624,193].includes(id);
}
function palFlag(b,p){return b.allies.includes(p)?'palUsed':'palEnemyUsed'}
function palTeraReason(b,p,target,m=null){
 if(sinnohStage()<2)return 'カエデに かつと かいほう！';
 if(b[palFlag(b,p)])return 'この バトルでは もう つかったよ。';
 if(!palFinal(p.id))return 'さいごまで しんかすると つかえるよ。';
 if(b.enemies.includes(p)&&(!b.boss.tera||p!==b.enemies.at(-1)))return 'きりふだだけ つかえるよ。';
 if(idleActionLocked(p))return 'わざが おわるまで まってね。';
 if(!m)return p.moves.some(move=>!palTeraReason(b,p,target,move))?'':'いま つかえる こうかばつぐんの こうげきわざが ないよ。';
 if(m.category==='status')return 'へんかわざは つかえないよ。';
 if(moveConditionLocked(p,m))return moveConditionHint(m);
 if(idleMoveOnCooldown(p,m)||idleSoundBlocked(p,m))return 'いまは この わざを つかえないよ。';
 if(m.slug==='last-resort'&&!idleLastResortReady(p))return 'ほかの わざを さきに つかおう。';
 if(!idleSyncCanHit(p,target,m))return 'おなじ タイプでは ないよ。';
 if(m.slug==='struggle'||!eff(m,target))return 'こうかが ないよ。';
 if(eff(m,target)<=1||isLevelDamageMove(m)||idleOhko(m)||m.slug==='ruination')return 'こうかばつぐんの わざを えらぼう。';
 return '';
}
function palToggle(){
 const b=battle;
 if(!isPaldea()||!b||b.busy)return;
 const p=activeMon('allies');
 if(!b.palPreview&&palTeraReason(b,p,activeMon('enemies')))return;
 b.palPreview=!b.palPreview;render();
}
function palControl(b,p){
 const e=activeMon('enemies'),reason=palTeraReason(b,p,e),enemy=b.boss.tera&&sinnohStage()>=2;
 const tip=b.palPreview?'ひかる わざを えらんでね。２→４ばい ／ ４→８ばい':reason||'こうかばつぐんを さらに ２ばいに！';
 return `<div class="pal-tera ${b.palPreview?'on':''}"><button class="btn wide" onclick="palToggle()" aria-pressed="${!!b.palPreview}" ${b.busy||reason?'disabled':''}>${b.palPreview?'もとの わざに もどす':'✦ テラバースト　'+(b.palUsed?'０':'１')+' / １'}</button>
 <small>${tip}</small>${enemy?`<small>あいての きりふだ · ${b.palEnemyUsed?'つかいずみ':e===b.enemies.at(-1)&&!palTeraReason(b,e,p)?'⚠ いま つかえる！':'のこり １かい'}</small>`:''}</div>`;
}
function palHint(b,p,m){
 if(!b.palPreview)return '';
 const e=activeMon('enemies'),reason=palTeraReason(b,p,e,m),x=eff(m,e);
 return reason?`<small class="muted">${reason}</small>`:`<small class="pal-factor">✦ ${x}ばい → ${x*2}ばい</small>`;
}
function palEnemyChoice(b,enemy,move,target=activeMon('allies')){
 if(palTeraReason(b,enemy,target))return move;
 const moves=enemy.moves.filter(m=>!palTeraReason(b,enemy,target,m)&&!(b.enemies.length===1&&selfKoMove(m)));
 const best=moves.sort((x,y)=>y.power*eff(y,target)-x.power*eff(x,target))[0];
 return best?{...best,palBurst:true}:move;
}
function palTrigger(b,p,target,m){
 // The target can change before the action (e.g. U-turn). Recheck at execution.
 const plain={...m,palBurst:false};
 if(palTeraReason(b,p,target,plain))return plain;
 const from=eff(plain,target);
 b[palFlag(b,p)]=true;
 b.palCast={mon:p,move:m,from};
 b.log.push(p.name+'の テラバースト！ '+m.name+'の あいしょうが '+from+'ばいから '+from*2+'ばいに！');
 return m;
}
// Trainer-only moves. Never modify the shared dex or the player's learned moves.
const PAL_ACE_MOVES={
 2:'fury-cutter',4:'trailblaze',7:'charge-beam',10:'water-pulse',12:'facade',13:'shadow-ball',14:'psychic',17:'ice-beam',
 6:'wicked-torque',8:'blazing-torque',11:'noxious-torque',16:'magical-torque',19:'combat-torque'
};
function palBattleSetup(b,allies,enemies){
 if(enemies.length===1){
  const e=enemies[0],factor=b.titan?2.1:b.crystalRaid?2:b.shrine?1.65:b.n===40?2.35:1.8;
  e.hp=e.maxHp=Math.ceil(e.hp*factor);
  e.palBoss=true;
 }
 const signature=PAL_ACE_MOVES[b.n];
 if(signature){
  const ace=enemies.at(-1),move=palConfigureMove(ace.id,normalizeMoveSecondary({...PAL_DATA.moves[signature]}));
  ace.moves=[move,...ace.moves.filter(m=>m.slug!==signature)].slice(0,4);
  if(b.star){ace.name='スターモービル';ace.types=[move.type]}
 }
 for(const p of allies)if(p.id===964)p.palEntered=p===allies[0];
}
function palEnter(p){
 p.salt=false;p.syrup=0;p.exposed=false;
 if(p.id!==964)return;
 if(p.palEntered){
  p.id=10256;p.name=name(p.id);p.stats=statsFor(PAL_DATA.pokemon[p.id],p.lv);
  battle.log.push('イルカマンが マイティフォルムに なった！');
 }else p.palEntered=true;
}
function palSelectMoves(known,types){
 const score=m=>(m.slug==='ruination'?85:m.power||0)*(types.includes(m.type)?1.5:1)*(m.accuracy||100)/100*(m.minHits||1);
 const attacks=known.filter(m=>m.power>0&&!selfKoMove(m)).sort((a,b)=>score(b)-score(a));
 const out=[],seen=new Set();
 const add=m=>{if(m&&out.length<4&&!out.includes(m)){out.push(m);seen.add(m.type)}};
 for(const t of types)add(attacks.find(m=>m.type===t));
 for(const m of attacks)if(!seen.has(m.type)&&out.length<3)add(m);
 for(const m of [...known].reverse())if(!selfKoMove(m))add(m);
 return out;
}
function palConfigureMove(id,m){
 if(m.slug==='ivy-cudgel'||m.slug==='raging-bull')m.type=PAL_DATA.pokemon[id].types.at(-1);
 if(m.slug==='bitter-blade'||m.slug==='matcha-gotcha')m.drain=50;
 if(['triple-dive','twin-beam','tachyon-cutter'].includes(m.slug))m.minHits=m.maxHits=m.slug==='triple-dive'?3:2;
 return m;
}
function palPowerLabel(m){
 switch(m.slug){
  case 'ruination':return 'のこりHPの はんぶん';
  case 'comeuppance':return 'うけた ダメージの 1.5ばい';
  case 'population-bomb':return 'いりょく 20×1〜10';
  case 'triple-dive':case 'twin-beam':case 'tachyon-cutter':return 'いりょく '+m.power+'×'+m.minHits;
  case 'last-respects':return 'いりょく 50〜150';
  case 'rage-fist':return 'いりょく 50〜350';
 }
}
// Positive secondary stat changes belong to the user. Shared rules already handle mixed changes.
function palSelfBoost(m){
 return m.category!=='status'&&m.slug!=='rapid-spin'&&m.effectChance>0&&m.statChanges?.length&&
  m.statChanges.every(x=>x.change>0)&&!hasSharedStatusRule(sharedRule(m.slug));
}
const PAL_TORQUE={
 'wicked-torque':['sleep','ねむり',10],'blazing-torque':['burn','やけど',30],
 'noxious-torque':['poison','どく',30],'magical-torque':['confusion','こんらん',30],'combat-torque':['paralysis','まひ',30]
};
function palDescription(m){
 if(palSelfBoost(m))return 'あてると '+(m.effectChance<100?m.effectChance+'%で ':'')+'じぶんの '+m.statChanges.map(x=>STAGE_LABELS[x.stat]).join('・')+'が １だんかい あがる。';
 const torque=PAL_TORQUE[m.slug];
 if(torque)return torque[2]+'%で あいてを '+torque[1]+'に する。';
 return ({
  'comeuppance':'この ターンに あいてから うけた こうげきの ダメージを 1.5ばいに して かえす。',
  'triple-dive':'３かい れんぞくで こうげきする。',
  'twin-beam':'２かい れんぞくで こうげきする。',
  'bitter-blade':'あいてに あたえた ダメージの はんぶんだけ じぶんの HPを かいふくする。',
  'hydro-steam':'ひざしが つよいと いりょくが 1.5ばいに なる。',
  'jet-punch':'すばやい パンチで せんせい しやすい。',
  'flower-trick':'かならず あたり、きゅうしょに あたる。',
  'torch-song':'あてると じぶんの とくこうが １だんかい あがる。',
  'flip-turn':'あてた あと、ひかえの なかまと こうたいできる。',
  'trailblaze':'あてると じぶんの すばやさが １だんかい あがる。',
  'aqua-step':'あてると じぶんの すばやさが １だんかい あがる。',
  'spin-out':'あてると じぶんの すばやさが ２だんかい さがる。',
  'make-it-rain':'あてると じぶんの とくこうが １だんかい さがる。',
  'lumina-crash':'あいての とくぼうを ２だんかい さげる。',
  'armor-cannon':'じぶんの ぼうぎょと とくぼうが １だんかいずつ さがる。',
  'gigaton-hammer':'つよい ハンマーで こうげき。２かい れんぞくでは つかえない。',
  'population-bomb':'１かいずつ めいちゅうを しらべ、はずれるまで さいだい 10かい こうげき。',
  'salt-cure':'こうたいするまで まいターン HPが ８ぶんの１ずつ へる。みず・はがねは ４ぶんの１。',
  'mortal-spin':'あいてを どくにして、じぶんの やどりぎと しめつけを とく。',
  'glaive-rush':'つぎの こうどうまで、あいての わざが かならず あたり ダメージが ２ばい。',
  'rage-fist':'こうげきを うけた かいすうで いりょくが 50ずつ あがる。さいだい 350。',
  'last-respects':'ひんしの なかま １ぴきごとに いりょくが 50 あがる。',
  'ruination':'あいての いまの HPの はんぶんの ダメージ。',
  'double-shock':'じぶんの でんきタイプを なくす。でんきタイプでないと つかえない。',
  'matcha-gotcha':'ダメージの はんぶんを かいふく。20%で やけどにする。',
  'syrup-bomb':'３ターン、あいての すばやさを １だんかいずつ さげる。こうたいで もとに もどる。',
  'malignant-chain':'50%で あいてを もうどくに する。',
  'raging-bull':'すがたで タイプが かわる。あいての かべを こわす。',
  'fickle-beam':'30%で いりょくが ２ばいに なる。',
  'collision-course':'こうかばつぐんなら ダメージが さらに ３ぶんの４ばい。',
  'electro-drift':'こうかばつぐんなら ダメージが さらに ３ぶんの４ばい。',
  'ivy-cudgel':'おめんで タイプが かわる。きゅうしょに あたりやすい。',
  'aqua-cutter':'きゅうしょに あたりやすい。',
  'kowtow-cleave':'あいてに かならず あたる。',
  'tachyon-cutter':'あいてに かならず あたり、２かい こうげき。',
  'hyper-drill':'まもるを つらぬいて こうげき。',
  'mighty-cleave':'まもるを つらぬいて こうげき。',
  'axe-kick':'30%で こんらんさせる。はずすと じぶんの さいだいHPの はんぶんの ダメージ。',
  'thunderclap':'あいてが こうげきわざを だす まえだけ せんせいできる。',
  'electro-shot':'とくこうを １だんかい あげ、つぎの ターンに こうげき。あめなら すぐ こうげき。'
 })[m.slug];
}
function palOnHit(a,d,m){
 if(palSelfBoost(m)){
  if(a.hp>0&&Math.random()*100<m.effectChance)applySharedStages(a,Object.fromEntries(m.statChanges.map(x=>[x.stat,x.change])));
  return true;
 }
 const torque=PAL_TORQUE[m.slug];
 if(torque){
  if(d.hp>0&&Math.random()*100<torque[2])torque[0]==='confusion'?applySharedConfusion(d):statusOn(d,torque[0]);
  return true;
 }
 switch(m.slug){
  case 'torch-song':applySharedStages(a,{'special-attack':1});break;
  case 'trailblaze':case 'aqua-step':applySharedStages(a,{speed:1});break;
  case 'make-it-rain':applySharedStages(a,{'special-attack':-1});break;
  case 'spin-out':applySharedStages(a,{speed:-2});break;
  case 'armor-cannon':applySharedStages(a,{defense:-1,'special-defense':-1});break;
  case 'lumina-crash':if(d.hp>0)applySharedStages(d,{'special-defense':-2});break;
  case 'salt-cure':d.salt=true;break;
  case 'syrup-bomb':d.syrup=3;break;
  case 'mortal-spin':a.seeded=false;a.trapped=null;if(d.hp>0)statusOn(d,'poison');break;
  case 'glaive-rush':a.exposed=true;break;
  case 'malignant-chain':if(d.hp>0&&Math.random()<.5)statusOn(d,'toxic');break;
  case 'matcha-gotcha':if(d.hp>0&&Math.random()<.2)statusOn(d,'burn');break;
  case 'axe-kick':if(d.hp>0&&Math.random()<.3)applySharedConfusion(d);break;
  case 'double-shock':
   a.burnUpOriginalTypes??=a.types.slice();a.types=a.types.filter(t=>t!=='electric');
   battle.log.push(a.name+'は でんきタイプが なくなった！');break;
  default:return false;
 }
 return true;
}
function palResidual(){
 for(const p of [activeMon('allies'),activeMon('enemies')]){
  if(!p||p.hp<=0)continue;
  if(p.syrup>0){p.syrup--;applySharedStages(p,{speed:-1})}
  if(p.salt){
   const amount=Math.max(1,Math.floor(p.maxHp/(p.types.some(t=>['water','steel'].includes(t))?4:8)));
   idleTakeDamage(p,amount);battle.log.push(p.name+'は しおづけで ダメージを うけた！');
  }
 }
}
function palMovePower(att,m){
 if(m.slug==='hydro-steam'&&SharedMoveEffects.weatherKind(idleWeather())==='sun')return m.power*1.5;
 if(m.slug==='rage-fist')return Math.min(350,50+50*(att.palHits||0));
 if(m.slug==='last-respects')return 50*(1+battle[idleScreenSide(att)].filter(p=>p.hp<=0).length);
 if(m.slug==='fickle-beam'&&Math.random()<.3)return m.power*2;
 return m.power;
}

const PAL_TRACK_NAMES=Object.freeze({field:'Roadtrip',normal:'Golden Battletrain',gym:'Thunderking Arena',star:'Star Igniters Team Base',win:'Victory Jingle'});
function palMusic(b){
 if(b.star||b.n===22)return 'star';
 if(b.wild||PAL.gyms.includes(b)||b.n>=23)return 'gym';
 return 'normal';
}
async function palScene(mode,title,subtitle,id,shiny=false,trainer=null){
 if(!document.createElement)return;
 const scene=document.createElement('button');
 scene.type='button';
 scene.className='pal-scene pal-'+mode;
 scene.setAttribute('aria-label',title+' · タップで スキップ');
 const art=trainer?`<img src="${esc(trainerSpriteUrl(trainer.trainerKey))}" alt="${esc(trainer.name)}" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden>${esc(trainer.name)}</span>`:img(id,shiny);
 scene.innerHTML=`<span class="pal-rays"></span><span class="pal-gate"></span><span class="pal-sigil">✦</span><span class="pal-scene-art">${art}</span><span class="pal-caption"><b>${esc(title)}</b><small>${esc(subtitle)}</small></span><small>タップで スキップ ▸</small>`;
 document.body.appendChild(scene);
 try{await Promise.race([battleWait(mode==='seal'?2050:1550),new Promise(done=>scene.onclick=done)])}
 finally{scene.remove()}
}
async function palEntrance(b){
 const boss=b.boss,id=b.enemies[0].id;
 if(boss.shrine)return palScene('seal','ふういんが とけた！',boss.name+'が めざめた！',id);
 if(boss.titan)return palScene('titan',boss.name,'ぬし '+name(id)+'が あらわれた！',id);
 if(boss.n===29||boss.n===30)return palScene(boss.n===29?'past':'future','エリアゼロ',boss.n===29?'こだいの あしおと':'みらいからの しんごう',null,false,boss);
 if(boss.crystalRaid||boss.n===40)return palScene('crystal',boss.n===40?'ゼロのだいくうどう':'けっしょうの レイド',name(id),id);
 if(boss.n===34||boss.n===41)return palScene('forest',boss.city,boss.name+'と しょうぶ！',id);
}
async function palCutIn(b){
 const {mon,move,from}=b.palCast;b.palCast=null;
 await palScene('burst','テラバースト！',mon.name+' · '+move.name+'　×'+from+' → ×'+from*2,mon.id,mon.shiny);
}
