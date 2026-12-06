import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { crearServidor } from '../server.mjs';
test('el servidor protege APIs y secretos, sirve solo archivos permitidos y no admite otros orígenes', async () => {
  let conexiones = 0,
    falloInterno = false;
  const sesion = {
    estado: () => {
      if (falloInterno) throw new Error('INTERNO_NO_EXPONER');
      return {
        connected: false,
        environment: 'paper'
      };
    },
    conectar: async () => {
      conexiones++;
      return {
        connected: true,
        environment: 'paper'
      };
    }
  };
  const servidor = crearServidor({
    sesion
  });
  servidor.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  const base = `http://127.0.0.1:${servidor.address().port}`;
  try {
    const principal = await fetch(base),
      html = await principal.text();
    assert.equal(principal.status, 200);
    assert.ok(principal.headers.get('content-security-policy').includes("frame-ancestors 'none'"));
    const token = html.match(/name="paper-token" content="([a-f0-9]+)"/)[1];
    assert.equal((await fetch(base + '/api/status')).status, 403);
    assert.equal((await fetch(base + '/api/status', {
      headers: {
        'X-Paper-Token': token
      }
    })).status, 200);
    for (const ruta of ['/.env', '/.git/config', '/server/alpaca.js', '/package.json']) assert.equal((await fetch(base + ruta)).status, 404);
    const headers = {
      'X-Paper-Token': token,
      'Content-Type': 'application/json'
    };
    assert.equal((await fetch(base + '/api/connect', {
      method: 'POST',
      headers: {
        ...headers,
        Origin: 'https://externo.example'
      },
      body: '{}'
    })).status, 403);
    assert.equal((await fetch(base + '/api/connect', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        key: 'test-key',
        secret: 'test-secret',
        environment: 'live'
      })
    })).status, 400);
    assert.equal((await fetch(base + '/api/connect', {
      method: 'POST',
      headers,
      body: 'no JSON'
    })).status, 400);
    assert.equal((await fetch(base + '/api/connect', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        key: 'x'.repeat(9000),
        secret: 'test-secret'
      })
    })).status, 413);
    assert.equal(conexiones, 0);
    assert.equal((await fetch(base + '/api/connect', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        key: 'test-key',
        secret: 'test-secret'
      })
    })).status, 200);
    assert.equal(conexiones, 1);
    assert.equal((await fetch(base + '/api/orders', {
      method: 'POST',
      headers,
      body: '{}'
    })).status, 404);
    assert.equal((await fetch(base + '/api/status?url=https://api.alpaca.markets', {
      headers
    })).status, 400);
    falloInterno = true;
    const fallo = await fetch(base + '/api/status', {
      headers
    });
    assert.equal(fallo.status, 500);
    assert.ok(!(await fallo.text()).includes('INTERNO_NO_EXPONER'));
  } finally {
    servidor.closeAllConnections();
    await new Promise(r => servidor.close(r));
  }
});
