// Tagebuch: Der erzählte Text bleibt ganz, erkannte Stellen darin zeigen auf ihre Einträge (ADR-0029). Gespeichert ist es als Notiz
// { kind: 'notiz', note, marken: [{ von, bis, id }] }. Hier steht nur, was mit Text und Stellen rechnet, die Oberfläche ist in app.js.
// Zeigt eine Marke auf einen gelöschten Eintrag, wird sie nicht gezeichnet. So kommt sie mit „Rückgängig“ von selbst wieder
globalThis.Tagebuch = (() => {
  const ist = e => e?.kind === 'notiz' && Array.isArray(e.marken);
  // Zerlegt den Text in Stücke: { text, von, ids }. ids sind die Einträge der Stelle, ohne sie ist es gewöhnlicher Text.
  // Meinen zwei Marken überlappende Stellen, wird daraus eine mit beiden Einträgen
  function stuecke(text, marken) {
    const l = [], da = marken.filter(m => m.von >= 0 && m.bis > m.von && m.bis <= text.length).sort((a, b) => a.von - b.von || a.bis - b.bis), zusammen = [];
    for (const m of da) { const x = zusammen.at(-1); if (x && m.von < x.bis) { x.bis = Math.max(x.bis, m.bis); x.ids.push(m.id); } else zusammen.push({ von: m.von, bis: m.bis, ids: [m.id] }); }
    let p = 0; const normal = bis => { if (bis > p) l.push({ text: text.slice(p, bis), von: p }); };
    for (const m of zusammen) { normal(m.von); l.push({ text: text.slice(m.von, m.bis), von: m.von, ids: m.ids }); p = m.bis; }
    normal(text.length); return l;
  }
  // Text geändert: Stellen davor bleiben, Stellen dahinter wandern mit, berührte verlieren ihre Stelle. l: Zeilen mit stelle [von, bis].
  // Gibt { da, weg, von, bis }, von und bis sind der geänderte Teil im neuen Text
  function mitziehen(alt, neu, l) {
    const max = Math.min(alt.length, neu.length); let a = 0, e = 0;
    while (a < max && alt[a] === neu[a]) a++;
    while (e < max - a && alt.at(-1 - e) === neu.at(-1 - e)) e++;
    const plus = neu.length - alt.length, da = [], weg = [], ganz = (...orte) => orte.every(i => !(i > 0 && /^[\p{L}\p{N}]{2}$/u.test(neu.slice(i - 1, i + 1))));
    for (const x of l) {
      const s = x.stelle, um = !s ? null : s[1] <= a ? 0 : s[0] >= alt.length - e ? plus : null;
      // „Kopfschmerzen“ zu „Kopfschmerzenn“: Das Wort selbst hat sich geändert, auch wenn die alte Stelle noch genau so dasteht
      if (um !== null && ganz(s[0] + um, s[1] + um)) da.push({ ...x, stelle: [s[0] + um, s[1] + um] }); else weg.push(x);
    }
    return { da, weg, von: a, bis: neu.length - e };
  }
  // Was nach einem neuen Erkennen gilt: Unverändertes behält, was man daran eingestellt hat, neu kommt nur aus dem geänderten Teil dazu.
  // Ein schon gespeicherter Eintrag (id) verschwindet nie durch eine Textänderung, er steht dann ohne Stelle da
  const gleich = (a, b) => a.kind === b.kind && (a.name || '').toLowerCase() === (b.name || '').toLowerCase() && (a.kind !== 'essen' || String(a.teile) === String(b.teile)), quer = (a, b) => !!a && !!b && a[0] < b[1] && a[1] > b[0];
  function abgleich(alt, neu, l, gefunden) {
    const { da, weg, ...z } = mitziehen(alt, neu, l), [von, bis] = alt === neu ? [0, neu.length] : [z.von, z.bis], dazu = gefunden.filter(x => (!x.stelle || x.stelle[1] >= von && x.stelle[0] <= bis && von < bis) && !da.some(y => quer(x.stelle, y.stelle)));
    for (const x of weg) { const i = dazu.findIndex(y => gleich(x, y)); if (i >= 0) da.push({ ...x, stelle: dazu.splice(i, 1)[0].stelle }); else if (x.id) da.push({ ...x, stelle: undefined }); }
    return ordne([...da, ...dazu.filter(x => x.stelle || !da.some(y => gleich(x, y)))]);
  }
  // In der Reihenfolge des Textes, was keine Stelle hat, zuerst: Das braucht am ehesten einen Blick
  const ordne = l => l.map((x, i) => [x, i]).sort(([a, i], [b, j]) => (a.stelle?.[0] ?? -1) - (b.stelle?.[0] ?? -1) || i - j).map(x => x[0]);
  // Trennt die Stellen von den Einträgen, denn gespeichert werden sie nur beim Tagebuch
  function teile(l, ids) {
    const marken = [], eintraege = l.map(({ stelle, ...e }, i) => { if (stelle) marken.push({ von: stelle[0], bis: stelle[1], id: ids[i] }); return e; });
    return { eintraege, marken };
  }
  // Mehr als ein Stichwort mit Uhrzeit? Dann lohnt es sich, den Text zu behalten. Es zählen die Wörter neben den Stellen
  const erzaehlt = (text, l) => stuecke(text, l.filter(x => x.stelle).map(x => ({ von: x.stelle[0], bis: x.stelle[1] }))).filter(s => !s.ids).flatMap(s => s.text.match(/\p{L}{2,}/gu) || []).length > 3;
  // Aus welchem Tagebuch ein Eintrag kommt: Kennung des Eintrags → Tagebuch
  const woher = log => new Map(log.filter(ist).flatMap(n => n.marken.map(m => [m.id, n])));
  // Der Satz um eine Stelle, gekürzt: [davor, Stelle, danach]
  function satz(text, { von, bis }) {
    const ab = Math.max(...[...text.slice(0, von).matchAll(/[.!?]\s+|\n/g)].map(m => m.index + m[0].length), 0), ende = text.slice(bis).search(/[.!?](?=\s|$)|\n/), z = ende < 0 ? text.length : bis + ende;
    const vor = text.slice(ab, von), nach = text.slice(bis, z);
    return [vor.length > 36 ? '…' + vor.slice(-36).replace(/^\S*\s/, '') : vor, text.slice(von, bis), nach.length > 24 ? nach.slice(0, 24).replace(/\s\S*$/, '') + ' …' : nach];
  }

  /* ---------- Ohne KI ---------- */
  // Auf dem Gerät: nur Wörter, die es schon gibt, also die Auswahl, Eigenes und schon eingetragene Mittel. Nichts wird gedeutet
  const SPRACHE = {
    de: { nein: /(?<!\p{L})(?:kein\p{L}*|nicht|nie|ohne|weder|will|möchte|werde|muss|soll|falls|wenn)(?!\p{L})/iu, leicht: /leicht|bisschen|bissl|etwas|wenig|schwach/i, stark: /stark|heftig|sehr|schlimm|total|extrem|richtig/i,
      mass: '(?:(?:ein |ganz |ziemlich |sehr )?(?:leicht|stark|heftig|mittler|schlimm|schwach)(?:e[nmrs]?)?|(?:ein )?(?:bisschen|wenig)|etwas|ziemlich|sehr|total|extrem|richtig)\\s+',
      zeit: /(?<!\p{L})(?:(?:vorgestern|gestern|heute)(?: (?:früh|morgen|vormittag|mittag|nachmittag|abend|nacht))?(?: (?:um|gegen) \d{1,2}(?::\d\d)?(?: uhr)?)?|(?:um|gegen) \d{1,2}(?::\d\d)?(?: uhr)?|\d{1,2}(?::\d\d)? uhr|(?:am )?(?:morgens|vormittags?|mittags?|nachmittags?|abends?)|nachts|vor (?:einer|\d{1,2}) (?:stunden?|minuten))(?!\p{L})/giu },
    en: { nein: /(?<!\p{L})(?:no|not|never|without|don['’]?t|didn['’]?t|haven['’]?t|will|want|should|if|when)(?!\p{L})/iu, leicht: /slight|mild|light|bit|little/i, stark: /strong|severe|bad|very|really|terribl|awful|extreme/i,
      mass: '(?:a (?:bit|little)|slight|mild|light|strong|severe|bad|very|really|terrible|awful|extremely)\\s+',
      zeit: /(?<!\p{L})(?:(?:yesterday|this)(?: (?:morning|afternoon|evening))?(?: at \d{1,2}(?::\d\d)?(?: ?[ap]m)?)?|last night|tonight|today|in the (?:morning|afternoon|evening)|at noon|at \d{1,2}(?::\d\d)?(?: ?[ap]m)?|(?:an|\d{1,2}) (?:hours?|minutes?) ago)(?!\p{L})/giu },
  };
  const maske = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  // woerter: [[Wort, Zeile]], das längere gewinnt. Liefert Zeilen mit stelle und den Worten zur Zeit (wann)
  function finde(text, woerter, sprache = 'de') {
    const S = SPRACHE[sprache] || SPRACHE.de, l = [];
    for (const [w, x] of [...woerter].filter(([w]) => w?.trim().length > 1).sort((a, b) => b[0].length - a[0].length)) for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])(${x.kind === 'symptom' ? S.mass : '(?!)'})?${maske(w.trim())}(?![\\p{L}\\p{N}])`, 'giu'))) {
      const stelle = [m.index, m.index + m[0].length], ab = Math.max(...[...text.slice(0, m.index).matchAll(/[.!?;\n]|,\s|(?<!\p{L})(?:aber|but)(?!\p{L})/giu)].map(y => y.index + y[0].length), 0);
      // „Kopfschmerzen hatte ich keine“: Verneintes steht auch dahinter
      const rest = text.slice(stelle[1]), nach = rest.slice(0, Math.max(0, [rest.search(/[.!?;,\n]|(?<!\p{L})(?:und|aber|and|but)(?!\p{L})/iu), rest.length].find(n => n >= 0)));
      if (S.nein.test(text.slice(ab, m.index)) || S.nein.test(nach) || l.some(y => quer(y.stelle, stelle))) continue;
      const satzAb = Math.max(...[...text.slice(0, m.index).matchAll(/[.!?]\s|\n/g)].map(y => y.index + y[0].length), 0), wann = [...text.slice(satzAb, m.index).matchAll(S.zeit)].at(-1)?.[0] || nach.match(S.zeit)?.[0];
      l.push({ ...x, ...(x.kind === 'symptom' && { level: S.leicht.test(m[1] || '') ? 1 : S.stark.test(m[1] || '') ? 3 : 2 }), ...(wann && { wann }), stelle });
    }
    return l.sort((a, b) => a.stelle[0] - b.stelle[0]);
  }
  return { ist, stuecke, mitziehen, abgleich, ordne, teile, erzaehlt, woher, satz, finde };
})();
