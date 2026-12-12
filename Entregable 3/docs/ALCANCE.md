# Elite Planner - versión 1

Alcance aprobado en el chat: Open-Meteo, React y una aplicación sencilla para
planificar un lavado de Elite Car Detailing. Se conserva independiente de las
entregas 1 y 2.

## Objetivo y criterios de aceptación

- Tres rutas: lavado, clima/fecha y resumen. Navegación real con React Router.
- Un lavado para un vehículo por planificación. Tres paquetes y tarifas del
  catálogo existente; los precios son informativos.
- Zonas predefinidas de Costa Rica. Pronóstico real de siete días mediante
  Open-Meteo, sin registro, claves ni servidor de credenciales.
- Temperatura mínima/máxima y probabilidad máxima diaria de precipitación.
- Botón Conectar API en el inicio: abre la vista del clima e inicia la consulta.
  Sin consultas automáticas al abrir o reiniciar la aplicación.
- Estados de carga, error con reintento, datos ausentes y filtro sin resultados.
- Conservar selección al navegar; cambiar de zona invalida la fecha anterior.
- Resumen con servicio, vehículo, tarifa, zona, fecha y pronóstico de esa zona.
- Fecha tentativa: no se crean reservas, cobros ni recomendaciones automáticas.
- Componentes reutilizables, estado React, accesibilidad de teclado y diseño
  probado en 320, 768, 1024 y 1440 píxeles.
- README, ZIP ejecutable y cinco o más commits descriptivos en GitHub mediante PR.

## Tecnología, estructura y comandos

React funcional y JSX, Vite, React Router, CSS propio y fetch nativo. Estado
compartido en App mediante useState; useEffect en un hook de pronóstico. Se elige
esta estructura porque hay tres vistas pequeñas y no hace falta un almacén global.

src/components: piezas reutilizables; src/pages: vistas; src/services: red y
validación de la API; src/data: catálogo y zonas; tests: runner nativo de Node.

Instalación: npm ci. Desarrollo: npm start. Pruebas: npm test.
Compilación: npm run build. Revisar compilación: npm run preview.

Estilo: nombres descriptivos en español, funciones pequeñas, imports ES y dos
espacios. Ejemplo: const precio = obtenerPrecio(vehiculoId, lavadoId).

## Verificación y límites

Pruebas unitarias antes de implementar reglas y límites de la API. Recorrido en
Chrome aislado, solicitudes reales a Open-Meteo y pruebas controladas de fallos.
No se usan resultados ficticios como respaldo de una consulta fallida.

La API y los campos del navegador son límites de confianza: validar tipos,
fechas, rangos y arreglos; React escapa los textos. URL externa fija, HTTPS,
timeout, cancelación y descarte de respuestas antiguas. No se recopilan datos
personales ni ubicación precisa, y no se guardan claves o datos en el navegador.
La planificación vive en memoria y se borra al recargar.

Siempre: validar la API, comprobar el proyecto antes de commits y respetar el
catálogo. Consultar antes de ampliar el alcance a cuentas, reservas o pagos.
Nunca: publicar credenciales, modificar otras entregas o presentar el clima como
una garantía. No hay preguntas pendientes para esta versión.

## Diseño

Referencia: identidad propia del Entregable 1 (negro, amarillo y marca E). Fondo
claro, tres pasos visibles, comparación de tres lavados y lista compacta de días.
Acción principal por pantalla y resumen lateral en escritorio; una columna en
celular. Tipografía del sistema y recursos locales, sin plantillas externas.

## Fuera de alcance

Agenda de citas, pagos, usuarios, mapas, geolocalización, múltiples vehículos,
notificaciones y sincronización entre dispositivos. No son necesarios para el
alcance sencillo solicitado. El video es opcional en el PDF y no se incluye.
