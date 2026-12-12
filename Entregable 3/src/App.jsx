import { useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import Header from './components/Header.jsx';
import Lavados from './pages/Lavados.jsx';
import Clima from './pages/Clima.jsx';
import usePronostico from './hooks/usePronostico.js';
import { planInicial } from './plan.js';

export default function App() {
  const [plan, setPlan] = useState({ ...planInicial });
  const pronostico = usePronostico(plan.zona);
  const { pathname } = useLocation();
  useEffect(() => {
    document.querySelector('main h1')?.focus();
    window.scrollTo(0, 0);
  }, [pathname]);
  const cambiar = cambios => setPlan(anterior => ({ ...anterior, ...cambios }));
  const actualizar = () => { cambiar({ fecha: null }); pronostico.reintentar(); };
  return <>
    <Header />
    <main id="contenido"><Routes>
      <Route path="/" element={<Lavados plan={plan} cambiar={cambiar} />} />
      <Route path="/clima" element={<Clima plan={plan} cambiar={cambiar} pronostico={pronostico} actualizar={actualizar} />} />
      <Route path="/resumen" element={<><h1 tabIndex="-1">Tu plan de lavado.</h1><Link to="/clima">Elegir fecha</Link></>} />
      <Route path="*" element={<><h1 tabIndex="-1">Página no encontrada.</h1><Link to="/">Volver al inicio</Link></>} />
    </Routes></main>
    <footer><span>Elite Car Detailing · Planificación tentativa</span><span>Hecho para cuidar cada detalle.</span></footer>
  </>;
}
