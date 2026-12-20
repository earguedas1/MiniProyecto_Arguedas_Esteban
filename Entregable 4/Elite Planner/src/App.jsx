import { useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router';
import Header from './components/Header.jsx';
import Lavados from './pages/Lavados.jsx';
import Clima from './pages/Clima.jsx';
import Resumen from './pages/Resumen.jsx';
import usePronostico from './hooks/usePronostico.js';
import { planInicial } from './plan.js';

export default function App() {
  const [plan, setPlan] = useState({ ...planInicial });
  const [conectado, setConectado] = useState(false);
  const pronostico = usePronostico(plan.zona, conectado);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    document.querySelector('main h1')?.focus();
    window.scrollTo(0, 0);
  }, [pathname]);
  const cambiar = cambios => setPlan(anterior => ({ ...anterior, ...cambios }));
  const actualizar = () => { cambiar({ fecha: null }); setConectado(true); pronostico.reintentar(); };
  const conectar = () => { actualizar(); navigate('/clima'); };
  const reiniciar = () => { setConectado(false); setPlan({ ...planInicial }); navigate('/'); };
  return <>
    <Header />
    <main id="contenido"><Routes>
      <Route path="/" element={<Lavados plan={plan} cambiar={cambiar} conectar={conectar} />} />
      <Route path="/clima" element={<Clima plan={plan} cambiar={cambiar} pronostico={pronostico} actualizar={actualizar} />} />
      <Route path="/resumen" element={<Resumen plan={plan} pronostico={pronostico} actualizar={actualizar} reiniciar={reiniciar} />} />
      <Route path="*" element={<><h1 tabIndex="-1">Página no encontrada.</h1><Link to="/">Volver al inicio</Link></>} />
    </Routes></main>
    <footer><span>Elite Car Detailing · Planificación tentativa</span><span>Hecho para cuidar cada detalle.</span></footer>
  </>;
}
