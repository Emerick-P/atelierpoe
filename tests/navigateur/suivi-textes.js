/* Suivi : chaque texte de campagne a une version anglaise, et ses deux versions citent les mêmes termes du jeu. Sans navigateur : node suivi-textes.js */
const D=(process.env.SUIVI||__dirname+'/../../bureau/modules/suivi')+'/',C=require(D+'core.js'),T=require(D+'textes.js');let ko=0;
const t=s=>[...new Set([...s.matchAll(/\{([^}]+)\}/g)].map(m=>m[1]))].sort().join('|');
for(const s of T.textes(C)){const m=T.modeles(s);if(m.inconnu||t(m.fr)!==t(m.en)||/ : | et | puis |[éèà]/.test(m.en)){ko++;console.log('A REVOIR',JSON.stringify([s,m]))}}
console.log(T.textes(C).length,'textes,',T.termes(C).length,'termes du jeu, anomalies',ko);process.exit(ko?1:0);
