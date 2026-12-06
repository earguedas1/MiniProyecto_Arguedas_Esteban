import { crearApi } from './api.js';
import { parsearSimbolos, transformarSnapshots, filtrarCotizaciones, combinarFiltros, transformarBarras } from './utils.js';
import { snapshotsDemo, barrasDemo } from './demo.js';
import { porId, aviso, estadoTexto, conexion, tabla, detalle, limpiarHistorial, historial, seleccionarEnTabla } from './ui.js';
import { crearConsultaHistorial } from './historial.js';
import { iniciarOrdenes } from './ordenes.js';
const api = crearApi();
const consultaHistorial = crearConsultaHistorial(api.historial);
const estado = {
  modo: 'disconnected',
  datos: [],
  seleccion: null,
  cargando: false,
  conectando: false,
  operando: false
};
let versionConsulta = 0,
  versionHistorial = 0;
const ordenes = iniciarOrdenes(api, ocupado => {
  estado.operando = ocupado;
  controles();
});
function controles() {
  porId('load-quotes').disabled = estado.modo === 'disconnected' || estado.cargando || estado.conectando;
  for (const id of ['connection-button', 'demo-button', 'disconnect-button']) porId(id).disabled = estado.operando || estado.conectando;
  ordenes?.actualizar({
    modo: estado.modo,
    seleccion: estado.seleccion
  });
}
function pintarTabla() {
  const filtros = combinarFiltros({
    busqueda: porId('search').value
  }, {
    tendencia: porId('trend').value
  }, {
    orden: porId('sort').value
  });
  tabla(filtrarCotizaciones(estado.datos, filtros), estado.datos, estado.seleccion?.simbolo, fila => seleccionar(fila, true));
}
function vaciarVista() {
  consultaHistorial.invalidar();
  versionConsulta++;
  versionHistorial++;
  estado.datos = [];
  estado.seleccion = null;
  estado.cargando = false;
  pintarTabla();
  detalle(null);
  limpiarHistorial();
  estadoTexto('quotes-status');
  estadoTexto('history-status');
  controles();
}
async function seleccionar(fila, desdeTabla = false) {
  estado.seleccion = {
    ...fila
  };
  detalle(fila);
  seleccionarEnTabla(fila.simbolo);
  controles();
  if (desdeTabla) porId('quotes-body').querySelector(`[data-symbol="${fila.simbolo}"]`)?.focus({
    preventScroll: true
  });
  await cargarHistorial();
}
async function cargarHistorial() {
  if (!estado.seleccion) return;
  const version = ++versionHistorial,
    simbolo = estado.seleccion.simbolo,
    modo = estado.modo;
  limpiarHistorial('Cargando cierres diarios…');
  estadoTexto('history-status', 'Consultando historial…');
  try {
    const bruto = modo === 'demo' ? barrasDemo(simbolo) : await consultaHistorial.obtener(simbolo, Number(porId('history-days').value));
    if (version !== versionHistorial || modo !== estado.modo) return;
    const barras = transformarBarras(bruto);
    historial(barras, simbolo);
    estadoTexto('history-status', modo === 'demo' ? 'Historial ficticio de demostración.' : `${barras.length} cierres diarios IEX.${bruto.parcial ? ' Muestra parcial.' : ''}`);
  } catch (error) {
    if (version !== versionHistorial) return;
    limpiarHistorial('No se pudo mostrar el historial. Cambiá el período o volvé a elegir el símbolo.');
    estadoTexto('history-status', error.message, true);
  }
}
async function consultar() {
  if (estado.modo === 'disconnected' || estado.cargando) return;
  aviso('global-error');
  let simbolos;
  try {
    simbolos = parsearSimbolos(porId('symbols').value);
    porId('symbols').setAttribute('aria-invalid', 'false');
  } catch (error) {
    porId('symbols').setAttribute('aria-invalid', 'true');
    estadoTexto('quotes-status', error.message, true);
    porId('symbols').focus();
    return;
  }
  const version = ++versionConsulta,
    modo = estado.modo;
  estado.cargando = true;
  controles();
  porId('quotes-panel')?.setAttribute('aria-busy', 'true');
  estadoTexto('quotes-status', modo === 'demo' ? 'Cargando ejemplos…' : 'Consultando Alpaca…');
  try {
    const bruto = modo === 'demo' ? snapshotsDemo(simbolos) : await api.cotizaciones(simbolos);
    if (version !== versionConsulta || modo !== estado.modo) return;
    const datos = transformarSnapshots(bruto);
    estado.datos = modo === 'demo' ? datos.map(d => ({
      ...d,
      fuente: 'Ejemplo ficticio'
    })) : datos;
    pintarTabla();
    const anterior = estado.seleccion?.simbolo;
    const elegida = estado.datos.find(d => d.simbolo === anterior) ?? estado.datos[0];
    const faltan = simbolos.length - estado.datos.length;
    estadoTexto('quotes-status', modo === 'demo' ? `${estado.datos.length} ejemplos ficticios cargados.` : `${estado.datos.length} símbolos cargados desde Alpaca.${faltan ? ` ${faltan} sin datos válidos.` : ''}`);
    await seleccionar(elegida);
  } catch (error) {
    if (version === versionConsulta) estadoTexto('quotes-status', error.message, true);
  } finally {
    if (version === versionConsulta) {
      estado.cargando = false;
      controles();
      porId('quotes-panel')?.removeAttribute('aria-busy');
    }
  }
}
porId('symbols-form').addEventListener('submit', event => {
  event.preventDefault();
  consultar();
});
for (const id of ['search', 'trend', 'sort']) porId(id).addEventListener(id === 'search' ? 'input' : 'change', pintarTabla);
porId('history-days').addEventListener('change', cargarHistorial);
porId('connection-button').addEventListener('click', () => {
  porId('connect-form').reset();
  aviso('connect-error');
  porId('connect-dialog').showModal();
});
porId('close-connect').addEventListener('click', () => porId('connect-dialog').close());
porId('connect-dialog').addEventListener('close', () => porId('connect-form').reset());
porId('connect-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (estado.conectando) return;
  aviso('connect-error');
  const key = porId('api-key').value.trim(),
    secret = porId('api-secret').value.trim();
  porId('connect-form').reset();
  estado.conectando = true;
  controles();
  for (const id of ['api-key', 'api-secret', 'connect-submit', 'close-connect']) porId(id).disabled = true;
  porId('connect-submit').textContent = 'Verificando cuenta Paper…';
  try {
    const sesion = await api.conectar(key, secret);
    if (sesion?.connected !== true || sesion.environment !== 'paper') throw new Error('No se pudo verificar una cuenta Paper.');
    estado.modo = 'paper';
    vaciarVista();
    conexion(estado.modo);
    porId('connect-dialog').close();
    await ordenes.reconciliar();
    await consultar();
  } catch (error) {
    estado.modo = 'disconnected';
    vaciarVista();
    conexion(estado.modo);
    aviso('connect-error', error.message);
  } finally {
    estado.conectando = false;
    for (const id of ['api-key', 'api-secret', 'connect-submit', 'close-connect']) porId(id).disabled = false;
    porId('connect-submit').textContent = 'Conectar cuenta Paper';
    controles();
  }
});
porId('demo-button').addEventListener('click', async () => {
  if (estado.operando) return;
  aviso('global-error');
  try {
    await api.desconectar();
    estado.modo = 'demo';
    vaciarVista();
    conexion(estado.modo);
    await consultar();
  } catch (error) {
    aviso('global-error', error.message);
  }
});
porId('disconnect-button').addEventListener('click', async () => {
  if (estado.operando) return;
  try {
    await api.desconectar();
    estado.modo = 'disconnected';
    vaciarVista();
    conexion(estado.modo);
    aviso('order-result');
    aviso('order-error');
  } catch (error) {
    aviso('global-error', error.message);
  }
});
async function iniciar() {
  try {
    const sesion = await api.estado();
    estado.modo = sesion?.connected ? 'paper' : 'disconnected';
    conexion(estado.modo);
    controles();
    if (estado.modo === 'paper') {
      await ordenes.reconciliar();
      await consultar();
    }
  } catch (error) {
    aviso('global-error', error.message);
  }
}
iniciar();
