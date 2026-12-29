/* 홈페이지 공용 동작 — 모든 쪽이 싣는다 (2026-12-24 홈페이지 손질, 대표 승인 시안 ①~⑦)
   ① 브리핑·소식 목록의 작성일은 «날짜만» 보인다 — 쪽에는 초까지 적혀 있고(서버 글짓기가 그대로 읽는다), 보일 때만 줄인다.
   ② 폰 아래 띠 「전화 상담 · 무료 자가진단」 — PC 의 상담문의 띠(.bottom_banner)는 폰에서 숨는다. 그 번호를 그대로 읽어 쓴다.
      번호를 여기에 다시 적지 않는다 — 쪽의 번호가 바뀌면 띠도 따라 바뀐다. 번호를 못 읽으면 전화 단추는 그리지 않는다.
   ★ 꾸밈은 assets/css/pu-site.css 의 [puSiteTidy] 묶음. 이름표(pu_bar*)를 바꾸면 그쪽도 함께. */
(function () {
  'use strict';
  var 자가진단주소 = 'https://erp.pureunlabor.co.kr/policy/selfcheck-bot.html';

  function 만들기(태그, 이름, 글) {
    var el = document.createElement(태그);
    if (이름) el.className = 이름;
    if (글) el.textContent = 글;
    return el;
  }

  function 날짜만() {
    var 칸 = document.querySelectorAll('.bh.board table.list_wrap td.time');
    for (var i = 0; i < 칸.length; i++) {
      var m = /^\s*(\d{4}-\d{2}-\d{2})\s+\d{2}:\d{2}/.exec(칸[i].textContent || '');
      if (m) { 칸[i].title = (칸[i].textContent || '').trim(); 칸[i].textContent = m[1]; }
    }
  }

  function 사무소들() {
    var out = [];
    var 줄 = document.querySelectorAll('.bottom_banner .call a[href^="tel:"]');
    for (var i = 0; i < 줄.length; i++) {
      var a = 줄[i];
      var 번호 = (a.textContent || '').trim();
      var 이름 = '';
      var p = a.parentNode;
      if (p) 이름 = (p.textContent || '').replace(번호, '').trim();
      if (번호) out.push({ 이름: 이름, 번호: 번호, 주소: a.getAttribute('href') });
    }
    return out;
  }

  function 아래띠() {
    if (document.querySelector('.pu_bar')) return;
    var 곳 = 사무소들();
    var 띠 = 만들기('div', 'pu_bar');
    띠.setAttribute('role', 'navigation');
    띠.setAttribute('aria-label', '상담 바로가기');

    var 판 = null;
    var 전화 = null;
    function 판닫기(되돌림) {
      if (!판 || 판.hidden) return;
      판.hidden = true;
      전화.setAttribute('aria-expanded', 'false');
      if (되돌림 && 전화) 전화.focus();
    }
    if (곳.length) {
      판 = 만들기('div', 'pu_bar_sheet');
      판.id = 'puBarSheet';
      판.setAttribute('role', 'region');
      판.setAttribute('aria-labelledby', 'puBarSheetTitle');
      판.hidden = true;
      var 판제목 = 만들기('div', 'pu_bar_sheet_t', '전화 상담 — 가까운 사무소를 누르세요');
      판제목.id = 'puBarSheetTitle';
      판.appendChild(판제목);
      for (var i = 0; i < 곳.length; i++) {
        var a = 만들기('a', 'pu_bar_office');
        a.href = 곳[i].주소;
        a.appendChild(만들기('span', 'pu_bar_office_n', 곳[i].이름));
        a.appendChild(만들기('span', 'pu_bar_office_tel', 곳[i].번호));
        판.appendChild(a);
      }
      전화 = 만들기('button', 'pu_bar_btn pu_bar_tel', '📞 전화 상담');
      전화.type = 'button';
      전화.setAttribute('aria-expanded', 'false');
      전화.setAttribute('aria-controls', 'puBarSheet');
      전화.addEventListener('click', function () {
        var 열림 = 판.hidden;
        판.hidden = !열림;
        전화.setAttribute('aria-expanded', 열림 ? 'true' : 'false');
      });
      document.addEventListener('click', function (e) {
        if (!판.hidden && !띠.contains(e.target)) 판닫기(false);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !판.hidden) { e.stopImmediatePropagation(); 판닫기(true); }
      });
      띠.appendChild(판);
      띠.appendChild(전화);
    }
    var 진단 = 만들기('a', 'pu_bar_btn pu_bar_chk', '🩺 무료 자가진단');
    진단.href = 자가진단주소;
    진단.target = '_blank';
    진단.rel = 'noopener noreferrer';
    띠.appendChild(진단);

    document.body.appendChild(띠);
    document.body.classList.add('pu_bar_on');
  }

  /* ③ 공용 스크립트 묶음을 두 번 다 못 받았으면 표시를 붙이고 폰 메뉴 열기·닫기만 최소한 이어 준다 — 모양은 pu-site.css 의 [puNoLib] (2026-12-27) */
  function 묶음없음() {
    if (!window.jQuery) {
      document.documentElement.classList.add('pu_nolib');
      document.addEventListener('click', function (e) {
        var openBtn = e.target && e.target.closest ? e.target.closest('.bh_layer_toggle[data-target]') : null;
        if (openBtn) {
          var cls = openBtn.getAttribute('data-target');
          var target = cls ? document.getElementsByClassName(cls)[0] : null;
          if (target) { e.preventDefault(); target.classList.add('on'); }
          return;
        }
        var closeEl = e.target && e.target.closest ? e.target.closest('.bh_layer_close, .bh_layer_dimmed') : null;
        if (closeEl) {
          var layer = closeEl.closest('.bh_layer');
          if (layer) { e.preventDefault(); layer.classList.remove('on'); }
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        var opened = document.querySelector('.bh_layer.on');
        if (opened) opened.classList.remove('on');
      });
    }
  }

  /* ④ PC 펼침 메뉴를 자판으로도 연다 (2026-12-29) — 마우스는 꾸밈(:hover)만으로 열린다. Tab 으로 들어오면 그 갈래가 열리고 Esc 로 닫힌다 */
  function 자판메뉴() {
    var 머리 = document.querySelector('.header_wrap');
    var 메뉴 = 머리 && 머리.querySelector('.main_menu');
    if (!메뉴) return;
    function 닫기() {
      var 열린 = 메뉴.querySelectorAll('.pu_on');
      for (var i = 0; i < 열린.length; i++) 열린[i].classList.remove('pu_on');
      if (열린.length && !머리.matches(':hover')) 머리.classList.remove('menu-open');
    }
    function 칸(el) {
      while (el && el.parentNode !== 메뉴.firstElementChild) el = el.parentNode;
      return el;
    }
    메뉴.addEventListener('focusin', function (e) {
      if (!e.target.matches(':focus-visible')) return;
      var li = 칸(e.target);
      if (!li || li.classList.contains('pu_on')) return;
      닫기();
      li.classList.add('pu_on');
      머리.classList.add('menu-open');
    });
    메뉴.addEventListener('focusout', function (e) { if (!메뉴.contains(e.relatedTarget)) 닫기(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var li = 메뉴.querySelector('.pu_on') || 메뉴.querySelector('ul > li:hover:not(.pu_shut)');
      if (!li) return;
      li = 칸(li);
      if (!li) return;
      var 첫 = li.querySelector('a');
      if (li.contains(document.activeElement) && 첫) 첫.focus();
      닫기();
      if (li.classList.contains('pu_shut')) return;
      li.classList.add('pu_shut');
      function 되살림(ev) {
        if (ev && ev.type === 'focusout' && li.contains(ev.relatedTarget)) return;
        li.classList.remove('pu_shut');
        li.removeEventListener('mouseleave', 되살림);
        li.removeEventListener('focusout', 되살림);
      }
      li.addEventListener('mouseleave', 되살림);
      li.addEventListener('focusout', 되살림);
    });
  }

  function 시작() {
    try { 자판메뉴(); } catch (e) { /* 못 이어도 마우스로는 열린다 */ }
    try { 묶음없음(); } catch (e) { /* 표시를 못 붙여도 쪽은 그대로 보인다 */ }
    try { 날짜만(); } catch (e) { /* 못 줄여도 쪽은 그대로 보인다 */ }
    try { 아래띠(); } catch (e) { /* 띠를 못 그려도 쪽은 그대로 보인다 */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', 시작);
  else 시작();
})();
