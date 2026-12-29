import deadeye from '../../builds/deadeye.xml'; import stormweaver from '../../builds/stormweaver.xml'; import titan from '../../builds/titan.xml'; import invoker from '../../builds/invoker.xml'; import lich from '../../builds/lich.xml'; import amazon from '../../builds/amazon.xml'; import gemling from '../../builds/gemling.xml';
import { L } from './i18n'; import { gname } from './game';
export interface Preset { id: string; t: string; c: string; learn: string; xml: string }
const C = (a: string, b: string, c: string) => `${gname(a)}, ${gname(b)}. ${gname(c)}`;
export const PRESETS: Preset[] = [
  { id: 'deadeye', t: L("Archère foudre", "Lightning archer"), get c() { return C("Ranger", "Deadeye", "Lightning Arrow"); }, learn: L("Conversion, {acc} à distance, {pen} gaspillée", "Conversion, {acc} at range, wasted {pen}"), xml: deadeye },
  { id: 'stormweaver', t: L("Mage de foudre", "Lightning mage"), get c() { return C("Sorceress", "Stormweaver", "Spark"); }, learn: L("Niveau de gemme, vitesse, grand écart min-max", "Gem level, speed, wide min-max gap"), xml: stormweaver },
  { id: 'titan', t: L("Guerrier au marteau", "Hammer warrior"), get c() { return C("Warrior", "Titan", "Boneshatter"); }, learn: L("{Armour}, {bleed}, puissance de l'arme", "{Armour}, {bleed}, weapon power"), xml: titan },
  { id: 'invoker', t: L("Moine de glace", "Ice monk"), get c() { return C("Monk", "Invoker", "Ice Strike"); }, learn: L("Vitesse, défenses hybrides", "Speed, hybrid defences"), xml: invoker },
  { id: 'lich', t: L("Liche du chaos", "Chaos lich"), get c() { return C("Witch", "Lich", "Essence Drain"); }, learn: L("{Chaosd}, poison, produit des « {more} »", "{Chaosd}, poison, product of {more}"), xml: lich },
  { id: 'amazon', t: L("Lancière sanglante", "Bleeding spearwoman"), get c() { return C("Huntress", "Amazon", "Rake"); }, learn: L("{Ailments}, dégâts par utilisation", "{Ailments}, damage per use"), xml: amazon },
  { id: 'gemling', t: L("Arbalétrier", "Crossbowman"), get c() { return C("Mercenary", "Gemling Legionnaire", "Explosive Shot"); }, learn: L("Rechargement, {armour} appliquée aux éléments", "Reloading, {armour} applied to elements"), xml: gemling },
];
