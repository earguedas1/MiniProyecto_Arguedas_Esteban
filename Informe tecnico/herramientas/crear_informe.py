from pathlib import Path
import json, os, re
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT

ROOT=Path(__file__).resolve().parents[1]
E=ROOT/'evidencias'
a=json.loads((E/'antes.json').read_text());d=json.loads((E/'despues.json').read_text())
repo='https://github.com/earguedas1/MiniProyecto_Arguedas_Esteban'
branch='b6d11523355a39fcf9aa26223348aac53405bee7'
base='a37becd7caaa9d5356fb38ae0a110cf356ab271b'
publica='https://paper-desk-arguedas-informe.cottonmockingbird32.chatgpt.site'
compare=f'{repo}/compare/{base}...{branch}'
filelink=lambda p:f'{repo}/blob/{branch}/Informe%20tecnico/{p}'
fmt=lambda n:f'{n:.2f}'.replace('.',',')
doc=Document();sec=doc.sections[0]
sec.page_width=Inches(8.5);sec.page_height=Inches(11)
sec.top_margin=sec.bottom_margin=sec.left_margin=sec.right_margin=Inches(1)
sec.header_distance=sec.footer_distance=Inches(.45)
for name in ['Normal','Title','Subtitle','Heading 1','Heading 2','Heading 3','Caption','Header','Footer']:
 st=doc.styles[name];st.font.name='Times New Roman';st.font.color.rgb=RGBColor(0,0,0)
 st._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'),'Times New Roman')
 for x in ['asciiTheme','hAnsiTheme','eastAsiaTheme','cstheme']:
  st._element.rPr.rFonts.attrib.pop(qn('w:'+x),None)
 st.paragraph_format.line_spacing=1.1
normal=doc.styles['Normal'];normal.font.size=Pt(12);normal.paragraph_format.space_after=Pt(5)
for n,size in [('Title',19),('Heading 1',15),('Heading 2',13),('Heading 3',12)]:
 st=doc.styles[n];st.font.size=Pt(size);st.font.bold=True;st.paragraph_format.keep_with_next=True;st.paragraph_format.space_before=Pt(12);st.paragraph_format.space_after=Pt(6)
for b in doc.styles['Title'].element.xpath('./w:pPr/w:pBdr/w:bottom'):b.set(qn('w:val'),'nil')
doc.styles['Caption'].font.size=Pt(10);doc.styles['Caption'].font.italic=True
for n in ['Header','Footer']:doc.styles[n].font.size=Pt(10)
sec.different_first_page_header_footer=True
sec.header.paragraphs[0].text='Paper Desk: optimización, pruebas y refactorización'
f=sec.footer.paragraphs[0];f.alignment=WD_ALIGN_PARAGRAPH.LEFT;f.add_run('Esteban Arguedas Barquero')
tab=OxmlElement('w:ptab')
for k,v in [('alignment','right'),('relativeTo','margin'),('leader','none')]:tab.set(qn('w:'+k),v)
f.add_run()._r.append(tab);fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');f._p.append(fld)

def p(text='',bold_start=None):
 pp=doc.add_paragraph()
 if bold_start and text.startswith(bold_start):pp.add_run(bold_start).bold=True;pp.add_run(text[len(bold_start):])
 else:pp.add_run(text)
 return pp

NEXT_PAGE=False
def h(text,level=1):
 global NEXT_PAGE
 pp=doc.add_heading(text,level)
 if NEXT_PAGE:pp.paragraph_format.page_break_before=True;NEXT_PAGE=False
 return pp
def page():
 global NEXT_PAGE
 NEXT_PAGE=True
def link(label,url,paragraph=None):
 pp=paragraph if paragraph is not None else doc.add_paragraph()
 rid=pp.part.relate_to(url,RT.HYPERLINK,is_external=True)
 el=OxmlElement('w:hyperlink');el.set(qn('r:id'),rid);r=OxmlElement('w:r');pr=OxmlElement('w:rPr')
 col=OxmlElement('w:color');col.set(qn('w:val'),'0000AA');pr.append(col)
 u=OxmlElement('w:u');u.set(qn('w:val'),'single');pr.append(u);r.append(pr)
 t=OxmlElement('w:t');t.text=label;r.append(t);el.append(r);pp._p.append(el);return pp

