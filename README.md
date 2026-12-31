# Symptide

[![Licence: AGPL-3.0](https://img.shields.io/badge/licence-AGPL--3.0-blue)](LICENSE) [![Sponsor](https://img.shields.io/badge/sponsor-GitHub-ea4aaa)](https://github.com/sponsors/Ravio1i)

Symptoms, feelings, medication, bowel movements, meals and sex on one timeline, plus an optional cycle that colours the sky. Installable PWA in German and English, runs as one Cloudflare Worker with a D1 database (EU).

- `public/` app without a build step, `src/worker.js` server
- `public/zyklus.js` phase calculation (ovulation about 14 days before the next period, length from the last cycles). An estimate, not for contraception
- `public/rueckblick.js` computes week and cycle. `zeilen` and `ausblick` may go to the AI, `bild` is only for the drawing in the app
- `public/muster.js` looks for connections between all kinds of entries for the review (same day, day after, up to 12 hours after food or medication, cycle, weekday, time of day). Runs only on the device, nothing of it goes to the AI. The rules against chance findings are in ADR-0011
- `public/suche.js` search in your own entries via the button at the bottom right of the timeline or straight from an open entry: names, a time ("last week", "in November") or two things on the same day, tolerant of typos. Runs only on the device, without AI
- `public/sterne.js` star sky: arranges what often happened on the same day (`Muster.amTag`) as constellations. Opened from the search or straight from an entry. Around one star, the left shows what was mostly logged before, the right what mostly came after. Drawn in `app.js`, rules in ADR-0032
- `public/daten.js` choices, colours, texts. `public/bristol.js` is built with `node werkzeug/bristol.mjs > public/bristol.js`
- `public/wellen.js` draws the waves of the timeline: one per day and the sea under "Jetzt" (now)
- `public/nacht.js` night mode: three darker, warmer levels with less blue, off by default, always on or by the clock of the device (`meta/nacht`). It swaps the colours in `DATEN` and the variables in `app.css`, fixed colours on a canvas go through `nf()`. White and the colours of phases and moods appear in `app.css` only as variables, a test checks this along with contrast. No claims about sleep or eyes
- `public/mond.js` works out the moon phase from the date, on the device: the profile button, the moon phases page and how high the sea stands
- `public/start.js` draws the screen before signing in: the moon in its current phase hangs on the line of the timeline, swiping or scrolling moves it and the tide follows. A picture only, it knows nothing about the person. The form on top comes from `public/anmelden.js` and shows only the ways the server offers. When the app starts, the moon drops from this picture into the sea and the timeline opens. A tap skips it, it can be switched off in the settings under Display, and it stays away with reduced motion
- `public/wissen.js` texts about symptoms and feelings with sources and the date they were read, fixed in the code and never from AI. A new symptom in `daten.js` also means a new text here, a test checks this
- `public/schwanger.js` pregnancy mode: weeks, check-ups, warnings after an entry and texts, fixed in the code. Stored in `meta/schwanger` (`lauf` while it is on, then `vorbei`, so the time does not count as a cycle). Week and due date never go to the AI, the server blocks recommendations in this mode. The texts have not been medically reviewed
- `public/himmel.js` what colours the sky: cycle, moon phases, season, mood or nothing. Computed on the device, stored as a setting in `meta/start` (`himmel`)
- `public/krank.js` illnesses the person logs, short-term with a start and end or chronic with flare-ups. Stored in `meta/krank`, not in `log/`, so they never reach the review, the patterns or the AI. How strong it was per day (`verlauf`, 1 to 3) is drawn as a tide on the left edge of the timeline and in Drift. Which name is a supplement and not a medicine is stored in `meta/supplemente`, the entries themselves stay the same kind (`med`)
- `src/aktiv.js` finds activities such as gym, yoga or meditation with their duration in freely told text, with fixed patterns and without AI. An activity is only a name and minutes (`kind: 'aktiv'`), entries from other apps also carry `quelle` (ADR-0028)
- `public/wann.js` reads when a reminder should come from plain words, in German and English ("every day at 6", "every hour", "tomorrow at 9"). Words it does not know are never guessed, saving stays off.
- `public/erinnern.js` reminders for medicine, supplements and anything else (`meta/erinnern`), at fixed times, on certain weekdays, every few hours or just once: when one is due, and which entry settles which time of day. Tapping the card or a notification opens the entry for it. A reminder to log something (`eintrag`) is only done once an entry is saved. "Done" on anything else that is not medicine adds an entry of the kind `erledigt` with the time it was ticked off, which the review and the connections leave out. They show up in the timeline while the app is open. Notifications are optional and per device (`public/melden.js`, `src/mitteilung.js`): a cron trigger looks every minute and sends encrypted web push, by default without the name of the medicine. The server creates its key for this itself in the table `schluessel`, if it is lost, notifications have to be switched off and on again (ADR-0014). The same file finds out whether something has already been logged that day
- `public/gesagt.js` interprets spoken times, the stool type and details about sex. To speak freely, hold the microphone or tap it twice, or use the field below the faces in the entry sheet, which takes typing and speaking and marks in the text what becomes an entry. The recording then goes directly to Mistral (`POST /ton`, Voxtral via the EU endpoint, needs the secret `MISTRAL_KEY` per environment), the text afterwards to a Mistral text model through the same endpoint and secret (`POST /frei`), both only after opting in. The server stores none of it, discards everything without evidence in the text, and the app shows the result before it is entered
- `public/tagebuch.js` the diary: the whole text you told stays, and the places that became entries point to them (`marken` on an entry of the kind `notiz`, ADR-0029). It moves the places along when the text changes and, without AI, finds known words such as symptoms, activities and medicines you logged before on the device
- `public/sprache.js` and `public/englisch.js`: German and English, switchable per person (`meta/sprache`). The German names are always what is stored, translation happens on display. New text in the interface is written as ``T`…` `` and gets a line in `englisch.js`, a test checks this. The English rules for the AI and for speaking freely are in `src/englisch.js`. The English health texts are our own translations and have not been medically reviewed
- `public/fahrt.js` Drift: a ride through your own past, via the button at the bottom left of the timeline. Drawn as tides: each day is a wave, its height is the turmoil of the day (`DATEN.aufruhr` in `daten.js`, from mood, symptoms and difficult feelings): calm days are flat and smooth, rough ones high and choppy with spray. It opens with the day from morning to evening. Swiping, the arrows at the top or the arrow keys lead to each page of the timeline as a comparison of left and right, and to Mind with the notes as stars. The crest has the colour of the mood through the day. Busy days are bundled, tapping lists the entries. Speeds 1×, 4× and 16×, a rail on the right to jump, the moon can be turned off (`meta/start.driftmond`). "Day as a list" gives the day as text for screen readers and the keyboard. A canvas without a third-party library, `baue()` lays out the route, `ordne()` decides what stands where in each view, both are tested
- `public/schloss.js` private mode, per device in the settings: the app only opens with fingerprint, face or screen lock (passkey, checked on the device, works offline). It locks on opening and after one minute in the background. The fallback is signing in again in any way, which turns the mode off. A privacy screen, not encryption, see ADR-0010
- `public/store.js` without consent entries are only on the device and nothing goes to the server, with or without an account (ADR-0020). "Save across devices" in the settings switches both ways, an interrupted switch loses nothing (`test/lokal.test.mjs`). With consent entries are on the server and as a copy on the device, without a network they are collected. The last 5000 entries are loaded, the download in the settings contains all of them
- The profile fills the screen: `kontoBlatt` in `public/app.js` shows categories (cycle and pregnancy, logging, connections, security and data, display), a category without rows disappears. Every subpage, also cycle and pregnancy when opened from there, has one arrow that goes back one step. Opened from the timeline they stay a sheet
- What someone does not want to track (whole areas or single symptoms) is hidden under "Auswahl anpassen", where own symptoms can be added too, and stored in `meta/aus`. It only leaves the choice when logging, entries stay. In pregnancy, symptoms with a warning are always offered
- The timeline can be turned around its time axis (swipe sideways, tap the column headings or press the left and right arrow keys). The front shows everything, the other sides each show one area left and right: food and drink with digestion, medicine with supplements, and sex with period (off at first). Everything else stays as a dot on the line. Under "Dimensionen" in the profile the sides can be reordered, switched off, changed and added. Stored is only what differs from the suggestion (`meta/seiten.dim`), the areas and the suggestion are defined in `DATEN.bereiche` and `DATEN.vorschlag`
- Recently eaten and taken items come from the entries themselves, there is no separate storage for them
- `npm run dev` starts it locally, `npm test` checks cycle, pregnancy, review, health texts, language and server
- Two environments in `wrangler.jsonc`, the server creates its tables itself. Publishing: see "Versions and deployments"
- Change bindings only in `wrangler.jsonc`, new bindings also under `env.dev`, the next deployment overwrites changes made in the dashboard
- `src/anmeldung.js`, `src/oidc.js`, `public/anmelden.js`: sign-in with a code by email, Google and Apple, connected and disconnected in the settings (ADR-0017). The same confirmed address always leads to the same account. Address and identifier are only stored as an HMAC (table `wege`), never in plain text. `src/mail.js` is the look of all emails, it loads nothing from outside, so nobody learns whether it was opened. One way other than a passkey always stays. New accounts are only created with the variable `KONTEN_OFFEN=1`, it is on for dev (`wrangler.jsonc`) and still off for prod (issue #4)
- Consent and deletion (ADR-0018): without consent (table `einwilligungen`) the server accepts no entries and passes nothing to an AI, reading, downloading and deleting always work. If the consent text changes in substance, raise `FASSUNG` in `src/fassung.js` and `public/app.js`, then the app asks everyone again. Turning off "Save across devices" withdraws the consent and deletes the entries on the server after the device has fetched them (ADR-0020). "Delete account" in the settings also withdraws it and removes the person from every table. A new table that names a person needs a column `nutzer` and an entry there, a test checks this. Legal notice and privacy policy are on get.sympti.de, the app only links to them
- `src/premium.js` Premium (ADR-0021): once Premium is set up, the AI has limits and Premium lifts them, see "Premium". The tables are `kaeufe` (one contract per row) and `premium_frei` (Premium without a purchase, permanent or until `bis`). `src/grenzen.js` counts the use of the AI (tables `ki_nutzung`, only kind, period and number, and `ki_test`, start of the trial), `src/geschenk.js` handles gift codes (tables `geschenke` and `betreiber`). `public/bedingungen.js` holds the terms and the withdrawal policy for the app and the confirmation email, a draft without legal review. `public/kuendigen.html` is the page for cancelling and withdrawing without signing in
- There is no access code any more (ADR-0024). The table `codes` and the column `start` in `personen` only stay so that rolling back works, nobody signs in with them. Who uses the app is stored only in the table `personen`, never in the repository. The settings point out accounts without a connected way
- Entries from the back care app Unslip arrive via `POST /api/unslip` with a key. It may only write and delete `log/unslip-…` of one person, it cannot read anything. Everyone gets a key of their own by connecting with a button in Unslip (ADR-0025): `src/verbindung.js` is the OAuth part, tables `verbindungen` and `freigaben` (only hashes), `UNSLIP_ZIEL` in `wrangler.jsonc` the only address it returns to. Disconnecting is in the settings under connections. What Unslip does is in [docs/connect-unslip.md](docs/connect-unslip.md). Until Unslip is switched over, the shared key from before also works (secret `UNSLIP_KEY`, the same value as `SYMPTIDE_KEY` in Unslip) for the person with `unslip = 1` in `personen`. Pain becomes the symptom "Rückenschmerzen" (back pain), sessions get the kind `unslip`. Can be switched off in the settings (`meta/unslip` `an`): the server then accepts nothing and the app hides existing entries. To switch off the shared key: delete the secret
- `brand/` logo, icon and colours for use outside the app, see `brand/README.md`
- `website/` the public site get.sympti.de with legal notice and privacy policy: plain HTML and CSS plus the app's start picture, no cookies. Its own Worker (`src/webseite.js`, `wrangler.website.jsonc`) counts views anonymously, see "Website"
- Health data and codes do not belong in this repository

Font: Inter, SIL Open Font License (`licenses/Inter-OFL.txt`), reduced to German characters and the weights 500 to 600. Icons: `node werkzeug/icons.mjs`. Link preview of the website (`website/assets/vorschau.png`): drawn by `werkzeug/vorschau.html`, the command is at the top of that file.

## Versions and deployments

| Environment | Address | What runs there |
|---|---|---|
| dev | https://dev.sympti.de | every merge to `main`, database `symptide-dev`, only made-up entries. The app is called "Symptide Dev" there |
| prod | https://app.sympti.de, for now also https://app.symptide.workers.dev | only versions `vX.Y.Z`, database `symptide`, real entries |

- GitHub Actions deploys both once `npm test` passes, then checks that the new version is running.
- Release: Actions > `release` > Run workflow. semantic-release reads the commits since the last tag (Conventional Commits, see `CLAUDE.md`), sets the tag and writes the notes. With `dry_run` it only shows the next version. Without it, the new version goes straight to prod.
- By hand: Actions > `deploy`, choose environment and version. This is also how to roll back prod to an older version. The database is not rolled back, so only ever add to tables.
- The running version is shown at the bottom of the settings and at `/version.json`. It is only filled in during the deploy (`deploy/stand.sh`). In an emergency from your own machine: `npm run deploy`, then without a version.

### Website

- `website/` goes to https://get.sympti.de with every merge to `main`, in the same run as the app on dev. There is no dev version, look at changes locally with the preview below
- So the website is ahead of the app on prod until the next release. Every statement has to be true for the app on prod and for the one on `main`. If the app stores something new or uses another service, change `website/datenschutz/` in the same pull request and word it so that it fits both. Announce a new feature on the website only once it is released
- The privacy policy never lags behind the app: before the app goes to prod, `deploy/webseite-stand.sh` checks that the running website is at least as new. Rolling back the app leaves the website as it is
- Name, address and contact are only placeholders here (`{{NAME}}`, `{{STRASSE}}`, `{{ORT}}`, `{{MAIL}}`, `{{TELEFON}}`). `deploy/webseite.mjs` fills them in during the deployment from the repository secret `IMPRESSUM` and stops if anything is missing. Never deploy the site by hand
- The page with the prices takes its terms from `public/bedingungen.js` and its prices from `deploy/webseite.mjs`. It says that Premium can be bought in the app, change that sentence if the sale stops
- No statements about diagnosis, treatment or medical effect while #6 is open, and no planned feature as if it existed
- The top shows the same picture as the app before signing in. `public/start.js` exists only once, `deploy/webseite.mjs` copies it into `website/` during the deployment, `website/seite.js` lets the moon follow the scrolling
- `website/seite.js` also colours the page like the sky in the app: the slider, the left and right arrow keys or a sideways swipe go through a sample cycle of 28 days. The colours are copied from `public/daten.js` into `website/farben.js`, a test compares them
- English pages live in `website/en/`, one for each German page. The language is only in the address, nothing is stored in the browser. Change both languages in the same pull request, a test compares their structure. In legal texts the German version applies
- The waves below are drawn with `public/wellen.js` and stand as SVG in `website/index.html`. The screenshots show the app at 390 x 844 with made-up entries, `*-en.webp` in English
- Anonymous count (ADR-0023): `src/webseite.js` writes one data point to Workers Analytics Engine per page view and per click on "App öffnen", which goes through `/los`. Never an IP address, user agent, cookie or id. Links from outside get `?src=<name>`, e.g. `https://get.sympti.de/?src=instagram`. If it changes, change "Anonyme Zählung" in the privacy policy in the same pull request
- Numbers: `ANALYTICS_API_KEY=... deploy/besuche.sh [days]`, with a token of its own that only has "Account Analytics: Read"
- Preview: `cp public/start.js website/ && npx wrangler dev --config wrangler.website.jsonc`, nothing is counted

### Sign-in secrets

Set per environment on the Worker, never in the repository. A way only appears in the app once its secrets are there. `npx wrangler secret put NAME --env dev`, for prod `--env=""`.

- For all three: `AUTH_SECRET`, at least 32 random characters. Never change it, otherwise every connected way is lost
- Email: `SCW_SECRET_KEY`, `SCW_PROJECT_ID`, `MAIL_FROM` (Scaleway Transactional Email, Paris, an address of the verified domain). Locally `MAIL_MODE=log` writes the code to the log instead
- Google: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Apple: `APPLE_SERVICES_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`
- Redirect addresses at the provider: `https://dev.sympti.de/api/auth/google/callback` and the same with `apple`, for prod with `app.sympti.de`

### Premium

| Who | AI |
|---|---|
| no account or no consent | none |
| account, first 14 days | everything, no payment details, ends by itself |
| account, after that | per week 1 review with suggestions, per day 1 time speaking freely and 20 meals |
| Premium | without these limits |

Everyone is limited to 200 requests a day against abuse, 30 of them recordings. Premium is only sold to people who live in Germany (`LAENDER` in `src/premium.js`). Off until every value below is set on the Worker, until then the AI has no limits and nothing can be bought. Set them like the sign-in secrets, prices too, so a deployment does not overwrite them. Email has to be set up first.

- `MOLLIE_KEY`: on dev the test key (`test_…`), on prod the live key. SEPA Direct Debit or credit card has to be active in the Mollie profile, [subscriptions](https://docs.mollie.com/docs/recurring-payments) are charged through one of them after the first payment. The app names cards, Apple Pay and Google Pay before the order (`zahlen` in `public/bedingungen.js`), so exactly these have to be active in the profile
- `ANBIETER`: like `IMPRESSUM`: name, street with number, postcode with town, email address, one per line, and the phone number in a fifth. Without a number nothing breaks, but set it before selling. It is part of the terms and the confirmation, and this address gets a short note about every purchase, cancellation and withdrawal, with the person's details only if somebody has to check it
- `PREMIUM_MONAT` and `PREMIUM_JAHR`: total prices like `2.99` and `24.99`. Running contracts keep their price
- `KI_GRENZEN`, optional: other amounts as JSON, only the ones that differ. The defaults are `{"tage":14,"tipps":1,"erzaehlen":1,"mahlzeit":20,"alles":200,"ton":30}`: days of the trial, suggestions per week, speaking and meals per day, requests and recordings per day for everyone. The numbers for everyone are part of the terms, so do not lower them for running contracts
- `PREMIUM=1`: set this after everything above, then open the page Premium in the app once while signed in, and check that the table `schluessel` has a row `premium`. Just opening the app is not enough if "Save across devices" is off. At that moment everyone who has an account keeps the AI for free and without limits
- `KONTEN_OFFEN=1`: only after that, otherwise accounts created in between also stay free forever. Without it nobody new can create an account, see issue #4

Gift codes: whoever is in the table `betreiber` can create them in the app under Settings > Premium. This right does nothing else, it shows neither people nor whether a code was redeemed. Set it once in the Cloudflare dashboard under D1 > database > Console: `INSERT INTO betreiber SELECT id FROM personen WHERE id='<your id>'`. The id is `person` in the file from Settings > Data and privacy > Download data. A code works once and expires after 30 days, only its hash is stored.

To stop selling, delete `PREMIUM`, not `MOLLIE_KEY`: cancelling, withdrawing and running subscriptions need the key.

### Play Store

`android/` is a shell without code of its own (ADR-0033): a Trusted Web Activity that opens app.sympti.de in Chrome. New versions of the app reach it at once, so it is only built again when something in `android/` changes. Every pull request that touches it checks that it still builds.

- Package name `de.sympti.app`. It can never change after the first upload
- Build: Actions > `android` > Run workflow with a version name. The signed file is in the artifact `symptide-android`, upload it by hand in the Play Console
- Upload key, once: `keytool -genkeypair -keystore symptide.jks -alias symptide -keyalg RSA -keysize 4096 -validity 10000`. Keep the file and the password in a password manager, never in the repository. Then `base64 < symptide.jks | gh secret set ANDROID_KEYSTORE --repo trashures/symptide` and `gh secret set ANDROID_KEYSTORE_PASSWORT --repo trashures/symptide`
- After the first upload, put the SHA-256 fingerprint of the **app signing key** (Play Console, app integrity) into `public/.well-known/assetlinks.json` and release it. Until then the app shows an address bar
- Premium is not sold inside it: the app opens with `?store=play` and then hides the purchase (`inLaden` in `public/app.js`). Existing Premium works
- Account deletion for the store listing: https://get.sympti.de/konto-loeschen/ and https://get.sympti.de/en/delete-account/

### One-time setup

Already done, listed here in case it has to be set up again:

1. Databases and the Workers `dev`, `app` and `website`, created empty because the token below may only change Workers, without a repository connected under Settings > Builds. Only the workflows deploy
2. Repository secret `CLOUDFLARE_API_TOKEN`, for this Cloudflare account only, with the permissions Workers Editor and D1 Write
3. Custom domains `app.sympti.de` on the Worker `app`, `dev.sympti.de` on the Worker `dev` and `get.sympti.de` on the Worker `website`: Settings > Domains & Routes > Add > Custom domain. They are not in `wrangler.jsonc`, so the token needs no access to the domain, and deployments leave them alone
4. Repository secret `IMPRESSUM`, four lines: name, street with number, postcode with town, email address, and optionally a phone number in a fifth. `gh secret set IMPRESSUM --repo trashures/symptide` reads them from the input

## Contributing

Questions and ideas belong in the [Discussions](https://github.com/trashures/symptide/discussions), bugs in the [Issues](https://github.com/trashures/symptide/issues/new/choose). [CONTRIBUTING.md](CONTRIBUTING.md) explains how to help with development, the [Code of Conduct](CODE_OF_CONDUCT.md) how we treat each other. Please report security vulnerabilities privately, see [SECURITY.md](SECURITY.md). If the app helps you, I appreciate your [support](https://github.com/sponsors/Ravio1i).

Symptide does not replace medical advice, and its health texts have not been medically reviewed yet. Please see a doctor about severe or new symptoms.

## Licence

Copyright 2026 Luka (@Ravio1i) and contributors. [AGPL-3.0-only](LICENSE). The licence does not grant any right to use the name of this app. The font Inter is licensed under the SIL Open Font License (`licenses/Inter-OFL.txt`).
