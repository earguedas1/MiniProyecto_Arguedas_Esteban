import test from 'node:test';
import assert from 'node:assert/strict';
import { crearConsultaHistorial } from '../src/historial.js';
const barras = () => ({
  bars: [{
    t: '2026-12-04T05:00:00Z',
    c: 100,
    v: 10
  }],
  parcial: false
});
test('el historial comparte consultas concurrentes y reutiliza resultados solo durante 30 segundos', async () => {
  let llamadas = 0,
    reloj = 0;
  const consulta = crearConsultaHistorial(async () => {
    llamadas++;
    return barras();
  }, {
    ahora: () => reloj
  });
  const [a, b] = await Promise.all([consulta.obtener('AAPL', 30), consulta.obtener('AAPL', 30)]);
  assert.deepEqual(a, b);
  assert.equal(llamadas, 1);
  await consulta.obtener('AAPL', 30);
  assert.equal(llamadas, 1);
  reloj = 30001;
  await consulta.obtener('AAPL', 30);
  assert.equal(llamadas, 2);
});
test('clave incluye símbolo y período; la caché es acotada y no guarda errores', async () => {
  let llamadas = 0;
  const consulta = crearConsultaHistorial(async s => {
    llamadas++;
    if (s === 'ERROR') throw Error('red');
    return barras();
  }, {
    limite: 2
  });
  await consulta.obtener('AAPL', 30);
  await consulta.obtener('AAPL', 90);
  await consulta.obtener('MSFT', 30);
  await consulta.obtener('AAPL', 30);
  assert.equal(llamadas, 4);
  await assert.rejects(consulta.obtener('ERROR', 30));
  await assert.rejects(consulta.obtener('ERROR', 30));
  assert.equal(llamadas, 6);
});
test('invalidar al cambiar conexión evita reutilizar datos, incluidas respuestas tardías', async () => {
  let resolver,
    llamadas = 0;
  const consulta = crearConsultaHistorial(() => {
    llamadas++;
    return llamadas === 1 ? new Promise(r => resolver = r) : Promise.resolve(barras());
  });
  const antigua = consulta.obtener('AAPL', 30);
  await Promise.resolve();
  consulta.invalidar();
  await consulta.obtener('AAPL', 30);
  resolver(barras());
  await antigua;
  await consulta.obtener('AAPL', 30);
  assert.equal(llamadas, 2);
});
test('un historial sin cierres válidos no queda guardado y permite reintentar', async () => {
  let llamadas = 0;
  const consulta = crearConsultaHistorial(async () => {
    llamadas++;
    return {
      bars: [{
        t: 'invalida',
        c: -2
      }]
    };
  });
  await assert.rejects(consulta.obtener('AAPL', 30));
  await assert.rejects(consulta.obtener('AAPL', 30));
  assert.equal(llamadas, 2);
});
