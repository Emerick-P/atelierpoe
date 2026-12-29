import json,glob,os
n=bad=rows=rb=0
def walk(a,b,p):
    global n,bad
    if isinstance(a,dict) and isinstance(b,dict):
        for k in set(a)|set(b): walk(a.get(k),b.get(k),p+'/'+str(k))
    elif isinstance(a,list) and isinstance(b,list) and len(a)==len(b):
        for i,(x,y) in enumerate(zip(a,b)): walk(x,y,p+'/%d'%i)
    elif isinstance(a,(int,float)) and not isinstance(a,bool) and isinstance(b,(int,float)):
        n+=1
        if abs(a-b)>1e-9*max(1,abs(a)): bad+=1; print(p,a,b)
    elif a!=b: bad+=1; print(p,str(a)[:80],str(b)[:80])
fs=sorted(glob.glob('/tmp/par/lj/*'))
for f in fs: walk(json.load(open(f)),json.load(open(f.replace('/lj/','/52/'))),os.path.basename(f))
print(len(fs),'fichiers',n,'nombres',bad,'écarts')
