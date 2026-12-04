// Desenho da construção em escala (metros), do sol e da sombra. Tudo em SVG, com cores no CSS.
// Eixos da construção: x ao longo da cumeeira, y para fora da água com placas, z para cima.
const rad = graus => graus * Math.PI / 180;
export const PLACA = { largura: 1.134, altura: 2.382 };
const FOLGA = 0.02;
const LATITUDE = rad(-23.2);

// Sol em São José dos Campos: vetor [leste, norte, alto]. Hora solar, 12 = meio-dia.
export function sol(hora, declinacao) {
  const h = rad((hora - 12) * 15), d = rad(declinacao);
  return [
    -Math.cos(d) * Math.sin(h),
    Math.cos(LATITUDE) * Math.sin(d) - Math.sin(LATITUDE) * Math.cos(d) * Math.cos(h),
    Math.sin(LATITUDE) * Math.sin(d) + Math.cos(LATITUDE) * Math.cos(d) * Math.cos(h)
  ];
}

const portes = [
  { colunas: 8, linhas: 2, parede: 2.9, nome: 'Casa' },
  { colunas: 12, linhas: 3, parede: 3.4, nome: 'Casa grande ou loja' },
  { colunas: 18, linhas: 4, parede: 4.6, nome: 'Comércio' },
  { colunas: 26, linhas: 6, parede: 6, nome: 'Galpão' }
];
export const porteDe = placas => portes.find(p => p.colunas * p.linhas >= placas) || portes.at(-1);

function envoltoria(pontos) {
  const p = [...pontos].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const gira = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const metade = lista => {
    const saida = [];
    for (const q of lista) {
      while (saida.length > 1 && gira(saida.at(-2), saida.at(-1), q) <= 0) saida.pop();
      saida.push(q);
    }
    return saida.slice(0, -1);
  };
  return [...metade(p), ...metade(p.reverse())];
}

/**
 * placas: quantas acender · azimute: para onde a água com placas aponta (0 = norte, 90 = leste)
 * planta: vista de cima com o norte no alto; senão, vista em perspectiva
 */
