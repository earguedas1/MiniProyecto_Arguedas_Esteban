import { randomUUID } from 'node:crypto';
import { parsearSimbolos, crearOrden, validarIdOrden } from '../src/utils.js';
export class ErrorOperacion extends Error {
  constructor(message, status = 400, extra = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
}
const credencialValida = valor => typeof valor === 'string' && /^[A-Za-z0-9_-]{8,256}$/.test(valor);
const errorEstructura = () => new ErrorOperacion('Alpaca devolvió datos con una estructura inesperada.', 502);
const errorPendiente = id => new ErrorOperacion('El resultado todavía no está confirmado. Consultá el estado antes de intentar otra compra.', 409, {
  orderState: 'unknown',
  clientOrderId: id
});
function clienteAlpaca(key, secret, solicitar) {
  // Los hosts y rutas no se reciben del navegador. No existe endpoint live.
  async function pedir(servicio, ruta, parametros = {}, metodo = 'GET', cuerpo) {
    const base = servicio === 'datos' ? 'https://data.alpaca.markets' : 'https://paper-api.alpaca.markets';
    const url = new URL(ruta, base);
    for (const [k, v] of Object.entries(parametros)) url.searchParams.set(k, String(v));
    let respuesta;
    try {
      respuesta = await solicitar(url, {
        method: metodo,
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: {
          'APCA-API-KEY-ID': key,
          'APCA-API-SECRET-KEY': secret,
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        ...(cuerpo ? {
          body: JSON.stringify(cuerpo)
        } : {})
      });
    } catch {
      throw new ErrorOperacion('No hubo respuesta de Alpaca. Revisá la conexión e intentá consultar nuevamente.', 503);
    }
    if (!respuesta.ok) {
      const mensajes = {
        401: 'Alpaca no aceptó las credenciales. Verificá que sean las claves de tu cuenta Paper.',
        403: 'Tu cuenta no tiene permiso para esta consulta u operación.',
        404: 'Alpaca no encontró el recurso solicitado.',
        422: 'Alpaca rechazó la operación. Revisá el activo y las condiciones de tu cuenta Paper.',
        429: 'Se alcanzó el límite de consultas. Esperá un momento antes de volver a consultar.'
      };
      throw new ErrorOperacion(mensajes[respuesta.status] ?? 'Alpaca no pudo completar la solicitud.', respuesta.status, {
        definitiva: respuesta.status >= 400 && respuesta.status < 500 && respuesta.status !== 408
      });
    }
    try {
      const texto = await respuesta.text();
      if (texto.length > 2_000_000) throw errorEstructura();
      const json = JSON.parse(texto);
      if (!json || typeof json !== 'object' || Array.isArray(json)) throw errorEstructura();
      return json;
    } catch {
      throw errorEstructura();
    }
  }
  return {
    cuenta: () => pedir('paper', '/v2/account'),
    activo: simbolo => pedir('paper', `/v2/assets/${encodeURIComponent(simbolo)}`),
    snapshots: simbolos => pedir('datos', '/v2/stocks/snapshots', {
      symbols: simbolos.join(','),
      feed: 'iex'
    }),
    barras: (simbolo, dias) => {
      const fin = new Date(Date.now() - 16 * 60_000);
      const inicio = new Date(fin.getTime() - dias * 86_400_000);
      return pedir('datos', `/v2/stocks/${encodeURIComponent(simbolo)}/bars`, {
        timeframe: '1Day',
        start: inicio.toISOString(),
        end: fin.toISOString(),
        limit: 200,
        adjustment: 'raw',
        feed: 'iex',
        sort: 'asc'
      });
    },
    comprar: orden => pedir('paper', '/v2/orders', {}, 'POST', orden),
    consultar: id => pedir('paper', '/v2/orders:by_client_order_id', {
      client_order_id: id
    })
  };
}
function proyectarOrden(orden, clientId, esperada) {
  if (typeof orden.id !== 'string' || orden.id.length > 80 || orden.client_order_id !== clientId || typeof orden.symbol !== 'string' || typeof orden.status !== 'string' || orden.status.length > 50) throw errorEstructura();
  const cantidad = Number(orden.qty),
    ejecutada = Number(orden.filled_qty);
  if (orden.side !== 'buy' || orden.type !== 'market' || orden.time_in_force !== 'day' || !Number.isFinite(cantidad) || cantidad <= 0 || !Number.isFinite(ejecutada) || ejecutada < 0 || ejecutada > cantidad || esperada && (orden.symbol !== esperada.symbol || cantidad !== Number(esperada.qty)) || orden.status === 'filled' && (ejecutada !== cantidad || !(Number(orden.filled_avg_price) > 0))) throw errorEstructura();
  const simbolos = parsearSimbolos(orden.symbol);
  if (simbolos.length !== 1) throw errorEstructura();
  return {
    id: orden.id,
    client_order_id: clientId,
    symbol: simbolos[0],
    qty: String(orden.qty ?? ''),
    status: orden.status,
    filled_qty: String(orden.filled_qty ?? '0'),
    filled_avg_price: orden.filled_avg_price == null ? null : String(orden.filled_avg_price),
    submitted_at: typeof orden.submitted_at === 'string' ? orden.submitted_at : null
  };
}
export function crearSesionPaper({
  solicitar = globalThis.fetch,
  ahora = Date.now
} = {}) {
  let cliente = null,
    revision = 0,
    cuenta = null;
  const intenciones = new Map();
  function exigirConexion() {
    if (!cliente) throw new ErrorOperacion('Conectá tu cuenta Alpaca Paper para consultar datos reales.', 401);
    return {
      api: cliente,
      version: revision
    };
  }
  function exigirVersion(version) {
    if (version !== revision) throw new ErrorOperacion('La conexión cambió. Volvé a consultar los datos.', 409);
  }
  function limpiar() {
    revision++;
    cliente = null;
    cuenta = null;
    // Un cambio de claves no debe borrar una compra cuyo resultado se desconoce.
    for (const [id, intento] of intenciones) {
      if (!['processing', 'unknown'].includes(intento.estado)) intenciones.delete(id);
    }
  }
  function exigirSinPendientes() {
    const pendiente = [...intenciones.values()].find(i => ['processing', 'unknown'].includes(i.estado));
    if (pendiente) throw errorPendiente(pendiente.orden.client_order_id);
  }
  return {
    estado() {
      return {
        connected: Boolean(cliente),
        environment: 'paper',
        ...(cuenta ?? {})
      };
    },
    async conectar(key, secret) {
      if (!credencialValida(key) || !credencialValida(secret)) throw new ErrorOperacion('Ingresá una API Key y una Secret Key Paper válidas.');
      limpiar();
      const version = revision;
      const candidato = clienteAlpaca(key, secret, solicitar);
      const datos = await candidato.cuenta();
      exigirVersion(version);
      if (typeof datos.status !== 'string' || typeof datos.trading_blocked !== 'boolean' || datos.currency !== 'USD') throw errorEstructura();
      cliente = candidato;
      cuenta = {
        status: datos.status,
        tradingBlocked: datos.trading_blocked,
        currency: datos.currency
      };
      return this.estado();
    },
    desconectar() {
      limpiar();
      return this.estado();
    },
    async cotizaciones(texto) {
      const simbolos = parsearSimbolos(texto),
        {
          api,
          version
        } = exigirConexion();
      const bruto = await api.snapshots(simbolos);
      exigirVersion(version);
      // Lista permitida de campos; no reenviamos cuerpos arbitrarios de terceros.
      return Object.fromEntries(simbolos.filter(s => bruto[s] && typeof bruto[s] === 'object').map(s => {
        const {
          latestTrade,
          dailyBar,
          prevDailyBar
        } = bruto[s];
        return [s, {
          ...(latestTrade ? {
            latestTrade: {
              p: latestTrade.p,
              t: latestTrade.t
            }
          } : {}),
          ...(dailyBar ? {
            dailyBar: {
              c: dailyBar.c,
              v: dailyBar.v,
              t: dailyBar.t
            }
          } : {}),
          ...(prevDailyBar ? {
            prevDailyBar: {
              c: prevDailyBar.c
            }
          } : {})
        }];
      }));
    },
    async historial(texto, dias) {
      const simbolos = parsearSimbolos(texto);
      if (simbolos.length !== 1 || ![30, 90].includes(dias)) throw new ErrorOperacion('Elegí un símbolo y un período de 30 o 90 días.');
      const {
        api,
        version
      } = exigirConexion();
      const bruto = await api.barras(simbolos[0], dias);
      exigirVersion(version);
      if (!Array.isArray(bruto.bars)) throw errorEstructura();
      return {
        bars: bruto.bars.slice(0, 200).map(b => b && {
          t: b.t,
          c: b.c,
          v: b.v
        }),
        parcial: Boolean(bruto.next_page_token)
      };
    },
    async preparar(simbolo, cantidad) {
      exigirSinPendientes();
      const orden = crearOrden(simbolo, cantidad, `paper-${randomUUID()}`);
      const {
        api,
        version
      } = exigirConexion();
      if (cuenta.tradingBlocked || cuenta.status !== 'ACTIVE') throw new ErrorOperacion('Esta cuenta Paper no está habilitada para operar.', 403);
      const activo = await api.activo(orden.symbol);
      exigirVersion(version);
      exigirSinPendientes();
      if (activo.symbol !== orden.symbol || activo.class !== 'us_equity' || activo.status !== 'active' || activo.tradable !== true) {
        throw new ErrorOperacion('Este activo no está habilitado para compras de acciones o ETF en tu cuenta Paper.', 422);
      }
      for (const [id, i] of intenciones) if (i.estado === 'prepared' && i.expira < ahora()) intenciones.delete(id);
      if (intenciones.size >= 100) throw new ErrorOperacion('Se alcanzó el límite de esta sesión. Reiniciá la aplicación antes de continuar.', 429);
      const intentId = randomUUID(),
        expira = ahora() + 300_000;
      intenciones.set(intentId, {
        orden: Object.freeze(orden),
        version,
        expira,
        estado: 'prepared'
      });
      return {
        intentId,
        clientOrderId: orden.client_order_id,
        simbolo: orden.symbol,
        cantidad: orden.qty,
        tipo: 'market',
        vigencia: 'day',
        expira
      };
    },
    async confirmar(intentId) {
      const {
        api,
        version
      } = exigirConexion();
      const intento = typeof intentId === 'string' ? intenciones.get(intentId) : null;
      if (!intento || intento.version !== version) throw new ErrorOperacion('La orden preparada ya no está disponible. Revisala nuevamente.', 409);
      if (intento.estado === 'accepted') return intento.resultado;
      if (intento.estado === 'not-submitted') throw new ErrorOperacion('Esta intención fue cancelada sin enviarse. Revisá una nueva compra.', 409, {
        orderState: 'rejected',
        clientOrderId: intento.orden.client_order_id
      });
      exigirSinPendientes();
      if (intento.estado !== 'prepared') throw errorPendiente(intento.orden.client_order_id);
      if (intento.expira < ahora()) throw new ErrorOperacion('La revisión de la orden venció. Preparala de nuevo.', 409);
      intento.estado = 'processing'; // Reservado antes del primer await: un único POST por intención.
      try {
        const bruto = await api.comprar(intento.orden);
        const resultado = proyectarOrden(bruto, intento.orden.client_order_id, intento.orden);
        exigirVersion(version);
        intento.resultado = resultado;
        intento.estado = 'accepted';
        return resultado;
      } catch (error) {
        if (error.definitiva) {
          intento.estado = 'rejected';
          throw new ErrorOperacion(error.message, error.status, {
            orderState: 'rejected',
            clientOrderId: intento.orden.client_order_id
          });
        }
        intento.estado = 'unknown';
        throw errorPendiente(intento.orden.client_order_id);
      }
    },
    async consultarOrden(clientId) {
      if (!validarIdOrden(clientId)) throw new ErrorOperacion('El identificador de consulta no es válido.');
      const {
        api,
        version
      } = exigirConexion();
      const conocida = [...intenciones.values()].find(i => i.orden.client_order_id === clientId);
      if (conocida && ['prepared', 'not-submitted'].includes(conocida.estado)) {
        // Atómico antes de cualquier await: una petición retrasada ya no puede enviarla.
        conocida.estado = 'not-submitted';
        return {
          notSubmitted: true,
          clientOrderId: clientId
        };
      }
      try {
        const bruto = await api.consultar(clientId);
        exigirVersion(version);
        const intento = [...intenciones.values()].find(i => i.orden.client_order_id === clientId);
        const resultado = proyectarOrden(bruto, clientId, intento?.orden);
        if (intento) {
          intento.estado = 'accepted';
          intento.resultado = resultado;
        }
        return resultado;
      } catch {
        throw errorPendiente(clientId);
      }
    }
  };
}
