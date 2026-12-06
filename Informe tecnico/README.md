# Informe técnico de Paper Desk

Esteban Arguedas Barquero. JavaScript avanzado, Semana 2.
Fecha de entrega: 6 de diciembre de 2026.

## Acceso

PR para revisión y aprobación: https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban/pull/4

- Repositorio: https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban
- Estado antes: https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban/commit/a37becd7caaa9d5356fb38ae0a110cf356ab271b
- Comparación: https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban/compare/a37becd7caaa9d5356fb38ae0a110cf356ab271b...codex/informe-tecnico-optimizacion
- Despliegue público: https://paper-desk-arguedas-informe.cottonmockingbird32.chatgpt.site

La demostración publicada usa datos ficticios y no admite claves ni órdenes. La
aplicación local sigue en `Entregable 2`. El informe obligatorio es el archivo Word
`S2_InformeTecnico_Opt_Pruebas_Refactor_ArguedasBarqueroEsteban.docx` de esta carpeta.

## Evidencia y resultados

El recorrido tiene cinco selecciones MSFT/AAPL después de cargar AAPL, cuatro
símbolos, red histórica ficticia de 80 ms, siete páginas nuevas de Chrome y la
misma ventana de 1440x1100, sin limitar CPU. Fecha local: 5 de diciembre de 2026.

| Métrica | Antes | Después final |
| --- | ---: | ---: |
| Mediana del recorrido (ms) | 665,27 | 281,17 |
| Rango de siete muestras (ms) | 647,28-715,16 | 257,08-319,36 |
| Consultas adicionales de historial | 5 | 1 |
| Filas eliminadas al seleccionar | 20 | 0 |
| Nodos con contraste insuficiente en axe | 2 | 0 |
| Errores pa11y WCAG2AA | 2 | 0 |
| Pruebas nativas aprobadas | 26 | 31 |

Reducción de tiempo: 57,7% en este escenario sintético. No es una medida de INP,
Core Web Vitals ni de latencia real de Alpaca. `optimizacion.json` registra el
paso intermedio de 264,96 ms antes de la extracción de módulos; el resultado final
usado en el informe es `despues.json`. No se conservaron optimizaciones neutrales.

Las 31 pruebas incluyen las 26 anteriores y cinco regresiones: cuatro de caché
(compartir, caducidad/límite, invalidación y errores) y una del build público.
La cobertura de Node es 89,59% de líneas, 84,09% de ramas y 83,33% de funciones
**solo en los módulos cargados por esa suite**. No mide todo el DOM ni todos los
módulos frontend. El historial alcanza 100% en las tres dimensiones medidas.
Los recorridos Chrome agregan 14 comprobaciones públicas y siete de flujos locales.
No se enviaron órdenes reales a Alpaca. VoiceOver/NVDA y Windows nativo no se probaron.

## Reproducir

Node 22+ y Google Chrome instalados. Desde `Entregable 2`:

```sh
node --test --experimental-test-coverage --test-reporter=spec
node scripts/build-public.mjs
```

Desde `Informe tecnico`, instalar solo las herramientas de desarrollo:

```sh
npm ci
PAPER_REPORT=evidencias/repeticion.json npm run audit
npm run audit:pa11y
node herramientas/verificar-local.mjs
PAPER_URL=https://paper-desk-arguedas-informe.cottonmockingbird32.chatgpt.site PAPER_REPORT=evidencias/repeticion-publica.json node herramientas/verificar-publico.mjs
```

En PowerShell usar `$env:PAPER_REPORT="evidencias/repeticion.json"` antes de ejecutar
el comando, y `$env:PAPER_URL="..."` para la URL. No se necesitan claves de Alpaca.
`auditar.mjs` conserva datos, latencia y número de muestras; `PAPER_STRICT=1` activa
los presupuestos de una consulta adicional como máximo, cero filas eliminadas y
cero infracciones axe en el escenario. `PAPER_PROJECT` permite apuntar al estado
antes en otro checkout. No comparar datos de mercado reales con estos datos fijos.
El registro `regresion-a11y-antes.txt` conserva el fallo previo a la corrección.

La suite de auditoría resuelve Playwright, axe-core y pa11y desde npm. Las variables
opcionales PAPER_PLAYWRIGHT, PAPER_AXE y PAPER_PA11Y permiten usar instalaciones
externas. En macOS pa11y usa Google Chrome instalado; en otros sistemas puede usarse
PAPER_CHROME con su ruta o Chromium instalado por Puppeteer.

## Revisiones y publicación

`evidencias/despliegue.json` identifica versión y commit públicos, acceso y reversión.
La verificación de producción está en `publico-produccion.json` y sus capturas.
Se revisaron seguridad, responsabilidades, límites, errores y uso exclusivo Paper;
las rutas de órdenes no cambiaron por la optimización. Los archivos de Entregable 1
permanecen sin modificaciones.
