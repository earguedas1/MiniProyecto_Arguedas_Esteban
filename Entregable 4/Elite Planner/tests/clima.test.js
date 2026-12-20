import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizarPronostico, consultarPronostico } from '../src/services/clima.js';

const respuesta = () => ({
  timezone: 'America/Costa_Rica',
  daily_units: { temperature_2m_min: '°C', temperature_2m_max: '°C', precipitation_probability_max: '%' },
  daily: { time: ['2026-12-12', '2026-12-13'], temperature_2m_min: [18, null],
    temperature_2m_max: [25, 26], precipitation_probability_max: [0, null], weather_code: [1, null] },
});

test('transforma el JSON sin inventar temperatura o lluvia cuando faltan', () => {
  const bruto = respuesta();
  const copia = structuredClone(bruto);
  const dias = normalizarPronostico(bruto, '2026-12-12');
  assert.equal(dias[0].lluvia, 0);
  assert.equal(dias[1].lluvia, null);
  assert.equal(dias[1].minima, null);
  assert.deepEqual(bruto, copia);
});

test('rechaza esquemas, longitudes, unidades y rangos incoherentes', () => {
  for (const cambiar of [
    p => { p.daily.temperature_2m_min = []; },
    p => { p.daily.precipitation_probability_max[0] = 101; },
    p => { p.daily.temperature_2m_max[0] = '25'; },
    p => { p.daily.temperature_2m_min[0] = 30; },
    p => { p.daily.time[0] = '2026-02-30'; },
    p => { p.daily.time[1] = p.daily.time[0]; },
    p => { p.timezone = 'UTC'; },
    p => { p.daily_units.temperature_2m_max = '°F'; },
  ]) {
    const p = respuesta(); cambiar(p);
    assert.throws(() => normalizarPronostico(p, '2026-12-12'));
  }
  assert.throws(() => normalizarPronostico({}));
});

test('devuelve vacío ante ausencia de días y no ofrece días pasados', () => {
  assert.deepEqual(normalizarPronostico(respuesta(), '2026-12-14'), []);
  const p = respuesta();
  for (const campo of Object.keys(p.daily)) p.daily[campo] = [];
  assert.deepEqual(normalizarPronostico(p), []);
});

test('consulta solamente el host fijo con zona, siete días y sin claves', async () => {
  let llamada;
  const fetchImpl = async (url, opciones) => {
    llamada = { url: new URL(url), opciones };
    return { ok: true, json: async () => respuesta() };
  };
  const clima = await consultarPronostico('san-jose', { fetchImpl, hoy: '2026-12-12' });
  assert.equal(llamada.url.origin, 'https://api.open-meteo.com');
  assert.equal(llamada.url.searchParams.get('forecast_days'), '7');
  assert.equal(llamada.url.searchParams.get('timezone'), 'America/Costa_Rica');
  assert.equal(llamada.url.searchParams.has('apikey'), false);
  assert.equal(clima.zonaId, 'san-jose');
  await assert.rejects(consultarPronostico('http://otro.local', { fetchImpl }), /zona/i);
});

test('HTTP, JSON inválido y red generan mensajes comprensibles', async () => {
  await assert.rejects(consultarPronostico('san-jose', { fetchImpl: async () => ({ ok: false, status: 429 }) }), /muchas consultas/i);
  await assert.rejects(consultarPronostico('san-jose', { fetchImpl: async () => ({ ok: false, status: 503 }) }), /Open-Meteo/i);
  await assert.rejects(consultarPronostico('san-jose', { fetchImpl: async () => ({ ok: true, json: async () => { throw new SyntaxError(); } }) }), /respuesta/i);
  await assert.rejects(consultarPronostico('san-jose', { fetchImpl: async () => { throw new TypeError(); } }), /conexión/i);
});

test('una solicitud cancelada permanece cancelada', async () => {
  const controller = new AbortController(); controller.abort();
  await assert.rejects(consultarPronostico('san-jose', { signal: controller.signal }), { name: 'AbortError' });
});
