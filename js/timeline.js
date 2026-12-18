(() => {
  const SVG = 'http://www.w3.org/2000/svg';
  const MIDDLE_OF_MONTH = 15;
  const ROLE_STARTS_ON = 16;
  const ROLE_ENDS_ON = 14;

  const createSvg = (name, attributes) => {
    const el = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    return el;
  };

  const monthIndexOf = (date) => {
    const [year, month] = date.split('-');
    return Number(year) * 12 + parseInt(month, 10) - 1;
  };
  const timeOf = (date, defaultDay = MIDDLE_OF_MONTH) => monthIndexOf(date) + (Number(date.split('-')[2] ?? defaultDay) - 1) / 31;
  const monthName = (monthIndex) => new Date(2000, monthIndex % 12).toLocaleString('en', { month: 'short' });

  const groupBy = (list, keyOf) => {
    const groups = new Map();
    for (const item of list) {
      const key = keyOf(item);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
    return groups;
  };

  const giveEachRoleALane = (roles) => {
    const laneIsFreeFrom = [];
    for (const role of roles.toSorted((a, b) => a.start - b.start)) {
      const free = laneIsFreeFrom.findIndex((from) => from <= role.start);
      role.lane = free === -1 ? laneIsFreeFrom.length : free;
      laneIsFreeFrom[role.lane] = role.laneIsTakenUntil;
    }
    return laneIsFreeFrom.length;
  };

  pages.setup('.timeline', function drawTimeline({ signal, leave }) {
    const scroller = document.querySelector('.scroller');
    const timeline = document.querySelector('.timeline');
    const stage = document.querySelector('.stage');
    const footer = document.querySelector('.footer');
    const groups = [...timeline.querySelectorAll('.entries-group')].filter((group) => group.querySelector('.entries-year'));
    const items = [...timeline.querySelectorAll('li')];
    const length = (name) => parseFloat(getComputedStyle(timeline).getPropertyValue(name));

    const lines = createSvg('svg', { class: 'timeline-lines', 'aria-hidden': 'true' });
    const veil = document.createElement('div');
    veil.className = 'timeline-veil';
    timeline.before(lines, veil);

    const isRole = (li) => li.dataset.kind === 'experience';
    const shownItems = () => items.filter((li) => !li.hidden);
    const startOf = (li) => (isRole(li) ? timeOf(li.dataset.from, ROLE_STARTS_ON) : timeOf(li.dataset.date.replace('~', '')));
    const endOf = (li) => (li.dataset.to ? timeOf(li.dataset.to, ROLE_ENDS_ON) : Infinity);

    let dots = new Map();

    const drawLines = ({ point, rail, roles, events, curve, laneGap }) => {
      const at = (along, across) => point(along, across).map((n) => Math.round(n * 10) / 10).join(' ');
      const branch = ({ start, end, lane, isOngoing }) => {
        const height = (lane + 1) * laneGap;
        const bend = Math.min(curve, (end - start) / (isOngoing ? 1 : 2));
        const leaveRail = `M${at(start, 0)}C${at(start + bend / 2, 0)} ${at(start + bend / 2, height)} ${at(start + bend, height)}`;
        if (isOngoing) return `${leaveRail}L${at(end, height)}`;
        return `${leaveRail}L${at(end - bend, height)}C${at(end - bend / 2, height)} ${at(end - bend / 2, 0)} ${at(end, 0)}`;
      };
      const dot = (along, className) => {
        const [cx, cy] = point(along, 0);
        return createSvg('circle', { class: className, cx, cy });
      };
      dots = new Map([
        ...roles.map((role) => [role.li, dot(role.start, 'timeline-dot is-role')]),
        ...events.map((event) => [event.li, dot(event.along, 'timeline-dot')]),
      ]);
      lines.replaceChildren(
        createSvg('path', { class: 'timeline-rail', d: `M${at(rail.start, 0)}L${at(rail.end, 0)}` }),
        ...roles.map((role) => createSvg('path', { class: 'timeline-branch', d: branch(role) })),
        ...(rail.now === undefined ? [] : [dot(rail.now, 'timeline-dot is-now')]),
        ...dots.values(),
      );
    };

    const clearPlaces = () => {
      timeline.querySelectorAll('.timeline-month').forEach((el) => el.remove());
      for (const li of items) li.classList.remove('has-photo-beside');
      for (const el of [timeline, ...groups, ...items]) {
        for (const property of ['left', 'top', 'width', 'height']) el.style.removeProperty(property);
      }
    };

    const layOutDownThePage = () => {
      const top = timeline.getBoundingClientRect().top;
      const firstLineMiddle = (el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const [line] = range.getClientRects();
        return line.top + line.height / 2 - top;
      };
      const shownYears = groups.filter((group) => !group.hidden).map((group) => group.querySelector('.entries-year'));
      if (!shownYears.length) return lines.replaceChildren();
      const now = firstLineMiddle(shownYears[0]);
      const placed = shownItems().map((li) => ({ li, time: startOf(li), y: firstLineMiddle(li.querySelector('.timeline-title')) }));
      const oldest = placed.at(-1);

      const placeOfTime = (time) => {
        const older = placed.findIndex((item) => item.time <= time);
        if (older === 0) return (now + placed[0].y) / 2;
        return (placed[older - 1].y + placed[older].y) / 2;
      };
      const roles = placed.filter(({ li }) => isRole(li)).map(({ li, y }) => {
        const isOngoing = !li.dataset.to;
        const end = isOngoing ? -now : -placeOfTime(endOf(li));
        return { li, start: -y, end, isOngoing, laneIsTakenUntil: end };
      });
      giveEachRoleALane(roles);

      const height = timeline.getBoundingClientRect().height;
      const railX = length('--rail-x');
      lines.setAttribute('width', railX + 8);
      lines.setAttribute('height', height);
      drawLines({
        point: (along, across) => [railX - across, -along],
        rail: { start: -oldest.y, end: -now, now: -now },
        roles,
        events: placed.filter(({ li }) => !isRole(li)).map(({ li, y }) => ({ li, along: -y })),
        curve: length('--curve'),
        laneGap: length('--lane-gap'),
      });
    };

    const fillColumns = (monthItems, room, gap) => {
      const columns = [];
      let filled = Infinity;
      for (const li of monthItems) {
        const height = li.offsetHeight;
        if (filled + height > room) {
          columns.push({ width: 0, entries: [] });
          filled = 0;
        }
        const column = columns.at(-1);
        column.width = Math.max(column.width, li.offsetWidth);
        column.entries.push({ li, top: filled });
        filled += height + gap;
      }
      return columns;
    };

    const layOutAcrossThePage = () => {
      const side = length('--edge');
      const gap = length('--column-gap');
      const columnWidth = Math.min(Math.max(length('--column-min'), window.innerWidth * 0.22), length('--column-max'));
      const laneGap = length('--lane-gap');
      const emptyYear = length('--empty-year');
      const shown = shownItems();
      const events = shown.filter((li) => !isRole(li)).sort((a, b) => startOf(a) - startOf(b));
      const roleItems = shown.filter(isRole);
      const eventsByMonth = groupBy(events, (li) => Math.floor(startOf(li)));
      const monthsWithSomething = [...eventsByMonth.keys(), ...roleItems.map((li) => Math.floor(startOf(li)))];
      if (!monthsWithSomething.length) return lines.replaceChildren();
      const thisMonth = new Date().getFullYear() * 12 + new Date().getMonth();
      const lastMonth = Math.max(...monthsWithSomething, thisMonth);
      const showsOnlyRoles = !events.length;

      const putPhotosBesideWhenTooTall = (room) => {
        for (const li of events) {
          li.classList.remove('has-photo-beside');
          li.style.width = `${columnWidth}px`;
          const photo = li.querySelector('.timeline-photo');
          if (!photo || li.offsetHeight <= room) continue;
          li.style.width = `${columnWidth + photo.offsetWidth + gap / 2}px`;
          li.style.setProperty('--photo-room', `${photo.offsetWidth + gap / 2}px`);
          li.classList.add('has-photo-beside');
        }
      };
      const { top: stageTop } = stage.getBoundingClientRect();
      const floor = footer.getBoundingClientRect().top - length('--edge') * 2;
      const lanesTop = stageTop + length('--lanes-gap');

      const placeMonths = (room) => {
        putPhotosBesideWhenTooTall(room);
        const monthEdges = new Map();
        const places = [];
        const labels = [];
        let x = side;
        for (const group of groups.filter((g) => !g.hidden).toReversed()) {
          const year = Number(group.querySelector('.entries-year').textContent);
          const groupLeft = x;
          const monthsOfYear = monthsWithSomething.filter((month) => Math.floor(month / 12) === year);
          if (!monthsOfYear.length) {
            for (let month = year * 12; month < year * 12 + 12; month++) monthEdges.set(month, [x + (month % 12) * emptyYear / 12, emptyYear / 12]);
            x += emptyYear;
          } else {
            const isFirstYear = year === Math.min(...monthsWithSomething.map((month) => Math.floor(month / 12)));
            const first = isFirstYear ? Math.min(...monthsOfYear) : year * 12;
            const isSparse = !monthsOfYear.some((month) => eventsByMonth.has(month)) && !(showsOnlyRoles && monthsOfYear.length > 1);
            const widthWithoutEvents = (month) => {
              if (isSparse) return emptyYear / 12;
              if (showsOnlyRoles) return length('--role-month');
              return length(month === first ? '--empty-first-month' : '--empty-month');
            };
            for (let month = first; month <= Math.min(year * 12 + 11, lastMonth); month++) {
              const columns = fillColumns(eventsByMonth.get(month) ?? [], room, gap);
              const width = columns.reduce((sum, column) => sum + column.width + gap, 0) || widthWithoutEvents(month);
              monthEdges.set(month, [x, width]);
              let left = x;
              for (const column of columns) {
                column.entries.forEach(({ li, top }, orderInColumn) => places.push({ li, left, top, orderInColumn }));
                left += column.width + gap;
              }
              if (month !== first && !isSparse) labels.push({ group, text: monthName(month), left: x - groupLeft });
              x += width;
            }
          }
          group.style.left = `${groupLeft}px`;
          group.style.width = `${x - groupLeft}px`;
          for (const place of places) if (group.contains(place.li)) place.groupLeft = groupLeft;
        }
        return { monthEdges, places, labels, end: x };
      };

      const roomBelow = (laneCount) => {
        const railY = lanesTop + laneCount * laneGap + length('--rail-gap');
        const yearsTop = railY + length('--rail-gap');
        const eventsTop = yearsTop + length('--years-height');
        return { railY, yearsTop, eventsTop, room: floor - eventsTop };
      };

      const placeRoles = ({ monthEdges, end: nowX }) => roleItems.map((li) => {
        const along = (time) => {
          const month = Math.floor(time);
          const [left, width] = monthEdges.get(month) ?? [...monthEdges].find(([later]) => later > month)?.[1] ?? [nowX, 0];
          return left + (monthEdges.has(month) ? time % 1 : 0) * width;
        };
        const isOngoing = !li.dataset.to;
        const start = along(startOf(li));
        const end = isOngoing ? nowX : along(endOf(li));
        const label = li.querySelector('.timeline-role').offsetWidth;
        return { li, start, end, isOngoing, laneIsTakenUntil: Math.max(end, start + length('--curve') + label + gap / 2) };
      });

      let laneCount = roleItems.length ? 3 : 0;
      let vertical = roomBelow(laneCount);
      let months = placeMonths(vertical.room);
      let roles = placeRoles(months);
      const lanesNeeded = giveEachRoleALane(roles);
      if (lanesNeeded !== laneCount) {
        laneCount = lanesNeeded;
        vertical = roomBelow(laneCount);
        months = placeMonths(vertical.room);
        roles = placeRoles(months);
        giveEachRoleALane(roles);
      }

      const { railY, yearsTop, eventsTop, room } = vertical;
      const tallestColumn = Math.max(0, ...months.places.map(({ li, top }) => top + li.offsetHeight));
      const isTooTall = tallestColumn > room;
      scroller.classList.toggle('is-too-tall', isTooTall);
      if (isTooTall) timeline.style.height = `${eventsTop + tallestColumn + window.innerHeight - floor}px`;
      const width = Math.max(months.end - gap + side, window.innerWidth);
      const nowX = width - side;
      timeline.style.width = `${width}px`;
      for (const group of groups) group.style.top = `${yearsTop}px`;
      for (const { li, left, top, groupLeft } of months.places) {
        li.style.left = `${left - groupLeft}px`;
        li.style.top = `${eventsTop - yearsTop + top}px`;
      }
      for (const { group, text, left } of months.labels) {
        const label = document.createElement('span');
        label.className = 'timeline-month';
        label.setAttribute('aria-hidden', 'true');
        label.textContent = text;
        label.style.left = `${left}px`;
        group.append(label);
      }
      for (const role of roles) {
        const groupLeft = parseFloat(role.li.closest('.entries-group').style.left);
        const labelLeft = role.start + length('--curve');
        const labelEnd = role.isOngoing ? nowX : role.end - length('--curve');
        role.li.style.left = `${labelLeft - groupLeft}px`;
        role.li.style.width = `${Math.max(0, labelEnd - labelLeft)}px`;
        role.li.style.top = `${railY - (role.lane + 1) * laneGap - yearsTop}px`;
        if (role.isOngoing) role.end = nowX;
      }

      lines.setAttribute('width', width);
      lines.setAttribute('height', railY + 12);
      veil.style.height = `${railY + 12}px`;
      const oldestRole = Math.min(...roles.map((role) => role.start), months.places[0]?.left ?? Infinity);
      drawLines({
        point: (along, across) => [along, railY - across],
        rail: { start: oldestRole, end: nowX, now: nowX },
        roles,
        events: months.places.map(({ li, left, orderInColumn }) => ({ li, along: left + 5 + orderInColumn * length('--dot-gap') })),
        curve: length('--curve'),
        laneGap,
      });
    };

    const scrollToNow = () => {
      scroller.scrollLeft = scroller.scrollWidth;
    };

    const layOut = () => {
      const travelled = scroller.scrollLeft / Math.max(1, scroller.scrollWidth - scroller.clientWidth);
      clearPlaces();
      veil.style.removeProperty('height');
      scroller.classList.remove('is-too-tall');
      if (tokens.phone.matches) return layOutDownThePage();
      layOutAcrossThePage();
      scroller.scrollLeft = travelled * (scroller.scrollWidth - scroller.clientWidth);
    };

    timeline.addEventListener('entries-change', () => {
      layOut();
      scrollToNow();
    }, { signal });
    const pointAtDot = (event, isOn) => {
      const li = event.target instanceof Element && event.target.closest('li');
      dots.get(li)?.classList.toggle('is-pointed-at', isOn);
    };
    timeline.addEventListener('pointerover', (e) => pointAtDot(e, true), { signal });
    timeline.addEventListener('pointerout', (e) => pointAtDot(e, false), { signal });
    timeline.addEventListener('focusin', (e) => pointAtDot(e, true), { signal });
    timeline.addEventListener('focusout', (e) => pointAtDot(e, false), { signal });

    const sizeObserver = new ResizeObserver(layOut);
    sizeObserver.observe(stage);
    addEventListener('resize', layOut, { signal });
    document.fonts.ready.then(() => { if (!signal.aborted) layOut(); });
    layOut();
    scrollToNow();
    leave(() => {
      sizeObserver.disconnect();
      clearPlaces();
      scroller.classList.remove('is-too-tall');
      lines.remove();
      veil.remove();
    });
  });

  pages.setup('.timeline', function travelSideways({ signal, leave }) {
    const scroller = document.querySelector('.scroller');
    const CATCH_UP_PER_FRAME = 0.16;
    const SLOW_DOWN_PER_FRAME = 0.95;
    const DRAG_STARTS_AFTER_PX = 5;
    const WHEEL_LINE_PX = 32;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const goesSideways = () => !tokens.phone.matches;
    const farEnd = () => scroller.scrollWidth - scroller.clientWidth;

    let target = null;
    let frame = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      target = null;
    };
    const glide = () => {
      const left = target - scroller.scrollLeft;
      if (Math.abs(left) < 1) return stop();
      const step = left * CATCH_UP_PER_FRAME;
      scroller.scrollLeft += Math.abs(step) < 1 ? Math.sign(left) : step;
      frame = requestAnimationFrame(glide);
    };
    const glideBy = (distance) => {
      target = Math.min(farEnd(), Math.max(0, (target ?? scroller.scrollLeft) + distance));
      if (reduceMotion.matches) {
        scroller.scrollLeft = target;
        return stop();
      }
      if (!frame) frame = requestAnimationFrame(glide);
    };

    scroller.addEventListener('wheel', (e) => {
      if (!goesSideways() || e.ctrlKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return stop();
      e.preventDefault();
      glideBy(-e.deltaY * (e.deltaMode === WheelEvent.DOM_DELTA_LINE ? WHEEL_LINE_PX : 1));
    }, { passive: false, signal });

    addEventListener('keydown', (e) => {
      if (!goesSideways() || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target !== document.body && !scroller.contains(e.target)) return;
      const step = window.innerWidth * 0.25;
      const page = window.innerWidth * 0.8;
      const distance = {
        ArrowLeft: -step, ArrowDown: -step, PageDown: -page, ' ': -page, End: -Infinity,
        ArrowRight: step, ArrowUp: step, PageUp: page, Home: Infinity,
      }[e.key];
      if (distance === undefined) return;
      e.preventDefault();
      glideBy(distance);
    }, { signal });

    let drag = null;
    let coasting = 0;
    const coast = (speed) => {
      if (Math.abs(speed) < 0.5) return;
      scroller.scrollLeft -= speed;
      coasting = requestAnimationFrame(() => coast(speed * SLOW_DOWN_PER_FRAME));
    };
    scroller.addEventListener('pointerdown', (e) => {
      cancelAnimationFrame(coasting);
      if (!goesSideways() || e.pointerType !== 'mouse' || e.button !== 0) return;
      stop();
      drag = { from: e.clientX, last: e.clientX, lastY: e.clientY, speed: 0, hasMoved: false };
    }, { signal });
    addEventListener('pointermove', (e) => {
      if (!drag) return;
      if (!drag.hasMoved && Math.abs(e.clientX - drag.from) < DRAG_STARTS_AFTER_PX) return;
      drag.hasMoved = true;
      scroller.classList.add('is-dragged');
      const moved = e.clientX - drag.last;
      drag.last = e.clientX;
      drag.speed = moved * 0.6 + drag.speed * 0.4;
      scroller.scrollLeft -= moved;
      scroller.scrollTop -= e.clientY - drag.lastY;
      drag.lastY = e.clientY;
    }, { signal });
    const letGo = () => {
      if (!drag) return;
      const { hasMoved, speed } = drag;
      drag = null;
      scroller.classList.remove('is-dragged');
      if (!hasMoved) return;
      addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true, once: true });
      setTimeout(() => dispatchEvent(new Event('click')), 0);
      if (!reduceMotion.matches) coast(speed);
    };
    addEventListener('pointerup', letGo, { signal });
    addEventListener('pointercancel', letGo, { signal });
    scroller.addEventListener('dragstart', (e) => { if (goesSideways()) e.preventDefault(); }, { signal });

    leave(() => {
      stop();
      cancelAnimationFrame(coasting);
    });
  });
})();
