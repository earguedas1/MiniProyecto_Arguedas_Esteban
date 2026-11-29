import test from 'node:test';
import assert from 'node:assert/strict';
import { moneda } from '../src/ui.js';
test('los precios usan el símbolo de colones y puntos como el catálogo', () => {
  assert.equal(moneda(5990), '₡5.990');
  assert.equal(moneda(20980), '₡20.980');
  assert.equal(moneda(0), '₡0');
});
