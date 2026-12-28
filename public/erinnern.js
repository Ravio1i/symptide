// Erinnerungen an Mittel und an alles andere. Gespeichert in meta/erinnern, je Kennung
// { name, dose, art, um, zeiten: ['08:00', …] oder stunden: { alle, von, bis }, tage, am, ab, heute: { tag, um, aus, fertig, bis } }
// art 'frei' ist kein Mittel. eintrag sagt, ob dazu ein Eintrag gehört (dann ist sie erst mit ihm erledigt) oder ob abhaken reicht.
// Fehlt es, entscheidet der Name, denn ältere Erinnerungen haben es nicht. um ist die erste Uhrzeit, ältere Einträge haben nur sie.
// tage: nur an diesen Wochentagen (0 ist Sonntag). am: nur einmal an diesem Tag, danach bleibt sie stehen, bis sie beantwortet ist.
// ab: seit wann es sie so gibt, damit eine um 15 Uhr angelegte für 8 Uhr erst morgen kommt.
// heute gilt nur für diesen Tag: aus für die ganze Erinnerung, fertig (abgehakt) und bis (Später) nur für die Uhrzeit um
globalThis.Erinnern = (() => {
  const Z = globalThis.Zyklus, gleich = s => String(s || '').trim().toLowerCase();
  const am = (tag, um) => { const d = Z.datum(tag), [h, m] = um.split(':'); d.setHours(+h, +m, 0, 0); return d; };
  const UM = /^([01]\d|2[0-3]):[0-5]\d$/, min = um => +um.slice(0, 2) * 60 + +um.slice(3), zwei = n => String(n).padStart(2, '0');
  // Alle Uhrzeiten eines Tages. Stündlich gilt nur zwischen von und bis, damit nachts Ruhe ist
  function zeiten({ stunden: s, zeiten: z, um }) {
    if (s) { const l = []; if (UM.test(s.von) && UM.test(s.bis) && s.alle >= 1) for (let m = min(s.von); m <= min(s.bis); m += Math.floor(s.alle) * 60) l.push(zwei(Math.floor(m / 60)) + ':' + zwei(m % 60)); return l; }
    return [...new Set((Array.isArray(z) ? z : [um]).filter(x => UM.test(x)))].sort();
  }
  const liste = meta => Object.entries(meta || {}).filter(([, x]) => x?.name && zeiten(x).length).map(([id, x]) => ({ ...x, id, um: zeiten(x)[0] })).sort((a, b) => a.um < b.um ? -1 : a.um > b.um ? 1 : a.name.localeCompare(b.name));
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
  const EINMAL = /^\d{4}-\d\d-\d\d$/;
  // Was jetzt dran ist, um sagt welche Uhrzeit, seit ab wann. Je Mittel höchstens eine: Ist die nächste Uhrzeit da, ist die vorige überholt
  function faellig(meta, log, jetzt = new Date()) {
    const tag = Z.tag(jetzt), je = new Map();
    for (const x of liste(meta)) { if (x.tage?.length && !x.tage.includes(Z.datum(tag).getDay())) continue; const einmal = EINMAL.test(x.am), k = einmal ? 'einmal ' + x.id : x.art === 'frei' ? 'frei ' + x.id : 'med ' + gleich(x.name); je.set(k, [...(je.get(k) || []), ...zeiten(x).map(um => ({ ...x, um, wann: am(einmal ? x.am : tag, um) }))]); }
    return [...je.values()].flatMap(plan => {
      plan.sort((a, b) => a.wann - b.wann);
      const i = plan.findLastIndex(p => p.wann <= jetzt), x = plan[i]; if (!x || x.ab && new Date(x.ab) > x.wann || x.art !== 'frei' && (x.am ? log.some(e => e.kind === 'med' && gleich(e.name) === gleich(x.name) && new Date(e.t) >= am(x.am, '00:00')) : erledigt(plan, schon(log, x.name, tag)).has(i))) return [];
      const h = x.heute?.tag === tag ? x.heute : {}; if (h.aus) return [];
      if (h.um && h.um !== x.um) return [{ ...x, seit: x.wann }]; // die Antwort galt einer früheren Uhrzeit
      return h.fertig || h.bis && new Date(h.bis) > jetzt ? [] : [{ ...x, seit: h.bis ? new Date(h.bis) : x.wann }];
    }).sort((a, b) => a.wann - b.wann);
  }
  const EINTRAG = /wie geht|wie fühl|gefühl|stimmung|befinden|eintrag|how are|how (do|am) i|feeling|mood|\blog\b|check.?in/i;
  const istEintrag = x => x.art !== 'med' && (x.eintrag ?? EINTRAG.test(x.name || ''));
  // Was in meta/erinnern steht, sobald x aus faellig abgehakt ist. null löscht eine einmalige, sonst gilt es nur für diese Uhrzeit
  const abgehakt = (x, jetzt = new Date()) => x.am ? null : { heute: { tag: Z.tag(jetzt), um: x.um, fertig: true, aus: null, bis: null } };
  // „Später“ heißt in einer Stunde, aber noch heute
  const spaeter = (jetzt = new Date()) => new Date(Math.min(+jetzt + 36e5, am(Z.tag(jetzt), '23:59')));
  return { liste, zeiten, schon, faellig, istEintrag, abgehakt, spaeter };
})();
