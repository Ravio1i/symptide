// Oberfläche: Zeitstrahl, Kalender, Eintragen, Zyklus, Konto
(() => {
const db = Konto, Z = Zyklus, D = DATEN, $ = s => document.querySelector(s), app = $('#app'), blatt = $('#blatt');
const nachfrage = document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'nachfrage' }));
nachfrage.setAttribute('aria-labelledby', 'fragetitel');
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Je Sprache ein eigenes Format, erst beim Anzeigen gewählt
const fmt = o => { const f = {}; return d => (f[Sprachen.ist()] ||= new Intl.DateTimeFormat(Sprachen.gebiet(), o)).format(d); };
const uhr = fmt({ hour: '2-digit', minute: '2-digit' }), monat = fmt({ month: 'long' }), monatJahr = fmt({ month: 'long', year: 'numeric' }), monatK = fmt({ month: 'short' });
// Mit Jahr, sobald das Datum nicht in diesem Jahr liegt
const mitJahr = o => { const ohne = fmt(o), mit = fmt({ ...o, year: 'numeric' }); return d => (d.getFullYear() === new Date().getFullYear() ? ohne : mit)(d); };
const kurz = mitJahr({ weekday: 'short', day: 'numeric', month: 'short' }), langOhne = fmt({ day: 'numeric', month: 'long' }), lang = mitJahr({ day: 'numeric', month: 'long' }), knapp = mitJahr({ day: 'numeric', month: 'short' });
const vonBis = (a, b) => (a.slice(0, 4) === b.slice(0, 4) ? langOhne : lang)(Z.datum(a)) + ' ' + T`bis` + ' ' + lang(Z.datum(b));
const I = {
  ab: '<path d="M12 5v14M6 13l6 6 6-6"/>', achtung: '<path d="M12 4 2.8 19.5h18.4zM12 10v4.5M12 17v.01"/>', plus: '<path d="M12 5v14M5 12h14"/>', zu: '<path d="M6 6l12 12M18 6L6 18"/>', ab: '<path d="M12 5v14M6 13l6 6 6-6"/>', li: '<path d="M15 5l-7 7 7 7"/>', re: '<path d="M9 5l7 7-7 7"/>',
  stift: '<path d="M4 20l1-4.5L16.3 4.2a1.9 1.9 0 0 1 2.7 0l.8.8a1.9 1.9 0 0 1 0 2.7L8.5 19 4 20zM14.5 6l3.5 3.5"/>',
  konto: '<circle cx="12" cy="8.5" r="3.7"/><path d="M4.8 20c.8-3.8 3.6-5.6 7.2-5.6s6.4 1.8 7.2 5.6"/>',
  med: '<rect x="2.5" y="7.5" width="19" height="9" rx="4.5" transform="rotate(-35 12 12)"/><path d="M12 7.5v9" transform="rotate(-35 12 12)"/>',
  supp: '<path d="M12 20.500v-8M12 14.500c-4.500 0-6.500-2.500-6.500-6.500 4.500 0 6.500 2.500 6.500 6.500zM12 11.500c0-4.500 2-7.500 6.500-8 0 5-2 8-6.500 8z"/>',
  stuhl: '<path d="M8 3v4.500a2.500 2.500 0 0 0 2.500 2.500h4a2.750 2.750 0 0 1 0 5.500h-5a2.750 2.750 0 0 0 0 5.500H16"/>',
  trinken: '<path d="M5 8h11v7a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.500a2.500 2.500 0 0 1 0 5H16M8.500 2.500v2.500M12.500 2.500v2.500"/>',
  sex: '<path d="M12 20C6.500 16 3.500 12.700 3.500 9.200A4.300 4.300 0 0 1 12 7.600a4.300 4.300 0 0 1 8.500 1.600C20.500 12.700 17.500 16 12 20z"/>',
  aktiv: '<path d="M8 12h8M8 5.500v13M16 5.500v13M4.500 8.500v7M19.500 8.500v7M2 11v2M22 11v2"/>',
  krank: '<path d="M14 14.500V5a2.500 2.500 0 0 0-5 0v9.500a4.500 4.500 0 1 0 5 0zM11.500 9v8.500"/>',
  notiz: '<path d="M5 7h14M5 12h14M5 17h8"/>',
  essen: '<path d="M6 3v7a2.3 2.3 0 0 0 4.600 0V3M8.300 3v18M17.500 21V3c-2.300 1.500-3.800 4.500-3.800 8.300h3.800"/>',
  nochmal: '<path d="M4 12a8 8 0 1 0 2.600-5.900L4 8.500M4 4v4.500h4.500"/>',
  mikro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  fahrt: '<path d="M4.500 21L10 5M19.500 21L14 5M12 21v-3.500M12 13.500v-2.500M12 7.500V6"/>',
  erledigt: '<circle cx="12" cy="12" r="8.5"/><path d="M8.300 12.300l2.500 2.500 4.900-5.200"/>',
  birne: '<path d="M9 17.500h6M10 20.500h4"/><path d="M9 17.500c0-2.200-3-3.700-3-7.500a6 6 0 0 1 12 0c0 3.800-3 5.300-3 7.500"/>',
  lupe: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L20.500 20.500"/>',
  tropfen: '<path d="M12 3.500c3.500 4.300 5.500 7.200 5.500 10.200a5.500 5.500 0 0 1-11 0c0-3 2-5.900 5.500-10.200z"/>',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
// Fünf Gesichter von Lausig bis Super, in der feinen Linie der übrigen Icons. Voll gefärbt ist nur, was gewählt ist, und der Mond in der Fahrt
const MUND = ['M12 27.500c1-3.400 3-3.400 4 0s3 3.400 4 0 3-3.400 4 0 3 3.400 4 0', 'M13.500 27.500c3.500-4.600 9.500-4.600 13 0', 'M14 25.500h12', 'M13 23.500c3.700 4.800 10.300 4.800 14 0', 'M11.500 22c5 2 12 2 17 0-.8 5.300-3.900 8.200-8.500 8.200s-7.700-2.900-8.500-8.200z'];
const AUGEN = 'M14.500 14.500v1.500M25.500 14.500v1.500';
const gesicht = n => `<svg class="ge ge${n}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><path class="au" d="${AUGEN}"/><path d="${MUND[n - 1]}"/></svg>`;
const S = { da: false, tab: 'zeit', seite: 0, wahl: null, tage: 21, monat: null, leer: null, neu: null, code: null };
const heute = () => Z.tag(new Date()), neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// Ist Unslip in den Einstellungen aus, bleiben dessen Einträge gespeichert, zählen aber nirgends mit
const mitUnslip = () => meta('unslip').an !== false;
const liesLog = () => { const u = mitUnslip(); return db.sammlung('log').filter(e => e.t && !isNaN(new Date(e.t)) && (u || !e.id.startsWith('unslip-'))).sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : a.id < b.id ? -1 : 1); };
// Sortiert wird nur, wenn sich etwas geändert hat. Jeder bekommt seine eigene Liste
let logStand = null, logListe = [];
const log = () => { if (logStand !== db.stand()) { logListe = liesLog(); logStand = db.stand(); } return [...logListe]; };
// Alle Krankheiten zum Anzeigen. Die aus Unslip ist berechnet und steht nie in meta/krank, darum schreiben alle Knöpfe weiter dorthin
let krStand = null, krUnslip = null;
const krankAlle = () => { if (!meta('unslip').krank || syncStand('unslip') !== 'an') return meta('krank'); if (krStand !== db.stand()) { krUnslip = Krank.ausUnslip(log()); krStand = db.stand(); } return { ...meta('krank'), unslip: krUnslip }; };
// metaFest: In der Fahrt wird für jeden Tag die Phase gefragt. Damit dann nicht jedes Mal alle Einträge durchsucht werden, gilt dort der Stand vom Start
let metaFest = null;
const liesMeta = k => { const { id, ...d } = db.sammlung('meta').find(d => d.id === k) || {}; return d; };
const meta = k => metaFest ? metaFest[k] ||= liesMeta(k) : liesMeta(k);
const mitZyklus = () => !!meta('zyklus').an, perioden = () => meta('perioden');
// Schwangerschaft: lauf ist der Termin, solange der Modus an ist. Frühere bleiben als Zeitraum, damit sie nicht als Zyklus zählen
const G = Schwanger, lauf = () => meta('schwanger').lauf?.termin || null, zeiten = () => G.zeiten(meta('schwanger'));
const imLauf = t => { const l = lauf(); return !!l && t >= G.beginn(l); };
// Eingetragene Periodentage bleiben sichtbar, auch wenn die Woche ab dort zählt
function phase(t) {
  const v = zeiten(), p = mitZyklus() ? Z.phase(perioden(), t, v) : null, l = lauf(), s = l && G.stand(l, t);
  if (p?.art === 'm') return p;
  if (s && t <= heute()) return { art: 's', ...s };
  return v.some(x => x.ende && !x.aus && t >= x.beginn && t <= x.ende) ? { art: 'w' } : p;
}
const nah = t => t === heute() || Z.abstand(t, heute()) === 1; // heißt Heute oder Gestern
const titelTag = t => { const n = Z.abstand(t, heute()); return n === 0 ? T`Heute` : n === 1 ? T`Gestern` : knapp(Z.datum(t)); };
const dauer = min => { const h = Math.floor(min / 60), m = Math.round(min % 60); return min >= 2880 ? T`${Math.floor(min / 1440)} Tage Pause` : min >= 1440 ? T`1 Tag Pause` : !h ? T`${m} Min Pause` : m ? T`${h} Std ${m} Pause` : T`${h} Std Pause`; };
// Klare Aufzählung ohne KI trennen: Käse, 2 Eier und Butter. max = Wörter je Stück, bei mehr ist es ein Satz und es kommt null
const einzeln = l => [...new Map(l.map(x => [x.toLowerCase(), x])).values()];
const trenne = (text, max = 1) => {
  const en = Sprachen.ist() === 'en';
  const l = text.split(en ? /[,;\n]+|\s(?:und|mit|and|with)\s/i : /[,;\n]+|\s(?:und|mit)\s/i).map(x => x.trim().replace(/[.!]$/, '')).filter(x => x && !/^(und|mit|dazu|dann|danach|noch|später)$/i.test(x) && !(en && /^(and|with|then|later|also)$/i.test(x)));
  return l.length && l.every(x => x.replace(/^\d+\s+/, '').split(/\s+/).length <= max) ? einzeln(l.map(x => x[0].toUpperCase() + x.slice(1))) : null;
};
const essen = e => e.teile?.length ? e.teile : trenne(e.name, /[,;\n]/.test(e.name) ? 3 : 1) || [e.name];
// 90 wird „1 Std 30“, 45 wird „45 Min“
const wieLange = min => { const h = Math.floor(min / 60), m = Math.round(min % 60); return !h ? T`${m} Min` : m ? T`${h} Std ${m}` : T`${h} Std`; };
const wort = e => e.kind === 'aktiv' ? nenne(e.name) + (e.min ? ' ' + wieLange(e.min) : '') : e.kind === 'stuhl' ? T`Verdauung` : e.kind === 'sex' ? T`Sex` : e.kind === 'stimmung' ? T(D.stimmen[e.level - 1][0]) : e.kind === 'essen' ? essen(e).join(', ') : e.kind === 'symptom' ? nenne(e.name) : e.kind === 'notiz' ? Tagebuch.ist(e) ? T`Tagebuch` : T`Notiz` : e.name;
const schein = e => e.kind === 'stimmung' ? D.stimmen[e.level - 1][1] : e.side === 'g' && D.stimmung[e.name];

// Sterne: jede Ebene liegt doppelt untereinander, damit das Driften nahtlos ist
(() => {
  const b = Math.max(innerWidth, 520), h = Math.max(innerHeight, screen.height || 0, 844), dichte = Math.min(3, b * h / 330000);
  document.documentElement.style.setProperty('--hoch', h);
  for (const [k, n, a, z] of [['.s1', 70, .36, .54], ['.s2', 26, .54, .45]]) {
    const l = [];
    for (let i = 0; i < n * dichte; i++) { const x = Math.random() * b | 0, y = Math.random() * h | 0, w = (a + Math.random() * z).toFixed(2); for (const d of [0, h]) l.push(`${x}px ${y + d}px 0 0 color-mix(in srgb,var(--hell) ${Math.round(w * 100)}%,transparent)`); }
    $(k).style.boxShadow = l.join();
  }
})();

// Breite Fenster: Die Wellen reichen von Rand zu Rand, ihre Berge bleiben so breit wie am Handy
const breite = () => innerWidth > 520 ? (innerWidth + 80) / 520 : 1; // 40 Pixel Überstand je Seite, wie in app.css
// Das Meer folgt dem Mond, wie am Strand: bei Neumond und Vollmond höher, bei Halbmond flacher. Die Wellen der Tage bleiben davon frei, ihre Höhe zeigt den Aufruhr
let meerJetzt = '';
function meer() {
  const mal = Math.max(1, Math.round(innerWidth / 520)), m = $('#meer'), f = S.da && meta('start').gezeiten !== false ? Math.round(Mond.flut(Mond.alter(Date.now())) * 50) / 50 : null, neu = mal + '|' + f;
  if (neu === meerJetzt) return; meerJetzt = neu;
  m.innerHTML = Wellen.meer(mal, f === null ? 1 : .4 + 1.4 * f); m.style.setProperty('--mal', mal); m.style.setProperty('--flut', f === null ? '0px' : Math.round(60 * f - 26) + 'px');
}
meer();
let wellenBreite = breite(), breiter;
addEventListener('resize', () => { clearTimeout(breiter); breiter = setTimeout(() => { if (breite() === wellenBreite) return; wellenBreite = breite(); meer(); if ($('#strahl')) zeitstrahl(); }, 200); });

// Himmel: Grundfarbe aus der Phase des Tages, Schein aus dem letzten Gefühl der sechs Stunden davor
let himmelJetzt = '';
// Oder aus dem, was die Person mitlaufen lässt (himmel.js)
const himmelArt = () => Himmel.art(meta('start').himmel, mitZyklus() || !!lauf());
let laStand = null, laJe = {};
const stimmungJe = l => Object.fromEntries(l.filter(e => e.kind === 'stimmung').map(e => [Z.tag(e.t), e.level]));
// In der Fahrt gilt auch hier der Stand vom Start, sonst passten Himmel und Einträge nicht zusammen, wenn ein anderes Gerät etwas ändert
const letzteStimmung = t => { if (metaFest?.laune) return metaFest.laune[t]; if (laStand !== db.stand()) { laStand = db.stand(); laJe = stimmungJe(log()); } return laJe[t]; };
const mitlauf = (t, art = himmelArt()) => Himmel.tag(art, t, art === 'stimmung' ? letzteStimmung(t) : 0);
const grund = (t, p = phase(t), art) => mitlauf(t, art)?.f || zyklusGrund(t, p);
const zyklusGrund = (t, p) => p?.art === 's' ? D.schwanger[p.drittel - 1] : D.phasen[p?.art] || (imLauf(t) ? D.schwanger[2] : D.phasen.l);
function faerbe(neu) {
  if (neu.join() === himmelJetzt) return;
  himmelJetzt = neu.join(); const s = document.documentElement.style;
  s.setProperty('--bg', neu[0]); s.setProperty('--ac', neu[1]); s.setProperty('--glow', neu[2]);
  if (!Schloss.zu()) $('meta[name=theme-color]').content = neu[0]; // die Farbe verrät die Phase
}
// Nachtmodus (nacht.js): gilt je Person, auch in der Fahrt mit dem neuesten Stand (liesMeta), bei „Abends“ entscheidet die Uhr dieses Geräts. Sagt, ob sich gerade etwas geändert hat
const nachtUhr = (d = new Date()) => [d.getHours(), d.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
function nacht() {
  if (!Nacht.setze(Nacht.gilt(liesMeta('nacht'), nachtUhr()))) return false;
  himmelJetzt = ''; himmel();
  return true;
}
function himmel(t = heute(), l = null) {
  const p = phase(t), f = grund(t, p), ist = t === heute(), bis = Date.now();
  const g = (l || log()).findLast(e => schein(e) && (ist ? bis - new Date(e.t) < 216e5 && new Date(e.t) <= bis : Z.tag(e.t) === t));
  if (!Fahrt.offen()) faerbe([f[0], f[1], g ? schein(g) : f[1]]); // in der Drift gilt deren Tag, auch wenn dahinter neu gezeichnet wird
  return p;
}

let toastWeg;
function toast(text, knopf, tun) {
  const t = $('#toast'); t.innerHTML = `<span>${E(text)}</span>${knopf ? `<button type="button">${E(knopf)}</button>` : ''}`;
  (blatt.open ? blatt : document.body).append(t); // über dem offenen Blatt sichtbar
  if (knopf) t.querySelector('button').onclick = () => { t.classList.remove('da'); tun(); };
  requestAnimationFrame(() => t.classList.add('da')); clearTimeout(toastWeg); toastWeg = setTimeout(() => t.classList.remove('da'), knopf ? 6000 : 3000);
}

// Eigene Bubble oben rechts, in Timeline und Kalender an derselben Stelle
// Darin der Mond, wie er heute am Himmel steht. Kurz antippen öffnet das Profil, lange drücken die Mondphasen
const ichInnen = () => Mond.bild(Mond.alter(Date.now()));
// Glas mit Lichtbrechung. Einen SVG-Filter auf den Hintergrund wendet nur Chromium an, erkennbar an userAgentData. Alle anderen zeigen Unschärfe
(function glas() {
  if (!navigator.userAgentData) return;
  const n = 132, c = Object.assign(document.createElement('canvas'), { width: n, height: n });
  c.getContext('2d').putImageData(new ImageData(Wellen.linse(n), n), 0, 0);
  document.body.insertAdjacentHTML('beforeend', `<svg class="vh" width="0" height="0" aria-hidden="true"><filter id="linse" x="0" y="0" width="44" height="44" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="44" height="44" result="karte"/><feGaussianBlur in="SourceGraphic" stdDeviation=".6" result="bild"/><feDisplacementMap in="bild" in2="karte" scale="26" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  document.documentElement.classList.add('bricht');
})();
const ichBubble = () => `<button type="button" class="ich" data-konto aria-label="${T`Einstellungen`}">${ichInnen()}</button>`;

/* ---------- Zeitstrahl ---------- */
const nav = () => `<nav class="seg" aria-label="${T`Hauptnavigation`}">${[['zeit', T`Timeline`], ['kal', T`Kalender`], ['wissen', T`Wissen`]].map(([k, n]) => `<button type="button" data-tab="${k}"${S.tab === k ? ' class="on" aria-current="page"' : ''}>${n}</button>`).join('')}</nav>`;
const st = n => `<span class="st" role="img" aria-label="${T(D.stark[n - 1])}">${[1, 2, 3].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
// Nur was angetippt wurde, etwa Geschützt und Viel Lust
// Angaben zum Antippen, im Blatt und beim freien Sprechen
const sexReihen = (e, attr) => Object.entries(D.sex).map(([k, [titel, l]]) => `<div class="gr" role="group" aria-label="${T(titel)}"><div class="lab">${T(titel)}</div><div class="reihe drei">${l.map(([w, n]) => `<button type="button" class="c${e[k] === w ? ' on' : ''}" ${attr}${k} ${w}" aria-pressed="${e[k] === w}">${T(n)}</button>`).join('')}</div></div>`).join('');
const sexWorte = e => Object.entries(D.sex).flatMap(([k, [, l]]) => l.filter(x => x[0] === e[k]).map(x => T(x[2])));
// Kompakt eine Zeile je Eintrag. Alles Weitere steht im aufgeklappten Teil
function mehr(e) {
  const chips = l => `<span class="bissen">${l.map(x => `<b>${E(x)}</b>`).join('')}</span>`;
  return `<span class="auf"><span><span class="drin"><span class="wie"><span class="num">${uhr(new Date(e.t))}</span>${e.level && e.kind === 'symptom' ? st(e.level) + T(D.stark[e.level - 1]) : ''}</span>${e.kind === 'stuhl' ? `<span>${typName(e.typ)}: ${E(typText(e.typ))}</span>` : ''}${e.kind === 'essen' && (e.art || essen(e).length > 1) ? chips(essen(e)) : ''}${e.kind === 'sex' && sexWorte(e).length ? chips(sexWorte(e)) : ''}${e.tags ? chips(e.tags) : ''}${e.note && !Tagebuch.ist(e) ? `<span class="text">${E(e.note)}</span>` : ''}</span></span></span>`;
}
// Der Tipp hängt unter dem offenen Eintrag und ist ein eigener Knopf ins Wissen
const tippZu = e => {
  if (Tagebuch.ist(e)) return buchKarte(e);
  const n = buecher.get(e.id), m = n?.marken.find(m => m.id === e.id), s = m && Tagebuch.satz(n.note, m).map(E);
  return tippWissen(e) + (s ? `<button type="button" class="tipp" data-imbuch="${E(e.id)}"><span>„${s[0]}<strong>${s[1]}</strong>${s[2]}“</span><b>${T`Im Tagebuch zeigen`}</b></button>` : ''); };
// Unter dem offenen Eintrag: ein Knopf für den Tipp, einer zum Sternbild, einer zu allen Einträgen derselben Sache. Der Tipp selbst erscheint erst beim Antippen
const hatStern = e => Sterne.von({ sterne: [] }, e, e.kind === 'essen' ? essen(e) : undefined).length;
const hatLupe = e => !['notiz', 'erledigt'].includes(e.kind) && sucheTeile(e).length > 0;
const knoepfe = (e, tipp) => tipp || hatStern(e) || hatLupe(e) ? `<span class="eknopf">${tipp ? `<button type="button" class="rund rahmen" data-tippauf="${E(e.id)}" aria-expanded="${S.tipp === e.id}" aria-label="${T`Tipp`}">${icon('birne')}</button>` : ''}${hatStern(e) ? `<button type="button" class="rund rahmen" data-ehimmel="${E(e.id)}" aria-label="${T`Was oft dazu kommt`}"><svg class="i stz" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${Sterne.spitz(10)}"/></svg></button>` : ''}${hatLupe(e) ? `<button type="button" class="rund rahmen" data-esuche="${E(e.id)}" aria-label="${T`Alle Einträge`}">${icon('lupe')}</button>` : ''}</span>` : '';
const tippVon = e => imLauf(Z.tag(e.t)) && G.warnung(e) ? { zu: G.ZEICHEN, text: T`Das kann in der Schwangerschaft ein Warnzeichen sein.`, ernst: true } : Nachschlag.tipp(e);
const wissenKarte = t => `<button type="button" class="tipp${t.ernst ? ' ernst' : ''}" data-wissen="${E(t.zu)}"><span>${E(t.text)}</span><b>${T`Mehr dazu`}</b></button>`;
const tippWissen = e => {
  // Nur abgehakt, obwohl ein Eintrag dazugehört
  if (e.kind === 'erledigt') return Erinnern.istEintrag(e) ? `<button type="button" class="tipp" data-nachtragen="${E(e.id)}"><span>${T`Dazu ist noch nichts eingetragen.`}</span><b>${T`Jetzt nachtragen`}</b></button>` : '';
  const t = tippVon(e); return knoepfe(e, t && !t.ernst) + (t && (t.ernst || S.tipp === e.id) ? wissenKarte(t) : ''); }; // Warnungen stehen immer da
// Zeigt den Tipp unter den Knöpfen und nimmt ihn wieder weg
function tippAuf(k) {
  const e = log().find(e => e.id === k.dataset.tippauf), t = e && tippVon(e); if (!t) return;
  const auf = S.tipp !== e.id, z = k.parentNode; S.tipp = auf ? e.id : null; k.setAttribute('aria-expanded', auf);
  if (!auf) return z.parentNode.querySelector('.tipp[data-wissen]')?.remove();
  z.insertAdjacentHTML('afterend', wissenKarte(t)); z.nextElementSibling.scrollIntoView({ block: 'nearest', behavior: ruhig() ? 'auto' : 'smooth' });
}
const stift = e => `<button type="button" class="rund rahmen stift" data-edit="${E(e.id)}" aria-label="${T`${E(wort(e))} bearbeiten`}">${icon('stift')}</button>`;
// Der Anfang eines längeren Textes in einer Zeile, den Rest kürzt app.css
const anfang_ = t => String(t ?? '').slice(0, 120).replace(/\s+/g, ' ').trim();
// Die Seite, die gerade vorn ist, und die Namen der Supplements. Beides gilt für ein Zeichnen, sonst suchte jeder Eintrag erneut in den Einstellungen
let dimJetzt = D.vorn, suppJetzt = {};
const istSupp = name => { const k = mittelKey(name); return Object.hasOwn(suppJetzt, k) && suppJetzt[k] === true; };
function merkeDim() { buecher = Tagebuch.woher(log()); suppJetzt = meta('supplemente'); dimJetzt = D.an(meta('seiten')).find(x => x.id === S.seite) || D.vorn; S.seite = dimJetzt.id; } // vorn, falls es die Seite nicht mehr gibt
const mitPerioden = (l, x, ab) => x.l === 'per' || x.r === 'per' ? [...l, ...D.perTage(perioden(), ab, heute())].sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0) : l;
// Der Faden zum Tagebuch, Stück für Stück je Zeile: So passt er immer, auch wenn ein Eintrag aufklappt oder umbricht
const fadenStueck = f => { const x = s => 16 + 11 * s, svg = (k, d) => `<svg class="tbf ${k}" data-tb="${E(f.buch)}" viewBox="0 0 32 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
  return !f.eigen ? svg('ganz', `M${x(f.oben)} 0V100`) : (f.oben ? svg('oben', `M${x(f.oben)} 0C${x(f.oben)} 60 16 55 16 100`) : '') + (f.unten ? svg('unten', `M16 0C16 45 ${x(f.unten)} 40 ${x(f.unten)} 100`) : ''); };
// Ist ein Tagebuch oder ein Eintrag daraus offen, leuchtet sein Faden, und was nicht dazugehört, tritt zurück
function fadenAn() {
  const n = S.wahl && (buecher.get(S.wahl)?.id || S.wahl);
  for (const z of app.querySelectorAll('#strahl .z:has(.tbf)')) { let an = false; for (const f of z.querySelectorAll('.tbf')) { const da = f.dataset.tb === n; f.classList.toggle('an', da); an ||= da; } z.classList.toggle('fremd', an && buecher.get(z.dataset.id)?.id !== n && z.dataset.id !== n); }
}
function zeile(e, ab, erst, x = dimJetzt, fd = []) {
  // Gedreht steht nur die Dimension der Seite links und rechts, alles andere bleibt als Punkt auf der Linie
  const o = x.id === 0 ? null : D.ort(e, x, istSupp);
  if (o === '') return `<div class="z punkt${erst ? ' erst' : ''}" data-id="${E(e.id)}"><span class="bead"></span></div>`;
  if (e.kind === 'periode') return `<div class="z ab${ab}${erst ? ' erst' : ''}" data-id="${E(e.id)}"><span class="platz ${o === 'g' ? 'pg' : 'pk'}"><button type="button" class="chip ${o}" data-zyklus><span class="kz">${icon('tropfen')}<span>${T`Periode`}</span><small>${T`Tag ${e.nr}`}</small></span></button></span><span class="bead"></span></div>`;
  const w = S.wahl === e.id, g = o ? o === 'g' : e.side === 'g', name = wort(e), eigen = ['symptom', 'stuhl', 'unslip'].includes(e.kind), teil = eigen || !!o, lv = eigen && e.level ? ' lv' + +e.level : ''; // Einheiten aus Unslip stehen auf der Körper-Seite
  const amFaden = fd.some(f => f.eigen), nurFaden = amFaden && e.kind !== 'notiz' && !e.note && !e.tags;
  const zeit = `<small><span class="num">${uhr(new Date(e.t))}</span>${nurFaden ? `<span class="vh">${T`aus dem Tagebuch`}</span>` : e.kind !== 'notiz' && (e.note || e.tags || buecher.has(e.id)) ? `<span class="hat" role="img" aria-label="${e.note ? T`mit Notiz` : e.tags ? T`mit Details` : T`aus dem Tagebuch`}">${icon('notiz')}</span>` : ''}</small>`;
  const bild = e.kind === 'stimmung' ? gesicht(e.level) : eigen ? '' : icon(bildVon(e));
  const kopf = e.kind === 'essen' ? `${e.art ? `<span class="art">${E(T(e.art))}</span>` : ''}<span class="was${e.art ? ' leise' : ''}${e.art || essen(e).length > 1 ? ' zu' : ''}">${E(name)}</span>`
    : e.kind === 'stuhl' && o && Number.isInteger(+e.typ) ? `<span class="art">${name}</span><span class="was leise zu">${T(D.bristolKurz[e.typ - 1])}</span>`
    : e.kind === 'notiz' ? `<span class="art">${name}</span><span class="was leise zu">${E(anfang_(e.note))}</span>` : `<span>${E(name)}${e.dose ? ' ' + E(e.dose) : ''}</span>`;
  return `<div class="z ab${ab}${erst ? ' erst' : ''}${amFaden ? ' tbz' : ''}" data-id="${E(e.id)}">${fd.map(fadenStueck).join('')}<span class="platz ${teil ? (g ? 'pg' : 'pk') + lv : 'pm'}"><button type="button" class="${teil ? `chip ${g ? 'g' : 'k'}${lv}${Math.max(...name.split(/\s/).map(x => x.length)) > 11 ? ' lang' : ''}` : 'tag mitte eintrag'}${w ? ' wahl' : ''}${S.neu?.includes(e.id) ? ' neu' : ''}" data-e="${E(e.id)}" aria-expanded="${w}"><span class="kz">${bild}${kopf}${zeit}</span>${w ? mehr(e) : ''}</button>${w ? stift(e) + tippZu(e) : ''}</span>${teil ? '<span class="bead"></span>' : ''}</div>`;
}
// Tagebuch: der Text mit seinen Stellen (tagebuch.js). Jede Art hat eine Farbe, ein Zeichen davor und einen Strich darunter, damit es nicht nur an der Farbe hängt.
// buecher sagt, aus welchem Tagebuch ein Eintrag kommt, und gilt wie dimJetzt für ein Zeichnen
let buecher = new Map();
const markFarbe = e => e.kind === 'symptom' ? e.side === 'g' ? 'g' : 'k' : e.kind === 'med' ? mittelArt(e.name) : e.kind, markBild = e => ['symptom', 'stimmung'].includes(e.kind) ? dimBild(e.kind === 'stimmung' ? 'stimmung' : markFarbe(e)) : icon(bildVon(e));
// hol: Kennung einer Marke → Eintrag. worte: Auch Unmarkiertes lässt sich antippen, wortAn ist das gewählte. Das Zeichen bricht nicht vom ersten Wort weg
function markiert(text, marken, hol, { worte, wortAn, an, vor } = {}) {
  let n = 0; // Von den Wörtern ist nur eins mit Tab zu erreichen, die Pfeiltasten führen zu den anderen
  return Tagebuch.stuecke(text, marken.filter(m => hol(m.id))).map(s => {
    if (!s.ids) return worte ? s.text.replace(/[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu, (w, p) => /^[\p{L}\p{N}]/u.test(w) ? `<span class="w${wortAn === s.von + p ? ' an' : ''}" data-w="${s.von + p}" role="button" tabindex="${wortAn === s.von + p || wortAn === undefined && !n++ ? 0 : -1}">${w}</span>` : E(w)) : E(s.text);
    const l = s.ids.map(hol), erst = s.text.match(/^\S+/)?.[0] || '';
    return `<span class="mk${s.ids.includes(an) ? ' an' : ''}${vor?.(l[0]) ? ' vor' : ''}" role="button" tabindex="0" data-mk="${E(s.ids.join(' '))}" data-fa="${markFarbe(l[0])}" aria-label="${T`${E(s.text)}, Eintrag ${E(l.map(wort).join(', '))}`}"><span class="nb">${markBild(l[0])}${E(erst)}</span>${E(s.text.slice(erst.length))}</span>`;
  }).join('');
}
const buchText = n => { const da = new Map(log().map(e => [e.id, e])); return `<div class="btext">${markiert(n.note, n.marken || [], id => da.get(id))}</div>`; };
const buchKarte = n => `<div class="tbuch">${buchText(n)}${log().filter(e => e.kind === 'notiz').length > 1 ? `<button type="button" class="link" data-buchalle>${T`Alle Tage lesen`}</button>` : ''}</div>`;
// Alle Texte untereinander, das Neueste zuerst. Eine Stelle führt zu ihrem Eintrag im Zeitstrahl
function buchBlatt(n = 30) {
  const l = log(), texte = l.filter(e => e.kind === 'notiz' && e.note).reverse(); B = null; profil = true; stufe = zu;
  oeffne(T`Tagebuch`, '', texte.slice(0, n).map(e => { const g = l.findLast(x => x.kind === 'stimmung' && Z.tag(x.t) === Z.tag(e.t))?.level; return `<section class="btag"><h3 class="h3">${g ? gesicht(g) : ''}<span>${titelTag(Z.tag(e.t))}</span> <small class="cap num">${uhr(new Date(e.t))}</small></h3>${buchText(e)}</section>`; }).join('') + (texte.length > n ? `<button type="button" class="c" data-buchmehr="${n + 30}">${T`Mehr zeigen`}</button>` : ''));
}
// Führt zu einem Eintrag im Zeitstrahl, klappt ihn auf und lässt ihn kurz leuchten. Auf der vorderen Seite steht alles
function zumEintrag(ids) {
  const e = log().find(e => ids.includes(e.id)), hol = id => app.querySelector(`#strahl [data-e="${CSS.escape(id)}"]`); if (!e) return;
  if (blatt.open) { nachher = `[data-e="${CSS.escape(e.id)}"]`; zu(); }
  if (S.tab !== 'zeit' || S.seite !== D.vorn.id || !hol(e.id)) { S.seite = D.vorn.id; springe(Z.tag(e.t)); }
  if (S.wahl !== e.id && hol(e.id)) klappe(e.id);
  for (const id of ids) { const z = hol(id)?.closest('.z'); if (z) { z.classList.remove('blitz'); z.offsetWidth; z.classList.add('blitz'); } }
  const k = hol(e.id), s = $('#strahl'); if (!k) return;
  k.focus({ preventScroll: true }); if (s.scrollHeight > s.clientHeight) k.closest('.z').scrollIntoView({ block: Tagebuch.ist(e) ? 'nearest' : 'center', behavior: ruhig() ? 'auto' : 'smooth' });
}
function imTagebuch(id) { const n = buecher.get(id); if (!n) return; zumEintrag([n.id]); app.querySelectorAll('.tbuch .mk').forEach(x => x.classList.toggle('an', x.dataset.mk.split(' ').includes(id))); }
// Auf- und Zuklappen ohne neu zu zeichnen, damit es weich läuft und nichts springt
function klappe(id) { klappeUm(id); fadenAn(); }
function klappeUm(id) {
  const hol = x => x && document.querySelector(`[data-e="${CSS.escape(x)}"]`), alt = hol(S.wahl), auf = S.wahl !== id && hol(id), e = auf && log().find(x => x.id === id);
  if (alt) { alt.classList.remove('wahl'); alt.setAttribute('aria-expanded', false); alt.parentNode.querySelectorAll('.stift,.eknopf,.tipp,.tbuch').forEach(x => x.remove()); }
  S.tipp = null; S.wahl = e ? id : null; if (!e) return;
  if (!auf.querySelector('.auf')) auf.insertAdjacentHTML('beforeend', mehr(e));
  auf.offsetWidth; auf.classList.add('wahl'); auf.setAttribute('aria-expanded', true); auf.parentNode.insertAdjacentHTML('beforeend', stift(e) + tippZu(e));
  setTimeout(() => { if (S.wahl === id) auf.parentNode.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 280);
}
// Hohe Welle heißt heftiger Tag, flache heißt ruhiger, wie in der Fahrt. Vorn zeigt sie auch, ob es am Körper oder am Gefühl lag
function welle(t, l) {
  const a = D.aufruhr(l), laune = l.findLast(e => e.kind === 'stimmung')?.level || null, g = l.findLast(schein);
  const last = seite => l.reduce((n, e) => n + ((e.side === 'g' ? 'g' : 'k') === seite ? D.last(e, laune) : 0), 0);
  return Wellen.tag(a, ...(S.seite ? [1, 1] : Wellen.anteile(last('k'), last('g'))), Z.datum(t).getDate(), g ? schein(g) : '', breite());
}
function fluss(l) {
  const jetzt = Date.now(), ab = S.tage >= 9999 ? '' : Z.plus(heute(), -S.tage), p = mitZyklus() ? perioden() : {};
  const sicht = mitPerioden(l.filter(e => Z.tag(e.t) >= ab), mitZyklus() ? dimJetzt : D.vorn, ab), je = {};
  for (const e of sicht) (je[Z.tag(e.t)] ||= []).push(e);
  for (const s of Z.starts(p)) for (const x of [s, p[s].ende]) if (x && x >= ab && x <= heute()) je[x] ||= [];
  const kr = Krank.zeiten(krankAlle()); for (const t of Krank.grenzen(krankAlle())) if (t >= ab && t <= heute()) je[t] ||= [];
  if (S.leer) je[S.leer] ||= [];
  const l_ = lauf(), woche = t => { const w = l_ && G.stand(l_, t); return w?.neu && w.woche > 1 ? w.woche : 0; };
  if (l_ && sicht.length) for (let t = Z.tag(sicht[0].t); t <= heute(); t = Z.plus(t, 1)) if (woche(t)) je[t] ||= [];
  const tage = Object.keys(je).sort(), hoehen = []; let h = '', erst = true, hoch = 0;
  // Jeder Tag ist ein eigener Block, gezeichnet wird er erst in Sichtweite. Bis dahin gilt die geschätzte Höhe hoch
  const mitte = (t, k, inhalt) => { h += `<div class="z ab3${erst ? ' erst' : ''}">${inhalt}</div>`; erst = false; hoch += 64; };
  for (const t of tage) {
    const ruhig = t === S.leer && !je[t].length;
    h += `<div class="tagb" data-tag="${t}">${kr.filter(x => x.von <= t && t <= (x.bis || heute())).map(x => Krank.flut(krankAlle(), x, t, heute())).join('')}`; hoch = 0;
    if (t !== heute() || tage.length > 1) mitte(t, '', `${welle(t, je[t])}<div class="tag mitte tagw" id="t-${t}">${t === heute() ? T`Heute` : (nah(t) ? titelTag(t) + ', ' : '') + kurz(Z.datum(t))}</div>`);
    if (woche(t)) mitte(t, '', `<button type="button" class="tag mitte wo" data-schwanger>${T`${woche(t)}. Woche beginnt`}</button>`);
    if (ruhig) mitte(t, '', `<button type="button" class="tag mitte" data-am="${t}">${icon('plus')}${T`Nichts eingetragen. Nachtragen?`}</button>`);
    const s_ = Z.starts(p);
    if (s_.includes(t)) mitte(t, '', `<button type="button" class="tag mitte per" data-zyklus>${icon('tropfen')}${T`Periode beginnt`}</button>`);
    const krMarke = (x, text) => mitte(t, '', `<button type="button" class="tag mitte kra" data-krauf="${E(x.id)}">${icon('krank')}${text}</button>`);
    for (const x of kr) if (x.von === t && x.id !== 'unslip') krMarke(x, x.schub ? T`${E(nenne(x.name))}: Schub beginnt` : T`${E(nenne(x.name))} beginnt`);
    const fd = S.seite === D.vorn.id ? Tagebuch.faeden(je[t]) : null; // gedreht sind die Einträge anders verteilt, dort bleibt das kleine Zeichen
    je[t].forEach((e, i) => {
      const min = i ? (new Date(e.t) - new Date(je[t][i - 1].t)) / 6e4 : 60;
      const ab = min < 20 ? 0 : min < 75 ? 1 : min < 200 ? 2 : min < 420 ? 3 : 4;
      h += zeile(e, ab, erst, dimJetzt, fd?.get(e.id)); erst = false; hoch += S.seite && !D.ort(e, dimJetzt, istSupp) ? 11 : (e.level > 2 && e.kind === 'symptom' ? 32 : S.seite || ['symptom', 'stuhl', 'unslip'].includes(e.kind) ? 30 : e.kind === 'stimmung' ? 28 : 26) + [8, 14, 24, 38, 54][ab];
    });
    if (s_.some(s => p[s].ende === t && s !== t)) mitte(t, '', `<button type="button" class="tag mitte per" data-zyklus>${icon('tropfen')}${T`Periode endet`}</button>`);
    for (const x of kr) if (x.bis === t) krMarke(x, x.schub ? T`${E(nenne(x.name))}: Schub vorbei` : T`${E(nenne(x.name))} vorbei`);
    h += '</div>'; hoehen.push(hoch);
  }
  const letzter = l.findLast(e => new Date(e.t) <= jetzt), pause = letzter ? (jetzt - new Date(letzter.t)) / 6e4 : 0;
  const zack = pause >= 60 ? `<div class="zack"><svg aria-hidden="true" width="40" height="64" viewBox="0 0 40 64"><path d="M20 0v4C20 12 8 10 8 18S32 24 32 32 8 38 8 46s12 6 12 14v4"/></svg><span class="cap num" id="pause">${dauer(pause)}</span></div>` : h ? '<div class="faden"></div>' : '';
  const leer = l.length ? '' : `<div class="leer"><h2 class="h2">${T`Wie geht es dir gerade?`}</h2><p class="body">${T`Tippe auf das Plus. Was du einträgst, reiht sich hier auf.`}</p></div>`;
  return { html: h.replace(/(.*)<div class="z /s, zack ? '$1<div class="z kurz ' : '$1<div class="z ') + leer + zack, zacke: pause >= 60, hoehen };
}
let zacke = false, gezeichnet = 0;
// war: Höhen von vor dem Neuzeichnen, genauer als die Schätzung
const schaetze = (l, war = {}) => $('#fluss').querySelectorAll('.tagb').forEach((b, i) => { b.style.containIntrinsicSize = `auto ${war[b.dataset.tag] || l[i]}px`; });
const bloecke = () => $('#strahl').querySelectorAll('#fluss>[data-tag]');
// Misst die Blöcke rund um b genau, dann ändert sich beim Zeichnen nichts mehr und das Bild bleibt stehen
function messe(b) {
  const z = [...bloecke()].filter(x => x.matches('.tagb')), i = z.indexOf(b), l = z.slice(Math.max(0, i - 10), i + 6);
  for (const x of l) x.style.contentVisibility = 'visible';
  const h = l.map(x => x.offsetHeight);
  l.forEach((x, n) => { x.style.containIntrinsicSize = `auto ${h[n]}px`; x.style.contentVisibility = ''; });
}
// Der letzte Block, der über y beginnt. Gesucht durch Halbieren, denn es können hunderte sein
function blockBei(y) {
  const z = bloecke(); let a = 0, b = z.length;
  while (a < b) { const m = (a + b) >> 1; if (z[m].getBoundingClientRect().top > y) b = m; else a = m + 1; }
  return z[a - 1] || null;
}
// Hält el an der Stelle y im Bild. Die nächsten Bilder rücken nach, weil Blöcke erst beim Zeichnen ihre wahre Höhe bekommen.
// bilder = 0 rückt nur einmal, damit es beim Blättern nicht gegen den Finger arbeitet
let halteNr = 0;
function halte(el, y, bilder = 3) {
  const s = $('#strahl'), nr = ++halteNr; let n = 0;
  const ruecke = () => {
    if (nr !== halteNr || !el.isConnected) return;
    const d = el.getBoundingClientRect().top - y; if (Math.abs(d) >= 1) s.scrollTop += d;
    if (n++ < bilder) requestAnimationFrame(ruecke);
  };
  ruecke();
}
// Fällige Erinnerungen stehen über dem Plus, bis eine der drei Antworten kommt oder das Mittel eingetragen ist
let mahnStand = '';
// Medizin und Supplements sind im Zeitstrahl dieselbe Art (kind 'med'). Welches Mittel ein Supplement ist, steht je Name in meta/supplemente.
// So gilt es auch für alte Einträge, ohne sie umzuschreiben, und Erinnerungen und „schon genommen“ zählen wie immer
const mittelKey = name => String(name || '').trim().toLowerCase(), mittelArt = name => { const m = meta('supplemente'), k = mittelKey(name); return Object.hasOwn(m, k) && m[k] === true ? 'supp' : 'med'; };
const merkeMittel = (name, art) => { if (mittelKey(name) && mittelArt(name) !== art) db.ergaenze('meta/supplemente', { [mittelKey(name)]: art === 'supp' ? true : null }); };
// Beim Ändern eines Eintrags: Wer nur den Namen ändert, behält das Supplement
const mittelJetzt = () => B.mart || ([B.name, log().find(e => e.id === B.id)?.name].some(n => mittelArt(n) === 'supp') ? 'supp' : 'med');
const mittelVon = (art, n) => zuletzt('med', art ? 999 : n).filter(e => !art || mittelArt(e.name) === art).slice(0, n);
const bildVon = e => e.art === 'Getränk' ? 'trinken' : e.kind === 'med' ? mittelArt(e.name) : e.kind;
const mittel = x => x.name + (x.dose ? ' ' + x.dose : '');
// Ein neuer Zusammenhang bekommt einmal eine ruhige Karte. Gerechnet wird auf dem Gerät (ADR-0011), höchstens einmal am Tag
// und erst, wenn die App steht. Gemerkt sind nur Kennzahlen der bekannten Funde, keine Wörter aus den Einträgen
const MUSTER_DA = 'tide-muster', musterGemerkt = () => { try { return JSON.parse(localStorage.getItem(MUSTER_DA)); } catch (_) { return null; } }, merkeMuster = x => { try { localStorage.setItem(MUSTER_DA, JSON.stringify(x)); } catch (_) {} };
let musterNeu = null;
// Ein wartender Fund gilt nur für die Person und die Sprache, in der er gefunden wurde
const musterOffen = () => { if (musterNeu && (musterNeu.stand.wer !== (db.ich().id || '') || musterNeu.stand.sprache !== Sprachen.ist())) musterNeu = null; return musterNeu; };
const vergissMuster = () => { musterNeu = null; try { localStorage.removeItem(MUSTER_DA); } catch (_) {} };
function pruefeMuster() {
  const g = musterGemerkt(), wer = db.ich().id || '';
  if (!S.da || Schloss.zu() || musterOffen() || g?.tag === heute() && g.wer === wer && g.sprache === Sprachen.ist()) return;
  setTimeout(() => {
    // Ist gerade ein Blatt offen, kommt die Prüfung nach dessen Schließen wieder
    // Wer inzwischen jemand anders ist (abgemeldet, anderes Konto), bekommt keinen Stand unter der alten Kennung
    if (!S.da || Schloss.zu() || blatt.open || musterOffen() || (db.ich().id || '') !== wer) return;
    const k = musterKey(); if (!gleich(musterStand, k)) { musterListe = Muster(log(), heute(), { perioden: mitZyklus() ? perioden() : {}, zeiten: zeiten(), teile: essen, stimmen: stimmen() }); musterStand = k; }
    const alt = musterGemerkt(), r = Muster.neu(musterListe, alt?.wer === wer ? alt : null, Sprachen.ist()), stand = { ...r.kennt, tag: heute(), wer };
    // Bis zum Tipp auf die Karte ist nichts gemerkt: Nach einem Neuladen steht sie wieder da
    if (r.neu) { musterNeu = { fund: r.neu, stand }; if (S.tab === 'zeit' && !blatt.open) zeitstrahl(); } else merkeMuster(stand);
  }, 1500);
}
const musterKarte = () => { const x = musterOffen()?.fund; return x ? `<div class="card mahn" role="group" aria-label="${T`Neu aufgefallen`}"><div class="mkopf"><button type="button" class="mauf" data-musteran><b><span class="lab">${T`Neu aufgefallen`}</span> ${E(x.was)} ${E(x.wann)}</b>${icon('re')}</button></div><p class="cap">${T`Fällt oft zusammen. Muss nicht die Ursache sein.`}${x.med ? ' ' + T`Setz Medikamente deswegen nicht ab, frag in deiner Praxis.` : ''}</p><div class="reihe"><button type="button" class="c on" data-musteran>${T`Im Rückblick ansehen`}</button><button type="button" class="c" data-musterweg>${T`Jetzt nicht`}</button></div></div>` : ''; };
// Zum Ende der Testphase zwei Karten, zwei Tage vorher ('bald') und danach ('ende'). Jede kommt einmal, weggetippt bleibt sie auf allen Geräten weg.
// Nach zwei Wochen ist es zu spät dafür: Dann ging vielleicht gerade ein bezahltes Premium zu Ende, nicht die Testphase
const testPhase = (k, gesehen, jetzt) => { const art = !k?.bis ? '' : k.stufe === 'test' && k.bis - jetzt <= 2 * 864e5 ? 'bald' : k.stufe === 'basis' && jetzt - k.bis < 14 * 864e5 ? 'ende' : ''; return art && !gesehen?.[art] ? art : ''; };
const testJetzt = () => rueckAngebot() || musterOffen() || mahnInnen() || einbauKarte(false) || Krank.laeuft(krankAlle(), heute()).some(s => !krIstZu(s)) ? '' : testPhase(ki(), meta('ki').testkarte, Date.now());
const testKarte = () => { const a = testJetzt(), g = ki()?.grenzen; return a ? `<div class="card mahn" role="group" aria-label="${T`Testphase`}"><p class="body"><b>${a === 'bald' ? T`Deine Testphase endet am ${premTag(ki().bis)}.` : T`Deine Testphase ist vorbei.`}</b> ${T`Kostenlos bleiben ${g.erzaehlen}-mal am Tag frei erzählen, ${g.tipps}-mal in der Woche Empfehlungen und ${g.mahlzeit} Mahlzeiten am Tag trennen. Alles andere bleibt, wie es ist.`}${a === 'bald' ? ' ' + T`Du musst nichts kündigen.` : ''}</p><div class="reihe"><button type="button" class="c on" data-testan="${a}">${T`Premium ansehen`}</button><button type="button" class="c" data-testweg="${a}">${T`Nein danke`}</button></div></div>` : ''; };
// Der Kopf der Karte öffnet den Eintrag dazu, der Stift die Erinnerung selbst
// Der Rückblick meldet sich von selbst, einmal und leise: am ersten Tag eines neuen Zyklus oder nach sieben Tagen mit Einträgen.
// Gemerkt wird nur auf diesem Gerät, wann die Karte zuletzt angetippt oder weggelegt wurde. Eine Mitteilung gibt es dafür nie
const RUECK_DA = 'tide-rueck', rueckZuletzt = () => { try { return localStorage.getItem(RUECK_DA) || ''; } catch (_) { return ''; } }, merkeRueck = () => { try { localStorage.setItem(RUECK_DA, heute()); } catch (_) {} };
const rueckAngebot = () => { const a = Rueckblick.anbieten(log(), perioden(), heute(), rueckZuletzt()); return a === 'zyklus' && !(mitZyklus() && !lauf()) ? null : a; };
const rueckKarte = () => { const a = rueckAngebot(); return a ? `<div class="card mahn" role="group" aria-label="${T`Rückblick`}"><div class="mkopf"><button type="button" class="mauf" data-rueckan="${a}"><b>${a === 'zyklus' ? T`Ein neuer Zyklus beginnt. Magst du auf den letzten schauen?` : T`Sieben Tage mit Einträgen. Magst du zurückschauen?`}</b>${icon('re')}</button></div><div class="reihe"><button type="button" class="c on" data-rueckan="${a}">${T`Rückblick ansehen`}</button><button type="button" class="c" data-rueckweg>${T`Jetzt nicht`}</button></div></div>` : ''; };
// Auf den Startbildschirm (#90): einmal nach dem ersten Eintrag, nie neben einer anderen Karte, nie in der installierten App.
// Nur wo es einen Weg gibt: die Frage des Browsers oder die zwei Schritte am iPhone. Weggelegt bleibt weggelegt, auf diesem Gerät
const EINBAU_ZU = 'tide-einbau', einbauWeg = (hatFrage, ua, finger) => hatFrage ? 'frage' : /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && finger > 1 ? 'iphone' : '';
const einbauZeigen = (weg, installiert, zu, eintraege, andere) => !!weg && !installiert && !zu && eintraege > 0 && !andere;
const einbauZu = () => { try { return !!localStorage.getItem(EINBAU_ZU); } catch (_) { return true; } }, merkeEinbau = () => { try { localStorage.setItem(EINBAU_ZU, '1'); } catch (_) {} };
const installiert = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// Aus dem Play Store geöffnet (android/, ADR-0033)? Dort darf Premium nicht über Mollie verkauft werden. Gemerkt je Gerät, weil Mitteilungen ohne
// ?store=play öffnen. Im normalen Browser gilt das Gemerkte nicht, obwohl er sich den Speicher mit der App teilt: Dort bleibt der Kauf möglich
const LADEN = 'tide-laden', inLaden = () => { try { return !!sessionStorage.getItem(LADEN) || !!localStorage.getItem(LADEN) && installiert(); } catch (_) { return false; } };
const merkeLaden = () => { try { sessionStorage.setItem(LADEN, '1'); localStorage.setItem(LADEN, '1'); } catch (_) {} };
const einbauKarte = andere => { const weg = einbauWeg(!!einbau, navigator.userAgent, navigator.maxTouchPoints); return einbauZeigen(weg, installiert(), einbauZu(), log().length, andere) ? `<div class="card mahn" role="group" aria-label="${T`Als App installieren`}"><p class="body"><b>${T`Leg Symptide auf den Startbildschirm.`}</b> ${weg === 'iphone' ? T`Tippe im Browser auf Teilen, dann auf "Zum Home-Bildschirm". Melde dich danach dort an.` : T`Dann ist es einen Tipp entfernt.`}</p><div class="reihe">${weg === 'frage' ? `<button type="button" class="c on" data-einbauan>${T`Installieren`}</button>` : ''}<button type="button" class="c" data-einbauweg>${weg === 'frage' ? T`Jetzt nicht` : T`Verstanden`}</button></div></div>` : ''; };
const mahnInnen = () => Erinnern.faellig(meta('erinnern'), log()).map(x => `<div class="card mahn" role="group" aria-label="${T`Erinnerung ${E(mittel(x))}`}"><div class="mkopf"><button type="button" class="mauf" data-mahn="${E(x.id)}" aria-label="${T`${E(mittel(x))}, Eintrag öffnen`}"><b><span class="num">${x.am && x.am < heute() ? Wann.tagText(x.am) + ' ' : ''}${x.um}</span> ${E(mittel(x))}</b>${icon('re')}</button><button type="button" class="rund" data-merk="${E(x.id)}" aria-label="${T`Erinnerung ändern`}">${icon('stift')}</button></div><div class="reihe"><button type="button" class="c on" ${Erinnern.istEintrag(x) ? 'data-mahn' : 'data-genommen'}="${E(x.id)}">${Erinnern.istEintrag(x) ? T`Eintragen` : x.art === 'frei' ? T`Erledigt` : T`Hab ich genommen`}</button>${x.stunden ? '' : `<button type="button" class="c" data-spaeter="${E(x.id)}">${T`Später`}</button>`}<button type="button" class="c" data-heutenicht="${E(x.id)}">${T`Heute nicht`}</button></div></div>`).join('');
// Ein Tipp kommt allein, nie neben einer anderen Karte, erst nach dem ersten Eintrag und nicht in der Schwangerschaft. Nie als Mitteilung.
// Gezählt wird er, sobald er wirklich zu sehen ist: Hinter der Sperre, einem Blatt, der Drift oder dem fallenden Mond, in einem Tab im Hintergrund oder weiter unten in der Timeline wäre er sonst verbraucht
const vorschlaege = () => Tipps.vorschlaege(Erinnern.liste(meta('erinnern')));
let tippStand = null; // Kennung des gezeichneten Tipps, die Minutenuhr vergleicht damit: Seine Tageszeit kann vorbei sein
const tippJetzt = () => !(rueckAngebot() || musterOffen() || mahnInnen() || einbauKarte(false) || Krank.laeuft(krankAlle(), heute()).some(s => !krIstZu(s))) && !lauf() && log().length ? Tipps.jetzt(meta('tipps')) : null;
const tippVor = x => x.merk && vorschlaege().find(v => v.id === 'vor-' + x.merk);
const tagesTipp = () => { const x = tippJetzt(), v = x && tippVor(x); tippStand = x?.id; return x && !testJetzt() ? `<div class="card mahn" role="group" aria-label="${T`Tipp`}" data-tipp="${x.id}"><div class="mkopf"><button type="button" class="mauf" data-wissen="${E(x.zu)}"><b><span class="lab">${T`Tipp`}</span> ${T(x.text)}</b>${icon('re')}</button></div><p class="cap">${T(x.dazu)}</p><div class="reihe">${v ? `<button type="button" class="c on" data-tippan="${v.id}">${v.stunden ? T`Alle 2 Stunden erinnern` : T`Täglich erinnern`}</button>` : ''}<button type="button" class="c" data-tippweg>${T`Verstanden`}</button></div></div>` : ''; };
function merkeTipp() {
  const k = $('[data-tipp]'), id = k?.dataset.tipp; if (!id || document.hidden || Schloss.zu() || blatt.open || app.inert || getComputedStyle(app).opacity < 1 || meta('tipps')[id]) return;
  const a = k.getBoundingClientRect(), s = $('#strahl').getBoundingClientRect(); if (a.top >= s.bottom || a.bottom <= s.top) return;
  if (tippJetzt()?.id !== id) return zeitstrahl(); // seine Tageszeit ging hinter dem Blatt vorbei: neu zeichnen, das ruft wieder hierher
  db.ergaenze('meta/tipps', { [id]: heute() });
}
// Legt einen Vorschlag als Erinnerung an und gibt zurück, wie man das zurücknimmt
function uebernimm(id) {
  const v = vorschlaege().find(x => x.id === id); if (!v) return null;
  const { name, um, zeiten, stunden } = v;
  db.ergaenze('meta/erinnern', { [id]: { name: T(name), dose: null, art: 'frei', eintrag: false, um, zeiten, stunden, tage: null, am: null, ab: new Date().toISOString(), heute: null } });
  return () => db.ergaenze('meta/erinnern', { [id]: null });
}
const spruchZeile = () => meta('start').spruch === true ? `<p class="cap spruch">${T(Tipps.spruch(heute()))}</p>` : '';
const frische = () => Melden.frische(Erinnern.faellig(meta('erinnern'), log()).length > 0);
const dran = id => Erinnern.faellig(meta('erinnern'), log()).find(x => x.id === id);
// Hakt eine fällige Erinnerung ab und gibt zurück, wie man es zurücknimmt. Eine einmalige ist damit fertig und verschwindet aus der Liste
function hakeAb(x) {
  const alt = meta('erinnern')[x.id]; db.ergaenze('meta/erinnern', { [x.id]: Erinnern.abgehakt(x) });
  return () => db.ergaenze('meta/erinnern', { [x.id]: x.am ? alt : { heute: null } });
}
function beantworte(id, art) {
  const jetzt = new Date(), x = dran(id); if (!x) return zeitstrahl(); // inzwischen beantwortet, etwa auf einem anderen Gerät
  if (art === 'genommen') {
    // Im Zeitstrahl zählt, wann abgehakt wurde, nicht wann es geplant war
    const neu = neueId(), frei = x.art === 'frei', zurueck = frei || x.am ? hakeAb(x) : null; S.neu = [neu];
    db.setze('log/' + neu, { kind: frei ? 'erledigt' : 'med', name: x.name, ...(!frei && x.dose && { dose: x.dose }), t: jetzt.toISOString() });
    toast(frei ? T`Erledigt um ${uhr(jetzt)}` : T`Eingetragen`, T`Rückgängig`, () => { db.loesche('log/' + neu); zurueck?.(); });
  } else {
    const bis = art === 'spaeter' && Erinnern.spaeter(jetzt), setze = heute_ => db.ergaenze('meta/erinnern', { [id]: { heute: heute_ } });
    setze({ tag: heute(), um: x.um, aus: art === 'nicht' || null, fertig: null, bis: bis ? bis.toISOString() : null });
    toast(bis ? T`Wieder ab ${uhr(bis)}` : T`Heute nicht mehr`, T`Rückgängig`, () => setze(null));
  }
  $('[data-neu]')?.focus({ preventScroll: true });
}
// Ein Mittel öffnet sich ausgefüllt. Gehört ein Eintrag dazu, öffnet sich das Eintragen, und erst mit ihm ist sie erledigt. Alles andere hakt man hier mit Zeit und Notiz ab
function oeffneMahn(id) {
  const x = dran(id); if (!x) return zeitstrahl();
  const med = x.art !== 'frei', haken = !med && !Erinnern.istEintrag(x); $('#toast').classList.remove('da');
  B = { ...neuerB(), mahn: { id, um: x.um, name: x.name, med, haken }, ...(med && { kind: mittelArt(x.name), name: x.name, dose: x.dose || '', neuMed: true }), ...(haken && { kind: 'erledigt', name: x.name }) }; zeigeBlatt(true);
}
// Aus einem Haken wird der Eintrag, der dazugehört, zur selben Zeit
function trageNach(id) {
  const e = log().find(x => x.id === id); if (!e) return; $('#toast').classList.remove('da');
  B = { ...neuerB(), t: e.t, zeitFest: true, note: e.note || '', mahn: { name: e.name, ersetzt: id } }; zeigeBlatt(true);
}
// Wer auf eine Mitteilung tippt, landet beim Eintragen, wenn genau eine Erinnerung wartet und ein Eintrag dazugehört. Sonst stehen die Karten da.
// Gesperrt oder noch nicht angemeldet bleibt der Wunsch bestehen, ein offenes Blatt geht vor
function ausMitteilung() {
  if (!S.push || !S.da || Schloss.zu() || !db.lokal() && db.ich().einwilligung === false) return;
  // Ein Haken aus der Mitteilung wartet, bis das offene Blatt zu ist. Der bloße Wunsch, die Karten zu sehen, verfällt
  const haken = typeof S.push === 'object' ? S.push : null; if (blatt.open || rede || Fahrt.offen()) { if (!haken) S.push = false; return; }
  S.push = false; sucheEnde();
  if (S.tab !== 'zeit') { S.tab = 'zeit'; app.innerHTML = ''; male(); }
  // „Erledigt“ aus der Mitteilung hakt nur genau die Erinnerung ab, zu der die Mitteilung kam: dieselbe Kennung,
  // Uhrzeit und derselbe Tag. Passt es nicht mehr, etwa weil inzwischen die nächste Uhrzeit dran ist, stehen die Karten da
  const x = haken && dran(haken.id);
  if (x && x.um === haken.um && Z.tag(x.wann) === haken.tag && !Erinnern.istEintrag(x)) return beantworte(x.id, 'genommen');
  // Nach einem Haken, der nicht mehr passt, bleibt es bei den Karten: kein Blatt, um das niemand gebeten hat
  if (haken) return;
  const l = Erinnern.faellig(meta('erinnern'), log()); if (l.length === 1 && Erinnern.istEintrag(l[0])) oeffneMahn(l[0].id);
}
// Voller Speicher ohne Konto: Das Neueste ginge beim Schließen verloren. Das steht über dem Zeitstrahl, solange es so ist, mit den zwei Wegen heraus
const vollInnen = () => !db.voll() ? '' : `<p class="body">${T`Der Speicher dieses Browsers ist voll. Was du jetzt einträgst, geht verloren, sobald du Symptide schließt.`}</p><p class="cap">${T`Lade deine Daten herunter, oder speichere sie in den Einstellungen über Geräte hinweg.`}</p><div class="reihe"><button type="button" class="c" data-sichern>${T`Daten herunterladen`}</button><button type="button" class="c" data-konto>${T`Einstellungen`}</button></div>`;
const zeigeVoll = () => { const v = $('#vollwarn'), h = vollInnen(); if (v && v.dataset.an !== String(!!h)) { v.dataset.an = String(!!h); v.innerHTML = h; v.hidden = !h; } };
function zeitstrahl() {
  merkeDim();
  const l = log(), f = fluss(l), alt = $('#strahl'), rest = alt ? alt.scrollHeight - alt.scrollTop : null, unten = !alt || alt.scrollHeight - alt.scrollTop - alt.clientHeight < 40;
  // Älteres kommt oben dazu: Der Tag, der gerade zu sehen ist, bleibt an seiner Stelle
  const bei = !unten && blockBei(alt.getBoundingClientRect().top + alt.clientHeight * .45), halt = bei && bei.matches('.tagb') && { t: bei.dataset.tag, y: bei.getBoundingClientRect().top };
  const war = {}; if (alt && gezeichnet === S.seite) for (const b of alt.querySelectorAll('.tagb')) war[b.dataset.tag] = b.offsetHeight;
  const frisch = !alt || gezeichnet !== S.seite; gezeichnet = S.seite; zacke = f.zacke;
  const inhalt = `${f.html}<div class="jetzt" data-tag="${heute()}">${rueckKarte()}${musterKarte()}${mahnStand = mahnInnen()}${einbauKarte(!!(rueckAngebot() || musterOffen() || mahnStand))}${testKarte()}${tagesTipp()}${spruchZeile()}${(l => l.length ? Krank.flutJetzt(Math.max(...l)) : '')(Krank.laeuft(krankAlle(), heute()).map(s => Krank.hoch(krankAlle()[s.id], s.von, heute()).at(-1)))}${krankJetzt()}<div class="tasten"><button type="button" class="plus${l.some(e => Z.tag(e.t) === heute()) ? '' : ' ruft'}" data-neu aria-label="${T`Eintrag hinzufügen`}">${icon('plus')}</button>${db.lokal() ? '' : `<button type="button" class="reden" data-reden aria-label="${T`Frei sprechen und ausfüllen lassen`}">${icon('mikro')}</button>`}</div><div class="lab num" id="jetzt">${T`Jetzt`} · ${uhr(new Date())}</div></div>`;
  if (alt) { $('#fluss').innerHTML = inhalt; $('.ich').innerHTML = ichInnen(); schaetze(f.hoehen, war); alt.scrollTop = unten ? alt.scrollHeight : alt.scrollHeight - rest; const b = halt && alt.querySelector(`.tagb[data-tag="${halt.t}"]`); if (b) { messe(b); halte(b, halt.y, 0); } }
  else {
    app.innerHTML = `<header><h1 class="h1" id="tag">${T`Heute`}</h1><div class="rechts"><span id="phase"></span>${ichBubble()}</div></header><button type="button" class="spalten lab" id="dreh" data-dreh></button><div id="vollwarn" role="alert" hidden></div><main id="strahl" tabindex="-1"><div id="fluss">${inhalt}</div></main><button type="button" id="fahrtein" data-fahrt aria-label="${T`Drift: durch deine Vergangenheit fahren`}">${icon('fahrt')}<span aria-hidden="true">Drift</span></button><button type="button" id="lupein" data-lupe aria-label="${T`Suche`}">${icon('lupe')}<span aria-hidden="true">${T`Suche`}</span></button><button type="button" class="c" id="runter">${icon('ab')}${T`Jetzt`}</button>${nav()}`;
    schaetze(f.hoehen); const s = $('#strahl'); s.scrollTop = s.scrollHeight;
    s.addEventListener('scroll', () => { rahmen ||= requestAnimationFrame(() => { rahmen = 0; schau(true); }); }, { passive: true });
    drehZug(s);
  }
  zeigeVoll();
  $('#fahrtein').hidden = $('#lupein').hidden = !l.length;
  drehKopf(); fadenAn();
  // Die wahren Höhen einer neuen Seite kommen erst beim Zeichnen dazu. Wer unten bei Jetzt stand, bleibt darum noch ein paar Bilder lang dort,
  // außer ein Sprung zu einem Tag (halte) kommt dazwischen
  if (unten && frisch) { let n = 4; const nr = ++halteNr, tief = () => { const s = $('#strahl'); if (s && nr === halteNr && n--) { s.scrollTop = s.scrollHeight; requestAnimationFrame(tief); } }; tief(); }
  S.neu = null; if (rede) zeigeRede(); schau();
}
/* ---------- Drehen ---------- */
// Die Timeline dreht sich um die Zeitlinie: bis zur Kante, Seite wechseln, von der anderen Kante zurück
const KIPP = w => `perspective(max(900px,160vw)) rotateY(${w}deg)`, ruhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let dreht = false, drehZeit = 0;
function drehKopf() {
  const k = $('#dreh'), [l, r] = [dimJetzt.l, dimJetzt.r].map(x => T(D.bereiche[x][1])), an = D.an(meta('seiten')); if (!k) return;
  k.innerHTML = `<span>${l}</span><span class="pkt" aria-hidden="true">${an.length > 1 ? an.map(x => `<i${x.id === S.seite ? ' class="on"' : ''}></i>`).join('') : ''}</span><span>${r}</span>`;
  k.disabled = an.length < 2;
  k.setAttribute('aria-label', an.length < 2 ? `${l}, ${r}` : T`Seite ${an.findIndex(x => x.id === S.seite) + 1} von ${an.length}: ${l} und ${r}. Weiterdrehen`);
}
// Beim Wechsel bleibt der Eintrag in der Mitte des Bildes an seiner Stelle, ganz unten bleibt unten
function drehWechsel(r) {
  const s = $('#strahl'), mitte = s.getBoundingClientRect().top + s.clientHeight / 2, unten = s.scrollHeight - s.scrollTop - s.clientHeight < 40;
  let anker = null;
  if (!unten) for (const z of (blockBei(mitte) || s).querySelectorAll('.z[data-id]')) { anker = z; if (z.getBoundingClientRect().bottom > mitte) break; }
  const id = anker?.dataset.id, war = anker?.getBoundingClientRect().top;
  const fokus = $('#fluss').contains(document.activeElement);
  S.seite = D.weiter(S.seite, r, meta('seiten')); S.wahl = null;
  zeitstrahl();
  if (fokus) s.focus({ preventScroll: true }); // der Eintrag ist neu gezeichnet, hoch und runter soll weiter blättern
  const neu = id && s.querySelector(`.z[data-id="${CSS.escape(id)}"]`);
  if (neu) { halte(neu, war); schau(); }
}
function drehe(r, von = 0) {
  const s = $('#strahl'), f = $('#fluss');
  if (dreht || !s || rede || D.an(meta('seiten')).length < 2) return;
  if (ruhig() || !f.animate) return drehWechsel(r);
  const achse = () => { f.style.transformOrigin = `50% ${s.scrollTop + s.clientHeight / 2}px`; };
  dreht = true; achse();
  f.animate([{ transform: KIPP(von) }, { transform: KIPP(-90 * r) }], { duration: 60 + 130 * (1 - Math.abs(von) / 90), easing: 'ease-in' }).onfinish = () => {
    drehWechsel(r); achse();
    f.animate([{ transform: KIPP(90 * r) }, { transform: KIPP(0) }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => { dreht = false; };
  };
}
// Seitlich wischen dreht mit dem Finger mit, hoch und runter bleibt normales Blättern
function drehZug(s) {
  let zug = null;
  const f = () => $('#fluss');
  s.addEventListener('pointerdown', ev => { zug = dreht || rede || !ev.isPrimary || ev.button || D.an(meta('seiten')).length < 2 ? null : { x: ev.clientX, y: ev.clientY, id: ev.pointerId, w: 0, an: false }; });
  s.addEventListener('pointermove', ev => {
    if (!zug || ev.pointerId !== zug.id) return;
    const dx = ev.clientX - zug.x, dy = ev.clientY - zug.y;
    if (!zug.an) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) return void (zug = null);
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      zug.an = true; s.setPointerCapture(ev.pointerId); f().style.transformOrigin = `50% ${s.scrollTop + s.clientHeight / 2}px`;
    }
    zug.w = Math.max(-80, Math.min(80, dx * .3));
    if (!ruhig()) f().style.transform = KIPP(zug.w);
  });
  const ende = ev => {
    const z = zug; zug = null; if (!z?.an) return;
    drehZeit = performance.now(); f().style.transform = '';
    if (ev.type === 'pointerup' && Math.abs(z.w) > 16) drehe(z.w < 0 ? 1 : -1, ruhig() ? 0 : z.w);
    else if (!ruhig()) f().animate([{ transform: KIPP(z.w) }, { transform: KIPP(0) }], { duration: 220, easing: 'ease-out' });
  };
  s.addEventListener('pointerup', ende); s.addEventListener('pointercancel', ende);
}
// Am Computer drehen die Pfeiltasten, aber nur wenn die Timeline vorn ist: kein Blatt, keine Sperre, keine Fahrt, kein Textfeld
addEventListener('keydown', ev => {
  const r = D.pfeil(ev);
  if (!r || ev.defaultPrevented || app.inert || !$('#strahl') || document.querySelector('dialog[open]') || ev.target.closest?.('input,textarea,select')) return;
  ev.preventDefault(); drehe(r);
});

// Welcher Tag ist gerade zu sehen? Danach richten sich Titel, Phase und Himmel
let rahmen = 0, sicht = null;
// Ohne Zyklus und ohne eigene Wahl steht oben nichts, auch wenn die Wahl aus einer neueren Fassung stammt
const phasenText = (t, p, kopf) => { const m = mitlauf(t); return !m ? zyklusText(t, p, kopf) : meta('start').himmel === himmelArt() ? T(m.wort) : ''; };
const zyklusText = (t, p, kopf) => p?.art === 's' ? T`${p.woche}. Woche` + (kopf.length > 10 ? '' : ' · ' + p.voll) : D.phasen[p?.art] ? `${T(D.phasen[p.art][kopf.length > 10 || innerWidth < 360 ? 3 : 2])} · ${T`Tag ${p.tag}`}` : imLauf(t) ? T`Schwangerschaft` : mitZyklus() ? T`Zyklus` : '';
// beimBlaettern: Steht derselbe vergangene Tag schon da, ist nichts neu zu rechnen, das hält das Blättern flüssig
// Drift, Jetzt und Suche machen beim Blättern in die Vergangenheit Platz und kommen wieder, sobald es Richtung heute geht.
// Gemessen von unten, damit nachgeladene Tage oben nicht mitzählen. Ändert sich die Höhe, war es kein Blättern
let platz = null;
function machPlatz(s, rest, blaettert) {
  if (!blaettert || platz?.s !== s || platz.hoch !== s.scrollHeight) platz = { s, hoch: s.scrollHeight, rest };
  const weit = rest - platz.rest, war = s.classList.contains('frei');
  if (rest < 60) s.classList.remove('frei'); else if (Math.abs(weit) > 24) s.classList.toggle('frei', weit > 0);
  if (rest < 60 || Math.abs(weit) > 24 || war === weit > 0) platz.rest = rest;
}
function schau(beimBlaettern) {
  const s = $('#strahl'); if (!s) return;
  const rest = s.scrollHeight - s.scrollTop - s.clientHeight, linie = s.getBoundingClientRect().top + s.clientHeight * .45;
  let t = heute();
  if (rest > 60) t = blockBei(linie)?.dataset.tag || t;
  $('#runter').classList.toggle('da', rest > 260); machPlatz(s, rest, beimBlaettern);
  $('#meer').style.transform = `translateY(${Math.min(100, Math.max(0, rest) / 4)}%)`; // Ebbe: Richtung Vergangenheit zieht sich das Meer zurück
  const bleibt = beimBlaettern && t === sicht && t !== heute(); sicht = t;
  if (!bleibt) kopfzeile(t);
  nachladen(s); setTimeout(merkeTipp); // erst danach: Ein Sprung zu einem Tag zeichnet zuerst ganz unten und blättert dann
}
// Der Tag steht in einem eigenen Stück: Wird es eng, kürzt sich der Name der Phase, die Zahl bleibt ganz
const chipTeile = art => { const i = art.lastIndexOf(' · '); return i < 0 ? [art] : [art.slice(0, i), art.slice(i)]; };
function kopfzeile(t) {
  const p = himmel(t), kopf = titelTag(t), ph = $('#phase'), art = phasenText(t, p, kopf);
  if ($('#tag').textContent !== kopf) $('#tag').textContent = kopf;
  if (ph.textContent !== art) ph.innerHTML = art ? `<button type="button" class="tag ac" data-himmel aria-label="${E(art)}. ${T`Was läuft mit?`}">${chipTeile(art).map(x => `<span>${x}</span>`).join('')}</button>` : '';
}
// Oben angekommen kommen ältere Tage dazu
function nachladen(s) {
  if (s.scrollTop < 300 && S.tage < 9999 && [...log().map(e => Z.tag(e.t)), ...(mitZyklus() ? Z.starts(perioden()) : []), ...Krank.grenzen(krankAlle())].some(t => t < Z.plus(heute(), -S.tage))) { S.tage = S.tage > 700 ? 9999 : S.tage * 2; zeitstrahl(); }
}
function springe(t) {
  S.tab = 'zeit'; S.leer = null; S.wahl = null;
  if (t !== heute()) { S.tage = Math.max(S.tage, Z.abstand(t, heute()) + 7); S.leer = log().some(e => Z.tag(e.t) === t) ? null : t; }
  app.innerHTML = ''; zeitstrahl();
  const z = t !== heute() && document.getElementById('t-' + t), s = $('#strahl');
  if (z) { halte(z, s.getBoundingClientRect().top + s.clientHeight * .36); schau(); }
}

/* ---------- Drift: Fahrt durch die Vergangenheit, gezeichnet in fahrt.js ---------- */
function drift() {
  merkeDim(); const seiten = D.an(meta('seiten')), p = mitZyklus() ? perioden() : {}, marken = {}; let l = log().filter(e => new Date(e.t) <= Date.now()); if (!l.length) return;
  // Periodentage fahren nur mit, wenn eine Seite sie zeigt. Sie haben keine Uhrzeit, nur ihren Tag, und zählen darum auch morgens um sechs schon für heute
  if (mitZyklus() && seiten.some(x => x.l === 'per' || x.r === 'per')) l = [...l, ...D.perTage(p, '', heute()).map(e => ({ ...e, name: T`Periode`, dose: T`Tag ${e.nr}` }))].sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0);
  for (const s of Z.starts(p)) { if (s <= heute()) marken[s] = T`Periode beginnt`; const e = p[s].ende; if (e && e !== s && e <= heute()) marken[e] = T`Periode endet`; }
  if (rede) redeFertig(); S.wahl = null; app.inert = true; metaFest = { laune: stimmungJe(l) };
  Fahrt.auf({
    log: l, marken, start: sicht || heute(), seiten, bereich: e => D.bereich(e, istSupp), bild: b => b === 'notiz' ? `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500c.8 5.500 3 7.700 8.500 8.500-5.500.8-7.700 3-8.500 8.500-.8-5.500-3-7.700-8.500-8.500 5.500-.8 7.700-3 8.500-8.500z"/></svg>` : dimBild(b), name: b => T(D.bereiche[b][1]), mond: meta('start').driftmond !== false,
    krank: t => { const x = Krank.staerkste(krankAlle(), t, heute()), v = x && Krank.stufen(krankAlle()[x.id], x.von, t); return x && { v: x.v, name: nenne(x.name), text: krankWort(x) + (v.length ? ', ' + T(D.stark[Math.max(...v) - 1]) : '') }; },
    staerke: e => e.kind === 'symptom' && e.level ? T(D.stark[e.level - 1]) : e.kind === 'stuhl' ? typName(e.typ) : '', monat: t => monatJahr(Z.datum(t)), monatKurz: t => monatK(Z.datum(t)).replace('.', ''), datum: t => kurz(Z.datum(t)), wort, uhr: e => uhr(new Date(e.t)), stimmen: D.stimmen, gesicht: n => [AUGEN, MUND[n - 1]], faerbe,
    tagText: t => (nah(t) ? titelTag(t) + ', ' : '') + kurz(Z.datum(t)), pause: n => dauer(n * 1440),
    // Grundfarbe aus der Phase des Tages, Schein aus seinem letzten Gefühl
    farben: (t, tl) => { const f = grund(t), g = tl.findLast(schein); return [f[0], f[1], g ? schein(g) : f[1]]; },
    kopf: t => { const k = titelTag(t); return [k, phasenText(t, phase(t), k)]; },
    // Ein Licht kann für mehrere gleiche Einträge des Tages stehen: dann die Uhrzeiten und die Notizen dazu
    karte: es => { const e = es[0], kopf = `<b>${E(einzeln(es.map(wort)).join(', '))}${es.length > 1 ? ' ×' + es.length : e.dose ? ' ' + E(e.dose) : ''}</b><span class="cap">${kurz(new Date(e.t))}</span>`; return e.kind === 'periode' ? kopf : es.length < 2 ? kopf + mehr(e) + (Tagebuch.ist(e) ? `<span class="text">${E(e.note)}</span>` : '') : kopf + `<span class="wie num">${es.map(x => uhr(new Date(x.t))).join(' · ')}</span>${es.filter(x => x.note).map(x => `<span class="text">${E(x.note)}</span>`).join('')}`; },
    // Zurück in der Timeline steht man an dem Tag, bis zu dem man gefahren ist
    zu: (t, von) => { app.inert = false; metaFest = null; if (t !== von && S.da && S.tab === 'zeit') springe(t); else { himmelJetzt = ''; male(); } $('#fahrtein')?.focus({ preventScroll: true }); if (S.push) setTimeout(ausMitteilung); },
  });
}

/* ---------- Suche und Sternenhimmel ---------- */
// Gerechnet wird in suche.js, muster.js und sterne.js, alles auf dem Gerät. ort sagt, wo man gerade ist: Suche ('suche'), Treffer in der Timeline ('treffer'),
// Sternenhimmel ('himmel') oder rund um einen Stern ('um'). weg merkt sich die Schritte davor, Zurück geht immer genau einen
let ort = null, weg = [], sFeld = null, sLeiste = null;
const MEHR = 20, TREFFER_LUECKE = 10; // Einträge auf einmal, Tage ohne Treffer bis zur Schlange
const sucheAuf = () => !!sFeld; // liegt sie über der App? Bei den Treffern in der Timeline nicht
// Was man an einem Eintrag suchen kann: Namen in beiden Sprachen, Dosis, Notiz. Eine Mahlzeit zählt mit ihren Teilen
const sDinge = e => Muster.zustand(e) ? [{ ...Muster.stuhl(Muster.zustand(e)), auch: 'Verdauung ' + T`Verdauung` }] : e.kind === 'essen' ? essen(e).map(n => ({ roh: n, name: n })) : ['symptom', 'med', 'aktiv', 'unslip', 'krank'].includes(e.kind) ? [{ roh: e.name, name: nenne(e.name) }] : [{ roh: 'art-' + e.kind + (e.level || ''), name: e.kind === 'periode' ? T`Periode` : wort(e) }];
const sText = e => e.kind === 'periode' ? `Periode ${T`Periode`}` : [e.name, e.kind === 'krank' ? nenne(e.name) : wort(e), Muster.zustand(e) && Muster.stuhl(Muster.zustand(e)).name, e.art && T(e.art), e.dose, e.note].filter(Boolean).join(' ');
let sVorrat = null, sStand = [];
// Der Beginn einer Periode und einer Krankheit steht nicht im Log, zählt hier aber wie ein Eintrag. Er hat keine Uhrzeit
function vorrat() {
  if (gleich(sStand, musterKey())) return sVorrat;
  const am = (id, kind, name, t) => ({ id, kind, name, t: new Date(Z.datum(t).setHours(0, 0, 0, 0)).toISOString() });
  const l = [...log().filter(e => e.kind !== 'erledigt'), ...(mitZyklus() ? Z.starts(perioden()).filter(t => t <= heute()).map(t => am('beginn-' + t, 'periode', 'Periode', t)) : []), ...Krank.zeiten(krankAlle()).filter(x => x.id !== 'unslip' && x.von <= heute()).map(x => am(`krank-${x.id}-${x.von}`, 'krank', x.name, x.von))];
  sVorrat = Suche.vorrat(l.sort((a, b) => a.t < b.t ? -1 : 1), { text: sText, dinge: sDinge }); sStand = musterKey(); return sVorrat;
}
let nStand = [], nDa = null;
const netz = () => { const k = musterKey(); if (!gleich(nStand, k)) { nDa = Muster.amTag(log(), heute(), { perioden: mitZyklus() ? perioden() : {}, zeiten: zeiten(), teile: essen, stimmen: stimmen() }); nStand = k; } return nDa; };
// „Rund um weichen Stuhlgang“, „nach weichem Stuhlgang“: Nur die Verdauung heißt mit einem Beiwort, das sich beugt
const gebeugt = (x, ende) => x.fach === 'stuhl' && Sprachen.ist() === 'de' ? x.name[0].toLowerCase() + x.name.slice(1).replace('er ', ende + ' ') : x.name;
const nStern = key => netz().sterne.find(s => s.key === key);
// Auch wer noch kein Sternbild hat, steht mit seinen Tagen da. Gezählt wird wie im Netz
const umStern = o => nStern(o.key) || { ...o.stern, tage: new Set(log().filter(e => Z.tag(e.t) >= netz().seit && Z.tag(e.t) <= heute() && Sterne.von(netz(), e, e.kind === 'essen' ? essen(e) : undefined).some(x => x.key === o.key)).map(e => Z.tag(e.t))).size };
const tageN = n => n === 1 ? T`1 Tag` : T`${n} Tage`, langDatum = fmt({ weekday: 'long', day: 'numeric', month: 'long' }), ohneZeit = e => ['periode', 'krank'].includes(e.kind);

function zeig(o, merke = true) {
  if (merke && ort) weg.push({ ...ort, roll: $('#serg')?.scrollTop });
  ort = o; const drueber = !!o && o.v !== 'treffer';
  if (o) sucheRein(); else { weg = []; sucheRaus(); }
  if (!o || o.v !== 'treffer') { sLeiste?.remove(); sLeiste = null; }
  document.body.classList.toggle('mitleiste', o?.v === 'treffer'); document.body.classList.toggle('such', drueber);
  if (!['himmel', 'um'].includes(o?.v)) { cancelAnimationFrame(hBild); H = null; document.body.classList.remove('mitmeer'); }
  if (drueber !== sucheAuf()) app.inert = drueber;
  if (!drueber) { sFeld?.remove(); sFeld = null; if (o) zumTreffer(); return; }
  sFeld ||= document.body.appendChild(Object.assign(document.createElement('section'), { className: 'ueber' }));
  if (o.v === 'suche') sucheBlatt(); else himmelBild();
  if (o.roll && $('#serg')) $('#serg').scrollTop = o.roll;
}
function sucheAn() {
  if (rede) redeFertig(); S.wahl = null; merkeDim(); weg = []; zeig({ v: 'suche', q: '', fokus: true }, false);
}
// Aus einem Eintrag: Hat eine Mahlzeit mehrere Bestandteile, beginnt es mit dem, zu dem es am meisten gibt
function sternAuf(id) {
  const e = log().find(e => e.id === id); if (!e) return; if (rede) redeFertig();
  const l = Sterne.von(netz(), e, e.kind === 'essen' ? essen(e) : undefined).map(x => ({ ...x, name: /^[sa]\|/.test(x.key) ? nenne(x.roh) : x.name })), viel = x => Sterne.nachbarn(netz(), x.key).length; if (!l.length) return;
  const x = l.reduce((a, b) => viel(b) > viel(a) ? b : a); zeig({ v: 'um', key: x.key, stern: x, teile: l, von: id });
}
// Aus einem Eintrag zu allen derselben Sache. Eine Mahlzeit beginnt mit dem ersten Bestandteil, die anderen stehen daneben zur Wahl
const sucheTeile = e => [...new Map(sDinge(e).filter(x => String(x.name || '').trim()).map(x => [x.roh.toLowerCase().trim(), x.name])).entries()].map(([key, name]) => ({ key, name }));
function sucheVon(id) {
  const e = log().find(e => e.id === id), l = e ? sucheTeile(e) : []; if (!l.length) return; if (rede) redeFertig();
  zeig({ v: 'suche', q: l[0].name, genau: l[0], teile: l, von: id });
}
function sucheEnde(fokus) { if (!ort) return; const von = ort.von; zeig(null, false); if (fokus) (von && app.querySelector(`[data-e="${CSS.escape(von)}"]`) || $('#lupein'))?.focus({ preventScroll: true }); }
function sucheZurueck() {
  if (ort.wahl) { const w = ort.wahl; ort.wahl = null; hWahl(); return H?.st.get(w)?.el.focus({ preventScroll: true }); }
  const o = weg.pop(); if (o) zeig({ ...o, fokus: false }, false); else sucheEnde(true);
}
// Kommt etwas von einem anderen Gerät dazu, zieht nach, was gerade offen ist
function sucheFrisch() {
  if (!ort || gleich(ort.stand || [], musterKey())) return;
  if (ort.v === 'treffer') { const da = new Set(vorrat().l.map(x => x.e.id)), jetzt = ort.liste[ort.nr]; ort.liste = ort.liste.filter(id => da.has(id)); ort.stand = musterKey(); if (!ort.liste.length) return sucheEnde(); const nr = ort.liste.indexOf(jetzt); if (nr >= 0) { ort.nr = nr; return leisteText(); } ort.nr = Math.min(ort.nr, ort.liste.length - 1); return zumTreffer(); }
  if (ort.v === 'suche') return zeigeSuche();
  himmelBild();
}

const zurueckKnopf = () => `<button type="button" class="rund zurueck" data-sweg aria-label="${T`Zurück`}">${icon('li')}</button>`;
function sucheBlatt() {
  sFeld.setAttribute('aria-label', T`Suche`); sFeld.classList.remove('rundum', 'gewaehlt');
  sFeld.innerHTML = `<div class="skopf">${zurueckKnopf()}<input id="sfrage" type="search" class="card feld" placeholder="${T`Wann war was?`}" aria-label="${T`Einträge durchsuchen`}" autocomplete="off" enterkeyhint="search" maxlength="80" value="${E(ort.q)}"></div><p class="vh" id="sstatus" role="status"></p><div class="binnen" id="serg"></div>`;
  zeigeSuche(); if (ort.fokus) $('#sfrage').focus(); else $('.skopf .zurueck').focus({ preventScroll: true });
}
const vorTagen = t => { const n = Z.abstand(t, heute()); return n < 0 ? kurz(Z.datum(t)) : n === 0 ? T`Heute` : n === 1 ? T`Gestern` : n < 14 ? T`Vor ${n} Tagen` : n < 60 ? T`Vor ${Math.round(n / 7)} Wochen` : T`Vor ${Math.round(n / 30.4)} Monaten`; };
const sWann = e => langDatum(new Date(e.t)) + (ohneZeit(e) ? '' : ', ' + uhr(new Date(e.t)));
// Wie es im Satz heißt: „Kein Eintrag gestern“, „11 Einträge im Dezember“
const wieWort = f => ({ heute: T`heute`, gestern: T`gestern`, vorgestern: T`vorgestern`, woche: T`diese Woche`, 'woche-1': T`letzte Woche` })[f.wie] || T`im ${(f.von.slice(0, 4) === heute().slice(0, 4) ? monat : monatJahr)(Z.datum(f.von))}`;
// Ein halbes Jahr als eine Welle, der letzte Treffer leuchtet auf dem Kamm
function jahrWelle(l) {
  const N = 26, HOCH = 44, { werte, letzte } = Suche.welle(l.map(e => Z.tag(e.t)), heute()), ab = Z.plus(heute(), 1 - 7 * N), stufe_ = Z.datum(ab); let mon = '';
  for (let i = 1; i < 8; i++) { const x = new Date(stufe_.getFullYear(), stufe_.getMonth() + i, 1, 12), p = Z.abstand(ab, Z.tag(x)) / (7 * N) * 100; if (p < 93) mon += `<span data-stil="left:${p.toFixed(1)}%">${monatK(x).replace('.', '').slice(0, 3)}</span>`; }
  return `<div aria-hidden="true"><div class="sw">${Wellen.folge(werte, werte.map(() => launeFarbe(0)), { vor: werte[0], nach: werte.at(-1), id: 'sw', h: HOCH })}${letzte < 0 ? '' : `<svg class="sst" viewBox="-12 -12 24 24" data-stil="left:${((letzte + .5) / N * 100).toFixed(1)}%;top:${Wellen.hub(werte[letzte], HOCH)}px"><circle r="11" fill="url(#sglut)"/><path d="${Sterne.spitz(8)}"/></svg>`}</div><div class="smon cap">${mon}</div></div>`;
}
// Der Schein um einen Stern, für alle derselbe Verlauf
document.body.insertAdjacentHTML('beforeend', '<svg class="vh" aria-hidden="true"><defs><radialGradient id="sglut"><stop offset="0" stop-color="var(--stern)" stop-opacity=".75"/><stop offset=".35" stop-color="var(--stern)" stop-opacity=".22"/><stop offset="1" stop-color="var(--stern)" stop-opacity="0"/></radialGradient></defs></svg>');
// Vor einer Überschrift und vor der Schlange hört die Linie auf
const luecken = z => z.map((h, i) => z[i + 1] === undefined || /^<div class="(spause|z ab3 luft)/.test(z[i + 1]) ? h.replace('class="z ', 'class="z kurz ') : h).join('');
const ueberschrift = text => `<div class="z ab3 luft"><h3 class="tag mitte tagw">${text}</h3></div>`;
function trefferZeile(e, mitName, mitTag = true) {
  const d = new Date(e.t), s = e.kind === 'symptom', g = s && e.side === 'g', lv = s ? ' lv' + (+e.level || 2) : '';
  const tag = tagKurz(d), name = e.kind === 'essen' ? T(e.art || 'Essen') : ohneZeit(e) ? nenne(e.name) : wort(e), zeit = ohneZeit(e) ? '' : `<small class="num">${uhr(d)}</small>`;
  const innen = `<span class="kz">${s ? '' : e.kind === 'stimmung' ? gesicht(e.level) : ['stuhl', 'unslip'].includes(e.kind) ? '' : icon(e.kind === 'periode' ? 'tropfen' : bildVon(e))}${mitName ? `<span>${E(name)}</span>${mitTag ? `<small>${tag}</small>` : ''}` : `<span>${tag}</span>`}${zeit}</span>`;
  return `<div class="z ab1"><span class="platz ${s ? (g ? 'pg' : 'pk') + lv : 'pm'}"><button type="button" class="${s ? `chip ${g ? 'g' : 'k'}${lv}` : 'tag mitte eintrag'}" data-shin="${E(e.id)}" aria-label="${E(`${name}, ${tag}${ohneZeit(e) ? '' : ', ' + uhr(d)}. ${T`In der Timeline zeigen`}`)}">${innen}</button></span>${s ? '<span class="bead"></span>' : ''}</div>`;
}
// Die Treffer an derselben Linie wie in der Timeline: Körper links, Gefühl rechts, alles andere auf der Linie. Wonach gesucht ist, weiß man, darum steht der Tag darin
function trefferLinie(l, mitName, max) {
  const z = []; let mon = '', war = null;
  for (const e of l.slice(0, max)) {
    const d = new Date(e.t), t = Z.tag(e.t), m = monatJahr(d), lueck = war ? Z.abstand(t, war) : 0; war = t;
    if (m !== mon) { mon = m; z.push(ueberschrift(m)); } else if (lueck >= TREFFER_LUECKE) z.push(`<div class="spause"><svg width="40" height="44" viewBox="0 0 40 44" aria-hidden="true"><path d="M20 0C20 8 10 7 10 14S30 23 30 30 20 36 20 44"/></svg><span class="cap">${T`${lueck} Tage dazwischen`}</span></div>`);
    z.push(trefferZeile(e, mitName));
  }
  return `<div class="slinie">${luecken(z)}</div>`;
}
const tagKurz = fmt({ weekday: 'short', day: 'numeric', month: 'short' });
const mehrKnopf = (n, text) => n > 0 ? `<button type="button" class="c smehr" data-smehr>${text}</button>` : '';
// Kleines Sternbild in der Karte, die zum Sternenhimmel führt
function miniBild(key) {
  const g = key ? Sterne.rundum(netz(), key, 390, 300) : Sterne.uebersicht(netz(), 342, 480), sx = key ? .144 : .164, sy = key ? .15 : .092, p = new Map(g.sterne.map(s => [s.x.key, s]));
  return `<svg class="smini" viewBox="0 0 56 44" aria-hidden="true">${g.linien.map(l => { const a = p.get(l.a), b = p.get(l.b); return `<path class="li" d="M${(a.px * sx).toFixed(1)} ${(a.py * sy).toFixed(1)}L${(b.px * sx).toFixed(1)} ${(b.py * sy).toFixed(1)}"/>`; }).join('')}${g.sterne.map(s => `<path transform="translate(${(s.px * sx).toFixed(1)} ${(s.py * sy).toFixed(1)})" d="${Sterne.spitz(s.mitte ? 6 : 3.6)}"/>`).join('')}</svg>`;
}
const himmelKarte = key => key ? `<button type="button" class="card rc skarte" data-sum="${E(key)}">${miniBild(key)}<span><b>${T`Was oft dazu kommt`}</b>${T`Rund um ${E(gebeugt(nStern(key), 'en'))}`}</span>${icon('re')}</button>`
  : netz().paare.length ? `<button type="button" class="card rc skarte" data-shimmel>${miniBild()}<span><b>${T`Sternenhimmel`}</b>${T`Was oft zusammen vorkommt`}</span>${icon('re')}</button>`
  : `<div class="card skarte nochnichts"><span><b>${T`Sternenhimmel`}</b>${T`Noch kommt nichts oft genug zusammen vor.`}</span></div>`;
const frageKnopf = (frage, text = frage) => `<button type="button" class="c" data-sfrag="${E(frage)}">${E(text)}</button>`;
function sucheLeer() {
  const namen = new Map(), l = log(); // zuletzt eingetragen, je Name einmal. Verdauung, Sex und Stimmung stehen hier nicht von selbst
  for (let i = l.length - 1; i >= 0 && namen.size < 8; i--) if (['symptom', 'med', 'aktiv'].includes(l[i].kind)) namen.set(mittelKey(l[i].name), nenne(l[i].name));
  const oft = [...netz().paare].sort((a, b) => b.a - a.a)[0], letztes = l.findLast(e => e.kind === 'symptom'), vormonat = Z.datum(heute()); vormonat.setDate(1); vormonat.setMonth(vormonat.getMonth() - 1);
  const fragen = [letztes && T`${nenne(letztes.name)} im ${monat(vormonat)}`, oft && T`${nStern(oft.x).name.split(', ')[0]} und ${nStern(oft.y).name.split(', ')[0]}`].filter(Boolean);
  return `${namen.size ? `<div class="gr"><h2 class="lab">${T`Zuletzt eingetragen`}</h2><div class="reihe">${[...namen.values()].map(x => frageKnopf(x)).join('')}</div></div>` : ''}${fragen.length ? `<div class="gr"><h2 class="lab">${T`Oder frag einfach`}</h2><div class="reihe">${fragen.map(x => frageKnopf(x)).join('')}</div></div>` : ''}${himmelKarte()}`;
}
function zeigeSuche() {
  const f = ort.genau ? Suche.genau(ort.genau, vorrat()) : Suche.finde(ort.q, vorrat(), heute(), Sprachen.ist()), max = ort.max || MEHR; ort.stand = musterKey(); document.body.classList.toggle('mitmeer', !f);
  const setz = (h, sagt = '') => { const z = $('#serg'); z.innerHTML = h; stile(z); $('#sstatus').textContent = sagt; };
  if (!f) return setz(sucheLeer());
  if (f.tage) {
    const n = f.namen, titel = n.length > 2 ? T`An ${f.tage.length === 1 ? T`einem Tag` : T`${f.tage.length} Tagen`} alles zusammen` : T`An ${f.tage.length === 1 ? T`einem Tag` : T`${f.tage.length} Tagen`} beides`;
    if (!f.tage.length) return setz(`<p class="body">${T`Das kam bisher nie am selben Tag vor.`}</p>`, T`Das kam bisher nie am selben Tag vor.`);
    ort.treffer = f.treffer.map(e => e.id); ort.name = n.join(' + ');
    const je = new Map(); for (const e of f.treffer) { const t = Z.tag(e.t); je.set(t, [e, ...(je.get(t) || [])]); }
    const offen = S.wahl; S.wahl = null; // der Eintrag, der in der Timeline noch offen ist, steht hier zugeklappt
    const zl = f.tage.slice(0, max).flatMap(t => [ueberschrift(tagKurz(Z.datum(t)) + (t.slice(0, 4) === heute().slice(0, 4) ? '' : ' ' + t.slice(0, 4))), ...je.get(t).map(e => ohneZeit(e) ? trefferZeile(e, true, false) : zeile(e, 0, false, D.vorn))]); S.wahl = offen;
    return setz(`<div><h2 class="rsatz">${titel}</h2><p class="cap">${E(n.join(' + '))}. ${T`Zuletzt am ${lang(Z.datum(f.tage[0]))}.`}</p></div><div class="slinie">${luecken(zl)}</div>${mehrKnopf(f.tage.length - max, T`${f.tage.length - max} weitere`)}`, titel);
  }
  const name1 = n => n.k === 'notiz' ? T`In Notizen` : n.name;
  const wahl = ort.teile?.length > 1 ? `<div class="reihe" role="group" aria-label="${T`Auswahl`}">${ort.teile.map((t, i) => `<button type="button" class="c${ort.genau?.key === t.key ? ' on' : ''}" aria-pressed="${ort.genau?.key === t.key}" data-steil="${i}">${E(t.name)}</button>`).join('')}</div>` : '';
  if (!f.treffer.length) {
    if (f.sonst) return setz(`<div><div class="lab">${E(name1(f.namen[0]))}</div><h2 class="rsatz">${T`Kein Eintrag ${wieWort(f)}`}</h2><p class="cap">${T`Zuletzt am ${lang(new Date(f.sonst.t))}.`}</p></div><div class="reihe">${frageKnopf(f.teile.join(' '), T`Alle ansehen`)}</div>`, T`Kein Eintrag ${wieWort(f)}`);
    const nichts = f.teile.length ? T`Zu „${E(ort.q.trim())}“ gibt es keinen Eintrag.` : T`Kein Eintrag ${wieWort(f)}`; return setz(`${wahl}<p class="body">${nichts}</p>`, nichts);
  }
  const viele = f.namen.length > 1, nur = viele && f.namen.find(n => n.k === ort.nur) || null, l = nur ? f.treffer.filter(e => nur.ids.has(e.id)) : f.treffer, frage = f.teile.length ? `„${f.teile.join(' ')}“` : ort.q.trim(), name = nur ? name1(nur) : viele ? frage : name1(f.namen[0]);
  const e = l[0], n30 = new Set(l.map(x => Z.tag(x.t)).filter(t => Z.abstand(t, heute()) < 30)).size, einer = nur || !viele && f.namen[0], stern = einer && netz().sterne.find(s => s.roh.toLowerCase().trim() === einer.k); ort.treffer = l.map(x => x.id); ort.name = name;
  const zahl = l.length === 1 ? T`1 Eintrag` : T`${l.length} Einträge`;
  setz(`${wahl || (viele ? `<div class="reihe" role="group" aria-label="${T`Auswahl`}">${[{ k: '', name: T`Alle` }, ...f.namen.slice(0, 5)].map(n => `<button type="button" class="c${(nur?.k || '') === n.k ? ' on' : ''}" aria-pressed="${(nur?.k || '') === n.k}" data-snur="${E(n.k)}">${E(name1(n))}</button>`).join('')}</div>` : '')}
  <div><div class="lab">${T`${E(name)}, zuletzt`}</div><h2 class="h1 santwort">${vorTagen(Z.tag(e.t))}</h2><p class="cap">${sWann(e)}</p></div>
  ${f.wie ? `<p class="cap">${zahl} ${wieWort(f)}</p>` : `<div>${jahrWelle(l)}<p class="cap">${T`An ${n30} von 30 Tagen. Je höher, desto öfter.`}</p></div>`}
  ${stern ? himmelKarte(stern.key) : ''}${trefferLinie(l, viele && !nur, max)}${mehrKnopf(l.length - max, T`${l.length - max} weitere`)}`, `${name}: ${zahl}. ${vorTagen(Z.tag(e.t))}`);
}
// Vom Treffer in die Timeline und dort von Treffer zu Treffer
function zumTreffer() {
  const id = ort.liste[ort.nr], e = vorrat().l.find(x => x.e.id === id)?.e; if (!e) return sucheEnde(); ort.stand = musterKey();
  if (!sLeiste) {
    sLeiste = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tleiste' })); sLeiste.setAttribute('role', 'group'); sLeiste.setAttribute('aria-label', T`Treffer`);
    sLeiste.innerHTML = `<button type="button" class="rund" data-sweg aria-label="${T`Zurück zur Suche`}">${icon('lupe')}</button><button type="button" class="rund hoch" data-slauf="1" aria-label="${T`Älterer Treffer`}">${icon('ab')}</button><span class="lt" role="status"></span><button type="button" class="rund" data-slauf="-1" aria-label="${T`Neuerer Treffer`}">${icon('ab')}</button><button type="button" class="rund" data-szu aria-label="${T`Suche beenden`}">${icon('zu')}</button>`;
  }
  S.seite = D.vorn.id; S.wahl = null; springe(Z.tag(e.t)); leisteText(); if (ohneZeit(e)) return;
  requestAnimationFrame(() => {
    if (ort?.v !== 'treffer' || ort.liste[ort.nr] !== id) return; // schon woanders hingetippt
    zumEintrag([id]);
    // Der Treffer gehört in die freie Mitte zwischen Kopf und Leiste, auch auf kleinen Bildschirmen. Erst ist er aufgeklappt, dann stimmt seine Höhe
    const s = $('#strahl'), dran = () => ort?.v === 'treffer' && ort.liste[ort.nr] === id && s.isConnected && s.querySelector(`[data-e="${CSS.escape(id)}"]`); let selbst = false;
    for (const w of ['pointerdown', 'wheel', 'keydown']) s?.addEventListener(w, () => { selbst = true; }, { once: true, passive: true }); // wer schon weiterblättert, wird nicht zurückgeholt
    setTimeout(() => { const z = !selbst && dran(); if (!z) return; const q = z.getBoundingClientRect(), r = s.getBoundingClientRect(); s.scrollTop += q.top + q.height / 2 - (r.top + 86 + (r.height - 166) / 2); }, 750);
  });
}
function leisteText() {
  if (!sLeiste) return; sLeiste.querySelector('.lt').innerHTML = `<b>${E(ort.name)}</b><span class="cap num">${T`${ort.nr + 1} von ${ort.liste.length}`}</span>`;
  sLeiste.querySelector('[data-slauf="1"]').disabled = ort.nr >= ort.liste.length - 1; sLeiste.querySelector('[data-slauf="-1"]').disabled = ort.nr <= 0;
}

// Der Sternenhimmel. H: was gerade gezeichnet ist, je Stern sein Knopf und wo er hinwill. Sterne gleiten von Bild zu Bild
let H = null, hBild = 0;
const befinden = x => x.fach === 'k' || x.fach === 'g', sternBild = x => befinden(x) ? '' : dimBild(x.fach === 'med' ? mittelArt(x.roh) : x.fach);
const dauerWort = ms => { const h = ms / 36e5; return h < .75 ? T`etwa eine halbe Stunde` : h < 1.5 ? T`etwa eine Stunde` : T`etwa ${Math.round(h)} Stunden`; };
function himmelBild() {
  const um = ort.v === 'um', N = netz(), allein = um && !Sterne.nachbarn(N, ort.key).length; if (um ? allein && !ort.stern : !N.paare.length) return sucheZurueck(); // inzwischen gelöscht
  const neu = !H || !$('#hfeld'); ort.stand = musterKey(); document.body.classList.add('mitmeer'); sFeld.setAttribute('aria-label', T`Sternenhimmel`);
  if (neu) sFeld.innerHTML = `<div class="skopf">${zurueckKnopf()}<h1 class="h1" id="htitel" tabindex="-1"></h1></div><p class="cap hsatz" id="hsatz"></p><div class="reihe" id="hteile" role="group" aria-label="${T`Auswahl`}"></div><div id="hfeld"><svg id="hlin" aria-hidden="true"></svg><span class="hrand lab" id="hv">${T`meist vorher`}</span><span class="hrand lab" id="hn">${T`meist danach`}</span><div id="hst"></div></div><div id="hkarte" role="status"></div>`;
  H = { st: neu ? new Map() : H.st, war: neu ? null : H.war, linien: [] }; sFeld.classList.toggle('rundum', um);
  const x = um && umStern(ort), titel = um ? T`Rund um ${gebeugt(x, 'en')}` : T`Sternenhimmel`;
  $('#htitel').textContent = titel; $('#hsatz').textContent = allein ? '' : um ? T`Je näher ein Stern, desto öfter am selben Tag.` : T`Eine Linie heißt: oft am selben Tag. Muss nicht die Ursache sein.`;
  $('#hteile').innerHTML = um && ort.teile?.length > 1 ? ort.teile.map(t => `<button type="button" class="c${t.key === ort.key ? ' on' : ''}" aria-pressed="${t.key === ort.key}" data-hdran="${E(t.key)}">${E(t.name)}</button>`).join('') : '';
  const f = $('#hfeld'), B = f.clientWidth, hoch = f.clientHeight;
  if (!um && ort.teil) ort.teil = Math.min(ort.teil, Sterne.uebersicht(N, B, hoch).seiten - 1); // mehr Platz heißt weniger Seiten
  const g = allein ? Sterne.allein(x, B, hoch) : um ? Sterne.rundum(N, ort.key, B, hoch) : Sterne.uebersicht(N, B, hoch, ort.teil || 0), da = new Set(g.sterne.map(s => s.x.key)), von = um && H.st.get(ort.key);
  H.seiten = g.seiten || 1; if (!da.has(ort.wahl)) ort.wahl = null; // der gewählte Stern kann nach einem Abgleich fehlen
  for (const [k, s] of H.st) if (!da.has(k)) { const e = s.el; e.classList.add('fort'); e.inert = true; setTimeout(() => e.remove(), 350); H.st.delete(k); }
  g.sterne.forEach((s, i) => {
    let q = H.st.get(s.x.key); const viel = Math.min(1, s.x.tage / 60);
    if (!q) {
      const e = $('#hst').appendChild(document.createElement('button')); e.type = 'button'; e.dataset.stern = s.x.key; e.className = 'stern fort';
      e.innerHTML = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle fill="url(#sglut)"/><path/></svg><span class="sn"><span class="sz">${sternBild(s.x)}${E(Sterne.schild(s.x))}</span><small class="num"></small></span>`;
      q = { el: e, x: von ? von.x : s.px, y: von ? von.y : s.py }; H.st.set(s.x.key, q); requestAnimationFrame(() => e.classList.remove('fort'));
    }
    Object.assign(q, { zx: s.px, zy: s.py, ph: i * 1.7, frei: s.mitte ? 17 : 10 }); const e = q.el;
    e.className = `stern wo-${s.wo}${s.mitte ? ' mitten' : ''}${e.classList.contains('fort') ? ' fort' : ''}`; $('#hst').append(e); // die Reihenfolge mit der Tabtaste folgt dem Bild
    e.querySelector('circle').setAttribute('r', s.mitte ? 34 : 13 + 9 * viel); e.querySelector('path').setAttribute('d', Sterne.spitz(s.mitte ? 15 : 7 + 5 * viel)); e.querySelector('circle').style.animationDelay = -(i * .9) + 's';
    e.querySelector('small').textContent = s.p ? tageN(s.p.a) : '';
    e.setAttribute('aria-label', s.p ? T`${s.x.name}, an ${s.p.a} von ${s.p.n} Tagen mit ${gebeugt(x, 'em')}` + ', ' + { v: T`meist vorher`, n: T`meist danach`, m: T`ohne feste Reihenfolge` }[Sterne.lage(s.p)] : `${s.x.name}, ${tageN(s.x.tage)}`);
  });
  if (um) for (const [id, w] of [['#hv', 'v'], ['#hn', 'n']]) $(id).hidden = !g.sterne.some(s => s.p && Sterne.lage(s.p) === w);
  H.linien = g.linien; $('#hlin').setAttribute('viewBox', `0 0 ${B} ${hoch}`);
  $('#hlin').innerHTML = g.linien.map(l => `<path stroke-opacity="${(.22 + l.w * .5).toFixed(2)}"/>`).join('') + (um ? `<path class="achse" d="M${g.achse} -26V${g.cy - 24}M${g.achse} ${g.cy + 44}V${hoch}"/>` : '');
  hWahl(); cancelAnimationFrame(hBild); hTakt(0);
  if (H.war !== ort.v + ort.key) $('#htitel').focus({ preventScroll: true }); H.war = ort.v + ort.key;
}
function hWahl() {
  const w = ort.wahl; sFeld.classList.toggle('gewaehlt', !!w);
  for (const [k, s] of H.st) { s.el.classList.toggle('an', k === w); if (ort.v === 'um' && k !== ort.key) s.el.setAttribute('aria-pressed', k === w); else s.el.removeAttribute('aria-pressed'); }
  $('#hlin').querySelectorAll('path:not(.achse)').forEach((p, i) => p.classList.toggle('an', H.linien[i].b === w)); hKarte();
}
// Sterne ziehen an ihren Platz und schweben dort ein wenig. Mit „weniger Bewegung“ stehen sie sofort
function hTakt(zeit) {
  if (!H || !sFeld) return; const still = ruhig();
  for (const s of H.st.values()) { const w = zeit / 1700 + s.ph; s.x += (s.zx - s.x) * (still ? 1 : .09); s.y += (s.zy - s.y) * (still ? 1 : .09); s.dx = s.x + (still ? 0 : Math.sin(w) * 1.2); s.dy = s.y + (still ? 0 : Math.cos(w * .8) * 1.6); s.el.style.transform = `translate(${s.dx.toFixed(1)}px,${s.dy.toFixed(1)}px)`; }
  const p = $('#hlin').children;
  // Linien berühren die Sterne nicht. Steil nach unten beginnen sie erst unter dem Namen in der Mitte
  H.linien.forEach((l, i) => { const a = H.st.get(l.a), b = H.st.get(l.b), dx = b.dx - a.dx, dy = b.dy - a.dy, d = Math.hypot(dx, dy) || 1, u = Math.min(.45, (a.frei > 12 && dy > d * .3 ? 42 : a.frei) / d), v = Math.min(.45, b.frei / d); p[i].setAttribute('d', `M${(a.dx + dx * u).toFixed(1)} ${(a.dy + dy * u).toFixed(1)}L${(b.dx - dx * v).toFixed(1)} ${(b.dy - dy * v).toFixed(1)}`); });
  if (!still) hBild = requestAnimationFrame(hTakt);
}
function hKarte() {
  const f = $('#hkarte'), N = netz();
  if (ort.v !== 'um') { f.innerHTML = H.seiten > 1 ? `<button type="button" class="c hmehr" data-hteil>${(ort.teil || 0) + 1 < H.seiten ? T`Weitere Sternbilder` : T`Zurück zu den häufigsten`}</button>` : ''; return; }
  const x = umStern(ort), alle = `<button type="button" class="c" data-sfrage="${E(x.name.split(', ')[0])}">${T`Alle Einträge`}</button>`;
  if (!Sterne.nachbarn(N, ort.key).length) { f.innerHTML = `<div class="card"><b class="h3">${T`Noch kein Sternbild`}</b><p class="cap">${x.tage ? T`Seit dem ${lang(Z.datum(N.seit))} an ${x.tage === 1 ? T`einem Tag` : T`${x.tage} Tagen`} eingetragen.` : T`Seit dem ${lang(Z.datum(N.seit))} nicht eingetragen.`} ${T`Andere Sterne kommen dazu, wenn etwas an mindestens 5 Tagen aus 3 Wochen zusammen vorkommt und deutlich öfter als sonst.`}</p>${alle}</div>`; return; }
  if (!ort.wahl) { f.innerHTML = `<div class="card"><b class="h3">${T`An ${x.tage === 1 ? T`einem Tag` : T`${x.tage} Tagen`} eingetragen`}</b><p class="cap">${T`Seit dem ${lang(Z.datum(N.seit))}.`} ${T`Tippe auf einen Stern für mehr.`}</p>${alle}</div>`; return; }
  const p = Sterne.nachbarn(N, ort.key).find(p => p.y === ort.wahl), y = nStern(ort.wahl), wo = Sterne.lage(p), z = (a, n, w, kl = '') => `<span>${w}</span><i class="anteil${kl}" data-stil="--a:${(100 * a / n).toFixed(1)}%"></i><span class="num">${T`${a} von ${n} Tagen`}</span>`;
  f.innerHTML = `<div class="card"><b class="h3">${E(y.name)}</b><span class="cap">${wo === 'v' ? T`meist vorher, ${dauerWort(p.dauer)} vor ${E(gebeugt(x, 'em'))}` : wo === 'n' ? T`meist danach, ${dauerWort(p.dauer)} nach ${E(gebeugt(x, 'em'))}` : T`ohne feste Reihenfolge`}</span><div class="paar">${z(p.a, p.n, T`dann`)}${z(p.c, p.o, T`sonst`, ' ohne')}</div><div class="reihe"><button type="button" class="c" data-sfrage="${E(T`${x.name.split(', ')[0]} und ${y.name.split(', ')[0]}`)}">${T`Tage ansehen`}</button><button type="button" class="c" data-hmitte="${E(ort.wahl)}">${T`In die Mitte`}</button></div><p class="cap">${T`Seit dem ${lang(Z.datum(N.seit))}.`} ${T`Muss nicht die Ursache sein.`}${[x, y].some(s => s.fach === 'med') ? ' ' + T`Setz Medikamente deswegen nicht ab, frag in deiner Praxis.` : ''}</p></div>`; stile(f);
}
// Alle Knöpfe der Suche. Sagt, ob einer davon gemeint war
function sucheKlick(d, k) {
  if ('lupe' in d) sucheAn();
  else if ('ehimmel' in d) sternAuf(d.ehimmel);
  else if ('esuche' in d) sucheVon(d.esuche);
  else if (!k.closest('.ueber,#tleiste')) return false;
  else if ('sweg' in d) sucheZurueck();
  else if ('szu' in d) sucheEnde(true);
  else if ('slauf' in d) { ort.nr += +d.slauf; zumTreffer(); }
  else if ('sfrag' in d) { Object.assign(ort, { q: d.sfrag, nur: null, genau: null, teile: null, max: 0 }); $('#sfrage').value = d.sfrag; zeigeSuche(); $('#serg').scrollTop = 0; $('#sfrage').focus({ preventScroll: true }); if (matchMedia('(pointer:coarse)').matches) $('#sfrage').blur(); }
  else if ('steil' in d) { const t = ort.teile[d.steil]; Object.assign(ort, { q: t.name, genau: t, max: 0 }); $('#sfrage').value = t.name; zeigeSuche(); $(`[data-steil="${d.steil}"]`)?.focus({ preventScroll: true }); }
  else if ('snur' in d) { ort.nur = d.snur; ort.max = 0; zeigeSuche(); $(`[data-snur="${CSS.escape(d.snur)}"]`)?.focus({ preventScroll: true }); }
  else if ('smehr' in d) { const n = $('#serg').querySelectorAll('[data-shin],[data-e]').length; ort.max = (ort.max || MEHR) + 40; zeigeSuche(); $('#serg').querySelectorAll('[data-shin],[data-e]')[n]?.focus({ preventScroll: true }); }
  else if ('shin' in d || 'e' in d) { const id = d.shin || d.e; zeig({ v: 'treffer', liste: ort.treffer, nr: ort.treffer.indexOf(id), name: ort.name }); }
  else if ('shimmel' in d) zeig({ v: 'himmel' });
  else if ('sum' in d) zeig({ v: 'um', key: d.sum });
  else if ('sfrage' in d) zeig({ v: 'suche', q: d.sfrage });
  else if ('hdran' in d) { const x = ort.teile.find(t => t.key === d.hdran); zeig({ ...ort, key: x.key, stern: x, wahl: null }, false); $(`[data-hdran="${CSS.escape(x.key)}"]`)?.focus({ preventScroll: true }); }
  else if ('hmitte' in d) { ort.wahl = null; zeig({ v: 'um', key: d.hmitte }); }
  else if ('hteil' in d) zeig({ v: 'himmel', teil: ((ort.teil || 0) + 1) % H.seiten }, false);
  else if ('stern' in d) { if (ort.v === 'himmel') zeig({ v: 'um', key: d.stern }); else { ort.wahl = d.stern === ort.key || d.stern === ort.wahl ? null : d.stern; hWahl(); } }
  return true;
}
document.addEventListener('input', ev => { if (ev.target.id !== 'sfrage') return; Object.assign(ort, { q: ev.target.value, nur: null, genau: null, teile: null, max: 0 }); zeigeSuche(); $('#serg').scrollTop = 0; });
document.addEventListener('keydown', ev => {
  if (!ort || blatt.open || Schloss.zu()) return;
  if (ev.key === 'Enter' && ev.target.id === 'sfrage') ev.target.blur(); else if (ev.key === 'Escape') { ev.preventDefault(); sucheZurueck(); }
});
addEventListener('resize', () => { if (H) himmelBild(); });

/* ---------- Kalender ---------- */
const raster = (j, m) => ({ vor: (new Date(j, m, 1).getDay() + 6) % 7, n: new Date(j, m + 1, 0).getDate() });
const wochentage = () => T`Mo Di Mi Do Fr Sa So`.split(' ').map(t => `<span class="lab">${t}</span>`).join('');
const schluessel = (j, m, d) => Z.tag(new Date(j, m, d, 12));
// Vorhersage als Spanne. Ist sie vorbei, steht das da, statt still ein neues Datum zu zeigen
const spanne = (a, b) => { const x = langOhne(Z.datum(a)), y = langOhne(Z.datum(b)); return (x.split(' ')[1] === y.split(' ')[1] ? x.split(' ')[0] : x) + ' ' + T`bis` + ' ' + y; };
const vorschau = () => mitZyklus() ? Z.naechste(perioden(), heute(), zeiten()) : null;
function naechste(knopf) {
  const v = vorschau();
  // Nach einer Schwangerschaft wartet die Vorhersage auf die nächste Periode
  if (!v) return mitZyklus() && !lauf() && zeiten().length ? `<div class="card infos vor"><span class="lab">${T`Nächste Periode`}</span><b>${T`Noch keine Vorhersage`}</b><span class="cap">${T`Sie kommt wieder, sobald du deine nächste Periode einträgst.`}</span></div>` : '';
  const n = Z.abstand(heute(), v.mitte);
  const [a, b] = {
    kommt: [spanne(v.von, v.bis), T`am ehesten um den ${langOhne(Z.datum(v.mitte))}` + ', ' + (n === 1 ? T`in einem Tag` : T`in ${n} Tagen`)],
    jetzt: [spanne(v.von, v.bis), T`kann jetzt jeden Tag kommen`],
    spaet: [T`Später als gedacht`, T`erwartet war sie ${spanne(v.von, v.bis)}. Schon da gewesen? Dann trag sie nach.`],
    alt: [T`Noch keine Vorhersage`, T`Die letzte eingetragene Periode ist zu lange her. Trag die neueste ein.`],
  }[v.lage], innen = `<span class="lab">${T`Nächste Periode`}</span><b>${a}</b><span class="cap">${b}</span>`;
  return knopf ? `<button type="button" class="card infos vor" data-zyklus>${innen}</button>` : `<div class="card infos vor">${innen}</div>`;
}
// nur: Phasen, die zu sehen sind
const farben = (nur, linie) => `<div class="cap lg${linie ? ' zl' : ''}">${Object.entries(D.phasen).filter(([k]) => !nur || nur.has(k)).map(([k, p]) => `<span><i class="${k}"></i>${T(p[3])}</span>`).join('')}</div>`;
// Kalender und Rückblick: die Phase ist das Muster der Linie, die Farbe gehört allein der Stimmung. Die Legende zeigt beides
const launen = () => `<div class="cap lg">${D.stimmen.map(([n], i) => `<span><i class="g${i + 1}"></i>${T(n)}</span>`).join('')}</div>`;
const krankImMonat = (j, m) => Array.from({ length: raster(j, m).n }, (_, i) => schluessel(j, m, i + 1)).some(t => Krank.am(krankAlle(), t, heute()).length);
const legende = (arten, krank) => `<div class="lgs">${arten && [...arten].some(k => D.phasen[k]) ? farben(arten, 1) : ''}${launen()}${krank ? `<div class="cap lg"><span><i class="kr"></i>${T`krank`}</span></div>` : ''}</div>`;
const ganz = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const jeTag = l => { const je = {}; for (const e of l) (je[Z.tag(e.t)] ||= []).push(e); return je; };
const launeFarbe = n => n ? D.stimmen[n - 1][1] : nf('#D9D4F5'); // ohne Stimmung bleibt die Welle hell
const laune = l => l.findLast(e => e.kind === 'stimmung')?.level || null;
// Der Monat als Gezeiten: je Woche eine Welle, hoch heißt heftig, in der Farbe der Stimmung. Die Linie darunter ist der Zyklus, voll nur für eingetragene Periodentage
function wochen(j, m, je, v, lf) {
  const kr = krankAlle(), krankAm = t => !!t && Krank.am(kr, t, heute()).length > 0;
  const h = heute(), { vor, n } = raster(j, m), a = t => t <= h && je[t] ? D.aufruhr(je[t]) : null; let g = '';
  for (let mo = 1 - vor; mo <= n; mo += 7) {
    const tage = Array.from({ length: 7 }, (_, i) => mo + i).map(d => d >= 1 && d <= n ? schluessel(j, m, d) : null), im = t => t ? a(t) : null;
    const erster = tage.find(Boolean), letzter = tage.findLast(Boolean), rand = (t, r) => t && (tage[0] && r < 0 || tage[6] && r > 0) ? a(Z.plus(t, r)) : null;
    g += `<div class="woche">${Wellen.folge(tage.map(im), tage.map(t => launeFarbe(t && je[t] && laune(je[t]))), { vor: rand(erster, -1), nach: rand(letzter, 1), id: 'kw' + (mo + vor) })}`;
    for (const t of tage) {
      if (!t) { g += '<span></span>'; continue; }
      const p = t <= h ? phase(t) : null, w = t > h && v?.von <= t && t <= v?.bis, sw = lf && G.stand(lf, t), neu = sw?.neu && t <= lf && sw.woche, z = (je[t] || []).length, auf = a(t), art = w ? 'v' : p?.art || '', ka = krankAm(t), kl = ka ? ` kr${krankAm(Z.plus(t, -1)) ? '' : ' kra'}${krankAm(Z.plus(t, 1)) ? '' : ' kre'}` : '';
      g += `<button type="button" data-ktag="${t}" class="${art}${kl}${t === h ? ' heute' : ''}${t === S.kt ? ' an' : ''}" aria-pressed="${t === S.kt}"${t === h ? ' aria-current="date"' : ''} tabindex="-1"${t > h && !w && !neu && t !== lf ? ' disabled' : ''} aria-label="${lang(Z.datum(t))}${p ? ', ' + (T(D.phasen[p.art]?.[2]) || T`Schwangerschaft`) : ''}${neu ? ', ' + T`${neu}. Woche beginnt` : ''}${t === lf ? ', ' + T`errechneter Termin` : ''}${w ? ', ' + T`Periode erwartet` : ''}${ka ? ', ' + T`krank` : ''}${z ? `, ${z} ${z > 1 ? T`Einträge` : T`Eintrag`}, ${auf < .25 ? T`ruhiger Tag` : auf < .55 ? T`bewegter Tag` : T`heftiger Tag`}` : ''}"><b>${+t.slice(8)}</b>${neu ? `<em>${T`${neu}. W`}</em>` : ''}</button>`;
    }
    g += '</div>';
  }
  return g;
}
// Gleiche Einträge des Tages zusammen, mit der größten Stärke
function buendel(l) {
  const m = new Map();
  for (const e of l) if (e.kind !== 'stimmung') { const k = e.kind + wort(e), x = m.get(k); x ? (x.n++, x.level = Math.max(x.level, +e.level || 0)) : m.set(k, { e, n: 1, level: +e.level || 0 }); }
  return [...m.values()];
}
const ktChips = (l, max) => { const b = l.slice(0, max); return b.length ? `<span class="ktchips">${b.map(({ e, n, level }) => `<span>${['symptom', 'stuhl', 'unslip'].includes(e.kind) ? '' : icon(bildVon(e))}<i>${E(wort(e))}</i>${n > 1 ? `<small class="num">${n}×</small>` : ''}${e.kind === 'symptom' && level ? st(level) : ''}</span>`).join('')}${l.length > max ? `<span class="rest">+${l.length - max}</span>` : ''}</span>` : ''; };
// Unter dem Monat: der angetippte Tag, in einem früheren Monat ohne Auswahl der ganze Monat
function tagKarte() {
  const l = log(), t = S.kt, h = heute();
  if (!t) {
    const [j, m] = S.monat, im = l.filter(e => Z.tag(e.t).startsWith(schluessel(j, m, 1).slice(0, 7))), g = [1, 2, 3, 4, 5].map(n => im.filter(e => e.kind === 'stimmung' && e.level === n).length);
    if (schluessel(j, m, 1) > h) return '';
    return `<div class="card kt"><span class="ktkopf"><span><b>${monat(new Date(j, m))}</b><span class="cap">${im.length || T`keine`} ${im.length === 1 ? T`Eintrag` : T`Einträge`}</span></span></span>${g.some(Boolean) ? `<span class="ktges">${g.map((n, i) => `<span class="g${i + 1}${n ? '' : ' null'}">${gesicht(i + 1)}<span class="num">${n}</span></span>`).join('')}</span>` : ''}${ktChips(buendel(im.filter(e => e.kind === 'symptom')).sort((a, b) => b.n - a.n).map(x => ({ ...x, level: 0 })), 5)}</div>`;
  }
  const tl = l.filter(e => Z.tag(e.t) === t), g = laune(tl), v = vorschau(), w = t > h && v?.von <= t && t <= v?.bis, p = phase(t), b = buendel(tl), wann = ganz(Z.datum(t));
  const neben = t === lauf() ? T`errechneter Termin` : w ? T`Periode erwartet` : t > h ? (G.stand(lauf(), t) ? T`${G.stand(lauf(), t).woche}. Woche beginnt` : '') : p?.art === 'w' ? T`Schwangerschaft` : p || imLauf(t) ? phasenText(t, p, '') : '';
  const kopf = `${g ? `<span class="g${g}">${gesicht(g)}</span>` : ''}<span><b>${nah(t) ? titelTag(t) + ', ' + wann.replace(/^\S+ /, '') : wann}</b>${neben ? `<span class="cap">${neben}</span>` : ''}</span>`;
  if (t > h) return `<div class="card kt"><span class="ktkopf">${kopf}</span></div>`;
  const kr = Krank.am(krankAlle(), t, h), krz = kr.length ? `<span class="ktchips">${kr.map(x => `<span>${icon('krank')}<i>${E(krankWort(x))}</i></span>`).join('')}</span>` : '';
  if (!tl.length) return `<div class="card kt"><span class="ktkopf">${kopf}</span>${krz}<button type="button" class="tag" ${t === h ? 'data-neu' : `data-am="${t}"`}>${icon('plus')}${t === h ? T`Eintrag hinzufügen` : T`Nichts eingetragen. Nachtragen?`}</button></div>`;
  return `<button type="button" class="card kt" data-kauf="${t}"><span class="ktkopf">${kopf}${icon('re')}</span>${krz}${ktChips(b, 7)}</button>`;
}
// rein: der Monat ist neu im Bild, dann steigen die Wellen einmal auf
function kalender(rein) {
  const jetzt = new Date(), a = S.monat ||= [jetzt.getFullYear(), jetzt.getMonth()], [j, m] = a, h = heute(), l = log(), dieser = h.startsWith(schluessel(j, m, 1).slice(0, 7)), v = vorschau(), spaeter = schluessel(j, m, 1) > h, lf = lauf();
  if (S.kt === undefined) S.kt = dieser ? h : null;
  himmel(h, l);
  const pos = $('.kal')?.scrollTop || 0, kurzVor = v && ['kommt', 'jetzt'].includes(v.lage), n = v && Z.abstand(h, v.mitte);
  const arten = new Set(Array.from({ length: raster(j, m).n }, (_, i) => schluessel(j, m, i + 1)).filter(t => t <= h).map(t => phase(t)?.art).filter(x => D.phasen[x]));
  app.innerHTML = `<header><div><h1 class="h1" aria-live="polite">${monat(new Date(j, m))}${j !== jetzt.getFullYear() ? `<span class="jahr">${j}</span>` : ''}</h1></div><div class="rechts">${dieser ? '' : `<button type="button" class="tag ac" data-monat="0">${T`Heute`}</button>`}<button type="button" class="rund" data-monat="-1" aria-label="${T`Monat zurück`}">${icon('li')}</button><button type="button" class="rund" data-monat="1" aria-label="${T`Monat vor`}"${schluessel(j, m + 1, 1) > letzterMonat() ? ' disabled' : ''}>${icon('re')}</button>${ichBubble()}</div></header>
  <main class="kal"><div class="monat${rein ? ' rein7' : ''}${lf ? ' mitw' : ''}${mitZyklus() || lf ? '' : ' ohnez'}"><div class="tage">${wochentage()}</div>${wochen(j, m, jeTag(l), v, lf)}</div>${legende(mitZyklus() && (!lf || schluessel(j, m, 1) < G.beginn(lf)) ? arten : null, krankImMonat(j, m))}
  <section id="ktag" aria-live="polite">${tagKarte()}</section>
  <div class="liste">${!dieser && !spaeter ? '' : lf ? terminKarten(lf) : kurzVor ? `<button type="button" class="card rc" data-zyklus><span><b>${T`Nächste Periode`}</b>${T`etwa ${spanne(v.von, v.bis)}`}</span>${icon('re')}</button>` : naechste(true)}${spaeter ? '' : `<button type="button" class="card rc" data-rueck><b>${lf ? T`Rückblick` : T`Rückblick und Empfehlungen`}</b>${icon('re')}</button>`}</div></main>${nav()}`;
  $('.kal').scrollTop = pos; kalHalt();
}
// Der Monat ist ein einziger Halt für die Tabtaste: der gewählte Tag, sonst heute, sonst der erste. Die Pfeiltasten gehen von dort weiter
const kalTage = () => [...app.querySelectorAll('[data-ktag]:not(:disabled)')];
function kalHalt(t) {
  const l = kalTage(), ziel = D.kalHalt(l.map(b => b.dataset.ktag), t || S.kt, heute());
  for (const b of l) b.tabIndex = b.dataset.ktag === ziel ? 0 : -1;
  return l.find(b => b.dataset.ktag === ziel);
}
addEventListener('keydown', ev => {
  const von = ev.target.dataset?.ktag, n = von && D.kalPfeil(ev); if (!n || ev.defaultPrevented) return;
  const ziel = D.kalZiel(kalTage().map(b => b.dataset.ktag), von, n, Z.plus); ev.preventDefault();
  if (ziel) kalHalt(ziel).focus();
});
// Ein Tipp wählt den Tag, der zweite öffnet ihn in der Timeline
function waehleTag(t) {
  if (S.kt === t && t <= heute()) return oeffneTag(t);
  S.kt = t; app.querySelectorAll('[data-ktag]').forEach(b => { const an = b.dataset.ktag === t; b.classList.toggle('an', an); b.setAttribute('aria-pressed', an); });
  kalHalt(t); $('#ktag').innerHTML = tagKarte();
}
// Zurück im Kalender steht man wieder am selben Tag
function oeffneTag(t) { S.zurueck = { monat: S.monat, kt: t }; springe(t); }
// Nach vorn geht es bis zum Ende der Vorhersage oder zum Termin
const letzterMonat = () => { const b = lauf() || vorschau()?.bis || ''; return b > heute() ? b : heute(); };
function blaettere(n) {
  const d = n ? new Date(S.monat[0], S.monat[1] + n, 1) : new Date();
  if (Z.tag(d) > letzterMonat()) return;
  S.monat = [d.getFullYear(), d.getMonth()]; S.kt = undefined; kalender(true);
}

/* ---------- Wissen ---------- */
// Schlüssel sind immer die deutschen Namen, wtext holt den Text in der gewählten Sprache
const TEXTE = WISSEN, wtext = Sprachen.wissen, ARZT = 'Wann zum Arzt', HILFE = [['112', 'Notruf', 'Bei Lebensgefahr'], ['116117', 'Ärztlicher Bereitschaftsdienst', 'Wenn die Praxis zu hat'], ['08001110111', 'Telefonseelsorge 0800 1110111', 'Kostenlos, rund um die Uhr']];
const anTagen = n => n === 1 ? T`An einem der letzten 14 Tage` : T`An ${n} der letzten 14 Tage`;
const wChips = l => `<div class="reihe">${l.map(n => `<button type="button" class="c" data-wissen="${E(n)}">${E(nenne(n))}</button>`).join('')}</div>`;
const wReihe = (n, c) => `<button type="button" class="card rc" data-wissen="${E(n)}"><span><b>${E(nenne(n))}</b>${c || ''}</span>${icon('re')}</button>`;
function wListe(q) {
  if (q.trim()) { const l = Nachschlag.suche(q); return l.length ? `<div class="liste">${l.map(n => wReihe(n)).join('')}</div>` : `<p class="body" role="status">${T`Dazu gibt es noch keinen Text.`}</p>`; }
  const gerade = Nachschlag.zuletzt(log(), heute()).filter(x => Object.hasOwn(TEXTE, x.name)).slice(0, 3);
  return `${gerade.length ? `<div class="gr"><h2 class="lab">${T`Bei dir gerade`}</h2><div class="liste">${gerade.map(x => wReihe(x.name, anTagen(x.tage))).join('')}</div></div>` : ''}
  <div class="gr"><h2 class="lab">${T`Körper`}</h2>${wChips(D.koerper)}</div>${lauf() ? `<div class="gr"><h2 class="lab">${T`In der Schwangerschaft`}</h2>${wChips([G.ZEICHEN, G.THEMA, ...G.SYMPTOME])}</div>` : ''}<div class="gr"><h2 class="lab">${T`Gefühl`}</h2>${wChips(D.gefuehl)}</div>
  <div class="gr"><h2 class="lab">${T`Themen`}</h2>${wChips([...Object.keys(TEXTE).filter(n => TEXTE[n].thema && !TEXTE[n].nur), ARZT])}</div>${hinweis()}`;
}
function wissen() {
  himmel();
  if (!$('#wliste')) app.innerHTML = `<header><h1 class="h1">${T`Wissen`}</h1><div class="rechts">${ichBubble()}</div></header>
  <main class="kal wissen"><input id="wsuche" type="search" class="card feld" placeholder="${T`Symptom oder Thema`}" aria-label="${T`Symptom oder Thema suchen`}" autocomplete="off" enterkeyhint="search"><div id="wliste"></div></main>${nav()}`;
  $('.ich').innerHTML = ichInnen(); $('#wliste').innerHTML = wListe($('#wsuche').value); // die Suche behält Text und Fokus
}
app.addEventListener('input', ev => { if (ev.target.id === 'wsuche') $('#wliste').innerHTML = wListe(ev.target.value); });
const hilfeReihe = ([nr, n, c]) => `<a class="card rc" href="tel:${nr}"><span><b>${T(n)}${nr.length > 6 ? '' : ' ' + nr}</b>${T(c)}</span>${icon('re')}</a>`, hilfe = () => `<div class="liste">${HILFE.map(hilfeReihe).join('')}</div>`;
// Der eine allgemeine Hinweis, überall im selben Wortlaut: Krankheiten, Wissen, Einstellungen und vor dem ersten Eintrag. Nur die Einwilligung zeigt oben eine kurze Fassung, der ganze steht dort unter „Mehr dazu“
const hinweis = () => `<p class="cap hinweis">${T`Symptide ist keine Medizin-, Physio- oder Psychotherapie-App. Es hilft dir beim Festhalten, stellt keine Diagnosen und ersetzt keine Behandlung. Die Texte sind nicht ärztlich geprüft. Geh mit Beschwerden in eine Praxis, im Notfall ruf die 112.`}</p>`;
const wAbschnitt = (t, innen) => `<div class="gr"><h3 class="lab">${t}</h3>${innen}</div>`;
const stimmen = () => D.stimmen.map(x => T(x[0]));
const uebersetzt = () => Sprachen.ist() === 'de' ? '' : ' ' + T`Eigene Übersetzung aus dem Deutschen, nicht ärztlich geprüft.`;
function wissenBlatt(n) {
  B = null; stufe = lauf() ? schwangerBlatt : kontoBlatt;
  if (n === ARZT) {
    // Gleiche Hinweise stehen nur einmal da, mit allen Namen davor
    const teil = k => { const m = new Map(); for (const name of Object.keys(TEXTE)) { const x = wtext(name); if (x[k] && !x.nur) m.set(x[k], [...(m.get(x[k]) || []), nenne(name)]); } return punkte([...m].map(([text, namen]) => `${namen.join(', ')}: ${text}`)); };
    oeffne(nenne(ARZT), '', `<p class="body">${T`Wenn sich etwas falsch anfühlt, ruf an. Du brauchst dafür keinen Grund aus dieser Liste.`}</p>${hilfe()}${wAbschnitt(T`Sofort Hilfe holen`, teil('sofort'))}${wAbschnitt(T`In die Praxis`, teil('praxis'))}`);
  } else {
    const w = wtext(n), name = nenne(n); if (!w) return;
    const quellen = l => l.length ? `${T`Quellen`}: ${l.map(([t, u]) => `<a href="${E(u)}" target="_blank" rel="noopener noreferrer">${E(t)}</a>`).join(', ')}. ` : '', gross = lauf() ? G.ZEICHEN : ARZT;
    if (w.eilig) { oeffne(E(name), '', `<p class="body">${T`Wenn sich etwas falsch anfühlt, ruf an. Du brauchst dafür keinen Grund aus dieser Liste.`}</p>${hilfe()}${wAbschnitt(T`Sofort in Praxis oder Kreißsaal anrufen`, punkte(w.eilig))}${wAbschnitt(T`Noch heute anrufen`, punkte(w.heute))}<p class="cap">${quellen(w.quellen)}${T`Das ersetzt keinen ärztlichen Rat.`}${uebersetzt()}</p>`); $('.binnen').scrollTop = 0; return $('#titel').focus({ preventScroll: true }); }
    const schwanger = w.schwanger ? wAbschnitt(T`In der Schwangerschaft`, `<p class="body">${E(w.schwanger)}</p>`) : '';
    const tage = Nachschlag.zuletzt(log(), heute()).find(x => x.name === n)?.tage, vor = vorschau() && Rueckblick(log(), perioden(), heute(), 'zyklus', stimmen()).ausblick.find(x => x.startsWith(name + ': '));
    const dir = tage || vor ? `<div class="card infos"><span class="lab">${T`Bei dir`}</span>${tage ? `<b>${anTagen(tage)}</b>` : ''}${vor ? `<span class="cap">${E(vor.slice(name.length + 2).replace(/^i/, 'I'))}</span>` : ''}</div>` : '';
    oeffne(E(name), '', `${dir}${lauf() ? schwanger : ''}${w.hilft ? wAbschnitt(w.tipp ? T`Was helfen kann` : T`Idee`, `<ul class="hilft">${w.hilft.map(x => `<li>${E(x)}</li>`).join('')}</ul>`) : ''}${wAbschnitt(T`Kurz erklärt`, `<p class="body">${E(w.kurz)}</p>${w.punkte ? punkte(w.punkte) : ''}`)}
    ${w.sofort ? `<div class="card infos rat"><h3 class="lab">${T`Sofort Hilfe holen, im Notfall 112`}</h3><span>${E(w.sofort)}</span></div>` : ''}${w.praxis ? wAbschnitt(T`In die Praxis`, `<p class="body">${E(w.praxis)}</p>`) : ''}${lauf() ? '' : schwanger}
    ${w.sofort || w.praxis || w.nur ? wReihe(w.nur ? G.ZEICHEN : gross) : ''}<p class="cap">${w.hinweis ? E(w.hinweis) + ' ' : ''}${quellen(w.quellen)}${T`Das ersetzt keinen ärztlichen Rat.`}${uebersetzt()}</p>`);
  }
  $('.binnen').scrollTop = 0; $('#titel').focus({ preventScroll: true });
}

/* ---------- Datumswahl für die Periode ---------- */
let P = null;
// P.fest: genau ein Tag zwischen P.min und P.max. P.tun läuft beim Antippen
const tagPicker = (von, min, max, tun) => { const d = Z.datum(von || heute()); P = { fest: true, raum: false, von, bis: null, min, max, tun, m: [d.getFullYear(), d.getMonth()] }; };
const neuerPicker = () => { const d = new Date(); P = { raum: true, von: null, bis: null, m: [d.getFullYear(), d.getMonth()] }; };
function picker() {
  const [j, m] = P.m, { vor, n } = raster(j, m), h = heute(), e = P.raum ? P.bis : P.von; let g = '';
  for (let d = 1; d <= n; d++) {
    const t = schluessel(j, m, d), a = t === P.von, z = t === (e || P.von), in_ = P.von && e && t > P.von && t < e;
    g += `<button type="button" data-pt="${t}" class="${a ? 'a ' : ''}${z ? 'e ' : ''}${in_ ? 'in ' : ''}${t === h ? 'heute' : ''}" aria-pressed="${!!(a || z || in_)}" aria-label="${lang(Z.datum(t))}"${t > (P.max || h) || t < (P.min || '') ? ' disabled' : ''}>${d}</button>`;
  }
  const text = P.von ? P.raum && P.bis ? vonBis(P.von, P.bis) : lang(Z.datum(P.von)) + (P.raum ? ', ' + T`bis wann?` : '') : P.fest ? T`Tippe den Tag an` : P.raum ? T`Tippe den ersten Tag` : T`Tippe den Tag, an dem sie begann`;
  return `${P.fest ? '' : `<div class="seg">${[[T`Ein Tag`, 0], [T`Zeitraum`, 1]].map(([t, r]) => `<button type="button" data-raum="${r}" aria-pressed="${P.raum === !!r}"${P.raum === !!r ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`}
  <div class="kopf"><span><b>${monat(new Date(j, m))} ${j}</b><br><span class="lab ac" aria-live="polite">${text}</span></span><span class="rechts"><button type="button" class="rund" data-pm="-1" aria-label="${T`Monat zurück`}">${icon('li')}</button><button type="button" class="rund" data-pm="1" aria-label="${T`Monat vor`}"${schluessel(j, m + 1, 1) > (P.max || h) ? ' disabled' : ''}>${icon('re')}</button></span></div>
  <div class="tage">${wochentage()}${'<span></span>'.repeat(vor)}${g}</div>`;
}
function pickerKlick(d) {
  if (d.pt && P.tun) return P.tun(d.pt);
  if ('raum' in d) { P.raum = d.raum === '1'; P.bis = null; }
  else if (d.pm) { const x = new Date(P.m[0], P.m[1] + +d.pm, 1); P.m = [x.getFullYear(), x.getMonth()]; }
  else if (P.raum && P.von && !P.bis && d.pt >= P.von && Z.abstand(P.von, d.pt) < 15) P.bis = d.pt;
  else { P.von = d.pt; P.bis = null; }
  const b = $('#picker'), f = document.activeElement?.dataset; b.innerHTML = picker();
  const k = f && Object.keys(f)[0]; if (k) b.querySelector(`[data-${k}="${f[k]}"]:not(:disabled)`)?.focus();
  document.querySelectorAll('[data-pok]').forEach(x => { x.disabled = !P.von; });
}
const merkePeriode = (von, ende) => db.ergaenze('meta/perioden', Z.trage(perioden(), von, ende));

/* ---------- Startseiten ---------- */
const seite = h => { app.innerHTML = `<main class="seite">${h}</main>`; };
const iosTipp = () => /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? `<p class="cap">${T`Als App: im Browser auf Teilen tippen, dann "Zum Home-Bildschirm". Melde dich danach dort an.`}</p>` : '';
let einbau = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); einbau = e; }); addEventListener('appinstalled', () => { einbau = null; });
function tuer(netz = true, hinweis = '') {
  S.da = S.mond = false; sucheEnde(); S.tab = 'zeit'; merkTab(false); kWege = null; vertragWeg(); blatt.close(); if (netz) Schloss.oeffne(); if (!nacht()) himmel(); // abgemeldet ist nichts mehr zu verbergen
  if (!netz) Startbild.aus(); else Startbild.an();
  if (!netz) return seite(`<h1 class="h1">${T`Kein Netz`}</h1><p class="body">${T`Zum Anmelden brauchst du einmal eine Verbindung.`}</p><div class="unten"><button type="button" class="btn" data-nochmal>${T`Nochmal versuchen`}</button><button type="button" class="btn2" data-ohnekonto>${T`Ohne Konto starten`}</button></div>`);
  const v = verbinde(), nein = v ? `<button type="button" class="btn2" data-verbnein>${T`Abbrechen`}</button>` : `<button type="button" class="btn2" data-ohnekonto>${T`Ohne Konto starten`}</button>`;
  // Den Namen zeichnet Startbild, hier steht er für Vorleser
  app.innerHTML = `<main class="tor"><h1 class="vh">Symptide</h1><p class="body">${v ? T`Melde dich an, um ${APPS[v.app]} mit Symptide zu verbinden.` : T`Was du spürst, auf einem Zeitstrahl.`}</p>${v ? '' : iosTipp()}<form></form>${rechtliches()}</main>${sprachWahl(true)}`;
  pruefeKuendbar();
  Anmelden.zeige($('.tor form'), { hinweis, neben: nein, fertig: drin });
}
// Was es heißt, wenn die Einträge nur hier liegen. Safari räumt Seiten nach sieben Tagen ohne Besuch ab, Apps auf dem Home-Bildschirm nicht
// (https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/, gelesen 2026-12-27)
const lokalText = () => `<p class="body">${T`Deine Einträge bleiben auf diesem Gerät. Kein Server und keine KI bekommt sie.`}</p>
  <p class="body">${T`Dafür kann sie auch niemand zurückholen: Geht das Gerät verloren oder löschst du die Browserdaten, sind sie weg. Lade sie ab und zu herunter, unter Einstellungen, Daten und Datenschutz.`}</p>
  ${/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? `<p class="body"><b>${T`Leg Symptide zuerst auf den Home-Bildschirm und starte dort. Im Browser löscht das iPhone die Einträge, wenn du sieben Tage nicht hier warst.`}</b></p>` : ''}
  <p class="body">${T`Frei sprechen, Empfehlungen und Mitteilungen gehen so nicht. Du kannst jederzeit umschalten.`}</p>`;
function ohneKonto() {
  Startbild.aus();
  seite(`<h1 class="h1" tabindex="-1">${T`Nur auf diesem Gerät`}</h1>${lokalText()}${hinweis()}<div class="unten"><button type="button" class="btn" data-lokalstart>${T`Loslegen`}</button><button type="button" class="btn2" data-zurtuer>${T`Zurück`}</button></div>`);
  $('h1').focus();
}
// „Mit Symptide verbinden“ aus einer anderen App (ADR-0025). Die Anfrage kommt hinter dem # in der Adresse an und übersteht so auch die Anmeldung über
// Google oder Apple in diesem Tab. Nach zehn Minuten gilt sie nicht mehr. Ob sie stimmt, prüft der Server, auch vor dem Abbrechen
const APPS = { unslip: 'Unslip' }, VERB = 'tide-verbinde';
let verb = null;
function verbinde() {
  if (!verb) try { verb = JSON.parse(sessionStorage.getItem(VERB)); } catch (_) {}
  if (verb && !(Date.now() - verb.t < 6e5)) vergissVerb();
  return verb;
}
function vergissVerb() { verb = null; try { sessionStorage.removeItem(VERB); } catch (_) {} }
// Liest die Anfrage aus der Adresse. Liefert einen Hinweis, wenn sie nicht stimmt
function liesVerb() {
  if (!location.hash.startsWith('#verbinden=')) return '';
  const p = new URLSearchParams(location.hash.slice(1)), app = p.get('verbinden'); history.replaceState(null, '', '/');
  if (!Object.hasOwn(APPS, app)) { vergissVerb(); return T`Das Verbinden hat nicht geklappt. Starte es in der anderen App noch einmal.`; }
  verb = { app, state: p.get('state'), challenge: p.get('challenge'), t: Date.now() }; try { sessionStorage.setItem(VERB, JSON.stringify(verb)); } catch (_) {}
  return '';
}
function verbindeSeite() {
  const name = APPS[verb.app], art = !db.lokal() ? 'ja' : db.ich().id ? 'lokal' : 'fremd', schon = db.ich().unslipSeit, stand = [art, db.ich().name, schon].join(); if ($('#verbinden')?.dataset.stand === stand) return;
  zu(); himmel();
  seite(`<h1 class="h1" id="verbinden" data-stand="${E(stand)}" tabindex="-1">${T`${name} mit Symptide verbinden?`}</h1><p class="body">${T`${name} trägt dann deine Rückenschmerzen und Übungseinheiten hier ein und darf nur diese eigenen Einträge ändern und löschen.`}</p>
  <p class="body">${T`Aus deinem Tagebuch lesen kann ${name} nichts. Es erfährt nur, dass du Symptide nutzt.`}</p>${art !== 'ja' ? `<p class="body"><b>${art === 'fremd' ? T`Dafür musst du dich anmelden und deine Einträge über Geräte hinweg speichern. Bisher liegen sie nur auf diesem Gerät.` : T`Dafür müssen deine Einträge über Geräte hinweg gespeichert sein. Bisher liegen sie nur auf diesem Gerät.`}</b></p>` : `<p class="cap">${T`Trennen kannst du jederzeit in den Einstellungen unter Verbindungen.`}${schon ? ' ' + T`${name} ist schon verbunden. Die neue Verbindung ersetzt die bisherige.` : ''}</p>${db.ich().name ? `<p class="cap">${T`Du bist angemeldet als ${E(db.ich().name)}.`}</p>` : ''}`}
  <div class="unten">${art === 'fremd' ? `<button type="button" class="btn" data-konto="anmelden">${T`Anmelden`}</button>` : art === 'lokal' ? `<button type="button" class="btn" data-abgleich>${T`Über Geräte hinweg speichern`}</button>` : `<button type="button" class="btn" data-verbja>${T`Verbinden`}</button>`}<button type="button" class="btn2" data-verbnein>${T`Abbrechen`}</button></div>`);
  $('#verbinden').focus();
}
async function antworteVerb(ja) {
  const { app: a, state, challenge } = verbinde() || {};
  if (!a) { app.innerHTML = ''; toast(T`Das hat zu lange gedauert. Starte es in der anderen App noch einmal.`); return S.da ? male() : tuer(); }
  let url; try { url = await db.antworte({ app: a, state, challenge }, ja); } catch (e) {
    if (e.message !== 'daten') throw e; // eine verfälschte Anfrage: Dafür gibt es keinen Weg zurück
    vergissVerb(); app.innerHTML = ''; toast(T`Das Verbinden hat nicht geklappt. Starte es in der anderen App noch einmal.`); return S.da ? male() : tuer();
  }
  vergissVerb(); Schloss.gleichWieder(); location.href = url;
}
const codeText = c => c.match(/.{5}/g).join('-');
// Muss zu FASSUNG in src/fassung.js passen, ein Test prüft das
const FASSUNG = 4, SEITEN = 'https://get.sympti.de/';
// Kündigen und widerrufen geht ohne Anmeldung (§§ 312k, 356a BGB). Die Links stehen überall, wo auch das Impressum steht, sobald es Premium zu kaufen gab
let kuendbar = false;
const vertragLinks = () => kuendbar ? `<br><a href="/kuendigen" target="_blank" rel="noopener">${T`Verträge hier kündigen`}</a> · <a href="/kuendigen?art=widerruf" target="_blank" rel="noopener">${T`Vertrag widerrufen`}</a>` : '';
const pruefeKuendbar = () => Anmelden.anbieter().then(x => { if (!kuendbar && x?.kuendbar) { kuendbar = true; document.querySelectorAll('.recht').forEach(p => p.insertAdjacentHTML('beforeend', vertragLinks())); } });
const rechtliches = () => `<p class="cap recht"><a href="${SEITEN}datenschutz/" target="_blank" rel="noopener">${T`Datenschutzerklärung`}</a> · <a href="${SEITEN}impressum/" target="_blank" rel="noopener">${T`Impressum`}</a>${vertragLinks()}</p>`;
// Ohne Ja kommt nichts auf den Server. Wer nicht will, behält alles auf dem Gerät und kommt immer an die eigenen Daten und an das Löschen.
// S.halb: Ein Ja ist beim Übertragen abgebrochen, der Server kann schon etwas haben. S.will: Hier liegt alles nur auf dem Gerät, und die Person kann dabei bleiben. 'neu' gleich nach dem Anmelden, true vom Schalter in den Einstellungen
// Oben steht kurz, was für das Ja nötig ist: welche Daten, wofür, die KI, der Widerruf. Der volle Text steht unverändert unter „Mehr dazu“, darum blieb FASSUNG beim Kürzen gleich
function einwilligung() {
  if ($('#einwilligung')) return;
  blatt.close(); himmel();
  const schonKi = meta('ki').frei || meta('ki').ton || meta('ki').tipps;
  const haken = (id, text) => `<label class="haken"><input type="checkbox" id="${id}"><span>${text}</span></label>`;
  seite(`<h1 class="h1" id="einwilligung">${S.will ? T`Über Geräte hinweg speichern` : T`Bevor du etwas einträgst`}</h1>${S.will === 'neu' ? `<p class="body"><b>${T`Du bist angemeldet. Deine Einträge liegen weiter nur auf diesem Gerät.`}</b></p>` : ''}<p class="body">${T`Symptide speichert deine Einträge in der EU, damit du sie auf allen Geräten hast. Auch sehr Persönliches wie Krankheiten, Zyklus und Sex.`}</p>
  <p class="body">${T`Beschreibst du eine Mahlzeit, teilt eine KI in Europa den Text in Zutaten auf.`}${schonKi ? ' ' + T`Sprechen oder Empfehlungen sind bei dir schon an. Dein Ja gilt auch dafür: Aufnahme und Text gehen an dieselbe KI.` : ''}</p>
  <p class="body">${T`Widerruf jederzeit in den Einstellungen.`}</p>
  <p class="cap">${T`Symptide ist keine Medizin-, Physio- oder Psychotherapie-App und ersetzt keine Behandlung. Im Notfall ruf die 112.`}</p>
  <details class="mehrdazu"><summary>${T`Mehr dazu`}</summary><div class="gr"><p class="body">${T`Damit deine Einträge auf allen deinen Geräten da sind, speichert Symptide sie: Symptome, Gefühle, Krankheiten, Medikamente, Supplements, Verdauung, Essen, Aktivitäten, Sex, Zyklus und Schwangerschaft. Das sind Daten über deine Gesundheit und dein Sexualleben. Dafür brauchen wir dein ausdrückliches Ja.`}</p>
  <p class="body">${T`Die Einträge liegen in einer Datenbank in der EU und als Kopie auf diesem Gerät. Eine KI in Europa teilt den Text einer Mahlzeit in Zutaten auf. Sprechen, Empfehlungen und Mitteilungen schaltest du selbst ein.`}</p>${schonKi ? `<p class="body">${T`Sprechen oder Empfehlungen hast du schon eingeschaltet. Dein Ja gilt auch dafür: Aufnahme und Text gehen an dieselbe KI, die sie bis zu 30 Tage aufbewahren kann, um Missbrauch zu erkennen. Ausschalten kannst du beides jederzeit.`}</p>` : ''}
  <p class="body">${T`Du kannst jederzeit widerrufen: Schalte in den Einstellungen „Über Geräte hinweg speichern“ aus. Dann löscht Symptide die Einträge vom Server, und sie bleiben auf deinem Gerät. Was bis dahin passiert ist, bleibt erlaubt.`}</p>${hinweis()}</div></details>
  <div class="unten">${haken('ja-daten', T`Ich willige ein, dass Symptide die Daten über meine Gesundheit und mein Sexualleben so verarbeitet, wie es hier und in der Datenschutzerklärung steht.`)}${haken('ja-alter', T`Ich bin mindestens 16 Jahre alt.`)}
  <button type="button" class="btn" data-einwilligen disabled>${T`Einwilligen und weiter`}</button>${S.will ? `<button type="button" class="btn2" data-willnicht>${T`Nur auf diesem Gerät speichern`}</button>` : `<button type="button" class="btn2" data-konto="lokal">${T`Nur auf diesem Gerät speichern`}</button><button type="button" class="link" data-konto="daten">${T`Daten herunterladen oder Konto löschen`}</button>`}</div>${rechtliches()}`);
}
app.addEventListener('change', ev => { if (ev.target.closest('.haken')) $('[data-einwilligen]').disabled = !($('#ja-daten').checked && $('#ja-alter').checked); });
function frage() {
  if (!P || P.fest) neuerPicker(); himmel();
  if ($('#picker')) return;
  seite(`<div class="lab ac">Symptide</div><h1 class="h1">${T`Möchtest du deinen Zyklus dazunehmen?`}</h1><p class="body">${T`Der Himmel färbt sich dann nach deiner Phase.`}</p>${farben()}<section class="card picker"><h2 class="h2">${T`Letzte Periode`}</h2><div id="picker" class="gr">${picker()}</div><p class="cap">${T`Ungefähr reicht. Später geht das direkt in der Timeline.`}</p></section>
  <div class="unten"><button type="button" class="btn" data-ja data-pok disabled>${T`Ja, mit Zyklus`}</button><button type="button" class="btn2" data-nein>${T`Nein, nur Einträge`}</button></div>`);
}
// Die Sprache gehört zur Person, das Gerät merkt sie sich für die Anmeldung. Was in meta/sprache steht, gilt
function waehleSprache(s) {
  if (s === Sprachen.ist()) return;
  Sprachen.setze(s); S.wahl = null; app.innerHTML = '';
  if (S.da) db.ergaenze('meta/sprache', { wert: s }); else { S.sprache = s; tuer(); }
}
const sprachWahl = kurz => `<div class="seg sprache" role="group" aria-label="${T`Sprache`}">${[['de', 'Deutsch'], ['en', 'English']].map(([k, n]) => `<button type="button" data-sprache="${k}" lang="${k}" aria-pressed="${Sprachen.ist() === k}"${Sprachen.ist() === k ? ' class="on"' : ''}${kurz ? ` aria-label="${n}"` : ''}>${kurz ? k.toUpperCase() : n}</button>`).join('')}</div>`;
// Beim Start fällt der Mond einmal ins Meer (Einstellungen, Darstellung). Hinter dem Schloss wartet er, bis entsperrt ist.
// Wer über den Kurzbefehl oder eine Mitteilung kommt, will gleich zur Sache. S.mond ist nur beim ersten Zeichnen an
function mondfall() {
  if (!S.mond) return Startbild.weg();
  if (Schloss.zu()) return;
  S.mond = false; if (meta('start').mond === false || S.push || S.kurz) Startbild.aus(); else Startbild.fall();
}
function male() {
  if (!S.da) return;
  nacht();
  mondfall();
  S.wer = db.ich().id;
  const s = meta('sprache').wert; if (s && s !== Sprachen.ist()) { Sprachen.setze(s); app.innerHTML = ''; pruefeMuster(); }
  if (S.will || !db.lokal() && db.ich().einwilligung === false) return einwilligung();
  meer();
  if ($('#einwilligung')) app.innerHTML = '';
  if (verbinde()) return verbindeSeite();
  if ($('#verbinden')) app.innerHTML = '';
  if (!('an' in meta('zyklus'))) return frage();
  merkTab();
  if (S.tab === 'kal') return kalender(!$('.kal'));
  if (S.tab === 'wissen') return wissen();
  if (!$('#strahl')) app.innerHTML = '';
  zeitstrahl(); sucheFrisch();
}

/* ---------- Verlauf des Browsers ---------- */
// Die Reiter stehen als Anker in der Adresse (#kalender, #wissen), damit Neuladen dort bleibt, und der Titel der Seite nennt den Reiter
const ANKER = { kal: 'kalender', wissen: 'wissen' }, tabAusAnker = () => Object.keys(ANKER).find(k => '#' + ANKER[k] === location.hash) || 'zeit';
function merkTab(drin = true) {
  document.title = drin ? `${{ zeit: T`Timeline`, kal: T`Kalender`, wissen: T`Wissen` }[S.tab]} · Symptide` : 'Symptide';
  const soll = ANKER[S.tab] ? '#' + ANKER[S.tab] : '';
  if (drin && location.hash !== soll) history.replaceState(history.state, '', location.pathname + location.search + soll);
}
function zeigeTab(t) {
  sucheEnde(); if (rede) redeFertig(); S.tab = t; const z = t === 'kal' && S.zurueck; S.monat = z ? z.monat : null; S.kt = z ? z.kt : undefined; S.zurueck = null; S.wahl = null; S.leer = null; app.innerHTML = ''; male(); app.querySelector(`[data-tab=${t}]`)?.focus({ preventScroll: true });
}
addEventListener('hashchange', () => { const t = tabAusAnker(); if (S.da && !blatt.open && t !== S.tab) zeigeTab(t); });
// Zurück (auch die Geste von Android) schließt ein offenes Blatt, statt die App zu verlassen: Das Blatt bekommt einen eigenen Eintrag im Verlauf.
// Schließt es auf anderem Weg, geht dieser Eintrag wieder. geht: unser eigenes Zurück ist unterwegs und meint kein Blatt
let geht = false;
const blattRein = () => { if (!history.state?.blatt) history.pushState({ blatt: 1 }, ''); };
const blattRaus = () => setTimeout(() => { if (!blatt.open && history.state?.blatt && !geht) { geht = true; history.back(); } });
// Die Suche hat genauso einen Eintrag, solange sie offen ist: Zurück geht darin einen Schritt zurück, erst am Ende verlässt es sie
const sucheRein = () => { if (!history.state?.blatt && !history.state?.suche) history.pushState({ suche: 1 }, ''); };
const sucheRaus = () => setTimeout(() => { if (!ort && !blatt.open && history.state?.suche && !geht) { geht = true; history.back(); } });
addEventListener('popstate', () => {
  if (geht && S.da) merkTab(); // der Reiter kann inzwischen gewechselt haben, der alte Anker darf ihn nicht zurückholen
  if (geht && ort) sucheRein();
  if (geht) { geht = false; if (blatt.open) blattRein(); return; } // inzwischen ist ein neues Blatt offen: Es braucht seinen Eintrag wieder
  if (!blatt.open && ort) { sucheZurueck(); if (ort) sucheRein(); return; }
  if (!blatt.open) { const t = tabAusAnker(); if (S.da && t !== S.tab) zeigeTab(t); return; }
  if (nachfrage.open) { nachfrage.close(); return blattRein(); }
  // Wie Escape: von einer Unterseite erst eine Stufe zurück, sonst zu
  const e = new Event('cancel', { cancelable: true }); blatt.dispatchEvent(e);
  if (e.defaultPrevented) blattRein(); else zu();
});
// Nach dem Neuladen ist kein Blatt offen, der Eintrag dafür kann aber noch oben liegen
if (history.state?.blatt || history.state?.suche) history.replaceState(null, '', location.href);

/* ---------- Blatt ---------- */
let B = null, nachher = null, entwurf = null; // B: der Eintrag, der gerade entsteht oder bearbeitet wird
// Die Sicherheitsregel der Seite (style-src 'self') verwirft style="" im HTML, gesetzt über das Element gilt es. Darum data-stil
const stile = el => el.querySelectorAll('[data-stil]').forEach(x => { x.style.cssText = x.dataset.stil; });
// Das Profil füllt den Bildschirm, mit einem Pfeil oben links, der immer genau eine Stufe zurückführt. profil: Es ist offen, stufe: wohin der Pfeil
// auf Zyklus, Schwangerschaft und Wissen führt, wenn man von dort kommt, kRoll: wie weit die Übersicht gerollt war. Rückfragen bleiben ein Blatt (B)
let profil = false, stufe = null, kRoll = 0, rueckwaerts = false;
function oeffne(titel, rechts, innen, fuss, vorn = '') {
  const seite = profil && !B, name = () => $('#titel')?.firstChild?.textContent, war = blatt.open && seite && name();
  if ($('#kstand')) kRoll = $('.binnen').scrollTop;
  if (seite && !vorn) vorn = `<button type="button" class="rund zurueck" data-stufe aria-label="${T`Zurück`}">${icon('li')}</button>`;
  if (rede) redeFertig(); // wer etwas anderes öffnet, ist fertig mit Reden
  const auf = blatt.open, t = $('#toast'); blatt.classList.remove('neu', 'ganz', 'konto', 'rollt'); if (seite) blatt.classList.add('ganz', 'konto');
  blatt.innerHTML = `<div class="griff" aria-hidden="true"></div><form method="dialog" class="vh"></form><div class="bkopf">${vorn}<h2 class="h2" id="titel" tabindex="-1">${titel}</h2>${rechts || ''}<button type="button" class="rund" data-zu aria-label="${T`Schließen`}">${icon('zu')}</button></div><div class="binnen">${innen}</div>${fuss ? `<div class="bfuss">${fuss}</div>` : '<div class="bfuss"></div>'}`;
  stile(blatt); blatt.append(t); // sonst ginge die Meldung mit dem alten Inhalt verloren
  if (!auf) { const a = document.activeElement?.dataset || {}; nachher = a.e ? `[data-e="${CSS.escape(a.e)}"]` : a.wissen ? `[data-wissen="${CSS.escape(a.wissen)}"]` : null; blatt.showModal(); blattRein(); $('#titel').focus(); }
  else if (war && war !== name()) { $('.binnen').classList.add(rueckwaerts ? 'zurueckrein' : 'rein'); $('#titel').focus({ preventScroll: true }); }
}
const zu = () => { profil = false; if (blatt.open) blatt.close(); };
blatt.addEventListener('close', () => { blattRaus(); setTimeout(() => { if (S.push) ausMitteilung(); pruefeMuster(); }); profil = false; kRoll = 0; nachfrage.close(); ohrZu(); const ton = B?.ton; if (B?.mehr && !B.id && B.wstand !== 'laeuft') wortStopp(); if (B?.davor) B = davor(); const offen = B && (B.id || B.mahn?.med || B.mahn?.haken ? B.geaendert : B.mehr && hatInhalt()) ? B : null; if (offen && !offen.id && !offen.mahn) entwurf = { b: offen, seit: Date.now() }; B = null; if (ton && ton.state !== 'inactive') ton.stop(); document.body.append($('#toast')); B = null; if (S.da) (nachher && app.querySelector(nachher) || $('[data-neu]') || app.querySelector('button'))?.focus({ preventScroll: true }); const f = nachBlatt; nachBlatt = null; f?.(); if (offen) toast(offen.id ? T`Nicht gespeichert` : T`Nicht eingetragen`, T`Weiter ausfüllen`, () => { B = offen; zeigeBlatt(true); }); });

const radio = (name, wert, an, text = wert, kl = 'c') => `<label class="${kl}"><input type="radio" name="${name}" value="${E(wert)}"${an ? ' checked' : ''}>${text}</label>`;
const gruppe = (titel, innen, kl = 'reihe') => `<fieldset class="gr"><legend class="lab">${titel}</legend><div class="${kl}">${innen}</div></fieldset>`;
const eigene = s => Object.entries(meta('eigene')).filter(([, x]) => x === s).map(([n]) => n);
const zuletzt = (kind, n) => { const da = new Set(), l = []; for (const e of log().reverse()) { const k = e.kind === kind && (e.name + '|' + (e.dose || '')).toLowerCase(); if (k && !da.has(k)) { da.add(k); l.push(e); if (l.length === n) break; } } return l; };
const gegessen = n => einzeln(log().reverse().filter(e => e.kind === 'essen').flatMap(essen).reverse()).reverse().slice(0, n);
const TITEL = { symptom: 'Wie geht’s dir?', essen: 'Mahlzeit', med: 'Medizin', supp: 'Supplements', stuhl: 'Verdauung', sex: 'Sex', aktiv: 'Aktivität', notiz: 'Notiz' };
// Art der Mahlzeit: vorgeschlagen nach Uhrzeit. Selbst gewählt (B.artFest) gilt. Essen und Trinken sind ein Bereich, nur Getrunkenes ist ohne
// genannte Mahlzeit ein Snack, sonst wäre ein Glas Wasser um 14 Uhr ein Mittagessen. Alte Einträge haben keine Art oder noch 'Getränk'
const ARTEN = ['Frühstück', 'Mittagessen', 'Snack', 'Abendessen'];
const artWahl = () => ARTEN.includes(B.art) || !B.art ? ARTEN : [...ARTEN, B.art];
const art = () => B.artFest || B.id ? B.art : artVon(alleTeile(), B.t);
const artVon = (l, t, genannt) => {
  const d = new Date(t), h = d.getHours() + d.getMinutes() / 60;
  return genannt || (l.length && l.every(Gesagt.trinkt) ? 'Snack' : h >= 5 && h < 10.5 ? 'Frühstück' : h >= 11 && h < 15 ? 'Mittagessen' : h >= 17 && h < 22 ? 'Abendessen' : 'Snack');
};
const zeigeArt = () => { const a = $('#artname'); if (a) a.textContent = T(art()); blatt.querySelectorAll('[name=art]').forEach(r => { r.checked = r.value === art(); }); };
const wann = () => { const d = new Date(B.t), t = Z.tag(d); return (t === heute() ? '' : kurz(d).replace(/^\S+ /, '') + ', ') + uhr(d); };
// Zeitauswahl: drei Räder für Tag, Stunde und Minute. Der jüngste Tag steht unten, Zukunft gibt es nicht
const REIHE = 34, zweit = n => String(n).padStart(2, '0');
const rad = (name, werte) => `<div class="rad" tabindex="0" role="spinbutton" aria-label="${name}">${werte.map(w => `<div>${w}</div>`).join('')}</div>`;
const raeder = () => {
  const n = Math.max(366, Z.abstand(Z.tag(radT()), heute()) + 31), tage = Array.from({ length: n }, (_, i) => { const t = Z.plus(heute(), i + 1 - n), w = Z.datum(t); return nah(t) ? titelTag(t) : kurz(w); });
  return `<div class="card raeder num">${rad(T`Tag`, tage)}${rad(T`Stunde`, Array.from({ length: 24 }, (_, i) => zweit(i)))}${rad(T`Minute`, Array.from({ length: 60 }, (_, i) => zweit(i)))}</div><button type="button" class="c radjetzt" data-jetzt>${T`Jetzt`}</button>`;
};
const alleRaeder = () => [...blatt.querySelectorAll('.rad')], stand = r => Math.max(0, Math.min(r.childElementCount - 1, Math.round(r.scrollTop / REIHE)));
function stelleRaeder(behavior = 'instant') {
  if (!B) return; const d = new Date(radT());
  alleRaeder().forEach((r, i) => { const n = [r.childElementCount - 1 - Z.abstand(Z.tag(d), heute()), d.getHours(), d.getMinutes()][i]; r.scrollTo({ top: n * REIHE, behavior }); r.setAttribute('aria-valuetext', r.children[n]?.textContent); });
}
function liesRaeder() {
  const l = alleRaeder(); if (!B || !l.length) return;
  const [t, h, m] = l.map(stand), x = Z.datum(Z.plus(heute(), t + 1 - l[0].childElementCount)), alt = new Date(radT()); x.setHours(h, m, 0, 0);
  // Zukunft: Wer heute deutlich später dreht, meint gestern. Sonst gilt jetzt
  const spaet = x > Date.now(); if (x - Date.now() > 36e5 && Z.tag(alt) === heute()) x.setDate(x.getDate() - 1);
  const neu = x > Date.now() ? new Date() : x;
  if (Math.floor(neu / 6e4) !== Math.floor(alt / 6e4)) { setzeRadT(neu.toISOString()); zeigeArt(); }
  l.forEach(r => r.setAttribute('aria-valuetext', r.children[stand(r)].textContent));
  $('[data-zeit]').textContent = wann() + ((B.kind === 'frei' || B.liste) && !B.zeit ? ' ' + T`ändern` : B.mehr && B.zeit ? ' ' + T`fertig` : '');
  if (B.mehr && $('#perchip')) { $('#perchip').innerHTML = zyklusChips(); stelleFuss(); }
  zeigeSchon();
  if (B.liste) blatt.querySelectorAll('[data-fzeit]').forEach(k => { k.textContent = freiWann(freiT(k.dataset.fzeit)); });
  if (spaet) stelleRaeder('smooth');
}
const zeitFeld = () => `<div class="gr"><div class="lab">${T`Zeit`}</div><div class="reihe"><button type="button" class="c num" data-zeit aria-expanded="${!!B.zeit}">${wann()}</button></div>${B.zeit ? raeder() : ''}</div>`;
// Diktieren geht in jedes Textfeld, feld ist sein name. Neben großen Feldern steht ein Knopf mit Text, in kleinen nur das Mikrofon
const Sprache = window.SpeechRecognition || window.webkitSpeechRecognition;
let ohr = null;
const ohrText = (feld, klein) => icon('mikro') + (klein ? '' : ohr?.feld === feld ? T`Fertig` : T`Sprechen`);
const ohrKnopf = (feld, klein) => Sprache ? `<button type="button" class="${klein ? 'ohr' : 'c'}${ohr?.feld === feld ? ' on hoert' : ''}" data-ohr="${feld}"${klein ? ` aria-label="${T`Sprechen`}"` : ''}>${ohrText(feld, klein)}</button>` : '';
const mitOhr = (feld, eingabe) => `<div class="mitohr">${eingabe}${ohrKnopf(feld, true)}</div>`;
const kopfOhr = (feld, label) => `<div class="feldkopf">${label}${ohrKnopf(feld)}</div>`;
const ohrFrage = feld => `<div class="card infos" id="ohrfrage"><span class="body">${T`Dein Browser schreibt mit, was du sagst. Dafür schickt er die Aufnahme meist an seinen Anbieter, Chrome zum Beispiel an Google. Symptide speichert nur den Text.`}</span><div class="reihe"><button type="button" class="c on" data-ohrja="${feld}">${T`Verstanden, aufnehmen`}</button><button type="button" class="c" data-ohrnein>${T`Lieber nicht`}</button></div></div>`;
const zeigeOhr = () => blatt.querySelectorAll('[data-ohr]').forEach(k => { const an = ohr?.feld === k.dataset.ohr; k.innerHTML = ohrText(k.dataset.ohr, k.classList.contains('ohr')); k.classList.toggle('on', an); k.classList.toggle('hoert', an); });
function ohrZu() { const o = ohr; ohr = null; if (o) { o.onresult = o.onend = o.onerror = null; o.abort(); } zeigeOhr(); }
// Der Browser hört nach jedem Satz auf. In großen Feldern geht es von selbst weiter, bis nichts mehr kommt
function hoere(feld) {
  const o = ohr = new Sprache(), hol = () => blatt.querySelector(`[name="${feld}"]`), vor = (hol()?.value || '').trimEnd(); let kam = false;
  o.feld = feld; o.lang = Sprachen.gebiet(); o.interimResults = true;
  o.onresult = ev => {
    const f = hol(), gross = f?.matches('textarea'); let text = [...ev.results].map(r => r[0].transcript).join('').trim(); if (!text || !f) return;
    if (!gross) text = text.replace(/[.!?]$/, '');
    kam = gross; f.value = (vor ? vor + ' ' + text : text).slice(0, f.maxLength); f.scrollTop = f.scrollHeight;
    f.dispatchEvent(new Event('input', { bubbles: true }));
  };
  o.onerror = ev => { if (ev.error === 'no-speech' || ev.error === 'aborted') return; kam = false; toast(ev.error === 'not-allowed' ? T`Der Browser darf das Mikrofon nicht nutzen.` : ev.error === 'network' ? T`Dafür brauchst du Netz.` : T`Das Mitschreiben klappt hier nicht.`); };
  o.onend = () => { ohr = null; if (kam && B && !o.genug) hoere(feld); else zeigeOhr(); };
  try { o.start(); } catch (_) { ohr = null; }
  zeigeOhr();
}
function diktiere(feld, erlaubt) {
  if (ohr?.feld === feld) { ohr.genug = true; return ohr.stop(); } // was noch unterwegs ist, kommt vor onend an
  if (ohr) ohrZu();
  $('#ohrfrage')?.remove();
  let ok = erlaubt; try { if (ok) localStorage.setItem('tide-ohr', 1); else ok = !!localStorage.getItem('tide-ohr'); } catch (_) {}
  if (ok) return hoere(feld);
  blatt.querySelector(`[data-ohr="${feld}"]`).closest('.gr').insertAdjacentHTML('beforeend', ohrFrage(feld)); $('#ohrfrage').scrollIntoView({ block: 'nearest' });
}
/* ---------- Notiz ---------- */
// Beim Eintragen hat die Notiz eine eigene Seite mit Platz zum Schreiben, auf den anderen steht nur, was schon da ist. Beim Bearbeiten und Abhaken steht das Feld gleich da
const NOTIZ_MAX = 5000;
const notizFeld = () => `<textarea id="note" class="card feld" name="note" maxlength="${NOTIZ_MAX}" placeholder="${T`Was war los?`}" aria-labelledby="notelab">${E(B.note)}</textarea>`;
const notiz = () => B.kind === 'notiz' ? '' : B.id || B.kind === 'erledigt' ? `<div class="gr">${kopfOhr('note', `<label class="lab" for="note" id="notelab">${T`Notiz`}</label>`)}${notizFeld()}</div>`
  // Leer nur ein kleiner Knopf, sonst sähe er neben „Schreib oder sprich“ wie ein zweites Textfeld aus. Geschriebenes steht als Karte da
  : B.note?.trim() ? `<button type="button" class="card nkarte" data-art="notiz">${icon('notiz')}<span>${E(B.note.trim().slice(0, 300))}</span>${icon('re')}</button>`
  // Auf der Startseite steht dafür schon die Kachel da
  : B.kind === 'symptom' ? '' : `<button type="button" class="c nneu" data-art="notiz">${T`+ Notiz`}</button>`;
// Vorlagen sind selbst geschriebene Texte aus dem Profil. Jede hat ihr eigenes Dokument, denn eines allein darf auf dem Server nicht zu groß werden
const vorlagen = () => db.sammlung('meta').filter(x => x.id.startsWith('vorlage-') && x.text).sort((a, b) => a.id < b.id ? -1 : 1);
const notizSeite = () => { const l = vorlagen(); return `<div class="gr nseite">${kopfOhr('note', `<label class="lab" for="note" id="notelab">${T`Einfach drauflos schreiben`}</label>`)}${l.length ? `<div class="reihe" role="group" aria-label="${T`Vorlagen`}">${l.map(x => `<button type="button" class="c" data-vorlage="${E(x.id)}">${E(x.name)}</button>`).join('')}</div>` : ''}${notizFeld()}${l.length ? '' : `<p class="cap">${T`Schreibst du oft dasselbe? In den Einstellungen kannst du dir Vorlagen anlegen.`}</p>`}</div>`; };
function nimmVorlage(id) {
  const l = vorlagen(), x = l.find(x => x.id === id), f = $('#note'); if (!x || !f) return; if (ohr) ohrZu();
  const { text, stelle } = D.mitVorlage(f.value, x.text, l.map(x => x.text)); if (text.length > NOTIZ_MAX) return toast(T`Dafür ist die Notiz schon zu lang.`);
  B.note = f.value = text; f.focus(); f.setSelectionRange(stelle, stelle); stelleFuss();
}
// Freitext in einzelne Lebensmittel trennen. B.teile kommt aus dem Text, B.extra ist angetippt oder ergänzt, B.stand 'laeuft' oder 'fehler'
let teilUhr = 0, tauscht = false;
const alleTeile = () => einzeln([...(B.teile || []), ...(B.extra || [])]);
const teileInnen = () => (B.stand === 'laeuft' ? `<p class="cap" role="status">${T`Trenne in einzelne Lebensmittel …`}</p>`
  : B.stand === 'fehler' ? `<p class="cap" role="status">${T`Das Trennen klappt gerade nicht. Eintragen geht trotzdem.`}</p><div class="reihe"><button type="button" class="c" data-teilen>${T`Nochmal`}</button></div>` : '')
  + (alleTeile().length || B.neuTeil ? `<div class="lab">${T`Einzeln erkannt`}</div><div class="reihe">${alleTeile().map((x, i) => `<button type="button" class="c" data-teilweg="${i}" aria-label="${T`${E(x)} entfernen`}">${E(x)}<span class="x" aria-hidden="true">×</span></button>`).join('')}${B.neuTeil ? '' : `<button type="button" class="c" data-teilneu>${T`+ Ergänzen`}</button>`}</div>${B.neuTeil ? mitOhr('teil', `<input class="card feld" name="teil" maxlength="60" placeholder="${T`Was fehlt?`}" aria-label="${T`Lebensmittel ergänzen`}" autocomplete="off">`) : ''}`
  : !B.stand && !db.lokal() && /\S\s+\S/.test(B.name || '') ? `<div class="reihe"><button type="button" class="c" data-teilen>${T`In einzelne trennen`}</button></div>` : '');
const zeigeTeile = () => {
  // Kommt das Trennen an, während jemand etwas ergänzt, bleibt das Feld stehen
  const x = $('#teile'), f = blatt.querySelector('[name=teil]'), v = f?.value, da = f && f === document.activeElement;
  if (x) { tauscht = true; x.innerHTML = teileInnen(); tauscht = false; const g = B.neuTeil && x.querySelector('[name=teil]'); if (g && v) g.value = v; if (g && da) g.focus(); }
  blatt.querySelectorAll('[data-iss]').forEach(k => { const an = !!B.extra?.includes(k.dataset.iss); k.classList.toggle('on', an); k.setAttribute('aria-pressed', an); }); zeigeArt(); stelleFuss();
};
function zerlege(warte = 800) {
  clearTimeout(teilUhr); const text = B.name.trim(), b = B;
  const klar = text ? trenne(text) || (db.lokal() || uebrig('mahlzeit') < 1 ? [text] : null) : []; // eine klare Aufzählung braucht keine KI, und ohne Einwilligung bekommt sie nichts. Ist nichts mehr übrig, bleibt der Text ganz
  Object.assign(B, { teile: klar || [], neuTeil: false, gekuerzt: false, stand: klar ? '' : 'laeuft' }); zeigeTeile();
  if (B.stand) teilUhr = setTimeout(async () => {
    const gilt = () => B === b && b.kind === 'essen' && b.name.trim() === text && b.stand === 'laeuft';
    try { const { teile } = await db.zerlege(text, Sprachen.ist()); if (gilt()) { b.teile = teile; b.stand = ''; } } catch (e) { if (gilt()) { if (grenzSatz(e)) { b.teile = [text]; b.stand = ''; } else b.stand = 'fehler'; } }
    if (B === b) zeigeTeile();
  }, warte);
}
function nimmTeil() {
  const v = blatt.querySelector('[name=teil]')?.value.trim(); if (!B?.neuTeil) return;
  if (ohr?.feld === 'teil') ohrZu();
  if (v) B.extra = [...(B.extra || []), v]; B.neuTeil = false; zeigeTeile();
}
/* ---------- Bristol-Skala ---------- */
// Ein Slider in halben Stufen. Unter dem Finger verwandelt sich die Form stufenlos, beim Loslassen rastet sie ein.
// Solange niemand gewählt hat, ist typ null: Die Form steht blass in der Mitte, und eingetragen wird nichts
const typName = v => T`Typ ${Sprachen.zahl(v)}`;
const typText = v => { const n = Math.floor(v); return v === n ? T(D.bristol[n - 1]) : T`zwischen ${T(D.bristolKurz[n - 1])} und ${T(D.bristolKurz[n])}`; };
const bristolWorte = v => `<b>${typName(v)}</b><span>${E(typText(v))}</span>`;
const bristolFeld = (name, typ, leer) => `<div class="bristol${typ ? '' : ' blass'}" data-stil="--x:${((typ || 4) - 1) / 6}">${Bristol.svg(typ || 4)}<div class="bwort">${typ ? bristolWorte(typ) : `<b>${T`Zieh, bis es passt`}</b><span>${leer}</span>`}</div>
  <div class="bahn"><div class="stufen" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map(n => `<i>${n}</i>`).join('')}</div><span class="knauf" aria-hidden="true"></span><input type="range" name="${name}" min="1" max="7" step="0.5" value="${typ || 4}" aria-label="${T`Bristol-Skala`}" aria-valuetext="${typ ? `${typName(typ)}: ${E(typText(typ))}` : T`noch nicht gewählt`}"></div><div class="enden" aria-hidden="true"><span>${T`hart`}</span><span>${T`flüssig`}</span></div></div>`;
let form = null; // die Form, die sich gerade bewegt: v folgt ziel, schwapp ist eine Feder, die der Bewegung nachhängt
function bewege(box, ziel) {
  const svg = box.querySelector('.bform'); if (ruhig()) { form = null; box.dataset.v = ziel; return Bristol.male(svg, ziel, 0, 0); }
  if (form?.box === box) { form.ziel = ziel; return; }
  const f = form = { box, ziel, v: +(box.dataset.v || box.dataset.start), schwapp: 0, tempo: 0, zeit: performance.now() };
  const schritt = jetzt => {
    if (form !== f) return; if (!box.isConnected) { form = null; return; }
    const dt = Math.min(.04, Math.max(.001, (jetzt - f.zeit) / 1000)), alt = f.v; f.zeit = jetzt;
    f.v += (f.ziel - f.v) * (1 - Math.exp(-dt / .045));
    f.tempo += (-190 * f.schwapp - 8 * f.tempo) * dt - (f.v - alt) * 80; f.schwapp = Math.max(-13, Math.min(13, f.schwapp + f.tempo * dt));
    const fertig = Math.abs(f.ziel - f.v) < .004 && Math.abs(f.schwapp) < .06 && Math.abs(f.tempo) < .9;
    if (fertig) { f.v = f.ziel; if (!griff) form = null; }
    box.dataset.v = f.v; Bristol.male(svg, f.v, fertig ? 0 : f.schwapp, fertig ? 0 : f.schwapp * .09);
    if (form) requestAnimationFrame(schritt);
  };
  requestAnimationFrame(schritt);
}
// Neuer Wert, vom Finger oder von der Tastatur. genau ist die Stelle unter dem Finger, sonst gilt die Stufe selbst
function stelleBristol(box, v, genau = v) {
  const ein = box.querySelector('input'); box.dataset.start ||= box.classList.contains('blass') ? 4 : ein.defaultValue;
  box.classList.remove('blass'); box.style.setProperty('--x', (genau - 1) / 6); bewege(box, genau);
  if (box.dataset.typ === String(v)) return;
  box.dataset.typ = v; box.querySelector('.bwort').innerHTML = bristolWorte(v); ein.setAttribute('aria-valuetext', `${typName(v)}: ${typText(v)}`);
}
// Auf der Bahn gilt die Stelle unter dem Finger, auf der Form zählt nur, wie weit er zieht. Senkrechtes Wischen scrollt und wählt nichts
let griff = null;
const halb = x => Math.round(Math.max(1, Math.min(7, x)) * 2) / 2;
function zieheBristol(ev) {
  const g = griff, r = g.bahn.getBoundingClientRect(), breit = r.width - 28, roh = g.auf ? 1 + 6 * (ev.clientX - r.left - 14) / breit : g.von + 6 * (ev.clientX - g.x) / breit;
  const genau = Math.max(1, Math.min(7, roh)), v = halb(genau); if (g.v && v !== g.v && Number.isInteger(v)) navigator.vibrate?.(6);
  stelleBristol(g.box, v, genau); if (v !== g.v) { g.v = v; g.setze(v); stelleBristol(g.box, v, genau); }
}
blatt.addEventListener('pointerdown', ev => {
  const box = ev.target.closest('.bristol'); if (!box || !ev.isPrimary || ev.button) return;
  const ein = box.querySelector('input'), war = box.classList.contains('blass') ? null : +ein.value;
  griff = { box, id: ev.pointerId, x: ev.clientX, y: ev.clientY, auf: !!ev.target.closest('.bahn'), bahn: box.querySelector('.bahn'), von: war || 4, zieht: false, v: null, setze: v => { ein.value = v; ein.dispatchEvent(new Event('input', { bubbles: true })); } };
});
blatt.addEventListener('pointermove', ev => {
  if (griff?.id !== ev.pointerId) return; const dx = Math.abs(ev.clientX - griff.x), dy = Math.abs(ev.clientY - griff.y);
  if (!griff.zieht) { if (dy > 9 && dy > dx) { griff = null; return; } if (dx < 5) return; griff.zieht = true; griff.box.classList.add('zieht'); griff.box.setPointerCapture(ev.pointerId); }
  zieheBristol(ev);
});
const lassBristol = ev => {
  if (griff?.id !== ev.pointerId) return; const g = griff;
  if (ev.type === 'pointerup' && !g.zieht && g.auf) zieheBristol(ev);
  griff = null; g.box.classList.remove('zieht'); if (g.v) stelleBristol(g.box, g.v);
};
blatt.addEventListener('pointerup', lassBristol); blatt.addEventListener('pointercancel', lassBristol);
// Schnellfrage oben im Blatt, freiwillig und mit allem anderen zusammen eintragbar
const stimmReihe = ohne => `<div class="gr" role="group" aria-label="${T`Wie geht's dir?`}">${ohne ? '' : `<div class="lab">${T`Wie geht’s dir?`}</div>`}<div class="stimmen">${[5, 4, 3, 2, 1].map(n => `<button type="button" data-stim="${n}" class="ge${n}${B.stim === n ? ' on' : ''}" aria-pressed="${B.stim === n}">${gesicht(n)}<span>${T(D.stimmen[n - 1][0])}</span></button>`).join('')}</div></div>`;
// Neu eintragen: B.mehr sammelt alle angetippten Symptome, jedes mit eigener Stärke. Bearbeitet wird immer nur eins
// B.frei: offene Freitextfelder, je eins für Körper (k) und Gefühl (g)
const freie = () => Object.values(B.frei || {}).filter(x => x.name.trim()).map(x => ({ ...x, name: eigene(x.side).find(n => n.toLowerCase() === x.name.trim().toLowerCase()) || Sprachen.kanon(x.name.trim(), x.side), quelle: x }));
const gewaehlt = () => [...B.mehr, ...freie().filter(x => !B.mehr.some(y => y.name === x.name && y.side === x.side))];
const stufen = (titel, name, level) => gruppe(titel, [1, 2, 3].map(i => radio(name, i, level === i, T(D.stark[i - 1]))).join(''), 'reihe drei');
const staerke = () => stufen(T`Wie stark?`, 'level', B.level);
// Ein Entwurf für alles: Die Startseite (kind 'symptom') sammelt Stimmung und Symptome, jede andere Art hat eine eigene Seite.
// Beim Verlassen legt packe() ihre Angaben in B.dazu, lade() holt sie zurück. So geht beim Wechseln nichts verloren
const ANDERE = ['essen', 'med', 'supp', 'stuhl', 'sex', 'aktiv'], MITTEL = ['med', 'supp'];
// Was im Profil ausgeblendet ist, steht nicht mehr zur Auswahl. Schon Angetipptes, Einträge und frei Gesprochenes bleiben
const warntBei = name => !!G.warnung({ kind: 'symptom', name, level: 3 });
const versteckt = k => D.versteckt(k, meta('aus'), lauf() && warntBei);
const LEER = () => ({ name: '', dose: '', typ: null, art: null, artFest: false, artAuf: false, teile: null, extra: null, stand: '', neuTeil: false, neuMed: false, schutz: null, lust: null, weh: null, ohne: false, gekuerzt: false, min: null, minFest: false, neuAktiv: false });
const felder = () => Object.fromEntries(Object.keys(LEER()).map(k => [k, B[k]]));
const sexAngabe = () => !!B.ohne || Object.keys(D.sex).some(k => B[k]);
const lade = k => { Object.assign(B, LEER(), B.dazu?.[k], { kind: k }); };
function packe() {
  if (B.kind === 'symptom' || B.kind === 'notiz') return; // die Notiz gehört zum ganzen Entwurf
  nimmTeil(); clearTimeout(teilUhr); const { [B.kind]: _, ...rest } = B.dazu || {};
  B.dazu = voll() ? { ...rest, [B.kind]: felder() } : rest;
}
// Auf eine andere Seite, während der Text noch im Feld steht: Er gilt so, wie er da steht, und wird mit eingetragen. Neu gelesen wird er erst auf Wunsch
function textFest() {
  const text = B.wort?.trim(); if (!B.buch?.offen || !text) return;
  Object.assign(B, { liste: Tagebuch.nurText(B.buch.text, text, B.liste || []), stimStelle: Tagebuch.wohin(B.buch.text, text, B.stimStelle), wort: '' }); Object.assign(B.buch, { offen: false, ungelesen: !!B.buch.ungelesen || B.buch.text !== text, text });
}
function wechsle(k, fokus = '#titel') {
  const von = B.kind; liesRaeder(); textFest(); B.dran = null; wortStopp(); packe(); lade(k); if (ohr) ohrZu(); if (k === 'notiz') B.her = von;
  zeigeBlatt(true); blatt.querySelector(k === 'symptom' || von === 'notiz' ? `.binnen [data-art=${von}]` : fokus)?.focus({ preventScroll: true }); $('.binnen').classList.add(k === 'symptom' || von === 'notiz' ? 'zurueckrein' : 'rein');
  if (k === 'essen' && B.stand === 'laeuft') zerlege(0);
  if (k === 'notiz') { const f = $('#note'); f.setSelectionRange(f.value.length, f.value.length); }
}
// Von der Notiz geht es dorthin zurück, wo man sie geöffnet hat
const heim = () => B.kind === 'frei' ? ausFrei() : wechsle(B.kind === 'notiz' && B.her || 'symptom');
const ereignisse = () => [...new Set([...ANDERE.filter(k => B.dazu?.[k] && k !== B.kind), ...(ANDERE.includes(B.kind) && voll() ? [B.kind] : [])])];
const kurzText = k => { const x = B.dazu[k]; return MITTEL.includes(k) ? [x.name, x.dose].filter(Boolean).join(' ') : k === 'essen' ? D.mahlzeitName(x) : k === 'stuhl' ? T`Verdauung` + ' · ' + typName(x.typ) : k === 'aktiv' ? wort({ ...x, kind: k }) : [T`Sex`, ...sexWorte(x)].join(' · '); };
// Die Ablage steht fest über dem Knopf, damit jede Stärke zu sehen ist, ohne zu scrollen
const ablage = () => B.kind === 'symptom'
  ? (l => l.length ? `<div class="reihe">${l.map(k => `<span class="c posten"><button type="button" data-art="${k}">${icon(k)}<span>${E(kurzText(k))}</span></button><button type="button" class="weg" data-abweg="${k}" aria-label="${T`${E(kurzText(k))} entfernen`}">×</button></span>`).join('')}</div>` : '')(ereignisse())
    + gewaehlt().map((x, i) => `<fieldset class="ab"><legend class="vh">${T`${E(nenne(x.name))}: wie stark?`}</legend><b aria-hidden="true">${E(nenne(x.name))}</b><div class="seg klein">${[1, 2, 3].map(n => radio('level' + i, n, x.level === n, T(D.stark[n - 1]), '')).join('')}</div></fieldset>`).join('')
  : (l => l.length ? `<p class="cap dazu">${T`Dazu: ${E(l.join(', '))}`}</p>` : '')([...(B.stim ? [T(D.stimmen[B.stim - 1][0])] : []), ...gewaehlt().map(x => nenne(x.name)), ...ereignisse().filter(k => k !== B.kind).map(kurzText), ...(B.periode ? [periodeText()] : [])]);
// Wie viele Einträge entstehen: Stimmung, Symptome und das andere. Gibt es genau einen davon, steht die Notiz bei ihm, sonst wird sie ein eigener Eintrag
const andere = () => (B.stim ? 1 : 0) + gewaehlt().length + ereignisse().length;
const notizAllein = () => !!B.note?.trim() && andere() !== 1 && (!B.mahn?.haken || andere() > 0 || !!B.periode);
const zeilen = () => B.kind === 'frei' ? 0 : (B.liste || []).filter(freiDa).length;
const anzahl = () => andere() + zeilen() + (B.periode ? 1 : 0) + (notizAllein() ? 1 : 0);
// Reicht zu der Erinnerung das Abhaken, entsteht nur der Haken selbst
const nurHaken = () => !!B.mahn?.haken && !anzahl();
const hatWort = () => !B.id && !!B.wort?.trim();
// Der Text wird mit eingetragen. Solange man ihn ändert, noch nicht
const behaelt = () => !!B.buch?.behalten && !B.buch.offen;
const hatInhalt = () => !!(anzahl() || B.buch || B.note?.trim() || hatWort() || B.liste?.length);
const okText = () => B.id ? T`Speichern` : nurHaken() ? T`Erledigt` : anzahl() > 1 ? T`${anzahl()} eintragen` : T`Eintragen`;
// Steht das Mittel an dem Tag schon im Zeitstrahl? Nur ein Hinweis, eintragen geht trotzdem, denn manches nimmt man mehrmals
const schonText = (name, t) => { const tag = Z.tag(t), l = Erinnern.schon(log(), name, tag).map(x => uhr(new Date(x))).join(', '), n = E(name?.trim()); return !l ? '' : tag === heute() ? T`${n} heute schon genommen: ${l}` : T`${n} an dem Tag schon genommen: ${l}`; };
const schonDa = () => MITTEL.map(k => schonText((B.kind === k ? B : B.dazu?.[k])?.name, B.t)).filter(Boolean).join('<br>');
const zeigeSchon = () => { const x = $('#schonda'), h = x && schonDa(); if (x && x.innerHTML !== h) x.innerHTML = h; };
const stelleFuss = () => { const o = $('[data-ok]'); if (!o) return; zeigeSchon(); B.geaendert = true; if (B.kind === 'frei') return stelleFrei(o); o.disabled = !fertig(); o.textContent = okText(); };
// Nur so viele, dass „Außerdem“ auf üblichen Handys ohne Scrollen zu sehen ist. Der Rest steht hinter „Mehr zeigen“
function haeufige() {
  const da = [...[...D.koerper, ...eigene('k'), ...(lauf() ? G.SYMPTOME : [])].map(x => 'k' + x), ...[...D.gefuehl, ...eigene('g')].map(x => 'g' + x)].filter(k => !versteckt(k)), warn = warnNamen().map(n => 'k' + n);
  return D.haeufig(log().filter(e => e.kind === 'symptom').map(e => [e.side + e.name, Z.tag(e.t)]), heute(), da.filter(k => !warn.includes(k)), lauf() || innerHeight < 700 || zyklusChips() ? 3 : 4);
}
// Was in der Schwangerschaft einen Anruf wert sein kann, steht immer vorn und nie hinter „Mehr zeigen“
const warnNamen = () => lauf() ? G.SYMPTOME.filter(warntBei) : [];
const symChip = k => { const n = k.slice(1), an = B.mehr.some(x => x.name === n && x.side === k[0]); return `<button type="button" class="c${an ? ' on' : ''}" data-sym="${E(k)}"${eigene(k[0]).includes(n) ? ` data-eig="${E(k)}"` : ''} aria-pressed="${an}">${E(nenne(n))}</button>`; };
const alleKopf = titel => `<div class="feldkopf"><span class="lab" id="symlab">${titel}</span>${B.alle ? `<button type="button" class="link" data-alle aria-expanded="true">${T`Weniger`}</button>` : ''}</div>`;
const mehrChip = () => `<button type="button" class="c mehr" data-alle aria-expanded="false">${T`Mehr zeigen`}</button>`;
const perChip = () => `<span id="perchip">${zyklusChips()}</span>`;
// Die letzten ein, zwei Mittel mit Dosis stehen als Chips hinter „Mehr zeigen“, ausgewählte immer: antippen, eintragen
const mittelAn = m => { const x = B.dazu?.[mittelArt(m.name)]; return x?.name === m.name && (x.dose || '') === m.dose; };
const chipMittel = () => D.letzteMittel(log().filter(e => e.kind === 'med' && !versteckt(mittelArt(e.name))));
const mittelChips = () => B.id ? '' : chipMittel().map((m, i) => !B.alle && !mittelAn(m) ? '' : `<button type="button" class="c${mittelAn(m) ? ' on' : ''}" data-mittel="${i}" aria-pressed="${mittelAn(m)}">${icon(mittelArt(m.name))}${E([m.name, m.dose].filter(Boolean).join(' '))}</button>`).join('');
// „Wie gestern“ füllt den leeren Entwurf mit Stimmung, Symptomen und Mittel von gestern. Eingetragen wird erst mit dem Knopf unten
// Eine schmale Bubble vor den häufigen Symptomen: die ersten zwei stehen da, der Rest als Zahl. Vorgelesen wird alles
const gesternListe = g => [...(g.stim ? [T(D.stimmen[g.stim - 1][0])] : []), ...g.mehr.filter(x => !versteckt(x.side + x.name)).map(x => nenne(x.name)), ...(g.med && !versteckt(mittelArt(g.med.name)) ? [[g.med.name, g.med.dose].filter(Boolean).join(' ')] : [])];
const wieGestern = () => { const g = !B.liste?.length && !B.id && !B.stim && !B.mehr.length && !Object.keys(B.dazu || {}).length && !B.periode && Z.tag(B.t) === heute() && D.wieTag(log(), Z.plus(heute(), -1)), l = g ? gesternListe(g) : [], n = l.length > 3 ? 2 : l.length;
  return l.length ? `<button type="button" class="c gestern" data-wiegestern aria-label="${T`Wie gestern`}: ${E(l.join(', '))}">${icon('nochmal')}${T`Wie gestern`}<span>${E(l.slice(0, n).join(', '))}</span>${l.length > n ? `<b>+${l.length - n}</b>` : ''}</button>` : ''; };
// Eigenes tippen: hinter „Mehr zeigen“ je ein Knopf für Körper und Gefühl, auf der Startseite einer, der die Felder für beides öffnet
const freiFeld = s => B.frei?.[s] ? mitOhr('frei-' + s, `<input class="card feld" name="frei-${s}" maxlength="60" value="${E(B.frei[s].name)}" placeholder="${s === 'k' ? T`Was spürst du im Körper?` : T`Was fühlst du?`}" aria-label="${s === 'k' ? T`Eigenes, Körper` : T`Eigenes, Gefühl`}">`) : `<button type="button" class="c" data-frei="${s}">${T`+ Eigenes`}</button>`;
const eigenesStart = () => { const zu = ['k', 'g'].filter(s => !B.frei?.[s]); return ['k', 'g'].filter(s => B.frei?.[s]).map(freiFeld).join('') + (zu.length ? `<button type="button" class="c" data-frei="${zu.join('')}">${T`+ Eigenes`}</button>` : ''); };
// Unter den Gesichtern gleich losschreiben oder sprechen: B.wort geht denselben Weg wie das Gesprochene. Danach steht dort der markierte Text (B.buch) mit dem,
// was daraus wird. Ohne Antwort zur Zustimmung oder wenn für heute nichts übrig ist, stehen dort Knöpfe, die das vorher erklären.
// hier(): Wer die KI abgelehnt hat oder nur auf dem Gerät speichert, bekommt den Abgleich mit bekannten Wörtern (deuteHier). Dabei verlässt kein Text das Gerät
const hier = () => db.lokal() || !freiAn() && meta('ki').frei === false;
const nimmtAuf = () => ['oeffnet', 'hoert', 'schreibt'].includes(B.wstand);
const wortFeld = () => { if (B.id || B.mahn || B.buch && !B.buch.offen) return '';
  const auf = hatWort() || nimmtAuf() || !!B.buch || hier() || freiAn() && uebrig('erzaehlen') >= 1, ton = kannTon && !db.lokal(), leer = T`z. B. Kopfweh seit 14 Uhr`;
  return `<div class="gr wort"><label class="lab" for="wort">${ton ? T`Schreib oder sprich drauflos` : T`Schreib drauflos`}</label><div class="wortzeile">${auf
    ? `<textarea id="wort" class="card feld" name="wort" rows="1" maxlength="1500" enterkeyhint="go"${nimmtAuf() ? ' readonly' : ''} placeholder="${leer}">${E(B.wort)}</textarea>`
    : `<button type="button" id="wort" class="card feld" data-wort>${leer}</button>`}${ton ? `<button type="button" class="wortton${B.wstand === 'hoert' ? ' an hoert' : ''}" ${auf && !hier() ? 'data-wortton' : 'data-wort="ton"'} aria-label="${B.wstand === 'hoert' ? T`Aufnahme beenden` : T`Sprechen`}">${icon('mikro')}</button>` : ''}</div><div id="wortdazu" tabindex="-1" aria-live="polite">${wortDazu()}</div></div>`; };
// Der Knopf steht direkt am Feld
const wortDazu = () => {
  const cap = s => `<span class="cap">${s}</span>`, s = B.wstand;
  if (s === 'hoert') return `<span class="cap hoerzu"><i aria-hidden="true"></i>${T`Ich höre zu. Loslassen oder nochmal tippen, wenn du fertig bist.`}</span><button type="button" class="link" data-worttonweg>${T`Verwerfen`}</button>`;
  const laeuft = { oeffnet: T`Einen Moment …`, schreibt: T`Schreibe mit …`, laeuft: T`Suche Einträge …` }[s]; if (laeuft) return cap(laeuft);
  const m = { fehler: T`Das klappt gerade nicht. Dein Text bleibt stehen, versuch es gleich nochmal.`, taub: T`Das Mitschreiben klappt gerade nicht. Versuch es nochmal oder tippe es ein.`, stumm: T`Ich habe nichts gehört. Sprich nochmal oder tippe es ein.`, grenze: ausSatz('erzaehlen'), genug: genugSatz() }[s] || '';
  if (s === 'grenze') return cap(m) + zuPremium();
  return hatWort() ? `${cap(m)}<button type="button" class="c on" data-fuell>${T`Einträge finden`}</button>` : m ? cap(m) : '';
};
const zeigeWort = () => {
  const x = $('#wortdazu'), f = blatt.querySelector('[name=wort]'), k = $('[data-wortton]'), an = B.wstand === 'hoert';
  if (x) x.innerHTML = wortDazu(); if (f) { f.readOnly = nimmtAuf(); if (f.value !== (B.wort || '')) f.value = B.wort || ''; }
  if (k) { k.classList.toggle('an', an); k.classList.toggle('hoert', an); k.setAttribute('aria-label', an ? T`Aufnahme beenden` : T`Sprechen`); }
  stelleFuss();
};
// Der markierte Text und darunter, was daraus wird. Gestrichelt heißt: noch nicht eingetragen
const listeInnen = () => B.buch && !B.buch.offen ? buchInnen() : '';
const WORTART = { k: () => T`Körper`, g: () => T`Gefühl`, essen: () => T`Mahlzeit`, aktiv: () => T`Aktivität`, med: () => T`Medizin` };
function buchInnen() {
  const { text, auf, wort: w, behalten } = B.buch, l = B.liste || [], stim = B.stimStelle && B.stim ? { kind: 'stimmung', level: B.stim } : null;
  const marken = [...(stim ? [{ id: 's', von: B.stimStelle[0], bis: B.stimStelle[1] }] : []), ...l.flatMap((x, i) => x.stelle ? [{ id: String(i), von: x.stelle[0], bis: x.stelle[1] }] : [])];
  return `<div class="gr eng"><div class="feldkopf"><span class="lab" id="buchlab" role="status" tabindex="-1">${marken.length || l.length ? T`Im Text gefunden` : T`Nichts zum Eintragen gefunden`}</span><button type="button" class="link" data-textauf>${T`Text ändern`}</button></div>
  <div class="card buch"><div class="btext">${markiert(text, marken, i => i === 's' ? stim : l[i], { worte: true, wortAn: w?.von, an: auf, vor: x => !x.id })}</div>${w ? `<div class="gr wahlart" role="group" aria-labelledby="wartlab"><div class="lab" id="wartlab">${T`„${E(w.text)}“ eintragen als`}</div><div class="reihe">${Object.entries(WORTART).filter(([k]) => !versteckt(k)).map(([k, n]) => `<button type="button" class="c" data-als="${k}" data-fa="${k}">${dimBild(k)}${n()}</button>`).join('')}</div></div>` : ''}</div>
  <p class="cap">${B.buch.hier ? T`Ohne KI erkennt Symptide nur Wörter, die es kennt, und zwar auf deinem Gerät.` + ' ' : ''}${T`Fehlt etwas? Tippe das Wort an.`}</p></div>${l.length ? `<div class="card pliste">${l.map(freiZeile).join('')}</div>` : ''}${B.id ? '' : `<div class="ez"><span class="name">${T`Text als Tagebuch behalten`}</span><button type="button" class="schalter" role="switch" data-behalt aria-checked="${behalten}" aria-label="${T`Text als Tagebuch behalten`}"></button></div>`}`;
}
function startSeite() {
  const { l: oft, eigen } = haeufige(), imText = (B.liste || []).filter(x => x.kind === 'symptom').map(x => x.side + x.name), l = oft.filter(k => !imText.includes(k) || B.mehr.some(x => x.side + x.name === k)), warn = warnNamen().map(n => 'k' + n), rest = B.mehr.map(x => x.side + x.name).filter(k => !l.includes(k) && !warn.includes(k)), arten = ANDERE.filter(k => !versteckt(k) || B.dazu?.[k]);
  const kurz_ = () => `<div class="gr eng" role="group" aria-labelledby="symlab">${alleKopf(eigen ? T`Häufig bei dir` : T`Symptome und Gefühle`)}<div class="reihe">${wieGestern()}${perChip()}${[...l, ...rest].map(symChip).join('')}${mittelChips()}${eigenesStart()}${mehrChip()}</div></div>` + (warn.length ? gruppe(T`In der Schwangerschaft`, warn.map(symChip).join('')) : '');
  return stimmReihe(true) + wortFeld() + `<div class="gr" id="freiliste" aria-live="polite">${listeInnen()}</div>` + (B.alle ? `<div class="gr eng">${alleKopf(T`Symptome und Gefühle`)}<div class="reihe">${wieGestern()}${perChip()}${mittelChips()}</div>${auswahl()}</div>` : kurz_())
    + `<div class="gr"><div class="lab">${T`Außerdem`}</div><div class="kacheln">${arten.map(k => `<button type="button" data-art="${k}"${B.dazu?.[k] ? ' class="on"' : ''}>${icon(k)}<span>${T(TITEL[k])}</span>${B.dazu?.[k] ? `<span class="vh">${T`ausgefüllt`}</span>` : ''}</button>`).join('')}${versteckt('krank') ? '' : `<button type="button" data-krank>${icon('krank')}<span>${T`Krankheit`}</span></button>`}<button type="button" data-art="notiz"${B.note?.trim() ? ' class="on"' : ''}>${icon('notiz')}<span>${T`Notiz`}</span>${B.note?.trim() ? `<span class="vh">${T`ausgefüllt`}</span>` : ''}</button></div></div>`;
}
function auswahl() {
  const alle = s => [...new Set([...[...D[s === 'k' ? 'koerper' : 'gefuehl'], ...eigene(s)].filter(n => !versteckt(s + n) || B.mehr?.some(x => x.name === n && x.side === s)), ...(B.name && B.side === s ? [B.name] : [])])];
  const extra = lauf() ? G.SYMPTOME : [], chips = (s, l = alle(s).filter(n => s === 'g' || !extra.includes(n))) => l.map(n => {
    const eig = eigene(s).includes(n) ? ` data-eig="${E(s + n)}"` : '';
    if (B.id) return radio('sym', s + n, B.name === n && B.side === s, E(nenne(n))).replace('<label', '<label' + eig);
    const an = B.mehr.some(x => x.name === n && x.side === s);
    return `<button type="button" class="c${an ? ' on' : ''}" data-sym="${E(s + n)}"${eig} aria-pressed="${an}">${E(nenne(n))}</button>`;
  }).join('');
  return gruppe(T`Körper`, chips('k') + freiFeld('k')) + (extra.length ? gruppe(T`In der Schwangerschaft`, chips('k', extra)) : '') + gruppe(T`Gefühl`, chips('g') + freiFeld('g')) + (eigene('k').length + eigene('g').length ? `<p class="cap">${T`Eigene lange drücken, um sie zu löschen.`}</p>` : '');
}
function zyklusChips() {
  // In der Schwangerschaft und kurz danach ist eine Blutung keine Periode
  if (!mitZyklus() || imLauf(Z.tag(B.t)) || zeiten().some(x => x.ende && Z.tag(B.t) >= x.beginn && Z.abstand(x.ende, Z.tag(B.t)) < 21)) { B.periode = null; return ''; }
  const p = perioden(), t = Z.tag(B.t), s = Z.starts(p).findLast(x => x <= t), n = s ? Z.abstand(s, t) : 99;
  const k = n < 10 && !p[s].ende && n > 0 ? 'ende' : n >= 10 ? 'start' : null; if (B.periode !== k) B.periode = null;
  return k ? `<button type="button" class="c per${B.periode ? ' on' : ''}" data-periode="${k}" aria-pressed="${!!B.periode}">${icon('tropfen')}${periodeText(k)}</button>` : '';
}
const periodeText = (k = B.periode) => k === 'ende' ? T`Periode endet` : T`Periode beginnt`;
function innenteil() {
  if (B.kind === 'stimmung') return stimmReihe() + (B.tags ? `<p class="cap">${T`Dazu: ${E(B.tags.join(', '))}`}</p>` : '');
  if (B.kind === 'symptom') return B.id && !B.wahl ? `<div class="gr"><div class="lab">${T`Symptom`}</div><div class="reihe"><span class="c on">${E(nenne(B.name))}</span><button type="button" class="c" data-aendern>${T`Ändern`}</button></div></div>` : auswahl();
  if (B.kind === 'stuhl') return bristolFeld('typ', B.typ, T`Von hart bis flüssig, auch dazwischen`);
  if (B.kind === 'essen') {
    const l = B.id ? [] : gegessen(10);
    const arten = gruppe(T`Was war es?`, artWahl().map(x => radio('art', x, art() === x, T(x))).join('')), hinten = B.id ? '' : B.artAuf ? arten : `<button type="button" class="link artzeile" data-artauf><span class="cap">${T`Zählt als`}</span> <span id="artname">${T(art())}</span></button>`;
    return `${B.id ? arten : ''}<div class="gr">${kopfOhr('name', `<label class="lab" for="text">${T`Einfach drauflos schreiben`}</label>`)}<textarea id="text" class="card feld" name="name" maxlength="500" placeholder="${T`Zum Beispiel morgens Käsebrot und Kaffee, dann eine Banane`}">${E(B.name)}</textarea><div class="gr" id="teile">${teileInnen()}</div></div>${l.length ? `<div class="gr"><div class="lab">${T`Zuletzt`}</div><div class="reihe">${l.map(x => `<button type="button" class="c${B.extra?.includes(x) ? ' on' : ''}" data-iss="${E(x)}" aria-pressed="${!!B.extra?.includes(x)}">${E(x)}</button>`).join('')}</div></div>` : ''}${hinten}`;
  }
  // Ein zweites Tippen nimmt die Angabe wieder weg
  if (B.kind === 'sex') return sexReihen(B, 'data-sex="') + (B.id ? '' : `<div class="reihe"><button type="button" class="c${B.ohne ? ' on' : ''}" data-ohne aria-pressed="${!!B.ohne}">${T`Ohne Angaben`}</button></div>`) + `<p class="cap">${T`Alles freiwillig. Diese Angaben gehen nie an die KI für Empfehlungen.`}</p>`;
  if (B.kind === 'aktiv') return aktivSeite();
  if (B.kind === 'notiz') return notizSeite();
  // Aus der Rücken-App Unslip. Der Inhalt wird dort geändert, hier gehen Zeit und Notiz
  if (B.kind === 'unslip') return `<div class="gr"><div class="lab">${T`Aus Unslip`}</div><b>${E(B.name)}</b>${B.tags ? `<span class="cap">${E(B.tags.join(', '))}</span>` : ''}</div>`;
  if (B.kind === 'erledigt') return !B.id ? '' : `<div class="gr"><div class="lab">${T`Abgehakt`}</div><b>${E(B.name)}</b></div>`;
  const supp = (B.id ? mittelJetzt() : B.kind) === 'supp', l = B.id || B.mahn?.med && B.neuMed ? [] : mittelVon(B.kind, 5);
  const wahl = B.id ? `<div class="seg" role="group" aria-label="${T`Art`}">${MITTEL.map(k => `<button type="button" data-mart="${k}" aria-pressed="${(k === 'supp') === supp}"${(k === 'supp') === supp ? ' class="on"' : ''}>${T(TITEL[k])}</button>`).join('')}</div><p class="cap">${T`Gilt für alle Einträge mit diesem Namen.`}</p>` : '';
  const aus = B.kind === 'supp' && !B.id && !B.mahn ? mittelVon('med', 8) : [], holen = aus.length ? `<div class="gr"><div class="lab">${T`Aus Medizin übernehmen`}</div><div class="reihe">${aus.map(e => e.name.trim()).filter((n, i, a) => a.findIndex(x => mittelKey(x) === mittelKey(n)) === i).map(n => `<button type="button" class="c" data-zusupp="${E(n)}">${E(n)}</button>`).join('')}</div><p class="cap">${T`Tippe an, was ein Supplement ist. Es zählt dann auch bei früheren Einträgen dazu.`}</p></div>` : '';
  return `${wahl}${l.length ? gruppe(T`Zuletzt genommen`, l.map((e, i) => radio('alt', i, !B.neuMed && B.name === e.name && B.dose === (e.dose || ''), `<b>${E(e.name)}</b><span class="num">${[e.dose && E(e.dose), Z.tag(e.t) === heute() ? T`heute ${uhr(new Date(e.t))}` : nah(Z.tag(e.t)) ? T`gestern` : kurz(new Date(e.t))].filter(Boolean).join(' · ')}</span>`, 'card rc')).join(''), 'liste') : ''}
  ${l.length && !B.neuMed ? `<button type="button" class="card rc" data-neumed><b>${T`+ Anderes`}</b></button>` : `<div class="gr"><label class="lab" for="med">${supp ? B.id || B.mahn?.med ? T`Supplement` : T`Neues Supplement` : B.id || B.mahn?.med ? T`Medikament` : T`Neues Medikament`}</label><div class="zwei">${mitOhr('mname', `<input id="med" class="card feld" name="mname" maxlength="80" placeholder="${T`Name`}" autocomplete="off" value="${E(B.id || B.neuMed ? B.name : '')}">`)}${mitOhr('mdose', `<input class="card feld" name="mdose" maxlength="40" placeholder="${T`Dosis`}" aria-label="${T`Dosis`}" autocomplete="off" value="${E(B.id || B.neuMed ? B.dose : '')}">`)}</div>${medHinweis()}</div>`}${l.length && !B.neuMed ? medHinweis() : ''}${holen}`;
}
// Aktivität: antippen, was es war, und wie lange. Die Dauer vom letzten Mal dieser Aktivität ist schon gewählt, solange man selbst keine gewählt hat (minFest), und lässt sich mit einem zweiten Tippen wegnehmen
const aktivListe = () => { const l = D.aktivWahl(log()), da = B.name && !B.neuAktiv && !l.some(x => x.name === B.name); return da ? [{ name: B.name, min: null }, ...l] : l; };
const minutenReihe = (min, attr, feld) => `<div class="reihe dauer">${D.minuten.map(n => `<button type="button" class="c num${min === n ? ' on' : ''}" ${attr}${n}" aria-pressed="${min === n}">${wieLange(n)}</button>`).join('')}<input class="card feld num" type="number" inputmode="numeric" min="1" max="1440" name="${feld}" value="${min && !D.minuten.includes(min) ? min : ''}" placeholder="${T`Min`}" aria-label="${T`Andere Dauer in Minuten`}"></div>`;
const aktivSeite = () => `${B.quelle ? `<p class="cap">${T`Aus ${E(B.quelle)}`}</p>` : ''}<div class="gr" role="group" aria-labelledby="aktlab"><div class="lab" id="aktlab">${T`Was hast du gemacht?`}</div><div class="reihe">${aktivListe().map(x => `<button type="button" class="c${!B.neuAktiv && B.name === x.name ? ' on' : ''}" data-aktiv="${E(x.name)}" aria-pressed="${!B.neuAktiv && B.name === x.name}">${E(nenne(x.name))}</button>`).join('')}${B.neuAktiv ? '' : `<button type="button" class="c" data-neuaktiv>${T`+ Eigenes`}</button>`}</div>${B.neuAktiv ? mitOhr('aname', `<input class="card feld" name="aname" maxlength="60" autocomplete="off" value="${E(B.name)}" placeholder="${T`Zum Beispiel Tanzen`}" aria-label="${T`Eigene Aktivität`}">`) : ''}</div>
  <div class="gr" role="group" aria-labelledby="dauerlab"><div class="lab" id="dauerlab">${T`Wie lange?`}</div>${minutenReihe(B.min, 'data-min="', 'min')}</div>`;
const medHinweis = () => lauf() ? `<p class="cap">${T`Frag vor jedem Mittel deine Praxis oder Apotheke. Nachlesen kannst du bei`} <a href="https://www.embryotox.de/" target="_blank" rel="noopener noreferrer">Embryotox</a>${T`, dem Infoportal der Charité.`}</p>` : '';
// Steht oben noch Text, kommt zuerst das Ausfüllen dran
const fertig = () => B.id ? voll() : !(B.kind === 'symptom' && (hatWort() || nimmtAuf())) && (anzahl() > 0 || behaelt() || nurHaken());
const voll = () => B.kind === 'notiz' ? !!B.note?.trim() : B.kind === 'stimmung' ? !!B.stim : B.kind === 'symptom' ? B.id ? !!(B.frei ? freie().length : B.name) : !!gewaehlt().length : B.kind === 'stuhl' ? !!B.typ : B.kind === 'sex' ? !!B.id || sexAngabe() : !!B.name?.trim() || B.kind === 'essen' && !!B.extra?.length;
let gezeigt = null; // der Eintrag, dessen Räder gerade im Blatt stehen
function zeigeBlatt(fokus) {
  if (B.kind === 'frei') return freiBlatt(fokus);
  if (blatt.open && gezeigt === B) liesRaeder(); // was am Rad noch ausläuft, gilt schon
  gezeigt = B; const pos = $('.binnen')?.scrollTop || 0;
  const start = B.kind === 'symptom', ok = () => `<button type="button" class="btn" data-ok${fertig() ? '' : ' disabled'}>${okText()}</button>`;
  if (B.id) oeffne(T`Eintrag bearbeiten`, `<button type="button" class="link" data-weg>${T`Löschen`}</button>`, innenteil() + zeitFeld() + (start ? staerke() : '') + notiz(), ok());
  else {
    const innen = (B.zeit ? raeder() : '') + (start ? startSeite() : innenteil()) + notiz(); // zuerst, denn hier fällt eine Periode weg, die zum neuen Tag nicht passt
    oeffne(B.mahn && (start || B.kind === 'erledigt') ? E(B.mahn.name) : T(TITEL[B.kind]), `<button type="button" class="link num" data-zeit aria-expanded="${!!B.zeit}">${wann()} ${B.zeit ? T`fertig` : T`ändern`}</button>`, innen, `<p class="cap" id="schonda" role="status">${schonDa()}</p><div id="ablage">${ablage()}</div>${ok()}<span class="vh" role="status" id="sagan"></span>`, start || B.kind === 'erledigt' ? '' : `<button type="button" class="rund zurueck" data-heim aria-label="${T`Zurück`}">${icon('li')}</button>`);
  }
  blatt.classList.toggle('neu', !B.id);
  const ab = $('#ablage'); if (ab) { ab.scrollTop = 1e4; ab.classList.toggle('voll', ab.scrollHeight > ab.clientHeight + 2); }
  $('.binnen').scrollTop = fokus === true ? 0 : pos;
  stelleRaeder();
  if (typeof fokus === 'string') blatt.querySelector(fokus)?.focus();
}
const neuerB = tag => ({ kind: 'symptom', name: '', dose: '', side: 'k', level: 2, mehr: [], t: tag ? Z.datum(tag).toISOString() : new Date().toISOString(), zeit: !!tag });
// Was beim Schließen offen blieb, ist beim nächsten Plus noch da, eine halbe Stunde lang
function neuerEintrag(tag) {
  const alt = !tag && entwurf && Date.now() - entwurf.seit < 18e5 && entwurf.b; entwurf = null; $('#toast').classList.remove('da');
  const neu = () => { B = neuerB(tag); zeigeBlatt(true); };
  if (!alt) return neu();
  B = alt; if (!B.zeitFest) B.t = new Date().toISOString();
  zeigeBlatt(true); toast(T`Dein Entwurf ist noch da`, T`Neu beginnen`, neu);
}
function bearbeite(id) {
  const e = log().find(x => x.id === id); if (!e) return; $('#toast').classList.remove('da');
  if (Tagebuch.ist(e)) return bearbeiteBuch(e);
  B = { dose: '', note: '', ...e, ...(e.kind === 'essen' && essen(e).length > 1 && { teile: essen(e) }), stim: e.kind === 'stimmung' ? e.level : null }; zeigeBlatt(true);
}
// Angetipptes und Ergänztes steht auch im Text, damit beim Ändern nichts verloren geht
const mahlzeit = () => ({ kind: 'essen', ...(art() && { art: art() }), name: D.mahlzeitName(B), ...(!B.stand && alleTeile().length && { teile: alleTeile() }) });
// Wer schneller einträgt, als die Antwort da ist: Der Eintrag steht sofort, die einzelnen Lebensmittel kommen nach
async function trenneNach(id, name) {
  try {
    const { teile } = await db.zerlege(name, Sprachen.ist()), e = log().find(x => x.id === id);
    if (teile.length && e?.name === name && !e.teile) { const { id: _, ...x } = e; db.setze('log/' + id, { ...x, teile }); }
  } catch (_) {}
}
// Stimmung und jedes Symptom werden eigene Einträge zur selben Zeit, so bleibt alles einzeln änderbar und zählbar
function speichere() {
  liesRaeder(); // falls ein Rad noch ausläuft
  if (B.kind === 'frei') return B.ton ? tonZu() : B.id || bereit() ? freiSpeichern() : werteAus();
  nimmTeil();
  if (!B.id) zyklusChips(); // nach dem Drehen der Zeit kann die Periode nicht mehr passen
  if (!fertig()) return B.id || zeigeBlatt();
  if (!B.id) return speichereNeu();
  const { id, kind, t } = B, note = B.note?.trim(), x = { ...B, ...(B.frei && freie()[0]) };
  if (kind === 'symptom') merkeEigene([x]);
  if (kind === 'med') merkeMittel(B.name, mittelJetzt());
  const e = { ...(kind === 'symptom' ? { kind, name: x.name, side: x.side, level: B.level } : alsEintrag()), t, ...(B.tags && { tags: B.tags }), ...(note && { note }) };
  const offen = kind === 'essen' && B.stand, warn = warnungen([e], log().find(e => e.id === id)); clearTimeout(teilUhr);
  S.wahl = null; S.neu = null; B = null; warn.length ? warnBlatt(warn) : zu();
  db.setze('log/' + id, e); if (offen) trenneNach(id, e.name);
  if (Z.tag(t) !== heute()) springe(Z.tag(t));
}
// Die Angaben der gerade geladenen Art als Eintrag, ohne Zeit und Notiz
const alsEintrag = () => ({
  stimmung: () => ({ kind: 'stimmung', level: B.stim }), stuhl: () => ({ kind: 'stuhl', typ: B.typ, side: 'k' }), essen: mahlzeit, notiz: () => ({ kind: 'notiz' }),
  aktiv: () => ({ kind: 'aktiv', name: D.aktiv.find(n => [n, nenne(n)].some(x => x.toLowerCase() === B.name.trim().toLowerCase())) || B.name.trim(), ...(B.min && { min: B.min }), ...(B.quelle && { quelle: B.quelle }) }),
  sex: () => ({ kind: 'sex', ...Object.fromEntries(Object.keys(D.sex).filter(k => B[k]).map(k => [k, B[k]])) }),
}[B.kind] || (() => ({ kind: MITTEL.includes(B.kind) ? 'med' : B.kind, name: B.name.trim(), ...(B.dose?.trim() && { dose: B.dose.trim() }) })))();
function merkeEigene(l) {
  const neue = Object.fromEntries(l.filter(x => x.quelle && !D[x.side === 'k' ? 'koerper' : 'gefuehl'].includes(x.name)).map(x => [x.name, x.side]));
  if (Object.keys(neue).length) db.ergaenze('meta/eigene', neue);
}
function speichereNeu() {
  const { t, periode, stim, mahn } = B, note = B.note?.trim(), wort = hatWort() && B.wort, sym = gewaehlt(), l = [], spaeter = [], welche = ereignisse(), mittelNeu = [], hier = B.kind, allein = notizAllein(), n = anzahl(), text = behaelt() && B.buch.text;
  if (hier !== 'symptom' && welche.includes(hier)) B.dazu = { ...B.dazu, [hier]: felder() };
  if (stim) l.push({ kind: 'stimmung', level: stim, ...(B.stimStelle && { stelle: B.stimStelle }) });
  sym.forEach(x => l.push({ kind: 'symptom', name: x.name, side: x.side, level: x.level }));
  for (const k of welche) { lade(k); if (k === 'essen' && B.stand) spaeter.push(l.length); l.push(alsEintrag()); if (MITTEL.includes(k)) mittelNeu.push([B.name, k, mittelArt(B.name)]); }
  if (mahn?.haken && !l.length && !periode) l.push({ kind: 'erledigt', name: mahn.name });
  l.forEach(e => Object.assign(e, { t }, note && !allein && { note })); if (allein) l.push({ kind: 'notiz', t, note }); l.push(...ausListe(B.liste || [], t)); merkeAusText(B.liste); clearTimeout(teilUhr);
  const x = mahn && dran(mahn.id), offen = x?.um === mahn?.um ? x : null; // vorher schauen, denn der Eintrag erledigt ein Mittel schon selbst
  const basis = neueId(), ids = [...l, 0].map((_, i) => basis + String(i).padStart(2, '0')), { eintraege, marken } = Tagebuch.teile(l, ids); l.splice(0, l.length, ...eintraege, ...(text ? [tagebuch(t, text, marken)] : [])); ids.length = l.length;
  const warn = warnungen(l), altP = perioden();
  S.wahl = null; B = null; entwurf = wort ? { b: { ...neuerB(), wort }, seit: Date.now() } : null; warn.length ? warnBlatt(warn) : zu();
  merkeEigene(sym); mittelNeu.forEach(([name, art]) => merkeMittel(name, art));
  l.forEach((e, i) => { S.neu = ids; db.setze('log/' + ids[i], e); if (spaeter.includes(i)) trenneNach(ids[i], e.name); });
  const zurueck = offen && hakeAb(offen), haken = mahn?.ersetzt && log().find(e => e.id === mahn.ersetzt);
  if (haken) db.loesche('log/' + haken.id);
  if (periode === 'start') merkePeriode(Z.tag(t)); else if (periode) db.ergaenze('meta/perioden', { [Z.starts(altP).findLast(x => x <= Z.tag(t))]: { ende: Z.tag(t) } });
  const tag = [...l.map(e => Z.tag(e.t)), ...(periode ? [Z.tag(t)] : [])].sort().at(-1);
  if (tag !== heute()) springe(tag); else if (S.tab === 'zeit') $('#strahl')?.scrollTo({ top: 1e9, behavior: 'smooth' });
  if (!warn.length) toast(n > 1 ? T`${n} Einträge eingetragen` : l.length ? T`Eingetragen` : periodeText(periode), T`Rückgängig`, () => {
    ids.forEach(id => db.loesche('log/' + id)); mittelNeu.forEach(([name, , war]) => merkeMittel(name, war)); zurueck?.(); if (haken) { const { id, ...x } = haken; db.setze('log/' + id, x); }
    if (periode) db.ergaenze('meta/perioden', Object.fromEntries([...new Set([...Object.keys(altP), ...Object.keys(perioden())])].map(k => [k, altP[k] ? { ende: null, ...altP[k] } : null])));
  });
}
/* ---------- Krankheiten ---------- */
// K ist die Krankheit im Formular, K.offen das Feld mit dem Kalender ('von' oder 'bis'). Ein Schub beginnt und endet mit einem Tipp
let K = null, krankVon = null;
const krankWort = x => x.schub ? T`${nenne(x.name)}, Schub Tag ${x.tag}` : T`${nenne(x.name)}, Tag ${x.tag}`;
// Was gerade läuft, steht über dem Plus: als Karte, solange heute noch nicht gesagt ist, wie es ist, danach als schmale Pille. Tippen oder Wischen klappt um
const krZu = {}, pfeilBild = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const krankTage = (von, bis, n = 30) => { const l = []; for (let t = bis; t >= von && l.length < n; t = Z.plus(t, -1)) l.unshift(t); return l; };
const krIstZu = s => krZu[s.id]?.tag === heute() ? krZu[s.id].zu : s.id === 'unslip' || Object.entries(krankAlle()[s.id].verlauf || {}).some(([k, v]) => v && Z.tag(k.length === 10 ? Z.datum(k) : k) === heute());
const krankJetzt = () => Krank.laeuft(krankAlle(), heute()).map(s => {
  const x = krankAlle()[s.id], id = E(s.id), name = E(nenne(x.name)), jetzt = Krank.stufen(x, s.von, heute()).at(-1), wort_ = jetzt ? T(D.stark[jetzt - 1]) : '', tag = s.schub ? T`Schub, Tag ${s.tag}` : T`Tag ${s.tag}`;
  if (krIstZu(s)) return `<button type="button" class="tag krpille" data-krid="${id}" data-krzu="${id}" aria-expanded="false">${icon('krank')}<b>${name}</b><span class="cap">${tag}${wort_ ? ' · ' + wort_ : ''}</span>${pfeilBild('M6 15l6-6 6 6')}</button>`;
  return `<div class="card mahn krk" data-krid="${id}" role="group" aria-label="${name}"><div class="mkopf"><button type="button" class="mauf" data-krauf="${id}"><b>${name} <span class="cap">${tag}</span></b>${icon('re')}</button><button type="button" class="rund krrunter" data-krzu="${id}" aria-expanded="true" aria-label="${T`Karte einklappen`}">${pfeilBild('M6 9l6 6 6-6')}</button></div>
  <div class="krw">${Krank.welle(krankTage(s.von, heute()).flatMap(t => Krank.hoch(x, s.von, t)), 300, 46)}</div>${x.quelle ? `<p class="cap">${T`Die Stärke kommt aus Unslip.`}</p>` : `<div class="seg" role="group" aria-label="${T`Wie ist es jetzt?`}">${[1, 2, 3, 0].map(v => `<button type="button" data-krs="${id} ${v}" aria-pressed="${!!v && v === jetzt}"${v && v === jetzt ? ' class="on"' : ''}><span>${v ? T(D.stark[v - 1]) : T`vorbei`}</span></button>`).join('')}</div>`}</div>`;
}).join('');
const krankNeu = (id, fokus) => { const s = $('#strahl'); if (!s) return; zeitstrahl(); s.scrollTop = s.scrollHeight; const k = app.querySelector(`[data-krid="${CSS.escape(id)}"]`); k?.classList.add('frisch'); if (fokus) (k?.matches('button') ? k : k?.querySelector('[data-krzu]'))?.focus({ preventScroll: true }); };
const krankKlapp = (id, zu_, fokus) => { krZu[id] = { tag: heute(), zu: zu_ }; krankNeu(id, fokus); };
// Stärke ab jetzt, 0 heißt vorbei. Ein Schub endet für sich, die Krankheit bleibt
function krankStufe(id, v) {
  const alt = meta('krank')[id], s = Krank.laeuft(meta('krank'), heute()).find(x => x.id === id); if (!s) return;
  db.ergaenze('meta/krank', { [id]: v ? { verlauf: { [new Date().toISOString()]: v } } : s.schub ? { schub: { [s.von]: { bis: heute() } } } : { bis: heute() } });
  if (v) krZu[id] = { tag: heute(), zu: true }; krankNeu(id, true); if (!v) $('[data-neu]')?.focus({ preventScroll: true });
  toast(v ? T`Ab jetzt ${T(D.stark[v - 1])}` : T`${nenne(alt.name)} vorbei`, T`Rückgängig`, () => { delete krZu[id]; krankZurueck(id, alt); krankNeu(id); });
}
// Nach unten wischen klappt die Karte zu. Die Knöpfe für die Stärke bleiben davon frei
let krGezogen = false;
app.addEventListener('pointerdown', ev => {
  krGezogen = false; const g = ev.target.closest('.krk .mkopf,.krk .krw'); if (!g || ev.button) return;
  const el = g.closest('.krk'), y0 = ev.clientY, aus = new AbortController(); let dy = 0;
  addEventListener('pointermove', e => { dy = Math.max(0, e.clientY - y0); if (dy > 6 && !krGezogen) { krGezogen = true; el.classList.add('zieht'); } if (krGezogen) { el.style.transform = `translateY(${dy * .6}px)`; el.style.opacity = 1 - Math.min(.6, dy / 220); } }, aus);
  const ab = e => { aus.abort(); el.classList.remove('zieht'); el.style.transform = el.style.opacity = ''; if (e.type === 'pointerup' && dy > 40) krankKlapp(el.dataset.krid, true); };
  addEventListener('pointerup', ab, aus); addEventListener('pointercancel', ab, aus);
});
app.addEventListener('click', ev => {
  if (krGezogen) { krGezogen = false; if (ev.target.closest('.krk')) return ev.stopPropagation(); }
  const z = ev.target.closest('[data-krzu]')?.dataset.krzu, s = ev.target.closest('[data-krs]')?.dataset.krs.split(' ');
  if (z || s) { ev.stopPropagation(); if (z) krankKlapp(z, !!ev.target.closest('.krk'), true); else krankStufe(s[0], +s[1]); }
}, true);
// Im Blatt zieht man die Welle mit dem Finger: jede Spalte ein Tag, je höher, desto stärker. Mit der Tastatur ist jeder Punkt ein Regler
const krMalTage = () => krankTage(K.von, K.bis || heute()).slice(-28); // mehr Punkte trifft kein Finger
function krMaler() {
  if (K.dauer || !K.von) return ''; const tage = krMalTage(), x = { verlauf: { ...K.verlauf, ...krVerlauf().verlauf } }, w = tage.map(t => Math.max(...Krank.hoch(x, K.von, t))), sagt = tage.map(t => Krank.stufen(x, K.von, t).length); // zu sehen ist, was gespeichert wird
  return `<section class="kat"><h3 class="lab">${T`Wie war es? Zieh die Welle`}</h3><div class="card krmal" data-krmal>${[3, 2, 1].map(v => `<span class="cap" aria-hidden="true">${T(D.stark[v - 1])}</span>`).join('')}${Krank.welle(w, 300, 120)}${w.map((v, i) => `<i role="slider" tabindex="0" data-krt="${tage[i]}" aria-valuemin="1" aria-valuemax="3" aria-valuenow="${v}" aria-valuetext="${sagt[i] ? T(D.stark[v - 1]) : T`noch nichts gesagt`}" aria-label="${lang(Z.datum(tage[i]))}"${sagt[i] ? '' : ' class="offen"'} data-stil="left:${(i + .5) / w.length * 100}%;top:${(116 - 108 * v / 3) / 1.2}%"></i>`).join('')}</div><div class="krtage cap"><span>${tage.length > 1 ? knapp(Z.datum(tage[0])) : ''}</span><span>${tage.at(-1) === heute() ? T`Heute` : knapp(Z.datum(tage.at(-1)))}</span></div></section>`;
}
function krMalNeu(m, t) { const n = document.createElement('div'); n.innerHTML = krMaler(); stile(n); m.replaceChildren(...n.querySelector('.krmal').childNodes); if (t) m.querySelector(`[data-krt="${t}"]`)?.focus({ preventScroll: true }); }
blatt.addEventListener('pointerdown', ev => {
  const m = ev.target.closest('[data-krmal]'); if (!m || ev.button) return; ev.preventDefault(); const tage = krMalTage(), r = m.getBoundingClientRect(), aus = new AbortController(); let letzt = null;
  const setz = e => { const i = Math.max(0, Math.min(tage.length - 1, Math.floor((e.clientX - r.left) / r.width * tage.length))), y = (e.clientY - r.top) / r.height, a = letzt ?? i; K.mal ||= {}; for (let j = Math.min(a, i); j <= Math.max(a, i); j++) K.mal[tage[j]] = y < .22 ? 3 : y < .52 ? 2 : 1; letzt = i; krMalNeu(m); };
  setz(ev); try { m.setPointerCapture(ev.pointerId); } catch (_) {}
  m.addEventListener('pointermove', setz, aus); for (const n of ['pointerup', 'pointercancel']) m.addEventListener(n, () => aus.abort(), aus);
});
blatt.addEventListener('keydown', ev => {
  const p = ev.target.closest?.('[data-krt]'), r = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[ev.key]; if (!p || !r) return; ev.preventDefault();
  (K.mal ||= {})[p.dataset.krt] = Math.max(1, Math.min(3, +p.getAttribute('aria-valuenow') + r)); krMalNeu(p.closest('.krmal'), p.dataset.krt);
});
// Was gemalt wurde, ersetzt die Angaben dieser Tage. Tage außerhalb des Zeitraums bleiben ungespeichert.
// Der Tag danach behält, was bisher für ihn galt. Sonst zöge ein gemalter Tag alle späteren mit
const krVerlauf = () => { if (K.dauer || !K.mal) return {}; const da = new Set(krMalTage()), l = Object.entries(K.mal).filter(([t]) => da.has(t)); const v = {}; for (const k of Object.keys(K.verlauf || {})) if (l.some(([t]) => t === (k.length === 10 ? k : Z.tag(k)))) v[k] = null; for (const [t, n] of l) v[t] = n; for (const [t] of l) { const n = Z.plus(t, 1), galt = Krank.stufen(K, K.von, t).at(-1); if (galt && da.has(n) && !(n in v) && !Object.entries(K.verlauf).some(([k, x]) => x && (k.length === 10 ? k : Z.tag(k)) === n)) v[n] = galt; } return { verlauf: v }; };
const krankStand = x => { if (x.quelle) return T`aus Unslip`; const s = Krank.schuebe(x).at(-1), l = Krank.laeuft({ [x.id]: x }, heute())[0]; return x.dauer ? l ? T`Schub, Tag ${l.tag}` : s ? T`letzter Schub ${vonBis(s.von, s.bis)}` : T`chronisch` : l ? T`seit ${lang(Z.datum(x.von))}, Tag ${l.tag}` : x.von === x.bis ? lang(Z.datum(x.von)) : vonBis(x.von, x.bis); };
function krankBlatt() {
  B = null; K = null; stufe = krankVon;
  const l = Krank.liste(krankAlle()), an = new Set(Krank.laeuft(krankAlle(), heute()).map(x => x.id)), da = l.filter(x => x.dauer || an.has(x.id)), weg = l.filter(x => !da.includes(x)).sort((a, b) => a.von < b.von ? 1 : -1).slice(0, 5);
  const reihen = l => `<div class="liste">${l.map(x => `<button type="button" class="card rc" data-krauf="${E(x.id)}"><span><b>${E(nenne(x.name))}</b>${E(krankStand(x))}</span>${icon('re')}</button>`).join('')}</div>`;
  const chips = (l, dauer) => `<div class="reihe">${l.filter(n => !da.some(x => x.name === n)).map(n => `<button type="button" class="c" data-krneu="${E(n)}" data-dauer="${dauer}">${E(nenne(n))}</button>`).join('')}<button type="button" class="c" data-krneu="" data-dauer="${dauer}">${T`+ Eigene`}</button></div>`;
  oeffne(T`Krankheit`, '', `${da.length ? wAbschnitt(T`Gerade bei dir`, reihen(da)) : ''}${wAbschnitt(T`Vorübergehend`, chips(Krank.AKUT, ''))}${wAbschnitt(T`Chronisch`, chips(Krank.DAUER, '1'))}${weg.length ? wAbschnitt(T`Früher`, reihen(weg)) : ''}`, '', stufe ? `<button type="button" class="rund zurueck" data-stufe aria-label="${T`Zurück`}">${icon('li')}</button>` : '');
}
const krankOk = () => !!K.name.trim();
function krankForm(fokus) {
  B = null; const x = K, feld = (k, text, wert) => `<div class="ez"><span class="name">${text}</span><button type="button" class="c num" data-krfeld="${k}" aria-expanded="${x.offen === k}">${wert}</button></div>${x.offen === k ? `<div id="picker" class="gr krpick">${picker()}</div>` : ''}`, tag = t => t === heute() ? T`Heute` : lang(Z.datum(t));
  const s = x.id ? Krank.schuebe(meta('krank')[x.id] || {}) : [], laeuft = s.find(y => !y.bis); stufe = krankBlatt;
  oeffne(x.id || x.fest ? E(nenne(x.name)) : T`Eigene Krankheit`, x.id ? `<button type="button" class="link" data-krweg>${T`Löschen`}</button>` : '', `${x.fest ? '' : `<input class="card feld" name="krname" maxlength="60" autocomplete="off" value="${E(x.name)}" placeholder="${T`Name der Krankheit`}" aria-label="${T`Name der Krankheit`}">`}
  <div class="seg" role="group" aria-label="${T`Wie lange?`}">${[['', T`Vorübergehend`], ['1', T`Chronisch`]].map(([k, n]) => `<button type="button" data-krdauer="${k}" aria-pressed="${!!x.dauer === !!k}"${!!x.dauer === !!k ? ' class="on"' : ''}>${n}</button>`).join('')}</div>
  <div class="card block">${feld('von', x.dauer ? T`Seit wann?` : T`Beginn`, x.von ? tag(x.von) : T`ohne Datum`)}${x.dauer ? '' : feld('bis', T`Ende`, x.bis ? tag(x.bis) : T`noch krank`)}</div>${!x.dauer && x.offen === 'bis' && x.bis ? `<button type="button" class="link" data-krnoch>${T`Doch noch krank`}</button>` : ''}
  ${x.dauer && x.id ? wAbschnitt(T`Schübe`, `<button type="button" class="card rc" data-krschub="${laeuft?.von || ''}"><b>${laeuft ? T`Schub ist vorbei` : T`Heute beginnt ein Schub`}</b>${icon(laeuft ? 'erledigt' : 'plus')}</button>${s.length ? `<ul class="hilft">${s.slice(-5).reverse().map(y => `<li>${y.bis ? y.von === y.bis ? lang(Z.datum(y.von)) : vonBis(y.von, y.bis) : T`seit ${lang(Z.datum(y.von))}`}</li>`).join('')}</ul>` : ''}`) : x.dauer ? `<p class="cap">${T`Schübe trägst du danach mit einem Tipp ein.`}</p>` : krMaler()}${hinweis()}`,
  `<button type="button" class="btn" data-krok${krankOk() ? '' : ' disabled'}>${x.id ? T`Speichern` : T`Eintragen`}</button>`, `<button type="button" class="rund zurueck" data-stufe aria-label="${T`Zurück`}">${icon('li')}</button>`);
  if (fokus) blatt.querySelector(fokus)?.focus();
}
const krankAuf = id => { if (id === 'unslip') return kontoBlatt('unslip'); const x = meta('krank')[id]; if (!x) return; if (!blatt.open) krankVon = null; K = { ...x, id, fest: [...Krank.AKUT, ...Krank.DAUER].includes(x.name) }; krankForm(); };
function krankFeld(k) {
  if (K.offen === k) K.offen = null; else {
    K.offen = k; tagPicker(K[k] || heute(), k === 'bis' ? K.von : '', k === 'von' && !K.dauer && K.bis || heute(), t => { K[k] = t; K.offen = null; krankForm(`[data-krfeld=${k}]`); });
    if (!K[k]) P.von = null;
  }
  krankForm(`[data-krfeld=${k}]`);
}
function krankSpeichern() {
  if (!krankOk()) return; const id = K.id || neueId(), alt = meta('krank')[id] || null, dauer = !!K.dauer;
  db.ergaenze('meta/krank', { [id]: { name: K.name.trim(), dauer: dauer || null, von: K.von || (dauer ? null : heute()), bis: Krank.ende(K), ...krVerlauf() } });
  zu(); toast(alt ? T`Gespeichert` : T`Eingetragen`, T`Rückgängig`, () => krankZurueck(id, alt));
}
// Erst leeren, dann den alten Stand setzen, sonst blieben neue Felder stehen
const krankZurueck = (id, alt) => { db.ergaenze('meta/krank', { [id]: null }); if (alt) db.ergaenze('meta/krank', { [id]: alt }); };
function krankKlick(d) {
  if ('krank' in d) { if (B?.mehr) wortStopp(); if (B?.mehr && hatInhalt()) entwurf = { b: B, seit: Date.now() }; krankVon = () => neuerEintrag(); krankBlatt(); }
  else if (d.krauf) krankAuf(d.krauf);
  else if ('krneu' in d) { K = { name: d.krneu, fest: !!d.krneu, dauer: !!d.dauer, von: d.dauer ? null : heute(), bis: null }; krankForm(d.krneu ? '' : '[name=krname]'); }
  else if ('krdauer' in d) { K.dauer = !!d.krdauer; K.offen = null; if (!K.dauer) { K.von ||= heute(); K.bis = Krank.ende(K); } krankForm(`[data-krdauer="${d.krdauer}"]`); }
  else if (d.krfeld) krankFeld(d.krfeld);
  else if ('krnoch' in d) { K.bis = null; K.offen = null; krankForm('[data-krfeld=bis]'); }
  else if ('krok' in d) krankSpeichern();
  else if ('krweg' in d) { const id = K.id, alt = meta('krank')[id]; db.ergaenze('meta/krank', { [id]: null }); zu(); toast(T`Gelöscht`, T`Rückgängig`, () => krankZurueck(id, alt)); }
  else if ('krschub' in d) { const id = K.id, alt = meta('krank')[id]; db.ergaenze('meta/krank', { [id]: { schub: { [d.krschub || heute()]: d.krschub ? { bis: heute() } : { bis: null } } } }); krankForm('[data-krschub]'); toast(T`Gespeichert`, T`Rückgängig`, () => { krankZurueck(id, alt); if (K?.id === id) krankForm(); }); }
  else return false;
  return true;
}
blatt.addEventListener('input', ev => { if (ev.target.name === 'krname') { K.name = ev.target.value; $('[data-krok]').disabled = !krankOk(); } });
/* ---------- Was von der KI übrig ist ---------- */
// Zählt der Server (src/grenzen.js), hier steht nur, was er zuletzt gesagt hat. Ohne ki gibt es keine Grenzen, weil Premium nicht verkauft wird
const ki = () => !db.lokal() && db.ich().ki || null, basis = () => ki()?.stufe === 'basis';
const uebrig = was => { const k = ki(); return k?.stufe !== 'basis' ? Infinity : Date.now() >= k.neu[was] ? k.grenzen[was] : k.rest[was]; };
const wochentag = t => new Date(t).toLocaleDateString(Sprachen.gebiet(), { weekday: 'long', day: 'numeric', month: 'long' });
const genugSatz = () => T`Das waren heute sehr viele Anfragen. Morgen geht es weiter.`;
// Warum es gerade nicht geht und ab wann wieder
const ausSatz = was => !ki()?.grenzen[was] ? T`Das gehört zu Premium.` : was === 'tipps' ? T`Für diese Woche hast du deine Empfehlungen schon. Ab ${wochentag(ki().neu.tipps)} gibt es neue.` : T`Für heute hast du schon frei erzählt. Morgen geht es wieder.`;
const zuPremium = () => `<button type="button" class="c" data-zupremium>${T`Premium ansehen`}</button>`;
const grenzSatz = e => e.message === 'grenze' ? ausSatz('erzaehlen') : e.message === 'genug' ? genugSatz() : '';
/* ---------- Frei sprechen ---------- */
// B.text ist das Gesagte, B.liste sind die Vorschläge daraus mit ihrer stelle im Text, B.buch ist der ausgewertete Text dazu. So wird auch ein Tagebuch bearbeitet, dann hat B eine id
// und schon Eingetragenes in der Liste ebenfalls. Gespeichert wird erst nach dem Tippen auf Eintragen
const freiDa = x => x.kind === 'essen' ? x.teile.length || x.was?.trim() : x.kind === 'stuhl' ? x.typ : true;
const freiZahl = () => (B.stim ? 1 : 0) + B.liste.filter(freiDa).length;
// Der Text ist ausgewertet und steht markiert da. Sonst steht er im Feld
const bereit = () => !!B.liste && !B.buch?.offen;
// Jede Zeile hat ihre eigene Uhrzeit zum Antippen. B.dran ist die Zeile, deren Räder offen sind, 's' die Stimmung
const freiWann = t => (Z.tag(t) === heute() ? '' : titelTag(Z.tag(t)) + ', ') + uhr(new Date(t));
const freiT = i => (i === 's' ? B.stimT : B.liste[i].t) || B.t;
const freiZeit = i => `<button type="button" class="link num" data-fzeit="${i}" aria-label="${T`Zeit ändern, ${freiWann(freiT(i))}`}" aria-expanded="${B.dran === String(i)}">${freiWann(freiT(i))}</button>`;
const freiRaeder = i => B.dran === String(i) ? raeder() : '';
const radT = () => B.dran == null ? B.t : freiT(B.dran);
// Was die Person an einer Zeile selbst gestellt hat, je Feld: Beim Neulesen des Textes gilt es weiter, alles andere kommt aus dem Text
const vonHand = (x, f, wert) => { x.hand = { ...x.hand, [f]: true }; x[f] = wert; };
const setzeRadT = t => { B.zeitFest = B.geaendert = true; if (B.dran == null) B.t = t; else if (B.dran === 's') B.stimT = t; else vonHand(B.liste[B.dran], 't', t); };
// Eine Zeile je Fund: Zeichen, Name, Angaben, Uhrzeit. Aufgeklappt lässt sich alles ändern. Fehlt noch etwas, ist sie von selbst offen
function freiZeile(x, i) {
  const auf = B.buch.auf === String(i) || B.dran === String(i) || !freiDa(x), [titel, innen] = freiInhalt(x, i), da = x.kind === 'med' && schonText(x.name, x.t || B.t);
  const dazu = x.id && !x.stelle ? T`nicht mehr im Text` : x.kind === 'symptom' ? T(D.stark[x.level - 1]) : x.kind === 'aktiv' ? x.min ? wieLange(x.min) : '' : x.kind === 'essen' ? E(x.teile.join(', ')) : x.kind === 'stuhl' && x.typ ? typName(x.typ) : x.kind === 'sex' ? sexWorte(x).join(', ') : '';
  return `<div class="po${auf ? ' auf_' : ''}"><div class="pz" data-fa="${markFarbe(x)}"><button type="button" data-mauf="${i}" aria-expanded="${auf}">${markBild(x)}<b>${E(titel)}</b><span class="cap">${dazu ? `<span>${dazu}</span>` : ''}<span class="num">${dazu ? '· ' : ''}${freiWann(freiT(i))}</span></span></button><button type="button" class="rund" data-fweg="${i}" aria-label="${T`${E(titel)} entfernen`}">${icon('zu')}</button></div>${da && !auf ? `<span class="cap">${da}</span>` : ''}${auf ? `<div class="pd">${innen}<div class="pzeit"><span class="cap">${T`Zeit`}</span>${freiZeit(i)}</div>${freiRaeder(i)}</div>` : ''}</div>`;
}
function freiInhalt(x, i) {
  return {
    symptom: () => [nenne(x.name), `<div class="reihe drei" role="radiogroup" aria-label="${T`${E(nenne(x.name))}: wie stark?`}">${[1, 2, 3].map(n => radio('fstark' + i, n, x.level === n, T(D.stark[n - 1]))).join('')}</div>`],
    stimmung: () => [T(D.stimmen[x.level - 1][0]), ''],
    med: () => { const da = schonText(x.name, x.t || B.t); return [mittel(x), da && `<span class="cap">${da}</span>`]; },
    stuhl: () => [T`Verdauung`, bristolFeld('ftyp' + i, x.typ, T`Ohne Typ wird das nicht eingetragen.`)],
    sex: () => [T`Sex`, sexReihen(x, `data-fsex="${i} `)],
    aktiv: () => [nenne(x.name), minutenReihe(x.min, `data-fmin="${i} `, 'fmin' + i)],
    essen: () => [T(artVon(x.teile, x.t || B.t, x.art)), x.teile.length ? `<div class="reihe">${x.teile.map((t, n) => `<button type="button" class="c" data-fteil="${i} ${n}" aria-label="${T`${E(t)} entfernen`}">${E(t)}<span class="x" aria-hidden="true">×</span></button>`).join('')}</div>` : `<input class="card feld" name="fwas${i}" maxlength="200" value="${E(x.was)}" placeholder="${T`Was gab es?`}" aria-label="${T`Was gab es?`}" autocomplete="off"><span class="cap">${T`Leer wird die Mahlzeit nicht eingetragen.`}</span>`],
  }[x.kind]();
}
const freiInnen = () => B.ton ? `<p class="body hoerzu" role="status"><i aria-hidden="true"></i>${T`Ich höre zu. Erzähl einfach und tippe dann auf Fertig.`}</p>`
  : B.stand === 'schreibt' ? `<p class="cap" role="status">${T`Schreibe mit …`}</p>`
  : B.stand === 'taub' ? `<p class="cap" role="status">${T`Das Mitschreiben klappt gerade nicht. Versuch es nochmal oder tippe es ein.`}</p>`
  : B.stand === 'stumm' ? `<p class="cap" role="status">${T`Ich habe nichts gehört. Sprich nochmal oder tippe es ein.`}</p>`
  : B.stand === 'laeuft' ? `<p class="cap" role="status">${T`Suche Einträge …`}</p>`
  : B.stand === 'grenze' ? `<div class="card infos" role="status"><span class="cap">${ausSatz('erzaehlen')} ${T`Mit dem Plus kannst du jederzeit eintragen.`}</span>${B.id ? '' : `<div class="reihe">${zuPremium()}</div>`}</div>`
  : B.stand === 'genug' ? `<p class="cap" role="status">${genugSatz()}</p>`
  : B.stand === 'fehler' ? `<p class="cap" role="status">${T`Das klappt gerade nicht. Dein Text bleibt stehen, versuch es gleich nochmal.`}</p>`
  : !bereit() ? B.id ? `<button type="button" class="c on" data-fuell>${T`Einträge finden`}</button>` : ''
  : `${B.id || !B.liste.length && !B.stim ? '' : `<p class="cap" role="status">${T`Stimmt das so? Eingetragen wird erst, wenn du unten tippst.`}</p>`}${B.stim || B.hatte ? `<div class="stimzeit">${stimmReihe()}${freiZeit('s')}</div>${freiRaeder('s')}` : ''}${buchInnen()}`;
const stelleFrei = o => { if (B.ton) { o.disabled = false; o.textContent = T`Fertig`; return; } const da = bereit(), n = da ? freiZahl() : 0; o.disabled = da ? !(n || behaelt()) : ['laeuft', 'schreibt'].includes(B.stand) || !B.text.trim(); o.textContent = B.id ? T`Speichern` : !da ? T`Einträge finden` : n > 1 ? T`${n} eintragen` : T`Eintragen`; };
// Fragt das Textfeld im Eintragen-Blatt nach der Zustimmung, ist B.davor der Entwurf dort. Der Pfeil und das Schließen führen mit dem Text dorthin zurück
const davor = () => Object.assign(B.davor, { wort: B.text, t: B.t, ...(B.t !== B.davor.t && { zeitFest: true }) });
function ausFrei(fokus = '#titel') { liesRaeder(); const { ton } = B; B = davor(); gezeigt = null; stoppe(ton); zeigeBlatt(true); $(fokus)?.focus({ preventScroll: true }); $('.binnen').classList.add('zurueckrein'); }
const zeigeFrei = () => { const x = $('#freiliste'); if (x) { x.innerHTML = B.kind === 'frei' ? freiInnen() : listeInnen(); stile(x); stelleFuss(); stelleRaeder(); } zeigeTon(); };
function freiBlatt(fokus) {
  const pos = $('.binnen')?.scrollTop || 0;
  if (!B.id && !freiAn()) { oeffne(T`Einfach erzählen`, '', `<p class="body">${T`Sag oder schreib in deinen Worten, wie es dir geht, zum Beispiel: „Ich habe leichte Kopfschmerzen, hab Nudeln gegessen und mir geht’s gut.“ Daraus werden fertige Einträge, die du vor dem Speichern prüfst.`}</p><div class="card infos"><b>${T`Wohin das Gesagte geht`}</b><span class="cap">${kannTon ? `${T`Deine Aufnahme geht an Mistral, eine KI-Firma aus Frankreich, und wird dort zu Text. Mistral kann sie bis zu 30 Tage aufbewahren, um Missbrauch zu erkennen. Aus dem Text macht dort dann eine zweite KI die Einträge, auch ihn kann Mistral so lange aufbewahren. Deinen Namen schickt Symptide nicht mit, und die Aufnahme behält es nicht.`} ` : `${T`Den Text liest eine KI von Mistral, einer Firma aus Frankreich, ohne deinen Namen. Mistral kann ihn bis zu 30 Tage aufbewahren, um Missbrauch zu erkennen.`} `}${T`Darin ist alles, was du sagst oder schreibst, also auch Beschwerden, Mahlzeiten, Medikamente und Sex. Symptide speichert nur, was du bestätigst: die Einträge und deinen Text als Tagebuch, wenn du ihn behältst. In den Einstellungen kannst du es wieder ausschalten.`}</span></div>${B.davor && !B.mikro ? `<p class="cap">${T`Ohne KI erkennt Symptide nur Wörter, die es kennt, und zwar auf deinem Gerät.`}</p>` : ''}`, `<button type="button" class="btn" data-freija>${T`Verstanden, einschalten`}</button><button type="button" class="btn2" ${B.davor ? 'data-freinein' : 'data-zu'}>${T`Lieber nicht`}</button>`, B.davor ? `<button type="button" class="rund zurueck" data-heim aria-label="${T`Zurück`}">${icon('li')}</button>` : ''); blatt.classList.toggle('neu', !!B.davor); if (typeof fokus === 'string') $('#titel').focus(); return; }
  const zeit = `<button type="button" class="link num" data-zeit aria-expanded="${!!B.zeit}">${wann()}${B.zeit ? '' : ' ' + T`ändern`}</button>`;
  oeffne(B.id ? T`Tagebuch` : T`Einfach erzählen`, B.id ? `<button type="button" class="link" data-weg>${T`Löschen`}</button>` : zeit, `${B.zeit && !B.id ? raeder() : ''}${bereit() ? '' : `<div class="gr"><div class="feldkopf"><label class="lab" for="freitext">${B.id ? T`Dein Text` : T`Was ist gerade los?`}</label>${kannTon && freiAn() ? '<button type="button" class="c" data-ton></button>' : ''}</div><textarea id="freitext" class="card feld" name="frei" maxlength="1500" placeholder="${T`Zum Beispiel leichte Kopfschmerzen, Nudeln gegessen, mir geht’s gut`}">${E(B.text)}</textarea></div>`}<div class="gr" id="freiliste" aria-live="polite">${freiInnen()}</div>${B.id ? zeitFeld() : ''}`, '<button type="button" class="btn" data-ok></button>');
  zeigeTon(); stelleFuss(); $('.binnen').scrollTop = pos; stelleRaeder();
  if (typeof fokus === 'string') blatt.querySelector(fokus)?.focus();
}
const freiLeer = () => ({ kind: 'frei', text: '', t: new Date().toISOString(), liste: null, stand: '' });
function freiTippen() { B = freiLeer(); freiBlatt('#freitext'); }
// Ohne Zustimmung erst fragen, ohne Mikrofon tippen
function freiStart(konto) { if (konto || !freiAn()) { B = { ...freiLeer(), konto }; freiBlatt(); } else if (uebrig('erzaehlen') < 1) premiumBlatt('erzaehlen'); else if (kannTon) redeAn(false); else freiTippen(); }
// Aufnahme statt Browser-Diktat: Mistral bekommt unsere typischen Wörter genannt und hört ohne Lücken zwischen den Sätzen
const kannTon = !!(window.MediaRecorder && navigator.mediaDevices?.getUserMedia), TON_MAX = 12e4;
// Wer früher nur dem Text zugestimmt hat, wird vor der ersten Aufnahme neu gefragt
const freiAn = () => !db.lokal() && !!meta('ki').frei && (!kannTon || !!meta('ki').ton);
const zeigeTon = () => { const k = $('[data-ton]'); if (!k) return; k.innerHTML = icon('mikro') + (B.ton ? T`Fertig` : T`Sprechen`); k.classList.toggle('on', !!B.ton); k.classList.toggle('hoert', !!B.ton); k.disabled = ['laeuft', 'schreibt'].includes(B.stand); };
// Jeder Browser nimmt in einem anderen Format auf, Mistral bekommt immer WAV, mono mit 16 kHz
async function alsWav(blob) {
  const ton = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await blob.arrayBuffer()); // rechnet dabei auf 16 kHz um
  const werte = ton.getChannelData(0), n = Math.min(werte.length, 16000 * TON_MAX / 1000), d = new DataView(new ArrayBuffer(44 + n * 2));
  const wort = (o, w) => [...w].forEach((z, i) => d.setUint8(o + i, z.charCodeAt(0)));
  wort(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); wort(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); wort(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, werte[i])) * 32767, true);
  return new Blob([d], { type: 'audio/wav' });
}
const alsBase64 = blob => new Promise((ja, nein) => { const f = new FileReader(); f.onload = () => ja(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = nein; f.readAsDataURL(blob); });
// Nimmt auf, bis rec.stop() kommt. gilt() sagt, ob das Ergebnis noch gebraucht wird, sonst ist die Aufnahme verworfen
async function aufnahme(gilt, fertig) {
  let strom, rec; const stuecke = [], aus = () => strom.getTracks().forEach(t => t.stop());
  try { strom = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch (e) { if (gilt()) toast(e.name === 'NotAllowedError' ? T`Der Browser darf das Mikrofon nicht nutzen.` : T`Ich finde kein Mikrofon.`); return null; }
  if (!gilt()) { aus(); return null; }
  try { rec = new MediaRecorder(strom, { audioBitsPerSecond: 32000 }); rec.ondataavailable = e => { if (e.data.size) stuecke.push(e.data); }; rec.start(); }
  catch (_) { aus(); toast(T`Das Aufnehmen klappt hier nicht.`); return null; }
  const uhrwerk = setTimeout(() => stoppe(rec), TON_MAX);
  rec.onstop = () => { clearTimeout(uhrwerk); aus(); if (gilt()) fertig(new Blob(stuecke)); };
  return rec;
}
const stoppe = rec => { if (rec && rec.state !== 'inactive') rec.stop(); };
async function inText(blob) { if (db.offen()) await db.sync(); return (await db.hoere(await alsBase64(await alsWav(blob)), Sprachen.ist())).text; }
async function nimmAuf() {
  const b = B; if (b.ton || b.oeffnet) return;
  if (uebrig('erzaehlen') < 1) { b.stand = 'grenze'; return zeigeFrei(); }
  b.oeffnet = true;
  const rec = await aufnahme(() => B === b, blob => { b.ton = null; schreibeMit(b, blob); }); b.oeffnet = false;
  if (rec) { Object.assign(b, { ton: rec, dran: null, stand: '' }, !b.buch && { liste: null, stim: null }); zeigeFrei(); }
}
// Sprechen auf dem Zeitstrahl: halten und loslassen, oder antippen und nochmal antippen. Dabei steht nur eine Sprechblase da, das Blatt kommt erst mit den Einträgen
let rede = null, druck = null, frisch = false, nachBlatt = null;
const redeDauer = () => { const s = Math.floor((Date.now() - rede.seit) / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function zeigeRede() {
  const da = $('#blase'), knopf = $('[data-reden]'), an = ['oeffnet', 'hoert'].includes(rede?.phase);
  if (knopf) { knopf.classList.toggle('an', an); knopf.setAttribute('aria-label', an ? T`Aufnahme beenden` : T`Frei sprechen und ausfüllen lassen`); }
  if (!rede || !knopf) return da?.remove();
  const el = da || Object.assign(document.createElement('div'), { id: 'blase' });
  el.innerHTML = `<div class="bzeile">${rede.phase === 'hoert' ? `<i aria-hidden="true"></i><span class="num" id="bzeit" aria-hidden="true">${redeDauer()}</span>` : ''}<b role="status">${{ oeffnet: T`Einen Moment …`, hoert: T`Ich höre zu`, schreibt: T`Schreibe mit …`, fuellt: T`Fülle aus …` }[rede.phase]}</b>${rede.haelt ? '' : `<button type="button" class="rund" data-redeweg aria-label="${T`Verwerfen`}">${icon('zu')}</button>`}</div>${an ? `<span class="cap">${rede.haelt ? T`Loslassen, wenn du fertig bist. Wegziehen verwirft es.` : T`Tippe nochmal aufs Mikrofon, wenn du fertig bist.`}</span>${rede.haelt ? '' : `<button type="button" class="link" data-redetipp>${T`Lieber tippen`}</button>`}` : ''}`;
  if (!da) knopf.parentNode.append(el);
}
function redeWeg() { const r = rede; rede = null; clearInterval(r?.uhr); stoppe(r?.rec); zeigeRede(); if (S.push) setTimeout(ausMitteilung); }
function redeFertig() { if (rede?.phase === 'hoert') stoppe(rede.rec); else if (rede?.phase === 'oeffnet') redeWeg(); }
async function redeAn(haelt) {
  const r = rede = { phase: 'oeffnet', haelt, t: new Date().toISOString() }; zeigeRede(); $('#strahl')?.scrollTo({ top: 1e9, behavior: 'smooth' });
  r.rec = await aufnahme(() => rede === r, blob => { if (Date.now() - r.seit > 600) return redeLies(r, blob); redeWeg(); toast(T`Das war zu kurz.`); }); if (rede !== r) return;
  if (!r.rec) return redeWeg();
  Object.assign(r, { phase: 'hoert', seit: Date.now(), uhr: setInterval(() => { const z = $('#bzeit'); if (z) z.textContent = redeDauer(); }, 250) }); navigator.vibrate?.(12); zeigeRede();
}
async function redeLies(r, blob) {
  rede = r; clearInterval(r.uhr); Object.assign(r, { phase: 'schreibt', haelt: false }); zeigeRede(); let text, mehr;
  try { text = await inText(blob); } catch (e) { if (rede === r) { redeWeg(); const s = grenzSatz(e); if (s) toast(s); else toast(T`Das Mitschreiben klappt gerade nicht.`, T`Nochmal`, () => { if (!rede) redeLies(r, blob); }); } return; }
  if (rede !== r) return;
  if (!text) { redeWeg(); return toast(T`Ich habe nichts gehört.`, T`Tippen`, freiTippen); }
  r.phase = 'fuellt'; zeigeRede();
  try { mehr = await deute(text, r.t); } catch (e) { mehr = { stand: standNach(e, 'fehler') }; }
  if (rede !== r) return; redeWeg();
  const zeig = () => { if (S.da) { B = { ...freiLeer(), text, t: r.t }; if (mehr.stand) B.stand = mehr.stand; else uebernimmText(B, text, mehr); freiBlatt(); } };
  if (blatt.open) nachBlatt = zeig; else zeig(); // ein offenes Blatt nicht überschreiben
}
const standNach = (e, sonst) => ['grenze', 'genug'].includes(e.message) ? e.message : sonst;
const tonZu = () => stoppe(B?.ton);
async function schreibeMit(b, blob) {
  b.stand = 'schreibt'; zeigeFrei();
  try {
    const text = await inText(blob); if (B !== b) return;
    b.stand = text ? '' : 'stumm';
    if (text) { b.text = (b.text.trim() ? b.text.trim() + ' ' + text : text).slice(0, 1500); const f = $('#freitext'); if (f) { f.value = b.text; f.scrollTop = f.scrollHeight; } return werteAus(); }
  } catch (e) { b.stand = standNach(e, 'taub'); }
  if (B === b) zeigeFrei();
}
// Text zu Einträgen, wie sie im Blatt stehen
async function deute(text, t) {
  if (db.offen()) await db.sync(); // das Einschalten muss beim Server angekommen sein
  const { eintraege, rest = '' } = await db.verstehe(text, Sprachen.ist()), da = new Date(t);
  // Eigene Symptome so schreiben wie in der Auswahl
  const l = eintraege.filter(x => x.kind !== 'offen').map(({ wann, nach, worte, ...x }) => ({ ...x, t: Gesagt.danach(Gesagt.zeit(wann, da, Sprachen.ist()), nach, da)?.toISOString(), ...(x.kind === 'stuhl' && { typ: Gesagt.typ(worte, Sprachen.ist()) }), ...(x.kind === 'sex' && Gesagt.sex(worte, Sprachen.ist())), ...(x.kind === 'symptom' && { level: x.level || 2, name: eigene(x.side).find(n => n.toLowerCase() === x.name.toLowerCase()) || x.name }) }));
  // Eine genannte Mahlzeit legt die Art fest. Getränke dazu bleiben im selben Eintrag, Milch gehört zum Müsli
  const erkannt = eintraege.filter(x => x.kind !== 'offen'), mahle = erkannt.filter(x => x.kind === 'essen').length;
  l.forEach((x, i) => {
    const art = x.kind === 'essen' && (Gesagt.mahl(erkannt[i].wann) || (mahle === 1 ? Gesagt.mahl(text) : null));
    if (art) x.art = art;
  });
  l.sort((x, y) => new Date(x.t || t) - new Date(y.t || t)); // in der Reihenfolge des Tages
  const s = l.find(x => x.kind === 'stimmung');
  // Bleibt nach den Einträgen etwas übrig oder ist es erzählt, wird es ein Tagebuch, „leichte Kopfschmerzen“ allein nicht
  return { liste: l.filter(x => x !== s), stim: s?.level || null, stimT: s?.t, stimStelle: s?.stelle || null, behalten: !!rest || !l.length || l.length < eintraege.length || Tagebuch.erzaehlt(text, l) };
}
// Dasselbe ohne KI, nur auf dem Gerät: Es findet, was in der Auswahl steht oder schon einmal eingetragen wurde
function deuteHier(text, t) {
  const sprache = Sprachen.ist(), da = new Date(t), beide = (n, x) => [...new Set([n, nenne(n)])].map(w => [w, x]), mittel_ = [...new Set(log().filter(e => e.kind === 'med').map(e => e.name))];
  const woerter = [...['k', 'g'].flatMap(side => [...D[side === 'k' ? 'koerper' : 'gefuehl'], ...eigene(side)].flatMap(name => beide(name, { kind: 'symptom', side, name }))), ...[...new Set([...D.aktiv, ...log().filter(e => e.kind === 'aktiv').map(e => e.name)])].flatMap(name => beide(name, { kind: 'aktiv', name })), ...mittel_.map(name => [name, { kind: 'med', name }])];
  const l = Tagebuch.finde(text, woerter, sprache).map(({ wann, ...x }) => ({ ...x, t: Gesagt.zeit(wann, da, sprache)?.toISOString() })), einmal = l.filter((x, i) => l.findIndex(y => y.kind === x.kind && y.name === x.name && y.t === x.t) === i);
  return { liste: einmal, stim: null, stimStelle: null, hier: true, behalten: !l.length || Tagebuch.erzaehlt(text, l) };
}
const deuten = async (text, t) => freiAn() ? deute(text, t) : deuteHier(text, t);
// Was im Text steht, kommt in den Entwurf b. Wurde der Text nur geändert, bleibt alles, was an den anderen Stellen schon eingestellt ist
function uebernimmText(b, text, mehr) {
  const alt = b.buch, extra = mehr.stim && (mehr.stimT || b.id), alle = [...mehr.liste, ...(extra ? [{ kind: 'stimmung', level: mehr.stim, t: mehr.stimT, stelle: mehr.stimStelle }] : [])];
  // Gilt für alles dieselbe andere Zeit, übernimmt sie ein leerer Entwurf
  if (!alt && !b.zeitFest && !(b.mehr && anzahl())) { const { t } = Gesagt.verteile(alle.length && !(mehr.stim && !extra) ? alle : [], b, mittelArt, true); if (t !== b.t) Object.assign(b, { t, zeitFest: true }); }
  const liste = Tagebuch.abgleich(alt?.text ?? '', text, alt ? b.liste || [] : [], alle.map(x => x.t?.slice(0, 16) === b.t.slice(0, 16) ? { ...x, t: undefined } : x), alt?.ungelesen);
  // Ein selbst angetipptes Gesicht hat Vorrang
  if (!b.stimFest) Object.assign(b, mehr.stim && !extra ? { stim: mehr.stim, stimStelle: mehr.stimStelle } : b.stimStelle ? { stim: null, stimStelle: null } : {});
  if (b.mehr) b.mehr = b.mehr.filter(x => !liste.some(y => y.kind === 'symptom' && y.name === x.name && y.side === x.side));
  Object.assign(b, { liste, stand: '', dran: null, buch: { text, hier: !!mehr.hier, hand: !!alt?.hand, behalten: b.id || alt?.hand ? alt.behalten : mehr.behalten, offen: false, auf: null, wort: null } });
}
// Derselbe Text nochmal braucht keine neue Anfrage, außer die KI ist inzwischen an
const schonGelesen = (b, text) => b.buch?.text === text && !b.buch.ungelesen && b.buch.hier !== freiAn() && Object.assign(b.buch, { offen: false });
// Sprechen im Eintragen-Blatt: halten und loslassen, oder antippen und nochmal antippen, wie beim Mikrofon neben dem Plus.
// b.wlauf gehört zum laufenden Vorgang. Ist es ein anderes, zählt das Ergebnis nicht mehr
function wortStopp() { const { ton } = B; Object.assign(B, { wlauf: null, ton: null, wstand: ['laeuft', 'oeffnet', 'hoert', 'schreibt'].includes(B.wstand) ? '' : B.wstand }); stoppe(ton); }
async function wortAuf() {
  const b = B; if (nimmtAuf() || b.wstand === 'laeuft') return;
  if (uebrig('erzaehlen') < 1) { b.wstand = 'grenze'; return zeigeWort(); }
  const lauf = b.wlauf = {}, gilt = () => B === b && b.wlauf === lauf; let seit = 0; b.wstand = 'oeffnet'; zeigeWort();
  const rec = await aufnahme(gilt, blob => { b.ton = null; if (Date.now() - seit > 600) return wortLies(b, blob, gilt); b.wstand = ''; zeigeWort(); toast(T`Das war zu kurz.`); });
  if (!gilt()) return stoppe(rec);
  b.wstand = rec ? 'hoert' : ''; if (rec) { b.ton = rec; seit = Date.now(); navigator.vibrate?.(12); } zeigeWort();
}
async function wortLies(b, blob, gilt) {
  b.wstand = 'schreibt'; zeigeWort(); let text = '', stand = 'stumm';
  try { text = await inText(blob); } catch (e) { stand = standNach(e, 'taub'); }
  if (!gilt()) return;
  if (!text) { b.wstand = stand; return zeigeWort(); }
  b.wort = (b.wort?.trim() ? b.wort.trim() + ' ' + text : text).slice(0, 1500); b.wstand = ''; zeigeWort(); return fuelle();
}
// Der Text aus dem Eintragen-Blatt: danach steht er dort markiert, darunter, was daraus wird
async function fuelle() {
  if (B.kind === 'frei') return werteAus();
  const b = B, text = b.wort.trim(); if (!text || b.wstand === 'laeuft') return;
  if (!freiAn() && !hier()) { B = { ...freiLeer(), text, t: b.t, davor: b }; return freiBlatt('#titel'); }
  if (!schonGelesen(b, text)) {
    const lauf = b.wlauf = {}; b.wstand = 'laeuft'; zeigeWort(); let mehr;
    try { mehr = await deuten(text, b.t); } catch (e) { mehr = { stand: standNach(e, 'fehler') }; }
    if (b.wlauf !== lauf) return; b.wlauf = null; b.wstand = mehr.stand || '';
    if (B !== b) return; // inzwischen geschlossen, der Text bleibt im Entwurf
    if (b.wstand) return zeigeWort();
    liesRaeder(); uebernimmText(b, text, mehr);
  }
  Object.assign(b, { wort: '', wstand: '' }); gezeigt = null; zeigeBlatt(true); $('#buchlab')?.focus({ preventScroll: true });
}
async function werteAus() {
  const b = B, text = b.text.trim(); if (!text || b.stand === 'laeuft') return;
  if (schonGelesen(b, text)) return freiBlatt('#buchlab');
  b.stand = 'laeuft'; zeigeFrei(); const gilt = () => B === b && b.stand === 'laeuft' && b.text.trim() === text;
  try { const mehr = await deuten(text, b.t); if (!gilt()) return; liesRaeder(); uebernimmText(b, text, mehr); b.hatte = !!b.stim; b.text = text; return freiBlatt('#buchlab'); } catch (e) { if (gilt()) b.stand = standNach(e, 'fehler'); }
  if (B === b) zeigeFrei();
}
// Zurück ins Feld. Die Funde bleiben gemerkt, bis der Text neu gelesen ist
function textAuf() {
  liesRaeder(); B.dran = null; Object.assign(B.buch, { offen: true, auf: null, wort: null });
  if (B.kind === 'frei') { B.text = B.buch.text; freiBlatt('#freitext'); } else { B.wort = B.buch.text; gezeigt = null; zeigeBlatt('[name=wort]'); }
  const f = $('#freitext') || $('#wort'); f?.setSelectionRange?.(f.value.length, f.value.length);
}
// Eine Stelle im Text angetippt: im Blatt klappt ihre Zeile auf oder ein Wort bekommt eine Art, sonst geht es zum Eintrag
function tippeMarke(m) {
  const { mk, w } = m.dataset; if (!B) return zumEintrag(mk.split(' '));
  if (w === undefined && mk === 's') return blatt.querySelector('.stimmen .on')?.focus();
  liesRaeder(); B.dran = null; const x = B.buch, i = mk?.split(' ').find(i => i !== 's');
  if (w === undefined) Object.assign(x, { wort: null, auf: x.auf === i ? null : i }); else Object.assign(x, { auf: null, wort: x.wort?.von === +w ? null : { von: +w, text: m.textContent } });
  zeigeFrei(); blatt.querySelector(w === undefined ? `[data-mk~="${i}"]` : x.wort ? '[data-als]' : '#buchlab')?.focus({ preventScroll: true });
  (x.wort ? blatt.querySelector('.wahlart') : blatt.querySelector('.po.auf_'))?.scrollIntoView({ block: 'nearest', behavior: ruhig() ? 'auto' : 'smooth' });
}
// Das angetippte Wort wird ein Eintrag. Eigenes kommt wie sonst in die Auswahl und wird dann auch ohne KI erkannt
function wortAls(art) {
  const { von, text } = B.buch.wort, gross = text[0].toUpperCase() + text.slice(1), stelle = [von, von + text.length], kennt = l => l.find(n => [n, nenne(n)].some(x => x.toLowerCase() === text.toLowerCase()));
  const x = { ...(art === 'essen' ? { kind: 'essen', teile: [gross] } : art === 'med' ? { kind: 'med', name: gross } : art === 'aktiv' ? { kind: 'aktiv', name: kennt(D.aktiv) || gross } : { kind: 'symptom', side: art, name: kennt([...D[art === 'k' ? 'koerper' : 'gefuehl'], ...eigene(art)]) || Sprachen.kanon(gross, art), level: 2 }), eigen: true, stelle };
  B.liste = Tagebuch.ordne([...(B.liste || []), x]); const i = String(B.liste.indexOf(x)); Object.assign(B.buch, { wort: null, auf: i }); zeigeFrei(); blatt.querySelector(`[data-mk~="${i}"]`)?.focus({ preventScroll: true });
}
// Aus den Zeilen werden Einträge, jeder mit seiner Zeit
const ausListe = (liste, jetzt) => liste.filter(freiDa).map(({ was, eigen, hand, war, ...x }) => {
  const t = x.t || jetzt;
  if (x.kind !== 'essen') return { ...x, ...(x.kind === 'stuhl' && { side: 'k' }), t };
  const teile = x.teile.length ? x.teile : trenne(was, 3) || [was.trim()];
  return { ...x, kind: 'essen', art: x.id ? x.art : artVon(teile, t, x.art), name: war === String(teile) ? x.name : teile.join(', '), teile, t }; // war: schon eingetragen und unverändert, dann bleibt auch der Wortlaut
});
const merkeAusText = l => merkeEigene((l || []).filter(x => x.eigen && x.kind === 'symptom').map(x => ({ ...x, quelle: x })));
const tagebuch = (t, note, marken) => ({ kind: 'notiz', t, note, marken });
// Speichert, was erzählt wurde: neu oder ein geändertes Tagebuch. Steht der Text noch im Feld, wandern die Stellen nur mit, neu gelesen wird dann nichts
function freiSpeichern() {
  const { id, t: jetzt, stim, stimT } = B, alt = new Map(log().map(e => [e.id, e])), text = bereit() ? B.buch.text : B.text.trim(), stimStelle = bereit() ? B.stimStelle : Tagebuch.wohin(B.buch?.text || '', text, B.stimStelle);
  if (id ? !text : !freiZahl() && !behaelt()) return;
  const roh = bereit() ? B.liste : Tagebuch.nurText(B.buch.text, text, B.liste, true), buch = id || behaelt();
  const mit = [...(stim ? [{ kind: 'stimmung', level: stim, t: stimT || jetzt, ...(stimStelle && { stelle: stimStelle }) }] : []), ...ausListe(roh, jetzt)];
  const basis = neueId(), ids = mit.map((x, i) => x.id || basis + String(i).padStart(2, '0')), { eintraege, marken } = Tagebuch.teile(mit, ids), l = eintraege.map(({ id: _, ...e }) => e);
  merkeAusText(roh);
  if (buch) { ids.push(id || basis + String(l.length).padStart(2, '0')); l.push({ ...(id && ohneId(alt.get(id))), ...tagebuch(jetzt, text, marken) }); }
  const weg = id ? (alt.get(id)?.marken || []).map(m => m.id).filter(x => alt.has(x) && !ids.includes(x)) : [], anders = l.map((e, i) => [ids[i], e]).filter(([x, e]) => JSON.stringify(e) !== JSON.stringify(ohneId(alt.get(x))));
  const tage = l.map(e => Z.tag(e.t)).sort(), n = l.length - (buch ? 1 : 0), warn = warnungen(anders.map(x => x[1]));
  S.wahl = null; B = null; warn.length ? warnBlatt(warn) : zu();
  anders.forEach(([x, e]) => { S.neu = anders.map(y => y[0]); db.setze('log/' + x, e); }); weg.forEach(x => db.loesche('log/' + x));
  if (id) { if (Z.tag(jetzt) !== heute()) springe(Z.tag(jetzt)); } else if (tage.at(-1) !== heute()) springe(tage.at(-1)); else if (S.tab === 'zeit') $('#strahl')?.scrollTo({ top: 1e9, behavior: 'smooth' });
  if (!warn.length || id) toast(id ? T`Gespeichert` : n > 1 ? T`${n} Einträge eingetragen` : T`Eingetragen`, T`Rückgängig`, () => { for (const x of new Set([...anders.map(y => y[0]), ...weg])) if (alt.has(x)) db.setze('log/' + x, ohneId(alt.get(x))); else db.loesche('log/' + x); });
}
const ohneId = e => { const { id, ...x } = e || {}; return x; };
// Ein Tagebuch ändern: der markierte Text mit seinen Einträgen, wie beim Erzählen
function bearbeiteBuch(e) {
  const da = new Map(log().map(x => [x.id, x]));
  B = { ...freiLeer(), id: e.id, text: e.note, t: e.t, liste: Tagebuch.ordne(e.marken.filter(m => da.has(m.id)).map(m => ({ ...da.get(m.id), ...(da.get(m.id).kind === 'essen' && { teile: [...essen(da.get(m.id))], war: String(essen(da.get(m.id))) }), stelle: [m.von, m.bis] }))), buch: { text: e.note, behalten: true, offen: false, auf: null, wort: null } };
  freiBlatt('#titel'); B.geaendert = false;
}
// Der Text gehört zum Tagebuch, die Einträge stehen für sich. Darum die Frage, was gehen soll
function buchWeg(alles) {
  const e = log().find(x => x.id === B?.id); if (!e) return; const da = log().filter(x => e.marken.some(m => m.id === x.id)), n = da.length;
  if (n && alles === undefined) return rueckfrage(T`Tagebuch löschen?`, T`Die Einträge daraus können bleiben.`, `<button type="button" class="btn" data-buchweg="">${T`Nur den Text`}</button><button type="button" class="btn2 warn" data-buchweg="1">${n === 1 ? T`Text und 1 Eintrag` : T`Text und ${n} Einträge`}</button><button type="button" class="btn2" data-behalten>${T`Abbrechen`}</button>`);
  const weg = [e, ...(alles ? da : [])]; B = null; nachfrage.close(); zu(); S.wahl = null; weg.forEach(x => db.loesche('log/' + x.id));
  toast(T`Gelöscht`, T`Rückgängig`, () => weg.forEach(x => db.setze('log/' + x.id, ohneId(x))));
}
// Nur ganze Minuten bis zu einem Tag, alles andere heißt: keine Angabe
const minutenAus = v => { const n = Math.round(+v); return n >= 1 && n <= 1440 ? n : null; };
const zeigeDauer = (wahl, min) => blatt.querySelectorAll(wahl).forEach(x => { const an = +(x.dataset.min || x.dataset.fmin.split(' ')[1]) === min; x.classList.toggle('on', an); x.setAttribute('aria-pressed', an); });
function freiEingabe(name, v) {
  const i = +name.replace(/\D+/, ''), x = B.liste?.[i];
  if (name === 'frei' && B.stand === 'schreibt') { B.text = v; return; }
  if (name === 'frei') { B.text = v; if (B.stand) { B.stand = ''; return zeigeFrei(); } }
  if (name.startsWith('fstark')) vonHand(x, 'level', +v);
  else if (name.startsWith('ftyp')) vonHand(x, 'typ', +v);
  else if (name.startsWith('fwas')) vonHand(x, 'was', v);
  else if (name.startsWith('fmin')) { vonHand(x, 'min', minutenAus(v)); zeigeDauer(`[data-fmin^="${i} "]`, x.min); }
  stelleFuss();
}
const zeigeStaerken = () => { const x = $('#ablage'); if (x) { x.innerHTML = ablage(); x.scrollTop = 1e4; x.classList.toggle('voll', x.scrollHeight > x.clientHeight + 2); } stelleFuss(); };
blatt.addEventListener('input', ev => {
  const { name, value: v } = ev.target; if (!B) return;
  if (ev.target.closest('.bristol')) stelleBristol(ev.target.closest('.bristol'), +v);
  if (ev.isTrusted && ohr?.feld === name) ohrZu(); // selbst tippen beendet das Diktat
  if (B.kind === 'frei' || B.liste && /^f(stark|typ|was|min)\d/.test(name)) return freiEingabe(name, v);
  if (name === 'sym') { const war = B.frei; B.side = v[0]; B.name = v.slice(1); B.frei = null; if (war) return zeigeBlatt('[name=sym]:checked'); }
  else if (name === 'level') B.level = +v;
  else if (/^level\d/.test(name)) { const x = gewaehlt()[+name.slice(5)]; (x.quelle || x).level = +v; }
  else if (name === 'typ') B.typ = +v;
  else if (name === 'art') { B.art = v; B.artFest = true; }
  else if (name.startsWith('frei-')) { B.frei[name[5]].name = v; if (!B.id) return zeigeStaerken(); }
  else if (name === 'alt') { const e = mittelVon(B.kind, 5)[v]; B.name = e.name; B.dose = e.dose || ''; B.neuMed = false; blatt.querySelectorAll('[name=mname],[name=mdose]').forEach(f => { f.value = ''; }); }
  else if (name === 'mname' || name === 'mdose') {
    if (!B.id && !B.neuMed) { B.neuMed = true; B.name = B.dose = ''; blatt.querySelectorAll('[name=alt]').forEach(r => { r.checked = false; }); }
    B[name === 'mname' ? 'name' : 'dose'] = v;
  } else if (name === 'name') { B.name = v; zerlege(); }
  else if (name === 'aname') B.name = v;
  else if (name === 'min') { B.min = minutenAus(v); B.minFest = !!B.min; zeigeDauer('[data-min]', B.min); }
  else if (name === 'note') B.note = v;
  else if (name === 'wort') { Object.assign(B, { wort: v, wstand: '', wlauf: null }); if (B.buch && !v.trim()) Object.assign(B, { buch: null, liste: null, ...(B.stimStelle && { stim: null, stimStelle: null }) }); return zeigeWort(); }
  stelleFuss();
});
// Eigenes im Profil ergänzen, in derselben Liste wie beim Eintragen. Gibt es das schon, kommt es nur zurück in die Auswahl
function nimmEigenes() {
  const s = kNeu, v = $('[name=eigenneu]')?.value.trim(); if (!s) return; kNeu = '';
  const l = D[s === 'k' ? 'koerper' : 'gefuehl'], n = v && ([...l, ...eigene(s)].find(x => x.toLowerCase() === v.toLowerCase()) || Sprachen.kanon(v, s));
  if (n) { if (!l.includes(n)) db.ergaenze('meta/eigene', { [n]: s }); if (meta('aus')[s + n]) db.ergaenze('meta/aus', { [s + n]: null }); }
  kontoBlatt('auswahl'); return n && s + n;
}
blatt.addEventListener('change', e => { if (e.target.name === 'eigenneu') nimmEigenes(); });
blatt.addEventListener('change', e => { if (e.target.name === 'teil' && !tauscht) nimmTeil(); });
let ruht = 0;
blatt.addEventListener('scroll', ev => { if (ev.target.classList?.contains('rad')) { clearTimeout(ruht); ruht = setTimeout(liesRaeder, 130); } }, true);
blatt.addEventListener('keydown', e => {
  if (['Enter', ' '].includes(e.key) && e.target.type === 'range') { e.preventDefault(); e.target.dispatchEvent(new Event('input', { bubbles: true })); return; } // die Mitte wählen, ohne zu ziehen
  const r = e.target.closest('.rad'), n = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5 }[e.key];
  if (r && n) { e.preventDefault(); r.scrollTo({ top: (stand(r) + n) * REIHE }); }
  if (e.key === 'Enter' && e.target.name === 'eigenneu') { e.preventDefault(); const s = kNeu, k = nimmEigenes(); (k && blatt.querySelector(`[data-aus="${CSS.escape(k)}"]`) || $(`[data-eigneu=${s}]`))?.focus(); }
  if (e.key === 'Enter' && e.target.name === 'wort' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (hatWort()) fuelle(); return; }
  if (e.key === 'Enter' && e.target.name === 'teil') { e.preventDefault(); nimmTeil(); $('[data-teilneu]')?.focus(); }
  else if (e.key === 'Enter' && B?.mehr && e.target.matches('input.feld')) { e.preventDefault(); (e.target.name === 'mname' && blatt.querySelector('[name=mdose]') || e.target)[e.target.name === 'mname' ? 'focus' : 'blur'](); }
  else if (e.key === 'Enter' && e.target.matches('input.feld') && !e.target.form) { e.preventDefault(); $('[data-ok]:not(:disabled)')?.click(); } });

/* ---------- Schwangerschaft ---------- */
const tage_ = n => n === 1 ? T`1 Tag` : T`${n} Tage`;
const wocheText = (l, t = heute()) => { const s = G.stand(l, t); return s ? T`${s.woche}. Woche` + ` (${s.voll})` : ''; };
const sReihe = (attr, titel, text) => `<button type="button" class="card rc" ${attr}><span><b>${titel}</b>${text}</span>${icon('re')}</button>`;
function terminKarten(l) {
  const h = heute(), n = Z.abstand(h, l), v = G.vorsorge(l, h);
  // Warnzeichen zuerst, damit sie ohne Scrollen zu sehen sind
  return `<button type="button" class="card rc" data-wissen="${G.ZEICHEN}"><span><b>${T`Warnzeichen`}</b>${T`Wann du sofort anrufen solltest`}</span>${icon('re')}</button>
  <button type="button" class="card infos vor" data-schwanger><span class="lab">${T`Errechneter Termin`}</span><b>${lang(Z.datum(l))}</b><span class="cap">${n > 0 ? T`noch ${tage_(n)}.` + ' ' : n ? '' : `${T`Das ist heute.`} `}${T`Die meisten Kinder kommen an einem anderen Tag.`}</span></button>
  ${v ? `<div class="card infos vor"><span class="lab">${T`Nächste Vorsorge`}</span><b>${T(v.name)}</b><span class="cap">${v.jetzt ? T`jetzt, bis ${lang(Z.datum(v.bis))}` : T`zwischen ${lang(Z.datum(v.von))} und ${lang(Z.datum(v.bis))}`}</span></div>` : ''}`;
}
// Einschalten oder Termin ändern. N.art ist, woraus gerechnet wird: der Termin selbst oder die letzte Periode
let N = null;
function schwangerAn() {
  const h = heute(), l = lauf(), letzte = !l && mitZyklus() && Z.starts(perioden()).filter(s => s <= h && Z.abstand(s, h) <= 280).at(-1) || null;
  N = { an: !!l, art: letzte ? 'periode' : 'termin', termin: l, periode: letzte, eigen: letzte, offen: !l && !letzte }; anBlatt();
}
const neuerTermin = () => N.art === 'termin' ? N.termin : N.periode && G.termin(N.periode, N.periode === N.eigen ? Z.laenge(perioden(), zeiten()) : 28, heute());
function anBlatt(fokus) {
  B = null; const h = heute(), wert = N[N.art], t = neuerTermin(), per = N.art === 'periode', L = per && N.periode === N.eigen ? Z.laenge(perioden(), zeiten()) : 28;
  if (N.offen) tagPicker(wert, per ? Z.plus(h, -280) : Z.plus(h, -14), per ? h : Z.plus(h, 280), x => { N[N.art] = x; N.offen = false; anBlatt('[data-sdat]'); });
  stufe = N.an ? schwangerBlatt : kontoBlatt;
  oeffne(N.an ? T`Termin ändern` : T`Ich bin schwanger`, '', `${N.an ? '' : `<p class="body">${mitZyklus() ? T`Dann zählt Symptide die Wochen und pausiert die Vorhersage deiner Periode.` : T`Dann zählt Symptide die Wochen.`}</p>`}
  <div class="seg">${[['termin', T`Termin`], ['periode', T`Letzte Periode`]].map(([k, x]) => `<button type="button" data-sart="${k}" aria-pressed="${N.art === k}"${N.art === k ? ' class="on"' : ''}>${x}</button>`).join('')}</div>
  ${N.offen ? `<section class="card picker"><div class="lab">${per ? T`Erster Tag der letzten Periode` : T`Errechneter Termin, zum Beispiel aus dem Mutterpass`}</div><div id="picker" class="gr">${picker()}</div></section>`
    : `<button type="button" class="card rc" data-sdat><span><b>${lang(Z.datum(wert))}</b>${per ? (N.periode === N.eigen ? T`Erster Tag, aus deinen Einträgen` : T`Erster Tag`) : T`Errechneter Termin`}</span><span class="ac">${T`Ändern`}</span></button>`}
  ${t && !N.offen ? `<div class="card infos" role="status"><span class="lab">${per ? T`Errechneter Termin` : T`Heute`}</span><b>${per ? lang(Z.datum(t)) : wocheText(t)}</b><span class="cap">${per ? `${T`Heute ist die ${wocheText(t)}.`} ${L !== 28 ? T`Gerechnet mit deinem Zyklus von ${L} Tagen.` + ' ' : ''}${T`Steht im Mutterpass ein anderer Termin, nimm den.`}` : T`Der Termin aus dem Mutterpass gilt. Du kannst ihn jederzeit ändern.`}</span></div>` : ''}
  ${N.an ? '' : `<p class="cap">${T`KI-Empfehlungen sind in dieser Zeit aus, und Woche und Termin gehen nie an die KI. Du kannst den Modus jederzeit beenden.`}</p>`}${N.an || mitZyklus() ? '' : fruehere()}`,
  `<button type="button" class="btn" data-san${t && !N.offen ? '' : ' disabled'}>${N.an ? T`Speichern` : T`Einschalten`}</button>${profil ? '' : `<button type="button" class="btn2" data-zu>${T`Abbrechen`}</button>`}`);
  if (fokus) blatt.querySelector(fokus)?.focus();
}
// Dieselbe Auswahl auf der Seite und in der Rückfrage am Schalter. Sie fragt nicht nach Gründen, denn das Ende kann auch ein Verlust sein
const endeWahl = () => `<div class="liste">${sReihe('data-sende="da"', T`Das Baby ist da`, T`Die Vorhersage wartet auf deine nächste Periode`)}${sReihe('data-sende="ende"', T`Die Schwangerschaft ist zu Ende`, T`Ohne Angabe von Gründen`)}${sReihe('data-sende="keine"', T`War doch keine`, T`Alles ist wieder wie vorher`)}</div>`;
const endeFrage = () => rueckfrage(T`Modus beenden`, T`Deine Einträge bleiben in jedem Fall erhalten.`, `${endeWahl()}<button type="button" class="btn2" data-behalten>${T`Abbrechen`}</button>`);
function schwangerBlatt() {
  B = null; const l = lauf(); if (!l) return schwangerAn();
  stufe = vomHimmel();
  oeffne(T`Schwangerschaft`, '', `<div class="card infos"><span class="lab">${T`Errechneter Termin`}</span><b>${lang(Z.datum(l))}</b><span class="cap">${wocheText(l) || T`Der Termin ist vorbei. Wenn du magst, beende den Modus hier.`}</span></div><button type="button" class="btn2 ac" data-saendern>${T`Termin ändern`}</button>
  <div class="liste">${wReihe(G.ZEICHEN)}${wReihe(G.THEMA)}</div>
  <div class="gr"><div class="lab">${T`Modus beenden`}</div>${endeWahl()}</div>
  <p class="cap">${T`Deine Einträge bleiben in jedem Fall erhalten.`}</p>`);
}
// ende fehlt bei "War doch keine", dann bleibt nichts zurück. Empfehlungen müssen danach neu eingeschaltet werden
function beende(ende) {
  const t = lauf(), b = G.beginn(t), ki = !!meta('ki').tipps;
  db.ergaenze('meta/schwanger', { lauf: null, ...(ende && { vorbei: { [b]: { ende } } }) });
  if (ende && ki) db.ergaenze('meta/ki', { tipps: false });
  toast(T`Der Modus ist aus`, T`Rückgängig`, () => { zu(); db.ergaenze('meta/schwanger', { lauf: { termin: t }, ...(ende && { vorbei: { [b]: null } }) }); if (ende && ki) db.ergaenze('meta/ki', { tipps: true }); });
  return b;
}
// Ohne b: Tag der Geburt, beendet den Modus. Mit b: Datum einer beendeten Schwangerschaft nachtragen
function endeTag(b, zurueck = schwangerBlatt) {
  B = null; tagPicker(b ? meta('schwanger').vorbei[b].ende : heute(), b || G.beginn(lauf()), heute());
  stufe = b ? () => endeBlatt(b) : zurueck;
  oeffne(b ? T`Datum festhalten` : T`Das Baby ist da`, '', `<p class="body">${b ? T`Wann war die Schwangerschaft zu Ende? Ungefähr reicht.` : T`Wann war die Geburt? Danach wartet die Vorhersage auf deine nächste Periode. Der Wochenfluss zählt nicht dazu.`}</p><section class="card picker"><div id="picker" class="gr">${picker()}</div></section>`, `<button type="button" class="btn" data-stag="${b || ''}">${b ? T`Speichern` : T`Modus beenden`}</button>`);
}
function endeBlatt(b) {
  B = null; const x = meta('schwanger').vorbei?.[b]; if (!x) return zu();
  stufe = kontoBlatt;
  oeffne(T`Der Modus ist aus`, '', `<p class="body">${T`Du musst hier nichts erklären. Woche und Termin sind weg, deine Einträge sind noch da.`}</p>
  <div class="liste">${sReihe(`data-sdatum="${b}"`, T`Datum festhalten`, x.ende === heute() ? T`Freiwillig` : lang(Z.datum(x.ende)))}${sReihe(`data-saus="${b}"`, x.aus ? T`Im Kalender wieder zeigen` : T`Im Kalender ausblenden`, x.aus ? T`Ist gerade ausgeblendet` : T`Die Tage bekommen dann keine Farbe`)}</div>
  <div class="gr"><div class="lab">${T`Wenn du jemanden brauchst`}</div><div class="liste"><a class="card rc" href="https://gesund.bund.de/wege-im-gesundheitswesen/schwangerschaft-und-geburt/schwangerschaft/fehlgeburt" target="_blank" rel="noopener noreferrer"><span><b>${T`Hebamme`}</b>${T`Steht dir auch nach einer Fehlgeburt zu`}</span>${icon('re')}</a><a class="card rc" href="https://www.familienplanung.de/beratung/beratungsstelle-finden/" target="_blank" rel="noopener noreferrer"><span><b>${T`Beratungsstelle in der Nähe`}</b>${T`Suche auf familienplanung.de`}</span>${icon('re')}</a><a class="card rc" href="tel:08001110111"><span><b>${T`Telefonseelsorge 0800 1110111`}</b>${T`Kostenlos, rund um die Uhr`}</span>${icon('re')}</a></div></div>
  <p class="cap">${Z.abstand(b, x.ende) >= 84 ? `${T`Nach einer Fehlgeburt ab der 13. Woche gibt es Mutterschutz. Deine Praxis stellt die Bescheinigung aus.`} ` : ''}${T`Eine Blutung in den nächsten Wochen ist noch keine Periode, trag sie nicht als solche ein.`}</p>`, `<button type="button" class="btn" data-zu>${T`Fertig`}</button>`);
}
// Frühere Schwangerschaften, einzeln und vollständig löschbar. Ohne Zyklus stehen sie unter "Ich bin schwanger"
const frueherNeu = () => mitZyklus() ? zyklusBlatt() : anBlatt();
const fruehere = () => { const l = zeiten().filter(x => x.ende); return l.length ? `<div class="gr"><div class="lab">${T`Zählt nicht als Zyklus`}</div><div class="liste">${l.reverse().map(x => `<div class="card rc"><span><b>${vonBis(x.beginn, x.ende)}</b>${x.aus ? T`Im Kalender ausgeblendet` : T`Schwangerschaft`}</span><span class="rechts"><button type="button" class="link" data-saus="${x.beginn}">${x.aus ? T`Zeigen` : T`Ausblenden`}</button><button type="button" class="link" data-sweg="${x.beginn}">${T`Löschen`}</button></span></div>`).join('')}</div></div>` : ''; };
// Warnhinweis gleich nach dem Eintragen, Eiliges zuerst. Wer einen Eintrag nur ergänzt, bekommt ihn nicht noch einmal
const warnungen = (l, vorher) => [...new Set(l.filter(e => imLauf(Z.tag(e.t))).map(G.warnung).filter(w => w && w !== (vorher && G.warnung(vorher))))].sort((a, b) => (b.sofort || 0) - (a.sofort || 0));
let warnBis = 0; // ein zweites, schnelles Tippen auf Eintragen darf den Hinweis nicht gleich schließen
function warnBlatt(l) {
  B = null; warnBis = performance.now() + 900; ohrZu(); const eilig = l[0].sofort, dazu = [...new Set(l.flatMap(w => w.dazu || []))];
  oeffne(eilig ? T`Ruf bitte jetzt an` : T`Ruf bitte heute noch an`, '', `${l.map(w => `<p class="body">${E(T(w.text))}</p>`).join('')}
  ${dazu.length ? `<div class="card infos rat"><h3 class="lab">${eilig ? T`Besonders eilig, wenn dazukommt` : T`Sofort anrufen, wenn dazukommt`}</h3><ul class="hilft">${dazu.map(x => `<li>${E(T(x))}</li>`).join('')}</ul></div>` : ''}
  <div class="liste">${HILFE.slice(0, 2).map(hilfeReihe).join('')}${wReihe(G.ZEICHEN)}</div><p class="cap">${T`Dein Eintrag ist gespeichert. Der Hinweis ersetzt keine ärztliche Einschätzung.`}</p>`, `<button type="button" class="btn2" data-zu>${T`Verstanden`}</button>`);
  $('.binnen').scrollTop = 0; $('#titel').focus({ preventScroll: true });
}

// Was läuft mit? Je Art ein Streifen mit den Farben der letzten vier Wochen
function himmelBlatt(vorn = '') {
  B = null; const jetzt = himmelArt(), z = mitZyklus() || lauf(), tage = Array.from({ length: 28 }, (_, i) => Z.plus(heute(), i - 27));
  const streif = k => `<span class="streif" aria-hidden="true" data-stil="background:linear-gradient(90deg,${tage.map(t => { const f = grund(t, phase(t), k); return Himmel.mische(f[0], f[1], .42); }).join()})"></span>`;
  oeffne(T`Was läuft mit?`, '', `${z ? sReihe('data-zyklus', lauf() ? T`Deine Schwangerschaft` : T`Perioden und Vorhersage`, '') : ''}<fieldset class="hliste"><legend class="cap">${T`Danach färbt sich der Himmel, auch in der Drift.`}</legend>${Himmel.ARTEN.filter(([k]) => k !== 'zyklus' || z).map(([k, n]) => `<label class="card hz"><input type="radio" name="himmel" value="${k}"${k === jetzt ? ' checked' : ''}><span class="name">${k === 'zyklus' && lauf() ? T`Schwangerschaft` : T(n)}</span>${streif(k)}</label>`).join('')}</fieldset>`, '', vorn);
}
blatt.addEventListener('change', ev => {
  if (ev.target.name !== 'himmel') return; db.ergaenze('meta/start', { himmel: ev.target.value }); himmelJetzt = '';
  if (S.tab === 'zeit' && $('#strahl')) kopfzeile(sicht || heute()); else himmel();
});
// Aus „Was läuft mit?“ in den Einstellungen führt der Pfeil dorthin zurück
const vomHimmel = () => kSeite === 'himmel' && profil ? () => kontoBlatt('himmel') : kontoBlatt;
function zyklusBlatt() {
  if (lauf()) return schwangerBlatt();
  B = null; neuerPicker();
  const p = perioden(), an = mitZyklus();
  stufe = vomHimmel();
  oeffne(T`Dein Zyklus`, '', an ? `${naechste()}<section class="card picker"><div class="lab">${T`Periode eintragen oder berichtigen`}</div><div id="picker" class="gr">${picker()}</div><button type="button" class="btn" data-psave data-pok disabled>${T`Speichern`}</button></section>
  ${Z.starts(p).length ? `<div class="gr"><div class="lab">${T`Eingetragen`}</div><div class="liste">${Z.starts(p).reverse().slice(0, 12).map(s => `<div class="card rc"><b>${p[s].ende && p[s].ende !== s ? vonBis(s, p[s].ende) : lang(Z.datum(s))}</b><button type="button" class="link" data-pweg="${s}" aria-label="${T`Periode vom ${lang(Z.datum(s))} löschen`}">${T`Löschen`}</button></div>`).join('')}</div></div>` : ''}
  ${fruehere()}<p class="cap">${T`Gerechnet mit ${Z.laenge(p, zeiten())} Tagen Zyklus und ${Z.blutung(p)} Tagen Periode, aus deinen Einträgen oder üblichen Werten.`} ${T`Die Phasen sind geschätzt und taugen nicht zur Verhütung.`}</p>
  ${profil ? '' : sReihe('data-schwanger', T`Ich bin schwanger`, T`Wochen zählen, Vorhersage pausieren`)}
  <button type="button" class="btn2" data-zyklus-an="0">${T`Zyklus wieder herausnehmen`}</button>` : `${['zyklus', undefined, null].includes(meta('start').himmel) ? `<p class="body">${T`Der Himmel färbt sich dann nach deiner Phase.`}</p>` : ''}${farben()}`, an ? '' : `<button type="button" class="btn" data-zyklus-an="1">${T`Zyklus dazunehmen`}</button>`);
}
/* ---------- Rückblick ---------- */
// Ausgezählt wird auf dem Gerät. Zur KI gehen nur die Zeilen in r.zeilen und r.ausblick, und nur, wenn die Person es eingeschaltet hat
let R = null; // { art, stand, tipps } solange das Blatt offen ist
const tippSpeicher = new Map(); // fertige Empfehlungen je Zeilenstand, damit nicht jedes Öffnen neu fragt
const punkte = l => `<ul class="punkte">${l.map(x => `<li>${E(x).replace(/^([^:]+):/, '<b>$1</b>')}</li>`).join('')}</ul>`;
const rueckDaten = () => Rueckblick(log(), mitZyklus() ? perioden() : {}, heute(), R.art, stimmen());
const mehrDavon = (n, innen) => n > 0 ? `<details><summary>${T`${n} weitere`}</summary>${innen}</details>` : '';
// Unter jeder Karte mit Empfehlungen steht, wer sie geschrieben hat, auch bei den aufgehobenen von letzter Woche
const tippKarte = (l, z) => `<div class="card tipps">${l.map(x => `<p>${E(x.text)}<span class="cap">${T`Weil: ${E(z[x.zu])}`}</span></p>`).join('')}</div><p class="cap vonki">${T`Von einer KI geschrieben. Das ersetzt keinen ärztlichen Rat.`}</p>`;
function rueckTipps(z) {
  if (db.lokal()) return ''; // nichts verlässt das Gerät
  if (lauf()) return `<h3 class="h3">${T`Empfehlungen sind aus`}</h3><p class="cap">${T`Die KI weiß nichts von deiner Schwangerschaft, und ihre Tipps sind nicht dafür geprüft. Frag deine Hebamme oder deine Praxis.`}</p>`;
  const was = `<details id="gesendet"><summary>${T`Was gesendet wird`}</summary>${punkte(z)}</details>`;
  if (!meta('ki').tipps) return `<details class="card kian"><summary>${T`Empfehlungen von einer KI`}</summary><div class="gr"><p class="cap">${T`Eine KI von Mistral, einer Firma aus Frankreich, schreibt sie. Dafür gehen nur die ausgezählten Zeilen dorthin, ohne deinen Namen. Mistral kann sie bis zu 30 Tage aufbewahren, um Missbrauch zu erkennen. Notizen, Mahlzeiten, Krankheiten, Medikamente, Supplements, Aktivitäten und Sex nicht. Du kannst es jederzeit wieder ausschalten.`}</p>${was}<button type="button" class="btn" data-tipps="1">${T`Einschalten`}</button></div></details>`;
  const aus = `<button type="button" class="c" data-tipps="0">${T`Ausschalten`}</button>`;
  // Wer nur wenige hat, bekommt sie nicht schon beim Öffnen, sondern auf Wunsch, und kann die letzten hier nachlesen
  if (basis() && !R.stand && !R.tipps) {
    const alt = db.tipps(Sprachen.ist()), n = uebrig('tipps');
    return `<h3 class="h3">${T`Empfehlungen`}</h3>${alt ? `<p class="cap">${T`Vom ${lang(new Date(alt.t))}.`}</p>${tippKarte(alt.tipps, alt.zeilen)}` : ''}<p class="cap">${n < 1 ? ausSatz('tipps') : n === 1 ? T`Diese Woche hast du noch einmal Empfehlungen.` : T`Diese Woche hast du noch ${n}-mal Empfehlungen.`}</p><div class="reihe">${n < 1 ? `<button type="button" class="c" data-konto="premium">${T`Premium ansehen`}</button>` : `<button type="button" class="c" data-tippneu>${T`Empfehlungen holen`}</button>`}${aus}</div>${was}`;
  }
  const innen = R.stand === 'laeuft' ? `<p class="cap">${T`Schreibe Empfehlungen …`}</p>`
    : R.stand === 'genug' ? `<p class="cap">${genugSatz()}</p>`
    : R.stand === 'fehler' ? `<p class="cap">${T`Das klappt gerade nicht. Der Rückblick oben gilt trotzdem.`}</p>`
    : R.tipps?.length ? tippKarte(R.tipps, z) : `<p class="cap">${T`Dazu ist gerade keine passende Empfehlung entstanden.`}</p>`;
  return `<h3 class="h3">${T`Empfehlungen`}</h3>${innen}${R.stand === 'laeuft' ? '' : `<div class="reihe">${uebrig('tipps') < 1 ? '' : `<button type="button" class="c" data-tippneu>${R.stand ? T`Nochmal versuchen` : T`Neue Empfehlungen`}</button>`}${aus}</div>`}${was}`;
}
// Nur dieser Teil wird neu gezeichnet, damit oben nichts springt und Aufgeklapptes offen bleibt
function zeigeTipps() {
  const p = $('#tipps'); if (!p || !R?.z) return;
  const auf = $('#gesendet')?.open, fokus = p.contains(document.activeElement);
  p.innerHTML = R.z.length ? rueckTipps(R.z) : '';
  if (auf) $('#gesendet').open = true;
  if (fokus) (p.querySelector('[data-tippneu]') || p.querySelector('summary'))?.focus({ preventScroll: true });
  $('#rstatus').textContent = R.stand === 'laeuft' ? T`Schreibe Empfehlungen …` : R.stand === 'fehler' ? T`Das klappt gerade nicht. Der Rückblick oben gilt trotzdem.` : R.tipps?.length ? T`Empfehlungen sind da.` : '';
}
// Zusammenhänge zwischen allen Einträgen. Sie bleiben auf dem Gerät und stehen darum nie in z, das an die KI gehen kann
// Das Rechnen dauert am Handy spürbar, darum steht das Blatt zuerst da, und gerechnet wird nur bei neuem Stand
let musterStand = [], musterListe = [];
const musterKey = () => [db.stand(), db.ich().id, heute(), Sprachen.ist()], gleich = (a, b, ab = 0) => a.length === b.length && a.every((x, i) => i < ab || x === b[i]);
function musterTeil(wenig) {
  // Nach einem Abgleich bleibt die alte Liste stehen, bis die neue da ist. Bei anderer Person, Tag oder Sprache nicht
  const da = gleich(musterStand, musterKey(), 1), l = da ? musterListe : [];
  if (wenig && !l.length) return '';
  const proz = ([a, n]) => (100 * a / n).toFixed(1) + '%', balken = (wort, x, uhr, kl = '') => `<span>${wort}</span><i class="anteil${kl}" data-stil="--a:${proz(x)}"></i><span class="num">${uhr ? T`${x[0]} von ${x[1]} Mal` : T`${x[0]} von ${x[1]} Tagen`}</span>`;
  let warnung = true; // nur beim ersten Medikament
  const eins = x => { const w = x.med && warnung; if (w) warnung = false; return `<li class="card"><b>${E(x.was)}</b><span class="wann">${E(x.wann)}</span><span class="vh">${E(x.zahl)}</span><div class="paar" aria-hidden="true">${balken(x.uhr ? T`davon` : T`dann`, x.mit, x.uhr)}${balken(x.uhr ? T`anderes` : T`sonst`, x.ohne, x.uhr, ' ohne')}</div>${w ? `<span class="achtung">${T`Setz Medikamente deswegen nicht ab, frag in deiner Praxis.`}</span>` : ''}</li>`; }, liste = l => `<ul class="muster">${l.map(eins).join('')}</ul>`;
  const ab = Muster.seit(log(), heute(), zeiten());
  return `<div><h3 class="h3">${T`Fällt oft zusammen`}</h3><p class="cap">${ab ? T`Seit dem ${lang(Z.datum(ab))}.` : T`Letzte 6 Monate.`} ${T`Muss nicht die Ursache sein.`}</p></div>${!da ? `<p class="cap">${T`Suche Zusammenhänge …`}</p>` : l.length ? liste(l.slice(0, 3)) + mehrDavon(l.length - 3, liste(l.slice(3))) : `<p class="cap">${T`Noch kommt nichts oft genug zusammen vor.`}</p>`}`;
}
function sucheMuster() {
  if (gleich(musterStand, musterKey())) return;
  setTimeout(() => {
    const k = musterKey(), p = $('#muster'); if (!p) return;
    if (!gleich(musterStand, k)) { musterListe = Muster(log(), heute(), { perioden: mitZyklus() ? perioden() : {}, zeiten: zeiten(), teile: essen, stimmen: stimmen() }); musterStand = k; }
    p.innerHTML = musterTeil('wenig' in p.dataset); stile(p);
  }, 50);
}
// Kopf: die Tage als eine Welle wie im Kalender, darunter die Linie des Zyklus. In der Woche schwimmen die Gesichter darauf
const RH = 76; // Höhe der großen Welle, wie .rwelle .folge in app.css
const zyklusLinie = tage => mitZyklus() || lauf() ? `<div class="zlinie">${tage.map(x => `<i class="${phase(x.tag)?.art || ''}"></i>`).join('')}</div>` : '';
function rueckWelle(b, woche) {
  const hoch = b.tage.map(x => x.da ? D.aufruhr(x.l) : null), welle = Wellen.folge(hoch, b.tage.map(x => launeFarbe(x.laune)), { vor: hoch[0], nach: hoch.at(-1), id: 'rw', h: RH });
  if (!woche) { const arten = new Set(b.tage.map(x => phase(x.tag)?.art)); return `<div class="rwelle" aria-hidden="true">${welle}${zyklusLinie(b.tage)}</div>${legende(mitZyklus() || lauf() ? arten : null)}`; }
  const wt = fmt({ weekday: 'short' }), h = heute();
  return `<div class="rwelle">${welle}${zyklusLinie(b.tage)}<div class="rtage">${b.tage.map((x, i) => `<button type="button" data-tagwahl="${x.tag}"${x.tag === h ? ' class="heute"' : ''} aria-label="${lang(Z.datum(x.tag))}, ${x.laune ? T`Stimmung ${stimmen()[x.laune - 1]}` : x.da ? T`ohne Stimmung` : T`keine Einträge`}">${x.laune ? `<span data-stil="top:${Wellen.hub(hoch[i], RH)}px">${gesicht(x.laune)}</span>` : ''}${wt(Z.datum(x.tag)).replace('.', '')}<b>${+x.tag.slice(8)}</b></button>`).join('')}</div></div>`;
}
// Jedes Symptom ist eine eigene kleine Welle unter denselben Tagen: hoch heißt stark, flach heißt an dem Tag nicht da
function rueckSymptome(b) {
  const tageWort = n => n === 1 ? T`1 Tag` : T`${n} Tage`;
  const eins = (x, i) => { const w = x.tage.map(n => n === null ? null : n / 3), anders = x.davor !== null && Math.abs(x.zahl - x.davor) >= 2, neben = [x.stark ? T`${x.stark} stark` : '', anders ? T`Woche davor ${x.davor}` : ''].filter(Boolean).join(' · ');
    return `<li><span class="wer"><b>${E(nenne(x.name))}</b>${neben ? `<span class="cap">${neben}</span>` : ''}</span><span class="num">${tageWort(x.zahl)}</span>${Wellen.folge(w, w.map(() => launeFarbe(0)), { vor: w[0], nach: w.at(-1), id: 'rs' + i, h: 24 })}</li>`; }, liste = (l, ab) => `<ul class="rwellen">${l.map((x, i) => eins(x, ab + i)).join('')}</ul>`;
  const chips = [...b.med.map(x => `${icon(mittelArt(x.name))}<i>${E(x.name)}</i><small>${tageWort(x.zahl)}</small>`), ...(b.stuhl >= 3 ? [T`Verdauung ${b.stuhl}-mal, meist Typ ${Sprachen.zahl(b.typ)}`] : [])];
  return `${b.symptome.length ? `<div class="gr"><h3 class="h3">${T`Symptome und Gefühle`}</h3>${liste(b.symptome.slice(0, 4), 0)}${mehrDavon(b.symptome.length - 4, liste(b.symptome.slice(4), 4))}</div>` : ''}${chips.length ? `<div class="ktchips">${chips.map(x => `<span>${x}</span>`).join('')}</div>` : ''}`;
}
function rueckBlatt(art = R?.art || 'woche') {
  B = null; const v = vorschau()?.lage !== 'alt' && vorschau(); if (!v) art = 'woche'; // den Zyklus gibt es nur zur Wahl, wenn er an ist und die letzte Periode nicht zu lange her
  if (R?.art !== art) R = { art, stand: '', tipps: null };
  const r = rueckDaten(), b = r.bild, z = R.z = [...r.zeilen, ...r.ausblick], woche = art === 'woche', fehlt = 3 - r.aktiv;
  const wahl = v ? `<div class="seg" role="group" aria-label="${T`Zeitraum`}">${[['woche', T`7 Tage`], ['zyklus', T`Dieser Zyklus`]].map(([k, t]) => `<button type="button" data-rueck="${k}" aria-pressed="${art === k}"${art === k ? ' class="on"' : ''}>${t}</button>`).join('')}</div>` : '';
  const satz = r.wenig ? fehlt === 1 ? T`Noch ein Tag mit Einträgen bis zum Rückblick` : T`Noch ${fehlt} Tage mit Einträgen bis zum Rückblick` : b.stimmung ? T`Stimmung im Schnitt ${stimmen()[b.stimmung - 1]}` : b.symptome.length ? T`Am häufigsten: ${E(nenne(b.symptome[0].name))}` : T`Keine Symptome eingetragen`;
  const trend = r.wenig || b.trend === null ? '' : (b.trend && b.davor !== b.stimmung ? T`In der Woche davor im Schnitt ${stimmen()[b.davor - 1]}.` : T`Ähnlich wie in der Woche davor.`) + ' ';
  const kopf = `<div class="gr rkopf"><div><p class="rsatz">${satz}</p>${r.wenig ? '' : `<p class="cap">${trend}${T`Einträge an ${r.aktiv} von ${r.n} Tagen.`}</p>`}</div>${r.wenig ? '' : rueckWelle(b, woche) + `<p class="cap">${T`Je höher die Welle, desto heftiger der Tag.`}</p>`}</div>`;
  // Hilfe steht gleich unter dem Kopf, nicht erst nach allen Zahlen. Der Hinweis zur Stimmung ist immer der letzte
  const rat = r.hinweise.map((x, i) => `<div class="card infos rat">${E(x)}</div>${b.tief && i === r.hinweise.length - 1 ? HILFE.filter(h => h[0].startsWith('0800')).map(hilfeReihe).join('') : ''}`).join('');
  const vor = woche ? '' : `<div class="gr"><h3 class="h3">${T`Oft in der Woche vor der Periode`}</h3>${b.vor.length ? `<ul class="rliste">${b.vor.map(x => `<li><span class="wer"><b>${E(nenne(x.name))}</b></span><span class="tropfen" aria-hidden="true">${x.da.map(d => `<i${d ? ' class="on"' : ''}>${icon('tropfen')}</i>`).join('')}</span><span class="num">${T`${x.zahl} von ${r.zyklen}`}<span class="vh"> ${T`Zyklen`}</span></span></li>`).join('')}</ul><p class="cap">${T`Ein Tropfen je Zyklus.`}</p>` : `<p class="cap">${r.zyklen < 2 ? T`Dafür fehlen noch Einträge. Es braucht die Woche vor der Periode aus mindestens zwei Zyklen.` : T`In der Woche vor der Periode wiederholt sich bisher nichts.`}</p>`}</div>`;
  const pos = $('.binnen')?.scrollTop || 0;
  // Eine ganze Seite unter demselben Himmel wie der Kalender, kein Blatt darüber
  oeffne(T`Rückblick`, '', `<div class="rueck">${wahl}${kopf}${rat}${r.wenig ? '' : rueckSymptome(b)}${vor}<div id="muster" class="gr"${r.wenig ? ' data-wenig' : ''}>${musterTeil(r.wenig)}</div><div id="tipps" class="gr"></div><div class="gr"><button type="button" class="c" data-termin="w4">${T`Für den Termin`}</button><p class="cap">${T`Eine Seite zum Drucken oder Teilen, nur mit dem, was du eingetragen hast.`}</p></div><p class="cap">${T`Gezählt aus deinen Einträgen, ersetzt keinen ärztlichen Rat. Zusammenhänge bleiben auf diesem Gerät und gehen nicht an die KI.`}</p><p class="vh" id="rstatus" role="status"></p></div>`, '', `<button type="button" class="rund" data-zu aria-label="${T`Zurück`}">${icon('li')}</button>`);
  blatt.classList.add('ganz');
  $('.binnen').scrollTop = pos;
  zeigeTipps(); sucheMuster();
  if (z.length && !lauf() && !db.lokal() && !basis() && meta('ki').tipps && !R.stand && !R.tipps) holeTipps(z);
}
// Der Rückblick zum Mitnehmen: Zeitraum wählen, ansehen, drucken. Gezählt wird in termin.js, hier steht kein eigener Satz
let terminSpanne = 'w4';
const terminDatum = fmt({ day: 'numeric', month: 'long', year: 'numeric' }); // auf dem Papier immer mit Jahr
const terminSeite = () => Termin.seite(Termin.zaehle(log(), mitZyklus() ? perioden() : {}, heute(), terminSpanne, n => mittelArt(n) === 'supp'), t => terminDatum(Z.datum(t)));
function terminBlatt(spanne) {
  terminSpanne = Object.hasOwn(Termin.SPANNEN, spanne) ? spanne : 'w4'; B = null;
  const wahl = `<div class="seg" role="group" aria-label="${T`Zeitraum`}">${[['w4', T`4 Wochen`], ['m3', T`3 Monate`]].map(([k, t]) => `<button type="button" data-termin="${k}" aria-pressed="${terminSpanne === k}"${terminSpanne === k ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`;
  oeffne(T`Für den Termin`, '', `<div class="rueck">${wahl}<div class="card tblatt">${terminSeite()}</div><button type="button" class="btn" data-drucken>${T`Drucken oder als PDF sichern`}</button></div>`, '', `<button type="button" class="rund" data-rueck aria-label="${T`Zurück`}">${icon('li')}</button>`);
  blatt.classList.add('ganz');
}
// Gedruckt wird eine Kopie genau der Seite, die die Vorschau zeigt, schwarz auf weiß (app.css). Nur solange sie da ist,
// blendet die Klasse druckt den Rest aus: ein Druck aus dem Menü des Browsers zeigt sonst weiter die Seite, wie sie ist
function druckeTermin() {
  $('#druck')?.remove();
  const d = document.createElement('div'); d.id = 'druck'; d.innerHTML = $('.tblatt')?.innerHTML || terminSeite(); document.body.append(d);
  const weg = () => { d.remove(); document.documentElement.classList.remove('druckt'); };
  document.documentElement.classList.add('druckt');
  addEventListener('afterprint', weg, { once: true });
  try { window.print(); } catch { weg(); }
}
async function holeTipps(z, neu) {
  const r = R, k = Sprachen.ist() + z.join('\n'), da = () => R === r && blatt.open && !B && !!$('#tipps');
  r.z = z;
  if (neu) tippSpeicher.delete(k);
  if (tippSpeicher.has(k)) { r.tipps = tippSpeicher.get(k); return zeigeTipps(); }
  r.stand = 'laeuft'; r.tipps = null; zeigeTipps();
  try { if (db.offen()) await db.sync(); r.tipps = (await db.empfiehl(z, Sprachen.ist())).tipps; r.stand = ''; tippSpeicher.set(k, r.tipps); if (ki() && r.tipps.length) db.merkeTipps({ t: Date.now(), sprache: Sprachen.ist(), zeilen: z, tipps: r.tipps }); } catch (e) { r.stand = { grenze: '', genug: 'genug' }[e.message] ?? 'fehler'; }
  if (da()) zeigeTipps();
}
// Vorn stehen nur die Schalter, Seltenes und Folgenreiches liegt auf zwei Unterseiten: 'zugang' und 'daten'
let kSeite = '', kNeu = '', V = null, M = null; // V: die Vorlage, die gerade entsteht oder geändert wird. M: die Erinnerung, die gerade entsteht oder geändert wird
// Trägt deploy/stand.sh beim Deploy ein, auf main leer
const VERSION = $('meta[name=version]')?.content || '';
const ez = (attr, text, cap = '', ic = '', kl = '') => `<button type="button" class="ez${kl}" ${attr}><span class="name">${text}${cap ? `<span class="cap">${cap}</span>` : ''}</span>${ic && icon(ic)}</button>`;
// Ist Premium an, reicht ein Haken. Vorlesen lassen kann man es trotzdem
const premAn = () => `<button type="button" class="ez" data-konto="premium"><span class="name">Premium<span class="vh">, ${T`Ist an`}</span></span><span class="gut">${icon('erledigt')}</span>${icon('re')}</button>`;
const schalter = (attr, text, an) => `<div class="ez"><span class="name">${text}</span><button type="button" class="schalter" role="switch" ${attr} aria-checked="${an}" aria-label="${text}"></button></div>`;
const kStand = () => { if (db.lokal()) return T`Nur auf diesem Gerät`; const n = db.offen(), da = navigator.onLine; return !n ? T`Alles gespeichert` : n === 1 ? da ? T`1 Änderung wird noch gespeichert` : T`1 Änderung wartet auf Netz` : da ? T`${n} Änderungen werden noch gespeichert` : T`${n} Änderungen warten auf Netz`; };
// Mitteilungen gelten je Gerät. Was auf dem Sperrbildschirm steht, zeigt der Satz darunter
function meldeTeil(l) {
  const cap = t => `<p class="cap">${t}</p>`;
  if (db.lokal()) return cap(T`Sie stehen in der Timeline, wenn du Symptide öffnest.`) + cap(T`Mitteilungen verschickt der Server. Sie gehen nur, wenn du über Geräte hinweg speicherst.`);
  if (!Melden.kann()) return cap(T`Sie stehen in der Timeline, wenn du Symptide öffnest.`) + cap(/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone ? T`Mitteilungen gehen auf dem iPhone nur, wenn Symptide auf dem Home-Bildschirm liegt.` : T`Mitteilungen kann dieser Browser nicht.`);
  const an = Melden.an(), offen = Melden.offen(), bsp = l[0] ? mittel(l[0]) : 'Magnesium';
  const wahl = `<div class="ez"><span class="name">${T`Anzeige`}</span><div class="seg sprache" role="group" aria-label="${T`Anzeige`}">${[['0', T`Privat`], ['1', T`Mit Namen`]].map(([k, t]) => `<button type="button" data-meldeart="${k}" aria-pressed="${offen === (k === '1')}"${offen === (k === '1') ? ' class="on"' : ''}>${t}</button>`).join('')}</div></div>`;
  return `<div class="card block">${schalter('data-melden', T`Mitteilungen`, an)}${an ? wahl : ''}</div>`
    + cap(!an ? T`Damit kommen sie auch, wenn Symptide zu ist.` : offen ? T`Auf dem Sperrbildschirm steht zum Beispiel „${E(bsp)}“.` : T`Auf dem Sperrbildschirm steht nur „Du hast eine Erinnerung“.`)
    + cap(T`Zugestellt werden sie vom Anbieter deines Browsers, zum Beispiel Apple oder Google. Er sieht, wann eine kommt, aber nicht, was darin steht.`);
}
const neueErinnerung = x => ({ name: '', dose: '', art: 'med', ...x, ...(x?.art === 'frei' && Erinnern.istEintrag(x) && { art: 'eintrag' }), wann: x ? Wann.text(x) : '' });
const merkGeht = () => { const p = Wann.lies(M.wann); return !!M.name.trim() && !!p && !p.vorbei; };
// Zeigt beim Tippen, was verstanden wurde
function merkSatz() {
  const p = Wann.lies(M.wann);
  return !M.wann.trim() ? T`Einfach hinschreiben, zum Beispiel „Mo, Mi, Fr um 18 Uhr“.` : !p ? T`Das verstehe ich noch nicht.` : p.vorbei ? T`Das ist schon vorbei.` : p.am ? T`Einmal: ${Wann.text(p)}` : T`Wiederholt: ${Wann.text(p)}`;
}
const WANN = () => [T`Jeden Tag um 8`, T`Jede Stunde`, T`Morgens und abends`, T`Morgen um 9`];
function merkFelder() {
  const wahl = (attr, l, an, label) => `<div class="seg" role="group" aria-label="${label}">${l.map(([k, t]) => `<button type="button" ${attr}="${k}" aria-pressed="${an === k}"${an === k ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`;
  const med = M.art === 'med', ein = M.art === 'eintrag', l = M.id ? [] : med ? zuletzt('med', 5).map(mittel) : ein ? [T`Wie geht es dir?`, T`Tag eintragen`, T`Mahlzeit eintragen`] : [T`Wasser trinken`, T`Bewegen`];
  return `<div class="gr">${wahl('data-merkart', [['med', T`Einnahme`], ['eintrag', T`Tagebuch`], ['frei', T`Anderes`]], M.art, T`Art`)}<div class="zwei"><input id="merkname" class="card feld" name="merkname" maxlength="80" placeholder="${med ? T`Name` : T`Woran?`}" aria-label="${med ? T`Name` : T`Woran?`}" autocomplete="off" value="${E(M.name)}">${med ? `<input class="card feld" name="merkdose" maxlength="40" placeholder="${T`Dosis`}" aria-label="${T`Dosis`}" autocomplete="off" value="${E(M.dose)}">` : ''}</div>${l.length ? `<div class="reihe">${l.map((t, i) => `<button type="button" class="c" data-merkvor="${i}">${E(t)}</button>`).join('')}</div>` : ''}${med ? medHinweis() : `<p class="cap">${ein ? T`Öffnet das Eintragen und ist erst erledigt, wenn du etwas eingetragen hast.` : T`Du hakst sie nur ab.`}</p>`}</div>
  <div class="gr"><label class="lab" for="merkwann">${T`Wann?`}</label><input id="merkwann" class="card feld" name="merkwann" maxlength="120" placeholder="${T`z. B. jeden Tag um 6:00`}" aria-describedby="merksatz" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" value="${E(M.wann)}"><p class="cap" id="merksatz" role="status">${E(merkSatz())}</p><div class="reihe">${WANN().map((t, i) => `<button type="button" class="c" data-merkwann="${i}">${t}</button>`).join('')}</div></div>`;
}
// Verbundene Wege des Kontos. Was es hier nicht gibt und auch nicht verbunden ist, steht nicht da
let kWege = null, kAnbieter = {};
async function ladeWege() {
  try { [kWege, kAnbieter] = await Promise.all([db.wege(), Anmelden.anbieter().then(x => x || {})]); } catch (_) { return; }
  if (blatt.open && !B && kSeite === 'zugang') { const f = document.activeElement?.id === 'titel'; kontoBlatt('zugang'); if (f) $('#titel').focus(); }
}
// Ohne verbundenen Weg führt nach dem Abmelden höchstens noch ein Passkey zurück. Das wissen Konten aus der Zeit der Zugangscodes nicht.
// Ob es hier überhaupt Wege gibt, sagt auch der Server: kAnbieter ist leer, wenn die Abfrage scheiterte
const ohneWeg = () => kWege?.wege.length ? false : !!db.ich().ohneWeg || !!kWege && Object.keys(Anmelden.NAMEN).some(n => kAnbieter[n]);
const wegeBlock = block => {
  const l = kWege ? ['google', 'apple', 'email'].filter(n => kAnbieter[n] || kWege.wege.includes(n)) : [];
  return l.length ? block(l.map(n => ez(`data-anbieter="${n}"`, T(Anmelden.NAMEN[n]), kWege.wege.includes(n) ? T`Verbunden, zum Trennen antippen` : T`Verbinden`, kWege.wege.includes(n) ? '' : 'plus')).join('')) : '';
};
// Als wer bin ich hier angemeldet? Die Adresse kennt nur das Gerät, auf dem man sich damit angemeldet hat. Sonst steht hier, welche Wege verbunden sind
const werText = () => [...new Set([db.ich().name, db.wer()].filter(Boolean))].join(' · ');
const werBlock = block => {
  const wege = (kWege?.wege || []).map(n => T(Anmelden.NAMEN[n])).join(', '), t = werText() || wege;
  return `${t ? block(`<div class="ez wer"><span class="name">${werText() ? T`Angemeldet als` : T`Angemeldet mit`}<span class="cap">${E(t)}</span></span></div>`) : ''}${wege && !db.wer() ? `<p class="cap">${T`Deine Adresse steht hier, sobald du dich auf diesem Gerät neu mit E-Mail, Google oder Apple anmeldest. Symptide speichert sie nur auf dem Gerät.`}</p>` : ''}`;
};
// Nur wer einen Vertrag hat, liest hier etwas dazu. In der Widerrufsfrist erstattet der Server beim Löschen von selbst
const kontoWeg = () => { const v = kVertrag; return kUnklar ? T`Widerruft deine Einwilligung und löscht alles. Auch Premium endet sofort` : !v ? T`Widerruft deine Einwilligung und löscht alles` : v.widerrufbar ? T`Widerruft deine Einwilligung und löscht alles. Auch Premium endet sofort, du bekommst den vollen Betrag zurück` : T`Widerruft deine Einwilligung und löscht alles. Auch Premium endet sofort, ohne Rückzahlung`; };
const wegeVersuch = async (k, f) => {
  k.disabled = true;
  try { await f(); } catch (e) { toast(e.message === 'letzter' ? T`Das ist dein letzter Weg ins Konto. Verbinde erst einen anderen.` : Anmelden.fehlerText(e)); if (blatt.open && kSeite === 'zugang') kontoBlatt('zugang'); } finally { k.disabled = false; }
};
/* ---------- Premium ---------- */
// kPrem: was der Server zu Premium sagt, null solange unbekannt. W: die Bestellung, die gerade entsteht
// kNr: die Bestellung, von der die Person gerade zurückkommt. kGrund: was gerade nicht mehr ging und hierher geführt hat. gCode: ein neuer Geschenkcode, gTage seine Dauer
// kVertrag: der laufende Vertrag. Er hängt am Konto und nicht an der Einwilligung, darum weiß die App auch dann davon, wenn alles nur auf dem Gerät liegt
// kUnklar: Die letzte Nachfrage ging schief, dann verspricht die App nichts
let kVertrag = null, kUnklar = false, vertragLauf = 0, vertragT = 0, kPrem = null, W = null, kNr = '', kGrund = '', kGeschenk = false, gCode = null, gTage = 365;
const premTag = t => new Date(t).toLocaleDateString(Sprachen.gebiet(), { day: 'numeric', month: 'long', year: 'numeric' }), enJetzt = () => Sprachen.ist() === 'en';
async function ladePremium(f = db.premium) {
  const lauf = ++vertragLauf; // wer sich inzwischen abmeldet, bekommt die Antwort nicht mehr zu sehen
  try { const x = await f(); if (lauf !== vertragLauf) return; kPrem = x; kVertrag = x.vertrag; kUnklar = false; if (!kPrem.vertrag && !kPrem.offen) db.merkeKaufmail(null); } catch (e) { if (lauf !== vertragLauf) return; kPrem = { fehler: true }; if (e.status === 401) db.merkeKaufmail(null); } // ohne Vertrag, offene Bestellung oder Anmeldung bleibt die Adresse nicht liegen
  if (blatt.open && !B && kSeite === 'premium') { const f = document.activeElement?.id === 'titel'; kontoBlatt('premium'); if (f) $('#titel').focus(); }
}
// Für die Seiten, auf denen der Vertrag wichtig ist. Fragt nur, wo es Premium überhaupt gibt
async function ladeVertrag(immer) {
  if (!immer && Date.now() - vertragT < 6e4) return; vertragT = Date.now();
  if (!db.ich().id) return;
  const lauf = ++vertragLauf, stand = () => JSON.stringify([kVertrag, kUnklar]), alt = stand();
  const w = await Anmelden.anbieter(), x = w ? w.kuendbar ? await db.premium().catch(() => null) : { vertrag: null } : null;
  if (lauf !== vertragLauf) return; // inzwischen abgemeldet oder neu gefragt
  kUnklar = !x; if (x) kVertrag = x.vertrag;
  if (stand() !== alt && blatt.open && !B && ['', 'daten', 'lokal'].includes(kSeite)) { const f = document.activeElement?.id === 'titel'; kontoBlatt(kSeite); if (f) $('#titel').focus(); }
}
// Beim Abmelden gehört nichts davon mehr hierher, auch keine Antwort, die noch unterwegs ist
function vertragWeg() { kVertrag = kPrem = null; kUnklar = false; vertragT = 0; vertragLauf++; }
const kuendLink = v => `/kuendigen?nr=${encodeURIComponent(v.nummer)}`;
// Ohne Einwilligung bekommt die KI nichts, das Abo liefe aber weiter
function vertragWarnung() {
  const v = kVertrag; if (!v) return kUnklar ? `<div class="card infos fehl"><b>${icon('achtung')}${T`Hast du Premium?`}</b><span class="cap">${T`Das ließ sich gerade nicht nachsehen. Ein Monatsabo läuft weiter, bis du kündigst, auch ohne „Über Geräte hinweg speichern“.`}</span></div>` : '';
  const laeuft = v.plan === 'monat' && v.stand === 'aktiv';
  return `<div class="card infos fehl"><b>${icon('achtung')}${laeuft ? T`Dein Premium-Abo läuft weiter` : T`Du hast noch Premium`}</b><span class="cap">${T`Ohne „Über Geräte hinweg speichern“ gehen die KI-Funktionen nicht, also auch nicht mit Premium.`} ${laeuft ? T`Abgebucht wird trotzdem, bis du kündigst.` : T`Es läuft bis ${premTag(v.bis)} und wird nicht verlängert.`}</span>${laeuft ? `<a class="link" href="${kuendLink(v)}" target="_blank" rel="noopener">${T`Verträge hier kündigen`}</a>` : ''}${v.widerrufbar ? `<a class="link" href="${kuendLink(v)}&art=widerruf" target="_blank" rel="noopener">${T`Vertrag widerrufen`}</a>` : ''}</div>`;
}
// Aus dem Eintragen heraus: Was schon dasteht, wartet beim nächsten Eintragen als Entwurf
function premiumMitEntwurf() {
  if (B?.davor) B = davor(); else if (B?.kind === 'frei') B = B.text.trim() ? { ...neuerB(), t: B.t, zeitFest: B.zeitFest, wort: B.text } : null;
  if (B && hatInhalt()) entwurf = { b: Object.assign(B, { wstand: '' }), seit: Date.now() };
  return premiumBlatt('erzaehlen');
}
function premiumBlatt(grund = '', f) { kGrund = grund; kPrem = null; kontoBlatt('premium'); $('#titel').focus(); return ladePremium(f); }
function premiumSeite(zurueck) {
  const x = kPrem, v = x?.vertrag, P2 = globalThis.Bedingungen;
  const g = ki()?.grenzen;
  const was = (x?.gescheitert ? `<div class="card infos fehl" role="alert"><b>${icon('achtung')}${T`Die Zahlung hat nicht geklappt`}</b><span class="cap">${T`Es wurde nichts abgebucht. Du kannst es gleich nochmal versuchen, auch mit einer anderen Karte.`}</span></div>` : '')
    + (kGrund && uebrig(kGrund) < 1 ? `<div class="card infos"><b>${ausSatz(kGrund)}</b><span class="cap">${T`Mit dem Plus kannst du jederzeit eintragen.`}</span></div>` : '')
    + `<p class="body">${T`Mit Premium nutzt du die KI ohne die Grenzen je Tag und Woche: frei erzählen, Empfehlungen im Rückblick und Mahlzeiten trennen.`} ${T`Alles andere ist für alle kostenlos, auch der Rückblick selbst, Zusammenhänge und Warnhinweise.`}</p>${g ? `<p class="cap">${T`Gegen Missbrauch gelten für alle höchstens ${g.alles} Anfragen am Tag, davon ${g.ton} Aufnahmen.`}</p>` : ''}`;
  const zeile = (name, k, wann) => `<li><b>${name}</b><span class="num">${T`noch ${uebrig(k)} von ${g[k]}`}</span><span class="cap">${wann}</span></li>`;
  const stufe = ki()?.stufe === 'test' ? `<div class="card infos"><b>${ki().bis ? T`Testphase bis ${premTag(ki().bis)}` : T`Testphase`}</b><span class="cap">${T`Bis dahin sind alle KI-Funktionen frei. Danach geht es mit kleinen Mengen weiter. Du musst nichts kündigen und zahlst nichts.`}</span></div>`
    : basis() ? `<div class="card infos"><b>${T`Was du kostenlos noch hast`}</b><ul class="reste">${zeile(T`Frei erzählen`, 'erzaehlen', T`heute`)}${zeile(T`Empfehlungen`, 'tipps', T`bis ${wochentag(ki().neu.tipps - 1)}`)}${zeile(T`Mahlzeiten trennen`, 'mahlzeit', T`heute`)}</ul></div>` : '';
  const frei = f => `<div class="card infos"><b>${f.geschenk ? T`Premium ist geschenkt` : T`Für dich kostenlos`}</b><span class="cap">${!f.geschenk ? T`Du warst schon dabei, bevor es Premium gab. Du behältst alle KI-Funktionen, ohne zu zahlen.` : f.bis ? T`Läuft bis ${premTag(f.bis)} und endet dann von selbst.` : T`Es gilt dauerhaft, du musst nichts zahlen.`}</span></div>`;
  // Ein Geschenkcode braucht weder Zahlungsdaten noch E-Mail-Adresse
  const einloesen = ki() && !(x?.frei && !x.frei.bis) ? `<details class="card kian"${kGeschenk ? ' open' : ''}><summary>${T`Geschenkcode einlösen`}</summary><div class="gr"><input class="card feld" name="geschenk" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${T`Geschenkcode`}" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"><button type="button" class="btn2" data-einloesen>${T`Einlösen`}</button></div></details>` : '';
  const wahl = () => `<fieldset class="gr"><legend class="vh">${T`Laufzeit`}</legend>${['jahr', 'monat'].map(p => `<label class="card plan"><input type="radio" name="plan" value="${p}"${(W?.plan || 'jahr') === p ? ' checked' : ''}><span><b>${E(P2.preis(p, x.preise, enJetzt()))}</b><span class="cap">${P2.kurz(p, enJetzt())}</span></span></label>`).join('')}<p class="cap">${P2.zahlen(enJetzt())} ${T`Premium gibt es zurzeit nur mit Wohnsitz in Deutschland.`}</p></fieldset>`;
  const innen = !x ? `<p class="cap" role="status">${T`Lade …`}</p>` : x.fehler ? `<p class="cap" role="status">${T`Das klappt gerade nicht. Versuch es gleich nochmal.`}</p>`
    : (x.frei ? frei(x.frei) : v ? '' : stufe)
    + (x.wartet && !v ? `<div class="card infos"><b>${T`Zahlung noch nicht bestätigt`}</b><span class="cap">${T`Hast du bezahlt, dauert es manchmal einen Moment. Hast du abgebrochen, wurde nichts abgebucht.`}</span><div class="reihe"><button type="button" class="c" data-nachsehen>${T`Nachsehen`}</button></div></div>` : '')
    + (v ? `<div class="card infos"><b>${T`Premium ist an`}</b><span class="cap">${v.plan === 'jahr' || v.stand === 'gekuendigt' ? T`Läuft bis ${premTag(v.bis)} und endet dann.` : T`Nächste Zahlung am ${premTag(v.bis)}.`}</span><span class="cap">${T`Vertragsnummer ${E(v.nummer)}`}</span></div>` : '') + (v && db.lokal() ? vertragWarnung() : '')
    + (!x.kaufbar || db.lokal() ? '' : inLaden() ? `<div class="card infos"><b>${T`Hier kannst du Premium nicht kaufen`}</b><span class="cap">${T`In der App aus dem Play Store geht das nicht. Hast du Premium schon, gilt es auch hier.`}</span></div>` : wahl()) + einloesen + (db.ich().betreiber ? `<div class="card block">${ez('data-konto="geschenke"', T`Geschenkcodes erstellen`, T`Nur für dich als Betreiber`, 're')}</div>` : '');
  const links = kuendbar ? `<p class="cap recht"><a href="/kuendigen${v ? '?nr=' + encodeURIComponent(v.nummer) : ''}" target="_blank" rel="noopener">${T`Verträge hier kündigen`}</a> · <a href="/kuendigen?art=widerruf${v ? '&nr=' + encodeURIComponent(v.nummer) : ''}" target="_blank" rel="noopener">${T`Vertrag widerrufen`}</a></p>` : '';
  pruefeKuendbar();
  oeffne('Premium', '', was + innen + links, x?.kaufbar && !db.lokal() && !inLaden() ? `<button type="button" class="btn" data-bestellen>${T`Weiter`}</button>` : '', zurueck);
}
// Nur für den Betreiber. Die Seite zeigt weder Personen noch, ob ein Code eingelöst ist
function geschenkSeite(zurueck) {
  oeffne(T`Geschenkcodes`, '', `<p class="body">${T`Wer einen Code einlöst, hat Premium ohne Zahlung. Jeder Code geht einmal und muss innerhalb von 30 Tagen eingelöst werden, in der App unter Einstellungen, Premium.`}</p>
  <fieldset class="gr"><legend class="lab">${T`Wie lange?`}</legend><div class="reihe drei">${[[30, T`30 Tage`], [365, T`12 Monate`], [0, T`Dauerhaft`]].map(([t, w]) => radio('gtage', t, gTage === t, w)).join('')}</div></fieldset>
  ${gCode ? `<div class="gr"><div class="card codebox">${codeText(gCode)}</div><p class="cap">${T`Schick ihn jetzt weiter, er wird nur einmal gezeigt.`}</p><button type="button" class="btn2" data-gkopier>${T`Kopieren`}</button></div>` : ''}
  <div class="card block">${ez('data-gzurueck', T`Offene Codes zurückziehen`, T`Eingelöste gelten weiter`, '', ' weg')}</div>`, `<button type="button" class="btn" data-gneu>${gCode ? T`Noch einen erstellen` : T`Code erstellen`}</button>`, zurueck);
}
const codeFehler = e => ({ code: T`Dieser Code gilt nicht. Er ist falsch, abgelaufen oder schon eingelöst.`, 'schon da': T`Du hast Premium schon dauerhaft.`, abo: T`Du hast ein laufendes Monatsabo. Kündige es zuerst, sonst zahlst du neben dem Geschenk weiter.`, 'zu oft': T`Zu viele Versuche. Probier es später nochmal.` })[e.message] || (e.status ? T`Das hat nicht geklappt.` : T`Keine Verbindung.`);
const kaufGeht = () => W?.alter && W.land && /^\S+@\S+\.\S+$/.test(W.email.trim());
function bestellSeite(zurueck) {
  const P2 = globalThis.Bedingungen, x = kPrem, en = enJetzt();
  // Was bestellt wird, steht direkt über dem Knopf und rollt nicht weg (§ 312j Abs. 2 BGB). Ist der Bildschirm dafür zu niedrig, rollt der Knopf mit (rolltMit)
  oeffne(T`Bestellen`, '', `<div class="gr"><label class="lab" for="kaufmail">${T`E-Mail-Adresse`}</label><input id="kaufmail" class="card feld" type="email" name="kaufmail" autocomplete="email" autocapitalize="none" spellcheck="false" value="${E(W.email)}"><p class="cap">${T`Dorthin geht die Bestätigung. Danach bleibt nur ein Prüfwert, damit du auch mit der Adresse kündigen kannst.`} ${T`Dieses Gerät merkt sie sich, damit sie beim Kündigen schon dasteht.`}</p></div>
  <label class="haken"><input type="checkbox" name="kaufalter"${W.alter ? ' checked' : ''}><span>${T`Ich bin mindestens 18 Jahre alt.`}</span></label>
  <label class="haken"><input type="checkbox" name="kaufland"${W.land ? ' checked' : ''}><span>${T`Ich wohne in Deutschland.`}</span></label>
  <details class="card kian"><summary>${T`Bedingungen und Widerrufsrecht`}</summary><div class="gr">${P2.text(x.anbieter, x.preise, en, ki()?.grenzen || {}).map(([t, y]) => `<div><b>${E(t)}</b><p class="cap zeilen">${E(y)}</p></div>`).join('')}</div></details>
  <p class="cap">${T`Gezahlt wird bei Mollie, einem Zahlungsdienst aus den Niederlanden. Er erfährt deine Zahlungsdaten, aber nichts aus deinem Tagebuch.`} ${P2.zahlen(en)}</p>`,
  `<div class="bestellung"><b>Symptide Premium · ${E(P2.preis(W.plan, x.preise, en))}</b><span class="cap">${T`KI-Funktionen ohne die Grenzen je Tag und Woche.`} ${P2.kurz(W.plan, en)}</span><span class="cap">${T`Gesamtpreis, ohne Umsatzsteuer nach § 19 UStG.`} ${T`Du kannst 14 Tage lang widerrufen und bekommst alles zurück.`}</span></div><button type="button" class="btn" data-kaufen${kaufGeht() ? '' : ' disabled'}>${T`Zahlungspflichtig bestellen`}</button>`, zurueck);
  rolltMit();
}
// Bleibt über der Zusammenfassung zu wenig Platz für die Felder, rollt die ganze Seite. Der Preis steht auch dann direkt vor dem Knopf
function rolltMit() { blatt.classList.remove('rollt'); if (blatt.open && $('.bestellung')) blatt.classList.toggle('rollt', $('.binnen').clientHeight < 200); }
addEventListener('resize', rolltMit);
blatt.addEventListener('input', ev => {
  const { name, value, checked } = ev.target;
  if (name === 'gtage') { gTage = +value; return; }
  if (name === 'geschenk') { kGeschenk = true; return; }
  if (name === 'plan') W = { email: '', alter: false, land: false, ...W, plan: value };
  else if (name === 'kaufmail') W.email = value; else if (name === 'kaufalter') W.alter = checked; else if (name === 'kaufland') W.land = checked; else return;
  const o = $('[data-kaufen]'); if (o) o.disabled = !kaufGeht();
});
async function bestelle() {
  const email = W.email.trim(), { url } = await db.kaufe({ plan: W.plan, email, alter: W.alter, land: W.land ? 'DE' : '', preis: kPrem.preise[W.plan], sprache: Sprachen.ist() });
  db.merkeKaufmail(email); Schloss.gleichWieder(); location.href = url;
}
const kaufFehler = e => ({ adresse: T`Das ist keine E-Mail-Adresse.`, preis: T`Der Preis hat sich geändert. Sieh ihn dir nochmal an.`, 'schon da': T`Du hast Premium schon.`, land: T`Premium gibt es zurzeit nur mit Wohnsitz in Deutschland.`, 'zu oft': T`Zu viele Versuche. Probier es später nochmal.` })[e.message] || (e.status ? T`Die Bestellung hat nicht geklappt. Es wurde nichts abgebucht.` : T`Keine Verbindung.`);
// Zurück von Mollie: Ob bezahlt wurde, weiß nur der Server
async function nachKauf(nr = kNr) {
  kNr = nr; await premiumBlatt('', () => db.pruefeKauf(nr));
  if (kPrem.vertrag) await db.sync();
}
// Bezahlen dauert oft länger, als der Privatmodus offen bleibt. Dann geht es nach dem Entsperren weiter
function ausKauf() { if (!S.gekauft || !S.da || db.lokal() || Schloss.zu()) return; const nr = S.gekauft; S.gekauft = ''; nachKauf(nr); }
// Mondphasen: heute, die nächsten Termine und vier Wochen im Bild. Nur aus dem Datum gerechnet, ohne Bezug zu Einträgen oder Zyklus
const nullUhr = t => Z.datum(t).setHours(0, 0, 0, 0), mondTag = t => Mond.name(nullUhr(t), nullUhr(Z.plus(t, 1))); // Z.datum meint 12 Uhr mittags
function mondSeite(vorn) {
  const wt = fmt({ weekday: 'short' }), h = heute(), ab = nullUhr(h), a = Mond.alter(Date.now());
  const termine = Mond.HAUPT.map(([z, n]) => ({ z, n, t: Z.tag(new Date(Mond.naechste(z, ab))) })).sort((x, y) => x.t < y.t ? -1 : 1);
  oeffne(T`Mondphasen`, '', `<div class="mheute">${Mond.bild(a)}<div><p class="h2">${T(mondTag(h))}</p><p class="cap">${T`Heute zu ${Math.round(Mond.hell(a) * 100)} % beleuchtet`}</p></div></div>
  <section class="kat"><h3 class="lab">${T`Als Nächstes`}</h3><ul class="card block mtermine">${termine.map(x => `<li>${Mond.bild(x.z, false)}<span class="name">${T(x.n)}</span><span class="num">${x.t === h ? T`Heute` : kurz(Z.datum(x.t))}</span></li>`).join('')}</ul></section>
  <section class="kat"><h3 class="lab">${T`Die nächsten vier Wochen`}</h3><ul class="mwochen">${Array.from({ length: 28 }, (_, i) => { const t = Z.plus(h, i); return `<li${i ? '' : ' class="heute"'}><span class="vh">${lang(Z.datum(t))}, ${T(mondTag(t))}</span><span class="cap" aria-hidden="true">${wt(Z.datum(t)).replace('.', '')}</span>${Mond.bild(Mond.alter(+Z.datum(t)), false)}<b aria-hidden="true">${+t.slice(8)}</b></li>`; }).join('')}</ul></section>
  <p class="cap">${meta('start').gezeiten === false ? '' : T`Bei Neumond und Vollmond steigt das Meer in der Timeline, bei Halbmond wird es flacher. Abschalten kannst du das in den Einstellungen unter Darstellung.` + ' '}${T`Der Mond ist nur aus dem Datum berechnet und hat nichts mit deinen Einträgen oder deinem Zyklus zu tun.`}</p>`, '', vorn);
}
// Um Mitternacht rückt die offene Seite einen Tag weiter
function mondNeu() { if (!blatt.open || !$('.mheute')) return; const pos = $('.binnen').scrollTop; kontoBlatt('mond', !$('.bkopf .zurueck')); $('.binnen').scrollTop = pos; $('#titel').focus({ preventScroll: true }); }
/* ---------- Nachtmodus ---------- */
const NACHTART = [['aus', 'Aus'], ['abends', 'Abends'], ['an', 'An']], NACHTTEXT = { sanft: 'Wärmer und etwas dunkler', kerze: 'Fast schwarz, warmes Licht', glut: 'Nur noch Rot und Orange' };
const nachtStand = () => { const { art, stufe, von } = Nacht.plan(meta('nacht')), name = T(Nacht.FARBEN[stufe].name); return art === 'aus' ? T`Aus` : art === 'an' ? T`An, ${name}` : T`Abends ab ${von}, ${name}`; };
const nachtBild = f => `<svg viewBox="0 0 64 36" aria-hidden="true"><rect width="64" height="36" fill="${f.phasen.l[0]}"/>${['m', 'f', 'o', 'l'].map((k, i) => `<circle cx="${11 + i * 14}" cy="13" r="4.500" fill="${f.phasen[k][1]}"/>`).join('')}<path d="M0 28q8-7 16 0t16 0 16 0 16 0" fill="none" stroke="${f.hell}" stroke-width="1.500"/></svg>`;
function nachtSeite(zurueck) {
  const p = Nacht.plan(meta('nacht'));
  oeffne(T`Nachtmodus`, '', `<p class="body">${T`Dunkler, wärmer und mit weniger Blau. Sterne und Wellen werden ruhiger.`}</p>
  <div class="seg" role="group" aria-label="${T`Nachtmodus`}">${NACHTART.map(([k, n]) => `<button type="button" data-nart="${k}" aria-pressed="${p.art === k}"${p.art === k ? ' class="on"' : ''}>${T(n)}</button>`).join('')}</div>
  ${p.art === 'abends' ? `<div class="nzeit"><label class="lab">${T`Von`}<input class="card feld" name="nachtvon" type="time" required value="${p.von}"></label><label class="lab">${T`Bis`}<input class="card feld" name="nachtbis" type="time" required value="${p.bis}"></label></div><p class="cap" role="status" id="nstatus">${nachtSatz()}</p>` : ''}
  <div class="nstufen" role="group" aria-label="${T`Stufe`}">${Object.entries(Nacht.FARBEN).map(([k, f]) => `<button type="button" class="card nst" data-nstufe="${k}" aria-pressed="${p.stufe === k}">${nachtBild(f)}<span class="name">${T(f.name)}<span class="cap">${T(NACHTTEXT[k])}</span></span></button>`).join('')}</div>`, '', zurueck);
}
const nachtSatz = () => { const j = uhr(new Date()); return Nacht.stufe() ? T`Jetzt ist es ${j}, der Nachtmodus ist also an.` : T`Jetzt ist es ${j}, der Nachtmodus ist also aus.`; };
// Wer bei „Aus“ eine Stufe antippt, will sie sehen: Das schaltet ihn an
function setzeNacht(neu, fokus) { db.ergaenze('meta/nacht', neu); nacht(); kontoBlatt('nacht'); $(fokus)?.focus({ preventScroll: true }); }
blatt.addEventListener('click', ev => {
  const { nart, nstufe } = ev.target.closest('[data-nart],[data-nstufe]')?.dataset || {};
  if (nart) setzeNacht({ art: nart }, `[data-nart=${nart}]`);
  else if (nstufe) setzeNacht({ stufe: nstufe, ...(Nacht.plan(meta('nacht')).art === 'aus' && { art: 'an' }) }, `[data-nstufe=${nstufe}]`);
});
// Beim Tippen der Uhrzeit bleibt das Feld stehen, sonst verlöre es nach jeder Ziffer den Fokus
blatt.addEventListener('change', ev => { const k = { nachtvon: 'von', nachtbis: 'bis' }[ev.target.name]; if (!k || !ev.target.value) return; db.ergaenze('meta/nacht', { [k]: ev.target.value }); nacht(); $('#nstatus').textContent = nachtSatz(); });
/* ---------- Dimensionen: welche Seiten die Timeline hat ---------- */
// Q: die Seite, die gerade bearbeitet wird, als { id, l, r }. Ohne id ist sie neu
let Q = null;
const DIMBILD = { k: '<circle cx="12" cy="8.5" r="3.7"/><path d="M4.8 20c.8-3.8 3.600-5.600 7.200-5.600s6.400 1.800 7.200 5.600"/>', g: '<path d="M3 12c2.500-6 5-6 7.500 0s5 6 10.500-1"/>', stimmung: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14.200c1.800 2.400 5.200 2.400 7 0M9.300 9.500v.6M14.700 9.500v.6"/>', per: I.tropfen };
const dimBild = b => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${DIMBILD[b] || I[b]}</svg>`, dimPaar = x => `<span class="dpaar" aria-hidden="true">${dimBild(x.l)}<i></i>${dimBild(x.r)}</span>`;
const dimName = x => T`${T(D.bereiche[x.l][1])} und ${T(D.bereiche[x.r][1])}`;
function dimSeite(zurueck) {
  Q = null; const l = D.dim(meta('seiten'));
  oeffne(T`Dimensionen`, '', `<p class="body">${T`Wische in der Timeline seitlich und sie dreht sich. Jede Seite zeigt links und rechts einen Bereich, alles andere bleibt als Punkt auf der Linie.`}</p>
  <div class="dimliste"><div class="card dimz fest">${dimPaar(D.vorn)}<span class="name">${dimName(D.vorn)}<span class="cap">${T`Immer vorn, mit allem auf der Linie`}</span></span></div>
  ${l.map(x => `<div class="card dimz ${x.an ? '' : 'aus'}" data-dz="${E(x.id)}"><button type="button" class="griffel" data-dimgriff aria-label="${T`${dimName(x)} verschieben, mit den Pfeiltasten hoch und runter`}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14"/></svg></button><button type="button" class="dimauf" data-dimauf="${E(x.id)}" aria-label="${T`${dimName(x)} bearbeiten`}">${dimPaar(x)}<span class="name">${dimName(x)}</span></button><button type="button" class="schalter" role="switch" data-diman="${E(x.id)}" aria-checked="${x.an}" aria-label="${dimName(x)}"></button></div>`).join('')}
  <button type="button" class="card dimz neue" data-dimauf="">${icon('plus')}<span class="name">${T`Eigene Seite`}</span></button></div>
  <button type="button" class="link" data-dimvor${D.dimGeaendert(meta('seiten')) ? '' : ' hidden'}>${T`Vorschlag wiederherstellen`}</button>`, '', zurueck);
}
// Bearbeiten: oben, wie die Seite mit den letzten eigenen Einträgen aussieht, darunter die Wahl für links und rechts
function dimForm() {
  const rolle = blatt.querySelector('.dimvor') ? $('.binnen').scrollTop : 0; merkeDim();
  const alle = mitPerioden(log(), mitZyklus() ? Q : D.vorn, Z.plus(heute(), -60)), nur = o => alle.filter(e => D.ort(e, Q, istSupp) === o).slice(-2), wahl = S.wahl; S.wahl = null;
  const vor = [...nur('k'), ...nur('g')].sort((a, b) => a.t < b.t ? -1 : 1).map((e, i) => zeile(e, 0, !i, { ...Q, id: 'vorschau' }).replaceAll(' data-e=', ' data-v=')).join(''); S.wahl = wahl;
  const teil = (s, titel) => `<section class="kat" role="group" aria-label="${titel}"><h3 class="lab">${titel}</h3><div class="reihe">${Object.keys(D.bereiche).filter(b => b !== 'per' || mitZyklus() || Q.l === b || Q.r === b).map(b => `<button type="button" class="c dimc${Q[s] === b ? ' on' : ''}" data-dimw="${s} ${b}" aria-pressed="${Q[s] === b}">${dimBild(b)}${T(D.bereiche[b][0])}</button>`).join('')}</div></section>`;
  oeffne(Q.id ? T`Seite ändern` : T`Eigene Seite`, Q.id ? `<button type="button" class="link" data-dimweg>${T`Löschen`}</button>` : '', `<div class="dimvor" inert><div class="spalten lab"><span>${T(D.bereiche[Q.l][1])}</span><span></span><span>${T(D.bereiche[Q.r][1])}</span></div>${vor}</div>${teil('l', T`Links`)}${teil('r', T`Rechts`)}`,
    `<button type="button" class="btn" data-dimok>${Q.id ? T`Speichern` : T`Hinzufügen`}</button>`, `<button type="button" class="rund zurueck" data-konto="seiten" aria-label="${T`Zurück`}">${icon('li')}</button>`);
  $('.binnen').scrollTop = rolle;
}
// Eine neue Änderung nimmt ein altes „Rückgängig“ weg, sonst holte es den Stand davor über sie zurück
const setzeDim = dim => { const t = $('#toast'); t.classList.remove('da'); t.querySelector('button')?.remove(); db.ergaenze('meta/seiten', { dim }); if ($('#strahl')) zeitstrahl(); };
// Die ganze Reihenfolge neu merken, damit sie auf jedem Gerät dieselbe ist
const ordneDim = ids => setzeDim(Object.fromEntries(ids.map((id, nr) => [id, { nr }])));
// Erst leeren, dann den alten Stand setzen, sonst blieben neue Felder stehen
const dimZurueck = alt => { setzeDim(D.dimLeer(meta('seiten'))); if (alt.dim) setzeDim(alt.dim); if (blatt.querySelector('.dimliste')) kontoBlatt('seiten'); };
function dimKlick(d, k) {
  if ('dimgriff' in d) return true;
  const alt = meta('seiten'), l = D.dim(alt);
  if ('dimauf' in d) { const x = l.find(x => x.id === d.dimauf); Q = x ? { id: x.id, l: x.l, r: x.r } : { id: '', l: 'essen', r: 'g' }; dimForm(); }
  else if (d.diman) { const an = !l.find(x => x.id === d.diman)?.an; setzeDim({ [d.diman]: { an } }); k.setAttribute('aria-checked', an); k.closest('.dimz').classList.toggle('aus', !an); $('[data-dimvor]').hidden = false; }
  else if (d.dimw) { const [s, b] = d.dimw.split(' '), a = s === 'l' ? 'r' : 'l'; if (Q[a] === b) Q[a] = Q[s]; Q[s] = b; dimForm(); blatt.querySelector(`[data-dimw="${d.dimw}"]`)?.focus({ preventScroll: true }); } // dieselbe Wahl auf beiden Seiten tauscht
  else if ('dimok' in d) { const neu = !Q.id; setzeDim({ [Q.id || 'd' + neueId()]: { l: Q.l, r: Q.r, ...(neu && { an: true, nr: Math.max(-1, ...l.map(x => x.nr)) + 1 }) } }); kontoBlatt('seiten'); $('#titel').focus(); toast(neu ? T`Hinzugefügt` : T`Gespeichert`, T`Rückgängig`, () => dimZurueck(alt)); }
  else if ('dimweg' in d) { setzeDim({ [Q.id]: D.vorschlag().some(x => x.id === Q.id) ? { weg: true } : null }); kontoBlatt('seiten'); $('#titel').focus(); toast(T`Gelöscht`, T`Rückgängig`, () => dimZurueck(alt)); }
  else if ('dimvor' in d) { setzeDim(D.dimLeer(alt)); kontoBlatt('seiten'); $('#titel').focus(); toast(T`Wiederhergestellt`, T`Rückgängig`, () => dimZurueck(alt)); }
  else return false;
  return true;
}
// Am Griff ziehen: Die anderen Karten rücken beiseite, beim Loslassen gilt die neue Reihenfolge
blatt.addEventListener('pointerdown', ev => {
  const g = ev.target.closest('[data-dimgriff]'); if (!g || ev.button) return; ev.preventDefault();
  const el = g.closest('.dimz'), alle = [...blatt.querySelectorAll('[data-dz]')], von = alle.indexOf(el), oben = alle.map(x => x.offsetTop), y0 = ev.clientY, roll = $('.binnen'), r0 = roll.scrollTop; let ziel = von;
  g.focus({ preventScroll: true }); g.setPointerCapture(ev.pointerId); el.classList.add('zieht');
  const zieh = e => {
    const dy = Math.max(oben[0] - oben[von], Math.min(oben.at(-1) - oben[von], e.clientY - y0 + roll.scrollTop - r0)); el.style.transform = `translateY(${dy}px)`;
    ziel = oben.reduce((n, y, i) => Math.abs(y - oben[von] - dy) < Math.abs(oben[n] - oben[von] - dy) ? i : n, von);
    alle.forEach((x, i) => { if (x !== el) x.style.transform = i > von && i <= ziel ? `translateY(${oben[i - 1] - oben[i]}px)` : i < von && i >= ziel ? `translateY(${oben[i + 1] - oben[i]}px)` : ''; });
  };
  const ende = e => {
    g.removeEventListener('pointermove', zieh); g.removeEventListener('pointerup', ende); g.removeEventListener('pointercancel', ende); if (!g.isConnected) return;
    if (e.type === 'pointerup' && ziel !== von) { const ids = alle.map(x => x.dataset.dz); ids.splice(ziel, 0, ...ids.splice(von, 1)); ordneDim(ids); }
    kontoBlatt('seiten');
  };
  g.addEventListener('pointermove', zieh); g.addEventListener('pointerup', ende); g.addEventListener('pointercancel', ende);
});
blatt.addEventListener('keydown', ev => {
  const r = ev.target.closest('[data-dimgriff]') && { ArrowUp: -1, ArrowDown: 1 }[ev.key]; if (!r) return; ev.preventDefault();
  const id = ev.target.closest('.dimz').dataset.dz, ids = D.dim(meta('seiten')).map(x => x.id), i = ids.indexOf(id); if (!ids[i + r]) return;
  ids.splice(i + r, 0, ...ids.splice(i, 1)); ordneDim(ids); kontoBlatt('seiten'); blatt.querySelector(`[data-dz="${CSS.escape(id)}"] [data-dimgriff]`)?.focus();
});
// Verbundene Apps: je App eine Zeile im Profil, dahinter eine eigene Seite. Deren Name in kSeite ist die Kennung aus APPS.
// an: Einträge kommen an. aus: ausgeschaltet. weg: getrennt, aber ältere Einträge sind noch ausgeblendet. null: nichts zu zeigen
const syncStand = app => app !== 'unslip' || db.lokal() ? null : db.ich().unslip ? mitUnslip() ? 'an' : 'aus' : mitUnslip() ? null : 'weg';
const syncWort = s => ({ an: T`Verbunden`, aus: T`Ausgeschaltet`, weg: T`Nicht verbunden` })[s], syncHaken = s => s === 'an' ? `<span class="syncan">${icon('erledigt')}</span>` : '';
const syncZeile = app => { const s = syncStand(app); return s ? `<button type="button" class="ez" data-konto="${app}"><span class="name">${APPS[app]}<span class="cap">${syncWort(s)}</span></span>${syncHaken(s)}${icon('re')}</button>` : ''; };
function syncKarte(app) {
  const s = syncStand(app), seit = db.ich().unslipSeit;
  const t = db.sammlung('log').filter(e => e.id.startsWith(app + '-') && !isNaN(new Date(e.t))).reduce((a, e) => Math.max(a, +new Date(e.t)), 0);
  return `<b class="syncstand">${syncHaken(s)}${s === 'an' && seit ? T`Verbunden seit ${premTag(seit)}` : syncWort(s)}</b>${s === 'aus' && seit ? `<span class="cap">${T`Verbunden seit ${premTag(seit)}`}</span>` : ''}<span class="cap">${t ? T`Neuester Eintrag: ${kurz(new Date(t))}, ${uhr(new Date(t))}` : T`Noch kein Eintrag angekommen`}</span>`;
}
// Kommt etwas an, während die Seite offen ist, ändern sich nur die Karte und der Stand der Schalter: Fokus und Blättern bleiben
const syncNeu = () => { const k = $('#synckarte'); if (!k || !syncStand(k.dataset.app)) return; k.innerHTML = syncKarte(k.dataset.app); for (const [w, an] of [['[data-unslip]', mitUnslip()], ['[data-unslipkrank]', !!meta('unslip').krank]]) blatt.querySelector(w)?.setAttribute('aria-checked', an); };
function syncSeite(app, block, zurueck) {
  const s = syncStand(app), seit = db.ich().unslipSeit, name = APPS[app]; if (!s) return kontoBlatt();
  oeffne(name, '', `<div class="card infos" id="synckarte" data-app="${app}">${syncKarte(app)}</div>
  ${block(schalter('data-unslip', T`Einträge aus Unslip`, mitUnslip()))}<p class="cap">${T`Ausgeschaltet kommt nichts Neues an, und was schon da ist, wird ausgeblendet.`}</p>${s === 'an' ? `
  ${block(schalter('data-unslipkrank', T`Bandscheibenvorfall am Rand`, !!meta('unslip').krank))}<p class="cap">${T`Die Breite der Welle folgt der Stärke aus Unslip und gilt, bis die nächste Angabe kommt. Bei „Keine Rückenschmerzen“ endet sie.`}</p>` : ''}
  ${s === 'weg' ? '' : `<p class="body">${T`${name} trägt deine Rückenschmerzen und Übungseinheiten hier ein.`} ${T`Aus deinem Tagebuch lesen kann ${name} nichts. Es erfährt nur, dass du Symptide nutzt.`}</p>`}${seit ? block(ez(`data-trenneapp="${app}"`, T`${name} trennen`, T`Was schon da ist, bleibt.`, '', ' weg')) : ''}`, '', zurueck);
}
function kontoBlatt(seite = '', direkt = false) {
  B = null; if (seite !== 'auswahl' || kSeite !== seite) kNeu = ''; kSeite = seite; profil = true;
  if (['', 'daten', 'lokal'].includes(seite)) ladeVertrag();
  const block = h => `<div class="card block">${h}</div>`, zurueck = `<button type="button" class="rund zurueck" data-konto aria-label="${T`Zurück`}">${icon('li')}</button>`, schliessen = `<button type="button" class="rund" data-zu aria-label="${T`Zurück`}">${icon('li')}</button>`;
  if (seite === 'mail') {
    oeffne(T`E-Mail verbinden`, '', `<p class="body">${T`Danach kannst du dich mit einem Code anmelden, den wir dir schicken. Gespeichert wird von der Adresse nur ein Prüfwert.`}</p><form class="gr"></form>`, '', zurueck.replace('data-konto', 'data-konto="zugang"'));
    return Anmelden.zeige(blatt.querySelector('.binnen form'), { verbinden: true, fertig: async () => { kontoBlatt('zugang'); $('#titel').focus(); toast(T`Verbunden`); await ladeWege(); } });
  }
  if (Object.hasOwn(APPS, seite)) return syncSeite(seite, block, zurueck);
  if (seite === 'premium') return premiumSeite(zurueck);
  if (seite === 'geschenke') return geschenkSeite(zurueck.replace('data-konto', 'data-konto="premium"'));
  if (seite === 'bestellen' && !inLaden()) return bestellSeite(zurueck.replace('data-konto', 'data-konto="premium"'));
  if (seite === 'zugang') return oeffne(T`Anmeldung und Geräte`, '', `${ohneWeg() ? `<p class="body">${T`Verbinde Apple, Google oder deine E-Mail. Sonst kommst du nach dem Abmelden oder mit einem neuen Handy nicht mehr in dein Konto.`}</p>` : ''}${werBlock(block)}${wegeBlock(block)}${block(ez('data-passkey', T`Passkey einrichten`, T`Anmelden mit Fingerabdruck oder Gesicht`)
    + ez('data-andere', T`Andere Geräte abmelden`, T`Entfernt auch Passkeys`))}${block(ez('data-raus', T`Abmelden`, db.lokal() ? T`Deine Einträge bleiben auf diesem Gerät` : ''))}`, '', zurueck);
  // Ohne offene Frage nach der Einwilligung führt der Pfeil zurück in die Einstellungen
  const offen = !db.lokal() && db.ich().einwilligung === false;
  if (seite === 'lokal') return oeffne(T`Nur auf diesem Gerät`, '', `${vertragWarnung()}${lokalText()}<p class="body">${T`Was auf dem Server liegt, holt Symptide zuerst hierher und löscht es dann dort. Dein Konto bleibt. Andere Geräte behalten, was sie schon haben, bekommen aber nichts Neues mehr.`}</p>${db.ich().unslipSeit ? `<p class="body">${T`Die Verbindung zu Unslip wird dabei getrennt.`}</p>` : ''}<p class="cap">${T`Gelöschtes ist sofort aus der Datenbank weg. In den Sicherungen von Cloudflare steht es noch höchstens 30 Tage.`}</p>`, `<button type="button" class="btn" data-lokalan>${T`Nur hier speichern`}</button>`, offen ? schliessen : zurueck);
  if (seite === 'anmelden') {
    oeffne(T`Anmelden`, '', `<p class="body">${T`Mit einem Konto kannst du deine Einträge über Geräte hinweg speichern. Beim Anmelden wird noch keiner übertragen, danach fragt Symptide dich erst.`}</p><p class="cap" id="kontenzu" hidden>${T`Neue Konten sind zurzeit noch nicht offen. Ohne Konto trägst du einfach weiter auf diesem Gerät ein.`}</p><form class="gr"></form>`, '', zurueck);
    Anmelden.anbieter().then(x => { const p = $('#kontenzu'); if (p) p.hidden = !x?.kontenZu; });
    return Anmelden.zeige(blatt.querySelector('.binnen form'), { fertig: async () => { S.will = 'neu'; zu(); await drin(); } });
  }
  if (seite === 'privat') return oeffne(T`Privatmodus`, '', `<p class="body">${T`Symptide öffnet sich dann nur noch mit Fingerabdruck, Gesicht oder der Bildschirmsperre dieses Geräts. Gesperrt wird beim Öffnen und nach einer Minute im Hintergrund.`}</p><p class="body">${T`Klappt das einmal nicht, musst du dich neu anmelden. Sieh vorher nach, dass du dafür einen Weg hast.`}</p>${block(ez('data-konto="zugang"', T`Anmeldung und Geräte`, '', 're'))}<p class="cap">${T`Das schützt vor fremden Blicken. Wer die Bildschirmsperre dieses Geräts kennt, kommt trotzdem hinein, und die Kopie der Einträge wird nicht zusätzlich verschlüsselt.`}</p>`, `<button type="button" class="btn" data-privatan>${T`Einschalten`}</button>`, zurueck);
  if (seite === 'seiten') return dimSeite(zurueck);
  if (seite === 'auswahl') {
    const aus = meta('aus'), pos = $('.binnen .bubbles') ? $('.binnen').scrollTop : 0, teil = (titel, innen) => `<section class="kat"><h3 class="lab">${titel}</h3>${innen}</section>`;
    // In der Schwangerschaft fehlen hier die Beschwerden mit Warnhinweis, denn sie stehen dann immer zur Auswahl
    const bubbles = s => `<div class="reihe bubbles">${[...new Set([...D[s === 'k' ? 'koerper' : 'gefuehl'], ...eigene(s)])].filter(n => !lauf() || !warntBei(n)).map(n => { const k = E(s + n), an = aus[s + n] !== true; return `<button type="button" class="c${an ? ' on' : ''}" data-aus="${k}"${eigene(s).includes(n) ? ` data-eig="${k}"` : ''} aria-pressed="${an}">${E(nenne(n))}</button>`; }).join('')}${kNeu === s ? `<input class="card feld" name="eigenneu" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="${s === 'k' ? T`Was spürst du im Körper?` : T`Was fühlst du?`}" aria-label="${s === 'k' ? T`Eigenes, Körper` : T`Eigenes, Gefühl`}">` : `<button type="button" class="c" data-eigneu="${s}">${T`+ Eigenes`}</button>`}</div>`;
    oeffne(T`Auswahl anpassen`, '', `<p class="body">${T`Was du ausschaltest, steht beim Eintragen nicht mehr zur Auswahl. Was du schon eingetragen hast, bleibt.`}</p>${teil(T`Bereiche`, block([...ANDERE, 'krank'].map(k => schalter(`data-aus="${k}"`, k === 'krank' ? T`Krankheit` : T(TITEL[k]), aus[k] !== true)).join('')))}${teil(T`Körper`, bubbles('k'))}${lauf() ? `<p class="cap">${T`Beschwerden, bei denen Symptide in der Schwangerschaft warnt, stehen immer zur Auswahl.`}</p>` : ''}${teil(T`Gefühl`, bubbles('g'))}<p class="cap">${T`Hell heißt: steht zur Auswahl. Tippe zum Umschalten.`}${eigene('k').length + eigene('g').length ? ' ' + T`Eigene lange drücken, um sie zu löschen.` : ''}</p>`, '', zurueck);
    $('.binnen').scrollTop = pos; return;
  }
  if (seite === 'himmel') return himmelBlatt(zurueck);
  if (seite === 'nacht') return nachtSeite(zurueck);
  if (seite === 'mond') return mondSeite(direkt ? schliessen : zurueck);
  if (seite === 'erinnern') {
    const l = Erinnern.liste(meta('erinnern')), vor = vorschlaege();
    return oeffne(T`Erinnerungen`, '', `${block(l.map(x => ez(`data-merk="${E(x.id)}"`, E(mittel(x)), `<span class="num">${E(Wann.text(x))}</span>`, 'stift')).join('') + ez('data-merk=""', T`Neue Erinnerung`, '', 'plus'))}${vor.length ? `<section class="kat"><h3 class="lab">${T`Vorschläge`}</h3>${block(vor.map(x => ez(`data-vorschlag="${x.id}" aria-label="${T`${T(x.name)} übernehmen`}, ${Wann.text(x)}"`, T(x.name), `<span class="num">${Wann.text(x)}</span>`, 'plus')).join(''))}${vor.some(x => x.id === 'vor-wasser') ? `<p class="cap">${T`Bei Herz- oder Nierenschwäche gilt die Trinkmenge aus deiner Praxis.`}</p>` : ''}</section>` : ''}${meldeTeil(l)}`, '', zurueck);
  }
  if (seite === 'merk') {
    return oeffne(M.id ? T`Erinnerung ändern` : T`Neue Erinnerung`, M.id ? `<button type="button" class="link" data-merkweg>${T`Löschen`}</button>` : '', merkFelder(),
    `<button type="button" class="btn" data-merkok${merkGeht() ? '' : ' disabled'}>${T`Speichern`}</button>`, zurueck.replace('data-konto', 'data-konto="erinnern"'));
  }
  if (seite === 'vorlagen') return oeffne(T`Vorlagen für Notizen`, '', `<p class="body">${T`Fragen oder Stichworte, die du immer wieder brauchst. Beim Schreiben einer Notiz tippst du sie an und füllst sie aus.`}</p>${block(vorlagen().map(x => ez(`data-vor="${E(x.id)}"`, E(x.name), E(anfang_(x.text)), 'stift', ' kurz')).join('') + ez('data-vor=""', T`Neue Vorlage`, '', 'plus'))}`, '', zurueck);
  if (seite === 'vorlage') return oeffne(V.id ? T`Vorlage ändern` : T`Neue Vorlage`, V.id ? `<button type="button" class="link" data-vorweg>${T`Löschen`}</button>` : '', `<div class="gr"><label class="lab" for="vorname">${T`Name`}</label><input id="vorname" class="card feld" name="vorname" maxlength="40" placeholder="${T`Zum Beispiel Abend`}" autocomplete="off" value="${E(V.name)}"></div>
  <div class="gr"><label class="lab" for="vortext">${T`Text`}</label><textarea id="vortext" class="card feld" name="vortext" maxlength="2000" placeholder="${T`Was war heute gut?&#10;Was war schwer?`}">${E(V.text)}</textarea></div>`,
  `<button type="button" class="btn" data-vorok${vorGeht() ? '' : ' disabled'}>${T`Speichern`}</button>`, zurueck.replace('data-konto', 'data-konto="vorlagen"'));
  if (seite === 'daten') return oeffne(T`Daten und Datenschutz`, '', `${block(ez('data-sichern', T`Daten herunterladen`) + ez('data-alles', T`Alle Einträge löschen`, db.ich().id ? T`Dein Konto bleibt` : '', '', ' weg') + (db.ich().id ? ez('data-kontoweg', T`Konto löschen`, kontoWeg(), '', ' weg') : '') + (offen ? ez('data-raus', T`Abmelden`) : ''))}
  <div class="priv"><h3 class="lab">${T`Datenschutz`}</h3>${rechtliches()}${db.lokal() ? `<p class="cap">${T`Deine Einträge liegen nur auf diesem Gerät, im Speicher deines Browsers. Lade sie ab und zu herunter, denn wiederherstellen kann sie niemand.`}</p>` : `<p class="cap">${T`Deine Einträge liegen in einer Datenbank in der EU und als Kopie auf diesem Gerät. Nur du kannst sie mit deiner Anmeldung abrufen.`}</p><p class="cap">${T`Mahlzeiten zerlegt eine KI von Mistral in Europa. Sie bekommt nur den Text der Mahlzeit. Mistral kann Texte für die KI bis zu 30 Tage aufbewahren, um Missbrauch zu erkennen.`}</p><p class="cap">${T`Beim freien Sprechen gehen Aufnahme und Text an Mistral, das beides bis zu 30 Tage aufbewahren kann. Das passiert nur, wenn du es einschaltest. Symptide speichert davon nur, was du bestätigst: die Einträge und deinen Text als Tagebuch, wenn du ihn behältst.`}</p><p class="cap">${T`Empfehlungen im Rückblick schreibt sie nur, wenn du sie dort einschaltest. In der Schwangerschaft sind sie aus, Woche und Termin bekommt sie nie.`}</p><p class="cap">${T`Mitteilungen zu Erinnerungen kommen nur, wenn du sie einschaltest. Der Anbieter deines Browsers stellt sie verschlüsselt zu.`}</p><p class="cap">${T`Gelöschtes ist sofort aus der Datenbank weg. In den Sicherungen von Cloudflare steht es noch höchstens 30 Tage.`}</p>`}</div>`, '', offen ? schliessen : zurueck);
  // Eine Kategorie ohne Zeilen fällt ganz weg, zum Beispiel Verbindungen ohne Unslip
  const kat = (titel, zeilen) => zeilen && `<section class="kat"><h3 class="lab">${titel}</h3>${block(zeilen)}</section>`, konto = !!db.ich().id, n = Erinnern.liste(meta('erinnern')).length, weg = Object.keys(meta('aus')).filter(versteckt).length, rolle = kRoll;
  oeffne(`${E(db.ich().name || T`Einstellungen`)}<span class="cap" id="kstand" role="status">${kStand()}</span>`, `<span class="ich" aria-hidden="true">${ichInnen()}</span>`, `${konto ? '' : block(ez('data-konto="anmelden"', T`Anmelden`, T`Um über Geräte hinweg zu speichern`, 're'))}${!ki() ? kVertrag ? block(ez('data-konto="premium"', 'Premium', kVertrag.plan === 'monat' && kVertrag.stand === 'aktiv' ? T`Abo läuft weiter, ohne KI` : T`Läuft bis ${premTag(kVertrag.bis)}`, 're')) : '' : block(ki().stufe === 'voll' ? premAn() : ez('data-konto="premium"', 'Premium', { test: ki().bis ? T`Testphase bis ${premTag(ki().bis)}` : T`Testphase`, basis: T`KI ohne die Grenzen je Tag und Woche` }[ki().stufe], 're'))}
  ${kat(T`Zyklus und Schwangerschaft`, schalter('data-zyklus-um', T`Zyklus`, mitZyklus()) + (mitZyklus() && !lauf() ? ez('data-zyklus', T`Perioden und Vorhersage`, '', 're') : '') + schalter('data-schwanger-um', T`Schwangerschaft`, !!lauf()) + (lauf() ? ez('data-schwanger', T`Errechneter Termin`, wocheText(lauf()), 're') : ''))}
  ${kat(T`Eintragen`, ez('data-konto="erinnern"', T`Erinnerungen`, n ? T`${n} aktiv` : '', 're') + ez('data-konto="auswahl"', T`Auswahl anpassen`, weg ? T`${weg} ausgeblendet` : '', 're') + ez('data-konto="vorlagen"', T`Vorlagen für Notizen`, vorlagen().map(x => E(x.name)).join(', '), 're', ' kurz') + (db.lokal() ? '' : schalter('data-freium', T`Frei erzählen`, freiAn())))}
  ${kat(T`Verbindungen`, Object.keys(APPS).map(syncZeile).join(''))}
  ${kat(T`Sicherheit und Daten`, (konto ? schalter('data-abgleich', T`Über Geräte hinweg speichern`, !db.lokal()) + schalter('data-privat', T`Privatmodus`, Schloss.an()) + ez('data-konto="zugang"', T`Anmeldung und Geräte`, ohneWeg() ? T`Noch kein Weg zurück verbunden` : E(werText()), 're', ' kurz') : '') + ez('data-konto="daten"', T`Daten und Datenschutz`, '', 're'))}
  ${kat(T`Darstellung`, ez('data-konto="nacht"', T`Nachtmodus`, nachtStand(), 're') + ez('data-konto="seiten"', T`Dimensionen`, T`${D.an(meta('seiten')).length - 1} von ${D.dim(meta('seiten')).length} an`, 're') + ez('data-konto="himmel"', T`Was läuft mit?`, T(Himmel.ARTEN.find(([k]) => k === himmelArt())[1]), 're') + schalter('data-spruch', T`Spruch des Tages`, meta('start').spruch === true) + schalter('data-mond', T`Mond beim Start`, meta('start').mond !== false) + ez('data-konto="mond"', T`Mondphasen`, T(mondTag(heute())), 're') + schalter('data-gezeiten', T`Mond bewegt das Meer`, meta('start').gezeiten !== false) + schalter('data-driftmond', T`Mond in der Drift`, meta('start').driftmond !== false) + `<div class="ez"><span class="name">${T`Sprache`}</span>${sprachWahl()}</div>`)}
  ${einbau ? block(ez('data-einbau', T`Als App installieren`)) : ''}${iosTipp()}${hinweis()}${VERSION ? `<p class="cap version">Version ${E(VERSION)}</p>` : ''}`, '', schliessen);
  $('.binnen').scrollTop = rolle;
}
db.beobachte(() => { const s = $('#kstand'); if (s && s.textContent !== kStand()) s.textContent = kStand(); syncNeu(); zeigeVoll(); if (db.voll() && !$('#vollwarn')) toast(T`Der Speicher ist voll. Das Neueste geht verloren, sobald du Symptide schließt.`); });
// Beim Ändern bleibt die Antwort von heute nur stehen, wenn Zeit und Name gleich bleiben
function merkeErinnerung() {
  if (!merkGeht()) return;
  const name = M.name.trim(), frei = M.art !== 'med', { zeiten = null, stunden = null, tage = null, am = null } = Wann.lies(M.wann), plan = { zeiten, stunden, tage, am }, z = Erinnern.zeiten(plan), alt = Erinnern.liste(meta('erinnern')).find(x => x.id === M.id);
  const gleich = alt && alt.name === name && (alt.art === 'frei') === frei && Wann.text(alt) === Wann.text(plan);
  db.ergaenze('meta/erinnern', { [M.id || neueId()]: { name, dose: !frei && M.dose.trim() || null, art: frei ? 'frei' : 'med', eintrag: frei ? M.art === 'eintrag' : null, um: z[0], ...plan, ...(!gleich && { ab: new Date().toISOString(), heute: null }) } });
  kontoBlatt('erinnern'); $('#titel').focus(); toast(T`Gespeichert`);
}
const vorGeht = () => !!V.name.trim() && !!V.text.trim();
function merkeVorlage() {
  if (!vorGeht()) return;
  db.setze('meta/' + (V.id || 'vorlage-' + neueId()), { name: V.name.trim(), text: V.text.trim() });
  kontoBlatt('vorlagen'); $('#titel').focus(); toast(T`Gespeichert`);
}
blatt.addEventListener('input', ev => {
  const o = $('[data-vorok]'), { name, value: v } = ev.target; if (!o) return;
  if (name === 'vorname') V.name = v; else if (name === 'vortext') V.text = v;
  o.disabled = !vorGeht();
});
const zeigeMerk = fokus => { kontoBlatt('merk'); blatt.querySelector(fokus)?.focus(); };
blatt.addEventListener('input', ev => {
  const o = $('[data-merkok]'), { name, value: v } = ev.target; if (!o) return;
  if (name === 'merkname') M.name = v; else if (name === 'merkdose') M.dose = v; else if (name === 'merkwann') { M.wann = v; $('#merksatz').textContent = merkSatz(); }
  o.disabled = !merkGeht();
});
// Zurück-Geste oder Escape führt aus einer Unterseite erst nach vorn
blatt.addEventListener('cancel', ev => { if (ev.target === blatt && $('.zurueck')) { ev.preventDefault(); if (B) return heim(); rueckwaerts = true; if ($('[data-stufe]')) return stufe(); kontoBlatt($('[data-dimok]') ? 'seiten' : kSeite === 'merk' ? 'erinnern' : kSeite === 'vorlage' ? 'vorlagen' : kSeite === 'mail' ? 'zugang' : ['bestellen', 'geschenke'].includes(kSeite) ? 'premium' : ''); $('#titel').focus(); } });

/* ---------- Tippen ---------- */
const versuch = async (k, f, fehler) => { k.disabled = true; try { await f(); } catch (e) { if (e.name !== 'NotAllowedError') toast(e.status ? fehler : navigator.onLine ? fehler : T`Dafür brauchst du Netz.`); } finally { k.disabled = false; } };
const drin = async () => { S.da = true; await db.sync(); frische(); if (S.sprache && S.sprache !== meta('sprache').wert) db.ergaenze('meta/sprache', { wert: S.sprache }); S.sprache = null; male(); };
addEventListener('keydown', e => {
  const m = e.target.closest?.('[data-mk],[data-w]'), r = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!m) return;
  if (['Enter', ' '].includes(e.key)) { e.preventDefault(); return tippeMarke(m); }
  const l = r && 'w' in m.dataset ? [...m.closest('.btext').querySelectorAll('[data-w]')] : [], z = l[l.indexOf(m) + r]; if (!z) return;
  e.preventDefault(); m.tabIndex = -1; z.tabIndex = 0; z.focus();
});
let halten = 0, lief = false;
addEventListener('click', async ev => {
  if (lief && ev.detail && ev.target.closest('[data-e],[data-eig],#nachfrage,#fahrtein,#lupein')) { lief = false; return ev.preventDefault(); } // Loslassen nach langem Druck
  if (performance.now() - drehZeit < 350 && ev.detail && ev.target.closest('#strahl')) return ev.preventDefault(); // Loslassen nach dem Drehen
  if (ev.target === nachfrage) return nachfrage.close();
  if (ev.target === blatt && !blatt.classList.contains('konto')) return zu(); // Fläche neben dem Blatt
  const reihe = ev.target.closest('.rad > div'); if (reihe) return reihe.parentElement.scrollTo({ top: [...reihe.parentElement.children].indexOf(reihe) * REIHE, behavior: 'smooth' });
  const m = ev.target.closest('[data-mk],[data-w]'); if (m) return tippeMarke(m);
  const k = ev.target.closest('button'); if (!k) { if (S.wahl && !blatt.open && ev.target.closest('#strahl')) klappe(S.wahl); return; }
  rueckwaerts = k.classList.contains('zurueck');
  const d = k.dataset;
  if (sucheKlick(d, k)) return;
  if (d.sprache) { const im = blatt.open; waehleSprache(d.sprache); if (im) kontoBlatt(); $(`[data-sprache=${d.sprache}]`).focus(); }
  else if (d.tab) { if (S.tab === d.tab) return S.tab === 'zeit' && $('#strahl').scrollTo({ top: 1e9, behavior: 'smooth' }); zeigeTab(d.tab); }
  else if ('dreh' in d) drehe(1);
  else if (k.id === 'runter') $('#strahl').scrollTo({ top: 1e9, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  else if (krankKlick(d));
  else if (dimKlick(d, k));
  else if (d.wissen) wissenBlatt(d.wissen);
  else if ('neu' in d) neuerEintrag();
  else if ('fahrt' in d) drift();
  else if ('reden' in d) { if (frisch && ev.detail) frisch = false; else if (rede) redeFertig(); else freiStart(); }
  else if ('fuell' in d) fuelle();
  else if ('textauf' in d) textAuf();
  else if (d.mauf) { liesRaeder(); B.dran = null; Object.assign(B.buch, { wort: null, auf: B.buch.auf === d.mauf ? null : d.mauf }); zeigeFrei(); blatt.querySelector(`[data-mauf="${d.mauf}"]`).focus(); }
  else if (d.als) wortAls(d.als);
  else if ('behalt' in d) { Object.assign(B.buch, { behalten: !B.buch.behalten, hand: true }); k.setAttribute('aria-checked', B.buch.behalten); stelleFuss(); }
  else if ('buchweg' in d) buchWeg(!!d.buchweg);
  else if (d.tippauf) tippAuf(k);
  else if (d.imbuch) imTagebuch(d.imbuch);
  else if ('buchalle' in d) buchBlatt();
  else if (d.buchmehr) { const pos = $('.binnen').scrollTop; buchBlatt(+d.buchmehr); $('.binnen').scrollTop = pos; }
  // Nein heißt: nur die Wörter auf dem Gerät. Danach fragt das Feld nicht wieder, das Mikrofon und die Einstellungen schon
  else if ('freinein' in d) { db.ergaenze('meta/ki', { frei: false }); ausFrei('[name=wort]'); if (hatWort()) fuelle(); }
  else if ('wortton' in d) { if (wortFrisch && ev.detail) wortFrisch = false; else if (B.ton) stoppe(B.ton); else wortAuf(); }
  else if ('worttonweg' in d) { wortStopp(); zeigeWort(); $('[data-wortton]').focus(); }
  else if ('zupremium' in d) premiumMitEntwurf();
  else if ('wort' in d) { if (!freiAn()) { B = { ...freiLeer(), t: B.t, davor: B, mikro: d.wort === 'ton' }; freiBlatt('#titel'); } else { if (hatInhalt()) entwurf = { b: B, seit: Date.now() }; premiumBlatt('erzaehlen'); } }
  else if ('redeweg' in d) redeWeg();
  else if ('redetipp' in d) { redeWeg(); freiTippen(); }
  else if ('freija' in d) { db.ergaenze('meta/ki', { frei: true, ...(kannTon && { ton: true }) }); const { konto } = B; if (B.davor) return ausFrei(B.mikro ? '[data-wortton]' : '[name=wort]'); if (!kannTon && !konto) return freiBlatt('#freitext'); zu(); if (konto) toast(T`Frei erzählen ist an`); else redeAn(false); }
  else if ('ton' in d) { if (B.ton) tonZu(); else nimmAuf(); }
  // Einschalten führt über die Erklärung, wohin das Gesagte geht
  else if ('freium' in d) { if (freiAn()) { db.ergaenze('meta/ki', { frei: false, ton: false }); k.setAttribute('aria-checked', false); } else freiStart(true); }
  else if ('driftmond' in d) { const an = meta('start').driftmond === false; db.ergaenze('meta/start', { driftmond: an }); k.setAttribute('aria-checked', an); }
  else if ('gezeiten' in d) { const an = meta('start').gezeiten === false; db.ergaenze('meta/start', { gezeiten: an }); k.setAttribute('aria-checked', an); }
  else if ('spruch' in d) { const an = meta('start').spruch !== true; db.ergaenze('meta/start', { spruch: an }); k.setAttribute('aria-checked', an); }
  else if ('mond' in d) { const an = meta('start').mond === false; db.ergaenze('meta/start', { mond: an }); k.setAttribute('aria-checked', an); }
  // Einschalten führt über die Erklärung, was es schützt und was nicht
  else if ('privat' in d) { if (Schloss.an()) { Schloss.aus(); k.setAttribute('aria-checked', false); } else { kontoBlatt('privat'); $('#titel').focus(); } }
  else if ('privatan' in d) versuch(k, async () => {
    if (!await Schloss.kann()) return toast(T`Dieses Gerät hat keine Bildschirmsperre, die der Browser nutzen kann.`);
    if (!db.ich().name) await db.sync();
    Schloss.ein(await db.passkey(true).catch(e => { if (e.ids) return Schloss.pruefe(e.ids); throw e; }));
    if (Melden.an() && Melden.offen()) await Melden.ein(false).catch(() => {}); // wer die App verbirgt, will das Mittel nicht auf dem Sperrbildschirm
    kontoBlatt(); $('[data-privat]').focus(); toast(T`Privatmodus ist an`);
  }, T`Das hat nicht geklappt.`);
  else if (d.fzeit) { liesRaeder(); B.dran = B.dran === d.fzeit ? null : d.fzeit; if (B.zeit) { B.zeit = false; gezeigt = null; zeigeBlatt(); } else zeigeFrei(); blatt.querySelector(`[data-fzeit="${d.fzeit}"]`).focus(); }
  else if (d.fweg) { liesRaeder(); B.dran = null; B.liste.splice(+d.fweg, 1); if (B.buch) B.buch.auf = null; zeigeFrei(); $('#buchlab')?.focus({ preventScroll: true }); }
  else if (d.fsex) {
    const [i, f, w] = d.fsex.split(' '), x = B.liste[i], wert = +w || w; if (x[f] === wert) { vonHand(x, f); delete x[f]; } else vonHand(x, f, wert);
    blatt.querySelectorAll(`[data-fsex^="${i} ${f} "]`).forEach(b => { const an = b === k && !!x[f]; b.classList.toggle('on', an); b.setAttribute('aria-pressed', an); });
  }
  else if (d.fteil) { liesRaeder(); B.dran = null; const [i, n] = d.fteil.split(' '), x = B.liste[i]; vonHand(x, 'teile', x.teile.filter((_, k) => k !== +n)); if (!x.teile.length) B.liste.splice(i, 1); zeigeFrei(); }
  else if (d.am) neuerEintrag(d.am);
  else if (d.edit) bearbeite(d.edit);
  else if (d.e) klappe(d.e);
  else if (d.ktag) waehleTag(d.ktag);
  else if (d.kauf) oeffneTag(d.kauf);
  else if (d.tagwahl) { zu(); springe(d.tagwahl); }
  else if (d.monat) { blaettere(+d.monat); if (!ev.detail) (app.querySelector(`[data-monat="${d.monat}"]:not(:disabled)`) || app.querySelector('[data-monat="-1"]')).focus(); } // nach einem Tipp bliebe sonst der Rahmen stehen
  else if ('raum' in d || d.pm || d.pt) pickerKlick(d);
  else if ('zu' in d) { if (performance.now() > warnBis) zu(); }
  else if ('behalten' in d) nachfrage.close();
  else if ('frageja' in d) { nachfrage.close(); jaTun(); }
  else if (d.eigweg) { nachfrage.close(); loescheEigenes(d.eigweg); }
  else if ('ok' in d) speichere();
  else if ('jetzt' in d) { setzeRadT(new Date().toISOString()); stelleRaeder(); liesRaeder(); zeigeArt(); }
  else if ('zeit' in d) { if (B.kind === 'frei' || B.liste) { liesRaeder(); B.dran = null; gezeigt = null; } B.zeit = !B.zeit; zeigeBlatt('[data-zeit]'); if (B.zeit && !B.id) $('.binnen').scrollTop = 0; }
  else if ('aendern' in d) { B.wahl = true; zeigeBlatt('[name=sym]:checked'); }
  else if (d.sym) {
    const side = d.sym[0], name = d.sym.slice(1), an = !B.mehr.some(x => x.name === name && x.side === side);
    B.mehr = an ? [...B.mehr, { name, side, level: 2 }] : B.mehr.filter(x => x.name !== name || x.side !== side);
    k.classList.toggle('on', an); k.setAttribute('aria-pressed', an); zeigeStaerken(); if (an) $('#sagan').textContent = T`${nenne(name)}, Stärke ${T(D.stark[1])}`;
  }
  else if (d.stim) {
    const n = +d.stim; B.stim = B.stim === n && !B.id ? null : n; B.stimFest = !!B.stim; const war = B.stimStelle; B.stimStelle = null; if (war) zeigeFrei();
    blatt.querySelectorAll('[data-stim]').forEach(x => { const an = +x.dataset.stim === B.stim; x.classList.toggle('on', an); x.setAttribute('aria-pressed', an); }); stelleFuss();
  }
  else if (d.art) wechsle(d.art, d.art === 'notiz' ? '#note' : undefined);
  else if (d.vorlage) nimmVorlage(d.vorlage);
  else if ('ohne' in d) { Object.assign(B, { schutz: null, lust: null, weh: null, ohne: !B.ohne }); zeigeBlatt('[data-ohne]'); }
  else if ('heim' in d) heim();
  else if (d.abweg) { const { [d.abweg]: _, ...rest } = B.dazu; B.dazu = rest; zeigeBlatt(`.kacheln [data-art=${d.abweg}]`); }
  else if ('alle' in d) { B.alle = !B.alle; zeigeBlatt('[data-alle]'); $('.binnen').scrollTop = 0; }
  else if ('artauf' in d) { B.artAuf = true; zeigeBlatt('[name=art]:checked'); }
  else if (d.mart) { B.mart = d.mart; zeigeBlatt(`[data-mart=${d.mart}]`); stelleFuss(); }
  else if (d.zusupp) { const n = d.zusupp; merkeMittel(n, 'supp'); zeigeBlatt('#titel'); toast(T`${n} ist jetzt ein Supplement`, T`Rückgängig`, () => { merkeMittel(n, 'med'); if (B?.kind === 'supp') zeigeBlatt('#titel'); }); }
  else if ('neumed' in d) { Object.assign(B, { neuMed: true, name: '', dose: '' }); zeigeBlatt('#med'); }
  else if (d.aktiv) { const x = aktivListe().find(x => x.name === d.aktiv), an = B.neuAktiv || B.name !== d.aktiv; Object.assign(B, { neuAktiv: false, name: an ? d.aktiv : '', ...(!B.id && !B.minFest && { min: an && x?.min || null }) }); zeigeBlatt(`[data-aktiv="${CSS.escape(d.aktiv)}"]`); }
  else if ('neuaktiv' in d) { Object.assign(B, { neuAktiv: true, name: '', ...(!B.id && !B.minFest && { min: null }) }); zeigeBlatt('[name=aname]'); }
  else if (d.min) { B.min = B.min === +d.min ? null : +d.min; B.minFest = !!B.min; const f = blatt.querySelector('[name=min]'); if (f) f.value = ''; zeigeDauer('[data-min]', B.min); stelleFuss(); }
  else if (d.fmin) { const [i, n] = d.fmin.split(' '), x = B.liste[i], f = blatt.querySelector(`[name=fmin${i}]`); vonHand(x, 'min', x.min === +n ? null : +n); if (f) f.value = ''; zeigeDauer(`[data-fmin^="${i} "]`, x.min); stelleFuss(); }
  else if (d.sex) {
    const [f, w] = d.sex.split(' '), wert = +w || w; B[f] = B[f] === wert ? null : wert; B.ohne = false; const o = $('[data-ohne]'); o?.classList.remove('on'); o?.setAttribute('aria-pressed', false);
    blatt.querySelectorAll(`[data-sex^="${f} "]`).forEach(x => { const an = x === k && !!B[f]; x.classList.toggle('on', an); x.setAttribute('aria-pressed', an); }); stelleFuss();
  }
  else if (d.ohr) diktiere(d.ohr);
  else if (d.ohrja) diktiere(d.ohrja, true);
  else if ('ohrnein' in d) $('#ohrfrage').remove();
  else if ('teilen' in d) zerlege(0);
  else if (d.teilweg) { const w = alleTeile()[d.teilweg].toLowerCase(), ohne = l => (l || []).filter(x => x.toLowerCase() !== w); B.teile = ohne(B.teile); B.extra = ohne(B.extra); B.gekuerzt = true; if (!alleTeile().length) { B.name = ''; const f = blatt.querySelector('[name=name]'); if (f) f.value = ''; } zeigeTeile(); }
  else if ('teilneu' in d) { B.neuTeil = true; zeigeTeile(); blatt.querySelector('[name=teil]').focus(); }
  else if (d.frei) { B.frei = { ...(B.id ? {} : B.frei), ...Object.fromEntries([...d.frei].map(s => [s, { name: '', side: s, level: 2 }])) }; zeigeBlatt(`[name=frei-${d.frei[0]}]`); }
  else if (d.iss) { const l = B.extra || []; B.extra = l.includes(d.iss) ? l.filter(x => x !== d.iss) : [...l, d.iss]; zeigeTeile(); }
  else if ('weg' in d && B?.kind === 'frei') buchWeg();
  else if ('weg' in d) { const { id, ...x } = log().find(e => e.id === B.id) || {}; B = null; zu(); S.wahl = null; if (id) { db.loesche('log/' + id); toast(T`Gelöscht`, T`Rückgängig`, () => db.setze('log/' + id, x)); } }
  else if (d.periode) { B.periode = B.periode ? null : d.periode; k.classList.toggle('on', !!B.periode); k.setAttribute('aria-pressed', !!B.periode); stelleFuss(); }
  else if ('termin' in d) { terminBlatt(d.termin); $(`.rueck [data-termin=${terminSpanne}]`)?.focus({ preventScroll: true }); }
  else if ('drucken' in d) druckeTermin();
  else if (d.rueckan) { merkeRueck(); zeitstrahl(); R = null; rueckBlatt(d.rueckan === 'zyklus' ? 'zyklus' : 'woche'); }
  else if ('musteran' in d || 'musterweg' in d) {
    const auf = 'musteran' in d; if (musterOffen()) merkeMuster(musterNeu.stand); musterNeu = null; zeitstrahl();
    if (auf) { R = null; rueckBlatt('woche'); } else $('[data-neu]')?.focus({ preventScroll: true });
  }
  else if ('einbauan' in d || 'einbauweg' in d) { merkeEinbau(); if ('einbauan' in d && einbau) { einbau.prompt(); einbau = null; } zeitstrahl(); $('[data-neu]')?.focus({ preventScroll: true }); }
  else if ('tippweg' in d || d.tippan) {
    const weg = d.tippan && uebernimm(d.tippan); db.ergaenze('meta/tipps', { zu: heute() }); zeitstrahl(); $('[data-neu]')?.focus({ preventScroll: true });
    if (weg) toast(T`Erinnerung übernommen`, T`Rückgängig`, () => { weg(); if (S.tab === 'zeit') zeitstrahl(); });
  }
  else if (d.testan || d.testweg) { db.ergaenze('meta/ki', { testkarte: { [d.testan || d.testweg]: true } }); zeitstrahl(); if (d.testan) premiumBlatt(); else $('[data-neu]')?.focus({ preventScroll: true }); }
  else if ('rueckweg' in d) { merkeRueck(); zeitstrahl(); $('[data-neu]')?.focus({ preventScroll: true }); }
  else if (d.mittel) {
    const m = chipMittel()[+d.mittel], an = m && !mittelAn(m), art = m && mittelArt(m.name), { [art]: _, ...rest } = B.dazu || {};
    if (m) { B.dazu = an ? { ...rest, [art]: { ...LEER(), name: m.name, dose: m.dose } } : rest; zeigeBlatt(`[data-mittel="${d.mittel}"]`); }
  }
  else if ('wiegestern' in d) {
    const g = D.wieTag(log(), Z.plus(heute(), -1));
    if (g) { B.stim ||= g.stim; B.mehr = g.mehr.filter(x => !versteckt(x.side + x.name)); if (g.med && !versteckt(mittelArt(g.med.name))) B.dazu = { ...B.dazu, [mittelArt(g.med.name)]: { ...LEER(), name: g.med.name, dose: g.med.dose } }; zeigeBlatt('[data-ok]'); }
  }
  else if ('rueck' in d) { if (!d.rueck) R = null; rueckBlatt(d.rueck || 'woche'); if (d.rueck) $(`.rueck [data-rueck=${d.rueck}]`)?.focus({ preventScroll: true }); }
  else if (d.tipps) { db.ergaenze('meta/ki', { tipps: d.tipps === '1' }); R.stand = ''; R.tipps = null; if (d.tipps === '1' && !basis()) holeTipps(R.z); else { if (d.tipps !== '1') db.merkeTipps(null); zeigeTipps(); } }
  else if ('tippneu' in d) { const r = rueckDaten(); holeTipps([...r.zeilen, ...r.ausblick], true); }
  else if (d.aus) { const an = meta('aus')[d.aus] === true; db.ergaenze('meta/aus', { [d.aus]: an ? null : true }); if (k.role === 'switch') k.setAttribute('aria-checked', an); else { k.classList.toggle('on', an); k.setAttribute('aria-pressed', an); } }
  else if (d.eigneu) { kNeu = d.eigneu; kontoBlatt('auswahl'); $('[name=eigenneu]').focus(); }
  else if ('unslipkrank' in d) { const krank = !meta('unslip').krank; db.ergaenze('meta/unslip', { krank }); k.setAttribute('aria-checked', krank); }
  else if ('unslip' in d) { const an = !mitUnslip(); S.wahl = null; db.ergaenze('meta/unslip', { an }); kontoBlatt(syncStand('unslip') ? 'unslip' : ''); ($('[data-unslip]') || $('#titel')).focus(); }
  // Eingeschaltet geht es gleich zur Periode, ohne sie gibt es keine Phasen
  else if ('zyklusUm' in d) { const an = !mitZyklus(); db.ergaenze('meta/zyklus', { an }); if (an) zyklusBlatt(); else { kontoBlatt(); $('[data-zyklus-um]').focus(); } }
  else if ('himmel' in d) himmelBlatt();
  else if ('zyklus' in d) zyklusBlatt();
  else if ('stufe' in d) stufe();
  // An ist der Schalter erst nach dem Einschalten auf der Seite, aus erst nach der Auswahl in der Rückfrage
  else if ('schwangerUm' in d) { if (lauf()) endeFrage(); else schwangerAn(); }
  else if ('schwanger' in d) schwangerBlatt();
  else if ('saendern' in d) schwangerAn();
  else if (d.sart) { N.art = d.sart; N.offen = !N[N.art]; anBlatt(`[data-sart=${d.sart}]`); }
  else if ('sdat' in d) { N.offen = true; anBlatt('#picker button:not(:disabled)'); }
  else if ('san' in d) { const neu = !N.an; db.ergaenze('meta/schwanger', { lauf: { termin: neuerTermin() } }); if (neu) { zu(); toast(T`Der Modus ist an`); } else schwangerBlatt(); }
  else if (d.sende) {
    const frage = nachfrage.open; nachfrage.close();
    if (d.sende === 'da') endeTag(null, frage ? kontoBlatt : schwangerBlatt); else if (d.sende === 'ende') endeBlatt(beende(heute())); else { beende(); zu(); }
  }
  else if ('stag' in d) { if (d.stag) { db.ergaenze('meta/schwanger', { vorbei: { [d.stag]: { ende: P.von } } }); endeBlatt(d.stag); } else { beende(P.von); zu(); } }
  else if (d.sdatum) endeTag(d.sdatum);
  else if (d.saus) { const im = $('#titel').textContent === T`Der Modus ist aus`, x = meta('schwanger').vorbei[d.saus]; db.ergaenze('meta/schwanger', { vorbei: { [d.saus]: { aus: x.aus ? null : true } } }); if (im) endeBlatt(d.saus); else frueherNeu(); }
  else if (d.sweg) { const x = meta('schwanger').vorbei[d.sweg]; db.ergaenze('meta/schwanger', { vorbei: { [d.sweg]: null } }); frueherNeu(); toast(T`Gelöscht`, T`Rückgängig`, () => { db.ergaenze('meta/schwanger', { vorbei: { [d.sweg]: x } }); if (blatt.open) frueherNeu(); }); }
  else if (d.zyklusAn) { db.ergaenze('meta/zyklus', { an: d.zyklusAn === '1' }); if (d.zyklusAn === '1') zyklusBlatt(); else if (profil) kontoBlatt(); else zu(); }
  else if ('psave' in d) { merkePeriode(P.von, P.raum ? P.bis : null); zyklusBlatt(); toast(T`Gespeichert`); }
  else if (d.pweg) { const alt = perioden()[d.pweg]; db.ergaenze('meta/perioden', { [d.pweg]: null }); zyklusBlatt(); toast(T`Gelöscht`, T`Rückgängig`, () => { db.ergaenze('meta/perioden', { [d.pweg]: alt }); if (blatt.open) zyklusBlatt(); }); }
  else if ('ja' in d) { merkePeriode(P.von, P.raum ? P.bis : null); P = null; db.ergaenze('meta/zyklus', { an: true }); }
  else if ('nein' in d) { P = null; db.ergaenze('meta/zyklus', { an: false }); }
  else if ('melden' in d) versuch(k, async () => {
    const an = Melden.an();
    if (an) await Melden.aus(); else if (!await Melden.ein()) return toast(T`Dein Gerät lässt keine Mitteilungen zu. Erlaube sie in den Einstellungen.`);
    kontoBlatt('erinnern'); $('[data-melden]').focus();
    if (!an) toast(await Melden.teste() ? T`Eine Testnachricht ist unterwegs.` : T`Eingeschaltet, aber der Test ging nicht raus.`);
  }, T`Das hat nicht geklappt.`);
  else if (d.meldeart) versuch(k, async () => { await Melden.ein(d.meldeart === '1'); kontoBlatt('erinnern'); $(`[data-meldeart="${d.meldeart}"]`).focus(); }, T`Das hat nicht geklappt.`);
  else if (d.genommen) beantworte(d.genommen, 'genommen');
  else if (d.mahn) oeffneMahn(d.mahn);
  else if (d.nachtragen) trageNach(d.nachtragen);
  else if (d.spaeter) beantworte(d.spaeter, 'spaeter');
  else if (d.heutenicht) beantworte(d.heutenicht, 'nicht');
  else if (d.vorschlag) {
    const weg = uebernimm(d.vorschlag); kontoBlatt('erinnern'); $('#titel').focus();
    if (weg) toast(T`Erinnerung übernommen`, T`Rückgängig`, () => { weg(); if (blatt.open && kSeite === 'erinnern' && !B) kontoBlatt('erinnern'); });
  }
  else if ('merk' in d) { const x = Erinnern.liste(meta('erinnern')).find(x => x.id === d.merk); M = neueErinnerung(x); zeigeMerk(x ? '#titel' : '#merkname'); }
  else if (d.merkvor) { if (M.art !== 'med') M.name = k.textContent; else { const e = zuletzt('med', 5)[d.merkvor]; M.name = e.name; M.dose = e.dose || ''; } zeigeMerk(`[data-merkvor="${d.merkvor}"]`); }
  else if (d.merkart) { M.art = d.merkart; zeigeMerk(`[data-merkart=${d.merkart}]`); }
  else if (d.merkwann) { M.wann = WANN()[d.merkwann]; zeigeMerk(`[data-merkwann="${d.merkwann}"]`); }
  else if ('vor' in d) { V = { name: '', text: '', ...vorlagen().find(x => x.id === d.vor) }; kontoBlatt('vorlage'); $(V.id ? '#titel' : '#vorname').focus(); }
  else if ('vorok' in d) merkeVorlage();
  else if ('vorweg' in d) {
    const { id, ...x } = vorlagen().find(x => x.id === V.id) || {}, neu = () => { if (blatt.open && kSeite === 'vorlagen' && !B) kontoBlatt('vorlagen'); };
    if (id) db.loesche('meta/' + id); kontoBlatt('vorlagen'); $('#titel').focus(); if (id) toast(T`Gelöscht`, T`Rückgängig`, () => { db.setze('meta/' + id, x); neu(); });
  }
  else if ('merkok' in d) merkeErinnerung();
  else if ('merkweg' in d) {
    const { id } = M, x = meta('erinnern')[id], neu = () => { if (blatt.open && kSeite === 'erinnern' && !B) kontoBlatt('erinnern'); };
    db.ergaenze('meta/erinnern', { [id]: null }); kontoBlatt('erinnern'); $('#titel').focus(); toast(T`Gelöscht`, T`Rückgängig`, () => { db.ergaenze('meta/erinnern', { [id]: x }); neu(); });
  }
  else if (d.konto === 'premium') premiumBlatt();
  else if ('einloesen' in d) {
    const f = blatt.querySelector('[name=geschenk]'); if (!f.value.trim()) return f.focus();
    k.disabled = true; try { kPrem = await db.loeseEin(f.value); kGeschenk = false; kontoBlatt('premium'); $('.binnen').scrollTop = 0; $('#titel').focus(); toast(T`Premium ist an`); } catch (e) { k.disabled = false; toast(codeFehler(e)); }
  }
  else if ('gneu' in d) versuch(k, async () => { gCode = (await db.schenke(gTage)).code; if (kSeite === 'geschenke') { kontoBlatt('geschenke'); $('.codebox').scrollIntoView({ block: 'center' }); } }, T`Das hat nicht geklappt.`);
  else if ('gkopier' in d) navigator.clipboard.writeText(codeText(gCode)).then(() => toast(T`Kopiert`), () => toast(T`Bitte von Hand markieren`));
  else if ('gzurueck' in d) { erstFragen(T`Offene Codes zurückziehen?`, T`Sie lassen sich dann nicht mehr einlösen. Eingelöste gelten weiter.`, T`Zurückziehen`, () => versuch(k, async () => { await db.schenkeZurueck(); gCode = null; kontoBlatt('geschenke'); toast(T`Offene Codes gelten nicht mehr`); }, T`Das hat nicht geklappt.`)); }
  else if ('nachsehen' in d) { k.disabled = true; await nachKauf(); }
  else if ('bestellen' in d) { W = { email: '', alter: false, land: false, ...W, plan: blatt.querySelector('[name=plan]:checked').value }; kontoBlatt('bestellen'); $('#titel').focus(); }
  else if ('kaufen' in d) { k.disabled = true; try { await bestelle(); } catch (e) { toast(kaufFehler(e)); if (['preis', 'schon da'].includes(e.message)) premiumBlatt(); else k.disabled = false; } }
  else if ('konto' in d) { gCode = null; kontoBlatt(d.konto); if (d.konto === 'zugang') ladeWege(); $('#titel').focus(); }
  else if ('passkey' in d) versuch(k, async () => { if (!db.ich().name) await db.sync(); const neu = await db.passkey().catch(e => { if (!e.ids) throw e; }); Anmelden.merkePasskey?.(); toast(neu ? T`Passkey eingerichtet` : T`Dieses Gerät hat schon einen Passkey`); }, T`Nicht eingerichtet. Deine anderen Wege gehen weiterhin.`);
  else if (d.anbieter) {
    nachfrage.close();
    const name = T(Anmelden.NAMEN[d.anbieter]);
    if (kWege.wege.includes(d.anbieter)) erstFragen(T`${name} trennen?`, T`Danach kannst du dich damit nicht mehr anmelden.`, T`Trennen`, () => wegeVersuch(k, async () => { kWege = await db.trenne(d.anbieter); kontoBlatt('zugang'); toast(T`Getrennt`); }));
    else if (d.anbieter === 'email') { kontoBlatt('mail'); $('#titel').focus(); }
    else wegeVersuch(k, async () => { const url = await db.verbinde(d.anbieter); Schloss.gleichWieder(); location.href = url; });
  }
  else if ('nochmal' in d) los();
  else if ('einbau' in d) { einbau.prompt(); einbau = null; zu(); }
  else if ('andere' in d) erstFragen(T`Andere Geräte abmelden?`, T`Du musst dich dort neu anmelden. Auch alle Passkeys werden entfernt.`, T`Andere Geräte abmelden`, () => versuch(k, async () => { await db.andereAbmelden(); toast(T`Andere Geräte sind abgemeldet`); }, T`Das hat nicht geklappt.`));
  else if ('sichern' in d) versuch(k, async () => { const a = document.createElement('a'); a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(await db.sicherung(), null, 1)); a.download = `symptide-${heute()}.json`; a.click(); }, T`Das hat nicht geklappt.`);
  else if ('alles' in d) erstFragen(T`Alle Einträge löschen?`, db.ich().id ? T`Alle Einträge gehen, hier und auf dem Server. Das lässt sich nicht zurückholen.` : T`Alle Einträge auf diesem Gerät gehen. Das lässt sich nicht zurückholen.`, T`Alle Einträge löschen`, () => versuch(k, async () => { const da = await db.allesLoeschen(); vergissMuster(); if (da) { zu(); await los(); } else tuer(); toast(T`Alles gelöscht`); }, T`Das hat nicht geklappt.`), true);
  else if ('kontoweg' in d) ladeVertrag(true).then(() => { erstFragen(T`Konto löschen?`, `${kontoWeg()}. ${T`Das lässt sich nicht zurückholen.`}`, T`Konto löschen`, () => versuch(k, async () => { await db.kontoLoeschen(); vergissMuster(); tuer(); toast(T`Dein Konto ist gelöscht`); }, T`Das hat nicht geklappt.`), true); });
  else if ('einwilligen' in d) versuch(k, async () => {
    // Lokal kann die Anmeldung inzwischen abgelaufen sein
    try { await db.einwilligen(FASSUNG); } catch (e) { if (!db.lokal() || e.status !== 401) { S.halb = db.lokal(); throw e; } S.will = false; male(); kontoBlatt('anmelden'); return $('#titel').focus(); }
    S.will = S.halb = false; male();
  }, T`Das hat nicht geklappt.`);
  else if ('verbja' in d || 'verbnein' in d) versuch(k, () => antworteVerb('verbja' in d), T`Das hat nicht geklappt.`);
  else if (d.trenneapp) { const n = APPS[d.trenneapp]; erstFragen(T`${n} trennen?`, T`Was schon da ist, bleibt.`, T`Trennen`, () => versuch(k, async () => { await db.trenneApp(d.trenneapp); kontoBlatt(); $('#titel').focus(); toast(T`Getrennt. Was schon da ist, bleibt.`); }, T`Das hat nicht geklappt.`)); }
  else if ('willnicht' in d) { S.will = false; male(); toast(S.halb ? T`Das Speichern wurde unterbrochen, ein Teil kann schon auf dem Server liegen. Schalte es ein und wieder aus, um ihn dort zu löschen.` : T`Deine Einträge bleiben auf diesem Gerät`); }
  else if ('ohnekonto' in d) ohneKonto();
  else if ('zurtuer' in d) los();
  else if ('lokalstart' in d) versuch(k, async () => { db.ohneKonto(); await los(); if (S.sprache) { db.ergaenze('meta/sprache', { wert: S.sprache }); S.sprache = null; } }, T`Das hat nicht geklappt.`);
  // Wusste die Seite noch nichts vom Vertrag, zeigt sie erst die Warnung, der zweite Tipp gilt dann
  else if ('lokalan' in d) versuch(k, async () => { const vorher = kVertrag || kUnklar; await ladeVertrag(true); if ((kVertrag || kUnklar) && !vorher) return; await db.nurLokal(); S.wahl = null; zu(); app.innerHTML = ''; male(); toast(T`Deine Einträge liegen nur noch auf diesem Gerät`); }, T`Das hat nicht geklappt. Deine Einträge sind noch da.`);
  // Ausschalten führt über die Erklärung, was mit den Einträgen passiert. Einschalten über die Einwilligung. Den Schalter gibt es nur mit Konto
  else if ('abgleich' in d) { if (!db.lokal()) { kontoBlatt('lokal'); $('#titel').focus(); } else { S.will = true; zu(); male(); } }
  else if ('raus' in d) {
    // Wer sich aussperren würde, kann gleich hier einen Weg verbinden
    if (ohneWeg() && !('rausja' in d)) return rueckfrage(T`Ohne Weg zurück abmelden?`, T`Verbinde erst einen Weg. Sonst kommst du nicht mehr in dein Konto.`, `${wegeBlock(h => `<div class="card block">${h}</div>`)}<button type="button" class="btn" data-behalten>${T`Angemeldet bleiben`}</button><button type="button" class="btn2 warn" data-raus data-rausja>${T`Trotzdem abmelden`}</button>`);
    nachfrage.close();
    if (db.offen()) await db.sync();
    if (db.offen()) return toast(T`Es gibt Einträge, die noch auf Netz warten.`);
    versuch(k, async () => { await db.abmelden(); vergissMuster(); vertragWeg(); if (!db.lokal()) return tuer(); zu(); male(); toast(T`Abgemeldet. Deine Einträge bleiben auf diesem Gerät.`); }, T`Das hat nicht geklappt.`);
  }
});
addEventListener('submit', ev => ev.preventDefault());
// Langer Druck auf einen Eintrag öffnet das Bearbeiten, außer bei der Stimmung. Sie klappt nur beim Antippen auf, der Stift steht dann daneben
let start = null;
app.addEventListener('pointerdown', ev => {
  const e = ev.target.closest('[data-e]'); lief = false; if (!e || ev.button || !D.haltbar(log().find(x => x.id === e.dataset.e))) return;
  start = [ev.clientX, ev.clientY]; e.classList.add('halt');
  halten = setTimeout(() => { lief = true; navigator.vibrate?.(12); e.classList.remove('halt'); bearbeite(e.dataset.e); }, 480);
});
// Langer Druck auf den Mond oben rechts zeigt die Mondphasen. Derselbe Weg steht in den Einstellungen unter Darstellung, ohne langes Drücken
app.addEventListener('pointerdown', ev => {
  const e = ev.target.closest('.ich'); if (!e || ev.button) return;
  start = [ev.clientX, ev.clientY]; e.classList.add('halt');
  halten = setTimeout(() => { lief = true; navigator.vibrate?.(12); los_(); kontoBlatt('mond', true); }, 480);
});
app.addEventListener('contextmenu', ev => { if (ev.target.closest('.ich')) ev.preventDefault(); });
// Drift und Suche zeigen nur ihr Zeichen. Langer Druck zeigt den Namen, ohne etwas zu öffnen, und kurz nach dem Loslassen geht er wieder
let wortWeg = 0;
app.addEventListener('pointerdown', ev => {
  const k = ev.target.closest('#fahrtein,#lupein'); if (!k || ev.button) return;
  start = [ev.clientX, ev.clientY];
  halten = setTimeout(() => {
    lief = true; navigator.vibrate?.(12); clearTimeout(wortWeg); app.querySelectorAll('.mitwort').forEach(x => x.classList.remove('mitwort')); k.classList.add('mitwort');
    const los = () => { for (const w of ['pointerup', 'pointercancel']) removeEventListener(w, los); wortWeg = setTimeout(() => k.classList.remove('mitwort'), 1500); };
    for (const w of ['pointerup', 'pointercancel']) addEventListener(w, los);
  }, 420);
});
app.addEventListener('contextmenu', ev => { if (ev.target.closest('#fahrtein,#lupein')) ev.preventDefault(); });
// Langer Druck auf ein eigenes Symptom fragt nach, ob es aus der Auswahl soll. Einträge im Zeitstrahl bleiben
blatt.addEventListener('pointerdown', ev => {
  const e = ev.target.closest('[data-eig]'); lief = false; if (!e || ev.button) return;
  start = [ev.clientX, ev.clientY]; e.classList.add('halt');
  halten = setTimeout(() => { lief = true; navigator.vibrate?.(12); los_(); frageNach(e.dataset.eig); }, 550);
});
nachfrage.addEventListener('pointerdown', () => { lief = false; });
// Kurze Rückfrage als kleines Blatt über dem, was gerade offen ist
function rueckfrage(titel, text, knoepfe) {
  nachfrage.innerHTML = `<h2 class="h2" id="fragetitel" tabindex="-1">${titel}</h2><p class="cap">${text}</p>${knoepfe}`;
  nachfrage.showModal(); $('#fragetitel').focus();
}
// Vor dem Trennen und Löschen: tun läuft erst nach dem Ja. endgueltig: Was weg ist, kommt nicht wieder, der auffällige Knopf ist dann der sichere
let jaTun = null;
function erstFragen(titel, text, ja, tun, endgueltig) {
  jaTun = tun;
  rueckfrage(titel, text, endgueltig ? `<button type="button" class="btn" data-behalten>${T`Abbrechen`}</button><button type="button" class="btn2 warn" data-frageja>${ja}</button>` : `<button type="button" class="btn" data-frageja>${ja}</button><button type="button" class="btn2" data-behalten>${T`Abbrechen`}</button>`);
}
function frageNach(eig) {
  rueckfrage(T`„${E(nenne(eig.slice(1)))}“ löschen?`, T`Es verschwindet nur aus der Auswahl. Was du schon eingetragen hast, bleibt.`, `<button type="button" class="btn" data-eigweg="${E(eig)}">${T`Löschen`}</button><button type="button" class="btn2" data-behalten>${T`Behalten`}</button>`);
}
function loescheEigenes(eig) {
  const side = eig[0], name = eig.slice(1), aus = !!meta('aus')[eig], neu = () => { if (blatt.open && B?.kind === 'symptom') zeigeBlatt(); else if (blatt.open && !B && kSeite === 'auswahl') kontoBlatt('auswahl'); };
  if (B?.mehr) B.mehr = B.mehr.filter(x => x.name !== name || x.side !== side);
  db.ergaenze('meta/eigene', { [name]: null }); if (aus) db.ergaenze('meta/aus', { [eig]: null }); neu();
  toast(T`„${nenne(name)}“ gelöscht`, T`Rückgängig`, () => { db.ergaenze('meta/eigene', { [name]: side }); if (aus) db.ergaenze('meta/aus', { [eig]: true }); neu(); });
}
blatt.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-eig]')) ev.preventDefault(); });
const los_ = () => { clearTimeout(halten); start = null; document.querySelector('.halt')?.classList.remove('halt'); };
addEventListener('pointermove', ev => { if (start && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 9) los_(); });
addEventListener('pointerup', los_); addEventListener('pointercancel', los_);
app.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-e]')) ev.preventDefault(); });
// Mikrofon halten wie bei Sprachnachrichten. Kurz angetippt läuft die Aufnahme weiter, bis zum nächsten Antippen
app.addEventListener('pointerdown', ev => {
  if (!ev.target.closest('[data-reden]')) return; frisch = false;
  if (ev.button || rede || !kannTon || !freiAn() || uebrig('erzaehlen') < 1) return;
  frisch = true; druck = { seit: Date.now(), x: ev.clientX, y: ev.clientY }; redeAn(true);
});
const losgelassen = fertig => { const d = druck; druck = null; if (!d || !rede) return; if (fertig && rede.phase === 'hoert' && Date.now() - d.seit > 400) redeFertig(); else if (rede.haelt) { rede.haelt = false; zeigeRede(); } };
addEventListener('pointerup', () => losgelassen(true)); addEventListener('pointercancel', () => losgelassen(false));
addEventListener('pointermove', ev => { if (druck && Math.hypot(ev.clientX - druck.x, ev.clientY - druck.y) > 90) { druck = null; redeWeg(); toast(T`Verworfen`); } });
app.addEventListener('contextmenu', ev => { if (ev.target.closest('[data-reden]')) ev.preventDefault(); });
// Dasselbe am Textfeld im Eintragen-Blatt
let wortDruck = null, wortFrisch = false;
blatt.addEventListener('pointerdown', ev => {
  if (!ev.target.closest('[data-wortton]')) return; wortFrisch = false;
  if (ev.button || nimmtAuf() || B.wstand === 'laeuft') return;
  wortFrisch = true; wortDruck = { seit: Date.now(), x: ev.clientX, y: ev.clientY }; wortAuf();
});
addEventListener('pointerup', () => { const d = wortDruck; wortDruck = null; if (d && B?.ton && B.wstand === 'hoert' && Date.now() - d.seit > 400) stoppe(B.ton); });
addEventListener('pointercancel', () => { wortDruck = null; });
addEventListener('pointermove', ev => { if (wortDruck && Math.hypot(ev.clientX - wortDruck.x, ev.clientY - wortDruck.y) > 90) { wortDruck = null; if (B?.mehr && nimmtAuf()) { wortStopp(); zeigeWort(); toast(T`Verworfen`); } } });
blatt.addEventListener('contextmenu', ev => { if (ev.target.closest('.wortton')) ev.preventDefault(); });
// Kalender wischen
let wisch = null;
app.addEventListener('touchstart', ev => { wisch = ev.target.closest('.kal') ? [ev.touches[0].clientX, ev.touches[0].clientY] : null; }, { passive: true });
app.addEventListener('touchend', ev => { if (!wisch) return; const x = ev.changedTouches[0].clientX - wisch[0], y = ev.changedTouches[0].clientY - wisch[1]; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) blaettere(x > 0 ? -1 : 1); }, { passive: true });
// Blatt am Griff nach unten ziehen
let zug = null;
blatt.addEventListener('pointerdown', ev => { if (ev.target.closest('.griff')) { zug = ev.clientY; blatt.setPointerCapture(ev.pointerId); blatt.style.transition = 'none'; } });
blatt.addEventListener('pointermove', ev => { if (zug !== null) blatt.style.transform = `translateY(${Math.max(0, ev.clientY - zug)}px)`; });
const zugEnde = ev => { if (zug === null) return; const w = ev.clientY - zug; zug = null; blatt.style.transition = blatt.style.transform = ''; if (w > 90) zu(); };
blatt.addEventListener('pointerup', zugEnde); blatt.addEventListener('pointercancel', zugEnde);
// Bildschirmtastatur: Knopf darüber halten
visualViewport?.addEventListener('resize', () => { document.documentElement.style.setProperty('--tast', Math.max(0, innerHeight - visualViewport.height) + 'px'); document.documentElement.classList.toggle('tippt', innerHeight - visualViewport.height > 120); if (blatt.open) document.activeElement?.scrollIntoView?.({ block: 'nearest' }); });

document.addEventListener('visibilitychange', () => { if (!document.hidden && S.da) frische(); });
// Die Uhr läuft mit
let minute = '', tagJetzt = heute();
setInterval(() => {
  const jetzt = uhr(new Date()); if (jetzt === minute || document.hidden) return; minute = jetzt;
  if (S.da && nacht()) male(); if ($('#nstatus')) $('#nstatus').textContent = nachtSatz();
  if (S.da) { meer(); document.querySelectorAll('.ich').forEach(x => { x.innerHTML = ichInnen(); }); }
  if (tagJetzt !== heute()) { tagJetzt = heute(); mondNeu(); return male(); }
  if (!S.da || S.tab !== 'zeit' || !$('#jetzt')) return;
  $('#jetzt').textContent = T`Jetzt` + ' · ' + jetzt;
  const l = log().findLast(e => new Date(e.t) <= Date.now()), p = l ? (Date.now() - new Date(l.t)) / 6e4 : 0;
  if (p >= 60 !== zacke || mahnInnen() !== mahnStand || tippJetzt()?.id !== tippStand) zeitstrahl(); else { merkeTipp(); if ($('#pause')) $('#pause').textContent = dauer(p); }
}, 1000);

// Bei jedem Zurückkommen fragt der Abgleich den Server, auch vor der Anmeldung. Steht die Tür schon da, bleibt sie, wie sie ist:
// Neu gezeichnet wäre das Feld für den Code weg, während man ihn in der Mail nachliest
const abgemeldet = () => { if (S.da || !$('.tor form, [data-lokalstart]')) tuer(); };
async function los(hinweis = '') {
  const r = await db.start(abgemeldet);
  if (r) { S.da = true; male(); frische(); } else tuer(r !== null, hinweis);
}
// Nach einer neuen Anmeldung geht der Privatmodus aus: Wer sie braucht, dem fehlt der Passkey, und sonst stünde man jedes Mal wieder davor
async function neuAngemeldet() {
  Schloss.aus();
  if (db.ich().id !== S.wer) return location.reload();
  await drin(); Schloss.oeffne(); toast(T`Privatmodus ist aus`); ausKauf(); ausMitteilung();
}
// Zurück von Google oder Apple steht in der Adresse, wie es ausging. Entsperren darf das nur, wenn der Server die frische Anmeldung bestätigt
async function anfang() {
  const suche = new URLSearchParams(location.search), grund = suche.get('login'), gekauft = suche.get('premium'); let hinweis = liesVerb();
  if (gekauft) history.replaceState(null, '', '/');
  if (grund) {
    history.replaceState(null, '', '/'); hinweis = grund === 'ok' ? '' : Anmelden.meldung(grund) || '';
    if (grund === 'ok') { const war = Schloss.an(); if (await db.zurueck().catch(e => { if (e.message === 'fremd') hinweis = Anmelden.fehlerText(e); return false; })) { Schloss.aus(); if (war) toast(T`Privatmodus ist aus`); } S.will = db.lokal() && !hinweis && 'neu'; }
  }
  const selbst = Schloss.start({ offen: () => { himmelJetzt = ''; male(); ausKauf(); ausMitteilung(); ladeNeu(); pruefeMuster(); }, neu: neuAngemeldet });
  S.mond = !selbst && !grund && !gekauft && !verbinde();
  // Liegt hier keine Kopie, dauert es bis zur Antwort des Servers. So lange hängt der Mond schon da
  if (S.mond) setTimeout(() => { if (S.mond && !S.da && !Schloss.zu()) Startbild.an(); });
  db.beobachte(male); await los(hinweis);
  if (hinweis && S.da) toast(hinweis);
  S.gekauft = gekauft; ausKauf();
  ausMitteilung(); pruefeMuster();
  if (S.kurz && S.da && !Schloss.zu() && !blatt.open && (db.lokal() || db.ich().einwilligung !== false)) { S.kurz = false; neuerEintrag(); }
}
// Kommt aus sw.js, wenn jemand auf eine Mitteilung tippt: als Anker bei einer neuen Seite, als Nachricht bei einer offenen
// Eine Adresse kann jede fremde Seite verlinken, darum öffnet der Anker nur die Karten. Abhaken kann allein die Nachricht von sw.js
if (new URLSearchParams(location.search).get('store') === 'play') { merkeLaden(); history.replaceState(null, '', '/' + location.hash); }
if (location.hash === '#erinnerung') { S.push = true; history.replaceState(null, '', '/' + location.search); }
// Kurzbefehl am App-Symbol (manifest.webmanifest, shortcuts): öffnet gleich das Blatt zum Eintragen
if (location.hash === '#eintragen') { S.kurz = true; history.replaceState(null, '', '/' + location.search); }
S.tab = tabAusAnker();
navigator.serviceWorker?.addEventListener('message', e => {
  const d = e.data, haken = d?.art === 'erledigt' && typeof d.id === 'string' && typeof d.um === 'string' && typeof d.tag === 'string';
  // Ein wartender Haken geht nicht verloren, wenn danach nur der Wunsch kommt, die Karten zu sehen
  if (d === 'erinnerung' || haken) { if (haken) S.push = { id: d.id, um: d.um, tag: d.tag }; else if (typeof S.push !== 'object') S.push = true; ausMitteilung(); }
});
anfang();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');

// Neue Version: Eine installierte App lädt beim Zurückkommen nicht neu. Darum dann nachsehen und neu laden, sobald nichts offen ist
const DATEIEN = ['/', ...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(x => x.getAttribute('src') || x.getAttribute('href'))];
const marke = l => l.every(r => r?.ok && r.headers.get('etag')) ? l.map(r => r.headers.get('etag').replace('W/', '')).join() : '';
// Die Kopie im Cache ist die Version, die gerade läuft: der Service Worker legt sie beim Laden ab
let laeuft = globalThis.caches ? Promise.all(DATEIEN.map(f => caches.match(f))).then(marke, () => '') : '', neueVersion = '', gesehen = 0;
function ladeNeu() {
  if (!neueVersion || Schloss.zu() || blatt.open || ort || rede || Fahrt.offen() || app.querySelector('form input')?.value || $('#mailcode') || $('#picker')) return;
  try { if (sessionStorage.getItem('tide-neu') === neueVersion) return; sessionStorage.setItem('tide-neu', neueVersion); } catch (_) { return; }
  Schloss.gleichWieder(); location.reload();
}
async function siehNach() {
  if (document.hidden || Date.now() - gesehen < 6e4) return ladeNeu();
  gesehen = Date.now();
  try {
    const da = marke(await Promise.all(DATEIEN.map(f => fetch(f, { method: 'HEAD', cache: 'no-store' })))), alt = await laeuft;
    if (da && !alt) laeuft = da; else if (da && da !== alt) neueVersion = da;
  } catch (_) {}
  ladeNeu();
}
document.addEventListener('visibilitychange', siehNach); addEventListener('pageshow', siehNach); blatt.addEventListener('close', () => setTimeout(ladeNeu, 7000)); blatt.addEventListener('close', () => setTimeout(merkeTipp));
for (const w of ['animationend', 'transitionend']) app.addEventListener(w, ev => { if (ev.target === app) merkeTipp(); }); // erst jetzt ist die Timeline ganz da
setTimeout(siehNach, 1e4); setInterval(siehNach, 6e5);
})();
