# Sungrid MRO · Projetos elétricos

No diretório deste projeto, execute `npm start` com Node.js 24 ou mais recente. A home abre em `http://127.0.0.1:4173/` e o painel em `http://127.0.0.1:4173/equipe`. Para reiniciar o servidor ao editar arquivos JavaScript, use `npm run dev`.

O servidor local grava os envios em `.data/sungrid.sqlite` e cria a chave do painel em `.data/admin-key.txt` na primeira execução. Use uma variável `ADMIN_KEY` de pelo menos 24 caracteres para definir uma chave própria. A variável `SUNGRID_LOCAL_DATA_DIR` permite apontar a prévia para outro diretório de dados.

`npm test` confere o exemplo de cálculo do memorial e os fluxos de indicação, envio e consulta interna. `npm run build` prepara o Worker e a migração para hospedagem no Sites. A publicação usa o banco D1 com binding `DB`. Configure `ADMIN_KEY` como segredo de execução do ambiente hospedado para habilitar o painel.

O formulário mostra, ao vivo, a potência estimada, um medidor de uso do padrão (verde até 80%, amarelo até 100%, vermelho acima) e uma frase em linguagem simples. Os detalhes técnicos ficam em "O que mais pesa e como calculamos". `public/assets/demanda.js` é compartilhado pelo formulário e pelo relatório interno, e `npm test` confere que ele reproduz o memorial (55.434 VA instalados, 43.419 VA de demanda).

Regras do motor (FP 1,00):

- FD 0,24 para iluminação e tomadas comuns. FD 1,00 para tomadas de cozinha e área de serviço, que valem 600 VA nas três primeiras e 100 VA nas demais (NBR 5410). FD 0,90 para chuveiro, 0,75 para bomba e 1,00 para o resto.
- Ar-condicionado: BTU ÷ (3,47 × 3,412). Multiplica por 1,6 só quando a pessoa responde que **não** é inverter. "Não sei" segue o memorial.
- Cooktop: potência informada ou 1.500 W por boca. Carregador: 7,4, 11 ou 22 kW. Os de 11 e 22 kW exigem ligação trifásica.
- Potência de placa é opcional. Em branco, geladeira usa 120 W, portão 380 W e sauna ou hidro 6.000 W, e o relatório marca "potência típica, confirmar". Comercial e "outro" sem potência ficam fora da soma e aparecem como pendência.
- Iluminação usa a potência informada ou 100 W por ponto. Ao chegar ao passo de equipamentos, iluminação e tomadas vêm pré-preenchidas pela área: 1 ponto a cada 8 m², 1 tomada comum a cada 2,8 m² e 4 tomadas de cozinha abaixo de 100 m² (6 a partir disso). Essas razões foram calibradas no memorial, e a pessoa pode ajustar.

Padrão existente: a capacidade vem do disjuntor informado. Monofásico usa 127 V (ou 120 V em rede 120/240), bifásico usa a tensão de linha e trifásico usa √3 × tensão de linha. O valor é truncado a 0,01 kVA e funciona para qualquer amperagem, inclusive fora da tabela. Na EDP, a carga instalada também é comparada com o teto usual da modalidade (§ 5.3.4: 12 kW monofásico, 25 kW bifásico em 127/220, 75 kW nos demais). Quando não cabe, o motor indica a faixa de referência D2–D10 ou T2–T10 das Tabelas 001–002 da PT.DT.PDN.00068 V09. Sem a tensão da rede, considera 127/220 V e avisa. Em outras distribuidoras, compara só com o disjuntor. A equipe confirma as condições do imóvel, os cabos, a distribuição das cargas por fase e a geração própria antes de avaliar o padrão. [Padrão técnico da EDP SP](https://www.edp.com.br/Ginp/Download/PT.DT.PDN.00068_V9.pdf#page=31)

Anexos: a foto do padrão (JPEG de até 1 MB, comprimida no navegador) fica em `submissions.photo`. A conta de luz e a planta (JPEG ou PDF de até 1,9 MB cada, abaixo do limite de 2 MB por valor do D1) ficam na tabela `attachments`, criada pela migração `drizzle/0002_anexos.sql`, que precisa ser aplicada no D1 antes de publicar. No painel, os PDFs são baixados como arquivo.

O painel interno sinaliza pendências e mantém a corrente equivalente na referência trifásica de 220 V do memorial. Na área de arquitetos, os valores da estimativa e da comissão são encaminhados para consulta.
