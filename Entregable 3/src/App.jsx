import { Link, NavLink, Route, Routes } from 'react-router';

export default function App() {
  return <>
    <header><Link to="/">Elite Planner</Link><nav aria-label="Pasos de planificación">
      <NavLink to="/" end>01 Lavado</NavLink>
      <NavLink to="/clima">02 Clima y fecha</NavLink>
      <NavLink to="/resumen">03 Resumen</NavLink>
    </nav></header>
    <main><Routes>
      <Route path="/" element={<h1>Elegí tu lavado.</h1>} />
      <Route path="/clima" element={<h1>Consultá el pronóstico.</h1>} />
      <Route path="/resumen" element={<h1>Tu plan de lavado.</h1>} />
      <Route path="*" element={<><h1>Página no encontrada.</h1><Link to="/">Volver al inicio</Link></>} />
    </Routes></main>
  </>;
}
