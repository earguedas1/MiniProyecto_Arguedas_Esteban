# Revisión final del informe y la implementación

## Código
- Corrección: 31 pruebas nativas aprobadas, sin omitidas; siete comprobaciones de
  flujos locales con proveedor ficticio y 14 de la edición pública en producción.
- Lectura: funciones y módulos con responsabilidades identificables; archivos nuevos
  formateados sin cambiar su árbol sintáctico. La extracción no duplica el panel.
- Arquitectura: mercado.js comparte consulta, filtros e historial; las entradas local
  y pública deciden el alcance. La edición pública no incorpora api.js ni ordenes.js.
- Seguridad: pruebas controladas sin claves ni órdenes a Alpaca; caché solo histórica,
  limitada a 16 entradas y 30 segundos, invalidada al cambiar sesión desde la UI.
  Las rutas Paper existentes y su protección de idempotencia permanecen verificadas.
- Rendimiento: siete muestras antes/después, mismos datos y latencia de 80 ms.
  Solicitudes 5→1; filas eliminadas 20→0; mediana 665,27→281,17 ms. No se presentan
  estos resultados como Web Vitals ni como latencia real de la API.

## Requisitos del PDF evaluable

| Requisito | Evidencia |
| --- | --- |
| Aplicación existente y versión antes | Commit a37becd7, README y portada del informe |
| Diagnóstico de rendimiento, accesibilidad y estructura | Sección 3, cinco hallazgos con problema/evidencia/impacto/propuesta |
| Prioridad y objetivo | Sección 4, tabla de prioridades y justificación |
| Cambios reales antes/después | Secciones 4-5, comparación GitHub inmutable y archivos JSON |
| Pruebas alineadas y evidencia | Sección 6, 31 casos, cobertura acotada, registros y recorridos Chrome |
| Publicación y verificación | Sección 7, URL pública, 14 controles y captura |
| Word obligatorio con enlaces | DOCX con 16 hipervínculos nativos, incluido GitHub y despliegue |
| Portada y conclusiones | Portada con datos confirmados; sección 8 con impacto y límites |
| Documentación GitHub | Commits separados, evidencias y README de reproducción |

## Documento Word

Nueve páginas renderizadas con LibreOffice incluido. Se revisaron todas: cinco
páginas se mantuvieron idénticas entre los dos últimos renders y se inspeccionaron
las cuatro restantes de la versión final. Sin páginas vacías, recortes, cabeceras
de tabla partidas ni números desalineados. Portada y fecha comprobadas; relaciones
de hipervínculos verificadas contra los destinos HTTPS y el snapshot GitHub.

## Límites declarados
No se afirma auditoría manual con lectores de pantalla, ejecución nativa Windows,
medición con usuarios reales ni conexión pública a Alpaca. La publicación es una
edición funcional de demostración con datos ficticios; el código local conserva
la integración Paper del proyecto base. No se subió la entrega al Campus Virtual.
