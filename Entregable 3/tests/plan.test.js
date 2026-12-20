import test from 'node:test';
import assert from 'node:assert/strict';
import { obtenerPrecio, fechaCostaRica, crearResumen, textoResumen } from '../src/plan.js';

test('las doce tarifas coinciden con el catálogo del emprendimiento', () => {
  const esperado = { moto: [5990, 8990, 11990], automovil: [8990, 14990, 18990], suv: [11990, 17990, 21990], pickup: [11990, 19990, 23990] };
  for (const [vehiculo, precios] of Object.entries(esperado)) {
    assert.deepEqual(['basico', 'premium', 'ceramico'].map(l => obtenerPrecio(vehiculo, l)), precios);
  }
  assert.throws(() => obtenerPrecio('otro', 'basico'));
  assert.throws(() => obtenerPrecio('automovil', 'otro'));
});

test('la fecha usa Costa Rica, incluso cerca de medianoche UTC', () => {
  assert.equal(fechaCostaRica(new Date('2026-12-13T02:00:00Z')), '2026-12-12');
});

const plan = { vehiculo: 'automovil', lavado: 'premium', zona: 'san-jose', fecha: '2026-12-14' };
const clima = { zonaId: 'san-jose', dias: [{ fecha: '2026-12-14', minima: 18, maxima: 25, lluvia: null }] };

test('el resumen toma el precio del catálogo y conserva datos meteorológicos ausentes', () => {
  const resumen = crearResumen({ ...plan, precio: 1 }, clima, '2026-12-12');
  assert.equal(resumen.precio, 14990);
  assert.equal(resumen.dia.lluvia, null);
  assert.equal(resumen.zona.nombre, 'San José');
  resumen.dia.maxima = 90;
  assert.equal(clima.dias[0].maxima, 25);
});

test('no genera un plan incompleto, vencido o con clima de otra zona', () => {
  assert.throws(() => crearResumen({ ...plan, lavado: null }, clima, '2026-12-12'));
  assert.throws(() => crearResumen({ ...plan, fecha: null }, clima, '2026-12-12'));
  assert.throws(() => crearResumen(plan, clima, '2026-12-15'));
  assert.throws(() => crearResumen(plan, { ...clima, zonaId: 'heredia' }, '2026-12-12'));
  assert.throws(() => crearResumen({ ...plan, fecha: '2026-12-15' }, clima, '2026-12-12'));
});

test('el resumen descargable identifica el carácter tentativo y los datos ausentes', () => {
  const texto = textoResumen(crearResumen(plan, clima, '2026-12-12'));
  assert.match(texto, /Premium/);
  assert.match(texto, /San José/);
  assert.match(texto, /Sin dato/);
  assert.match(texto, /Open-Meteo/);
  assert.match(texto, /no confirma una reserva/i);
});
