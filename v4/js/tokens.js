// The design tokens in css/base.css, for the scripts, so their timings and sizes always match the
// styles. Load it before the other scripts
window.tokens = (() => {
  const style = getComputedStyle(document.documentElement);
  const raw = (name) => style.getPropertyValue(name).trim();
  return {
    raw,
    // A time token in milliseconds ("0.25s" -> 250, "50ms" -> 50)
    ms: (name) => {
      const value = raw(name);
      return value.endsWith('ms') ? parseFloat(value) : parseFloat(value) * 1000;
    },
    // A plain number or a length in px ("0.45" -> 0.45, "16px" -> 16)
    number: (name) => parseFloat(raw(name)),
    // The phone layout, as in the stylesheets' @media (max-width: 767px)
    phone: window.matchMedia('(max-width: 767px)'),
  };
})();
