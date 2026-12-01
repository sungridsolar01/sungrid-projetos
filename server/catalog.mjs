import { catalogo, estimarDemanda } from '../public/assets/demanda.js';

export const catalog = Object.fromEntries(Object.entries(catalogo).map(([tipo, info]) => [tipo, info.nome]));

const correnteEquivalente = demandaVA => demandaVA / (Math.sqrt(3) * 220);

export function somarDemanda(linhas) {
  const instaladaVA = linhas.reduce((total, item) => total + item.potenciaVA, 0);
  const demandaVA = linhas.reduce((total, item) => total + item.potenciaVA * item.fator, 0);
  return { instaladaVA, demandaVA, correnteEquivalenteA: correnteEquivalente(demandaVA) };
}

export function relatorio(dados) {
  const { instaladaW, demandaVA, pendencias, estimados, foraDaConta } = estimarDemanda([...dados.existentes, ...dados.previstas]);
  return {
    instaladaVA: instaladaW, demandaVA, correnteEquivalenteA: correnteEquivalente(demandaVA),
    pendencias: [
      ...pendencias.map(tipo => catalog[tipo] + ': sem potência, fora da soma'),
      ...estimados.map(tipo => catalog[tipo] + ': potência típica usada, confirmar com o cliente'),
      ...foraDaConta.map(tipo => catalog[tipo] + ': o cliente tirou da conta na simulação, confirmar se entra no projeto'),
      'Validar iluminação, tomadas, demais premissas do imóvel e exigências da distribuidora'
    ]
  };
}
