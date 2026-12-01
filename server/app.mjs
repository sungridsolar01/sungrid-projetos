import { catalog, relatorio } from './catalog.mjs';
import { escape, hasPublicPage, panelPage, publicPage } from './pages.mjs';
import { anexos, attachments, imageBytes, InvalidInput, person, project, string } from './validation.mjs';
import { objetivos } from '../public/assets/demanda.js';

const privateHeaders = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const baseHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; form-action 'self'; object-src 'none'; base-uri 'self'"
};
const html = (body, status = 200, headers) => new Response(body, { status, headers: { ...baseHeaders, 'Content-Type': 'text/html; charset=utf-8', ...headers } });
const json = (body, status = 200) => Response.json(body, { status, headers: { ...baseHeaders, ...privateHeaders } });
const redirectTo = (location, headers) => new Response(null, { status: 303, headers: { Location: location, ...privateHeaders, ...headers } });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const referralPattern = /^SG-[A-F0-9]{12}$/;
const encoder = new TextEncoder();
const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
const digits = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

function sameOrigin(request, url) {
  const origin = request.headers.get('Origin');
  return request.headers.get('Sec-Fetch-Site') !== 'cross-site' && (!origin || origin === url.origin);
}

async function formData(request, limit) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!/^(multipart\/form-data|application\/x-www-form-urlencoded)(?:;|$)/i.test(contentType)) {
    throw new InvalidInput('Formato de envio inválido.');
  }
  if (Number(request.headers.get('Content-Length')) > limit) throw new InvalidInput('O envio excede o tamanho permitido.');
  const chunks = [];
  let size = 0;
  const reader = request.body?.getReader();
  if (!reader) throw new InvalidInput('O envio está vazio.');
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new InvalidInput('O envio excede o tamanho permitido.');
    }
    chunks.push(value);
  }
  try {
    return await new Response(new Blob(chunks), { headers: { 'Content-Type': contentType } }).formData();
  } catch {
    throw new InvalidInput('O formulário não pôde ser lido. Tente novamente.');
  }
}

function success(request, path) {
  return request.headers.get('Accept')?.includes('application/json') ? json({ redirect: path }, 201) : redirectTo(path);
}

function fail(request, status, error) {
  if (request.headers.get('Accept')?.includes('application/json')) return json({ error }, status);
  return html(panelPage('Envio indisponível', error, '<p><a href="/">Voltar ao início</a></p>'), status, privateHeaders);
}

async function post(request, env, url) {
  const path = url.pathname;
  if (!sameOrigin(request, url)) return fail(request, 403, 'Origem de envio inválida.');
  if (!env.DB) return fail(request, 503, 'O atendimento está indisponível no momento. Tente novamente mais tarde.');
  try {
    // Projeto: foto (até 1 MB) + conta de luz e planta (até 1,9 MB cada) + dados.
    const data = await formData(request, path === '/api/projetos' ? 5_000_000 : 20_000);
    if (path === '/api/indicacoes') {
      const { nome, email } = person(data);
      const studio = string(data, 'escritorio', 'escritório', 120, true);
      const code = 'SG-' + hex(crypto.getRandomValues(new Uint8Array(6))).toUpperCase();
      const date = new Date().toISOString();
      await env.DB.prepare('INSERT INTO referrals (code, created_at, name, email, studio) VALUES (?, ?, ?, ?, ?) ON CONFLICT(email, studio) DO NOTHING').bind(code, date, nome, email, studio).run();
      const existing = await env.DB.prepare('SELECT code FROM referrals WHERE email = ? AND studio = ?').bind(email, studio).first();
      return success(request, '/arquitetos/enviado?codigo=' + existing.code);
    }

    const existingId = data.get('envio');
    const id = typeof existingId === 'string' && uuid.test(existingId) ? existingId : crypto.randomUUID();
    let payload, report = null, photo = null, files = [];
    const kind = path === '/api/projetos' ? 'projeto' : 'contato';
    if (kind === 'projeto') {
      payload = project(data);
      if (payload.indicacao && !await env.DB.prepare('SELECT code FROM referrals WHERE code = ?').bind(payload.indicacao).first()) {
        throw new InvalidInput('Código de indicação não encontrado. Confira o código ou deixe o campo em branco.');
      }
      report = JSON.stringify(relatorio(payload));
      photo = await imageBytes(data);
      files = await attachments(data);
    } else {
      payload = { ...person(data), assunto: string(data, 'assunto', 'assunto', 120), mensagem: string(data, 'mensagem', 'mensagem', 3000) };
    }
    await env.DB.prepare('INSERT INTO submissions (id, created_at, kind, payload, report, photo) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
      .bind(id, new Date().toISOString(), kind, JSON.stringify(payload), report, photo?.buffer ?? null).run();
    for (const file of files) {
      await env.DB.prepare('INSERT INTO attachments (submission_id, kind, content_type, data) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING')
        .bind(id, file.kind, file.type, file.bytes.buffer).run();
    }
    return success(request, kind === 'projeto' ? '/pedir-projeto/enviado' : '/contato/enviado');
  } catch (error) {
    if (error instanceof InvalidInput) return fail(request, 422, error.message);
    console.error('Falha ao registrar solicitação:', error.name);
    return fail(request, 503, 'Não foi possível registrar o envio. Tente novamente em instantes.');
  }
}

async function signature(secret, content) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(content))));
}

