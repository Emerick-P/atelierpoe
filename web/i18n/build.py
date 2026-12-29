"""Assemble src/textes.json : FR (automatiquement relié aux mots du jeu quand la colonne est vide) et EN."""
import re,json,glob,sys
raw=dict(l.split('\t',1) for l in open('i18n/base.tsv').read().split('\n')); raw.update(dict(l.split('\t',1) for l in open('i18n/cat.tsv').read().split('\n')))
S=[("seuil d'étourdissement",'sth'),("seuil d'altération",'ath'),("bouclier d'énergie",'es'),("résistances élémentaires",'eres'),("résistance au chaos",'cres'),("dégâts sur la durée",'dot'),("résistances",'ress'),("résistance",'res'),("altérations",'ailments'),("altération",'ailment'),("saignement",'bleed'),("embrasement",'ignite'),("étourdissement",'stun'),("armure",'armour'),("évasion",'eva'),("précision",'acc'),("déviation",'defl'),("blocage",'block'),("pénétration",'pen'),("exposition",'expo'),("malédictions",'curses'),("malédiction",'curse'),("vie",'life'),("feu",'fire'),("froid",'cold'),("foudre",'light')]
DET={'le ':'le','la ':'le',"l'":'le','les ':'le','du ':'du','de la ':'du',"de l'":'du','des ':'du','au ':'au','à la ':'au',"à l'":'au','aux ':'au','un ':'un','une ':'un',"d'":'de','de ':'de','ta ':'ta','ton ':'ta','tes ':'ta'}
def auto(s):
    for w,k in S:
        def r(m):
            d,x=m.group(1) or '',m.group(2); key=k if x[0].islower() else k[0].upper()+k[1:]
            if d:
                a=DET[d.lower()]; 
                if d[0].isupper(): a=a[0].upper()+a[1:]
                return '{%s:%s}'%(a,key)
            return '{%s}'%key
        s=re.sub(r"(?<![\w'{:|/#-])((?:de la |de l'|à la |à l'|les |des |aux |une |tes |ton |le |la |du |au |un |de |ta |l'|d'))?("+w+r")(?![\w}])",r,s,flags=re.I)
        s=re.sub(r"(?<=[|>«(])("+w+r")(?![\w}])",lambda m:'{%s}'%(k if m.group(1)[0].islower() else k[0].upper()+k[1:]),s,flags=re.I)
    return s
NB='\u00a0'
def typo(s): 
    s=re.sub(r' (%|»|\?|!|;)',NB+r'\1',s); s=re.sub(r'(«) ',r'\1'+NB,s); return re.sub(r'(?<=[\w»%)}>]) :(?=[ \n]|$)',NB+':',s)
out={}
for f in sorted(glob.glob('i18n/t[0-9].txt')):
    for l in open(f).read().split('\n'):
        if not l.strip(): continue
        p=l.split('§'); k=p[0] if p[0][0] in 'ux' else 't'+p[0]; en=p[1]; fr=p[2] if len(p)>2 else None
        if fr is None:
            if k not in raw: sys.exit('inconnu '+k)
            fr=auto(raw[k])
        r=raw.get(k,'')
        if len(p)<=2 or r.startswith(' '): 
            if r.startswith(' ') and not fr.startswith(' '): fr=' '+fr
        out[k]=[typo(fr).replace('\\n','\n'),en.replace('\\n','\n')]
used=[l.split('\t')[0] for l in open('i18n/cat.tsv').read().split('\n')]
miss=[k for k in used if k not in out]
for k in miss: out[k]=[raw[k].replace('\\n','\n')]*2
json.dump(out,open('src/textes.json','w'),ensure_ascii=False)
print(len(out),'textes, sans anglais :',[(k,raw[k][:60]) for k in miss])
if '-v' in sys.argv:
    for k,v in out.items(): print(k,'|',v[0])
X={}; base={x[0]:x for x in json.load(open('i18n/xbase.json'))}
for l in open('i18n/x.txt').read().split('\n'):
    if not l.strip(): continue
    p=l.split('§')+['']*6; n=int(p[0]); _,k,lab,txt,guide,f=base[n]
    X[k]=[typo(p[2] or lab),typo(p[3] or auto(txt)),p[1],guide,typo(p[5] or auto(f)) if f else '',p[4]]
    if f and not p[4]: print('formule en manquante',n)
assert len(X)==len(base)
json.dump(X,open('src/explications.json','w'),ensure_ascii=False)
