import assert from 'node:assert/strict';
import test from 'node:test';
import { calcular, linkWhatsapp } from '../public/assets/solar-calculo.js';

test('a calculadora solar repete os resultados do site da Sungrid', () => {
  const r = calcular(500);
  assert.equal(r.placas, 8);
  assert.equal(r.kwp.toFixed(2), '4.55');
  assert.equal(Math.round(r.valor), 13611);
  assert.equal(calcular(0), null);
  assert.equal(calcular(10000).aPartirDe, true);
  assert.equal(Math.round(calcular(10000).valor / calcular(10000).kwp), 2850);
  assert.match(decodeURIComponent(linkWhatsapp(r, 'Jacareí', 'nao')), /8 placas e no valor de R\$ 13\.611\. .*Jacareí - SP\nInteresse em baterias.*Não$/);
});
