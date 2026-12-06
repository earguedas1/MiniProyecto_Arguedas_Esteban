import test from 'node:test';
import assert from 'node:assert/strict';
import { crearSesionPaper } from '../server/alpaca.js';
const key = 'paper-key-test',
  secret = 'paper-secret-test';
const cuenta = {
  status: 'ACTIVE',
  currency: 'USD',
  trading_blocked: false,
  account_number: 'NO_EXPONER'
};
const activo = {
  symbol: 'AAPL',
  class: 'us_equity',
  status: 'active',
  tradable: true
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status
});
function proveedor(extra = () => null) {
  const llamadas = [];
  const solicitar = async (url, opciones) => {
    const u = new URL(url);
    llamadas.push({
      url: u,
      opciones
    });
    const especial = await extra(u, opciones, llamadas);
    if (especial) return especial;
    if (u.pathname === '/v2/account') return json(cuenta);
    if (u.pathname === '/v2/assets/AAPL') return json(activo);
    if (u.pathname === '/v2/orders' && opciones.method === 'POST') {
      const o = JSON.parse(opciones.body);
      return json({
        ...o,
        id: 'order-123',
        status: 'accepted',
        filled_qty: '0',
        filled_avg_price: null
      });
    }
    return json({});
  };
  return {
    llamadas,
    solicitar
  };
}
test('rechaza claves y entradas inválidas antes de contactar Alpaca', async () => {
  const p = proveedor(),
    s = crearSesionPaper(p);
  await assert.rejects(s.conectar('', ''));
  assert.equal(p.llamadas.length, 0);
  await assert.rejects(s.cotizaciones('AAPL'));
});
test('solo conecta con Paper y no devuelve claves ni identificadores de cuenta', async () => {
  const p = proveedor(),
    s = crearSesionPaper(p);
  const resultado = await s.conectar(key, secret);
  assert.equal(s.estado().connected, true);
  assert.equal(p.llamadas[0].url.origin, 'https://paper-api.alpaca.markets');
  assert.equal(p.llamadas[0].opciones.redirect, 'error');
  const texto = JSON.stringify(resultado);
  assert.ok(!texto.includes(secret));
  assert.ok(!texto.includes(key));
  assert.ok(!texto.includes('NO_EXPONER'));
  s.desconectar();
  assert.equal(s.estado().connected, false);
});
test('snapshots usan feed IEX, símbolos validados y host fijo de datos', async () => {
  const p = proveedor(u => u.pathname.endsWith('/snapshots') ? json({
    AAPL: {
      latestTrade: {
        p: 10,
        t: '2026-12-04T20:00:00Z'
      },
      dailyBar: {
        c: 10,
        v: 1
      },
      prevDailyBar: {
        c: 9
      }
    }
  }) : null);
  const s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const datos = await s.cotizaciones('aapl');
  assert.equal(datos.AAPL.latestTrade.p, 10);
  assert.equal(p.llamadas[1].url.origin, 'https://data.alpaca.markets');
  assert.equal(p.llamadas[1].url.searchParams.get('feed'), 'iex');
  await assert.rejects(s.cotizaciones('AAPL/../../account'));
});
test('preparar revisa el activo, no envía compras y confirmar no duplica bajo concurrencia', async () => {
  const p = proveedor(),
    s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const intento = await s.preparar('AAPL', '2');
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 0);
  const respuestas = await Promise.allSettled([s.confirmar(intento.intentId), s.confirmar(intento.intentId)]);
  assert.equal(respuestas.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 1);
  const deNuevo = await s.confirmar(intento.intentId);
  assert.equal(deNuevo.client_order_id, intento.clientOrderId);
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 1);
});
test('una cuenta/activo bloqueados y cantidades alteradas no producen órdenes', async () => {
  const p = proveedor(u => u.pathname.includes('/assets/') ? json({
    ...activo,
    tradable: false
  }) : null);
  const s = crearSesionPaper(p);
  await s.conectar(key, secret);
  await assert.rejects(s.preparar('AAPL', '1'));
  await assert.rejects(s.preparar('AAPL', '1e2'));
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 0);
  const bloqueado = crearSesionPaper(proveedor(u => u.pathname === '/v2/account' ? json({
    ...cuenta,
    trading_blocked: true
  }) : null));
  await bloqueado.conectar(key, secret);
  await assert.rejects(bloqueado.preparar('AAPL', '1'));
});
test('cambiar de conexión invalida la intención preparada', async () => {
  const p = proveedor(),
    s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const intento = await s.preparar('AAPL', '1');
  await s.conectar(key, secret);
  await assert.rejects(s.confirmar(intento.intentId));
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 0);
});
test('resultado incierto conserva el ID y nunca repite el POST', async () => {
  const p = proveedor((u, o) => {
    if (o.method === 'POST') throw new Error('timeout ' + secret);
    return null;
  });
  const s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const i = await s.preparar('AAPL', '1');
  await assert.rejects(s.confirmar(i.intentId), e => e.orderState === 'unknown' && e.clientOrderId === i.clientOrderId && !e.message.includes(secret));
  await assert.rejects(s.confirmar(i.intentId));
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 1);
});
test('consulta por client_order_id y un 404 se mantiene como resultado desconocido', async () => {
  const p = proveedor(u => u.pathname === '/v2/orders:by_client_order_id' ? json({}, 404) : null);
  const s = crearSesionPaper(p);
  await s.conectar(key, secret);
  await assert.rejects(s.consultarOrden('paper-12345678'), e => e.orderState === 'unknown');
  assert.equal(p.llamadas.at(-1).url.searchParams.get('client_order_id'), 'paper-12345678');
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 0);
});
test('JSON inválido, HTTP y excepciones de red son errores legibles sin secretos', async () => {
  for (const respuesta of [() => json({
    message: secret
  }, 401), () => new Response('no JSON'), () => {
    throw new Error(secret);
  }]) {
    const s = crearSesionPaper({
      solicitar: respuesta
    });
    await assert.rejects(s.conectar(key, secret), e => !e.message.includes(secret));
  }
});
test('el historial limita el período y valida barras vacías/inesperadas', async () => {
  const p = proveedor(u => u.pathname.endsWith('/bars') ? json({
    bars: []
  }) : null);
  const s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const r = await s.historial('AAPL', 30);
  assert.deepEqual(r.bars, []);
  await assert.rejects(s.historial('AAPL', 900));
});
test('una respuesta de orden que no coincide con lo revisado no se presenta como confirmación', async () => {
  const p = proveedor((u, o) => o.method === 'POST' ? json({
    ...JSON.parse(o.body),
    qty: '5',
    id: 'order-123',
    status: 'filled',
    filled_qty: '5',
    filled_avg_price: '100'
  }) : null);
  const s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const i = await s.preparar('AAPL', '2');
  await assert.rejects(s.confirmar(i.intentId), e => e.orderState === 'unknown');
});
test('una intención vencida no se envía a Alpaca', async () => {
  let reloj = 1000;
  const p = proveedor(),
    s = crearSesionPaper({
      ...p,
      ahora: () => reloj
    });
  await s.conectar(key, secret);
  const i = await s.preparar('AAPL', '1');
  reloj += 300001;
  await assert.rejects(s.confirmar(i.intentId), /venció/);
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 0);
});
test('bloquea nuevas intenciones entre pestañas hasta conciliar una respuesta incierta, incluso tras reconectar', async () => {
  let enviada = null;
  const p = proveedor((u, o) => {
    if (o.method === 'POST') {
      enviada = JSON.parse(o.body);
      throw new Error('corte de red');
    }
    if (u.pathname === '/v2/orders:by_client_order_id') return json({
      ...enviada,
      id: 'order-123',
      status: 'accepted',
      filled_qty: '0'
    });
    return null;
  });
  const s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const i = await s.preparar('AAPL', '1'),
    otra = await s.preparar('AAPL', '2');
  await assert.rejects(s.confirmar(i.intentId));
  await assert.rejects(s.confirmar(otra.intentId), e => e.clientOrderId === i.clientOrderId);
  s.desconectar();
  await s.conectar(key, secret);
  await assert.rejects(s.preparar('AAPL', '2'), e => e.clientOrderId === i.clientOrderId);
  await s.consultarOrden(i.clientOrderId);
  await s.preparar('AAPL', '2');
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 1);
});
test('la conciliación comprueba también el símbolo y cantidad de la intención original', async () => {
  let enviada;
  const p = proveedor((u, o) => {
    if (o.method === 'POST') {
      enviada = JSON.parse(o.body);
      throw new Error('corte');
    }
    if (u.pathname === '/v2/orders:by_client_order_id') return json({
      ...enviada,
      symbol: 'MSFT',
      id: 'order-123',
      status: 'accepted',
      filled_qty: '0'
    });
    return null;
  });
  const s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const i = await s.preparar('AAPL', '1');
  await assert.rejects(s.confirmar(i.intentId));
  await assert.rejects(s.consultarOrden(i.clientOrderId), e => e.orderState === 'unknown');
});
test('conciliar una intención preparada cancela atómicamente una compra que nunca fue enviada', async () => {
  const p = proveedor(),
    s = crearSesionPaper(p);
  await s.conectar(key, secret);
  const i = await s.preparar('AAPL', '1');
  const r = await s.consultarOrden(i.clientOrderId);
  assert.equal(r.notSubmitted, true);
  assert.equal(r.clientOrderId, i.clientOrderId);
  await assert.rejects(s.confirmar(i.intentId), e => e.orderState === 'rejected');
  assert.equal(p.llamadas.filter(l => l.opciones.method === 'POST').length, 0);
  await s.preparar('AAPL', '2');
});
