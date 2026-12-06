// Ejemplos ficticios explícitos. Nunca se usan como reemplazo automático de una API fallida.
const ejemplos = {
  AAPL: {
    precio: 200.20,
    anterior: 198.12,
    volumen: 45210
  },
  MSFT: {
    precio: 430.45,
    anterior: 434.50,
    volumen: 33125
  },
  NVDA: {
    precio: 185.60,
    anterior: 181.20,
    volumen: 98230
  },
  SPY: {
    precio: 620.15,
    anterior: 620.15,
    volumen: 27340
  }
};
export function snapshotsDemo(simbolos) {
  return Object.fromEntries(simbolos.filter(s => ejemplos[s]).map(s => {
    const {
      precio,
      anterior,
      volumen
    } = ejemplos[s];
    return [s, {
      latestTrade: {
        p: precio,
        t: '2026-12-04T20:55:00Z'
      },
      dailyBar: {
        c: precio,
        v: volumen
      },
      prevDailyBar: {
        c: anterior
      }
    }];
  }));
}
export function barrasDemo(simbolo) {
  const precio = ejemplos[simbolo]?.precio;
  if (!precio) return {
    bars: []
  };
  const cambios = [.91, .92, .915, .93, .936, .928, .94, .95, .944, .952, .96, .953, .965, .97, .975, .966, .98, .99, .985, 1];
  const fechas = [];
  let dia = new Date('2026-11-09T15:00:00Z');
  while (fechas.length < cambios.length) {
    if (![0, 6].includes(dia.getUTCDay())) fechas.push(dia.toISOString());
    dia = new Date(dia.getTime() + 86400000);
  }
  return {
    bars: cambios.map((factor, i) => ({
      t: fechas[i],
      c: Number((precio * factor).toFixed(2)),
      v: 1000 + i * 20
    }))
  };
}
