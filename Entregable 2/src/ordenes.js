import { crearOrden, validarIdOrden, moneda } from './utils.js';
import { porId, aviso, revisionOrden, resultadoOrden } from './ui.js';
export function iniciarOrdenes(api, alCambiarOcupado) {
  const clavePendiente = 'paper-desk.pending-order'; // Solo ID de orden, nunca credenciales.
  let contexto = {
      modo: 'disconnected',
      seleccion: null
    },
    ocupado = false,
    intento = null,
    pendiente = null,
    almacenamiento = true;
  try {
    const id = sessionStorage.getItem(clavePendiente);
    pendiente = validarIdOrden(id) ? id : null;
  } catch {
    almacenamiento = false;
  }
  function guardarPendiente(id) {
    if (id) sessionStorage.setItem(clavePendiente, id);else sessionStorage.removeItem(clavePendiente);
    pendiente = id;
  }
  function cantidadValida() {
    try {
      return crearOrden(contexto.seleccion.simbolo, porId('quantity').value, 'paper-validacion').qty;
    } catch {
      return null;
    }
  }
  function refrescar() {
    const paper = contexto.modo === 'paper',
      puede = paper && contexto.seleccion && !pendiente && !ocupado && almacenamiento;
    porId('review-order').disabled = !puede;
    porId('quantity').disabled = !paper || ocupado;
    porId('order-symbol').value = contexto.seleccion?.simbolo ?? '';
    const cantidad = cantidadValida();
    porId('order-estimate').textContent = cantidad ? moneda(Number(cantidad) * contexto.seleccion.precio) : '—';
    porId('pending-notice').hidden = !pendiente;
    porId('check-pending').disabled = !paper || ocupado;
    porId('order-help').textContent = !almacenamiento ? 'El navegador debe permitir sessionStorage para conservar el ID y evitar un envío duplicado.' : pendiente ? 'Verificá la orden pendiente para volver a habilitar las compras.' : contexto.modo === 'demo' ? 'La demostración no permite órdenes. Conectá Alpaca Paper para practicar.' : paper && contexto.seleccion ? 'La orden se envía únicamente después de revisarla y confirmarla.' : 'Conectá una cuenta Paper y seleccioná un símbolo para habilitar el formulario.';
  }
  function marcarOcupado(valor) {
    ocupado = valor;
    alCambiarOcupado(valor);
    refrescar();
  }
  porId('quantity').addEventListener('input', refrescar);
  porId('order-form').addEventListener('submit', async event => {
    event.preventDefault();
    aviso('order-error');
    aviso('order-result');
    if (ocupado || contexto.modo !== 'paper' || pendiente || !contexto.seleccion) return;
    let cantidad;
    try {
      cantidad = crearOrden(contexto.seleccion.simbolo, porId('quantity').value, 'paper-validacion').qty;
      porId('quantity').setAttribute('aria-invalid','false');
    } catch (error) {
      porId('quantity').setAttribute('aria-invalid','true');
      aviso('order-error', error.message);
      porId('quantity').focus();
      return;
    }
    const simbolo = contexto.seleccion.simbolo;
    marcarOcupado(true);
    porId('review-order').textContent = 'Validando activo…';
    try {
      const revisada = await api.preparar(simbolo, cantidad);
      if (contexto.modo !== 'paper' || contexto.seleccion?.simbolo !== simbolo) throw new Error('La selección cambió. Revisá nuevamente la orden.');
      if (!revisada?.intentId || !validarIdOrden(revisada.clientOrderId)) throw new Error('La revisión de la orden devolvió datos inesperados.');
      intento = revisada;
      revisionOrden(intento, contexto.seleccion.precio);
    } catch (error) {
      if (error.orderState === 'unknown' && validarIdOrden(error.clientOrderId)) guardarPendiente(error.clientOrderId);
      aviso('order-error', error.message);
    } finally {
      porId('review-order').textContent = 'Revisar compra Paper';
      marcarOcupado(false);
    }
  });
  const cancelar = () => {
    if (!ocupado) {
      intento = null;
      porId('review-dialog').close();
    }
  };
  porId('close-review').addEventListener('click', cancelar);
  porId('cancel-order').addEventListener('click', cancelar);
  porId('review-dialog').addEventListener('cancel', event => {
    if (ocupado) event.preventDefault();else intento = null;
  });
  porId('confirm-order').addEventListener('click', async () => {
    if (ocupado || !intento || contexto.modo !== 'paper' || pendiente) return;
    try {
      guardarPendiente(intento.clientOrderId);
    } catch {
      aviso('confirm-error', 'No se pudo conservar el identificador de esta orden en el navegador. No se envió la compra.');
      return;
    }
    const id = intento.intentId;
    marcarOcupado(true);
    porId('confirm-order').disabled = true;
    porId('confirm-order').textContent = 'Enviando a Paper…';
    try {
      const resultado = await api.confirmar(id);
      guardarPendiente(null);
      resultadoOrden(resultado);
      porId('review-dialog').close();
    } catch (error) {
      const rechazada = error.orderState === 'rejected' || !error.orderState && error.status >= 400 && error.status < 500;
      if (rechazada) guardarPendiente(null);else if (validarIdOrden(error.clientOrderId)) guardarPendiente(error.clientOrderId);
      aviso('order-error', rechazada ? error.message : 'No se pudo confirmar la respuesta. Conservamos el ID; consultá su estado antes de volver a comprar.');
      porId('review-dialog').close();
    } finally {
      intento = null;
      porId('confirm-order').disabled = false;
      porId('confirm-order').textContent = 'Confirmar compra Paper';
      marcarOcupado(false);
    }
  });
  async function reconciliar() {
    if (!pendiente || ocupado || contexto.modo !== 'paper') return;
    marcarOcupado(true);
    aviso('order-error');
    try {
      const id = pendiente,
        resultado = await api.consultarOrden(id);
      if (resultado.notSubmitted === true && resultado.clientOrderId === id) {
        guardarPendiente(null);
        aviso('order-result', 'La confirmación no llegó a enviarse. Se canceló esa intención; podés revisar una compra nueva.');
      } else {
        guardarPendiente(null);
        resultadoOrden(resultado);
      }
    } catch (error) {
      aviso('order-error', error.message);
    } finally {
      marcarOcupado(false);
    }
  }
  porId('check-pending').addEventListener('click', reconciliar);
  refrescar();
  return {
    actualizar(nuevoContexto) {
      contexto = {
        ...nuevoContexto
      };
      if (contexto.modo !== 'paper' && !ocupado) {
        intento = null;
        porId('review-dialog').close();
      }
      refrescar();
    },
    reconciliar
  };
}
