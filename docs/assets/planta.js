// Unscaled, illustrative floor plans. The paths are visual, with no electrical values.
const plans = {
  residencial: {
    floor: [[0, 0], [7.6, 0], [7.6, 4.3], [6, 4.3], [6, 6.2], [0, 6.2]],
    walls: [
      [0, 6.2, 0, 0, .85], [0, 0, 7.6, 0, .85], [7.6, 0, 7.6, 1.6, .85],
      [2.8, 0, 2.8, 2.15, .55], [0, 2.8, 1.65, 2.8, .55], [2.8, 2.8, 3.8, 2.8, .55],
      [3.8, 2.8, 3.8, 4.55, .55], [3.8, 5.4, 3.8, 6.2, .55], [3.8, 2.8, 7.6, 2.8, .43]
    ],
    furniture: [
      [.32, .42, 1.8, 1.58, .21], [.32, .42, .27, 1.58, .35], [.6, .57, .4, .54, .27], [.6, 1.3, .4, .54, .27],
      [3.05, .32, 3.85, .53, .44], [5.95, .85, .95, .72, .44], [4.1, 1.56, 1.65, .62, .36],
      [.35, 3.22, 2.75, .66, .32], [.35, 3.22, .23, .66, .56], [.35, 3.88, .64, .75, .32],
      [1.35, 4.35, 1.13, .63, .25], [4.23, 4.58, 1.47, .66, .36], [4.68, 5.38, .55, .43, .24],
      [6.38, 3.24, .85, .62, .33]
    ],
    routes: [
      [[-.85, 4.95, .08], [.25, 4.95, .08], [.25, 4.12, .08], [3.48, 4.12, .08], [3.48, 1.12, .08], [5.12, 1.12, .08]],
      [[1.04, 4.12, .08], [1.04, 3.05, .08], [1.95, 3.05, .08]],
      [[3.48, 2.45, .08], [2.32, 2.45, .08], [2.32, 1.38, .08]],
      [[3.48, 4.12, .08], [5.23, 4.12, .08], [5.23, 4.78, .08]]
    ]
  },
  comercial: {
    floor: [[0, 0], [7.6, 0], [7.6, 5.85], [0, 5.85]],
    walls: [
      [0, 5.85, 0, 0, .85], [0, 0, 7.6, 0, .85], [7.6, 0, 7.6, 2.1, .85],
      [2.45, 0, 2.45, 2.13, .55], [0, 2.7, 1.62, 2.7, .55], [2.45, 2.7, 3.04, 2.7, .55],
      [5.47, 0, 5.47, 2.4, .55], [5.47, 2.4, 6.24, 2.4, .55], [7.03, 2.4, 7.6, 2.4, .55]
    ],
    furniture: [
      [.33, .47, 1.55, .68, .37], [.58, 1.3, .58, .51, .22], [3.1, .57, 1.7, .85, .38],
      [3.35, .22, .45, .29, .21], [4.05, .22, .45, .29, .21], [3.35, 1.47, .45, .32, .21], [4.05, 1.47, .45, .32, .21],
      [5.77, .36, 1.45, .49, .44], [6.66, .98, .54, .81, .44],
      [.44, 3.08, 1.71, .63, .42], [1.55, 3.74, .6, .66, .42],
      [3.05, 3.18, 1.38, .57, .36], [3.05, 4.55, 1.38, .57, .36],
      [5.13, 3.18, 1.38, .57, .36], [5.13, 4.55, 1.38, .57, .36],
      [3.42, 3.82, .48, .4, .23], [3.42, 5.19, .48, .4, .23], [5.51, 3.82, .48, .4, .23], [5.51, 5.19, .48, .4, .23]
    ],
    routes: [
      [[-.85, 4.38, .08], [.45, 4.38, .08], [.45, 3.88, .08], [2.67, 3.88, .08], [2.67, 2.22, .08], [6.88, 2.22, .08], [6.88, 1.54, .08]],
      [[2.67, 3.88, .08], [4.7, 3.88, .08], [4.7, 5.24, .08], [5.32, 5.24, .08]],
      [[4.7, 3.88, .08], [6.78, 3.88, .08], [6.78, 3.51, .08]],
      [[2.67, 2.22, .08], [1.65, 2.22, .08], [1.65, 1.23, .08]]
    ]
  }
};

const width = 780;
const height = 500;
const project = ([x, y, z = 0]) => [392 + 45 * x - 44 * y, 99 + 25 * x + 26 * y - 92 * z];

