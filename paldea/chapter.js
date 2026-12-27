// Paldea. Route progress is a count of victories. Reward keys never depend on list order.
const PAL = typeof PAL_DATA==='undefined'?null:(()=>{
 const d=PAL_DATA, starters=[906,909,912], gymSteps=[2,4,7,10,12,13,14,17];
 const titans=[3,5,9,15,18], stars=[6,8,11,16,19];
 const evo={
  906:[907,16],907:[908,36],909:[910,16],910:[911,36],912:[913,16],913:[914,36],
  915:[916,18],917:[918,15],919:[920,24],921:[922,18],922:[923,0,'おさんぽシューズ'],
  924:[925,25],926:[927,26],928:[929,25],929:[930,35],932:[933,24],933:[934,38],
  935:[936,0,'イワイノヨロイ'],938:[939,0,'かみなりのいし'],940:[941,25],
  942:[943,30],944:[945,28],946:[947,0,'かぜの くつ'],948:[949,30],951:[952,0,'ほのおのいし'],
  953:[954,0,'ころがる たま'],955:[956,35],957:[958,24],958:[959,38],
  960:[961,26],963:[964,0,'なかまの きずな'],965:[966,40],969:[970,35],971:[972,30],
  974:[975,0,'こおりのいし'],996:[997,35],997:[998,54],999:[1000,0,'コレクレーのコイン'],
  1011:[1019,0,'ドラゴンエールの しょ'],1012:[1013,0,'ちゃわん'],10253:[980,20]
 };
 const branch={935:[evo[935],[937,0,'ノロイノヨロイ']]};
 const parents={...Object.fromEntries(Object.entries(evo).map(([n,[to]])=>[to,+n])),937:935};
 const numbers={10253:194,10250:128,10251:128,10252:128,10256:964,10273:1017,10274:1017,10275:1017,10277:1024};
 // [opponent, location, portrait key, specialty, opening, closing]. Wild lines are narration.
 const scenes=[
 ['ネモ','コサジのこみち','nemona-s','','はじめての しょうぶだね！ どんな わざを えらぶか みせて！','その いき！ こんどは ジムにも いってみようよ！'],
 ['カエデ','セルクルタウン','katy','むし','おかしの ように あまいだけじゃ ありませんよ。','よく がんばりましたね。たからさがしに ひかりを ひとつ！'],
 ['がんぺきのヌシ','みなみ３ばんエリア','','いわ','がけが うごいた！ おおきな ハサミが みちを ふさいでいる。','ペパー「ひでんのスパイスだ！ これで サンドウィッチを つくろうぜ！」'],
 ['コルサ','ボウルタウン','brassius','くさ','きみの かんせいを わざに こめてくれ！','すばらしい！ いまの しゅんかんを さくひんに したいぞ！'],
 ['おおぞらのヌシ','にし１ばんエリア','','ひこう','あたまの うえを おおきな かげが よこぎった！','ペパー「ナイスだぜ！ マフィティフにも はやく たべさせたいな」'],
 ['ピーニャ','あくぐみのアジト','giacomo','あく','おれの ビートに のってこい！ さいごは スターモービルだ！','いい リズムだったぜ。つぎは なかまと セッションだな！'],
 ['ナンジャモ','ハッコウシティ','iono','でんき','さあ ちゅうもく！ びりっと ひかる しょうぶを はじめよー！','いまの わざ、みんな みた？ すっごい もりあがりだよ！'],
 ['メロコ','ほのおぐみのアジト','mela','ほのお','あたしらの ほんきを うけてみな！','やるじゃん。ふたつの ヨロイ、あんたなら つかいこなせるさ。'],
 ['せんこうのヌシ','ひがし３ばんエリア','','はがね','こうざんが ゆれる！ つちの なかから ながい からだが とびだした！','ペパー「よし！ スパイスも これで ３つめだ！」'],
 ['ハイダイ','カラフシティ','kofu','みず','いきの いい わざで どどーんと いくぞい！','みごとな うでまえ！ うみの めぐみに かんしゃじゃ！'],
 ['シュウメイ','どくぐみのアジト','atticus','どく','せっしゃの しのびの わざ、みやぶれるで ござるか？','あっぱれ！ なかまを おもう こころも みごとで ござる。'],
 ['アオキ','チャンプルタウン','larry','ノーマル','では、ひるやすみの うちに すませましょう。','おつかれさまです。ごはんが おいしく なりそうですね。'],
 ['ライム','フリッジタウン','ryme','ゴースト','ゆきも とける あつい ビートで こたえな！','いいねえ！ きんいろの おたからが あんたを まってるよ！'],
 ['リップ','ベイクタウン','tulip','エスパー','きみの こころは どんないろに かがやくのかしら？','いい えがおね。その かがやきを わすれないで。'],
 ['どしんのヌシ','ローストさばく','','じめん','すなけむりの むこうに きょだいな キバが みえる！','ペパー「むかしの ほんと そっくりだ。いったい どこから きたんだ？」'],
 ['オルティガ','フェアリーぐみのアジト','ortega','フェアリー','ぼくが しあげた この マシン、あなどらないでよ！','くやしいなあ。でも ぼくの なかまも すごいだろ？'],
 ['グルーシャ','ナッペやま','grusha','こおり','ここからは すべりだしたら とまれないよ。','８こめの バッジだね。きみの ねつ、つたわったよ。'],
 ['ぎりゅうのヌシ','オージャのみずうみ','','みず','ちいさな シャリタツが さけぶと、みずうみが おおきく うねった！','シャリタツが ぴょんと とびでた！ ペパー「これで スパイスが ぜんぶ そろったぞ！」'],
 ['ビワ','かくとうぐみのアジト','eri','かくとう','わたしは みんなを まもりたい！ ぜんりょくで いくよ！','きみとなら もっと つよくなれるね。コノヨザルを おねがい！'],
 ['ペパー','コサジのとうだい','arven-s','','げんきに なった マフィティフと おれの コンビに かてるかな？','おまえと であえて よかった。いっしょに おおあなへ いこう！'],
 ['クラベル','アカデミー せいもん','clavell-s','','がくいんちょうとして きみの けついを たしかめます。','りっぱに なりましたね。こうていで まつ ひとが いますよ。'],
 ['ボタン','よるの こうてい','penny','','みんなの ために、うちも ちゃんと むきあうから。','ありがと。みんなと また がっこうに いけるね。'],
 ['チリ','ポケモンリーグ','rika','じめん','めんせつは おしまい。ここからは ほんきで いくで！','ええ しょうぶやった！ ほな、つぎの ひとを よぼか。'],
 ['ポピー','ポケモンリーグ','poppy','はがね','ポピーの なかまは とっても かたくて つよいんですの！','まけちゃいましたの。つぎは あの おじちゃんですの！'],
 ['アオキ','ポケモンリーグ','larry','ひこう','こんどは そらからです。いつもと ちがう しごとも ありますから。','じぶんも たまには かぜに のってみますか。'],
 ['ハッサク','ポケモンリーグ','hassel','ドラゴン','さいごの かべを こえてみせてください！','ここまで そだったのですね……！ なみだが とまりません！'],
 ['オモダカ','リーグ ちょうじょう','geeta','','あなたの たからさがしで みつけた つよさを みせてください。','おめでとうございます。きょうから あなたも チャンピオンです！'],
 ['ネモ','テーブルシティ','nemona-s','','まってたよ！ おなじ チャンピオンどうし、おもいきり たたかおう！','たのしかった！ きみとの しょうぶが わたしの たからもの！'],
 ['オーリムAI','エリアゼロ・こだい','sada-ai','','こだいの きおくが めざめます。わたしを とめてください。','こだいへの とびらは とじました。みらいの かいろが のこっています。'],
 ['フトゥーAI','エリアゼロ・みらい','turo-ai','','さいごの ぼうぎょ プログラムが うごきだす。みらいを たのんだよ。','マシンは とまった。ここからさきは きみたちの じだいだ。'],
 ['スグリ','キタカミのさと','kieran','','おれ、おにさまの はなしが すきなんだ。まずは しょうぶ しよ？','わやだな……。こんどは おれだって！'],
 ['ゼイユ','キタカミセンター','carmine','','おまつりの まえに あたしが うでだめし してあげる！','なかなか やるじゃない。おめんの ひみつを さがすわよ！'],
 ['ともっこ','ともっこプラザ','','','おめんを もった ３びきが たちはだかった！','３びきが おめんを かえしてくれた。おにやまへ いそごう！'],
 ['オーガポン','おそれあな','','くさ','オーガポンが おめんを つけ、まっすぐ こちらを みている。','オーガポンが うれしそうに おめんを てわたしてくれた！'],
 ['アカマツ','ブルーベリーがくえん','crispin','ほのお','からい サンドウィッチみたいな あつい しょうぶに しようぜ！','いい あじ だしてるな！ ほのおの ちょうさも たのむぜ！'],
 ['ネリネ','ブルーベリーがくえん','amarys','はがね','はがねの じんけいで おあいていたします。','すばらしい さくせんです。いわの ちょうさを おねがいします。'],
 ['タロ','ブルーベリーがくえん','lacey','フェアリー','かわいいだけで かてると おもっていたら、ダメですよ！','おみごとです！ つぎの ちょうさにも きょうみが ありますか？'],
 ['カキツバタ','ブルーベリーがくえん','drayton','ドラゴン','かたくならずに、のびのび やろうぜ。','よし、チャンピオンに あいに いこうか。'],
 ['スグリ','ブルベリーグ','kieran-champion','','こんどこそ おれが かつ！ ここまで きたんだもん！','おれ、また たのしく しょうぶ したい。これ、カミッチュに つかってけろ。'],
 ['テラパゴス','ゼロのだいくうどう','','ノーマル','けっしょうの おくで ほしの ひかりが はじけた！','ほしの ひかりが おさまり、ちいさな テラパゴスが かおを だした。'],
 ['モモワロウ','キタカミのさと','','どく','あまい かおりに つつまれて、みんなが ふしぎな おどりを はじめた！','もとの みんなに もどった！ たからさがしの おもいでを かたりあおう。']
 ];

 const story=scenes.map(([name,city,trainerKey,type,before,afterLine],i)=>{
  const n=i+1,team=d.teams[i],wild=!trainerKey;
  const line=n===1||n===21||n===28;
  return {key:'p'+n,n,name,city,trainerKey,type,before,afterLine,wild,lv:d.levels[i],
   get team(){
    if(!line)return team;
    const index=starters.indexOf(state.starter),partner=starters[(Math.max(0,index)+(n===21?1:2))%3];
    return [...team.slice(0,-1),partner+(n===1?0:2)];
   },
   titan:titans.includes(n),star:stars.includes(n),id:wild?team[0]:null,
   badge:gymSteps.includes(n)?type+'バッジ':'',
   get tera(){return !wild&&n>2&&palFinal(this.team.at(-1))},
   chapter:n<=19?(stars.includes(n)?'スターダスト★ストリート':titans.includes(n)?'レジェンドルート':'チャンピオンロード'):
    n===20?'レジェンドルート':n<=22?'スターダスト★ストリート':n<=28?'チャンピオンロード':n<=30?'エリアゼロ':n<=34?'みどりのかめん':n<=40?'あおのえんばん':'ばんがいへん'
  };
 });
 const eggPlaces=['はじまり','がっこう','そうげん','いわば','ボウルタウン','うみべ','こうや','しっち','かざん','こうじょう','みずべ','やまみち','ゆきやま','エリアゼロ・こだい','エリアゼロ・みらい','キタカミ'];
 const eggs=d.eggs.map(([stage,ids],i)=>({island:stage,ids,name:eggPlaces[i]+'の タマゴ',lv:d.levels[stage]}));
 const shrines={1001:'くちきのほこら',1002:'とうれつのほこら',1003:'じんどのほこら',1004:'かなんのほこら'};
 const special=d.special.map(([n,id,lv,kind])=>{
  const shrine=kind==='四災',name=d.names[id],city=shrines[id]||'けっしょうの レイド';
  return {key:'pal-'+id,id,lv,team:[id],name,city,where:city,wild:true,shrine,crystalRaid:!shrine,
   afterBoss:'p'+n,unlockHint:story[n-1].name+'に かつ',
   before:shrine?'ほこらの とびらが ひらいた。ふういんされていた '+name+'が めを さました！':'けっしょうの ひかりから '+name+'が あらわれた！',
   afterLine:name+'は こちらを みて しずかに うなずいた。'};
 });
 const notes={
  950:'がけから おりてきた。こんどは きみと いっしょに あるきたいみたい！',
  942:'こいつ、サンドウィッチの においに つられて きたんだ。なかまに いれてやってくれよ！',
  962:'くちばしで だいじそうに こいしを はこんできた！',
  968:'ひかる てっこうを かじりながら ついてきた！',
  982:'のんびりした こですが、ここぞと いうときは たよりに なりますよ。',
  999:'たからばこから おとが するだろう？ コインを あつめて みな！',
  981:'うしろも みまもってくれる やさしい こよ。',
  984:'さばくの あしあとを たどると、おおきな キバが みえた！',
  977:'みずうみから かおを だして、おおきな くちを あけた！',
  978:'シャリタツが みずの うえを はねて、きみの うでに とびこんできた！',
  979:'たいせつな なかまを まもるために つよくなったんだ。きみとなら あんしんだよ！',
  983:'チャンピオンの あなたに、なかまを ひきいる このこを たくします。',
  1005:'こだいの そらを とんでいた つきの つばさが まいおりた。',
  1006:'みらいを まもる つるぎが ひかっている。',
  1007:'こだいから やってきた ともだちが サンドウィッチを まっている！',
  1008:'みらいから やってきた ともだちが うれしそうに でんきを はなった！',
  1011:'おれの じまんの りんご、いっしょに そだてて けろ！',
  1014:'たくましい うでを みせながら ちかづいてきた！',
  1015:'きのみを ひとつ わけてくれた。なかなおりの しるしかな？',
  1016:'きれいな はねを ひろげて まいおりた！',
  1017:'よっつの おめんを かかえて まっている。いっしょに おまつりに いこう！',
  1018:'はしを わたるなら こいつに まかせな。あんたの ちからに なるぜ！',
  1020:'こだいの ほのおを おって、ちょうさチームが もどってきた！',
  1021:'かみなりの むこうに、ながい くびの かげを みつけた！',
  1022:'いわやまに ひびく あしおとを たどり、みらいの １ぴきを みつけた！',
  1023:'ちょうさノートの ひかる つるぎと おなじ すがただ！',
  1024:'ちいさな こうらが にじいろに かがやいている。',
  1025:'もちを そっと しまって、なかまに なりたそうに こちらを みている。'
 };
 const gifts=[...[2,4].map((n,i)=>({key:'pal-partner-'+n,n,starterPool:true,name:'ごさんけの プレゼント（'+(i+2)+'ひきめ）',who:'クラベル',trainerKey:'clavell-s',where:'アカデミー',lv:i?20:15,before:i?'さいごの １ぴきも いっしょに つれていってください。':'もう １ぴき、いっしょに たびを する なかまを えらびましょう。'})),
  ...d.gifts.map(([n,id])=>{
   const b=story[n-1],person=[942,982,999,981,979,983,1011,1018].includes(id);
   return {key:'pal-gift-'+id,n,id,name:d.names[id],where:b.city,who:id===942?'ペパー':b.name,trainerKey:id===942?'arven-s':b.trainerKey,lv:b.lv,before:notes[id],encounterNarration:person?null:notes[id]};
  })].sort((a,b)=>a.n-b.n);
 for(const gift of gifts){
  gift.afterBoss='p'+gift.n;
  gift.unlockHint=story[gift.n-1].name+'に かつ';
  if(gift.n===4&&gift.starterPool)gift.unlockHint+=' ＋ ２ひきめを うけとる';
 }
 return {story,starters,evo,parents,numbers,branch,eggs,gifts,special,gyms:gymSteps.map(i=>story[i-1]),spears:[],last:'p27',income:d.income,dexIds:d.dexIds};
})();

