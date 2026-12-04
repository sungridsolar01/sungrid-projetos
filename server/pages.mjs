import { catalogo, grupos, objetivos } from '../public/assets/demanda.js';
import { comodos, detalhes, paredes, quadro, sistemas } from './planta-eletrica.mjs';
import { energiaSolar } from './energia-solar.mjs';

export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const icons = {
  plan: '<path d="M4 20V4h16z"/><path d="M8 12V8h4M4 16l2 2m2-6 2 2m2-6 2 2"/>',
  list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2m6 2V2M9 10h6m-6 4h6m-6 4h4"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 10-12h-7l1-8z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>'
};
const icon = name => `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const badge = name => `<span class="icon-box">${icon(name)}</span>`;
const brand = `<a class="brand" href="/" aria-label="Sungrid MRO, início"><img src="/assets/marca.svg" width="34" height="34" alt=""><span>Sungrid <small>MRO</small></span></a>`;
const button = (text, href, variant = 'primary') => `<a class="button ${variant}" href="${href}">${text}</a>`;
const tag = text => `<p class="eyebrow">${text}</p>`;
const nav = [['Início', '/'], ['Como funciona', '/como-funciona'], ['Energia solar', '/energia-solar'], ['Para arquitetos', '/arquitetos'], ['FAQ', '/faq'], ['Contato', '/contato']];
const legalNav = [['Privacidade', '/privacidade'], ['Termos', '/termos'], ['Cookies', '/cookies']];
const propertyTypes = [['residencial', 'Residencial'], ['comercial', 'Comercial']];
const homeAnchors = { '/como-funciona': '#processo', '/faq': '#duvidas' };

export function layout(path, title, content, { description, internal = false } = {}) {
  const current = href => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/')) ? ' aria-current="page"' : '';
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="${path === '/' ? '#22292C' : '#181E21'}">
  <meta name="description" content="${escape(description || 'Projetos elétricos residenciais e comerciais no estado de São Paulo. Envie seu levantamento ou indique um cliente pela Sungrid MRO.')}">
  ${internal ? '<meta name="robots" content="noindex, nofollow">' : ''}
  <title>${escape(title)} | Sungrid MRO</title>
  <link rel="icon" href="/assets/marca.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="preload" href="/assets/barlow-semi-condensed-600.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="stylesheet" href="/assets/site.css?v=18">
  ${path === '/energia-solar' ? '<link rel="stylesheet" href="/assets/solar.css?v=1"><script src="/assets/solar.js?v=1" type="module"></script>' : ''}
  <script src="/assets/site.js?v=8" type="module"></script>
  ${path === '/' ? '<script src="/assets/planta.js?v=4" type="module"></script><script src="/assets/instalacao.js?v=1" type="module"></script>' : ''}
</head>
<body${path === '/' ? ' class="home"' : ''}>
  <a class="skip" href="#conteudo">Ir para o conteúdo</a>
  <header class="header"><div class="wrap header-inner">
    ${brand}
    <button class="menu-toggle" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav id="menu" class="menu" aria-label="Navegação principal">${nav.map(([label, href]) => `<a href="${path === '/' ? homeAnchors[href] || href : href}"${current(href)}>${label}</a>`).join('')}</nav>
    ${path === '/' ? '<a class="button secondary" href="/pedir-projeto" data-project-link>Pedir projeto</a>' : button('Pedir projeto', '/pedir-projeto')}
  </div></header>
  <main id="conteudo">${content}</main>
  <footer class="footer"><div class="wrap">
    <div class="footer-top">
      <div>${brand}<p>Projetos elétricos residenciais e comerciais.<br>São José dos Campos, SP.</p></div>
      <nav aria-label="Links do rodapé">${nav.slice(1).map(([label, href]) => `<a href="${href}">${label}</a>`).join('')}<a href="https://sungridsolar.site/">Sungrid Solar</a></nav>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getUTCFullYear()} Sungrid MRO</span><nav aria-label="Informações do site">${legalNav.map(([label, href]) => `<a href="${href}">${label}</a>`).join('')}</nav></div>
  </div></footer>
</body>
</html>`;
}

