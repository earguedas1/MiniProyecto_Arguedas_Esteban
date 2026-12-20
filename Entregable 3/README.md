# Elite Planner - Entregable 3

**Esteban Arguedas Barquero · JavaScript avanzado · Semana 3**

Aplicación React para elegir un lavado de Elite Car Detailing, consultar el
pronóstico real de una zona y preparar un resumen con una fecha tentativa.
El profesor puede usarla **sin cuenta, registro, claves de API ni archivos .env**.
Solo necesita Node.js, un navegador actualizado e Internet.

![Selección de lavado](docs/capturas/01-lavados.png)

## Instalación y ejecución en Mac o Windows

1. Instalar [Node.js](https://nodejs.org/). Se recomienda **Node.js 24**; el mínimo
   admitido por las dependencias es **22.22.0**. Verificar con `node --version`.
2. Extraer TODO el ZIP y abrir la carpeta que contiene este `package.json`.
3. Abrir una terminal en esa carpeta. En VS Code: **Terminal > Nueva terminal**.
4. Instalar las versiones exactas del archivo de bloqueo:

   ```bash
   npm ci
   ```

5. Iniciar la aplicación:

   ```bash
   npm start
   ```

6. Abrir la dirección que imprime Vite, normalmente **http://127.0.0.1:5173**.
   Si ese puerto está ocupado, Vite elige otro y lo indica en la terminal.
7. Mantener la terminal abierta. Para detener: **Control + C**.

No abrir `index.html` directamente ni usar Live Server: los archivos JSX necesitan
Vite. `npm install` también instala las dependencias, pero `npm ci` reproduce el
archivo `package-lock.json` sin actualizarlo. La instalación tiene scripts de
dependencias desactivados mediante `.npmrc`; la compilación funciona así.

Si Windows bloquea `npm.ps1` en PowerShell, usar una terminal de **Símbolo del
sistema (cmd)** o los comandos equivalentes `npm.cmd ci` y `npm.cmd start`.

## Recorrido para validar la aplicación

1. **Lavado (`/`):** elegir motocicleta, automóvil, SUV o 4x4/Pick-up y seleccionar
   Básico, Premium o Premium cerámico. La tarifa cambia con el vehículo.
2. Pulsar **Conectar API** en el inicio: abre **Clima y fecha (`/clima`)** e inicia
   la consulta real. Antes de pulsarlo no se consulta la API. Si se entra a
   `/clima` directamente, allí también aparece el botón para iniciar la consulta.
   Elegir San José, Heredia, Alajuela o Cartago.
   Aparecen hasta siete días de Open-Meteo con temperaturas y probabilidad de
   lluvia. Elegir una fecha. El filtro muestra solo días con probabilidad menor a
   50%; si no hay coincidencias, permite volver a mostrar todos.
3. **Resumen (`/resumen`):** revisar servicio, precio, vehículo, zona, fecha y clima.
   **Descargar resumen TXT** guarda una copia compatible con Mac y Windows.
4. Navegar entre pasos conserva la selección. Cambiar zona o actualizar el
   pronóstico borra la fecha para que se elija con los datos correspondientes.
5. **Empezar otro plan** restablece la selección y vuelve a esperar el clic en
   **Conectar API**. Recargar la página también la
   borra: el estado vive en memoria, no en una base de datos o localStorage.

Es una planificación de **un lavado para un vehículo**. No realiza reservas,
cobros ni envíos de mensajes. Una fecha elegida no acredita disponibilidad del
emprendimiento. Las zonas son referencias meteorológicas, no áreas de cobertura.

## API externa real

- Nombre: **Open-Meteo Forecast API**.
- URL base: `https://api.open-meteo.com`.
- Endpoint: `/v1/forecast`.
- [Documentación](https://open-meteo.com/en/docs).
- Parámetros: coordenadas de una zona predefinida, `forecast_days=7`,
  `timezone=America/Costa_Rica`, `temperature_unit=celsius` y variables diarias:
  `temperature_2m_min`, `temperature_2m_max`, `precipitation_probability_max`,
  `weather_code`.

`fetch` se ejecuta desde el navegador contra Open-Meteo. No se necesita un backend,
un intermediario de credenciales ni autenticación. Los precios de lavados son
datos locales del catálogo; **el pronóstico sí proviene de la API externa**.

Se comprueban HTTP, JSON, zona horaria, unidades, tipos, longitudes y rangos antes
de mostrar datos. Una ausencia `null` se presenta como **Sin dato**, nunca como
cero o buen clima. Se muestran carga, error con reintento y respuesta vacía.
La consulta tiene un límite de 12 segundos; al cambiar de zona se cancela la
anterior y se descartan respuestas antiguas. No se reemplaza un error por clima
ficticio. Puede verificarse la solicitud en **DevTools > Network**, filtrando
`open-meteo`; no contiene claves.

Los datos se atribuyen a Open-Meteo (CC BY 4.0). El servicio gratuito se utiliza
para esta entrega académica no comercial. La probabilidad presentada es el
máximo diario de precipitación y el pronóstico puede cambiar.

## Framework, componentes y estado

React con componentes funcionales, Vite y React Router. JavaScript y JSX, sin
plantillas externas de aplicación ni bibliotecas de interfaz o de estado global.

```text
src/main.jsx                Monta React y BrowserRouter
src/App.jsx                 Rutas y estado compartido del plan (useState)
src/pages/Lavados.jsx        Catálogo y tipo de vehículo
src/pages/Clima.jsx          Zona, filtro local y selección de fecha
src/pages/Resumen.jsx        Validación del plan y descarga TXT
src/components/             Header, Estado, PlanLateral, IconoClima, FuenteClima
src/hooks/usePronostico.js   Consulta y ciclo de vida con useEffect
src/services/clima.js       fetch, validación y transformación del JSON
src/data/                   Catálogo propio y coordenadas de referencia
src/plan.js                 Tarifas, fechas, resumen y formato del TXT
src/styles.css              Estilos propios y diseño responsivo
public/elite.svg            Marca local utilizada en Entregable 1
tests/                      Pruebas con el runner nativo de Node.js
docs/                       Alcance, validación y capturas
```

Se mantiene el estado del plan en `App` y se pasa a las tres páginas mediante
props. `Clima` conserva su filtro con `useState`. El hook utiliza `useEffect` para
sincronizar la zona con el servicio y ejecutar su limpieza al cambiarla. Un estado
`conectado` en App habilita la consulta solo después de pulsar **Conectar API**;
el hook muestra un estado desconectado hasta entonces. Las
respuestas se transforman a `{ fecha, minima, maxima, lluvia, codigo }` y React
renderiza la lista mediante `map`.

`Header`, `Estado`, `PlanLateral` y `FuenteClima` se reutilizan entre vistas. Los
formularios usan controles nativos, etiquetas, foco visible y navegación con
teclado. Los cambios de ruta trasladan el foco al título de la nueva pantalla.
Los datos se insertan mediante JSX, con el escape de texto propio de React.

## Pruebas y compilación

```bash
npm test
npm run build
npm run preview
```

Las **11 pruebas unitarias** funcionan sin Internet y sin claves. Cubren las doce
tarifas del catálogo, fecha de Costa Rica, planes incompletos o vencidos, clima
de otra zona, contenido del TXT, ausencia de datos, esquemas inválidos,
HTTP/red/JSON y cancelación. La verificación en Chrome y las consultas reales se
describen en [docs/VALIDACION.md](docs/VALIDACION.md).

`npm run build` genera `dist/`. `npm run preview` sirve esa compilación localmente;
no publica una página en Internet. Las rutas directas funcionan tanto con el
servidor de desarrollo como con la vista previa.

## Decisiones y entrega

- **Tres vistas y un solo plan:** cumplen el objetivo sin agregar una agenda.
- **Open-Meteo sin claves:** permite que el profesor valide datos reales desde
  su propia computadora sin crear una cuenta.
- **Zonas predefinidas:** mantienen el formulario sencillo y no requieren pedir
  permiso de ubicación ni enviar coordenadas personales.
- **Estado en App:** suficiente para tres vistas; evita sumar un gestor global.
- **Tarifas existentes:** se reutiliza el catálogo propio del Entregable 1. La
  interfaz y su funcionamiento están implementados en React para esta entrega.
- **Fuente y hora visibles:** permiten reconocer la procedencia y el momento de
  la consulta del pronóstico.

Repositorio: [MiniProyecto_Arguedas_Esteban](https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban),
carpeta `Entregable 3`, mediante PR y commits descriptivos. Los cambios del
asistente se identifican como Codex. El ZIP contiene el proyecto y la
documentación; `node_modules` y `dist` se generan con los comandos anteriores.
Las capturas son evidencia complementaria; el video es opcional y no se incluye.
