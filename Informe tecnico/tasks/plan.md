# Informe técnico de Paper Desk

## Alcance autorizado
Analizar el frontend existente del PR #3, optimizarlo con evidencia antes/después,
probarlo y desplegar una demostración pública. Entregar informe Word individual de
Esteban Arguedas Barquero, Semana 2, JavaScript avanzado, fecha 6 de diciembre de 2026.
La edición local conserva Alpaca Paper; la pública no recibe claves ni envía órdenes.

## Referencia inicial
Commit a37becd7caaa9d5356fb38ae0a110cf356ab271b, rama main del repositorio
MiniProyecto_Arguedas_Esteban. El proyecto de detallado no se modifica.

## Tareas y aceptación
1. Diagnóstico: ejecutar pruebas base, axe/pa11y y mediciones Chrome repetidas.
   Registrar entorno, datos controlados, solicitudes y mutaciones; conservar resultados.
2. Rendimiento: probar primero la caché acotada de historial y su invalidación.
   Eliminar consultas repetidas y reconstrucción de tabla al seleccionar, mantener filtros.
   No cachear cotizaciones, activos, credenciales ni órdenes.
3. Accesibilidad: corregir hallazgos observados, validar foco, etiquetas y estados;
   no afirmar conformidad WCAG completa ni prueba de lector de pantalla no realizada.
4. Estructura/publicación: compartir el panel de mercado entre la edición local y
   la demo pública. El build público excluye conexión, órdenes, token y código servidor.
5. Verificación: mantener todas las pruebas previas y agregar regresiones alineadas;
   repetir el mismo protocolo y verificar la URL pública en Chrome.
6. Entrega: Word con portada, diagnóstico/prioridades, cambios, métricas, pruebas,
   despliegue, conclusiones y enlaces. Renderizar y revisar cada página.
   Abrir PR separado con evidencia y copiar documento/ZIP en carpeta Informe técnico.

## Dependencias y controles
Medir antes de editar. Pruebas → corrección → medida posterior → commit por mejora.
Despliegue tras pruebas y revisión; informe final después de verificar producción.
No borrar estados inciertos ni enviar operaciones reales para las pruebas.

## Riesgos y límites
- Datos de red varían: usar proveedor fijo para atribuir los cambios de rendimiento.
- Sin datos de usuarios reales: las métricas son sintéticas, no Web Vitals de campo.
- Demo pública: cubre consulta ficticia, filtros e historial; no acredita API real.
- Publicación mediante Sites con acceso público, URL visible en informe y README.
- El usuario ya autorizó realizar este alcance; no se requiere otra aprobación del plan.
