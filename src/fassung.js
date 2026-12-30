// Fassung des Einwilligungstextes in public/app.js. Ändert sich, wozu jemand Ja sagt, hier erhöhen: Dann fragt die App alle neu.
// Eigene Datei, denn worker.js darf nur Handler exportieren, sonst startet npm run lokal nicht
// 2: Die KI läuft direkt bei Mistral in Europa statt bei Cloudflare
// 3: Krankheiten kommen als neue Art von Eintrag dazu, Supplements stehen eigens da
// 4: Aktivitäten wie Sport oder Meditation kommen als neue Art von Eintrag dazu
export const FASSUNG = 4;