function equal(a, b) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

function cookie(value, url, duration) {
  return `sungrid_equipe=${value}; Path=/equipe; HttpOnly; SameSite=Strict; Max-Age=${duration}${url.protocol === 'https:' ? '; Secure' : ''}`;
}

async function haveSession(request, secret) {
  const token = /(?:^|;\s*)sungrid_equipe=(\d{13})\.([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('Cookie') || '');
  return !!token && Number(token[1]) > Date.now() && equal(token[2], await signature(secret, token[1]));
}

const loginForm = `<form action="/equipe" method="post" class="panel stack">
  <label class="field"><span>Chave de acesso</span><input type="password" name="chave" autocomplete="current-password" maxlength="256" required></label>
  <div class="actions"><button type="submit" class="button primary">Entrar</button></div>
</form>`;
const team = (title, text, content, status = 200) => html(panelPage(title, text, content), status, privateHeaders);
const stamp = value => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(value));
const leave = '<form class="records-nav" action="/equipe/sair" method="post"><button class="button secondary" type="submit">Sair do painel</button></form>';
const back = '<p class="records-nav"><a href="/equipe">Voltar às solicitações</a></p>';
const names = { monofasico: 'Monofásico', bifasico: 'Bifásico', trifasico: 'Trifásico', novo: 'Ligação nova', 'nao-sei': 'Não sei', residencial: 'Residencial', comercial: 'Comercial', edp: 'EDP', cpfl: 'CPFL', enel: 'Enel', outra: 'Outra', sim: 'Sim', nao: 'Não' };
const human = value => names[value] || value;
const format = (value, unit) => value == null ? 'Não sei' : `${digits.format(value)} ${unit}`;

function displayLoads(loads) {
  if (!loads.length) return '<p>Nenhum equipamento informado.</p>';
  return '<ul>' + loads.map(load => {
    const details = [];
    if (load.quantidade) details.push(load.quantidade + ' un.');
    if (load.btu) details.push((load.capacidadeBtu || load.btu) + ' BTU, inverter ' + human(load.inverter).toLowerCase());
    if (load.bocas) details.push(load.bocas + ' bocas');
    if (load.watts) details.push(format(load.watts, 'W'));
    if (load.kw) details.push(format(Number(load.kw), 'kW'));
    if (load.pontos) details.push(load.pontos + ' pontos');
    if (load.luzArea) details.push(format(load.luzArea, 'm²'));
    if (load.tomadasGerais) details.push(`${load.tomadasGerais} tomadas gerais`);
    if (load.tomadasCozinha) details.push(`${load.tomadasCozinha} tomadas de cozinha`);
    if (load.descricao) details.push(load.descricao);
    if (load.incluir === 'nao') details.push('fora da conta: o cliente tirou na simulação');
    return `<li>${escape(catalog[load.tipo])} · ${escape(details.join(' · '))}</li>`;
  }).join('') + '</ul>';
}

