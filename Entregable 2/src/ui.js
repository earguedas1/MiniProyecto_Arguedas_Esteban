import { moneda, porcentaje, horaLocal, resumirCotizaciones } from './utils.js';
export const porId = id => document.getElementById(id);
export function elemento(tipo, clase = '', texto = '') {
  const nodo = document.createElement(tipo);
  nodo.className = clase;
  nodo.textContent = texto;
  return nodo;
}
export function aviso(id, texto = '') {
  porId(id).textContent = texto;
  porId(id).hidden = !texto;
}
export function estadoTexto(id, texto = '', error = false) {
  porId(id).textContent = texto;
  porId(id).classList.toggle('error-text', error);
}
export function conexion(modo) {
  const paper = modo === 'paper',
    demo = modo === 'demo';
  porId('connection-title').textContent = paper ? 'Alpaca Paper conectada' : demo ? 'Estás explorando una demostración' : 'Conectá tu cuenta Paper';
  porId('connection-description').textContent = paper ? 'Datos de mercado desde Alpaca, feed IEX. Las operaciones se envían exclusivamente al entorno Paper.' : demo ? 'Ejemplos ficticios para explorar la interfaz. Para consultar mercado y operar en Paper, conectá tu cuenta.' : 'Consultá datos de Alpaca. Las claves se conservan solo mientras el servidor está abierto.';
  porId('demo-notice').hidden = !demo;
  porId('disconnect-button').hidden = !paper;
  porId('connection-button').textContent = paper ? 'Cambiar conexión' : 'Conectar Alpaca';
  porId('load-quotes').textContent = demo ? 'Cargar ejemplos' : 'Consultar mercado';
  porId('data-source').textContent = paper ? 'Fuente: Alpaca · IEX · USD' : demo ? 'Ejemplos ficticios · Fecha fija de demostración' : 'Sin datos cargados';
}
export function tabla(filas, todas, seleccionado, alElegir) {
  const resumen = resumirCotizaciones(todas);
  porId('stat-total').textContent = todas.length ? resumen.total : '—';
  porId('stat-up').textContent = todas.length ? resumen.suben : '—';
  porId('stat-down').textContent = todas.length ? resumen.bajan : '—';
  porId('visible-count').textContent = `${filas.length} de ${todas.length} símbolos`;
  const nodos = filas.map(fila => {
    const tr = elemento('tr', fila.simbolo === seleccionado ? 'selected-row' : '');
    const ticker = elemento('td');
    ticker.append(elemento('span', 'ticker', fila.simbolo));
    const cambio = elemento('td', 'numeric');
    const clase = fila.porcentaje > 0 ? 'positive' : fila.porcentaje < 0 ? 'negative' : '';
    cambio.append(elemento('span', `change-pill ${clase}`, porcentaje(fila.porcentaje)));
    const detalle = elemento('td'),
      boton = elemento('button', 'table-button', fila.simbolo === seleccionado ? 'Elegido' : 'Ver');
    boton.type = 'button';
    boton.dataset.symbol = fila.simbolo;
    boton.setAttribute('aria-label', `Ver historial de ${fila.simbolo}`);
    boton.setAttribute('aria-pressed', String(fila.simbolo === seleccionado));
    boton.addEventListener('click', () => alElegir(fila));
    detalle.append(boton);
    const volumen = fila.volumen === null ? 'Sin dato' : new Intl.NumberFormat('es-CR', {
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(fila.volumen);
    tr.append(ticker, elemento('td', 'numeric', moneda(fila.precio)), cambio, elemento('td', 'numeric', volumen), detalle);
    return tr;
  });
  porId('quotes-body').replaceChildren(...nodos);
  porId('table-wrap').hidden = !filas.length;
  porId('quotes-empty').hidden = filas.length > 0;
  porId('quotes-empty').querySelector('h3').textContent = todas.length ? 'No hay símbolos con esos filtros.' : 'Tu lista empieza con una consulta.';
  porId('quotes-empty').querySelector('p').textContent = todas.length ? 'Probá otro símbolo o mostrá todos los movimientos.' : 'Conectá Alpaca Paper y cargá los símbolos. También podés explorar la demostración.';
}
// La selección actualiza los nodos existentes: conserva foco y evita rehacer filas.
export function seleccionarEnTabla(simbolo) {
  for (const boton of porId('quotes-body').querySelectorAll('[data-symbol]')) {
    const elegido = boton.dataset.symbol === simbolo;
    boton.closest('tr').classList.toggle('selected-row', elegido);
    boton.textContent = elegido ? 'Elegido' : 'Ver';
    boton.setAttribute('aria-pressed', String(elegido));
  }
}
export function detalle(fila) {
  porId('selected-symbol').textContent = fila?.simbolo ?? 'Elegí un símbolo';
  porId('selected-price').textContent = fila ? moneda(fila.precio) : '—';
  porId('selected-source').textContent = fila?.fuente ?? 'Sin selección';
  const cambio = porId('selected-change');
  cambio.classList.remove('positive', 'negative');
  cambio.textContent = fila ? `${porcentaje(fila.porcentaje)} frente al cierre anterior` : 'Verás acá el precio y su historial.';
  if (fila?.porcentaje > 0) cambio.classList.add('positive');
  if (fila?.porcentaje < 0) cambio.classList.add('negative');
  porId('selected-time').textContent = fila ? `${horaLocal(fila.hora)} · Costa Rica` : 'Hora local de Costa Rica';
}
const fechaBolsa = texto => new Intl.DateTimeFormat('es-CR', {
  day: '2-digit',
  month: 'short',
  timeZone: 'America/New_York'
}).format(new Date(texto));
export function limpiarHistorial(texto = 'Seleccioná una fila para consultar el historial.') {
  porId('history-chart').replaceChildren(elemento('p', 'chart-placeholder', texto));
  porId('history-start').textContent = '—';
  porId('history-end').textContent = '—';
  porId('history-details').hidden = true;
  porId('history-body').replaceChildren();
}
export function historial(barras, simbolo) {
  const rango = barras.reduce((r, b) => ({
    min: Math.min(r.min, b.cierre),
    max: Math.max(r.max, b.cierre)
  }), {
    min: Infinity,
    max: -Infinity
  });
  const puntos = barras.map((b, i) => [20 + i / Math.max(1, barras.length - 1) * 600, 170 - (b.cierre - rango.min) / (rango.max - rango.min || 1) * 130]);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 640 200');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Cierres diarios de ${simbolo}, mínimo ${moneda(rango.min)}, máximo ${moneda(rango.max)}. Los valores completos están en la tabla del historial.`);
  const crearPath = (d, clase) => {
    const p = document.createElementNS(svg.namespaceURI, 'path');
    p.setAttribute('d', d);
    p.setAttribute('class', clase);
    return p;
  };
  svg.append(crearPath('M20 40H620M20 105H620M20 170H620', 'chart-grid'));
  const coordenadas = puntos.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`);
  svg.append(crearPath(`M${puntos[0][0]} 190 L${coordenadas.join(' L')} L${puntos.at(-1)[0]} 190 Z`, 'chart-area'), crearPath(`M${coordenadas.join(' L')}`, 'chart-line'));
  porId('history-chart').replaceChildren(svg);
  porId('history-start').textContent = fechaBolsa(barras[0].fecha);
  porId('history-end').textContent = fechaBolsa(barras.at(-1).fecha);
  porId('history-body').replaceChildren(...barras.map(b => {
    const tr = elemento('tr');
    tr.append(elemento('td', '', fechaBolsa(b.fecha)), elemento('td', 'numeric', moneda(b.cierre)));
    return tr;
  }));
  porId('history-details').hidden = false;
}
export function revisionOrden(intento, precio) {
  const campos = [['Entorno', 'Paper · Simulado'], ['Símbolo', intento.simbolo], ['Cantidad', `${intento.cantidad} acciones`], ['Tipo', 'Mercado'], ['Vigencia', 'DAY'], ['Importe estimado', moneda(precio * Number(intento.cantidad))]];
  porId('review-summary').replaceChildren(...campos.map(([etiqueta, valor]) => {
    const fila = elemento('div', 'review-item');
    fila.append(elemento('span', '', etiqueta), elemento('strong', '', valor));
    return fila;
  }));
  aviso('confirm-error');
  porId('review-dialog').showModal();
}
export function resultadoOrden(orden) {
  const nombres = {
    accepted: 'Aceptada, pendiente de ejecución',
    new: 'Recibida, pendiente de ejecución',
    pending_new: 'Pendiente de aceptación',
    partially_filled: 'Ejecutada parcialmente (simulada)',
    filled: 'Ejecutada (simulada)',
    canceled: 'Cancelada',
    expired: 'Vencida',
    rejected: 'Rechazada'
  };
  const texto = `${orden.symbol} · ${orden.qty} acciones. ${nombres[orden.status] ?? `Estado: ${orden.status}`}.`;
  porId('order-result').className = `notice ${orden.status === 'rejected' ? 'error' : 'success'}`;
  aviso('order-result', texto);
}
