import { useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import Header from './components/Header.jsx';
import Lavados from './pages/Lavados.jsx';
import { planInicial } from './plan.js';

export default function App() {
  const [plan, setPlan] = useState({ ...planInicial });
  const { pathname } = useLocation();
  useEffect(() => {
    document.querySelector('main h1')?.focus();
    window.scrollTo(0, 0);
  }, [pathname]);
  const cambiar = cambios => setPlan(anterior => ({ ...anterior, ...cambios }));
  return <>
    <Header />
    <main id="contenido"><Routes>
      <Route path="/" element={<Lavados plan={plan} cambiar={cambiar} />} />
      <Route path="/clima" element={<><h1 tabIndex="-1">Consultá el pronóstico.</h1><Link to="/">Cambiar lavado</Link></>} />
      <Route path="/resumen" element={<><h1 tabIndex="-1">Tu plan de lavado.</h1><Link to="/clima">Elegir fecha</Link></>} />
      <Route path="*" element={<><h1 tabIndex="-1">Página no encontrada.</h1><Link to="/">Volver al inicio</Link></>} />
    </Routes></main>
    <footer><span>Elite Car Detailing · Planificación tentativa</span><span>Hecho para cuidar cada detalle.</span></footer>
  </>;
}
