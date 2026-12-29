"use strict";
/* Pont entre les pages et le socle. Une page de module ne voit que son propre service. */
const { contextBridge, ipcRenderer } = require("electron");
if (location.protocol === "etabli:") {
  const on = ch => fn => { const f = (_, ...x) => fn(...x); ipcRenderer.on(ch, f); return () => ipcRenderer.removeListener(ch, f); };
  if (location.host === "base") contextBridge.exposeInMainWorld("etabli", {
    etat: () => ipcRenderer.sendSync("etat"), surEtat: on("etat"), surAller: on("aller"), surMaj: on("maj"),
    activer: (id, oui) => ipcRenderer.invoke("activer", id, oui), memoire: () => ipcRenderer.invoke("memoire"),
    donnees: () => ipcRenderer.send("donnees"), langues: l => ipcRenderer.send("langues", { app: l.app, jeu: l.jeu }), relancer: () => ipcRenderer.send("relancer"),
    majChercher: () => ipcRenderer.send("maj-chercher"), majInstaller: () => ipcRenderer.send("maj-installer"), majAuto: oui => ipcRenderer.send("maj-auto", oui)
  });
  else contextBridge.exposeInMainWorld("module_etabli", {
    demander: (ch, ...a) => ipcRenderer.invoke("mod", ch, a), envoyer: (ch, ...a) => ipcRenderer.send("mod", ch, a),
    ecouter: (ch, fn) => { ipcRenderer.on("mod", (_, c, x) => { if (c === ch) fn(x); }); }
  });
}
