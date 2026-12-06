# Validación de Entregable 2

Fecha: 5 de diciembre de 2026. No se utilizaron credenciales reales en pruebas
automatizadas ni se enviaron compras a Alpaca durante estas verificaciones.

## Requisitos del PDF

| Punto | Evidencia |
| --- | --- |
| Consumo real de API externa | Conexión Paper real verificada: cuatro cotizaciones y 20 cierres diarios IEX |
| HTML5, CSS3 y ES6+, sin frameworks | index.html, assets/css/style.css y módulos src/*.js |
| fetch + async/await | src/api.js y server/alpaca.js |
| Procesamiento de datos | src/utils.js: map, filter, reduce, variación, orden y resumen |
| Destructuración, rest/spread, inmutabilidad | transformarSnapshots, combinarFiltros y filtrarCotizaciones |
| DOM dinámico y eventos | src/ui.js y src/main.js |
| Carga, éxito y errores | Estados visibles de cotizaciones, historial, conexión y órdenes |
| Red, vacío y estructura inesperada | Pruebas de API y utilidades; mensajes legibles sin fabricar precios |
| Separación de responsabilidades | main, api, ui, utils y ordenes en módulos separados |
| README: objetivo, API, ejecución y flujo | README.md |
| Código completo y mínimo tres commits | Historial Git local; bundle incluido en el ZIP |
| Repositorio GitHub | Mismo repositorio MiniProyecto_Arguedas_Esteban, carpeta Entregable 2 y PR separado |
| ZIP completo | S2_ConsumoAPIsJS_ArguedasEsteban.zip |
| Capturas recomendadas | docs/capturas; dos DEMO ficticias y una captura de la conexión real |

## Pruebas realizadas

- `node --test`: 26 pruebas aprobadas. Proveedores controlados, sin red externa.
- HTTP: límites de cuerpo y parámetros, Host/Origin/token, bloqueo de rutas
  privadas, errores internos sin detalles y rechazo de configuración live.
- Órdenes: preparación sin compra, activo inválido, cantidades enteras, vencimiento,
  un POST por intención, bloqueo global ante incertidumbre, conservación al
  reconectar y conciliación que comprueba símbolo/cantidad de la intención.
- Intención no enviada: conciliación la cancela atómicamente; una confirmación
  retrasada no puede enviarla después.
- Chrome: demostración, tabla de cuatro símbolos, búsqueda, sin resultados,
  historial, conexión ficticia, borrado de campos, cancelar revisión sin enviar,
  doble clic con un solo envío, respuesta perdida y recarga sin reenvío.
- Adaptación: anchos de 320, 390, 768, 1024 y 1440 px sin desborde del documento.
  La tabla conserva desplazamiento horizontal interno. Capturas revisadas.
- Teclado: abrir diálogo con Enter, cerrar con Escape; foco nativo visible.
- Consola: sin errores JavaScript en los recorridos verificados.

## Revisión del código

Se revisaron corrección, lectura, responsabilidades, seguridad y límites de datos.
La revisión adversarial detectó bloqueo incompleto entre pestañas y confirmaciones
que nunca llegaron al servidor. Se corrigieron ambos con pruebas de regresión.
No hay dependencias de terceros en ejecución. Las rutas estáticas son una lista
permitida; la API externa no puede proporcionar HTML ejecutable.

## Conexión real verificada

El usuario ingresó las claves Paper directamente en el formulario local y confirmó
que veía las cotizaciones. Una segunda comprobación de solo lectura en Chrome
verificó cuatro símbolos (AAPL, MSFT, NVDA, SPY), 20 cierres diarios IEX para AAPL,
hora visible del dato y cero errores de JavaScript. Se adjunta la captura
`capturas/alpaca-real-escritorio.png`, sin credenciales ni identificadores de cuenta.
No se enviaron órdenes a Alpaca en esa verificación.

## Comprobaciones opcionales

Si se desea, confirmar personalmente una compra simulada y comprobar su estado
en el panel de Alpaca Paper. Una aceptación no equivale a ejecución.
La publicación se realiza en una carpeta separada mediante PR para aprobación.

El modo demo no prueba el acceso real a Alpaca. La compatibilidad de los lanzadores
está basada en scripts estándar; la ejecución nativa en Windows no se probó en este Mac.
