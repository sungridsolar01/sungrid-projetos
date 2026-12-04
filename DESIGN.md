# Design da Sungrid MRO

A home usa o desenho axonométrico de um imóvel para explicar o serviço. A abertura combina um título compacto e uma ação no lado esquerdo com uma planta interativa no lado direito. No celular, a ação vem antes da planta. Na rolagem, o processo do pedido, a parceria com arquitetos e as dúvidas frequentes têm áreas próprias.

## Cores e tipografia

| Papel | Implementação |
| --- | --- |
| Fundo | Carvão `#181E21` |
| Superfícies | `#22292C` na planta, `#21292C` em painéis e `#273033` em campos |
| Acento | `#C9F04D` na ação principal, nos percursos da planta e no painel para arquitetos |
| Texto | `#F4F6F7` para títulos e `#9AA3A8` para texto complementar |
| Títulos (todas as telas) | Barlow Semi Condensed 600, hospedada com o site, tracking −0,026em |
| Texto e números | Inter em textos, IBM Plex Mono em medidas, números de etapa e sobrelinhas |

Três famílias, e só essas. Todo valor de cor fica em `:root` de `public/assets/site.css`, nomeado pelo papel (`--ink-2`, `--sunk`, `--line-strong`, `--on-accent-muted` etc.). Exceção: `planta.js` desenha em Canvas e guarda a própria paleta em hex.

## Regras daqui pra frente

Revisado com a skill cara-propria (mundo: prancheta de engenharia em carvão, com linha fina e uma só cor de ação, o verde-limão).

- **Moldura igual em toda tela:** sobrelinha em mono maiúsculo na cor de ação, título em Barlow com ponto final na cor de ação (`.dot`), uma linha de apoio e a ação à direita no desktop.
- **Etapas:** escada diagonal numerada (`.process-grid`: 01/02/03 em mono, cada degrau 3rem abaixo do anterior, marcador quadrado na cor de ação), nunca três cards iguais com ícone em caixinha. No celular vira coluna.
- **Um bloco cheio na cor de ação por tela:** na home é o painel "Para arquitetos". O resto fica em superfície.
- **Raio:** `--r-control` (6px) em botão, campo e chip e `--r-panel` (8px) em painel e caixa. Pílula, só no anel do número do passo.
- **Sem glow:** destaque por borda ou cor, não por sombra luminosa.
- **Mínimos:** texto de leitura ≥ 15px, alvo de toque ≥ 44px (inclusive links do rodapé, marca e botões do cabeçalho), contraste AA. Em `.prose`, link com classe `.button` mantém a cor do botão.

## Verificação

Antes de dar uma tela por pronta: rode `scripts/varredura.mjs` da skill cara-propria e meça em 360, 390 e 1440px (rolagem horizontal, texto pequeno, contraste, alvos de toque). O site só tem tema escuro.

## Interação

- O seletor da planta é um grupo nativo de botões de opção. O link junto à planta leva a opção exibida ao campo editável do formulário. Após uma mudança explícita, os demais botões da home também levam a nova opção.
- A planta ilustra a diferença entre os ambientes. Os percursos são gráficos e a figura tem legenda ilustrativa. A transição desenha os percursos em cerca de 600 ms após uma troca. Com a preferência por movimento reduzido, o estado final aparece imediatamente.
- Os links de processo e dúvidas do menu da home levam às seções na mesma página. As etapas usam elementos expansíveis nativos e funcionam com teclado.

## Formulário de levantamento

