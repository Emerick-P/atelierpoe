"use strict";
const {CATS,ZONES,ITEMS,OBJ,SIDE,ZN,ZA,newLog,compute,chars,ROUTE,route}=Core;
/* langues : tx = textes de l'app, dire = textes de campagne, nomZ = zones ; core.js reste en français (identifiants). Voir textes.js */
const {tx,dire,nom}=Textes,nomZ=z=>ZN[z]?nom(ZN[z]):"",qui=n=>n&&n.startsWith("Nouveau personnage")?tx("Nouveau personnage","New character")+n.slice(18):n,DP=tx(" : ",": ");
document.documentElement.lang=tx("fr","en");
if(tx(0,1)){for(const e of document.querySelectorAll("[data-en]"))e.textContent=e.dataset.en;for(const e of document.querySelectorAll("[data-en-al]"))e.setAttribute("aria-label",e.dataset.enAl)}
const OV=new URLSearchParams(location.search).has("overlay"),$=id=>document.getElementById(id);
let log=newLog(),data=null,status={},edit=false,who=null,follow=true;
const saved=()=>{const c=data.chars[who];return c?{m:{...c.m},custom:[...c.custom]}:{m:{},custom:[]}};
function persist(s){data.chars[who]=s;api.char(who,s)}
const h=(t,p={},...c)=>{const e=document.createElement(t);for(const k in p)k in e?e[k]=p[k]:e.setAttribute(k,p[k]);e.append(...c.filter(x=>x!=null));return e};
/* numeros de l'overlay : une ligne garde le sien tant qu'on reste dans la zone */
let slots={},slotKey="",numbered=[],fresh={},freshT=null;
const LINGER=5000,isFresh=id=>fresh[id]&&Date.now()-fresh[id]<LINGER;
function assign(key,ids,isDone){
  if(key!==slotKey){slots={};slotKey=key;fresh={}}
  const open=ids.filter(i=>!isDone(i)),live=new Set(ids);
  for(const n in slots){const id=slots[n];if(!live.has(id)||(isDone(id)&&!isFresh(id)&&!data.settings.showDone))delete slots[n]}
  const has=new Set(Object.values(slots));
  for(const id of open){if(has.has(id))continue;let n=1;while(slots[n])n++;if(n>9){n=Object.keys(slots).find(k=>isDone(slots[k])&&!isFresh(slots[k]));if(!n)break}slots[n]=id}
}
const numOf=id=>Object.keys(slots).find(n=>slots[n]===id);
function digit(n){
  const id=slots[n];if(!id||!who)return;
  /* ligne hors de la partie visible : on ne coche pas a l'aveugle */
  const el=[...document.querySelectorAll(".num")].find(e=>e.dataset.n===String(n));
  if(!el||el.getBoundingClientRect().bottom>$("view").getBoundingClientRect().bottom+1)return;
  const s=saved(),was=!!s.m[id];
  if(was){delete s.m[id];delete fresh[id]}else{s.m[id]=true;fresh[id]=Date.now();clearTimeout(freshT);freshT=setTimeout(render,LINGER+50)}
  persist(s);render()}
/* ---------- notes (fenetre principale seulement) ---------- */
let notes={},noteOpen=null,occ={},zoneSel="",zoneSelFor="",composing=false;
const META={};for(const x of ROUTE)META[x.id]={zone:x.zone,objectif:x.gain,detail:x.how};for(const x of[...ITEMS,...OBJ,...SIDE])META[x.id]={zone:x.zone||"",objectif:x.gain,detail:x.how||""};
const boxes={};/* un seul champ par note, conserve entre deux affichages pour ne pas perdre la frappe */
function noteBox(id,meta,ph){
  if(boxes[id])return boxes[id];
  const t=h("textarea",{className:"note",rows:2,maxLength:2000,placeholder:ph,"aria-label":ph,value:notes[id]?.texte||""});
  t.oninput=()=>{const v=t.value;if(v.trim())notes[id]={...meta,texte:v};else delete notes[id];api.note(id,{...meta,nomZone:ZN[meta.zone]||meta.zone,perso:who||"",texte:v})};
  t.oncompositionstart=()=>{composing=true};t.oncompositionend=()=>{composing=false;setTimeout(render)};
  t.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();noteOpen=null;t.blur();render()}};
  t.onblur=()=>setTimeout(()=>{if(document.hasFocus()&&!document.activeElement?.closest?.("textarea.note"))render()},150);
  return boxes[id]=t}
