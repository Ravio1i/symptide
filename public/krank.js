// Krankheiten, die man selbst einträgt. Die App erkennt keine und schließt nie aus Symptomen darauf.
// Gespeichert in meta/krank: { [id]: { name, dauer, von, bis, schub: { [Beginn]: { bis } } } }.
// dauer: bleibt dauerhaft, dann darf von fehlen und bis gibt es nicht, dafür Schübe. Fehlt bis sonst, läuft es noch.
// Steht nicht unter log/, darum kommt nichts davon in den Rückblick, die Zusammenhänge oder zur KI
globalThis.Krank = (() => {
  const Z = globalThis.Zyklus;
  const AKUT = ['Erkältung', 'Grippe', 'Corona', 'Magen-Darm', 'Blasenentzündung', 'Mandelentzündung', 'Nebenhöhlenentzündung', 'Pilzinfektion'];
  const DAUER = ['Migräne', 'Endometriose', 'PCOS', 'Reizdarm', 'Allergie', 'Asthma', 'Neurodermitis', 'Schilddrüse', 'Diabetes', 'Rheuma', 'Depression', 'Angststörung'];
  const liste = m => Object.entries(m || {}).filter(([, x]) => x?.name).map(([id, x]) => ({ ...x, id }));
  const schuebe = x => Object.entries(x.schub || {}).filter(([, s]) => s).map(([von, s]) => ({ von, bis: s.bis || null })).sort((a, b) => a.von < b.von ? -1 : 1);
  // Zeiträume, in denen man wirklich krank war: bei Dauerhaftem nur die Schübe, sonst wäre jeder Tag markiert
  const zeiten = m => liste(m).flatMap(x => (x.dauer ? schuebe(x) : x.von ? [{ von: x.von, bis: x.bis || null }] : []).map(s => ({ id: x.id, name: x.name, schub: !!x.dauer, ...s })));
  // Was an einem Tag war, mit der Nummer des Tages. Nach heute behauptet die App nichts
  const am = (m, t, heute) => t > heute ? [] : zeiten(m).filter(s => s.von <= t && t <= (s.bis || heute)).map(s => ({ ...s, tag: Z.abstand(s.von, t) + 1 }));
  const laeuft = (m, heute) => am(m, heute, heute).filter(s => !s.bis);
  return { AKUT, DAUER, liste, schuebe, zeiten, am, laeuft };
})();
