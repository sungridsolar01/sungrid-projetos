import { catalog } from './catalog.mjs';
import { cargasDePlaca, carregadores, objetivos } from '../public/assets/demanda.js';

export class InvalidInput extends Error {}
const invalid = label => { throw new InvalidInput('Confira o campo ' + label + '.'); };
const read = (source, key) => source instanceof FormData ? source.get(key) : source[key];

export function string(source, key, label, max, optional = false) {
  const raw = read(source, key);
  const value = typeof raw === 'string' ? raw.trim() : '';
  if ((!value && !optional) || value.length > max) invalid(label);
  return value;
}

function choice(source, key, label, choices) {
  const value = read(source, key);
  if (!choices.includes(value)) invalid(label);
  return value;
}

function number(source, key, label, { min = 1, max, integer = false, optional = false }) {
  const raw = read(source, key);
  if (optional && (raw == null || raw === '')) return null;
  const value = typeof raw === 'number' || typeof raw === 'string' && raw.trim() ? Number(raw) : NaN;
  if (!Number.isFinite(value) || value < min || value > max || integer && !Number.isInteger(value)) invalid(label);
  return value;
}

export function person(data) {
  const nome = string(data, 'nome', 'nome', 120);
  const email = string(data, 'email', 'e-mail', 180).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid('e-mail');
  return { nome, email };
}

function loads(data, field) {
  let items;
  try { items = JSON.parse(string(data, field, 'equipamentos', 35000)); } catch { invalid('equipamentos'); }
  if (!Array.isArray(items) || items.length > 60) invalid('equipamentos');
  return items.map(item => {
    if (!item || typeof item !== 'object' || typeof item.tipo !== 'string' || !Object.hasOwn(catalog, item.tipo)) invalid('equipamentos');
    const tipo = item.tipo;
    const label = catalog[tipo];
    const parsed = { tipo };
    if (!['luz', 'tug'].includes(tipo)) parsed.quantidade = number(item, 'quantidade', 'quantidade de ' + label, { max: 1000, integer: true });
    if (tipo === 'ar') {
      parsed.btu = choice(item, 'btu', 'capacidade de ar-condicionado', ['9000', '12000', '18000', '24000', '30000+']);
      parsed.inverter = choice(item, 'inverter', 'inverter', ['sim', 'nao', 'nao-sei']);
      if (parsed.btu === '30000+') parsed.capacidadeBtu = number(item, 'capacidadeBtu', 'capacidade em BTU/h', { min: 30000, max: 1000000, integer: true, optional: true });
    }
    if (tipo === 'cooktop') parsed.bocas = number(item, 'bocas', 'bocas do cooktop', { max: 20, integer: true, optional: true });
    if (tipo === 'chuveiro' || tipo === 'cooktop') parsed.watts = number(item, 'watts', 'potência de ' + label, { max: 50000, integer: true, optional: tipo === 'cooktop' });
    if (tipo === 'cooktop' && !parsed.bocas && !parsed.watts) invalid('número de bocas ou potência do cooktop');
    if (tipo === 'wallbox') parsed.kw = item.kw == null || item.kw === '' ? '7.4' : choice(item, 'kw', 'potência do carregador', Object.keys(carregadores));
    if (cargasDePlaca.includes(tipo)) parsed.watts = number(item, 'watts', 'potência de placa de ' + label, { max: 1000000, optional: true });
    if (tipo === 'luz') {
      parsed.pontos = number(item, 'pontos', 'pontos de iluminação', { max: 100000, integer: true, optional: true });
      parsed.luzArea = number(item, 'luzArea', 'área iluminada', { max: 1000000, optional: true });
      parsed.watts = number(item, 'watts', 'potência total de iluminação', { max: 1000000, optional: true });
      if (!parsed.pontos && !parsed.luzArea && !parsed.watts) invalid('número de pontos ou potência da iluminação');
    }
    if (tipo === 'tug') {
      parsed.tomadasGerais = number(item, 'tomadasGerais', 'tomadas gerais', { min: 0, max: 10000, integer: true });
      parsed.tomadasCozinha = number(item, 'tomadasCozinha', 'tomadas de cozinha', { min: 0, max: 10000, integer: true });
      if (!parsed.tomadasGerais && !parsed.tomadasCozinha) invalid('número de tomadas');
    }
    if (tipo === 'outro' || tipo === 'comercial') parsed.descricao = string(item, 'descricao', 'descrição de ' + label, 180);
    if (item.incluir === 'nao') parsed.incluir = 'nao';
    return parsed;
  });
}

