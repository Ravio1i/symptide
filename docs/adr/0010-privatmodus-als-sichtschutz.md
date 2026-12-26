# ADR-0010: Der Privatmodus ist ein Sichtschutz auf dem Gerät, keine Verschlüsselung

Status: **Vorgeschlagen** · 2026-12-26

## Kontext

Wer ein entsperrtes Handy in der Hand hält, kann Symptide öffnen und alles lesen. Die App kennt schon Passkeys, also Fingerabdruck, Gesicht oder Bildschirmsperre. Die Einträge liegen als lesbare Kopie im Speicher des Browsers, damit die App ohne Netz läuft, und die Sitzung gilt gut ein Jahr.

## Entscheidung

Der Privatmodus sperrt die ganze App, je Gerät einschaltbar, beim Öffnen und nach einer Minute im Hintergrund. Geprüft wird ein Passkey auf dem Gerät selbst, ohne Server. Ersatz ist der Zugangscode über den Server, danach ist der Modus aus.

## Konsequenzen

- Entsperren geht ohne Netz, und ein verlorener Passkey sperrt niemanden aus, solange der Zugangscode da ist.
- Kein Schutz gegen jemanden, der die Bildschirmsperre des Geräts kennt oder den Speicher des Browsers auslesen kann. Die App sagt das vor dem Einschalten.
- Im Hintergrund wird die App sofort verdeckt. Ob das Vorschaubild in der App-Übersicht das schon zeigt, entscheidet das System.

## Alternativen

- Kopie mit einem Schlüssel aus dem Passkey verschlüsseln (WebAuthn PRF): nicht jedes Gerät kann es, und die gültige Sitzung gäbe die Einträge weiterhin heraus. Allein bringt es wenig, und mit dem Schlüssel gingen noch nicht gesendete Einträge verloren.
- Sitzung bei jeder Sperre auf dem Server schließen: stärker, aber ohne Netz käme niemand mehr an die eigenen Einträge.
- Nur einzelne Einträge verdecken: Verdecktes fällt auf, und Himmel, Rückblick und Suche verraten es trotzdem.