const faq = [
  ['E se eu não souber o tipo de ligação, o disjuntor ou a bitola?', 'Selecione “Não sei” nos campos que você não conseguir preencher. O formulário mostra um desenho do padrão para ajudar, e você pode anexar uma foto dele e da conta de luz.'],
  ['Posso incluir equipamentos que ainda vou comprar?', 'Sim. O formulário tem uma etapa para os equipamentos existentes e outra para os que pretende acrescentar, como ar-condicionado, cooktop ou carregador veicular.'],
  ['Quais imóveis a Sungrid atende?', 'O serviço é voltado a imóveis residenciais e comerciais no estado de São Paulo.'],
  ['O que acontece depois do envio?', 'A equipe Sungrid analisa o levantamento e entra em contato pelos dados que você informar para combinar os próximos passos.'],
  ['Como uso um código de indicação?', 'Se você abrir o link que o arquiteto compartilhou, o código vem preenchido. Você também pode digitar o código no último passo do formulário.']
];
const questions = (limit = faq.length) => `<div class="questions">${faq.slice(0, limit).map(([q, a]) => `<details><summary>${q}<span aria-hidden="true"></span></summary><p>${a}</p></details>`).join('')}</div>`;

const steps = [
  ['list', 'Descreva o imóvel', 'Informe o padrão de entrada atual. Se tiver dúvidas, marque “Não sei” e anexe uma foto, se puder.'],
  ['bolt', 'Liste os equipamentos', 'Conte o que já usa e o que pretende acrescentar à instalação.'],
  ['check', 'Envie seu levantamento', 'Informe como podemos falar com você e envie os dados para a equipe Sungrid.']
];
const nextSteps = `<ol class="process-grid">${steps.map(([, title, copy]) => `<li><h3>${title}</h3><p>${copy}</p></li>`).join('')}</ol>`;
const processDetails = `<ol class="questions process-details">${steps.map(([, title, copy], index) => `
  <li><details name="etapas-do-projeto"${index === 0 ? ' open' : ''}>
    <summary><b class="process-number" aria-hidden="true">${String(index + 1).padStart(2, '0')}</b>${title}<span aria-hidden="true"></span></summary>
    <p>${copy}</p>
  </details></li>`).join('')}</ol>`;

// Planta elétrica interativa. Sem JavaScript, todos os pontos aparecem juntos.
const sistemasInfo = [
  ['luz', 'Iluminação', `${sistemas.luz.pontos.length} luminárias, da garagem ao jardim.`],
  ['tomada', 'Tomadas', `${sistemas.tomada.pontos.length} pontos de tomada. Cozinha, banheiros e área de serviço têm circuitos próprios.`],
  ['ar', 'Ar-condicionado', `${sistemas.ar.pontos.length} aparelhos, cada um com seu próprio disjuntor.`],
  ['cooktop', 'Cooktop', 'Um circuito só para o cooktop, da ilha até o quadro.'],
  ['forno', 'Forno', 'Fica perto do cooktop, mas em um circuito separado.'],
  ['lavadora', 'Lavadora', 'Circuito exclusivo na área de serviço.'],
  ['chuveiro', 'Chuveiro', '2 chuveiros elétricos, cada um com fio e disjuntor próprios.'],
  ['carro', 'Carro elétrico', 'Carregador na garagem, o equipamento de maior potência desta casa.'],
  ['bomba', 'Piscina', 'A bomba da piscina recebe energia por um circuito próprio.']
];
const simbolo = (id, x, y) => {
  const forma = id === 'luz' ? `<circle cx="${x}" cy="${y}" r="5.5"/><path d="m${x - 3.5} ${y - 3.5} 7 7m0-7-7 7"/>`
    : id === 'tomada' ? `<path d="M${x - 5} ${y + 4}h10l-5-9z"/>`
    : `<path d="m${x} ${y - 7} 7 7-7 7-7-7z"/>`;
  return `<g class="ip" data-x="${x}" data-y="${y}"><circle class="ip-halo" cx="${x}" cy="${y}" r="13"/>${forma}</g>`;
};
const installation = `
<section id="planta" class="wrap section installation" aria-labelledby="planta-title" data-instalacao>
  <div class="installation-copy">
    <h2 id="planta-title">A elétrica por trás da casa</h2>
    <p>Passe o mouse ou o dedo pela planta de exemplo. Cada equipamento mostra o caminho do fio até o quadro de energia.</p>
    <fieldset class="system-picker" data-instalacao-controles hidden><legend class="sr-only">Realçar na planta</legend>${sistemasInfo.map(([id, label, text]) => `<label><input type="radio" name="sistema" value="${id}" data-texto="${text}"><span>${label}</span></label>`).join('')}</fieldset>
  </div>
  <figure class="installation-figure">
    <svg viewBox="0 0 720 560" role="img" aria-label="Planta elétrica de uma casa térrea, com iluminação, tomadas e equipamentos ligados ao quadro de energia.">
      <path class="i-fine" d="${detalhes}"/><path class="i-walls" d="${paredes}"/>
      ${sistemasInfo.map(([id]) => `<g class="i-system" data-sistema="${id}"><path class="i-wire" pathLength="1" d="${sistemas[id].fios}"/>${sistemas[id].pontos.map(([x, y]) => simbolo(id, x, y)).join('')}</g>`).join('')}
      ${comodos.map(([name, x, y, minor]) => `<text class="i-room${minor ? ' i-room-minor' : ''}" x="${x}" y="${y}" text-anchor="middle">${name}</text>`).join('')}
      <rect class="i-board" x="${quadro[0] - 8}" y="${quadro[1] - 6}" width="16" height="12"/><text class="i-board-label" x="${quadro[0] + 13}" y="${quadro[1] + 5}">Quadro</text>
    </svg>
    <figcaption><span data-instalacao-texto aria-live="polite">Planta de exemplo de uma casa térrea.</span></figcaption>
  </figure>
</section>`;

