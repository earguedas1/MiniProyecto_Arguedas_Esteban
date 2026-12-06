import {writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const raiz=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const {crearServidor}=await import(pathToFileURL(resolve(raiz,'Entregable 2/server.mjs')));
const {default:pa11y}=await import(process.env.PAPER_PA11Y ?? 'pa11y');
const servidor=crearServidor();await new Promise(r=>servidor.listen(0,'127.0.0.1',r));
try{
 const reporte=await pa11y(`http://127.0.0.1:${servidor.address().port}`,{
  standard:'WCAG2AA',chromeLaunchConfig:{executablePath:process.env.PAPER_CHROME ?? (process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined),headless:true},
  actions:['click element #demo-button','wait for element #table-wrap to be visible'],wait:200
 });
 await writeFile(process.env.PAPER_REPORT ?? resolve(raiz,'Informe tecnico/evidencias/pa11y-actual.json'),JSON.stringify(reporte,null,2));
 console.log(JSON.stringify({issues:reporte.issues.map(i=>({code:i.code,message:i.message,selector:i.selector})),total:reporte.issues.length}));
}finally{await new Promise(r=>servidor.close(r));}
