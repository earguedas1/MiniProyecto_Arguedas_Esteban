# Elite Car Detailing · Selector de lavados

Aplicación Frontend con HTML5, CSS3 y JavaScript ES6+ puro, sin frameworks ni dependencias de ejecución.

Permite comparar tres lavados para cuatro tipos de vehículo, filtrar por presupuesto y generar una cotización descargable. El máximo es de dos vehículos; al completar el cupo se bloquean las opciones y quitar uno o vaciar la cotización las habilita nuevamente.

## Ejecutar

Extraé el proyecto o cloná el repositorio y abrí una terminal en su raíz.

- macOS: `python3 server.py --open`, o doble clic en `Abrir Elite.command`.
- Windows: `py -3 server.py --open`; si no reconoce `py`, probá `python server.py --open` con Python 3 instalado.
- Alternativa para ambos: abrir la carpeta con VS Code y usar la extensión Live Server sobre `index.html`.

Dejá la terminal abierta y detené el servidor con Control + C. No abras `index.html` directamente con `file://`: los módulos y `fetch` necesitan HTTP. El servidor utiliza Python estándar y escucha únicamente en 127.0.0.1.

## Pruebas

Con Node.js 20 o posterior: `node --test` (también `npm test`). No se requiere `npm install`. Las 16 pruebas cubren tarifas, closure, total, filtros, validaciones, errores asíncronos y límite de dos vehículos.

## Técnicas y módulos

- `src/main.js`: eventos, `async/await`, coordinación y `try/catch`.
- `src/ui.js`: componentes DOM reutilizados, avisos y descarga del resumen.
- `src/logic.js`: closure con estado privado; `map`, `filter`, `reduce`, validación y cupo.
- `src/async.js`: carga JSON con `fetch` y promesa explícita de API simulada.
- `data/lavados.json`: catálogo real de Elite Car Detailing.

Cotización informativa: no realiza cobros ni reservas. La selección se conserva en memoria hasta recargar la página.

La documentación técnica completa y las capturas se proponen en un segundo pull request. Trabajo preparado con asistencia de Codex; revisar y comprender las decisiones para su explicación individual.
