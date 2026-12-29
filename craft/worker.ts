import { indexPatch, indexPrices, plan } from './guide.ts';
const g: any = self;
let data: any = null;
g.CRAFT_CALCUL = (msg: any, tell: any) => {
  if (msg.donnees) data = indexPatch(msg.donnees.mods, msg.donnees.bases);
  if (!msg.cfg) return null;
  const P = indexPrices(msg.sheet);
  return plan(data, P, msg.cfg, tell);
};
if (typeof g.document === 'undefined') g.onmessage = (e: any) => {
  let r: any;
  try {
    let t = 0;
    r = g.CRAFT_CALCUL(e.data, (f: any) => { if (Date.now() - t > 150) { t = Date.now(); g.postMessage({ f }); } });
  } catch (x: any) { r = { error: String(x?.message ?? x) }; }
  if (r) g.postMessage({ r });
};
