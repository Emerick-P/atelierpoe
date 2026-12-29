/* Exécuté dans un Web Worker : décompresse PoB, démarre Lua, répond aux commandes. */
(() => {
  const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const step = (step, progress) => postMessage({ type: 'step', step, progress });
  let M;
  async function init(m) {
    const wasm = b64(m.wasm);
    const buf = new Uint8Array(await new Response(new Blob([b64(m.pack)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    step('Installation des données de jeu', 0.35);
    M = await createEngine({ wasmBinary: wasm, print: () => {}, printErr: () => {} });
    const n = new DataView(buf.buffer).getUint32(0, true);
    const index = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + n)));
    let p = 4 + n; const dirs = new Set();
    for (const [name, size] of index) {
      const path = '/pob/' + name, dir = path.slice(0, path.lastIndexOf('/'));
      if (!dirs.has(dir)) { M.FS.mkdirTree(dir); dirs.add(dir); }
      M.FS.writeFile(path, buf.subarray(p, p + size)); p += size;
    }
    M.FS.chdir('/pob');
    step('Démarrage de Path of Building', 0.5);
    M._eng_init();
    const err = M.ccall('eng_dofile', 'string', ['string'], ['start.lua']);
    if (err) throw new Error(err);
    postMessage({ type: 'ready' });
  }
  function run(arg) {
    // les gros textes passent par le tas, pas par la pile
    const enc = new TextEncoder().encode(arg), ptr = M._malloc(enc.length + 1);
    M.HEAPU8.set(enc, ptr); M.HEAPU8[ptr + enc.length] = 0;
    const r = M.ccall('eng_call', 'string', ['string', 'number'], ['api', ptr]);
    M._free(ptr);
    if (r[0] !== '+') throw new Error(r.slice(1).split('\nstack traceback')[0]);
    return JSON.parse(r.slice(1), (k, v) => v === 'inf' ? Infinity : v === '-inf' ? -Infinity : v === 'nan' ? NaN : v);
  }
  onmessage = async ev => {
    const m = ev.data;
    if (m.type === 'init') { try { await init(m); } catch (e) { postMessage({ type: 'fatal', error: String(e && e.message || e) }); } return; }
    try { postMessage({ id: m.id, value: run(m.arg) }); } catch (e) { postMessage({ id: m.id, error: String(e && e.message || e) }); }
  };
})();
