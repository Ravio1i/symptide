// Mitteilungen auf diesem Gerät ein- und ausschalten. Wann eine kommt, entscheidet der Server (src/mitteilung.js), gezeigt wird sie von sw.js.
// MERK sagt, dass sie hier an sind und ob das Mittel genannt werden darf. Beides gilt je Gerät, denn der Sperrbildschirm gehört zum Gerät
window.Melden = (() => {
  const MERK = 'tide-push'; // auch in store.js
  const lies = () => { try { return JSON.parse(localStorage.getItem(MERK)); } catch (_) { return null; } };
  const merke = x => { try { if (x) localStorage.setItem(MERK, JSON.stringify(x)); else localStorage.removeItem(MERK); } catch (_) {} };
  const kann = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin';
  let gemeldet = '';
  async function melde(offen) {
    const pm = (await navigator.serviceWorker.ready).pushManager; let a = await pm.getSubscription();
    if (!a) a = await pm.subscribe({ userVisibleOnly: true, applicationServerKey: (await Konto.pushKey()).k });
    const { endpoint, keys } = a.toJSON(), z = zone();
    await Konto.pushAn({ endpoint, p256dh: keys.p256dh, auth: keys.auth, zone: z, offen }); gemeldet = z;
  }
  return {
    kann, an: () => !!lies() && kann() && Notification.permission === 'granted', offen: () => !!lies()?.offen,
    // Fragt um Erlaubnis. false heißt: Das Gerät lässt keine zu
    async ein(offen = false) {
      if (await Notification.requestPermission() !== 'granted') return false;
      await melde(offen); merke({ offen }); return true;
    },
    // Schickt eine Testnachricht an dieses Gerät. true heißt: Der Zustelldienst hat sie angenommen
    async teste() {
      try { const a = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); return !!a && (await Konto.pushTest(a.endpoint)).ok === true; } catch (_) { return false; }
    },
    async aus() {
      const a = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (a) { await Konto.pushAus(a.endpoint); await a.unsubscribe().catch(() => {}); }
      merke(null);
    },
    // Beim Öffnen und nach einer Reise: Anmeldung, Adresse und Zeitzone können sich geändert haben.
    // Mitteilungen bleiben stehen, solange noch etwas dran ist: Schon Entsperren mit offener App zählt als Öffnen
    async frische(dran) {
      if (!this.an()) return;
      try { if (gemeldet !== zone()) await melde(this.offen()); if (!dran) (await (await navigator.serviceWorker.ready).getNotifications()).forEach(n => n.close()); } catch (_) {}
    },
  };
})();
