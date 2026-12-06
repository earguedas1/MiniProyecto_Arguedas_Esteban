import test from 'node:test';
import assert from 'node:assert/strict';
import { parsearSimbolos, transformarSnapshots, filtrarCotizaciones, resumirCotizaciones, transformarBarras, crearOrden } from '../src/utils.js';
const bruto = {
  AAPL: {
    latestTrade: {
      p: 200,
      t: '2026-12-04T20:59:00Z'
    },
    dailyBar: {
      c: 199,
      v: 1500
    },
    prevDailyBar: {
      c: 190
    }
  },
  MSFT: {
    dailyBar: {
      c: 300,
      v: 400
    },
    prevDailyBar: {
      c: 310
    }
  }
};
test('normaliza símbolos sin repetidos, máximo ocho', () => {
  assert.deepEqual(parsearSimbolos('aapl, MSFT, aapl'), ['AAPL', 'MSFT']);
  for (const s of ['', 'BTC/USD', 'AAPL<script>', 'A,B,C,D,E,F,G,H,I']) assert.throws(() => parsearSimbolos(s));
});
test('transforma snapshots y calcula variación sin mutar el JSON original', () => {
  const copia = structuredClone(bruto),
    datos = transformarSnapshots(bruto);
  assert.equal(datos[0].precio, 200);
  assert.equal(datos[0].variacion, 10);
  assert.ok(Math.abs(datos[0].porcentaje - 5.26315789) < 0.00001);
  assert.equal(datos[1].precio, 300);
  assert.equal(datos[1].hora, null);
  assert.deepEqual(bruto, copia);
});
test('rechaza vacío/esquema inesperado sin inventar precios', () => {
  for (const x of [null, [], {}, {
    AAPL: {}
  }, {
    AAPL: {
      latestTrade: {
        p: -1
      }
    }
  }]) assert.throws(() => transformarSnapshots(x));
  assert.equal(transformarSnapshots({
    ...bruto,
    BAD: {}
  }).length, 2);
});
test('volumen cero válido y cambio desconocido sin cierre anterior', () => {
  const [d] = transformarSnapshots({
    AAPL: {
      latestTrade: {
        p: 2,
        t: '2026-12-04T20:00:00Z'
      },
      dailyBar: {
        v: 0
      }
    }
  });
  assert.equal(d.volumen, 0);
  assert.equal(d.porcentaje, null);
});
test('filtra, ordena y resume de forma pura', () => {
  const datos = transformarSnapshots(bruto),
    copia = structuredClone(datos);
  assert.deepEqual(filtrarCotizaciones(datos, {
    tendencia: 'suben'
  }).map(d => d.simbolo), ['AAPL']);
  assert.deepEqual(filtrarCotizaciones(datos, {
    busqueda: 'ms',
    orden: 'precio'
  }).map(d => d.simbolo), ['MSFT']);
  assert.deepEqual(filtrarCotizaciones(datos, {
    tendencia: 'bajan'
  }).map(d => d.simbolo), ['MSFT']);
  const r = resumirCotizaciones(datos);
  assert.equal(r.total, 2);
  assert.equal(r.suben, 1);
  assert.equal(r.bajan, 1);
  assert.deepEqual(datos, copia);
});
test('valida barras, fecha, orden cronológico y valores finitos', () => {
  const x = {
    bars: [{
      t: '2026-12-04T05:00:00Z',
      c: 20,
      v: 5
    }, {
      t: '2026-12-03T05:00:00Z',
      c: 10,
      v: 0
    }, {
      t: 'fecha',
      c: 2
    }, {
      t: '2026-12-02',
      c: Infinity
    }]
  };
  const copia = structuredClone(x),
    r = transformarBarras(x);
  assert.equal(r.length, 2);
  assert.equal(r[0].cierre, 10);
  assert.deepEqual(x, copia);
  for (const b of [null, {}, {
    bars: []
  }]) assert.throws(() => transformarBarras(b));
});
test('crea exclusivamente buy market day con enteros e ID estable', () => {
  assert.deepEqual(crearOrden('aapl', '2', 'paper-12345678'), {
    symbol: 'AAPL',
    qty: '2',
    side: 'buy',
    type: 'market',
    time_in_force: 'day',
    client_order_id: 'paper-12345678'
  });
  for (const q of ['0', '-1', '1.5', '1e2', 'Infinity', '1001', '']) assert.throws(() => crearOrden('AAPL', q, 'paper-12345678'));
  assert.throws(() => crearOrden('BTC/USD', '2', 'paper-12345678'));
});