def table(headers,rows,widths):
 t=doc.add_table(rows=1,cols=len(headers));t.autofit=False
 for col,w in zip(t.columns,widths):col.width=Inches(w)
 for c,txt,w in zip(t.rows[0].cells,headers,widths):c.width=Inches(w);c.text=txt
 for row in rows:
  for c,txt,w in zip(t.add_row().cells,row,widths):c.width=Inches(w);c.text=str(txt)
 numeric_cols={j for j in range(len(headers)) if rows and all(re.fullmatch(r'[0-9.,%–-]+',str(row[j])) for row in rows)}
 for ri,row in enumerate(t.rows):
  trpr=row._tr.get_or_add_trPr();no=OxmlElement('w:cantSplit');trpr.append(no)
  if ri==0:repeat=OxmlElement('w:tblHeader');trpr.append(repeat)
  for ci,c in enumerate(row.cells):
   tcpr=c._tc.get_or_add_tcPr();b=OxmlElement('w:tcBorders')
   for edge in ['top','left','bottom','right']:
    el=OxmlElement('w:'+edge);el.set(qn('w:val'),'single');el.set(qn('w:sz'),'4');el.set(qn('w:color'),'D9D9D9');b.append(el)
   tcpr.append(b)
   if ri==0:
    shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E9EDF0');tcpr.append(shade)
   margins=OxmlElement('w:tcMar')
   for side in ['top','bottom','left','right']:
    m=OxmlElement('w:'+side);m.set(qn('w:w'),'70');m.set(qn('w:type'),'dxa');margins.append(m)
   tcpr.append(margins)
   for pp in c.paragraphs:
    pp.paragraph_format.space_after=Pt(3);pp.paragraph_format.line_spacing=1.0
    if ci in numeric_cols:pp.alignment=WD_ALIGN_PARAGRAPH.RIGHT
    for r in pp.runs:r.font.name='Times New Roman';r.font.size=Pt(11);r.bold=ri==0
 return t

def finding(title,problem,evidence,impact,proposal):
 h(title,2)
 pp=doc.add_paragraph()
 for label,text in [('Problema: ',problem),('Evidencia: ',evidence),('Impacto: ',impact),('Propuesta: ',proposal)]:
  pp.add_run(label).bold=True;pp.add_run(text+' ')
 pp.paragraph_format.space_after=Pt(5)

# Portada institucional
for text,size,bold in [('Universidad Fidélitas',18,True),('Curso: JavaScript avanzado',14,False),('Semana 2',14,False)]:
 pp=p(text);pp.alignment=WD_ALIGN_PARAGRAPH.CENTER
 for r in pp.runs:r.font.size=Pt(size);r.bold=bold
pp=p('Informe técnico de optimización,\npruebas y refactorización');pp.alignment=WD_ALIGN_PARAGRAPH.CENTER;pp.paragraph_format.space_before=Pt(65)
for r in pp.runs:r.bold=True;r.font.size=Pt(19)
pp=p('Aplicación analizada: Paper Desk');pp.alignment=WD_ALIGN_PARAGRAPH.CENTER;pp.paragraph_format.space_after=Pt(60)
for text in ['Estudiante: Esteban Arguedas Barquero','Trabajo individual','Fecha de entrega: domingo 6 de diciembre de 2026']:
 pp=p(text);pp.alignment=WD_ALIGN_PARAGRAPH.CENTER
pp=p('Diagnóstico y verificaciones realizados el 5 de diciembre de 2026.');pp.alignment=WD_ALIGN_PARAGRAPH.CENTER;pp.paragraph_format.space_before=Pt(35)
page()

