// Este módulo consume HTTP. El puente local autentica contra Alpaca sin exponer claves.
export function crearApi({
  solicitar = globalThis.fetch,
  token = document.querySelector('meta[name="paper-token"]').content
} = {}) {
  async function peticion(ruta, cuerpo) {
    let respuesta;
    try {
      respuesta = await solicitar(ruta, {
        method: cuerpo ? 'POST' : 'GET',
        signal: AbortSignal.timeout(15000),
        headers: {
          'X-Paper-Token': token,
          ...(cuerpo ? {
            'Content-Type': 'application/json'
          } : {})
        },
        ...(cuerpo ? {
          body: JSON.stringify(cuerpo)
        } : {})
      });
    } catch {
      throw new Error('No pudimos comunicarnos con el servidor local. Revisá que siga abierto.');
    }
    let json;
    try {
      json = await respuesta.json();
    } catch {
      throw new Error('El servidor devolvió una respuesta que no es JSON válido.');
    }
    if (!respuesta.ok) {
      const error = new Error(typeof json.error === 'string' ? json.error : 'No se pudo completar la solicitud.');
      error.status = respuesta.status;
      error.orderState = json.orderState;
      error.clientOrderId = json.clientOrderId;
      throw error;
    }
    if (!json || typeof json !== 'object' || !Object.hasOwn(json, 'data')) throw new Error('El servidor devolvió una estructura inesperada.');
    return json.data;
  }
  return {
    estado: () => peticion('/api/status'),
    conectar: (key, secret) => peticion('/api/connect', {
      key,
      secret
    }),
    desconectar: () => peticion('/api/disconnect', {}),
    cotizaciones: symbols => peticion(`/api/quotes?symbols=${encodeURIComponent(symbols.join(','))}`),
    historial: (symbol, days) => peticion(`/api/history?symbol=${encodeURIComponent(symbol)}&days=${days}`),
    preparar: (symbol, qty) => peticion('/api/orders/prepare', {
      symbol,
      qty
    }),
    confirmar: intentId => peticion('/api/orders/confirm', {
      intentId
    }),
    consultarOrden: clientId => peticion(`/api/orders/status?clientId=${encodeURIComponent(clientId)}`)
  };
}
