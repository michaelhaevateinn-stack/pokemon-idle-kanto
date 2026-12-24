from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path(os.getenv("GAL_TEST_DIR","."))
with sync_playwright() as w:
 browser=w.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 p=browser.new_page(viewport={'width':390,'height':844})
 p.set_default_timeout(4500)
 errors=[];req=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:req.append(r.url) if r.url.startswith('http') else None)
 p.add_init_script("const original=setTimeout;window.setTimeout=(fn,ms,...args)=>original(fn,Math.min(55,ms),...args)")
 private=bool(os.getenv('GAL_PRIVATE_DIR'))
 trial="Galar-v8-beta6-Private.html" if private else "Galar-v8-beta5-Offline.html"
 p.goto((out/trial).resolve().as_uri())
 def click(s):p.locator('[onclick^="'+s+'"]:visible').first.click()
 try:
  click('state.energy+=10000');click('openGalar');click('chooseSinnohStarter');click('pickSinnohStarter(813)')
  click('openPoke')
  for _ in range(10):click('levelUp')
  assert p.evaluate('state.owned[0].lv')==20
  click('closeModal')
  p.locator('[data-tab="story"]').click();click('startSinnohBattle');click('beginGymBattle')
  if private:
   p.locator('#gal-fight-mute').click()
   assert p.evaluate("galAudio.player.muted&&galAudio.scene==='normal'")
   assert 'Battle Theme I' in p.locator('.battle-sound-row').inner_text()
   assert 'みとうろく' not in p.locator('.battle-sound-row').inner_text()
   p.locator('#gal-fight-mute').click()
   assert not p.evaluate('galAudio.player.muted')
   p.screenshot(path=str(out/'battle-final.png'))
  for i in range(12):
   for _ in range(55):
    if p.evaluate('!battle||!battle.busy||battle.awaitingVictorySwitch'):break
    p.wait_for_timeout(80)
   if not p.evaluate('!!battle'):break
   if p.evaluate('battle.awaitingVictorySwitch'):click('chooseVictorySwitch(-1)');continue
   j=p.evaluate("""()=>{const a=activeMon('allies'),e=activeMon('enemies');const scores=idleBattleMoves(a).map(m=>(m.power||0)*eff(m,e)*(a.types.includes(m.type)?1.5:1));return scores.indexOf(Math.max(...scores))}""")
   click('playerAttack('+str(j)+')')
  p.reload();click('openGalar')
  assert p.evaluate("state.galarStage===1&&state.starter===813&&state.owned[0].lv===20")
  p.locator('[data-tab="events"]').click();click('openSinnohGift(0)');click('claimSinnohGift(0,810)')
  p.reload();click('openGalar')
  assert p.evaluate("state.owned.filter(x=>x.id===810).length===1&&state.events['sg_galar-partner-0']")
  assert not errors and not req,(errors,req)
  print('Offline file PASS. Button-only energy, starter, training to Lv20, first victory, reload, gift, reload. No external requests. Only wait times reduced.')
 except Exception:
  print(errors,req,p.locator('body').inner_text()[-450:])
  p.screenshot(path=str(out/'entry-error.png'));raise
 finally:browser.close()