function delNote(id){delete notes[id];delete boxes[id];if(noteOpen?.id===id)noteOpen=null;api.note(id,null);render()}
function row(id,gain,how,auto,del,live){
  const s=saved(),man=s.m[id],done=man??!!auto,cb=h("input",{type:"checkbox",checked:done});
  cb.onchange=()=>{const s=saved();s.m[id]=cb.checked;persist(s);render()};
  const tag=OV&&done?null:man===undefined&&auto?h("span",{className:"tag"+(auto==="prob"?" p":"")},auto==="prob"?tx("Auto, à confirmer","Auto, to confirm"):"Auto"):live?h("span",{className:"tag l"},tx("En cours","In progress")):null;
  const x=del?h("button",{className:"x",type:"button",title:tx("Supprimer","Delete"),"aria-label":tx("Supprimer ","Delete ")+gain,onclick:e=>{e.preventDefault();const s=saved();s.custom=s.custom.filter(c=>c.id!==id);delete s.m[id];persist(s);render()}},"×"):null;
  const num=OV&&!edit?numOf(id):null;
  let nb=null,after=null;
  if(!OV){const k=occ[id]=(occ[id]||0)+1,open=noteOpen&&noteOpen.id===id&&noteOpen.k===k,N=notes[id];
    nb=h("button",{type:"button",className:"nb"+(N?" on":""),title:N?tx("Modifier la note","Edit the note"):tx("Signaler une modif à faire","Report a change to make"),"aria-label":"Note"+DP+gain,"aria-expanded":String(!!open),onclick:e=>{e.preventDefault();noteOpen=open?null:{id,k};render();if(!open)boxes[id]?.focus()}},open?tx("Fermer","Close"):"Note");
    after=open?noteBox(id,{type:"objectif",...(META[id]||{zone:s.custom.find(c=>c.id===id)?.zone||"",objectif:gain,detail:"tâche personnelle"})},tx("Qu'est-ce qu'il faut modifier ?","What should be changed?")):N?h("p",{className:"nt"},N.texte):null}
  return h("li",{className:done?"done":""},h("label",{},num?h("span",{className:"num","data-n":num},(data.settings.digits==="F"?"F":"")+num):cb,h("span",{className:"t"},h("b",{},gain),how?h("small",{},how):null),tag,nb,x),after)}
/* etape a faire dans une autre zone : une direction, pas une case, pour ne pas valider la suite en croyant valider le trajet */
function goRow(x){
  const text=x.type==="R"?"":dire(x.gain),how=[text,OV?"":dire(x.how)].filter(Boolean).join(DP);
  const b=OV?null:h("button",{type:"button",className:"nb",title:tx("Marquer cette étape comme faite","Mark this step as done"),onclick:()=>{const s=saved();s.m[x.id]=true;persist(s);render()}},tx("Déjà fait","Already done"));
  return h("li",{className:"go"},h("div",{},h("span",{className:"arrow","aria-hidden":"true"},"→"),h("span",{className:"t"},h("b",{},Textes.vers(ZN[x.zone]||x.zone)),how?h("small",{},how):null),x.opt?h("span",{className:"tag"},tx("Facultatif","Optional")):null,b))}
