import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export async function construirPublico(destino = join(raiz, 'dist')) {
  let html = await readFile(join(raiz, 'index.html'), 'utf8');
  html = html.replace(/\s*<meta name="paper-token"[^>]*>/, '').replace('src="src/main.js"', 'src="src/public-main.js"').replace(/<button id="connection-button"[^>]*>[\s\S]*?<\/button>/, '').replace(/<button id="disconnect-button"[^>]*>[\s\S]*?<\/button>/, '').replace(/    <div id="pending-notice"[\s\S]*?(?=    <noscript>)/, '').replace(/        <section class="panel order-panel"[\s\S]*?<\/section>/, '').replace(/  <dialog[\s\S]*?<\/dialog>/g, '').replace('<a href="#orden">Comprar</a>', '<a href="#historial">Historial</a>').replace('class="panel detail-panel"', 'class="panel detail-panel" id="historial"').replace('aria-label="Detalle y orden de compra"', 'aria-label="Detalle e historial"').replace('Consultá, compará y practicá con tu cuenta Paper de Alpaca.', 'Explorá el panel con datos ficticios y compará los símbolos.').replace('Entregable 2 · Consumo de APIs', 'Informe técnico · Demostración pública').replace('Panel académico de consulta de acciones y ETF con Alpaca Paper Trading.', 'Demostración académica con datos ficticios, filtros e historial. Sin conexión ni compras.').replace('Paper Desk · Mercado y compras simuladas', 'Paper Desk · Demostración pública').replace('Conectá Alpaca Paper y cargá los símbolos.<br>También podés explorar la demostración.', 'Cargá los ejemplos ficticios para explorar la demostración.').replace('Paper Desk usa Alpaca Paper Trading. Las órdenes se simulan y no usan dinero real. El feed IEX no representa todas las operaciones del mercado estadounidense.', 'Esta publicación usa datos ficticios de ejemplo. La edición local del repositorio conserva la conexión a Alpaca Paper; aquí no se ingresan claves ni se envían órdenes.').replace('JavaScript puro · Datos de Alpaca', 'JavaScript puro · Datos ficticios').replace('</head>', '<meta http-equiv="Content-Security-Policy" content="default-src &#39;self&#39;; script-src &#39;self&#39;; style-src &#39;self&#39;; img-src &#39;self&#39; data:; connect-src &#39;none&#39;; object-src &#39;none&#39;; base-uri &#39;none&#39;; form-action &#39;none&#39;">\n</head>');
  if (/__SESSION_TOKEN__|connect-dialog|api-secret|review-dialog|order-form/.test(html)) throw Error('El HTML público conserva controles privados.');
  const archivos = ['assets/css/style.css', 'assets/img/mark.svg', ...['public-main', 'mercado', 'historial', 'demo', 'ui', 'utils'].map(n => `src/${n}.js`)];
  await mkdir(destino, {
    recursive: true
  });
  await writeFile(join(destino, 'index.html'), html);
  for (const archivo of archivos) {
    await mkdir(dirname(join(destino, archivo)), {
      recursive: true
    });
    await copyFile(join(raiz, archivo), join(destino, archivo));
  }
  return {
    destino,
    archivos: ['index.html', ...archivos]
  };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const r = await construirPublico();
  console.log(`Demo pública: ${r.archivos.length} archivos en ${r.destino}`);
}
