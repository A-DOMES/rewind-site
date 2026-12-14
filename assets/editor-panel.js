/* 썸네일 편집 화면: 왼쪽 도구 패널을 끌어서 넓히거나(300~560px) 접는다(2026-12-14). 컴퓨터 화면만.
   편집 기능·서버로 보내는 값은 건드리지 않는다. 고른 폭·접힘은 이 브라우저에만 기억한다. */
(function () {
  var 앱 = document.getElementById('editor'); if (!앱) return;
  var KEY = 'rw_editor_panel', 최소 = 300, 최대 = 560, 기본 = 330;
  var 값 = { w: 기본, off: false };
  try { var v = JSON.parse(localStorage.getItem(KEY) || '{}'); if (v.w >= 최소 && v.w <= 최대) 값.w = Math.round(v.w); 값.off = !!v.off; } catch (e) {}
  var 손잡이 = document.createElement('div'); 손잡이.className = 'pw-handle'; 손잡이.tabIndex = 0;
  손잡이.setAttribute('role', 'separator'); 손잡이.setAttribute('aria-orientation', 'vertical'); 손잡이.setAttribute('aria-label', '도구 패널 폭');
  손잡이.setAttribute('aria-valuemin', String(최소)); 손잡이.setAttribute('aria-valuemax', String(최대)); 손잡이.title = '끌어서 넓히기 · 두 번 누르면 원래 폭';
  var 토글 = document.createElement('button'); 토글.type = 'button'; 토글.className = 'pw-toggle';
  토글.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  앱.appendChild(손잡이); 앱.appendChild(토글);
  var 예약 = 0;
  function 알림() { if (예약) return; 예약 = requestAnimationFrame(function () { 예약 = 0; window.dispatchEvent(new Event('resize')); }); }   // 가운데 그림이 새 폭에 맞게 다시 맞춰진다
  function 적용(저장) {
    앱.style.setProperty('--pw', (값.off ? 0 : 값.w) + 'px');
    앱.classList.toggle('pw-off', 값.off);
    토글.setAttribute('aria-expanded', String(!값.off)); 토글.setAttribute('aria-label', 값.off ? '도구 패널 펼치기' : '도구 패널 접기'); 토글.title = 값.off ? '펼치기' : '접기';
    손잡이.setAttribute('aria-valuenow', String(값.w));
    if (저장) { try { localStorage.setItem(KEY, JSON.stringify(값)); } catch (e) {} }
    알림();
  }
  토글.addEventListener('click', function () { 값.off = !값.off; 적용(true); });
  손잡이.addEventListener('pointerdown', function (e) {
    var 시작x = e.clientX, 시작w = 값.w; 손잡이.setPointerCapture(e.pointerId); 손잡이.classList.add('drag'); e.preventDefault();
    function 움직임(ev) { 값.w = Math.max(최소, Math.min(최대, Math.round(시작w + ev.clientX - 시작x))); 적용(false); }
    function 끝(ev) { 손잡이.classList.remove('drag'); 손잡이.removeEventListener('pointermove', 움직임); 손잡이.removeEventListener('pointerup', 끝); 손잡이.removeEventListener('pointercancel', 끝); 적용(true); }
    손잡이.addEventListener('pointermove', 움직임); 손잡이.addEventListener('pointerup', 끝); 손잡이.addEventListener('pointercancel', 끝);
  });
  손잡이.addEventListener('dblclick', function () { 값.w = 기본; 적용(true); });
  손잡이.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault();
    값.w = Math.max(최소, Math.min(최대, 값.w + (e.key === 'ArrowRight' ? 20 : -20))); 적용(true);
  });
  적용(false);
})();
