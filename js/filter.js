// Pages with a filter: Projects, Speaking & Hosting and Writing
(() => {
  // The choices in each page's filter, named by the page's <body data-page>. A choice other than
  // the first shows in the address as ?sort=<value>, the same names as the first version of the site
  const FILTERS = {
    projects: [
      { label: 'Date', value: 'date' },
      { label: 'Stars', value: 'stars', sort: (a, b) => b.dataset.stars - a.dataset.stars },
      { label: 'Forks', value: 'forks', sort: (a, b) => b.dataset.forks - a.dataset.forks },
    ],
    speaking: [
      { label: 'All', value: 'all' },
      { label: 'Favourites', value: 'favourite', match: (li) => 'favourite' in li.dataset, sort: (a, b) => a.dataset.favourite - b.dataset.favourite },
      { label: 'Speaker', value: 'speaker', match: (li) => li.dataset.role === 'speaker' },
      { label: 'Host', value: 'host', match: (li) => li.dataset.role === 'host' },
    ],
    writing: [
      { label: 'All', value: 'all' },
      { label: 'Opinion', value: 'opinion', match: (li) => li.dataset.tag === 'opinion' },
      { label: 'Walkthrough', value: 'walkthrough', match: (li) => li.dataset.tag === 'walkthrough' },
      { label: 'Explainer', value: 'explainer', match: (li) => li.dataset.tag === 'explainer' },
      { label: 'Documentation', value: 'documentation', match: (li) => li.dataset.tag === 'documentation' },
      { label: 'X post', value: 'x-post', match: (li) => li.dataset.tag === 'x-post' },
    ],
  }[document.body.dataset.page];
  if (!FILTERS) return;

  // Filter pill: pick one choice from the menu; the list blurs out, changes, and comes back
  (() => {
    const footer = document.querySelector('.footer');
    const entries = document.querySelector('.entries');
    const scroller = document.querySelector('.scroller');
    const chevron = '<svg class="filter-chevron" viewBox="0 0 12 7" aria-hidden="true"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    const root = document.createElement('div');
    root.className = 'filter';
    root.innerHTML =
      `<button class="filter-button" type="button" aria-haspopup="menu" aria-expanded="false"><span class="filter-label"></span>${chevron}</button>` +
      `<div class="filter-menu" role="menu">${FILTERS.map((f) => `<button class="filter-option" type="button" role="menuitemradio" tabindex="-1"><span>${f.label}</span></button>`).join('')}</div>`;
    footer.append(root);
    const button = root.querySelector('.filter-button');
    const label = root.querySelector('.filter-label');
    const options = [...root.querySelectorAll('.filter-option')];

    // Entries keep their place in their year; sorted views use one list with no years
    const groups = [...entries.querySelectorAll('.entries-group')];
    const items = [...entries.querySelectorAll('.entries-list li')];
    const homes = items.map((li) => li.parentElement);
    const flatGroup = document.createElement('section');
    flatGroup.className = 'entries-group';
    flatGroup.hidden = true;
    const flatList = document.createElement('ul');
    flatList.className = 'entries-list';
    flatGroup.append(flatList);
    entries.prepend(flatGroup);

    const apply = (f) => {
      items.forEach((li, i) => {
        homes[i].append(li);
        li.hidden = f.match ? !f.match(li) : false;
      });
      if (f.sort) flatList.append(...items.filter((li) => !li.hidden).sort(f.sort));
      flatGroup.hidden = !f.sort;
      for (const group of groups) group.hidden = !!f.sort || !group.querySelector('li:not([hidden])');
      entries.dispatchEvent(new Event('entries-change'));
    };

    const OUT = tokens.ms('--time-out'); // blur and fade out
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const GAP = tokens.ms('--time-gap'); // empty pause before the new list
    let current = 0;
    let timer = 0;
    const mark = () => {
      options.forEach((o, i) => o.setAttribute('aria-checked', String(i === current)));
      label.textContent = FILTERS[current].label;
    };

    const isOpen = () => root.classList.contains('is-open');
    const open = () => {
      root.classList.add('is-open');
      button.setAttribute('aria-expanded', 'true');
      options[current].focus();
    };
    const close = (refocus) => {
      if (!isOpen()) return;
      root.classList.remove('is-open');
      button.setAttribute('aria-expanded', 'false');
      if (refocus) button.focus();
    };

    // The choice in the address: none for the first choice, and an unknown one counts as none
    const fromAddress = () => {
      const value = (new URLSearchParams(location.search).get('sort') || '').toLowerCase();
      return Math.max(0, FILTERS.findIndex((f) => f.value === value));
    };
    const address = (i) => {
      const url = new URL(location.href);
      if (i) url.searchParams.set('sort', FILTERS[i].value);
      else url.searchParams.delete('sort');
      return url;
    };

    // Each choice is a step in the browser's history, so Back returns to the one before
    const select = (i, fromHistory = false) => {
      close(!fromHistory);
      if (i === current) return;
      current = i;
      if (!fromHistory) history.pushState(null, '', address(i));
      options.forEach((o, k) => o.setAttribute('aria-checked', String(k === i)));
      entries.classList.add('is-out');
      label.classList.add('is-out');
      clearTimeout(timer);
      timer = setTimeout(() => {
        // The old label is gone: change it and ease the pill to its new width
        const from = button.offsetWidth;
        label.textContent = FILTERS[current].label;
        const to = button.offsetWidth;
        if (from !== to && !reduceMotion.matches) {
          button.animate({ width: [`${from}px`, `${to}px`] }, { duration: tokens.ms('--time-in'), easing: tokens.raw('--ease-arrive') });
        }
        timer = setTimeout(() => {
          apply(FILTERS[current]);
          scroller.scrollTop = 0;
          requestAnimationFrame(() => {
            entries.classList.remove('is-out');
            label.classList.remove('is-out');
          });
        }, GAP);
      }, OUT);
    };

    button.addEventListener('click', () => (isOpen() ? close() : open()));
    options.forEach((o, i) => o.addEventListener('click', () => select(i)));
    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return close(true);
      if (!isOpen()) return;
      const at = options.indexOf(document.activeElement);
      const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      options[(to + options.length) % options.length].focus();
    });
    document.addEventListener('pointerdown', (e) => { if (!root.contains(e.target)) close(); });
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) close(); });

    // Wider screens: the filter's pill sits right above the theme switch's pill, its left edge
    // on theirs. On phones the theme switch joins the menu button, and the filter keeps right
    const theme = document.querySelector('.theme-toggle');
    const align = () => {
      const above = !!theme && !tokens.phone.matches;
      root.classList.toggle('is-above-theme', above);
      if (!above) return;
      const reach = parseFloat(getComputedStyle(theme, '::before').left) || 0;
      root.style.setProperty('--filter-left', `${theme.getBoundingClientRect().left + reach}px`);
    };
    align();
    document.fonts.ready.then(align);
    addEventListener('resize', align);
    tokens.phone.addEventListener('change', align);
    // The theme switch moves when it changes between Dark and Light, and when the nav changes width
    const nav = document.querySelector('.nav');
    const watch = new ResizeObserver(align);
    [theme, nav, footer].forEach((el) => el && watch.observe(el));

    addEventListener('popstate', () => select(fromAddress(), true));

    // Open on the choice in the address, at once, and tidy the address if it named none
    current = fromAddress();
    if (address(current).href !== location.href) history.replaceState(history.state, '', address(current));
    mark();
    apply(FILTERS[current]);
  })();
})();
