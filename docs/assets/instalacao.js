// Planta elétrica da home: passar o mouse (ou o dedo) realça o sistema mais próximo.
const root = document.querySelector('[data-instalacao]');
if (root) {
  const svg = root.querySelector('svg');
  const caption = root.querySelector('[data-instalacao-texto]');
  const inputs = [...root.querySelectorAll('input[name="sistema"]')];
  const groups = [...svg.querySelectorAll('[data-sistema]')];
  const points = groups.flatMap(group => [...group.querySelectorAll('.ip')].map(node => ({
    node, system: group.dataset.sistema, x: Number(node.dataset.x), y: Number(node.dataset.y)
  })));
  let active = null;

  const show = (system, node = null) => {
    root.querySelector('.ip.is-near')?.classList.remove('is-near');
    node?.classList.add('is-near');
    if (system === active) return;
    active = system;
    for (const group of groups) group.classList.toggle('is-on', group.dataset.sistema === system);
    const input = inputs.find(item => item.value === system);
    input.checked = true;
    caption.textContent = input.dataset.texto;
  };

  const explore = event => {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    let best = null, distance = Math.max(26, 24 / matrix.a);
    for (const point of points) {
      const d = Math.hypot(point.x - at.x, point.y - at.y);
      if (d < distance) { best = point; distance = d; }
    }
    if (best) show(best.system, best.node);
  };
  svg.addEventListener('pointermove', explore);
  svg.addEventListener('pointerdown', explore);
  svg.addEventListener('pointerleave', () => root.querySelector('.ip.is-near')?.classList.remove('is-near'));
  for (const input of inputs) {
    input.addEventListener('change', () => show(input.value));
    input.parentElement.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') show(input.value); });
  }
  root.querySelector('[data-instalacao-controles]').hidden = false;
  show('luz');
}
