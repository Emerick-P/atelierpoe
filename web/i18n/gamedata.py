"""Dictionnaire anglais -> français officiel, tiré des données du jeu (repoe-fork/poe2, version 1.0.1)."""
import json,re,sys,gzip,base64,os
R=os.environ.get('LOC','/home/claude/ref/loc/o/')
L=lambda l,f:json.load(open(f'{R}{l}/{f}.json'))
GEN=re.compile(r'<if:\w+>\{([^}]*)\}(?:<elif:\w+>\{[^}]*\})*(?:<else>\{[^}]*\})?')
strip=lambda s:re.sub(r'\[(?:[^\]|]*\|)?([^\]]*)\]',r'\1',GEN.sub(r'\1',s)).replace('\r','').strip()
names={}
def add(a,b):
    a,b=strip(a or ''),strip(b or '')
    if a and b and a!=b and '[DNT' not in a: names.setdefault(a,b)
g,gf=L('en','skill_gems'),L('fr','skill_gems')
for k,v in g.items(): add(v['base_item']['display_name'],gf[k]['base_item']['display_name'])
u,uf=L('en','uniques'),L('fr','uniques')
for k in u: add(u[k]['name'],uf[k]['name'])
a,af=L('en','ascendancies'),L('fr','ascendancies')
for k in a: add(a[k].get('name'),af[k].get('name'))
c,cf=L('en','characters'),L('fr','characters')
for x,y in zip(c,cf): add(x['name'],y['name'])
b,bf=L('en','base_items'),L('fr','base_items')
for k in b: add(b[k]['name'],bf[k]['name'])
p,pf=L('en','Default')['passives'],L('fr','Default')['passives']
it=p.items() if isinstance(p,dict) else enumerate(p)
for k,v in it: add(v.get('name'),pf[k].get('name'))
sk,skf=L('en','skills'),L('fr','skills')
def disp(v): x=v.get('active_skill') or {}; return x.get('display_name') or ''
for k,v in sk.items():
    if k in skf: add(disp(v),disp(skf[k]))
if os.path.exists(R+'en/mods.json'):
    m,mf=L('en','mods'),L('fr','mods')
    for k,v in m.items():
        if k in mf and v.get('generation_type') in('prefix','suffix'): add(v.get('name'),mf[k].get('name'))
kw,kf=L('en','keywords'),L('fr','keywords')
for k in kw: add(kw[k]['term'],kf[k]['term'])
NUM=re.compile(r'\{(\d+)[^}]*\}|(?<![\w#])\d+(?:\.\d+)?')
stats={}; bad=0
def entry(e,f):
    global bad
    e,f=strip(e),strip(f)
    if not e or not f or e==f: return
    el,fl=e.split('\n'),f.split('\n')
    if len(el)==len(fl) and len(el)>1:
        for x,y in zip(el,fl): entry(x,y)
    order=[]
    def r(m): order.append(int(m.group(1)) if m.group(1) is not None else -1); return '#'
    key=re.sub(r'\s+',' ',NUM.sub(r,e.replace('+{','{'))).strip()
    fr=re.sub(r'\{(\d+)[^}]*\}',r'{\1}',f.replace('+{','{'))
    need={int(x) for x in re.findall(r'\{(\d+)\}',fr)}
    if not need<=set(order): bad+=1; return
    k=key.lower(); o=stats.get(k)
    if o is None: stats[k]=[fr,order]
for F in('stat_descriptions','passive_skill_stat_descriptions','advanced_mod_stat_descriptions','skill_stat_descriptions','gem_stat_descriptions'):
    x,y=L('en',F),L('fr',F)
    if len(x)!=len(y): print(F,'longueurs différentes',len(x),len(y)); continue
    for s,t in zip(x,y):
        E,Fq=s.get('English') or [],t.get('French') or []
        if s['ids']!=t['ids'] or len(E)!=len(Fq): continue
        for i,j in zip(E,Fq): entry(i['string'],j['string'])
out={'n':names,'s':stats}
raw=json.dumps(out,ensure_ascii=False,separators=(',',':')).encode()
z=gzip.compress(raw,9); print(len(names),'noms',len(stats),'phrases',bad,'écartées',len(raw)//1000,'ko, compressé',len(z)//1000,'ko')
open('gamefr.json','wb').write(raw)
