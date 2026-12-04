// Página /energia-solar: calculadora, carta solar para arquitetos e o caminho da energia.
const direcoes = [['0', 'N', 'Norte'], ['45', 'NE', 'Nordeste'], ['90', 'L', 'Leste'], ['135', 'SE', 'Sudeste'], ['180', 'S', 'Sul'], ['225', 'SO', 'Sudoeste'], ['270', 'O', 'Oeste'], ['315', 'NO', 'Noroeste']];
const opcoes = (nome, lista, marcada) => lista.map(([valor, texto, completo]) =>
  `<label><input type="radio" name="${nome}" value="${valor}"${valor === marcada ? ' checked' : ''}${completo ? ` aria-label="${completo}"` : ''}><span>${texto}</span></label>`).join('');

const caminho = [
  ['Placas', 'Transformam a luz em energia. Em dia nublado continuam gerando, só que menos.', 'Reserve cerca de 2,7 m² por placa e some perto de 15 kg/m² à carga do telhado. Caixa-d’água e platibanda ao norte das placas fazem sombra nelas.'],
  ['Inversor', 'Converte a energia das placas para a que você usa na tomada.', 'Pede parede ventilada, sem sol direto e com acesso. Deixe o eletroduto do telhado até ele previsto na obra.'],
  ['Bateria, se quiser', 'Guarda energia para a noite e mantém ligados os circuitos escolhidos quando falta luz.', 'Separe um local ventilado, fora dos quartos, e um quadro só com os circuitos que ficam ligados.'],
  ['Quadro', 'A casa usa primeiro a energia que vem do telhado.', 'Deixe espaço no quadro para o disjuntor do sistema solar e as proteções contra surto.'],
  ['Medidor', 'O que sobra vai para a rede e vira crédito, que vale por 60 meses.', 'O padrão de entrada limita a potência do sistema. Confira isso ainda no projeto elétrico.']
];
const marca = (n, x, y) => `<rect class="k-marca" x="${x - 13}" y="${y - 13}" width="26" height="26"/><text class="k-numero" x="${x}" y="${y + 5}" text-anchor="middle">${n}</text>`;

const duvidas = [
  ['A conta de luz zera?', 'Não. Continuam o valor mínimo da distribuidora, a iluminação pública e uma parte do uso da rede, o Fio B. Em sistemas novos, essa parte é cobrada sobre a energia compensada: 60% do Fio B em 2026, 75% em 2027 e 90% em 2028.'],
  ['Funciona quando falta luz?', 'O sistema comum desliga junto com a rede, por segurança. Para continuar com energia, ele precisa de bateria e de um inversor preparado para isso.'],
  ['Dá para instalar em telhado virado para o sul?', 'Dá, com geração menor. Na região de São José dos Campos, um telhado a 10° voltado para o sul gera cerca de 88% do melhor caso. A 20°, cerca de 79%.'],
  ['Preciso de um projeto elétrico também?', 'Se você vai construir, reformar ou instalar carregador de carro e ar-condicionado, vale fazer os dois juntos. Assim o padrão de entrada e o quadro já nascem com espaço para o sistema solar.']
];