export function desenhar(svg, { placas, azimute = 0, inclinacao = 20, hora = 10, declinacao = 0, planta = false }) {
  const porte = porteDe(placas), t = rad(inclinacao);
  const W = porte.colunas * (PLACA.largura + FOLGA) + 1.6;
  const agua = porte.linhas * (PLACA.altura + FOLGA) + 1.1;
  const frente = agua * Math.cos(t), fundo = frente * .55, D = frente + fundo;
  const H = porte.parede, topo = H + agua * Math.sin(t);
  const x = W / 2, y = D / 2, cumeeira = y - frente;

  const camera = planta ? rad(180 - azimute) : rad(34), elevacao = planta ? Math.PI / 2 : rad(27);
  const cx = Math.sin(camera), cy = Math.cos(camera), se = Math.sin(elevacao), ce = Math.cos(elevacao);
  const [vw, vh] = planta ? [640, 640] : [860, 600];
  const raio = planta ? 250 : 0;
  const escala = planta ? 230 / Math.hypot(W, D) : Math.min(660 / (W * Math.cos(camera) + D * cx), 300 / (topo * ce + D * cy * se * .8));
  const ox = vw / 2, oy = planta ? vh / 2 : vh * .63;
  const pr = ([a, b, c]) => [ox + (-cy * a + cx * b) * escala, oy - (c * ce - (cx * a + cy * b) * se) * escala];
  const d = pontos => 'M' + pontos.map(p => pr(p).map(n => n.toFixed(1)).join(' ')).join('L') + 'Z';
  const forma = (classe, pontos, extra = '') => `<path class="${classe}" d="${d(pontos)}"${extra}/>`;
  const mundo = ([leste, norte, alto]) => { // do terreno para os eixos da construção
    const a = rad(azimute);
    return [leste * Math.cos(a) - norte * Math.sin(a), leste * Math.sin(a) + norte * Math.cos(a), alto];
  };

  const s = mundo(sol(hora, declinacao));
  let saida = '';

  // Terreno
  if (planta) {
    const polar = ([leste, norte]) => [ox + leste * raio, oy - norte * raio];
    const curva = dec => {
      const pts = [];
      for (let h = 5; h <= 19; h += .1) { const v = sol(h, dec); if (v[2] >= 0) pts.push(polar(v).map(n => n.toFixed(1)).join(' ')); }
      return 'M' + pts.join('L');
    };
    saida += `<circle class="c-anel" cx="${ox}" cy="${oy}" r="${raio}"/>`;
    for (let g = 0; g < 360; g += 10) {
      const a = rad(g), r2 = raio + (g % 90 ? (g % 30 ? 5 : 9) : 14);
      saida += `<path class="c-traco" d="M${ox + Math.sin(a) * raio} ${oy - Math.cos(a) * raio}L${ox + Math.sin(a) * r2} ${oy - Math.cos(a) * r2}"/>`;
    }
    for (const [letra, g] of [['N', 0], ['L', 90], ['S', 180], ['O', 270]]) {
      saida += `<text class="c-letra${g ? '' : ' c-norte'}" x="${ox + Math.sin(rad(g)) * (raio + 34)}" y="${oy - Math.cos(rad(g)) * (raio + 34) + 8}" text-anchor="middle">${letra}</text>`;
    }
    for (const dec of [-23.44, 0, 23.44]) saida += `<path class="c-curva${dec === declinacao ? ' is-on' : ''}" d="${curva(dec)}"/>`;
  } else {
    const gx = x + 2.2 * W / 10, gy = y + 2.4 * W / 10;
    saida += forma('c-lote', [[-gx, -gy, 0], [gx, -gy, 0], [gx, gy, 0], [-gx, gy, 0]]);
  }

  // Sombra: o sólido é convexo, então a sombra é a envoltória dos vértices projetados no chão.
  const base = [[-x, -y, 0], [x, -y, 0], [x, y, 0], [-x, y, 0]];
  const altos = [[-x, -y, topo - fundo * Math.tan(t)], [x, -y, topo - fundo * Math.tan(t)], [x, y, H], [-x, y, H], [-x, cumeeira, topo], [x, cumeeira, topo]];
  if (s[2] > .09) {
    const chao = envoltoria([...base, ...altos.map(v => [v[0] - s[0] * v[2] / s[2], v[1] - s[1] * v[2] / s[2]])]);
    saida += forma('c-sombra', chao.map(v => [v[0], v[1], 0]), planta ? ' clip-path="url(#anel)"' : '');
  }

  // Volume
  const zf = topo - fundo * Math.tan(t);
  if (!planta) {
    saida += forma('c-parede c-lado', [[x, y, 0], [x, y, H], [x, cumeeira, topo], [x, -y, zf], [x, -y, 0]]);
    saida += forma('c-parede', [[-x, y, 0], [x, y, 0], [x, y, H], [-x, y, H]]);
    const vao = (a, b, z1, z2) => forma('c-vao', [[a, y, z1], [b, y, z1], [b, y, z2], [a, y, z2]]);
    const modulo = W / Math.max(4, Math.round(W / 3.2));
    for (let i = 0, a = -x; a < x - .1; i++, a += modulo) saida += i === 1 ? vao(a + modulo * .3, a + modulo * .3 + 1, 0, 2.1) : vao(a + modulo * .2, a + modulo * .8, H * .36, H * .72);
  }
  saida += forma('c-telha', [[-x, cumeeira, topo], [x, cumeeira, topo], [x, -y, zf], [-x, -y, zf]]);
  saida += forma('c-telha c-agua', [[-x, y, H], [x, y, H], [x, cumeeira, topo], [-x, cumeeira, topo]]);

  // Placas, da fileira de cima para baixo. O brilho acompanha o ângulo do sol.
  const luz = Math.max(0, s[1] * Math.sin(t) + s[2] * Math.cos(t));
  const ponto = (u, v) => [u, y - v * Math.cos(t), H + v * Math.sin(t)];
  let cheias = '', vagas = '';
  for (let i = 0; i < porte.colunas * porte.linhas; i++) {
    const coluna = i % porte.colunas, linha = porte.linhas - 1 - Math.floor(i / porte.colunas);
    const u = x - .8 - coluna * (PLACA.largura + FOLGA), v = .55 + linha * (PLACA.altura + FOLGA);
    const forma4 = d([ponto(u, v), ponto(u - PLACA.largura, v), ponto(u - PLACA.largura, v + PLACA.altura), ponto(u, v + PLACA.altura)]);
    if (i < placas) cheias += forma4; else vagas += forma4;
  }
  if (vagas && !planta) saida += `<path class="c-vaga" d="${vagas}"/>`;
  if (cheias) saida += `<path class="c-placa" fill-opacity="${(planta ? .25 + .75 * luz : 1).toFixed(2)}" d="${cheias}"/>`;

  if (planta) {
    const p = sol(hora, declinacao);
    if (p[2] > 0) saida += `<path class="c-raio" d="M${ox + p[0] * raio} ${oy - p[1] * raio}L${ox} ${oy}"/><circle class="c-sol" cx="${ox + p[0] * raio}" cy="${oy - p[1] * raio}" r="13"/>`;
    saida = `<defs><clipPath id="anel"><circle cx="${ox}" cy="${oy}" r="${raio}"/></clipPath></defs>` + saida;
  } else {
    // Cota da largura e pessoa de 1,70 m, para dar escala.
    const c = y + W * .13, a = pr([-x, c, 0]), b = pr([x, c, 0]), meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const giro = Math.atan2(a[1] - b[1], a[0] - b[0]) * 180 / Math.PI;
    saida += `<path class="c-cota" d="M${a}L${b}"/><circle class="c-ponta" cx="${a[0]}" cy="${a[1]}" r="3"/><circle class="c-ponta" cx="${b[0]}" cy="${b[1]}" r="3"/>`;
    saida += `<text class="c-medida" text-anchor="middle" transform="translate(${meio[0]} ${meio[1] + 28}) rotate(${giro.toFixed(1)})">${W.toFixed(1).replace('.', ',')} m</text>`;
    const pe = pr([x * .62, y + W * .07, 0]), alt = 1.7 * escala * ce;
    saida += `<g class="c-pessoa"><circle cx="${pe[0]}" cy="${pe[1] - alt * .9}" r="${alt * .1}"/><path stroke-width="${alt * .2}" d="M${pe[0]} ${pe[1] - alt * .66}V${pe[1] - alt * .1}"/></g>`;
  }
  svg.innerHTML = saida;
  return { porte, luz, altura: Math.asin(Math.max(-1, Math.min(1, s[2]))) * 180 / Math.PI };
}
