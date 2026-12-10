/* natgrn.com — theme.js
 * Loaded in <head> (no defer) so the saved theme/language is applied
 * before first paint. No inline script is needed, keeping CSP strict.
 * Without a saved choice, CSS follows the system (prefers-color-scheme)
 * and the page shows English.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var theme = null;
  var lang = null;
  try {
    theme = localStorage.getItem('theme');
    lang = localStorage.getItem('lang');
  } catch (e) { /* storage unavailable: fall back to defaults */ }

  if (theme === 'light' || theme === 'dark') {
    root.setAttribute('data-theme', theme);
  }
  if (lang === 'th' || lang === 'en') {
    root.setAttribute('data-lang', lang);
    root.lang = lang;
  }
  root.classList.add('js');
})();
