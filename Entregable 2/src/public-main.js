import { crearPanelMercado } from './mercado.js';
import { porId } from './ui.js';

// Entrada estática: no importa api.js ni ordenes.js y no realiza llamadas a Alpaca.
porId('connection-title').textContent = 'Demostración pública de Paper Desk';
porId('connection-description').textContent = 'Explorá cotizaciones ficticias, filtros e historial. La conexión y las compras Paper están disponibles en la edición local del repositorio.';
porId('demo-notice').hidden = false;
porId('data-source').textContent = 'Ejemplos ficticios; fecha fija de demostración';
porId('load-quotes').textContent = 'Cargar ejemplos';
porId('demo-button').textContent = 'Restablecer ejemplos';
const mercado = crearPanelMercado({
  obtenerModo: () => 'demo',
  alCargar: cargando => {
    porId('load-quotes').disabled = cargando;
  }
});
porId('demo-button').addEventListener('click', () => {
  porId('symbols').value = 'AAPL, MSFT, NVDA, SPY';
  porId('search').value = '';
  porId('trend').value = 'todas';
  porId('sort').value = 'simbolo';
  mercado.vaciar();
  mercado.consultar();
});
mercado.consultar();
