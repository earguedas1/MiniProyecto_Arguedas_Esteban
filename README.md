# Elite Car Detailing · Selector de lavados

Aplicación Frontend con HTML5, CSS3 y JavaScript ES6+ puro. Permite comparar los
lavados de Elite Car Detailing según el vehículo y armar una cotización para uno
o dos vehículos. No usa React, Vue, Angular ni librerías de validación.

![Pantalla principal](capturas/01-interfaz-principal.png)

## Problema que resuelve

El catálogo tiene distintos precios para cada combinación de vehículo y lavado.
El selector evita buscar manualmente el precio, muestra las inclusiones y suma los
servicios elegidos sin cálculos manuales. El presupuesto máximo filtra opciones
por vehículo; no limita el total acumulado.

## Ejecutar en macOS o Windows

Si recibiste el proyecto en ZIP, extraé primero todo su contenido. Consultá también
`LEEME PRIMERO.txt`, que incluye las instrucciones para ambos sistemas.

**Con Python 3**, abrí una terminal en la carpeta que contiene `server.py`:

En macOS:

```bash
python3 server.py --open
```

En Windows:

```powershell
py -3 server.py --open
```

Si Windows no reconoce `py`, usá `python server.py --open` con Python 3 instalado.
Como atajo exclusivo de macOS, podés hacer doble clic en **Abrir Elite.command**.

Se inicia el servidor local y se abre el navegador. Si no se abre automáticamente,
copiá la dirección que aparece en Terminal. Dejá esa ventana abierta mientras usás
el selector y presioná **Control + C** para detenerlo al terminar.

El servidor solo usa la biblioteca estándar de Python. Si el puerto 8000 está ocupado,
elige otro y muestra la dirección correcta. Como alternativa en ambos sistemas,
abrí la carpeta completa en VS Code y usá **Open with Live Server** sobre `index.html`,
con la extensión Live Server instalada; esta opción no necesita Python.

No abras `index.html` directamente con `file://`: los módulos ES y `fetch` necesitan
un servidor HTTP. No hay instalación de dependencias del proyecto, compilación ni
una API externa. Node.js se utiliza solamente para las pruebas opcionales.

## Cómo usarlo

1. Elegí motocicleta, automóvil, SUV o 4x4 / Pick-up. Al iniciar se muestra automóvil.
2. Compará Básico, Premium y Premium cerámico y seleccioná uno.
3. Opcionalmente, ingresá un presupuesto máximo en colones. Dejalo vacío para ver todo.
4. Presioná **Agregar a mi cotización**. Cada línea representa un vehículo.
5. Podés agregar un segundo vehículo, incluso del mismo tipo. El máximo es de **2 vehículos** por cotización.
6. Al llegar a dos, se bloquean las opciones y el botón de agregar. Quitá una línea con **×**, o usá **Vaciar cotización**, para habilitarlos nuevamente.
7. Presioná **Generar cotización** y luego **Descargar resumen** para guardar un TXT.

La cotización es informativa: no realiza cobros ni confirma reservas. Los datos
viven en memoria; recargar la página borra la selección. No se guardan datos personales.

## Catálogo utilizado

Datos de las páginas de Lavado Básico, Premium y Premium cerámico del catálogo PDF
proporcionado por el propietario del emprendimiento. Importes en colones:

| Vehículo | Básico | Premium | Premium cerámico |
|---|---:|---:|---:|
| Motocicleta | ₡5.990 | ₡8.990 | ₡11.990 |
| Automóvil | ₡8.990 | ₡14.990 | ₡18.990 |
| SUV | ₡11.990 | ₡17.990 | ₡21.990 |
| 4x4 / Pick-up | ₡11.990 | ₡19.990 | ₡23.990 |

Las inclusiones se transcriben del catálogo. En Premium cerámico la finalización
es con **shampoo cerámico**, tal como indica ese paquete; no se confunde con los
servicios de recubrimiento cerámico de varios años. Esos detallados y los extras
quedan fuera de esta versión.

Para cambiar precios o inclusiones editá `data/lavados.json`. Las pruebas de los
12 precios reflejan el catálogo actual y deberán actualizarse si cambia la tarifa.

## Estructura modular

