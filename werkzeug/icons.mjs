// Malt die App-Icons Punkt für Punkt, ganz ohne Bildbibliothek.
// Aufruf: node werkzeug/icons.mjs
export async function icon(n, rand) {
  const L = [], zug = (a, b, c, d) => { for (let i = 0; i <= 20; i++) { const t = i / 20, u = 1 - t; L.push([0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } };
  zug([256, 84], [256, 136], [326, 144], [326, 196]); zug([326, 196], [326, 248], [186, 258], [186, 312]); zug([186, 312], [186, 366], [256, 370], [256, 392]);
  const P = [[326, 196, 22, 1], [186, 312, 22, 1], [256, 392, 42, 1], [110, 120, 5, .8], [395, 96, 4, .7], [420, 230, 5, .6], [92, 292, 4, .6], [160, 206, 3, .7], [352, 170, 3, .8]];
  const F = [[124, 107, 232], [42, 36, 104], [20, 17, 58]], roh = new Uint8Array(n * (n * 3 + 1)), k = 512 / n, z = rand ? .78 : 1;
  for (let y = 0; y < n; y++) {
    let l = [0, 0, 0]; const o = y * (n * 3 + 1); roh[o] = 1;
    for (let x = 0; x < n; x++) {
      const X = (x + .5) * k, Y = (y + .5) * k, r = Math.min(1, Math.hypot(X - 256, Y - 420) / 384), a = r < .6 ? 0 : 1, t = a ? (r - .6) / .4 : r / .6;
      let f = F[a].map((v, i) => v + (F[a + 1][i] - v) * t);
      const px = (X - 256) / z + 256, py = (Y - 256) / z + 256, w = k / z, deck = (d, g) => Math.max(0, Math.min(1, (g - d) / w + .5)), male = (c, s) => { if (s) f = f.map((v, i) => v + (c[i] - v) * s); };
      let d = 1e9;
      if (px > 160 && px < 350 && py > 70 && py < 410) for (let i = 1; i < L.length; i++) { const [ax, ay] = L[i - 1], bx = L[i][0] - ax, by = L[i][1] - ay, s = Math.max(0, Math.min(1, ((px - ax) * bx + (py - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, Math.hypot(px - ax - s * bx, py - ay - s * by)); }
      male([179, 166, 255], deck(d, 10)); for (const [cx, cy, R, s] of P) male([255, 255, 255], deck(Math.hypot(px - cx, py - cy), R) * s);
      f = f.map(Math.round); f.forEach((v, i) => { roh[o + 1 + x * 3 + i] = v - l[i]; }); l = f;
    }
  }
  const T = [...Array(256)].map((_, i) => { for (let j = 0; j < 8; j++) i = i & 1 ? 0xEDB88320 ^ (i >>> 1) : i >>> 1; return i >>> 0; });
  const zahl = v => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255], teil = (name, d) => { const b = [...new TextEncoder().encode(name), ...d]; let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return [...zahl(d.length), ...b, ...zahl(~c >>> 0)]; };
  const zip = new Uint8Array(await new Response(new Blob([roh]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
  return new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, ...teil('IHDR', [...zahl(n), ...zahl(n), 8, 2, 0, 0, 0]), ...teil('IDAT', zip), ...teil('IEND', [])]);
}
if (globalThis.process?.argv?.[1]?.endsWith('icons.mjs')) {
  const { writeFileSync } = await import('node:fs');
  for (const [name, n, rand] of [['icon-192', 192], ['icon-512', 512], ['icon-mask', 512, true]]) writeFileSync(new URL(`../public/${name}.png`, import.meta.url), await icon(n, rand));
}
