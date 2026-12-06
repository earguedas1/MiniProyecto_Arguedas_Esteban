# Paper Desk — Consumo de APIs con JavaScript

Proyecto funcional de Esteban Arguedas para JavaScript avanzado, Entregable 2.
Consulta acciones y ETF de Estados Unidos mediante **Alpaca**, transforma el JSON
con JavaScript puro y permite practicar compras manuales en **Paper Trading**.

## Iniciar en macOS o Windows

Requisito: **Node.js 22 o posterior**, instalado desde https://nodejs.org/.
No requiere instalar paquetes, crear archivos de claves ni compilar.

1. Extraer el ZIP completo y conservar la estructura de carpetas.
2. Abrir una terminal en la carpeta que contiene `package.json`.
3. Ejecutar `node server.mjs --open` (también sirve `npm start`).
4. Abrir la dirección que imprime la terminal, normalmente http://127.0.0.1:8787.
5. Mantener la terminal abierta; detener con **Control + C**.

Atajos: `Iniciar macOS.command` o `Iniciar Windows.bat`. Si el sistema no permite
abrir el atajo, utilizar el comando anterior. En macOS también se puede ejecutar
`bash "Iniciar macOS.command"`. Si el puerto está ocupado, se muestra otro disponible.
No abrir `index.html` directamente ni usar Live Server: las claves requieren el puente local.

## Uso

- Pulsar **Conectar Alpaca** e ingresar las claves **Paper** en el formulario local.
  Se verifican contra la cuenta Paper y se limpian los campos al enviar.
- Consultar entre uno y ocho símbolos separados por coma o espacio, por ejemplo
  `AAPL, MSFT, NVDA, SPY`. Se eliminan repetidos y se normalizan mayúsculas.
- Buscar, filtrar por movimiento y ordenar por símbolo, precio o variación.
- Elegir una fila para ver fuente, hora y cierres de los últimos 30 o 90 días.
  El gráfico tiene una descripción y una tabla desplegable con sus valores.
  En celular, deslizar la tabla horizontalmente para acceder a todas las columnas.
- Para practicar una compra: elegir un símbolo, ingresar de 1 a 1000 acciones
  enteras, pulsar **Revisar compra Paper**, revisar y confirmar. Cancelar no compra.
  La orden es exclusivamente `buy`, `market`, `day`, en el entorno simulado.
- **Ver demostración** desconecta Alpaca y muestra ejemplos ficticios, con las
  compras deshabilitadas. Nunca reemplaza silenciosamente una consulta fallida.

Una orden aceptada puede seguir pendiente de ejecución, por ejemplo fuera del
horario de mercado. El importe mostrado es estimado y puede diferir del ejecutado.
La interfaz distingue aceptación, ejecución, rechazo y resultado incierto.

## API externa real

Documentación oficial:

