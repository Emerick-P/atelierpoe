const {spawn}=require('child_process'),p=require('puppeteer-core'),fs=require('fs');const S=ms=>new Promise(r=>setTimeout(r,ms));
const D='/tmp/et';if(process.argv[2]!=='garde'){fs.rmSync(D,{recursive:true,force:true})}fs.mkdirSync(D+'/ud',{recursive:true});
const log=(t,k='INFO')=>fs.appendFileSync(D+'/Client.txt',`2026/12/24 14:40:00 1 aa [${k} Client 1] ${t}\r\n`),Z=(z,l)=>log(`Generating level ${l} area "${z}" with seed 1`,'DEBUG');
Z('G1_1',1);log(': Bob (Sorceress) is now level 40');Z('G4_town',46);Z('G4_1_1',46);
(async()=>{const out=fs.openSync(D+'/out','a');const run=()=>spawn('node_modules/electron/dist/electron',['/home/claude/poelab/bureau/app','--no-sandbox','--remote-debugging-port=9444'],{env:{...process.env,ETABLI_DONNEES:D+'/ud',SUIVI_LOG:D+'/Client.txt',SUIVI_NOTES:D+'/notes.json'},stdio:['ignore',out,out]});
let pr=run();let b;for(let i=0;i<40;i++){await S(500);try{b=await p.connect({browserURL:'http://127.0.0.1:9444',defaultViewport:null});if((await b.pages()).length)break}catch{}}
const find=async re=>{for(let i=0;i<20;i++){for(const x of await b.pages())if(re.test(x.url()))return x;await S(300)}};
const g=await find(/base\/index/);const errs=[];g.on('pageerror',e=>errs.push(e.message));g.on('console',m=>/error/i.test(m.type())&&errs.push(m.text()));
const txt=(s='body')=>g.$eval(s,e=>e.innerText.replace(/\n+/g,' | ').slice(0,700));const shot=n=>g.screenshot({path:n});const go=async(h,ms=1200)=>{await g.evaluate(h=>location.hash=h,h);await S(ms)};
const mem=()=>g.evaluate(()=>etabli.memoire()).then(x=>(x/1e6).toFixed(0)+' Mo');
await S(1200);await g.evaluate(()=>localStorage.setItem('etabli-langues','{"app":"fr","jeu":"fr"}'));await g.reload();await S(1500);
console.log('ACCUEIL',await txt());await shot('a1.png');
const clk=async re=>{const h=await g.evaluateHandle(re=>[...document.querySelectorAll('button,label,a')].find(x=>new RegExp(re).test(x.innerText)),re);await h.click();await S(900)};
await clk('Commencer');console.log('APRES',await txt('header'),'mem',await mem());await shot('a2.png');
await go('#/labo',900);await g.evaluate(()=>document.querySelectorAll('.presets button')[0].click());await g.waitForSelector('.labhead',{timeout:60000});await S(1500);console.log('LABO',(await txt('.labhead')),'mem',await mem());
await go('#/labo/calculs',2500);await shot('a3.png');await go('#/guide/crit',1500);console.log('GUIDE',(await txt('main')).slice(0,200));
await go('#/craft',2500);const f=()=>g.frames().map(f=>f.url());console.log('CRAFT',f(),await g.frames().find(f=>/craft/.test(f.url())).evaluate(()=>document.body.innerText.slice(0,300).replace(/\n+/g,' | ')+' LARGE '+document.documentElement.scrollWidth+'/'+innerWidth+' '+typeof window.etabli+typeof window.module_etabli));await shot('a4.png');
console.log('sortie web bloquée',await g.frames().find(f=>/craft/.test(f.url())).evaluate(()=>fetch('https://example.com').then(()=>'OUVERT',e=>'bloqué')));
await go('#/suivi',800);console.log('SUIVI éteint',await txt('main'));console.log('fichier refusé',await g.evaluate(()=>fetch('modules/suivi/core.js').then(r=>r.status)));
await clk("L'activer");await S(2500);const sf=()=>g.frames().find(f=>/etabli:\/\/suivi/.test(f.url()));console.log('SUIVI',(await sf().evaluate(()=>document.body.innerText)).replace(/\n+/g,' | ').slice(0,500));await shot('a5.png');
const o=await find(/suivi\/index.html\?overlay/);console.log('OVERLAY',o&&(await o.evaluate(()=>document.body.innerText)).replace(/\n+/g,' | ').slice(0,400));if(o)await o.screenshot({path:'a6.png'});
const st=async()=>(await sf().evaluate(()=>window.api.init())).status;console.log('état',await st());
log(': Bob (Sorceress) is now level 47');Z('G4_1_2',47);await S(900);console.log('direct',(await sf().evaluate(()=>document.querySelector('.zone').innerText)).replace(/\n/g,' '),'/ overlay',(await o.evaluate(()=>document.querySelector('.zone').innerText)).replace(/\n/g,' '));
await sf().evaluate(()=>{document.querySelector('li label input').click()});await S(800);await sf().evaluate(()=>document.querySelector('#editBtn').click());await S(700);console.log('édition',await st(),'visible overlay edit',await o.evaluate(()=>document.documentElement.className));await sf().evaluate(()=>document.querySelector('#editBtn').click());
console.log('sauvé',fs.existsSync(D+'/ud/modules/suivi/suivi.json')&&fs.readFileSync(D+'/ud/modules/suivi/suivi.json','utf8').length,'mem',await mem());
await go('#/modules',800);console.log('MODULES',await txt('main'));await shot('a7.png');
await clk('Suivi Campagne\\n');await S(800);console.log('coupé : pages',(await b.pages()).map(x=>x.url()));
await clk('Laboratoire\\n');await S(2500);console.log('labo coupé',await txt('header'),'mem',await mem(),await g.evaluate(()=>fetch('modules/labo/moteur/moteur-pob.js').then(r=>r.status)));
await clk('Laboratoire\\n');await clk('Suivi Campagne\\n');await S(2000);console.log('pages',(await b.pages()).length);
// langue
await go('#/guide/crit',1200);await clk('^Langue');await clk('^English$');await S(1500);console.log('EN',await txt('header'),(await txt('main')).slice(0,120));
console.log('erreurs',errs);await g.evaluate(()=>window.close()).catch(()=>{});await S(1500);console.log('fenêtre fermée, process vivant',pr.exitCode===null,(await b.pages()).map(x=>x.url()));
// deuxième lancement rouvre
const p2=run();await S(2500);console.log('relance : 2e process sorti',p2.exitCode,(await b.pages()).map(x=>x.url()));
pr.kill('SIGTERM');await S(1500);console.log('fin',pr.exitCode,pr.signalCode);console.log(fs.existsSync(D+'/ud/journal.txt')?fs.readFileSync(D+'/ud/journal.txt','utf8').slice(0,1500):'journal vide');process.exit(0)})().catch(e=>{console.error('KO',e);process.exit(1)});
