"use strict";
/* même interface « api » que l'application d'origine : core.js et renderer.js restent identiques */
{ const m = window.module_etabli;
  window.api = { init: () => m.demander("init"), onLog: f => m.ecouter("log", f), onState: f => m.ecouter("state", f), onDigit: f => m.ecouter("digit", f), onNotes: f => m.ecouter("notes", f),
    char: (w, d) => m.envoyer("char", w, d), note: (i, n) => m.envoyer("note", i, n), set: (k, v) => m.envoyer("set", k, v), size: (w, h) => m.envoyer("size", w, h), cmd: c => m.envoyer("cmd", c) }; }
