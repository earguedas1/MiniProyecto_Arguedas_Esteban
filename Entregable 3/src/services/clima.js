import { zonas } from '../data/zonas.js';
import { esFecha, fechaCostaRica } from '../plan.js';

const errorDatos = () => new Error('La respuesta del pronóstico no tiene el formato esperado. Intentá actualizarla.');
const numeroValido = (valor, min, max) => valor === null || (typeof valor === 'number' && Number.isFinite(valor) && valor >= min && valor <= max);

export function normalizarPronostico(respuesta, hoy = fechaCostaRica()) {
  const daily = respuesta?.daily;
  const campos = ['time', 'temperature_2m_min', 'temperature_2m_max', 'precipitation_probability_max', 'weather_code'];
  if (respuesta?.timezone !== 'America/Costa_Rica' || !campos.every(campo => Array.isArray(daily?.[campo]))) throw errorDatos();
  const unidades = respuesta.daily_units;
  if (unidades?.temperature_2m_min !== '°C' || unidades?.temperature_2m_max !== '°C' || unidades?.precipitation_probability_max !== '%') throw errorDatos();
  if (daily.time.length > 7 || campos.some(campo => daily[campo].length !== daily.time.length)) throw errorDatos();
  const dias = daily.time.map((fecha, i) => {
    const minima = daily.temperature_2m_min[i], maxima = daily.temperature_2m_max[i];
    const lluvia = daily.precipitation_probability_max[i], codigo = daily.weather_code[i];
    if (!esFecha(fecha) || (i > 0 && fecha <= daily.time[i - 1])
      || !numeroValido(minima, -90, 65) || !numeroValido(maxima, -90, 65)
      || !numeroValido(lluvia, 0, 100) || !numeroValido(codigo, 0, 99)
      || (codigo !== null && !Number.isInteger(codigo))
      || (minima !== null && maxima !== null && minima > maxima)) throw errorDatos();
    return { fecha, minima, maxima, lluvia, codigo };
  });
  const limite = new Date(`${hoy}T12:00:00Z`);
  limite.setUTCDate(limite.getUTCDate() + 6);
  return dias.filter(d => d.fecha >= hoy && d.fecha <= limite.toISOString().slice(0, 10));
}

export async function consultarPronostico(zonaId, { signal, fetchImpl = fetch, hoy = fechaCostaRica() } = {}) {
  const zona = zonas.find(z => z.id === zonaId);
  if (!zona) throw new Error('Elegí una zona de la lista.');
  signal?.throwIfAborted();
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: zona.latitud, longitude: zona.longitud,
    daily: 'temperature_2m_min,temperature_2m_max,precipitation_probability_max,weather_code',
    timezone: 'America/Costa_Rica', temperature_unit: 'celsius', forecast_days: '7',
  }).toString();
  let respuesta;
  try {
    respuesta = await fetchImpl(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)].filter(Boolean)),
      redirect: 'error', cache: 'no-store',
    });
  } catch (error) {
    if (signal?.aborted) throw signal.reason;
    if (error?.name === 'TimeoutError') throw new Error('La consulta tardó demasiado. Intentá de nuevo.');
    throw new Error('No pudimos consultar el clima. Revisá tu conexión e intentá de nuevo.');
  }
  if (!respuesta.ok) throw new Error(respuesta.status === 429
    ? 'Open-Meteo recibió muchas consultas. Esperá un momento y volvé a intentar.'
    : 'Open-Meteo no está disponible en este momento. Intentá de nuevo.');
  let datos;
  try { datos = await respuesta.json(); } catch { throw errorDatos(); }
  return { zonaId, dias: normalizarPronostico(datos, hoy), consultado: new Date().toISOString() };
}

export const temperatura = valor => valor === null ? 'Sin dato' : `${Math.round(valor)} °C`;
export const probabilidad = valor => valor === null ? 'Sin dato' : `${valor}%`;

export function descripcionClima(codigo) {
  if (codigo === 0) return 'Despejado';
  if (codigo === 1 || codigo === 2) return 'Parcialmente nublado';
  if (codigo === 3) return 'Nublado';
  if (codigo === 45 || codigo === 48) return 'Neblina';
  if (codigo >= 51 && codigo <= 57) return 'Llovizna';
  if (codigo >= 61 && codigo <= 67) return 'Lluvia';
  if (codigo >= 71 && codigo <= 77) return 'Nieve';
  if (codigo >= 80 && codigo <= 86) return 'Chubascos';
  if (codigo >= 95) return 'Tormenta';
  return 'Condición no disponible';
}
