"""Playwright QA — run in repo root. All requests intercepted, including auth.
Set CHROMIUM to a local Chromium executable. No real user data is read or written.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json, sys
entry='https://michaelhaevateinn-stack.github.io/pokemon-idle-kanto/'
out=Path(os.environ.get('QA_OUT','../paldea-qa/screens'))
out.mkdir(exist_ok=True,parents=True)
mock="""
export const initializeApp=()=>({}),getAuth=()=>({currentUser:{uid:'qa'}}),getFirestore=()=>({}),GoogleAuthProvider=class{},doc=()=>({}),
signInWithPopup=()=>{},signInWithRedirect=()=>{},signOut=()=>{},getRedirectResult=async()=>{},
getDoc=async()=>({exists:()=>true,data:()=>JSON.parse(localStorage.getItem('testDB')||'{}')}),
setDoc=async(_,value,opts)=>{if(!opts.mergeFields?.includes('save')&&!opts.mergeFields?.includes('adminSave')&&!opts.merge)throw Error('no merge');
localStorage.setItem('testDB',JSON.stringify({...JSON.parse(localStorage.getItem('testDB')||'{}'),...value}));},
onSnapshot=(_,cb)=>{window.__receive=cb;return ()=>{}},runTransaction=()=>{},
onAuthStateChanged=(a,cb)=>cb({uid:'qa',displayName:'テスト'});
"""
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--no-sandbox','--autoplay-policy=user-gesture-required'],ignore_default_args=['--mute-audio'])
    p=browser.new_page(viewport={'width':390,'height':844},locale='ja-JP',service_workers='block',has_touch=True,is_mobile=True)
    p.set_default_timeout(5500)
    errors=[];media=[];blocked=[]
    p.on('pageerror',lambda e:errors.append(e.stack or str(e)))
    p.on('dialog',lambda d:d.accept())
    def route(r):
        url=r.request.url
        if url.startswith(entry):
            path=url[len(entry):].split('?')[0] or 'index.html'
            assert '..' not in path and not path.startswith('/')
            return r.fulfill(path=str(Path(path).resolve()))
        if url.startswith('https://www.gstatic.com/firebasejs/'):
            return r.fulfill(status=200,body=mock,content_type='text/javascript',headers={'access-control-allow-origin':'*'})
        if r.request.resource_type in ('image','media'):
            media.append(url)
            return r.abort()
        blocked.append(url);r.abort()
    p.route('**/*',route)
    js=p.evaluate
    def button(name):return p.locator('[onclick^="'+name+'"]:visible').first
    def click(name):button(name).click()
    def tab(t):p.locator('[data-tab="'+t+'"]').click()
    def wait(expr,t=6500):p.wait_for_function(expr,timeout=t)
    def shot(label):
        p.wait_for_timeout(120)
        p.screenshot(path=out/(label+'.png'))
        assert js('document.documentElement.scrollWidth<=innerWidth+1'),(label,js('[innerWidth,document.documentElement.scrollWidth]'))
        assert not errors and not blocked,(label,errors,blocked[:3])
    def cue(key):
        wait("galAudio.source==='"+key+"'&&!galAudio.player.paused&&galAudio.player.readyState>=2&&galAudio.player.currentTime>0.06")
        assert js('galAudio.player.loop')==(key!='win')
        assert js('galAudio.player.currentSrc').split('?')[0]==entry+'paldea/audio/'+key+'.mp3'
        assert js("document.querySelector('#gal-track').textContent===PAL_TRACK_NAMES[galAudio.source]")
        print('audio',key,js('galAudio.player.currentTime'),flush=True)
    try:
        p.goto(entry)
        assert p.title().endswith("v9.0.0")
        wait('cloudReady')
        js("""()=>{const s={...fresh(),activeRegion:'galar',step:3,player:'みらい',regions:{walletsMigrated:true,alolaSave:{hallOfFame:{}}},galarStage:21,starter:813,owned:[{id:815,uid:'orig',lv:66,moves:[],auto:true}],team:['orig'],seen:[813,814,815],galarMax:[815],energy:307};
            cloudLoad({uid:'qa'},s);window.__original=s;}""")
        click('openPaldea')
        assert js('isGalar()&&!state.regions.paldeaSave')
        js('state.galarStage=22;state.hallOfFame={player:"みらい",team:[]};render()')
        click('openPaldea')
        click('chooseSinnohStarter')
        shot('starters')
        click('pickSinnohStarter(906')
        cue('field')
        shot('home')
        tab('eggs');shot('eggs')
        for i in range(3):
            click('hatchSinnoh(0')
            if i==2:click('showEggCompleteRegion')
            click('closeModal')
        tab('team');shot('team')
        click('openPoke');shot('training')
        click('editMoves');shot('moves')
        click('saveMoves');click('closeModal')
        tab('dex');shot('dex')
        click('openDex(935')
        assert 'タマゴ' in p.locator('#modalContent').inner_text()
        click('closeModal')
        tab('events');shot('events')
        tab('story');shot('story')
        p.locator('#gal-volume').fill('23')
        p.locator('#gal-mute').click()
        assert js('galAudio.player.muted')
        p.locator('#gal-mute').click()
        assert js('!galAudio.player.muted&&galAudio.player.volume===.23')
        wait('!cloudDirty&&!cloudBusy')
        p.reload();wait('cloudReady')
        click('openPaldea')
        assert js('state.starter===906&&state.owned.length===4&&state.energy>=70&&state.energy<71')
        assert js('state.regions.galarSave.team[0]==="orig"&&state.regions.galarSave.galarMax[0]===815')
        tab('story');click('startSinnohBattle');click('beginGymBattle')
        cue('normal');wait('!battle.busy');shot('first')
        # Exercise the actual HTMLMediaElement's loop boundary.
        js("galAudio.player.currentTime=galAudio.player.duration-.20")
        wait('galAudio.player.currentTime<1.5&&!galAudio.player.paused')
        assert js('galAudio.player.loop')
        assert button('palToggle').is_disabled()
        assert js('battle.enemies.length===3&&battle.enemies[2].id===912')
        click('retreat');cue('field')
        print('PASS UI intro, hatch, save/reload, audio, first battle, retreat',flush=True)

        # Use controlled snapshots for later chapters. The timeouts below only shorten text animations.
        js("""()=>{const orig=window.setTimeout;window.setTimeout=(fn,ms,...args)=>orig(fn,[1550,2050,5000].includes(ms)?ms:Math.min(ms,45),...args);
            const lead=state.owned[0];Object.assign(lead,{id:908,lv:49,auto:false,moves:['flower-trick','scratch','tail-whip','bite']});
            state.seen.push(907,908);state.paldeaStage=2;render();}""")
        def go(stage):
            js('()=>{closeModal();state.paldeaStage='+str(stage)+';changeTab("story");scrollTo(0,0)}')
        def scene(mode):
            x=p.locator('button.pal-scene.pal-'+mode);x.wait_for(state='visible')
            p.wait_for_timeout(700 if mode!='seal' else 840)
            shot(mode)
            assert js("(()=>{const c=document.querySelector('.pal-caption').getBoundingClientRect();return c.left>=-1&&c.right<=innerWidth+1&&c.bottom<=innerHeight})()")
            x.click()
        def fight(mode=None,key=None):
            click('startSinnohBattle');click('beginGymBattle')
            if mode:scene(mode)
            if key:cue(key)
            wait('battle&&!battle.busy')
        tab('events');click('openSinnohGift(0')
        assert 'Lv.15' in p.locator('#modalContent').inner_text()
        click('claimSinnohGift(0,909');assert js('own(909).lv===15');click('closeModal')
        go(2);shot('cliff');fight('titan','gym')
        assert js('battle.enemies[0].palBoss&&battle.enemies[0].maxHp>battle.enemies[0].stats.hp*2')
        shot('titan-hp')
        click('palToggle')
        wait('battle.palPreview')
        assert p.locator('.battle-move-attack:enabled').count()==1
        assert p.locator('.battle-move-attack:disabled').count()==3
        assert '2ばい → 4ばい' in p.locator('.pal-factor').inner_text()
        button('playerAttack').scroll_into_view_if_needed()
        shot('move-choice');click('showBattleMoveInfo(0');shot('move-help');click('closeModal')
        click('playerAttack(0');scene('burst')
        cue('win');wait('!battle&&sinnohStage()===3');shot('titan-win');cue('field');click('closeModal')
        go(3);fight(None,'gym');click('retreat')
        go(4);tab('events')
        partner=js('PAL.gifts.findIndex(g=>g.starterPool&&g.n===4)')
        click('openSinnohGift('+str(partner)+')')
        assert 'Lv.20' in p.locator('#modalContent').inner_text()
        click('claimSinnohGift');assert js('own(912).lv===20');click('closeModal')
        go(5);fight(None,'star')
        assert js("battle.enemies[2].types.join()==='dark'&&battle.enemies[2].moves[0].slug==='wicked-torque'")
        # Test the Star squad's last entry using the actual first two KO and switch paths.
        for foe in [0,1]:
            js("activeMon('enemies').hp=1")
            click('playerAttack(0')
            if foe:scene('mobile')
            wait('battle.awaitingVictorySwitch')
            click('chooseVictorySwitch(-1');wait('!battle.busy')
        assert js('battle.ei===2&&activeMon("enemies").name==="スターモービル"')
        click('retreat')
        go(8)
        js("""()=>{state.energy=500;state.owned[0].lv=36;add(935,20,false);add(935,20,false);changeTab("team")}""")
        for target in (936,937):
            uid=js('own(935).uid');click("openPoke('"+uid+"')")
            assert js('!document.querySelector("#modalContent [onclick*=\\\"'+str(target)+'\\\"]").disabled')
            click("evolve('"+uid+"',"+str(target)+")")
            wait("!evolutionBusy&&Array.from(document.querySelectorAll('#evolutionStage img')).every(el=>el.naturalWidth>0)")
            if target==937:shot('evolve')
            click('finishEvolution')
        assert js('own(936)&&own(937)&&!own(935)&&Math.floor(state.energy)===400')
        go(10);tab('events')
        click('startSinnohSpecial(2');click('beginGymBattle');scene('seal');wait('!battle.busy');click('retreat')
        for stage,mode,key in [(28,'past','gym'),(29,'future','gym'),(39,'crystal','gym'),(40,'forest','gym')]:
            go(stage);fight(mode,key);click('retreat')
        go(34);tab('events')
        mask=js('PAL.gifts.findIndex(g=>g.id===1017)')
        click('openSinnohGift('+str(mask)+')')
        click('claimSinnohGift');click('closeModal');tab('team')
        uid=js('own(1017).uid')
        click("openPoke('"+uid+"')")
        for i,expected in enumerate(['water','fire','rock','grass']):
            form=[10273,10274,10275,1017][i]
            click("palSetMask('"+uid+"',"+str(form)+")")
            assert js('PAL_DATA.pokemon[partySpecies(own(1017))].types.at(-1)')==expected
            assert p.locator('.pal-masks [aria-pressed=true]').count()==1
            if i==1:shot('mask')
        click('closeModal')
        for width,height in [(320,640),(844,390),(430,930)]:
            p.set_viewport_size({'width':width,'height':height})
            go(29);shot('area-'+str(width))
            go(16);shot('mountain-'+str(width))
        js('state.paldeaStage=41;state.seen=PAL.dexIds.slice();changeTab("home")')
        click('palEnding');shot('complete');click('closeModal')
        wait('!cloudDirty&&!cloudBusy')
        p.reload();wait('cloudReady');click('openPaldea')
        assert js('palComplete()&&state.events.palEnding&&own(1017).mask===1017')
        assert any('/cries/pokemon/latest/906.ogg' in url for url in media)
        assert any('/trainers/nemona-s.png' in url for url in media)
        assert any('official-artwork/' in url and '/10274.png' in url for url in media)
        # Ensure a failed module request can't mutate a previously saved Paldea game.
        before=js("localStorage.getItem('testDB')")
        p.route('**/paldea/data.js*',lambda r:r.abort())
        p.reload();wait('cloudReady')
        assert 'データが とどかなかったよ' in p.locator('#app').inner_text()
        assert js("!cloudDirty&&!paldeaReady()&&localStorage.getItem('testDB')") == before
        p.unroute('**/paldea/data.js*')
        p.reload();wait('cloudReady');click('openPaldea')
        assert js("palComplete()&&state.events.palEnding&&!!own(937)")
        assert not errors and not blocked,(errors,blocked)
        click('openTitle');click('openGalar')
        wait("galAudio.player.currentSrc.includes('/audio/field.mp3?v=8.0.9')&&!galAudio.player.paused")
        assert 'Starter Deck' in p.locator('#gal-track').inner_text()
        assert js("state.starter===813&&state.team[0]==='orig'&&state.galarMax.includes(815)")
        print('PASS Star ace, branch evolution, missing chapter data, recovery and original Galar BGM')
        print('PASS UI starters, titan, Tera, 5 Paldea music cues, shrine, Area Zero, DLC, masks, 320/390/430/844, finale and reload')

    finally:
        print('errors',errors,'blocked',blocked[:3],'media fallbacks',len(media))
        browser.close()
