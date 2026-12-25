window.pages = (() => {
  const SLOWEST_SWAP_MS = 1500;
  const MAX_KEPT_VISITS = 12;
  const SCROLL_POSITIONS_STORE = 'list-tops';
  const PARTS_ON_EVERY_PAGE = '.header, .footer, .sheet-shade';
  const HEAD_TAGS_OF_A_PAGE = 'meta[name="description"], meta[property], meta[name^="twitter:"], link[rel="canonical"]';

  const root = document.documentElement;
  const pageFrame = document.querySelector('.page');
  const header = pageFrame.querySelector(':scope > .header');
  const browserCanSwap = !!document.startViewTransition;
  const isIos = root.classList.contains('is-ios');
  // Read each time, because this script can run before the styles have loaded.
  const restingTop = () => tokens.number('--lead-in') || 0;

  const newId = () => Math.random().toString(36).slice(2);
  const pathOf = (url) => new URL(url, location.href).pathname.replace(/(index)?(\.html)?\/?$/, '') || '/';
  const stylesheetLinks = () => [...document.querySelectorAll('link[rel="stylesheet"]')];

  const ownPartsOf = (page) => {
    const pageHeader = page.querySelector(':scope > .header');
    const isBeforeHeader = (el) => !!(el.compareDocumentPosition(pageHeader) & Node.DOCUMENT_POSITION_FOLLOWING);
    const ownParts = [...page.children].filter((el) => !el.matches(PARTS_ON_EVERY_PAGE));
    return {
      beforeHeader: ownParts.filter(isBeforeHeader),
      afterHeader: ownParts.filter((el) => !isBeforeHeader(el)),
    };
  };

  const features = [];
  let visitController = null;
  let visitLife = null;

  const startVisitLife = () => {
    visitController = new AbortController();
    const { signal } = visitController;
    visitLife = { signal, leave: (cleanUp) => signal.addEventListener('abort', cleanUp, { once: true }) };
  };

  const setup = (selector, start, { preload, runLast = false } = {}) => {
    features.push({ selector, start, preload, runLast });
    if (document.querySelector(selector)) start(visitLife);
  };

  const startFeatures = ({ runLast }) => {
    for (const feature of features) {
      if (feature.runLast === runLast && document.querySelector(feature.selector)) feature.start(visitLife);
    }
  };

  const loadedFiles = new Map();

  const loadOnce = (address, createElement) => {
    if (!loadedFiles.has(address)) {
      loadedFiles.set(address, new Promise((resolve, reject) => {
        const el = createElement();
        el.onload = () => resolve();
        el.onerror = () => {
          el.remove();
          loadedFiles.delete(address);
          reject(new Error(address));
        };
        document.head.append(el);
      }));
    }
    return loadedFiles.get(address);
  };

  const loadStyleSwitchedOff = (href) =>
    loadOnce(href, () => Object.assign(document.createElement('link'), { rel: 'stylesheet', media: 'not all', href }));
  const loadScriptInOrder = (src) =>
    loadOnce(src, () => Object.assign(document.createElement('script'), { async: false, src }));

  const rememberFilesAlreadyLoaded = () => {
    for (const link of stylesheetLinks()) loadedFiles.set(link.getAttribute('href'), Promise.resolve());
    for (const script of document.querySelectorAll('script[src]')) loadedFiles.set(script.getAttribute('src'), Promise.resolve());
  };

  const describePage = (doc) => ({
    name: doc.body.dataset.page,
    title: doc.title,
    nameInHeader: doc.querySelector('.name-path'),
    headTags: [...doc.querySelectorAll(HEAD_TAGS_OF_A_PAGE)],
    styles: [...doc.querySelectorAll('link[rel="stylesheet"]')].map((link) => link.getAttribute('href')),
    scripts: [...doc.querySelectorAll('script[src]')].map((script) => script.getAttribute('src')),
    frame: doc.querySelector('.page'),
  });

  const fetchedPages = new Map();

  const downloadPage = async (path) => {
    const response = await fetch(path);
    if (!response.ok || pathOf(response.url) !== path) throw new Error(`${path}: ${response.status}`);
    const page = describePage(new DOMParser().parseFromString(await response.text(), 'text/html'));
    if (!page.frame || !page.name) throw new Error(`${path}: not a page of this site`);
    await Promise.all([...page.styles.map(loadStyleSwitchedOff), ...page.scripts.map(loadScriptInOrder)]);
    return page;
  };

  const fetchPage = (path) => {
    if (!fetchedPages.has(path)) {
      const download = downloadPage(path);
      fetchedPages.set(path, download);
      download.catch(() => fetchedPages.delete(path));
    }
    return fetchedPages.get(path);
  };

  const unusedCopies = new Map();

  const preparePage = async (path) => {
    const page = await fetchPage(path);
    if (!unusedCopies.has(path)) {
      const frame = document.importNode(page.frame, true);
      unusedCopies.set(path, ownPartsOf(frame));
      for (const { selector, preload } of features) if (preload && frame.querySelector(selector)) preload(frame);
    }
    return page;
  };

  const takeUnusedCopy = (path) => {
    const parts = unusedCopies.get(path);
    unusedCopies.delete(path);
    return parts;
  };

  const current = {
    visit: history.state?.visit || newId(),
    key: history.state?.key || newId(),
    path: pathOf(location.href),
    parts: ownPartsOf(pageFrame),
  };

  const historyState = () => ({ visit: current.visit, key: current.key });

  let scrollPositions = {};
  try { scrollPositions = JSON.parse(sessionStorage.getItem(SCROLL_POSITIONS_STORE)) || {}; } catch {}

  // How far the content is scrolled: it stays put while the page moves through its lead-in.
  const scrolledBy = () => {
    const top = document.scrollingElement.scrollTop;
    return top < 0 ? restingTop() + top : Math.max(top, restingTop());
  };

  const saveScrollPosition = () => {
    scrollPositions[current.key] = scrolledBy();
    try { sessionStorage.setItem(SCROLL_POSITIONS_STORE, JSON.stringify(scrollPositions)); } catch {}
  };

  const scrollTo = (top) => {
    document.scrollingElement.scrollTop = Math.max(top, restingTop());
    dispatchEvent(new Event('page-jump'));
  };

  const restoreScrollPosition = () => scrollTo(scrollPositions[current.key] || 0);

  (function returnToRestingTopOnceScrollingEnds() {
    if (!isIos) return;
    const STILL_MS = 120;
    let isTouched = false;
    let timer = 0;
    const settle = () => {
      const isZoomed = window.visualViewport?.scale > 1.01;
      if (!isTouched && !isZoomed && document.scrollingElement.scrollTop < restingTop() - 1) scrollTo(0);
    };
    const settleOnceStill = () => {
      clearTimeout(timer);
      timer = setTimeout(settle, STILL_MS);
    };
    const noteTouch = (event) => {
      isTouched = event.touches.length > 0;
      settleOnceStill();
    };
    for (const type of ['touchstart', 'touchend', 'touchcancel']) addEventListener(type, noteTouch, { passive: true });
    for (const type of ['scroll', 'resize', 'load', 'pageshow']) addEventListener(type, settleOnceStill, { passive: true });
  })();

  const endOfPage = () =>
    (document.querySelector('.entries') ? Math.max(document.body.offsetHeight, innerHeight) : Infinity);

  const spreadBehindBars = (shade) => {
    const reach = tokens.number('--bar-reach');
    const top = scrollY - reach;
    shade.style.setProperty('--shade-top', `${top}px`);
    shade.style.setProperty('--shade-height', `${Math.min(innerHeight + 2 * reach, endOfPage() - top)}px`);
  };

  const addTitleAnnouncer = () => {
    const announcer = document.createElement('div');
    announcer.className = 'visually-hidden';
    announcer.setAttribute('role', 'status');
    document.body.append(announcer);
    return announcer;
  };
  const titleAnnouncer = addTitleAnnouncer();

  const replaceHeadTag = (tag) => {
    const key = ['name', 'property', 'rel'].find((attribute) => tag.hasAttribute(attribute));
    const currentTag = document.head.querySelector(`${tag.localName}[${key}="${tag.getAttribute(key)}"]`);
    currentTag?.replaceWith(document.importNode(tag, true));
  };

  let pendingAddressChange = null;

  const applyPendingAddressChange = () => {
    if (!pendingAddressChange) return;
    const { page, url, replace } = pendingAddressChange;
    pendingAddressChange = null;
    if (url) history[replace ? 'replaceState' : 'pushState'](historyState(), '', url);
    document.title = page.title;
    page.headTags.forEach(replaceHeadTag);
    titleAnnouncer.textContent = page.title;
  };

  const keptVisits = new Map();

  const keepCurrentVisit = () => {
    keptVisits.delete(current.visit);
    keptVisits.set(current.visit, current.parts);
    if (keptVisits.size > MAX_KEPT_VISITS) keptVisits.delete(keptVisits.keys().next().value);
  };

  const leaveCurrentVisit = () => {
    saveScrollPosition();
    visitController.abort();
    keepCurrentVisit();
    for (const el of [...current.parts.beforeHeader, ...current.parts.afterHeader]) el.remove();
  };

  const switchOnOnlyTheseStyles = (styles) => {
    for (const link of stylesheetLinks()) {
      if (link.sheet) link.sheet.media.mediaText = styles.includes(link.getAttribute('href')) ? 'all' : 'not all';
    }
  };

  const showPageNameInHeader = (nameInHeader) => {
    const name = header.querySelector('.name');
    name.querySelector('.name-path')?.remove();
    if (nameInHeader) name.append(document.importNode(nameInHeader, true));
  };

  const markCurrentPageInNav = () => {
    for (const link of document.querySelectorAll('.nav a')) {
      if (pathOf(link.href) === current.path) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  };

  const enterVisit = (page, visit) => {
    Object.assign(current, visit);
    switchOnOnlyTheseStyles(page.styles);
    document.body.dataset.page = page.name;
    header.before(...current.parts.beforeHeader);
    header.after(...current.parts.afterHeader);
    showPageNameInHeader(page.nameInHeader);
    markCurrentPageInNav();
    startVisitLife();
    startFeatures({ runLast: false });
    restoreScrollPosition();
    startFeatures({ runLast: true });
  };

  const swapTo = (page, visit, addressChange) => {
    pendingAddressChange = { page, ...addressChange };
    leaveCurrentVisit();
    enterVisit(page, visit);
  };

  // A pill is as wide as its words. When they change, it stays put and its ends glide to where the new words put them.
  const glidePillsWhile = (els, changeWords) => {
    const boxesBefore = els.map((el) => el.getBoundingClientRect());
    changeWords();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    els.forEach((el, i) => {
      const before = boxesBefore[i];
      const after = el.getBoundingClientRect();
      if (!before.width || !after.width) return;
      const { left, right } = getComputedStyle(el, '::before');
      el.animate({
        left: [`${parseFloat(left) + before.left - after.left}px`, left],
        right: [`${parseFloat(right) + after.right - before.right}px`, right],
      }, { pseudoElement: '::before', duration: tokens.ms('--time-gap'), easing: tokens.raw('--ease-return') });
    });
  };

  let latestTransition = null;

  const FADE_STEPS = ['is-leaving', 'is-between', 'is-entering', 'is-first-entry'];
  const showFadeStep = (step) => {
    root.classList.remove(...FADE_STEPS);
    if (step) root.classList.add(step);
  };

  const swapWithFade = (page, visit, addressChange) => {
    const fade = { skipTransition: () => {} };
    latestTransition = fade;
    const isStillLatestAfter = async (ms) => {
      await new Promise((resolve) => setTimeout(resolve, ms));
      return latestTransition === fade;
    };
    const run = async () => {
      const pause = tokens.ms('--time-gap');
      dispatchEvent(new Event('page-leaving'));
      root.classList.remove('is-waiting');
      showFadeStep('is-leaving');
      if (!await isStillLatestAfter(tokens.ms('--time-out'))) return;
      showFadeStep('is-between');
      glidePillsWhile([header.querySelector('.name')], () => swapTo(page, visit, addressChange));
      if (!await isStillLatestAfter(pause / 2)) return;
      applyPendingAddressChange();
      if (!await isStillLatestAfter(pause / 2)) return;
      showFadeStep('is-entering');
      if (!await isStillLatestAfter(tokens.ms('--time-in'))) return;
      showFadeStep(null);
      latestTransition = null;
    };
    fade.finished = run();
    return fade;
  };

  const swapAtOnce = (page, visit) => {
    latestTransition?.skipTransition();
    latestTransition = null;
    showFadeStep(null);
    swapTo(page, visit);
    applyPendingAddressChange();
  };

  const swapWithAnimation = (page, visit, addressChange) => {
    if (isIos) return swapWithFade(page, visit, addressChange);
    root.classList.remove('has-changed');
    root.classList.add('is-changing');
    const transition = document.startViewTransition(() => {
      root.classList.remove('is-waiting');
      root.classList.add('has-changed');
      swapTo(page, visit, addressChange);
    });
    latestTransition = transition;
    const isLatest = () => latestTransition === transition;

    const middleOfEmptyPause = tokens.ms('--time-out') + tokens.ms('--time-gap') / 2;
    transition.ready
      .then(() => new Promise((resolve) => setTimeout(resolve, middleOfEmptyPause)), () => {})
      .then(() => { if (isLatest()) applyPendingAddressChange(); });

    transition.finished.catch(() => {}).then(() => {
      if (!isLatest()) return;
      applyPendingAddressChange();
      latestTransition = null;
      root.classList.remove('is-changing', 'has-changed');
    });
    return transition;
  };

  const linkedPaths = () =>
    [...new Set([...document.querySelectorAll('.nav a[href], .name a[href]')].map((link) => pathOf(link.href)))];

  const canOpen = (href) =>
    browserCanSwap && new URL(href, location.href).origin === location.origin && linkedPaths().includes(pathOf(href));

  const rejectAfter = (ms) => new Promise((_, reject) => setTimeout(reject, ms));

  let latestRequest = 0;

  const open = async (href) => {
    if (!canOpen(href)) return location.assign(href);
    const request = ++latestRequest;
    const path = pathOf(href);
    let page;
    try {
      page = await Promise.race([preparePage(path), rejectAfter(SLOWEST_SWAP_MS)]);
    } catch {
      if (request === latestRequest) location.assign(href);
      return;
    }
    if (request !== latestRequest) return;
    applyPendingAddressChange();
    root.classList.remove('is-arriving');
    const visit = { visit: newId(), key: newId(), path, parts: takeUnusedCopy(path) };
    const transition = swapWithAnimation(page, visit, { url: href, replace: path === current.path });
    transition.finished.catch(() => {}).then(() => preparePage(path)).catch(() => {});
  };

  const openFromHistory = async (event) => {
    const state = event.state || {};
    const path = pathOf(location.href);
    const isStepWithinThisVisit = state.visit === current.visit;
    if (isStepWithinThisVisit) {
      current.key = state.key;
      return;
    }
    event.stopImmediatePropagation();
    pendingAddressChange = null;
    const request = ++latestRequest;
    let page;
    try { page = await preparePage(path); } catch { return location.reload(); }
    if (request !== latestRequest) return;
    root.classList.remove('is-arriving');
    const parts = keptVisits.get(state.visit) || takeUnusedCopy(path);
    const visit = { visit: state.visit || newId(), key: state.key || newId(), path, parts };
    const browserAlreadyAnimated = event.hasUAVisualTransition;
    if (browserAlreadyAnimated) swapAtOnce(page, visit);
    else swapWithAnimation(page, visit);
  };

  const setAddress = (url, { replace = false } = {}) => {
    if (pendingAddressChange?.url && replace) {
      pendingAddressChange.url = url.href;
      return;
    }
    applyPendingAddressChange();
    if (!replace) current.key = newId();
    history[replace ? 'replaceState' : 'pushState'](historyState(), '', url);
  };

  const prefetchInBrowser = (path) =>
    document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: path }));

  const prepareOtherPages = async () => {
    const otherPaths = linkedPaths().filter((path) => path !== current.path);
    if (!browserCanSwap) return otherPaths.forEach(prefetchInBrowser);
    for (const path of [...otherPaths, current.path]) await preparePage(path).catch(() => {});
  };

  const onceArrived = (then) => {
    if (root.matches('.is-waiting, .is-arriving, .is-entering')) setTimeout(onceArrived, 100, then);
    else then();
  };
  const onceFirstFrameDrawn = (then) => requestAnimationFrame(then);
  const onceLoaded = (then) => {
    if (document.readyState === 'complete') then();
    else addEventListener('load', () => then(), { once: true });
  };
  const onceOnScreen = (then) => {
    if (document.prerendering) document.addEventListener('prerenderingchange', () => then(), { once: true });
    else then();
  };

  const timers = new Set();
  let pausedAt = 0;
  let pausedAnimations = [];

  const startTimer = (timer) => {
    timer.startedAt = performance.now();
    timer.id = setTimeout(() => {
      timers.delete(timer);
      timer.then();
    }, timer.left);
  };

  // Like setTimeout, but its time stands still while the page is paused. Returns a function that cancels it.
  const after = (ms, then) => {
    const timer = { left: ms, then };
    timers.add(timer);
    if (!pausedAt) startTimer(timer);
    return () => {
      clearTimeout(timer.id);
      timers.delete(timer);
    };
  };

  const pause = () => {
    if (pausedAt) return;
    pausedAt = performance.now();
    for (const timer of timers) {
      clearTimeout(timer.id);
      timer.left = Math.max(0, timer.left - (pausedAt - timer.startedAt));
    }
    pausedAnimations = document.getAnimations().filter((animation) => animation.playState === 'running');
    for (const animation of pausedAnimations) animation.pause();
    pageFrame.inert = true;
  };

  const resume = () => {
    if (!pausedAt) return;
    const pausedFor = performance.now() - pausedAt;
    pausedAt = 0;
    pageFrame.inert = false;
    for (const animation of pausedAnimations) if (animation.playState === 'paused') animation.play();
    pausedAnimations = [];
    timers.forEach(startTimer);
    dispatchEvent(new CustomEvent('page-resume', { detail: { pausedFor } }));
  };

  startVisitLife();
  rememberFilesAlreadyLoaded();
  history.replaceState({ ...history.state, ...historyState() }, '');

  if (browserCanSwap) {
    history.scrollRestoration = 'manual';
    addEventListener('popstate', openFromHistory);
    addEventListener('pagehide', saveScrollPosition);
    document.addEventListener('DOMContentLoaded', restoreScrollPosition);
  }

  onceOnScreen(() => onceLoaded(() => onceFirstFrameDrawn(() => onceArrived(prepareOtherPages))));

  return {
    setup,
    canOpen,
    open,
    setAddress,
    scrollTo,
    scrolledBy,
    endOfPage,
    spreadBehindBars,
    after,
    glidePillsWhile,
    pause,
    resume,
    get isPaused() { return pausedAt > 0; },
    get address() { return new URL(pendingAddressChange?.url || location.href, location.href); },
  };
})();
