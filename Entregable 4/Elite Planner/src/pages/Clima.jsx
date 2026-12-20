import { useState } from 'react';
import { Link } from 'react-router';
import { zonas } from '../data/zonas.js';
import { fechaLegible, fechaCostaRica } from '../plan.js';
import { descripcionClima, temperatura, probabilidad } from '../services/clima.js';
import Estado from '../components/Estado.jsx';
import IconoClima from '../components/IconoClima.jsx';
import FuenteClima from '../components/FuenteClima.jsx';
import PlanLateral from '../components/PlanLateral.jsx';

export default function Clima({ plan, cambiar, pronostico, actualizar }) {
  const [menosLluvia, setMenosLluvia] = useState(false);
  const disponibles = (pronostico.datos?.dias ?? []).filter(d => d.fecha >= fechaCostaRica());
  const dias = disponibles.filter(d => !menosLluvia || (d.lluvia !== null && d.lluvia < 50));
  return <>
    <div className="page-heading"><p className="eyebrow">PASO 02 / CONSULTÁ EL CLIMA</p>
      <h1 tabIndex="-1">Busquemos una fecha para tu lavado.</h1>
      <p>Compará el pronóstico de los próximos siete días y elegí una fecha tentativa.</p>
    </div>
    <div className="workspace"><section aria-label="Pronóstico por zona">
      <div className="weather-controls">
        <label className="select-field">Zona de consulta<select value={plan.zona} onChange={e => cambiar({ zona: e.target.value, fecha: null })}>
          {zonas.map(z => <option key={z.id} value={z.id}>{z.nombre}</option>)}
        </select></label>
        {pronostico.estado !== 'desconectado' && <button className="button secondary" onClick={actualizar} disabled={pronostico.estado === 'cargando'}>Actualizar pronóstico</button>}
      </div>
      <p className="help">Referencia del centro de cada ciudad, en horario de Costa Rica.</p>
      <div className="weather-filter"><label className="check-field"><input type="checkbox" checked={menosLluvia} onChange={e => setMenosLluvia(e.target.checked)} /> Solo días con menos de 50% de lluvia</label></div>
      <div aria-busy={pronostico.estado === 'cargando'}>
        {pronostico.estado === 'desconectado' && <Estado titulo="Conectá la API para ver el clima" accion="Conectar API" onAccion={actualizar}><p>Consultaremos el pronóstico real de la zona que elegiste. No necesitás cuenta ni claves.</p></Estado>}
        {pronostico.estado === 'cargando' && <Estado titulo="Consultando Open-Meteo…"><p>Estamos buscando el pronóstico de esta zona.</p></Estado>}
        {pronostico.estado === 'error' && <Estado tipo="error" titulo="No pudimos cargar el pronóstico" accion="Reintentar consulta" onAccion={actualizar}><p>{pronostico.mensaje}</p></Estado>}
        {pronostico.estado === 'listo' && (dias.length ? <fieldset className="weather-days">
          <legend className="sr-only">Elegí una fecha tentativa</legend>
          {dias.map(dia => <label key={dia.fecha} className={`weather-day ${plan.fecha === dia.fecha ? 'selected' : ''}`}>
            <input type="radio" name="fecha" aria-label={`${fechaLegible(dia.fecha)}, ${probabilidad(dia.lluvia)} de probabilidad de lluvia`} value={dia.fecha} checked={plan.fecha === dia.fecha} onChange={() => cambiar({ fecha: dia.fecha })} />
            <span className="day-date">{fechaLegible(dia.fecha)}<span className="day-description">{descripcionClima(dia.codigo)}</span></span>
            <IconoClima codigo={dia.codigo} />
            <span className="temperatures">{temperatura(dia.maxima)}<small>Mín. {temperatura(dia.minima)}</small></span>
            <span className="day-rain">{probabilidad(dia.lluvia)}<small>prob. de lluvia</small></span>
          </label>)}
        </fieldset> : <Estado titulo={menosLluvia ? 'No hay días que coincidan con este filtro' : 'Sin pronóstico disponible'}
          accion={menosLluvia ? 'Mostrar todos los días' : 'Volver a consultar'} onAccion={menosLluvia ? () => setMenosLluvia(false) : actualizar}>
          <p>{menosLluvia ? 'Podés revisar el pronóstico completo y elegir otra fecha.' : 'Open-Meteo no devolvió fechas disponibles para esta zona.'}</p>
        </Estado>)}
      </div>
      <FuenteClima consultado={pronostico.datos?.consultado} />
      {!plan.lavado && <p className="tentative">Todavía falta <Link to="/">elegir un lavado</Link> para completar el plan.</p>}
      <div className="page-actions"><Link className="text-link" to="/">← Cambiar lavado</Link>
        {plan.lavado && disponibles.some(d => d.fecha === plan.fecha) && pronostico.estado === 'listo' ? <Link className="button" to="/resumen">Ver resumen del plan →</Link> : <button className="button" disabled>Elegí lavado y fecha para continuar</button>}
      </div>
    </section><PlanLateral plan={plan} /></div>
  </>;
}
