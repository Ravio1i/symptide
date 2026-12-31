// Sucht Zusammenhänge zwischen allen Arten von Einträgen. Läuft nur auf dem Gerät, nichts davon geht an die KI,
// darum getrennt von rueckblick.js, dessen Zeilen gesendet werden dürfen.
// Wer viele Paare vergleicht, findet immer Zufallstreffer. Gezeigt wird deshalb nur, was oft vorkam, sich über Wochen
// verteilt und auch dann noch auffällt, wenn man die Zahl der Vergleiche einrechnet. Eine Ursache ist es trotzdem nicht.
// einstellung: { perioden, zeiten (Schwangerschaften), teile: Lebensmittel eines Eintrags, stimmen }
// Muster.amTag liefert mit denselben Regeln, was oft am selben Tag vorkommt, für den Sternenhimmel (sterne.js, ADR-0032)
// Ergebnis: [{ was, wann, zahl, mit: [Treffer, Tage], ohne: [Treffer, Tage], uhr, med }], das Deutlichste zuerst, Uhrzeiten am Schluss
globalThis.Muster = (() => {
  // Was ist seit dem letzten Mal dazugekommen? Gemerkt werden nur kurze Kennzahlen, keine Wörter aus den Einträgen.
  // Beim ersten Mal und nach einem Wechsel der Sprache gilt alles als bekannt: Sonst wäre plötzlich alles „neu“.
  // Ergebnis: { neu: der deutlichste neue Fund oder null, kennt: was gilt, sobald dieser Fund gezeigt und beantwortet ist }.
  // Bekannt bleibt, was einmal bekannt war, auch wenn es zwischendurch aus der Liste fällt. Ein zweiter neuer Fund
  // gilt erst als bekannt, wenn er selbst eine Karte hatte
  const kurz = x => { let h = 2166136261; for (const c of x.was + '|' + x.wann) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); }, MERKE = 400;
  function neu(liste, gemerkt, sprache) {
    const alt = gemerkt && gemerkt.sprache === sprache && Array.isArray(gemerkt.kennt) ? gemerkt.kennt.filter(x => typeof x === 'string') : null;
    if (!alt) return { neu: null, kennt: { sprache, kennt: liste.map(kurz).slice(0, MERKE) } };
    const fund = liste.find(x => !alt.includes(kurz(x))) || null;
    return { neu: fund, kennt: { sprache, kennt: [...alt, ...(fund ? [kurz(fund)] : [])].slice(-MERKE) } };
  }
  const Z = globalThis.Zyklus, TAGE = 180, STUNDE = 36e5;
  const MIN_X = 6, MIN = 5, WOCHEN = 3; // Tage mit Auslöser, Tage mit beidem, verschiedene Wochen damit
  const IRRTUM = .05; // Wahrscheinlichkeit, dass auch nur ein Fund der ganzen Liste Zufall ist
  const lf = [0]; const fak = n => { while (lf.length <= n) lf.push(lf.at(-1) + Math.log(lf.length)); return lf[n]; };
  const wahl = (n, k) => fak(n) - fak(k) - fak(n - k);
  // Wie wahrscheinlich sind mindestens so viele Treffer durch Zufall? Verglichen wird nur innerhalb der Schichten
  // [Tage, davon mit x, davon mit y], exakter Test. kleinst: das Kleinste, was bei diesen Tagen überhaupt herauskommen könnte
  function zufall(schichten, treffer) {
    let v = [1], ab = 0;
    for (const [n, x, y] of schichten) {
      const von = Math.max(0, x + y - n), bis = Math.min(x, y), h = [];
      for (let k = von; k <= bis; k++) h.push(Math.exp(wahl(x, k) + wahl(n - x, y - k) - wahl(n, y)));
      const neu = Array(v.length + h.length - 1).fill(0);
      v.forEach((a, i) => h.forEach((b, j) => { neu[i + j] += a * b; }));
      v = neu; ab += von;
    }
    return { p: v.slice(treffer - ab).reduce((a, b) => a + b, 0), kleinst: v.at(-1) };
  }
  const ZEITEN = [[5, 11, () => T`morgens`], [11, 17, () => T`tagsüber`], [17, 22, () => T`abends`], [22, 29, () => T`nachts`]];
  const WTAGE = [() => T`sonntags`, () => T`montags`, () => T`dienstags`, () => T`mittwochs`, () => T`donnerstags`, () => T`freitags`, () => T`samstags`];
  const PHASEN = { m: () => T`während der Periode`, f: () => T`in der Follikelphase`, o: () => T`rund um den Eisprung`, l: () => T`in der frühen Lutealphase`, v: () => T`in der Woche vor der Periode` };

  // Verdauung je nach Zustand, Grenzen nach der Bristol-Skala: der gespeicherte Name und der angezeigte
  const STUHL = { hart: ['Harter Stuhlgang', () => T`Harter Stuhlgang`], geformt: ['Geformter Stuhlgang', () => T`Geformter Stuhlgang`], weich: ['Weicher Stuhlgang', () => T`Weicher Stuhlgang`] };
  const zustand = e => e.kind !== 'stuhl' || !(e.typ >= 1 && e.typ <= 7) ? '' : e.typ <= 2 ? 'hart' : e.typ >= 6 ? 'weich' : 'geformt';

  // Vor, in und nach einer Schwangerschaft ist vieles anders, gemischt ergäbe das falsche Funde
  const beginn = (heute, zeiten = []) => zeiten.map(v => v.ende ? Z.plus(v.ende, 1) : v.beginn).filter(s => s <= heute).concat(Z.plus(heute, 1 - TAGE)).sort().at(-1);
  // Ab wann gezählt wird, null heißt: das volle halbe Jahr
  const seit = (log, heute, zeiten) => { const b = beginn(heute, zeiten), t = log.filter(e => !['erledigt', 'notiz'].includes(e.kind)).map(e => Z.tag(e.t)).filter(t => t >= b).sort()[0] || b; return Z.abstand(t, heute) >= TAGE - 7 ? null : t; };
  function rechne(roh, heute, { perioden = {}, zeiten = [], teile = e => e.teile || [e.name], stimmen = [] } = {}, nurTag = false) {
    const start = beginn(heute, zeiten), log = roh.filter(e => !['erledigt', 'notiz'].includes(e.kind)); // Abgehaktes sagt nichts über das Befinden, und Notizen wertet die App nicht aus
    const alle = log.map(e => ({ ...e, ms: +new Date(e.t), tag: Z.tag(e.t) })).filter(e => e.tag >= start && e.tag <= heute);
    const tage = [...new Set(alle.map(e => e.tag))].sort(), aktiv = new Set(tage);
    if (tage.length < 14) return nurTag ? { sterne: [], paare: [], seit: tage[0] || heute } : [];

    // Merkmale: wann kam etwas vor (Tag -> Zeitpunkte) und an welchen Tagen wäre es aufgefallen (feld).
    // Ob Käse etwas ausmacht, sagt nur ein Vergleich mit Tagen, an denen anderes Essen eingetragen ist
    const m = new Map(), feld = { '': aktiv };
    const merke = (e, key, name, mehr = {}) => {
      const x = m.get(key) || { key, name, tage: new Map(), feld: '', ...mehr };
      if (!x.tage.has(e.tag)) x.tage.set(e.tag, []);
      x.tage.get(e.tag).push(e.ms); m.set(key, x);
    };
    const imFeld = (f, e) => (feld[f] ||= new Set()).add(e.tag);
    for (const e of alle) {
      const k = String(e.name || '').trim().toLowerCase();
      if (e.kind === 'symptom') {
        const n = nenne(e.name), mehr = { y: true, x: true, art: e.side === 'g' ? 'gefuehl' : 'koerper', wurzel: 's|' + k, roh: e.name };
        merke(e, 's|' + k, n, mehr);
        if (e.level === 3) merke(e, 's3|' + k, T`${n}, stark`, { ...mehr, x: false, stark: true });
      } else if (e.kind === 'stimmung') {
        imFeld('stimmung', e);
        if (e.level <= 2 || e.level >= 4) { const tief = e.level <= 2; merke(e, tief ? 'tief' : 'hoch', T`Stimmung ${tief ? stimmen[1] : stimmen[3]} oder ${tief ? stimmen[0] : stimmen[4]}`, { x: true, y: true, feld: 'stimmung', art: 'gefuehl', wurzel: 'stimmung' }); }
      } else if (e.kind === 'stuhl') {
        imFeld('stuhl', e);
        const z = zustand(e); // was dazwischen liegt, zählt nur im Sternenhimmel
        if (z && (nurTag || z !== 'geformt')) merke(e, z, STUHL[z][1](), { x: true, y: true, feld: 'stuhl', wurzel: 'stuhl', roh: STUHL[z][0] });
      } else if (e.kind === 'essen') {
        imFeld('essen', e);
        for (const t of new Map(teile(e).map(t => [t.trim().toLowerCase(), t.trim()]))) if (t[0]) merke(e, 'e|' + t[0], t[1], { x: true, danach: true, feld: 'essen', wurzel: 'e|' + t[0], roh: t[1] });
      } else if (e.kind === 'med' && k) merke(e, 'm|' + k, e.name, { x: true, danach: true, med: true, wurzel: 'm|' + k, roh: e.name });
      else if (e.kind === 'unslip' && k) merke(e, 'u|' + k, e.name, { x: true, danach: true, wurzel: 'u|' + k });
      else if (e.kind === 'aktiv' && k) merke(e, 'a|' + k, nenne(e.name), { x: true, danach: true, wurzel: 'a|' + k, roh: e.name });
      else if (e.kind === 'sex') {
        merke(e, 'sex', T`Sex`, { x: true, y: true, wurzel: 'sex' });
        if (e.lust) { imFeld('lust', e); if (e.lust === 3) merke(e, 'lust', T`Viel Lust`, { y: true, feld: 'lust', wurzel: 'sex' }); }
        if (e.weh) merke(e, 'weh', T`Schmerzen beim Sex`, { y: true, feld: 'sex', wurzel: 'sex' });
        imFeld('sex', e);
      }
    }
    const X = [], Y = [...m.values()].filter(f => f.y && f.tage.size >= MIN);
    // Was fast immer zusammen gegessen wird, lässt sich nicht trennen und steht darum zusammen da
    for (const f of [...m.values()].filter(f => f.x && f.tage.size >= MIN_X).sort((a, b) => b.tage.size - a.tage.size)) {
      const g = f.feld === 'essen' && X.find(x => { if (x.feld !== 'essen') return false; const n = [...f.tage.keys()].filter(t => x.tage.has(t)).length; return n / (f.tage.size + x.tage.size - n) >= .7; });
      if (g) (g.mit ||= []).push(f.name); else X.push(f);
    }
    for (const x of X) if (x.mit) x.name = [x.name, ...x.mit].slice(0, 3).join(', ') + (x.mit.length > 2 ? ' …' : '');

    // Zyklus: die Woche vor der Periode steht für sich, weil sich dort vieles häuft
    const starts = Z.starts(perioden), phase = new Map();
    for (const t of tage) {
      const p = Z.phase(perioden, t, zeiten); if (!p) continue;
      const s = starts.findLast(s => s <= t), bis = Z.abstand(t, starts.find(s => s > t) || Z.plus(s, Z.laenge(perioden, zeiten)));
      phase.set(t, p.art !== 'm' && bis >= 1 && bis <= 7 ? 'v' : p.art);
    }
    feld.phase = new Set(phase.keys());
    const immer = (gruppe, wort, tage, f, block) => { if (tage.length >= MIN_X) X.push({ key: gruppe + wort(), name: wort(), gruppe, tage: new Map(tage.map(t => [t, []])), feld: f, block }); };
    for (const [k, w] of Object.entries(PHASEN)) immer('phase', w, tage.filter(t => phase.get(t) === k), 'phase', t => starts.findLast(s => s <= t));
    WTAGE.forEach((w, i) => immer('wtag', w, tage.filter(t => Z.datum(t).getDay() === i), ''));
    immer('wtag', () => T`am Wochenende`, tage.filter(t => [0, 6].includes(Z.datum(t).getDay())), '');

    // Schichten, damit Drittes keinen Zusammenhang vortäuscht: Zyklus (Schokolade und Blähbauch häufen sich beide vor der Periode),
    // Jahreszeit und Gewohnheit (erste oder zweite Hälfte) und Tage, an denen überhaupt viel eingetragen ist
    const wieviel = {}, jeArt = {}; for (const e of alle) { wieviel[e.tag] = (wieviel[e.tag] || 0) + 1; const k = e.kind + e.tag; jeArt[k] = (jeArt[k] || 0) + 1; }
    // Einträge des Tages, die weder x noch y sind. Bei Essen, Stimmung und Verdauung zählt die ganze Art nicht mit, sonst lägen Tage mit und ohne x in verschiedenen Schichten
    const eigene = (f, t) => ['essen', 'stimmung', 'stuhl'].includes(f.feld) ? jeArt[f.feld + t] || 0 : f.tage.get(t)?.length || 0;
    const da = (f, t) => feld[f.feld]?.has(t) ? f.tage.has(t) : null;
    const mitte = tage[tage.length >> 1], viel = Object.values(wieviel).sort((a, b) => a - b)[tage.length >> 1];
    const schicht = (x, y, t) => {
      const p = phase.get(t), rest = wieviel[t] - eigene(x, t) - eigene(y, t);
      return (x.gruppe === 'phase' ? '' : p === 'm' || p === 'v' ? p : '-') + (t < mitte ? 0 : 1) + (rest >= viel ? 1 : 0);
    };
    if (nurTag) return amSelbenTag();
    const paare = [];
    // hat(t) (x an dem Tag) und hit(t) (y dazu) liefern true, false oder null (zählt nicht)
    function pruefe(x, y, wann, hat, hit) {
      const s = new Map(), wochen = new Set(); let a = 0, n = 0, c = 0, o = 0;
      for (const t of tage) {
        const i = hat(t); if (i === null) continue;
        const j = hit(t, i); if (j === null) continue;
        const k = schicht(x, y, t), z = s.get(k) || [0, 0, 0]; s.set(k, z);
        z[0]++; if (i) { n++; z[1]++; } else o++;
        if (j) { z[2]++; if (i) { a++; wochen.add(x.block ? x.block(t) : Math.floor(Z.abstand(start, t) / 7)); } else c++; }
      }
      if (n < MIN_X || o < MIN_X || a + c < MIN) return;
      paare.push({ x, y, wann, a, n, c, o, ...zufall(s.values(), a), klar: a >= MIN && wochen.size >= WOCHEN && a / n - c / o >= .2 && a / n >= 1.5 * c / o });
    }
    for (const x of X) for (const y of Y) {
      if (x.wurzel && x.wurzel === y.wurzel) continue;
      if (x.danach) {
        // Nach dem Essen oder der Einnahme. War es vorher schon da, zählt der Tag nicht: Ingwertee macht keine Übelkeit, er folgt ihr.
        // Tage ohne x werden ab derselben Uhrzeit verglichen
        const uhr = [...x.tage].map(([t, l]) => l[0] - Z.datum(t)).sort((a, b) => a - b)[x.tage.size >> 1];
        pruefe(x, y, T`bis 12 Stunden nach ${x.name}`, t => da(x, t), (t, i) => {
          if (!feld[y.feld]?.has(t)) return null;
          const ab = i ? x.tage.get(t)[0] : +Z.datum(t) + uhr, um = [Z.plus(t, -1), t, Z.plus(t, 1)].flatMap(d => y.tage.get(d) || []).map(z => (z - ab) / STUNDE);
          return um.some(h => h > -12 && h <= .5) ? null : um.some(h => h > .5 && h <= 12);
        });
      } else if (!(Y.includes(x) && x.key >= y.key) && !(x.art === 'gefuehl' && y.art === 'gefuehl' && (x.wurzel === 'stimmung' || y.wurzel === 'stimmung'))) // gute Stimmung und Gut gelaunt sagen dasselbe
        pruefe(x, y, x.gruppe ? x.name : T`am selben Tag wie ${x.name}`, t => da(x, t), t => da(y, t));
      // Am Tag danach, nur wenn es nicht schon am Tag selbst da war
      if (!x.gruppe) pruefe(x, y, T`am Tag nach ${x.name}`, t => da(x, t), t => { const d = Z.plus(t, 1); return y.tage.has(t) || !aktiv.has(d) ? null : da(y, d); });
    }
    // Uhrzeit: Anteil je Tageszeit, verglichen mit allen anderen Symptomen und Gefühlen
    const erste = Y.filter(y => y.key.startsWith('s|')).flatMap(y => [...y.tage].map(([, l]) => ({ y, h: new Date(l[0]).getHours() })));
    for (const y of Y) if (y.key.startsWith('s|')) for (const [von, bis, w] of ZEITEN) {
      const drin = z => (z.h - von + 24) % 24 < bis - von, l = erste.filter(z => z.y === y), r = erste.filter(z => z.y !== y), a = l.filter(drin).length, c = r.filter(drin).length;
      if (l.length < MIN_X || r.length < MIN_X || a + c < MIN) continue;
      paare.push({ x: { key: 'uhr' + von, gruppe: 'uhr' }, y, wann: w(), a, n: l.length, c, o: r.length, uhr: true, ...zufall([[l.length + r.length, l.length, a + c]], a), klar: a >= MIN && a / l.length - c / r.length >= .2 && a / l.length >= 1.5 * c / r.length });
    }
    // Je mehr Vergleiche, desto strenger. Vergleiche, die gar nicht auffallen könnten, zählen nicht mit (Tarone)
    const kleinst = paare.map(q => q.kleinst).sort((a, b) => a - b);
    let k = 1; while (kleinst.filter(q => q <= IRRTUM / k).length > k) k++;
    const gut = paare.filter(q => q.klar && q.p <= IRRTUM / k).sort((a, b) => !!a.uhr - !!b.uhr || a.p - b.p), gesehen = new Set();
    // Je zwei Dinge nur der deutlichste Fund, ebenso je Symptom nur eine Phase, ein Wochentag und eine Tageszeit
    const einzeln = gut.filter(({ x, y }) => { const s = [x.gruppe || x.wurzel, y.wurzel].sort().join('||'); return !gesehen.has(s) && gesehen.add(s); });
    // Milch und Haferflocken landen oft in derselben Schüssel. Welches es war, sagen die Einträge nicht, darum ein Fund mit beiden Namen
    const oft = (a, b) => [...a.tage.keys()].filter(t => b.tage.has(t)).length * 2 >= Math.min(a.tage.size, b.tage.size), fertig = [];
    for (const q of einzeln) {
      const g = q.x.danach && fertig.find(z => z.x.danach && z.y === q.y && z.wann !== q.wann && oft(z.x, q.x));
      if (g) (g.oftMit ||= []).push(q.x.name); else fertig.push(q);
    }
    // Was oft am selben Tag vorkommt, ohne zu sagen, was woraus folgt: Symptome, Gefühle und Verdauung untereinander und mit Essen, Mitteln
    // und Aktivitäten. Sex und Stimmung bleiben dem Rückblick. Jedes Paar wird einmal geprüft und steht in beiden Richtungen da:
    // { x, y, a von n Tagen mit x, sonst c von o, vorher und danach: Anteil der Tage, an denen y zuerst da war oder später kam, dauer: üblicher Abstand in Millisekunden }
    function amSelbenTag() {
      const l = X.filter(x => /^[sema]\|/.test(x.key) || STUHL[x.key]), befund = x => x.key.startsWith('s|') || !!STUHL[x.key], roh_ = []; let k = 1;
      l.forEach((x, i) => l.slice(i + 1).forEach(y => {
        if (!befund(x) && !befund(y) || x.wurzel === y.wurzel) return; // sonst stünde da nur, was man zusammen isst oder nimmt
        const s = new Map(), wochen = new Set(); let a = 0, nx = 0, ny = 0, n = 0;
        for (const t of tage) {
          const p = da(x, t), q = da(y, t); if (p === null || q === null) continue;
          const w = schicht(x, y, t), z = s.get(w) || [0, 0, 0]; s.set(w, z);
          n++; z[0]++; if (p) { nx++; z[1]++; } if (q) { ny++; z[2]++; }
          if (p && q) { a++; wochen.add(Math.floor(Z.abstand(start, t) / 7)); }
        }
        if (Math.min(nx, ny, n - nx, n - ny) < MIN_X) return;
        const klar = (u, v) => a / u - (v - a) / (n - u) >= .2 && a / u >= 1.5 * (v - a) / (n - u);
        roh_.push({ x, y, a, nx, ny, n, ...zufall(s.values(), a), klar: a >= MIN && wochen.size >= WOCHEN && (klar(nx, ny) || klar(ny, nx)) });
      }));
      while (roh_.filter(q => q.kleinst <= IRRTUM / k).length > k) k++;
      const paare = roh_.filter(q => q.klar && q.p <= IRRTUM / k).flatMap(({ x, y, a, nx, ny, n }) => {
        const ab = [...x.tage].flatMap(([t, z]) => y.tage.has(t) ? [y.tage.get(t)[0] - z[0]] : []).sort((p, q) => p - q), vor = ab.filter(d => d < 0).length / a, nach = ab.filter(d => d > 0).length / a, dauer = Math.abs(ab[ab.length >> 1]);
        return [{ x: x.key, y: y.key, a, n: nx, c: ny - a, o: n - nx, vorher: vor, danach: nach, dauer }, { x: y.key, y: x.key, a, n: ny, c: nx - a, o: n - ny, vorher: nach, danach: vor, dauer }];
      }), drin = new Set(paare.map(p => p.x));
      const fach = { s: x => x.art === 'gefuehl' ? 'g' : 'k', e: () => 'essen', m: () => 'med', a: () => 'aktiv' };
      return { sterne: l.filter(x => drin.has(x.key)).map(x => ({ key: x.key, roh: x.roh, name: x.name, mit: (x.mit || []).map(n => n.toLowerCase()), fach: STUHL[x.key] ? 'stuhl' : fach[x.key[0]](x), tage: x.tage.size })), paare, seit: tage[0] };
    }
    return fertig.map(q => ({
      was: q.y.name, wann: q.oftMit ? T`${q.wann} (oft zusammen mit ${q.oftMit.slice(0, 2).join(', ')})` : q.wann, mit: [q.a, q.n], ohne: [q.c, q.o], uhr: !!q.uhr, med: !!q.x.med,
      zahl: q.uhr ? T`${q.a} von ${q.n} Mal, anderes ${q.c} von ${q.o} Mal` : T`an ${q.a} von ${q.n} Tagen, sonst an ${q.c} von ${q.o}`,
    }));
  }
  return Object.assign((roh, heute, o) => rechne(roh, heute, o), { seit, neu, zustand, stuhl: z => ({ roh: STUHL[z][0], name: STUHL[z][1]() }), amTag: (roh, heute, o) => rechne(roh, heute, o, true) });
})();
