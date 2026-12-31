# ADR-0033: Der Play Store bekommt eine dünne Hülle um app.sympti.de, darin gibt es Premium nicht zu kaufen

Status: **Vorgeschlagen** · 2026-12-31 · Issue #3

## Kontext

Viele suchen eine App im Play Store und nicht im Browser. Symptide ist eine PWA ohne Build-Schritt, eine zweite App für Android wäre doppelte Arbeit. Premium wird über Mollie verkauft (ADR-0021). In Apps aus dem Play Store verlangt Google für digitale Leistungen die eigene Abrechnung, erlaubt aber Apps, in denen man nur nutzt, was man woanders gekauft hat ([Google zu Zahlungen](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)).

## Entscheidung

In `android/` liegt eine Trusted Web Activity ohne eigenen Code, die app.sympti.de über den Browser des Geräts öffnet. In ihr ist der Kauf von Premium ausgeblendet, vorhandenes Premium gilt. Einen Eintrag im App Store gibt es vorerst nicht.

## Konsequenzen

- Jedes Release der App ist sofort auch in der Hülle. Neu gebaut und hochgeladen wird sie nur, wenn sich `android/` ändert oder Google eine neuere Android-Version verlangt.
- Anmeldung, Passkeys und Einträge sind dieselben wie im Browser, denn die Hülle teilt sich dessen Speicher. Wer dort schon angemeldet ist, ist es auch hier.
- Mitteilungen erscheinen unter dem Namen der App, Android fragt dafür einmal um Erlaubnis.
- Ob die App aus dem Store kommt, steht in der Startadresse und wird auf dem Gerät gemerkt. Es ist kein Schutz, sondern hält nur die Regeln von Google ein.
- Google erfährt, wer die App installiert. Das steht in der Datenschutzerklärung.
- Google verlangt für Gesundheits-Apps ein Entwicklerkonto als Organisation ([Google zu Kontoarten](https://support.google.com/googleplay/android-developer/answer/10788890?hl=en)) und für jede App die Erklärung zu Gesundheitsfunktionen. Wer Symptide dort einordnet, muss zu Issue #6 passen.
- Der Paketname `de.sympti.app` steht nach dem ersten Hochladen für immer fest.

Quellen gelesen am 2026-12-31.

## Alternativen

- Nur die PWA: kein Konto, keine Prüfung, aber kaum jemand findet sie.
- Kauf über Google Play Billing: eine zweite Kaufquelle mit Anteil für Google, eigener Kündigung und eigenem Widerruf. Später möglich, `kaeufe` lässt eine zweite Quelle zu.
- Link zu Mollie aus der App: in der EU über ein Programm von Google möglich, mit Gebühr und eigenen Pflichten.
- App Store: Apple lehnt verpackte Webseiten ab ([Regel 4.2](https://developer.apple.com/app-store/review/guidelines/)) und verlangt den Kauf in der App, wenn man dort Gekauftes nutzen kann. Auf dem iPhone bleibt der Home-Bildschirm.
- Bubblewrap von Google baut dieselbe Hülle, bringt aber viele npm-Pakete und erzeugten Code mit.
