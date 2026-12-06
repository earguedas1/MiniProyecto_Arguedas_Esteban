// Solo cierres históricos: nunca cotizaciones actuales, permisos, activos u órdenes.
export function crearConsultaHistorial(consultar, { ahora = Date.now, ttl = 30_000, limite = 16 } = {}) {
  const entradas = new Map();
  function invalidar() { entradas.clear(); }
  function obtener(simbolo, dias) {
    const clave = `${simbolo}:${dias}`;
    const anterior = entradas.get(clave);
    if (anterior && anterior.expira > ahora()) return anterior.promesa;
    if (entradas.size >= limite) entradas.delete(entradas.keys().next().value);
    const entrada = { expira: Infinity };
    entrada.promesa = Promise.resolve().then(() => consultar(simbolo, dias)).then(datos => {
      // Una respuesta vacía o inválida debe poder reintentarse sin esperar el TTL.
      if (!Array.isArray(datos?.bars) || !datos.bars.length) throw new Error('No hay datos históricos válidos para este símbolo y período.');
      entrada.expira = ahora() + ttl;
      return datos;
    }).catch(error => {
      if (entradas.get(clave) === entrada) entradas.delete(clave);
      throw error;
    });
    entradas.set(clave, entrada);
    return entrada.promesa;
  }
  return { obtener, invalidar };
}
