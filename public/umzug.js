// Umzug auf die eigene Adresse (ADR-0015). Passkeys, Privatmodus, Mitteilungen und das Symbol auf dem Home-Bildschirm hängen an der
// alten Adresse und lassen sich nicht mitnehmen. Darum erklärt die App nur dort, wie man wechselt. Kommt weg, wenn die alte Adresse abgeschaltet ist
globalThis.Umzug = (() => {
  const VON = 'app.symptide.workers.dev', NACH = 'app.sympti.de', MERK = 'tide-umzug';
  return {
    name: NACH, adresse: `https://${NACH}/`, hier: (host = location.hostname) => host === VON,
    // Von selbst nur einmal je Gerät, danach steht es in den Einstellungen. Ohne Speicher gar nicht, sonst käme es jedes Mal
    einmal(speicher = localStorage) { try { if (speicher.getItem(MERK)) return false; speicher.setItem(MERK, 1); return true; } catch (_) { return false; } },
  };
})();
