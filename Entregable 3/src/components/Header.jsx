import { Link, NavLink } from 'react-router';

export default function Header() {
  return <>
    <a className="skip-link" href="#contenido">Saltar al contenido</a>
    <header className="site-header"><div className="header-inner">
      <Link className="brand" to="/" aria-label="Elite Planner, inicio">
        <img src="/elite.svg" alt="" width="40" height="40" />
        <span>ELITE PLANNER<small>CAR DETAILING</small></span>
      </Link>
      <nav className="steps" aria-label="Pasos de planificación">
        <NavLink to="/" end><span>01</span> Lavado</NavLink>
        <NavLink to="/clima"><span>02</span> Clima y fecha</NavLink>
        <NavLink to="/resumen"><span>03</span> Resumen</NavLink>
      </nav>
    </div></header>
  </>;
}
