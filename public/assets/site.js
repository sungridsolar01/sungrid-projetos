import { catalogo, compararFaixas, estimarDemanda, estimarItem, WATTS_POR_BOCA, WATTS_POR_PONTO } from './demanda.js?v=6';

const menuToggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('#menu');
function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
  delete menu.dataset.open;
}
menuToggle.addEventListener('click', () => {
  if (menu.dataset.open) return closeMenu();
  menu.dataset.open = 'true';
  menuToggle.setAttribute('aria-expanded', 'true');
});
menu.addEventListener('click', event => {
  if (menu.dataset.open && event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.dataset.open) {
    closeMenu();
    menuToggle.focus();
  }
});

document.querySelector('[data-copy]')?.addEventListener('click', async event => {
  const field = document.getElementById(event.currentTarget.dataset.copy);
  const status = document.querySelector('[data-copy-status]');
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = 'Link copiado.';
  } catch {
    field.focus();
    field.select();
    status.textContent = 'Selecione e copie o link acima.';
  }
});

function showError(form, message) {
  const status = form.querySelector('.form-status');
  status.hidden = !message;
  status.textContent = message;
  if (message) status.focus();
}

async function send(form, data) {
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const response = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: data });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Não foi possível enviar. Tente novamente.');
    window.location.assign(result.redirect);
    return true;
  } catch (error) {
    showError(form, error instanceof SyntaxError || error instanceof TypeError
      ? 'Não foi possível conectar. Confira sua conexão e tente novamente.'
      : error.message);
    return false;
  } finally {
    submit.disabled = false;
  }
}

for (const form of document.querySelectorAll('[data-submit]')) {
  const id = crypto.randomUUID();
  form.addEventListener('submit', event => {
    event.preventDefault();
    showError(form, '');
    const data = new FormData(form);
    data.set('envio', id);
    send(form, data);
  });
}

// ---------- Campos dos equipamentos ----------

const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const inteiro = new Intl.NumberFormat('pt-BR');
const kw = watts => `${decimal.format(watts / 1000)} kW`;
let uid = 0;