const home = `
<section class="hero" aria-labelledby="hero-title"><div class="wrap">
  <div class="hero-grid">
    <div class="hero-copy">
      <h1 id="hero-title">Projeto<br> elétrico<span>.</span></h1>
      <p class="hero-lead">Para residências e comércios.</p>
      <p class="hero-description">Conte como você usa o imóvel hoje e o que pretende instalar. A Sungrid transforma esse levantamento em um projeto elétrico.</p>
      <div class="hero-actions"><a class="button primary" href="/pedir-projeto" data-project-link>Começar levantamento</a><span>Cerca de 10 min</span></div>
    </div>
    <figure class="plan-figure" data-plan>
      <div class="plan-toolbar">
        <span>Tipo de imóvel</span>
        <fieldset class="plan-picker" aria-label="Tipo de imóvel" data-plan-controls hidden>${propertyTypes.map(([value, label], index) => `<label><input type="radio" name="planta" value="${value}"${index === 0 ? ' checked' : ''}><span>${label}</span></label>`).join('')}</fieldset>
      </div>
      <div class="plan-stage">
        <img data-plan-fallback src="/assets/disjuntores.webp" width="1400" height="950" alt="Detalhe de um quadro de distribuição elétrica.">
        <canvas width="780" height="500" data-plan-canvas aria-hidden="true" hidden></canvas>
      </div>
      <figcaption><span data-plan-caption>Foto ilustrativa</span><a class="text-link plan-link" href="/pedir-projeto" data-project-link hidden>Usar no levantamento</a></figcaption>
    </figure>
  </div>
  <div class="hero-footer"><span>Atendimento no estado de São Paulo</span><a class="text-link" href="#processo">Como funciona o pedido</a></div>
</div>
</section>
<section id="processo" class="wrap section home-split" aria-labelledby="process-title">
  <div>
    <h2 id="process-title">Do levantamento<br> ao projeto</h2>
    <p>O levantamento leva cerca de 10 minutos. Depois do envio, nossa equipe analisa os dados e entra em contato.</p>
    <a class="text-link" href="/como-funciona">Conhecer o processo</a>
  </div>
  ${processDetails}
</section>
${installation}
<section class="wrap section partner-section" aria-labelledby="partner-title">
  <div class="partner-grid">
    <div class="partner-photo"><img src="/assets/disjuntores.webp" width="1400" height="950" loading="lazy" alt="Fileira de disjuntores em um quadro de distribuição."></div>
    <div class="partner-copy"><h2 id="partner-title">Para arquitetos</h2><p>Indique a Sungrid para um projeto residencial ou comercial. Seu cliente recebe um link para preencher o levantamento com o código da sua indicação.</p>${button('Conhecer a parceria', '/arquitetos', 'partner-button')}</div>
  </div>
</section>
<section id="duvidas" class="wrap section home-split home-faq" aria-labelledby="faq-title">
  <div><h2 id="faq-title">Dúvidas frequentes</h2><a class="text-link" href="/faq">Ver todas as dúvidas</a></div>${questions(3)}
</section>`;

