import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from './app.mjs';
import { relatorio, somarDemanda } from './catalog.mjs';
import { openDatabase } from './sqlite.mjs';
import { compararFaixas, estimarDemanda, estimarItem, faixas } from '../public/assets/demanda.js';

test('reproduz o exemplo do memorial sem enquadrar o padrão', () => {
  const linhas = [[2100, 1], [14000, .24], [6334, 1], [7400, 1], [11000, .9], [3000, 1], [6000, 1], [1500, 1], [1100, .75], [3000, 1]];
  const result = somarDemanda(linhas.map(([potenciaVA, fator]) => ({ potenciaVA, fator })));
  assert.equal(result.instaladaVA, 55434);
  assert.equal(result.demandaVA, 43419);
  assert.equal(result.correnteEquivalenteA.toFixed(1), '113.9');
  const estimate = relatorio({ existentes: [{ tipo: 'chuveiro', quantidade: 2, watts: 5500 }], previstas: [{ tipo: 'wallbox', quantidade: 1, kw: '7' }] });
  assert.equal(estimate.demandaVA, 17300); // chuveiros com FD 0,90 e carregador de 7,4 kW
  assert.deepEqual(Object.keys(estimate).sort(), ['correnteEquivalenteA', 'demandaVA', 'instaladaVA', 'pendencias']);
});

test('o motor do formulário reproduz o memorial: 55.434 VA instalados e 43.419 VA de demanda', () => {
  const memorial = [
    { tipo: 'luz', watts: 3600 }, { tipo: 'tug', tomadasGerais: 104, tomadasCozinha: 6 },
    { tipo: 'ar', quantidade: 2, btu: '24000', inverter: 'sim' }, { tipo: 'ar', quantidade: 3, btu: '9000', inverter: 'nao-sei' },
    { tipo: 'wallbox', quantidade: 1, kw: '7.4' }, { tipo: 'chuveiro', quantidade: 2, watts: 5500 },
    { tipo: 'forno', quantidade: 1 }, { tipo: 'cooktop', quantidade: 1, bocas: 4 }, { tipo: 'lavadora', quantidade: 1 },
    { tipo: 'bomba', quantidade: 1 }, { tipo: 'boiler', quantidade: 1 }
  ];
  const result = estimarDemanda(memorial);
  assert.equal(result.instaladaW, 55434);
  assert.equal(result.demandaVA, 43419);
  assert.equal(result.trifasico, false);
  assert.deepEqual(result.pendencias, []);
});

test('fatores e potências por tipo de carga', () => {
  const demanda = item => estimarItem(item)?.demandaVA ?? null;
  assert.equal(demanda({ tipo: 'chuveiro', quantidade: 1, watts: 5500 }), 4950); // FD 0,90
  assert.equal(demanda({ tipo: 'bomba', quantidade: 1 }), 825); // FD 0,75
  assert.equal(demanda({ tipo: 'tug', tomadasGerais: 0, tomadasCozinha: 6 }), 2100); // 3 × 600 + 3 × 100, FD 1
  assert.equal(demanda({ tipo: 'tug', tomadasGerais: 10, tomadasCozinha: 0 }), 240); // FD 0,24
  assert.equal(demanda({ tipo: 'luz', pontos: 10 }), 240);
  // Ar: 1,6 só quando a pessoa responde que não é inverter.
  assert.equal(demanda({ tipo: 'ar', quantidade: 1, btu: '9000', inverter: 'sim' }), 760);
  assert.equal(demanda({ tipo: 'ar', quantidade: 1, btu: '9000', inverter: 'nao-sei' }), 760);
  assert.equal(demanda({ tipo: 'ar', quantidade: 1, btu: '9000', inverter: 'nao' }), 1216);
  assert.equal(demanda({ tipo: 'ar', quantidade: 1, btu: '12000', inverter: 'sim' }), 1014);
  // Cooktop: 1.500 W por boca quando a potência não é informada.
  assert.equal(demanda({ tipo: 'cooktop', quantidade: 1, bocas: 2 }), 3000);
  assert.equal(demanda({ tipo: 'cooktop', quantidade: 1, bocas: 4, watts: 7200 }), 7200);
  // Carregador: potência escolhida e sinal de trifásico para 11 e 22 kW.
  assert.equal(demanda({ tipo: 'wallbox', quantidade: 1, kw: '22' }), 22000);
  assert.equal(estimarItem({ tipo: 'wallbox', quantidade: 1, kw: '11' }).trifasico, true);
  assert.equal(demanda({ tipo: 'wallbox', quantidade: 1 }), 7400);
  // Itens de placa: valor típico em branco; sem típico, ficam pendentes.
  assert.deepEqual(estimarItem({ tipo: 'geladeira', quantidade: 2, watts: '' }), { tipo: 'geladeira', instaladaW: 240, demandaVA: 240, estimado: true, trifasico: false });
  assert.equal(demanda({ tipo: 'comercial', quantidade: 1, descricao: 'Câmara fria' }), null);

  const result = estimarDemanda([{ tipo: 'comercial', quantidade: 1 }, { tipo: 'portao', quantidade: 1 }]);
  assert.deepEqual([result.pendencias, result.estimados, result.demandaVA], [['comercial'], ['portao'], 380]);

  const report = relatorio({
    existentes: [{ tipo: 'luz', watts: 200 }],
    previstas: [{ tipo: 'tug', tomadasGerais: 2, tomadasCozinha: 1 }]
  });
  assert.equal(report.instaladaVA, 1000);
  assert.equal(report.demandaVA, 696);
});

