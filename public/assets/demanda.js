// Motor de demanda da Sungrid, compartilhado pelo formulário e pelo relatório interno.
// Fonte: memorial descritivo (seções 2 a 5) e EDP PT.DT.PDN.00068 V09, Tabelas 001–002.
// Potências em W são tratadas como VA equivalentes (FP 1,00).

// nome: rótulo exibido · grupo: agrupamento dos botões · tipico: W por unidade quando a pessoa não informa · fd: fator de demanda
export const catalogo = {
  ar: { nome: 'Ar-condicionado', grupo: 'clima' },
  chuveiro: { nome: 'Chuveiro elétrico', grupo: 'agua', tipico: 5500, fd: .9 },
  boiler: { nome: 'Aquecedor ou boiler', grupo: 'agua', tipico: 3000 },
  torneira: { nome: 'Torneira elétrica', grupo: 'agua', tipico: 3000 },
  cooktop: { nome: 'Cooktop ou fogão de indução', grupo: 'cozinha' },
  forno: { nome: 'Forno elétrico', grupo: 'cozinha', tipico: 3000 },
  micro: { nome: 'Micro-ondas', grupo: 'cozinha', tipico: 1500 },
  loucas: { nome: 'Lava-louças', grupo: 'cozinha', tipico: 2000 },
  geladeira: { nome: 'Geladeira ou freezer', grupo: 'cozinha', tipico: 120, placa: true },
  lavadora: { nome: 'Máquina de lavar', grupo: 'cozinha', tipico: 1500 },
  secadora: { nome: 'Secadora', grupo: 'cozinha', tipico: 2500 },
  luz: { nome: 'Iluminação', grupo: 'casa' },
  tug: { nome: 'Tomadas de uso geral', grupo: 'casa' },
  wallbox: { nome: 'Carregador veicular', grupo: 'lazer' },
  bomba: { nome: 'Bomba de piscina ou aquecimento', grupo: 'lazer', tipico: 1100, fd: .75 },
  sauna: { nome: 'Sauna ou hidro', grupo: 'lazer', tipico: 6000, placa: true },
  portao: { nome: 'Motor de portão', grupo: 'lazer', tipico: 380, placa: true },
  comercial: { nome: 'Equipamentos comerciais', grupo: 'outros', placa: true },
  outro: { nome: 'Outro equipamento', grupo: 'outros', placa: true }
};
export const grupos = {
  clima: 'Clima', agua: 'Banho e água quente', cozinha: 'Cozinha e lavanderia',
  casa: 'Casa toda', lazer: 'Garagem, lazer e área externa', outros: 'Outros'
};
// Itens cuja potência varia muito conforme o modelo: o formulário pede a potência de placa, sem torná-la obrigatória.
export const cargasDePlaca = Object.keys(catalogo).filter(tipo => catalogo[tipo].placa);
export const carregadores = { '7.4': 7400, 11: 11000, 22: 22000 };
export const objetivos = {
  carregador: 'Instalar carregador de carro elétrico', ar: 'Colocar ar-condicionado', reforma: 'Reformar ou ampliar',
  'ligacao-nova': 'Fazer ligação nova', aumento: 'Aumentar a carga ou trocar o padrão', regularizar: 'Regularizar a instalação',
  solar: 'Instalar energia solar', outro: 'Outro'
};
export const WATTS_POR_BOCA = 1500; // 4 bocas reproduzem os 6.000 W do memorial
export const WATTS_POR_PONTO = 100;

// Memorial: P = BTU/h ÷ (COP 3,47 × 3,412). Reproduz 760 W (9.000) e 2.027 W (24.000).
export const wattsDoAr = btu => Math.round(btu / (3.47 * 3.412));
const btus = { 9000: 9000, 12000: 12000, 18000: 18000, 24000: 24000, '30000+': 30000 };

// NBR 5410: nas cozinhas e áreas de serviço, as 3 primeiras tomadas valem 600 VA e as demais 100 VA.
export const vaCozinha = n => Math.min(n, 3) * 600 + Math.max(n - 3, 0) * 100;

