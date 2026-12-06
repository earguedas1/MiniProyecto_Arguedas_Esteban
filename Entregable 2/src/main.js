import { crearApi } from './api.js';
import { porId, aviso, conexion } from './ui.js';
import { crearPanelMercado } from './mercado.js';
import { iniciarOrdenes } from './ordenes.js';
const api = crearApi();
const estado = {
  modo: 'disconnected',
  datos: [],
  seleccion: null,
  cargando: false,
  conectando: false,
  operando: false
};
const ordenes = iniciarOrdenes(api, ocupado => {
  estado.operando = ocupado;
  controles();
});
const mercado = crearPanelMercado({
  api,
  obtenerModo: () => estado.modo,
  alSeleccionar: fila => {
    estado.seleccion = fila;
  },
  alCargar: cargando => {
    estado.cargando = cargando;
    controles();
  }
});
function controles() {
  porId('load-quotes').disabled = estado.modo === 'disconnected' || estado.cargando || estado.conectando;
  for (const id of ['connection-button', 'demo-button', 'disconnect-button']) porId(id).disabled = estado.operando || estado.conectando;
  ordenes?.actualizar({
    modo: estado.modo,
    seleccion: estado.seleccion
  });
}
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
    mercado.vaciar();
    conexion(estado.modo);
    porId('connect-dialog').close();
    await ordenes.reconciliar();
    await mercado.consultar();
  } catch (error) {
    estado.modo = 'disconnected';
    mercado.vaciar();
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
    mercado.vaciar();
    conexion(estado.modo);
    await mercado.consultar();
  } catch (error) {
    aviso('global-error', error.message);
  }
});
porId('disconnect-button').addEventListener('click', async () => {
  if (estado.operando) return;
  try {
    await api.desconectar();
    estado.modo = 'disconnected';
    mercado.vaciar();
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
      await mercado.consultar();
    }
  } catch (error) {
    aviso('global-error', error.message);
  }
}
iniciar();
