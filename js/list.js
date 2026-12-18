(() => {
  pages.setup('.entries', function placeListBetweenHeaderAndFooter({ signal, leave }) {
    const stage = document.querySelector('.stage');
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
    const place = () => {
      hideRolesWhenTheyWouldWrap();
      const middleRow = stage.getBoundingClientRect();
      const addressBarHeight = Math.max(0, heightNow.getBoundingClientRect().height - heightWithAddressBar.getBoundingClientRect().height);
      const inset = (middleRow.height - addressBarHeight) * (1 - tokens.number('--photo-frame')) / 2;
      list.style.paddingTop = `${middleRow.top + inset}px`;
      list.style.paddingBottom = `${window.innerHeight - middleRow.bottom + inset}px`;
      if (list.querySelector('.entries-year')) stopYearsUnderTheName();
    };
    const stopYearsUnderTheName = () => {
      const pillBottom = name.getBoundingClientRect().bottom - parseFloat(getComputedStyle(name, '::before').bottom);
      const fontSize = parseFloat(getComputedStyle(list).fontSize);
      document.documentElement.style.setProperty('--year-top', `${pillBottom + (tokens.number('--menu-offset') + tokens.number('--pill-y-ratio')) * fontSize}px`);
    };

    list.addEventListener('entries-change', place, { signal });
    const stageObserver = new ResizeObserver(place);
    stageObserver.observe(stage);
    window.addEventListener('resize', place, { signal });
    document.fonts.ready.then(() => { if (!signal.aborted) place(); });
    place();
    leave(() => {
      stageObserver.disconnect();
      heightWithAddressBar.remove();
      heightNow.remove();
      roles?.classList.remove('is-crowded');
      document.documentElement.style.removeProperty('--year-top');
    });
  });
})();
