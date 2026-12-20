import { Link } from 'react-router';
import catalogo from '../data/catalogo.js';
import { zonas } from '../data/zonas.js';
import { moneda, obtenerPrecio, fechaLegible } from '../plan.js';

export default function PlanLateral({ plan }) {
  const lavado = catalogo.lavados.find(l => l.id === plan.lavado);
  return <aside className="plan-side" aria-labelledby="plan-title">
    <p className="eyebrow">UN PASO A LA VEZ</p><h2 id="plan-title">Tu plan de lavado</h2>
    <dl className="plan-list">
      <div><dt>Vehículo</dt><dd>{catalogo.vehiculos.find(v => v.id === plan.vehiculo)?.nombre}</dd></div>
      <div><dt>Lavado</dt><dd>{lavado?.nombre ?? 'Por elegir'}</dd></div>
      <div><dt>Zona de consulta</dt><dd>{zonas.find(z => z.id === plan.zona)?.nombre}</dd></div>
      <div><dt>Fecha tentativa</dt><dd>{plan.fecha ? fechaLegible(plan.fecha) : 'Por elegir'}</dd></div>
    </dl>
    <div className="plan-price"><span>Precio del lavado</span><strong>{lavado ? moneda(obtenerPrecio(plan.vehiculo, plan.lavado)) : '—'}</strong></div>
    <p className="help">Una planificación para un vehículo. No confirma una reserva.</p>
    {lavado && <Link className="text-link" to="/resumen">Ver mi resumen →</Link>}
  </aside>;
}
