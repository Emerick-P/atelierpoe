#!/usr/bin/env python3
"""Convertit les extensions de syntaxe LuaJIT récentes (+=, ?., continue, |x| -> e) utilisées
par PoB en Lua 5.2 standard. Aucune formule n'est modifiée : réécriture purement syntaxique."""
import re,sys,os
TOK=re.compile(r'--\[(=*)\[.*?\]\1\]|--[^\n]*|\[(=*)\[.*?\]\2\]|"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'',re.S)
def mask(s):
    """remplace chaînes/commentaires par des jetons pour travailler sereinement"""
    store=[]
    def f(m):
        store.append(m.group(0)); return '\x01%d\x02'%(len(store)-1)
    return TOK.sub(f,s),store
def unmask(s,store):
    return re.sub('\x01(\\d+)\x02',lambda m:store[int(m.group(1))],s)
OPEN=re.compile(r'\b(function|do|then|repeat|end|until|elseif|else|while|for|continue)\b')
def fix_continue(s):
    if not re.search(r'(?<!goto )(?<!::)\bcontinue\b(?!::)',s): return s
    toks=[(m.start(),m.group(1)) for m in re.finditer(r'\b(function|do|if|repeat|end|until|continue)\b',s)]
    stack=[];ins=[];n=0
    for pos,t in toks:
        if t=='continue':
            if s[max(0,pos-5):pos]=='goto ' or s[max(0,pos-2):pos]=='::' or s[pos-1] in '."' : continue
            for b in reversed(stack):
                if b['t'] in('loop','repeat'):
                    if not b.get('l'): n+=1;b['l']='__cont%d'%n
                    ins.append((pos,len('continue'),'goto '+b['l'])); break
                assert b['t']!='function'
        elif t in('function','if','repeat'): stack.append({'t':t})
        elif t=='do':
            line=s[:pos]
            stack.append({'t':'loop' if stack is not None and is_loop_do(s,pos) else 'do'})
        elif t in('end','until'):
            b=stack.pop()
            if b.get('l'):
                assert b['t']=='loop'
                ins.append((pos,0,'::%s:: '%b['l']))
    assert not stack
    for pos,l,r in sorted(ins,reverse=True): s=s[:pos]+r+s[pos+l:]
    return s
def is_loop_do(s,pos):
    # un "do" est une boucle s'il ferme un for/while : on remonte au dernier mot-clé d'instruction
    prev=[m.group(1) for m in re.finditer(r'\b(for|while|do|end|then|else|repeat|local|return|until)\b',s[max(0,pos-600):pos])]
    return bool(prev) and prev[-1] in('for','while')
def conv(s):
    m,st=mask(s)
    # lambdas  |a,b| -> expr   (expr va jusqu'à la virgule/fin de ligne ou l'accolade fermante)
    m=re.sub(r'\|([\w, ]*)\| *-> *([^\n]*?)(,?)(?= *(?:\n|$))',lam,m)
    # x op= e
    m=re.sub(r'(?P<l>[A-Za-z_][\w.]*(?:\[[^\[\]\n]*(?:\[[^\[\]\n]*\])?[^\[\]\n]*\])?(?:\.\w+)*) *(?P<o>\+|-|\*|/|\.\.)= *(?P<e>[^\n]*?)(?P<t>(?: (?:end|elseif|else)\b[^\n]*)?)(?=\s*(?:\x01\d+\x02)?\s*(?:\n|$))',
             comp,m)
    # a?.b , a?.[k] , a?.:m()
    m=re.sub(r'\(([^()]*\([^()]*\)[^()]*)\)\?\.:(\w+)\(\)',r'(\1):\2()',m)
    m=re.sub(r'([A-Za-z_][\w.]*(?:\[[^\[\]\n]*(?:\[[^\[\]\n]*\])?[^\[\]\n]*\])?(?:\.\w+)*)\?\.(\[|\w)',lambda k:'(%s or __NILT)%s'%(k.group(1),k.group(2) if k.group(2)=='[' else '.'+k.group(2)),m)
    m=re.sub(r'(?m)^(\s*)const (?=[A-Za-z_])',r'\1local ',m)
    m=fix_continue(m)
    return unmask(m,st)
def lam(k):
    a,e,c=k.group(1),k.group(2),k.group(3)
    tail=''
    if e.count('}')>e.count('{'): e=e.rstrip(); assert e.endswith('}'); e=e[:-1].rstrip(); tail=' }'
    return 'function(%s) return %s end%s%s'%(a,e,tail,c)
def comp(k):
    l,o,e,t=k.group('l','o','e','t')
    r='%s = %s %s (%s)%s'%(l,l,o,e,t)
    return conv_tail(r,t)
def conv_tail(r,t):
    if re.search(r'(\+|-|\*|/|\.\.)= ',t):
        t2=re.sub(r'([A-Za-z_][\w.]*) *(\+|-|\*|/|\.\.)= *(\S+)(?= end|$)',r'\1 = \1 \2 (\3)',t); r=r[:len(r)-len(t)]+t2
    return r
if __name__=='__main__':
    src,dst=sys.argv[1:3]
    s=open(src,encoding='utf8',errors='surrogateescape').read(); o=conv(s)
    if '-d' in sys.argv:
        for a,b in zip(s.split('\n'),o.split('\n')):
            if a!=b: print('-',a.strip()[:170]);print('+',b.strip()[:190])
    open(dst,'w',encoding='utf8',errors='surrogateescape').write(o)
