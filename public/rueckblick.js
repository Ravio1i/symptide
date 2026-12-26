// Zählt Einträge für den Rückblick aus. Nur was hier steht, kommt in die App und, wenn eingeschaltet, zur KI.
// Die Zeilen stehen in der Sprache der App, gezählt wird immer mit den gespeicherten Namen.
// art 'woche': die letzten 7 Tage. art 'zyklus': vom letzten Periodenbeginn bis heute, mit Ausblick aus früheren Zyklen.
globalThis.Rueckblick = (() => {
  const Z = globalThis.Zyklus, MIN = 3; // so viele Tage mit Einträgen braucht es, darunter sagt der Rückblick nichts
  const SCHWER = ['Wut', 'Traurig', 'Ängstlich', 'Unruhig', 'Überfordert', 'Antriebslos']; // starke gute Gefühle brauchen keinen Hinweis
  const tage = n => n === 1 ? T`1 Tag` : T`${n} Tagen`, schnitt = l => l.reduce((a, b) => a + b, 0) / l.length;
  // Je Symptom die Tage, an denen es vorkam, und die davon starken
  function symptome(l) {
    const m = new Map();
    for (const e of l) if (e.kind === 'symptom') {
      const x = m.get(e.name) || { name: e.name, side: e.side, tage: new Set(), stark: new Set() };
      x.tage.add(e.tag); if (e.level === 3) x.stark.add(e.tag); m.set(e.name, x);
    }
    return [...m.values()].sort((a, b) => b.tage.size - a.tage.size || b.stark.size - a.stark.size || (a.name < b.name ? -1 : 1));
  }
  return function (log, perioden, heute, art, stimmen) {
    const alle = log.map(e => ({ ...e, tag: Z.tag(e.t) })), zwischen = (a, b) => alle.filter(e => e.tag >= a && e.tag <= b);
    const start = art === 'zyklus' ? Z.starts(perioden).filter(s => s <= heute).at(-1) : Z.plus(heute, -6);
    const l = zwischen(start, heute), aktiv = x => new Set(x.map(e => e.tag)).size, n = Z.abstand(start, heute) + 1;
    const zeilen = [], hier = [], ausblick = [], hinweise = [], s = symptome(l);
    if (aktiv(l) >= MIN) {
      const davor = art === 'woche' ? zwischen(Z.plus(start, -7), Z.plus(start, -1)) : [], vergleich = aktiv(davor) >= MIN, alt = symptome(davor);
      for (const x of s.slice(0, 8)) {
        const v = alt.find(y => y.name === x.name)?.tage.size || 0;
        zeilen.push(T`${nenne(x.name)}: an ${tage(x.tage.size)}` + (x.stark.size ? x.stark.size === x.tage.size ? T`, immer stark` : T`, ${x.stark.size} davon stark` : '') + (vergleich ? ' ' + T`(Woche davor: ${v})` : ''));
      }
      const [a, b] = s.slice(0, 6).flatMap((x, i, r) => r.slice(i + 1, 6).map(y => [x, y])).sort((p, q) => gemeinsam(q) - gemeinsam(p))[0] || [];
      if (a && gemeinsam([a, b]) >= MIN) zeilen.push(T`${nenne(a.name)} und ${nenne(b.name)}: an ${tage(gemeinsam([a, b]))} zusammen`);
      const st = x => x.filter(e => e.kind === 'stimmung').map(e => e.level), jetzt = st(l), frueher = st(davor);
      if (jetzt.length >= MIN) {
        const d = frueher.length >= MIN ? schnitt(jetzt) - schnitt(frueher) : null;
        zeilen.push(T`Stimmung: im Schnitt ${stimmen[Math.round(schnitt(jetzt)) - 1]}` + (d === null ? '' : d > .4 ? T`, besser als in der Woche davor` : d < -.4 ? T`, niedriger als in der Woche davor` : T`, ähnlich wie in der Woche davor`));
      }
      const stuhl = l.filter(e => e.kind === 'stuhl'), typ = {};
      for (const e of stuhl) typ[e.typ] = (typ[e.typ] || 0) + 1;
      const [oft] = Object.entries(typ).sort((x, y) => y[1] - x[1]);
      if (stuhl.length >= MIN) zeilen.push(T`Verdauung: ${stuhl.length}-mal, am häufigsten Typ ${oft[0]}`);
      const med = {}; for (const e of l) if (e.kind === 'med') (med[e.name] ||= new Set()).add(e.tag);
      for (const [name, t] of Object.entries(med)) hier.push(T`${name}: an ${tage(t.size)} genommen`);
      // Feste Hinweise auf ärztlichen Rat, unabhängig von der KI
      const stark = s.filter(x => x.stark.size >= MIN && (x.side === 'k' || SCHWER.includes(x.name))).map(x => nenne(x.name));
      if (stark.length) hinweise.push(T`An mehreren Tagen stark: ${stark.join(', ')}. Wenn das neu ist, bleibt oder dich im Alltag einschränkt, sprich mit einer Ärztin oder einem Arzt.`);
      for (const [k, text] of [[1, T`An mehreren Tagen sehr harter Stuhlgang: Hält das an, lass es ärztlich abklären.`], [7, T`An mehreren Tagen flüssiger Stuhlgang: Hält das an, lass es ärztlich abklären.`]]) if (new Set(stuhl.filter(e => e.typ === k).map(e => e.tag)).size >= MIN) hinweise.push(text);
    }
    const tief = {}; for (const e of zwischen(Z.plus(heute, -13), heute)) if (e.kind === 'stimmung') (tief[e.tag] ||= []).push(e.level);
    if (Object.values(tief).filter(x => schnitt(x) <= 2).length >= 5) hinweise.push(T`Deine Stimmung war zuletzt an vielen Tagen niedrig. Du musst damit nicht allein bleiben: Sprich mit jemandem, dem du vertraust, oder in einer ärztlichen Praxis. Die Telefonseelsorge ist rund um die Uhr kostenlos da: 0800 1110111.`);
    let zyklen = 0;
    if (art === 'zyklus') {
      const wochen = Z.starts(perioden).filter(x => x <= heute).map(x => zwischen(Z.plus(x, -7), Z.plus(x, -1))).filter(w => aktiv(w) >= 2).slice(-6), m = {};
      zyklen = wochen.length;
      if (zyklen >= 2) for (const w of wochen) for (const x of symptome(w)) m[x.name] = (m[x.name] || 0) + 1;
      for (const [name, z] of Object.entries(m).sort((x, y) => y[1] - x[1])) if (z >= 2 && z * 2 >= zyklen && ausblick.length < 5) ausblick.push(T`${nenne(name)}: in ${z} von ${zyklen} Zyklen in der Woche vor der Periode`);
    }
    return { start, n, aktiv: aktiv(l), wenig: aktiv(l) < MIN, zeilen, hier, ausblick, hinweise, zyklen };
  };
  function gemeinsam([a, b]) { return [...a.tage].filter(t => b.tage.has(t)).length; }
})();
