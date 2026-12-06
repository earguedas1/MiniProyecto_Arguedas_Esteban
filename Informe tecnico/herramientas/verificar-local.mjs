import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {crearServidor} from '../../Entregable 2/server.mjs';
import {crearSesionPaper} from '../../Entregable 2/server/alpaca.js';
import {snapshotsDemo,barrasDemo} from '../../Entregable 2/src/demo.js';
const {chromium}=await import(process.env.PAPER_PLAYWRIGHT ?? 'playwright');
let compras=0,perder=false,guardada,demorarCotizacion=false;
const fake=async(url,op)=>{
 const u=new URL(url);
 if(u.pathname==='/v2/account')return Response.json({status:'ACTIVE',currency:'USD',trading_blocked:false});
 if(u.pathname.startsWith('/v2/assets/'))return Response.json({symbol:u.pathname.split('/').at(-1),class:'us_equity',status:'active',tradable:true});
 if(u.pathname.endsWith('/snapshots')){if(demorarCotizacion)await new Promise(r=>setTimeout(r,300));return Response.json(snapshotsDemo(['AAPL','MSFT','NVDA','SPY']));}
 if(u.pathname.endsWith('/bars'))return Response.json(barrasDemo('AAPL'));
 if(u.pathname==='/v2/orders'&&op.method==='POST'){compras++;guardada={...JSON.parse(op.body),id:'fake-order',status:'accepted',filled_qty:'0',filled_avg_price:null};if(perder)throw Error('corte');return Response.json(guardada);}
 if(u.pathname==='/v2/orders:by_client_order_id')return Response.json(guardada);
 throw Error('Ruta inesperada');
};
const server=crearServidor({sesion:crearSesionPaper({solicitar:fake})});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({channel:'chrome',headless:true}),checks=[];
try{
 const page=await browser.newPage(),errores=[];page.on('pageerror',e=>errores.push(e.message));await page.goto(`http://127.0.0.1:${server.address().port}`);
 await page.locator('#connection-button').click();await page.locator('#api-key').fill('paper-key-test');await page.locator('#api-secret').fill('paper-secret-test');await page.locator('#connect-submit').click();await page.locator('#history-chart svg').waitFor();
 assert.equal(await page.locator('#api-secret').inputValue(),'');checks.push('Conexión ficticia y borrado de campos');
 await page.locator('#quantity').fill('1.5');await page.locator('#review-order').click();assert.equal(await page.locator('#quantity').getAttribute('aria-invalid'),'true');checks.push('Cantidad inválida asociada al campo');
 await page.locator('#quantity').fill('2');await page.locator('#review-order').click();await page.locator('#review-dialog').waitFor({state:'visible'});assert.equal(compras,0);await page.locator('#cancel-order').click();checks.push('Cancelar no envía órdenes');
 await page.locator('#review-order').click();await page.locator('#review-dialog').waitFor({state:'visible'});await page.locator('#confirm-order').evaluate(b=>{b.click();b.click();});await page.locator('#order-result').waitFor({state:'visible'});assert.equal(compras,1);assert.match(await page.locator('#order-result').innerText(),/pendiente de ejecución/);checks.push('Doble clic produce un solo POST y distingue aceptación');
 perder=true;await page.locator('#review-order').click();await page.locator('#review-dialog').waitFor({state:'visible'});await page.locator('#confirm-order').click();await page.waitForFunction(()=>!document.querySelector('#review-dialog').open);assert.ok(await page.locator('#review-order').isDisabled());assert.equal(compras,2);checks.push('Respuesta perdida bloquea nuevos envíos');
 await page.reload();await page.waitForFunction(()=>document.querySelector('#pending-notice').hidden);await page.locator('#history-chart svg').waitFor();assert.equal(compras,2);checks.push('Recarga concilia sin repetir la compra');
 demorarCotizacion=true;await page.locator('#load-quotes').click();await page.waitForFunction(()=>document.querySelector('#quotes-panel').getAttribute('aria-busy')==='true');await page.locator('#disconnect-button').click();await page.waitForFunction(()=>document.querySelector('#connection-title').textContent==='Conectá tu cuenta Paper');assert.equal(await page.locator('#quotes-panel').getAttribute('aria-busy'),null);checks.push('Desconexión durante consulta limpia estado ocupado');
 assert.deepEqual(errores,[]);const r={proveedor:'ficticio, sin conexión a Alpaca',checks,total:checks.length,comprasFicticias:compras,errores};
 await writeFile(resolve(dirname(fileURLToPath(import.meta.url)),'../evidencias/flujos-locales.json'),JSON.stringify(r,null,2));console.log(JSON.stringify(r));
}finally{await browser.close();await new Promise(r=>server.close(r));}
