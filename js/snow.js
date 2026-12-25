(function letSnowFallBehindThePage() {
  const FEWEST_FLAKES = 60;
  const MOST_FLAKES = 160;
  const PX_PER_FLAKE = 15000;
  const FRAME_MS = 1000 / 60;
  const LONGEST_STEP = 3;
  const EDGE = 5;

  const today = new Date();
  const isSnowSeason = today.getMonth() === 11 && today.getDate() >= 5;
  if (!isSnowSeason) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const context = canvas.getContext('2d');

  let width = 0;
  let height = 0;
  let color = '';
  let flakes = [];

  const newFlake = () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 0.6 + 1.8 * Math.random(),
    speed: 0.3 + 1.2 * Math.random(),
    drift: (Math.random() - 0.5) * 0.3,
    sway: 0.4 + 0.8 * Math.random(),
    phase: Math.random() * Math.PI * 2,
  });

  const fitToWindow = () => {
    const oldWidth = width;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * devicePixelRatio);
    canvas.height = Math.round(height * devicePixelRatio);
    context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    if (oldWidth) for (const flake of flakes) flake.x *= width / oldWidth;
    const count = Math.min(MOST_FLAKES, Math.max(FEWEST_FLAKES, Math.round(width * height / PX_PER_FLAKE)));
    flakes = flakes.slice(0, count);
    while (flakes.length < count) flakes.push(newFlake());
  };

  const readColor = () => { color = getComputedStyle(canvas).color; };

  const move = (flake, step, seconds) => {
    flake.y += flake.speed * step;
    flake.x += (flake.drift + 0.25 * Math.sin(seconds * flake.sway + flake.phase)) * step;
    if (flake.y > height + EDGE) {
      flake.y = -EDGE;
      flake.x = Math.random() * width;
    }
    if (flake.x > width + EDGE) flake.x = -EDGE;
    else if (flake.x < -EDGE) flake.x = width + EDGE;
  };

  let nextFrame = 0;
  let drawnAt = 0;

  const draw = (now) => {
    const step = pages.isPaused ? 0 : Math.min(Math.max(0, now - drawnAt) / FRAME_MS, LONGEST_STEP);
    drawnAt = now;
    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    context.beginPath();
    for (const flake of flakes) {
      move(flake, step, now / 1000);
      context.moveTo(flake.x + flake.radius, flake.y);
      context.arc(flake.x, flake.y, flake.radius, 0, 2 * Math.PI);
    }
    context.fill();
    nextFrame = requestAnimationFrame(draw);
  };

  const wantsLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const startOrStop = () => {
    cancelAnimationFrame(nextFrame);
    canvas.hidden = wantsLessMotion.matches;
    if (canvas.hidden) return;
    fitToWindow();
    nextFrame = requestAnimationFrame(draw);
  };

  readColor();
  startOrStop();
  addEventListener('resize', () => { if (!canvas.hidden) fitToWindow(); });
  wantsLessMotion.addEventListener('change', startOrStop);
  new MutationObserver(readColor).observe(document.documentElement, { attributeFilter: ['data-theme'] });
})();