const hint = text => text ? `<small class="hint">${text}</small>` : '';
function number(label, name, { value = '', min = 1, max = 5000, step = 1, required = true, placeholder = '', tip = '', stepper = false } = {}) {
  const id = 'campo-' + (++uid);
  const input = `<input id="${id}" name="${name}" type="number" inputmode="${step === 'any' ? 'decimal' : 'numeric'}" min="${min}" max="${max}" step="${step}" value="${value}"${placeholder ? ` placeholder="${placeholder}"` : ''}${required ? ' required' : ''}>`;
  const control = stepper
    ? `<div class="qty"><button type="button" class="qty-button" data-delta="-1" aria-label="Diminuir: ${label}">−</button>${input}<button type="button" class="qty-button" data-delta="1" aria-label="Aumentar: ${label}">+</button></div>`
    : input;
  return `<div class="field"><label for="${id}">${label}</label>${control}${hint(tip)}</div>`;
}
function select(label, name, items, { selected = '', placeholder = true, tip = '' } = {}) {
  const id = 'campo-' + (++uid);
  return `<div class="field"><label for="${id}">${label}</label><select id="${id}" name="${name}" required>${placeholder ? '<option value="">Selecione</option>' : ''}${items.map(([val, text]) => `<option value="${val}"${val === selected ? ' selected' : ''}>${text}</option>`).join('')}</select>${hint(tip)}</div>`;
}
const description = () => {
  const id = 'campo-' + (++uid);
  return `<div class="field"><label for="${id}">O que é o equipamento?</label><input id="${id}" name="descricao" maxlength="180" placeholder="Ex.: câmara fria, compressor" required></div>`;
};
const ratedPower = tipo => {
  const tipico = catalogo[tipo].tipico;
  return number('Potência por unidade (W), se souber', 'watts', {
    max: 1000000, step: 'any', required: false, placeholder: tipico ? `Típico: ${inteiro.format(tipico)}` : 'Ex.: 1500',
    tip: tipico ? `Está na etiqueta do aparelho. Em branco, usamos ${inteiro.format(tipico)} W, um valor típico.`
      : 'Está na etiqueta do aparelho. Sem ela, o item fica fora da conta e a equipe confirma com você.'
  });
};
const btu = [['9000', '9.000 BTU'], ['12000', '12.000 BTU'], ['18000', '18.000 BTU'], ['24000', '24.000 BTU'], ['30000+', '30.000 BTU ou mais']];
const options = {
  ar: () => select('Capacidade', 'btu', btu, { tip: 'Na etiqueta do aparelho. Quarto costuma ter 9.000 e sala, 12.000 ou 18.000.' })
    + select('É inverter?', 'inverter', [['nao-sei', 'Não sei'], ['sim', 'Sim'], ['nao', 'Não']], { placeholder: false, tip: 'Os modelos que não são inverter puxam mais energia.' })
    + `<div data-capacidade hidden>${number('Capacidade exata (BTU/h)', 'capacidadeBtu', { min: 30000, max: 1000000, required: false, placeholder: 'Ex.: 36000' })}</div>`,
  cooktop: () => number('Número de bocas', 'bocas', { value: 4, max: 20, stepper: true })
    + number('Potência total (W), se souber', 'watts', { max: 50000, required: false, placeholder: 'Ex.: 7200', tip: `Em branco, contamos ${inteiro.format(WATTS_POR_BOCA)} W por boca.` }),
  chuveiro: () => number('Potência por unidade (W)', 'watts', { value: 5500, max: 50000, tip: 'Vem na embalagem ou no próprio chuveiro. O mais comum é 5.500 W.' }),
  wallbox: () => select('Potência do carregador', 'kw', [['7.4', '7,4 kW (o mais comum)'], ['11', '11 kW (trifásico)'], ['22', '22 kW (trifásico)']], { placeholder: false, tip: 'Carregadores de 11 e 22 kW precisam de ligação trifásica.' }),
  luz: () => number('Lâmpadas ou luminárias', 'pontos', { min: 0, max: 100000, required: false, stepper: true })
    + number('Potência total (W), se souber', 'watts', { max: 1000000, step: 'any', required: false, tip: `Em branco, contamos ${WATTS_POR_PONTO} W por ponto, a referência usada em projeto.` }),
  tug: () => number('Tomadas comuns', 'tomadasGerais', { value: 0, min: 0, max: 10000, stepper: true, tip: 'Salas, quartos, banheiros e corredores.' })
    + number('Tomadas da cozinha e da área de serviço', 'tomadasCozinha', { value: 0, min: 0, max: 10000, stepper: true }),
  comercial: () => description(),
  outro: () => description()
};

function updateCapacity(row) {
  const capacity = row.querySelector('[data-capacidade]');
  if (!capacity) return;
  capacity.hidden = row.querySelector('[name="btu"]').value !== '30000+';
  capacity.querySelector('input').disabled = capacity.hidden;
}

