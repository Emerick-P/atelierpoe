const p=require('puppeteer-core'),fs=require('fs');const S=ms=>new Promise(r=>setTimeout(r,ms));
const RAW=`Rarity: RARE
Plague Shatter
Massive Greathammer
Item Level: 82
Quality: 20
Implicits: 0
168% increased Physical Damage
Adds 52 to 93 Fire Damage
Adds 30 to 38 Physical Damage
+10 to Maximum Rage
+3 to Level of all Attack Skills
{desecrated}Skills which create Fissures have a 30% chance to create an additional Fissure`;
(async()=>{const L=process.argv[2]||'fr';const b=await p.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox'],headless:true});const g=await b.newPage();await g.evaluateOnNewDocument(L=>{try{localStorage.setItem('etabli-langues',JSON.stringify({app:L,jeu:L}))}catch(e){}},L);await g.setViewport({width:1440,height:1100});const errs=[];g.on('pageerror',e=>errs.push(e.message));
await g.goto('file:///home/claude/poelab/dist/index.html#/labo');await g.waitForSelector('.presets button');await g.evaluate(()=>document.querySelectorAll('.presets button')[+(2)].click());await g.waitForSelector('.skill',{timeout:60000});
await g.evaluate(()=>location.hash='#/labo/objets');await g.waitForSelector('.affix',{timeout:30000});
const idle=()=>g.waitForFunction(()=>document.querySelector('.affix')&&!document.querySelector('.items .loading')&&![...document.querySelectorAll('.affix strong,.side small')].some(e=>e.innerText.includes('…')),{timeout:60000}).then(()=>S(300));
const it=()=>g.evaluate(()=>document.querySelector('.itemcol').innerText.replace(/\n+/g,' | '));const top=n=>g.evaluate(n=>[...document.querySelectorAll('.affix')].slice(0,n).map(e=>e.innerText.replace(/\n+/g,' ~ ')).join('\n'),n);
const click=(re)=>g.evaluate(re=>{const b=[...document.querySelectorAll('.items button')].find(b=>new RegExp(re).test(b.innerText));if(!b)throw Error('pas de '+re);b.click()},re);
await idle();console.log(await it());await g.evaluate(()=>[...document.querySelectorAll('.itemcol button')].find(b=>/^(Coller|Paste)/.test(b.innerText)).click());await S(200);
await g.$eval('textarea',(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},RAW);await S(100);await g.evaluate(()=>document.querySelector('.itemcol .row .primary').click());await S(1500);await idle();
console.log('\nHONOUR',await it());console.log(await top(6));await g.screenshot({path:'o1.png'});
await g.$eval('input[type=search]',e=>{e.value='Melee';e.dispatchEvent(new Event('input',{bubbles:true}))});await g.$eval('input[type=search]',(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},L=='fr'?'mêlée':'melee');await S(200);console.log('\nMELEE',await top(3));
await g.evaluate(()=>document.querySelector('.affix button').click());await S(1500);await idle();console.log('\nAPRES',await it());
await g.$eval('input[type=search]',e=>{e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))});
// remplit tout, puis essaie d'aller plus loin
for(let i=0;i<4;i++){await idle();await g.evaluate(()=>document.querySelector('.affix button').click());await S(1200)}await idle();console.log('\n4 AJOUTS',await it());console.log(await top(4));await g.screenshot({path:'o2.png'});
await g.evaluate(()=>document.querySelectorAll('.side .affpick')[0].click());await S(500);await idle();console.log('\nCHOIX',await top(3),await g.evaluate(()=>new Set([...document.querySelectorAll('.kind')].map(e=>e.innerText)).size+' type(s)'));await g.screenshot({path:'o3.png'});
await g.evaluate(()=>document.querySelector('.side .del').click());await S(1500);await idle();console.log('\nRETRAIT',await it());
await g.evaluate(()=>document.querySelector('.undo .primary').click());await S(1500);await idle();console.log('\nREMIS',await it());
await g.setViewport({width:390,height:844});await S(300);console.log('largeur',await g.evaluate(()=>document.documentElement.scrollWidth));await g.screenshot({path:'o4.png',fullPage:false});console.log('erreurs',errs);await b.close()})().catch(e=>{console.error(e.message);process.exit(1)});
