// Pages with a list: where the list starts and ends, and where its years stop
(() => {
  // Lists: the first line starts where the top of the photo frame is on the home
  // page (12.5% down the middle row, since the frame is 75% of it and centered), and the
  // last line can scroll up to the same distance above the footer
  (() => {
    const stage = document.querySelector('.stage');
    const list = document.querySelector('.entries');
    const place = () => {
      const r = stage.getBoundingClientRect();
      const inset = r.height * 0.125;
      list.style.paddingTop = `${r.top + inset}px`;
      list.style.paddingBottom = `${window.innerHeight - r.bottom + inset}px`;
      // The years stop under the name: their pills sit as far below the name's pill as the menu
      // sits above the menu button (half the text size)
      if (!list.querySelector('.entries-year')) return;
      const name = document.querySelector('.name');
      const pillBottom = name.getBoundingClientRect().bottom - parseFloat(getComputedStyle(name, '::before').bottom);
      const size = parseFloat(getComputedStyle(list).fontSize);
      document.documentElement.style.setProperty('--year-top', `${pillBottom + 0.5 * size + 0.32 * size}px`);
    };

    list.addEventListener('entries-change', place);
    new ResizeObserver(place).observe(stage);
    window.addEventListener('resize', place);
    place();
  })();
})();
