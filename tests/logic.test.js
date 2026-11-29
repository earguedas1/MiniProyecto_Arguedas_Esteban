import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { crearCotizador, filtrarLavados, validarCatalogo } from '../src/logic.js';
const catalogo = JSON.parse(await readFile(new URL('../data/lavados.json', import.meta.url)));

test('los doce precios coinciden con el catálogo original', () => {
  const esperado = [[5990,8990,11990,11990],[8990,14990,17990,19990],[11990,18990,21990,23990]];
  catalogo.lavados.forEach((lavado, i) => assert.deepEqual(Object.values(lavado.precios), esperado[i]));
});
test('automóvil Premium y moto Básico suman 20.980 colones', () => {
  const c = crearCotizador(catalogo);
  c.agregar('automovil', 'premium'); c.agregar('moto', 'basico');
  assert.equal(c.total(), 20980);
  assert.equal(c.obtener().length, 2);
});
test('los closures mantienen estados independientes y copias protegidas', () => {
  const a = crearCotizador(catalogo), b = crearCotizador(catalogo);
  a.agregar('suv', 'ceramico');
  const copia = a.obtener(); copia[0].precio = 1; copia.push({});
  assert.equal(a.total(), 21990); assert.deepEqual(b.obtener(), []);
});
test('quitar y reiniciar actualizan el total sin alterar otros vehículos', () => {
  const c = crearCotizador(catalogo);
  c.agregar('automovil', 'premium'); c.agregar('moto', 'basico');
  c.quitar(c.obtener()[0].id); assert.equal(c.total(), 5990);
  c.reiniciar(); assert.equal(c.total(), 0); assert.deepEqual(c.obtener(), []);
});
test('el filtro de presupuesto incluye el límite y permite cero coincidencias', () => {
  assert.deepEqual(filtrarLavados(catalogo, 'automovil', 14990).map(l => l.id), ['basico','premium']);
  assert.equal(filtrarLavados(catalogo, 'moto', 0).length, 0);
  assert.equal(filtrarLavados(catalogo, 'suv', null).length, 3);
});
test('rechaza vehículos, lavados y presupuestos inválidos sin cambiar el estado', () => {
  const c = crearCotizador(catalogo);
  assert.throws(() => c.agregar('camion', 'basico'));
  assert.throws(() => c.agregar('moto', 'inexistente'));
  for (const p of [-1, NaN, Infinity, 'barato']) assert.throws(() => filtrarLavados(catalogo, 'moto', p));
  assert.equal(c.total(), 0);
});
test('el catálogo no admite precios negativos, duplicados ni estructura incompleta', () => {
  assert.equal(validarCatalogo(catalogo), catalogo);
  for (const dato of [null, {}, {vehiculos: [], lavados: []}]) assert.throws(() => validarCatalogo(dato));
  const malo = structuredClone(catalogo); malo.lavados[0].precios.moto = -1;
  assert.throws(() => validarCatalogo(malo));
  const duplicado = structuredClone(catalogo); duplicado.lavados[1].id = duplicado.lavados[0].id;
  assert.throws(() => validarCatalogo(duplicado));
});

test('limita la cotización a dos vehículos y rechaza el tercero sin cambiar el total', () => {
  const c = crearCotizador(catalogo);
  c.agregar('automovil', 'premium'); c.agregar('moto', 'basico');
  assert.throws(() => c.agregar('suv', 'ceramico'), /máximo de 2 vehículos/);
  assert.equal(c.obtener().length, 2);
  assert.equal(c.total(), 20980);
});

test('quitar un vehículo libera un espacio sin permitir superar el máximo', () => {
  const c = crearCotizador(catalogo);
  c.agregar('automovil', 'premium'); c.agregar('moto', 'basico');
  c.quitar(c.obtener()[0].id);
  c.agregar('suv', 'ceramico');
  assert.equal(c.total(), 27980);
  assert.throws(() => c.agregar('pickup', 'basico'), /máximo de 2 vehículos/);
  assert.equal(c.obtener().length, 2);
});

test('reiniciar permite comenzar otra cotización de hasta dos vehículos', () => {
  const c = crearCotizador(catalogo);
  c.agregar('moto', 'basico'); c.agregar('moto', 'premium');
  c.reiniciar();
  c.agregar('automovil', 'basico'); c.agregar('suv', 'premium');
  assert.equal(c.total(), 26980);
  assert.throws(() => c.agregar('moto', 'basico'), /máximo de 2 vehículos/);
});