function palCountCharcadet(){
 return state.owned.filter(p=>p.id===935).length+Number(sinnohSeen(936))+Number(sinnohSeen(937));
}
function palEggDone(id){return id===935?palCountCharcadet()>=2:sinnohSeen(id)}
function palDexCount(){return PAL.dexIds.filter(sinnohSeen).length}
function palEvolutionGate(id){
 if(id===935&&sinnohStage()<8)return 'メロコに かつと ２しゅるいの ヨロイが てにはいるよ。';
 if(id===1011&&sinnohStage()<39)return 'ブルベリーグで スグリに かつと ドラゴンエールの しょが てにはいるよ。';
 if(id===999&&!state.events.palCoin)return '「ぼうけん」で コインを あつめよう！';
 return '';
}
function palBranchButtons(p){
 return '<div class="stack">'+PAL.branch[p.id].map(([to,,item])=>`<button class="btn alt wide" ${palEvolutionGate(p.id)||sinnohSeen(to)?'disabled':''} onclick="evolve('${p.uid}',${to})">${item} → ${name(to)}<br>${sinnohSeen(to)?'✓ しんかずみ':'⚡ 50 ポケエネ'}</button>`).join('')+'</div>';
}
const PAL_MASKS=[1017,10273,10274,10275];
function palForm(p){return p.id===1017&&PAL_MASKS.includes(p.mask)?p.mask:p.id}
function palSetMask(uid,mask){
 if(!isPaldea()||battle||sinnohPreparing||!PAL_MASKS.includes(mask))return;
 const p=byUid(uid);
 if(p?.id!==1017||palForm(p)===mask)return;
 p.mask=mask;
 save();render();openPoke(uid);
 playBattleCry({id:1017});
}
function palTraining(p){
 const id=palForm(p);
 const info=`<div class="pal-types">${ownedTypeRow(id)}<b>${palFinal(id)?(sinnohStage()<2?'✦ カエデに かつと かいほう':'✦ テラバースト対応'):'さいごまで しんかさせよう'}</b></div>`;
 if(p.id!==1017)return info+(p.id===964?'<p class="notice">こうたいで いちど もどると、つぎは マイティフォルムで とうじょう！</p>':'');
 return info+`<h3>おめんを えらぶ</h3><div class="grid2 pal-masks">${PAL_MASKS.map((form,i)=>`<button class="poke ${form===id?'selected':''}" aria-pressed="${form===id}" onclick="palSetMask('${p.uid}',${form})">${img(form,p.shiny)}<strong>${['みどり','いど','かまど','いしずえ'][i]}のめん</strong>${ownedTypeRow(form)}</button>`).join('')}</div><p class="small">ツタこんぼうの タイプも おめんに あわせて かわるよ。</p>`;
}
function palEggs(){
 return sharedEggCollection('パルデアの タマゴ',PAL.eggs,sinnohStage(),eggComplete,(e,i,u)=>sharedEggCard(e,i,u,{
  rarity:()=>0,level:()=>e.lv,price:()=>10,unlockText:()=>e.island?PAL.story[e.island-1].name+'に かったら かいほう':'はじめから',hatchAction:'hatchSinnoh',complete:eggComplete
 }));
}
function palDexHint(id){
 const from=PAL.parents[id];
 if(from){
  const [,lv,item]=PAL.branch[from]?.find(([to])=>to===id)||PAL.evo[from];
  return name(from)+'から しんか · '+(lv?'Lv.'+lv:item)+(palEvolutionGate(from)?' ／ '+palEvolutionGate(from):'');
 }
 if(PAL.starters.includes(id))return 'がくいんで えらぶ ／ カエデ・コルサに かったら「ぼうけん」で うけとる';
 const egg=PAL.eggs.find(e=>e.ids.includes(id));
 if(egg)return egg.name+' · Lv.'+egg.lv+(id===935?'（２ひきまで）':'')+(egg.island?' ／ '+PAL.story[egg.island-1].name+'に かつ':'');
 const gift=PAL.gifts.find(g=>g.id===id);
 if(gift)return 'ぼうけん → あいに いく ／ '+gift.unlockHint+' · Lv.'+gift.lv;
 const sp=PAL.special.find(e=>e.id===id);
 return sp?'ぼうけん → '+sp.where+' ／ '+sp.unlockHint+' · Lv.'+sp.lv:'';
}
function palCoinReady(){return isPaldea()&&!!own(999)&&!state.events.palCoin}
function palCoins(){
 if(!palCoinReady()||battle)return;
 state.events.palCoin=true;save();render();
 showModal(`<h2>🪙 999まい あつまった！</h2>${rewardPortraits([own(999)])}<p>みはりとうの うえで さいごの １まいを はっけん！ コレクレーの たからばこが いっぱいに なったよ。</p><button class="btn gold wide" onclick="openPoke('${own(999).uid}')">しんかを ためす</button><button class="btn alt wide" onclick="closeModal()">あとで</button>`);
}
function palExtras(){
 const coin=palCoinReady()?'<div class="card"><h2>🪙 みはりとうの コイン</h2><p>コレクレーの たからばこに あと １まい！ みはりとうを しらべよう。</p><button class="btn gold wide" onclick="palCoins()">さいごの コインを さがす</button></div>':'';
 return coin+palEndingCard();
}
function palComplete(){return sinnohStage()===41&&palDexCount()===PAL.dexIds.length}
function palEndingCard(){
 return palComplete()?'<div class="card pal-crown"><h2>🏆 パルデアの たからもの</h2><p>ずかん 124ひき コンプリート！</p><button class="btn gold wide" onclick="palEnding()">きねんの １まいを みる</button></div>':'';
}
function palEnding(){
 if(!isPaldea()||battle||!palComplete())return;
 if(!state.events.palEnding){state.events.palEnding=true;save();render()}
 showModal(`<div class="pal-picture"><strong>✦ たからさがしの たつじん ✦</strong><h2>${esc(state.player)} の たからもの</h2><div class="pal-horizon"></div><div class="pal-friends">${[state.starter,1007,1008].map(id=>img(id)).join('')}</div><b>パルデアずかん　124 / 124</b></div><p>はじめの １ぴきから、さいごの １ぴきまで。きみが であった みんなが、たからものだよ！</p><button class="btn wide" onclick="closeModal()">また ぼうけんしよう！</button>`);
}

