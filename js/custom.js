/* =========================================================================
   ErroLife · 交互增强 (custom.js)
   1) 亮 / 暗主题切换（localStorage 记忆，无第三方依赖）
   2) 正文图片失效时给出占位，避免破图撑坏排版
   ========================================================================= */
(function () {
  'use strict';

  var STORAGE_KEY = 'erro-theme';
  var root = document.documentElement;

  function iconFor(mode) {
    return mode === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  }

  function apply(mode) {
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    var i = document.querySelector('.erro-theme-btn i');
    if (i) i.className = iconFor(mode);
  }

  function readStored() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function store(mode) {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch (e) { /* 隐私模式下忽略 */ }
  }

  var current = readStored();
  if (current !== 'dark' && current !== 'light') {
    current = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  apply(current);

  // 图片失效：保留原始图片地址，替换成一个"图片已失效 · 原图链接"的小胶囊，
  // 点开仍能访问原图 URL（源文件里的链接一律不改）
  function markBroken(img) {
    if (!img || img.getAttribute('data-erro-broken')) return;
    img.setAttribute('data-erro-broken', '1');

    var url = img.currentSrc || img.getAttribute('src') || '';
    var host = img.closest('div.fancybox') || img.closest('figure, .img, a') || img;

    var ph = document.createElement('a');
    ph.className = 'erro-img-fail';
    // 兜底：既取不到原始地址时退化成纯文字，不做空链接
    if (/^https?:\/\//i.test(url) || url.charAt(0) === '/') {
      ph.href = url;
      ph.target = '_blank';
      ph.rel = 'noopener noreferrer';
      ph.title = url;
      ph.textContent = '图片已失效 · 原图链接';
    } else {
      ph.setAttribute('role', 'text');
      ph.textContent = '图片已失效';
    }

    if (host.parentNode) {
      host.parentNode.replaceChild(ph, host);
    } else if (img.parentNode) {
      img.parentNode.replaceChild(ph, img);
    }
  }

  function watchImages() {
    var imgs = document.querySelectorAll('.md img');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        if (!img.getAttribute('src')) return;
        if (img.complete && img.naturalWidth === 0) markBroken(img);
        img.addEventListener('error', function () { markBroken(img); });
      })(imgs[i]);
    }
  }

  function init() {
    var btn = document.querySelector('.erro-theme-btn');
    if (btn) {
      apply(root.classList.contains('dark') ? 'dark' : 'light');
      btn.addEventListener('click', function () {
        var next = root.classList.contains('dark') ? 'light' : 'dark';
        apply(next);
        store(next);
      });
    }
    watchImages();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Service Worker：预缓存静态资源，二次访问基本不再走网络
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () { /* 不支持就忽略 */ });
    });
  }
})();
