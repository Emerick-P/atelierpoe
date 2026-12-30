/* Module Craft : les étapes à plusieurs cas se lisent sans ambiguïté. Pour chaque objectif : les cas ne se recouvrent pas,
   chaque ligne d'un cas a sa propre condition, et « Et si… » ne cite pas deux fois la même chose.
   node craft-etapes.js [sceptre:fr/en,robe:en/en…]   attendu : anomalies 0. Captures dans /tmp/etapes_*.png */
const p=require('puppeteer-core');const S=ms=>new Promise(r=>setTimeout(r,ms)),A='AlliesInPresenceIncreasedAttackSpeed',M='GlobalIncreaseMinionSpellSkillGemLevelWeapon',E='LocalIncreasedSpiritPercent';
const BUTS={sceptre:{base:'Sceptres',ilvl:82,aff:[['Sceptres/'+M,3],['Sceptres/'+E,6],['Sceptres/'+A,1]],bprice:5,maxb:20},sceptre2:{base:'Sceptres',ilvl:82,aff:[['Sceptres/'+M,2],['Sceptres/'+E,5]],bprice:5,maxb:50},epee:'p-sword',amulette:'p-amulet',robe:'p-robe'};
(async()=>{const b=await p.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--allow-file-access-from-files'],headless:true});let ko=0,multi=0;
const un=async(nom,app,jeu)=>{const c=await b.createBrowserContext(),g=await c.newPage(),ok=(t,v,d='')=>{if(!v){ko++;console.log('  ANOMALIE',nom,app+'/'+jeu,t,d)}};g.on('pageerror',e=>ok('erreur de page',0,e.message));
 await g.setViewport({width:1440,height:1000,deviceScaleFactor:nom==='sceptre'?2:1});await g.goto(`file:///home/claude/poelab/dist/modules/craft/index.html?app=${app}&jeu=${jeu}`);
 if(typeof BUTS[nom]==='string')await g.evaluate(q=>{document.getElementById('result').hidden=true;document.getElementById(q).click()},BUTS[nom]);
 else{await g.evaluate(q=>localStorage.setItem('craft-poe2-v2',JSON.stringify({v:2,tab:'map',...q})),BUTS[nom]);await g.reload();await g.evaluate(()=>{document.getElementById('result').hidden=true})}await S(500);await g.waitForFunction(()=>!document.getElementById('result').hidden,{timeout:170000,polling:300});
 await g.evaluate(()=>document.getElementById('t-map').click());await S(300);
 const stub=await g.evaluate(()=>document.getElementById('stub')?.innerText||''),bouts=stub.replace(/\([^)]*\)/g,'').split(/, ou si |, or if |Et si |What if |\?/).map(x=>x.trim()).filter(Boolean);ok('« Et si » répété',new Set(bouts).size===bouts.length,stub);
 for(const k of await g.$$eval('.tr',L=>L.map(e=>e.dataset.m))){await g.evaluate(k=>{const e=document.querySelector(`.tr[data-m="${k}"]`);if(!e.offsetParent)document.getElementById('stub').click();e.click()},k);await S(60);
  const r=await g.evaluate(()=>{const o=[];for(const e of document.querySelector('#dt .rows').children){if(e.classList.contains('sit'))o.push({t:e.innerText,L:[]});else{if(!o.length)o.push({t:'',L:[]});o.at(-1).L.push([e.querySelector('.if')?.innerText||'',e.querySelector('b').innerText])}}return{h:document.querySelector('#dt h2').innerText,o}});
  if(r.o.length>1){multi++;console.log(nom,app,r.h.replace(/\s+/g,' '),JSON.stringify(r.o));ok('cas identiques',new Set(r.o.map(z=>z.t)).size===r.o.length)}
  for(const z of r.o){ok('cas vide',z.L.length,r.h+z.t);const w=z.L.map(x=>x[0]);ok('deux lignes, même condition',new Set(w).size===w.length,r.h+' '+JSON.stringify(z))}
  if(r.o.length>1&&nom==='sceptre'&&/^\d/.test(r.h)){await g.evaluate(()=>document.getElementById('dt').scrollIntoView());await S(400);await g.screenshot({path:`/tmp/etapes_${app}.png`});await g.setViewport({width:390,height:900});await S(300);await g.evaluate(()=>document.querySelector('#dt .mid').scrollIntoView());await S(200);ok('390 px déborde',await g.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await g.screenshot({path:`/tmp/etapes_${app}_390.png`});await g.setViewport({width:1440,height:1000});await S(200)}}
 await c.close()};
const TOUT=['sceptre:fr/en','sceptre:en/fr','sceptre2:fr/fr','epee:fr/en','amulette:fr/en','robe:en/en'],L=(process.argv[2]||TOUT.join()).split(',');
for(let i=0;i<L.length;i+=3)await Promise.all(L.slice(i,i+3).map(x=>{const[n,l]=x.split(':');return un(n,...l.split('/'))}));
if(!process.argv[2]&&multi<2){ko++;console.log('  ANOMALIE aucune étape à plusieurs cas : le test ne contrôle rien')}
console.log('étapes à plusieurs cas',multi,'anomalies',ko);await b.close();process.exit(ko?1:0)})().catch(e=>{console.error('ECHEC',e);process.exit(1)});
