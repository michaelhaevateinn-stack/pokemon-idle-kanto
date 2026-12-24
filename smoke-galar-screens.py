"""Exercise the delivery HTML using a clean, offline browser profile and local-only scenarios."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

out=Path(os.getenv('GAL_TEST_DIR','.'))
entry=(out/'Galar-v8-beta5-Offline.html').resolve().as_uri()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 p=browser.new_page(viewport={'width':350,'height':804},locale='ja-JP',service_workers='block')
 p.set_default_timeout(5500)
 errors=[];requests=[];shots=[]
 p.on('request',lambda r:requests.append(r.url[:95]) if r.url.startswith('http') else None)
 p.on('pageerror',lambda exc:errors.append(str(exc)))
 p.on('dialog',lambda d:d.accept())
 p.add_init_script("""const timer=setTimeout;window.setTimeout=(fn,ms,...a)=>timer(fn,Math.min(ms,110),...a)""")
 js=p.evaluate
 def click(selector):p.locator(selector).first.click()
 def act(f):click('[onclick^="'+f+'"]:visible')
 def tab(t):click('#nav [data-tab="'+t+'"]')
 def close():js("closeModal()")
 def snap(label):
  p.wait_for_timeout(70)
  issues=js("""async()=>{
   const pics=[...document.images].filter(x=>x.getClientRects().length);
   const broken=[];
   for(const el of pics){
    el.loading='eager';
    try{await el.decode()}catch{broken.push(el.alt)}
    if(!el.naturalWidth||!el.clientWidth)broken.push(el.alt)
   }
   const modal=document.querySelector('#modalContent');
   const overflow=modal?.clientWidth?modal.scrollWidth-modal.clientWidth:0;
   return [broken,document.documentElement.scrollWidth-innerWidth,overflow,/undefined|NaN|Lv\\.0で/.test(document.body.innerText)]
  }""")
  p.screenshot(path=str(out/('check-'+label+'.png')))
  shots.append(label)
  assert not issues[0] and max(issues[1:3])<=1 and not issues[3],(label,issues)
  assert not errors and not requests,(label,errors,requests)
 try:
  p.goto(entry)
  act('openGalar');snap('welcome');act('chooseSinnohStarter');act('pickSinnohStarter(810)')
  click('.home-party-poke');snap('level')
  click('.gal-level button:last-child')
  assert js('own(810).lv===15&&Math.floor(state.energy)===35')
  assert p.locator('.gal-level button').count()==1
  click('.gal-level button:first-child');act('evolve(');click('#evolutionDone')
  assert js('!!own(811)&&Math.floor(state.energy)===19')
  tab('eggs');act('hatchSinnoh(0)');snap('new-hatch');close()
  assert js('Math.floor(state.energy)===9&&state.owned.length===2')
  p.reload();act('openGalar')
  assert js('!!own(811)&&state.owned.length===2&&Math.floor(state.energy)===9')
  click('.gal-art summary');p.locator('.gal-art').scroll_into_view_if_needed()
  sample=Path('apple-touch-icon.png').read_bytes()
  p.locator('#galInput').set_input_files([{'name':n+'.png','mimeType':'image/png','buffer':sample} for n in ['811','trainer-hop','max-812','6','back-811']])
  p.locator('.gal-remove').wait_for()
  assert js('GAL_ART.size===5&&!JSON.stringify(state).includes("blob:")')
  assert all('1 /' in txt for txt in p.locator('.gal-image-group summary').all_inner_texts())
  snap('art-panel');click('.gal-remove');assert js("!GAL_ART.size")
  tab('home');snap('party')
  js("""state.galarStage=5;state.galarSoup=3;state.energy=5000;state.owned[0].id=812;state.owned[0].lv=45;
     state.seen.push(812);add(892,80,false);add(888,75,false);state.events['ss_galar-888']=true;render()""")
  act('galarSoupMenu');snap('soup');act('galarUseSoup(812)');act('galarUseSoup(892)');close()
  assert js("state.galarSoup===1")
  click('.home-party-poke');act('editMoves(');p.locator('.move-choice').first.wait_for();snap('moves')
  assert js("""async()=>window._moveSelected.join(',')===(await fighter(812,45,own(812).uid)).moves.map(x=>x.slug).join(',')""")
  act('saveMoves()');assert js("!own(812).auto")
  act('editMoves(');act('galarResetMoves()');assert js("own(812).auto");close()
  js("openPoke(own(892).uid)");act('editMoves(');p.locator('.gal-lesson').wait_for()
  assert 'キョダイレンゲキ' in p.locator('.gal-lesson').inner_text()
  snap('urshifu');close()
  tab('home');act('galarCrown(888)');snap('crown');act('toggleTeam(')
  snap('swap');act('chooseSwapSlot(1)');act('confirmSwap()');close()
  tab('home');assert 'けんのおう' in p.locator('.home-party-poke').nth(1).inner_text()
  snap('crowned-home')
  tab('team');snap('box')
  js("setBoxType('steel')");assert js('ownedPokemonTypes(galarForm(own(888))).includes("steel")')
  js("setBoxSort('level');setBoxType('all')")
  tab('story');act('startSinnohBattle');snap('match');act('beginGymBattle')
  p.locator('[onclick="openBattlePotion()"]:enabled').wait_for()
  act('openBattlePotion()');snap('potion');close()
  act('retreat()');assert js("!battle")
  js("""state.galarStage=21;state.hallOfFame={player:state.player,team:state.team.map(byUid),date:new Date().toISOString()};changeTab('home')""")
  act('showHallOfFame()');snap('hall');close()
  js("state.galarStage=27;state.seen=GAL.dexIds.filter(x=>x!==893);changeTab('events')")
  act('openSinnohGift(11)');snap('reward107');act('claimSinnohGift(11,893)');snap('reward108');close()
  assert js("galarDexCount()===108&&!sinnohGiftOpen(GAL.gifts[11])")
  tab('dex');snap('dex108')
  js("openDex(893)");snap('zarude');close()
  p.reload();act('openGalar')
  assert js('!!own(893)&&galarForm(own(888))===10188&&state.galarSoup===1&&!GAL_ART.size')
  print('PASS',len(shots),'offline screens, training costs, hatch, auto/manual moves, image coverage, soup, forms, swaps, potion, retreat, Hall and final gift')
 except Exception:
  p.screenshot(path=str(out/'check-error.png'))
  print('Stopped after',shots[-2:],'errors',errors[:2],'requests',requests[:1],p.locator('body').inner_text()[-165:])
  raise
 finally:browser.close()
