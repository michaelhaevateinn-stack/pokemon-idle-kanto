"""Real offline entry, simulated audio transport. No recordings or generated sound."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path(os.getenv('GAL_TEST_DIR','.'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':320,'height':660},locale='ja-JP')
 errors=[];requests=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('request',lambda r:requests.append(r.url[:64]) if r.url.startswith('http') else None)
 p.set_default_timeout(5000)
 p.add_init_script("""window.calls=[];window.Audio=class{
  play(){this.paused=false;calls.push([galAudio.scene,this.loop,this.src.startsWith("blob:"),navigator.userActivation.isActive]);return Promise.resolve()}
  pause(){this.paused=true} removeAttribute(){this.src=''} load(){}
 }""")
 p.goto((out/'Galar-v8-beta5-Offline.html').resolve().as_uri())
 def click(key):p.locator('[onclick^="'+key+'"]:visible').first.click()
 click('openGalar');click('chooseSinnohStarter');click('pickSinnohStarter(810)')
 p.locator('.gal-music summary').click()
 js=p.evaluate
 for i,k in enumerate(['normal','gym','raid','leon','win']):
  p.locator('.gal-music input[type=file]').nth(i).set_input_files({'name':k+'.mp3','mimeType':'audio/mpeg','buffer':b'fixture - not audio'})
  p.locator('.gal-music button[onclick^=galPlay]').nth(i).click()
  assert js('calls.at(-1)')==[k,k!='win',True,True]
 p.locator('.gal-music input[type=range]').fill('24')
 click('galMute');assert js("galAudio.player.volume===0.24&&galAudio.player.muted")
 click('galMute');click('galStop')
 assert js('galAudio.player.paused&&!galAudio.player.muted&&document.documentElement.scrollWidth<=innerWidth')
 assert js("GAL.gyms.every(x=>galBattleMusic(x)==='gym')&&GAL.special.filter(x=>x.raid).every(x=>galBattleMusic(x)==='raid')&&galBattleMusic(GAL.story[20])==='leon'")
 assert js("!galarFileKey('max-810.png')&&galarFileKey('max-10191.png')==='max-10191'")
 p.locator('[data-tab=story]').click();click('startSinnohBattle');click('beginGymBattle')
 assert js("galAudio.scene==='normal'&&calls.at(-1)[3]")
 for _ in range(100):
  if js('!battle.busy'):break
  p.wait_for_timeout(100)
 assert js('!battle.busy')
 js("battle.enemies.forEach(e=>e.hp=0);endCheck()")
 assert js("galAudio.scene==='win'&&!galAudio.player.loop")
 js('closeModal()')
 assert js('!galAudio.scene&&galAudio.player.paused')
 p.reload()
 assert js('!galAudio.files.size')
 assert not errors and not requests,(errors,requests)
 print('PASS mock Audio: five private files, loop, volume, mute, tap, battle, victory, close, reload, no network')
 b.close()