function projectDetail(row, payload, referral, files = []) {
  const { padrao, imovel } = payload;
  const result = JSON.parse(row.report);
  const goals = (payload.objetivos || []).map(goal => objetivos[goal] || goal);
  return `<div class="panel record-data">
    <h2>Levantamento</h2>
    ${goals.length ? `<h3>O que o cliente quer fazer</h3><p>${goals.map(escape).join(' · ')}</p>` : ''}
    ${files.length ? `<h3>Anexos</h3><ul>${files.map(file => `<li><a href="/equipe/pedidos/${row.id}/${file.kind}">${escape(anexos[file.kind][0].toUpperCase() + anexos[file.kind].slice(1))}</a> · ${file.content_type === 'application/pdf' ? 'PDF' : 'imagem'}</li>`).join('')}</ul>` : ''}
    <h3>Imóvel e contato</h3>
    <p>${escape(payload.nome)} · ${escape(payload.email)} · ${escape(payload.telefone)}<br>${escape(imovel.cidade)} · ${escape(human(imovel.tipo))} · ${format(imovel.area, 'm²')} · ${escape(human(imovel.distribuidora))}</p>
    ${referral ? `<p>Indicação ${escape(referral.code)} · ${escape(referral.name)} · ${escape(referral.email)}${referral.studio ? ' · ' + escape(referral.studio) : ''}</p>` : ''}
    <h3>Padrão de entrada informado</h3>
    <p>${escape(human(padrao.ligacao))} · Disjuntor ${format(padrao.disjuntor, 'A')} · Cabo ${format(padrao.cabo, 'mm²')}</p>
    ${['220', '240'].includes(padrao.rede) ? `<p>Tensão fase-fase informada: ${format(padrao.rede, 'V')}${padrao.equipamentoTrifasico ? ' · Equipamento trifásico informado' : ''}</p>` : ''}
    ${row.has_photo ? `<figure class="record-photo"><a href="/equipe/pedidos/${row.id}/foto"><img src="/equipe/pedidos/${row.id}/foto" alt="Foto do padrão de entrada anexada ao pedido"></a></figure>` : ''}
    <h3>Equipamentos existentes</h3>${displayLoads(payload.existentes)}
    <h3>Equipamentos previstos</h3>${displayLoads(payload.previstas)}
    <h3>Cálculo preliminar das cargas com regra</h3>
    <dl class="metrics"><div><dt>Potência instalada</dt><dd>${format(result.instaladaVA, 'VA eq.')}</dd></div><div><dt>Demanda</dt><dd>${format(result.demandaVA, 'VA eq.')}</dd></div><div><dt>Corrente de referência</dt><dd>${format(result.correnteEquivalenteA, 'A')}</dd></div></dl>
    <p>Corrente equivalente calculada para a referência trifásica de 220 V do memorial.</p>
    <h3>Dados a validar</h3><ul>${result.pendencias.map(item => `<li>${escape(item)}</li>`).join('')}</ul>
  </div>${back}`;
}