- [Alpaca Paper Trading](https://docs.alpaca.markets/us/docs/paper-trading)
- [Snapshots de acciones](https://docs.alpaca.markets/us/reference/stocksnapshots-1)
- [Barras históricas](https://docs.alpaca.markets/us/reference/stockbarsingle-1)
- [Crear orden](https://docs.alpaca.markets/us/reference/postorder)
- [Consultar por client_order_id](https://docs.alpaca.markets/us/reference/getorderbyclientorderid)

Los hosts están fijados en código: `https://paper-api.alpaca.markets` para cuenta,
activos y órdenes; `https://data.alpaca.markets` para datos. Se usa el feed **IEX**,
que no representa todas las operaciones del mercado estadounidense. Se muestra la
hora del último dato; los precios pueden no ser recientes con el mercado cerrado.
Los permisos y la disponibilidad dependen de la cuenta de Alpaca.

## Flujo: consumo → procesamiento → DOM

1. `src/main.js` recibe el formulario y normaliza los símbolos con `utils.js`.
2. `src/api.js` usa **fetch** y **async/await** contra `/api/quotes` local.
3. `server.mjs` verifica token, origen, campos y límites. `server/alpaca.js` agrega
   las credenciales desde memoria y consulta la API externa con fetch y timeout.
4. El JSON de mercado vuelve al navegador con una lista permitida de campos.
5. `transformarSnapshots()` usa destructuración y **map/filter** para validar
   precios y calcular variación respecto del cierre anterior. No inventa datos.
6. `combinarFiltros(...cambios)` usa **rest, spread y reduce**. Los filtros copian
   y ordenan el arreglo sin modificar la respuesta. `resumirCotizaciones()` usa reduce.
7. `src/ui.js` construye filas, resúmenes y gráfico con `createElement`,
   `textContent` y `replaceChildren`. No inserta HTML procedente de la API.
8. Cada operación muestra carga, éxito o error. Hay `try/catch` para red, HTTP,
   JSON inválido, datos vacíos y estructura inesperada. Versiones de consulta
   evitan que una respuesta antigua sobrescriba la selección actual.

El puente Node usa solo módulos nativos. Protege las claves; el procesamiento,
los filtros y el DOM se implementan en el navegador, sin frameworks ni librerías.

## Órdenes y credenciales

Las claves existen solamente en la memoria del servidor mientras está abierto;
no se escriben en disco, registros, Git, localStorage ni sessionStorage. **Desconectar**
las elimina de la sesión. La aplicación es local y escucha solo en `127.0.0.1`;
no está preparada para publicarse como un servicio multiusuario.

El servidor prepara una intención inmutable, valida que el activo sea operable y
la vence a los cinco minutos. Confirmar envía solo su ID; cada intención reserva
su envío antes de esperar a Alpaca. No se repite automáticamente una compra.

Ante una respuesta incierta, se conserva únicamente el ID no secreto en
sessionStorage. **Consultar estado** reconcilia ese ID; un 404 no demuestra que
la compra no exista. El servidor también bloquea nuevos envíos entre pestañas
hasta resolver la incertidumbre. Si conoce una intención aún no enviada, la cancela
atómicamente y permite preparar otra. El registro del servidor está en memoria:
no cerrar pestañas ni reiniciar para eludir un pendiente. Si se pierde esa sesión,
verificar primero el historial en el panel de Alpaca Paper antes de una nueva compra.

## Estructura

```text
index.html                 Interfaz HTML5 y diálogos nativos
assets/css/style.css       Estilos y adaptación a celular
assets/img/mark.svg         Identidad propia
src/main.js                Coordinación y estado de la pantalla
src/api.js                 Consumo HTTP con fetch
src/utils.js               Transformaciones puras, filtros y validación
src/ui.js                  Construcción del DOM y gráfico SVG
src/ordenes.js             Revisión, confirmación y conciliación
src/demo.js                Ejemplos ficticios explícitos
server.mjs                 Servidor local y rutas permitidas
server/alpaca.js            Cliente exclusivo Paper y registro de intenciones
tests/                     Pruebas nativas de Node
docs/                      Alcance, validación y capturas de demostración
```

## Verificar

Ejecutar `node --test` o `npm test`: **31 pruebas** sin claves ni llamadas reales a
Alpaca. Cubren cálculos, inmutabilidad, límites, esquemas inválidos, errores HTTP,
rutas locales, secretos, confirmación concurrente y conciliación.
Las pruebas de navegador se documentan en `docs/VALIDACION.md`.

Para validar la API real, conectar las claves Paper localmente y comprobar que
aparece **Alpaca Paper conectada**, se cargan precios con fuente IEX y su historial.
La demostración y los proveedores de prueba no acreditan esa conexión real.
Las compras de prueba en la cuenta se realizan únicamente mediante confirmación
manual del usuario.

## Entrega

El ZIP contiene el código y la documentación. El repositorio local conserva más
de tres commits significativos. La versión GitHub se propone mediante PR en
[MiniProyecto_Arguedas_Esteban](https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban),
dentro de `Entregable 2`. El historial Git se entrega también mediante `historial.bundle`
para recuperarlo si se trabaja desde el ZIP: `git clone historial.bundle PaperDesk`.
No se modifica el proyecto de detallado correspondiente a Entregable 1.

La conexión real de consulta se verificó con cuatro símbolos y 20 cierres diarios IEX;
ver `docs/VALIDACION.md` y la captura `docs/capturas/alpaca-real-escritorio.png`.

## Versión 1.1 y despliegue del informe técnico

Demostración pública: https://paper-desk-arguedas-informe.cottonmockingbird32.chatgpt.site

La publicación es una edición estática con ejemplos ficticios, búsqueda, filtros,
ordenamiento e historial. No incluye el formulario de claves, el puente Node ni
rutas de compra. La edición local mantiene la integración real con Alpaca Paper.
Se verificaron HTTP 200, 14 comprobaciones de interfaz en Chrome y axe sin
infracciones en el escenario auditado; ver `../Informe tecnico/evidencias/`.

Cambios de esta versión: historial reutilizado hasta 30 segundos, con máximo
16 entradas por símbolo/período y borrado al cambiar conexión; selección sin
reconstruir filas; contraste mejorado; filtros y errores con semántica accesible;
panel `src/mercado.js` compartido por entradas local y pública.
Las cotizaciones actuales, permisos y órdenes nunca se almacenan en esa caché.

Para generar el sitio público: `node scripts/build-public.mjs` (o `npm run build:public`).
La carpeta `dist/` contiene únicamente nueve archivos estáticos permitidos.
No se publica la raíz de este proyecto. Pruebas actuales: `node --test`, 31 aprobadas.
El diagnóstico, las comparaciones, comandos de auditoría y el informe Word están
en la carpeta `Informe tecnico` del repositorio.
