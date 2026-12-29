import os,sys,glob,shutil,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from transpile import conv
P='/home/claude/ref/pob';O='build/pob'
shutil.rmtree(O,ignore_errors=True)
n=0
for r in ['src','runtime/lua']:
    for f in glob.glob(f'{P}/{r}/**/*.lua',recursive=True):
        rel=os.path.relpath(f,f'{P}/{r}')
        if rel.startswith('Export') or 'lua53_ops' in rel or rel in('LaunchInstall.lua','LaunchServer.lua','UpdateApply.lua'): continue
        if 'TimelessJewelData' in rel and 0: continue
        s=open(f,encoding='utf8',errors='surrogateescape').read(); o=conv(s)
        if '-d' in sys.argv and s!=o:
            print('##',rel)
            a=s.split('\n');b=o.split('\n')
            for x,y in zip(a,b):
                if x!=y: print('-',x.strip()[:180]);print('+',y.strip()[:200])
        if rel=='dkjson.lua': o=o.replace('local _ENV = nil','-- local _ENV = nil')
        d=f'{O}/{rel}' if r=='src' else f'{O}/lib/{rel}'
        os.makedirs(os.path.dirname(d),exist_ok=True)
        open(d,'w',encoding='utf8',errors='surrogateescape').write(o); n+=1
print(n,'fichiers')
