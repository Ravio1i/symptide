// Der Rückblick zum Mitnehmen: eine Seite zum Drucken oder Teilen für einen Termin.
// Sie zählt nur aus, was eingetragen ist. Kein Satz darüber, keine KI, nichts verlässt dabei das Gerät.
// Notizen, Mahlzeiten und Sex stehen nie darauf.
globalThis.Termin = (() => {
  const Z = globalThis.Zyklus, SPANNEN = { w4: 28, m3: 91 }, E = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const tage = n => n === 1 ? T`1 Tag` : T`${n} Tage`;
  // spanne: 'w4' für 4 Wochen, 'm3' für 3 Monate, immer bis heute. perioden nur, wenn der Zyklus an ist, sonst {}
  function zaehle(log, perioden, heute, spanne, istSupp = () => false) {
    const n = SPANNEN[spanne] || SPANNEN.w4, von = Z.plus(heute, 1 - n);
    const l = log.map(e => ({ ...e, tag: Z.tag(e.t) })).filter(e => e.tag >= von && e.tag <= heute), zaehlt = l.filter(e => ['symptom', 'stimmung', 'stuhl', 'med'].includes(e.kind));
    const sammle = art => { const m = new Map(); for (const e of l) if (e.kind === art && e.name) { const x = m.get(e.name) || { name: e.name, tage: new Set(), stark: new Set() }; x.tage.add(e.tag); if (e.level === 3) x.stark.add(e.tag); m.set(e.name, x); }
      return [...m.values()].map(x => ({ name: x.name, tage: x.tage.size, stark: x.stark.size })).sort((a, b) => b.tage - a.tage || b.stark - a.stark || (a.name < b.name ? -1 : 1)); };
    // Perioden, die im Zeitraum beginnen, mit ihren Tagen, soweit ein Ende eingetragen ist
    const zyklus = Z.starts(perioden).filter(s => s >= von && s <= heute).map(s => ({ beginn: s, tage: perioden[s]?.ende ? Z.abstand(s, perioden[s].ende) + 1 : null }));
    return { von, bis: heute, n, aktiv: new Set(zaehlt.map(e => e.tag)).size, eintraege: zaehlt.length, symptome: sammle('symptom'), med: sammle('med').filter(x => !istSupp(x.name)).map(({ name, tage }) => ({ name, tage })), supp: sammle('med').filter(x => istSupp(x.name)).map(({ name, tage }) => ({ name, tage })), zyklus };
  }
  // Die Seite. datum macht aus 2026-12-23 ein lesbares Datum, name ist nenne() der App. Alles andere sind feste Wörter und Zahlen
  function seite(d, datum, name = nenne) {
    const zeile = (links, rechts) => `<tr><th scope="row">${links}</th><td>${rechts}</td></tr>`, tabelle = (titel, l) => l.length ? `<h3>${titel}</h3><table>${l.join('')}</table>` : '';
    return `<article class="termin"><div class="tkopf"><svg class="twelle" viewBox="0 0 120 16" aria-hidden="true"><path d="M2 8Q16 -2 30 8T58 8T86 8T118 8"/></svg><b>Symptide</b></div>
<h2>${T`Für den Termin`}</h2><p>${T`${datum(d.von)} bis ${datum(d.bis)}`}</p><p>${T`Einträge an ${d.aktiv} von ${d.n} Tagen.`}</p>
${d.eintraege || d.zyklus.length ? '' : `<p>${T`In diesem Zeitraum ist nichts eingetragen.`}</p>`}${tabelle(T`Symptome und Gefühle`, d.symptome.map(x => zeile(E(name(x.name)), tage(x.tage) + (x.stark ? ', ' + T`${x.stark} stark` : ''))))}
${tabelle(T`Medikamente`, d.med.map(x => zeile(E(x.name), tage(x.tage))))}${tabelle(T`Supplements`, d.supp.map(x => zeile(E(x.name), tage(x.tage))))}${tabelle(T`Periode`, d.zyklus.map(x => zeile(T`Beginn ${datum(x.beginn)}`, x.tage ? tage(x.tage) : '')))}
<p class="tfuss">${T`Gezählt aus den Einträgen in Symptide. Keine Bewertung.`}</p></article>`;
  }
  return { SPANNEN, zaehle, seite };
})();
