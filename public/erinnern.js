// Erinnerungen an selbst angelegte Mittel. Gespeichert in meta/erinnern, je Kennung
// { um: '08:00', name, dose, ab, heute: { tag, aus } oder { tag, bis } }. ab: seit wann es sie so gibt, damit eine um 15 Uhr
// angelegte für 8 Uhr erst morgen kommt. heute gilt nur für diesen Tag: aus heißt „Heute nicht“, bis heißt „Später“
globalThis.Erinnern = (() => {
  const Z = globalThis.Zyklus, gleich = s => String(s || '').trim().toLowerCase();
  const am = (tag, um) => { const d = Z.datum(tag), [h, m] = um.split(':'); d.setHours(+h, +m, 0, 0); return d; };
  const liste = meta => Object.entries(meta || {}).filter(([, x]) => x && /^\d\d:\d\d$/.test(x.um) && x.name).map(([id, x]) => ({ ...x, id })).sort((a, b) => a.um < b.um ? -1 : a.um > b.um ? 1 : a.name.localeCompare(b.name));
  // Wann das Mittel an diesem Tag schon eingetragen ist, früheste Zeit zuerst. Die Dosis zählt nicht mit, der Name reicht
  const schon = (log, name, tag) => gleich(name) ? log.filter(e => e.kind === 'med' && gleich(e.name) === gleich(name) && Z.tag(e.t) === tag).map(e => e.t).sort((a, b) => new Date(a) - new Date(b)) : [];
  // Jeder Eintrag erledigt höchstens eine Uhrzeit: die letzte, die schon dran war, sonst die nächste.
  // Bei der nächsten muss mehr als die Hälfte der Zeit seit der vorigen um sein, sonst würde eine zweite Tablette am Morgen den Abend schlucken
  function erledigt(plan, zeiten) {
    const weg = new Set();
    for (const t of zeiten.map(t => new Date(t))) {
      const vor = plan.findLastIndex(p => p.wann <= t), offen = plan.findLastIndex((p, i) => i <= vor && !weg.has(i));
      if (offen >= 0) weg.add(offen);
      else if (vor + 1 < plan.length && !weg.has(vor + 1) && (vor < 0 || t - plan[vor].wann > (plan[vor + 1].wann - plan[vor].wann) / 2)) weg.add(vor + 1);
    }
    return weg;
  }
  // Was jetzt dran ist, seit sagt ab wann. Je Mittel höchstens eine: Ist die nächste Uhrzeit da, ist die vorige überholt
  function faellig(meta, log, jetzt = new Date()) {
    const tag = Z.tag(jetzt), je = new Map();
    for (const x of liste(meta)) { const k = gleich(x.name); je.set(k, [...(je.get(k) || []), { ...x, wann: am(tag, x.um) }]); }
    return [...je.values()].flatMap(plan => {
      const i = plan.findLastIndex(p => p.wann <= jetzt), x = plan[i]; if (!x || x.ab && new Date(x.ab) > x.wann || erledigt(plan, schon(log, x.name, tag)).has(i)) return [];
      const h = x.heute?.tag === tag ? x.heute : {};
      return h.aus || h.bis && new Date(h.bis) > jetzt ? [] : [{ ...x, seit: h.bis ? new Date(h.bis) : x.wann }];
    }).sort((a, b) => a.wann - b.wann);
  }
  // „Später“ heißt in einer Stunde, aber noch heute
  const spaeter = (jetzt = new Date()) => new Date(Math.min(+jetzt + 36e5, am(Z.tag(jetzt), '23:59')));
  return { liste, schon, faellig, spaeter };
})();
