// Zeigt oben das Startbild der App (start.js, kommt beim Deploy aus public/). Wer nach unten scrollt, lässt den Mond sinken und das Wasser fallen.
// Speichert nichts und sendet nichts
(() => {
  const held = document.querySelector('.held');
  const folge = () => Startbild.stelle(Startbild.RUHE * (1 - scrollY / (held.offsetHeight * .8)));
  Startbild.an(); folge();
  document.documentElement.classList.add('mitbild'); // der Name steht jetzt groß im Bild
  addEventListener('scroll', folge, { passive: true });
  new IntersectionObserver(([e]) => Startbild.pause(!e.isIntersecting)).observe(held);
})();
