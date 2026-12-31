// Krankheiten, die man selbst einträgt. Die App erkennt keine und schließt nie aus Symptomen darauf.
// Gespeichert in meta/krank: { [id]: { name, dauer, von, bis, schub: { [Beginn]: { bis } }, verlauf: { [Tag oder Zeitpunkt]: 1 bis 3 } } }.
// dauer: bleibt dauerhaft, dann darf von fehlen und bis gibt es nicht, dafür Schübe. Fehlt bis sonst, läuft es noch.
// Steht nicht unter log/, darum kommt nichts davon in den Rückblick, die Zusammenhänge oder zur KI
globalThis.Krank = (() => {
  const Z = globalThis.Zyklus;
  const AKUT = ['Erkältung', 'Grippe', 'Corona', 'Magen-Darm', 'Blasenentzündung', 'Mandelentzündung', 'Nebenhöhlenentzündung', 'Pilzinfektion'];
  const DAUER = ['Migräne', 'Endometriose', 'PCOS', 'Reizdarm', 'Allergie', 'Asthma', 'Neurodermitis', 'Schilddrüse', 'Diabetes', 'Rheuma', 'Depression', 'Angststörung'];
  const liste = m => Object.entries(m || {}).filter(([, x]) => x?.name).map(([id, x]) => ({ ...x, id }));
  const schuebe = x => Object.entries(x.schub || {}).filter(([, s]) => s).map(([von, s]) => ({ von, bis: s.bis || null })).sort((a, b) => a.von < b.von ? -1 : 1);
  // Zeiträume, in denen man wirklich krank war: bei Dauerhaftem nur die Schübe, sonst wäre jeder Tag markiert
  const zeiten = m => liste(m).flatMap(x => (x.dauer ? schuebe(x) : x.von ? [{ von: x.von, bis: x.bis || null }] : []).map(s => ({ id: x.id, name: x.name, schub: !!x.dauer && !x.quelle, ...s })));
  // Tage, an denen etwas beginnt oder endet, für den Zeitstrahl
  const grenzen = m => zeiten(m).flatMap(x => [x.von, x.bis]).filter(Boolean);
  // Ein Ende vor dem Beginn gilt nicht. So etwas entsteht, wenn man zwischen chronisch und vorübergehend wechselt
  const ende = x => !x.dauer && x.bis && !(x.von && x.bis < x.von) ? x.bis : null;
  // Was an einem Tag war, mit der Nummer des Tages. Nach heute behauptet die App nichts
  const am = (m, t, heute) => t > heute ? [] : zeiten(m).filter(s => s.von <= t && t <= (s.bis || heute)).map(s => ({ ...s, tag: Z.abstand(s.von, t) + 1 }));
  const laeuft = (m, heute) => am(m, heute, heute).filter(s => !s.bis);
  // Wie stark es war: verlauf merkt sich 1 leicht, 2 mittel, 3 stark, je Tag (Schlüssel ein Datum) oder ab einem Zeitpunkt. Eine Angabe gilt weiter, bis die nächste kommt
  const angaben = (x, von) => Object.entries(x?.verlauf || {}).filter(([k, v]) => v >= 1 && v <= 3 && Number.isFinite(Date.parse(k))).map(([k, v]) => ({ t: k.length === 10 ? k : Z.tag(k), k, v })).filter(p => p.t >= von).sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.k.length - b.k.length || (a.k < b.k ? -1 : 1));
  // Die Stufen an einem Tag seit dem Beginn von. Was jemand an dem Tag selbst sagt, gilt für den ganzen Tag: Wer morgens „leicht“ tippt, hatte keinen starken Tag, nur weil gestern einer war. Ohne Angabe leer: Die App rät nicht
  const stufen = (x, von, t) => { const l = angaben(x, von), da = l.filter(p => p.t === t); return da.length ? da.map(p => p.v) : l.filter(p => p.t < t).slice(-1).map(p => p.v); };
  // Zum Zeichnen: Ohne Angabe liegt die Welle in der Mitte
  const hoch = (x, von, t) => { const l = stufen(x, von, t); return l.length ? l : [2]; };
  // Das Stärkste, was an einem Tag lief, für die Drift. null, wenn nichts war
  const staerkste = (m, t, heute) => am(m, t, heute).map(s => ({ ...s, v: Math.max(...hoch(m[s.id], s.von, t)) })).sort((a, b) => b.v - a.v)[0] || null;

  // Verlauf aus Unslip, nur wenn die Person das selbst einschaltet (ADR-0031). Berechnet, nie gespeichert.
  // Jede Schmerzangabe gilt, bis die nächste kommt, „Keine Rückenschmerzen“ beendet den Zeitraum. l: die Einträge, nach Zeit sortiert
  function ausUnslip(l) {
    const schub = {}, verlauf = {}; let von = null, zuletzt = null;
    for (const e of l) {
      if (!e.id.startsWith('unslip-')) continue; const t = Z.tag(e.t);
      if (e.kind === 'symptom' && e.name === 'Rückenschmerzen' && e.level >= 1 && e.level <= 3) {
        if (!von) { von = zuletzt && schub[zuletzt].bis === t ? zuletzt : t; schub[von] = { bis: null }; zuletzt = von; } // am selben Tag wieder da: derselbe Zeitraum
        verlauf[new Date(e.t).toISOString()] = e.level;
      } else if (e.kind === 'unslip' && e.name === 'Keine Rückenschmerzen' && von) { schub[von].bis = t; von = null; }
    }
    return { name: 'Bandscheibenvorfall', dauer: true, quelle: 'unslip', schub, verlauf };
  }

  /* ---------- Die Welle dazu ---------- */
  const r = n => Math.round(n * 10) / 10, WEIT = v => 8 + v * 27;
  // Flut am Rand der Timeline: je Tag ein Stück, die Breite ist die Stärke. An den Tagesgrenzen treffen sich die Stücke.
  // Die Kante wogt ein wenig, an den Grenzen nicht, damit sie aneinander passen
  const bild = (f, n) => {
    let d = ''; for (let i = 0; i <= 24; i++) { const y = i * 100 / 24, w = f(y); d += `${i ? 'L' : 'M'}${r(w + Math.min(1, w / 30) * 5 * Math.sin(y / 50 * Math.PI + (n % 2 ? Math.PI : 0)) * Math.sin(y / 100 * Math.PI))} ${r(y)}`; }
    return `<svg class="flut" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="fw" d="${d}L0 100L0 0Z"/><path class="fk" d="${d}"/></svg>`;
  };
  function flut(m, s, t, heute) {
    const x = m[s.id], da = hoch(x, s.von, t), vor = s.von === t ? 0 : WEIT((hoch(x, s.von, Z.plus(t, -1)).at(-1) + da[0]) / 2), nach = s.bis === t ? 0 : t === heute ? WEIT(da.at(-1)) : WEIT((da.at(-1) + hoch(x, s.von, Z.plus(t, 1))[0]) / 2);
    const p = [[0, vor], ...da.map((v, i) => [100 * (i + 1) / (da.length + 1), WEIT(v)]), [100, nach]];
    return bild(y => { const i = Math.max(1, p.findIndex(q => q[0] >= y)), [a, b] = [p[i - 1], p[i]], q = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * q * q * (3 - 2 * q); }, +t.slice(8));
  }
  const flutJetzt = v => bild(() => WEIT(v), 1);
  // Liegende Welle über mehrere Tage, für die Karte und zum Malen. w: Stufen von links nach rechts, b und h: Größe
  function welle(w, b, h) {
    const n = w.length, y = v => h - 4 - (h - 12) * v / 3, a = y(n > 1 ? Math.max(.2, w[0] * .45) : w[0]); let d = `M0 ${r(a)}`, vx = 0, vy = a;
    for (let i = 0; i <= n; i++) { const x = i < n ? b * (i + .5) / n : b, ny = y(w[Math.min(i, n - 1)]), c = (x - vx) / 2; d += `C${r(vx + c)} ${r(vy)} ${r(x - c)} ${r(ny)} ${r(x)} ${r(ny)}`; vx = x; vy = ny; }
    return `<svg viewBox="0 0 ${b} ${h}" preserveAspectRatio="none" aria-hidden="true"><path class="fw" d="${d}V${h}H0Z"/><path class="fk" d="${d}"/></svg>`;
  }
  return { AKUT, DAUER, liste, schuebe, zeiten, grenzen, ende, am, laeuft, stufen, hoch, staerkste, ausUnslip, flut, flutJetzt, welle };
})();
