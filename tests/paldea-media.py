"""Optional integration test. The test routes the existing external media URLs through the workspace transport.
No account, production DB, file copy of artwork or cry, or third-party music request.
"""
import asyncio,os,re,urllib.request as req,json
from pathlib import Path
from playwright.async_api import async_playwright
base='https://michaelhaevateinn-stack.github.io/pokemon-idle-kanto/'
mock=Path('tests/paldea-ui.py').read_text().split('mock="""')[1].split('"""')[0]
def fetch(url):
 with req.urlopen(req.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=12) as r:
  body=r.read()
  if not body.startswith((b'\x89PNG',b'OggS')):raise ValueError('not a PNG or Ogg')
  return body
async def main():
 async with async_playwright() as w:
  browser=await w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--autoplay-policy=user-gesture-required'],ignore_default_args=['--mute-audio'])
  p=await browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,locale='ja-JP',service_workers='block')
  errors=[];bad={};used=set();p.on('pageerror',lambda e:errors.append(str(e)))
  slots=asyncio.Semaphore(9)
  async def route(r):
   url=r.request.url
   if url.startswith(base):
    path=url[len(base):].split('?')[0] or 'index.html'
    assert '..' not in path and not path.startswith('/')
    return await r.fulfill(path=str(Path(path).resolve()))
   if url.startswith('https://www.gstatic.com/firebasejs/'):
    return await r.fulfill(status=200,body=mock,content_type='text/javascript',headers={'access-control-allow-origin':'*'})
   if re.fullmatch(r'https://(raw\.githubusercontent\.com/PokeAPI/(cries/main/cries/pokemon/latest/\d+\.ogg|sprites/master/sprites/pokemon/other/official-artwork/(shiny/)?\d+\.png)|play\.pokemonshowdown\.com/sprites/trainers/[a-z0-9-]+\.png)',url):
    if url.endswith(('/25.png','/175.png','/258.png')):return await r.abort()
    async with slots:
     for attempt in range(2):
      try:
       payload=await asyncio.to_thread(fetch,url)
       used.add(url)
       return await r.fulfill(body=payload,content_type='audio/ogg' if url.endswith('.ogg') else 'image/png',headers={'access-control-allow-origin':'*'})
      except Exception as ex:
       if 'HTTP Error 404' in str(ex) or attempt:bad[url]=str(ex);break
   return await r.abort()
  await p.route('**/*',route)
  js=p.evaluate
  try:
   await p.goto(base);await p.wait_for_function('cloudReady')
   await js('''()=>{cloudLoad({uid:"qa"},{...fresh(),activeRegion:"paldea",step:3,starter:906,paldeaStage:0,regions:{walletsMigrated:true},owned:[{id:906,lv:10,moves:[],auto:true,uid:"a"}],team:["a"],seen:[906]});}''')
   await p.locator('[onclick="openPaldea()"]').click()
   await p.locator('[data-tab=story]').click()
   await p.wait_for_function('galAudio.player.currentTime>.05')
   print('First encounter:',await js('''async()=>Promise.all([...document.querySelectorAll('#app .pal-target img')].map(async i=>{try{await i.decode()}catch{}return [i.alt,i.currentSrc.startsWith("https:"),i.naturalWidth]}))'''),flush=True)
   for group in ('trainers','forms','cries','dex'):
    if group=='cries':
     for id in [906,915,10253,10274]:
      print('Cry',id,await js('''async id=>{const a=galAudio;galVolume(28);let first=null,last=null;playBattleCry({id});for(let k=0;k<110;k++){await new Promise(r=>setTimeout(r,50));if(!a.cry)break;if(a.duck&&a.cry.currentTime>0){const v=[a.player.volume,a.cry.volume,a.cry.currentTime];if(!first)first=v;last=v}}return [first,last,!!a.duck,a.player.volume]}''',id),flush=True)
     continue
    batch=await js('''async group=>{
     const people=[...new Set(PAL.story.map(b=>b.trainerKey).filter(Boolean))];
     const jobs=group==='trainers'?people.map(key=>[key,trainerSpriteUrl(key)]):group==='forms'?[...Object.keys(PAL_DATA.pokemon).map(Number).filter(i=>!PAL.dexIds.includes(i)).map(id=>[id,sprite(id)]),...[906,909,912,1017].map(id=>['shiny-'+id,sprite(id,true)])]:PAL.dexIds.map(id=>[id,sprite(id)]);
     const bad=[];let passed=0;
     async function next(){while(jobs.length){const [k,url]=jobs.shift(),i=new Image();i.src=url;try{await i.decode();if(!i.naturalWidth)throw Error();passed++}catch{bad.push(k)}}}
     await Promise.all(Array.from({length:9},next));return {group,passed,bad}
    }''',group)
    print(batch,flush=True)
   print('Problems',errors,bad,flush=True)
   print('Unique in-memory decodes',len(used),flush=True)
  finally:await browser.close()
asyncio.run(main())
