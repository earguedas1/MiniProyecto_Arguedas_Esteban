// Componentes funcionales reutilizables. Los datos se insertan como texto, no HTML.
export const porId = id => document.getElementById(id);
const formatoMoneda = new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 });
// Conserva el punto de miles del catálogo, independientemente del navegador.
export const moneda = valor => formatoMoneda.formatToParts(valor)
  .map(parte => parte.type === 'group' ? '.' : parte.value).join('');

function elemento(etiqueta, clase = '', texto = '') {
  const nodo = document.createElement(etiqueta);
  nodo.className = clase;
  nodo.textContent = texto;
  return nodo;
}

function leyenda(texto) { return elemento('legend', 'sr-only', texto); }

function iconoVehiculo(tipo) {
  const rutas = {
    moto: ['M8 23a7 7 0 1 0 14 0 7 7 0 1 0-14 0m31 0a7 7 0 1 0 14 0 7 7 0 1 0-14 0','M15 23 26 12h12l12 11M26 12l6 11H15m20-17h7l8 17M20 8h10'],
    automovil: ['M5 24V15l10-3 8-9h20l9 10 7 3v8h-6m-11 0H24m-11 0H5','M15 24a5 5 0 1 0 10 0 5 5 0 1 0-10 0m28 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M20 12h28M34 4v8'],
    suv: ['M3 24V12l9-9h33l8 10 8 3v8h-7m-11 0H23m-11 0H3','M13 24a5 5 0 1 0 10 0 5 5 0 1 0-10 0m31 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M8 13h43M29 3v10M43 3v10'],
    pickup: ['M3 24V10h25V3h16l9 10 8 3v8h-7m-11 0H23m-11 0H3','M13 24a5 5 0 1 0 10 0 5 5 0 1 0-10 0m31 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0M28 10v10M33 4v9h20']
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 32'); svg.setAttribute('aria-hidden', 'true');
  for (const d of rutas[tipo] ?? rutas.automovil) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d); svg.append(path);
  }
  return svg;
}

export function mostrarVehiculos(vehiculos, seleccionado) {
  const opciones = vehiculos.map(vehiculo => {
    const grupo = elemento('div', 'vehicle-option');
    const radio = elemento('input'); radio.type = 'radio'; radio.name = 'vehiculo';
    radio.id = `vehiculo-${vehiculo.id}`; radio.value = vehiculo.id; radio.checked = vehiculo.id === seleccionado;
    const label = elemento('label'); label.htmlFor = radio.id;
    label.append(iconoVehiculo(vehiculo.id), elemento('span', '', vehiculo.nombre));
    grupo.append(radio, label); return grupo;
  });
  porId('vehicles').replaceChildren(leyenda('Tipo de vehículo'), ...opciones);
}

export function mostrarLavados(lavados) {
  const tarjetas = lavados.map(lavado => {
    const grupo = elemento('div', 'wash-option');
    const radio = elemento('input'); radio.type = 'radio'; radio.name = 'lavado';
    radio.id = `lavado-${lavado.id}`; radio.value = lavado.id;
    const label = elemento('label'); label.htmlFor = radio.id;
    const top = elemento('div', 'wash-top');
    const marca = elemento('span', 'wash-radio'); marca.setAttribute('aria-hidden', 'true');
    top.append(elemento('span', 'wash-tag', 'LAVADO ELITE'), marca);
    const lista = elemento('ul', 'includes');
    lista.append(...lavado.incluye.map(texto => elemento('li', '', texto)));
    label.append(top, elemento('span', 'wash-name', lavado.nombre), elemento('span', 'wash-price', moneda(lavado.precio)),
      elemento('span', 'wash-caption', 'por vehículo'), elemento('p', 'wash-desc', lavado.descripcion),
      lista, elemento('span', 'choose-label', 'Elegir este lavado'));
    grupo.append(radio, label); return grupo;
  });
  porId('washes').replaceChildren(leyenda('Elegí un paquete de lavado'), ...tarjetas);
  porId('no-results').hidden = lavados.length > 0;
  actualizarSeleccion();
}

export function actualizarSeleccion() {
  document.querySelectorAll('.wash-option').forEach(opcion => {
    opcion.querySelector('.choose-label').textContent = opcion.querySelector('input').checked ? 'Lavado seleccionado' : 'Elegir este lavado';
  });
  const seleccionado = document.querySelector('input[name="lavado"]:checked');
  porId('selection-hint').textContent = porId('washes').disabled
    ? 'Quitá un vehículo para elegir otro lavado.'
    : seleccionado ? 'Agregá este vehículo a tu cotización.' : 'Elegí un paquete para continuar.';
}

function lineaCotizacion(item, alQuitar) {
  const li = elemento('li');
  const detalle = elemento('div');
  detalle.append(elemento('strong', '', item.vehiculo), elemento('p', '', `Lavado ${item.lavado}`), elemento('span', 'line-price', moneda(item.precio)));
  li.append(detalle);
  if (alQuitar) {
    const quitar = elemento('button', 'icon-button', '×'); quitar.type = 'button';
    quitar.setAttribute('aria-label', `Quitar ${item.vehiculo}, lavado ${item.lavado}`);
    quitar.addEventListener('click', () => alQuitar(item.id)); li.append(quitar);
  }
  return li;
}

export function mostrarCotizacion(items, total, alQuitar) {
  porId('quote-items').replaceChildren(...items.map(item => lineaCotizacion(item, alQuitar)));
  porId('quote-empty').hidden = items.length > 0;
  porId('vehicle-count').textContent = items.length;
  porId('header-count').textContent = items.length;
  porId('total').textContent = moneda(total);
  porId('reset').disabled = !items.length;
}

export function mostrarLimite(cantidad, limite) {
  const completo = cantidad >= limite;
  for (const id of ['vehicles', 'washes', 'budget', 'add']) porId(id).disabled = completo;
  porId('vehicle-count').textContent = `${cantidad} / ${limite}`;
  mensaje('limit-status', completo
    ? `Alcanzaste el máximo de ${limite} vehículos. Para agregar otro, quitá uno de la cotización o vaciala.`
    : '');
  actualizarSeleccion();
}

export function mensaje(id, texto = '') {
  porId(id).textContent = texto;
  porId(id).hidden = !texto;
}

export function mostrarResultado(resumen) {
  porId('result-date').textContent = resumen.fecha;
  porId('result-items').replaceChildren(...resumen.items.map(item => lineaCotizacion(item)));
  porId('result-total').textContent = moneda(resumen.total);
  porId('result').showModal();
}

export function descargarResumen(resumen) {
  const lineas = resumen.items.map((item, i) => `${i + 1}. ${item.vehiculo} | Lavado ${item.lavado} | ${moneda(item.precio)}`);
  const texto = ['ELITE CAR DETAILING', 'Cotización de lavados', resumen.fecha, '', ...lineas, '',
    `TOTAL ESTIMADO: ${moneda(resumen.total)}`, '', 'Precios en colones costarricenses.',
    'Cotización informativa. No confirma una reserva ni realiza un cobro.'].join('\n');
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/plain;charset=utf-8' }));
  const enlace = elemento('a'); enlace.href = url; enlace.download = 'Cotizacion_Elite_Car_Detailing.txt';
  document.body.append(enlace); enlace.click(); enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
