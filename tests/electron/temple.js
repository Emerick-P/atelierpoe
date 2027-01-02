/* Module Temple dans l'app, sur une image de la console : page, overlay, wiki, plan, langues.
   xvfb-run -a -s "-screen 0 2600x1500x24" node temple.js      (captures : /tmp/tem_*.png)
   Sans rien dire : une console dessinée par tests/temple/console.js. TEMPLE_IMAGE=/chemin/image.raw : une vraie (largeur et hauteur en entiers de 4 octets, puis bleu, vert, rouge). */
const{spawn}=require('child_process'),p=require('puppeteer-core'),fs=require('fs'),R='/home/claude/poelab';const S=ms=>new Promise(r=>setTimeout(r,ms));
const D='/tmp/et_temple',IM='/tmp/et_temple_image.raw';fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D);fs.writeFileSync(D+'/etabli.json',JSON.stringify({choisi:true,modules:{temple:true}}));
const C=require(R+'/tests/temple/console.js'),T=require(R+'/bureau/modules/temple/moteur.js'),d=T.demo();
const ecrire=i=>{const b=Buffer.alloc(8+i.width*i.height*3);b.writeInt32LE(i.width,0);b.writeInt32LE(i.height,4);for(let k=0,j=8;j<b.length;k+=4,j+=3){b[j]=i.data[k+2];b[j+1]=i.data[k+1];b[j+2]=i.data[k]}fs.writeFileSync(IM+'.t',b);fs.renameSync(IM+'.t',IM)};
fs.writeFileSync(IM,'');let ko=0;const ok=(n,c,x='')=>{if(!c)ko++;console.log(c?'ok   ':'ÉCHEC',n,c?'':String(typeof x==='string'?x:JSON.stringify(x)).replace(/\s+/g,' ').slice(0,600))};
(async()=>{const pr=spawn('node_modules/electron/dist/electron',[R+'/bureau/app','--no-sandbox','--remote-debugging-port=9454'],{env:{...process.env,ETABLI_DONNEES:D,TEMPLE_ESSAI:IM},stdio:'ignore'});
let b;for(let i=0;i<40;i++){await S(500);try{b=await p.connect({browserURL:'http://127.0.0.1:9454',defaultViewport:null});if((await b.pages()).some(x=>/base/.test(x.url())))break}catch{}}
const errs=[],g=(await b.pages()).find(x=>/base/.test(x.url()));const suivre=x=>{x.on('pageerror',e=>errs.push(e.message));x.on('console',m=>m.type()==='error'&&errs.push(m.text()))};suivre(g);
const over=async()=>(await b.pages()).find(x=>/temple.*overlay/.test(x.url())),cadre=async()=>{for(let i=0;i<20;i++){const f=g.frames().find(f=>f.url().includes('://temple/'));if(f)return f;await S(300)}throw Error('pas de page')};suivre(await over());
await g.setViewport({width:1440,height:1000});await S(1200);await g.screenshot({path:'/tmp/tem_accueil.png'});
const vrai=process.env.TEMPLE_IMAGE;let f;const texte=()=>f.evaluate(()=>document.body.innerText),attendre=async(re,n=40)=>{let t;for(let i=0;i<n;i++){f=await cadre();t=await texte().catch(()=>'');if(re.test(t))return t;await S(300)}return t},onglet=async o=>{const e=await f.$(`[data-o=${o}]`);await e.click();await S(400)};
const langue=async(a,j)=>{await g.evaluate((a,j)=>localStorage.setItem('etabli-langues',JSON.stringify({app:a,jeu:j})),a,j);await g.reload();await S(1200);await g.evaluate(()=>location.hash='#/temple');await S(800);f=await cadre();await f.waitForSelector('[data-o=temple]');await onglet('temple')};
await langue('fr','fr');let t=await attendre(/En attente de Path of Exile 2/);ok('jeu absent',/En attente/.test(t),t);
/* la console s'ouvre */
if(vrai)fs.copyFileSync(vrai,IM);else ecrire(C({W:1920,H:1080,board:d.board,main:d.hand}));
t=await attendre(/J'ai tout posé/);ok('console lue, tour calculé',/J'ai tout posé/.test(t)&&/Lecture de la console/.test(t),t);await S(700);
for(const[a,j]of[['fr','fr'],['fr','en'],['en','fr'],['en','en']]){if(a+j!=='frfr')await langue(a,j);t=await attendre(a==='fr'?/J'ai tout posé/:/I placed everything/);ok(a+'/'+j+' app',(a==='fr'?/Ce tour/:/This turn/).test(t),t);ok(a+'/'+j+' jeu',(j==='fr'?/Garnison/:/Garrison/).test(t)&&!(j==='fr'?/Garrison/:/Garnison/).test(t),t);
 await S(1200);const o=await over(),e=await o.evaluate(()=>({n:document.querySelectorAll('.n').length,t:document.getElementById('p')?.innerText||'',h:document.getElementById('p')?.getBoundingClientRect().toJSON(),W:innerWidth,H:innerHeight}));ok(a+'/'+j+' overlay',e.n>=3&&(a==='fr'?/Butin/:/Loot/).test(e.t),e);if(a===j){console.log('overlay',e.t.replace(/\n/g,' | '),JSON.stringify(e.h),e.W,e.H);await o.screenshot({path:`/tmp/tem_overlay_${a}.png`,omitBackground:true})}
 await g.screenshot({path:`/tmp/tem_page_${a}_${j}.png`});for(const k of['salles','regles','reglages','plan']){await onglet(k);if(a==='fr'&&j==='fr'||k==='salles'&&a==='en'&&j==='en')await g.screenshot({path:`/tmp/tem_${k}_${a}.png`});t=await texte();ok(a+'/'+j+' '+k,t.length>200&&!/undefined|NaN|\[object/.test(t),t)}}
await langue('fr','fr');await attendre(/J'ai tout posé/);
/* chaque fiche du wiki */
await onglet('salles');const n=await f.evaluate(()=>{const l=[...document.querySelectorAll('#liste button')].length,bad=[];for(let i=0;i<l;i++){document.querySelectorAll('#liste button')[i].click();const t=document.getElementById('fiche').innerText;if(t.length<25||/undefined|NaN/.test(t))bad.push(t)}return{l,bad,img:[...document.images].filter(x=>x.complete&&!x.naturalWidth).map(x=>x.src)}});ok(n.l+' fiches',n.l>25&&!n.bad.length&&!n.img.length,n);
/* plan : poser à la souris, suivre */
await onglet('plan');for(const[nom,i]of[['Garnison',77],['Chemin',67],['Armurerie',68]]){await(await f.evaluateHandle(x=>[...document.querySelectorAll('#parts button')].find(b=>b.innerText===x),nom)).click();await S(150);await(await f.$(`#planS [data-i="${i}"]`)).click();await S(250)}
t=await f.evaluate(()=>document.getElementById('planBonus').innerText);ok('plan dessiné à la souris',/Groupes de monstres/.test(t)&&/humanoïdes/.test(t),t);await g.screenshot({path:'/tmp/tem_plan_pose.png'});
await(await f.evaluateHandle(()=>[...document.querySelectorAll('button')].find(b=>b.innerText==='Suivre ce plan'))).click();await S(600);await onglet('temple');ok('objectif Mon plan',await f.evaluate(()=>document.querySelector('#buts [aria-checked=true]').innerText.startsWith('Mon plan')));
/* objectifs, puis case corrigée à la souris */
for(const x of['Infuseurs','Atziri','Butin']){await(await f.evaluateHandle(x=>[...document.querySelectorAll('#buts button')].find(b=>b.innerText.startsWith(x)),x)).click();await S(900);ok('objectif '+x,await f.evaluate(x=>document.querySelector('#buts [aria-checked=true]').innerText.startsWith(x),x))}
await(await f.$('#plan [data-i="20"]')).click();await S(300);ok('éditeur de case',/C3/.test(await f.evaluate(()=>document.getElementById('editeur').innerText)));
/* la console se ferme, le jeu part */
const gris={width:1920,height:1080,data:Buffer.alloc(1920*1080*4,90)};for(let i=0;i<gris.data.length;i+=4){gris.data[i]=(i>>9)%200;gris.data[i+1]=(i*7>>12)%180}ecrire(gris);t=await attendre(/Ouvre la console du temple/);ok('console fermée',/Jeu détecté/.test(t),t);
await g.setViewport({width:390,height:844});await S(600);for(const k of['temple','plan','salles','regles','reglages']){await onglet(k);const d=await f.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok('390 px '+k+' : rien ne dépasse',d<=0,d+' px');if(k==='temple'||k==='salles')await g.screenshot({path:`/tmp/tem_390_${k}.png`})}
ok('aucune erreur de console',!errs.length,errs);const jn=fs.existsSync(D+'/journal.txt')?fs.readFileSync(D+'/journal.txt','utf8'):'';console.log('journal.txt :',jn.slice(0,800)||'vide');
console.log(ko?ko+' échec(s)':'tout passe');pr.kill();await S(400);process.exit(ko?1:0)})().catch(e=>{console.error('KO',e);process.exit(1)});
