// Baut public/bristol.js: gemalte Formen der Bristol-Skala als feste Pfade.
// Aufruf: node werkzeug/bristol.mjs > public/bristol.js
let z = 7;
const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647;
const f = n => +n.toFixed(1);
// Geschlossene weiche Kurve durch Punkte
const kurve = p => { const m = (a, b) => [f((a[0] + b[0]) / 2), f((a[1] + b[1]) / 2)], n = p.length; let d = 'M' + m(p[n - 1], p[0]); p.forEach((q, i) => { d += 'Q' + q.map(f) + ' ' + m(q, p[(i + 1) % n]); }); return d + 'z'; };
const oval = (x, y, a, b, w = 0.08, n = 12) => kurve([...Array(n)].map((_, i) => { const t = i / n * 2 * Math.PI, r = 1 + (rnd() - 0.5) * 2 * w; return [x + Math.cos(t) * a * r * 1.05, y + Math.sin(t) * b * r * 1.05]; }));
// Wurst: Breite b(t) entlang einer leicht geschwungenen Linie
const wurst = (b, bogen, w) => { const o = [], u = []; for (let i = 0; i <= 14; i++) { const t = i / 14, x = 8 + 80 * t, y = 23 + bogen * Math.sin(t * Math.PI * 1.6), r = b(t) * Math.min(1, Math.sqrt(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t)))) * 1.5) + (rnd() - 0.5) * w; o.push([x, y - r]); u.unshift([x, y + r]); } return kurve([...o, ...u]); };
const teil = (d, hell) => `<path class="p" d="${d}"/>` + (hell ? `<path class="h" d="${hell}"/>` : '');
const klumpen = l => l.map(([x, y, a, b, w]) => teil(oval(x, y, a, b, w), `M${f(x - a * 0.5)} ${f(y - b * 0.35)}q${f(a * 0.4)} ${f(-b * 0.4)} ${f(a * 0.8)} ${f(-b * 0.15)}`)).join('');
const F = [
  klumpen([[14, 26, 7, 6.5], [31, 20, 8, 7.5], [49, 28, 7, 6.5], [66, 20, 8, 7], [83, 27, 6.5, 6]]),
  teil(wurst(t => 8.5 + 2.6 * Math.cos(t * Math.PI * 10), 1, 0.6), 'M19 16q4-3 8 0M37 17q4-3 8 0M56 17q4-3 7 0') + '<path class="r" d="M24 29q2-3 1-6M41 29q2-3 1-7M58 28q2-3 1-6M74 27q1-3 0-5"/>',
  teil(wurst(() => 10, 1.5, 0.8), 'M17 18q8-3 14-2M48 17q6-2 10-1') + '<path class="r" d="M27 14l3 5-2 4M45 34l-1-6 3-3M61 13l1 6-3 3M75 30l-3-4 1-4M36 30l-2-3"/>',
  teil(wurst(() => 9, 3.5, 0.3), 'M17 21q14-5 32-1'),
  klumpen([[20, 26, 12, 8.5, 0.1], [47, 20, 13, 9.5, 0.1], [76, 26, 12, 8, 0.1]]),
  klumpen([[23, 26, 16, 9, 0.22], [54, 20, 18, 10, 0.22], [80, 29, 9, 6, 0.24]]).replaceAll('class="p"', 'class="p w"'),
  `<path class="p n" d="${oval(48, 25, 40, 12, 0.13, 16)}"/><path class="h" d="M22 24q12-6 24-3M55 20q9-2 16 2M34 31q12 3 22 0"/>` + `<path class="p n" d="${oval(88, 12, 3, 2.4)}"/><path class="p n" d="${oval(8, 38, 3.4, 2.4)}"/>`,
];
console.log('// Gebaut mit werkzeug/bristol.mjs, nicht von Hand ändern\nglobalThis.BRISTOL = ' + JSON.stringify(F, null, 1) + ';');
