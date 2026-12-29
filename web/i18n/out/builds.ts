import deadeye from '../../builds/deadeye.xml'; import stormweaver from '../../builds/stormweaver.xml'; import titan from '../../builds/titan.xml'; import invoker from '../../builds/invoker.xml'; import lich from '../../builds/lich.xml'; import amazon from '../../builds/amazon.xml'; import gemling from '../../builds/gemling.xml';
export interface Preset { id: string; t: string; c: string; d: string; learn: string; xml: string }
export const PRESETS: Preset[] = [
  { id: 'deadeye', t: s('t1212'), c: s('t1213'), d: s('t1214'), learn: s('t1215'), xml: deadeye },
  { id: 'stormweaver', t: s('t1216'), c: s('t1217'), d: s('t1218'), learn: s('t1219'), xml: stormweaver },
  { id: 'titan', t: s('t1220'), c: s('t1221'), d: s('t1222'), learn: s('t1223'), xml: titan },
  { id: 'invoker', t: s('t1224'), c: s('t1225'), d: s('t1226'), learn: s('t1227'), xml: invoker },
  { id: 'lich', t: s('t1228'), c: s('t1229'), d: s('t1230'), learn: s('t1231'), xml: lich },
  { id: 'amazon', t: s('t1232'), c: s('t1233'), d: s('t1234'), learn: s('t1235'), xml: amazon },
  { id: 'gemling', t: s('t1236'), c: s('t1237'), d: s('t1238'), learn: s('t1239'), xml: gemling },
];
