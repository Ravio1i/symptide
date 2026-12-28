import { hash, zufall } from '../../src/anmeldung.js';

// Meldet eine Person an, ohne den Weg dorthin: legt eine Sitzung an und liefert den Wert ihres Kekses. Die Wege selbst prüft anmeldung.test.mjs
export async function anmelden(env, id) {
  const s = zufall(32);
  env.DB.roh.prepare('INSERT INTO sitzungen VALUES(?,?,?)').run(await hash(s), id, Date.now() + 390 * 864e5);
  return s;
}
