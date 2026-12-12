import catalogo from '../data/catalogo.js';
import { moneda } from '../plan.js';
import PlanLateral from '../components/PlanLateral.jsx';

export default function Lavados({ plan, cambiar, conectar }) {
  return <>
    <div className="page-heading"><p className="eyebrow">PASO 01 / ELEGÍ EL SERVICIO</p>
      <h1 tabIndex="-1">Un buen lavado empieza con un plan.</h1>
      <p>Elegí tu servicio, consultá el clima y prepará una fecha tentativa.</p>
      <div className="page-actions"><p className="help">Consultá el clima de Open-Meteo sin cuenta ni claves.</p>
        <button className="button" onClick={conectar}>Conectar API</button>
      </div>
    </div>
    <div className="workspace"><section aria-labelledby="lavados-title">
      <div className="section-heading"><h2 id="lavados-title">¿Qué vehículo vamos a cuidar?</h2>
        <label className="select-field">Tipo de vehículo<select value={plan.vehiculo} onChange={e => cambiar({ vehiculo: e.target.value })}>
          {catalogo.vehiculos.map(v => <option key={v.id} value={v.id}>{v.nombre}</option>)}
        </select></label>
      </div>
      <fieldset className="services"><legend className="sr-only">Elegí un lavado</legend>
        {catalogo.lavados.map((lavado, i) => <label className={`service ${plan.lavado === lavado.id ? 'selected' : ''}`} key={lavado.id}>
          <div className="service-top"><span className="service-number">0{i + 1}</span>
            <input type="radio" name="lavado" aria-label={lavado.nombre} value={lavado.id} checked={plan.lavado === lavado.id} onChange={() => cambiar({ lavado: lavado.id })} />
          </div>
          <h3>{lavado.nombre}</h3><p className="service-description">{lavado.descripcion}</p>
          <p className="service-price">{moneda(lavado.precios[plan.vehiculo])}</p>
          <ul>{lavado.incluye.map(item => <li key={item}>{item}</li>)}</ul>
          <span className="service-choice">{plan.lavado === lavado.id ? '✓ Seleccionado' : 'Elegir este lavado'}</span>
        </label>)}
      </fieldset>
      <div className="page-actions"><p className="help">Tarifas del catálogo de Elite Car Detailing, en colones.</p>
      </div>
    </section><PlanLateral plan={plan} /></div>
  </>;
}