export const energiaSolar = `
<section class="solar-abertura" aria-labelledby="solar-titulo">
  <form class="wrap" data-solar novalidate>
    <div class="solar-palco">
      <div class="solar-texto">
        <p class="eyebrow">Calculadora solar</p>
        <h1 id="solar-titulo">Energia solar<span class="dot" aria-hidden="true">.</span></h1>
        <p>Arraste o valor da sua conta e veja o sistema no telhado.</p>
        <div class="solar-conta">
          <label for="solar-gasto">Sua conta de luz por mês</label>
          <output for="solar-gasto" data-gasto>R$ 500</output>
          <input id="solar-gasto" name="gasto" type="range" min="0" max="10000" step="50" value="500" aria-valuetext="R$ 500">
          <div class="solar-escala" aria-hidden="true"><span>R$ 0</span><span>R$ 10.000 ou mais</span></div>
        </div>
      </div>
      <figure class="solar-maquete">
        <svg viewBox="0 0 860 600" role="img" aria-label="Maquete de uma construção com placas solares no telhado, desenhada em escala." data-maquete></svg>
        <figcaption data-porte>Construção ilustrativa, em escala</figcaption>
      </figure>
    </div>
    <div class="solar-resultado">
      <dl>
        <div class="solar-valor"><dt>Valor estimado do projeto</dt><dd><small data-apartir hidden>a partir de </small><span data-valor>–</span></dd></div>
        <div><dt>Placas</dt><dd data-placas>–</dd></div>
        <div><dt>Potência</dt><dd data-kwp>–</dd></div>
        <div><dt>Área de placas</dt><dd data-area>–</dd></div>
      </dl>
      <div class="solar-confirma">
        <label class="field"><span>Cidade (SP)</span><input name="cidade" list="solar-cidades" autocomplete="address-level2" placeholder="Digite e selecione"></label>
        <datalist id="solar-cidades"></datalist>
        <fieldset class="solar-opcoes"><legend>Quer bateria?</legend>${opcoes('baterias', [['sim', 'Sim'], ['nao', 'Não']])}</fieldset>
        <button class="button primary" type="submit">Confirmar no WhatsApp</button>
      </div>
      <p class="form-status" role="alert" data-erro hidden></p>
      <p class="solar-nota">Inclui equipamentos, aprovação do projeto e instalação. Estimativa sujeita à confirmação pela equipe Sungrid.<noscript> Ative o JavaScript para usar a calculadora ou fale com a equipe pelo WhatsApp (12) 99188-6006.</noscript></p>
    </div>
  </form>
</section>

<section class="solar-estudo" aria-labelledby="estudo-titulo" data-estudo>
  <div class="wrap">
    <figure class="solar-carta">
      <svg viewBox="0 0 640 640" role="img" aria-label="Carta solar em planta, com o telhado no centro, a posição do sol e a sombra." data-carta></svg>
    </figure>
    <div class="solar-leitura">
      <p class="eyebrow">Para arquitetos</p>
      <h2 id="estudo-titulo">Gire o telhado</h2>
      <p class="solar-percentual"><output data-percentual>100%</output><span data-percentual-texto>da melhor geração possível na região</span></p>
      <fieldset class="solar-opcoes solar-direcoes"><legend>Telhado voltado para</legend>${opcoes('azimute', direcoes, '0')}</fieldset>
      <fieldset class="solar-opcoes"><legend>Inclinação</legend>${opcoes('inclinacao', [['10', '10°'], ['20', '20°'], ['30', '30°']], '20')}</fieldset>
      <fieldset class="solar-opcoes"><legend>Época do ano</legend>${opcoes('declinacao', [['-23.44', 'Dezembro'], ['0', 'Março e setembro'], ['23.44', 'Junho']], '23.44')}</fieldset>
      <div class="solar-hora"><label for="solar-hora">Hora solar</label><output for="solar-hora" data-hora>15h</output><input id="solar-hora" name="hora" type="range" min="7" max="17" step="0.25" value="15"></div>
      <p class="solar-nota">Geração anual: <a href="https://re.jrc.ec.europa.eu/pvg_tools/en/" rel="noopener">PVGIS</a>, São José dos Campos. Não considera sombra de vizinhos.</p>
    </div>
  </div>
</section>

<section class="wrap solar-caminho" aria-labelledby="caminho-titulo">
  <header>
    <h2 id="caminho-titulo">Do telhado à rede</h2>
    <fieldset class="solar-opcoes"><legend class="sr-only">Mostrar explicação para</legend>
      <label><input type="radio" name="leitura" value="casa" checked><span>Para minha casa</span></label>
      <label><input type="radio" name="leitura" value="projeto" data-leitura-projeto><span>Para o meu projeto</span></label>
    </fieldset>
  </header>
  <svg class="solar-corte" viewBox="0 0 1200 400" role="img" aria-label="Corte de uma casa: a energia sai das placas, passa pelo inversor, pela bateria e pelo quadro e chega ao medidor e à rede.">
    <path class="k-chao" d="M0 360H1200"/>
    <path class="k-casa" d="M170 360V190L470 70L770 190V360M140 202L470 70L800 202M470 190V360M170 190H770"/>
    <path class="k-placa" d="M190 170L440 70L446 84L196 184Z"/>
    <path class="k-casa" d="M1010 360V90M975 112H1045M985 134H1035M900 360V255H940V360M1010 112C1070 140 1140 146 1200 140"/>
    <path class="k-fio" d="M318 127V250H590V285H920V275M920 255V150L1010 112"/>
    <rect class="k-caixa" x="290" y="225" width="56" height="50"/><rect class="k-caixa k-opcional" x="405" y="222" width="44" height="80"/><rect class="k-caixa" x="565" y="225" width="50" height="76"/><rect class="k-caixa" x="904" y="262" width="32" height="38"/>
    ${marca(1, 318, 92)}${marca(2, 318, 250)}${marca(3, 427, 262)}${marca(4, 590, 262)}${marca(5, 920, 281)}
  </svg>
  <ol class="solar-pontos">${caminho.map(([nome, casa, projeto]) => `<li><h3>${nome}</h3><p class="l-casa">${casa}</p><p class="l-projeto">${projeto}</p></li>`).join('')}</ol>
</section>

<section class="wrap section home-split solar-duvidas" aria-labelledby="solar-duvidas">
  <div>
    <h2 id="solar-duvidas">Antes de instalar</h2>
    <p>Vai construir ou reformar? Junte o solar ao projeto elétrico desde o começo.</p>
    <div class="actions"><a class="button secondary" href="/pedir-projeto">Pedir projeto elétrico</a><a class="button secondary" href="/arquitetos">Sou arquiteto</a></div>
  </div>
  <div class="questions">${duvidas.map(([q, a]) => `<details><summary>${q}<span aria-hidden="true"></span></summary><p>${a}</p></details>`).join('')}</div>
</section>`;
