import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { crearSesionPaper, ErrorOperacion } from './server/alpaca.js';
import { ErrorEntrada } from './src/utils.js';
const raiz = dirname(fileURLToPath(import.meta.url));
const estaticos = new Map([['/', ['index.html', 'text/html']], ['/index.html', ['index.html', 'text/html']], ['/assets/css/style.css', ['assets/css/style.css', 'text/css']], ['/assets/img/mark.svg', ['assets/img/mark.svg', 'image/svg+xml']], ...['main', 'api', 'ui', 'utils', 'demo', 'ordenes', 'historial', 'mercado'].map(n => [`/src/${n}.js`, [`src/${n}.js`, 'text/javascript']])]);
function camposExactos(objeto, campos) {
  if (!objeto || Array.isArray(objeto) || typeof objeto !== 'object' || Object.keys(objeto).length !== campos.length || campos.some(c => typeof objeto[c] !== 'string')) {
    throw new ErrorOperacion('La solicitud contiene campos inválidos.');
  }
  return objeto;
}
function leerJson(req) {
  return new Promise((resolve, reject) => {
    let datos = '',
      excedido = false;
    req.on('data', trozo => {
      if (excedido) return;
      datos += trozo.toString('utf8');
      if (Buffer.byteLength(datos) > 8192) {
        excedido = true;
        datos = '';
        reject(new ErrorOperacion('La solicitud supera el tamaño permitido.', 413));
      }
    });
    req.on('end', () => {
      if (excedido) return;
      try {
        resolve(JSON.parse(datos || '{}'));
      } catch {
        reject(new ErrorOperacion('El cuerpo de la solicitud debe ser JSON válido.'));
      }
    });
    req.on('error', () => reject(new ErrorOperacion('Se interrumpió la solicitud.')));
    req.on('aborted', () => reject(new ErrorOperacion('Se interrumpió la solicitud.')));
  });
}
function consulta(url, permitidos) {
  if ([...url.searchParams.keys()].some(k => !permitidos.includes(k) || url.searchParams.getAll(k).length !== 1)) throw new ErrorOperacion('Parámetros de consulta no permitidos.');
}
export function crearServidor({
  sesion = crearSesionPaper()
} = {}) {
  const token = randomBytes(32).toString('hex');
  let ventana = Date.now(),
    consultas = 0,
    ventanaConexion = Date.now(),
    intentosConexion = 0;
  const servidor = createServer(async (req, res) => {
    const enviar = (status, dato, tipo = 'application/json') => {
      if (res.writableEnded) return;
      res.writeHead(status, {
        'Content-Type': `${tipo}; charset=utf-8`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
      });
      res.end(tipo === 'application/json' ? JSON.stringify(dato) : dato);
    };
    try {
      const puerto = servidor.address()?.port;
      const host = req.headers.host;
      if (![`127.0.0.1:${puerto}`, `localhost:${puerto}`].includes(host)) throw new ErrorOperacion('Host no permitido.', 403);
      if (req.headers.origin && req.headers.origin !== `http://${host}`) throw new ErrorOperacion('Origen no permitido.', 403);
      const url = new URL(req.url, `http://${host}`);
      if (!url.pathname.startsWith('/api/')) {
        if (req.method !== 'GET' || !estaticos.has(url.pathname)) return enviar(404, {
          error: 'Recurso no disponible.'
        });
        const [archivo, tipo] = estaticos.get(url.pathname);
        let texto = await readFile(join(raiz, archivo), 'utf8');
        if (archivo === 'index.html') texto = texto.replace('__SESSION_TOKEN__', token);
        return enviar(200, texto, tipo);
      }
      const recibido = req.headers['x-paper-token'];
      if (typeof recibido !== 'string' || !/^[a-f0-9]{64}$/.test(recibido) || !timingSafeEqual(Buffer.from(recibido), Buffer.from(token))) throw new ErrorOperacion('Acceso local no autorizado. Recargá esta página.', 403);
      if (Date.now() - ventana > 60000) {
        ventana = Date.now();
        consultas = 0;
      }
      if (++consultas > 120) throw new ErrorOperacion('Demasiadas solicitudes. Esperá un minuto.', 429);
      let datos;
      if (req.method === 'POST') {
        if (!req.headers['content-type']?.startsWith('application/json')) throw new ErrorOperacion('La solicitud debe usar application/json.', 415);
        datos = await leerJson(req);
      }
      const ruta = `${req.method} ${url.pathname}`;
      let resultado;
      switch (ruta) {
        case 'GET /api/status':
          consulta(url, []);
          resultado = sesion.estado();
          break;
        case 'POST /api/connect':
          {
            camposExactos(datos, ['key', 'secret']);
            if (Date.now() - ventanaConexion > 900000) {
              ventanaConexion = Date.now();
              intentosConexion = 0;
            }
            if (++intentosConexion > 10) throw new ErrorOperacion('Demasiados intentos de conexión. Esperá 15 minutos o reiniciá la aplicación local.', 429);
            resultado = await sesion.conectar(datos.key, datos.secret);
            break;
          }
        case 'POST /api/disconnect':
          camposExactos(datos, []);
          resultado = sesion.desconectar();
          break;
        case 'GET /api/quotes':
          consulta(url, ['symbols']);
          resultado = await sesion.cotizaciones(url.searchParams.get('symbols'));
          break;
        case 'GET /api/history':
          consulta(url, ['symbol', 'days']);
          resultado = await sesion.historial(url.searchParams.get('symbol'), Number(url.searchParams.get('days')));
          break;
        case 'POST /api/orders/prepare':
          camposExactos(datos, ['symbol', 'qty']);
          resultado = await sesion.preparar(datos.symbol, datos.qty);
          break;
        case 'POST /api/orders/confirm':
          camposExactos(datos, ['intentId']);
          resultado = await sesion.confirmar(datos.intentId);
          break;
        case 'GET /api/orders/status':
          consulta(url, ['clientId']);
          resultado = await sesion.consultarOrden(url.searchParams.get('clientId'));
          break;
        default:
          return enviar(404, {
            error: 'Recurso no disponible.'
          });
      }
      return enviar(200, {
        data: resultado
      });
    } catch (error) {
      const conocido = error instanceof ErrorOperacion || error instanceof ErrorEntrada;
      return enviar(conocido ? error.status ?? 400 : 500, {
        error: conocido ? error.message : 'No se pudo completar la solicitud local.',
        ...(error.orderState ? {
          orderState: error.orderState,
          clientOrderId: error.clientOrderId
        } : {})
      });
    }
  });
  servidor.requestTimeout = 15000;
  servidor.headersTimeout = 10000;
  return servidor;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const indice = process.argv.indexOf('--port');
  const puerto = indice < 0 ? 8787 : Number(process.argv[indice + 1]);
  if (!Number.isInteger(puerto) || puerto < 0 || puerto > 65535) throw new Error('Puerto inválido.');
  const servidor = crearServidor();
  servidor.on('error', error => {
    if (error.code === 'EADDRINUSE') servidor.listen(0, '127.0.0.1');else {
      console.error('No se pudo iniciar el servidor local.');
      process.exitCode = 1;
    }
  });
  servidor.on('listening', () => {
    const url = `http://127.0.0.1:${servidor.address().port}`;
    console.log(`Paper Desk: ${url}\nDejá esta ventana abierta. Para detener: Control + C.`);
    if (process.argv.includes('--open')) {
      const comando = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
      const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
      const hijo = spawn(comando, args, {
        stdio: 'ignore',
        detached: true
      });
      hijo.on('error', () => {});
      hijo.unref();
    }
  });
  servidor.listen(puerto, '127.0.0.1');
}
