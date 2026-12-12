import { Link } from 'react-router';
import { crearResumen, fechaLegible, moneda, textoResumen } from '../plan.js';
import { temperatura, probabilidad } from '../services/clima.js';
import Estado from '../components/Estado.jsx';
import FuenteClima from '../components/FuenteClima.jsx';
import PlanLateral from '../components/PlanLateral.jsx';

function descargar(resumen) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', textoResumen(resumen)], { type: 'text/plain;charset=utf-8' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `Elite-Planner-${resumen.dia.fecha}.txt`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Resumen({ plan, pronostico, actualizar, reiniciar }) {
  let resumen, pendiente;
  try { resumen = crearResumen(plan, pronostico.estado === 'listo' ? pronostico.datos : null); }
  catch (error) { pendiente = error.message; }
  return <>
    <div className="page-heading"><p className="eyebrow">PASO 03 / REVISÁ TU PLAN</p>
      <h1 tabIndex="-1">Tu próximo lavado, bien planeado.</h1>
      <p>Revisá el servicio y la fecha que elegiste. Podés descargar un resumen para tenerlo a mano.</p>
    </div>
    {!plan.lavado || !plan.fecha ? <Estado titulo="Todavía falta completar tu plan">
      <p>Elegí un lavado y una fecha para ver el resumen.</p><Link className="button" to={plan.lavado ? '/clima' : '/'}>{plan.lavado ? 'Elegir una fecha' : 'Elegir un lavado'}</Link>
    </Estado> : pronostico.estado === 'cargando' ? <Estado titulo="Consultando el pronóstico…"><p>Estamos comprobando los datos de la zona elegida.</p></Estado>
      : pronostico.estado === 'error' ? <Estado tipo="error" titulo="Falta consultar el clima" accion="Reintentar consulta" onAccion={actualizar}><p>{pronostico.mensaje}</p></Estado>
        : !resumen ? <Estado titulo="Revisá la fecha de tu plan"><p>{pendiente}</p><Link className="button" to="/clima">Volver a elegir fecha</Link></Estado>
          : <div className="workspace"><section className="summary-card" aria-label="Resumen de la planificación">
            <div className="summary-title"><div><p className="eyebrow">TU SERVICIO ELEGIDO</p><h2>{resumen.lavado.nombre}</h2></div><strong>{moneda(resumen.precio)}</strong></div>
            <dl className="summary-grid">
              <div><dt>Vehículo</dt><dd>{resumen.vehiculo.nombre}</dd></div>
              <div><dt>Zona del pronóstico</dt><dd>{resumen.zona.nombre}</dd></div>
              <div><dt>Fecha tentativa</dt><dd>{fechaLegible(resumen.dia.fecha)}</dd></div>
              <div><dt>Estado del plan</dt><dd>Pendiente de coordinar</dd></div>
            </dl>
            <div className="forecast-summary"><h3>Pronóstico para ese día</h3>
              <p>Máxima {temperatura(resumen.dia.maxima)} · Mínima {temperatura(resumen.dia.minima)}</p>
              <p>Probabilidad de lluvia: <strong>{probabilidad(resumen.dia.lluvia)}</strong></p>
            </div>
            <p className="tentative">Este resumen no confirma una reserva ni asegura disponibilidad. La fecha se coordina directamente con Elite Car Detailing.</p>
            <FuenteClima consultado={pronostico.datos.consultado} />
            <div className="page-actions"><Link className="text-link" to="/clima">← Cambiar fecha</Link><button className="button" onClick={() => descargar(resumen)}>Descargar resumen TXT</button></div>
            <div className="page-actions"><Link className="text-link" to="/">Cambiar lavado</Link><button className="button secondary" onClick={reiniciar}>Empezar otro plan</button></div>
          </section><PlanLateral plan={plan} /></div>}
  </>;
}
