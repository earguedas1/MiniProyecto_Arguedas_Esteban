export default function FuenteClima({ consultado }) {
  return <div className="help weather-footnote">
    <p>Datos: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · CC BY 4.0.
      {consultado && <> Consultados a las {new Intl.DateTimeFormat('es-CR', {
        timeZone: 'America/Costa_Rica', hour: '2-digit', minute: '2-digit',
      }).format(new Date(consultado))} (Costa Rica).</>}
    </p>
    <p>La probabilidad es el máximo diario de precipitación. El pronóstico puede cambiar y no garantiza las condiciones de tu lavado.</p>
  </div>;
}
