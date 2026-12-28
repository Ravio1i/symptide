// Zeigt oben das Startbild der App (start.js, kommt beim Deploy aus public/). Wer nach unten scrollt, lässt den Mond sinken und das Wasser fallen.
// Wer seitlich schiebt, geht durch einen Beispielzyklus, und die Seite färbt sich wie der Himmel in der App.
// Speichert nichts und sendet nichts
(() => {
  // Ein Zyklus mit 28 Tagen und 5 Tagen Periode, die üblichen Werte aus zyklus.js. Ein Test vergleicht die Grenzen
  const TAGE = 28, phase = t => t <= 5 ? 'm' : t < 14 ? 'f' : t <= 16 ? 'o' : 'l', HALT = [3, 10, 15, 23]; // HALT: ein Tag mitten in jeder Phase
  const rund = t => ((Math.round(t) - 1) % TAGE + TAGE) % TAGE + 1; // nach Tag 28 kommt wieder Tag 1
  const weiter = (t, r) => r > 0 ? HALT.find(h => phase(h) !== phase(t) && h > t) ?? HALT[0] : HALT.findLast(h => phase(h) !== phase(t) && h < t) ?? HALT.at(-1);
  if (!globalThis.document) { globalThis.Seite = { TAGE, phase, rund, weiter }; return; }

  const held = document.querySelector('.held'), wurzel = document.documentElement, still = matchMedia('(prefers-reduced-motion:reduce)');
  const folge = () => Startbild.stelle(Startbild.RUHE * (1 - scrollY / (held.offsetHeight * .8)));
  Startbild.an(); folge();
  wurzel.classList.add('mitbild'); // der Name steht jetzt groß im Bild
  addEventListener('scroll', folge, { passive: true });
  new IntersectionObserver(([e]) => Startbild.pause(!e.isIntersecting)).observe(held);

  const regler = document.querySelector('.zyklus'), wahl = regler.querySelector('input'), schild = regler.querySelector('output');
  let tag = +wahl.value, art = phase(tag), jetzt = DATEN.phasen[art], von = jetzt, seit = 0, bild = 0;
  function male(farben) {
    jetzt = farben; wurzel.style.setProperty('--bg', farben[0]); wurzel.style.setProperty('--ac', farben[1]);
    document.querySelector('meta[name=theme-color]').content = farben[0]; Startbild.farben(...farben);
  }
  function blende(ms) {
    const x = still.matches ? 1 : Math.min(1, (ms - seit) / 900), t = x * x * (3 - 2 * x);
    male(DATEN.phasen[art].map((f, i) => Startbild.misch(von[i], f, t))); bild = x < 1 ? requestAnimationFrame(blende) : 0;
  }
  function zeige(t) {
    tag = t; wahl.value = rund(t);
    const neu = phase(rund(t)), text = `${regler.dataset.tag} ${rund(t)} · ${regler.dataset[neu]}`;
    if (schild.textContent !== text) { schild.textContent = text; wahl.setAttribute('aria-valuetext', text); }
    if (neu !== art) { art = neu; von = jetzt; seit = performance.now(); if (!bild) bild = requestAnimationFrame(blende); }
  }
  regler.hidden = false; zeige(tag);
  wahl.addEventListener('input', () => zeige(+wahl.value));
  // Pfeiltasten springen zur nächsten Phase, egal wo auf der Seite man ist
  addEventListener('keydown', ev => {
    const r = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (!r || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault(); zeige(weiter(rund(tag), r));
  });
  // Im Bild wischen oder ziehen: Nach links geht es in der Zeit weiter. Eine Breite ist ein ganzer Zyklus, auf großen Fenstern reichen 700 Pixel
  const jePixel = () => TAGE / Math.min(innerWidth, 700), c = document.querySelector('#start canvas');
  let finger = null;
  c.addEventListener('pointerdown', ev => { if (ev.isPrimary && !ev.button) finger = { x: ev.clientX, y: ev.clientY, tag, quer: false }; });
  c.addEventListener('pointermove', ev => {
    if (!finger || !ev.isPrimary) return;
    const dx = ev.clientX - finger.x; finger.quer ||= Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(ev.clientY - finger.y);
    if (finger.quer) zeige(finger.tag - dx * jePixel());
  });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { finger = null; });
  // Seitlich auf dem Trackpad. Sonst würde der Browser dabei eine Seite zurückgehen
  held.addEventListener('wheel', ev => {
    if (ev.ctrlKey || Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) return;
    ev.preventDefault(); zeige(tag + ev.deltaX * jePixel() * .6);
  }, { passive: false });
})();
