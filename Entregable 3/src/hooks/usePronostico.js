import { useEffect, useState } from 'react';
import { consultarPronostico } from '../services/clima.js';

export default function usePronostico(zonaId) {
  const [revision, setRevision] = useState(0);
  const [resultado, setResultado] = useState({ zonaId, estado: 'cargando' });
  useEffect(() => {
    const controller = new AbortController();
    let vigente = true;
    setResultado({ zonaId, estado: 'cargando' });
    consultarPronostico(zonaId, { signal: controller.signal }).then(datos => {
      if (vigente) setResultado({ zonaId, estado: 'listo', datos });
    }).catch(error => {
      if (vigente) setResultado({ zonaId, estado: 'error', mensaje: error.message });
    });
    return () => { vigente = false; controller.abort(); };
  }, [zonaId, revision]);
  // No mostramos la respuesta anterior durante el cambio de zona.
  const visible = resultado.zonaId === zonaId ? resultado : { zonaId, estado: 'cargando' };
  return { ...visible, reintentar: () => setRevision(n => n + 1) };
}
