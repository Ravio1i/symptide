// Suche in den eigenen Einträgen: versteht „ibu“, „Kopfschmerzen im November“, „ibuprofen gestern“ und „Pizza und Blähbauch“.
// Läuft nur auf dem Gerät, ohne KI. Verglichen wird mit dem gespeicherten deutschen Namen und mit dem angezeigten
globalThis.Suche = (() => {
  const Z = globalThis.Zyklus, klein = s => String(s ?? '').toLowerCase().trim();
  const MONATE = { de: 'januar februar märz april mai juni juli august september oktober november dezember'.split(' '), en: 'january february march april may june july august september october november december'.split(' ') };
  const FUELL = {
    de: new Set('wann wie oft was war waren habe hab hatte hatten ich mir mich das die der den dem ein eine einen letzte letzten letztes mal zuletzt genommen eingenommen eingetragen gehabt gegessen gemacht im in am an mein meine und mit'.split(' ')),
    en: new Set('when how often what was were did do have had has i me my the a an last time times take took taken eat ate eaten log logged in on at and with'.split(' ')),
  };
  // Andere Wörter für dasselbe. Gelten nur, wenn es unter dem getippten Wort nichts gibt
  const GLEICH = { kopfweh: 'kopfschmerzen', regelschmerzen: 'krämpfe', regel: 'periode', menstruation: 'periode', headaches: 'headache', cramp: 'cramps', periods: 'period' };
  const worte = s => klein(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  // Wie viele Buchstaben sich unterscheiden
  function abstand(a, b) {
    let v = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] !== b[j - 1])); v = n; }
    return v[b.length];
  }
  // Zeitangabe in der Frage: { rest, von, bis, wie }. wie ist 'gestern', 'woche-1' und so weiter oder 'monat'.
  // heisst sagt, ob die Wörter zusammen ein eingetragener Name sind: „nov“ ist dann Novalgin und „Mai Tai“ kein Mai, „im Nov“ bleibt der Monat
  function zeitraum(frage, heute, sprache = 'de', heisst = () => false) {
    const montag = Z.plus(heute, -((Z.datum(heute).getDay() + 6) % 7)), tag = n => [Z.plus(heute, n), Z.plus(heute, n)];
    const q = ` ${klein(frage).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
    const FEST = sprache === 'en'
      ? [['vorgestern', / (the )?day before yesterday /, tag(-2)], ['gestern', / yesterday /, tag(-1)], ['heute', / today /, tag(0)], ['woche-1', / last week /, [Z.plus(montag, -7), Z.plus(montag, -1)]], ['woche', / this week /, [montag, heute]]]
      : [['vorgestern', / vorgestern /, tag(-2)], ['gestern', / gestern /, tag(-1)], ['heute', / heute /, tag(0)], ['woche-1', / (letzte|vorige)[rn]? woche /, [Z.plus(montag, -7), Z.plus(montag, -1)]], ['woche', / diese[rn]? woche /, [montag, heute]]];
    for (const [wie, re, [von, bis]] of FEST) if (re.test(q)) return { rest: q.replace(re, ' ').trim(), von, bis, wie };
    for (const w of q.trim().split(' ')) {
      const i = w.length < 3 ? -1 : MONATE[sprache].findIndex(m => m.startsWith(w === 'sept' ? 'sep' : w)); if (i < 0) continue;
      // Ohne Jahr ist der letzte solche Monat gemeint, mit Jahr genau dieser
      const jetzt = Z.datum(heute), genannt = q.match(/ (20\d\d) /), jahr = genannt ? +genannt[1] : jetzt.getFullYear() - (i > jetzt.getMonth() ? 1 : 0);
      if (!genannt && !new RegExp(` (im|in) ${w} `).test(q) && heisst(worte(q).filter(x => !FUELL[sprache].has(x)))) continue;
      let rest = q.replace(` ${w} `, ' '); if (genannt) rest = rest.replace(` ${genannt[1]} `, ' ');
      return { rest: rest.trim(), von: Z.tag(new Date(jahr, i, 1, 12)), bis: Z.tag(new Date(jahr, i + 1, 0, 12)), wie: 'monat' };
    }
    return { rest: q.trim(), von: '', bis: '', wie: '' };
  }
  // Einmal je Stand der Einträge: jeder Eintrag mit seinen Wörtern. text und dinge kommen aus app.js, dort stehen die angezeigten Namen
  const vorrat = (alle, { text, dinge }) => {
    const l = alle.map(e => ({ e, tag: Z.tag(e.t), w: worte(text(e)), d: dinge(e).map(d => ({ ...d, w: worte(d.roh + ' ' + d.name + ' ' + (d.auch || '')) })) }));
    return { l, namen: new Set(l.flatMap(x => x.d.flatMap(d => d.w))) };
  };
  // Ergebnis: null ohne Frage, sonst { teile, von, bis, wie } und dazu
  //   treffer: die Einträge, namen: [{ k, name }] worum es geht (k 'notiz' heißt: steht nur in Notizen), sonst: der letzte Treffer außerhalb des Zeitraums
  //   oder tage: Tage, an denen alles Gesuchte vorkam, mit den Einträgen dazu, das Neueste zuerst
  function finde(frage, v, heute, sprache = 'de') {
    const { rest, von, bis, wie } = zeitraum(frage, heute, sprache, w => v.l.some(x => x.d.some(d => new Set(d.w).size >= w.length && w.every(t => d.w.some(n => n.startsWith(t)))))), glieder = worte(rest).join(' ').split(/ (?:und|and) /).map(g => worte(g).filter(w => !FUELL[sprache].has(w))).filter(g => g.length), teile = glieder.flat(); if (!teile.length && !wie) return null;
    const hat = (x, t) => x.w.some(w => w.startsWith(t));
    teile.forEach((t, i) => {
      if (v.l.some(x => hat(x, t))) return;
      if (GLEICH[t] && v.l.some(x => hat(x, GLEICH[t]))) { teile[i] = GLEICH[t]; return; }
      // Verschrieben? Dann zählt das ähnlichste Wort, das es hier gibt
      if (t.length < 5) return;
      let best = null, am = t.length > 7 ? 3 : 2; for (const n of v.namen) if (Math.abs(n.length - t.length) < am) { const d = abstand(t, n); if (d < am) { am = d; best = n; } }
      if (best) teile[i] = best;
    });
    const l = von ? v.l.filter(x => x.tag >= von && x.tag <= bis) : v.l, treffer = l.filter(x => teile.every(t => hat(x, t))), kopf = { teile, von, bis, wie };
    // „Pizza und Blähbauch“ meint den Tag, auch wenn beides einmal in einer Notiz steht. Ein Name, in dem selbst „und“ vorkommt, bleibt ein Name
    const beides = glieder.length > 1 && !v.l.some(x => x.d.some(d => teile.every(t => d.w.some(w => w.startsWith(t)))));
    let i = 0; const gruppen = beides ? glieder.map(g => teile.slice(i, i += g.length)) : teile.map(t => [t]), alle = (w, g) => g.every(t => w.some(x => x.startsWith(t)));
    if (gruppen.length > 1 && (beides || !treffer.length)) {
      const je = gruppen.map(g => new Set(l.filter(x => alle(x.w, g)).map(x => x.tag))), tage = [...je[0]].filter(d => je.every(s => s.has(d))).sort().reverse(), da = new Set(tage);
      if (tage.length || !wie && je.every(s => s.size)) return { ...kopf, tage, treffer: l.filter(x => da.has(x.tag) && gruppen.some(g => alle(x.w, g))).map(x => x.e).reverse(), namen: gruppen.map(g => l.flatMap(x => x.d).find(d => alle(d.w, g))?.name || l.find(x => x.d.length && alle(x.w, g))?.d[0].name || g.join(' ')) };
    }
    const sonst = !treffer.length && wie ? v.l.findLast(x => teile.every(t => hat(x, t))) : null, namen = new Map();
    const merke = (x, k, name) => { const n = namen.get(k) || { k, name, zahl: 0, ids: new Set() }; n.zahl++; n.ids.add(x.e.id); namen.set(k, n); };
    for (const x of treffer.length ? treffer : sonst ? [sonst] : []) {
      const t = teile.find(t => x.d.some(d => alle(d.w, [t]))), d = x.d.filter(d => !teile.length || t && alle(d.w, [t])); // „400 Ibuprofen“ heißt auch Ibuprofen
      if (d.length) d.forEach(d => merke(x, klein(d.roh), d.name)); else merke(x, 'notiz', '');
    }
    return { ...kopf, treffer: treffer.map(x => x.e).reverse(), namen: [...namen.values()].sort((a, b) => b.zahl - a.zahl), sonst: sonst?.e || null };
  }
  // Von einem Eintrag aus: alle mit genau diesem Namen. Er wird nicht als Frage gelesen, „Pasta von gestern“ meint keinen Tag
  function genau({ key, name }, v) {
    const l = v.l.filter(x => x.d.some(d => klein(d.roh) === key)).map(x => x.e).reverse();
    return { teile: [name], von: '', bis: '', wie: '', treffer: l, namen: [{ k: key, name, zahl: l.length, ids: new Set(l.map(e => e.id)) }], sonst: null };
  }
  // Ein halbes Jahr als Welle: je Woche, an wie vielen Tagen es vorkam, weich gezeichnet, von 0 bis 1. letzte: die Woche des jüngsten Treffers
  function welle(tage, heute, wochen = 26) {
    const je = Array(wochen).fill(0); for (const t of new Set(tage)) { const w = wochen - 1 - Math.floor(Z.abstand(t, heute) / 7); if (w >= 0 && w < wochen) je[w]++; }
    const weich = je.map((n, i) => ((je[i - 1] ?? n) + 2 * n + (je[i + 1] ?? n)) / 4), hoch = Math.max(2.4, ...weich); // wenige Treffer bleiben eine flache Welle
    return { werte: weich.map(n => n / hoch), letzte: je.findLastIndex(n => n > 0) };
  }
  return { finde, genau, vorrat, zeitraum, abstand, welle, MONATE };
})();
