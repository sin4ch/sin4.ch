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

  const isPartOfThePage = document.documentElement.classList.contains('is-ios');

  let reach = 0;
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
    reach = tokens.number('--bar-reach') || 0;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const pixelWidth = Math.round(width * devicePixelRatio);
    const pixelHeight = Math.round(height * devicePixelRatio);
    if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    if (oldWidth) for (const flake of flakes) flake.x *= width / oldWidth;
    const seenHeight = height - 2 * reach;
    const seenCount = Math.min(MOST_FLAKES, Math.max(FEWEST_FLAKES, Math.round(width * seenHeight / PX_PER_FLAKE)));
    const count = Math.round(seenCount * height / seenHeight);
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

  let canvasTop = 0;
  let scrolledTo = 0;
  let pageJumped = true;

  // Flakes scroll along with the page, but stay where they are on screen when a page change moves it.
  const followScreen = () => {
    const wanted = scrollY - reach;
    const isFarOff = Math.abs(wanted - canvasTop) > reach / 3;
    const newTop = Math.min(pageJumped || isFarOff ? wanted : canvasTop, pages.endOfPage() - height);
    const moved = canvasTop - newTop + (pageJumped ? scrollY - scrolledTo : 0);
    if (moved) {
      const lap = height + 2 * EDGE;
      for (const flake of flakes) flake.y = ((flake.y + moved + EDGE) % lap + lap) % lap - EDGE;
    }
    if (newTop !== canvasTop) canvas.style.transform = `translateY(${newTop}px)`;
    canvasTop = newTop;
    scrolledTo = scrollY;
    pageJumped = false;
  };

  let nextFrame = 0;
  let drawnAt = 0;

  const draw = (now) => {
    const step = pages.isPaused ? 0 : Math.min(Math.max(0, now - drawnAt) / FRAME_MS, LONGEST_STEP);
    drawnAt = Math.max(drawnAt, now);
    if (isPartOfThePage) followScreen();
    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    context.beginPath();
    for (const flake of flakes) {
      move(flake, step, now / 1000);
      context.moveTo(flake.x + flake.radius, flake.y);
      context.arc(flake.x, flake.y, flake.radius, 0, 2 * Math.PI);
    }
    context.fill();
  };

  const drawEveryFrame = (now) => {
    draw(now);
    nextFrame = requestAnimationFrame(drawEveryFrame);
  };

  const wantsLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const startOrStop = () => {
    cancelAnimationFrame(nextFrame);
    canvas.hidden = wantsLessMotion.matches;
    if (canvas.hidden) return;
    fitToWindow();
    nextFrame = requestAnimationFrame(drawEveryFrame);
  };

  readColor();
  startOrStop();
  addEventListener('page-jump', () => {
    pageJumped = true;
    if (isPartOfThePage && !canvas.hidden) draw(performance.now());
  });
  for (const type of ['load', 'resize']) addEventListener(type, () => { if (!canvas.hidden) fitToWindow(); });
  wantsLessMotion.addEventListener('change', startOrStop);
  addEventListener('theme-frame', readColor);
  new MutationObserver(readColor).observe(document.documentElement, { attributeFilter: ['data-theme'] });
})();
