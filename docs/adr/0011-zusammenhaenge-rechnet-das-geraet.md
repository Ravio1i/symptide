# ADR-0011: Zusammenhänge rechnet das Gerät aus, nicht die KI

Status: **Vorgeschlagen** · 2026-12-26 · Issue #6

## Kontext

Der Rückblick soll Zusammenhänge zwischen allen Arten von Einträgen finden, auch mit Mahlzeiten, Medikamenten und Sex. Die App verspricht, dass genau diese nicht an die Empfehlungs-KI gehen, und Sprachmodelle verfälschen Zahlen. Wer Hunderte Paare vergleicht, findet immer Zufallstreffer, und ein falscher Zusammenhang mit einem Lebensmittel oder Medikament kann schaden.

## Entscheidung

`public/muster.js` rechnet auf dem Gerät, das Ergebnis verlässt es nicht. Gezeigt wird ein Fund nur mit mindestens 5 gemeinsamen Tagen aus 3 Wochen (oder 3 Zyklen), deutlichem Abstand zu den übrigen Tagen und einem exakten Test, der die Zahl der Vergleiche einrechnet (Bonferroni nach Tarone, 5 % für die ganze Liste). Verglichen wird getrennt nach Zyklus, Zeitraum und Menge der Einträge. Die App nennt immer die Zahlen und nie eine Ursache.

## Konsequenzen

- Schwache oder seltene Zusammenhänge bleiben unsichtbar, dafür ist fast alles Gezeigte kein Zufall.
- „Kommt seltener vor“ wird nicht gezeigt.
- Zeiten vor, in und nach einer Schwangerschaft werden nicht gemischt.
- Ob die Funktion die Einstufung als Medizinprodukt berührt, ist in Issue #6 zu klären.

## Alternativen

- Die KI sucht selbst: erfindet oder verfälscht Zusammenhänge und bräuchte alle Einträge.
- Alles über einer festen Korrelation zeigen: viele Zufallstreffer.
