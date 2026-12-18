// Every page: the theme switch, the roles' pills, the menu, the contact details and the pills
// that show while something passes behind them
(() => {
  // Theme switch: swap black and white, remember the choice, and fade between them
  (() => {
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

    button.addEventListener('click', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', theme); } catch {}
      if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return apply(theme);
      }
      root.classList.add('theme-changing');
      document.startViewTransition(() => apply(theme)).finished.finally(() => root.classList.remove('theme-changing'));
    });

    // With no saved choice, follow the device when its setting changes
    const device = window.matchMedia('(prefers-color-scheme: dark)');
    device.addEventListener('change', (e) => {
      if (!saved()) apply(e.matches ? 'dark' : 'light');
    });

    // A page made ready ahead of time (see the preloading below), or kept for the back button,
    // takes up any theme chosen since, as it comes on screen
    const sync = () => {
      const theme = saved();
      apply(theme === 'dark' || theme === 'light' ? theme : device.matches ? 'dark' : 'light');
    };
    document.addEventListener('prerenderingchange', sync);
    addEventListener('pageshow', (e) => { if (e.persisted) sync(); });
    addEventListener('storage', (e) => { if (e.key === 'theme') sync(); });
  })();

  // The page's title after the name ("Osinachi Okpara / Speaking & Hosting") stays on one line.
  // Where it doesn't fit, letters go from the middle of the title, so both ends still read:
  // "Speak…osting". Screen readers get the whole title
  (() => {
    const name = document.querySelector('.name');
    const shown = name && name.querySelector('.name-page');
    if (!shown) return;
    const full = shown.textContent;
    const whole = document.createElement('span');
    whole.className = 'visually-hidden';
    whole.textContent = full;
    shown.after(whole);
    shown.setAttribute('aria-hidden', 'true');
    const header = name.parentElement;
    // The first k letters of the title, split between its two ends
    const cut = (k) => {
      const head = Math.ceil(k / 2);
      return `${full.slice(0, head).trimEnd()}…${full.slice(full.length - (k - head)).trimStart()}`;
    };
    // The name's pill, reaching past the end of the title, stays inside the header
    const fits = () => {
      const reach = -parseFloat(getComputedStyle(name, '::before').right) || 0;
      return shown.getBoundingClientRect().right + reach <= header.getBoundingClientRect().right + 0.5;
    };
    const fit = () => {
      shown.textContent = full;
      if (fits()) return;
      // The most letters that fit
      let lo = 0;
      let hi = full.length - 1;
      while (lo < hi) {
        const k = Math.ceil((lo + hi) / 2);
        shown.textContent = cut(k);
        if (fits()) lo = k;
        else hi = k - 1;
      }
      shown.textContent = cut(lo);
    };
    fit();
    document.fonts.ready.then(fit);
    let width = header.clientWidth;
    new ResizeObserver(() => {
      if (header.clientWidth !== width) {
        width = header.clientWidth;
        fit();
      }
    }).observe(header);
  })();

  // The roles can wrap onto more lines: each line gets its own pill, sized like the others
  (() => {
    const roles = document.querySelector('.roles');
    const text = roles && roles.querySelector('.roles-text');
    if (!text) return;
    const draw = () => {
      roles.querySelectorAll('.roles-pill').forEach((el) => el.remove());
      const em = parseFloat(getComputedStyle(roles).fontSize);
      const x = tokens.number('--pill-x-ratio');
      const y = tokens.number('--pill-y-ratio');
      const tail = tokens.number('--tail-ratio');
      const box = roles.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(text);
      // The text's boxes, joined into lines. Each box runs from the top of "P" to the bottom of "j"
      const lines = [];
      for (const r of range.getClientRects()) {
        if (!r.width) continue;
        const line = lines.find((l) => Math.abs(l.top - r.top) < em / 2);
        if (line) {
          line.left = Math.min(line.left, r.left);
          line.right = Math.max(line.right, r.right);
        } else {
          lines.push({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
        }
      }
      // As far around the text as the other pills: a pill's reach above the capitals and below the
      // baseline, and at the sides
      for (const l of lines) {
        const pill = document.createElement('span');
        pill.className = 'roles-pill';
        pill.setAttribute('aria-hidden', 'true');
        pill.style.left = `${l.left - box.left - x * em}px`;
        pill.style.top = `${l.top - box.top - y * em}px`;
        pill.style.width = `${l.right - l.left + 2 * x * em}px`;
        pill.style.height = `${l.bottom - l.top + (2 * y - tail) * em}px`;
        roles.prepend(pill);
      }
    };
    draw();
    document.fonts.ready.then(draw);
    new ResizeObserver(draw).observe(roles);
  })();

  // When the nav wraps onto two lines, its box keeps the empty end of the shorter line.
  // Shrink it to its longest line, so the theme switch sits halfway between the nav and the contact
  (() => {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    const phone = tokens.phone;
    const fit = () => {
      nav.style.width = '';
      // On phones the nav is the menu's list, as wide as its longest link
      if (phone.matches) return;
      const right = Math.max(...[...nav.children].map((a) => a.getBoundingClientRect().right));
      nav.style.width = `${Math.ceil(right - nav.getBoundingClientRect().left)}px`;
    };
    fit();
    document.fonts.ready.then(fit);
    addEventListener('resize', fit);
  })();

  // Phones: the menu button and the contact pill each open a sheet above the footer.
  // The contact's shade frosts the page; the menu's is see-through. Pressing the button again,
  // the shade or Escape closes it
  const narrow = tokens.phone;
  const sheets = (() => {
    const root = document.documentElement;
    const shade = document.createElement('div');
    shade.className = 'sheet-shade';
    // Inside the page, which is pinned to the screen and so stacks as one layer: from there the
    // shade can sit under the header and footer, between them and the list
    document.querySelector('.page').prepend(shade);
    const buttons = new Map();
    let current = '';
    const set = (name) => {
      current = name;
      if (name) root.dataset.sheet = name;
      else delete root.dataset.sheet;
      buttons.forEach((button, key) => button.setAttribute('aria-expanded', String(key === name)));
    };
    shade.addEventListener('click', () => set(''));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) set(''); });
    // A page left through its menu is kept for the back button with the menu open: it closes at
    // once as the page comes back, not with its fade, which would show
    addEventListener('pageshow', (e) => {
      if (!e.persisted || !current) return;
      root.classList.add('is-instant');
      set('');
      root.getBoundingClientRect(); // takes the closed look in now, while nothing fades
      root.classList.remove('is-instant');
    });
    narrow.addEventListener('change', () => set(''));
    return {
      add(name, button) {
        buttons.set(name, button);
        button.addEventListener('click', () => set(current === name ? '' : name));
      },
      isOpen: (name) => current === name,
      close: () => set(''),
    };
  })();

  // The menu: the nav opens as a list above the menu button
  (() => {
    const button = document.querySelector('.menu-toggle');
    if (button) sheets.add('menu', button);
  })();

  // Contact details: one at a time, each leaving with a blur and fade
  (() => {
    const link = document.getElementById('contact');
    if (!link) return;
    // Logos (Central Icons), cropped to their edges and drawn in the text color
    const logo = (viewBox, d) =>
      `<svg class="contact-logo" viewBox="${viewBox}" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
    const LINKEDIN = logo('3 3 18 18', 'M19.65 3H4.35C3.99196 3 3.64858 3.14223 3.39541 3.39541C3.14223 3.64858 3 3.99196 3 4.35V19.65C3 20.008 3.14223 20.3514 3.39541 20.6046C3.64858 20.8578 3.99196 21 4.35 21H19.65C20.008 21 20.3514 20.8578 20.6046 20.6046C20.8578 20.3514 21 20.008 21 19.65V4.35C21 3.99196 20.8578 3.64858 20.6046 3.39541C20.3514 3.14223 20.008 3 19.65 3ZM8.4 18.3H5.7V10.2H8.4V18.3ZM7.05 8.625C6.74056 8.61616 6.4406 8.51632 6.18758 8.33797C5.93456 8.15962 5.7397 7.91066 5.62737 7.6222C5.51503 7.33374 5.49019 7.01857 5.55595 6.71607C5.6217 6.41358 5.77515 6.13716 5.9971 5.92138C6.21906 5.70559 6.49968 5.55999 6.80391 5.50278C7.10814 5.44556 7.42248 5.47927 7.70766 5.59969C7.99284 5.7201 8.23622 5.92189 8.40737 6.17983C8.57853 6.43778 8.66987 6.74044 8.67 7.05C8.66289 7.47331 8.4885 7.8766 8.18495 8.17173C7.88139 8.46685 7.47335 8.62982 7.05 8.625ZM18.3 18.3H15.6V14.034C15.6 12.756 15.06 12.297 14.358 12.297C14.1522 12.3107 13.9511 12.3649 13.7663 12.4566C13.5815 12.5482 13.4166 12.6755 13.2811 12.831C13.1457 12.9866 13.0422 13.1674 12.9768 13.363C12.9114 13.5586 12.8853 13.7652 12.9 13.971C12.8955 14.0129 12.8955 14.0551 12.9 14.097V18.3H10.2V10.2H12.81V11.37C13.0733 10.9695 13.435 10.6433 13.8605 10.4227C14.286 10.2021 14.761 10.0944 15.24 10.11C16.635 10.11 18.264 10.884 18.264 13.404L18.3 18.3Z');
    const GITHUB = logo('2 1.951 20 19.507', 'M12 1.95068C17.525 1.95068 22 6.42568 22 11.9507C21.9995 14.0459 21.3419 16.0883 20.1198 17.7902C18.8977 19.4922 17.1727 20.768 15.1875 21.4382C14.6875 21.5382 14.5 21.2257 14.5 20.9632C14.5 20.6257 14.5125 19.5507 14.5125 18.2132C14.5125 17.2757 14.2 16.6757 13.8375 16.3632C16.0625 16.1132 18.4 15.2632 18.4 11.4257C18.4 10.3257 18.0125 9.43818 17.375 8.73818C17.475 8.48818 17.825 7.46318 17.275 6.08818C17.275 6.08818 16.4375 5.81318 14.525 7.11318C13.725 6.88818 12.875 6.77568 12.025 6.77568C11.175 6.77568 10.325 6.88818 9.525 7.11318C7.6125 5.82568 6.775 6.08818 6.775 6.08818C6.225 7.46318 6.575 8.48818 6.675 8.73818C6.0375 9.43818 5.65 10.3382 5.65 11.4257C5.65 15.2507 7.975 16.1132 10.2 16.3632C9.9125 16.6132 9.65 17.0507 9.5625 17.7007C8.9875 17.9632 7.55 18.3882 6.65 16.8757C6.4625 16.5757 5.9 15.8382 5.1125 15.8507C4.275 15.8632 4.775 16.3257 5.125 16.5132C5.55 16.7507 6.0375 17.6382 6.15 17.9257C6.35 18.4882 7 19.5632 9.5125 19.1007C9.5125 19.9382 9.525 20.7257 9.525 20.9632C9.525 21.2257 9.3375 21.5257 8.8375 21.4382C6.8458 20.7752 5.11342 19.502 3.88611 17.799C2.65881 16.096 1.9989 14.0498 2 11.9507C2 6.42568 6.475 1.95068 12 1.95068Z');
    const X = logo('2.328 3.25 19.347 17.5', 'M17.5652 3.25H20.5319L14.0505 10.6628L21.6753 20.75H15.7052L11.0291 14.6322L5.67867 20.75H2.71017L9.64264 12.8212L2.32812 3.25H8.44986L12.6766 8.84192L17.5652 3.25ZM16.524 18.9731H18.1679L7.55662 4.93359H5.79256L16.524 18.9731Z');

    // [text, link, logo, name read out by screen readers]
    const items = [
      ['okparaosi17@gmail.com', 'mailto:okparaosi17@gmail.com'],
      ['osinachiokpara', 'https://linkedin.com/in/osinachiokpara', LINKEDIN, 'LinkedIn'],
      ['sin4ch', 'https://github.com/sin4ch', GITHUB, 'GitHub'],
      ['sin4ch', 'https://x.com/sin4ch', X, 'X'],
      // Hidden for now; remove the // to show it again
      // ['Resume', 'https://drive.google.com/file/d/1L5ceYqwEsZa2TuNwEsT65-IAWpmQLh8Y/view']
    ];
    const HOLD = tokens.ms('--time-hold'); // time fully shown
    const OUT = tokens.ms('--time-out');   // blur and fade out
    const GAP = tokens.ms('--time-gap');   // empty pause before the next one
    const IN = tokens.ms('--time-in');     // fade in while the blur clears
    let index = 0;
    let paused = false;
    // When the current detail started coming in, and the next step of the cycle
    let shownAt = Date.now() - IN;
    let timer = 0;

    // Put contact detail i into a link
    const render = (el, i) => {
      const [text, href, icon, name] = items[i];
      // The text sits in its own span, so it can blur without its pill (see .contact-text). The
      // span stays and only its words change: replacing it during a page change would end the
      // change at once
      const words = icon ? `${icon} ${text}` : text;
      const span = el.querySelector(':scope > .contact-text');
      if (span) span.innerHTML = words;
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

    // The others, stacked above the current one: the next one nearest, and so on up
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
      el.style.setProperty('--i', k);                    // reel-out order, from the bottom
      el.style.setProperty('--r', items.length - 2 - k); // reel-in order, from the top
      more.append(el);
      return el;
    });
    contact.append(more);
    // Phones: a pill shows the details in turn and reels up every detail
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
      el.style.setProperty('--i', items.length - 1 - i); // reel-out order, from the bottom
      el.style.setProperty('--r', i);                    // reel-in order, from the top
      render(el, i);
      sheet.append(el);
    });
    contact.append(toggle, sheet);
    sheets.add('contact', toggle);
    // Each detail shows in full where it fits beside the theme switch, else by its name: the email
    // as "Email", LinkedIn as its logo and "LinkedIn". A name longer than the detail isn't used
    const theme = document.querySelector('.theme-toggle');
    const fits = () => {
      const reach = tokens.number('--pill-x-ratio') * parseFloat(getComputedStyle(toggle).fontSize);
      return toggle.getBoundingClientRect().left - reach - 8 >= theme.getBoundingClientRect().right + reach;
    };
    const showIcon = (i) => {
      const [text, , logo, name = 'Email'] = items[i];
      const label = (t) => (logo ? `${logo} ${t}` : t);
      icon.innerHTML = label(text);
      if (name.length < text.length && narrow.matches && theme && !fits()) icon.innerHTML = label(name);
    };
    showIcon(index);
    document.fonts.ready.then(() => showIcon(index));
    addEventListener('resize', () => showIcon(index));
    let open = false;
    const fill = () => others.forEach((el, k) => render(el, (index + 1 + k) % items.length));

    const show = (i) => {
      render(link, i);
      showIcon(i);
      if (open) fill();
    };

    // The cycle carries on from page to page: each page saves the detail it shows and when it
    // came in, and the next page picks up from there, as if it had been showing all along
    const STORE = 'contact-cycle';
    const save = () => {
      try { sessionStorage.setItem(STORE, JSON.stringify({ index, shownAt })); } catch {}
    };
    const swapping = (on) => [link, icon, toggle, ...others].forEach((el) => el.classList.toggle('is-out', on));

    const next = () => {
      // Wait while the others are out (pointer or keyboard focus on the contact, or the sheet).
      // A page opened meanwhile shows the same detail, a moment before it moves on
      if (paused || sheets.isOpen('contact')) {
        shownAt = Date.now() - HOLD;
        save();
        timer = setTimeout(next, 300);
        return;
      }
      swapping(true);
      timer = setTimeout(() => {
        index = (index + 1) % items.length;
        show(index);
        timer = setTimeout(() => {
          shownAt = Date.now();
          save();
          swapping(false);
          timer = setTimeout(next, IN + HOLD);
        }, GAP);
      }, OUT);
    };

    // Start, or catch up, from what the last page saved: the details that would have come and
    // gone since are skipped, and one caught leaving is replaced by the next at once
    const resume = () => {
      clearTimeout(timer);
      swapping(false);
      let saved = null;
      try { saved = JSON.parse(sessionStorage.getItem(STORE)); } catch {}
      if (saved && Number.isInteger(saved.index) && saved.index >= 0 && Number.isFinite(saved.shownAt)) {
        const elapsed = Math.max(0, Date.now() - saved.shownAt);
        const period = OUT + GAP + IN + HOLD;
        let phase = elapsed % period;
        index = (saved.index + Math.floor(elapsed / period)) % items.length;
        if (phase >= IN + HOLD) {
          index = (index + 1) % items.length;
          phase = 0;
        }
        shownAt = Date.now() - phase;
      }
      show(index);
      save();
      timer = setTimeout(next, Math.max(0, shownAt + IN + HOLD - Date.now()));
    };

    // Open on mouse hover or keyboard focus; the cycle waits while open
    let closing = 0;
    const setOpen = (value) => {
      clearTimeout(closing);
      if (value === open) return;
      open = value;
      if (open) fill();
      contact.classList.toggle('is-open', open);
      paused = open;
    };
    contact.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') setOpen(true); });
    contact.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') closing = setTimeout(() => setOpen(false), 150);
    });
    contact.addEventListener('focusin', () => { if (!narrow.matches) setOpen(true); });
    contact.addEventListener('focusout', (e) => { if (!contact.contains(e.relatedTarget)) setOpen(false); });
    resume();
    // Catch up again on a page made ready ahead of time as it comes on screen, and on one kept
    // in memory for the back button
    document.addEventListener('prerenderingchange', resume);
    addEventListener('pageshow', (e) => { if (e.persisted) resume(); });
  })();

  // Chrome on Android draws the first frame of a reloaded page with the window cut short at the
  // bottom, but still leaves room for the gesture bar there, so the bottom row sits too high
  // until the window grows a frame later. The page remembers where the usable window ended
  // (above the gesture bar) and, in a window of the same size, holds the page down to there
  // for its first second (see .page in css/base.css)
  (() => {
    if (!document.querySelector('.page')) return;
    const root = document.documentElement;
    const STORE = 'window-end';
    const size = () => `${innerWidth}x${outerHeight}`;
    let was = null;
    try { was = JSON.parse(sessionStorage.getItem(STORE)); } catch {}
    if (was && was.size === size()) {
      root.style.setProperty('--hold', `${was.end}px`);
      setTimeout(() => root.style.removeProperty('--hold'), 1000);
    }
    addEventListener('pagehide', () => {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;height:100dvh;padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden';
      root.append(probe);
      const s = getComputedStyle(probe);
      const end = parseFloat(s.height) - parseFloat(s.paddingBottom);
      probe.remove();
      try { sessionStorage.setItem(STORE, JSON.stringify({ size: size(), end })); } catch {}
    });
  })();

  // The footer is pinned to the screen apart from the page (see .footer in css/base.css), so the
  // page's last row is kept as tall as the footer, and everything else stays where it was
  (() => {
    const page = document.querySelector('.page');
    const footer = page && page.querySelector(':scope > .footer');
    if (!footer) return;
    const keep = () => page.style.setProperty('--footer-height', `${footer.getBoundingClientRect().height}px`);
    keep();
    new ResizeObserver(keep).observe(footer);
  })();

  // Preloading: every other page is made ready in the background once this one has loaded, so
  // moving between pages is seamless. Browsers that can prerender a page draw it in full ahead
  // of time; others fetch it, so it's ready to draw
  (() => {
    // "projects.html", "/projects" and "/projects/" are one page; so are "index.html" and "/"
    const page = (url) => new URL(url, location.href).pathname.replace(/(index)?(\.html)?\/?$/, '');
    const here = page(location.href);
    const urls = [...new Set(
      [...document.querySelectorAll('.nav a[href], .name a[href]')].map((a) => a.href),
    )].filter((url) => page(url) !== here);
    if (!urls.length) return;
    const start = () => {
      if (HTMLScriptElement.supports?.('speculationrules')) {
        const rules = document.createElement('script');
        rules.type = 'speculationrules';
        rules.textContent = JSON.stringify({ prerender: [{ urls, eagerness: 'immediate' }] });
        document.head.append(rules);
      } else {
        for (const url of urls) {
          const link = document.createElement('link');
          link.rel = 'prefetch';
          link.href = url;
          document.head.append(link);
        }
      }
    };
    // Not while this page is itself being made ready, and not before its own photos are in
    const go = () => (document.readyState === 'complete' ? start() : addEventListener('load', start, { once: true }));
    if (document.prerendering) document.addEventListener('prerenderingchange', go, { once: true });
    else go();
  })();

  // Leaving for another page. Chrome on Android brings its address bar back as it leaves, and if
  // the bar was hidden, it loses the pictures it took of the old page for the page change and
  // draws them plain white: a flash in dark mode. So with the bar hidden, the old page plays its
  // half of the page change itself before leaving, and the next page plays the other half as it
  // does after a reload (see the script at the top of each page), with no pictures in between.
  // The same goes for leaving through the menu: going back, Chrome can first show the last thing
  // it drew of this page for a frame or two, so that has to be without the open menu
  const leave = (() => {
    const root = document.documentElement;
    const OUT = tokens.ms('--time-out');
    // With the bar hidden, what's on screen is taller than the window's smallest size. The window's
    // own height won't do: going back, Chrome has already shrunk it by the time the page swaps
    const barHidden = () => {
      const probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;height:100svh;visibility:hidden';
      root.append(probe);
      const smallest = probe.getBoundingClientRect().height;
      probe.remove();
      return visualViewport.height * visualViewport.scale > smallest + 1;
    };
    const restore = () => root.classList.remove('is-waiting', 'is-changing');
    addEventListener('pageshow', (e) => { if (e.persisted) restore(); });
    // Ways out that don't come through here, such as the back button, skip the pictures too
    addEventListener('pageswap', (e) => {
      if (e.viewTransition && (barHidden() || root.classList.contains('is-waiting'))) e.viewTransition.skipTransition();
    });
    return (href) => {
      const go = () => location.assign(href);
      if (!document.startViewTransition || new URL(href).origin !== location.origin) return go();
      if (!barHidden() && !sheets.isOpen('menu')) return go();
      root.classList.add('is-changing');
      document.startViewTransition(() => {
        sheets.close();
        root.classList.add('is-waiting');
      }).ready.catch(() => {}).then(() => setTimeout(go, OUT));
      // Never left blank if the next page doesn't come
      setTimeout(restore, 3000);
    };
  })();

  // Haptics: a light tick on every button and link as it's pressed. Android phones vibrate;
  // iPhones (iOS 18 and later) don't allow that, but tick when a switch is flipped, so a hidden
  // switch is flipped instead.
  // A browser stops a page's vibration as soon as the page goes away or out of sight, and the
  // next page is ready ahead of time (see the preloading above), so a link leaves only once its
  // tick is done: about 20ms, too short to notice
  (() => {
    const TICK = tokens.ms('--time-haptic');
    let flip = null;
    let ticked = false;
    if (!('vibrate' in navigator) && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0) {
      const label = document.createElement('label');
      label.className = 'haptic';
      label.setAttribute('aria-hidden', 'true');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.setAttribute('switch', '');
      input.tabIndex = -1;
      label.append(input);
      document.body.append(label);
      flip = () => label.click();
    }
    document.addEventListener('click', (e) => {
      ticked = false;
      if (!(e.target instanceof Element) || !e.target.closest('button, a[href], [role="button"]')) return;
      if (flip) {
        flip();
        ticked = true;
      } else if ('vibrate' in navigator) {
        ticked = navigator.vibrate(TICK);
      }
    }, true);

    // Once every other handler has had its say: a plain press on a link that ticked leaves the
    // page (or opens a tab, or the mail app) once the tick is done
    addEventListener('click', (e) => {
      if (!ticked || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element && e.target.closest('a[href]');
      if (!link || link.hasAttribute('download')) return;
      const target = link.target.toLowerCase();
      if (target && target !== '_self' && target !== '_blank') return;
      e.preventDefault();
      const href = link.href;
      setTimeout(() => {
        if (target === '_blank') window.open(href, '_blank', /noopener|noreferrer/.test(link.rel) ? 'noopener' : '');
        else leave(href);
      }, TICK);
    });
  })();

  // Pills show only while something passes behind them; on the plain page there's nothing for
  // them to set the words apart from. Each word with a pill gets .is-over while any line of
  // text or photo overlaps its pill
  (() => {
    const scroller = document.querySelector('.scroller');
    const PILLS = '.name, .roles-pill, .nav a, .theme-toggle, .contact-link, .contact-item, .menu-toggle, .contact-toggle, .filter-button, .entries-year';
    let boxes = [];

    // Every line of text and every photo, placed as if the list weren't scrolled. The years
    // stick in place, so they're measured where they are on each check instead
    const measure = () => {
      const y = scroller ? scroller.scrollTop : 0;
      const range = document.createRange();
      boxes = [];
      const add = (r) => {
        if (r.width && r.height) boxes.push({ l: r.left, r: r.right, t: r.top + y, b: r.bottom + y });
      };
      document.querySelectorAll('.entries li, .entries img, .stage img').forEach((el) => {
        if (el.tagName === 'IMG') return add(el.getBoundingClientRect());
        range.selectNodeContents(el);
        for (const r of range.getClientRects()) add(r);
      });
      check();
    };

    // A pill's box: the word's box grown by the pill's reach (its ::before inset)
    const pillOf = (el) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return null;
      if (el.matches('.roles-pill, .filter-button')) return r;
      const s = getComputedStyle(el, '::before');
      const n = (v) => parseFloat(v) || 0;
      return { left: r.left + n(s.left), right: r.right - n(s.right), top: r.top + n(s.top), bottom: r.bottom - n(s.bottom) };
    };

    // The gray starts a little before anything reaches a pill and stays until it's a little
    // past, so it's already there when the text or photo arrives, even if this runs a few
    // frames behind the scrolling. It also carries the gray across the gaps between lines
    const AHEAD = 40; // px above and below
    const SIDE = 4;   // px to each side, for letters that reach past their box
    // A year is stuck once the list has scrolled past where it starts
    const stuck = (el, y) => y + parseFloat(getComputedStyle(el).top) > el.parentElement.offsetTop + 0.5;
    let keeping = false; // while the pills keep the last page's gray (see the end)
    const check = () => {
      if (keeping) return;
      const y = scroller ? scroller.scrollTop : 0;
      const years = [...document.querySelectorAll('.entries-year')].map((el) => {
        const r = el.getBoundingClientRect();
        return { l: r.left, r: r.right, t: r.top + y, b: r.bottom + y };
      }).filter((b) => b.r > b.l);
      for (const el of document.querySelectorAll(PILLS)) {
        const p = pillOf(el);
        const year = el.classList.contains('entries-year');
        // Until a year sticks, its entries move along with it, so it only counts what touches it
        const held = year && stuck(el, y);
        if (year) el.classList.toggle('is-stuck', held);
        const ahead = year && !held ? 0 : AHEAD;
        const near = (b) =>
          b.l < p.right + SIDE && b.r > p.left - SIDE && b.t - y < p.bottom + ahead && b.b - y > p.top - ahead;
        const over = !!p && (boxes.some(near) || (!year && years.some(near)));
        el.classList.toggle('is-over', over);
      }
    };

    let frame = 0;
    const soon = () => { if (!frame) frame = requestAnimationFrame(() => { frame = 0; check(); }); };
    if (scroller) scroller.addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', measure);
    document.fonts.ready.then(measure);
    const list = document.querySelector('.entries');
    if (list) {
      list.addEventListener('entries-change', () => requestAnimationFrame(measure));
      new ResizeObserver(measure).observe(list);
    }
    // Pills that move on their own (the contact's details, the menus) are caught here
    setInterval(check, 250);
    // The first checks set the gray at once instead of fading it in, so after a reload the
    // pills keep the gray they had instead of going clear for a moment (see css/base.css)
    const root = document.documentElement;
    const settle = (then) => {
      root.classList.add('is-settling');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        root.classList.remove('is-settling');
        then?.();
      }));
    };
    settle();
    measure();

    // Arriving without the page change animation (see leave, above), the bottom row's pills start
    // with the gray they had on the page before, then take this page's, so it fades, not jumps
    const STORE = 'pills-gray';
    const ROW = '.theme-toggle, .menu-toggle, .contact-toggle';
    addEventListener('pagehide', () => {
      const gray = [...document.querySelectorAll(ROW)].map((el) => el.classList.contains('is-over'));
      try { sessionStorage.setItem(STORE, JSON.stringify(gray)); } catch {}
    });
    addEventListener('pagereveal', (e) => {
      if (e.viewTransition) return;
      let gray = null;
      try { gray = JSON.parse(sessionStorage.getItem(STORE)); } catch {}
      if (!Array.isArray(gray)) return;
      keeping = true;
      settle(() => { keeping = false; check(); });
      document.querySelectorAll(ROW).forEach((el, i) => el.classList.toggle('is-over', !!gray[i]));
    });
  })();
})();
