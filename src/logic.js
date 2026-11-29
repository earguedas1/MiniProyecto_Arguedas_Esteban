// Reglas de negocio: sin DOM ni solicitudes de red.
export const LIMITE_VEHICULOS = 2;
export function validarCatalogo(catalogo) {
  const error = () => { throw new Error('El catálogo de lavados tiene datos inválidos.'); };
  if (!catalogo || !Array.isArray(catalogo.vehiculos) || !catalogo.vehiculos.length ||
      !Array.isArray(catalogo.lavados) || !catalogo.lavados.length) error();
  for (const lista of [catalogo.vehiculos, catalogo.lavados]) {
    const ids = new Set();
    for (const item of lista) {
      if (!item || typeof item.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(item.id) ||
          typeof item.nombre !== 'string' || !item.nombre.trim() || ids.has(item.id)) error();
      ids.add(item.id);
    }
  }
  for (const lavado of catalogo.lavados) {
    if (typeof lavado.descripcion !== 'string' || !Array.isArray(lavado.incluye) ||
        !lavado.incluye.length || lavado.incluye.some(texto => typeof texto !== 'string' || !texto.trim())) error();
    for (const vehiculo of catalogo.vehiculos) {
      const precio = lavado.precios?.[vehiculo.id];
      if (!Number.isSafeInteger(precio) || precio <= 0) error();
    }
  }
  return catalogo;
}

export function filtrarLavados(catalogo, vehiculoId, presupuesto = null) {
  if (!catalogo.vehiculos.some(v => v.id === vehiculoId)) throw new Error('Seleccioná un tipo de vehículo válido.');
  if (presupuesto !== null && (!Number.isFinite(presupuesto) || presupuesto < 0)) {
    throw new Error('Ingresá un presupuesto válido, mayor o igual a cero.');
  }
  // filter decide qué mostrar; map transforma sin modificar el catálogo original.
  return catalogo.lavados
    .filter(lavado => presupuesto === null || lavado.precios[vehiculoId] <= presupuesto)
    .map(lavado => ({ ...lavado, precio: lavado.precios[vehiculoId] }));
}

export function crearCotizador(datos) {
  // Closure: estos valores solo pueden cambiar a través de los métodos retornados.
  const catalogo = structuredClone(validarCatalogo(datos));
  let items = [];
  let siguienteId = 1;
  return {
    agregar(vehiculoId, lavadoId) {
      if (items.length >= LIMITE_VEHICULOS) {
        throw new Error(`Alcanzaste el máximo de ${LIMITE_VEHICULOS} vehículos. Quitá uno para agregar otro.`);
      }
      const vehiculo = catalogo.vehiculos.find(v => v.id === vehiculoId);
      const lavado = catalogo.lavados.find(l => l.id === lavadoId);
      if (!vehiculo) throw new Error('Seleccioná un tipo de vehículo válido.');
      if (!lavado) throw new Error('Elegí un lavado antes de agregar el vehículo.');
      items.push({ id: siguienteId++, vehiculo: vehiculo.nombre, lavado: lavado.nombre, precio: lavado.precios[vehiculoId] });
    },
    obtener: () => items.map(item => ({ ...item })),
    total: () => items.reduce((suma, item) => suma + item.precio, 0),
    quitar(id) { items = items.filter(item => item.id !== id); },
    reiniciar() { items = []; }
  };
}