function drawPlan(context, plan, progress, color) {
  const stroke = (points, ink, lineWidth = 1) => {
    context.beginPath();
    for (const [i, [x, y]] of points.entries()) {
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.lineWidth = lineWidth;
    context.strokeStyle = ink;
    context.stroke();
  };
  const line = (points, ink, lineWidth) => stroke(points.map(project), ink, lineWidth);
  const face = (points, fill, ink) => {
    context.beginPath();
    for (const [i, point] of points.entries()) {
      const [x, y] = project(point);
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fillStyle = fill;
    context.fill();
    context.lineWidth = 1;
    context.strokeStyle = ink;
    context.stroke();
  };

  context.clearRect(0, 0, width, height);
  context.lineJoin = 'round';
  context.lineCap = 'round';

  // Survey lines extend the footprint without implying measurements.
  for (const x of [-.65, 0, 2, 4, 6, 7.6, 8.2]) line([[x, -.55], [x, 6.8]], '#354045');
  for (const y of [-.55, 0, 2, 4, 6.2, 6.8]) line([[-.65, y], [8.2, y]], '#354045');

  for (const [i, [x, y]] of plan.floor.entries()) {
    const [nx, ny] = plan.floor[(i + 1) % plan.floor.length];
    face([[x, y], [nx, ny], [nx, ny, -.19], [x, y, -.19]], '#1b2326', '#647174');
  }
  face(plan.floor, '#30393b', '#a5afb0');

  for (const [x, y, nx, ny, wallHeight] of plan.walls) {
    face([[x, y], [nx, ny], [nx, ny, wallHeight], [x, y, wallHeight]], '#444f52', '#879493');
    line([[x, y, wallHeight], [nx, ny, wallHeight]], '#bdc5c3', 1.4);
  }

  for (const [x, y, length, depth, elevation] of [...plan.furniture].sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    const right = x + length;
    const far = y + depth;
    face([[right, y], [right, far], [right, far, elevation], [right, y, elevation]], '#313a3c', '#677375');
    face([[x, far], [right, far], [right, far, elevation], [x, far, elevation]], '#374244', '#677375');
    face([[x, y, elevation], [right, y, elevation], [right, far, elevation], [x, far, elevation]], '#4d5759', '#8c9899');
  }

  for (const [index, route] of plan.routes.entries()) {
    const points = route.map(project);
    const trace = index === 0 ? Math.min(1, progress * 1.6) : Math.max(0, (progress - .38) / .62);
    stroke(points, '#68704f', 2);
    if (!trace) continue;
    const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
    let distance = lengths.reduce((total, length) => total + length, 0) * trace;
    const visible = [points[0]];
    for (const [i, length] of lengths.entries()) {
      const [x, y] = points[i];
      const [nextX, nextY] = points[i + 1];
      const fraction = Math.min(1, distance / length);
      visible.push([x + (nextX - x) * fraction, y + (nextY - y) * fraction]);
      distance -= length;
      if (distance <= 0) break;
    }
    stroke(visible, color, 2.4);
    const [x, y] = visible.at(-1);
    context.beginPath();
    context.arc(x, y, 3.6, 0, 2 * Math.PI);
    context.fillStyle = color;
    context.fill();
  }
}

function initPlan(figure) {
  const canvas = figure.querySelector('[data-plan-canvas]');
  const context = canvas.getContext('2d');
  if (!context) return;

  const preferences = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controls = figure.querySelector('[data-plan-controls]');
  const planLink = figure.querySelector('[data-project-link]');
  const links = document.querySelectorAll('[data-project-link]');
  const color = getComputedStyle(figure).getPropertyValue('--accent').trim();
  let type = controls.querySelector(':checked').value;
  let progress = 1;
  let frame;

  const render = () => drawPlan(context, plans[type], progress, color);
  const resize = () => {
    const { width: displayWidth, height: displayHeight } = canvas.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(displayWidth * density));
    canvas.height = Math.max(1, Math.round(displayHeight * density));
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    render();
  };

  const projectUrl = () => `/pedir-projeto?tipo=${type}`;
  controls.addEventListener('change', event => {
    type = event.target.value;
    for (const link of links) link.href = projectUrl();
    cancelAnimationFrame(frame);
    const start = performance.now();
    const animate = now => {
      const time = preferences.matches ? 1 : Math.min(1, (now - start) / 610);
      progress = 1 - (1 - time) ** 2;
      render();
      if (time < 1) frame = requestAnimationFrame(animate);
    };
    animate(start);
  });

  figure.querySelector('[data-plan-fallback]').hidden = true;
  figure.querySelector('[data-plan-caption]').textContent = 'Planta ilustrativa';
  canvas.hidden = false;
  controls.hidden = false;
  planLink.href = projectUrl();
  planLink.hidden = false;
  resize();
  new ResizeObserver(resize).observe(figure.querySelector('.plan-stage'));
}

initPlan(document.querySelector('[data-plan]'));
