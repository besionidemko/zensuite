/** Applies the remembered theme before the first paint, so a dark screen never flashes white. */
(function () {
  const remembered = localStorage.getItem('zensuite.theme');
  const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = remembered === 'dark' || (remembered !== 'light' && prefersDark);
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
})();