function equipmentRows(group, changed) {
  const list = group.querySelector('.equipment-list');
  const empty = group.querySelector('[data-empty]');
  const chips = Object.fromEntries([...group.querySelectorAll('.chip')].map(chip => [chip.dataset.type, chip]));
  const refresh = chip => {
    const selected = !!list.querySelector(`[data-row="${chip.dataset.type}"]`);
    chip.setAttribute('aria-pressed', String(selected));
    chip.querySelector('span').textContent = selected ? '✓' : '+';
    empty.hidden = list.children.length > 0;
  };
  function add(type, { values = {}, note = '', focus = true } = {}) {
    const chip = chips[type];
    if (list.children.length >= 60) return;
    const row = document.createElement('article');
    row.className = 'equipment-row';
    row.dataset.row = type;
    const quantity = ['luz', 'tug'].includes(type) ? '' : number('Quantidade', 'quantidade', { value: 1, max: 1000, stepper: true });
    row.innerHTML = `<header><strong></strong><span class="row-load" data-row-load></span><span class="row-actions"><button type="button" class="text-button toggle-row" aria-pressed="false">Tirar da conta</button><button type="button" class="text-button remove-row">Remover</button></span></header><input type="hidden" name="incluir" value="sim">
      <div class="fields">${quantity}${Object.hasOwn(options, type) ? options[type]() : ''}${catalogo[type].placa ? ratedPower(type) : ''}</div>
      ${type === 'tug' ? '<p class="form-note">Conte as tomadas de parede. Equipamentos que você já marcou acima (chuveiro, ar, forno…) não precisam ser contados de novo.</p>' : ''}
      ${note ? `<p class="form-note row-note">${note}</p>` : ''}
      ${['ar', 'cooktop', 'chuveiro', 'wallbox', ...Object.keys(catalogo).filter(t => catalogo[t].placa)].includes(type) ? `<button type="button" class="text-button add-variant">+ Outro modelo de ${catalogo[type].nome.toLowerCase()}</button>` : ''}`;
    row.querySelector('strong').textContent = catalogo[type].nome;
    for (const [name, value] of Object.entries(values)) {
      const input = row.querySelector(`[name="${name}"]`);
      if (input) input.value = value;
    }
    // Simulação: tirar o item da conta sem apagar o que foi preenchido.
    const toggle = row.querySelector('.toggle-row');
    const setIncluded = included => {
      row.querySelector('[name="incluir"]').value = included ? 'sim' : 'nao';
      row.dataset.fora = String(!included);
      toggle.setAttribute('aria-pressed', String(!included));
      toggle.textContent = included ? 'Tirar da conta' : 'Pôr de volta na conta';
    };
    setIncluded(values.incluir !== 'nao');
    toggle.addEventListener('click', () => {
      setIncluded(row.dataset.fora === 'true');
      changed();
    });
    row.querySelector('.remove-row').addEventListener('click', () => {
      row.remove();
      refresh(chip);
      changed();
      chip.focus();
    });
    row.querySelector('.add-variant')?.addEventListener('click', () => add(type));
    list.append(row);
    updateCapacity(row);
    refresh(chip);
    if (focus) row.querySelector('.fields input, .fields select').focus();
    changed();
  }
  for (const chip of Object.values(chips)) {
    chip.addEventListener('click', () => {
      const row = list.querySelector(`[data-row="${chip.dataset.type}"]`);
      if (row) {
        row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return row.querySelector('.fields input, .fields select').focus({ preventScroll: true });
      }
      add(chip.dataset.type);
    });
  }
  return { add, has: type => !!list.querySelector(`[data-row="${type}"]`) };
}

function entries(section) {
  return Array.from(section.querySelectorAll('.equipment-row'), row => ({
    tipo: row.dataset.row,
    ...Object.fromEntries(Array.from(row.querySelectorAll('input:not(:disabled), select:not(:disabled)'), input => [input.name, input.value]))
  }));
}

async function jpeg(file, maxSide = 1600, maxBytes = 1_000_000) {
  if (file.size > 20_000_000) throw new Error('Escolha uma foto de até 20 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const result = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .8));
    if (result && result.size <= maxBytes) return result;
  } catch {
    throw new Error('A imagem não pôde ser aberta. Use JPEG, PNG ou WebP.');
  } finally {
    URL.revokeObjectURL(url);
  }
  throw new Error('Escolha uma imagem com resolução menor.');
}

// Foto do padrão: só imagem, até 1 MB. Conta de luz e planta: imagem (comprimida aqui) ou PDF de até 1,9 MB.
const fileRules = {
  foto: { side: 1600, bytes: 1_000_000, pdf: false, label: 'A foto do padrão' },
  conta: { side: 2000, bytes: 1_900_000, pdf: true, label: 'A conta de luz' },
  planta: { side: 2600, bytes: 1_900_000, pdf: true, label: 'A planta' }
};
async function prepareFile(name, file) {
  const rule = fileRules[name];
  if (file.type === 'application/pdf') {
    if (!rule.pdf) throw new Error('Para a foto do padrão, use JPEG, PNG ou WebP.');
    if (file.size > rule.bytes) throw new Error(`${rule.label} em PDF precisa ter até 1,9 MB. Se for maior, deixe em branco: a equipe pede depois.`);
    return file;
  }
  try {
    return await jpeg(file, rule.side, rule.bytes);
  } catch (error) {
    throw new Error(`${rule.label}: ${error.message.charAt(0).toLowerCase()}${error.message.slice(1)}`);
  }
}

