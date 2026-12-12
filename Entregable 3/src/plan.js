import catalogo from './data/catalogo.js';
import { zonas } from './data/zonas.js';

export const planInicial = { vehiculo: 'automovil', lavado: null, zona: 'san-jose', fecha: null };
export const moneda = valor => new Intl.NumberFormat('es-CR', {
  style: 'currency', currency: 'CRC', maximumFractionDigits: 0,
}).format(valor);

export function fechaCostaRica(instante = new Date()) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Costa_Rica', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(instante);
  const valor = tipo => partes.find(p => p.type === tipo).value;
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

export function esFecha(valor) {
  return typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)
    && Number.isFinite(Date.parse(`${valor}T12:00:00Z`))
    && new Date(`${valor}T12:00:00Z`).toISOString().slice(0, 10) === valor;
}

export const fechaLegible = fecha => new Intl.DateTimeFormat('es-CR', {
  timeZone: 'America/Costa_Rica', weekday: 'long', day: 'numeric', month: 'short',
}).format(new Date(`${fecha}T12:00:00-06:00`));

export function obtenerPrecio(vehiculoId, lavadoId) {
  const lavado = catalogo.lavados.find(l => l.id === lavadoId);
  const vehiculo = catalogo.vehiculos.find(v => v.id === vehiculoId);
  if (!vehiculo || !lavado) throw new Error('Elegí un vehículo y un lavado del catálogo.');
  return lavado.precios[vehiculo.id];
}

export function crearResumen(plan, clima, hoy = fechaCostaRica()) {
  const precio = obtenerPrecio(plan.vehiculo, plan.lavado);
  const zona = zonas.find(z => z.id === plan.zona);
  const dia = clima?.dias?.find(d => d.fecha === plan.fecha);
  if (!zona || clima?.zonaId !== zona.id || !esFecha(plan.fecha) || plan.fecha < hoy || !dia) {
    throw new Error('Elegí una fecha del pronóstico disponible para esta zona.');
  }
  return {
    vehiculo: { ...catalogo.vehiculos.find(v => v.id === plan.vehiculo) },
    lavado: { ...catalogo.lavados.find(l => l.id === plan.lavado) },
    zona: { ...zona }, dia: { ...dia }, precio,
  };
}

export function textoResumen(resumen) {
  const dato = (valor, unidad) => valor === null ? 'Sin dato' : `${valor}${unidad}`;
  return [
    'ELITE PLANNER - PLAN DE LAVADO',
    `Vehículo: ${resumen.vehiculo.nombre}`, `Servicio: ${resumen.lavado.nombre}`,
    `Precio informativo: ${moneda(resumen.precio)}`, `Zona: ${resumen.zona.nombre}`,
    `Fecha tentativa: ${fechaLegible(resumen.dia.fecha)}`,
    `Temperatura: mínima ${dato(resumen.dia.minima, ' °C')}, máxima ${dato(resumen.dia.maxima, ' °C')}`,
    `Probabilidad máxima diaria de precipitación: ${dato(resumen.dia.lluvia, '%')}`,
    'Fuente del pronóstico: Open-Meteo (https://open-meteo.com/), CC BY 4.0.',
    '', 'Este plan no confirma una reserva. El pronóstico puede cambiar.',
  ].join('\r\n');
}
