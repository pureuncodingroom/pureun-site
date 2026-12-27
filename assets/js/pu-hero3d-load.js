/* 첫 화면 3D 를 «켤 수 있는 기기에서만» 받는다 — 데이터 절약·옛 기기는 큰 파일을 받지 않고 원래 사진을 본다 */
(function () {
  'use strict';
  if (!document.querySelector('.swiper-main')) return;
  var c = navigator.connection;
  if (c && c.saveData) return;
  if (navigator.deviceMemory && navigator.deviceMemory < 2) return;
  if (!window.WebGL2RenderingContext || !window.ResizeObserver || !window.IntersectionObserver) return;
  var s = document.createElement('script');
  s.src = 'assets/js/pu-hero3d.js';
  s.async = true;
  document.body.appendChild(s);
})();