async function teamPage(request, env, url) {
  const { pathname: path } = url;
  const secret = env.ADMIN_KEY;
  if (!secret || secret.length < 24 || !env.DB) return team('Painel indisponível', 'A configuração de acesso da equipe está pendente.', '', 503);
  if (request.method === 'POST') {
    if (!sameOrigin(request, url)) return team('Acesso restrito', 'Origem inválida.', '', 403);
    if (path === '/equipe/sair') return redirectTo('/equipe', { 'Set-Cookie': cookie('', url, 0) });
    if (path !== '/equipe') return team('Página não encontrada', '', back, 404);
    let key;
    try { key = string(await formData(request, 4096), 'chave', 'chave de acesso', 256); } catch { key = ''; }
    if (!equal(await signature(secret, key), await signature(secret, secret))) return team('Área interna', 'Chave inválida. Confira e tente novamente.', loginForm, 401);
    const duration = 60 * 60 * 8;
    const expires = String(Date.now() + duration * 1000);
    return redirectTo('/equipe', { 'Set-Cookie': cookie(expires + '.' + await signature(secret, expires), url, duration) });
  }
  if (!await haveSession(request, secret)) return path === '/equipe' ? team('Área interna', 'Entre para acessar as solicitações da Sungrid.', loginForm) : redirectTo('/equipe');
  if (path === '/equipe') {
    const page = Math.max(1, Math.min(1000, Math.floor(Number(url.searchParams.get('pagina')) || 1)));
    const result = await env.DB.prepare('SELECT id, kind, created_at, json_extract(payload, \'$.nome\') AS name FROM submissions ORDER BY created_at DESC, id DESC LIMIT 31 OFFSET ?').bind((page - 1) * 30).all();
    const items = result.results.slice(0, 30);
    return team('Solicitações', 'Pedidos de projeto e mensagens recebidas pela Sungrid.', `<div class="panel">${items.length ? '<ul class="record-list">' + items.map(row => `<li><a href="/equipe/pedidos/${row.id}">${escape(row.name)}</a><span>${row.kind === 'projeto' ? 'Projeto' : 'Contato'} · ${stamp(row.created_at)}</span></li>`).join('') + '</ul>' : '<p>Nenhuma solicitação nesta página.</p>'}<nav class="actions records-nav">${page > 1 ? `<a href="/equipe?pagina=${page - 1}">Página anterior</a>` : ''}${result.results.length > 30 ? `<a href="/equipe?pagina=${page + 1}">Próxima página</a>` : ''}</nav></div>${leave}`);
  }
  const parts = path.split('/');
  const id = parts[3];
  if (parts[2] !== 'pedidos' || !uuid.test(id || '') || parts.length > 5 || parts[4] && parts[4] !== 'foto' && !Object.hasOwn(anexos, parts[4])) return team('Página não encontrada', '', back, 404);
  if (parts[4] === 'foto') {
    const row = await env.DB.prepare('SELECT photo FROM submissions WHERE id = ?').bind(id).first();
    if (row?.photo) return new Response(Uint8Array.from(row.photo), { headers: { ...baseHeaders, ...privateHeaders, 'Content-Type': 'image/jpeg' } });
    return team('Foto indisponível', '', back, 404);
  }
  if (parts[4]) {
    const file = await env.DB.prepare('SELECT content_type, data FROM attachments WHERE submission_id = ? AND kind = ?').bind(id, parts[4]).first();
    if (!file) return team('Anexo indisponível', '', back, 404);
    const pdf = file.content_type === 'application/pdf';
    // PDF baixa como arquivo: o leitor de PDF do navegador não abre sob a CSP do site.
    return new Response(Uint8Array.from(file.data), { headers: { ...baseHeaders, ...privateHeaders, 'Content-Type': file.content_type,
      'Content-Disposition': `${pdf ? 'attachment' : 'inline'}; filename="${parts[4]}-${id.slice(0, 8)}.${pdf ? 'pdf' : 'jpg'}"` } });
  }
  const row = await env.DB.prepare('SELECT id, created_at, kind, payload, report, photo IS NOT NULL AS has_photo FROM submissions WHERE id = ?').bind(id).first();
  if (!row) return team('Solicitação não encontrada', '', back, 404);
  const payload = JSON.parse(row.payload);
  if (row.kind === 'contato') return team('Mensagem recebida', stamp(row.created_at), `<div class="panel prose"><h2>${escape(payload.assunto)}</h2><p>${escape(payload.nome)} · ${escape(payload.email)}</p><p class="message">${escape(payload.mensagem)}</p></div>${back}`);
  const referral = payload.indicacao && await env.DB.prepare('SELECT code, name, email, studio FROM referrals WHERE code = ?').bind(payload.indicacao).first();
  const files = (await env.DB.prepare('SELECT kind, content_type FROM attachments WHERE submission_id = ?').bind(id).all()).results;
  return team('Pedido de projeto', stamp(row.created_at), projectDetail(row, payload, referral, files));
}

export function createApp(assets) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      const path = url.pathname.replace(/\/+$/, '') || '/';
      url.pathname = path;
      try {
        if ((request.method === 'GET' || request.method === 'HEAD') && Object.hasOwn(assets, path)) {
          const [type, content] = assets[path];
          return new Response(request.method === 'HEAD' ? null : content(), { headers: { ...baseHeaders, 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' } });
        }
        if (path === '/equipe' || path.startsWith('/equipe/')) {
          if (request.method !== 'GET' && request.method !== 'POST') return json({ error: 'Método inválido.' }, 405);
          return await teamPage(request, env, url);
        }
        if (path === '/api/projetos' || path === '/api/indicacoes' || path === '/api/contato') {
          return request.method === 'POST' ? await post(request, env, url) : json({ error: 'Método inválido.' }, 405);
        }
        if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'Método inválido.' }, 405);
        if (path === '/arquitetos/enviado') {
          const code = url.searchParams.get('codigo') || '';
          if (referralPattern.test(code) && env.DB && !await env.DB.prepare('SELECT code FROM referrals WHERE code = ?').bind(code).first()) url.searchParams.delete('codigo');
        }
        const sensitive = path.startsWith('/pedir-projeto') || path.endsWith('/enviado');
        return html(publicPage(path, url), hasPublicPage(path) ? 200 : 404, sensitive ? privateHeaders : undefined);
      } catch (error) {
        console.error('Falha no atendimento:', error.name);
        return fail(request, 503, 'O atendimento está temporariamente indisponível.');
      }
    }
  };
}
