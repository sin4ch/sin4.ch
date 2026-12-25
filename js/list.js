(() => {
  pages.setup('.entries', function placeListBetweenHeaderAndFooter({ signal, leave }) {
    const page = document.querySelector('.page');
    const header = document.querySelector('.header');
    const footer = document.querySelector('.footer');
    const list = document.querySelector('.entries');
    const name = document.querySelector('.name');
    const roles = document.querySelector('.roles');
    const hideRolesWhenTheyWouldWrap = () => {
      if (!roles) return;
      roles.classList.remove('is-crowded');
      roles.classList.toggle('is-crowded', roles.getBoundingClientRect().top >= name.getBoundingClientRect().bottom);
    };
    const addHeightProbe = (height) => {
      const el = document.createElement('div');
      el.style.cssText = `position:fixed;top:0;width:0;height:${height};visibility:hidden;pointer-events:none`;
      document.body.append(el);
      return el;
    };
    const heightWithAddressBar = addHeightProbe('100svh');
    const heightNow = addHeightProbe('100dvh');
    // Safari's address bar coming and going resizes the window too, and the list must not shift with it.
    const sizesThatPlaceTheList = () =>
      [window.innerWidth, heightWithAddressBar.offsetHeight, header.offsetHeight, footer.offsetHeight].join();
    let placedFor = '';
    const placeIfResized = () => { if (sizesThatPlaceTheList() !== placedFor) place(); };
    const place = () => {
      hideRolesWhenTheyWouldWrap();
      placedFor = sizesThatPlaceTheList();
      const gap = parseFloat(getComputedStyle(page).rowGap);
      const top = header.getBoundingClientRect().bottom + gap;
      const bottom = footer.getBoundingClientRect().top - gap;
      const addressBarHeight = Math.max(0, heightNow.getBoundingClientRect().height - heightWithAddressBar.getBoundingClientRect().height);
      const inset = (bottom - top - addressBarHeight) * (1 - tokens.number('--photo-frame')) / 2;
      list.style.paddingTop = `${top + inset}px`;
      list.style.paddingBottom = `${window.innerHeight - bottom + inset}px`;
      if (list.querySelector('.entries-year')) stopYearsUnderTheName();
    };
    const stopYearsUnderTheName = () => {
      const pillBottom = name.getBoundingClientRect().bottom - parseFloat(getComputedStyle(name, '::before').bottom);
      const fontSize = parseFloat(getComputedStyle(list).fontSize);
      document.documentElement.style.setProperty('--year-top', `${pillBottom + (tokens.number('--menu-offset') + tokens.number('--pill-y-ratio')) * fontSize}px`);
    };

    list.addEventListener('entries-change', placeIfResized, { signal });
    const rowObserver = new ResizeObserver(placeIfResized);
    rowObserver.observe(header);
    rowObserver.observe(footer);
    window.addEventListener('resize', placeIfResized, { signal });
    document.fonts.ready.then(() => { if (!signal.aborted) place(); });
    place();
    leave(() => {
      rowObserver.disconnect();
      heightWithAddressBar.remove();
      heightNow.remove();
      roles?.classList.remove('is-crowded');
      document.documentElement.style.removeProperty('--year-top');
    });
  });
})();
