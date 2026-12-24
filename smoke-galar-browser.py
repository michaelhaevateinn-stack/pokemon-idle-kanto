"""Run from repository root with playwright + Chromium. All network calls are intercepted."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys,os
out=Path(os.getenv('GAL_TEST_DIR','../galar-build'))
out.mkdir(exist_ok=True)
HTML=Path('index.html').read_bytes()
entry="https://michaelhaevateinn-stack.github.io/pokemon-idle-kanto/"
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 p=browser.new_page(viewport={'width':390,'height':844},locale='ja-JP',service_workers='block')
 blocked=[]; errors=[]; shots=[]
 def route(r):
  if r.request.url==entry:r.fulfill(status=200,body=HTML,content_type='text/html; charset=UTF-8')
  elif r.request.url.startswith('https://www.gstatic.com/firebasejs/'):
   js="""
export const initializeApp=()=>({}),getAuth=()=>({}),getFirestore=()=>({}),GoogleAuthProvider=class{},doc=()=>({}),
signInWithPopup=()=>{},signInWithRedirect=()=>{},signOut=()=>{},getRedirectResult=async()=>{},
getDoc=async()=>({exists:()=>true,data:()=>({save:JSON.parse(localStorage.getItem('qa')||'null')})}),
setDoc=async(_,value)=>localStorage.setItem('qa',JSON.stringify(value.save)),
onSnapshot=()=>()=>{},runTransaction=()=>{},
onAuthStateChanged=(a,cb)=>cb({uid:'fixture',displayName:'テスト'});
"""
   r.fulfill(status=200,body=js,content_type='text/javascript',headers={'access-control-allow-origin':'*'})
  else:
   blocked.append(r.request.url);r.abort()
 p.route('**/*',route)
 p.on('pageerror',lambda exc: errors.append(str(exc)))
 p.on('console',lambda msg: print(msg.text[:210]) if msg.type=='error' and 'Failed to load' not in msg.text else None)
 p.set_default_timeout(4000)
 p.add_init_script("""Math.random=()=>0.42; const wait=window.setTimeout;window.setTimeout=(fn,ms,...args)=>wait(fn,fn.name==='syncSave'?60:ms===1450?600:Math.min(ms,24),...args);""")
 def shot(label):
  p.wait_for_timeout(80)
  p.screenshot(path=str(out/(label+'.png')))
  shots.append(label)
  overflow=p.evaluate("document.documentElement.scrollWidth-innerWidth")
  assert overflow<=1,(label,overflow)
  assert not errors,errors
  assert 'undefined' not in p.locator('body').inner_text()
 def click(css):p.locator(css).first.click()
 def tab(name):click('#nav [data-tab="'+name+'"]')
 def action(name):click('button[onclick^="'+name+'"]')
 def close():p.evaluate('closeModal()')
 try:
  p.goto(entry)
  p.wait_for_function("cloudReady")
  p.evaluate("""cloudLoad({uid:'fixture'},{...fresh(),player:'テスト',step:3,activeRegion:'alola',hallOfFame:{test:true},alolaVersion:'unified',alolaStage:25,regions:{walletsMigrated:true,kalosSave:{...fresh(),hallOfFame:{test:true}}}})""")
  p.locator('.title-region.galar').scroll_into_view_if_needed()
  shot('title');click('.title-region.galar');action('chooseSinnohStarter');shot('partner')
  action('pickSinnohStarter(810)');shot('home');tab('eggs');shot('eggs');action('hatchSinnoh(0)');shot('hatch');close()
  tab('team');shot('team');tab('story');shot('hop')
  action('startSinnohBattle');action('beginGymBattle')
  p.wait_for_function('battle&&!battle.busy')
  shot('battle')
  p.evaluate("battle.allies.forEach(a=>a.stats.attack=999)")
  for i in range(8):
   if not p.evaluate("!!battle"):break
   if p.evaluate("battle.awaitingVictorySwitch"):action('chooseVictorySwitch(-1)')
   p.wait_for_function("!battle||!battle.busy")
   if not p.evaluate("!!battle"):break
   k=p.evaluate("idleBattleMoves(activeMon('allies')).findIndex(m=>m.power>0)")
   action("playerAttack("+str(k)+")")
   p.wait_for_function("!battle||battle.awaitingVictorySwitch||!battle.busy")
  assert p.evaluate("state.galarStage")==1
  shot('victory');close();tab('events');shot('gift');action('openSinnohGift(0)');action('claimSinnohGift(0,813)');close()
  p.wait_for_function("JSON.parse(localStorage.getItem('qa'))?.galarStage===1&&!cloudDirty")
  p.reload();p.wait_for_function("cloudReady&&state.galarStage===1")
  click('.title-region.galar')
  assert p.evaluate("!!own(813)&&state.events['sg_galar-partner-0']===true")
  p.evaluate("state.galarStage=5;state.galarSoup=3;state.energy=3000;state.owned[0].id=812;state.seen.push(811,812);state.owned[0].lv=40;render()")
  action('galarSoupMenu');shot('soup');action('galarUseSoup(812)');close()
  tab('events');p.locator('#sinnoh-battle-list').scroll_into_view_if_needed();shot('raids')
  action('startSinnohSpecial(0)');action('beginGymBattle');p.wait_for_function("battle&&!battle.busy")
  action('toggleGalarMax');shot('max-ready')
  k=p.evaluate("idleBattleMoves(activeMon('allies')).findIndex(m=>!!galarPreview(battle,activeMon('allies'),m))")
  assert k>=0
  action('playerAttack('+str(k)+')');p.locator('.gal-cut').first.wait_for();shot('cut')
  p.wait_for_function("!battle||battle.awaitingReplacement||!battle.busy")
  shot('max-used')
  print('raid',p.evaluate("battle&&[battle.playerMaxUsed,battle.enemyMaxUsed,battle.log,battle.enemies[0].barrier]"))
  assert p.evaluate('battle?.playerMaxUsed&&battle.enemyMaxUsed&&!activeMon("enemies").barrier')
  p.evaluate("battle=null;closeModal();changeTab('dex')");shot('dex')
  p.evaluate("state.galarStage=20;changeTab('story')");shot('leon')
  p.evaluate("state.galarStage=21;state.hallOfFame={player:state.player,team:[state.owned[0]]};changeTab('home')");shot('isle')
  p.evaluate("state.galarStage=26;changeTab('story')");shot('tundra')
  p.evaluate("state.galarStage=27;changeTab('events')");shot('postgame')
  assert not errors,errors
  print('PASS',len(shots),'screens. Blocked',len(blocked),list(set(blocked))[:3])
 except Exception:
  print('errors',errors,'blocked',blocked[:3],p.locator('body').inner_text()[:365])
  p.screenshot(path=str(out/'issue.png'));raise
 finally:browser.close()
