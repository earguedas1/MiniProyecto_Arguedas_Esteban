import { validarCatalogo } from './logic.js';

export async function cargarCatalogo(solicitar = globalThis.fetch) {
  const respuesta = await solicitar(new URL('../data/lavados.json', import.meta.url));
  if (!respuesta.ok) throw new Error('No se pudo cargar el catálogo. Revisá la conexión y volvé a intentar.');
  const catalogo = await respuesta.json();
  return validarCatalogo(catalogo);
}

export function generarCotizacion(items) {
  // Simula una API: Promise representa un resultado futuro que puede fallar.
  // Las copias capturan los importes al solicitar, antes de la demora asíncrona.
  return new Promise((resolve, reject) => {
    if (!Array.isArray(items) || !items.length) {
      reject(new Error('Agregá al menos un vehículo para generar la cotización.'));
      return;
    }
    if (items.some(item => !item || typeof item.vehiculo !== 'string' ||
        typeof item.lavado !== 'string' || !Number.isSafeInteger(item.precio) || item.precio <= 0)) {
      reject(new Error('La cotización contiene un servicio inválido.'));
      return;
    }
    const copia = items.map(item => ({ ...item }));
    setTimeout(() => resolve({
      items: copia,
      total: copia.reduce((suma, item) => suma + item.precio, 0),
      fecha: new Intl.DateTimeFormat('es-CR', { dateStyle: 'long', timeZone: 'America/Costa_Rica' }).format(new Date())
    }), 450);
  });
}
