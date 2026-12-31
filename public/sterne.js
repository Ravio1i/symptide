// Sternenhimmel: ordnet an, was oft am selben Tag vorkommt (Muster.amTag). Hier entstehen nur Orte und Linien, gezeichnet wird in app.js.
// Dieselben Einträge ergeben immer dasselbe Bild, gewürfelt wird darum mit festem Anfang
globalThis.Sterne = (() => {
  const wuerfel = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const LANG = 19, schild = x => { const n = x.name; return n.length > LANG ? n.slice(0, LANG - 1).trimEnd() + '…' : n; };
  const breit = x => schild(x).length * 7.6 + 24; // ungefähre Breite eines Namens mit Zeichen davor
  // Vier Spitzen, wie die Sterne in der Drift
  const spitz = r => `M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}z`;
  // Von x aus gesehen: war y meist vorher da (v), danach (n) oder ohne feste Reihenfolge (m)? Gleichzeitig Eingetragenes ist weder vorher noch danach
  const lage = p => p.vorher >= .65 ? 'v' : p.danach >= .65 ? 'n' : 'm';
  const nachbarn = (netz, key) => netz.paare.filter(p => p.x === key).sort((a, b) => b.a / b.n - a.a / a.n || (a.y < b.y ? -1 : 1)).slice(0, 6);

  // Welche Sterne ein Eintrag hat: { key, name, roh, fach }, eine Mahlzeit je Bestandteil einen, Verdauung je nach Zustand. Was fast immer zusammen gegessen wird, teilt sich einen.
  // Leer heißt: Diese Art kommt im Sternenhimmel nicht vor. Einen Eintrag im Netz muss es dazu noch nicht geben
  function von(netz, e, teile = [e.name]) {
    const z = Muster.zustand(e); if (z) return [{ key: z, ...Muster.stuhl(z), fach: 'stuhl' }];
    const art = { symptom: 's', med: 'm', essen: 'e', aktiv: 'a' }[e.kind]; if (!art) return [];
    const fach = { s: e.side === 'g' ? 'g' : 'k', m: 'med', e: 'essen', a: 'aktiv' }[art], l = new Map();
    for (const roh of (art === 'e' ? teile : [e.name]).map(n => String(n || '').trim()).filter(Boolean)) {
      const n = roh.toLowerCase(), da = netz.sterne.find(s => s.key === art + '|' + n || art === 'e' && s.fach === 'essen' && s.mit.includes(n)), key = da ? da.key : art + '|' + n;
      if (!l.has(key)) l.set(key, da ? { key, name: da.name, roh: da.roh, fach: da.fach } : { key, name: roh, roh, fach });
    }
    return [...l.values()];
  }
  // Ein Stern, zu dem noch nichts oft genug vorkam
  const allein = (x, B, H) => ({ sterne: [{ x, px: B / 2, py: H * .46, mitte: true, wo: 'u' }], linien: [], achse: B / 2, cy: H * .46 });

  const schneidet = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
  const durch = (k, a, b) => { const p = [[k.x, k.y], [k.x + k.b, k.y], [k.x + k.b, k.y + k.h], [k.x, k.y + k.h]], drin = q => q[0] > k.x && q[0] < k.x + k.b && q[1] > k.y && q[1] < k.y + k.h; return drin(a) || drin(b) || p.some((q, i) => schneidet(q, p[(i + 1) % 4], a, b)); };
  const deckt = (a, b) => a.x < b.x + b.b && b.x < a.x + a.b && a.y < b.y + b.h && b.y < a.y + a.h;
  const um = (q, r) => ({ x: q.px - r, y: q.py - r, b: 2 * r, h: 2 * r });
  const kasten = (s, wo, h) => { const b = breit(s.x); return wo === 'u' ? { x: s.px - b / 2, y: s.py + 13, b, h } : wo === 'o' ? { x: s.px - b / 2, y: s.py - 13 - h, b, h } : { x: wo === 'r' ? s.px + 14 : s.px - 14 - b, y: s.py - h / 2, b, h }; };
  // Setzt jeden Namen dorthin (unten, oben, rechts, links), wo keine Linie und kein anderer Name ist. Gibt zurück, wie sehr es sich stört
  function setzeNamen(sterne, strecken, feld, h, fest = []) {
    let stoert = 0; fest = [...fest];
    for (const s of sterne) {
      let best = Infinity, k;
      ['u', 'o', 'r', 'l'].forEach((wo, i) => {
        const z = kasten(s, wo, h), w = strecken.filter(([a, b]) => durch(z, a, b)).length * 10 + fest.filter(f => deckt(f, z)).length * 30 + sterne.filter(q => q !== s && deckt(um(q, 19), z)).length * 14 + (z.x < 8 || z.x + z.b > feld.b - 8 || z.y < feld.oben || z.y + z.h > feld.unten ? 40 : 0) + i * .3;
        if (w < best) { best = w; s.wo = wo; k = z; }
      });
      fest.push(k); stoert += best;
    }
    return stoert;
  }

  // Nur die stärksten Linien, höchstens fünf Sterne je Bild: So entstehen einzelne Sternbilder statt eines Netzes. Alles Weitere zeigt der Tipp auf einen Stern
  function bilder(netz) {
    const je = new Map(), sterne = new Map(netz.sterne.map(s => [s.key, s]));
    for (const p of netz.paare) { const id = [p.x, p.y].sort().join('||'), alt = je.get(id); if (!alt || p.a / p.n > alt.a / alt.n) je.set(id, p); }
    const gr = new Map(), grad = new Map(), l = [];
    for (const p of [...je.values()].sort((a, b) => b.a / b.n - a.a / a.n || (a.x + a.y < b.x + b.y ? -1 : 1))) {
      const A = gr.get(p.x) || [p.x], B = gr.get(p.y) || [p.y], ga = grad.get(p.x) || 0, gb = grad.get(p.y) || 0;
      if (A === B || A.length + B.length > 5 || ga > 2 || gb > 2) continue;
      const n = [...A, ...B]; n.forEach(x => gr.set(x, n)); grad.set(p.x, ga + 1); grad.set(p.y, gb + 1); l.push(p);
    }
    return [...new Set(gr.values())].map(g => ({ sterne: g.map(k => sterne.get(k)), linien: l.filter(p => g.includes(p.x)) })).sort((a, b) => b.sterne.length - a.sterne.length);
  }
  // Ein Sternbild in seinem Streifen von oben bis unten: Linien ziehen, Sterne halten Abstand, das Beste aus vielen Versuchen gilt
  function setzeBild(g, B, oben, unten, z) {
    const n = g.sterne.length, wo = new Map(g.sterne.map((s, i) => [s.key, i])), linien = g.linien.map(p => [wo.get(p.x), wo.get(p.y), 74 + 34 * (1 - p.a / p.n)]), feld = { b: B, oben, unten };
    let best = null, wert = Infinity;
    for (let v = 0; v < 260 && wert > n * .6 + 2; v++) {
      const mx = B * (.24 + .52 * z()), my = (oben + unten) / 2, pos = g.sterne.map(() => [mx + (z() - .5) * 150, my + (z() - .5) * (unten - oben)]);
      for (let i = 0; i < 60; i++) {
        const f = 1 - i / 60;
        for (const [a, b, soll] of linien) { const p = pos[a], q = pos[b], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, k = (d - soll) * .2 * f; p[0] += dx / d * k; p[1] += dy / d * k; q[0] -= dx / d * k; q[1] -= dy / d * k; }
        for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const p = pos[a], q = pos[b], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, k = Math.min(9, 1400 / (d * d)) * (.25 + f); p[0] -= dx / d * k; p[1] -= dy / d * k; q[0] += dx / d * k; q[1] += dy / d * k; }
        for (const p of pos) { p[0] = Math.max(40, Math.min(B - 40, p[0])); p[1] = Math.max(oben + 16, Math.min(unten - 16, p[1])); }
      }
      const sterne = g.sterne.map((x, i) => ({ x, px: pos[i][0], py: pos[i][1] })), st = linien.map(([a, b]) => [pos[a], pos[b]]); let w = 0;
      sterne.forEach((a, i) => sterne.slice(i + 1).forEach(b => { if (Math.hypot(a.px - b.px, a.py - b.py) < 62) w += 12; }));
      st.forEach((a, i) => { st.slice(i + 1).forEach(b => { if (schneidet(...a, ...b)) w += 25; }); sterne.forEach((s, j) => { if (!linien[i].slice(0, 2).includes(j) && durch(um(s, 13), ...a)) w += 20; }); });
      if (w >= wert) continue;
      w += setzeNamen(sterne, st, feld, 18); if (w < wert) { wert = w; best = sterne; }
    }
    return best;
  }
  // Die Übersicht: je Bild des Himmels einige Sternbilder untereinander. teil: welche Seite
  function uebersicht(netz, B, H, teil = 0, je = H < 430 ? 3 : 4) {
    const alle = bilder(netz), seiten = Math.ceil(alle.length / je), l = alle.slice(teil * je, teil * je + je), summe = l.reduce((n, g) => n + g.sterne.length + 1, 0), z = wuerfel(7 + teil), sterne = []; let y = 0;
    for (const g of l) { const h = Math.min(H * (g.sterne.length + 1) / summe, 60 + 34 * g.sterne.length); sterne.push(...setzeBild(g, B, y, y + h, z)); y += H * (g.sterne.length + 1) / summe; }
    return { sterne, linien: l.flatMap(g => g.linien.map(p => ({ a: p.x, b: p.y, w: p.a / p.n }))), seiten };
  }
  // Um einen Stern: Er steht auf der Zeitlinie. Links, was meist vorher eingetragen war, rechts, was meist danach kam. Je näher, desto öfter zusammen.
  // Der Abstand steht fest, frei ist nur die Richtung, gesucht wird die mit Platz für alle Namen
  function rundum(netz, key, B, H) {
    const x = netz.sterne.find(s => s.key === key), l = nachbarn(netz, key), je = new Map(netz.sterne.map(s => [s.key, s])); if (!x || !l.length) return null;
    const cx = B / 2, cy = H * .46, teil = l.map(p => p.a / p.n), hoch = Math.max(...teil), tief = Math.min(...teil), nah = Math.min(88, H * .3), weit = Math.max(nah + 34, Math.min(B / 2 - 28, 172));
    const mitte = { x, px: cx, py: cy, mitte: true, wo: 'u' }, name = { x: cx - breit(x) * .56, y: cy + 14, b: breit(x) * 1.12, h: 24 }, feld = { b: B, oben: 16, unten: H }, z = wuerfel(11); let best = null, wert = Infinity;
    for (let v = 0; v < 6000 && wert > 2.5; v++) {
      const st = l.map(p => {
        const o = lage(p), w = (o === 'm' ? (z() < .5 ? -1 : 1) * (68 + 22 * z()) : -64 + 128 * z()) * Math.PI / 180, r = nah + (weit - nah) * (hoch - p.a / p.n) / Math.max(.2, hoch - tief), seite = o === 'v' ? -1 : o === 'n' ? 1 : z() < .5 ? -1 : 1;
        return { x: je.get(p.y), p, px: cx + seite * Math.cos(w) * r, py: cy + Math.sin(w) * r, w, seite };
      });
      let k = 0;
      st.forEach((q, i) => {
        if (q.px < 14 || q.px > B - 14 || q.py < 16 || q.py > H - 16) k += 40; if (deckt(um(q, 12), name)) k += 20;
        for (const r of st.slice(0, i)) { if (Math.hypot(q.px - r.px, q.py - r.py) < 64) k += 20; if (q.seite === r.seite && Math.abs(q.w - r.w) < .5) k += 9; if (Math.abs(q.py - r.py) < 14) k += 1.2; }
      });
      if (k >= wert) continue;
      const strecken = [...st.map(q => [[q.px + (cx - q.px) * .08, q.py + (cy - q.py) * .08], [cx, cy]]), [[cx, 0], [cx, cy - 20]], [[cx, cy + 44], [cx, H]]];
      st.forEach((q, i) => { if (durch(name, strecken[i][0], [cx + (q.px - cx) * .3, cy + (q.py - cy) * .3])) k += 6; });
      k += setzeNamen(st, strecken, feld, 36, [name, um(mitte, 18)]); if (k < wert) { wert = k; best = st; }
    }
    return { sterne: [mitte, ...best], linien: l.map(p => ({ a: key, b: p.y, w: p.a / p.n })), achse: cx, cy };
  }
  // Gerechnet wird je Netz und Größe nur einmal
  const da = new WeakMap(), einmal = f => (netz, ...x) => { const k = f.name + x.join('|'), m = da.get(netz) || new Map(); da.set(netz, m); if (!m.has(k)) m.set(k, f(netz, ...x)); return m.get(k); };
  return { uebersicht: einmal(uebersicht), rundum: einmal(rundum), von, allein, bilder, nachbarn, lage, schild, spitz };
})();
