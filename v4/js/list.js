// Pages with a list: where the list starts and ends, and where its years stop
(() => {
  // Lists: the first line starts where the top of the photo frame is on the home
  // page (the frame is centered in the middle row, so it starts half the rest of the row down), and the
  // last line can scroll up to the same distance above the footer
  (() => {
    const stage = document.querySelector('.stage');
    const list = document.querySelector('.entries');
    // The roles show only beside the name: where they would move onto a line below it, they hide.
    // The home page keeps them, on a line of their own
    const name = document.querySelector('.name');
    const roles = document.querySelector('.roles');
    const fit = () => {
      if (!roles) return;
      roles.classList.remove('is-crowded');
      roles.classList.toggle('is-crowded', roles.getBoundingClientRect().top >= name.getBoundingClientRect().bottom);
    };
    const place = () => {
      fit();
      const r = stage.getBoundingClientRect();
      const inset = r.height * (1 - tokens.number('--photo-frame')) / 2;
      list.style.paddingTop = `${r.top + inset}px`;
      list.style.paddingBottom = `${window.innerHeight - r.bottom + inset}px`;
      // The years stop under the name: their pills sit as far below the name's pill as the menu
      // sits above the menu button (half the text size)
      if (!list.querySelector('.entries-year')) return;
      const pillBottom = name.getBoundingClientRect().bottom - parseFloat(getComputedStyle(name, '::before').bottom);
      const size = parseFloat(getComputedStyle(list).fontSize);
      document.documentElement.style.setProperty('--year-top', `${pillBottom + (tokens.number('--menu-offset') + tokens.number('--pill-y-ratio')) * size}px`);
    };

    list.addEventListener('entries-change', place);
    new ResizeObserver(place).observe(stage);
    window.addEventListener('resize', place);
    document.fonts.ready.then(place);
    place();
  })();
})();
