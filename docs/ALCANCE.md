# Selector de lavados Elite Car Detailing - V1.1

## Objetivo y requisitos aprobados
El cliente compara Básico, Premium y Premium cerámico para motocicleta, automóvil,
SUV o 4x4 / Pick-up; agrega un paquete por vehículo y genera una cotización local.
Los doce precios y las inclusiones provienen del catálogo entregado por el usuario.
Una cotización contiene como máximo dos vehículos y permite quitar líneas o reiniciar.
Al llegar a dos, se bloquean vehículo, lavado, presupuesto y agregar; quitar uno o
reiniciar restablece esos controles. Generar y descargar la cotización sigue disponible.
La regla se valida también en el closure, para rechazar un tercer vehículo sin cambiar el total.
Un filtro opcional limita el precio máximo de cada lavado. La cotización no es una reserva.

## Implementación
HTML5, CSS3 y módulos ES6+, sin frameworks ni dependencias de ejecución.
`src/main.js` coordina eventos; `ui.js` crea DOM; `logic.js` contiene estado privado,
validaciones, map/filter/reduce; `async.js` carga JSON y simula generar una cotización.
`data/lavados.json` es el catálogo; `tests/` usa el runner nativo de Node.js.
Comandos: `python3 server.py` para iniciar; `node --test` para verificar.
Estilo: funciones con nombres descriptivos en español, dos espacios, exports nombrados.
Ejemplo: `const total = items.reduce((suma, item) => suma + item.precio, 0);`.

## Contrato visual
Referencia: tres páginas de lavados del catálogo, fondo negro, amarillo y tipografía
blanca. Interfaz orientada a comparar: vehículo arriba, paquetes al centro y resumen
lateral. En celular se apilan sin desplazamiento horizontal. Controles nativos,
foco visible, etiquetas, avisos de carga, vacío, éxito y error. Sin dependencias remotas.

## Verificación y límites
Probar los doce precios, total de ₡20.980 del ejemplo aprobado, filtros, eliminación,
reinicio, límite de dos, independencia y privacidad del closure, entradas inválidas, carga y errores
asíncronos. Revisar flujo completo, teclado y tamaños 320, 768, 1024 y 1440 en navegador.
Siempre validar el catálogo y crear texto con textContent. Nunca aceptar precios del DOM.
No incluye pagos, reservas, WhatsApp, servicios extras, publicación ni datos personales.
Mantener pruebas fallidas y resolverlas. Cambios fuera de estos límites requieren nueva solicitud.

## Entrega
README explicativo, capturas reales de inicio/operación/error, ZIP e historial Git local
con al menos tres commits significativos. La aplicación está integrada en `main` del repositorio
`earguedas1/MiniProyecto_Arguedas_Esteban` mediante el PR #1. La documentación y
las capturas se proponen en un segundo PR, para revisión y fusión manual. La copia local original conserva su propio historial.
