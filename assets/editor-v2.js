/* 썸네일 편집 화면 개편(2026-12-06): 왼쪽 도구를 3묶음(글자·배경·스티커)으로 보여 주고, 묶음 안의 화면은 윗줄 하위 메뉴로 옮긴다.
   편집 기능·서버로 보내는 값은 건드리지 않는다: 원래 메뉴 버튼(.tab[data-tab])을 눌러 주는 것뿐이고, 어떤 창이 열려 있는지만 읽는다. */
(function () {
  var 묶음 = { text: ['text', 'style'], bg: ['bg', 'video', 'photo', 'tpl', 'color'], shape: ['shape'] };
  var 이름 = { text: '문구', style: '꾸미기', bg: '내 장면', video: '영상 장면', photo: '내 사진', tpl: '템플릿', color: '보정' };
  var 소속 = { text: 'text', style: 'text', bg: 'bg', video: 'bg', photo: 'bg', tpl: 'bg', color: 'bg', shape: 'shape' };   // 영상·사진 창은 "배경" 안
  var 패널 = document.querySelector('aside.panel'); if (!패널) return;
  var 줄 = document.createElement('div'); 줄.className = 'subtabs'; 줄.id = 'subtabs'; 줄.setAttribute('role', 'tablist'); 줄.hidden = true;
  패널.insertBefore(줄, 패널.firstChild);
  var 지금 = '';
  function 열린창() { var p = 패널.querySelector('.pane:not([hidden])'); return p ? p.getAttribute('data-pane') : ''; }
  function 갱신() {
    var 창 = 열린창(); if (!창) return;
    var 묶 = 소속[창] || ''; var 열쇠 = 묶 + '|' + 창; if (열쇠 === 지금) return; 지금 = 열쇠;
    document.querySelectorAll('nav.rail .tab[data-tab]').forEach(function (t) { var 켜짐 = t.getAttribute('data-tab') === 묶; t.classList.toggle('grp-on', 켜짐); t.setAttribute('aria-selected', String(켜짐)); });   // 화면 읽기 프로그램도 지금 묶음을 알게
    var 목록 = 묶음[묶] || [];
    if (목록.length < 2) { 줄.hidden = true; 줄.innerHTML = ''; return; }
    var 표시창 = 창;
    var 같은묶음 = 줄.getAttribute('data-grp') === 묶 && 줄.children.length === 목록.length;
    if (같은묶음) { 줄.hidden = false; [].forEach.call(줄.children, function (b, i) { b.setAttribute('aria-selected', String(목록[i] === 표시창)); }); return; }   // 같은 묶음 안에서는 버튼을 다시 만들지 않는다(키보드 포커스 유지)
    줄.setAttribute('data-grp', 묶); 줄.innerHTML = ''; 줄.hidden = false;
    목록.forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sub-tab'; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(k === 표시창)); b.textContent = 이름[k];
      if (k === 'photo') b.insertAdjacentHTML('beforeend', '<svg class="i src-lock" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>');
      b.addEventListener('click', function () { var t = document.querySelector((k === 'video' || k === 'photo') ? '.src[data-src="' + k + '"]' : 'nav.rail .tab[data-tab="' + k + '"]'); if (t) t.click(); });
      줄.appendChild(b);
    });
  }
  function 잠금맞춤() { var 원 = document.querySelector('.srcbar .src[data-src="photo"] .src-lock'), 내 = 줄.querySelector('.src-lock'); if (원 && 내) 내.style.display = 원.style.display === 'none' ? 'none' : ''; }
  new MutationObserver(function () { 갱신(); 잠금맞춤(); }).observe(패널, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  갱신(); 잠금맞춤();
})();