```text
index.html                 Estructura semántica, formulario y diálogo de resultado
assets/
  css/style.css            Diseño responsive y estados visuales
  img/elite.svg            Favicon local; los iconos se dibujan con SVG propio
src/
  main.js                  Punto de entrada y coordinación de eventos
  ui.js                    Componentes funcionales reutilizables y DOM
  logic.js                 Validación, closure, filtros y cálculo del total
  async.js                 Carga del JSON y simulación asíncrona de cotización
data/lavados.json          Catálogo y precios por vehículo
tests/                    Pruebas con el runner nativo de Node.js
capturas/                 Evidencia real del funcionamiento en Chrome
docs/ALCANCE.md            Requisitos y decisiones de esta versión
docs/VERIFICACION.md       Validación técnica y pasos de revisión manual
server.py                 Servidor HTTP local con Python estándar
Abrir Elite.command       Lanzador para macOS
package.json              Módulos ES y comandos opcionales de desarrollo
README.md                 Documentación de ejecución y funcionamiento
```

## Flujo lógico

```text
iniciar()
  → cargarCatalogo() espera fetch y JSON
  → validarCatalogo() verifica estructura, IDs y precios
  → crearCotizador() inicializa estado privado
  → mostrarVehiculos() y mostrarLavados()

Cambiar vehículo / presupuesto → filtrarLavados() → renovar opciones
Agregar → validar selección → agregar al closure → actualizar resumen y total
Quitar / vaciar → modificar estado privado → actualizar resumen y avisos
Generar → await generarCotizacion() → diálogo → descargar TXT
Error → catch → mensaje visible / botón para reintentar la carga
```

## Dónde se usa un closure

`crearCotizador()` en `src/logic.js` declara `items` y `siguienteId` dentro de una
función. Retorna métodos que conservan acceso a esas variables incluso después
de que termina la función externa:

```js
const cotizador = crearCotizador(catalogo);
cotizador.agregar('automovil', 'premium');
cotizador.agregar('moto', 'basico');
console.log(cotizador.total()); // 20980
```

No se puede modificar el arreglo privado desde `main.js`. `obtener()` entrega
copias de las líneas y el catálogo también se copia al crear el cotizador. Esto
centraliza las reglas y evita que la interfaz cambie un precio por accidente.
Las pruebas verifican que dos cotizadores no comparten estado.

## Funciones de orden superior: map, filter y reduce

Una función de orden superior recibe o devuelve funciones. Los métodos de arreglo
usados aquí reciben callbacks:

- **`map`:** `filtrarLavados()` transforma paquetes en opciones con el precio del
  vehículo elegido; `mostrarLavados()` y `mostrarVehiculos()` crean componentes
  DOM; `obtener()` devuelve copias de cada línea.
- **`filter`:** `filtrarLavados()` conserva los paquetes dentro del presupuesto;
  `quitar()` conserva las líneas cuyo identificador no coincide con el eliminado.
- **`reduce`:** `total()` acumula los precios del estado privado, comenzando en 0.
  `generarCotizacion()` también calcula el total de la copia usada en el resumen.

`lineaCotizacion(item, alQuitar)` recibe un callback para la acción de eliminar y
se reutiliza tanto en el panel editable como en el resultado de solo lectura.
La lógica no conoce el DOM; los componentes no hacen solicitudes de red.

## Asincronía: promesas, async y await

En `src/async.js`, **`cargarCatalogo()`** es `async` y usa `await` para esperar las
promesas de `fetch()` y `respuesta.json()`. Comprueba `respuesta.ok` antes de leer
el cuerpo y valida los datos antes de mostrarlos.

**`generarCotizacion()`** construye explícitamente una `Promise`. Rechaza con
`reject(new Error(...))` si la cotización está vacía o una línea es inválida; si es
correcta, `setTimeout` simula 450 ms de procesamiento y `resolve` entrega un resumen.
La copia se realiza antes de la espera para que los importes del resumen no cambien.
La fecha se presenta con la zona horaria de Costa Rica.

En `src/main.js`, el evento del botón **Generar cotización** es `async` y espera
esa promesa con `await`. Mientras tanto muestra “Preparando cotización…” y
deshabilita el botón para evitar solicitudes duplicadas. `finally` restaura el control.
Se trata de una API simulada, sin envío de datos ni almacenamiento en servidor.

## Validaciones y manejo de errores

