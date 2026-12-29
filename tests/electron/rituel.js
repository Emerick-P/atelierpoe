/* Module Rituel dans l'app, sur une bande d'écran enregistrée : page, overlay, langues, prix réels de poe.ninja.
   RITUEL_ESSAI=/chemin/bande.raw xvfb-run -a -s "-screen 0 1700x1100x24" node rituel.js   (captures : /tmp/rit_*.png ; RITUEL_NB : nombre d'objets attendu, 10 sans rien dire) */
const{spawn}=require('child_process'),p=require('puppeteer-core'),fs=require('fs');const S=ms=>new Promise(r=>setTimeout(r,ms));
const D='/tmp/et_rituel';fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D);fs.writeFileSync(D+'/etabli.json',JSON.stringify({choisi:true,modules:{rituel:true}}));
const NB=+(process.env.RITUEL_NB||10);let ko=0;const ok=(n,c,x='')=>{if(!c)ko++;console.log(c?'ok   ':'ÉCHEC',n,c?'':String(x).replace(/\s+/g,' ').slice(0,600))};
(async()=>{const pr=spawn('node_modules/electron/dist/electron',['/home/claude/poelab/bureau/app','--no-sandbox','--remote-debugging-port=9453'],{env:{...process.env,ETABLI_DONNEES:D},stdio:'ignore'});
let b;for(let i=0;i<40;i++){await S(500);try{b=await p.connect({browserURL:'http://127.0.0.1:9453',defaultViewport:null});if((await b.pages()).some(x=>/base/.test(x.url())))break}catch{}}
const errs=[],g=(await b.pages()).find(x=>/base/.test(x.url()));g.on('pageerror',e=>errs.push(e.message));g.on('console',m=>m.type()==='error'&&errs.push(m.text()));
const over=async()=>(await b.pages()).find(x=>/rituel.*overlay/.test(x.url())),cadre=async()=>{for(let i=0;i<20;i++){const f=g.frames().find(f=>f.url().includes('://rituel/'));if(f)return f;await S(300)}throw Error('pas de page')};
await g.screenshot({path:'/tmp/rit_accueil.png'});
for(const[a,j]of[['fr','fr'],['fr','en'],['en','fr'],['en','en']]){
 await g.evaluate((a,j)=>localStorage.setItem('etabli-langues',JSON.stringify({app:a,jeu:j})),a,j);await g.reload();await S(1500);await g.evaluate(()=>location.hash='#/rituel');
 let f,t;for(let i=0;i<60;i++){await S(500);f=await cadre();t=await f.evaluate(()=>document.body.innerText).catch(()=>'');if(/1 div = /.test(t)&&/Bramblejack|Roncecorset|Dépôt|\d (ex|div)/.test(t))break}
 const l=await f.evaluate(()=>[...document.querySelectorAll('#lignes tr')].map(r=>r.innerText.replace(/\t/g,' : ')));console.log(a+'/'+j,l.join(' ; '));
 ok(a+'/'+j+' '+NB+' objets',l.length===NB,l);ok(a+'/'+j+' textes',(a==='fr'?/Dernière offre lue/:/Last offer read/).test(t),t);ok(a+'/'+j+' nom du jeu',l.some(x=>x.includes(j==='en'?'Omen of Gambling':'Présage')),l);
 await g.screenshot({path:`/tmp/rit_page_${a}_${j}.png`});const o=await over(),e=await o.evaluate(()=>[...document.querySelectorAll('.p')].map(x=>x.innerText));ok(a+'/'+j+' overlay : '+NB+' étiquettes',e.length===NB,e);if(a===j){console.log('overlay',e.join(' | '));await o.screenshot({path:`/tmp/rit_overlay_${a}.png`,omitBackground:true})}}
const f=await cadre();await f.evaluate(()=>document.getElementById('overlay').click());await S(500);ok('overlay coupé depuis la page',!(await f.evaluate(()=>document.getElementById('overlay').checked)));
await g.setViewport({width:390,height:844});await S(800);const d=await f.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok('390 px : rien ne dépasse',d<=0,d+' px');await g.screenshot({path:'/tmp/rit_390.png'});
ok('aucune erreur de console',!errs.length,errs);const jn=fs.existsSync(D+'/journal.txt')?fs.readFileSync(D+'/journal.txt','utf8'):'';console.log('journal.txt :',jn.slice(0,600)||'vide');
console.log(ko?ko+' échec(s)':'tout passe');pr.kill();await S(400);process.exit(ko?1:0)})().catch(e=>{console.error('KO',e);process.exit(1)});
