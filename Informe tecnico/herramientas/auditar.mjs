// Auditoría sintética reproducible. Nunca contacta Alpaca ni utiliza claves reales.
import assert from 'node:assert/strict';
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const proyecto = resolve(process.env.PAPER_PROJECT ?? resolve(raiz, 'Entregable 2'));
const salida = resolve(process.env.PAPER_REPORT ?? resolve(raiz, 'Informe tecnico/evidencias/actual.json'));
const { chromium } = await import(process.env.PAPER_PLAYWRIGHT ?? 'playwright');
const axeRuta = process.env.PAPER_AXE ?? fileURLToPath(import.meta.resolve('axe-core/axe.min.js'));
const { crearServidor } = await import(pathToFileURL(resolve(proyecto, 'server.mjs')));
const { crearSesionPaper } = await import(pathToFileURL(resolve(proyecto, 'server/alpaca.js')));
const { snapshotsDemo, barrasDemo } = await import(pathToFileURL(resolve(proyecto, 'src/demo.js')));
let solicitudesHistorial = 0;
const solicitar = async url => {
  const u = new URL(url);
  if (u.pathname === '/v2/account') return Response.json({status:'ACTIVE',currency:'USD',trading_blocked:false});
  if (u.pathname.endsWith('/snapshots')) return Response.json(snapshotsDemo(['AAPL','MSFT','NVDA','SPY']));
  if (u.pathname.endsWith('/bars')) {
    solicitudesHistorial++;
    await new Promise(r => setTimeout(r,80)); // Mismo costo de red en ambas versiones.
    return Response.json(barrasDemo(u.pathname.split('/').at(-2)));
  }
  throw new Error('La auditoría no permite órdenes ni otras rutas: '+u.pathname);
};
const sesion = crearSesionPaper({solicitar});
await sesion.conectar('paper-key-test','paper-secret-test');
const server = crearServidor({sesion});
await new Promise(r => server.listen(0,'127.0.0.1',r));
const browser = await chromium.launch({channel:'chrome',headless:true});
const url = `http://127.0.0.1:${server.address().port}`;
const resumen = {fecha:'2026-12-05',escenario:'Chrome, 1440x1100, 4 símbolos, red de historial controlada de 80 ms, sin throttling CPU',chrome:browser.version(),node:process.version,muestras:[],consola:[]};
try {
  for(let i=0;i<7;i++) {
    const pagina=await browser.newPage({viewport:{width:1440,height:1100}});
    pagina.on('pageerror',e=>resumen.consola.push(e.message));
    await pagina.goto(url);await pagina.locator('#history-chart svg').waitFor();
    solicitudesHistorial=0;
    await pagina.evaluate(()=>{
      window.filasEliminadas=0;
      window.observador=new MutationObserver(ms=>{for(const m of ms)window.filasEliminadas+=m.removedNodes.length;});
      window.observador.observe(document.querySelector('#quotes-body'),{childList:true});
    });
    const inicio=performance.now();
    for(const simbolo of ['MSFT','AAPL','MSFT','AAPL','MSFT']) {
      await pagina.locator(`[data-symbol="${simbolo}"]`).click();
      await pagina.waitForFunction(s=>document.querySelector('#selected-symbol').textContent===s && document.querySelector('#history-chart svg') && document.querySelector('#history-status').textContent!=='Consultando historial…',simbolo);
    }
    resumen.muestras.push({ms:Math.round((performance.now()-inicio)*100)/100,solicitudes:solicitudesHistorial,filasEliminadas:await pagina.evaluate(()=>window.filasEliminadas)});
    if(i===0) {
      const source=await readFile(axeRuta,'utf8');await pagina.evaluate(source);
      const axe=await pagina.evaluate(async()=>{
        const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
        return {version:r.testEngine.version,violations:r.violations,incomplete:r.incomplete,passes:r.passes.length};
      });resumen.axe=axe;
      await pagina.locator('#connection-button').click();
      resumen.dialogo=await pagina.locator('#connect-dialog').isVisible();await pagina.keyboard.press('Escape');
      resumen.focoDevuelto=await pagina.locator('#connection-button').evaluate(n=>n===document.activeElement);
      await pagina.locator('#search').fill('ZZZ');
      resumen.filtros={vacioVisible:await pagina.locator('#quotes-empty').isVisible(),contadorLive:await pagina.locator('#visible-count').getAttribute('role')};
      await pagina.locator('#search').fill('');
      await pagina.locator('#symbols').fill('AAPL/INVALIDO');await pagina.locator('#symbols-form').evaluate(f=>f.requestSubmit());
      resumen.errorCampo={invalid:await pagina.locator('#symbols').getAttribute('aria-invalid'),descripcion:await pagina.locator('#symbols').getAttribute('aria-describedby'),mensaje:await pagina.locator('#quotes-status').textContent()};
      await pagina.locator('#symbols').fill('AAPL, MSFT, NVDA, SPY');await pagina.locator('#load-quotes').click();await pagina.locator('#history-chart svg').waitFor();
      await pagina.screenshot({path:salida.replace('.json','-escritorio.png'),fullPage:true});
      resumen.anchos=[];
      for(const ancho of [320,390,768,1024,1440]) {
        await pagina.setViewportSize({width:ancho,height:1000});
        resumen.anchos.push({ancho,sinDesborde:await pagina.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)});
      }
      await pagina.setViewportSize({width:390,height:844});
      await pagina.screenshot({path:salida.replace('.json','-movil.png'),fullPage:true});
      await pagina.setViewportSize({width:1280,height:1000});
      await pagina.evaluate(()=>document.documentElement.style.fontSize='200%');
      resumen.zoom200=await pagina.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
      await pagina.evaluate(()=>document.documentElement.style.fontSize='');
    }
    await pagina.close();
  }
  const ms=resumen.muestras.map(m=>m.ms).sort((a,b)=>a-b);
  resumen.medianaMs=ms[3];resumen.minMs=ms[0];resumen.maxMs=ms.at(-1);
  assert.equal(resumen.consola.length,0);
  if(process.env.PAPER_STRICT==='1') {
    assert.ok(resumen.muestras.every(m=>m.solicitudes<=1),'La repetición de selección debe reutilizar el historial');
    assert.ok(resumen.muestras.every(m=>m.filasEliminadas===0),'La selección debe conservar las filas existentes');
    assert.equal(resumen.axe.violations.length,0,'No debe haber infracciones axe WCAG A/AA');
    assert.equal(resumen.filtros.contadorLive,'status','Los filtros deben anunciar el recuento');
    assert.equal(resumen.errorCampo.invalid,'true','El error debe asociarse al campo');
    assert.match(resumen.errorCampo.descripcion,/quotes-status/);
    assert.ok(resumen.focoDevuelto && resumen.zoom200 && resumen.anchos.every(a=>a.sinDesborde));
  }
  await mkdir(dirname(salida),{recursive:true});await writeFile(salida,JSON.stringify(resumen,null,2));
  console.log(JSON.stringify({...resumen,axe:{version:resumen.axe.version,violations:resumen.axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})),passes:resumen.axe.passes}}));
} finally {await browser.close();await new Promise(r=>server.close(r));}
