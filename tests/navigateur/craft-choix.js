/* Module Craft : choix d'un affixe par la recherche, à la vraie souris et au vrai clavier, dans les 4 combinaisons de langues.
   node craft-choix.js   attendu : anomalies 0. Captures dans /tmp/choix_*.png */
const p=require('puppeteer-core');const S=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await p.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files'],headless:true});let ko=0;const nb={};
await Promise.all([['fr','fr'],['fr','en'],['en','fr'],['en','en']].map(async([app,jeu])=>{const c=await b.createBrowserContext(),g=await c.newPage(),nom=app+'/'+jeu,ok=(t,v,d='')=>{if(!v){ko++;console.log('  ANOMALIE',nom,t,d)}};
 g.on('pageerror',e=>ok('erreur de page',0,e.stack));await g.setViewport({width:1440,height:900});
 await g.goto(`file:///home/claude/poelab/dist/modules/craft/index.html?app=${app}&jeu=${jeu}`);
 const clic=async s=>{const q=await g.evaluate(s=>{const e=document.querySelector(s);e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return[x,y,e.contains(t)]},s);ok('recouvert '+s,q[2]);await g.mouse.click(q[0],q[1]);await S(120)};
 const etat=()=>g.evaluate(()=>({ouvert:choix.open,n:document.querySelectorAll('#cl [role=option]').length,on:document.querySelector('#cl .on')?.innerText,sel:document.querySelector('#cl [aria-selected=true]')?.innerText,note:cn.textContent,aff:[...document.querySelectorAll('#want [data-g]')].sort((a,b)=>a.dataset.g-b.dataset.g).map(x=>x.innerText),foyer:document.activeElement.id}));
 const cherche=async t=>{await g.click('#cq');await g.keyboard.down('Control');await g.keyboard.press('a');await g.keyboard.up('Control');await g.keyboard.press('Backspace');if(t)await g.keyboard.type(t);await S(60);return etat()};
 await clic('#p-robe');const avant=await etat();
 await clic('#addaff');let e=await etat();ok('ouverture',e.ouvert&&e.foyer==='cq',JSON.stringify(e));ok('ouvrir n’ajoute rien',e.aff.length===avant.aff.length);const tout=e.n;ok('liste entière',tout>30,tout);await S(400);
 // mêmes résultats quelle que soit la langue du jeu, accents et ordre des mots sans effet
 const T=['résistance feu','FEU resistance','fire resistance','vie maximale','maximum life','intelligence','intel','res','zzzz'],R=[];for(const t of T)R.push((await cherche(t)).n);
 nb[nom]=R.join();ok('filtre',R[0]>0&&R[0]<tout/3&&R[0]===R[1]&&R[2]>0&&R[3]>0&&R[4]>0&&R[5]>0&&R[6]>=R[5]&&R[8]===0,R.join());
 e=await cherche('zzzz');ok('message vide',/Aucun|No affix/.test(e.note),e.note);await g.keyboard.press('Enter');ok('Entrée sans résultat ne fait rien',(await etat()).ouvert);
 e=await cherche('');ok('retour à la liste entière',e.n===tout,e.n);
 // échap ne change rien
 await g.keyboard.press('Escape');await S(80);e=await etat();if(e.ouvert){await g.keyboard.press('Escape');await S(80);e=await etat()}ok('Échap',!e.ouvert&&e.aff.join()===avant.aff.join(),JSON.stringify(e));
 // changer le premier affixe : l'actuel est montré ; clavier
 await clic('#g0');e=await etat();ok('actuel visible',e.sel&&e.sel===e.on,JSON.stringify(e));
 ok('actuel dans la vue',await g.evaluate(()=>{const a=document.querySelector('#cl .on').getBoundingClientRect(),b=cl.getBoundingClientRect();return a.top>=b.top&&a.bottom<=b.bottom}));
 await g.keyboard.press('Enter');await S(80);e=await etat();ok('même affixe : rien ne change',!e.ouvert&&e.aff.join()===avant.aff.join());
 // un affixe refusé dit pourquoi et ne se choisit pas
 await clic('#g0');const refus=await g.evaluate(()=>[...document.querySelectorAll('#cl [aria-disabled]')].map(x=>[x.innerText,x.querySelector('small')?.innerText]));ok('raison du refus',refus.length&&refus.every(x=>x[1]),JSON.stringify(refus.slice(0,3)));
 await clic('#cl [aria-disabled]');e=await etat();ok('refusé non choisi',e.ouvert&&e.aff.join()===avant.aff.join());await clic('#cx');ok('fermer',!(await etat()).ouvert);
 // retirer puis ajouter par recherche, à la souris, puis au clavier
 await clic('[data-x="0"]');let n=(await etat()).aff.length;await clic('#addaff');e=await cherche('intelligence');
 if(app===jeu)await g.screenshot({path:`/tmp/choix_${app}.png`});
 if(e.on){const w=e.on;await clic('#cl .on');e=await etat();ok('ajout souris',!e.ouvert&&e.aff.length===n+1&&e.foyer==='g'+n,JSON.stringify(e)+w);
  await clic('[data-x="'+n+'"]');await clic('#addaff');await cherche('res');const a=(await etat()).on;await g.keyboard.press('ArrowDown');const z=(await etat()).on;ok('flèche',a!==z,a);await g.keyboard.press('Enter');await S(120);e=await etat();ok('ajout clavier',!e.ouvert&&e.aff.length===n+1,JSON.stringify(e))}else ok('intelligence choisissable',0,JSON.stringify(e));
 // chaque affixe de chaque base se retrouve en tapant son propre texte
 if(app===jeu){const m=await g.evaluate(()=>{const L=[],s0=base.value,tape=t=>{cq.value=t;cq.dispatchEvent(new Event('input'))},lit=()=>[...document.querySelectorAll('#cl [role=option]')].map(x=>x.firstChild.textContent);let n=0;
   for(const o of [...base.options].map(o=>o.value)){base.value=o;base.dispatchEvent(new Event('change'));document.getElementById('g0').click();for(const t of new Set(lit())){n++;tape(t);if(!lit().includes(t))L.push(o+' : '+t)}cx.click()}
   base.value=s0;base.dispatchEvent(new Event('change'));return[n,L]});ok('retrouvé par son texte',m[0]>1000&&!m[1].length,m[0]+' essais, '+m[1].length+' manqués '+m[1].slice(0,4).join(' | '));console.log('  ',nom,m[0],'textes retapés sur toutes les bases')}
 // téléphone
 await g.setViewport({width:390,height:844});await S(200);await clic('#g0');await S(100);ok('390 px',await g.evaluate(()=>{const r=choix.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&cl.scrollWidth<=cl.clientWidth}));if(app===jeu)await g.screenshot({path:`/tmp/choix_${app}_390.png`});
 console.log(nom,tout,'affixes, recherches',R.join(' '));await c.close()}));
const D=[...new Set(Object.values(nb))];if(D.length>1){ko++;console.log('  ANOMALIE résultats différents selon la langue',JSON.stringify(nb))}
console.log('anomalies',ko);await b.close();process.exit(ko?1:0)})().catch(e=>{console.error('ECHEC',e);process.exit(1)});
