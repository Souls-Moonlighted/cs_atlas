(function () {
  var validPalettes = ['cartographer', 'cobalt', 'sage', 'plum', 'mono'];
  try {
    var savedTheme = localStorage.getItem('cs-atlas:theme');
    var theme =
      savedTheme === 'light' || savedTheme === 'dark'
        ? savedTheme
        : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    var savedPalette = localStorage.getItem('cs-atlas:palette');
    var palette = validPalettes.indexOf(savedPalette) !== -1 ? savedPalette : 'cartographer';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-palette', palette);

    var savedLocale = localStorage.getItem('cs-atlas:locale');
    var locale =
      savedLocale === 'en' || savedLocale === 'vi'
        ? savedLocale
        : navigator.language && navigator.language.toLowerCase().indexOf('vi') === 0
          ? 'vi'
          : 'en';
    document.documentElement.lang = locale;
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.setAttribute('data-palette', 'cartographer');
  }
})();

(function (l) {
  if (l.search && l.search[1] === '/') {
    var decoded = l.search
      .slice(1)
      .split('&')
      .map(function (s) {
        return s.replace(/~and~/g, '&');
      })
      .join('?');

    // Require a single leading slash and reject protocol-relative or backslash paths.
    if (
      decoded.charAt(0) === '/' &&
      decoded.charAt(1) !== '/' &&
      decoded.indexOf('\\') === -1
    ) {
      var basePath = l.pathname.endsWith('/') ? l.pathname.slice(0, -1) : l.pathname;
      var target = basePath + decoded + l.hash;
      if (target.charAt(0) === '/' && target.charAt(1) !== '/') {
        try {
          window.history.replaceState(null, '', target);
        } catch (e) {
          // Ignore history API restrictions in sandboxed or legacy contexts.
        }
      }
    }
  }
})(window.location);
