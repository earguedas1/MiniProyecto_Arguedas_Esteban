import test from 'node:test';
import assert from 'node:assert/strict';
import { crearApi } from '../src/api.js';
test('envía credenciales por POST al puente local y usa token sin ponerlas en la URL', async () => {
  const llamadas = [];
  const api = crearApi({
    token: 'csrf-prueba',
    solicitar: async (u, o) => {
      llamadas.push({
        u,
        o
      });
      return new Response(JSON.stringify({
        data: {
          connected: true
        }
      }));
    }
  });
  await api.conectar('paper-key', 'paper-secret');
  assert.equal(llamadas[0].u, '/api/connect');
  assert.equal(llamadas[0].o.method, 'POST');
  assert.equal(llamadas[0].o.headers['X-Paper-Token'], 'csrf-prueba');
  assert.equal(JSON.parse(llamadas[0].o.body).secret, 'paper-secret');
});
test('confirmar solo envía el ID de una intención ya revisada', async () => {
  let cuerpo;
  const api = crearApi({
    token: 'x',
    solicitar: async (u, o) => {
      cuerpo = JSON.parse(o.body);
      return new Response(JSON.stringify({
        data: {
          status: 'accepted'
        }
      }));
    }
  });
  await api.confirmar('intent-1');
  assert.deepEqual(cuerpo, {
    intentId: 'intent-1'
  });
});
test('HTTP y respuestas inválidas producen errores y conservan resultado incierto', async () => {
  const api = crearApi({
    token: 'x',
    solicitar: async () => new Response(JSON.stringify({
      error: 'Pendiente',
      orderState: 'unknown',
      clientOrderId: 'paper-12345678'
    }), {
      status: 409
    })
  });
  await assert.rejects(api.confirmar('x'), e => e.status === 409 && e.orderState === 'unknown');
  for (const respuesta of [() => new Response('no JSON'), () => new Response('{}'), () => {
    throw new Error('red');
  }]) {
    await assert.rejects(crearApi({
      token: 'x',
      solicitar: respuesta
    }).estado());
  }
});
