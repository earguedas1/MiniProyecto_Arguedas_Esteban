# Validación de Elite Planner

Revisión realizada el **12 de diciembre de 2026**, sobre la versión con el botón
**Conectar API** y su documentación actualizada. Entorno: Node.js 24.22.3,
npm 10.8.2 y Chrome aislado mediante Playwright. Las pruebas no utilizaron pestañas
personales ni cuentas de terceros.

## Resultado

- `npm test`: **11 pruebas aprobadas**, cero fallos. Sin llamadas externas.
- `npm run build`: compilación correcta; JavaScript comprimido de aproximadamente
  88 kB y CSS comprimido de aproximadamente 2,5 kB.
- `npm audit`: cero vulnerabilidades reportadas en el archivo de bloqueo.
- Navegador: **23 comprobaciones aprobadas**; el recorrido real no produjo
  errores ni advertencias de consola.
- Consultas reales desde Chrome: **HTTP 200** a Open-Meteo para **San José y
  Heredia**, con siete días y sin credenciales.
- Tres rutas revisadas a **320, 768, 1024 y 1440 px**, sin desbordamiento horizontal.
- Capturas de escritorio y celular inspeccionadas visualmente.

## Comprobaciones en navegador

Además del recorrido original de veinte comprobaciones se validaron tres casos:
el inicio no consulta antes de pulsar **Conectar API**, el botón navega a clima y
carga datos reales; entrar directamente a clima espera el clic; empezar otro plan
vuelve al estado desconectado. Los tres casos se aprobaron junto con el recorrido
completo. Las capturas se actualizaron con el nuevo botón.

### Recorrido base

1. Acceder directamente a `/resumen` presenta un plan incompleto, no inventa datos.
2. Cambiar vehículo modifica las tarifas y seleccionar un lavado actualiza el plan.
3. El pronóstico externo real devuelve siete días.
4. Servicio, vehículo, tarifa y fecha se conservan al navegar.
5. La descarga TXT contiene la selección y aclara que no confirma una reserva.
6-9. Las tres vistas funcionan sin desbordarse a las cuatro resoluciones indicadas.
10. Cambiar zona consulta sus datos reales y elimina la fecha de la zona anterior.
11. Empezar otro plan restablece las selecciones.
12. Los radios de lavado pueden seleccionarse con teclado.
13. El recorrido real tiene consola limpia.
14. Un fallo HTTP muestra error y reintento, sin reemplazarlo por datos ficticios.
15. Reintentar recupera la lista tras un fallo.
16. Un campo `null` se muestra como **Sin dato**.
17. Un filtro sin coincidencias permite mostrar todos los días.
18. Una respuesta sin fechas muestra estado vacío.
19. Un JSON inesperado muestra error, no un pronóstico válido.
20. Una respuesta lenta de otra zona no sobrescribe la selección más reciente.

Las comprobaciones 14-20 usan respuestas controladas **solo en la prueba de
navegador**, para reproducir fallos de forma determinista. La aplicación entregada
consulta exclusivamente Open-Meteo después de conectar y no contiene un modo demo ni un respaldo
ficticio. Se corrigió un selector del script de prueba que buscaba la temperatura
como texto exacto sin considerar la temperatura mínima contenida en el mismo
elemento; la aplicación no necesitó cambios para superar ese escenario.

## Correspondencia con el PDF

| Requisito | Implementación/evidencia |
|---|---|
| Interfaz en React | Componentes funcionales en `src/pages` y `src/components` |
| Principal y vistas adicionales | Rutas `/`, `/clima` y `/resumen` con React Router |
| Componentes reutilizables | Header, Estado, PlanLateral, FuenteClima e IconoClima |
| Gestión del estado | useState en App/filtro y useEffect en usePronostico |
| Consumo real de API | fetch a `api.open-meteo.com/v1/forecast`, HTTP 200 comprobado |
| Interacción | Zona, vehículo, lavado, filtro, fecha y descarga |
| Carga, error y sin datos | Estado, reintento, validación de JSON y filtro vacío |
| Responsivo y accesible | Cuatro tamaños, controles nativos, etiquetas, foco y teclado |
| Código organizado | pages, components, services, hooks, data y reglas del plan |
| Documentación técnica | README con instalación, framework, API, estructura y estado |
| Decisiones justificadas | README y ALCANCE.md |
| Historial de commits | Cinco avances iniciales y actualización del botón en el mismo PR |
| ZIP local ejecutable | Código completo y lockfile; instalación mediante npm ci |
| Capturas opcionales | `docs/capturas`, datos reales y error controlado identificados |
| Video opcional | No incluido en el alcance sencillo solicitado |

## Revisión del código

Se revisaron corrección, legibilidad, separación de responsabilidades, seguridad y
rendimiento. URL fija HTTPS; zonas enumeradas; validación de esquema y rangos;
timeout y cancelación; fechas en Costa Rica; precios leídos del catálogo; salida
escapada por React. No se piden ni almacenan credenciales, datos personales o
coordenadas precisas. Las dependencias están fijadas y los scripts de instalación
desactivados. No se identificaron defectos que impidan el flujo probado.

La verificación automática se complementó con revisión visual y de los controles
nativos; no constituye una auditoría exhaustiva de accesibilidad. El pronóstico y
la disponibilidad del servicio externo pueden cambiar después de esta revisión.

## Recorrido manual para el profesor

1. Ejecutar `npm ci` y `npm start`, abrir la URL de la terminal.
2. Elegir 4x4/Pick-up y Premium cerámico: tarifa del catálogo **₡23.990**.
3. Pulsar **Conectar API** en el inicio: abre clima y muestra la carga.
   Comprobar en Network la consulta a Open-Meteo. Antes del clic no debe haberla.
4. Seleccionar un día y abrir el resumen: comprobar zona, fecha y tarifa.
5. Descargar el TXT y revisar su contenido.
6. Cambiar zona: la fecha anterior debe desaparecer.
7. Probar el filtro; si no hay coincidencias, mostrar todos los días.
8. En DevTools, simular red sin conexión y actualizar: debe aparecer error con
   reintento. Restablecer la conexión antes de reintentar.
9. Reducir el ancho de la ventana y recorrer los controles con Tab/teclas de radio.
10. Ejecutar `npm test` y `npm run build` para comprobar pruebas y compilación.
