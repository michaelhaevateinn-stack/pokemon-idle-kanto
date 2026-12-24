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
export const initializeApp=()=>({}),getAuth=()=>({currentUser:{uid:'fixture'}}),getFirestore=()=>({}),GoogleAuthProvider=class{},doc=()=>({}),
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
 p.add_init_script("""Math.random=()=>0.42; const wait=window.setTimeout;window.setTimeout=(fn,ms,...args)=>wait(fn,fn.name==='syncSave'?60:[2100,1550,1300,980].includes(ms)?Math.min(ms,1180):Math.min(ms,24),...args);""")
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
  # Load v7 in the intercepted tab and create seven disposable saves. Reopen each on v8.
  import subprocess
  latest=HTML
  HTML=subprocess.check_output(['git','show','bc51db3:index.html'])
  p.goto(entry);p.wait_for_function("cloudReady")
  fixtures=p.evaluate("""()=>{
    Date.now=()=>1800000000000;
    const list={kanto:1,johto:152,hoenn:252,sinnoh:387,unova:495,kalos:650,alola:722},cases=[];
    for(const [key,id] of Object.entries(list)){
      cloudLoad({uid:'fixture'},{...fresh(),activeRegion:key,player:'QA',starter:id,step:3,energy:500+id,
        regions:{walletsMigrated:true},alolaVersion:'unified',alolaStage:0,johtoStage:0,hoennStage:0,sinnohStage:0,unovaStage:0,kalosStage:0,
        zCrystals:[],events:{savedFlag:true}});
      add(id,10,true);save();cases.push(JSON.stringify(state));
    }
    return cases
  }""")
  HTML=latest;p.goto(entry);p.wait_for_function('cloudReady')
  for fixture in fixtures:
   old=json.loads(fixture);key=old['activeRegion']
   p.evaluate("""data=>{Date.now=()=>1800000000000;cloudLoad({uid:'fixture'},data);changeTab('home')}""",old)
   assert p.evaluate('activeRegionKey()')==key
   assert p.evaluate('state.energy')==old['energy']
   assert p.evaluate('state.owned')==old['owned'] and p.evaluate('state.team')==old['team']
   assert p.evaluate("state.events.savedFlag&&!isGalar()")
   shot('prior-'+key)
   tab('story');shot('route-'+key)
   p.evaluate("startBattle()")
   assert p.evaluate('!!battle'),(key,p.locator('body').inner_text()[:180])
   action('beginGymBattle');p.wait_for_function('battle&&!battle.busy')
   assert not p.locator('.gal-stage,.gal-icon,.gal-art').count()
   shot('fight-'+key)
   k=p.evaluate("idleBattleMoves(activeMon('allies')).findIndex(m=>m.power>0)")
   assert k>=0,key
   action('playerAttack('+str(k)+')')
   p.wait_for_function('!battle||!battle.busy||battle.awaitingVictorySwitch||battle.awaitingReplacement')
   assert p.evaluate('!battle||battle.turn>=2||battle.awaitingVictorySwitch||battle.awaitingReplacement'),key
   assert not errors,errors
   print('v7 -> v8',key,'save, home, story, battle OK')
  p.evaluate("battle=null;closeModal();localStorage.removeItem('qa')")
  p.goto(entry);p.wait_for_function('cloudReady')
  p.evaluate("""cloudLoad({uid:'fixture'},{...fresh(),player:'テスト',step:3,activeRegion:'alola',hallOfFame:{test:true},alolaVersion:'unified',alolaStage:25,regions:{walletsMigrated:true,kalosSave:{...fresh(),hallOfFame:{test:true}}}})""")
  p.locator('.title-region.galar').scroll_into_view_if_needed()
  shot('title');click('.title-region.galar');action('chooseSinnohStarter');shot('partner')
  action('pickSinnohStarter(810)');shot('home');tab('eggs');shot('eggs');action('hatchSinnoh(0)');shot('hatch');close()
  tab('home')
  art_counts=p.evaluate("""async()=>{
    const art=GAL.dexIds.flatMap(id=>[galarSprite(id),galarSprite(id,true)]);
    const trainers=Object.values(GAL_TRAINERS).map(k=>galarJersey(k));
    const others=GAL_ART_IDS.map(id=>galarSprite(+id));
    if(GAL.story.some(b=>!b.wild&&galarTrainerKey(b.name)==='guide'))throw Error('unknown trainer');
    await Promise.all([...art,...trainers,...others].map(src=>{const img=new Image();img.src=src;return img.decode()}));
    return [art.length,new Set(art).size,trainers.length,new Set(trainers).size,others.length]
  }""")
  assert art_counts[:4]==[216,216,21,21],art_counts
  print('artwork decoded',art_counts)
  click('.gal-art summary')
  icon=Path('apple-touch-icon.png').read_bytes()
  p.locator('#galInput').set_input_files([{'name':n,'mimeType':'image/png','buffer':icon if n!='811.png' else b'corrupt'} for n in ['810.png','back-810.png','trainer-hop.png','max-812.png','shiny-810.png','99999.png','811.png']])
  p.wait_for_function("document.getElementById('galArtReport')?.textContent.includes('5まい よみこみ ／ 2まい')")
  assert p.evaluate("""galarSprite(810).startsWith('blob:')&&galarSprite(810,true)===GAL_ART.get('shiny-810')&&galarSprite(810,false,'back')===GAL_ART.get('back-810')&&!JSON.stringify(state).includes('blob:')""")
  p.locator('.gal-art').scroll_into_view_if_needed();shot('art')
  assert p.evaluate("galarPortrait('ホップ').includes(GAL_ART.get('trainer-hop'))")
  p.evaluate("GAL_ART.forEach(v=>URL.revokeObjectURL(v));GAL_ART.clear();render()")
  tab('team');shot('team');tab('story');shot('hop')
  action('startSinnohBattle');action('beginGymBattle')
  p.wait_for_function('battle&&!battle.busy')
  p.wait_for_function("document.querySelector('#enemyFighter img').naturalWidth>0&&document.querySelector('#allyFighter img').naturalWidth>0")
  shot('battle')
  p.evaluate("battle.allies.forEach(a=>a.stats.attack=999)")
  finale=False
  for i in range(8):
   if not p.evaluate("!!battle"):break
   if p.evaluate("battle.awaitingVictorySwitch"):action('chooseVictorySwitch(-1)')
   p.wait_for_function("!battle||!battle.busy")
   if not p.evaluate("!!battle"):break
   k=p.evaluate("idleBattleMoves(activeMon('allies')).findIndex(m=>m.power>0)")
   action("playerAttack("+str(k)+")")
   if i==0:
    p.wait_for_function("document.querySelector('.gal-final')||!battle||!battle.busy")
    if p.locator('.gal-final').count():
     p.wait_for_timeout(540);shot('finale');click('.gal-final button');finale=True
   p.wait_for_function("!battle||battle.awaitingVictorySwitch||!battle.busy")
  assert finale
  assert p.evaluate("state.galarStage")==1
  shot('victory');close();tab('events');shot('gift');action('openSinnohGift(0)');action('claimSinnohGift(0,813)');close()
  p.wait_for_function("JSON.parse(localStorage.getItem('qa'))?.galarStage===1&&!cloudDirty")
  p.reload();p.wait_for_function("cloudReady&&state.galarStage===1")
  click('.title-region.galar')
  assert p.evaluate("!!own(813)&&state.events['sg_galar-partner-0']===true")
  p.evaluate("state.galarStage=5;state.galarSoup=3;state.energy=3000;state.owned[0].id=812;state.seen.push(811,812);state.owned[0].lv=40;render()")
  action('galarSoupMenu');shot('soup');action('galarUseSoup(812)');close()
  tab('story');action('startSinnohBattle');action('beginGymBattle')
  p.locator('.gal-intro').wait_for();p.wait_for_timeout(550);shot('stadium');click('.gal-intro button')
  p.wait_for_function('battle&&!battle.busy')
  p.evaluate("battle=null;closeModal();render()")
  tab('events');p.locator('#sinnoh-battle-list').scroll_into_view_if_needed();shot('raids')
  action('startSinnohSpecial(0)');action('beginGymBattle');p.wait_for_function("battle&&!battle.busy")
  action('toggleGalarMax');shot('max-ready')
  k=p.evaluate("idleBattleMoves(activeMon('allies')).findIndex(m=>!!galarPreview(battle,activeMon('allies'),m))")
  assert k>=0
  action('showBattleMoveInfo('+str(k)+')');shot('info')
  assert '必中' in p.locator('#modalContent').inner_text()
  close()
  action('playerAttack('+str(k)+')');p.locator('.gal-cut').first.wait_for()
  p.wait_for_timeout(600);shot('cut')
  p.locator('.gal-shards').wait_for();p.wait_for_timeout(190);shot('shatter')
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
  print('PASS',len(shots),'screens with external network blocked')
 except Exception:
  print('errors',errors,'blocked',blocked[:3],p.locator('body').inner_text()[:365])
  p.screenshot(path=str(out/'issue.png'));raise
 finally:browser.close()
