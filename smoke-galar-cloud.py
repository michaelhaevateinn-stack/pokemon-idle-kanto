"""Exercise the real Firebase bridge with an isolated, in-memory Firestore double."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
entry="https://michaelhaevateinn-stack.github.io/pokemon-idle-kanto/"
html=Path("index.html").read_bytes()
mock="""
const user={uid:'fixture',displayName:'テスト'};
const merge=(old,patch)=>{
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||!Object.keys(patch).length)return patch;
 const copy={...old};for(const [k,v] of Object.entries(patch))copy[k]=merge(copy[k],v);return copy
};
const snap=()=>({exists:()=>true,data:()=>JSON.parse(localStorage.getItem('mockDoc')||'{}')});
export const initializeApp=()=>({}),getAuth=()=>({currentUser:user}),getFirestore=()=>({}),GoogleAuthProvider=class{},doc=()=>({}),
signInWithPopup=()=>{},signInWithRedirect=()=>{},signOut=()=>{window.signedOut=true},getRedirectResult=async()=>{},
getDoc=async()=>{if(window.failRead)throw Error('mock read');return snap()},
setDoc=async(_,patch,options)=>{
 window.writes++;
 if(window.failWrite)throw Error('mock write');
 if(window.hold)await new Promise(done=>window.finishWrite=done);
 const old=snap().data();
 const doc=options.merge?merge(old,patch):{...old,...Object.fromEntries(options.mergeFields.map(k=>[k,patch[k]]))};
 localStorage.setItem('mockDoc',JSON.stringify(doc));
 window.listener?.(snap());
},
onSnapshot=(_,f)=>{window.listener=f;return ()=>{window.listener=null}},
runTransaction=async(_,fn)=>fn({get:getDoc,update:(_,patch)=>{
 const data=snap().data();
 for(const [key,value] of Object.entries(patch)){const keys=key.split('.'),last=keys.pop();keys.reduce((obj,k)=>obj[k],data)[last]=value}
 localStorage.setItem('mockDoc',JSON.stringify(data));
}}),
onAuthStateChanged=(a,cb)=>cb(user);
"""
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 p=browser.new_page(service_workers='block');p.set_default_timeout(4000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  if r.request.url==entry:r.fulfill(status=200,body=html,content_type='text/html; charset=UTF-8')
  elif r.request.url.startswith('https://www.gstatic.com/firebasejs/'):
   r.fulfill(status=200,body=mock,content_type='text/javascript',headers={'access-control-allow-origin':'*'})
  else:r.abort()
 p.route('**/*',route)
 p.add_init_script("""window.writes=0;Date.now=()=>1800000000000;
 window.readMock=()=>JSON.parse(localStorage.getItem('mockDoc')||'{}');
 const timer=setTimeout;window.setTimeout=(fn,ms,...args)=>timer(fn,ms===1000?80:ms,...args)""")
 p.on("dialog",lambda d:d.accept())
 js=p.evaluate
 def reload():
  p.goto(entry);p.wait_for_function("cloudReady&&!!window.listener")
 reload()
 js("""()=>{
  const alola={...fresh(),player:'QA',activeRegion:'alola',step:3,starter:722,alolaVersion:'unified',zCrystals:[],alolaStage:25,energy:789,hallOfFame:{player:'QA',team:[]},events:{prior:true},regions:{walletsMigrated:true,kalosSave:{...fresh(),hallOfFame:{player:'QA',team:[]}}}};
  for(const [index,key] of ['kanto','johto','hoenn','sinnoh','unova','kalos'].entries()){
   alola.regions[key+'Save']={...fresh(),step:3,player:'QA',johtoStage:JOHTO_ORDER.length,energy:600+index,events:{[key]:true},hallOfFame:{player:'QA',team:[]}};
  }
  localStorage.setItem('mockDoc',JSON.stringify({save:alola,adminSave:{...fresh(),player:'TEST',admin:true},untouched:'marker'}))
 }""")
 reload()
 js("openGalar();pickSinnohStarter(810);state.events.qa=true;save()")
 assert js('cloudDirty&&isGalar()')
 js("window.failWrite=true;syncSave()")
 assert js("cloudDirty&&!cloudBusy&&readMock().save.activeRegion==='alola'")
 js("window.failWrite=false;window.hold=true;void syncSave()")
 p.wait_for_function("!!window.finishWrite")
 js("state.events.second=true;save();window.hold=false;window.finishWrite()")
 p.wait_for_function("!cloudBusy")
 assert js("cloudDirty&&!readMock().save.events.second")
 js("syncSave()")
 assert js("readMock().save.events.second&&!cloudDirty")
 assert js("readMock().save.regions.alolaSave.energy===789&&readMock().untouched==='marker'&&readMock().adminSave.player==='TEST'")
 print('PASS retry, concurrent local edits, independent slots and Alola wallet')
 reload()
 assert js("state.events.qa&&state.events.second&&own(810).lv===10&&isGalar()")
 js("openAlola();save();syncSave()")
 reload()
 assert js("state.events.prior&&state.energy===789&&state.regions.galarSave.events.qa")
 assert js("!state.events.qa&&!state.events.second&&state.galarStage===undefined"),'active Galar keys leaked into Alola'
 js("openGalar();syncSave()")
 reload()
 assert js("!state.events.prior&&state.events.qa&&state.energy===100")
 print('PASS Galar to Alola to Galar after document merges and reloads')
 for i,key in enumerate(['kanto','johto','hoenn','sinnoh','unova','kalos']):
  js("k=>{enterRegion(k);return syncSave()}",key)
  reload()
  assert js("k=>activeRegionKey()===k&&state.events[k]&&!state.events.qa&&state.galarStage===undefined",key),key
  assert js('state.energy')==600+i,key
  js("openGalar();syncSave()")
  reload()
  assert js("k=>isGalar()&&state.events.qa&&!state.events[k]&&state.energy===100&&state.regions[k+'Save'].events[k]",key)
 print('PASS seven legacy region wallets and events across slot writes and reloads')
 js("window.failRead=true;switchSaveMode('admin')")
 assert js("saveMode==='normal'&&state.events.qa")
 js("window.failRead=false;switchSaveMode('admin')")
 assert js("state.admin&&state.player==='TEST'")
 js("firebaseBridge.giftEnergy('galar',77,'fixture')")
 js("switchSaveMode('normal')")
 assert js("isGalar()&&state.energy===177&&!state.admin&&state.events.qa")
 print('PASS mode rollback, admin slot and gift transaction')
 reload()
 js("window.listener({exists:()=>true,data:()=>({save:{...state,energy:321}})})")
 assert js("state.energy===321")
 js("state.energy=432;save();window.listener({exists:()=>true,data:()=>({save:{...state,energy:333}})})")
 assert js("state.energy===432")
 js("window.dispatchEvent(new Event('pagehide'))")
 assert js("readMock().save.energy===432"),'pending save not started before page exit'
 print('PASS snapshot, pending local change and pagehide flush')
 p.wait_for_function('!cloudBusy')
 js("window.listener({metadata:{hasPendingWrites:true},exists:()=>true,data:()=>({save:{...state,energy:123}})})")
 assert js("state.energy===432")
 js("window.failWrite=true;state.energy=445;save();cloudLogout()")
 assert js("cloudDirty&&!logoutPending&&!window.signedOut&&state.energy===445&&readMock().save.energy===432")
 js("window.failWrite=false;cloudLogout()")
 assert js("!cloudDirty&&!logoutPending&&window.signedOut&&readMock().save.energy===445")
 print('PASS ignore pending snapshots, prevent logout on failed save, allow logout after retry')
 assert not errors,errors
 browser.close()
