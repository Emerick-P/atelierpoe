// L'Établi : règles du jeu plus récentes que celles de POE2HTC. Ce fichier est chargé avant le reste du moteur, qui n'est pas modifié.
import { CURRENCY_FLOOR } from '../dboire9/poe2_htc/packages/engine/src/types.ts';
// Greater Orb of Transmutation et Greater Orb of Augmentation : niveau d'affixe minimum 44, et non 55, depuis la 0.5.0.
// Sources : notes officielles de la 0.5.0 (pathofexile.com/forum/view-thread/3932540) et pages poe2db des deux orbes, jeu 1.0.1, lues le 29 décembre 2026.
const F = CURRENCY_FLOOR as any;
F.transmute.greater = F.augment.greater = 44;