test('cobre faixas D e T, com transição depois de 38,10 kVA no T4', () => {
  assert.deepEqual(faixas('D', 220).map(item => item.limiteVA), [13860, 22000, 33000, 44000, 66000, 77000]);
  assert.deepEqual(faixas('D', 240).map(item => item.limiteVA), [15120, 24000, 36000, 48000, 72000, 84000]);
  assert.deepEqual(faixas('T', 220).map(item => item.limiteVA), [24000, 38100, 57150, 76210, 114310, 133360]);
  assert.deepEqual(faixas('T', 240).map(item => item.limiteVA), [26180, 41560, 62350, 83130, 124700, 145490]);

  const current = { rede: '220', ligacao: 'trifasico', disjuntor: '100' };
  const compararComFatorUnitario = (demandaVA, entrada) => compararFaixas({ demandaVA, instaladaW: demandaVA }, entrada);
  assert.equal(compararComFatorUnitario(38000, current).atual.margemVA, 100);
  assert.equal(compararComFatorUnitario(38100, current).atual.margemVA, 0);
  assert.equal(compararComFatorUnitario(38101, current).nova.categoria, 'T6');
  assert.equal(compararComFatorUnitario(38200, current).nova.margemVA, 18950);
  const semRede = compararComFatorUnitario(40000, { rede: 'nao-sei', ligacao: 'trifasico' });
  assert.deepEqual([semRede.redeAssumida, semRede.atual, semRede.nova.categoria], [true, null, 'T6']);
  assert.equal(compararComFatorUnitario(13000, { rede: '220', ligacao: 'novo' }).nova.categoria, 'D2');
  assert.equal(compararComFatorUnitario(30000, { rede: '220', ligacao: 'novo' }).nova.categoria, 'T4');
  assert.equal(compararComFatorUnitario(30000, { rede: '240', ligacao: 'novo' }).nova.categoria, 'D6');
  assert.equal(compararComFatorUnitario(30000, { rede: '240', ligacao: 'novo', equipamentoTrifasico: true }).nova.categoria, 'T4');
  assert.equal(compararComFatorUnitario(80000, { rede: '220', ligacao: 'novo' }).motivo, 'escopo');

  const bifasico = { rede: '220', ligacao: 'bifasico', disjuntor: '150' };
  assert.equal(compararFaixas({ instaladaW: 24000, demandaVA: 5760 }, bifasico).atual.margemVA, 1000);
  const acimaDoTeto = compararFaixas({ instaladaW: 26000, demandaVA: 6240 }, bifasico);
  assert.equal(acimaDoTeto.atual.saldoCargaW, -1000);
  assert.equal(acimaDoTeto.atual.saldoProtecaoVA, 26760);
  assert.equal(acimaDoTeto.nova.categoria, 'T2');
  assert.equal(compararFaixas({ instaladaW: 76000, demandaVA: 18240 }, { rede: '220', ligacao: 'novo' }).motivo, 'escopo');
});