// ---------- Leitura do resultado em português simples ----------

const ligacoes = { M: 'monofásica', D: 'bifásica', T: 'trifásica' };
const faixaTexto = faixa => `${faixa.categoria ? 'faixa ' + faixa.categoria + ', ' : ''}${faixa.amperes} A, até ${kw(faixa.limiteVA)}`;

function verdict(cmp, edp, ligacao) {
  const { atual, nova, motivo } = cmp;
  const sugestao = nova ? ` Para caber, a referência seria uma ligação ${ligacoes[nova.tipo]} (${faixaTexto(nova)}).` : '';
  const motivos = {
    escopo: ' É uma carga grande, acima das faixas comuns: a equipe dimensiona caso a caso.',
    trifasico: ' Na rede 120/240 V, passar para trifásico depende de haver equipamento trifásico. A equipe avalia.',
    distribuidora: ' A equipe confere as regras da sua distribuidora.',
    monofasico: ''
  };
  const extra = sugestao || motivos[motivo] || '';
  if (atual) {
    const padrao = `seu padrão de ${atual.amperes} A`;
    if (atual.situacao === 'folga') return `Cabe com folga. O ${padrao} comporta cerca de ${kw(atual.limiteVA)} e ainda sobram ${kw(atual.margemVA)}.`;
    if (atual.situacao === 'limite') return `Cabe, mas no limite. Sobram só ${kw(atual.margemVA)} no ${padrao} para novos equipamentos.`;
    if (atual.situacao === 'fases') return `Algum equipamento precisa de ligação trifásica, e a sua é ${ligacoes[atual.tipo]}.${extra} A equipe confirma na análise.`;
    return `Passa do que o ${padrao} comporta, em ${kw(-atual.margemVA)}.${extra} A equipe confirma na análise.`;
  }
  if (motivo === 'monofasico') return 'Para essas cargas, uma ligação monofásica costuma ser suficiente. A equipe confirma na análise.';
  if (nova) return `${ligacao === 'novo' ? '' : 'Ainda não dá para comparar com o seu padrão, porque falta o tipo de ligação ou o disjuntor. '}Para essas cargas, a referência é uma ligação ${ligacoes[nova.tipo]} (${faixaTexto(nova)}).`;
  if (motivo === 'escopo') return motivos.escopo.trim();
  return edp ? 'Informe o tipo de ligação e o disjuntor geral no passo 2 para comparar com o seu padrão.'
    : 'Informe o tipo de ligação e o disjuntor geral no passo 2 para ver quanto do seu padrão essas cargas usam.';
}

function technical(result, cmp, edp) {
  const linhas = [`Potência instalada: ${kw(result.instaladaW)}. Demanda estimada: ${decimal.format(result.demandaVA / 1000)} kVA (fator de potência 1,00).`];
  const { atual, nova } = cmp;
  if (atual) {
    linhas.push(`Padrão atual: ligação ${ligacoes[atual.tipo]}, ${faixaTexto(atual)}.`);
    if (atual.tetoCargaW) linhas.push(`Carga instalada: ${kw(result.instaladaW)} de até ${kw(atual.tetoCargaW)} usuais para a ligação ${ligacoes[atual.tipo]}.`);
  }
  if (nova) linhas.push(`Referência EDP: ${faixaTexto(nova)}.`);
  if (edp && cmp.redeAssumida) linhas.push('Considerando rede 127/220 V.');
  if (edp) linhas.push('Faixas da EDP, padrão técnico PT.DT.PDN.00068 V09.');
  return linhas.join(' ');
}

// ---------- Formulário em etapas ----------

