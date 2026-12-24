"""Build a local Galar trial without the production login module or any remote media."""
from pathlib import Path
import os
out=Path(os.getenv("GAL_TEST_DIR","."))
out.mkdir(parents=True,exist_ok=True)

import re
s=Path('index.html').read_text().split('<script type="module">')[0]
s=s.replace('<head>',"""<head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; media-src blob:">""",1)
s=re.sub('<link [^>]+>','',s)
s=s.replace("window.addEventListener('focus',()=>{if(!battle&&state.step>=3)render()});render();","window.addEventListener('focus',()=>{if(!battle&&state.step>=3)render()});")
s=s.replace("function rememberLoginParty(){","function rememberLoginParty(){return;")
s=s.replace("if(!cloudReady||cloudApplying)return;\n cloudDirty=true;clearTimeout(cloudTimer);cloudTimer=setTimeout(syncSave,800);","if(!cloudReady||cloudApplying)return;\n savePreview();")
s=s.replace('function renderTitle(){','function normalTitle(){')
s=s.replace('function renderSettings(){','function normalSettings(){')
s=s.replace('v8.0.0-beta.5','v8.0.0-beta.5 試遊版')
s=s.replace("try{apiCache=JSON.parse(localStorage.getItem(CACHE)||'{}')}catch{}",'')
s=s.replace("try{cryEnabled=localStorage.getItem('idle-cry-enabled')!=='0'}catch(e){}",'')
s+="""
<script>
const previewKey='idle-adventure-galar-8-beta5-local-only';
let previewMemory=false;
function savePreview(){
 try{localStorage.setItem(previewKey,JSON.stringify(state));previewMemory=false}
 catch(e){previewMemory=true}
}
function previewMax(){
 const k=Number(document.getElementById('preview-max').value),id=k===10191?892:k;
 const [,type]=GAL_MAX[k],m=galarConvert(k,{type,power:80,category:'physical',slug:'preview'});
 return galarCutIn({id,name:name(id)},m,'allies');
}
function renderTitle(){
 const forms=GAL.maxIds.flatMap(id=>galarMaxFor({id}));
 return `<div class="title-world"><div class="title-emblem">⚔️</div><h1>ガラルちほう</h1><p>ポケモン放置冒険 · v8.0.0-beta.5</p><span class="title-bw2">オフライン 試遊版</span></div>
 <div class="card"><h2>🏟️ スタジアムへ ようこそ！</h2><p>だい８しょうの ぼうけん。10にんの ジムリーダーと たたかって チャンピオンを めざそう！</p><p>ずかん ${galarDexCount()} / 108　しょうり ${sinnohStage()} / 27</p>
 <button class="btn wide" onclick="openGalar()">${state.starter?'ぼうけんを つづける':'ぼうけんを はじめる'} ▶</button></div>
 <div class="card"><h2>🎬 えんしゅつを みる</h2>
 <p class="small">ぼうけんの きろくは かわらないよ。</p>
 <button class="btn alt wide" onclick="galarEntrance(GAL.gyms[0])">スタジアム にゅうじょう</button>
 <select id="preview-max" style="margin:12px 0;width:100%;padding:10px;font-size:15px" aria-label="キョダイわざを えらぶ">${forms.map(k=>`<option value="${k}">${name(k===10191?892:k)} · ${GAL_MAX[k][0]}</option>`).join('')}</select>
 <button class="btn gold wide" onclick="previewMax()">キョダイわざを みる ▶</button></div>
 <div class="card"><h2>🎒 おためしメニュー</h2><p class="small">本番のセーブとは別です。画像は代わりのロボとヘルメットです。ホームから自分の画像も選べます。BGMはホームで手元の音源を選べます。${previewMemory?'この環境では閉じると記録が消えます。':'進行はこのブラウザに保存します。'}</p><p class="small">待たずに育成したいときは、下のボタンで試遊用のポケエネを追加できます。</p>
 <button class="btn alt wide" onclick="state.energy+=10000;save();render();toast('10000 ポケエネを ついかしたよ！')">⚡ ＋10,000 ポケエネ</button>
 <p>のこり ${money(state.energy)} ポケエネ</p></div>`;
}
function renderSettings(){return renderTitle()}
let savedPreview;
try{savedPreview=JSON.parse(localStorage.getItem(previewKey))}catch(e){previewMemory=true}
state=savedPreview?.activeRegion==='galar'?savedPreview:{...fresh(),player:'トレーナー',step:3,activeRegion:'galar',galarStage:0,galarSoup:0,galarMax:[],regions:{walletsMigrated:true}};
cloudReady=true;cloudApplying=false;tab='title';savePreview();render();
window.addEventListener('pagehide',savePreview);
</script></body></html>
"""
assert 'firebase-app.js' not in s and 'savePreview();' in s and 'function normalTitle()' in s
if os.getenv('GAL_PRIVATE_DIR'):
    from private_galar import build_private
    build_private(s,os.environ['GAL_PRIVATE_DIR'],out)
else:
    (out/'Galar-v8-beta5-Offline.html').write_text(s,encoding='utf-8')
