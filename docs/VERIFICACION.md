# Verificación de la entrega

Fecha de revisión: 28 de noviembre de 2026 (Costa Rica).

## Pruebas de lógica e integración de módulos

Comando: `node --test` (Node.js 24 durante la creación; requiere Node 20+).
Resultado: **16 pruebas aprobadas**, ninguna omitida.

- Los doce importes coinciden con las páginas de lavados del catálogo.
- Automóvil Premium + motocicleta Básico suman ₡20.980.
- Los closures son independientes y no exponen el estado interno.
- Eliminar una línea y reiniciar actualizan correctamente el total.
- El presupuesto incluye el límite; cero puede producir un catálogo vacío.
- Vehículos, paquetes y presupuestos inválidos no modifican la cotización.
- Catálogos incompletos, IDs duplicados y precios negativos se rechazan.
- Se cubren respuestas HTTP exitosas, errores de red, HTTP, JSON y esquema.
- La promesa rechaza cotizaciones vacías o con líneas inválidas.
- La copia del resumen no cambia si el arreglo original se modifica durante la espera.
- Los precios conservan el punto de miles del catálogo.
- Un tercer vehículo se rechaza sin modificar las dos líneas ni el total.
- Quitar uno libera un espacio; reiniciar permite cotizar de nuevo hasta dos.

Como control de sensibilidad se invirtió temporalmente la condición de presupuesto
negativo: dos pruebas fallaron. Después se restauró el archivo original. Este
control demuestra que las pruebas detectan una regresión de validación real.

## Revisión en navegador real

Se ejecutó Chrome en un perfil temporal aislado, automatizado con Playwright del
entorno de trabajo. Playwright no es una dependencia del proyecto entregado.

Recorridos aprobados:

1. Carga inicial del catálogo y los tres paquetes.
2. Error visible al agregar sin elegir un lavado.
3. Error visible al generar una cotización vacía.
4. Cambio entre cuatro vehículos y comprobación de sus doce precios.
5. Filtro con límite exacto, sin coincidencias y con presupuesto negativo.
6. Agregar automóvil Premium y motocicleta Básico; total ₡20.980.
7. Generación del diálogo y descarga real de TXT; contenido verificado.
8. Cierre con Escape, quitar un vehículo y vaciar cotización.
9. Navegación de teclado: enlace para saltar, flechas en radios y barra espaciadora.
10. Fallo HTTP 503 del catálogo y recuperación mediante el botón de reintento.
11. Revisión a 320, 768, 1024 y 1440 px sin desplazamiento horizontal.
12. Al agregar el segundo vehículo: contador 2 / 2, aviso visible y bloqueo de
    tipo de vehículo, paquetes, presupuesto y agregar. Las etiquetas tampoco
    cambian la selección de radios deshabilitados. Generar sigue disponible.
13. Quitar un vehículo habilita el selector; completar otra vez vuelve a bloquearlo.
    Vaciar desde el límite habilita todo y restablece el contador a 0 / 2.

El recorrido principal terminó sin errores ni advertencias de consola. El fallo
HTTP se provocó en una página de prueba separada para verificar su tratamiento.
Se inspeccionaron visualmente las capturas de escritorio, móvil y diálogo final.
Se usan etiquetas nativas, fieldsets, foco visible, mensajes con roles de aviso y
un diálogo nativo. No se ejecutó una auditoría formal con axe ni lector de pantalla.

## Revisión del código

- Módulos separados: datos, lógica, asincronía, DOM y coordinación.
- Precios leídos desde el catálogo validado y copiado, no desde entradas del usuario.
- Textos insertados con textContent; sin evaluación de cadenas como código.
- Sin claves, credenciales, dependencias de ejecución ni peticiones a terceros.
- El servidor escucha exclusivamente en 127.0.0.1.
- No hay proceso de compilación: se sirve directamente HTML/CSS/JS.
- Se revisó la sintaxis de los módulos y el historial Git local.

## Publicación y revisión

El código se publica mediante el PR #1 de
`earguedas1/MiniProyecto_Arguedas_Esteban` y la documentación/capturas mediante
un segundo PR dependiente. El proyecto permanece pendiente de fusión manual;
la apertura de los PR no incorpora la aplicación a `main`.

Se volvió a ejecutar `node --test` sobre la copia de publicación: 16 pruebas
aprobadas. Las fuentes funcionales coinciden con la versión local validada;
esta publicación solo adapta la documentación al estado del repositorio.
El historial de la rama de aplicación contiene tres commits funcionales.
No se generó video porque es opcional.
