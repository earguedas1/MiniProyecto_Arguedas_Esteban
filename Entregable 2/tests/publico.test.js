import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { construirPublico } from '../scripts/build-public.mjs';
test('el build público contiene el panel compartido, sin formulario de claves, token, servidor ni APIs de órdenes', async () => {
  const destino = await mkdtemp(join(tmpdir(), 'paper-public-'));
  try {
    await construirPublico(destino);
    const html = await readFile(join(destino, 'index.html'), 'utf8');
    assert.match(html, /public-main.js/);
    assert.match(html, /demostración/i);
    assert.doesNotMatch(html, /paper-token|__SESSION_TOKEN__|connect-dialog|api-secret|review-dialog|order-form/);
    const modulos = await readdir(join(destino, 'src'));
    assert.ok(modulos.includes('mercado.js'));
    assert.ok(!modulos.some(n => ['main.js', 'api.js', 'ordenes.js', 'alpaca.js'].includes(n)));
    for (const m of modulos) {
      const s = await readFile(join(destino, 'src', m), 'utf8');
      assert.doesNotMatch(s, /APCA-API|paper-api\.alpaca|\/api\/orders|\/api\/connect/);
    }
  } finally {
    await rm(destino, {
      recursive: true,
      force: true
    });
  }
});