const STEP = { objetivo: 0, padrao: 1, imovel: 2, existentes: 3, previstas: 4, contato: 5 };
const STORE = 'sungrid-levantamento-v1';
const NOT_STORED = new Set(['nome', 'email', 'telefone', 'envio']); // contato não fica guardado no aparelho

const order = document.querySelector('#order');
if (order) {
  const id = crypto.randomUUID();
  const sections = [...order.querySelectorAll('[data-step]')];
  const stepButtons = [...document.querySelectorAll('.stepper [data-goto]')];
  const progress = document.querySelector('.progress span');
  const back = order.querySelector('[data-back]');
  const next = order.querySelector('[data-next]');
  const box = order.querySelector('[data-demanda]');
  const total = box.querySelector('[data-demanda-total]');
  const meter = box.querySelector('[data-meter]');
  const meterFill = box.querySelector('[data-meter-fill]');
  const meterLabel = box.querySelector('[data-meter-label]');
  const verdictText = box.querySelector('[data-veredito]');
  const list = box.querySelector('[data-demanda-lista]');
  const bands = box.querySelector('[data-demanda-faixas]');
  const existingFields = order.querySelector('[data-entrada-existente]');
  const networkFields = order.querySelector('[data-rede-edp]');
  const breakerButtons = [...order.querySelectorAll('[data-ligacao]')];
  const goalBoxes = [...order.querySelectorAll('[name="objetivo"]')];
  const groups = Object.fromEntries([...order.querySelectorAll('[data-equipment]')].map(group => [group.dataset.equipment, equipmentRows(group, () => updateDemand())]));
  const blobs = {};
  let active = 0;
  let reached = 0;
  let updating = false;
  let prefilled = false;
  let goalsDone = new Set();
  let saveTimer;
  let discarded = false;
  let touched = false; // só salva depois que a pessoa mexe no formulário
  order.noValidate = true;

  const setText = (element, text) => { if (element.textContent !== text) element.textContent = text; };
  const goals = () => goalBoxes.filter(box => box.checked).map(box => box.value);

  function updateEntrance() {
    const ligacao = order.elements.ligacao.value;
    existingFields.hidden = ligacao === 'novo';
    for (const control of existingFields.querySelectorAll('select')) control.disabled = existingFields.hidden;
    networkFields.hidden = order.elements.distribuidora.value !== 'edp';
    for (const control of networkFields.querySelectorAll('select, input')) control.disabled = networkFields.hidden;
    for (const button of breakerButtons) button.setAttribute('aria-pressed', String(button.dataset.ligacao === ligacao));
  }

  function updateDemand() {
    const items = entries(order);
    const rows = [...order.querySelectorAll('.equipment-row')];
    rows.forEach((row, index) => {
      const item = items[index].incluir === 'nao' ? null : estimarItem(items[index]);
      row.dataset.incompleto = String(items[index].incluir !== 'nao' && !item);
      setText(row.querySelector('[data-row-load]'), items[index].incluir === 'nao' ? 'fora da conta'
        : item ? `${kw(item.instaladaW)}${item.estimado ? ' · típico' : ''}` : 'Faltam dados');
    });

    box.hidden = !items.length && active < STEP.existentes;
    if (box.hidden) return;
    const result = estimarDemanda(items);
    if (!result.detalhes.length && !result.pendencias.length) {
      box.dataset.estado = 'vazio';
      setText(total, '');
      meter.hidden = true;
      setText(verdictText, items.length ? 'Todos os itens estão fora da conta. Use “Pôr de volta na conta” para ver o resultado.'
        : 'Toque nos equipamentos acima para ver quanto do seu padrão de energia eles usam.');
      list.replaceChildren();
      setText(bands, '');
      return;
    }

    const fields = order.elements;
    const edp = fields.distribuidora.value === 'edp';
    const cmp = compararFaixas(result, {
      rede: fields.rede.disabled ? '' : fields.rede.value,
      ligacao: fields.ligacao.value,
      disjuntor: fields.disjuntor.disabled ? null : fields.disjuntor.value,
      equipamentoTrifasico: fields.equipamentoTrifasico.checked,
      distribuidora: fields.distribuidora.value
    });
    setText(total, kw(result.demandaVA));

    const situacao = cmp.atual?.situacao;
    box.dataset.estado = !situacao ? 'info' : situacao === 'fases' ? 'acima' : situacao;
    meter.hidden = !cmp.atual;
    if (cmp.atual) {
      const percent = Math.round(cmp.atual.uso * 100);
      meterFill.style.width = Math.min(100, percent) + '%';
      setText(meterLabel, `${percent}% da capacidade do seu padrão`);
    }
    const pendentes = result.pendencias.length ? ` ${result.pendencias.length === 1 ? 'Um item ainda está incompleto e ficou' : 'Alguns itens ainda estão incompletos e ficaram'} fora da conta.` : '';
    const fora = rows.filter(row => row.dataset.fora === 'true').length;
    const simulacao = fora ? ` Simulação sem ${fora === 1 ? 'o item que você tirou' : `os ${fora} itens que você tirou`} da conta.` : '';
    setText(verdictText, verdict(cmp, edp, fields.ligacao.value) + pendentes + simulacao);

    const maior = Math.max(...result.detalhes.map(item => item.demandaVA), 1);
    list.replaceChildren(...[...result.detalhes].sort((a, b) => b.demandaVA - a.demandaVA).slice(0, 6).map(item => {
      const li = document.createElement('li');
      const share = item.instaladaW ? Math.round(item.demandaVA / item.instaladaW * 100) : 100;
      li.innerHTML = '<span class="demand-name"></span><span class="demand-bar" aria-hidden="true"><i></i></span><span class="demand-value"></span>';
      li.querySelector('.demand-name').textContent = catalogo[item.tipo].nome + (item.estimado ? ' (típico)' : '');
      li.querySelector('i').style.width = Math.max(2, item.demandaVA / maior * 100) + '%';
      li.querySelector('.demand-value').textContent = share < 100 ? `${kw(item.demandaVA)} de ${kw(item.instaladaW)}` : kw(item.demandaVA);
      return li;
    }));
    setText(bands, technical(result, cmp, edp));
  }

  // Iluminação e tomadas a partir da área, uma vez, ao chegar ao passo "O que já existe".
  function prefillFromArea() {
    const area = Number(order.elements.area.value);
    if (prefilled || !(area > 0) || ['luz', 'tug'].some(type => groups.existentes.has(type) || groups.previstas.has(type))) return;
    prefilled = true;
    const comercial = order.elements.imovel.value === 'comercial';
    const note = `Preenchido pela área do imóvel (${inteiro.format(area)} m²). Ajuste se souber os números certos.`;
    groups.existentes.add('luz', { values: { pontos: Math.max(1, Math.ceil(area / 8)) }, note, focus: false });
    groups.existentes.add('tug', { values: { tomadasGerais: Math.max(1, Math.ceil(area / 2.8)), tomadasCozinha: comercial ? 0 : area < 100 ? 4 : 6 }, note, focus: false });
  }

  // O objetivo marcado no primeiro passo já prepara os passos seguintes, uma vez cada.
  function applyGoals(index) {
    const chosen = goals();
    if (index === STEP.padrao && chosen.includes('ligacao-nova') && !goalsDone.has('ligacao-nova') && !order.elements.ligacao.value) {
      goalsDone.add('ligacao-nova');
      order.elements.ligacao.value = 'novo';
      updateEntrance();
    }
    if (index !== STEP.previstas) return;
    for (const [goal, type, note] of [['carregador', 'wallbox', 'Incluído porque você quer instalar um carregador. Confira a potência.'], ['ar', 'ar', 'Incluído porque você quer colocar ar-condicionado. Escolha a capacidade.']]) {
      if (!chosen.includes(goal) || goalsDone.has(goal)) continue;
      goalsDone.add(goal);
      if (!groups.previstas.has(type) && !groups.existentes.has(type)) groups.previstas.add(type, { note, focus: false });
    }
  }

  function go(index, { quiet = false } = {}) {
    active = index;
    reached = Math.max(reached, index);
    showError(order, '');
    applyGoals(index);
    if (index === STEP.existentes) prefillFromArea();
    sections.forEach((section, i) => { section.hidden = i !== index; });
    stepButtons.forEach((button, i) => {
      const li = button.parentElement;
      li.classList.toggle('done', i < index);
      button.disabled = i > reached || i === index;
      if (i === index) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
    progress.style.width = ((index + 1) / sections.length * 100) + '%';
    back.hidden = index === 0;
    next.textContent = index === sections.length - 1 ? 'Enviar levantamento' : 'Continuar';
    updateDemand();
    save();
    if (quiet) return;
    sections[index].querySelector('h2').focus({ preventScroll: true });
    if (order.getBoundingClientRect().top < 85) order.scrollIntoView({ block: 'start' });
  }

  function validate(section) {
    const sectionGoals = section.querySelectorAll('[name="objetivo"]');
    if (sectionGoals.length) sectionGoals[0].setCustomValidity(goals().length ? '' : 'Marque pelo menos uma opção.');
    for (const row of section.querySelectorAll('.equipment-row')) {
      const pairs = { cooktop: ['bocas', 'watts', 'Informe o número de bocas ou a potência.'], luz: ['pontos', 'watts', 'Informe quantas lâmpadas ou a potência total.'],
        tug: ['tomadasGerais', 'tomadasCozinha', 'Informe pelo menos uma tomada.'] };
      const pair = pairs[row.dataset.row];
      if (pair) {
        const first = row.querySelector(`[name="${pair[0]}"]`);
        const second = row.querySelector(`[name="${pair[1]}"]`);
        first.setCustomValidity(Number(first.value) || Number(second.value) ? '' : pair[2]);
      }
    }
    const phone = section.querySelector('[name="telefone"]');
    if (phone) {
      const digits = phone.value.replace(/\D/g, '');
      phone.setCustomValidity(digits.length >= 10 && digits.length <= 13 ? '' : 'Informe um telefone com DDD.');
    }
    for (const input of section.querySelectorAll('input, select')) {
      if (!input.checkValidity()) {
        input.setAttribute('aria-invalid', 'true');
        return input.reportValidity();
      }
    }
    return true;
  }

  // ----- Salvar e continuar depois (só neste aparelho, sem dados de contato) -----
  function snapshot() {
    const fields = { objetivo: goals() };
    for (const element of order.elements) {
      if (!element.name || element.name === 'objetivo' || element.closest('.equipment-row') || element.type === 'file' || NOT_STORED.has(element.name)) continue;
      fields[element.name] = element.type === 'checkbox' ? element.checked : element.value;
    }
    return {
      v: 1, savedAt: Date.now(), active, reached, prefilled, goalsDone: [...goalsDone], fields,
      groups: Object.fromEntries(Object.keys(groups).map(name => [name, entries(order.querySelector(`[data-equipment="${name}"]`))])),
      files: Object.keys(fileRules).filter(name => order.elements[name].files.length)
    };
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (discarded || !touched) return;
      try { localStorage.setItem(STORE, JSON.stringify(snapshot())); } catch { /* armazenamento indisponível: segue sem salvar */ }
    }, 300);
  }
  function restore() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(STORE)); } catch { return false; }
    if (!saved || saved.v !== 1 || Date.now() - saved.savedAt > 30 * 86_400_000) return false;
    touched = true;
    const fields = saved.fields || {};
    for (const box of goalBoxes) box.checked = (fields.objetivo || []).includes(box.value);
    for (const name of ['ligacao', 'distribuidora']) if (typeof fields[name] === 'string') order.elements[name].value = fields[name];
    updateEntrance();
    for (const [name, value] of Object.entries(fields)) {
      const element = order.elements[name];
      if (['objetivo', 'ligacao', 'distribuidora'].includes(name) || !(element instanceof HTMLElement)) continue;
      if (name === 'indicacao' && element.value) continue; // o link do arquiteto prevalece
      if (element.type === 'checkbox') element.checked = !!value;
      else element.value = value;
    }
    for (const [name, items] of Object.entries(saved.groups || {})) {
      for (const { tipo, ...values } of items) if (groups[name] && Object.hasOwn(catalogo, tipo)) groups[name].add(tipo, { values, focus: false });
    }
    prefilled = !!saved.prefilled;
    goalsDone = new Set(saved.goalsDone || []);
    reached = Math.min(sections.length - 1, Number(saved.reached) || 0);
    updateEntrance();
    go(Math.min(reached, Number(saved.active) || 0), { quiet: true });
    const when = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(saved.savedAt);
    const banner = order.querySelector('[data-retomar]');
    banner.querySelector('[data-retomar-texto]').textContent = `Continuamos de onde você parou (salvo em ${when}).${saved.files?.length ? ' Os arquivos anexados precisam ser escolhidos de novo.' : ''}`;
    banner.hidden = false;
    return true;
  }
  order.querySelector('[data-recomecar]').addEventListener('click', () => {
    discarded = true;
    clearTimeout(saveTimer);
    localStorage.removeItem(STORE);
    window.location.reload();
  });

  // ----- Eventos -----
  order.addEventListener('click', event => {
    const qty = event.target.closest('.qty-button');
    if (qty) {
      const input = qty.parentElement.querySelector('input');
      const value = Number(input.value) || 0;
      const min = Number(input.min) || 0;
      input.value = Math.min(Number(input.max), Math.max(min, value + Number(qty.dataset.delta)));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const breaker = event.target.closest('[data-ligacao]');
    if (event.target.closest('.chip, .toggle-row, .remove-row, .add-variant')) { touched = true; save(); }
    if (breaker) {
      order.elements.ligacao.value = breaker.dataset.ligacao;
      order.elements.ligacao.removeAttribute('aria-invalid');
      order.elements.ligacao.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
  const refresh = event => {
    const target = event.target;
    touched = true;
    target.removeAttribute?.('aria-invalid');
    if (target.type === 'file') delete blobs[target.name];
    if (target.name === 'objetivo') goalBoxes[0].setCustomValidity('');
    const row = target.closest('.equipment-row');
    for (const input of row?.querySelectorAll('input') || []) input.setCustomValidity('');
    if (row && target.name === 'btu') updateCapacity(row);
    if (target.name === 'telefone') target.setCustomValidity('');
    updateEntrance();
    updateDemand();
    save();
  };
  order.addEventListener('input', refresh);
  order.addEventListener('change', refresh);
  updateEntrance();

  for (const button of stepButtons) button.addEventListener('click', () => { if (!updating) go(Number(button.dataset.goto)); });
  back.addEventListener('click', () => { if (!updating) go(active - 1); });
  order.addEventListener('submit', async event => {
    event.preventDefault();
    if (updating || !validate(sections[active])) return;
    showError(order, '');
    updating = true;
    next.disabled = true;
    try {
      for (const name of Object.keys(fileRules)) {
        const file = order.elements[name].files[0];
        if (file && !blobs[name]) blobs[name] = await prepareFile(name, file);
      }
      if (active < sections.length - 1) return go(active + 1);
      for (const [index, section] of sections.entries()) {
        section.hidden = false;
        const valid = [...section.querySelectorAll('input, select')].every(input => input.checkValidity()) && (index !== STEP.objetivo || goals().length > 0);
        section.hidden = index !== active;
        if (!valid) {
          go(index);
          return validate(section);
        }
      }
      const data = new FormData(order);
      for (const name of Object.keys(fileRules)) {
        data.delete(name);
        if (blobs[name]) data.set(name, blobs[name], name + (blobs[name].type === 'application/pdf' ? '.pdf' : '.jpg'));
      }
      for (const group of order.querySelectorAll('[data-equipment]')) data.set(group.dataset.equipment, JSON.stringify(entries(group)));
      data.set('envio', id);
      if (await send(order, data)) {
        discarded = true;
        clearTimeout(saveTimer);
        localStorage.removeItem(STORE);
      }
    } catch (error) {
      showError(order, error.message);
    } finally {
      updating = false;
      next.disabled = false;
    }
  });

  if (!restore()) go(0, { quiet: true });
}
