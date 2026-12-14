(function() {
  const MINIMUM_LOADER_MS = 700;
  const SOFT_LOADER_MS = 2500;
  const HARD_LOADER_MS = 4000;
  const STORY_DURATION = 5000;

  const galleryImages = window.GalleryPhotos.gallery;
  const carouselImages = window.GalleryPhotos.carousel;
  let galleryColumns = [];
  let columnHeights = [];
  let galleryElements = [];
  let carouselSlides = new Map();
  let carouselLayout = null;
  let carouselController = null;
  let carouselActive = document.getElementById('home')?.classList.contains('active') ?? false;
  let loadingAnimationObserver = null;
  let galleryNextReveal = 0;
  let galleryResults = new Map();
  let galleryRevealed = new Set();
  let galleryDownloadsStarted = false;
  let carouselDownloadsStarted = false;

  const imageRequests = new Map();
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxPreview = document.getElementById('lightbox-preview');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxTapPrev = document.getElementById('lightbox-tap-prev');
  const lightboxTapNext = document.getElementById('lightbox-tap-next');
  const lightboxPauseZone = document.getElementById('lightbox-pause-zone');
  const lightboxHintOverlay = document.getElementById('lightbox-hint-overlay');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const lightboxStoryProgress = document.getElementById('lightbox-story-progress');
  const lightboxThumbs = document.getElementById('lightbox-thumbs');
  const lightboxPlayState = document.getElementById('lightbox-play-state');
  const PAUSE_HINT_SEEN_KEY = 'gallery-pause-hint-seen';
  const PAUSE_HINT_MS = 1400;

  let currentImageIndex = 0;
  let lightboxRequestToken = 0;
  let storyTimer = null;
  let storyStartedAt = 0;
  let storyRemaining = STORY_DURATION;
  let storyPaused = false;
  let lightboxScrollY = 0;
  let lightboxTrigger = null;
  let backgroundStates = [];
  let thumbButtons = [];
  let thumbsTouchedAt = 0;
  let chromeHideTimer = null;

  function isLightboxOpen() {
    return lightbox.classList.contains('active');
  }

  function fillPreview({ el, preview, imageData }) {
    if (preview?.isConnected && imageData.preview && !el.classList.contains('is-sharp') && !preview.getAttribute('src')) {
      preview.src = imageData.preview;
    }
  }

  function loadPreviews() {
    fetch('/gallery/previews.json')
      .then(response => response.ok ? response.json() : {})
      .then(previews => {
        galleryImages.forEach(imageData => { imageData.preview = previews[imageData.id] || ''; });
        galleryElements.forEach(fillPreview);
        carouselSlides.forEach((copies) => copies.forEach(fillPreview));
        thumbButtons.forEach((button, index) => {
          const { preview } = galleryImages[index];
          if (preview) button.style.backgroundImage = `url("${preview}")`;
        });
        if (isLightboxOpen() && !lightbox.classList.contains('is-sharp') && !lightboxPreview.getAttribute('src')) {
          lightboxPreview.src = galleryImages[currentImageIndex].preview;
        }
      })
      .catch(() => {});
  }

  function requestImage(imageData, priority = 'auto') {
    const existing = imageRequests.get(imageData.id);
    if (existing?.status === 'loaded') return Promise.resolve(existing);
    if (existing?.status === 'loading') {
      if (priority === 'high') existing.loader.fetchPriority = 'high';
      return existing.promise;
    }

    const loader = new Image();
    const state = { status: 'loading', loader, promise: null };
    loader.decoding = 'async';
    loader.fetchPriority = priority;

    state.promise = new Promise((resolve, reject) => {
      loader.addEventListener('load', () => {
        state.status = 'loaded';
        resolve(state);
      }, { once: true });
      loader.addEventListener('error', () => {
        state.status = 'error';
        reject(new Error(`Could not load ${imageData.url}`));
      }, { once: true });
      loader.src = imageData.url;
    });

    imageRequests.set(imageData.id, state);
    return state.promise;
  }

  function setImageDimensions(imgEl, imageData) {
    if (!imageData.width || !imageData.height) return;
    imgEl.width = imageData.width;
    imgEl.height = imageData.height;
  }

  function createImageLayers(imageData, context) {
    const preview = document.createElement('img');
    preview.className = 'progressive-image-preview';
    if (imageData.preview) preview.src = imageData.preview;
    preview.alt = '';
    preview.setAttribute('aria-hidden', 'true');
    preview.decoding = 'async';
    setImageDimensions(preview, imageData);

    const original = document.createElement('img');
    original.className = 'progressive-image-original';
    original.alt = context === 'carousel' ? '' : (imageData.title || 'Gallery photo');
    original.decoding = 'async';
    setImageDimensions(original, imageData);

    return { preview, original };
  }

  function observeLoadingAnimation(container) {
    if (!('IntersectionObserver' in window)) {
      container.classList.add('is-loading-visible');
      return;
    }
    if (!loadingAnimationObserver) {
      loadingAnimationObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('is-loading-visible', entry.isIntersecting);
        });
      }, { rootMargin: '100px', threshold: 0.01 });
    }
    loadingAnimationObserver.observe(container);
  }

  function stopLoadingAnimation(container) {
    container.classList.remove('is-loading-visible');
    loadingAnimationObserver?.unobserve(container);
  }

  function markFailed(container) {
    container.classList.add('image-load-failed');
    stopLoadingAnimation(container);
  }

  async function revealOriginal({ el: container, original, preview, imageData }, priority = 'auto', instantIfOffscreen = false) {
    if (container.classList.contains('is-sharp')) return true;
    try {
      await requestImage(imageData, priority);
      if (!original.src) original.src = imageData.url;
      try {
        if (original.decode) await original.decode();
      } catch (error) {}
      if (instantIfOffscreen) {
        const rect = container.getBoundingClientRect();
        if (rect.right < -100 || rect.left > window.innerWidth + 100) {
          container.classList.add('is-sharp-instant');
        }
      }
      container.classList.add('is-sharp');
      stopLoadingAnimation(container);
      if (preview?.isConnected) {
        if (container.classList.contains('is-sharp-instant')) preview.remove();
        else window.setTimeout(() => preview.remove(), 80);
      }
      return true;
    } catch (error) {
      markFailed(container);
      return false;
    }
  }

  function getColumnCount() {
    const width = window.innerWidth;
    if (width <= 480) return 1;
    if (width <= 768) return 2;
    if (width <= 1024) return 3;
    return 4;
  }

  function getRenderedImageHeight(imageData) {
    if (!imageData.width || !imageData.height || galleryColumns.length === 0) return 200;
    const columnWidth = galleryColumns[0].offsetWidth || 200;
    return (imageData.height / imageData.width) * columnWidth;
  }

  function getShortestColumnIndex() {
    return columnHeights.indexOf(Math.min(...columnHeights));
  }

  function placeInShortestColumn(element, height) {
    const index = getShortestColumnIndex();
    galleryColumns[index].appendChild(element);
    columnHeights[index] += height + 6;
  }

  function createGalleryItem(imageData, index) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'gallery-item progressive-image';
    item.dataset.galleryIndex = String(index);
    item.dataset.imageId = imageData.id;
    item.setAttribute('aria-label', `Open ${imageData.title || 'gallery photo'}`);
    item.style.aspectRatio = `${imageData.width} / ${imageData.height}`;

    const { preview, original } = createImageLayers(imageData, 'gallery');
    item.append(preview, original);
    observeLoadingAnimation(item);
    item.addEventListener('click', () => openLightbox(index));
    galleryElements[index] = { el: item, preview, original, imageData };
    return item;
  }

  function buildGalleryGrid() {
    const galleryGrid = document.getElementById('gallery-grid');
    if (!galleryGrid || !galleryImages.length) return;

    galleryGrid.innerHTML = '';
    galleryColumns = [];
    columnHeights = [];
    galleryElements = [];

    const columnCount = getColumnCount();
    for (let i = 0; i < columnCount; i++) {
      const column = document.createElement('div');
      column.className = 'gallery-column';
      galleryGrid.appendChild(column);
      galleryColumns.push(column);
      columnHeights.push(0);
    }

    galleryImages.forEach((imageData, index) => {
      const item = createGalleryItem(imageData, index);
      placeInShortestColumn(item, getRenderedImageHeight(imageData));
      if (galleryRevealed.has(index)) {
        if (imageRequests.get(imageData.id)?.status === 'loaded') revealOriginal(galleryElements[index]);
        else markFailed(item);
      }
    });
  }

  function startGalleryDownloads(urgent = true) {
    if (galleryDownloadsStarted || !galleryImages.length) return;
    galleryDownloadsStarted = true;
    const firstGroupSize = urgent ? getColumnCount() * 3 : 0;

    galleryImages.forEach((imageData, index) => {
      requestImage(imageData, index < firstGroupSize ? 'high' : 'auto')
        .then(() => galleryResults.set(index, true))
        .catch(() => galleryResults.set(index, false))
        .finally(flushGalleryResults);
    });
  }

  function flushGalleryResults() {
    while (galleryNextReveal < galleryImages.length) {
      const groupEnd = Math.min(galleryNextReveal + getColumnCount(), galleryImages.length);
      for (let index = galleryNextReveal; index < groupEnd; index++) {
        if (!galleryRevealed.has(index) && !galleryResults.has(index)) return;
      }
      for (let index = galleryNextReveal; index < groupEnd; index++) {
        if (!galleryRevealed.has(index)) revealGalleryResult(index);
      }
      galleryNextReveal = groupEnd;
    }
  }

  function revealGalleryResult(index) {
    const succeeded = galleryResults.get(index);
    galleryResults.delete(index);
    galleryRevealed.add(index);
    const entry = galleryElements[index];
    if (!entry) return;
    if (succeeded) revealOriginal(entry);
    else markFailed(entry.el);
  }

  function createCarouselSlide(imageData, isCopy) {
    const slide = document.createElement('div');
    slide.className = 'photo-carousel-slide progressive-image';
    slide.dataset.imageId = imageData.id;
    slide.style.aspectRatio = `${imageData.width} / ${imageData.height}`;
    if (isCopy) slide.setAttribute('aria-hidden', 'true');
    else slide.setAttribute('aria-label', imageData.title || 'Gallery photo');

    const { preview, original } = createImageLayers(imageData, 'carousel');
    slide.append(preview, original);
    observeLoadingAnimation(slide);
    const copies = carouselSlides.get(imageData.id) || [];
    copies.push({ el: slide, preview, original, imageData });
    carouselSlides.set(imageData.id, copies);
    return slide;
  }

  function buildCarouselTrack() {
    const carousel = document.getElementById('photo-carousel');
    if (!carousel || !carouselImages.length) return null;

    carouselSlides = new Map();
    const n = carouselImages.length;
    const refHeight = 200;
    const estWidth = (img) => (img.width / img.height) * refHeight + 8;

    // Only buffer enough slides on the left (for forward swipe overshoot) and right
    // (for viewport + backward swipe glide) instead of duplicating the entire set.
    const leftBuffer = [];
    let leftEst = 0;
    for (let k = 0; k < n && (leftEst < 3800 || leftBuffer.length < 6); k++) {
      const img = carouselImages[((n - 1 - k) % n + n) % n];
      leftBuffer.unshift(img);
      leftEst += estWidth(img);
    }

    const rightBuffer = [];
    let rightEst = 0;
    const rightTarget = Math.max(window.innerWidth, 1600) + 3200;
    for (let k = 0; k < n && (rightEst < rightTarget || rightBuffer.length < 8); k++) {
      const img = carouselImages[k % n];
      rightBuffer.push(img);
      rightEst += estWidth(img);
    }

    const cruiseEl = document.createElement('div');
    cruiseEl.className = 'photo-carousel-cruise';
    const offsetEl = document.createElement('div');
    offsetEl.className = 'photo-carousel-offset';
    const track = document.createElement('div');
    track.className = 'photo-carousel-track';

    const allSlides = [
      ...leftBuffer.map((imageData) => createCarouselSlide(imageData, true)),
      ...carouselImages.map((imageData) => createCarouselSlide(imageData, false)),
      ...rightBuffer.map((imageData) => createCarouselSlide(imageData, true)),
    ];
    const leftFirst = allSlides[0];
    const mainFirst = allSlides[leftBuffer.length];
    const rightFirst = allSlides[leftBuffer.length + n];

    // Group slides into modest ~6-slide chunks so every painted GPU layer stays compact
    // for mobile/Safari CALayer limits and offscreen reveals never repaint visible slides.
    const CHUNK_SIZE = 6;
    for (let i = 0; i < allSlides.length; i += CHUNK_SIZE) {
      const chunk = document.createElement('div');
      chunk.className = 'photo-carousel-chunk';
      for (let j = i; j < Math.min(i + CHUNK_SIZE, allSlides.length); j++) {
        chunk.appendChild(allSlides[j]);
      }
      track.appendChild(chunk);
    }

    offsetEl.appendChild(track);
    cruiseEl.appendChild(offsetEl);
    carousel.replaceChildren(cruiseEl);

    carouselLayout = { carousel, cruiseEl, offsetEl, track, leftFirst, mainFirst, rightFirst };
    if (carouselDownloadsStarted) {
      carouselSlides.forEach((copies) => copies.forEach((entry) => revealOriginal(entry, 'auto', true)));
    }
    return carouselLayout;
  }

  function revealCarouselImage(imageData, priority = 'auto', instantIfOffscreen = false) {
    const copies = carouselSlides.get(imageData.id);
    if (!copies) return Promise.resolve(false);
    return Promise.all(copies.map((entry) => revealOriginal(entry, priority, instantIfOffscreen))).then((results) => results[0]);
  }

  async function preloadInitialImages(progress) {
    const startedAt = performance.now();
    progress.report('manifest');
    if (!galleryImages.length) {
      progress.report('previews');
      progress.report('carousel');
      await waitUntil(startedAt + MINIMUM_LOADER_MS);
      return;
    }

    buildCarouselTrack();
    progress.report('previews');

    // The page head already chose and preloaded the photos that fill the strip.
    const criticalImages = carouselImages.slice(0, window.GalleryPhotos.initialCount || 2);
    const totalBytes = criticalImages.reduce((sum, image) => sum + (image.fileSize || 1), 0);
    let completedBytes = 0;
    let sharpCount = 0;
    let finished = false;
    let passedMinimum = false;
    let passedSoftLimit = false;

    await new Promise((resolve) => {
      const finish = () => {
        if (finished) return;
        finished = true;
        resolve();
      };
      const checkReadiness = () => {
        const allSharp = sharpCount === criticalImages.length;
        if (passedMinimum && (allSharp || (passedSoftLimit && sharpCount >= 1))) finish();
      };

      const scheduleFromStart = (deadline, callback) => {
        const elapsed = performance.now() - startedAt;
        window.setTimeout(callback, Math.max(0, deadline - elapsed));
      };

      scheduleFromStart(MINIMUM_LOADER_MS, () => { passedMinimum = true; checkReadiness(); });
      scheduleFromStart(SOFT_LOADER_MS, () => { passedSoftLimit = true; checkReadiness(); });
      scheduleFromStart(HARD_LOADER_MS, finish);

      criticalImages.forEach((imageData) => {
        revealCarouselImage(imageData, 'high')
          .then((succeeded) => { if (succeeded) sharpCount++; })
          .finally(() => {
            completedBytes += imageData.fileSize || 1;
            const fraction = totalBytes ? completedBytes / totalBytes : 1;
            progress.report('carousel', fraction);
            checkReadiness();
          });
      });
    });
    progress.report('carousel');
    loadPreviews();
  }

  function waitUntil(timestamp) {
    return new Promise((resolve) => window.setTimeout(resolve, Math.max(0, timestamp - performance.now())));
  }

  // Start every photo download, in the order the current page shows them.
  function loadRemainingImages(sectionId) {
    if (sectionId === 'gallery') {
      startGalleryDownloads();
      startCarouselDownloads();
    } else {
      startCarouselDownloads();
    }
  }

  function startCarouselDownloads() {
    if (carouselDownloadsStarted || !carouselImages.length) return;
    carouselDownloadsStarted = true;

    // Order photos outward from the starting viewport (both ahead and behind for backward swipes)
    // and decode in small concurrent batches so WebP decoding never spikes frame time.
    const n = carouselImages.length;
    const initial = Math.min(n, window.GalleryPhotos.initialCount || 2);
    const ordered = [];
    const seen = new Set();
    const pushIndex = (idx) => {
      const wrapped = ((idx % n) + n) % n;
      if (!seen.has(wrapped)) {
        seen.add(wrapped);
        ordered.push(carouselImages[wrapped]);
      }
    };
    for (let i = 0; i < initial; i++) pushIndex(i);
    for (let step = 0; step < n; step++) {
      pushIndex(initial + step);
      if (step < 12) pushIndex(n - 1 - step);
    }

    let cursor = 0;
    const CONCURRENCY = 3;
    async function worker() {
      while (cursor < ordered.length) {
        const imageData = ordered[cursor++];
        await revealCarouselImage(imageData, 'auto', true);
      }
    }
    for (let i = 0; i < Math.min(CONCURRENCY, ordered.length); i++) worker();
  }

  function loadPhotoCarousel() {
    if (!carouselLayout || !carouselLayout.track.isConnected) buildCarouselTrack();
    if (carouselLayout) initCarouselScroll(carouselLayout);
  }

  function initCarouselScroll(layout) {
    const { carousel, cruiseEl, offsetEl, track, leftFirst, mainFirst, rightFirst } = layout;
    if (!carousel || track.dataset.moving) return;
    track.dataset.moving = 'true';

    // Normal cruise speed in CSS pixels per second — identical travel speed on 60Hz, 120Hz, 144Hz+,
    // while the GPU compositor evaluates the analytic motion at every native hardware vsync.
    const SPEED = 80;
    // Analytic C2-continuous forward settle curve: cubic-bezier(x1, 1, x2, 1) over 2s.
    // y1 = y2 = 1 guarantees exact initial swipe velocity, zero overshoot dip below SPEED,
    // and zero velocity AND zero acceleration discontinuity when the slow-down finishes.
    const SETTLE_TIME = 2;
    const FORWARD_X1 = 0.158;
    const FORWARD_X2 = 0.585;
    // Backward glide + ease-up time constants (seconds), also rendered as a single analytic C2 curve.
    const BACK_GLIDE_TIME = 0.33;
    const BACK_EASE_TIME = 0.6;

    // Two-layer GPU compositor superposition:
    //   totalX(t) = cruiseX(t) + offsetX(t)
    // - `cruiseEl` runs ONE 2-keyframe linear infinite animation at constant SPEED forever.
    // - `offsetEl` runs ONE 2-keyframe analytic cubic-bezier animation from D -> 0px.
    // Because each layer has at most one animation, both stay 100% on the GPU compositor thread
    // (zero compositeFailed, zero main-thread frames during cruise or settle) and there is NO
    // handoff or animation swap when the slow-down ends — cruiseEl never stops or restarts.
    let leftPad = 0;
    let setWidth = 0;
    let rightPad = 0;
    let held = null;
    let savedPosition = 0;
    let cruiseAnim = null;
    let offsetAnim = null;
    let touch = null;
    let wheel = null;

    function measure() {
      const leftRect = leftFirst.getBoundingClientRect();
      const mainRect = mainFirst.getBoundingClientRect();
      const rightRect = rightFirst.getBoundingClientRect();
      const trackRect = track.getBoundingClientRect();
      leftPad = mainRect.left - leftRect.left;
      setWidth = rightRect.left - mainRect.left;
      rightPad = trackRect.right - rightRect.left;
    }

    function wrap(position) {
      return setWidth > 0 ? ((position % setWidth) + setWidth) % setWidth : 0;
    }

    function rawPosition() {
      if (held !== null) return held;
      if (!setWidth) return savedPosition;
      return carousel.getBoundingClientRect().left - mainFirst.getBoundingClientRect().left;
    }

    function currentPosition() {
      return wrap(rawPosition());
    }

    function moving() {
      return !reducedMotionQuery.matches;
    }

    function stopAnimations() {
      if (cruiseAnim) {
        cruiseAnim.cancel();
        cruiseAnim = null;
      }
      if (offsetAnim) {
        offsetAnim.cancel();
        offsetAnim = null;
      }
      cruiseEl.getAnimations().forEach((a) => a.cancel());
      offsetEl.getAnimations().forEach((a) => a.cancel());
    }

    function placeStatic(position) {
      cruiseEl.style.transform = `translate3d(${(-(leftPad + position)).toFixed(3)}px,0,0)`;
      offsetEl.style.transform = 'translate3d(0px,0,0)';
    }

    function clampDistance(distance) {
      const maxForward = Math.max(0, leftPad - 64);
      const maxBackward = Math.max(0, rightPad - carousel.clientWidth - 64);
      return Math.max(-maxBackward, Math.min(maxForward, distance));
    }

    function forwardMove(fromSpeed) {
      const clampedSpeed = Math.min(6000, Math.max(0, fromSpeed));
      const deltaV = clampedSpeed - SPEED;
      if (Math.abs(deltaV) < 1) return null;
      const distance = clampDistance(deltaV * FORWARD_X1 * SETTLE_TIME);
      if (Math.abs(distance) < 0.5) return null;
      const x1 = Math.max(0.05, Math.min(0.4, distance / (deltaV * SETTLE_TIME)));
      const x2 = Math.max(x1, FORWARD_X2);
      return {
        distance,
        duration: SETTLE_TIME,
        easing: `cubic-bezier(${x1.toFixed(4)}, 1, ${x2.toFixed(4)}, 1)`,
      };
    }

    function backwardMove(fromSpeed) {
      const clampedSpeed = Math.max(-6000, fromSpeed);
      const glideTime = clampedSpeed < -15 ? BACK_GLIDE_TIME * Math.log(-clampedSpeed / 15) : 0;
      const easeTime = BACK_EASE_TIME * Math.log(SPEED / 0.5);
      const duration = glideTime + easeTime;
      const rawDistance = (clampedSpeed < -15 ? BACK_GLIDE_TIME * (clampedSpeed + 15) - SPEED * glideTime : 0)
        - SPEED * BACK_EASE_TIME * (1 - 0.5 / SPEED);
      const distance = clampDistance(rawDistance);
      if (Math.abs(distance) < 0.5) return null;
      const x1 = Math.max(0.03, Math.min(0.4, distance / ((clampedSpeed - SPEED) * duration)));
      const x2 = Math.min(0.48, Math.max(x1, 4.2 * x1 - 0.16));
      return {
        distance,
        duration,
        easing: `cubic-bezier(${x1.toFixed(4)}, 1, ${x2.toFixed(4)}, 1)`,
      };
    }

    function run(from, move) {
      stopAnimations();
      held = null;
      if (!setWidth) measure();
      const wrappedFrom = wrap(from);
      savedPosition = wrappedFrom;
      if (!carouselActive || !moving() || !setWidth) {
        if (setWidth) placeStatic(wrappedFrom);
        return;
      }

      const distance = move ? move.distance : 0;
      const cruiseStart = wrap(wrappedFrom + distance);
      const cruiseDurationMs = (setWidth / SPEED) * 1000;
      const delayMs = -(cruiseStart / SPEED) * 1000;

      // Resting inline transforms match the post-settle state (offsetEl at 0px).
      cruiseEl.style.transform = `translate3d(${(-leftPad).toFixed(4)}px,0,0)`;
      offsetEl.style.transform = 'translate3d(0px,0,0)';

      cruiseAnim = cruiseEl.animate(
        [
          { transform: `translate3d(${(-leftPad).toFixed(4)}px,0,0)` },
          { transform: `translate3d(${(-(leftPad + setWidth)).toFixed(4)}px,0,0)` },
        ],
        {
          duration: cruiseDurationMs,
          iterations: Infinity,
          delay: delayMs,
          easing: 'linear',
        },
      );

      if (move && Math.abs(distance) >= 0.5) {
        offsetAnim = offsetEl.animate(
          [
            { transform: `translate3d(${distance.toFixed(4)}px,0,0)` },
            { transform: 'translate3d(0px,0,0)' },
          ],
          {
            duration: move.duration * 1000,
            easing: move.easing,
            fill: 'backwards',
          },
        );
        const anim = offsetAnim;
        anim.onfinish = () => {
          if (offsetAnim === anim) offsetAnim = null;
        };
      }
    }

    // Grab the strip from the compositor at its exact current visual position.
    function hold() {
      if (held === null) {
        if (!setWidth) measure();
        let pos = rawPosition();
        const minPos = -leftPad + 128;
        const maxPos = setWidth + rightPad - carousel.clientWidth - 128;
        if (setWidth > 0 && (pos < minPos || pos > maxPos)) pos = wrap(pos);
        held = pos;
        stopAnimations();
        placeStatic(held);
      }
    }

    function moveHeld(by) {
      if (held === null || !setWidth) return;
      held += by;
      const minPos = -leftPad + 128;
      const maxPos = setWidth + rightPad - carousel.clientWidth - 128;
      if (held < minPos) held += setWidth;
      else if (held > maxPos) held -= setWidth;
      placeStatic(held);
    }

    // Touch input: coalesced to native display rAF (60/90/120/144/240Hz) while dragging,
    // then handed directly to the two-layer GPU compositor on release.
    function flushTouch() {
      if (!touch) return;
      touch.frame = null;
      if (touch.pending) {
        moveHeld(touch.pending);
        touch.pending = 0;
      }
    }

    function release(fingerSpeed) {
      if (touch?.frame) cancelAnimationFrame(touch.frame);
      flushTouch();
      const from = held ?? currentPosition();
      touch = null;
      run(from, fingerSpeed < -20 ? backwardMove(fingerSpeed) : forwardMove(Math.max(0, fingerSpeed)));
    }

    carousel.addEventListener('touchstart', (event) => {
      if (event.touches.length !== 1) {
        if (touch) release(0);
        return;
      }
      const finger = event.touches[0];
      touch = {
        startX: finger.clientX,
        startY: finger.clientY,
        lastX: finger.clientX,
        axis: null,
        pending: 0,
        frame: null,
        samples: [],
      };
      wheel = null;
      hold();
    }, { passive: true });

    carousel.addEventListener('touchmove', (event) => {
      if (!touch || event.touches.length !== 1) return;
      const finger = event.touches[0];
      if (!touch.axis) {
        const acrossX = Math.abs(finger.clientX - touch.startX);
        const acrossY = Math.abs(finger.clientY - touch.startY);
        if (acrossX + acrossY < 6) return;
        touch.axis = acrossX >= acrossY ? 'x' : 'y';
        if (touch.axis === 'y') {
          release(0);
          return;
        }
        touch.lastX = finger.clientX;
      }
      touch.pending += touch.lastX - finger.clientX;
      touch.lastX = finger.clientX;
      touch.samples.push([event.timeStamp, finger.clientX]);
      while (touch.samples.length > 2 && event.timeStamp - touch.samples[0][0] > 80) {
        touch.samples.shift();
      }
      if (!touch.frame) touch.frame = requestAnimationFrame(flushTouch);
    }, { passive: true });

    const lift = (event) => {
      if (!touch) return;
      const samples = touch.samples;
      let fingerSpeed = 0;
      if (samples.length >= 2) {
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = last[0] - first[0];
        if (event.timeStamp - last[0] < 65 && dt >= 8) {
          fingerSpeed = -(last[1] - first[1]) / (dt / 1000);
        }
      }
      release(fingerSpeed);
    };
    carousel.addEventListener('touchend', lift, { passive: true });
    carousel.addEventListener('touchcancel', lift, { passive: true });

    // Trackpads and horizontal mouse wheels: 1:1 displacement synced to native rAF with
    // inter-event velocity measurement, smooth bridging across uneven/batched XWayland
    // events, and a continuous SPEED floor on forward scrolls, then a seamless handoff
    // to the two-layer GPU compositor.
    function wheelFrame(time) {
      if (!wheel) return;
      const seconds = wheel.lastFrame === null
        ? 1 / 60
        : Math.min(0.05, Math.max(0, (time - wheel.lastFrame) / 1000));
      wheel.lastFrame = time;

      if (performance.now() - wheel.lastEvent > 75) {
        const finalSpeed = wheel.dir > 0 && moving() ? Math.max(SPEED, wheel.speed) : wheel.speed;
        wheel = null;
        run(held, finalSpeed < -20 ? backwardMove(finalSpeed) : forwardMove(Math.max(0, finalSpeed)));
        return;
      }

      if (seconds > 0) {
        if (wheel.pending) {
          const delta = wheel.pending;
          wheel.pending = 0;
          const nextDir = delta > 0 ? 1 : -1;
          if (nextDir !== wheel.dir) {
            wheel.dir = nextDir;
            wheel.bridged = 0;
          }
          const inputDt = wheel.lastInputFrame === null
            ? seconds
            : Math.max(seconds, (time - wheel.lastInputFrame) / 1000);
          wheel.lastInputFrame = time;
          const instSpeed = delta / inputDt;
          const clamped = wheel.dir > 0 && moving() ? Math.max(SPEED, instSpeed) : instSpeed;
          wheel.speed = Math.abs(clamped) < Math.abs(wheel.speed)
            ? clamped
            : wheel.speed * 0.35 + clamped * 0.65;
          if (wheel.dir > 0 && moving()) wheel.speed = Math.max(SPEED, wheel.speed);

          let step;
          if (wheel.bridged === 0) {
            // Normal 1-event-per-frame trackpad: exact 1:1 follow (floored at SPEED forward).
            step = wheel.dir > 0 && moving() ? Math.max(delta, SPEED * seconds) : delta;
          } else {
            // Batched/uneven event arrival: never double-step and never dip below new speed.
            const unbridged = wheel.dir > 0
              ? Math.max(0, delta - wheel.bridged)
              : Math.min(0, delta - wheel.bridged);
            const targetStep = wheel.speed * seconds;
            step = wheel.dir > 0
              ? Math.max(targetStep, unbridged)
              : Math.min(targetStep, unbridged);
            wheel.bridged = 0;
          }
          if (step) moveHeld(step);
        } else if (!wheel.discrete) {
          const bridgeSpeed = wheel.dir > 0 && moving() ? Math.max(SPEED, wheel.speed) : wheel.speed;
          const step = bridgeSpeed * seconds;
          moveHeld(step);
          wheel.bridged += step;
        } else if (wheel.dir > 0 && moving()) {
          moveHeld(SPEED * seconds);
        }
      }
      requestAnimationFrame(wheelFrame);
    }

    carousel.addEventListener('wheel', (event) => {
      if (touch || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const by = event.deltaX * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? carousel.clientWidth : 1);
      // Ignore tiny trailing OS inertia ticks (<= 2px forward) when already cruising smoothly on the GPU.
      if (!wheel && !offsetAnim && moving() && by > 0 && by <= 2) return;
      const now = performance.now();
      if (!wheel) {
        hold();
        const initialSpeed = moving() ? SPEED : 0;
        wheel = {
          pending: 0,
          speed: initialSpeed,
          dir: by >= 0 ? 1 : -1,
          bridged: 0,
          discrete: event.deltaMode !== 0,
          lastFrame: null,
          lastInputFrame: null,
          lastEvent: now,
        };
        requestAnimationFrame(wheelFrame);
      }
      wheel.pending += by;
      wheel.discrete = event.deltaMode !== 0;
      wheel.lastEvent = now;
    }, { passive: false });

    function pause() {
      if (touch) {
        if (touch.frame) cancelAnimationFrame(touch.frame);
        touch = null;
      }
      wheel = null;
      if (setWidth) savedPosition = currentPosition();
      stopAnimations();
      if (setWidth) placeStatic(savedPosition);
    }

    function resume() {
      if (cruiseAnim && setWidth > 0) return;
      requestAnimationFrame(() => {
        if (!carouselActive || touch || wheel || (cruiseAnim && setWidth > 0)) return;
        measure();
        lastWidth = setWidth;
        if (setWidth > 0) run(savedPosition, null);
      });
    }

    carouselController = { pause, resume };

    // When the strip changes size, keep the same photo in place.
    let lastWidth = 0;
    new ResizeObserver(() => {
      const oldWidth = setWidth;
      const oldPos = oldWidth > 0 ? currentPosition() : savedPosition;
      measure();
      if (!setWidth || Math.abs(setWidth - lastWidth) < 0.5) return;
      lastWidth = setWidth;
      if (touch || wheel) return;
      const nextPos = oldWidth > 0 ? (oldPos / oldWidth) * setWidth : savedPosition;
      if (carouselActive) run(nextPos, null);
      else {
        savedPosition = wrap(nextPos);
        placeStatic(savedPosition);
      }
    }).observe(track);

    reducedMotionQuery.addEventListener('change', () => {
      if (!touch && !wheel) run(currentPosition(), null);
    });

    measure();
    lastWidth = setWidth;
    if (carouselActive && setWidth > 0) run(0, null);
  }

  function onSectionChange(sectionId) {
    carouselActive = sectionId === 'home';
    if (carouselActive) carouselController?.resume();
    else carouselController?.pause();
    if (sectionId === 'gallery') startGalleryDownloads();
  }

  function openLightbox(index) {
    if (!galleryImages.length) return;
    lightboxTrigger = document.activeElement;
    backgroundStates = [...document.body.children]
      .filter((element) => element !== lightbox && element.tagName !== 'SCRIPT')
      .map((element) => [element, element.inert]);
    backgroundStates.forEach(([element]) => { element.inert = true; });
    currentImageIndex = index;
    lightboxScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    lightbox.classList.add('active');
    lightbox.removeAttribute('aria-hidden');
    document.body.classList.add('lightbox-open');
    document.body.style.top = `-${lightboxScrollY}px`;
    lightboxClose.focus({ preventScroll: true });
    setChromeHidden(false);
    buildThumbStrip();
    thumbsTouchedAt = 0;
    updateLightboxImage('auto');
    showTapHint();
  }

  function closeLightbox() {
    if (!isLightboxOpen()) return;
    lightboxRequestToken++;
    lightbox.classList.remove('active');
    backgroundStates.forEach(([element, wasInert]) => { element.inert = wasInert; });
    backgroundStates = [];
    if (lightboxTrigger?.isConnected) lightboxTrigger.focus({ preventScroll: true });
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    document.body.style.top = '';
    window.scrollTo({ top: lightboxScrollY, behavior: 'instant' });
    stopStoryTimer();
    storyPaused = false;
    setChromeHidden(false);
  }

  function getThumbUrl(imageData) {
    return imageData.url.replace(/\/([^/]+)$/, '/thumbs/$1');
  }

  function buildThumbStrip() {
    if (!lightboxThumbs || thumbButtons.length === galleryImages.length) return;
    lightboxThumbs.replaceChildren();
    thumbButtons = galleryImages.map((imageData, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lightbox-thumb';
      button.tabIndex = -1;
      button.setAttribute('aria-label', `Show photo ${index + 1} of ${galleryImages.length}`);
      if (imageData.width && imageData.height) {
        button.style.aspectRatio = `${imageData.width} / ${imageData.height}`;
      }
      if (imageData.preview) button.style.backgroundImage = `url("${imageData.preview}")`;
      const image = document.createElement('img');
      image.alt = '';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.addEventListener('error', () => image.remove());
      image.src = getThumbUrl(imageData);
      button.append(image);
      button.addEventListener('click', () => {
        thumbsTouchedAt = 0;
        if (index === currentImageIndex) return;
        currentImageIndex = index;
        updateLightboxImage();
      });
      lightboxThumbs.append(button);
      return button;
    });
  }

  function syncThumbStrip(behavior) {
    if (!lightboxThumbs || !thumbButtons.length) return;
    thumbButtons.forEach((button, index) => {
      const isActive = index === currentImageIndex;
      button.classList.toggle('is-active', isActive);
      button.tabIndex = isActive ? 0 : -1;
      if (isActive) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    if (performance.now() - thumbsTouchedAt < 3000) return;
    const active = thumbButtons[currentImageIndex];
    if (!active) return;
    lightboxThumbs.scrollTo({
      left: active.offsetLeft - (lightboxThumbs.clientWidth - active.offsetWidth) / 2,
      behavior: reducedMotionQuery.matches ? 'auto' : behavior
    });
  }

  async function updateLightboxImage(thumbScrollBehavior = 'smooth') {
    const token = ++lightboxRequestToken;
    const imageData = galleryImages[currentImageIndex];
    stopStoryTimer();
    setChromeHidden(false);
    lightbox.classList.remove('is-sharp', 'image-load-failed');
    if (imageData.preview) lightboxPreview.src = imageData.preview;
    else lightboxPreview.removeAttribute('src');
    setImageDimensions(lightboxPreview, imageData);
    lightboxImg.removeAttribute('src');
    lightboxImg.alt = imageData.title || 'Gallery photo';
    setImageDimensions(lightboxImg, imageData);
    lightboxCounter.textContent = `${currentImageIndex + 1} / ${galleryImages.length}`;
    syncThumbStrip(thumbScrollBehavior);

    try {
      await requestImage(imageData, 'high');
      if (token !== lightboxRequestToken || !isLightboxOpen()) return;
      lightboxImg.fetchPriority = 'high';
      lightboxImg.src = imageData.url;
      try {
        if (lightboxImg.decode) await lightboxImg.decode();
      } catch (error) {}
      if (token !== lightboxRequestToken) return;
      lightbox.classList.add('is-sharp');
      startStoryTimer();
    } catch (error) {
      if (token === lightboxRequestToken) lightbox.classList.add('image-load-failed');
    }
  }

  function stopStoryTimer() {
    if (storyTimer) {
      clearTimeout(storyTimer);
      storyTimer = null;
    }
    if (lightboxStoryProgress) lightboxStoryProgress.style.animation = 'none';
  }

  function startStoryTimer(duration = STORY_DURATION) {
    stopStoryTimer();
    if (!lightboxStoryProgress || !isLightboxOpen()) return;
    storyRemaining = duration;
    storyStartedAt = performance.now();
    storyPaused = false;
    lightboxPauseZone.setAttribute('aria-pressed', 'false');
    lightboxPauseZone.disabled = reducedMotionQuery.matches;
    lightboxPauseZone.setAttribute('aria-label', reducedMotionQuery.matches
      ? 'Automatic slideshow is off for reduced motion'
      : 'Pause or play slideshow');
    if (reducedMotionQuery.matches) return;
    lightboxStoryProgress.style.animationPlayState = 'running';
    lightboxStoryProgress.style.animation = 'none';
    lightboxStoryProgress.offsetHeight;
    lightboxStoryProgress.style.animation = `story-progress ${duration}ms linear forwards`;
    storyTimer = setTimeout(showNextImage, duration);
  }

  function pauseStoryTimer() {
    if (storyPaused || !lightboxStoryProgress || !isLightboxOpen()) return;
    if (storyTimer) {
      clearTimeout(storyTimer);
      storyTimer = null;
    }
    storyRemaining = Math.max(0, storyRemaining - (performance.now() - storyStartedAt));
    lightboxStoryProgress.style.animationPlayState = 'paused';
    lightboxPauseZone.setAttribute('aria-pressed', 'true');
    storyPaused = true;
  }

  function resumeStoryTimer() {
    if (!storyPaused) return;
    storyPaused = false;
    storyStartedAt = performance.now();
    lightboxStoryProgress.style.animationPlayState = 'running';
    lightboxPauseZone.setAttribute('aria-pressed', 'false');
    storyTimer = setTimeout(showNextImage, storyRemaining);
  }

  function setChromeHidden(hidden, delay = 0) {
    window.clearTimeout(chromeHideTimer);
    chromeHideTimer = null;
    if (!hidden) {
      lightbox.classList.remove('is-chrome-hidden');
      return;
    }
    chromeHideTimer = window.setTimeout(() => {
      if (storyPaused && isLightboxOpen()) {
        lightbox.classList.add('is-chrome-hidden');
      }
    }, delay);
  }

  function flashPlayState(state, withLabel = false) {
    if (!lightboxPlayState) return;
    lightboxPlayState.classList.remove('is-visible', 'is-paused', 'is-playing', 'has-label');
    lightboxPlayState.offsetHeight;
    lightboxPlayState.classList.add('is-visible', state === 'paused' ? 'is-paused' : 'is-playing');
    if (withLabel) lightboxPlayState.classList.add('has-label');
  }

  function takeFirstPauseHint() {
    try {
      if (localStorage.getItem(PAUSE_HINT_SEEN_KEY)) return false;
      localStorage.setItem(PAUSE_HINT_SEEN_KEY, '1');
    } catch (error) {}
    return true;
  }

  function togglePause() {
    if (storyPaused) {
      resumeStoryTimer();
      setChromeHidden(false);
      flashPlayState('playing');
      return;
    }
    pauseStoryTimer();
    if (!storyPaused) return;
    lightboxHintOverlay?.classList.remove('is-visible');
    const firstPause = takeFirstPauseHint();
    flashPlayState('paused', firstPause);
    setChromeHidden(true, firstPause ? PAUSE_HINT_MS : 0);
  }

  function showTapHint() {
    if (!lightboxHintOverlay) return;
    lightboxHintOverlay.classList.remove('is-visible');
    lightboxHintOverlay.offsetHeight;
    lightboxHintOverlay.classList.add('is-visible');
    setTimeout(() => lightboxHintOverlay.classList.remove('is-visible'), 3000);
  }

  function showPrevImage() {
    currentImageIndex = (currentImageIndex - 1 + galleryImages.length) % galleryImages.length;
    updateLightboxImage();
  }

  function showNextImage() {
    currentImageIndex = (currentImageIndex + 1) % galleryImages.length;
    updateLightboxImage();
  }

  function bindLightboxEvents() {
    lightboxClose.addEventListener('click', closeLightbox);
    lightboxTapPrev.addEventListener('click', showPrevImage);
    lightboxTapNext.addEventListener('click', showNextImage);
    if (lightboxThumbs) {
      const markThumbsTouched = () => { thumbsTouchedAt = performance.now(); };
      lightboxThumbs.addEventListener('pointerdown', markThumbsTouched, { passive: true });
      lightboxThumbs.addEventListener('wheel', markThumbsTouched, { passive: true });
      lightboxThumbs.addEventListener('touchmove', markThumbsTouched, { passive: true });
    }
    lightboxPauseZone.addEventListener('click', togglePause);
    document.addEventListener('keydown', (event) => {
      if (!isLightboxOpen()) return;
      if (event.key === 'Tab') {
        setChromeHidden(false);
        cycleFocus(event, [...lightbox.querySelectorAll('button:not(:disabled):not([tabindex="-1"])')]);
      } else if (event.key === 'Escape') {
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showPrevImage();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showNextImage();
      }
    });
  }

  bindLightboxEvents();
  if (document.documentElement.classList.contains('from-site')) loadPreviews();
  reducedMotionQuery.addEventListener('change', () => {
    if (isLightboxOpen() && lightbox.classList.contains('is-sharp')) startStoryTimer();
  });

  window.PortfolioGallery = {
    preloadInitialImages,
    loadRemainingImages,
    buildGalleryGrid,
    getColumnCount,
    loadPhotoCarousel,
    onSectionChange,
    closeLightbox
  };
})();
