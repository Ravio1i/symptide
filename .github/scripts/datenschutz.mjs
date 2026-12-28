// Hält persönliche Daten aus dem Repo: läuft vor jedem Commit und Push (.githooks) und als Pflicht in der CI (security).
// Geprüft wird nur Neues: hinzugefügte Zeilen, Dateinamen, Commit-Texte, in der CI auch Titel und Text des Pull Requests.
// Eine Namensliste gibt es bewusst nicht. Gesperrt sind die Stellen, an denen Personen im Code landen: Zeilen für die
// Tabelle personen, Personenlisten und ein Name neben Zugangsdaten. Einen Namen im Fließtext erkennt das nicht.
// Ein Fund nennt nur Ort und Art, nie den Wert, denn das Protokoll der CI ist öffentlich.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const MAIL_OK = /@(example\.(com|org|net|de)|beispiel\.de|users\.noreply\.github\.com|anthropic\.com|discipals\.app|[a-z]\.[a-z]{2,3})$/i;
// Erlaubt sind nur die erfundene Person „Test“, einzelne Buchstaben und Platzhalter
const erfunden = n => /^(test\b.*|\p{L}?|[-…?.]+|<.*>|\$\{.*\})$/iu.test(n.trim());
const fremd = (z, re, nr) => [...z.matchAll(re)].some(m => !erfunden(m[nr]));
const text = gruppe => `(["'\`])((?:(?!\\${gruppe}).)*)\\${gruppe}`;
// Der zweite Wert einer Zeile für personen ist der Name, der erste (id) darf auch ein Platzhalter oder eine Variable sein
const ZEILE = new RegExp(`(?:VALUES\\s*\\(|SELECT\\s|\\.(?:run|bind)\\()\\s*(?:${text(1)}|[\\w?.]+)\\s*,\\s*${text(3)}`, 'gi');
const NAME = new RegExp(`(?<![\\w-])["']?(?:name|vorname|nachname|first_?name|last_?name)["']?\\s*[:=]\\s*${text(1)}`, 'gi');
const REGELN = [
  ['Person für die Tabelle personen', z => /INSERT\s+(OR\s+\w+\s+)?INTO\s+personen\b/i.test(z) && fremd(z, ZEILE, 4)],
  ['Name neben Zugangsdaten', z => /(?<![\w-])["']?(e-?mail|adresse|kennung|passwor[dt]|telefon|phone|geburtstag|birthday)["']?\s*[:=]\s*["'`]/i.test(z) && fremd(z, NAME, 2)],
  ['Personenliste', z => /(?<![\w-])["']?(NUTZER|PERSONEN|USERS|MEMBERS)["']?\s*[:=]\s*["'`]?\s*[{[]\s*[^\s}\]]/.test(z) && !([...z.matchAll(NAME)].length && !fremd(z, NAME, 2))],
  ['Zugangscode einer Person (Hash)', z => /["']?code["']?\s*:\s*["'][\w-]{43}["']/.test(z) && !/"name"\s*:\s*"Test"/.test(z)],
  ['Zugangscode im Klartext', z => (z.match(/(?<![\w-])[A-HJ-NP-Z2-9]{12,32}(?![\w-])/g) || []).some(c => /\d/.test(c) && /[A-Z]/.test(c) && !/ABCDEFGH/.test(c))],
  ['E-Mail-Adresse', z => (z.match(/[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}/gi) || []).some(m => !MAIL_OK.test(m))],
  ['Telefonnummer', z => /(?<![\w.])(\+49|0049|0)[ /-]?1[5-7]\d[ /-]?\d{3,4}[ ]?\d{3,5}(?!\w)/.test(z)],
  ['IBAN', z => /(?<!\w)DE\d{2} ?(\d{4} ?){4}\d{2}(?!\w)/.test(z)]
];
const DATEI = /(^|\/)(\.env(\..+)?|\.dev\.vars(\..+)?|[^/]+\.(sqlite3?|db|pem|p8|p12|key))$/, DATEI_OK = /\.(example|beispiel)$/;
const OHNE = /(^|\/)package-lock\.json$|\.min\.js$|^LICENSE$|^licenses\//;

export const pruefe = zeile => REGELN.filter(([, r]) => r(zeile)).map(([n]) => n);

export function pruefeDiff(diff) {
  const funde = [];
  let datei = '', nr = 0, kopf = false;
  for (const z of diff.split('\n')) {
    if (z.startsWith('diff --git ')) { kopf = true; datei = ''; }
    else if (kopf && z.startsWith('+++ ')) {
      datei = z.slice(4).replace(/^"?b\//, '').replace(/"?\t?$/, '');
      if (datei !== '/dev/null' && DATEI.test(datei) && !DATEI_OK.test(datei)) funde.push([datei, 'Datei gehört nicht ins Repo']);
    } else if (z.startsWith('@@')) { kopf = false; nr = +z.match(/\+(\d+)/)[1]; }
    else if (!kopf && z.startsWith('+')) {
      if (!OHNE.test(datei)) for (const f of pruefe(z.slice(1))) funde.push([`${datei}:${nr}`, f]);
      nr++;
    }
  }
  return funde;
}

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 29 });
const DIFF = ['--no-color', '--no-ext-diff', '--no-renames', '-U0'];

// Jeder Commit einzeln: was in einem steht und im nächsten verschwindet, bleibt trotzdem in der Historie
export function pruefeCommits(commits) {
  return commits.flatMap(c => {
    const kurz = c.slice(0, 7), text = git('show', '-s', '--format=%B', c).split('\n');
    return [
      ...text.flatMap(z => pruefe(z).map(f => [`${kurz} Commit-Text`, f])),
      ...pruefeDiff(git('show', '--format=', '-m', '--first-parent', ...DIFF, c)).map(([o, f]) => [`${kurz} ${o}`, f])
    ];
  });
}

function main([art, wert]) {
  const liste = (...a) => git('rev-list', ...a).split('\n').filter(Boolean);
  let funde = [];
  if (art === '--staged') funde = pruefeDiff(git('diff', '--cached', ...DIFF));
  else if (art === '--bereich') {
    funde = pruefeCommits(liste(wert));
    (process.env.PR_TEXT || '').split('\n').forEach(z => pruefe(z).forEach(f => funde.push(['Titel, Branch oder Text des Pull Requests', f])));
  } else if (art === '--push') {
    // Von git auf der Eingabe: lokaler Ref, Commit, Ref auf GitHub, Commit dort
    for (const z of readFileSync(0, 'utf8').split('\n').filter(Boolean)) {
      const [, sha, ziel] = z.split(' ');
      if (/^0+$/.test(sha)) continue;
      funde.push(...pruefeCommits(liste(sha, '--not', '--remotes')));
      pruefe(ziel.replace(/[-_/]/g, ' ')).forEach(f => funde.push(['Name des Branches', f]));
    }
  } else { console.error('Aufruf: datenschutz.mjs --staged | --bereich A..B | --push'); process.exit(2); }

  if (!funde.length) return console.log('Datenschutz: nichts gefunden.');
  for (const [ort, f] of new Map(funde.map(x => [x.join(), x])).values()) console.error(`${process.env.GITHUB_ACTIONS ? '::error::' : '  '}${ort}: ${f}`);
  console.error('\nGestoppt: Das darf nicht ins Repo. Bitte entfernen, auch aus schon gemachten Commits, denn die Historie bleibt sichtbar.');
  process.exit(1);
}
if (process.argv[1]?.endsWith('datenschutz.mjs')) main(process.argv.slice(2));