test('lê o padrão existente fora da tabela e classifica a folga', () => {
  const situacao = (cargas, entrada) => compararFaixas(cargas, { rede: '220', ...entrada }).atual?.situacao;
  // Bifásico de 70 A (fora da tabela): 220 × 70 = 15,40 kVA.
  const setenta = compararFaixas({ instaladaW: 10000, demandaVA: 8000 }, { rede: '220', ligacao: 'bifasico', disjuntor: '70' });
  assert.deepEqual([setenta.atual.limiteVA, setenta.atual.categoria, setenta.atual.situacao], [15400, null, 'folga']);
  assert.equal(situacao({ instaladaW: 14000, demandaVA: 13000 }, { ligacao: 'bifasico', disjuntor: '70' }), 'limite');
  assert.equal(situacao({ instaladaW: 14000, demandaVA: 16000 }, { ligacao: 'bifasico', disjuntor: '70' }), 'acima');
  // Monofásico 127 V × 40 A = 5,08 kVA; teto de 12 kW de carga instalada.
  const mono = compararFaixas({ instaladaW: 8000, demandaVA: 5000 }, { rede: '220', ligacao: 'monofasico', disjuntor: '40' });
  assert.deepEqual([mono.atual.limiteVA, mono.atual.situacao], [5080, 'limite']);
  const monoAcima = compararFaixas({ instaladaW: 13000, demandaVA: 4000 }, { rede: '220', ligacao: 'monofasico', disjuntor: '63' });
  assert.deepEqual([monoAcima.atual.situacao, monoAcima.nova.categoria], ['acima', 'D2']);
  // Carregador de 22 kW pede trifásico num padrão bifásico folgado.
  const carro = compararFaixas({ instaladaW: 30000, demandaVA: 25000, trifasico: true }, { rede: '220', ligacao: 'bifasico', disjuntor: '150' });
  assert.deepEqual([carro.atual.situacao, carro.atualizarFases, carro.nova.categoria], ['fases', true, 'T4']);
  // Outras distribuidoras: compara só com o disjuntor, sem faixa EDP nem teto.
  const cpfl = compararFaixas({ instaladaW: 40000, demandaVA: 9000 }, { ligacao: 'bifasico', disjuntor: '63', distribuidora: 'cpfl' });
  assert.deepEqual([cpfl.atual.situacao, cpfl.atual.tetoCargaW, cpfl.nova], ['folga', null, undefined]);
  assert.equal(compararFaixas({ instaladaW: 4000, demandaVA: 3000 }, { rede: '220', ligacao: 'novo' }).motivo, 'monofasico');
});