- `validarCatalogo()` rechaza estructura incompleta, IDs duplicados, textos
  incorrectos y precios que no sean enteros positivos seguros.
- `filtrarLavados()` verifica el tipo de vehículo y que el presupuesto sea finito
  y no negativo. El monto 0 es válido y produce cero opciones.
- `agregar()` impide superar `LIMITE_VEHICULOS = 2` y comprueba vehículo y paquete. Lee el precio del catálogo privado,
  nunca de un campo o atributo de la página.
- `generarCotizacion()` rechaza cotizaciones vacías y líneas inválidas.
- `try/catch` en `main.js` convierte esos errores en mensajes visibles; una falla
  de carga permite volver a intentar sin recargar toda la página.
- Una búsqueda sin resultados muestra un estado vacío explicativo.
- Los textos del catálogo se insertan con `textContent`, evitando interpretarlos
  como HTML. No hay dependencias remotas, claves ni credenciales.

## Pruebas

Para las pruebas automáticas se requiere **Node.js 20 o posterior**; no es necesario
para usar la aplicación. Desde la raíz del proyecto:

```bash
node --test
```

Si tenés npm, el comando equivalente es `npm test`. No hace falta `npm install`.
Las pruebas cubren tarifas, total de varios vehículos, privacidad y aislamiento
del closure, eliminar/reiniciar, presupuestos límite e inválidos, validación del
JSON, errores de HTTP/red y generación asíncrona. Ver `docs/VERIFICACION.md` para
los resultados y el recorrido en navegador.

## Capturas de entrega

- `01-interfaz-principal.png`: catálogo inicial para automóvil.
- `02-cotizacion-varios-vehiculos.png`: automóvil Premium + motocicleta Básico = ₡20.980.
- `03-manejo-de-errores.png`: intento de agregar sin seleccionar un lavado.
- `04-cotizacion-generada.png`: diálogo con la cotización del ejemplo.
- `05-limite-dos-vehiculos.png`: selector bloqueado al llegar a dos vehículos.
- `responsive-*.png`: revisión en 320, 768, 1024 y 1440 píxeles.

## Decisiones y reflexión técnica

Se eligió una sola tarifa por paquete y vehículo para evitar sumar lavados
incompatibles al mismo vehículo. Cada nueva línea representa otro vehículo, hasta un máximo de dos. `mostrarLimite()` deshabilita los fieldsets, el presupuesto y el botón de agregar cuando se completa el cupo; quitar o vaciar vuelve a habilitarlos.
El catálogo en JSON separa los precios de la presentación; los módulos separan
estado, reglas, red y DOM. El closure da privacidad sin añadir un gestor de estado.
El HTML usa radios nativos, etiquetas, regiones de avisos y un diálogo nativo para
facilitar el uso con teclado. El diseño toma el negro y amarillo del catálogo y
se adapta a celular. El filtro es por lavado para que su significado no cambie
al agregar otro vehículo. No se necesita localStorage para el alcance solicitado.

## Control de versiones y entrega

Repositorio: [MiniProyecto_Arguedas_Esteban](https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban).

El código se propone en el [PR de la aplicación](https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban/pull/1),
con tres commits funcionales. La documentación completa y las capturas se proponen
en un segundo PR desde `codex/documentacion-entrega` hacia `codex/selector-lavados`.
Se deben revisar en ese orden y fusionar manualmente; mientras tanto `main` conserva
solo la base mínima del repositorio. No se activó auto-merge.

El historial local original tiene los commits del desarrollo y las correcciones
atribuidos a Codex. La publicación mediante la conexión de GitHub registra los
nuevos commits con la identidad de la cuenta conectada. El proyecto fue preparado
con asistencia de Codex; revisá y comprendé el código y sus decisiones para tu
explicación individual. No se afirma una autoría individual exclusiva.

Para cumplir la entrega académica, conservá los commits funcionales al fusionar
(con merge commit, sin squash), entregá el enlace real del repositorio y comprobá
que el docente tenga acceso. El nombre elegido por el estudiante es
`MiniProyecto_Arguedas_Esteban`; la consigna sugiere, sin exigirlo,
`S1_MiniProyectoJS_ApellidoNombre`.

El ZIP entregado localmente contiene el proyecto completo. Los ZIP y los metadatos
internos `.git/` no se versionan como archivos del repositorio. El video de
demostración es opcional y no se generó.
