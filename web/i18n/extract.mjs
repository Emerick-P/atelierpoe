import ts from '/tmp/ts5/node_modules/typescript/lib/typescript.js'; import fs from 'fs';
const DIR='src/', FILES=process.argv.slice(2); const cat=[]; let left=[]; const base=new Map(fs.readFileSync('i18n/base.tsv','utf8').split('\n').map(l=>{const i=l.indexOf('\t');return [l.slice(i+1).replace(/\\n/g,'\n'),l.slice(0,i)]})); let nn=0; const EXCL=new Set(['Physical','Lightning','Cold','Fire','Chaos','All','Str','Dex','Int','Req','Resist','Bleed','Ignite','Poison',' strong','Mana','Total']);
const seen=new Map(); const id=(fr)=>{ if(seen.has(fr))return seen.get(fr); const k=base.get(fr)||'u'+(++nn); cat.push([k,fr]); seen.set(fr,k); return k; };
const HTML=new Set(['b','i','code','br','em','small','span','strong']);
const ATTR=new Set(['label','title','aria-label','placeholder']);
const hasText=s=>/[A-Za-zÀ-ÿ]{2,}/.test(s);
const french=s=>!EXCL.has(s)&&(/[À-ÿœ«»’]|\u00a0| /.test(s)&&/[A-Za-zÀ-ÿ]{2,}/.test(s)||/^[A-ZÉÀ][a-zà-ÿ]{2,}$/.test(s));
for(const f of FILES){ let src=fs.readFileSync(DIR+f,'utf8'); const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,f.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 const edits=[]; const T=n=>n.getText(sf);
 const hasJsx=n=>{let r=false;const v=x=>{if(ts.isJsxElement(x)||ts.isJsxSelfClosingElement(x)||ts.isJsxFragment(x))r=true;else ts.forEachChild(x,v)};v(n);return r};
 const jsxText=s=>s.replace(/\s*\n\s*/g,m=>'').replace(/&nbsp;/g,'\u00a0').replace(/&lt;/g,'<').replace(/&amp;/g,'&');
 // segment -> chaîne + args, ou null
 function seg(children){ let out='',args=[]; for(const c of children){ if(ts.isJsxText(c)){out+=jsxText(c.text).replace(/[{}]/g,'')} else if(ts.isJsxExpression(c)){ if(!c.expression)continue; const e=c.expression; if(ts.isStringLiteral(e)||ts.isNoSubstitutionTemplateLiteral(e)){out+=e.text;continue} if(hasJsx(e))return null; out+=`{${args.length}}`; args.push(e);} else if(ts.isJsxElement(c)){ const n=T(c.openingElement.tagName); const r=seg(c.children); if(!r)return null; const inner=r.out.replace(/\{(\d+)\}/g,(_,i)=>`{${+i+args.length}}`); args.push(...r.args); const at=c.openingElement.attributes.properties; if(n==='Ref'){if(!ts.isStringLiteral(at[0].initializer))return null; const to=at[0].initializer.text; out+=`[[${to}|${inner}]]`;} else if(n==='a'&&at.length&&at.every(a=>a.initializer&&ts.isStringLiteral(a.initializer))){out+=`<a ${at.map(T).join(' ')}>${inner}</a>`} else if(HTML.has(n)&&!at.length){out+=`<${n}>${inner}</${n}>`} else return null; } else if(ts.isJsxSelfClosingElement(c)){ if(T(c.tagName)==='br')out+='<br>'; else return null;} else return null;} return {out,args}; }
 function argSrc(e){ return render(e); }
 function render(node){ // texte du nœud avec sous-éditions
   const st=node.getStart(sf), en=node.getEnd(); const sub=[]; const save=edits.splice(0); visit(node); const mine=edits.splice(0); edits.push(...save); let s=src.slice(st,en); mine.sort((a,b)=>b[0]-a[0]); for(const [a,b,t] of mine) s=s.slice(0,a-st)+t+s.slice(b-st); return s; }
 function visit(n){
  if(ts.isImportDeclaration(n)||ts.isTypeNode(n)||ts.isInterfaceDeclaration(n)||ts.isTypeAliasDeclaration(n)||n.kind===ts.SyntaxKind.RegularExpressionLiteral)return;
  if(ts.isJsxElement(n)||ts.isJsxFragment(n)){ const r=seg(n.children); const own=n.children.some(c=>ts.isJsxText(c)&&hasText(jsxText(c.text)))||n.children.some(c=>ts.isJsxElement(c))||n.children.some(c=>ts.isJsxExpression(c)&&c.expression&&ts.isStringLiteral(c.expression)); const tag=ts.isJsxElement(n)?T(n.openingElement.tagName):''; 
    if(r&&own&&hasText(r.out.replace(/\{\d+\}|<[^>]+>|\[\[[^|]+\|/g,''))){ const k=id(r.out.trim()); const a=r.args.length?`, ${r.args.map(argSrc).join(', ')}`:''; 
      if(ts.isJsxFragment(n)) edits.push([n.getStart(sf),n.getEnd(),`<H h={_h('${k}'${a})} />`]);
      else { ts.forEachChild(n.openingElement.attributes,visit); if(/^[a-z]/.test(tag)) edits.push([n.openingElement.getEnd()-1,n.getEnd(),` dangerouslySetInnerHTML={_h('${k}'${a})} />`]); else edits.push([n.openingElement.getEnd(),n.closingElement.getStart(sf),`<H h={_h('${k}'${a})} />`]); }
      return; }
    if(ts.isJsxElement(n)) visit(n.openingElement); 
    // enfants : regroupe les suites de texte simple
    for(const c of n.children){ if(ts.isJsxText(c)){ const t=jsxText(c.text); if(hasText(t)||/[^\s]/.test(t)&&0){ const k=id(t); edits.push([c.getStart(sf),c.getEnd(),`{_s('${k}')}`]); left.push(f+': '+t.trim().slice(0,110)); } } else visit(c); }
    return; }
  if(ts.isJsxAttribute(n)){ const nm=T(n.name); if(nm==='class'||nm==='style'||nm==='href'||nm==='type'||nm==='id'||nm==='d'||nm==='to'||nm==='inputMode'||nm==='role'||nm==='tone'||nm==='viewBox'||nm==='fill'||nm==='stroke'||nm==='key'||nm==='value'&&n.initializer&&ts.isStringLiteral(n.initializer))return; if(n.initializer&&ts.isStringLiteral(n.initializer)){ if(ATTR.has(nm)&&hasText(n.initializer.text)) edits.push([n.initializer.getStart(sf),n.initializer.getEnd(),`{_s('${id(n.initializer.text)}')}`]); return; } if(n.initializer)visit(n.initializer); return; }
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)){ const p=n.parent; if(ts.isPropertyAssignment(p)&&p.name===n)return; if(ts.isElementAccessExpression(p)||ts.isCaseClause(p))return; if(ts.isBinaryExpression(p)&&/^[!=]==?$/.test(T(p.operatorToken)))return; if(ts.isCallExpression(p)&&/^(call|go|test|startsWith|includes|addEventListener|getElementById|querySelector|toLocaleString|split|join|replace|DecompressionStream|matchMedia)$/.test(T(p.expression).split('.').pop())){return} if(french(n.text)&&!/^(var\(|#|M\d|width:|[a-z]+[A-Z])/.test(n.text)) edits.push([n.getStart(sf),n.getEnd(),`_s('${id(n.text)}')`]); return; }
  if(ts.isTemplateExpression(n)){ const tx=n.head.text+n.templateSpans.map(s=>s.literal.text).join(''); if(ts.isJsxExpression(n.parent)&&n.parent.parent&&ts.isJsxAttribute(n.parent.parent)&&/style|class/.test(T(n.parent.parent.name))){return} if(french(tx)&&/[A-Za-zÀ-ÿ]{2,}/.test(tx)){ let o=n.head.text; n.templateSpans.forEach((s,i)=>{o+=`{${i}}`+s.literal.text}); const k=id(o); edits.push([n.getStart(sf),n.getEnd(),`_s('${k}', ${n.templateSpans.map(s=>argSrc(s.expression)).join(', ')})`]); return; } n.templateSpans.forEach(s=>visit(s.expression)); return; }
  ts.forEachChild(n,visit); }
 visit(sf); edits.sort((a,b)=>b[0]-a[0]); let o=src; for(const [a,b,t] of edits)o=o.slice(0,a)+t+o.slice(b); fs.writeFileSync('i18n/out/'+f,o); }
fs.writeFileSync('i18n/cat.tsv',cat.map(([k,v])=>k+'\t'+v.replace(/\n/g,'\\n')).join('\n')); fs.writeFileSync('i18n/left.txt',left.join('\n'));
console.log(cat.length,'textes',cat.reduce((s,c)=>s+c[1].length,0),'caractères ; fragments isolés',left.length);
