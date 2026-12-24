"""Build a private standalone HTML only when an explicit local bundle is supplied."""
from base64 import b64encode
import csv
from hashlib import sha256
import io
from pathlib import Path
import re
import subprocess

ROOT=Path(__file__).resolve().parent
SONGS={'field':'field','normal':'normal','gym':'gym','raid':'raid','leon':'champion','win':'victory'}

def media_records(bundle):
    def record(key,mime,raw):
        if not re.fullmatch(r'[a-z0-9-]+',key):
            raise ValueError(key)
        return f'<script type="application/octet-stream" id="asset-{key}" data-mime="{mime}">'+b64encode(raw).decode('ascii')+'</script>'
    # Enumerate the current game's actual slots instead of guessing national IDs.
    inventory=subprocess.check_output(['node','list-galar-art.cjs'],cwd=ROOT).decode('utf-8-sig')
    slots=list(csv.reader(io.StringIO(inventory)))[1:]
    keys={Path(row[4]).stem for row in slots}
    keys.update('shiny-'+row[2] for row in slots if row[0]=='ずかんの なかま')
    with (bundle/'Galar-Art-Private-Manifest.csv').open(encoding='utf-8-sig') as f:
        rows=list(csv.DictReader(f))
    if len(rows)!=341 or {Path(row['file']).stem for row in rows}!=keys:
        raise ValueError('Artwork inventory and manifest differ')
    for row in rows:
        key=Path(row['file']).stem
        image=(bundle/'art-compact-private'/(key+'.webp')).read_bytes()
        if row['status']!='OK' or image[:4]!=b'RIFF' or image[8:12]!=b'WEBP':
            raise ValueError(key)
        yield record(key,'image/webp',image)
    music=bundle/'audio-ready'
    credits=(music/'CREDITS.md').read_text(encoding='utf-8-sig')
    for key,filename in SONGS.items():
        data=(music/(filename+'.mp3')).read_bytes()
        if not any('|'+filename+'.mp3|' in line and sha256(data).hexdigest() in line for line in credits.splitlines()):
            raise ValueError('Missing or mismatched audio credit: '+filename)
        yield record('song-'+key,'audio/mpeg',data)

def build_private(html,source,out):
    out=out.resolve()
    if ROOT in [out,*out.parents]:
        raise ValueError('Private previews must be saved outside the repository')
    bundle=Path(source).resolve()
    def replace(old,new):
        nonlocal html
        if html.count(old)!=1:
            raise ValueError('Preview integration point changed: '+old[:50])
        html=html.replace(old,new)
    html=html.replace('v8.0.0-beta.5','v8.0.0-beta.6').replace('idle-adventure-galar-8-beta5-local-only','idle-adventure-galar-8-private-beta6')
    start=html.index('// Session-local audio only.')
    end=html.index('function galarFileKey(',start)
    html=html[:start]+(ROOT/'private-player.js').read_text()+'\n'+html[end:]
    replace('${galMusicPanel()}${galarArtPanel()}','')
    replace('function render(){if(galAudio.scene&&(!battle||!isGalar()))galStop();','function render(){followScene();')
    # Set the victory cue before the shared renderer clears battle.
    replace(" if(isGalar())galPlay('win');","")
    replace(' sharedCompleteBattle({html:html+(newlyOpen.length?', " if(isGalar())galPlay('win');\n sharedCompleteBattle({html:html+(newlyOpen.length?")
    replace("return (key&&GAL_ART.get(key))||GAL_ART.get(variant)||galarCompanion(id,shiny);",
            "return privateAsset(variant)||privateAsset(String(id))||galarCompanion(id,shiny);")
    replace("GAL_ART.get('trainer-'+key)","privateAsset('trainer-'+key)")
    replace("GAL_ART.get('max-'+(shiny?'shiny-':'')+m.galarMax)","privateAsset('max-'+m.galarMax)")
    start=html.index('function galarBattleMusic(b){')
    end=html.index('function galarMaxFor(',start)
    html=html[:start]+'''function galarBattleMusic(b){
 return `<button id="gal-fight-mute" type="button" aria-pressed="${galAudio.muted}" onclick="galMute();wakeAudio()">${galAudio.muted?'音を出す':'消音'}</button><b>♫ ${galTrackNames[galBattleMusic(b)]}</b>`;
}
'''+html[end:]
    replace('<body><main id="app">','''<body><div id="private-mixer" role="group" aria-label="BGM">
      <button id="gal-track" type="button">タップで BGM</button>
      <input id="gal-volume" type="range" min="0" max="100" aria-label="BGM の音量">
      <button id="gal-mute" type="button">消音</button>
    </div><main id="app">''')
    start=html.index('<div class="title-world">',html.index('function renderTitle(){'))
    end=html.index('<div class="card">',start)
    html=html[:start]+'''<div class="title-world private-title">
     <span class="title-bw2">ポケモン放置冒険　·　第８章</span>
     <h1>ガラルちほう</h1>
     <div class="gal-partners">${[810,813,816].map(id=>img(id)).join('')}</div>
     <p>個人用オフライン試遊版　v8.0.0-beta.6</p></div>
    '''+html[end:]
    replace('画像は代わりのロボとヘルメットです。ホームから自分の画像も選べます。BGMはホームで手元の音源を選べます。','このファイルは個人用です。共有・転載はお控えください。')
    replace('<p>のこり ${money(state.energy)} ポケエネ</p></div>`;', '''<p>のこり ${money(state.energy)} ポケエネ</p></div>
    <details class="card private-note"><summary>画像・音楽について</summary>
    <p>音楽　HydroGene「High Quality 16-bit RPG Music」CC0</p>
    <p>冒険　Lively City<br>通常戦・ジム・レイド・ダンデ戦　Battle Theme I ～ IV<br>勝利　Royal Castle（冒頭10秒、フェード付き）</p>
    <p>https://hydrogene.itch.io/high-quality-16-bit-music</p>
    <p>画像　PokéAPI sprites / Pokémon Showdown。背面や色違いの別形態がない場合は同じ種・形態の正面画または通常色を表示します。キョダイの姿は通常色です。公開許諾は未確認です。</p>
    <p>音量と消音はこの端末に記録します。iPhoneでは本体の音量ボタンもお使いください。</p></details>`;''')
    if 'firebase-app.js' in html or 'connect-src \'none\'' not in html:
        raise ValueError('Private preview must be offline')
    replace('</head>','<style>'+(ROOT/'private-galar.css').read_text()+'</style></head>')
    before,after=html.split('</head>',1)
    target=out/'Galar-v8-beta6-Private.html'
    with target.with_suffix('.tmp').open('w',encoding='utf-8') as stream:
        stream.write(before)
        for record in media_records(bundle):
            stream.write(record)
        stream.write('</head>'+after)
    target.with_suffix('.tmp').replace(target)
    print(target.name,target.stat().st_size,'bytes')