test('vincula a indicação, armazena a foto e protege o relatório', async () => {
  const db = openDatabase(':memory:');
  const app = createApp({});
  const secret = crypto.randomUUID();
  const env = { DB: db, ADMIN_KEY: secret };
  const call = (path, options) => app.fetch(new Request('https://sungrid.test' + path, options), env);
  const post = (path, body) => call(path, { method: 'POST', body, headers: { Accept: 'application/json' } });
  try {
    const architect = new URLSearchParams({ nome: 'Arquiteta Teste', email: 'arquiteta@example.test', escritorio: 'Estúdio Teste' });
    const referral = await post('/api/indicacoes', architect);
    assert.equal(referral.status, 201);
    const referralResult = await referral.json();
    const code = new URL('https://sungrid.test' + referralResult.redirect).searchParams.get('codigo');
    assert.match(code, /^SG-[A-F0-9]{12}$/);
    assert.deepEqual(await (await post('/api/indicacoes', architect)).json(), referralResult);
    assert.match(await (await call('/pedir-projeto?indicacao=' + code)).text(), new RegExp('value="' + code + '"'));

    const id = crypto.randomUUID();
    const order = new FormData();
    for (const [key, value] of Object.entries({
      envio: id, nome: 'Cliente Teste', email: 'cliente@example.test', telefone: '(12) 99999-0000',
      ligacao: 'nao-sei', disjuntorDesconhecido: 'on', caboDesconhecido: 'on', imovel: 'residencial',
      area: '98.5', cidade: 'São José dos Campos', distribuidora: 'edp', indicacao: code,
      existentes: JSON.stringify([{ tipo: 'chuveiro', quantidade: 2, watts: 5500 }]),
      previstas: JSON.stringify([{ tipo: 'wallbox', quantidade: 1, kw: '22', incluir: 'nao' }])
    })) order.set(key, value);
    order.append('objetivo', 'carregador');
    order.append('objetivo', 'solar');
    const photo = Uint8Array.of(255, 216, 255, 224, 255, 217);
    order.set('foto', new Blob([photo], { type: 'image/jpeg' }), 'padrao.jpg');
    const bill = new TextEncoder().encode('%PDF-1.4\n%%EOF\n');
    order.set('conta', new Blob([bill], { type: 'application/pdf' }), 'conta.pdf');

    const semObjetivo = new FormData();
    for (const [key, value] of order) if (key !== 'objetivo') semObjetivo.append(key, value);
    semObjetivo.set('envio', crypto.randomUUID());
    assert.equal((await post('/api/projetos', semObjetivo)).status, 422);
    const pdfFalso = new FormData();
    for (const [key, value] of order) pdfFalso.append(key, value);
    pdfFalso.set('envio', crypto.randomUUID());
    pdfFalso.set('planta', new Blob(['não é pdf'], { type: 'application/pdf' }), 'planta.pdf');
    assert.equal((await post('/api/projetos', pdfFalso)).status, 422);
    const response = await post('/api/projetos', order);
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { redirect: '/pedir-projeto/enviado' });
    assert.equal((await post('/api/projetos', order)).status, 201);
    assert.equal(db.prepare('SELECT COUNT(*) AS count FROM submissions').bind().first().count, 1);
    const confirmation = await (await call('/pedir-projeto/enviado')).text();
    assert.doesNotMatch(confirmation, /demanda|11\.000|corrente/i);
    assert.match(confirmation, /ART[\s\S]*Memorial descritivo[\s\S]*Diagrama unifilar[\s\S]*aprovação na distribuidora/);
    const path = '/equipe/pedidos/' + id;
    assert.equal((await call(path)).status, 303);
    assert.equal((await call(path + '/foto')).status, 303);

    const login = await post('/equipe', new URLSearchParams({ chave: secret }));
    assert.equal(login.status, 303);
    const headers = { Cookie: login.headers.get('Set-Cookie').split(';', 1)[0] };
    const privateResult = await call(path, { headers });
    const report = await privateResult.text();
    assert.equal(privateResult.headers.get('Cache-Control'), 'no-store');
    assert.match(report, /11\.000 VA eq/); // o carregador tirado da conta não soma
    assert.match(report, /Arquiteta Teste/);
    assert.match(report, /Instalar carregador de carro elétrico · Instalar energia solar/);
    assert.match(report, /fora da conta: o cliente tirou na simulação/);
    assert.match(report, /href="\/equipe\/pedidos\/[^"]+\/conta">Conta de luz/);
    const billResponse = await call(path + '/conta', { headers });
    assert.equal(billResponse.headers.get('Content-Type'), 'application/pdf');
    assert.match(billResponse.headers.get('Content-Disposition'), /^attachment/);
    assert.deepEqual(new Uint8Array(await billResponse.arrayBuffer()), bill);
    assert.equal((await call(path + '/planta', { headers })).status, 404);
    const attached = await call(path + '/foto', { headers });
    assert.equal(attached.headers.get('Content-Type'), 'image/jpeg');
    assert.deepEqual(new Uint8Array(await attached.arrayBuffer()), photo);
    assert.equal((await post('/api/contato', new URLSearchParams({ ...Object.fromEntries(architect), assunto: 'Estimativa', mensagem: 'Consulta de teste.' }))).status, 201);
    assert.match(await (await call('/equipe', { headers })).text(), /Contato/);
  } finally {
    db.close();
  }
});
