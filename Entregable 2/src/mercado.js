import { parsearSimbolos, transformarSnapshots, filtrarCotizaciones, combinarFiltros, transformarBarras } from './utils.js';
import { snapshotsDemo, barrasDemo } from './demo.js';
import { porId, aviso, estadoTexto, tabla, detalle, limpiarHistorial, historial, seleccionarEnTabla } from './ui.js';
import { crearConsultaHistorial } from './historial.js';

// Comparte el panel entre la aplicación local y la demo pública, sin conocer órdenes.
export function crearPanelMercado({
  api = {},
  obtenerModo,
  alSeleccionar = () => {},
  alCargar = () => {}
}) {
  const estado = {
    datos: [],
    seleccion: null,
    cargando: false
  };
  const consultaHistorial = crearConsultaHistorial(api.historial);
  let versionConsulta = 0,
    versionHistorial = 0;
  function controles() {
    alCargar(estado.cargando);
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
    alSeleccionar(null);
    estado.cargando = false;
    pintarTabla();
    detalle(null);
    limpiarHistorial();
    porId('quotes-panel').removeAttribute('aria-busy');
    estadoTexto('quotes-status');
    estadoTexto('history-status');
    controles();
  }
  async function seleccionar(fila, desdeTabla = false) {
    estado.seleccion = {
      ...fila
    };
    alSeleccionar(estado.seleccion);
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
      modo = obtenerModo();
    limpiarHistorial('Cargando cierres diarios…');
    estadoTexto('history-status', 'Consultando historial…');
    try {
      const bruto = modo === 'demo' ? barrasDemo(simbolo) : await consultaHistorial.obtener(simbolo, Number(porId('history-days').value));
      if (version !== versionHistorial || modo !== obtenerModo()) return;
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
    if (obtenerModo() === 'disconnected' || estado.cargando) return;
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
      modo = obtenerModo();
    estado.cargando = true;
    controles();
    porId('quotes-panel')?.setAttribute('aria-busy', 'true');
    estadoTexto('quotes-status', modo === 'demo' ? 'Cargando ejemplos…' : 'Consultando Alpaca…');
    try {
      const bruto = modo === 'demo' ? snapshotsDemo(simbolos) : await api.cotizaciones(simbolos);
      if (version !== versionConsulta || modo !== obtenerModo()) return;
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
  return {
    consultar,
    vaciar: vaciarVista
  };
}
