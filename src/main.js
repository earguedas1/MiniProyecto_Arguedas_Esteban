import { crearCotizador, filtrarLavados, LIMITE_VEHICULOS } from './logic.js';
import { cargarCatalogo, generarCotizacion } from './async.js';
import { porId, moneda, mostrarVehiculos, mostrarLavados, actualizarSeleccion,
  mostrarCotizacion, mostrarLimite, mensaje, mostrarResultado, descargarResumen } from './ui.js';

let catalogo;
let cotizador;
let vehiculoId = 'automovil';
let resumenActual;
let filtroValido = true;

function limpiarAvisos() {
  for (const id of ['selection-error', 'selection-success', 'quote-error']) mensaje(id);
}

function actualizarPaquetes() {
  limpiarAvisos();
  const vehiculo = catalogo.vehiculos.find(v => v.id === vehiculoId);
  porId('price-context').textContent = `Precios para ${vehiculo.nombre.toLocaleLowerCase('es-CR')}`;
  try {
    const campo = porId('budget');
    const presupuesto = campo.validity.badInput ? NaN : campo.value === '' ? null : campo.valueAsNumber;
    const lavados = filtrarLavados(catalogo, vehiculoId, presupuesto);
    mostrarLavados(lavados);
    filtroValido = true; campo.removeAttribute('aria-invalid');
  } catch (error) {
    mostrarLavados([]); porId('no-results').hidden = true;
    filtroValido = false; porId('budget').setAttribute('aria-invalid', 'true');
    mensaje('selection-error', error.message);
  }
  mostrarLimite(cotizador.obtener().length, LIMITE_VEHICULOS);
}

function actualizarResumen() {
  mostrarCotizacion(cotizador.obtener(), cotizador.total(), id => {
    cotizador.quitar(id); limpiarAvisos(); actualizarResumen();
    porId('quote-status').textContent = `Vehículo eliminado. Total ${moneda(cotizador.total())}.`;
    (porId('quote-items').querySelector('button') ?? porId('generate')).focus();
  });
  mostrarLimite(cotizador.obtener().length, LIMITE_VEHICULOS);
}

porId('vehicles').addEventListener('change', event => {
  vehiculoId = event.target.value; actualizarPaquetes();
});
porId('budget').addEventListener('input', actualizarPaquetes);
porId('washes').addEventListener('change', () => { limpiarAvisos(); actualizarSeleccion(); });

porId('selector').addEventListener('submit', event => {
  event.preventDefault(); limpiarAvisos();
  try {
    if (!filtroValido) throw new Error('Corregí el presupuesto antes de continuar.');
    const seleccionado = document.querySelector('input[name="lavado"]:checked');
    cotizador.agregar(vehiculoId, seleccionado?.value);
    const ultimo = cotizador.obtener().at(-1);
    actualizarResumen(); actualizarPaquetes();
    mensaje('selection-success', `${ultimo.vehiculo} con lavado ${ultimo.lavado} agregado a tu cotización.`);
    porId('quote-status').textContent = `Total actualizado: ${moneda(cotizador.total())}.`;
    if (porId('add').disabled) porId('generate').focus({ preventScroll: true });
  } catch (error) {
    mensaje('selection-error', error.message);
  }
});

porId('reset').addEventListener('click', () => {
  cotizador.reiniciar(); limpiarAvisos(); actualizarResumen();
  porId('quote-status').textContent = 'La cotización está vacía.';
  porId('generate').focus();
});

porId('generate').addEventListener('click', async () => {
  limpiarAvisos();
  const boton = porId('generate'); boton.disabled = true;
  boton.textContent = 'Preparando cotización…'; boton.setAttribute('aria-busy', 'true');
  try {
    // await espera la promesa simulada; catch transforma el rechazo en un aviso visible.
    resumenActual = await generarCotizacion(cotizador.obtener());
    mostrarResultado(resumenActual);
  } catch (error) {
    mensaje('quote-error', error.message);
  } finally {
    boton.disabled = false; boton.textContent = 'Generar cotización'; boton.removeAttribute('aria-busy');
  }
});
porId('close-result').addEventListener('click', () => porId('result').close());
porId('download').addEventListener('click', () => descargarResumen(resumenActual));
porId('retry').addEventListener('click', iniciar);

async function iniciar() {
  porId('retry').hidden = true; porId('app').hidden = true;
  mensaje('load-status', 'Cargando las opciones de lavado…');
  try {
    catalogo = await cargarCatalogo();
    cotizador = crearCotizador(catalogo);
    mostrarVehiculos(catalogo.vehiculos, vehiculoId); actualizarPaquetes(); actualizarResumen();
    mensaje('load-status'); porId('app').hidden = false;
  } catch {
    mensaje('load-status', 'No pudimos cargar los lavados. Verificá que iniciaste el servidor local y volvé a intentar.');
    porId('retry').hidden = false;
  }
}

iniciar();
