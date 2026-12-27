"""Build offline Chapter 9 facts from the approved workbook and the project's CSV snapshot.
Usage: python paldea/build.py workbook.xlsx path/to/csv
No network or media downloads. The distributed game only needs data.js.
"""
import csv, hashlib, json, re, sys, unicodedata
from collections import defaultdict
from pathlib import Path
import openpyxl

plan, db = map(Path, sys.argv[1:])
book = openpyxl.load_workbook(plan, read_only=True, data_only=True)
assert book.sheetnames == ['進行設計', '全種入手計画', '基本仕様']
route, sources, specs = [list(s.values)[6:] for s in book]
assert len(route)==42 and len(sources)==46 and 'テラバースト' in str(specs)
def rows(name):
    with (db / (name + '.csv')).open(encoding='utf-8-sig') as f:
        reader=csv.reader(f)
        next(reader)
        yield from reader
def lookup(name,col=1):
    return {int(r[0]):r[col] for r in rows(name)}
def jp(name):
    return {int(r[0]):r[2] for r in rows(name) if r[1]=='1'}
names = jp('pokemon_species_names')
names.update({10250:'パルデアケンタロス（単）',10251:'パルデアケンタロス（炎）',10252:'パルデアケンタロス（水）',10253:'パルデアウパー'})
def norm(s):return unicodedata.normalize('NFKC',s)
ids = {norm(v):k for k,v in names.items()}
def parse(s):
    return [ids[norm(x)] for x in s.replace('×2','').split('、')]
dex = [*range(906,1026),10253,10250,10251,10252]
teams, income, levels = [], [], []
for _,i,kind,who,lv,pay,line,*_ in route:
    assert i==len(income)
    income.append(int(pay))
    if not i: continue
    line=line.replace('ぬし ','').replace('（ステラ）','').replace('ニャオハ等','ニャオハ').replace('御三家最終進化','マスカーニャ')
    team=[ids[norm(x)] for x in line.split('・')]
    if i==40: team=[10277]
    assert len(team)==(1 if kind=='ヌシ' or i in (34,40,41) else 3)
    teams.append(team)
    levels.append(int(lv))
eggs, gifts, special, paths = [], [], [], []
for _,i,mode,s,family,note in sources:
    mons=parse(s)
    paths.extend(parse(family))
    if mode=='タマゴ':eggs.append([i,mons])
    elif mode=='配布':gifts.extend([i,id] for id in mons)
    elif mode in ('レイド','四災'):
        special.append([i,mons[0],int(re.search(r'Lv\.(\d+)',note)[1]),mode])
    else: assert mode=='御三家' and mons==[906,909,912]
assert sorted(dex)==sorted(paths) and len(special)==8
forms={10273:1017,10274:1017,10275:1017,10277:1024,10256:964}
names.update({10250:'ケンタロス（かくとう）',10251:'ケンタロス（ほのお）',10252:'ケンタロス（みず）',10253:'パルデア ウパー',10277:'テラパゴス（ステラ）',10256:'イルカマン（マイティ）',10273:'オーガポン（いど）',10274:'オーガポン（かまど）',10275:'オーガポン（いしずえ）'})
used = sorted(set(dex+list(forms)+sum(teams,[])))
species={id:dict(types=[],stats={},moves=[]) for id in used}
stats=lookup('stats',2)
types=lookup('types')
for id,t,slot in rows('pokemon_types'):
    if int(id) in species:species[int(id)]['types'].append(types[int(t)])
for id,st,v,_ in rows('pokemon_stats'):
    if int(id) in species:species[int(id)]['stats'][stats[int(st)]]=int(v)
# These trainer-only TMs and Starmobile attacks do not enter the player learnsets.
move_ids={885,896,897,898,899,900}
moveset=defaultdict(list)
with (db/'pokemon_moves.csv').open() as f:
    for line in f:
        id,version,move,method,lv,*_=line.split(',')
        if method!='1' or version!='25' or int(id) not in species:continue
        moveset[int(id)].append((int(move),int(lv)))
        move_ids.add(int(move))
labels=jp('move_names')
meta={int(r[0]):r for r in rows('move_meta')}
ailments=lookup('move_meta_ailments')
changes=defaultdict(list)
for id,st,v in rows('move_meta_stat_changes'):
    changes[int(id)].append(dict(stat=stats[int(st)],change=int(v)))
moves={}
for r in rows('moves'):
    n=int(r[0])
    if n not in move_ids: continue
    m=meta.get(n,['0']*13)
    moves[n]=dict(slug=r[1],name=labels[n],type=types[int(r[3])],power=int(r[4] or 0),accuracy=int(r[6] or 100),category=['','status','physical','special'][int(r[9])],priority=int(r[7]),ailment=('flinch' if int(m[11] or 0)>0 and m[2]=='0' else ailments[int(m[2])]),effectChance=int(r[11] or max(int(v or 0) for v in m[10:13])),statChanges=changes[n],drain=int(m[7]),minHits=int(m[3] or 0) or None,maxHits=int(m[4] or 0) or None,detailReady=True)
for id,p in species.items():
    p['moves']=[[moves[m]['slug'],lv] for m,lv in (moveset[id] or moveset[forms.get(id)])]
    assert len(p['stats'])==6 and p['types'] and p['moves'], (id,names[id],p)
out=dict(dexIds=dex,names={n:names[n] for n in used},teams=teams,income=income,levels=levels,eggs=eggs,gifts=gifts,special=special,pokemon=species,moves={m['slug']:m for m in moves.values()})
encoded=json.dumps(out,ensure_ascii=False,separators=(',',':'))
Path(__file__).with_name('data.js').write_text('// Chapter 9 · plan SHA-256 '+hashlib.sha256(plan.read_bytes()).hexdigest()+'\nconst PAL_DATA='+encoded+';\n')
print(len(teams),'battles',len(eggs),'eggs',len(gifts),'gifts',len(special),'special',len(paths),'dex',len(used),'fighters',len(moves),'moves')