/* overlay trop petit : dire combien de lignes a faire sont cachees */
function more(){
  const M=$("more");M.hidden=true;if(edit)return;
  const hid=()=>{const b=$("view").getBoundingClientRect().bottom;return[...document.querySelectorAll("#view li:not(.done)")].filter(l=>l.getBoundingClientRect().bottom>b+1).length};
  if(!hid())return;M.hidden=false;M.textContent="…";const n=hid();M.textContent=n+(n>1?tx(" lignes cachées plus bas"," more lines hidden below"):tx(" ligne cachée plus bas"," more line hidden below"))}
const CAT=(c,t)=>tx(t,{R:"Optional rewards",C:"Optional chests and fights",T:"Conquerors league: troops and missions"}[c]);
function render(){
  if(composing)return;occ={};
  /* a lire avant de reconstruire : deplacer le champ lui fait perdre le focus */
  const fa=document.activeElement,na=fa&&fa.matches("textarea.note")?[fa,fa.selectionStart,fa.selectionEnd,fa.scrollTop]:null;
  const cs=chars(log),V=$("view"),S=OV?data.settings:null,on=k=>!S||S[k];
  if(!cs.length){V.replaceChildren(h("p",{className:"empty"},tx("Aucune partie trouvée dans ce journal. Lance le jeu et entre dans une zone.","No playthrough found in this log. Start the game and enter a zone.")));return}
  if(follow||!cs.includes(who))who=cs[0];
  const sel=$("who");sel.hidden=false;sel.replaceChildren(...cs.map(c=>h("option",{value:c,selected:c===who},qui(c))));
  const st=compute(log,who),s=saved();
  const isDone=i=>s.m[i.id]??!!st.done[i.id],R=route(st,s.m),nowHere=R.now.filter(x=>x.zone===st.zone),mainIds=new Set([...nowHere,...(R.then?[R.then]:[])].map(x=>x.id)),later=i=>R.locked.has(i.id)&&!isDone(i);
  let act=ZA[st.zone];if(!act){act=1;for(const z in st.visited)if(ZA[z]&&st.visited[z]===Math.max(...Object.keys(st.visited).filter(k=>ZA[k]).map(k=>st.visited[k])))act=ZA[z]}
  const custom=s.custom.map(c=>({...c,custom:1,how:c.zone&&c.zone!==st.zone?nomZ(c.zone)||c.zone:""}));
  const all=[...ITEMS,...SIDE.filter(o=>o.cat==="Q"),...custom],TD=i=>i.custom?i.gain:dire(i.gain),line=(i,withZone)=>row(i.id,TD(i),(OV&&withZone&&i.zone?[nomZ(i.zone)]:[withZone&&i.zone?nomZ(i.zone):"",i.custom?i.how:dire(i.how)]).filter(Boolean).join(DP),st.done[i.id],i.custom,i.id in st.live&&!isDone(i));
  const keep=a=>!OV&&on("showDone")?a:a.filter(i=>!isDone(i)||isFresh(i.id)),list=(arr,z)=>h("ul",{},...arr.map(i=>line(i,z))),out=[];
  const inTown=/town/i.test(st.zone||""),under=!inTown&&ZA[st.zone]&&st.zl-st.level>=3;
  out.push(h("div",{className:"zone"},h("h1",{},nomZ(st.zone)||st.zone||tx("Hors zone","No zone")),
    h("div",{className:"sub"},OV?tx("Niv. ","Lvl ")+st.level:[qui(who),nom(st.cls),tx("niveau ","level ")+st.level].filter(Boolean).join(", "),inTown||!ZA[st.zone]?"":OV?" · zone "+st.zl:tx(" · zone niveau "," · zone level ")+st.zl),
    under?h("div",{className:"low"},tx("Tu as "+(st.zl-st.level)+" niveaux de retard sur la zone.","You are "+(st.zl-st.level)+" levels below the zone.")):null));
  const obj0=OBJ.filter(o=>o.zone===st.zone&&!mainIds.has(o.id)),wait=obj0.filter(later),obj=obj0.filter(o=>!later(o)),here=[...obj,...all.filter(i=>i.zone===st.zone&&!mainIds.has(i.id))],side=SIDE.filter(o=>o.zone===st.zone&&o.cat!=="Q");
  /* epreuves d'ascendance : sans ordre ni acte, rappelees des qu'elles sont accessibles et jusqu'a ce qu'elles soient faites */
  const trial=i=>/^asc\d$/.test(i.id),trials=ITEMS.filter(i=>trial(i)&&(!isDone(i)||isFresh(i.id))&&i.act<=act&&i.zone!==st.zone);
  const missed=all.filter(i=>!trial(i)&&(!isDone(i)||isFresh(i.id))&&i.zone!==st.zone&&i.zone&&st.visited[i.zone]);
  if(OV&&data.settings.digits!=="off"){const byId={};for(const x of[...all,...OBJ,...SIDE])byId[x.id]=x;
    const ids=[...nowHere,...(inTown?[]:keep(here)),...CATS.flatMap(([c,,k])=>on(k)?side.filter(o=>o.cat===c):[])].map(x=>x.id);
    assign(who+"|"+st.zone,ids,id=>byId[id]?!!isDone(byId[id]):!!s.m[id])}else slots={};
  if(R.now.length){out.push(h("h2",{className:"main"},tx("Objectif principal","Main objective")));
    out.push(h("ul",{className:"main"},...R.now.map(x=>x.zone===st.zone?row(x.id,dire(x.gain),OV?"":dire(x.how),st.done[x.id],false,x.id in st.live):goRow(x)),R.then?h("li",{className:"go"},h("div",{},h("span",{className:"arrow","aria-hidden":"true"},"→"),h("span",{className:"t"},h("b",{},dire(R.then.gain)),!OV&&R.then.how?h("small",{},dire(R.then.how)):null))):null))
    if(R.next.length)out.push(h("p",{className:"any"},tx("Puis : ","Then: ")+R.next.map(x=>(nomZ(x.zone)||x.zone)+(x.opt?tx(" (facultatif)"," (optional)"):"")).join(", ")))}
  if(!inTown&&(!OV||keep(here).length)){out.push(h("h2",{},tx("Dans cette zone","In this zone")));out.push(keep(here).length?list(keep(here)):h("p",{className:"empty"},wait.length?tx("Rien de plus à faire ici pour l'instant.","Nothing more to do here for now."):here.length?tx("Tout est fait ici.","Everything is done here."):mainIds.size?tx("Rien d'autre à suivre ici.","Nothing else to track here."):side.length?tx("Aucun objectif principal ici.","No main objective here."):tx("Rien à suivre ici.","Nothing to track here.")));
    if(!OV&&wait.length)out.push(h("h2",{},tx("Plus tard dans cette zone","Later in this zone")),h("ul",{className:"wait"},...wait.map(o=>line(o))));
  }
  for(const[c,t,k]of CATS){const l=keep(side.filter(o=>o.cat===c));if(on(k)&&l.length)out.push(h("h2",{},CAT(c,t)),list(l))}
  /* note de zone : zone actuelle par defaut, ou une zone deja visitee */
  if(zoneSelFor!==st.zone){zoneSelFor=st.zone;zoneSel=st.zone}
  if(!OV&&st.zone){const seen=Object.keys(st.visited).filter(z=>ZN[z]&&z!==st.zone).sort((a,b)=>st.visited[b]-st.visited[a]);
    const zs=h("select",{"aria-label":tx("Zone de la note","Zone of the note")},...[st.zone,...seen].map(z=>h("option",{value:z,selected:z===zoneSel},(nomZ(z)||z)+(z===st.zone?tx(" (zone actuelle)"," (current zone)"):"")+(notes["zone:"+z]?tx(" · notée"," · has a note"):""))));
    zs.onchange=()=>{zoneSel=zs.value;render();boxes["zone:"+zoneSel]?.focus()};
    out.push(h("h2",{},tx("Note sur la zone","Note about the zone")),h("div",{className:"zn"},zs,noteBox("zone:"+zoneSel,{type:"zone",zone:zoneSel,objectif:"",detail:""},tx("Objectif manquant, erreur, mauvais emplacement…","Missing objective, mistake, wrong location…"))))}
  if(!OV&&missed.length)out.push(h("h2",{},tx("À vérifier dans les zones déjà visitées","To check in zones already visited")),list(missed,true));
  const next=all.filter(i=>!trial(i)&&!isDone(i)&&i.act===act&&i.zone!==st.zone&&!(i.zone&&st.visited[i.zone]));
  if(on("showNext")&&next.length){
    const byZone=new Map();for(const i of next){const k=i.zone||i.id;byZone.set(k,[...(byZone.get(k)||[]),i])}
    const cell=g=>[h("b",{},nomZ(g[0].zone)||TD(g[0])),ZN[g[0].zone]?h("small",{},g.map(TD).join(", ")):null].filter(Boolean);
    out.push(h("h2",{},tx("Encore à venir dans l'acte ","Still to come in act ")+act),OV&&!edit?h("ul",{className:"next"},...[...byZone.values()].map(g=>h("li",{},h("span",{className:"t"},...cell(g))))):list(next,true))}
  if(on("showNext")&&trials.length)out.push(...(OV&&!edit?[h("p",{className:"any"},tx("Quand tu veux : ","Whenever you like: ")+trials.map(i=>nomZ(i.zone)).join(", "))]:[h("h2",{},tx("Épreuves, quand tu veux","Trials, whenever you like")),list(trials,true)]));
  if(OV&&on("showDone")){const fin=[...(inTown?[]:here),...CATS.flatMap(([c,,k])=>on(k)?side.filter(o=>o.cat===c):[])].filter(i=>isDone(i)&&!isFresh(i.id));if(fin.length)out.push(h("h2",{},tx("Déjà fait","Already done")),list(fin))}
  if(OV){V.replaceChildren(...out);more();return}
  const left=OBJ.filter(o=>ZA[o.zone]===act&&o.zone!==st.zone&&st.visited[o.zone]&&!isDone(o)&&!later(o));
  if(left.length)out.push(h("h2",{className:""},tx("Objectifs laissés en route dans l'acte ","Objectives left behind in act ")+act),h("ul",{className:""},...left.map(o=>line({...o,how:""},true))));
  const opt=SIDE.filter(o=>o.cat!=="Q"&&ZA[o.zone]===act&&o.zone!==st.zone&&st.visited[o.zone]&&!isDone(o));
  if(opt.length){const d=h("details",{open:!!V.querySelector('details[data-a=opt][open]')},h("summary",{},tx("Facultatif laissé de côté dans l'acte ","Optional, skipped in act ")+act+DP+opt.length),...CATS.flatMap(([c,t])=>{const l=opt.filter(o=>o.cat===c);return l.length?[h("h2",{},CAT(c,t)),list(l,true)]:[]}));d.dataset.a="opt";out.push(d)}
  const inp=h("input",{type:"text",placeholder:tx("Ajouter une tâche dans cette zone","Add a task in this zone"),"aria-label":tx("Nouvelle tâche","New task"),maxLength:120});
  const f=h("form",{},inp,h("button",{},tx("Ajouter","Add")));f.onsubmit=e=>{e.preventDefault();const t=inp.value.trim();if(!t)return;const s=saved();s.custom.push({id:"c"+Date.now(),zone:st.zone,act,gain:t});persist(s);render()};out.push(f);
  const nl=Object.entries(notes);
  if(nl.length){const d=h("details",{open:!!V.querySelector('details[data-a=notes][open]')},h("summary",{},tx("Mes notes : ","My notes: ")+nl.length),h("ul",{},...nl.map(([id,n])=>h("li",{className:"nl"},h("div",{},h("b",{},[nomZ(n.zone)||n.nomZone||n.zone,META[id]?dire(n.objectif):n.objectif].filter(Boolean).join(DP)||id),h("p",{className:"nt"},n.texte)),h("button",{type:"button",className:"x",title:tx("Supprimer la note","Delete the note"),"aria-label":tx("Supprimer la note","Delete the note"),onclick:()=>delNote(id)},"×")))));d.dataset.a="notes";out.push(d)}
  const steps=R.all.filter(x=>x.act===act);
  if(steps.length){const d=h("details",{open:!!V.querySelector('details[data-a=main][open]')},h("summary",{},tx("Quête principale de l'acte ","Main quest of act ")+act+DP+steps.filter(x=>x.done).length+"/"+steps.length),h("ul",{},...steps.map(x=>row(x.id,dire(x.gain),[x.type==="R"?"":nomZ(x.zone),dire(x.how)].filter(Boolean).join(DP),x.done?"auto":null))));d.dataset.a="main";out.push(d)}
  const tot=ITEMS.filter(isDone).length;out.push(h("h2",{className:""},tx("Toute la campagne : "+tot+" bonus sur "+ITEMS.length,"Whole campaign: "+tot+" of "+ITEMS.length+" bonuses")));
  const opened=new Set([...V.querySelectorAll("details[open]")].map(d=>d.dataset.a));
  for(const a in ZONES){const its=ITEMS.filter(i=>i.act==a),z=h("div",{className:"zones"});
    ZONES[a].forEach(([id,n],k)=>z.append(k?" · ":"",h("span",{className:id===st.zone?"c":st.visited[id]?"v":""},nom(n))));
    const d=h("details",{open:opened.has(a)},h("summary",{},tx("Acte ","Act ")+a+DP+its.filter(isDone).length+"/"+its.length),z,list(its,true));d.dataset.a=a;out.push(d)}
  for(const id in boxes)if(!out.some(e=>e.contains(boxes[id])))delete boxes[id];
  const ae=document.activeElement,typing=ae&&V.contains(ae)&&ae.type==="text"?ae.value:null;
  V.replaceChildren(...out);if(typing!==null){inp.value=typing;inp.focus()}
  if(na&&na[0].isConnected){na[0].focus({preventScroll:true});na[0].setSelectionRange(na[1],na[2]);na[0].scrollTop=na[3]}
}

