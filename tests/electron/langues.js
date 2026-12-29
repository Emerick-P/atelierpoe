/* Les deux langues dans toute l'app : page et overlay du Suivi, page du Coffre et du Craft, changement en direct, coches conservées.
   xvfb-run -a -s "-screen 0 1700x1100x24" node langues.js   (captures : /tmp/lg_*.png) */
const{spawn}=require('child_process'),p=require('puppeteer-core'),fs=require('fs');const S=ms=>new Promise(r=>setTimeout(r,ms));
const D='/tmp/et_lang';fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D);
const L=(s,i)=>`2026/12/29 10:${String(i).padStart(2,'0')}:00 1000${i} abc [${s[0]==='z'?'DEBUG':'INFO'} Client 100] ${s[0]==='z'?`Generating level ${s[2]} area "${s[1]}" with seed 1`:s[1]}`;
const J=[['z','G1_1',1],['m',': Testeur (Warrior) is now level 2'],['z','G1_town',15],['z','G1_2',2],['z','G1_4',4]].map(L);J.unshift('2026/12/29 10:00:00 1 abc [WINDOW] Gained focus');
fs.writeFileSync(D+'/Client.txt',J.join('\r\n')+'\r\n');fs.writeFileSync(D+'/etabli.json',JSON.stringify({choisi:true,modules:{comprendre:true,craft:true,suivi:true,coffre:true}}));
let ko=0;const ok=(n,c,x='')=>{if(!c)ko++;console.log(c?'ok   ':'ÉCHEC',n,c?'':String(x).replace(/\s+/g,' ').slice(0,500))};
(async()=>{const pr=spawn('node_modules/electron/dist/electron',['/home/claude/poelab/bureau/app','--no-sandbox','--remote-debugging-port=9452'],{env:{...process.env,ETABLI_DONNEES:D,SUIVI_LOG:D+'/Client.txt',SUIVI_NOTES:D+'/n.json'},stdio:'ignore'});
let b;for(let i=0;i<40;i++){await S(500);try{b=await p.connect({browserURL:'http://127.0.0.1:9452',defaultViewport:null});if((await b.pages()).some(x=>/base/.test(x.url())))break}catch{}}
const errs=[],g=(await b.pages()).find(x=>/base/.test(x.url()));g.on('pageerror',e=>errs.push(e.message));g.on('console',m=>m.type()==='error'&&errs.push(m.text()));
const over=async()=>(await b.pages()).find(x=>/suivi.*overlay=1/.test(x.url())),cadre=async id=>{for(let i=0;i<20;i++){const f=g.frames().find(f=>f.url().includes('://'+id+'/'));if(f)return f;await S(300)}throw Error('pas de page '+id)};
const txt=async f=>f.evaluate(()=>document.body.innerText);
const langue=async(app,jeu)=>{await g.evaluate((a,j)=>localStorage.setItem('etabli-langues',JSON.stringify({app:a,jeu:j})),app,jeu);await g.reload();await S(2000)};
const va=async(h,id)=>{await g.evaluate(h=>location.hash=h,'#/'+h);await S(1500);return cadre(id)};
const ATT={fr:['Objectif principal','Dans cette zone','Trouver Una'],en:['Main objective','In this zone','Find Una']},SIDE={fr:'Gemme d\'aptitude brute',en:'Uncut Skill Gem'};
let coche=false;
for(const[a,j]of[['fr','fr'],['fr','en'],['en','fr'],['en','en']]){await langue(a,j);const n=a+'/'+j;
 let f=await va('suivi','suivi'),t=await txt(f);ok(n+' suivi : textes',ATT[a].every(x=>t.toLowerCase().includes(x.toLowerCase())),t);ok(n+' suivi : terme du jeu',t.includes(SIDE[j]),t);ok(n+' suivi : autre langue absente',!ATT[a==='fr'?'en':'fr'].some(x=>t.toLowerCase().includes(x.toLowerCase())),t);
 if(!coche){await f.evaluate(()=>{const l=[...document.querySelectorAll('#view li')].find(x=>/Brambleghast|Phantasmagoronce/.test(x.innerText));l.querySelector('input').click()});await S(700);coche=true}
 ok(n+' coche conservée',await f.evaluate(()=>[...document.querySelectorAll('#view li.done')].some(x=>/Brambleghast|Phantasmagoronce/.test(x.innerText))));
 await f.evaluate(()=>document.getElementById('setBtn').click());await S(300);await g.screenshot({path:`/tmp/lg_suivi_${a}_${j}.png`});
 if(a==='en'){const r=await f.evaluate(()=>[...document.body.innerText.split('\n')].filter(x=>/[éèêàùçî]|\b(le|la|les|des|puis|avec|dans|pour|une)\b/i.test(x)));ok(n+' suivi : aucun reste de français',j==='fr'||!r.length,r)}
 const o=await over();ok(n+' overlay : adresse',o&&o.url().includes(`app=${a}&jeu=${j}`),o&&o.url());t=await txt(o);ok(n+' overlay : textes',t.toLowerCase().includes(ATT[a][0].toLowerCase()),t);await o.screenshot({path:`/tmp/lg_overlay_${a}_${j}.png`}).catch(()=>{});
 f=await va('coffre','coffre');t=await txt(f);ok(n+' coffre',a==='fr'?/Réglages/i.test(t)&&/Par page du coffre/i.test(t):/Settings/i.test(t)&&/By stash page/i.test(t)&&(j==='fr'||!/[éèêç]/.test(t)),t);ok(n+' coffre : onglets',t.includes(j==='fr'?'Brèche':'Breach'),t);await g.screenshot({path:`/tmp/lg_coffre_${a}_${j}.png`});
 f=await va('craft','craft');t=await txt(f);ok(n+' craft',t.length>200,t);await g.screenshot({path:`/tmp/lg_craft_${a}_${j}.png`});}
/* vrai clic dans la barre : le changement se voit sans relancer */
const cl=async(sel,re)=>{const q=await g.evaluate((sel,re)=>{const e=[...document.querySelectorAll(sel)].find(x=>new RegExp(re).test(x.innerText));if(!e)return null;const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},sel,re);if(!q)throw Error('absent '+sel);await g.mouse.click(...q);await S(1500)};
await va('suivi','suivi');await cl('.langues button','.');await g.screenshot({path:'/tmp/lg_popup.png'});await cl('.langpop button','Français');let t=await txt(await cadre('suivi'));ok('clic : page du Suivi en français',t.toLowerCase().includes('objectif principal'),t);t=await txt(await over());ok('clic : overlay en français',t.toLowerCase().includes('objectif principal'),t);
/* petite largeur : rien ne dépasse, dans la langue la plus longue */
await langue('fr','fr');await g.setViewport({width:390,height:844});for(const id of['suivi','coffre','craft']){const f=await va(id,id);await S(800);const d=await f.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok('390 px '+id+' : rien ne dépasse',d<=0,d+' px');await g.screenshot({path:`/tmp/lg_390_${id}.png`})}
ok('aucune erreur de console',!errs.length,errs);const jn=fs.existsSync(D+'/journal.txt')?fs.readFileSync(D+'/journal.txt','utf8'):'';console.log('journal.txt :',jn.slice(0,600)||'vide');
console.log(ko?ko+' échec(s)':'tout passe');pr.kill();await S(400);process.exit(ko?1:0)})().catch(e=>{console.error('KO',e);process.exit(1)});