const inteiro = valor => Number.isInteger(Number(valor)) && Number(valor) > 0 ? Number(valor) : 0;

// Devolve as parcelas { watts, fd } de um item, ou null se faltar dado para estimar.
function parcelas(item) {
  const info = catalogo[item.tipo];
  if (!info) return null;
  const watts = Number(item.watts) > 0 ? Number(item.watts) : 0;
  if (item.tipo === 'luz') {
    const total = watts || inteiro(item.pontos) * WATTS_POR_PONTO;
    return total ? { parcelas: [{ watts: total, fd: .24 }], estimado: !watts } : null;
  }
  if (item.tipo === 'tug') {
    const gerais = inteiro(item.tomadasGerais) * 100;
    const cozinha = vaCozinha(inteiro(item.tomadasCozinha));
    return gerais || cozinha ? { parcelas: [{ watts: gerais, fd: .24 }, { watts: cozinha, fd: 1 }] } : null;
  }
  const quantidade = inteiro(item.quantidade);
  if (!quantidade) return null;
  let unidade = watts;
  let estimado = false;
  let trifasico = false;
  if (item.tipo === 'ar') {
    if (!Object.hasOwn(btus, item.btu)) return null;
    const capacidade = item.btu === '30000+' && Number(item.capacidadeBtu) >= 30000 ? Number(item.capacidadeBtu) : btus[item.btu];
    // Aparelho convencional (não inverter) puxa mais na partida; "Não sei" segue o memorial, sem acréscimo.
    unidade = wattsDoAr(capacidade) * (item.inverter === 'nao' ? 1.6 : 1);
  } else if (item.tipo === 'cooktop') {
    if (!unidade) {
      const bocas = inteiro(item.bocas);
      if (!bocas) return null;
      unidade = bocas * WATTS_POR_BOCA;
      estimado = true;
    }
  } else if (item.tipo === 'wallbox') {
    const kw = Object.hasOwn(carregadores, item.kw) ? item.kw : '7.4';
    unidade = carregadores[kw];
    trifasico = kw !== '7.4';
  } else if (!unidade) {
    if (!info.tipico) return null;
    unidade = info.tipico;
    estimado = !!info.placa; // só marca "típico" onde a pessoa poderia ter informado a potência
  }
  return { parcelas: [{ watts: unidade * quantidade, fd: info.fd ?? 1 }], estimado, trifasico };
}

const arredondar = valor => Math.round(valor * 1000) / 1000;

export function estimarItem(item) {
  const resultado = parcelas(item);
  if (!resultado) return null;
  return {
    tipo: item.tipo,
    instaladaW: arredondar(resultado.parcelas.reduce((soma, p) => soma + p.watts, 0)),
    demandaVA: arredondar(resultado.parcelas.reduce((soma, p) => soma + p.watts * p.fd, 0)),
    estimado: !!resultado.estimado,
    trifasico: !!resultado.trifasico
  };
}

export function estimarDemanda(itens) {
  let instaladaW = 0;
  let demandaVA = 0;
  let trifasico = false;
  const pendencias = new Set();
  const estimados = new Set();
  const detalhes = [];
  const foraDaConta = new Set();
  for (const item of itens) {
    // O cliente pode tirar um item da conta para simular ("e se eu não puser o segundo ar?").
    if (item.incluir === 'nao') { foraDaConta.add(item.tipo); continue; }
    const resultado = estimarItem(item);
    if (!resultado) { pendencias.add(item.tipo); continue; }
    instaladaW += resultado.instaladaW;
    demandaVA += resultado.demandaVA;
    trifasico ||= resultado.trifasico;
    if (resultado.estimado) estimados.add(item.tipo);
    detalhes.push(resultado);
  }
  return {
    instaladaW: arredondar(instaladaW), demandaVA: arredondar(demandaVA), trifasico,
    pendencias: [...pendencias], estimados: [...estimados], foraDaConta: [...foraDaConta], detalhes
  };
}

// PT.DT.PDN.00068 V09, Tabelas 001–002: coluna de disjuntores das faixas D e T.
const disjuntores = [[2, 63], [4, 100], [6, 150], [7, 200], [9, 300], [10, 350]];
const truncar = va => Math.floor(va / 10) * 10; // limites truncados a 0,01 kVA

