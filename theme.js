/* 리와인드 화면 색상(테마) - 모든 화면이 함께 쓰는 파일
   - 버튼 하나를 누를 때마다 밝게 → 검정 → 남색으로 바뀌어요.
   - 처음 방문하면 기기 설정(밝음/어두움)을 따라가요. 한 번 고르면 그 선택을 기억해요(rw_theme).
   - 밝은색 바탕은 아래 LIGHT 만 고치면 모든 화면에 적용돼요. 예전에 숲·와인을 고른 분은 검정으로 보여요. */
(function () {
  'use strict';
  var KEY = 'rw_theme';
  var ORDER = ['light', 'dark', 'navy'];
  var NAME = { light: '밝게', dark: '검정', navy: '남색' };
  var FULL = { light: '밝게', dark: '검정', navy: '남색' };

  /* 밝은색: 바탕 #F9F9F9, 구분 영역 #F0EFEA, 카드·검색창 흰색. 화면마다 쓰는 변수 이름이 달라 함께 정의해요 */
  var LIGHT = 'html:root[data-theme="light"]{--bg:#f9f9f9;--bg-raised:#ffffff;--bg-input:#f0efea;--raised:#ffffff;--input:#f0efea;--side:#f0efea}' +
    'html:root[data-theme="light"] body .direct-form-wrap,html:root[data-theme="light"] body #df-fields{background-color:#f0efea}';

  /* 검정: 계정 메뉴가 바탕과 구분되도록 아주 옅은 남색 */
  var DARK_MENU = 'html:root[data-theme="dark"] body .account-menu-pop,html:root[data-theme="dark"] body .account-dropdown{background:#171a33;border-color:#353b6e}' +
    /* 왼쪽 메뉴: 아주 옅은 남색 바탕 + 흰 글자 */
    'html:root[data-theme="dark"] body .sidebar{background:#0b0d1a;--ink:#ffffff;--ink-dim:#ffffff;--ink-faint:#d5d8e8}' +
    'html:root[data-theme="dark"] body .sidebar .side-item,html:root[data-theme="dark"] body .sidebar .account-row{color:#ffffff}' +
    /* 마우스를 올린 항목: 투명한 보라 (선택된 항목의 회색과 구분) */
    'html:root[data-theme="dark"] body .sidebar .side-item:hover,html:root[data-theme="dark"] body .sidebar .account-row:hover,html:root[data-theme="dark"] body .account-menu-pop .acc-item:not(.acc-theme):hover,html:root[data-theme="dark"] body .account-dropdown button:hover{background:rgba(150,110,255,.24) !important;color:#ffffff}';

  /* 남색: 검정 테마의 규칙을 그대로 쓰고(data-theme=dark) 색 변수만 남색으로 덮는다(data-tone=navy) */
  var NAVY = 'html:root[data-theme="dark"][data-tone="navy"]{--bg:#0b0d1a;--bg-raised:#171a33;--bg-input:#1d2144;--raised:#171a33;--input:#1d2144;--side:#0b0d1a;--line:#2f3566;--film:#0b0d1a}' +
    'html:root[data-theme="dark"][data-tone="navy"] body{background-color:#0b0d1a}' +
    'html:root[data-theme="dark"][data-tone="navy"] body .account-menu-pop,html:root[data-theme="dark"][data-tone="navy"] body .account-dropdown{background:#1f2348}';

  var CSS = LIGHT + DARK_MENU + NAVY +
    /* 버튼 하나(지금 색 + 이름). 화면마다 있던 동그란 아이콘 3개 대신 쓴다 */
    '.theme-switch{display:inline-flex;align-items:center;flex-shrink:0;padding:3px;border:1px solid var(--line);border-radius:999px;background:var(--bg-raised)}' +
    'html body .theme-switch button.theme-cycle{width:auto;height:36px;min-width:0;border-radius:999px;padding:0 12px 0 8px;display:inline-flex;align-items:center;gap:8px;background:transparent;color:var(--ink);border:0;font:inherit;font-size:.82rem;font-weight:600;cursor:pointer;white-space:nowrap}' +
    'html body .acc-theme .theme-switch button.theme-cycle{height:30px;font-size:.78rem}' +
    'html body .theme-switch button.theme-cycle:hover,html body .theme-switch button.theme-cycle:focus-visible{background:color-mix(in srgb,var(--amber) 14%,transparent)}' +
    '.theme-switch .tc-dot{flex:none;width:20px;height:20px;border-radius:50%;box-shadow:0 0 0 1.5px var(--ink-faint)}' +
    '.rw-theme-toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:10px;padding:10px 18px;border-radius:999px;background:var(--ink);color:var(--bg);font:600 .88rem/1.3 "IBM Plex Sans KR",-apple-system,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);pointer-events:none;opacity:0;transition:opacity .18s}' +
    '.rw-theme-toast.on{opacity:1}' +
    '.rw-theme-toast .tc-dot{width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 1.5px var(--bg)}' +
    '@media (max-width:760px){.rw-theme-toast{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}' +
    '@media (prefers-reduced-motion:reduce){.rw-theme-toast{transition:none}}';

  function injectCss() {
    if (document.getElementById('rw-theme-css')) return;
    var s = document.createElement('style'); s.id = 'rw-theme-css'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function stored() { try { return localStorage.getItem(KEY) || 'dark'; } catch (e) { return 'dark'; } }
  function systemIsLight() { try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches); } catch (e) { return false; } }
  /* 지금 화면에 실제로 보이는 테마 (기기 설정 따르기면 기기의 밝음/어두움) */
  function current() {
    var t = stored();
    if (t === 'forest' || t === 'wine') return 'dark';
    if (ORDER.indexOf(t) < 0) t = systemIsLight() ? 'light' : 'dark';
    return t;
  }
  function apply(t) {
    var r = document.documentElement;
    r.setAttribute('data-theme', t === 'navy' ? 'dark' : t);
    if (t === 'navy') r.setAttribute('data-tone', 'navy'); else r.removeAttribute('data-tone');
  }

  /* 가장 먼저(깜빡임 없이) 저장된 선택을 적용 */
  apply(current());   // 기기 설정 따르기('system')도 실제 밝음/어두움 값으로 적용해, 검정 테마 규칙이 똑같이 걸리게 한다
  injectCss();

  /* 남색: 화면마다 직접 적어 둔 검정 계열 바탕도 남색으로 바꿔요(다른 테마로 가면 원래대로).
     불투명하고 무채색에 가까운 어두운 색만 바꾸고, 영상(video·canvas) 바탕은 검정 그대로 둬요 */
  var changed = [];
  var BG = /(^|;\s*)((?:background(?:-color|-image)?|--(?:bg[\w-]*|raised|input|side|film|mc|mbar|mb|mbg))\s*:)([^;]+)/g;
  var COLOR = /#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\([^)]*\)|\bblack\b/gi;
  function navyOf(c) {
    var r, g, b, a = 1, m;
    if (c.charAt(0) === '#') {
      var h = c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1);
      r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
    } else if (c.toLowerCase() === 'black') { r = g = b = 0; }
    else { m = c.match(/[\d.]+/g); if (!m || m.length < 3) return c; r = +m[0]; g = +m[1]; b = +m[2]; if (m.length > 3) a = +m[3]; }
    var max = Math.max(r, g, b);
    if (a < 0.9 || max > 36 || max - Math.min(r, g, b) > 10) return c;
    return 'rgb(' + Math.round(11 + max * 0.6) + ', ' + Math.round(13 + max * 0.65) + ', ' + Math.round(26 + max * 1.1) + ')';
  }
  function paint(rules) {
    for (var i = 0; i < rules.length; i++) {
      var rule = rules[i];
      if (rule.cssRules && rule.cssRules.length) paint(rule.cssRules);
      if (!rule.style || /video|canvas/i.test(rule.selectorText || '')) continue;
      var before = rule.style.cssText;
      var after = before.replace(BG, function (all, pre, prop, val) { return pre + prop + val.replace(COLOR, navyOf); });
      if (after !== before) { changed.push([rule.style, before]); rule.style.cssText = after; }
    }
  }
  function repaint() {
    if (current() !== 'navy') { while (changed.length) { var c = changed.pop(); c[0].cssText = c[1]; } return; }
    for (var i = 0; i < document.styleSheets.length; i++) {
      try { paint(document.styleSheets[i].cssRules); } catch (e) {}   /* 다른 사이트의 글꼴 파일은 건너뜀 */
    }
  }

  function dotStyle() { return 'background:conic-gradient(#f9f9f9 0 33.33%,#000000 0 66.66%,#3346b8 0)'; }   /* 아이콘: 세 테마 색(흰색·검정·남색) 세 조각 */
  function render() {
    var t = current();
    var next = ORDER[(ORDER.indexOf(t) + 1) % ORDER.length];
    var boxes = document.querySelectorAll('.theme-switch');
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      box.setAttribute('role', 'group'); box.setAttribute('aria-label', '화면 색상');
      box.innerHTML = '<button type="button" class="theme-cycle" aria-label="화면 색상: 지금 ' + FULL[t] + '. 누르면 ' + FULL[next] + '" title="누르면 ' + FULL[next] + '"><span class="tc-dot" style="' + dotStyle(t) + '"></span><span class="tc-name">' + NAME[t] + '</span></button>';
    }
  }

  var toastEl = null, toastTimer = 0;
  function toast(t) {
    if (!toastEl) {
      toastEl = document.createElement('div'); toastEl.className = 'rw-theme-toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = '<span class="tc-dot" style="' + dotStyle(t) + '"></span><span>화면 색상: ' + FULL[t] + '</span>';
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 1400);
  }

  function cycle() {
    var t = current();
    var next = ORDER[(ORDER.indexOf(t) + 1) % ORDER.length];
    try { localStorage.setItem(KEY, next); } catch (e) {}
    apply(next); repaint(); render(); toast(next); announce(next);
  }
  function announce(t) { try { document.dispatchEvent(new CustomEvent('rw-theme', { detail: { theme: t, name: FULL[t] } })); } catch (e) {} }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.theme-switch .theme-cycle');
    if (b) { e.preventDefault(); cycle(); }
  }, true);   /* 메뉴 안에서 클릭 전달을 막아도 동작하도록 캡처 단계에서 받는다 */
  /* 다른 탭에서 바꿔도 따라가요 */
  window.addEventListener('storage', function (e) { if (e.key === KEY) { apply(stored()); repaint(); render(); announce(current()); } });
  function ready() { render(); repaint(); }
  window.addEventListener('load', repaint);
  /* 나중에 끼워 넣는 스타일도 남색으로 */
  try { new MutationObserver(function () { if (current() === 'navy') setTimeout(repaint, 50); }).observe(document.head || document.documentElement, { childList: true }); } catch (e) {}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();

  window.rwTheme = { order: ORDER, current: current, cycle: cycle, name: function (t) { return FULL[t || current()]; } };
})();