// Reuse the project's image resolvers. Never replace a missing trainer with somebody else.
function palTrainer(who,key){
 const label=esc(who),mark=esc(Array.from(who)[0]||'✦');
 const tag=`<span class="pal-initial" role="img" aria-label="${label}">${mark}</span>`;
 return key?`<span class="pal-person">${tag}<img alt="${label}" width="82" height="88" src="${trainerSpriteUrl(key)}" onload="this.previousElementSibling.hidden=true" onerror="this.remove()"></span>`:tag;
}
function palFallback(el,id,shiny){
 el.onerror=null;
 const type=paldeaReady()?PAL_DATA.pokemon[id]?.types.at(id>10249?-1:0)||'normal':'normal';
 const tint=OWNED_TYPE_COLORS[type]||'#435570';
 const num=paldeaReady()?PAL.numbers[id]||id:id;
 const mark=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path fill="${tint}" d="M50 4 92 28V73L50 96 8 73V28Z"/><path fill="#ffffff55" d="M50 4 68 35 92 28 49 90 8 28 32 35Z"/><circle fill="#162a49" cx="50" cy="50" r="26"/><text x="50" y="56" font-family="sans-serif" font-size="16" text-anchor="middle" font-weight="bold" fill="${shiny?'#ffdc5d':'white'}">${num}</text></svg>`;
 el.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(mark);
}
function palDialogue(b,when){
 const after=when==='after',raw=after?b.afterLine:b.before;
 // The defeated Titan is the opponent, but Arven is the speaker after every Titan battle.
 const arven=after&&b.titan?String(raw||'').match(/^(.*?)ペパー「(.*)」$/u):null;
 if(arven){
  const narration=arven[1].trim();
  return `<div class="gym-dialogue pal-dialogue">${palTrainer('ペパー','arven-s')}<div class="gym-dialogue-text"><b>ペパー</b>${narration?'<p>'+esc(narration)+'</p>':''}<p>「${esc(arven[2])}」</p></div></div>`;
 }
 const line=esc(raw);
 const portrait=b.wild?(b.team?.length===3?'':rewardPortraits([{id:b.id}])):palTrainer(b.name,b.trainerKey);
 return `<div class="gym-dialogue pal-dialogue">${portrait}<div class="gym-dialogue-text"><b>${esc(b.name)}</b><p>${b.wild?line:'「'+line+'」'}</p></div></div>`;
}
function palRouteSummary(n){
 const wins=PAL.story.slice(0,n);
 return `<div class="pal-route"><b>🏅 ジム ${sinnohBadges()}/8</b><b>⛰ ヌシ ${wins.filter(b=>b.titan).length}/5</b><b>★ スター団 ${wins.filter(b=>b.star).length}/5</b></div>`;
}
function palHome(){
 const b=sinnohCurrent(),n=sinnohStage();
 const headline=!state.starter?'アカデミーで たびだちの じゅんび':b?b.city:'たからさがし クリア！';
 const action=!state.starter?'<button class="btn wide" onclick="showSinnohProfessor()">パートナーを えらぶ</button>':b?`<p>${b.name} · おすすめ Lv.${b.lv}</p><button class="btn wide" onclick="changeTab('story')">ストーリーへ →</button>`:'<button class="btn wide" onclick="changeTab(\'dex\')">ずかんを みる</button>';
 const notice=sinnohNoticeCount();
 return `<div class="hero pal-map"><div>⚡ パルデアの ポケエネ</div><strong>${money(state.energy)}</strong><span>＋${currentIncome()} / じかん</span><div class="pal-horizon"></div></div>
 <div class="card pal-target"><div class="row between"><b>🧭 ${!state.starter?'たからさがし':b?.chapter||'ばんがいへん'}</b><small>${n} / 41</small></div><h2>${headline}</h2>${action}${palRouteSummary(n)}</div>
 ${notice?`<button class="btn alt wide" onclick="changeTab('events')">🎁 ぼうけんで まっているよ · ${notice}けん</button>`:''}
 ${palEndingCard()}${sharedPartyCard()}
 <div class="card"><h2>✦ テラバースト</h2><p>${n<2?'セルクルジムの カエデに かつと かいほう！':'さいごまで しんかした なかまと、しんかしない なかまが つかえるよ。'}</p><p class="small">１せんに １かい。こうかばつぐんの こうげきわざを えらぶと、２ばいが ４ばいに、４ばいが ８ばいに！ タイプと いりょくは そのままだよ。</p></div>
 <div class="card"><h2>📖 ぼうけんの きろく</h2><p>パルデアずかん　${palDexCount()} / 124ひき</p>${johtoHallRecordButton()}</div>${galarSources()}`;
}
function palMobileType(b){
 const type=PAL_DATA.moves[PAL_ACE_MOVES[b.n]].type;
 return `<div class="owned-type-row"><span class="owned-type-chip" style="--owned-type-color:${OWNED_TYPE_COLORS[type]}">${TYPE_JP[type]}</span></div>`;
}
function palStory(){
 const b=sinnohCurrent(),n=sinnohStage(),gym=PAL.gyms.indexOf(b);
 const label=gym>=0?'だい'+(gym+1)+'ジム · '+b.type+'タイプ':b?.chapter;
 const intro=!state.starter?'<button class="btn wide" onclick="showSinnohProfessor()">パートナーを えらぶ</button>':b?
 `<div class="card pal-target"><div class="row between"><span class="tag">${label}</span><small>${n+1} / 41</small></div><h2>${b.city}</h2>${palDialogue(b,'before')}
 <div class="alola-totem-team pal-lineup ${b.team.length===1?'pal-solo':''}">${b.team.map((id,i)=>`<div class="poke">${img(id)}<div class="name">${name(id)}</div>${b.star&&i===2?palMobileType(b):ownedTypeRow(id)}${b.star&&i===2?'<small>スターモービル</small>':''}${b.tera&&i===2&&palFinal(id)?'<small>✦ テラバースト</small>':''}${b.team.length===1?'<small>HPきょうか</small>':''}</div>`).join('')}</div>
 <div class="gal-prize"><b>おすすめ Lv.${b.lv}</b><span>しょうりで ⚡ ${b.lv*10}</span><small>１じかんの ポケエネ　${currentIncome()} → ${PAL.income[n+1]}</small></div>
 <button class="btn wide" onclick="startSinnohBattle()">⚔️ ちょうせんする！</button>${palRouteSummary(n)}</div>`:
 '<div class="card"><h2>🏆 パルデア クリア！</h2><p>キタカミのさとに えがおが もどった！ ぼうけんで モモワロウに あいに いこう。</p>'+johtoHallRecordButton()+'</div>';
 return intro+palEndingCard()+sharedStoryRoute(PAL.story.map(x=>x.name),n,sinnohBadges(),Math.min(4,Math.max(0,n-22)),'パルデア','３つの みちを めぐって、エリアゼロの なぞを とこう！')+sharedBadgeCollection(PAL.gyms,sinnohBadges());
}
function palReward(b){
 const text={
  2:'✦ テラバースト かいほう！ こうかばつぐんの わざで ためしてみよう！',
  8:'イワイノヨロイと ノロイノヨロイを てにいれた！ カルボウを ２ひき そだてよう。',
  17:'８この ジムバッジが そろった！',
  20:'レジェンドルート クリア！ マフィティフは すっかり げんきに なった！',
  22:'スターダスト★ストリート クリア！ スターだんが がっこうに もどってきた。',
  27:'🏆 でんどういり！ チャンピオンの ネモが まっているよ！',
  28:'チャンピオンロード クリア！ みんなで エリアゼロに むかおう。',
  30:'こだいと みらいが つながった！ みんなで かえろう。コライドンと ミライドンは「ぼうけん」で まっているよ。つぎは キタカミのさとへ！',
  34:'みどりのかめん クリア！ オーガポンの おめんを いくせいがめんで えらべるよ。',
  39:'ドラゴンエールの しょを てにいれた！ カミッチュに つかえるよ。',
  40:'あおのえんばん クリア！ テラパゴスに あったら キタカミに もどろう！',
  41:'ばんがいへん クリア！「ぼうけん」で モモワロウに あおう。ずかんを かんせいすると きねんの １まいが まっているよ！'
 }[b.n];
 const gifts=PAL.gifts.filter(g=>g.n===b.n&&sinnohGiftOpen(g));
 return (text?`<div class="notice">${text}</div>`:'')+(gifts.length?`<div class="notice">🎁 ぼうけん → あいに いく<br>${gifts.map(g=>g.name+' Lv.'+g.lv).join(' ／ ')}</div>`:'');
}