// Potência que o disjuntor geral comporta. M usa a tensão fase-neutro (127 V ou 120 V).
export function capacidadeVA(tipo, volts, amperes) {
  const fator = { M: volts === 240 ? 1 / 2 : 1 / Math.sqrt(3), D: 1, T: Math.sqrt(3) }[tipo];
  return fator ? truncar(fator * volts * amperes) : 0;
}

export function faixas(tipo, volts) {
  if (!['D', 'T'].includes(tipo) || ![220, 240].includes(volts)) return [];
  return disjuntores.map(([sufixo, amperes]) => ({ categoria: tipo + sufixo, tipo, amperes, limiteVA: capacidadeVA(tipo, volts, amperes) }));
}

// Teto usual de carga instalada por modalidade (§ 5.3.4), só para a EDP.
const tetoCarga = (tipo, volts) => ({ M: 12000, D: volts === 220 ? 25000 : 75000, T: 75000 }[tipo]);

/**
 * Compara as cargas com o padrão existente e, se preciso, aponta a faixa de referência da EDP.
 * situacao: 'folga' (até 80% de uso) · 'limite' (80–100%) · 'acima' (passou) · 'fases' (pede outra modalidade)
 */
export function compararFaixas({ instaladaW, demandaVA, trifasico = false }, { rede, ligacao, disjuntor, equipamentoTrifasico, distribuidora = 'edp' }) {
  const edp = distribuidora === 'edp';
  const redeAssumida = ![220, 240].includes(Number(rede));
  const volts = redeAssumida ? 220 : Number(rede);
  const precisaTrifasico = !!(equipamentoTrifasico || trifasico);
  const tipoAtual = { monofasico: 'M', bifasico: 'D', trifasico: 'T' }[ligacao];
  const amperes = Number(disjuntor);

  const medir = (base, tipo) => {
    const teto = edp ? tetoCarga(tipo, volts) : null;
    const saldoProtecaoVA = base.limiteVA - demandaVA;
    const saldoCargaW = teto ? teto - instaladaW : Infinity;
    const uso = Math.max(demandaVA / base.limiteVA, teto ? instaladaW / teto : 0);
    return { ...base, tetoCargaW: teto, saldoProtecaoVA, saldoCargaW, margemVA: Math.min(saldoProtecaoVA, saldoCargaW), uso };
  };

  let atual = null;
  let atualizarFases = false;
  if (tipoAtual && amperes > 0) {
    const categoria = edp && faixas(tipoAtual, volts).find(faixa => faixa.amperes === amperes)?.categoria || null;
    atual = medir({ tipo: tipoAtual, amperes, categoria, limiteVA: capacidadeVA(tipoAtual, volts, amperes) }, tipoAtual);
    atualizarFases = tipoAtual !== 'T' && precisaTrifasico;
    atual.situacao = atualizarFases ? 'fases' : atual.uso <= .8 ? 'folga' : atual.uso <= 1 ? 'limite' : 'acima';
  }
  const resposta = { atual, atualizarFases, redeAssumida };
  if (atual && ['folga', 'limite'].includes(atual.situacao)) return resposta;
  if (!edp) return { ...resposta, motivo: atual ? 'distribuidora' : 'entrada' };
  if (instaladaW > 75000) return { ...resposta, motivo: 'escopo' };
  if (instaladaW <= 12000 && !precisaTrifasico && !atual) return { ...resposta, motivo: 'monofasico' };
  const tipoNovo = tipoAtual === 'T' || precisaTrifasico || volts === 220 && instaladaW > 25000 ? 'T' : 'D';
  if (tipoNovo === 'T' && volts === 240 && !precisaTrifasico) return { ...resposta, motivo: 'trifasico' };
  const nova = faixas(tipoNovo, volts).map(faixa => medir(faixa, tipoNovo)).find(faixa => faixa.margemVA >= 0);
  return nova ? { ...resposta, nova } : { ...resposta, motivo: 'escopo' };
}
