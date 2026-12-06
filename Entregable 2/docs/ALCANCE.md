# Paper Desk - Entregable 2, V1

## Objetivo acordado
Aplicación académica independiente que consume Alpaca real y transforma sus datos
con JavaScript en el navegador. Acciones y ETF estadounidenses: consulta, filtros,
historial y compras simuladas iniciadas manualmente. No es un asesor ni un agente automático.

## Implementación
HTML5, CSS3, módulos ES6+, fetch/async/await, sin frameworks ni dependencias de terceros.
`src/main.js` coordina; `src/api.js` consume HTTP; `src/ui.js` actualiza DOM;
`src/utils.js` contiene funciones puras. El puente Node `server.mjs` y `server/alpaca.js`
conserva claves en memoria y reenvía a hosts fijos. Las transformaciones map/filter/reduce,
destructuración, spread/rest e inmutabilidad se evidencian en el navegador.
Comandos: `node server.mjs` y `node --test`. Node.js 22 o posterior. Sin build.
Estilo: funciones españolas, dos espacios, exports nombrados y comentarios sobre decisiones.

## Criterios verificables
- Snapshots de uno a ocho símbolos, feed IEX identificado y hora del dato.
- Historial de velas diarias, resumen y gráfico accesible; filtro y orden sin mutar datos.
- Mostrar carga, éxito, vacío y error de red/HTTP/JSON/esquema inesperado.
- Conectar cuenta Paper con claves ingresadas localmente y borradas del formulario.
- Comprar acciones enteras 1-1000 con tipo buy/market/day fijo. Preparar intención
  inmutable en servidor, mostrarla en diálogo y confirmar solo su ID de un uso.
- Identificador client_order_id único por intención, reservado antes de enviar.
  En un resultado incierto consultar por ID sin repetir POST automáticamente.
  Conservar solo ese ID no secreto en sessionStorage para poder reconciliar tras recargar.
- Hosts inmutables: paper-api.alpaca.markets y data.alpaca.markets; redirects prohibidos.
  No existe modo live. Sin ventas, criptomonedas ni automatización en esta V1.
- Claves nunca en disco, Git, logs, browser storage ni respuestas al navegador.
- Servidor en 127.0.0.1; validación Host/Origin/token, CSP y protección de rutas estáticas.
- Modo demo manual claramente rotulado: ejemplos ficticios, órdenes deshabilitadas;
  la validación real se completa con las claves del usuario.
- Pruebas nativas de lógica/puente y navegador a 320,768,1024,1440 px y teclado.
- README con enlace API, ejecución macOS/Windows y ciclo HTTP→JSON→transformación→DOM.
- Al menos tres commits, ZIP completo y capturas opcionales como evidencia.
  Se publica mediante PR en el mismo repositorio, bajo Entregable 2; no se modifica Entregable 1.

## Diseño y límites
Panel compacto de mercado, tabla de seguimiento a la izquierda, detalle y orden a la derecha.
Azul oscuro, superficies claras y verde azulado, fuente de sistema y números tabulares.
Sin fotografías; los filtros y estados tienen texto además del color. Controles nativos
con foco visible. En celular se apila. Se utiliza un estilo propio; las referencias son
los tipos de datos y órdenes documentados por Alpaca, sin copiar su interfaz.
No se instala un gestor de estado, librería de gráficos ni paquetes de validación.