const intro = (label, title, copy) => `<div class="page-intro">${tag(label)}<h1>${title}<span class="dot" aria-hidden="true">.</span></h1><p>${copy}</p></div>`;
const page = (label, title, copy, content) => `<section class="wrap page">${intro(label, title, copy)}${content}</section>`;
const panel = content => `<div class="panel">${content}</div>`;
const status = '<p class="form-status" aria-live="polite" tabindex="-1" hidden></p>';
const form = (kind, path, content) => `<form class="panel stack" data-submit="${kind}" action="${path}" method="post">${content}${status}</form>`;
const field = (label, name, attrs = '') => `<label class="field"><span>${label}</span><input name="${name}" ${attrs}></label>`;
const select = (label, name, options, attrs = 'required', selected = '') => `<label class="field"><span>${label}</span><select name="${name}" ${attrs}><option value="">Selecione</option>${options.map(([val, text]) => `<option value="${val}"${val === selected ? ' selected' : ''}>${text}</option>`).join('')}</select></label>`;
const contactFields = `<div class="fields">${field('Nome completo', 'nome', 'autocomplete="name" maxlength="120" required')}${field('E-mail', 'email', 'type="email" autocomplete="email" maxlength="180" required')}</div>`;
const privacy = `<p class="form-note">A Sungrid usa seus dados para atender a esta solicitação. Consulte a <a href="/privacidade" target="_blank" rel="noopener">política de privacidade</a>.</p>`;
const submit = label => `<div class="actions"><button class="button primary" type="submit">${label}</button></div>`;
const phone = field('Telefone com DDD', 'telefone', 'type="tel" autocomplete="tel" minlength="10" maxlength="24" required');

const stepsForm = ['Objetivo', 'Padrão de entrada', 'Imóvel', 'O que já existe', 'O que vai acrescentar', 'Contato'];
const upload = (name, title, text, accept) => `<label class="upload">${badge('upload')}<span><strong>${title}</strong><small>${text}</small><input name="${name}" type="file" accept="${accept}"></span></label>`;
const goals = `<fieldset class="goal-grid"><legend class="sr-only">O que você quer fazer</legend>${Object.entries(objetivos).map(([value, label]) => `<label class="goal"><input type="checkbox" name="objetivo" value="${value}"><span>${label}</span></label>`).join('')}</fieldset>`;

// Desenho do padrão: poste, ramal, caixa com medidor e disjuntor. Linha fina, sem preenchimento, como na prancheta da home.
const entranceSvg = `<svg class="entrance-drawing" viewBox="0 0 360 200" role="img" aria-labelledby="padrao-desenho">
  <title id="padrao-desenho">Desenho do padrão de entrada: o fio sai do poste da rua e chega a uma caixa no muro, com o medidor em cima e o disjuntor geral embaixo.</title>
  <path class="ed-line" d="M30 190V22M14 30h32"/><path class="ed-wire" d="M44 30C95 34 130 52 168 66"/>
  <rect class="ed-box" x="150" y="60" width="110" height="128" rx="4"/>
  <rect class="ed-line" x="165" y="74" width="80" height="46" rx="3"/><rect class="ed-line" x="178" y="84" width="54" height="14" rx="2"/>
  <text class="ed-small" x="205" y="112" text-anchor="middle">kWh</text>
  <rect class="ed-line" x="182" y="134" width="46" height="40" rx="3"/>
  <rect class="ed-accent" x="191" y="146" width="10" height="18" rx="2"/><rect class="ed-accent" x="209" y="146" width="10" height="18" rx="2"/>
  <path class="ed-leader" d="M245 97h22M228 154h39"/>
  <text class="ed-text" x="272" y="101">Medidor</text>
  <text class="ed-text" x="272" y="150">Disjuntor</text><text class="ed-text" x="272" y="165">geral</text>
  <text class="ed-small" x="30" y="16" text-anchor="middle" dy="-4">Poste</text>
</svg>`;
function breakerSvg(poles) {
  const width = 26, gap = 4, total = poles * width + (poles - 1) * gap, x0 = (120 - total) / 2;
  const body = Array.from({ length: poles }, (_, i) => {
    const x = x0 + i * (width + gap);
    return `<rect class="bk-body" x="${x}" y="8" width="${width}" height="88" rx="3"/><text class="bk-label" x="${x + width / 2}" y="24" text-anchor="middle">C63</text><rect class="bk-handle" x="${x + 7}" y="40" width="12" height="32" rx="2"/>`;
  }).join('');
  const tie = poles > 1 ? `<rect class="bk-tie" x="${x0 + 7}" y="53" width="${total - 14}" height="6" rx="2"/>` : '';
  return `<svg viewBox="0 0 120 104" aria-hidden="true">${body}${tie}</svg>`;
}
const breakers = [['monofasico', 1, 'Monofásica'], ['bifasico', 2, 'Bifásica'], ['trifasico', 3, 'Trifásica']];
const entranceGuide = `<figure class="entrance-guide">
  <div class="entrance-map">${entranceSvg}<figcaption>Abra a caixa do padrão e olhe o disjuntor geral, logo abaixo do medidor.</figcaption></div>
  <div class="breaker-pick"><p>Toque no desenho parecido com o seu disjuntor:</p><div class="breaker-options">${breakers.map(([value, poles, label]) => `<button type="button" class="breaker-option" data-ligacao="${value}" aria-pressed="false">${breakerSvg(poles)}<span>${poles} alavanca${poles > 1 ? 's' : ''}</span><b>${label}</b></button>`).join('')}</div><p class="hint">O número na alavanca é a corrente do disjuntor: “C63” quer dizer 63 A.</p></div>
</figure>`;
const step = (index, title, desc, content) => `<section class="form-step" data-step="${index}"${index > 0 ? ' hidden' : ''}><h2 tabindex="-1">${title}</h2><p class="step-note">${desc}</p>${content}</section>`;
const hint = text => `<small class="hint">${text}</small>`;
const help = (label, name, options, { tip = '', attrs = 'required', selected = '', placeholder = 'Selecione' } = {}) =>
  `<label class="field"><span>${label}</span><select name="${name}" ${attrs}>${placeholder ? `<option value="">${placeholder}</option>` : ''}${options.map(([val, text]) => `<option value="${val}"${val === selected ? ' selected' : ''}>${text}</option>`).join('')}</select>${tip ? hint(tip) : ''}</label>`;
