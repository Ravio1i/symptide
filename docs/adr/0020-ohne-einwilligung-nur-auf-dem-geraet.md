# ADR-0020: Ohne Einwilligung bleiben die Einträge auf dem Gerät, die App geht auch ohne Konto

Status: **Vorgeschlagen** · 2026-12-27 · Issue #2

## Kontext

Nach ADR-0018 sperrt die App alles, bis die Person einwilligt, und widerrufen kann sie nur, indem sie ihr Konto löscht. Dabei braucht das Tagebuch den Server nur für mehrere Geräte, die KI und Mitteilungen. Der Inhaber möchte, dass die Einträge ohne Zustimmung nur auf dem Gerät liegen und erst ein Haken sie über Geräte hinweg speichert.

## Entscheidung

Ohne Einwilligung ist die App nutzbar, auch ohne Konto. Dann geht kein Eintrag an den Server oder eine KI. Angemeldet wird über „Anmelden“ oben im Profil, das überträgt noch nichts. Danach fragt die App nach der Einwilligung, wer ablehnt, bleibt angemeldet und lokal. Den Schalter „Über Geräte hinweg speichern“ gibt es nur mit Konto. Ausschalten ist der Widerruf: Das Gerät holt alles zu sich, danach löscht der Server die Einträge, das Konto bleibt. Das ersetzt den Satz „Widerrufen heißt Konto löschen“ aus ADR-0018, Konto löschen gibt es weiter.

## Konsequenzen

- Die Wahl gilt je Gerät, der Widerruf für das ganze Konto. Andere Geräte behalten ihre Kopie, werden selbst lokal und senden erst wieder, wenn dort jemand einschaltet.
- Beim Einschalten gilt: Was der Server schon hat, bleibt, was ihm fehlt, kommt dazu, danach folgen die Änderungen dieses Geräts. Ein Eintrag, der auf einem Gerät gelöscht wurde, kann von einem anderen zurückkommen. Das ist besser, als einen zu verlieren.
- Beim Ausschalten nimmt der Server erst nichts mehr an, dann speichert das Gerät, dann löscht der Server. Bricht es ab, fehlt nichts. Ein Test unterbricht jeden Schritt.
- Lokale Einträge sind weg, wenn das Gerät oder die Browserdaten weg sind. Safari löscht sie im Browser nach sieben Tagen ohne Besuch, auf dem Home-Bildschirm nicht ([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/), gelesen am 2026-12-27). Die App sagt das vorher.
- Der Platz im Browser ist begrenzt. Ist er voll, meldet es die App.
- Ohne Einwilligung gibt es kein freies Sprechen, keine Empfehlungen, keine Mitteilungen, keine Einträge aus Unslip und keinen Privatmodus ohne Konto. Eine Mahlzeit trennt nur das Gerät, so gut es ohne KI geht.
- Die Fassung der Einwilligung bleibt, denn der Zweck ist derselbe und der Widerruf wird leichter. Wer schon Ja gesagt hat, wird nicht neu gefragt.
- Speichern und das Trennen von Mahlzeiten durch eine KI hängen weiter an einem Ja. Ob das zwei sein müssen, sollte jemand mit Fachkenntnis prüfen.
- Neue Konten bleiben zu, bis `KONTEN_OFFEN=1` gesetzt ist (ADR-0017).

## Alternativen

- Lokal nur mit Konto: Wer nichts hergeben will, müsste sich trotzdem anmelden.
- Ausschalten nur für ein Gerät: Die Einträge blieben auf dem Server, das wäre kein Widerruf.
- Auf allen Geräten löschen: Ginge das eine Gerät danach verloren, wäre alles weg.
