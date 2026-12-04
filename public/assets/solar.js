import { calcular, config, formatarReais, linkWhatsapp } from './solar-calculo.js?v=1';
import { desenhar, PLACA } from './solar-cena.js?v=1';

const numero = (valor, casas = 0) => valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
const preencher = input => input.style.setProperty('--cheio', (input.value - input.min) / (input.max - input.min) * 100 + '%');

// Calculadora
const form = document.querySelector('[data-solar]');
if (form) {
  const $ = nome => form.querySelector(`[data-${nome}]`);
  const { gasto, cidade } = form.elements;
  const maquete = $('maquete'), erro = $('erro');
  let resultado, cidades = [];

  const atualizar = () => {
    resultado = calcular(gasto.value);
    const texto = Number(gasto.value) >= config.gastoMaximo ? formatarReais(config.gastoMaximo) + ' ou mais' : formatarReais(gasto.value);
    $('gasto').textContent = texto;
    gasto.setAttribute('aria-valuetext', texto);
    preencher(gasto);
    $('valor').textContent = resultado ? formatarReais(resultado.valor) : '–';
    $('apartir').hidden = !resultado?.aPartirDe;
    $('placas').textContent = resultado ? resultado.placas : '–';
    $('kwp').textContent = resultado ? numero(resultado.kwp, 2) + ' kWp' : '–';
    $('area').textContent = resultado ? numero(resultado.placas * PLACA.largura * PLACA.altura) + ' m²' : '–';
    const { porte } = desenhar(maquete, { placas: resultado?.placas || 0, hora: 15.5 });
    $('porte').textContent = `${porte.nome} de exemplo, em escala`;
  };
  gasto.addEventListener('input', atualizar);
  atualizar();

  const simples = texto => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  fetch('/assets/municipios-sp.json').then(r => r.ok ? r.json() : []).then(lista => {
    cidades = lista;
    form.querySelector('datalist').append(...lista.map(nome => new Option(nome, nome)));
  }).catch(() => {}); // sem a lista, vale o que a pessoa digitar

  form.addEventListener('submit', event => {
    event.preventDefault();
    const nome = cidades.length ? cidades.find(c => simples(c) === simples(cidade.value)) : cidade.value.trim();
    const bateria = form.querySelector('[name=baterias]:checked');
    const falha = !resultado ? ['Arraste a barra para informar o valor da conta.', gasto]
      : !nome ? ['Selecione uma cidade da lista.', cidade]
      : !bateria ? ['Responda se quer bateria.', form.querySelector('[name=baterias]')] : null;
    erro.hidden = !falha;
    erro.textContent = falha?.[0] || '';
    if (falha) return falha[1].focus();
    cidade.value = nome;
    window.open(linkWhatsapp(resultado, nome, bateria.value), '_blank', 'noopener');
  });
}

// Estudo de orientação. kWh por kWp ao ano, PVGIS 5.3 (SARAH3), -23,2 / -45,9, perdas de 14%.
// Colunas: N, NE, L, SE, S, SO, O, NO.
const geracao = {
  10: [1376, 1357, 1308, 1255, 1230, 1251, 1303, 1354],
  20: [1405, 1369, 1276, 1170, 1114, 1162, 1268, 1364],
  30: [1405, 1354, 1227, 1071, 976, 1057, 1216, 1348]
};
const estudo = document.querySelector('[data-estudo]');
if (estudo) {
  const carta = estudo.querySelector('[data-carta]'), hora = estudo.querySelector('[name=hora]');
  const escolha = nome => Number(estudo.querySelector(`[name=${nome}]:checked`).value);
  const atualizar = () => {
    const azimute = escolha('azimute'), inclinacao = escolha('inclinacao'), h = Number(hora.value);
    const anual = geracao[inclinacao][azimute / 45];
    const { altura } = desenhar(carta, { placas: 16, azimute, inclinacao, hora: h, declinacao: escolha('declinacao'), planta: true });
    estudo.querySelector('[data-percentual]').textContent = Math.round(anual / 1405 * 100) + '%';
    estudo.querySelector('[data-percentual-texto]').textContent = `da melhor geração na região: ${numero(anual)} kWh por kWp ao ano`;
    const minutos = Math.round(h % 1 * 60);
    const texto = Math.floor(h) + 'h' + (minutos ? String(minutos).padStart(2, '0') : '');
    estudo.querySelector('[data-hora]').textContent = `${texto}, sol a ${Math.max(0, Math.round(altura))}° de altura`;
    hora.setAttribute('aria-valuetext', texto);
    preencher(hora);
  };
  estudo.addEventListener('input', atualizar);
  atualizar();

  // Arrastar na carta gira o telhado, de 45 em 45 graus.
  const girar = event => {
    const r = carta.getBoundingClientRect();
    const graus = Math.atan2(event.clientX - r.left - r.width / 2, r.top + r.height / 2 - event.clientY) * 180 / Math.PI;
    const opcao = estudo.querySelector(`[name=azimute][value="${(Math.round(graus / 45) * 45 + 360) % 360}"]`);
    if (!opcao.checked) { opcao.checked = true; atualizar(); }
  };
  carta.addEventListener('pointerdown', event => { carta.setPointerCapture(event.pointerId); girar(event); });
  carta.addEventListener('pointermove', event => { if (carta.hasPointerCapture(event.pointerId)) girar(event); });
}