const amps = [25, 32, 40, 50, 63, 70, 80, 90, 100, 125, 150, 175, 200, 225, 250, 300, 350].map(a => [String(a), `${a} A`]);
const cables = [6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240].map(s => [String(s), `${s} mm²`]);
const equipment = (name, empty) => `<div class="equipment" data-equipment="${name}">${Object.entries(grupos).map(([group, title]) => `<div class="chip-group"><h3>${title}</h3><div class="chips">${Object.entries(catalogo).filter(([, info]) => info.grupo === group).map(([type, info]) => `<button type="button" class="chip" data-type="${type}" aria-pressed="false"><span aria-hidden="true">+</span>${info.nome}</button>`).join('')}</div></div>`).join('')}<div class="equipment-list" aria-live="polite"></div><p class="form-note" data-empty>${empty}</p></div>`;

function order(referral, propertyType) {
  return `<section class="wrap page form-page">${intro('Levantamento do imóvel', 'Pedir projeto', 'Conte o que já existe e o que você quer instalar. Enquanto você preenche, mostramos quanto do seu padrão de energia isso usa. Leva cerca de 10 minutos.')}
  <div class="form-progress"><ol class="stepper" aria-label="Etapas do levantamento">${stepsForm.map((label, index) => `<li ${index === 0 ? 'aria-current="step"' : ''}><button type="button" data-goto="${index}" disabled><span>${String(index + 1).padStart(2, '0')}</span><b>${label}</b></button></li>`).join('')}</ol>
  <div class="progress" aria-hidden="true"><span></span></div></div>
  <form class="panel order-form" id="order" action="/api/projetos" method="post" enctype="multipart/form-data">
    <div class="resume-banner" data-retomar hidden><p data-retomar-texto></p><button type="button" class="text-button" data-recomecar>Começar do zero</button></div>
    ${step(0, 'O que você quer fazer?', 'Marque tudo o que se aplica. Assim já deixamos o formulário pronto para o seu caso.', goals)}
    ${step(1, 'Como é o padrão de entrada hoje?', 'O padrão é a caixa onde fica o medidor de energia, na frente do imóvel. Se não souber alguma resposta, escolha “Não sei”: a equipe confere depois.', `
      ${entranceGuide}
      <div class="fields">${help('Tipo de ligação', 'ligacao', [['monofasico', 'Monofásica'], ['bifasico', 'Bifásica'], ['trifasico', 'Trifásica'], ['novo', 'Ainda não tem padrão (ligação nova)'], ['nao-sei', 'Não sei']], { tip: 'Conte as alavancas do disjuntor geral: 1 = monofásica, 2 = bifásica, 3 = trifásica. O desenho acima ajuda.' })}
      ${help('Distribuidora de energia', 'distribuidora', [['edp', 'EDP São Paulo'], ['cpfl', 'CPFL'], ['enel', 'Enel'], ['outra', 'Outra'], ['nao-sei', 'Não sei']], { tip: 'O nome aparece na conta de luz.' })}</div>
      <div class="fields" data-entrada-existente>
        ${help('Disjuntor geral', 'disjuntor', [...amps, ['nao-sei', 'Não sei']], { tip: 'É o número impresso na alavanca. Exemplo: “C63” quer dizer 63 A.' })}
        ${help('Espessura do fio de entrada', 'cabo', [['nao-sei', 'Não sei'], ...cables], { tip: 'Opcional. Vem escrita na capa do fio que chega ao disjuntor.', placeholder: '' })}
      </div>
      <div class="fields" data-rede-edp hidden>
        ${help('Tensão da rede no endereço', 'rede', [['220', '127/220 V (a mais comum)'], ['240', '120/240 V'], ['nao-sei', 'Não sei']], { attrs: 'required disabled', selected: 'nao-sei', placeholder: '', tip: 'Se não souber, consideramos 127/220 V.' })}
        <label class="checkbox"><input type="checkbox" name="equipamentoTrifasico" disabled> Tenho ou vou ter equipamento trifásico (ex.: motor industrial, forno comercial)</label>
      </div>
      <div class="upload-pair">
        ${upload('foto', 'Foto do padrão de entrada', 'Opcional, mas ajuda muito. Fotografe a caixa aberta, com o disjuntor visível.', 'image/jpeg,image/png,image/webp')}
        ${upload('conta', 'Conta de luz', 'Opcional. Foto ou PDF de até 1,9 MB. Mostra a distribuidora, o consumo e o número da instalação.', 'image/jpeg,image/png,image/webp,application/pdf')}
      </div>
    `)}
    ${step(2, 'Como é o imóvel?', 'A área ajuda a preencher iluminação e tomadas no próximo passo. Você pode ajustar depois.', `
      <div class="fields">${select('Tipo de imóvel', 'imovel', propertyTypes, 'required', propertyType)}${field('Área aproximada (m²)', 'area', 'type="number" inputmode="decimal" min="1" max="1000000" step="any" placeholder="Ex.: 120" required')}</div>
      ${field('Cidade no estado de São Paulo', 'cidade', 'autocomplete="address-level2" maxlength="100" required')}
      ${upload('planta', 'Planta do imóvel', 'Opcional. PDF ou foto de até 1,9 MB. Se o arquivo for maior, a equipe pede depois.', 'image/jpeg,image/png,image/webp,application/pdf')}
    `)}
    ${step(3, 'O que o imóvel já tem?', 'Toque nos equipamentos que existem hoje. Onde pedirmos potência e você não souber, deixe em branco: usamos um valor típico.', equipment('existentes', 'Sem equipamentos ainda? Pode avançar.'))}
    ${step(4, 'O que você quer acrescentar?', 'Inclua o que pretende instalar, mesmo que ainda não tenha comprado. Use “Tirar da conta” para simular sem um item. Veja abaixo, em tempo real, se cabe no seu padrão.', equipment('previstas', 'Não vai acrescentar nada? Pode avançar.'))}
    ${step(5, 'Como podemos falar com você?', 'A equipe analisa o levantamento e entra em contato para seguir com o projeto.', `${contactFields}<div class="fields">${phone}${field('Código do arquiteto (opcional)', 'indicacao', `maxlength="32" autocomplete="off" value="${escape(referral)}"`)}</div>${privacy}`)}
    <section class="demand-box" aria-labelledby="demanda-titulo" data-demanda data-estado="vazio" hidden>
      <div class="demand-total"><span><strong id="demanda-titulo">Potência estimada</strong><small>O que pode estar ligado ao mesmo tempo</small></span><output data-demanda-total></output></div>
      <div class="meter" data-meter hidden><div class="meter-track"><span data-meter-fill></span><i class="meter-mark" aria-hidden="true"></i></div><span class="meter-label" data-meter-label></span></div>
      <p class="demand-verdict" aria-live="polite" data-veredito></p>
      <details class="demand-details">
        <summary>O que mais pesa e como calculamos</summary>
        <ol class="demand-list" data-demanda-lista></ol>
        <p class="demand-bands" data-demanda-faixas></p>
        <p class="form-note">Somamos a potência de cada equipamento. Iluminação e tomadas comuns entram com 24%, porque quase nunca ficam todas ligadas ao mesmo tempo. Chuveiros entram com 90% e bomba de piscina com 75%. É uma estimativa preliminar: a equipe confere o padrão, os fios, as fases e a geração solar, se houver.</p>
      </details>
    </section>
    ${status}
    <div class="form-actions"><button class="button secondary" type="button" data-back hidden>Voltar</button><button class="button primary" type="submit" data-next>Continuar</button></div>
  </form><noscript><p>Ative o JavaScript para preencher o formulário em etapas.</p></noscript></section>`;
}

