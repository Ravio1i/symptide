// Aussehen aller Mails: Mond über dem Wasser wie auf dem Bildschirm vor der Anmeldung (public/start.js).
// Nichts wird nachgeladen: keine Bilder, keine Schriften. So erfährt niemand, ob und wo die Mail geöffnet wurde.
// Gezeichnet wird nur mit Verläufen. Zeigt ein Programm sie nicht an, bleibt der dunkle Grund, der Text steht trotzdem da
const NACHT = '#14113A', TIEF = '#1D1949', LILA = '#B3A6FF', TEXT = '#D5D1EC', KASTEN = '#2A2560';
const rgba = (hex, a) => `rgba(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;
const punkt = (x, y, r, a) => `radial-gradient(circle at ${x}% ${y}px,rgba(255,255,255,${a}) ${r}px,rgba(255,255,255,0) ${r + 1}px)`;
// Eine Welle ist der obere Rand einer flachen Ellipse: innen Wasser, am Rand der helle Kamm
const welle = (x, y, b, h, kamm) => `radial-gradient(${b}px ${h}px at ${x}% ${y + h}px,${TIEF} 97.6%,${rgba(LILA, kamm)} 98.6%,${rgba(LILA, 0)} 100%)`;
// Vorn steht, was oben liegt. Als background, denn background-image mit Verlauf im style-Attribut lässt Gmail auf Android laut caniemail.com weg
const HIMMEL = [
  welle(22, 174, 720, 90, .5), welle(88, 166, 360, 80, .6),
  welle(48, 152, 300, 80, .7), welle(4, 146, 260, 80, .55), welle(100, 142, 250, 80, .5),
  'radial-gradient(circle at 48.6% 64px,rgba(112,96,186,.3) 5px,rgba(112,96,186,0) 11px)', 'radial-gradient(circle at 51.4% 82px,rgba(112,96,186,.26) 6px,rgba(112,96,186,0) 13px)',
  'radial-gradient(circle at 50% 74px,#FFFFFF 0,#C9BFFF 30px,rgba(201,191,255,0) 31px)',
  `radial-gradient(circle at 50% 74px,${rgba(LILA, .4)} 30px,${rgba(LILA, .1)} 52px,${rgba(LILA, 0)} 74px)`,
  punkt(9, 38, 1, .8), punkt(19, 92, .6, .6), punkt(28, 26, .6, .7), punkt(35, 112, 1, .5), punkt(66, 24, 1, .7), punkt(74, 98, .6, .6), punkt(83, 48, .6, .8), punkt(93, 84, 1, .6),
].join(',');
const SCHRIFT = 'font-family:Inter,-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif';

// Alles, was nicht fest im Code steht (Name, Grund, Vertragsnummer), geht hier durch, damit es Text bleibt und nie HTML wird
const sicher = x => String(x).replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`).replace(/\r?\n/g, '<br>');

// mitte ist fertiges HTML. ausrichtung: center für den Code, left für Briefe
const rahmen = (sprache, ausrichtung, mitte) => `<!DOCTYPE html>
<html lang="${sprache}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<meta name="format-detection" content="telephone=no">
<title>Symptide</title>
</head>
<body style="margin:0;padding:0;background-color:${NACHT}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${NACHT}" style="background-color:${NACHT}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${TIEF}" style="max-width:480px;background-color:${TIEF};border-radius:24px;overflow:hidden">
<tr><td height="200" bgcolor="${NACHT}" style="height:200px;font-size:0;line-height:0;background:${HIMMEL},${NACHT};border-radius:24px 24px 0 0">&nbsp;</td></tr>
<tr><td align="${ausrichtung}" bgcolor="${TIEF}" style="padding:20px 24px 36px;background-color:${TIEF};border-radius:0 0 24px 24px;${SCHRIFT};text-align:${ausrichtung}">
${mitte}
</td></tr>
</table>
</td></tr></table>
</body>
</html>`;

// satz steht über dem Code, hinweis darunter. Der Code ist ein einziges Stück Text ohne Leerzeichen, damit er sich mit einem Doppelklick kopieren lässt
export const codeMail = (sprache, { satz, code, hinweis }) => rahmen(sprache, 'center', `<p style="margin:0 0 14px;font-size:16px;line-height:24px;color:${TEXT}">${satz}</p>
<p style="margin:0 0 18px;font-size:44px;line-height:56px;font-weight:600;letter-spacing:6px;padding-left:6px;color:#FFFFFF">${code}</p>
<p style="margin:0 auto;max-width:340px;font-size:14px;line-height:21px;color:${TEXT}">${hinweis}</p>`);

// Alle anderen Mails. Liefert [Text, HTML] mit denselben Worten, die Überschrift steht nur im HTML, im Text übernimmt das der Betreff. Ein Teil ist
//   'Absatz' | { titel, zeilen: [[Name, Wert]] } als Kasten | { satz, link } | { abschnitte: [[Überschrift, Text]] } als Kleingedrucktes
const ZWISCHEN = 'margin:0 0 6px;font-size:15px;line-height:22px;font-weight:600;color:#FFFFFF';
const ALS_TEXT = t => typeof t === 'string' ? t : t.zeilen ? [t.titel, ...t.zeilen.map(([n, w]) => `${n}: ${w}`)].filter(Boolean).join('\n')
  : t.link ? `${t.satz}: ${t.link}` : t.abschnitte.map(([u, x]) => `${u}\n${x}`).join('\n\n');
const ALS_HTML = t => typeof t === 'string' ? `<p style="margin:0 0 18px;font-size:16px;line-height:24px;color:${TEXT}">${sicher(t)}</p>`
  : t.zeilen ? `${t.titel ? `<p style="${ZWISCHEN}">${sicher(t.titel)}</p>\n` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${KASTEN}" style="margin:0 0 20px;background-color:${KASTEN};border-radius:16px"><tr><td style="padding:16px 18px 6px;${SCHRIFT};word-break:break-word">
${t.zeilen.map(([n, w]) => `<p style="margin:0 0 10px;font-size:16px;line-height:23px;color:#FFFFFF"><span style="font-size:13px;line-height:18px;color:${LILA}">${sicher(n)}</span><br>${sicher(w)}</p>`).join('\n')}
</td></tr></table>`
  : t.link ? `<p style="margin:0 0 24px;font-size:16px;line-height:24px;color:${TEXT}">${sicher(t.satz)}:<br><a href="${sicher(t.link)}" style="color:${LILA};font-weight:600">${sicher(t.link.replace('https://', ''))}</a></p>`
  : t.abschnitte.map(([u, x]) => `<p style="${ZWISCHEN}">${sicher(u)}</p>\n<p style="margin:0 0 18px;font-size:14px;line-height:21px;color:${TEXT}">${sicher(x)}</p>`).join('\n');
export const brief = (sprache, titel, teile) => [teile.map(ALS_TEXT).join('\n\n'),
  rahmen(sprache, 'left', [`<h1 style="margin:0 0 14px;font-size:24px;line-height:31px;font-weight:600;color:#FFFFFF">${sicher(titel)}</h1>`, ...teile.map(ALS_HTML)].join('\n'))];
