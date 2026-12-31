# ADR-0032: Suche und Sternenhimmel rechnen auf dem Gerät, der Himmel zeigt nur streng geprüfte Paare

Status: **Vorgeschlagen** · 2026-12-31

## Kontext

Wer wissen will, wann etwas zuletzt war, musste bisher blättern. Dazu kommt der Wunsch, Zusammenhänge als Sternenhimmel zu sehen. Der Rückblick (ADR-0011) prüft bei Mitteln und Essen nur, was danach kam. Dass Kopfschmerzen meist vor dem Schmerzmittel eingetragen sind, kommt dort nicht vor, im Himmel ist es aber das Erste, wonach man fragt. Ein Netz aus Linien sieht außerdem schnell nach Ursachen aus.

## Entscheidung

Die Suche versteht Fragen mit festen Regeln auf dem Gerät, ohne KI, und speichert nichts. Der Sternenhimmel vergleicht, was am selben Tag vorkam, mit denselben Schwellen, Schichten und demselben exakten Test wie der Rückblick, als eigene Liste mit eigener Grenze von 5 %. Er nennt immer die Zahlen, zeigt vorher und nachher getrennt und sagt nie, dass etwas die Ursache ist.

## Konsequenzen

- Mit wenigen Einträgen bleibt der Himmel leer, das steht dann da.
- Mindestens ein Symptom, Gefühl oder eine Verdauung gehört zu jedem Paar. Verdauung hat je Zustand einen Stern: hart (bis Typ 2), geformt und weich (ab Typ 6), verglichen nur mit Tagen, an denen Verdauung eingetragen ist. Sex und Stimmung stehen nur im Rückblick.
- Der Himmel zählt das letzte halbe Jahr, die Suche alles. Darum steht im Himmel, seit wann gezählt wird.
- Jeder Eintrag mit Symptom, Mittel, Essen, Verdauung oder Aktivität führt direkt zu seinem Stern. Ist noch nichts gesichert, steht er allein da, mit der Regel, ab wann andere dazukommen, statt mit schwachen Vermutungen.
- Dieselben Einträge ergeben immer dasselbe Bild.
- Die Frage nach dem Medizinprodukt aus ADR-0011 (Issue #6) gilt auch hier.

## Alternativen

- Die Funde des Rückblicks zeichnen: Sie sagen „bis 12 Stunden nach“ und lassen weg, was vorher schon da war.
- Alles verbinden, was öfter zusammenfällt: viele Zufallstreffer und ein unlesbares Netz.
- Die KI Fragen beantworten lassen: Sie bräuchte alle Einträge.
