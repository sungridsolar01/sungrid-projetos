// Cálculo da Calculadora Solar da Sungrid (sungridsolar.site/calculadora-solar/).
// Mesma fórmula, mesmos parâmetros e mesma mensagem. Se mudar lá, mude aqui.
export const config = {
  irradiacaoKwhM2Dia: 4.7,
  fatorDesempenho: 0.82,
  diasMes: 30,
  tarifaRsPorKwh: 0.95,
  potenciaModuloKwp: 0.6,
  precoPorKwp: 2990,
  limiteKwpPrecoReduzido: 30,   // a partir daqui, o sistema inteiro usa o preço reduzido
  precoPorKwpAcimaLimite: 2850,
  gastoMaximo: 10000,           // fim da barra: "R$ 10.000 ou mais"
  whatsapp: '5512991886006'
};

export function calcular(valor) {
  const informado = Math.round(Number(valor));
  if (!Number.isFinite(informado) || informado <= 0) return null;
  const gasto = Math.min(informado, config.gastoMaximo);
  const consumo = gasto / config.tarifaRsPorKwh;
  const kwp = consumo / (config.irradiacaoKwhM2Dia * config.diasMes * config.fatorDesempenho);
  const preco = kwp >= config.limiteKwpPrecoReduzido ? config.precoPorKwpAcimaLimite : config.precoPorKwp;
  return {
    gasto, consumo, kwp,
    aPartirDe: informado >= config.gastoMaximo,
    placas: Math.ceil(Number((kwp / config.potenciaModuloKwp).toFixed(9))),
    valor: kwp * preco
  };
}

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export const formatarReais = valor => reais.format(Math.round(valor)).replace(/[  ]/g, ' ');

export function linkWhatsapp(resultado, cidade, baterias) {
  const valor = formatarReais(resultado.valor) + (resultado.aPartirDe ? ' (a partir desse valor)' : '');
  const texto = `Olá, tudo bem? Calculei estimativa do meu projeto e será de ${resultado.placas} placas e no valor de ${valor}. Gostaria de confirmar esse orçamento para a cidade ${cidade} - SP\nInteresse em baterias e sistemas de armazenamento: ${baterias === 'sim' ? 'Sim' : 'Não'}`;
  return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(texto)}`;
}
