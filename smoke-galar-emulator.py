"""Run against isolated demo emulators. Uses static SDK scripts and local demo identities only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, re, subprocess, uuid
qa=Path(os.environ['GAL_EMULATOR_DIR']).resolve()
target='http://127.0.0.1:8089/pokemon-idle-kanto/'
html=Path('index.html').read_text()
prefix,bridge=html.split('<script type="module">')
bridge=bridge.split('</script>',1)[0]
bridge=re.sub(r"https://www.gstatic.com/firebasejs/11\.10\.0/firebase-(\w+)\.js",r"firebase/\1",bridge)
bridge=re.sub(r'^const config=.*$',"""const config={apiKey:'demo-test',projectId:'demo-galar-beta4',authDomain:'demo-galar-beta4.firebaseapp.com',appId:'1:12345:web:demo'};""",bridge,flags=re.M)
assert 'pokemon-idle-adventure' not in bridge and 'gstatic' not in bridge
start="const auth=getAuth(initializeApp(config)),db=getFirestore(),provider=new GoogleAuthProvider();"
assert bridge.count(start)==1
bridge=bridge.replace(start,"""import {connectAuthEmulator} from 'firebase/auth';
import {connectFirestoreEmulator} from 'firebase/firestore';
"""+start+"""
connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
connectFirestoreEmulator(db,'127.0.0.1',8085);
window.demoUser=()=>auth.currentUser?.uid;
window.demoDoc=async()=> (await getDoc(doc(db,'users',auth.currentUser.uid))).data();
""")
(qa/'bridge.js').write_text(bridge)
subprocess.run([str(qa/'node_modules/.bin/esbuild'),'bridge.js','--bundle','--format=esm','--outfile=local.js'],cwd=qa,check=True)
test_html=prefix+'<script src="https://apis.google.com/js/api.js"></script><script type="module" src="/local.js"></script></body></html>'
bundle=(qa/'local.js').read_bytes()
errors=[];denied=set()
def intercept(r):
 url=r.request.url
 if url==target:r.fulfill(body=test_html,content_type="text/html; charset=utf-8")
 elif url=='http://127.0.0.1:8089/local.js':r.fulfill(body=bundle,content_type="text/javascript")
 elif url.startswith(('http://127.0.0.1:9099/','http://127.0.0.1:8085/')):r.continue_()
 elif url.startswith(('https://apis.google.com/js/api.js', 'https://apis.google.com/_/scs/')) and r.request.resource_type=='script':
  from hashlib import sha256
  cache=qa/('gapi-'+sha256(url.split('?')[0].encode()).hexdigest()+'.js')
  if not cache.exists():
   subprocess.run(['curl','--silent','--fail','--show-error','--max-time','16',url.split('?')[0],'-o',str(cache)],check=True)
  r.fulfill(body=cache.read_bytes(),content_type='text/javascript')
 else:
  if r.request.resource_type not in ('image','media','font'):denied.add(url.split('?')[0][:95])
  r.abort()
def new_browser():
 c=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
 c.route('**/*',intercept)
 p=c.new_page();p.set_default_timeout(18500)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:print('ERR',m.text[:160]) if m.type=='error' and 'Failed to load' not in m.text else None)
 p.goto(target);p.wait_for_function('!!window.firebaseBridge')
 return p
def login(p,email):
 with p.expect_popup() as opened:p.locator('[onclick="cloudLogin()"]').click()
 popup=opened.value
 popup.wait_for_url('http://127.0.0.1:9099/**',wait_until='domcontentloaded',timeout=7000)
 assert popup.url.startswith('http://127.0.0.1:9099/emulator/auth/handler')
 popup.locator('button.js-new-account,.js-new-account button').first.wait_for()
 account=popup.locator('.js-reuse-account').filter(has_text=email)
 if account.count():account.first.click()
 else:
  popup.locator('.js-new-account').first.click()
  popup.locator('#email-input').fill(email)
  popup.locator('#display-name-input').fill('Galar QA')
  popup.locator('#sign-in').click()
 p.wait_for_function("cloudReady&&!!demoUser()&&cloudUser.uid===demoUser()",timeout=7500)
 p.wait_for_function("async()=>!!(await demoDoc())?.save",timeout=5000)
def stable(p):
 p.wait_for_function('!cloudBusy&&!cloudDirty&&!modeSwitching')
def run():
 email='qa-'+uuid.uuid4().hex[:8]+'@example.test'
 p=new_browser();login(p,email)
 assert p.evaluate("state.step===0")
 print('PASS emulated Google provider popup and fresh Firestore document')
 p.evaluate("""async()=>{
  const old={...fresh(),player:'テスト',activeRegion:'alola',step:3,starter:722,alolaVersion:'unified',alolaStage:25,energy:789,hallOfFame:{player:'QA',team:[]},events:{alolaOnly:true},regions:{walletsMigrated:true,kalosSave:{...fresh(),hallOfFame:{player:'QA',team:[]}}}};
  await firebaseBridge.write(old,'normal')
 }""")
 p.reload();p.wait_for_function("cloudReady&&isAlola()")
 p.locator(".title-region.galar").click()
 p.locator('[onclick^="chooseSinnohStarter"]').first.click()
 p.locator('[onclick^="pickSinnohStarter(810)"]').click()
 stable(p)
 assert p.evaluate("async()=>{const {save}=await demoDoc();return save.activeRegion==='galar'&&save.starter===810&&!save.events.alolaOnly&&save.regions.alolaSave.events.alolaOnly}")
 p.reload();p.wait_for_function('cloudReady&&isGalar()&&state.starter===810')
 print('PASS unlock Galar, choose starter, persist, reload and isolate Alola')
 q=new_browser();login(q,email)
 assert p.evaluate('demoUser()')==q.evaluate('demoUser()')
 assert q.evaluate('isGalar()&&state.starter===810')
 p.evaluate("state.events.deviceA=true;save();syncSave()")
 q.wait_for_function("!!state.events.deviceA",timeout=5000)
 q.evaluate("state.events.deviceB=true;save();syncSave()")
 p.wait_for_function("!!state.events.deviceB",timeout=3500)
 print('PASS rapid two-way snapshot at two independent browser profiles')
 q.context.close()
 p.evaluate("openAlola();syncSave()")
 p.reload();p.wait_for_function("cloudReady&&isAlola()&&!!state.events.alolaOnly")
 assert p.evaluate("!state.events.deviceB&&state.regions.galarSave.events.deviceB&&state.energy>=789")
 p.evaluate("openGalar();syncSave()")
 p.evaluate("switchSaveMode('admin')")
 assert p.evaluate("saveMode==='admin'&&state.admin")
 p.evaluate("firebaseBridge.giftEnergy('galar',77,cloudUser.uid)")
 p.evaluate("switchSaveMode('normal')")
 assert p.evaluate("isGalar()&&state.energy>=177&&state.energy<178")
 print('PASS actual SDK slot switching, gift transaction and preserved regional snapshots')
 p.on('dialog',lambda d:d.accept())
 p.evaluate("state.events.beforeExit=true;save();cloudLogout()")
 p.wait_for_function("!cloudReady&&!demoUser()",timeout=6000)
 login(p,email)
 assert p.evaluate("state.events.beforeExit"),'pending save lost on logout'
 print('PASS logout immediately after local edit and re-login')
 first_user=p.evaluate("demoUser()")
 p.evaluate("GAL_ART.set('trainer-hop',URL.createObjectURL(new Blob(['fixture'])));cloudLogout()")
 p.wait_for_function("!cloudReady&&!demoUser()&&GAL_ART.size===0",timeout=6000)
 login(p,'other-'+uuid.uuid4().hex[:8]+'@example.test')
 assert p.evaluate("demoUser()")!=first_user
 assert p.evaluate("async()=>{const {save}=await demoDoc();return state.step===0&&!isGalar()&&!state.events.beforeExit&&!save.events.deviceB&&!save.regions?.galarSave&&GAL_ART.size===0}")
 p.evaluate("state.events.otherOnly=true;save();syncSave()")
 p.evaluate("cloudLogout()")
 p.wait_for_function("!cloudReady&&!demoUser()",timeout=6000)
 login(p,email)
 assert p.evaluate("demoUser()")==first_user
 assert p.evaluate("state.events.beforeExit&&!state.events.otherOnly&&isGalar()&&GAL_ART.size===0")
 print('PASS separate accounts retain their own saves and clear session images on logout')
 p.context.close()
 assert not errors,errors
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--no-proxy-server'])
 try:run()
 finally:
  print('Blocked non-image requests',sorted(denied)[:4],'errors',errors[:3])
  browser.close()
