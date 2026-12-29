const fs=require('fs'),path=require('path');const c=require('../build/engine.js');
(async()=>{const M=await c({wasmBinary:fs.readFileSync(__dirname+'/../build/engine.wasm'),print:x=>console.log(x),printErr:x=>console.log(x)});const root=__dirname+'/../build/pob';
function add(d,v){M.FS.mkdirTree(v);for(const f of fs.readdirSync(d)){const p=d+'/'+f;if(fs.statSync(p).isDirectory())add(p,v+'/'+f);else M.FS.writeFile(v+'/'+f,fs.readFileSync(p));}}
add(root,'/pob');M.FS.chdir('/pob');M._eng_init();let t=Date.now();console.log(M.ccall('eng_dofile','string',['string'],['t1.lua']));console.log(Date.now()-t,'ms',M.HEAP8.length/1e6)})()
