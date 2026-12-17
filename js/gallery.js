// Gallery: the photos' order and the lightbox
(() => {
  // A new order on every visit, then rows that each fill the width exactly. Row heights follow
  // from the photos in them, so the breaks are chosen to keep every row near one height: a photo
  // is never left alone with space beside it; it shares a row with photos that fill it out
  (() => {
    const gallery = document.querySelector('.gallery');
    const photos = [...gallery.children];
    for (let i = photos.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [photos[i], photos[j]] = [photos[j], photos[i]];
    }
    const ratios = photos.map((a) => parseFloat(a.style.getPropertyValue('--ratio')));

    // The row height to aim for, and the most photos a row can hold. On phones, three: four of
    // the narrowest photos (9:16) are as wide as three 3:4 ones, so the aim lets three 3:4 photos
    // fit with half a gap to spare
    const aim = (width, gap) => tokens.phone.matches
      ? { height: (width - 2.5 * gap) / 2.25, most: 3 }
      : { height: Math.min(Math.max(110, 0.18 * window.innerWidth), 260), most: 8 };

    // The breaks that keep the rows' heights closest to the aim, all rows counted alike
    const breaks = (width) => {
      const gap = tokens.number('--gap-photo');
      const { height, most } = aim(width, gap);
      const cost = [0];
      const from = [0];
      for (let end = 1; end <= ratios.length; end++) {
        cost[end] = Infinity;
        let sum = 0;
        for (let start = end - 1; start >= Math.max(0, end - most); start--) {
          sum += ratios[start];
          const rowHeight = (width - (end - start - 1) * gap) / sum;
          const miss = Math.log(rowHeight / height);
          const total = cost[start] + miss * miss;
          if (total < cost[end]) {
            cost[end] = total;
            from[end] = start;
          }
        }
      }
      const ends = [];
      for (let end = ratios.length; end > 0; end = from[end]) ends.unshift(end);
      return ends;
    };

    let laidWidth = 0;
    const layout = () => {
      const width = gallery.clientWidth;
      if (!width || width === laidWidth) return;
      laidWidth = width;
      const rows = [];
      let start = 0;
      for (const end of breaks(width)) {
        const row = document.createElement('div');
        row.className = 'gallery-row';
        row.append(...photos.slice(start, end));
        rows.push(row);
        start = end;
      }
      gallery.replaceChildren(...rows);
      gallery.classList.add('is-laid-out');
      // Each photo's width on screen, so the browser loads the smallest copy that is sharp there
      for (const img of gallery.querySelectorAll('img')) {
        img.sizes = `${Math.ceil(img.getBoundingClientRect().width)}px`;
      }
    };
    layout();
    new ResizeObserver(layout).observe(gallery);
  })();

  // Loading: the photos on screen first, then those within a screen below, a few at a time, so on
  // a slow connection the photos in view aren't held up by ones further down. Each loads the
  // copy that is sharp at its size on screen (set above)
  (() => {
    const scroller = document.querySelector('.scroller');
    const waiting = new Set(document.querySelectorAll('.gallery img[data-srcset]'));
    const onScreen = new Set();
    const near = new Set();
    const AT_ONCE = 4;
    let loading = 0;
    const start = (img) => {
      waiting.delete(img);
      loading += 1;
      const done = () => { loading -= 1; next(); };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
    };
    const next = () => {
      while (loading < AT_ONCE) {
        const pick = (set) => { for (const img of set) if (waiting.has(img)) return img; return null; };
        const img = pick(onScreen) || pick(near);
        if (!img) return;
        start(img);
      }
    };
    const watch = (set, margin) => new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) set.add(e.target);
        else set.delete(e.target);
      }
      next();
    }, { root: scroller, rootMargin: margin });
    const screen = watch(onScreen, '0px');
    const below = watch(near, '0px 0px 100% 0px');
    for (const img of waiting) {
      screen.observe(img);
      below.observe(img);
    }
  })();

  // Lightbox: the photo grows from its place in the grid to the middle of the screen,
  // and shrinks back when the grey is clicked. It moves by scaling, so it stays smooth.
  // The grid's copy shows at once; the full photo takes its place once it has loaded in full
  (() => {
    const page = document.querySelector('.page');
    const gallery = document.querySelector('.gallery');
    const shade = document.querySelector('.lightbox-shade');
    const big = document.querySelector('.lightbox-photo');
    // Everything on the page but the lightbox, kept out of reach while a photo is open
    const rest = page.querySelectorAll(':scope > .header, :scope > .stage, :scope > .footer');
    const reach = (on) => rest.forEach((el) => { el.inert = !on; });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const EDGE = tokens.number('--edge');
    const RADIUS = tokens.number('--radius-photo');
    const FRAME = tokens.number('--photo-frame');
    let tile = null;      // the open photo's link
    let returning = null; // the photo that is shrinking back into the grid
    let motion = null;

    // Full photos, loaded and ready to draw. Loading starts as soon as a photo is pressed, or
    // pointed at with a mouse, so it is often ready by the time the photo opens
    const full = new Map();
    const fetchFull = (link) => {
      if (!full.has(link.href)) {
        const image = new Image();
        image.src = link.href;
        full.set(link.href, image.decode().then(() => image, () => null));
      }
      return full.get(link.href);
    };
    gallery.addEventListener('pointerdown', (e) => { const link = e.target.closest('a'); if (link) fetchFull(link); });
    gallery.addEventListener('pointerover', (e) => {
      const link = e.target.closest('a');
      if (link && e.pointerType === 'mouse') fetchFull(link);
    });

    // Photos fade in as they load
    for (const img of gallery.querySelectorAll('img')) {
      const show = () => img.classList.add('is-in');
      if (img.complete && img.naturalWidth) show();
      else img.addEventListener('load', show, { once: true });
    }

    // At most as much of the screen's height as the home page's photo frame (and inside the page edges), centered
    const middle = (img) => {
      const ratio = img.width / img.height;
      const width = Math.min(window.innerWidth - EDGE * 2, window.innerHeight * FRAME * ratio);
      const height = width / ratio;
      return { left: (window.innerWidth - width) / 2, top: (window.innerHeight - height) / 2, width, height };
    };
    const setBox = (r) => Object.assign(big.style, {
      left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
    });
    // The look of the big photo when shrunk onto a grid photo: moved, scaled, and with
    // corners that stay the same size on screen
    const onto = (img) => {
      const r = img.getBoundingClientRect();
      const b = { left: parseFloat(big.style.left), top: parseFloat(big.style.top), width: parseFloat(big.style.width), height: parseFloat(big.style.height) };
      const sx = r.width / b.width;
      const sy = r.height / b.height;
      return {
        transform: `translate(${r.left - b.left}px, ${r.top - b.top}px) scale(${sx}, ${sy})`,
        borderRadius: `${RADIUS / sx}px / ${RADIUS / sy}px`,
      };
    };
    const flat = { transform: 'none', borderRadius: `${RADIUS}px` };

    // Put a photo that was shrinking back in its place at once
    const settle = () => {
      motion?.cancel();
      motion = null;
      if (returning) returning.style.visibility = '';
      returning = null;
      page.classList.remove('is-photo');
      big.hidden = true;
      big.removeAttribute('src');
      big.style.backgroundImage = '';
    };

    const open = (link) => {
      settle();
      const img = link.querySelector('img');
      tile = link;
      // The grid's copy, already loaded, stays underneath, so nothing blank ever shows
      // (A photo opened before its copy has loaded shows the full photo as it arrives)
      const small = img.complete && img.naturalWidth ? img.currentSrc : '';
      big.src = small || link.href;
      big.style.backgroundImage = small ? `url("${small}")` : '';
      big.hidden = false;
      fetchFull(link).then((image) => {
        if (image && tile === link) big.src = image.src;
      });
      setBox(middle(img));
      img.style.visibility = 'hidden';
      shade.classList.add('is-open');
      // The header and footer fade out (see css/gallery.css)
      page.classList.add('is-photo', 'is-viewing');
      reach(false);
      shade.focus({ preventScroll: true });
      if (reduceMotion.matches) return;
      motion = big.animate([onto(img), flat], { duration: tokens.ms('--time-photo-open'), easing: tokens.raw('--ease-arrive') });
    };

    const close = () => {
      if (!tile) return;
      const link = tile;
      const img = link.querySelector('img');
      tile = null;
      shade.classList.remove('is-open');
      page.classList.remove('is-viewing');
      reach(true);
      link.focus({ preventScroll: true });
      returning = img;
      if (reduceMotion.matches) return settle();
      // Start from wherever the photo is now, even if it is still growing
      const style = getComputedStyle(big);
      const now = { transform: style.transform, borderRadius: style.borderRadius };
      motion?.cancel();
      motion = big.animate([now, onto(img)], { duration: tokens.ms('--time-photo-close'), easing: tokens.raw('--ease-return'), fill: 'forwards' });
      motion.onfinish = settle;
    };

    gallery.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(link);
    });
    shade.addEventListener('click', close);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', () => {
      if (tile) setBox(middle(tile.querySelector('img')));
    });
  })();
})();
