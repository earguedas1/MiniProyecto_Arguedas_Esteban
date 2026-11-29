import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, generarCotizacion } from '../src/async.js';
const catalogo = JSON.parse(await readFile(new URL('../data/lavados.json', import.meta.url)));

test('carga y valida el JSON de una respuesta HTTP correcta', async () => {
  const resultado = await cargarCatalogo(async () => new Response(JSON.stringify(catalogo)));
  assert.deepEqual(resultado, catalogo);
});
test('propaga errores de red, HTTP y JSON para que la interfaz pueda mostrarlos', async () => {
  await assert.rejects(cargarCatalogo(async () => { throw new Error('Sin conexión'); }), /conexión/);
  await assert.rejects(cargarCatalogo(async () => new Response('', {status:404})), /cargar/);
  await assert.rejects(cargarCatalogo(async () => new Response('no es JSON')));
  await assert.rejects(cargarCatalogo(async () => new Response('{}')), /catálogo/);
});
test('generar cotización vacía rechaza la promesa con un mensaje útil', async () => {
  await assert.rejects(generarCotizacion([]), /Agregá al menos un vehículo/);
});
test('genera un resumen independiente con el total y fecha local', async () => {
  const items = [{id:1,vehiculo:'Automóvil',lavado:'Premium',precio:14990},{id:2,vehiculo:'Motocicleta',lavado:'Básico',precio:5990}];
  const promesa = generarCotizacion(items);
  items[0].precio = 1;
  const resumen = await promesa;
  assert.equal(resumen.total, 20980); assert.equal(resumen.items[0].precio, 14990);
  assert.ok(resumen.fecha); assert.equal(resumen.items.length, 2);
});
test('no genera cotizaciones con importes o líneas inválidas', async () => {
  for (const items of [[{precio:-1}], [{precio:NaN}], [null], 'texto']) {
    await assert.rejects(generarCotizacion(items));
  }
});