const deliverables = `<ol class="deliverables">${[
  ['ART', 'Anotação de Responsabilidade Técnica: o registro, no CREA-SP, do engenheiro que responde pelo projeto.'],
  ['Memorial descritivo e de cálculo', 'O documento que explica as cargas, os cálculos e o dimensionamento da instalação.'],
  ['Diagrama unifilar', 'O desenho que mostra como a energia sai do padrão e chega a cada circuito do quadro.'],
  ['Pedido de aprovação na distribuidora', 'A Sungrid encaminha o projeto para análise da concessionária de energia.']
].map(([title, text]) => `<li><strong>${title}</strong><span>${text}</span></li>`).join('')}</ol>`;

function confirmation(title, text, extra = '') {
  return `<section class="wrap page confirm"><div class="panel">${badge('check')}<h1>${title}</h1><p>${text}</p>${extra}<div class="actions">${button('Voltar ao início', '/', 'secondary')}</div></div></section>`;
}

const pages = {
  '/': ['Projetos elétricos residenciais e comerciais', () => home],
  '/como-funciona': ['Como funciona', () => page('Do imóvel ao projeto', 'Como funciona', 'Conte quais equipamentos o imóvel precisa atender. A partir do seu levantamento, a equipe Sungrid segue com o projeto elétrico.', `${nextSteps}<section class="panel prose"><h2>Já trabalha com um arquiteto?</h2><p>Se o arquiteto indicou a Sungrid, abra o link que ele enviou ou informe o código no fim do levantamento.</p><div class="actions">${button('Pedir projeto', '/pedir-projeto')}${button('Para arquitetos', '/arquitetos', 'secondary')}</div></section>`)],
  '/energia-solar': ['Energia solar: calculadora e estudo de telhado', () => energiaSolar, 'Calcule placas, potência e valor do seu sistema de energia solar em São Paulo. Arquitetos podem estudar a orientação do telhado, o sol e a sombra.'],
  '/pedir-projeto': ['Pedir projeto', url => order(url.searchParams.get('indicacao')?.slice(0, 32) || '', url.searchParams.get('tipo'))],
  '/pedir-projeto/enviado': ['Pedido enviado', () => confirmation('Pedido enviado', 'Recebemos o seu levantamento. Nossa equipe vai analisar as informações e entrar em contato, e você receberá um orçamento para a elaboração do projeto com:', deliverables)],
  '/arquitetos': ['Para arquitetos', () => page('Parceria com arquitetos', 'Indique a Sungrid ao seu cliente', 'Compartilhe um link de indicação para que seu cliente envie o levantamento do imóvel e dos equipamentos diretamente à nossa equipe.', `<div class="actions">${button('Indicar cliente', '/arquitetos/indicar')}${button('Consultar estimativa', '/arquitetos/estimativa', 'secondary')}</div><ol class="process-grid architect-steps"><li><h3>Gere sua indicação</h3><p>Informe seu nome e e-mail profissional para ter acesso ao código.</p></li><li><h3>Compartilhe o link</h3><p>O cliente abre o formulário com o código já preenchido.</p></li><li><h3>O cliente envia o pedido</h3><p>A equipe recebe o levantamento vinculado à sua indicação.</p></li></ol>`)],
  '/arquitetos/estimativa': ['Estimativa para arquitetos', () => page('Para arquitetos', 'Estimativa de projeto e comissão', 'Consulte a equipe Sungrid sobre o custo do projeto e as condições da indicação.', panel(`<h2>Envie os dados básicos do projeto</h2><p>Informe a cidade, o tipo de imóvel e a área aproximada para contextualizar sua consulta.</p><div class="actions">${button('Consultar a Sungrid', '/contato?assunto=estimativa')}${button('Indicar cliente', '/arquitetos/indicar', 'secondary')}</div>`))],
  '/arquitetos/indicar': ['Indicar cliente', () => page('Para arquitetos', 'Indicar cliente', 'Preencha seus dados profissionais para gerar um link. Você poderá compartilhá-lo diretamente com seu cliente.', form('referral', '/api/indicacoes', `${contactFields}${field('Escritório (opcional)', 'escritorio', 'autocomplete="organization" maxlength="120"')}${privacy}${submit('Gerar link de indicação')}`))],
  '/arquitetos/enviado': ['Indicação enviada', url => {
    const code = url.searchParams.get('codigo');
    if (!code || !/^SG-[A-F0-9]{12}$/.test(code)) return confirmation('Indicação', 'Gere um link para compartilhar com seu cliente.', button('Gerar indicação', '/arquitetos/indicar'));
    const link = new URL('/pedir-projeto?indicacao=' + code, url).href;
    return confirmation('Indicação enviada', 'Use o link abaixo para compartilhar o formulário com seu cliente.', `<label class="field confirmation-link"><span>Código ${escape(code)}</span><input id="ref-link" value="${escape(link)}" readonly></label><div class="actions"><button class="button primary" type="button" data-copy="ref-link">Copiar link</button><a class="button secondary" href="/pedir-projeto?indicacao=${escape(code)}">Abrir formulário</a></div><p class="form-note" data-copy-status aria-live="polite"></p>`);
  }],
  '/faq': ['Dúvidas frequentes', () => page('Perguntas sobre o serviço', 'Dúvidas frequentes', 'Entenda como preencher o levantamento e começar seu projeto com a Sungrid MRO.', questions())],
  '/contato': ['Contato', url => page('Sungrid MRO', 'Fale com a Sungrid', 'Envie uma mensagem à equipe de projetos elétricos. Atendemos imóveis no estado de São Paulo.', form('contact', '/api/contato', `${contactFields}${field('Assunto', 'assunto', `required maxlength="120" value="${url.searchParams.get('assunto') === 'estimativa' ? 'Estimativa de projeto e comissão' : ''}"`)}<label class="field"><span>Mensagem</span><textarea name="mensagem" rows="5" maxlength="3000" required></textarea></label>${privacy}${submit('Enviar mensagem')}`))],
  '/contato/enviado': ['Mensagem enviada', () => confirmation('Mensagem enviada', 'Recebemos sua mensagem. A equipe Sungrid pode responder pelo e-mail informado.')],
  '/privacidade': ['Privacidade', () => page('Dados pessoais', 'Privacidade', 'Como a Sungrid MRO trata as informações que você envia pelos formulários.', panel(`<div class="prose"><h2>Dados que recebemos</h2><p>Os formulários coletam seus dados de contato, as informações do imóvel e dos equipamentos, a foto opcional do padrão de entrada e o código de indicação, quando informado. Na área de arquitetos, a Sungrid recebe seus dados profissionais para gerar o código.</p><h2>Como usamos os dados</h2><p>A Sungrid utiliza as informações para analisar pedidos de projeto, responder a mensagens e vincular indicações aos pedidos. A equipe de atendimento acessa as informações necessárias para atender a solicitação.</p><h2>Solicitações sobre seus dados</h2><p>Para pedir acesso, correção ou exclusão das informações, use o <a href="/contato">formulário de contato</a>.</p></div>`))],
  '/termos': ['Termos de uso', () => page('Informações do site', 'Termos de uso', 'Condições para usar os formulários da Sungrid MRO.', panel(`<div class="prose"><h2>Pedidos de projeto</h2><p>O envio do levantamento é uma solicitação de contato. A contratação depende da proposta acordada com a Sungrid.</p><h2>Informações e anexos</h2><p>Preencha o formulário com dados corretos e envie somente arquivos que você pode compartilhar.</p><h2>Indicação de clientes</h2><p>O código associa o levantamento à indicação. Para combinar condições comerciais, consulte a Sungrid.</p></div>`))],
  '/cookies': ['Cookies', () => page('Informações do site', 'Cookies', 'Informações sobre o uso de cookies e serviços externos.', panel(`<div class="prose"><h2>Funcionamento do site</h2><p>O site não usa cookies de publicidade ou medição de tráfego. A hospedagem pode usar cookies técnicos para autenticar o acesso. O painel interno usa um cookie de sessão após a autenticação.</p><h2>Fontes</h2><p>Os arquivos de fontes tipográficas são carregados pelo serviço Google Fonts.</p></div>`))]
};

export function publicPage(path, url) {
  const entry = Object.hasOwn(pages, path) ? pages[path] : null;
  if (entry) return layout(path, entry[0], entry[1](url), { description: entry[2] });
  return layout(path, 'Página não encontrada', confirmation('Página não encontrada', 'Volte ao início para acessar os serviços da Sungrid.'));
}

export const hasPublicPage = path => Object.hasOwn(pages, path);
export const panelPage = (title, copy, content) => layout('/equipe', title, page('Área da equipe', title, copy, content), { internal: true });
