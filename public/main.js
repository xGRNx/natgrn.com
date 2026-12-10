/* natgrn.com — main.js
 * Language: both languages are already in the HTML (lang="en" / lang="th");
 * CSS hides one based on <html data-lang>. This file only flips the value.
 * Theme: flips <html data-theme> and remembers the choice.
 */
(function () {
  'use strict';
  var root = document.documentElement;
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
  }

  /* ---------- Language ---------- */
  function currentLang() {
    return root.getAttribute('data-lang') === 'th' ? 'th' : 'en';
  }

  function applyLang(lang) {
    root.setAttribute('data-lang', lang);
    root.lang = lang;
    var title = root.getAttribute('data-title-' + lang);
    if (title) { document.title = title; }
    var btn = document.getElementById('lang-toggle');
    if (btn) {
      btn.textContent = lang === 'th' ? 'EN' : 'TH';
      btn.setAttribute('aria-label', lang === 'th' ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย');
    }
  }

  /* ---------- Theme ---------- */
  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') { return t; }
    return darkQuery && darkQuery.matches ? 'dark' : 'light';
  }

  function labelTheme() {
    var btn = document.getElementById('theme-toggle');
    if (!btn) { return; }
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    btn.setAttribute('aria-label', next === 'dark' ? 'Switch to dark theme' : 'Switch to light theme');
    btn.setAttribute('title', next === 'dark' ? 'Dark' : 'Light');
  }

  function init() {
    applyLang(currentLang());
    labelTheme();

    var langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        var next = currentLang() === 'th' ? 'en' : 'th';
        applyLang(next);
        save('lang', next);
      });
    }

    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var next = currentTheme() === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        save('theme', next);
        labelTheme();
      });
    }

    /* Keep the button label right if the system theme changes
       while the visitor has not picked one. */
    if (darkQuery) {
      var onChange = function () { labelTheme(); };
      if (darkQuery.addEventListener) { darkQuery.addEventListener('change', onChange); }
      else if (darkQuery.addListener) { darkQuery.addListener(onChange); }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