/* ---------- reglages ---------- */
const pk=x=>Array.isArray(x)?tx(...x):x||"";
const human=k=>k.replace("Control","Ctrl").replace(/\+/g," + ");
let rec=null;
function chrome(){
  const s=data.settings,E=document.documentElement;
  E.classList.toggle("ov",OV);E.classList.toggle("edit",OV&&edit);document.body.classList.toggle("pip",OV);
  const msg=[pk(status.log),OV?"":pk(status.notes)].filter(Boolean).join(" ");$("status").textContent=msg;$("status").hidden=!msg;
  if(OV){E.style.setProperty("--op",s.opacity/100);E.style.setProperty("--zoom",s.scale/100);return}
  $("ovBtn").textContent=s.overlay?tx("Masquer l'overlay","Hide the overlay"):tx("Afficher l'overlay","Show the overlay");
  $("editBtn").textContent=edit?tx("Verrouiller l'overlay","Lock the overlay"):tx("Déplacer et cocher dans l'overlay","Move and tick in the overlay");
  $("ovMsg").textContent={wait:tx("L'overlay apparaîtra dès que PoE2 sera au premier plan.","The overlay will appear as soon as PoE2 is in the foreground."),on:tx("Overlay affiché. "+human(s.keyToggle)+" pour le masquer, "+human(s.keyEdit)+" pour cocher dedans.","Overlay shown. "+human(s.keyToggle)+" to hide it, "+human(s.keyEdit)+" to tick lines in it."),edit:tx("Overlay déverrouillé : déplace-le, redimensionne-le ou coche des lignes, puis verrouille-le.","Overlay unlocked: move it, resize it or tick lines, then lock it."),off:""}[status.overlay]||"";
  for(const k of ["opacity","scale"]){$(k).value=s[k];$(k).nextElementSibling.textContent=s[k]+tx(" %","%")}
  for(const k of ["autoHide","showDone","showSide","showLoot","showTroops","showNext"])$(k).checked=s[k];
  for(const k of ["keyToggle","keyEdit"])if(rec!==k){$(k).textContent=human(s[k]);$(k).classList.remove("rec")}
  $("digits").value=s.digits;$("keyMsg").textContent=pk(status.keys);$("logPath").textContent=s.logPath||tx("Non trouvé","Not found");
  const F=self.SUIVI_FR||{},sans=Textes.termes(Core).filter(t=>!F[t]).length;$("sansFr").hidden=Textes.jeu!=="fr"||!sans;$("sansFr").textContent=tx(sans+" noms de lieux, de personnages ou d'objets restent en anglais : leur nom français officiel n'a pas été trouvé.",sans+" place, character or item names stay in English: their official French name was not found.");
}
if(!OV){
  $("ovBtn").onclick=()=>api.set("overlay",!data.settings.overlay);$("editBtn").onclick=()=>api.set("edit",!edit);
  $("setBtn").onclick=()=>{const o=$("settings").hidden;$("settings").hidden=!o;$("setBtn").setAttribute("aria-expanded",o)};
  for(const k of ["opacity","scale"])$(k).oninput=e=>api.set(k,e.target.value);
  for(const k of ["autoHide","showDone","showSide","showLoot","showTroops","showNext"])$(k).onchange=e=>api.set(k,e.target.checked);
  $("digits").onchange=e=>api.set("digits",e.target.value);
  for(const c of ["pickLog","resetPos","dataDir","quit"])$(c).onclick=()=>api.cmd(c);
  for(const k of ["keyToggle","keyEdit"]){const b=$(k);
    b.onclick=()=>{rec=k;b.textContent=tx("Appuie sur les touches…","Press the keys…");b.classList.add("rec");api.cmd("keysOff")};
    b.onblur=()=>{if(rec===k){rec=null;api.cmd("keysOn");chrome()}};
    b.onkeydown=e=>{if(rec!==k)return;e.preventDefault();if(e.key==="Escape"){b.blur();return}
      const m=e.code.match(/^(?:Key([A-Z])|Digit([0-9])|(F[0-9]{1,2}))$/);if(!m)return;
      const mod=[e.ctrlKey&&"Control",e.altKey&&"Alt",e.shiftKey&&"Shift"].filter(Boolean);
      if(!m[3]&&!(e.ctrlKey||e.altKey)){b.textContent=tx("Ajoute Ctrl ou Alt","Add Ctrl or Alt");return}
      const other=data.settings[k==="keyToggle"?"keyEdit":"keyToggle"],acc=[...mod,m[1]||m[2]||m[3]].join("+");
      if(acc===other){b.textContent=tx("Déjà utilisé par l'autre raccourci","Already used by the other shortcut");return}
      rec=null;api.set(k,acc);b.blur()}}
  $("who").onchange=e=>{who=e.target.value;follow=who===chars(log)[0];render()};
}
$("grip").onpointerdown=e=>{e.preventDefault();$("grip").setPointerCapture(e.pointerId);const x=e.screenX,y=e.screenY,w=innerWidth,h=innerHeight;
  $("grip").onpointermove=m=>api.size(w+m.screenX-x,h+m.screenY-y);$("grip").onpointerup=()=>{$("grip").onpointermove=null}};
$("lock").onclick=()=>api.set("edit",false);
const apply=x=>{data=x.data;status=x.status;edit=x.edit;chrome();render()};if(OV)addEventListener("resize",()=>{if(data)more()});
api.onLog(x=>{log=x;if(data)render()});api.onState(apply);api.onNotes(x=>{notes=x;for(const id in boxes)if(boxes[id]!==document.activeElement)boxes[id].value=notes[id]?.texte||"";if(data)render()});if(OV)api.onDigit(digit);
api.init().then(x=>{if(!x)return;log=x.log;notes=x.notes;apply(x)});
