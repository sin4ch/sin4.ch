(() => {
  (function setUpThemeSwitch() {
    const button = document.querySelector('.theme-toggle');
    if (!button) return;
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    const apply = (theme) => {
      root.dataset.theme = theme;
      meta.content = theme === 'dark' ? '#000000' : '#ffffff';
    };
    const saved = () => {
      try { return localStorage.getItem('theme'); } catch { return null; }
    };

    let latestFade = 0;
    const fadeTo = (theme) => {
      const fade = ++latestFade;
      const endsAt = performance.now() + tokens.ms('--time-theme') + 50;
      root.classList.add('theme-changing');
      apply(theme);
      requestAnimationFrame(function onFrame(now) {
        if (fade !== latestFade) return;
        const isDone = now > endsAt;
        if (isDone) root.classList.remove('theme-changing');
        dispatchEvent(new Event('theme-frame'));
        if (!isDone) requestAnimationFrame(onFrame);
      });
    };

    button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', theme); } catch {}
      if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return apply(theme);
      }
      if (root.classList.contains('is-ios')) return fadeTo(theme);
      root.classList.add('theme-changing');
      document.startViewTransition(() => apply(theme)).finished.finally(() => root.classList.remove('theme-changing'));
    });

    const deviceIsDark = window.matchMedia('(prefers-color-scheme: dark)');
    deviceIsDark.addEventListener('change', (e) => {
      if (!saved()) apply(e.matches ? 'dark' : 'light');
    });

    const applySavedOrDeviceTheme = () => {
      const theme = saved();
      apply(theme === 'dark' || theme === 'light' ? theme : deviceIsDark.matches ? 'dark' : 'light');
    };
    document.addEventListener('prerenderingchange', applySavedOrDeviceTheme);
    addEventListener('pageshow', (e) => { if (e.persisted) applySavedOrDeviceTheme(); });
    addEventListener('storage', (e) => { if (e.key === 'theme') applySavedOrDeviceTheme(); });
  })();

  pages.setup('.name-page', function shortenTitleToOneLine({ leave }) {
    const name = document.querySelector('.name');
    const header = name.parentElement;
    const shownTitle = name.querySelector('.name-page');
    const fullTitle = shownTitle.textContent;
    const titleForScreenReaders = document.createElement('span');
    titleForScreenReaders.className = 'visually-hidden';
    titleForScreenReaders.textContent = fullTitle;
    shownTitle.after(titleForScreenReaders);
    shownTitle.setAttribute('aria-hidden', 'true');

    const withMiddleCut = (lettersKept) => {
      const atStart = Math.ceil(lettersKept / 2);
      const atEnd = lettersKept - atStart;
      return `${fullTitle.slice(0, atStart).trimEnd()}…${fullTitle.slice(fullTitle.length - atEnd).trimStart()}`;
    };
    const fitsWithItsPill = () => {
      const pillReach = -parseFloat(getComputedStyle(name, '::before').right) || 0;
      return shownTitle.getBoundingClientRect().right + pillReach <= header.getBoundingClientRect().right + 0.5;
    };
    const fit = () => {
      shownTitle.textContent = fullTitle;
      if (fitsWithItsPill()) return;
      let fewest = 0;
      let most = fullTitle.length - 1;
      while (fewest < most) {
        const middle = Math.ceil((fewest + most) / 2);
        shownTitle.textContent = withMiddleCut(middle);
        if (fitsWithItsPill()) fewest = middle;
        else most = middle - 1;
      }
      shownTitle.textContent = withMiddleCut(fewest);
    };

    fit();
    document.fonts.ready.then(fit);
    let headerWidth = header.clientWidth;
    const headerObserver = new ResizeObserver(() => {
      if (header.clientWidth === headerWidth) return;
      headerWidth = header.clientWidth;
      fit();
    });
    headerObserver.observe(header);
    leave(() => headerObserver.disconnect());
  });

  (function drawOnePillPerLineOfRoles() {
    const roles = document.querySelector('.roles');
    const text = roles && roles.querySelector('.roles-text');
    if (!text) return;

    const linesOfText = (fontSize) => {
      const range = document.createRange();
      range.selectNodeContents(text);
      const lines = [];
      for (const box of range.getClientRects()) {
        if (!box.width) continue;
        const line = lines.find((l) => Math.abs(l.top - box.top) < fontSize / 2);
        if (line) {
          line.left = Math.min(line.left, box.left);
          line.right = Math.max(line.right, box.right);
        } else {
          lines.push({ top: box.top, bottom: box.bottom, left: box.left, right: box.right });
        }
      }
      return lines;
    };

    const draw = () => {
      roles.querySelectorAll('.roles-pill').forEach((pill) => pill.remove());
      const fontSize = parseFloat(getComputedStyle(roles).fontSize);
      const reachX = tokens.number('--pill-x-ratio') * fontSize;
      const reachY = tokens.number('--pill-y-ratio') * fontSize;
      const letterTails = tokens.number('--tail-ratio') * fontSize;
      const container = roles.getBoundingClientRect();
      for (const line of linesOfText(fontSize)) {
        const pill = document.createElement('span');
        pill.className = 'roles-pill';
        pill.setAttribute('aria-hidden', 'true');
        pill.style.left = `${line.left - container.left - reachX}px`;
        pill.style.top = `${line.top - container.top - reachY}px`;
        pill.style.width = `${line.right - line.left + 2 * reachX}px`;
        pill.style.height = `${line.bottom - line.top + 2 * reachY - letterTails}px`;
        roles.prepend(pill);
      }
    };

    draw();
    document.fonts.ready.then(draw);
    new ResizeObserver(draw).observe(roles);
  })();

  (function shrinkWrappedNavToItsLongestLine() {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    const shrink = () => {
      nav.style.width = '';
      const navIsAMenu = tokens.phone.matches;
      if (navIsAMenu) return;
      const right = Math.max(...[...nav.children].map((link) => link.getBoundingClientRect().right));
      nav.style.width = `${Math.ceil(right - nav.getBoundingClientRect().left)}px`;
    };
    shrink();
    document.fonts.ready.then(shrink);
    addEventListener('resize', shrink);
  })();

  const narrow = tokens.phone;
  const sheets = (() => {
    const root = document.documentElement;
    const shade = document.createElement('div');
    shade.className = 'sheet-shade';
    document.querySelector('.page').prepend(shade);
    const buttons = new Map();
    let current = '';
    const set = (name) => {
      current = name;
      if (name) pages.spreadBehindBars(shade);
      if (name) root.dataset.sheet = name;
      else delete root.dataset.sheet;
      buttons.forEach((button, key) => button.setAttribute('aria-expanded', String(key === name)));
    };
    shade.addEventListener('click', () => set(''));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) set(''); });
    const applyStylesNow = () => root.getBoundingClientRect();
    const closeWithoutFading = () => {
      if (!current) return;
      root.classList.add('is-instant');
      set('');
      applyStylesNow();
      root.classList.remove('is-instant');
    };
    addEventListener('page-leaving', () => set(''));
    pages.setup('.page', ({ leave }) => leave(closeWithoutFading));
    addEventListener('pageshow', (e) => { if (e.persisted) closeWithoutFading(); });
    narrow.addEventListener('change', () => set(''));
    return {
      add(name, button) {
        buttons.set(name, button);
        button.addEventListener('click', () => set(current === name ? '' : name));
      },
      isOpen: (name) => current === name,
    };
  })();

  const menuButton = document.querySelector('.menu-toggle');
  if (menuButton) sheets.add('menu', menuButton);

  (function cycleContactDetails() {
    const link = document.getElementById('contact');
    if (!link) return;
    const logo = (viewBox, d) =>
      `<svg class="contact-logo" viewBox="${viewBox}" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
    const LINKEDIN = logo('3 3 18 18', 'M19.65 3H4.35C3.99196 3 3.64858 3.14223 3.39541 3.39541C3.14223 3.64858 3 3.99196 3 4.35V19.65C3 20.008 3.14223 20.3514 3.39541 20.6046C3.64858 20.8578 3.99196 21 4.35 21H19.65C20.008 21 20.3514 20.8578 20.6046 20.6046C20.8578 20.3514 21 20.008 21 19.65V4.35C21 3.99196 20.8578 3.64858 20.6046 3.39541C20.3514 3.14223 20.008 3 19.65 3ZM8.4 18.3H5.7V10.2H8.4V18.3ZM7.05 8.625C6.74056 8.61616 6.4406 8.51632 6.18758 8.33797C5.93456 8.15962 5.7397 7.91066 5.62737 7.6222C5.51503 7.33374 5.49019 7.01857 5.55595 6.71607C5.6217 6.41358 5.77515 6.13716 5.9971 5.92138C6.21906 5.70559 6.49968 5.55999 6.80391 5.50278C7.10814 5.44556 7.42248 5.47927 7.70766 5.59969C7.99284 5.7201 8.23622 5.92189 8.40737 6.17983C8.57853 6.43778 8.66987 6.74044 8.67 7.05C8.66289 7.47331 8.4885 7.8766 8.18495 8.17173C7.88139 8.46685 7.47335 8.62982 7.05 8.625ZM18.3 18.3H15.6V14.034C15.6 12.756 15.06 12.297 14.358 12.297C14.1522 12.3107 13.9511 12.3649 13.7663 12.4566C13.5815 12.5482 13.4166 12.6755 13.2811 12.831C13.1457 12.9866 13.0422 13.1674 12.9768 13.363C12.9114 13.5586 12.8853 13.7652 12.9 13.971C12.8955 14.0129 12.8955 14.0551 12.9 14.097V18.3H10.2V10.2H12.81V11.37C13.0733 10.9695 13.435 10.6433 13.8605 10.4227C14.286 10.2021 14.761 10.0944 15.24 10.11C16.635 10.11 18.264 10.884 18.264 13.404L18.3 18.3Z');
    const GITHUB = logo('2 1.951 20 19.507', 'M12 1.95068C17.525 1.95068 22 6.42568 22 11.9507C21.9995 14.0459 21.3419 16.0883 20.1198 17.7902C18.8977 19.4922 17.1727 20.768 15.1875 21.4382C14.6875 21.5382 14.5 21.2257 14.5 20.9632C14.5 20.6257 14.5125 19.5507 14.5125 18.2132C14.5125 17.2757 14.2 16.6757 13.8375 16.3632C16.0625 16.1132 18.4 15.2632 18.4 11.4257C18.4 10.3257 18.0125 9.43818 17.375 8.73818C17.475 8.48818 17.825 7.46318 17.275 6.08818C17.275 6.08818 16.4375 5.81318 14.525 7.11318C13.725 6.88818 12.875 6.77568 12.025 6.77568C11.175 6.77568 10.325 6.88818 9.525 7.11318C7.6125 5.82568 6.775 6.08818 6.775 6.08818C6.225 7.46318 6.575 8.48818 6.675 8.73818C6.0375 9.43818 5.65 10.3382 5.65 11.4257C5.65 15.2507 7.975 16.1132 10.2 16.3632C9.9125 16.6132 9.65 17.0507 9.5625 17.7007C8.9875 17.9632 7.55 18.3882 6.65 16.8757C6.4625 16.5757 5.9 15.8382 5.1125 15.8507C4.275 15.8632 4.775 16.3257 5.125 16.5132C5.55 16.7507 6.0375 17.6382 6.15 17.9257C6.35 18.4882 7 19.5632 9.5125 19.1007C9.5125 19.9382 9.525 20.7257 9.525 20.9632C9.525 21.2257 9.3375 21.5257 8.8375 21.4382C6.8458 20.7752 5.11342 19.502 3.88611 17.799C2.65881 16.096 1.9989 14.0498 2 11.9507C2 6.42568 6.475 1.95068 12 1.95068Z');
    const X = logo('2.328 3.25 19.347 17.5', 'M17.5652 3.25H20.5319L14.0505 10.6628L21.6753 20.75H15.7052L11.0291 14.6322L5.67867 20.75H2.71017L9.64264 12.8212L2.32812 3.25H8.44986L12.6766 8.84192L17.5652 3.25ZM16.524 18.9731H18.1679L7.55662 4.93359H5.79256L16.524 18.9731Z');

    const items = [
      ['okparaosi17@gmail.com', 'mailto:okparaosi17@gmail.com'],
      ['osinachiokpara', 'https://linkedin.com/in/osinachiokpara', LINKEDIN, 'LinkedIn'],
      ['sin4ch', 'https://github.com/sin4ch', GITHUB, 'GitHub'],
      ['sin4ch', 'https://x.com/sin4ch', X, 'X'],
      // ['Resume', 'https://drive.google.com/file/d/1L5ceYqwEsZa2TuNwEsT65-IAWpmQLh8Y/view'],
    ];
    const HOLD = tokens.ms('--time-hold');
    const FADE_OUT = tokens.ms('--time-out');
    const PAUSE = tokens.ms('--time-gap');
    const FADE_IN = tokens.ms('--time-in');
    let index = 0;
    let othersAreOpen = false;
    let shownAt = Date.now() - FADE_IN;
    let cancelNextStep = () => {};

    const renderLink = (el, i) => {
      const [text, href, icon, name] = items[i];
      const words = icon ? `${icon} ${text}` : text;
      const textSpan = el.querySelector(':scope > .contact-text');
      if (textSpan) textSpan.innerHTML = words;
      else el.innerHTML = `<span class="contact-text">${words}</span>`;
      el.href = href;
      if (name) el.setAttribute('aria-label', `${name}: ${text}`);
      else el.removeAttribute('aria-label');
      if (href.startsWith('mailto:')) {
        el.removeAttribute('target');
        el.removeAttribute('rel');
      } else {
        el.target = '_blank';
        el.rel = 'noopener';
      }
    };

    const setReelOrder = (el, orderIn, orderOut) => {
      el.style.setProperty('--order-in', orderIn);
      el.style.setProperty('--order-out', orderOut);
    };

    const contact = link.parentElement;
    items.forEach(([text, , icon]) => {
      const sizer = document.createElement('span');
      sizer.className = 'contact-sizer';
      sizer.setAttribute('aria-hidden', 'true');
      sizer.innerHTML = icon ? `${icon} ${text}` : text;
      contact.append(sizer);
    });
    const more = document.createElement('div');
    more.className = 'contact-more';
    const others = items.slice(1).map((_, k) => {
      const el = document.createElement('a');
      el.className = 'contact-item';
      setReelOrder(el, k, items.length - 2 - k);
      more.append(el);
      return el;
    });
    contact.append(more);
    const toggle = document.createElement('button');
    toggle.className = 'contact-toggle';
    toggle.type = 'button';
    toggle.setAttribute('aria-label', 'Contact');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'contact-sheet');
    const icon = document.createElement('span');
    icon.className = 'contact-icon';
    toggle.append(icon);
    const sheet = document.createElement('div');
    sheet.className = 'contact-sheet';
    sheet.id = 'contact-sheet';
    items.forEach((_, i) => {
      const el = document.createElement('a');
      setReelOrder(el, items.length - 1 - i, i);
      renderLink(el, i);
      sheet.append(el);
    });
    contact.append(toggle, sheet);
    sheets.add('contact', toggle);

    const themeButton = document.querySelector('.theme-toggle');
    const toggleFits = () => {
      const pillReach = tokens.number('--pill-x-ratio') * parseFloat(getComputedStyle(toggle).fontSize);
      const smallestGap = 8;
      return toggle.getBoundingClientRect().left - pillReach - smallestGap
        >= themeButton.getBoundingClientRect().right + pillReach;
    };
    const renderToggle = () => {
      const [text, , logo, shortName = 'Email'] = items[index];
      const withLogo = (words) => (logo ? `${logo} ${words}` : words);
      icon.innerHTML = withLogo(text);
      const hasShorterName = shortName.length < text.length;
      if (hasShorterName && narrow.matches && themeButton && !toggleFits()) icon.innerHTML = withLogo(shortName);
    };
    const renderOthers = () => others.forEach((el, k) => renderLink(el, (index + 1 + k) % items.length));
    const renderCurrent = () => {
      renderLink(link, index);
      renderToggle();
      if (othersAreOpen) renderOthers();
    };

    const CYCLE_STORE = 'contact-cycle';
    const saveCycle = () => {
      try { sessionStorage.setItem(CYCLE_STORE, JSON.stringify({ index, shownAt })); } catch {}
    };
    const savedCycle = () => {
      let saved = null;
      try { saved = JSON.parse(sessionStorage.getItem(CYCLE_STORE)); } catch {}
      const isValid = saved && Number.isInteger(saved.index) && saved.index >= 0 && Number.isFinite(saved.shownAt);
      return isValid ? saved : null;
    };
    const setFadedOut = (isOut) =>
      [link, icon, toggle, ...others].forEach((el) => el.classList.toggle('is-out', isOut));

    const moveToNextDetail = () => {
      if (othersAreOpen || sheets.isOpen('contact')) {
        shownAt = Date.now() - HOLD;
        saveCycle();
        cancelNextStep = pages.after(300, moveToNextDetail);
        return;
      }
      setFadedOut(true);
      cancelNextStep = pages.after(FADE_OUT, () => {
        index = (index + 1) % items.length;
        renderCurrent();
        cancelNextStep = pages.after(PAUSE, () => {
          shownAt = Date.now();
          saveCycle();
          setFadedOut(false);
          cancelNextStep = pages.after(FADE_IN + HOLD, moveToNextDetail);
        });
      });
    };

    const catchUpWithSavedCycle = () => {
      cancelNextStep();
      setFadedOut(false);
      const saved = savedCycle();
      if (saved) {
        const wholeTurn = FADE_OUT + PAUSE + FADE_IN + HOLD;
        const elapsed = Math.max(0, Date.now() - saved.shownAt);
        let sinceShown = elapsed % wholeTurn;
        index = (saved.index + Math.floor(elapsed / wholeTurn)) % items.length;
        const isAlreadyLeaving = sinceShown >= FADE_IN + HOLD;
        if (isAlreadyLeaving) {
          index = (index + 1) % items.length;
          sinceShown = 0;
        }
        shownAt = Date.now() - sinceShown;
      }
      renderCurrent();
      saveCycle();
      cancelNextStep = pages.after(Math.max(0, shownAt + FADE_IN + HOLD - Date.now()), moveToNextDetail);
    };

    let cancelClosing = () => {};
    const setOthersOpen = (isOpen) => {
      cancelClosing();
      if (isOpen === othersAreOpen) return;
      othersAreOpen = isOpen;
      if (isOpen) renderOthers();
      contact.classList.toggle('is-open', isOpen);
    };
    contact.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') setOthersOpen(true); });
    contact.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') cancelClosing = pages.after(150, () => setOthersOpen(false));
    });
    contact.addEventListener('focusin', () => { if (!narrow.matches) setOthersOpen(true); });
    contact.addEventListener('focusout', (e) => { if (!contact.contains(e.relatedTarget)) setOthersOpen(false); });

    renderToggle();
    document.fonts.ready.then(renderToggle);
    addEventListener('resize', renderToggle);

    catchUpWithSavedCycle();
    addEventListener('page-resume', (e) => {
      shownAt += e.detail.pausedFor;
      saveCycle();
    });
    document.addEventListener('prerenderingchange', catchUpWithSavedCycle);
    addEventListener('pageshow', (e) => { if (e.persisted) catchUpWithSavedCycle(); });
  })();

  (function holdPageInPlaceWhileChromeResizesAfterReload() {
    if (!document.querySelector('.page')) return;
    const WINDOW_END_STORE = 'window-end';
    const HOLD_MS = 1000;
    const root = document.documentElement;
    const windowSize = () => `${innerWidth}x${outerHeight}`;

    const windowEndWithAddressBarShowing = () => {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;height:100svh;padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden';
      root.append(probe);
      const style = getComputedStyle(probe);
      const end = parseFloat(style.height) - parseFloat(style.paddingBottom);
      probe.remove();
      return end;
    };

    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(WINDOW_END_STORE)); } catch {}
    if (saved && saved.size === windowSize()) {
      root.style.setProperty('--held-window-end', `${saved.end}px`);
      setTimeout(() => root.style.removeProperty('--held-window-end'), HOLD_MS);
    }
    addEventListener('pagehide', () => {
      const windowEnd = { size: windowSize(), end: windowEndWithAddressBarShowing() };
      try { sessionStorage.setItem(WINDOW_END_STORE, JSON.stringify(windowEnd)); } catch {}
    });
  })();

  (function reserveFooterHeightInPage() {
    const page = document.querySelector('.page');
    const footer = page && page.querySelector(':scope > .footer');
    if (!footer) return;
    const reserve = () => page.style.setProperty('--footer-height', `${footer.getBoundingClientRect().height}px`);
    reserve();
    new ResizeObserver(reserve).observe(footer);
  })();

  (function openLinksWithAHapticTick() {
    const TICK = tokens.ms('--time-haptic');
    let flipHiddenSwitch = null;
    let ticked = false;
    const canVibrate = 'vibrate' in navigator;
    if (!canVibrate && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0) {
      const label = document.createElement('label');
      label.className = 'haptic';
      label.setAttribute('aria-hidden', 'true');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      input.tabIndex = -1;
      label.append(input);
      document.body.append(label);
      flipHiddenSwitch = () => label.click();
    }
    document.addEventListener('click', (e) => {
      ticked = false;
      if (!(e.target instanceof Element) || !e.target.closest('button, a[href], [role="button"]')) return;
      if (flipHiddenSwitch) {
        flipHiddenSwitch();
        ticked = true;
      } else if (canVibrate) {
        ticked = navigator.vibrate(TICK);
      }
    }, true);

    const isPlainPress = (e) =>
      !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

    const openAfterTick = (link, inNewTab) => {
      const { href } = link;
      const features = /noopener|noreferrer/.test(link.rel) ? 'noopener' : '';
      setTimeout(() => {
        if (inNewTab) window.open(href, '_blank', features);
        else location.assign(href);
      }, TICK);
    };

    addEventListener('click', (e) => {
      if (!isPlainPress(e)) return;
      const link = e.target instanceof Element && e.target.closest('a[href]');
      if (!link || link.hasAttribute('download')) return;
      const target = link.target.toLowerCase();
      const inNewTab = target === '_blank';
      const inThisTab = !target || target === '_self';
      if (inThisTab && pages.canOpen(link.href)) {
        e.preventDefault();
        pages.open(link.href);
      } else if (ticked && (inThisTab || inNewTab)) {
        e.preventDefault();
        openAfterTick(link, inNewTab);
      }
    });
  })();

  pages.setup('.page', function grayPillsWhileSomethingPassesBehind({ signal, leave }) {
    const PILLS = '.name, .roles-pill, .nav a, .theme-toggle, .contact-link, .contact-item, .menu-toggle, .contact-toggle, .filter-button, .entries-year';
    const PILLS_WITH_THEIR_OWN_BOX = '.roles-pill, .filter-button';
    const CONTENT = '.entries li, .entries img, .stage img';
    const GRAY_AHEAD_PX = 40;
    const GRAY_BESIDE_PX = 4;
    const RECHECK_MOVING_PILLS_MS = 250;

    const root = document.documentElement;
    const list = document.querySelector('.entries');
    let contentBoxes = [];

    const boxInList = (rect, scrolled) => ({
      left: rect.left,
      right: rect.right,
      top: rect.top + scrolled,
      bottom: rect.bottom + scrolled,
    });

    const rectsOf = (el) => {
      if (el.tagName === 'IMG') return [el.getBoundingClientRect()];
      const range = document.createRange();
      range.selectNodeContents(el);
      return [...range.getClientRects()];
    };

    const pillBoxOf = (el) => {
      const word = el.getBoundingClientRect();
      if (!word.width) return null;
      if (el.matches(PILLS_WITH_THEIR_OWN_BOX)) return word;
      const inset = getComputedStyle(el, '::before');
      const px = (value) => parseFloat(value) || 0;
      return {
        left: word.left + px(inset.left),
        right: word.right - px(inset.right),
        top: word.top + px(inset.top),
        bottom: word.bottom - px(inset.bottom),
      };
    };

    const checkPills = () => {
      const scrolled = pages.scrolledBy();
      const isStuckToTheTop = (year) =>
        parseFloat(getComputedStyle(year).top) > year.parentElement.getBoundingClientRect().top + 0.5;
      const yearBoxes = [...document.querySelectorAll('.entries-year')]
        .map((year) => boxInList(year.getBoundingClientRect(), scrolled))
        .filter((box) => box.right > box.left);

      for (const el of document.querySelectorAll(PILLS)) {
        const pill = pillBoxOf(el);
        const isYear = el.classList.contains('entries-year');
        const isStuck = isYear && isStuckToTheTop(el);
        if (isYear) el.classList.toggle('is-stuck', isStuck);
        const movesWithTheList = isYear && !isStuck;
        const ahead = movesWithTheList ? 0 : GRAY_AHEAD_PX;
        const isBehindPill = (box) =>
          box.left < pill.right + GRAY_BESIDE_PX
          && box.right > pill.left - GRAY_BESIDE_PX
          && box.top - scrolled < pill.bottom + ahead
          && box.bottom - scrolled > pill.top - ahead;
        const isOver = !!pill && (contentBoxes.some(isBehindPill) || (!isYear && yearBoxes.some(isBehindPill)));
        el.classList.toggle('is-over', isOver);
      }
    };

    const measureContent = () => {
      if (signal.aborted) return;
      const scrolled = pages.scrolledBy();
      contentBoxes = [...document.querySelectorAll(CONTENT)]
        .flatMap(rectsOf)
        .filter((rect) => rect.width && rect.height)
        .map((rect) => boxInList(rect, scrolled));
      checkPills();
    };

    let nextCheck = 0;
    const checkOnNextFrame = () => {
      nextCheck ||= requestAnimationFrame(() => {
        nextCheck = 0;
        checkPills();
      });
    };

    const setFirstGrayWithoutFading = () => {
      const pillsAreOnScreen = root.classList.contains('is-between');
      if (!pillsAreOnScreen) {
        root.classList.add('is-settling');
        requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('is-settling')));
      }
      measureContent();
    };

    addEventListener('scroll', checkOnNextFrame, { passive: true, signal });
    addEventListener('resize', measureContent, { signal });
    document.fonts.ready.then(measureContent);
    list?.addEventListener('entries-change', () => requestAnimationFrame(measureContent), { signal });
    const listObserver = new ResizeObserver(measureContent);
    if (list) listObserver.observe(list);
    const recheckTimer = setInterval(checkPills, RECHECK_MOVING_PILLS_MS);
    setFirstGrayWithoutFading();

    leave(() => {
      cancelAnimationFrame(nextCheck);
      listObserver.disconnect();
      clearInterval(recheckTimer);
    });
  }, { runLast: true });
})();
