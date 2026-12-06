// Funciones puras compartidas por navegador y puente; no modifican datos de entrada.
export class ErrorEntrada extends Error {}
const patronSimbolo = /^[A-Z][A-Z0-9.-]{0,9}$/;
const positivo = valor => typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
const fechaValida = texto => typeof texto === 'string' && Number.isFinite(Date.parse(texto));
export const validarIdOrden = id => typeof id === 'string' && /^paper-[a-zA-Z0-9-]{8,80}$/.test(id);
export function parsearSimbolos(texto) {
  if (typeof texto !== 'string' || texto.length > 120) throw new ErrorEntrada('Ingresá de uno a ocho símbolos separados por comas.');
  const simbolos = [...new Set(texto.toUpperCase().split(/[,\s]+/).filter(Boolean))];
  if (!simbolos.length || simbolos.length > 8 || simbolos.some(s => !patronSimbolo.test(s))) {
    throw new ErrorEntrada('Usá hasta ocho símbolos de acciones o ETF, por ejemplo AAPL, MSFT, SPY.');
  }
  return simbolos;
}
export function transformarSnapshots(respuesta) {
  if (!respuesta || Array.isArray(respuesta) || typeof respuesta !== 'object') throw new ErrorEntrada('Alpaca devolvió una estructura de cotizaciones inesperada.');
  const filas = Object.entries(respuesta).map(([simbolo, snapshot]) => {
    if (!patronSimbolo.test(simbolo) || !snapshot || typeof snapshot !== 'object') return null;
    const {
      latestTrade,
      dailyBar,
      prevDailyBar
    } = snapshot; // Destructuración de campos relevantes.
    const usaOperacion = positivo(latestTrade?.p);
    const precio = usaOperacion ? latestTrade.p : dailyBar?.c;
    if (!positivo(precio)) return null;
    const cierreAnterior = positivo(prevDailyBar?.c) ? prevDailyBar.c : null;
    const variacion = cierreAnterior === null ? null : precio - cierreAnterior;
    const tiempo = usaOperacion ? latestTrade.t : dailyBar?.t;
    return {
      simbolo,
      precio,
      cierreAnterior,
      variacion,
      porcentaje: variacion === null ? null : variacion / cierreAnterior * 100,
      volumen: Number.isSafeInteger(dailyBar?.v) && dailyBar.v >= 0 ? dailyBar.v : null,
      hora: fechaValida(tiempo) ? tiempo : null,
      fuente: usaOperacion ? 'Última operación IEX' : 'Cierre diario IEX'
    };
  }).filter(Boolean);
  if (!filas.length) throw new ErrorEntrada('No se recibieron cotizaciones válidas. Revisá los símbolos y el acceso a datos de tu cuenta.');
  return filas;
}

// Rest recibe cambios parciales; spread compone un objeto nuevo sin mutar filtros.
export function combinarFiltros(...cambios) {
  return cambios.reduce((resultado, cambio) => ({
    ...resultado,
    ...cambio
  }), {});
}
export function filtrarCotizaciones(datos, {
  busqueda = '',
  tendencia = 'todas',
  orden = 'simbolo'
} = {}) {
  const texto = String(busqueda).trim().toUpperCase();
  return datos.filter(d => d.simbolo.includes(texto)).filter(d => tendencia === 'suben' ? d.porcentaje !== null && d.porcentaje > 0 : tendencia === 'bajan' ? d.porcentaje !== null && d.porcentaje < 0 : true).map(d => ({
    ...d
  })).sort((a, b) => orden === 'precio' ? b.precio - a.precio : orden === 'variacion' ? (b.porcentaje ?? -Infinity) - (a.porcentaje ?? -Infinity) : a.simbolo.localeCompare(b.simbolo));
}
export function resumirCotizaciones(datos) {
  return datos.reduce((r, d) => ({
    total: r.total + 1,
    suben: r.suben + (d.porcentaje !== null && d.porcentaje > 0 ? 1 : 0),
    bajan: r.bajan + (d.porcentaje !== null && d.porcentaje < 0 ? 1 : 0)
  }), {
    total: 0,
    suben: 0,
    bajan: 0
  });
}
export function transformarBarras(respuesta) {
  if (!respuesta || !Array.isArray(respuesta.bars)) throw new ErrorEntrada('El historial tiene una estructura inesperada.');
  const barras = respuesta.bars.filter(b => b && fechaValida(b.t) && positivo(b.c)).map(({
    t,
    c,
    v
  }) => ({
    fecha: t,
    cierre: c,
    volumen: Number.isSafeInteger(v) && v >= 0 ? v : null
  })).sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha));
  if (!barras.length) throw new ErrorEntrada('No hay datos históricos válidos para este símbolo y período.');
  return [...new Map(barras.map(b => [b.fecha, b])).values()];
}
export function crearOrden(simbolo, cantidad, id) {
  const simbolos = parsearSimbolos(simbolo);
  if (simbolos.length !== 1 || !/^(?:[1-9]\d{0,2}|1000)$/.test(String(cantidad))) {
    throw new ErrorEntrada('La cantidad debe ser un número entero entre 1 y 1000 acciones.');
  }
  if (!validarIdOrden(id)) throw new ErrorEntrada('El identificador de la orden no es válido.');
  return {
    symbol: simbolos[0],
    qty: String(cantidad),
    side: 'buy',
    type: 'market',
    time_in_force: 'day',
    client_order_id: id
  };
}
export const moneda = valor => typeof valor === 'number' && Number.isFinite(valor) ? new Intl.NumberFormat('es-CR', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2
}).format(valor) : 'Sin dato';
export const porcentaje = valor => typeof valor === 'number' && Number.isFinite(valor) ? `${valor > 0 ? '+' : ''}${valor.toFixed(2)}%` : 'Sin referencia';
export const horaLocal = texto => fechaValida(texto) ? new Intl.DateTimeFormat('es-CR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Costa_Rica'
}).format(new Date(texto)) : 'Hora no disponible';
