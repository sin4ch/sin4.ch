(() => {
  const FILTERS_BY_PAGE = {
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
    timeline: [
      { label: 'All', value: 'all' },
      { label: 'Experience', value: 'experience', match: (li) => li.dataset.kind === 'experience' },
      { label: 'Speaking & Hosting', value: 'speaking', match: (li) => li.dataset.kind === 'speaking' },
      { label: 'Writing', value: 'writing', match: (li) => li.dataset.kind === 'writing' },
      { label: 'Projects', value: 'projects', match: (li) => li.dataset.kind === 'projects' },
      { label: 'Open Source', value: 'opensource', match: (li) => li.dataset.kind === 'opensource' },
    ],
    writing: [
      { label: 'All', value: 'all' },
      { label: 'Opinion', value: 'opinion', match: (li) => li.dataset.tag === 'opinion' },
      { label: 'Walkthrough', value: 'walkthrough', match: (li) => li.dataset.tag === 'walkthrough' },
      { label: 'Explainer', value: 'explainer', match: (li) => li.dataset.tag === 'explainer' },
      { label: 'Documentation', value: 'documentation', match: (li) => li.dataset.tag === 'documentation' },
      { label: 'X post', value: 'x-post', match: (li) => li.dataset.tag === 'x-post' },
    ],
  };

  pages.setup('.entries-group', function addFilter({ signal, leave }) {
    const FILTERS = FILTERS_BY_PAGE[document.body.dataset.page];
    if (!FILTERS) return;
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

    const groups = [...entries.querySelectorAll('.entries-group')];
    const items = [...entries.querySelectorAll('.entries-list li')];
    const listInItsYear = items.map((li) => li.parentElement);
    const sortedGroup = document.createElement('section');
    sortedGroup.className = 'entries-group';
    sortedGroup.hidden = true;
    const sortedList = document.createElement('ul');
    sortedList.className = 'entries-list';
    sortedGroup.append(sortedList);
    entries.prepend(sortedGroup);

    const apply = (f) => {
      items.forEach((li, i) => {
        listInItsYear[i].append(li);
        li.hidden = f.match ? !f.match(li) : false;
      });
      if (f.sort) sortedList.append(...items.filter((li) => !li.hidden).sort(f.sort));
      sortedGroup.hidden = !f.sort;
      const isEmptied = (group) => !!f.match && !group.querySelector('li:not([hidden])');
      for (const group of groups) group.hidden = !!f.sort || isEmptied(group);
      entries.dispatchEvent(new Event('entries-change'));
    };

    const FADE_OUT = tokens.ms('--time-out');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const PAUSE = tokens.ms('--time-gap');
    let current = 0;
    let timer = 0;
    const showCurrentChoice = () => {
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

    const choiceInAddress = () => {
      const value = (pages.address.searchParams.get('sort') || '').toLowerCase();
      return Math.max(0, FILTERS.findIndex((f) => f.value === value));
    };
    const addressFor = (i) => {
      const url = pages.address;
      if (i) url.searchParams.set('sort', FILTERS[i].value);
      else url.searchParams.delete('sort');
      return url;
    };

    const changeLabelAndEaseWidth = () => {
      const oldWidth = button.offsetWidth;
      label.textContent = FILTERS[current].label;
      const newWidth = button.offsetWidth;
      if (oldWidth === newWidth || reduceMotion.matches) return;
      button.animate(
        { width: [`${oldWidth}px`, `${newWidth}px`] },
        { duration: tokens.ms('--time-in'), easing: tokens.raw('--ease-arrive') },
      );
    };

    const select = (i, fromHistory = false) => {
      close(!fromHistory);
      if (i === current) return;
      current = i;
      if (!fromHistory) pages.setAddress(addressFor(i));
      options.forEach((o, k) => o.setAttribute('aria-checked', String(k === i)));
      entries.classList.add('is-out');
      label.classList.add('is-out');
      clearTimeout(timer);
      timer = setTimeout(() => {
        changeLabelAndEaseWidth();
        timer = setTimeout(() => {
          apply(FILTERS[current]);
          scroller.scrollTop = 0;
          requestAnimationFrame(() => {
            entries.classList.remove('is-out');
            label.classList.remove('is-out');
          });
        }, PAUSE);
      }, FADE_OUT);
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
    document.addEventListener('pointerdown', (e) => { if (!root.contains(e.target)) close(); }, { signal });
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) close(); });

    const themeButton = document.querySelector('.theme-toggle');
    const alignAboveThemeSwitch = () => {
      const above = !!themeButton && !tokens.phone.matches;
      root.classList.toggle('is-above-theme', above);
      if (!above) return;
      const reach = parseFloat(getComputedStyle(themeButton, '::before').left) || 0;
      root.style.setProperty('--filter-left', `${themeButton.getBoundingClientRect().left + reach}px`);
    };
    alignAboveThemeSwitch();
    document.fonts.ready.then(() => { if (!signal.aborted) alignAboveThemeSwitch(); });
    addEventListener('resize', alignAboveThemeSwitch, { signal });
    tokens.phone.addEventListener('change', alignAboveThemeSwitch, { signal });
    const nav = document.querySelector('.nav');
    const layoutObserver = new ResizeObserver(alignAboveThemeSwitch);
    [themeButton, nav, footer].forEach((el) => el && layoutObserver.observe(el));

    addEventListener('popstate', () => select(choiceInAddress(), true), { signal });

    current = choiceInAddress();
    if (addressFor(current).href !== pages.address.href) pages.setAddress(addressFor(current), { replace: true });
    showCurrentChoice();
    apply(FILTERS[current]);

    leave(() => {
      clearTimeout(timer);
      layoutObserver.disconnect();
      apply(FILTERS[0]);
      sortedGroup.remove();
      entries.classList.remove('is-out');
      root.remove();
    });
  });
})();
