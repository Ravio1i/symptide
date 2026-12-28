import assert from 'node:assert/strict';
// Ein Mistral im Speicher: f bekommt die Nachrichten und gibt den Text der Antwort zurück. Wirft f, antwortet Mistral mit einem Fehler
export function mistral(env, f) {
  env.MISTRAL_KEY = 'geheim';
  globalThis.fetch = async (url, o) => {
    assert.equal(url, 'https://api.eu.mistral.ai/v1/chat/completions'); assert.equal(o.headers.authorization, 'Bearer geheim');
    const b = JSON.parse(o.body); assert.deepEqual(Object.keys(b).sort(), ['max_tokens', 'messages', 'model', 'reasoning_effort', 'temperature']); // sonst geht nichts mit
    let content; try { content = f(b.messages); } catch { return Response.json({ message: 'aus' }, { status: 429 }); }
    return Response.json({ choices: [{ message: { role: 'assistant', content } }] });
  };
}