h('1. Aplicación y alcance del análisis')
p('Paper Desk es un frontend para consultar acciones y ETF, filtrar y ordenar una lista de seguimiento y visualizar cierres históricos. Su edición local utiliza Alpaca Paper para consultas reales y compras simuladas con revisión manual. Se analizó la versión existente del Entregable 2 y se conservaron sus funciones, aplicando mejoras de rendimiento, accesibilidad y separación de responsabilidades.')
p('El stack es HTML5, CSS3 y módulos JavaScript ES6+, con fetch y async/await; el puente local utiliza módulos nativos de Node.js. No se migró a React ni Flutter. Para publicación se generó una edición estática del mismo panel con datos ficticios, sin credenciales ni operaciones. La demostración permite verificar pantalla principal, filtros, selección e historial.')
h('Enlaces de entrega',2)
link('Repositorio GitHub: '+repo,repo)
link('Despliegue público: '+publica,publica)
link('Estado antes: commit a37becd7',f'{repo}/commit/{base}')
link('Comparación verificable del código antes/después',compare)
h('2. Método y condiciones de medición')
p('Se ejecutaron primero las pruebas existentes y una auditoría de Chrome con proveedor ficticio. El mismo script, datos y condiciones se utilizaron antes y después; no se contactó Alpaca ni se enviaron órdenes a una cuenta durante estas pruebas.')
table(['Condición','Configuración'],[
 ['Entorno','macOS; Node 24.22.3; Playwright 1.62.1; Google Chrome 158.0.8127.108'],
 ['Escenario','Ventana 1440 × 1100; cuatro símbolos; historial con latencia fija de 80 ms; sin limitar CPU.'],
 ['Recorrido','Después de cargar AAPL: MSFT, AAPL, MSFT, AAPL, MSFT. Siete páginas nuevas.'],
 ['Medidas','Duración del recorrido, solicitudes adicionales y filas eliminadas mediante MutationObserver.'],
 ['Accesibilidad','axe-core 4.11.0 y pa11y 9.1.0; comprobaciones de teclado, foco, escala y adaptación.']],[1.25,5.25])
p('La carga inicial de AAPL queda fuera del conteo de solicitudes del recorrido. Las cifras son sintéticas y locales; no equivalen a INP, Core Web Vitals de campo ni velocidad real del mercado.')
page()

