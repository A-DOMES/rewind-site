// 타임라인 줄 높이 끌기(꾸미기 창 공용: compose.js · album-editor.js). 줄 사이 선을 위아래로 끌면 맞닿은 두 줄만 바뀐다(다른 줄은 그대로).
// DOM 을 더하지 않고 창틀(box)에서 좌표로 선을 찾는다 → 타임라인을 다시 그려도 그대로. 높이는 비율로 이 브라우저에만 기억.
// attach(box, { key, rows: box → 줄 머리 요소들(위→아래), min: (요소, i) → px, parts: 요소 → 선을 보일 요소들, apply: (요소들, 비율 | null) })
(function () {
  var 틈 = 5;
  function css() {
    if (document.getElementById('tlr-css')) return;
    var s = document.createElement('style'); s.id = 'tlr-css';
    s.textContent = '.tlr-on,.tlr-on *{cursor:row-resize!important}.tlr-hi{box-shadow:inset 0 2px 0 #e2a23c!important}';
    document.head.appendChild(s);
  }
  function attach(box, o) {
    css();
    var 값 = {}, 끌기 = null, 빛 = [];
    try { 값 = JSON.parse(localStorage.getItem(o.key)) || {}; } catch (e) { }
    var 넓음 = function () { return window.matchMedia('(min-width:901px)').matches; };
    var 줄들 = function () { return Array.prototype.filter.call(o.rows(box), function (r) { return r.offsetHeight > 0; }); };
    var 이름 = function (r, i, a) { var t = (r.dataset.t || r.textContent || '').trim(), n = 0, k; for (k = 0; k < i; k++) if ((a[k].dataset.t || a[k].textContent || '').trim() === t) n++; return t + (n ? '#' + n : ''); };
    function 입히기() {
      var a = 줄들(); if (!a.length) return;
      var v = a.map(function (r, i) { return Number(값[이름(r, i, a)]) || 0; }), 있음 = v.filter(function (x) { return x > 0; });
      if (!넓음() || !있음.length) return o.apply(a, null);
      var 평균 = 있음.reduce(function (s, x) { return s + x; }, 0) / 있음.length;   // 새로 생긴 줄은 평균 높이
      o.apply(a, v.map(function (x) { return x || 평균; }));
    }
    function 선(e) {   // 마우스가 놓인 선 = 아래 줄 번호(없으면 0)
      if (!넓음() || (e.target.closest && e.target.closest('button,select,input,.cz-t-edge,.head,.cz-play'))) return 0;   // 단추·다듬기 손잡이·재생 줄은 그대로
      var a = 줄들(), b = box.getBoundingClientRect(), i;
      if (e.clientX < b.left || e.clientX > b.right) return 0;
      for (i = 1; i < a.length; i++) if (Math.abs(e.clientY - a[i].getBoundingClientRect().top) <= 틈) return i;
      return 0;
    }
    function 표시(i) {
      빛.forEach(function (x) { x.classList.remove('tlr-hi'); }); 빛 = [];
      box.classList.toggle('tlr-on', !!i);
      if (!i) return;
      var r = 줄들()[i]; 빛 = o.parts ? o.parts(r) : [r]; 빛.forEach(function (x) { x.classList.add('tlr-hi'); });
    }
    function 막기(e) { e.preventDefault(); e.stopPropagation(); }
    box.addEventListener('pointerdown', function (e) {
      var i = e.button === 0 ? 선(e) : 0; if (!i) return;
      막기(e);
      var a = 줄들();
      끌기 = { i: i, y: e.clientY, h: a.map(function (r) { return r.getBoundingClientRect().height; }), id: e.pointerId };
      try { box.setPointerCapture(e.pointerId); } catch (x) { }
    }, true);
    box.addEventListener('pointermove', function (e) {
      if (!끌기) return 표시(e.buttons ? 0 : 선(e));
      막기(e);
      var a = 줄들(), i = 끌기.i, h = 끌기.h.slice(); if (a.length !== h.length) return;
      var d = e.clientY - 끌기.y;   // 이웃 줄이 최소여도 끄는 쪽 줄은 커진다(넘치면 타임라인이 스크롤)
      h[i - 1] = Math.max(o.min(a[i - 1], i - 1), h[i - 1] + d); h[i] = Math.max(o.min(a[i], i), h[i] - d);
      a.forEach(function (r, k) { 값[이름(r, k, a)] = Math.round(h[k]); });
      입히기(); 표시(i);
    }, true);
    var 끝 = function (e) {
      if (!끌기) return;
      끌기 = null; 막기(e); 표시(0);
      try { localStorage.setItem(o.key, JSON.stringify(값)); } catch (x) { }
      var 삼킴 = function (ev) { ev.stopPropagation(); ev.preventDefault(); };   // 놓을 때 따라오는 click 은 버린다
      box.addEventListener('click', 삼킴, true); setTimeout(function () { box.removeEventListener('click', 삼킴, true); }, 0);
    };
    box.addEventListener('pointerup', 끝, true); box.addEventListener('pointercancel', 끝, true);
    box.addEventListener('pointerleave', function () { if (!끌기) 표시(0); });
    box.addEventListener('dblclick', function (e) {   // 선을 두 번 누르면 원래 높이
      if (!선(e)) return;
      막기(e); 값 = {}; try { localStorage.removeItem(o.key); } catch (x) { } 입히기(); 표시(0);
    }, true);
    new MutationObserver(입히기).observe(box, { childList: true, subtree: true });
    var 창바뀜 = function () { if (!box.isConnected) return window.removeEventListener('resize', 창바뀜); 입히기(); };   // 창을 닫으면 떼어 낸다
    window.addEventListener('resize', 창바뀜);
    입히기();
  }
  window.RWRows = { attach: attach };
})();
