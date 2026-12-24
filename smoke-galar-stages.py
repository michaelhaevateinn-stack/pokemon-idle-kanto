"""Inspect all story, special-battle and move preview layouts in the isolated trial."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
out=Path(os.environ.get("GAL_TEST_DIR","."))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM","/usr/bin/chromium"),args=["--no-sandbox"])
 p=b.new_page(viewport={"width":320,"height":700},reduced_motion="reduce")
 p.set_default_timeout(4500)
 errors=[];network=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.on("request",lambda r:network.append(r.url) if r.url.startswith("http") else None)
 private=bool(os.getenv('GAL_PRIVATE_DIR'))
 trial="Galar-v8-beta6-Private.html" if private else "Galar-v8-beta5-Offline.html"
 p.goto((out/trial).resolve().as_uri())
 js=p.evaluate
 def shot(k):p.screenshot(path=str(out/(k+".png")))
 try:
  js("openGalar();chooseSinnohStarter();pickSinnohStarter(810);add(813,10,false);add(816,10,false);state.energy=15;changeTab('story')")
  if private:
   import csv
   with (Path(os.environ["GAL_PRIVATE_DIR"])/"Galar-Art-Private-Manifest.csv").open(encoding="utf-8-sig") as f:
    sizes={Path(r['file']).stem:[int(r['width']),int(r['height'])] for r in csv.DictReader(f)}
   assert len(sizes)==341
   defects=js("""async sizes=>{
    const errors=[];
    const trainers=Object.fromEntries(Object.entries(GAL_TRAINERS).map(([who,key])=>['trainer-'+key,who]));
    for(const [key,[w,h]] of Object.entries(sizes)){
     const item=new Image();
     if(key.startsWith('trainer-')){
      const slot=document.createElement('div');slot.innerHTML=galarPortrait(trainers[key]);
      item.src=slot.firstChild.src;
     }else if(key.startsWith('max-'))item.src=privateAsset(key);
     else item.src=galarSprite(Number(key.split('-').at(-1)),key.startsWith('shiny-'));
     await item.decode();
     if(!item.src.startsWith('blob:')||item.src!==privateAsset(key)||item.naturalWidth!==w||item.naturalHeight!==h)errors.push(key);
    }
    return errors;
   }""",sizes)
   assert not defects,defects
   print('PASS 341 private images decoded, mapped names, native dimensions')
  for k in range(27):
   info=js("""async k=>{
    state.galarStage=k;render();const boss=sinnohCurrent();
    document.querySelector('.gal-guide').open=true;
    const entries=[...document.querySelectorAll('.alola-totem-team .poke')];
    const pics=[...document.querySelectorAll('.gal-icon,.gal-trainer')];
    for(const pic of pics){pic.loading='eager';await pic.decode()}
    const missing=pics.filter(pic=>!pic.naturalWidth||!pic.width||!pic.alt).length;
    if(typeof privateAsset==='function'&&pics.some(pic=>!pic.src.startsWith('blob:')))throw Error(boss.name);
    return [boss.key,document.documentElement.scrollWidth-innerWidth,missing,
      entries.length===boss.team.length&&entries.every((el,j)=>el.innerText.includes(name(boss.team[j]))&&el.querySelector('img').src===galarSprite(boss.team[j])),
      document.querySelector('.gal-prize').innerText.includes(GAL.income[k]+' → '+GAL.income[k+1]),
      document.body.innerText.includes(boss.before),
      /undefined|NaN|#undefined/.test(document.body.innerText)];
   }""",k)
   assert info[1:]==[0,0,True,True,True,False],info
   if k in (4,20,26):
    p.locator(".gal-guide").scroll_into_view_if_needed();shot("guide-"+str(k))
  print("PASS all 27 stories at width 320, lineup names and icon IDs, dialogue, training guide, next income")
  js("state.galarStage=27;changeTab('events')")
  assert js("""async()=>{
    const list=[...document.getElementById('sinnoh-battle-list').querySelectorAll('img')];
    await Promise.all(list.map(el=>{el.loading='eager';return el.decode()}));
    return GAL.special.every(x=>list.some(el=>el.src===galarSprite(x.id)))&&document.documentElement.scrollWidth<=innerWidth;
  }""")
  print("PASS 23 special battle portraits")
  js("openTitle()")
  for k in p.locator("#preview-max option").evaluate_all("opts=>opts.map(o=>o.value)"):
   p.select_option("#preview-max",k);p.locator('[onclick="previewMax()"]').click()
   assert js("""async k=>{
     const pic=document.querySelector('.gal-star img'),word=document.querySelector('.gal-title strong');await pic.decode();
     const r=word.getBoundingClientRect();
     if(typeof privateAsset==='function'&&pic.src!==privateAsset('max-'+k))return false;
     return pic.naturalWidth>0&&word.innerText.includes(GAL_MAX[k][0])&&word.scrollWidth<=word.clientWidth&&r.top>0&&r.bottom<innerHeight;
   }""",k),k
   if private and k in ('892','10191'):shot('max-'+k)
   p.locator('.gal-cut button').click()
  if private:
   p.set_viewport_size({'width':844,'height':390})
   for key in [6,68,94,131]:
    js('k=>{void galarCutIn({id:k,name:name(k)},{name:GAL_MAX[k][0],type:GAL_MAX[k][1],galarMax:k,power:120},"enemies")}',key)
    assert js('''async k=>{const el=document.querySelector(".gal-star img");await el.decode();
     const r=el.getBoundingClientRect();
     return el.src===privateAsset("max-"+k)&&r.top>=0&&r.bottom<=innerHeight}''',key)
    if key==6:shot('landscape-max')
    p.locator('.gal-cut button').click()
   print('PASS four enemy cut-ins at landscape size')
  assert not errors and not network,(errors,network)
  print("PASS 19 move previews, no uncaught errors or remote requests")
 except Exception:
  shot("stage-issue");print(errors,network,p.locator("body").inner_text()[:220]);raise
 finally:b.close()
