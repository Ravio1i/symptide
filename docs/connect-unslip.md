# Connecting Unslip: what the Unslip side has to do

Symptide is the authorization server and the diary, Unslip is the client. Why it works this way: [ADR-0025](adr/0025-apps-per-knopf-verbinden.md). The Symptide side is `src/verbindung.js`.

| | Unslip prod | Unslip dev |
|---|---|---|
| Symptide address | `https://app.sympti.de` | `https://dev.sympti.de` |
| Return address, exactly | `https://app.unslip.workers.dev/api/symptide/callback` | `https://dev.unslip.workers.dev/api/symptide/callback` |

If Unslip moves to another address, `UNSLIP_ZIEL` in Symptide's `wrangler.jsonc` has to change first.

## The flow

1. **Start.** The button "Mit Symptide verbinden" calls `POST /api/symptide/start` in Unslip (signed in, same origin). The Unslip server creates `state` and `code_verifier`, 32 random bytes each as base64url (43 characters), stores both with the person and an expiry of 10 minutes, and returns the address the app then opens in the same tab:

   ```
   https://app.sympti.de/api/oauth/authorize
     ?response_type=code&client_id=unslip
     &redirect_uri=<return address>
     &state=<state>
     &code_challenge=<base64url(SHA-256(code_verifier)), no padding>
     &code_challenge_method=S256
   ```

2. **Consent.** Symptide asks the person to sign in if needed, and to agree.
3. **Return.** `GET /api/symptide/callback?code=…&state=…`, or `?error=access_denied&state=…` if the person cancelled. Before anything else, Unslip checks that `state` exists, has not expired **and belongs to the person signed in to Unslip in this browser**, and deletes it. If one of these fails, do not redeem the code. Without this check, someone could connect another person's diary to their own Unslip account.
4. **Redeem.** From the Unslip server, within one minute, only once:

   ```
   POST https://app.sympti.de/api/oauth/token
   Content-Type: application/x-www-form-urlencoded

   grant_type=authorization_code&client_id=unslip&code=…&redirect_uri=<return address>&code_verifier=…
   ```

   `200`: `{"access_token":"…","token_type":"Bearer","scope":"eintraege:schreiben"}`. Otherwise `{"error":"…"}` with `400`, or `429` after too many failures. A code is used up even by a failed attempt, so on any error the person starts again. The key does not expire.
5. **Done.** Redirect to the app without `code` and `state` in the address and show that it is connected.

## Sending entries

`POST https://app.sympti.de/api/unslip` with `Authorization: Bearer <access_token of this person>`. The body is the same as today: `{"id":"…","data":{…}}` to write, `{"id":"…","data":null}` to delete. `id` is 1 to 50 characters from `A-Z a-z 0-9 _ -`.

| Status | Meaning | What Unslip does |
|---|---|---|
| 200 | stored or deleted | remove from the queue |
| 400 | entry not valid | remove from the queue |
| 401 | disconnected in Symptide, or replaced by a newer connection | delete the key and the queue of this person, show "not connected" |
| 423 | switched off in Symptide or consent is missing | keep, try again less and less often, at most hourly |
| 429, 5xx, no answer | temporary | keep, try again as with 423 |

The key can only write and delete entries from Unslip in this one diary. It cannot read, so there is no way to ask for the status. A `401` is how Unslip learns that the person disconnected.

## Disconnecting in Unslip

`POST https://app.sympti.de/api/oauth/revoke`, form body `token=<access_token>`, always answers `200`. Then delete the key and the queue. Do the same when the person deletes their account or all data in Unslip. Entries already sent stay in Symptide.

## Changes in the Unslip code

Based on Unslip `de2bdc9`, read on 2026-12-28:

- New tables, only added: one for open starts (hash of `state`, `nutzer`, `code_verifier`, `bis`), one for connections (`nutzer` as primary key, key, `seit`), and a new queue with `nutzer` in its primary key. Today's queue `symptide` has no person in it and only fits one.
- Store the key encrypted with a Worker secret, not in plain text. It never goes to the browser or into the log, `GET /all` only says whether the person is connected.
- `src/symptide.js`: `merkeVor` and `sende` choose the person's own key. `wandle` stays as it is. Add the `401` case, today it would be retried forever.
- Someone with their own connection no longer uses `SYMPTIDE_KEY`, otherwise every entry is sent twice. Set `personen.symptide` to 0 when the connection is made.
- Replace `SYMPTIDE_URL` with the new address, also under `env.dev`.
- Tests: cancelled, expired, unknown and someone else's `state`, a `401` when sending, disconnecting, two people at the same time.
- The Unslip privacy policy names Symptide as a recipient of back pain and exercise sessions, only after connecting.

Try on an iPhone with Unslip on the home screen whether the return leads back into the app. Symptide opens in a separate browser view there, and this has not been tested.

## Order of the switch

1. Symptide with this change goes to dev, then to prod with a release. The shared key keeps working at both addresses.
2. Unslip is changed, tested on dev against `dev.sympti.de`, then released.
3. Everyone connects once with the button. Check that a new entry arrives.
4. Delete the secrets `UNSLIP_KEY` in Symptide and `SYMPTIDE_KEY` in Unslip.
5. Switch off `app.symptide.workers.dev` ([#39](https://github.com/trashures/symptide/issues/39)).
