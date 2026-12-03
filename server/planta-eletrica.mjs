// Casa fictícia, desenhada para o site. Não reproduz o imóvel de nenhum cliente.
// Unidades do viewBox 0 0 720 560.

// Trechos de parede. As falhas são portas, janelas e passagens.
export const paredes = [
  'M30 30H48M172 30H206M240 30H282M328 30H375M445 30H580M650 30H700', // frente
  'M700 30V172M700 198V270M700 345V390', 'M700 390H425M235 390H140M80 390H30', 'M30 390V30', // laterais e fundos
  'M190 30V150M190 180V285M190 315V390M30 230H190', // garagem e escritório
  'M260 30V190H350V125M350 95V30', // serviço
  'M470 30V215M470 260V390M470 95H520V108M520 136V172M520 198V255M520 285V300H470', // corredor
  'M520 150H700M520 220H638M664 220H700M610 150V220' // banheiros
].join('');

const janela = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
// Dobradiça, direção do vão e direção da folha aberta.
const porta = (x, y, dx, dy, fx, fy) => {
  const r = Math.hypot(dx, dy);
  return `M${x} ${y}l${fx} ${fy}A${r} ${r} 0 0 ${fx * dy - fy * dx > 0 ? 1 : 0} ${x + dx} ${y + dy}`;
};
export const detalhes = [
  janela(282, 28, 46, 4), janela(375, 28, 70, 4), janela(580, 28, 70, 4), janela(698, 172, 4, 26), janela(698, 270, 4, 75),
  janela(80, 388, 60, 4), janela(235, 388, 95, 4), janela(330, 388, 95, 4), 'M48 30H172',
  porta(206, 30, 34, 0, 0, 34), porta(190, 180, 0, -30, -30, 0), porta(190, 285, 0, 30, -30, 0), porta(350, 95, 0, 30, -30, 0),
  porta(520, 108, 0, 28, 28, 0), porta(520, 172, 0, 26, 26, 0), porta(520, 285, 0, -30, 30, 0), porta(664, 220, -26, 0, 0, -26),
  'M378 150h64v20h-64z', // ilha da cozinha
  'M190 390V490H425V390M187 487h6v6h-6zM422 487h6v6h-6z', // varanda
  'M482 448h196a8 8 0 0 1 8 8v70a8 8 0 0 1-8 8h-196a8 8 0 0 1-8-8v-70a8 8 0 0 1 8-8z' // piscina
].join('');

// O quarto valor marca os nomes que somem no celular, onde não há espaço.
export const comodos = [
  ['Garagem', 110, 175], ['Sala', 296, 345], ['Piscina', 580, 496], ['Varanda', 308, 466],
  ['Serviço', 305, 150, 1], ['Cozinha', 410, 80, 1], ['Escritório', 110, 345, 1], ['Quarto', 615, 120, 1], ['Suíte', 610, 350, 1], ['Banho', 553, 213, 1]
];

export const quadro = [343, 190];

// Caixas de passagem: de onde vem o eletroduto e por quais curvas ele passa.
const caixas = {
  sala: [null, [343, 245]],
  servico: [null, [343, 105], [305, 105]],
  cozinha: ['sala', [410, 245], [410, 105]],
  hall: ['sala', [225, 245]],
  entrada: ['hall', [225, 120]],
  garagem: ['entrada', [112, 120]],
  escritorio: ['hall', [225, 300], [110, 300]],
  corredor: ['sala', [495, 245]],
  quarto: ['corredor', [495, 80], [615, 80]],
  banho: ['corredor', [495, 175], [575, 175]],
  banhoSuite: ['banho', [645, 175]],
  suite: ['corredor', [495, 310], [610, 310]],
  varanda: ['sala', [343, 425], [308, 425]],
  jardim: ['varanda', [110, 425]],
  piscina: ['varanda', [448, 425]]
};

// Cada ponto: x, y e a caixa que o alimenta.
const pontos = {
  luz: [[80, 120, 'garagem'], [145, 120, 'garagem'], [225, 120, 'entrada'], [305, 105, 'servico'], [410, 105, 'cozinha'], [265, 290, 'sala'], [400, 290, 'sala'],
    [110, 300, 'escritorio'], [495, 245, 'corredor'], [615, 80, 'quarto'], [575, 175, 'banho'], [645, 175, 'banhoSuite'], [610, 310, 'suite'],
    [250, 425, 'varanda'], [365, 425, 'varanda'], [110, 425, 'jardim'], [580, 425, 'piscina']],
  tomada: [[40, 205, 'garagem'], [180, 60, 'garagem'], [270, 60, 'servico'], [270, 170, 'servico'], [360, 60, 'cozinha'], [360, 140, 'cozinha'], [460, 135, 'cozinha'],
    [200, 260, 'hall'], [200, 370, 'sala'], [460, 285, 'sala'], [40, 265, 'escritorio'], [40, 365, 'escritorio'], [180, 250, 'escritorio'],
    [690, 60, 'quarto'], [690, 135, 'quarto'], [598, 160, 'banho'], [690, 160, 'banhoSuite'], [690, 245, 'suite'], [690, 370, 'suite'], [535, 378, 'suite'], [210, 402, 'varanda']],
  ar: [[110, 244, 'escritorio'], [458, 345, 'sala'], [545, 44, 'quarto'], [640, 376, 'suite']],
  cooktop: [[410, 160, 'cozinha']],
  forno: [[456, 70, 'cozinha']],
  lavadora: [[335, 55, 'servico']],
  chuveiro: [[596, 204, 'banho'], [624, 204, 'banhoSuite']],
  carro: [[44, 75, 'garagem']],
  bomba: [[448, 515, 'piscina']]
};

const traco = lista => 'M' + lista.map(ponto => ponto.join(' ')).join('L');
const fim = nome => nome ? caixas[nome].at(-1) : quadro;
function fios(lista) {
  const usadas = new Set();
  const trechos = [];
  const ligar = nome => {
    if (!nome || usadas.has(nome)) return;
    usadas.add(nome);
    const [origem, ...curvas] = caixas[nome];
    ligar(origem);
    trechos.push(traco([fim(origem), ...curvas]));
  };
  for (const [x, y, caixa] of lista) {
    ligar(caixa);
    trechos.push(traco([fim(caixa), [x, y]]));
  }
  return trechos.join('');
}
export const sistemas = Object.fromEntries(Object.entries(pontos).map(([nome, lista]) => [nome, { pontos: lista, fios: fios(lista) }]));
