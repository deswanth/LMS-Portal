/* =============================================================
   LMS Portal — theme.js
   Dark / light mode. Loaded in <head> so the saved theme is
   applied before the page paints (no flash of the wrong theme).
   ============================================================= */
(function (w, d) {
  'use strict';
  const KEY = 'lms_theme';
  const root = d.documentElement;

  const saved = () => {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  };
  const preferred = () => saved() || (w.matchMedia && w.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-bs-theme', theme);
    d.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.innerHTML = `<i class="bi bi-${theme === 'dark' ? 'sun' : 'moon-stars'}"></i>`;
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('title', theme === 'dark' ? 'Light mode' : 'Dark mode');
    });
  }

  function toggle() {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch (e) { /* storage unavailable */ }
    apply(next);
    w.dispatchEvent(new CustomEvent('themechange', { detail: next }));
  }

  function bind() {
    apply(root.getAttribute('data-theme') || preferred());
    d.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', toggle);
    });
  }

  apply(preferred());
  w.LMSTheme = { apply, toggle, bind, current: () => root.getAttribute('data-theme') };
})(window, document);
