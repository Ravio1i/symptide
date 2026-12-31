# Decisions (ADR)

Short, one page per decision. The ADRs themselves are in German. New ADR: copy `vorlage.md`, take the next free number, add it here. Never rewrite an accepted one, replace it with a new one. Open decisions link their issue.

| No. | Decision | Status | Issue |
|---|---|---|---|
| [0001](0001-entscheidungen-und-issues.md) | Decisions are ADRs in the repository, open work is an issue | Accepted |  |
| [0002](0002-cloudflare-mit-eu-vorgabe.md) | Cloudflare is the platform, data is restricted to the EU | Accepted |  |
| [0003](0003-open-source-im-privaten-konto.md) | The repository becomes open source with sponsoring and stays in the personal account | Accepted | [#1](https://github.com/trashures/symptide/issues/1) |
| [0004](0004-dev-und-prod-mit-versionen.md) | Dev gets every merge, prod only releases | Accepted |  |
| [0005](0005-bezahlmodell.md) | Extras are paid, there are no ads | Proposed | [#3](https://github.com/trashures/symptide/issues/3) |
| [0006](0006-ki-in-der-eu.md) | The AI runs with a provider that processes data in the EU | Proposed | [#5](https://github.com/trashures/symptide/issues/5) |
| [0007](0007-ki-erfindet-nichts.md) | Health texts are fixed in the code, the AI adds nothing | Accepted (recorded later) |  |
| [0008](0008-gespeichert-wird-deutsch.md) | German names are stored, translation happens on display | Proposed |  |
| [0009](0009-lizenz-agpl.md) | Symptide is licensed under the AGPL-3.0 | Proposed | [#1](https://github.com/trashures/symptide/issues/1) |
| [0010](0010-privatmodus-als-sichtschutz.md) | Private mode is a privacy screen on the device, not encryption | Proposed |  |
| [0011](0011-zusammenhaenge-rechnet-das-geraet.md) | The device computes connections, not the AI | Proposed | [#6](https://github.com/trashures/symptide/issues/6) |
| [0012](0012-github-actions-deployt.md) | GitHub Actions deploys dev and prod, no longer Cloudflare | Proposed | [#24](https://github.com/trashures/symptide/issues/24) |
| [0013](0013-repo-in-der-organisation.md) | The repository moves to the organization `trashures` | Accepted |  |
| [0014](0014-mitteilungen-ueber-web-push.md) | Reminders arrive as encrypted web push, by default without the name of the medicine | Proposed |  |
| [0015](0015-eigene-adresse.md) | The app moves to its own address app.sympti.de, everyone signs in once more | Proposed | [#39](https://github.com/trashures/symptide/issues/39) |
| [0016](0016-garmin-verbinden.md) | Everyone can connect their Garmin account, the data only comes in | Proposed | [#42](https://github.com/trashures/symptide/issues/42) |
| [0017](0017-anmeldewege.md) | Google, Apple and a code by email lead into the account next to the passkey | Proposed | [#4](https://github.com/trashures/symptide/issues/4) |
| [0018](0018-einwilligung-und-kontoloeschung.md) | Nothing is stored without explicit consent, withdrawing it deletes the account | Proposed | [#2](https://github.com/trashures/symptide/issues/2) |
| [0019](0019-webseite-im-repo.md) | The website lives in this repository, name and address only come in during the deployment | Proposed | [#2](https://github.com/trashures/symptide/issues/2) |
| [0020](0020-ohne-einwilligung-nur-auf-dem-geraet.md) | Without consent entries stay on the device, the app also works without an account | Proposed | [#2](https://github.com/trashures/symptide/issues/2) |
| [0021](0021-premium-fuer-die-ki.md) | Small amounts of AI are free, Premium lifts the limits, sold through Mollie or given as a code. Replaces 0005 once accepted | Proposed | [#3](https://github.com/trashures/symptide/issues/3) |
| [0022](0022-coderabbit-prueft-pull-requests.md) | CodeRabbit comments on pull requests but decides nothing | Accepted |  |
| [0023](0023-webseite-zaehlt-anonym.md) | The website counts views anonymously on the server | Proposed | [#2](https://github.com/trashures/symptide/issues/2) |
| [0024](0024-kein-zugangscode-mehr.md) | Apple, Google and email lead into the account, there is no access code any more | Proposed | [#4](https://github.com/trashures/symptide/issues/4) |
| [0025](0025-apps-per-knopf-verbinden.md) | Unslip connects with a button through OAuth, every person has a key of their own | Proposed | [#91](https://github.com/trashures/symptide/issues/91) |
| [0026](0026-krankheiten-neben-dem-zeitstrahl.md) | Illnesses are stored next to the entries, supplements stay medicine entries with their own label | Proposed |  |
| [0027](0027-krankheit-als-verlauf.md) | How strong an illness was is stored with the illness, day by day | Proposed |  |
| [0028](0028-aktivitaeten-mit-name-und-dauer.md) | An activity is only a name and a duration and says where it came from | Proposed | [#42](https://github.com/trashures/symptide/issues/42) |
| [0029](0029-tagebuch-mit-markierten-stellen.md) | The whole text you told is kept as a diary, the places that became entries point to them | Proposed |  |
| [0030](0030-erinnerungen-bei-veralteter-einwilligung.md) | Reminders continue while a new consent is outstanding, withdrawing ends them | Proposed | [#141](https://github.com/trashures/symptide/issues/141) |
| [0031](0031-bandscheibenvorfall-aus-unslip.md) | Back pain from Unslip can be shown as a herniated disc, only if the person turns it on | Proposed |  |
| [0032](0032-suche-und-sternenhimmel.md) | Search and star sky run on the device, the star sky shows only pairs that pass the same strict test as the review | Proposed |  |
| [0033](0033-play-store-als-huelle.md) | The Play Store gets a thin shell around app.sympti.de, Premium is not sold inside it | Proposed | [#3](https://github.com/trashures/symptide/issues/3) |