- Ordem: objetivo, padrão de entrada, imóvel, o que já existe, o que vai acrescentar e contato. A área vem antes dos equipamentos para pré-preencher iluminação e tomadas. As etapas já visitadas no topo são clicáveis.
- O objetivo usa cartões de marcar (`.goal`), com pelo menos um marcado. Ele prepara os passos seguintes uma vez cada: "carregador" e "ar-condicionado" entram em "O que vai acrescentar" e "ligação nova" preenche o tipo de ligação.
- O padrão de entrada abre com um desenho em linha fina (`.entrance-guide`): poste, caixa, medidor e disjuntor, com a alavanca em `--accent`. Os três disjuntores desenhados (1, 2 e 3 alavancas) são botões que preenchem o tipo de ligação.
- Cada equipamento tem "Tirar da conta". O item fica tracejado e esmaecido, sai da soma e o relatório interno o marca como simulação do cliente.
- O preenchimento fica salvo no `localStorage` do aparelho (`sungrid-levantamento-v1`) por 30 dias, sem nome, e-mail, telefone e arquivos. Ao voltar, uma faixa avisa e oferece "Começar do zero". O envio apaga o salvo.
- A confirmação lista o que o orçamento inclui: ART, memorial, diagrama unifilar e pedido de aprovação na distribuidora.
- Todo campo técnico tem uma dica curta embaixo (`.hint`) dizendo onde achar o dado. Disjuntor e fio são listas com "Não sei", nunca número livre. Potência de placa nunca bloqueia o avanço: em branco, vale o típico.
- Quantidades usam −/+ (`.qty`). Botões de equipamento agrupados por ambiente (`.chip-group`). Cada item mostra a própria potência no cabeçalho, em amarelo quando faltam dados.
- O resultado (`.demand-box`) fica preso ao pé da tela enquanto se preenche: número grande, medidor e uma frase. Ao abrir os detalhes, ele sai da posição fixa. Estado pela cor da borda esquerda e do medidor: `--accent` com folga, `--warn` no limite e `--error` acima. É a única exceção à regra de uma só cor de ação, porque são cores de estado, não de ação. Texto para o cliente em kW. "kVA" só aparece nos detalhes.

- A seção `#planta` da home mostra uma casa fictícia, desenhada para o site (`server/planta-eletrica.mjs`). Estrutura dominante: a planta, com todos os pontos apagados. O sistema sob o mouse ou o dedo acende junto com o fio até o quadro. Os botões fazem o mesmo pelo teclado.

## Energia solar (`/energia-solar`)

- Estrutura dominante: maquete em escala. O telhado se enche de placas conforme a conta de luz. Por quê: a pessoa vê o tamanho do sistema antes de ler um número. O telhado é o bloco cheio na cor de ação da página.
- Para arquitetos, a carta solar em planta: o telhado gira, o sol e a sombra seguem a geometria real de São José dos Campos. A geração por orientação vem do PVGIS e fica em `solar.js`. O sol usa `--warn`, só dentro do desenho.
- O corte da casa tem duas leituras, cliente e projeto, trocadas só com CSS.
- `solar-calculo.js` repete a fórmula, os preços e a mensagem da calculadora de sungridsolar.site. Se mudar lá, mude aqui. `npm test` confere.

## Referências e ativos

- A notação de engenharia e a paleta contida foram exploradas a partir dos projetos da Euclid Power e da SNRG. O movimento como expressão da energia veio da Global Grids Catalyst. [Daylight Design](https://www.daylightdesign.com/projects/euclid-power) · [ThirtyTwo Studio](https://www.thirtytwo.studio/project/snrg-visual-identity) · [Human After All](https://www.humanafterall.studio/work/global-grids-catalyst/)
- Os desenhos residencial e comercial foram construídos para a Sungrid com Canvas. O código está em `public/assets/planta.js`.
- A foto de disjuntores em `public/assets/disjuntores.webp` é de Elite Power Group, otimizada para a web e exibida em preto e branco. [Fotografia original](https://www.pexels.com/photo/close-up-of-electrical-circuit-breakers-panel-38171184/) · [Licença Pexels](https://www.pexels.com/license/)
- A fonte local é Barlow Semi Condensed SemiBold. A licença SIL OFL acompanha o arquivo em `public/assets/barlow-OFL.txt`. [Fonte e licença](https://github.com/google/fonts/tree/main/ofl/barlowsemicondensed)
