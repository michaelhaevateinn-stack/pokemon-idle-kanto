// Private offline build only. The base64 records are inert until a scene needs them.
const sessionUrls = new Map();
function privateAsset(key) {
 const item = document.getElementById('asset-' + key);
 if (!item) return sessionUrls.get(key);
 const bin = atob(item.textContent), bytes = new Uint8Array(bin.length);
 for (let i=0; i<bin.length; i++) bytes[i]=bin.charCodeAt(i);
 const url=URL.createObjectURL(new Blob([bytes], {type:item.dataset.mime}));
 sessionUrls.set(key,url);
 item.remove();
 return url;
}

const galTrackNames={field:'Lively City',normal:'Battle Theme I',gym:'Battle Theme II',raid:'Battle Theme III',leon:'Battle Theme IV',win:'Royal Castle'};
const galAudio={player:new Audio(),scene:'field',active:false,volume:0.35,muted:false,position:0,source:'',blocked:false};
const soundKey='idle-adventure-private-b6-sound';
function galBattleMusic(b){
 return b.raid?'raid':b.key==='leon'?'leon':GAL.gyms.some(g=>g.key===b.key)?'gym':'normal';
}
function showAudioStatus(){
 const a=galAudio, text=document.getElementById('gal-track');
 text.textContent=a.blocked?'タップで再開':!a.active?'タップで BGM':galTrackNames[a.scene];
 const button=document.getElementById('gal-mute');
 button.textContent=a.muted?'音を出す':'消音';
 button.setAttribute('aria-pressed',String(a.muted));
 const second=document.getElementById('gal-fight-mute');
 if(second){
  second.textContent=button.textContent;
  second.setAttribute('aria-pressed',String(a.muted));
 }
 document.getElementById('gal-volume').value=Math.round(a.volume*100);
}
function setGalSound(save=true){
 const a=galAudio;
 a.player.muted=a.muted;
 try{a.player.volume=a.volume}catch{}
 if(save)try{localStorage.setItem(soundKey,JSON.stringify({muted:a.muted,volume:a.volume}))}catch{}
 showAudioStatus();
}
function galMute(){galAudio.muted=!galAudio.muted;setGalSound()}
function galVolume(n){galAudio.volume=Math.max(0,Math.min(100,+n))/100;setGalSound()}
function galPlay(key){
 const a=galAudio,p=a.player;
 a.scene=key;
 if(!a.active||document.hidden)return;
 if(key!==a.source){
  if(a.source==='field'&&p.currentTime>0)a.position=p.currentTime;
  p.pause();
  p.src=privateAsset('song-'+key);
  a.source=key;
  p.loop=key!=='win';
  if(key==='field'&&a.position>0)try{p.currentTime=a.position}catch{}
 }else if(!p.paused)return;
 a.blocked=false;
 showAudioStatus();
 p.play().catch(e=>{
  if(a.source===key&&e.name!=='AbortError'){a.blocked=true;showAudioStatus()}
 });
}
function galStop(){galPlay('field')}
function galClearMusic(){galAudio.player.pause();galAudio.active=false}
function followScene(){
 if(!battle&&galAudio.scene!=='field'&&galAudio.scene!=='win')galPlay('field');
}
function wakeAudio(){
 if(document.hidden)return;
 galAudio.active=true;
 if(galAudio.player.paused)galPlay(galAudio.scene);
}
try{
 const preferences=JSON.parse(localStorage.getItem(soundKey));
 if(typeof preferences?.muted==='boolean')galAudio.muted=preferences.muted;
 if(preferences?.volume>=0&&preferences.volume<=1&&typeof preferences.volume==='number')galAudio.volume=preferences.volume;
}catch{}
setGalSound(false);
galAudio.player.addEventListener('ended',()=>{if(galAudio.scene==='win')galPlay('field')});
galAudio.player.addEventListener('error',()=>{galAudio.blocked=true;showAudioStatus()});
document.addEventListener('click',event=>{
 if(event.target.closest('#gal-mute,#gal-fight-mute'))return;
 wakeAudio();
},true);
document.getElementById('gal-mute').addEventListener('click',()=>{galMute();wakeAudio()});
document.getElementById('gal-volume').addEventListener('input',e=>{galVolume(e.target.value);wakeAudio()});
window.addEventListener('pagehide',()=>galAudio.player.pause());
function resumeMusic(){if(galAudio.active&&!document.hidden)wakeAudio()}
window.addEventListener('pageshow',resumeMusic);
document.addEventListener('visibilitychange',()=>{if(document.hidden)galAudio.player.pause();else resumeMusic()});
