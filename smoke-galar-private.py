"""Playwright test of the self-contained private HTML. Write QA captures outside Git."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.environ['GAL_TEST_DIR']).resolve()
entry=(out/'Galar-v8-beta6-Private.html').as_uri()
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.environ['CHROMIUM'],args=['--no-sandbox','--autoplay-policy=user-gesture-required'],ignore_default_args=['--mute-audio'])
 p=browser.new_page(viewport={'width':390,'height':844},locale='ja-JP',service_workers='block')
 p.set_default_timeout(5000)
 errors=[];req=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:req.append(r.url[:110]) if r.url.startswith('http') else None)
 p.on('dialog',lambda d:d.accept())
 js=p.evaluate
 def click(s):p.locator('[onclick^="'+s+'"]:visible').first.click()
 def tab(t):p.locator('[data-tab="'+t+'"]').click()
 def shot(label):
  p.wait_for_timeout(140)
  p.screenshot(path=out/(label+'.png'))
  assert js('document.documentElement.scrollWidth<=innerWidth+1'),label
  assert not errors and not req,(errors,req)
 def status():
  return js("()=>{const a=galAudio,p=a.player;return [a.scene,a.source,p.paused,p.readyState,p.currentTime,p.duration,p.volume,p.muted,p.loop,p.webkitAudioDecodedByteCount,p.error?.message]}")
 def wait(expr,n=120):
  for _ in range(n):
   if js(expr):return
   p.wait_for_timeout(65)
  raise AssertionError((expr,status(),errors,req))
 def cue(key):
  wait("galAudio.source==='"+key+"'&&!galAudio.player.paused&&galAudio.player.readyState>=2&&galAudio.player.currentTime>0.06")
  s=status()
  assert s[8]==(key!='win') and not s[-1],s
  p.wait_for_timeout(180)
  assert status()[4]>s[4],s
  assert s[9] is None or s[9]>0,s
  print('PLAY',s,flush=True)
 try:
  p.goto(entry)
  assert js("!galAudio.active&&galAudio.player.paused")
  shot('title')
  click('openGalar');cue('field');shot('professor')
  click('chooseSinnohStarter');shot('starters');click('pickSinnohStarter(810)');shot('home')
  anchor=status()[4]
  click('openPoke');shot('level');click('closeModal')
  tab('events');tab('team')
  assert status()[0]=='field' and status()[4]>anchor
  tab('story');shot('hop');click('startSinnohBattle');shot('intro');click('beginGymBattle');cue('normal')
  wait('!battle.busy');shot('battle')
  # Force a first victory here to exercise real reward screens and the full audio tail.
  js('battle.enemies.forEach(m=>m.hp=0);endCheck()')
  cue('win');shot('victory')
  wait("galAudio.scene==='field'",230);cue('field')
  js("closeModal()");tab('events');click('openSinnohGift(0)');click('claimSinnohGift(0,813)')
  shot('reward');js("closeModal()")
  p.locator('#gal-volume').fill('23')
  p.locator('#gal-mute').click()
  assert status()[6:8]==[0.23,True]
  p.reload()
  assert js("!galAudio.active&&galAudio.player.paused&&galAudio.muted&&galAudio.volume===0.23&&state.starter===810&&!!own(813)")
  assert js("Object.keys(localStorage).every(k=>k===soundKey||k===previewKey)")
  p.locator('#gal-mute').click();cue('field')
  assert not status()[7]
  click('openGalar')
  tab('dex');shot('dex')
  js("state.shinySeen.push(810);openDex(810,true)")
  shot('shiny')
  assert js("document.querySelector('.dex-detail-image img').src===privateAsset('shiny-810')")
  js("closeModal();state.galarStage=5;state.galarSoup=3;state.energy=3000;state.owned[0].id=812;state.seen.push(811,812);state.owned[0].lv=40;changeTab('home')")
  click('galarSoupMenu');click('galarUseSoup(812)');js('closeModal()')
  tab('story');click('startSinnohBattle');click('beginGymBattle');cue('gym')
  p.locator('.gal-intro').wait_for();p.wait_for_timeout(480);shot('stadium')
  wait('!battle.busy')
  click('retreat');cue('field')
  tab('events');click('startSinnohSpecial(0)');click('beginGymBattle');cue('raid')
  wait('!battle.busy')
  click('toggleGalarMax')
  index=js("idleBattleMoves(activeMon('allies')).findIndex(m=>!!galarPreview(battle,activeMon('allies'),m))")
  assert index>=0
  click("playerAttack("+str(index)+")")
  p.locator('.gal-cut').first.wait_for()
  p.wait_for_timeout(660);shot('gmax')
  wait('battle&&!battle.busy',260)
  assert js('battle.playerMaxUsed&&battle.enemyMaxUsed&&!activeMon("enemies").barrier')
  click('retreat');cue('field')
  js("state.galarStage=20;changeTab('story')")
  click('startSinnohBattle');click('beginGymBattle');cue('leon')
  wait('!battle.busy');shot('leon')
  click('retreat');cue('field')
  # Restore from the near-end position, checking an actual loop on the real player.
  js('galAudio.player.currentTime=galAudio.player.duration-0.45')
  wait('galAudio.player.currentTime<1.5')
  cue('field')
  assert not errors and not req,(errors,req)
  print('PASS all six MP3s, field loop, victory end, mute, volume, reload, gym, raid, champion, no network')
 except Exception:
  print('ERROR',errors,req,p.locator('body').inner_text()[:230])
  p.screenshot(path=out/'error.png')
  raise
 finally:browser.close()