export function project(data) {
  const contact = person(data);
  const telefone = string(data, 'telefone', 'telefone', 24);
  if (!/^[\d\s()+.-]+$/.test(telefone) || !/^\d{10,13}$/.test(telefone.replace(/\D/g, ''))) invalid('telefone com DDD');
  const indicacao = string(data, 'indicacao', 'código de indicação', 32, true).toUpperCase();
  if (indicacao && !/^SG-[A-F0-9]{12}$/.test(indicacao)) invalid('código de indicação');
  const input = (key, label) => data.get(key + 'Desconhecido') === 'on' || data.get(key) === 'nao-sei'
    ? null : number(data, key, label, { min: .1, max: 5000 });
  const ligacao = choice(data, 'ligacao', 'tipo de ligação', ['monofasico', 'bifasico', 'trifasico', 'nao-sei', 'novo']);
  const distribuidora = choice(data, 'distribuidora', 'distribuidora', ['edp', 'cpfl', 'enel', 'outra', 'nao-sei']);
  const rede = distribuidora === 'edp' && data.has('rede') ? choice(data, 'rede', 'tensão da rede', ['220', '240', 'nao-sei']) : 'nao-sei';
  const metas = data instanceof FormData ? data.getAll('objetivo') : [];
  if (!metas.length || metas.length > 8 || new Set(metas).size !== metas.length || !metas.every(meta => Object.hasOwn(objetivos, meta))) invalid('o que você quer fazer');
  return {
    ...contact, telefone, indicacao, objetivos: metas,
    padrao: {
      ligacao, rede, equipamentoTrifasico: data.get('equipamentoTrifasico') === 'on',
      disjuntor: ligacao === 'novo' ? null : input('disjuntor', 'disjuntor geral'),
      cabo: ligacao === 'novo' ? null : input('cabo', 'seção do cabo')
    },
    existentes: loads(data, 'existentes'),
    previstas: loads(data, 'previstas'),
    imovel: {
      tipo: choice(data, 'imovel', 'tipo de imóvel', ['residencial', 'comercial']),
      area: number(data, 'area', 'área do imóvel', { max: 1000000 }),
      cidade: string(data, 'cidade', 'cidade', 100),
      distribuidora
    }
  };
}

export async function imageBytes(data) {
  const file = data.get('foto');
  if (!(file instanceof File) || !file.size) return null;
  if (file.type !== 'image/jpeg' || file.size > 1_000_000) invalid('foto do padrão');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isJpeg(bytes)) invalid('foto do padrão');
  return bytes;
}

const isJpeg = bytes => bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 && bytes.at(-2) === 255 && bytes.at(-1) === 217;
const isPdf = bytes => bytes.length > 8 && String.fromCharCode(...bytes.subarray(0, 5)) === '%PDF-';
export const ANEXO_MAX = 1_900_000; // abaixo do limite de 2 MB por valor do D1
export const anexos = { conta: 'conta de luz', planta: 'planta do imóvel' };

// Conta de luz e planta: JPEG (já comprimido no navegador) ou PDF.
export async function attachments(data) {
  const result = [];
  for (const [kind, label] of Object.entries(anexos)) {
    const file = data.get(kind);
    if (!(file instanceof File) || !file.size) continue;
    if (file.size > ANEXO_MAX) invalid(label + ' (até 1,9 MB)');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = file.type === 'image/jpeg' && isJpeg(bytes) ? 'image/jpeg' : file.type === 'application/pdf' && isPdf(bytes) ? 'application/pdf' : null;
    if (!type) invalid(label);
    result.push({ kind, type, bytes });
  }
  return result;
}
