(() => {
  (function arrangePhotosInRows() {
    const shuffled = new WeakSet();
    const shuffleOnce = (gallery) => {
      const photos = [...gallery.querySelectorAll('a')];
      if (shuffled.has(gallery)) return photos;
      shuffled.add(gallery);
      for (let i = photos.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [photos[i], photos[j]] = [photos[j], photos[i]];
      }
      gallery.replaceChildren(...photos);
      return photos;
    };
    const aspectRatio = (a) => parseFloat(a.style.getPropertyValue('--ratio'));

    const rowTarget = (width, gap) => {
      if (tokens.phone.matches) {
        const portraitPhotos = 3;
        const portraitRatio = 3 / 4;
        const gapsWithHalfToSpare = portraitPhotos - 1 + 0.5;
        return { height: (width - gapsWithHalfToSpare * gap) / (portraitPhotos * portraitRatio), maxPhotos: portraitPhotos };
      }
      return { height: Math.min(Math.max(110, 0.18 * window.innerWidth), 260), maxPhotos: 8 };
    };

    const balancedRowEnds = (ratios, width) => {
      const gap = tokens.number('--gap-photo');
      const { height, maxPhotos } = rowTarget(width, gap);
      const leastMiss = [0];
      const bestStart = [0];
      for (let end = 1; end <= ratios.length; end++) {
        leastMiss[end] = Infinity;
        let sum = 0;
        for (let start = end - 1; start >= Math.max(0, end - maxPhotos); start--) {
          sum += ratios[start];
          const rowHeight = (width - (end - start - 1) * gap) / sum;
          const missByLog = Math.log(rowHeight / height);
          const total = leastMiss[start] + missByLog * missByLog;
          if (total < leastMiss[end]) {
            leastMiss[end] = total;
            bestStart[end] = start;
          }
        }
      }
      const ends = [];
      for (let end = ratios.length; end > 0; end = bestStart[end]) ends.unshift(end);
      return ends;
    };

    pages.setup('.gallery', function layOutRows({ leave }) {
      const gallery = document.querySelector('.gallery');
      const photos = shuffleOnce(gallery);
      const ratios = photos.map(aspectRatio);
      let laidOutWidth = 0;
      const layout = () => {
        const width = gallery.clientWidth;
        if (!width || width === laidOutWidth) return;
        laidOutWidth = width;
        const rows = [];
        let start = 0;
        for (const end of balancedRowEnds(ratios, width)) {
          const row = document.createElement('div');
          row.className = 'gallery-row';
          row.append(...photos.slice(start, end));
          rows.push(row);
          start = end;
        }
        gallery.replaceChildren(...rows);
        gallery.classList.add('is-laid-out');
        for (const img of gallery.querySelectorAll('img')) {
          img.sizes = `${Math.ceil(img.getBoundingClientRect().width)}px`;
        }
      };
      layout();
      const galleryObserver = new ResizeObserver(layout);
      galleryObserver.observe(gallery);
      leave(() => galleryObserver.disconnect());
    }, {
      preload: function loadFirstScreenAhead(page) {
        const photos = shuffleOnce(page.querySelector('.gallery'));
        const ratios = photos.map(aspectRatio);
        const sideMargin = document.querySelector('.footer').getBoundingClientRect().left;
        const width = window.innerWidth - 2 * sideMargin;
        const gap = tokens.number('--gap-photo');
        let start = 0;
        let heightFilled = 0;
        for (const end of balancedRowEnds(ratios, width)) {
          const height = (width - (end - start - 1) * gap) / ratios.slice(start, end).reduce((a, b) => a + b);
          for (let i = start; i < end; i++) {
            const { srcset } = photos[i].querySelector('img').dataset;
            Object.assign(new Image(), { sizes: `${Math.ceil(height * ratios[i])}px`, fetchPriority: 'low', srcset });
          }
          start = end;
          heightFilled += height + gap;
          if (heightFilled > window.innerHeight) break;
        }
      },
    });
  })();

  pages.setup('.gallery', function loadPhotosInViewFirst({ leave }) {
    const waiting = new Set(document.querySelectorAll('.gallery img[data-srcset]:not([srcset])'));
    const onScreen = new Set();
    const nearby = new Set();
    const MAX_LOADING = 4;
    let loading = 0;
    const load = (img) => {
      waiting.delete(img);
      loading += 1;
      const done = () => { loading -= 1; loadNext(); };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
    };
    const loadNext = () => {
      while (loading < MAX_LOADING) {
        const firstWaiting = (set) => { for (const img of set) if (waiting.has(img)) return img; return null; };
        const img = firstWaiting(onScreen) || firstWaiting(nearby);
        if (!img) return;
        load(img);
      }
    };
    const trackVisible = (set, margin) => new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) set.add(e.target);
        else set.delete(e.target);
      }
      loadNext();
    }, { rootMargin: margin });
    const screenObserver = trackVisible(onScreen, '0px');
    const nearbyObserver = trackVisible(nearby, '0px 0px 100% 0px');
    for (const img of waiting) {
      screenObserver.observe(img);
      nearbyObserver.observe(img);
    }
    leave(() => {
      waiting.clear();
      screenObserver.disconnect();
      nearbyObserver.disconnect();
    });
  });

  pages.setup('.gallery', function openPhotosInLightbox({ signal, leave }) {
    const page = document.querySelector('.page');
    const gallery = document.querySelector('.gallery');
    const shade = document.querySelector('.lightbox-shade');
    const largePhoto = document.querySelector('.lightbox-photo');
    const pageParts = page.querySelectorAll(':scope > .header, :scope > .stage, :scope > .footer');
    const setPageReachable = (on) => pageParts.forEach((el) => { el.inert = !on; });
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const EDGE = tokens.number('--edge');
    const RADIUS = tokens.number('--radius-photo');
    const FRAME = tokens.number('--photo-frame');
    let openLink = null;
    let shrinkingPhoto = null;
    let animation = null;

    const fullPhotos = new Map();
    const loadFullPhoto = (link) => {
      if (!fullPhotos.has(link.href)) {
        const image = new Image();
        image.src = link.href;
        fullPhotos.set(link.href, image.decode().then(() => image, () => null));
      }
      return fullPhotos.get(link.href);
    };
    gallery.addEventListener('pointerdown', (e) => { const link = e.target.closest('a'); if (link) loadFullPhoto(link); }, { signal });
    gallery.addEventListener('pointerover', (e) => {
      const link = e.target.closest('a');
      if (link && e.pointerType === 'mouse') loadFullPhoto(link);
    }, { signal });

    for (const img of gallery.querySelectorAll('img')) {
      const show = () => img.classList.add('is-in');
      if (img.complete && img.naturalWidth) show();
      else img.addEventListener('load', show, { once: true });
    }

    const centeredBox = (img) => {
      const ratio = img.width / img.height;
      const width = Math.min(window.innerWidth - EDGE * 2, window.innerHeight * FRAME * ratio);
      const height = width / ratio;
      return { left: (window.innerWidth - width) / 2, top: (window.innerHeight - height) / 2, width, height };
    };
    const setBox = (r) => Object.assign(largePhoto.style, {
      left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`,
    });
    const shrunkOnto = (img) => {
      const r = img.getBoundingClientRect();
      const b = { left: parseFloat(largePhoto.style.left), top: parseFloat(largePhoto.style.top), width: parseFloat(largePhoto.style.width), height: parseFloat(largePhoto.style.height) };
      const sx = r.width / b.width;
      const sy = r.height / b.height;
      return {
        transform: `translate(${r.left - b.left}px, ${r.top - b.top}px) scale(${sx}, ${sy})`,
        borderRadius: `${RADIUS / sx}px / ${RADIUS / sy}px`,
      };
    };
    const fullSize = { transform: 'none', borderRadius: `${RADIUS}px` };

    const putPhotoAway = () => {
      animation?.cancel();
      animation = null;
      if (shrinkingPhoto) shrinkingPhoto.style.visibility = '';
      shrinkingPhoto = null;
      largePhoto.hidden = true;
      page.classList.remove('is-photo-out');
      largePhoto.removeAttribute('src');
      largePhoto.style.backgroundImage = '';
    };

    const open = (link) => {
      putPhotoAway();
      const img = link.querySelector('img');
      openLink = link;
      const gridCopy = img.complete && img.naturalWidth ? img.currentSrc : '';
      largePhoto.src = gridCopy || link.href;
      largePhoto.style.backgroundImage = gridCopy ? `url("${gridCopy}")` : '';
      largePhoto.hidden = false;
      page.classList.add('is-photo-out');
      loadFullPhoto(link).then((image) => {
        if (image && openLink === link) largePhoto.src = image.src;
      });
      setBox(centeredBox(img));
      img.style.visibility = 'hidden';
      pages.spreadBehindBars(shade);
      shade.classList.add('is-open');
      page.classList.add('is-viewing');
      setPageReachable(false);
      shade.focus({ preventScroll: true });
      if (reduceMotion.matches) return;
      animation = largePhoto.animate([shrunkOnto(img), fullSize], { duration: tokens.ms('--time-photo-open'), easing: tokens.raw('--ease-arrive') });
    };

    const close = () => {
      if (!openLink) return;
      const link = openLink;
      const img = link.querySelector('img');
      openLink = null;
      shade.classList.remove('is-open');
      page.classList.remove('is-viewing');
      setPageReachable(true);
      link.focus({ preventScroll: true });
      shrinkingPhoto = img;
      if (reduceMotion.matches) return putPhotoAway();
      const style = getComputedStyle(largePhoto);
      const now = { transform: style.transform, borderRadius: style.borderRadius };
      animation?.cancel();
      animation = largePhoto.animate([now, shrunkOnto(img)], { duration: tokens.ms('--time-photo-close'), easing: tokens.raw('--ease-return'), fill: 'forwards' });
      animation.onfinish = putPhotoAway;
    };

    gallery.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(link);
    }, { signal });
    shade.addEventListener('click', close, { signal });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); }, { signal });
    window.addEventListener('resize', () => {
      if (!openLink) return;
      pages.spreadBehindBars(shade);
      setBox(centeredBox(openLink.querySelector('img')));
    }, { signal });
    leave(() => {
      if (openLink) {
        shrinkingPhoto = openLink.querySelector('img');
        openLink = null;
        shade.classList.remove('is-open');
        page.classList.remove('is-viewing');
        setPageReachable(true);
      }
      putPhotoAway();
    });
  });
})();
