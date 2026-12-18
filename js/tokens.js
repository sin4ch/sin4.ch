window.tokens = (() => {
  const style = getComputedStyle(document.documentElement);
  const raw = (name) => style.getPropertyValue(name).trim();
  return {
    raw,
    ms: (name) => {
      const value = raw(name);
      return value.endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000;
    },
    number: (name) => parseFloat(raw(name)),
    phone: window.matchMedia('(max-width: 767px)'),
  };
})();