h('3. Diagnóstico inicial y prioridades')
finding('D1. Consultas históricas repetidas','Cada selección vuelve a consultar un historial ya solicitado.','Las siete muestras iniciales registran cinco solicitudes adicionales para el mismo recorrido.','Mayor espera y consumo innecesario de solicitudes.','Compartir consultas en curso y reutilizar cierres por un período breve, con invalidación al cambiar conexión.')
finding('D2. Reconstrucción de filas','La selección ejecuta de nuevo el renderizado completo de la tabla.','MutationObserver registra 20 filas eliminadas en cinco selecciones de cuatro filas.','Trabajo DOM evitable y necesidad de recuperar manualmente el foco.','Actualizar únicamente clase, texto y aria-pressed de los botones existentes.')
finding('D3. Contraste insuficiente','Los indicadores positivos usan un verde demasiado claro para su fondo.','Axe identifica una regla seria en dos nodos, con relación 4,45:1; pa11y informa dos errores.','Lectura menos clara para personas con baja visión.','Oscurecer el color de acento y verificar nuevamente contra el mínimo de 4,5:1.')
pp=p('Referencia del criterio de contraste: ');link('W3C, WCAG 2.2, 1.4.3', 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html',pp)
finding('D4. Estados sin asociación suficiente','El recuento filtrado carece de región de estado y el error de símbolos no marca el campo inválido.','El recuento devuelve role=null; el campo devuelve aria-invalid=null y solo describe la ayuda.','Los cambios y el motivo de una entrada inválida pueden ser más difíciles de identificar.','Añadir role=status, aria-invalid y asociación con el mensaje; comprobar foco con teclado.')
finding('D5. Acoplamiento del panel','La coordinación de mercado se encuentra junto con conexión y compras; no existe un artefacto público independiente.','La entrada main.js contiene ambos flujos y depende de un servidor local.','Reutilizar el panel para una demo pública exigiría duplicar lógica o incluir controles innecesarios.','Extraer mercado.js y construir una salida pública con lista permitida de archivos.')
page()

h('4. Priorización y mejoras aplicadas')
table(['N.º','Objetivo','Justificación'],[
 ['1','Contraste y estados accesibles','Corregir una barrera de lectura confirmada y comunicar correctamente errores.'],
 ['2','Consultas y DOM','Reducir esperas y trabajo redundante con medición previa.'],
 ['3','Separación del panel','Compartir las mismas funciones entre edición local y pública.'],
 ['4','Pruebas y despliegue','Demostrar resultados y entregar una versión pública verificable.']],[.5,2.0,4.0])
h('4.1 Historial acotado y selección de filas',2)
p('Qué cambió: se agregó crearConsultaHistorial en historial.js. La clave incluye símbolo y período, comparte promesas en curso y conserva resultados válidos hasta 30 segundos, con máximo de 16 entradas. Los errores y los datos sin cierres válidos no quedan guardados. Cambiar conexión, desconectar o restablecer el panel invalida la caché.')
p('Por qué: los cierres históricos pueden reutilizarse brevemente, mientras que las cotizaciones actuales, permisos y órdenes requieren consultas independientes. Las respuestas tardías se descartan con las versiones de consulta existentes. seleccionarEnTabla modifica nodos existentes en lugar de reemplazar filas.')
p('Evidencia y resultado: cinco solicitudes pasan a una y 20 filas eliminadas pasan a cero en cada una de las siete muestras. El tiempo final se compara en la sección siguiente.')
h('4.2 Contraste, errores y estados',2)
p('Qué cambió: el acento pasó de #087e67 a #066b57. Sobre el fondo #e7f5ec, el contraste calculado pasó aproximadamente de 4,45:1 a 5,75:1. Se añadieron región de estado para el recuento, aria-invalid y aria-describedby para errores, y foco explícito en el campo rechazado. La tabla histórica tiene una región desplazable identificada.')
p('Por qué y resultado: los errores quedan asociados al control y el recuento puede anunciarse sin mover el foco. Axe y pa11y quedan sin infracciones en sus escenarios auditados. Desconectar durante una consulta también limpia aria-busy para no dejar la región ocupada.')
pp=p('Referencia de semántica: ');link('MDN, aria-invalid','https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-invalid',pp)
h('4.3 Panel compartido y publicación',2)
p('Qué cambió: mercado.js concentra consulta, filtros, selección, historial y estados; main.js coordina conexión y órdenes locales. public-main.js inicializa el mismo panel en modo demostración. El build público permite nueve archivos estáticos y excluye api.js, ordenes.js, servidor, formulario de claves y token. Se conserva el proyecto anterior de detallado.')
page()

h('5. Comparación de resultados')
table(['Métrica','Antes','Después final'],[
 ['Mediana de cinco selecciones (ms)',fmt(a['medianaMs']),fmt(d['medianaMs'])],
 ['Rango de siete muestras (ms)',f"{fmt(a['minMs'])}–{fmt(a['maxMs'])}",f"{fmt(d['minMs'])}–{fmt(d['maxMs'])}"],
 ['Solicitudes adicionales de historial','5','1'],
 ['Filas eliminadas al seleccionar','20','0'],
 ['Nodos con contraste insuficiente, axe','2','0'],
 ['Errores pa11y WCAG2AA','2','0'],
 ['Pruebas nativas aprobadas','26','31']],[3.5,1.5,1.5])
p(f"La reducción de la mediana fue de {fmt((1-d['medianaMs']/a['medianaMs'])*100)}%. Los rangos observados no se superponen. Las solicitudes se redujeron 80% y se evitó la eliminación de filas durante la selección. Estos resultados justifican conservar la optimización en el escenario ensayado.")
h('Muestras originales del recorrido',2)
table(['Muestra','Antes (ms)','Después (ms)'],[[str(i+1),fmt(x['ms']),fmt(y['ms'])] for i,(x,y) in enumerate(zip(a['muestras'],d['muestras']))],[1.0,2.75,2.75])
p('El paso intermedio de optimización, anterior a la extracción del panel, registró 264,96 ms de mediana. El resultado final utilizado aquí es 281,17 ms; no se seleccionó la cifra más favorable. Los contadores deterministas separan el ahorro de consultas del trabajo DOM, pero el tiempo total refleja ambos cambios y la automatización del navegador.')
link('Datos antes: evidencias/antes.json',filelink('evidencias/antes.json'))
link('Datos finales: evidencias/despues.json',filelink('evidencias/despues.json'))
p('No se incorporó una librería de gráficos ni un sistema general de caché: el problema medido se resolvió con un módulo específico y acotado. No se realizaron optimizaciones adicionales sin evidencia de necesidad.')
page()

h('6. Pruebas automatizadas')
p('Se mantuvieron las 26 pruebas nativas existentes y se agregaron cinco: cuatro sobre reutilización, concurrencia, caducidad/límite, invalidación y errores del historial; una verifica que el build público excluya controles privados y rutas de órdenes. Resultado final: 31 aprobadas, cero fallos y cero omitidas.')
table(['Herramienta','Validación y resultado'],[
 ['Node test runner','31 casos: transformación, filtros, límites, HTTP, permisos, idempotencia, conciliación y nuevas regresiones.'],
 ['Playwright y Chrome','14 comprobaciones públicas en producción y siete comprobaciones locales con proveedor ficticio.'],
 ['Axe y pa11y','Axe: cero infracciones A/AA en el escenario final. Pa11y: cero errores WCAG2AA en demostración.']],[1.8,4.7])
h('Casos de navegador y seguridad',2)
p('Se verificaron búsquedas, estado vacío, movimiento, orden por precio, selección con teclado y foco conservado; también error asociado al campo, restablecimiento y adaptación a 320, 390, 768, 1024 y 1440 px. La escala de texto al 200% no produjo desborde; se ejercitaron movimiento reducido y colores forzados.')
p('En local se verificaron borrado de claves ficticias, cancelación, un POST ante doble clic y conciliación sin reenvío tras una respuesta perdida. No se enviaron órdenes a Alpaca. La evidencia conserva el fallo de regresión anterior a la corrección de accesibilidad.')
h('Cobertura y límites',2)
table(['Ámbito medido por Node','Líneas','Ramas','Funciones'],[
 ['Módulos cargados en la suite','89,59%','84,09%','83,33%'],
 ['Módulo historial.js','100%','100%','100%']],[2.9,1.2,1.2,1.2])
p('Esta cobertura corresponde únicamente a los módulos cargados por Node; no representa todos los módulos frontend ni cobertura del DOM. Los recorridos Chrome se registraron por separado. No se realizó una sesión manual con VoiceOver/NVDA ni una ejecución nativa en Windows; una auditoría automática limpia no certifica conformidad WCAG completa.')
h('Comandos principales',2)
for text in ['En Entregable 2: node --test --experimental-test-coverage','Build público: node scripts/build-public.mjs','En Informe tecnico: npm ci; npm run audit; npm run audit:pa11y']:
 pp=p(text);pp.paragraph_format.space_after=Pt(3)
link('Salida completa de pruebas y cobertura',filelink('evidencias/pruebas-despues.txt'))
page()

h('7. Despliegue público y verificación')
p('Plataforma: ChatGPT Sites, salida estática servida por HTTPS y acceso público. El despliegue final informó estado succeeded. Se abrió la URL en una sesión nueva y sin iniciar sesión, se obtuvo HTTP 200 y se completaron las 14 comprobaciones del frontend, sin errores JavaScript ni solicitudes a Alpaca o rutas de compra.')
link(publica,publica)
table(['Elemento','Evidencia'],[
 ['Versión publicada','appgver_4808b4a183ec8191a5a85a9e27a1c264'],
 ['Commit del artefacto público','905a71ef9535dc3ad688eb5651369351a37c1a48'],
 ['Contenido','Nueve archivos estáticos; ejemplos ficticios, filtros, orden y gráfico histórico.'],
 ['Separación','Sin claves, servidor Node, formularios de compra ni API de conexión. La edición local conserva Alpaca Paper.'],
 ['Verificación','publico-produccion.json, captura de escritorio y captura móvil en evidencias/.']],[1.35,5.15])
h('Proceso reproducible y reversión',2)
p('Se ejecutó build-public.mjs, se revisó su lista permitida y se probó la salida estática antes de publicar. El artefacto se sincronizó con el repositorio fuente de Sites y se guardó como una versión desplegable. El manifiesto de hosting declara únicamente la carpeta estática. El README incluye la URL y el alcance público.')
p('Si la verificación posterior falla, puede volver a desplegarse la versión guardada anterior appgver_9651783d2fcc8191b1b0bc33984d732f. La edición pública no tiene base de datos ni estado de cuentas que migrar. Los identificadores de publicación y la alternativa de reconstrucción figuran en despliegue.json.')
link('Registro de publicación',filelink('evidencias/despliegue.json'))
link('Resultado de los 14 controles en producción',filelink('evidencias/publico-produccion.json'))
h('Alcance comprobado',2)
p('El despliegue acredita la ejecución pública del panel de demostración y sus interacciones. No acredita una conexión pública a Alpaca ni la ejecución de compras. La consulta real de Alpaca se verificó previamente en el Entregable 2; no se utilizó esa sesión ni se publicaron sus credenciales para este informe.')
page()

h('Evidencia visual del despliegue')
p('Captura de la URL pública, tomada durante la verificación automatizada. El aviso de datos ficticios distingue esta edición de la conexión local a Alpaca.')
doc.add_picture(str(E/'publico-produccion-escritorio.png'),width=Inches(6.15))
cap=doc.add_paragraph('Interfaz desplegada: lista, filtros, detalle e historial. Captura completa disponible en el repositorio.',style='Caption')
page()

h('8. Conclusiones técnicas')
p('La medición reveló trabajo redundante en historial y selección. Una caché específica y la actualización de nodos existentes redujeron la mediana del recorrido en 57,7%, conservando las funciones ensayadas. Los contadores de solicitudes y mutaciones respaldan el resultado independientemente del tiempo total.')
p('Oscurecer el verde corrigió el contraste confirmado por dos herramientas; asociar errores y convertir el recuento en región de estado mejoró la semántica. Se comprobaron foco y tamaños de pantalla en Chrome. Estas verificaciones no sustituyen una evaluación con lectores de pantalla.')
p('Separar mercado.js permitió publicar el panel sin duplicar sus flujos principales. El build explícito permite revisar qué archivos se sirven. Las pruebas nuevas cubren riesgos de la reutilización de datos y la publicación, conservando las protecciones Paper.')
h('Aprendizajes y mejoras futuras',2)
p('Usar precios reales cambiantes o comparar una caché caliente con una carga inicial habría confundido la atribución. Las mediciones requieren un escenario repetible. Asimismo, la cobertura de Node no describe por sí sola la interfaz: debe complementarse con recorridos del navegador.')
p('Como seguimiento se propone una evaluación manual con VoiceOver y NVDA, pruebas en Windows y otros navegadores, y mediciones de usuarios reales si la aplicación recibe tráfico. Una edición pública con cuentas Paper requeriría un diseño multiusuario y autenticación independiente; no forma parte de esta demostración.')
h('Trazabilidad y material entregado',2)
link('Comparación completa del cambio',compare)
link('Herramientas y reproducción',filelink('README.md'))
link('Flujos locales con proveedor ficticio',filelink('evidencias/flujos-locales.json'))
p('El repositorio incluye diagnóstico original, muestras JSON, salidas de pruebas, evidencia de regresión previa, capturas, scripts de auditoría y build. Los commits separan diagnóstico, optimización, accesibilidad, refactorización, publicación y documentación. El informe Word acompaña el código y sus evidencias en el paquete de entrega.')
h('Referencias técnicas',2)
link('Node.js: test runner y recolección de cobertura','https://nodejs.org/api/test.html')
link('Playwright: auditorías de accesibilidad con axe','https://playwright.dev/docs/accessibility-testing')
link('MDN: regiones de estado y aria-live','https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live')


# Propiedades y guardado
props=doc.core_properties;props.title='Paper Desk: informe técnico de optimización, pruebas y refactorización';props.author='Esteban Arguedas Barquero';props.subject='JavaScript avanzado, Semana 2';props.keywords='Paper Desk, optimización, accesibilidad, pruebas, refactorización';props.comments=''
out=Path(os.environ.get('PAPER_DOCX',ROOT/'S2_InformeTecnico_Opt_Pruebas_Refactor_ArguedasBarqueroEsteban.docx'))
out.parent.mkdir(parents=True,exist_ok=True);doc.save(out)
print(str(out))
