/* 영상 꾸미기(RWCompose): 템플릿 고르기 → 글자·크기·줄 조절 → 결과를 콜백으로 돌려준다.
 * 값은 서버 영상구성과 같은 이름(템플릿·자막모양·글꼴·자막크기·줄수·줄길이·핵심색). 건드린 값만 돌려준다(안 건드린 것은 서버 기본·템플릿 기본).
 * 좌표·가이드는 서버와 같은 shared/layout.js(RWLayout), 템플릿은 shared/templates-shorts.json 사본을 쓴다. 고객 글자는 항상 textContent 로만 넣는다.
 */
(function () {
  'use strict';
  var VER = '?v=20261030';
  var 기본 = { 자막모양: '굵은흰', 글꼴: 'Noto Sans CJK KR', 자막크기: 77, 줄수: 1, 줄길이: 0.76, 핵심색: '없음' };
  // 글자 모양: 서버 styles.js 모양들과 같은 이름(site_sync_test 가 맞는지 본다). 세 번째 값은 미리보기용 겉모습
  var 모양들 = [['굵은흰', '굵은 흰색', { c: '#fff', s: '1.2px #000', w: 800 }], ['굵은노랑', '굵은 노랑', { c: '#ffe600', s: '1.2px #000', w: 800 }], ['차분흰', '차분한 흰색', { c: '#fff', s: '0.5px #000', w: 500 }], ['뉴스박스', '뉴스 박스', { c: '#fff', s: '0', w: 800, bg: 'rgba(0,0,0,.75)' }],
    ['굵은하늘', '굵은 하늘색', { c: '#4dc3ff', s: '1.2px #000', w: 800 }], ['굵은분홍', '굵은 분홍', { c: '#ff4d8d', s: '1.2px #000', w: 800 }], ['부드러운그림자', '부드러운 그림자', { c: '#fff', s: '0', w: 800, sh: '0 .06em .16em rgba(0,0,0,.9)' }], ['흰박스', '흰 박스', { c: '#141414', s: '0', w: 800, bg: '#fff' }], ['노랑박스', '노랑 박스', { c: '#141414', s: '0', w: 800, bg: '#ffe600' }]];
  function 모양겉(id) { var m = 모양들.find(function (x) { return x[0] === id; }); return (m || 모양들[0])[2]; }
  var 두꺼운글꼴 = ['Black Han Sans', 'Do Hyeon', 'Jua'];   // 이미 굵은 글꼴: 굵게를 켜지 않는다(서버 굵게끔과 같음)
  function 글꼴불러오기() {   // 미리보기용 웹폰트(영상은 서버 글꼴을 쓴다). 한 번만
    if (document.getElementById('cz-fonts')) return;
    var l = document.createElement('link'); l.id = 'cz-fonts'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Do+Hyeon&family=Jua&family=Gowun+Batang:wght@400;700&family=Nanum+Brush+Script&family=Nanum+Pen+Script&family=Noto+Sans+KR:wght@500;800&family=Noto+Serif+KR:wght@400;700&display=swap'; document.head.appendChild(l);
  }
  var 글꼴들 = [['Noto Sans CJK KR', '고딕', "'Noto Sans KR','Noto Sans CJK KR',sans-serif"], ['Noto Serif KR', '명조', "'Noto Serif KR','Noto Serif CJK KR',serif"], ['Black Han Sans', '굵은 제목', "'Black Han Sans','Noto Sans KR',sans-serif"], ['Do Hyeon', '도현체', "'Do Hyeon','Noto Sans KR',sans-serif"], ['Jua', '주아체', "'Jua','Noto Sans KR',sans-serif"], ['Gowun Batang', '고운바탕', "'Gowun Batang','Noto Serif KR',serif"], ['Nanum Brush Script', '붓글씨', "'Nanum Brush Script','Noto Serif KR',cursive"], ['Nanum Pen', '손글씨', "'Nanum Pen Script','Nanum Pen','Noto Sans KR',cursive"]];
  var 핵심들 = [['없음', '없음', ''], ['분홍', '분홍', '#ff4d8d'], ['노랑', '노랑', '#ffe14d'], ['초록', '초록', '#2ee6a6'], ['하늘', '하늘', '#4dc3ff'], ['주황', '주황', '#ff9a3d'], ['보라', '보라', '#b58cff'], ['빨강', '빨강', '#ff4d4d'], ['연두', '연두', '#9be83d'], ['민트', '민트', '#4dffe0'], ['흰색', '흰색', '#ffffff']];   // 앞의 세 가지가 기본. 서버 핵심색표와 같은 이름·색(site_sync_test)
  var 읽는효과들 = [['끔', '끔'], ['색', '색칠'], ['색+커짐', '색칠 + 커짐'], ['색+튀어오름', '색칠 + 튀어오름']];   // 서버 render.js 효과목록과 같은 이름
  var 헥스 = /^#[0-9a-f]{6}$/i;
  // ---------- 색 휠 (리졸브식) ----------
  // 둘레 각도 = 색상, 중심에서의 거리 = 채도, 아래 막대 = 밝기. 안에서는 HSV 를 들고 있다가 바깥 색이 달라졌을 때만 다시 맞춘다(손잡이가 튀지 않게).
  // 서버가 받는 값은 #RRGGBB(대문자) 뿐이라 쓰기에는 항상 그 모양만 내보낸다. 잘못 적은 글은 쓰지 않고 칸만 빨갛게 한다.
  function hsv로hex(h, s, v) {
    var c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return '#' + [r, g, b].map(function (q) { var n = Math.round((q + m) * 255); return (n < 16 ? '0' : '') + n.toString(16); }).join('').toUpperCase();
  }
  function hex로hsv(hex, 앞) {   // 앞 = 이전 {h,s,v}: 무채색이면 색상을 그대로 둔다
    var n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, h = 앞 ? 앞.h : 0;
    if (d > 0.0001) h = mx === r ? 60 * (((g - b) / d + 6) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
    return { h: h, s: mx === 0 ? 0 : d / mx, v: mx };
  }
  function 정리hex(t) {   // '#abc'·'abc'·'AABBCC' → '#AABBCC', 아니면 ''
    t = String(t || '').trim().replace(/^#/, ''); if (/^[0-9a-f]{3}$/i.test(t)) t = t.replace(/(.)/g, '$1$1'); return /^[0-9a-f]{6}$/i.test(t) ? '#' + t.toUpperCase() : '';
  }
  function 색휠(옵션) {   // 옵션: { 이름, 쓰기(hex), 기본으로() } → { box, 맞추기(hex) }
    var 상태 = { h: 0, s: 0, v: 1 }, 지금hex = '#FFFFFF', 박 = el('div', 'cz-cw'), 링 = el('div', 'cz-cw-ring'), 그늘 = el('i', 'cz-cw-shade'), 점 = el('i', 'cz-cw-dot');
    링.tabIndex = 0; 링.setAttribute('role', 'application'); 링.setAttribute('aria-label', 옵션.이름 + ' 색상과 채도 (화살표로 움직여요)'); 링.appendChild(그늘); 링.appendChild(점);
    var 줄 = el('div', 'cz-cw-side'), 막 = el('input', 'cz-cw-v'); 막.type = 'range'; 막.min = 0; 막.max = 100; 막.setAttribute('aria-label', 옵션.이름 + ' 밝기');
    var 입줄 = el('label', 'cz-cw-hexrow'); 입줄.appendChild(el('span', '', 'HEX')); var 입 = el('input', 'cz-cw-hex'); 입.type = 'text'; 입.maxLength = 7; 입.spellcheck = false; 입.setAttribute('aria-label', 옵션.이름 + ' 코드 (#RRGGBB)'); 입줄.appendChild(입);
    var 기 = el('button', 'cz-btn cz-cw-rst', '기본으로'); 기.type = 'button'; 줄.appendChild(막); 줄.appendChild(입줄); 줄.appendChild(기); 박.appendChild(링); 박.appendChild(줄);
    var 수칸들 = [];   // 색 페이지용: 색상·채도·밝기 숫자칸(글자를 끌면 값이 바뀌고, 두 번 누르면 기본값) + 되돌리기 ↺
    if (옵션.페이지형) {
      박.classList.add('cz-cw-pg'); 기.textContent = '↺'; 기.title = '이 색을 기본으로'; 기.setAttribute('aria-label', 옵션.이름 + ' 기본으로'); 기.className = 'cz-cw-undo'; 박.insertBefore(기, 링);
      var 기본조각 = function () { var h = typeof 옵션.기본hex === 'function' ? 옵션.기본hex() : 옵션.기본hex; return hex로hsv(정리hex(h) || '#808080', null); };
      var 수줄 = el('div', 'cz-cw-nums');
      [['h', '색상', 359, 1], ['s', '채도', 100, 100], ['v', '밝기', 100, 100]].forEach(function (k) {
        var 칸 = el('label', 'cz-cw-n'), 글 = el('span', '', k[1]), 숫 = el('input'); 숫.type = 'text'; 숫.inputMode = 'numeric'; 숫.maxLength = 3; 숫.setAttribute('aria-label', 옵션.이름 + ' ' + k[1] + ' (' + (k[2]) + ' 까지, 글자를 끌거나 두 번 눌러 되돌려요)'); 칸.appendChild(글); 칸.appendChild(숫);
        var 읽기 = function () { return Math.round(상태[k[0]] * k[3]); }, 쓰기 = function (n) { n = Math.max(0, Math.min(k[2], n)); 상태[k[0]] = n / k[3]; 내보내기(); };
        var 시작 = null; 글.addEventListener('pointerdown', function (e) { 시작 = { x: e.clientX, n: 읽기() }; try { 글.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
        글.addEventListener('pointermove', function (e) { if (시작) 쓰기(Math.round(시작.n + (e.clientX - 시작.x) * (k[2] / 150))); }); 글.addEventListener('pointerup', function () { 시작 = null; }); 글.addEventListener('pointercancel', function () { 시작 = null; });
        글.addEventListener('click', function (e) { e.preventDefault(); });   // 끈 뒤 숫자칸으로 포커스가 가서 폰 키보드가 뜨지 않게
        글.addEventListener('dblclick', function () { var 기본 = 기본조각(); 쓰기(Math.round(기본[k[0]] * k[3])); });
        var 고침;
        숫.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); 숫.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); 고침 = false; 숫.value = String(읽기()); 숫.blur(); } });
        고침 = false; 숫.addEventListener('input', function () { 고침 = true; });
        숫.addEventListener('blur', function () { var n = parseInt(숫.value, 10); if (고침 && !isNaN(n) && n !== 읽기()) 쓰기(n); 고침 = false; 숫.value = String(읽기()); });
        수줄.appendChild(칸); 수칸들.push(function () { if (!(document.activeElement === 숫 && 고침)) 숫.value = String(읽기()); });
      });
      var 막줄 = el('div', 'cz-cw-barrow'), 막되 = el('button', 'cz-cw-undo', '↺'); 막되.type = 'button'; 막되.title = '밝기 기본으로'; 막되.setAttribute('aria-label', 옵션.이름 + ' 밝기 기본으로'); 막되.addEventListener('click', function () { 상태.v = 기본조각().v; 내보내기(); }); 막줄.appendChild(막); 막줄.appendChild(막되);
      줄.insertBefore(막줄, 줄.firstChild); 박.insertBefore(수줄, 줄);   // 기본으로 버튼은 휠 위 ↺, 막대 줄에는 밝기 ↺
    }
    function 그리기() {
      var rad = 링.clientWidth / 2 || 56, a = 상태.h * Math.PI / 180; 점.style.left = (50 + 50 * 상태.s * Math.sin(a)) + '%'; 점.style.top = (50 - 50 * 상태.s * Math.cos(a)) + '%';
      그늘.style.background = 'rgba(0,0,0,' + (1 - 상태.v) + ')'; 막.value = String(Math.round(상태.v * 100)); 막.style.setProperty('--cw', hsv로hex(상태.h, 상태.s, 1));
      점.style.background = 지금hex; if (document.activeElement !== 입) { 입.value = 지금hex; 입.classList.remove('cz-bad'); }
      수칸들.forEach(function (f) { f(); });
    }
    function 내보내기() { 지금hex = hsv로hex(상태.h, 상태.s, 상태.v); 그리기(); 옵션.쓰기(지금hex); }
    function 끌기점(e) { var r = 링.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), 반 = r.width / 2; 상태.s = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 반); if (상태.s > 0.02) 상태.h = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360; 내보내기(); }
    var 누름 = false; 링.addEventListener('pointerdown', function (e) { 누름 = true; try { 링.setPointerCapture(e.pointerId); } catch (x) {} 링.focus(); 끌기점(e); e.preventDefault(); });
    링.addEventListener('pointermove', function (e) { if (누름) 끌기점(e); }); 링.addEventListener('pointerup', function () { 누름 = false; }); 링.addEventListener('pointercancel', function () { 누름 = false; });
    링.addEventListener('keydown', function (e) {
      var 배 = e.shiftKey ? 5 : 1, 바뀜 = true;
      if (e.key === 'ArrowLeft') 상태.h = (상태.h - 3 * 배 + 360) % 360; else if (e.key === 'ArrowRight') 상태.h = (상태.h + 3 * 배) % 360; else if (e.key === 'ArrowUp') 상태.s = Math.min(1, 상태.s + 0.03 * 배); else if (e.key === 'ArrowDown') 상태.s = Math.max(0, 상태.s - 0.03 * 배); else 바뀜 = false;
      if (바뀜) { e.preventDefault(); e.stopPropagation(); 내보내기(); }
    });
    막.addEventListener('input', function () { 상태.v = Number(막.value) / 100; 내보내기(); });
    function 입력반영(h) { 입.classList.remove('cz-bad'); 상태 = hex로hsv(h, 상태); 지금hex = h; 그리기(); 옵션.쓰기(h); }
    입.addEventListener('input', function () {   // 6자리가 다 찼을 때만 반영한다(치는 중간값이 미리보기에서 번쩍이지 않게). 3자리 줄임(#fa0)은 Enter·칸을 벗어날 때 반영
      var 원 = 입.value.trim().replace(/^#/, ''), h = 원.length === 6 ? 정리hex(원) : ''; if (h) { 입력반영(h); return; }
      입.classList.toggle('cz-bad', !/^[0-9a-f]{0,6}$/i.test(원) || 원.length > 6);
    });
    입.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var h = 정리hex(입.value); if (h) { e.preventDefault(); 입력반영(h); } else 입.classList.add('cz-bad'); } });
    입.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); 입.value = 지금hex; 입.classList.remove('cz-bad'); 입.blur(); } });
    입.addEventListener('blur', function () { var h = 정리hex(입.value); if (h && h !== 지금hex) 입력반영(h); 입.value = 지금hex; 입.classList.remove('cz-bad'); });
    기.addEventListener('click', function () { 옵션.기본으로(); });
    function 맞추기(hex) { var h = 정리hex(hex); if (!h) return; if (h !== 지금hex) { 상태 = hex로hsv(h, 상태); 지금hex = h; } 그리기(); }
    그리기(); return { box: 박, 맞추기: 맞추기 };
  }
  function 이름색(x) {   // 핵심색·읽는색은 '분홍' 같은 이름일 수도 있다 → 보여줄 #색(없으면 '')
    if (헥스.test(x || '')) return x; var h = 핵심들.filter(function (q) { return q[0] === x; })[0]; return h && h[2] ? h[2] : '';
  }
  function 밝기(h) { var n = parseInt(h.slice(1), 16), f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(n >> 16 & 255) + 0.7152 * f(n >> 8 & 255) + 0.0722 * f(n & 255); }
  var 위치들 = [['위', '위'], ['가운데', '가운데'], ['아래', '아래']];
  var 화면설명 = { '자동': '알아서 정해 줘요', '제목고정형': '위에 제목 띠', '전체화면형': '장면 가득', '자막바형': '아래 띠 자막', '가운데영상형': '가운데 영상' };
  // 화면 구성 그림(아주 작은 세로 화면). 고정된 도형만 쓴다(고객 글자 없음). 색은 compose.css 의 .cz-lay 클래스가 정한다
  var 화면그림 = {
    '제목고정형': '<rect class="bd" x="0" y="0" width="54" height="19"/><rect class="ac" x="12" y="5" width="30" height="3.2" rx="1.6"/><rect class="ac" x="17" y="11" width="20" height="3.2" rx="1.6"/><rect class="ph" x="0" y="19" width="54" height="77"/><circle class="sn" cx="38" cy="38" r="6"/><path class="hl" d="M0 76 L16 56 L28 68 L38 58 L54 78 L54 96 L0 96Z"/><rect class="tx" x="10" y="56" width="34" height="3.4" rx="1.7"/><rect class="tx" x="15" y="63" width="24" height="3.4" rx="1.7"/>',
    '전체화면형': '<rect class="ph" x="0" y="0" width="54" height="96"/><circle class="sn" cx="38" cy="22" r="7"/><path class="hl" d="M0 70 L16 46 L28 60 L38 48 L54 72 L54 96 L0 96Z"/><rect class="tx" x="10" y="66" width="34" height="3.4" rx="1.7"/><rect class="tx" x="15" y="73" width="24" height="3.4" rx="1.7"/>',
    '자막바형': '<rect class="ph" x="0" y="0" width="54" height="96"/><circle class="sn" cx="38" cy="22" r="7"/><path class="hl" d="M0 70 L16 46 L28 60 L38 48 L54 72 L54 96 L0 96Z"/><rect class="bar" x="0" y="60" width="54" height="22"/><rect class="dk" x="9" y="65" width="36" height="3.4" rx="1.7"/><rect class="dk" x="15" y="72" width="24" height="3.4" rx="1.7"/>',
    '가운데영상형': '<rect class="ph blk" x="0" y="0" width="54" height="96"/><rect class="bd" x="0" y="0" width="54" height="19"/><rect class="ac" x="12" y="5" width="30" height="3.2" rx="1.6"/><rect class="ac" x="17" y="11" width="20" height="3.2" rx="1.6"/><rect class="mid" x="0" y="23" width="54" height="34"/><circle class="sn" cx="38" cy="33" r="5"/><path class="hl" d="M0 57 L14 44 L24 52 L34 45 L54 57Z"/><rect class="tx" x="10" y="46" width="34" height="3.2" rx="1.6"/><rect class="tx" x="15" y="52" width="24" height="3.2" rx="1.6"/>' };
  var 샘플기본 = '보기보다 훨씬 많이 들어가요. 하루 종일 들고 다녀도 어깨가 편해요';
  var 템플릿목록 = null, 불러옴 = null;
  // 제목 줄 나누기·폭 추정: 서버 render.js 의 문구줄(10자 이하 한 줄, 아니면 가운데 공백/반반)·글줄폭과 같은 규칙의 근사
  function 제목줄(문구) {
    if (String(문구 || '').indexOf('|') >= 0) { var 직접 = String(문구).replace(/\*/g, '').split('|').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean).slice(0, 2); if (직접.length) return 직접; }   // 직접 줄바꿈 '|' (서버 render.js 문구줄과 같은 규칙)
    var ch = Array.from(String(문구 || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim()).slice(0, 18); if (ch.length <= 10) return [ch.join('')];
    var 최적 = -1, 차 = 1e9; ch.forEach(function (c, i) { if (c === ' ') { var a = i, b = ch.length - i - 1; if (a >= 1 && b >= 1 && a <= 10 && b <= 10 && Math.abs(a - b) < 차) { 차 = Math.abs(a - b); 최적 = i; } } });
    if (최적 > 0) return [ch.slice(0, 최적).join(''), ch.slice(최적 + 1).join('')];
    var m = Math.ceil(ch.length / 2); return [ch.slice(0, m).join('').trim(), ch.slice(m).join('').trim()];
  }
  function 제목글자폭(c) { return /[가-힣ㄱ-ㅎㅏ-ㅣ\u3000-\u9fff]/.test(c) ? 0.66 : /[A-Z]/.test(c) ? 0.46 : /[a-z]/.test(c) ? 0.38 : c === ' ' ? 0.3 : 0.5; }
  function 제목폭(줄) { return Array.from(줄).reduce(function (a, c) { return a + 제목글자폭(c); }, 0) * 1.06; }
  // ── 제목 구간 꾸미기·줄 정렬(2026-12-06): 서버 title_range.js 와 같은 규칙. 구간 = 제목 글 안에서 `글` 이 `번`번째(겹치지 않게 왼쪽부터)로 나오는 자리 ──
  var 제목글꼴폭 = { 'Noto Sans CJK KR': 1, 'Noto Serif KR': 1.05, 'Black Han Sans': 0.91, 'Do Hyeon': 0.84, 'Jua': 0.91, 'Gowun Batang': 1, 'Nanum Brush Script': 0.7, 'Nanum Pen': 0.7 };   // 서버 styles.js 글꼴 폭배율과 같은 값
  var 밑줄굵기 = { 1: 0.05, 2: 0.075, 3: 0.1 };   // 밑줄 굵기 단계(글자 크기 대비) — 서버 밑줄 아래층에서 눈에 보이는 굵기와 비슷하게
  var 구간효과키 = ['밑줄', '밑줄색', '두께', '크기', '글꼴', '글자색'];
  var 이모지식 = /[\p{Extended_Pictographic}\ufe0f\u200d]/gu;   // 서버 문구배치도 이모지는 지운다
  function 제목정리문(문구) { return String(문구 || '').replace(/\*/g, '').replace(이모지식, '').replace(/\s+/g, ' ').trim(); }
  function 글자찾기(ch, g, from) { for (var i = from; i + g.length <= ch.length; i++) { var ok = true; for (var j = 0; j < g.length; j++) if (ch[i + j] !== g[j]) { ok = false; break; } if (ok) return i; } return -1; }
  function 구간찾기(ch, 글, 번) { var g = Array.from(글), from = 0, p = -1; for (var k = 0; k <= 번; k++) { p = 글자찾기(ch, g, from); if (p < 0) return -1; from = p + g.length; } return p; }
  function 제목확장(문구, 줄들, v) {   // 구간·정렬이 없으면 null(예전 그대로). 있으면 줄마다 글자별 꾸밈·줄 높이·폭
    var 구간 = v.제목구간 || [], 정렬 = v.제목정렬 || null; if (!구간.length && !정렬) return null;
    var ch = Array.from(제목정리문(문구)), 속성 = ch.map(function () { return null; }), 기준비 = 제목글꼴폭[v.글꼴] || 1, pos = 0;
    구간.forEach(function (g) { var p = 구간찾기(ch, g.글, g.번 || 0); if (p < 0) return; var n = Array.from(g.글).length; for (var i = p; i < p + n; i++) { var a = 속성[i] || (속성[i] = {}); 구간효과키.forEach(function (k) { if (g[k] !== undefined) a[k] = g[k]; }); } });
    var 줄글자 = 줄들.map(function (l) { var lc = Array.from(l), 자리 = 글자찾기(ch, lc, pos); if (자리 < 0) return lc.map(function (c) { return { c: c, a: null }; }); pos = 자리 + lc.length; return lc.map(function (c, j) { return { c: c, a: 속성[자리 + j] }; }); });
    var 곱 = function (a) { return (a && a.크기 ? a.크기 : 1) * (a && a.글꼴 ? (제목글꼴폭[a.글꼴] || 1) / 기준비 : 1); };
    var 폭 = function (l) { return l.reduce(function (s, x) { return s + 제목글자폭(x.c) * 곱(x.a); }, 0) * 1.06 + (v.제목자간 || 0) * l.length * 1.06; };
    var 줄높 = 줄글자.map(function (l) { return Math.max.apply(null, l.map(function (x) { return (x.a && x.a.크기) || 1; }).concat([0.5])); });
    return { 줄글자: 줄글자, 줄높: 줄높, 정렬: 정렬, 최대: Math.max.apply(null, 줄글자.map(폭).concat([1])), 줄높합: 줄높.reduce(function (s, x) { return s + x; }, 0) };
  }
  function 제목글자그리기(ttx, 확, 상자, W) {   // 구간·정렬이 있으면 줄마다 따로 그린다(없으면 호출 앞에서 넣은 글 그대로)
    if (!확) { ttx.style.width = ''; return; }
    ttx.textContent = ''; ttx.style.width = (확.최대 * 상자.크기 * 0.9 / W * 100) + 'cqw';   // 0.9 = 서버 줄폭실제비(줄 폭 추정이 실제보다 조금 커서)
    확.줄글자.forEach(function (l, i) {
      var 줄 = el('div'); 줄.style.cssText = 'white-space:pre;text-align:' + ({ '왼쪽': 'left', '오른쪽': 'right' }[(확.정렬 || [])[i]] || 'center') + ';line-height:' + (확.줄높[i] * 상자.크기 / W * 100) + 'cqw';
      var 런 = []; l.forEach(function (x) { var 키 = JSON.stringify(x.a || null), 끝 = 런[런.length - 1]; if (끝 && 끝.키 === 키) 끝.글 += x.c; else 런.push({ 키: 키, a: x.a, 글: x.c }); });
      런.forEach(function (r) {
        var sp = el('span', '', r.글), a = r.a;
        if (a) {
          if (a.크기) sp.style.fontSize = (a.크기 * 100) + '%';
          if (a.글자색) sp.style.color = a.글자색;   // [12-07] 고른 글자의 색
          if (a.글꼴) sp.style.fontFamily = (글꼴들.find(function (g) { return g[0] === a.글꼴; }) || 글꼴들[0])[2];
          if (a.밑줄) { sp.style.textDecoration = 'underline'; if (a.밑줄색) sp.style.textDecorationColor = a.밑줄색; sp.style.textDecorationThickness = (밑줄굵기[a.두께 || 1] * 상자.크기 * (a.크기 || 1) / W * 100) + 'cqw'; sp.style.textUnderlineOffset = '0.08em'; }
        }
        줄.appendChild(sp);
      });
      ttx.appendChild(줄);
    });
  }

  function 템플릿불러오기() {
    if (불러옴) return 불러옴;
    var 읽기 = function (f) { return fetch('./assets/shared/' + f + VER).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }); };
    불러옴 = Promise.all([읽기('templates-shorts.json'), 읽기('templates-long.json')]).then(function (t) { return (템플릿목록 = [].concat(Array.isArray(t[0]) ? t[0] : [], Array.isArray(t[1]) ? t[1] : [])); });
    return 불러옴;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var 수 = function (x, a, b, d) { x = Number(x); return Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d; };

  // 고른 값 + 템플릿 기본 + 기본값 → 실제로 보이는 값
  var 현재가로 = false, 현재한마디배율 = 1;   // 가로 영상은 줄 길이 기본이 화면 폭의 88%(서버와 같음)
  function 합치기(선택, 종류) {
    var t = (템플릿목록 || []).find(function (x) { return x.id === 선택.템플릿 && (!종류 || x.종류.indexOf(종류) >= 0); });
    var 값 = Object.assign({}, 기본, 현재가로 ? { 줄길이: 0.88 } : (종류 === '야담' || 종류 === '수면' ? {} : { 자막크기: 103 }), t ? t.기본 : {});   // 세로(쇼츠) 기본 글자 103 = 서버 render.js 자막크기값 기본(0.0778)과 같음
    if (현재한마디배율 > 1) 값.자막크기 = Math.min(200, Math.round(값.자막크기 * 현재한마디배율));   // [한마디] 기본 글자 크기 × 배율(서버 render.js 와 같은 규칙: 고객이 직접 고르지 않았을 때만)
    ['자막모양', '글꼴', '자막크기', '줄수', '줄길이', '핵심색', '자막색', '자막거리', '자막가로', '자막끄기', '제목높이', '제목크기', '제목위', '제목세로', '제목가로', '제목띠색', '제목글자색', '제목자간', '제목밑줄', '제목구간', '제목정렬', '가운데색', '가운데아래', '읽는효과', '읽는색'].forEach(function (k) { if (선택[k] !== undefined) 값[k] = 선택[k]; });
    if (t && t.허용스타일 && t.허용스타일.indexOf(값.자막모양) < 0) 값.자막모양 = t.기본.자막모양;
    return { 값: 값, 템플릿: t || null };
  }

  function 요약(선택, 보조) {
    선택 = 선택 || {}; 보조 = 보조 || {};
    var 조각 = [];
    if (선택.화면비 === '세로') 조각.push('세로 9:16');
    if (보조.화면구성 && 보조.화면구성 !== '자동') 조각.push(보조.화면구성.replace('형', ''));
    if (보조.자막위치 && 보조.자막위치 !== '하단' && 보조.자막위치 !== '자동') 조각.push('자막 ' + 보조.자막위치);
    var t = (템플릿목록 || []).find(function (x) { return x.id === 선택.템플릿; });
    if (선택.템플릿) 조각.push(t ? t.이름 : '템플릿');
    if (선택.자막모양) 조각.push((모양들.find(function (x) { return x[0] === 선택.자막모양; }) || [0, 선택.자막모양])[1]);
    if (선택.자막크기) 조각.push('크기 ' + 선택.자막크기);
    if (선택.읽는효과 && 선택.읽는효과 !== '끔') 조각.push('읽는 글자 ' + 선택.읽는효과);
    if (선택.제목높이 !== undefined || 선택.제목크기 !== undefined || 선택.제목위 !== undefined || 선택.제목세로 !== undefined || 선택.제목가로 !== undefined || 선택.제목띠색 !== undefined || 선택.가운데색 !== undefined || 선택.가운데아래 !== undefined || 선택.제목글자색 !== undefined || 선택.제목자간 !== undefined || 선택.제목밑줄 !== undefined || 선택.제목구간 !== undefined || 선택.제목정렬 !== undefined) 조각.push('제목 모양 바꿈');
    if (선택.줄수) 조각.push(선택.줄수 + '줄');
    if (선택.자막위치 && 선택.자막위치 !== '아래') 조각.push('자막 ' + 선택.자막위치);
    if (선택.자막끄기) 조각.push('자막 끄기');
    else if (선택.자막거리 !== undefined || 선택.자막가로 !== undefined) 조각.push('자막 자리 바꿈');
    if (선택.블록 && 선택.블록.length) 조각.push('문구 ' + 선택.블록.length + '개');
    if (선택.그림 && 선택.그림.length) 조각.push('그림 ' + 선택.그림.length + '개');
    if (선택.겹침 && 선택.겹침.length) 조각.push('겹침 ' + 선택.겹침.length + '개');
    if (선택.장면별 && Object.keys(선택.장면별).length) 조각.push('장면 설정 ' + Object.keys(선택.장면별).length + '개');
    return 조각.length ? 조각.join(' · ') : '기본 모양 (바꾸지 않았어요)';
  }

  function open(opt) {
    opt = opt || {};
    var 종류 = opt.종류 || '쇼츠', 가로 = opt.화면 === '가로'; 현재가로 = 가로; 현재한마디배율 = Number(opt.한마디배율) > 1 ? Math.min(2, Number(opt.한마디배율)) : 1;
    var 화면목록 = (Array.isArray(opt.화면목록) ? opt.화면목록 : []).filter(function (x) { return x.값 !== '자동'; }); if (!화면목록.length) 화면목록 = [{ 값: '전체화면형' }];   // '자동'은 고르는 칸에서 뺐다
    function 기본화면() { var 후보 = 종류 === '상품쇼츠' ? ['가운데영상형', '제목고정형'] : ['제목고정형']; for (var i = 0; i < 후보.length; i++) if (화면목록.some(function (x) { return x.값 === 후보[i] && !x.꺼짐; })) return 후보[i]; return (화면목록.filter(function (x) { return !x.꺼짐; })[0] || 화면목록[0]).값; }
    var 화면 = 화면목록.some(function (x) { return x.값 === opt.화면구성 && !x.꺼짐; }) ? opt.화면구성 : 기본화면(), 문구샘플 = String(opt.문구 || '').trim() || '화면 위 제목 문구';
    function 화면가능(v) { return 화면목록.some(function (x) { return x.값 === v && !x.꺼짐; }); }
    var 제작방식 = opt.제작방식 || null, 제작값 = 제작방식 ? 제작방식.값 : '', 제작바꿈 = false;
    var 화면바꿈 = false; var 선택 = Object.assign({}, opt.값 || {}); var 자막위치 = opt.자막위치 || '아래'; var 처음위치 = 자막위치, 위치바꿈 = false, 초기화함 = false; var 가이드켜짐 = true;
    var 샘플 = String(opt.샘플 || '').trim() || 샘플기본; var 자막방식 = ['구절형', '문장형', '단어형'].indexOf(opt.자막방식) >= 0 ? opt.자막방식 : '구절형', 자막방식바꿈 = false; var 시간받음 = /^(\d+(?:\.\d+)?)s$/.exec(String(opt.문구시간 || '')), 문구시간 = 시간받음 ? (Number(시간받음[1]) > 0 || 종류 === '상품쇼츠' ? '초' : 'hide') : 'all', 문구초 = 시간받음 ? Math.min(60, Number(시간받음[1])) : 3, 문구시간쓰기 = opt.문구시간 !== undefined, 제목방식쓰기 = opt.제목방식쓰기 === true && 종류 !== '상품쇼츠' && !가로, 제목방식 = opt.제목방식 === '장면마다' ? '장면마다' : '고정';   // 문구가 보이는 시간은 상품쇼츠만: 계속 보이기 / 처음 N초만(0이면 안 보임). 예전 값 '3s' 도 받는다
    // 재생 위치가 장면을 넘어가면 그 장면의 사진과 대본 문장으로 바꾼다(실제 영상이 이렇게 이어진다는 것을 보여 주는 근사치: 대본을 장면 수만큼 문장 단위로 나눈다)
    var 샘플원본 = 샘플, 대본문장 = (String(opt.대본 || '').match(/[^.!?。！？]+[.!?。！？]*/g) || []).map(function (x) { return x.trim(); }).filter(Boolean), 지난장 = 0;
    function 장면대본(장, 수) { var 고 = 선택.장면별 && 선택.장면별[장] && 선택.장면별[장].대본; if (typeof 고 === 'string') return 고 || ' '; if (!대본문장.length) return 샘플원본; var a = Math.floor((장 - 1) * 대본문장.length / 수), b = Math.max(a + 1, Math.floor(장 * 대본문장.length / 수)); return 대본문장.slice(a, b).join(' ') || 샘플원본; }
    function 그림틀(장) {   // 장면 번호의 그림 → { 틀: 배경 값, 있음 }
      var 사진목록 = T.사진; if (!Array.isArray(사진목록) || !사진목록.length) return null;
      var 주소 = String(사진목록[장 - 1] || ''), 있음 = /^(blob:|https:\/\/|data:image\/)/.test(주소);
      return { 틀: 있음 ? '#222 center / ' + (분위기편() ? 'contain' : 'cover') + ' no-repeat url("' + 주소.replace(/["\\\n]/g, encodeURIComponent) + '")' : '', 있음: 있음 };
    }
    function 장면그림(장) {
      var g = 그림틀(장); if (!g) return;
      bg.style.background = g.틀; ctr.style.background = g.틀 || '#222';
      if (g.있음) bg.removeAttribute('data-ph'); else bg.setAttribute('data-ph', ((Array.isArray(opt.자료) ? opt.자료 : [])[장 - 1] || {}).영상 ? '영상 장면' : '사진 장면');
    }
    // 편집 화면은 '고른 장면'(편집장), 결과 화면은 '재생 위치의 장면'(재생장)을 보여 준다(리졸브의 소스·타임라인 뷰어처럼 따로 움직인다)
    var 편집장 = 1, 재생장 = 1, 재생장시작 = 0, 편집고르기 = function () {};
    function 편집장면적용(장, 수) {
      if (!(영상종류 === '쇼츠' || 분위기편()) || 장 === 지난장) return; 지난장 = 장;
      샘플 = 장면대본(장, 수); 장면그림(장); 그리기미리보기();
    }
    // ── 화면 효과(분위기 영상 · 내 사진): 선택.장면별[장].효과. 렌더 서버 screenfx.js 와 같은 이름. 미리보기는 같은 코드로 만든 작은 반복 영상을 겹친다
    var 효과파일 = { 눈: 'snow', 비: 'rain', 보슬비: 'drizzle', 안개: 'fog', 햇살: 'sun', 꽃잎: 'petal', 반딧불: 'firefly', 낙엽: 'leaf' };
    function 장면효과(장) { var k = 선택.장면별 && 선택.장면별[장] && 선택.장면별[장].효과; return 효과파일[k] && !효과막힘(장, k) ? k : ''; }
    function 효과막힘(장, k) { return (k === '눈' || k === '비' || k === '보슬비') && !(typeof opt.강수가능 === 'function' && opt.강수가능(Number(장), k)); }   // 실내·처마 밑에는 눈·비를 넣지 않는다(결정 12-30)
    function 효과재생(틀) { [].forEach.call(틀.querySelectorAll('.cz-fx video'), function (v) { v.muted = true; var 약속 = v.play(); if (약속 && 약속.catch) 약속.catch(function () {}); }); }
    // ── [12-31] 불빛 숨쉬기: 선택.장면별[장].불빛 = [{x, y, r}] (화면 비율 0~1). 렌더 lamp.js 가 그 자리의 밝기를 천천히 흔든다
    var 불빛고름 = 0, 불빛크기 = 0.07;
    function 불빛가능(장) { return 분위기편() && !(typeof opt.준비배경 === 'function' && opt.준비배경(Number(장))) && !(((Array.isArray(opt.자료) ? opt.자료 : [])[장 - 1] || {}).영상); }
    function 불빛들(장) { var v = 선택.장면별 && 선택.장면별[장] && 선택.장면별[장].불빛; return Array.isArray(v) && 불빛가능(장) ? v : []; }
    function 불빛정하기(장, 목록) {
      var 전 = 불빛들(장).slice(), 넣기 = function (v) {
        var 모두 = Object.assign({}, 선택.장면별 || {}), 이것 = Object.assign({}, 모두[장] || {});
        if (v.length) 이것.불빛 = v; else delete 이것.불빛;
        if (Object.keys(이것).length) 모두[장] = 이것; else delete 모두[장];
        if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별;
        속성키 = ''; 타임라인그리기();
      };
      넣기(목록); 기록하기({ 이름: '불빛', undo: function () { 넣기(전); }, redo: function () { 넣기(목록); } });
    }
    function 불빛겹(틀, 장) {
      var 겹 = 틀.querySelector('.cz-lamp');
      if (!겹) { 겹 = el('div', 'cz-lamp'); 틀.insertBefore(겹, 틀.querySelector('.cz-fx')); }
      var 목 = 불빛들(장), k = JSON.stringify(목);
      if (겹.dataset.k !== k) {
        겹.dataset.k = k; 겹.textContent = '';
        목.forEach(function (p, i) { var d = el('i'); d.style.left = p.x * 100 + '%'; d.style.top = p.y * 100 + '%'; d.style.width = p.r * 400 + '%'; d.style.animationDelay = (-1.7 * i) + 's'; 겹.appendChild(d); });
      }
      if (틀 === phone) 불빛누름층(장);
    }
    function 불빛누름층(장) {   // 고르는 동안만: 편집 화면을 누르면 불빛이 생기고, 표시의 × 로 뺀다
      var 층 = phone.querySelector('.cz-lamp-pick');
      if (불빛고름 !== Number(장) || !불빛가능(장)) { if (층) 층.remove(); return; }
      if (!층) {
        층 = el('div', 'cz-lamp-pick'); phone.appendChild(층);
        ['pointerdown', 'mousedown', 'touchstart', 'dblclick'].forEach(function (ev) { 층.addEventListener(ev, function (e) { e.stopPropagation(); }); });
        층.addEventListener('click', function (e) {
          e.stopPropagation(); var n = 불빛고름, 목 = 불빛들(n), q = 층.getBoundingClientRect(), x = e.target.closest('button');
          if (x) return 불빛정하기(n, 목.filter(function (_, i) { return i !== Number(x.dataset.i); }));
          if (목.length >= 8) return 알리기('불빛은 한 장면에 8개까지 넣을 수 있어요');
          불빛정하기(n, 목.concat([{ x: Math.round((e.clientX - q.left) / q.width * 1000) / 1000, y: Math.round((e.clientY - q.top) / q.height * 1000) / 1000, r: 불빛크기 }]));
        });
      }
      층.textContent = '';
      불빛들(장).forEach(function (p, i) { var b = el('button', 'cz-lamp-x', '×'); b.type = 'button'; b.dataset.i = i; b.title = '불빛 빼기'; b.style.left = p.x * 100 + '%'; b.style.top = p.y * 100 + '%'; 층.appendChild(b); });
    }
    function 효과겹(틀, 장) {
      불빛겹(틀, 장);
      var 겹 = 틀.querySelector('.cz-fx'); if (!겹) return;
      var k = 분위기편() ? 장면효과(장) : ''; if ((겹.dataset.k || '') === k) return;
      겹.dataset.k = k; 겹.textContent = ''; if (!k) return;
      if (k === '꽃잎' || k === '낙엽') { var 그 = el('img'); 그.alt = ''; 그.src = 'assets/fx/' + 효과파일[k] + '.webp?v=2'; 겹.appendChild(그); return; }
      var v = document.createElement('video'); ['muted', 'loop', 'autoplay', 'playsinline'].forEach(function (a) { v.setAttribute(a, ''); }); v.muted = true; v.src = 'assets/fx/' + 효과파일[k] + '.mp4'; 겹.appendChild(v); 효과재생(틀);
    }
    function 장면바뀜(장) {   // 재생 위치가 장면을 넘어갈 때: 결과 화면만 바뀐다
      if (장 === 재생장) return; 재생장 = 장; 재생장시작 = performance.now(); 결과갱신();
    }
    // 결과 복제본을 재생 위치의 장면(그림·대본 문장·읽는 글자 효과)으로 맞춘다. 편집 화면은 건드리지 않는다
    function 결과장면맞춤(c) {
      [].forEach.call(c.querySelectorAll('[data-scenes]'), function (n) { n.classList.remove('cz-off'); n.style.display = n.dataset.scenes.split(',').map(Number).indexOf(재생장) >= 0 ? '' : 'none'; });   // 장면을 정한 문구·그림은 재생 중인 장면에만
      if (!(영상종류 === '쇼츠' || 분위기편())) return;
      효과겹(c, 재생장);
      var 수n = Math.max(1, 클립목록.length || 1);
      [].forEach.call(c.querySelectorAll('.cz-ovp'), function (n) { var 안 = 머리비 * 수n - (재생장 - 1); if (n.style.display !== 'none' && (안 < Number(n.dataset.s) - 1e-6 || 안 > Number(n.dataset.e) + 1e-6)) n.style.display = 'none'; });   // 겹침은 그 장면 안의 시간 창에서만 보인다(서버와 같은 비율)
      if (재생장 === 편집장 && !재생중) return;
      var g = 그림틀(재생장), cb = c.querySelector('.cz-bg'), cc = c.querySelector('.cz-ctr');
      if (g && cb) { cb.style.background = g.틀; if (g.있음) cb.removeAttribute('data-ph'); else cb.setAttribute('data-ph', ((Array.isArray(opt.자료) ? opt.자료 : [])[재생장 - 1] || {}).영상 ? '영상 장면' : '사진 장면'); }
      if (g && cc) cc.style.background = g.틀 || '#222';
      var ccb = c.querySelector('.cz-ctrb'); if (ccb) { var 재v = 변형값(재생장); ccb.style.display = cc && cc.style.display !== 'none' && 재v && (변형css(재생장) || 재v.왼 || 재v.오 || 재v.위 || 재v.아래) ? 'block' : 'none'; if (g) ccb.style.background = g.틀 || '#222'; if (cc) { ccb.style.top = cc.style.top || getComputedStyle(ctr).top; ccb.style.height = cc.style.height || getComputedStyle(ctr).height; } }   // 결과도 재생 장면 기준
      var cbb = c.querySelector('.cz-bgb'); if (g && cbb) cbb.style.background = g.틀;   // 제목고정형에서 줄어든 그림의 흐린 양옆도 같은 장면
      var 결변 = 변형css(재생장), 결가운데 = cc && cc.style.display !== 'none'; if (cb && !결가운데) { cb.style.transform = 결변; cb.style.clipPath = 변형클립(재생장, bg); } if (cc) { cc.style.transform = 결가운데 ? 결변 : ''; cc.style.clipPath = 결가운데 ? 변형클립(재생장, ctr) : ''; }   // 결과 화면도 재생 장면의 변형으로
      if (cbb && !결가운데 && 결변) { cbb.style.display = 'block'; cbb.style.top = cbb.style.top || cb.style.top || '0'; cbb.style.height = cbb.style.height || cb.style.height || '100%'; }
      var 결틀 = c.querySelector('.cz-tfbox'); if (결틀) 결틀.remove();
      var cs = c.querySelector('.cz-sub'), 줄 = cs && cs.firstElementChild; if (!줄) return;
      var v = 합치기(선택, 종류).값, 문장 = 장면대본(재생장, 수n), 보임 = (v.줄수 === 1 && /[.!?]/.test(문장)) ? 문장.slice(0, 문장.search(/[.!?]/) + 1) : 문장;
      var 핵 = 핵심들.find(function (h) { return h[0] === v.핵심색; }), 핵색값 = 헥스.test(v.핵심색 || '') ? v.핵심색 : (핵 && 핵[2]) || '';
      [].forEach.call(줄.children, function (sp, i) { sp.style.color = (핵색값 && i === 2) ? 핵색값 : ''; sp.style.transform = ''; sp.style.display = ''; });   // 편집 폰에서 칠해 둔 읽는 글자 색을 걷어낸다(결과는 재생 시간으로 따로 칠한다)
      if (재생장 !== 편집장) { 줄.textContent = ''; 보임.split(/(\s+)/).forEach(function (w, i) { var sp = el('span', '', w); if (핵색값 && i === 2) sp.style.color = 핵색값; 줄.appendChild(sp); }); }
      if (!재생중) return;
      var 효과 = v.읽는효과 || '끔'; if (효과 === '끔') return;
      var 색 = 헥스.test(v.읽는색 || '') ? v.읽는색 : ((핵심들.find(function (h) { return h[0] === v.읽는색; }) || [])[2] || '#ffe14d'), 움직임 = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var 경과 = performance.now() - 재생장시작, 순번 = 0;
      [].forEach.call(줄.children, function (sp) {
        if (!sp.textContent.trim()) return; var 지금 = 경과 >= 250 + 순번 * 380 && 경과 < 250 + (순번 + 1) * 380; 순번++;
        if (!지금) return; sp.style.color = 색;
        if (움직임 && 효과.indexOf('커') >= 0) { sp.style.display = 'inline-block'; sp.style.transform = 'scale(1.12)'; }
        if (움직임 && 효과.indexOf('튀') >= 0) { sp.style.display = 'inline-block'; sp.style.transformOrigin = '50% 100%'; sp.style.transform = 'scale(1.04,1.24)'; }
      });
    }
    function 문구초값() { return 문구시간쓰기 && 문구시간 === 'hide' ? 0 : (문구시간쓰기 && 문구시간 === '초' ? 문구초 : null); }
    // 제목 숨기기 + 띠 있는 화면 구성 → 빈 띠 없이 전체화면형으로 만든다(new.html 이 신청 때 같은 규칙으로 바꿔 보냄)
    function 보일화면() { return 문구시간쓰기 && 종류 !== '상품쇼츠' && 문구시간 === 'hide' && !가로 && (화면 === '제목고정형' || 화면 === '가운데영상형') ? '전체화면형' : 화면; }   // null = 계속
    글꼴불러오기();
    var 이전포커스 = document.activeElement;
    var W = 가로 ? 1920 : 1080, H = 가로 ? 1080 : 1920;

    var ov = el('div', 'cz-ov'); ov.setAttribute('role', 'presentation');
    var dlg = el('div', 'cz-dlg'); dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'cz-title');
    var head = el('div', 'cz-head'); var ht = el('div'); var h2 = el('h2', '', '영상 꾸미기'); h2.id = 'cz-title'; ht.appendChild(h2); ht.appendChild(el('small', '', '마음에 드는 모양을 고르고, 필요하면 조금만 고쳐 보세요'));
    var x = el('button', 'cz-x', '×'); x.type = 'button'; x.setAttribute('aria-label', '닫기'); head.appendChild(ht); head.appendChild(x);
    var pv = el('div', 'cz-pv'); var phone = el('div', 'cz-phone' + (가로 ? ' cz-wide' : '')); var bgb = el('div', 'cz-bgb'); bgb.style.display = 'none'; phone.appendChild(bgb); var bg = el('div', 'cz-bg'); phone.appendChild(bg);   // bgb: 제목고정형에서 그림이 줄었을 때 양옆에 까는 흐린 같은 그림
    var 그림주소 = /^(blob:|https:\/\/|data:image\/)/.test(String(opt.배경그림 || '')) ? String(opt.배경그림).replace(/["\\\n]/g, encodeURIComponent) : '';   // 앞 단계에서 올린 첫 사진(있으면 미리보기 배경)
    if (그림주소) bg.style.background = '#222 center / cover no-repeat url("' + 그림주소 + '")';
    var gbox = el('div'); gbox.style.cssText = 'position:absolute;inset:0;pointer-events:none'; phone.appendChild(gbox);   // 안내선은 보기만(아래 그림 손잡이·영상 단추를 가리지 않게)
    // 미디어(가져온 파일)를 편집 화면에서 보는 덮개: 마우스를 올리면 첫 화면, 누르면 고정되어 여기서 재생한다. 결과 화면에는 복사하지 않는다(결과갱신)
    var 소스뷰 = el('div', 'cz-srcv'); 소스뷰.hidden = true; phone.appendChild(소스뷰);
    var 소스고정 = null, 소스지금 = null, 소스닫힘훅 = function () {};
    var 끌린창고 = null;   // 미디어 타일을 끌고 있는 동안의 파일(타임라인 장면 칸에 놓으면 그 장면을 바꾼다)
    ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick'].forEach(function (ev) { 소스뷰.addEventListener(ev, function (e) { e.stopPropagation(); }); });   // 편집 화면의 제목·변형 끌기가 덮개 위 조작에 반응하지 않게
    function 소스닫기() {
      var m = 소스뷰.querySelector('.cz-srcm'); if (m && m.pause) { try { m.pause(); m.removeAttribute('src'); m.load(); } catch (x) {} }
      소스뷰.textContent = ''; 소스뷰.hidden = true; 소스뷰.classList.remove('cz-srcfix'); 소스지금 = null; if (소스고정) { 소스고정 = null; 소스닫힘훅(); }
    }
    function 소스보기(it, 고정) {
      if (!(소스지금 === it && 소스뷰.querySelector('.cz-srcm'))) {
        소스뷰.textContent = ''; var m;
        if (it.종류 === 'video') { m = el('video', 'cz-srcm'); m.preload = 'metadata'; m.playsInline = true; m.setAttribute('referrerpolicy', 'no-referrer'); m.src = String(it.주소).replace(/#.*$/, '') + '#t=0.1'; }
        else { m = el('img', 'cz-srcm'); m.alt = it.이름 || ''; m.referrerPolicy = 'no-referrer'; m.src = it.주소; }
        m.addEventListener('error', function () { if (m.parentNode) m.parentNode.removeChild(m); 소스뷰.appendChild(el('p', 'cz-hint cz-srcerr', '이 파일은 여기서 볼 수 없어요')); });
        소스뷰.appendChild(m); 소스뷰.appendChild(el('span', 'cz-srcn', it.이름 || ''));
      }
      소스지금 = it; 소스뷰.hidden = false; 소스뷰.classList.toggle('cz-srcfix', !!고정);
      var 영 = 소스뷰.querySelector('video.cz-srcm'); if (영) { 영.controls = !!고정; 영.muted = !고정; }
      var 옛x = 소스뷰.querySelector('.cz-srcx');
      if (고정 && !옛x) { var x = el('button', 'cz-srcx', '×'); x.type = 'button'; x.setAttribute('aria-label', '가져온 파일 보기 닫기'); x.title = '닫기'; x.addEventListener('click', function () { 소스닫기(); }); 소스뷰.appendChild(x); }
      if (!고정 && 옛x) 옛x.parentNode.removeChild(옛x);
    }
    var ttl = el('div'); ttl.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:18.4%;background:#15110e;display:none;overflow:hidden'; var ttx = el('div'); ttx.style.cssText = 'position:absolute;transform:translateX(-50%);text-align:center;font-weight:800;white-space:pre'; phone.appendChild(ttl); phone.appendChild(ttx);
    var 띠손잡이 = el('div', 'cz-bandh'); 띠손잡이.style.display = 'none'; phone.appendChild(띠손잡이);
    var ctrb = el('div', 'cz-ctrb'); phone.insertBefore(ctrb, gbox); var ctr = el('div', 'cz-ctr'); ctr.style.display = 'none'; phone.insertBefore(ctr, gbox); if (그림주소) ctr.style.background = '#222 center / cover no-repeat url("' + 그림주소 + '")';   // ctrb: 가운데 칸 뒤의 흐린 같은 그림
    var fx겹 = el('div', 'cz-fx'); phone.insertBefore(fx겹, gbox);
    var 칸손잡이 = el('div', 'cz-bandh'); 칸손잡이.style.display = 'none'; phone.appendChild(칸손잡이); var 칸상태 = { 위: 0.235, 아래: 0.595 };
    var sub = el('div', 'cz-sub'); phone.appendChild(sub); var blk = el('div'); blk.style.cssText = 'position:absolute;inset:0;pointer-events:none'; phone.appendChild(blk);
    var 유튜브안내 = !(가로 && (종류 === '야담' || 종류 === '수면') && opt.이름표 !== '롱폼');   // [12-25] 야담·분위기 가로 화면에는 유튜브 영역 안내·겹침 경고를 두지 않는다(재생 막대는 잠깐만 나옴)
    var tools = el('div', 'cz-pvtools'); var gl = el('label'); if (!유튜브안내) gl.style.display = 'none'; var gc = el('input'); gc.type = 'checkbox'; gc.checked = true; gl.appendChild(gc); gl.appendChild(document.createTextNode(' 유튜브 영역')); gl.title = '유튜브가 쓰는 오른쪽·아래 자리를 점선으로 보여 줘요'; tools.appendChild(gl);
    var 다시 = el('button', 'cz-btn'); 다시.type = 'button'; 다시.textContent = '▶ 읽는 효과 다시 보기'; 다시.style.cssText = 'min-height:44px;display:none'; tools.appendChild(다시);
    var 재생줄 = el('div', 'cz-tp'); 재생줄.setAttribute('role', 'group'); 재생줄.setAttribute('aria-label', '재생');
    var 처음버튼 = el('button', 'cz-tpb', '⏮'), 재생버튼 = el('button', 'cz-tpb cz-tpb-main', '▶'), 끝버튼 = el('button', 'cz-tpb', '⏭'), 재생시간 = el('span', 'cz-tpt', '0:00');
    처음버튼.type = 재생버튼.type = 끝버튼.type = 'button'; 처음버튼.setAttribute('aria-label', '처음으로'); 재생버튼.setAttribute('aria-label', '재생'); 끝버튼.setAttribute('aria-label', '끝으로');
    재생줄.appendChild(처음버튼); 재생줄.appendChild(재생버튼); 재생줄.appendChild(끝버튼); 재생줄.appendChild(재생시간); tools.insertBefore(재생줄, tools.firstChild);
    var 위치옮김 = function () {}, 재생중 = false, 재생틀 = 0, 재생전 = 0;
    var warn = el('ul', 'cz-warn'); warn.setAttribute('aria-live', 'polite');
    var 머리비 = 0, 뷰시각 = el('small', 'cz-vt', ''), 클립목록 = [], 효과조각 = [];   // 재생 위치(0~1)와 미리보기 위쪽 줄의 시각 글자
    var 뷰머리 = el('div', 'cz-vhead'); 뷰머리.appendChild(el('b', '', '미리보기')); var 뷰비 = el('span', '', 가로 ? '16:9 가로' : '9:16 세로'); 뷰비.appendChild(뷰시각); 뷰머리.appendChild(el('span', 'cz-vnote', 유튜브안내 ? '제목·자막·문구는 끌어서 옮겨요 · 제목은 두 번 눌러 고쳐요' : '자막·문구는 끌어서 옮겨요')); 뷰머리.appendChild(뷰비); pv.appendChild(뷰머리);   // 리졸브의 뷰어 머리줄
    // 미리보기 둘: 왼쪽 「편집」(점선·끌기·선택 테두리) · 오른쪽 「결과」(같은 화면을 복제해 깨끗하게 보여 줌). 그리는 코드는 하나뿐이고, 편집 쪽이 바뀌면 결과가 따라 바뀐다(읽는 효과 움직임도 같이)
    var 넓은화면 = window.matchMedia ? window.matchMedia('(min-width: 901px)') : { matches: true };
    var stage = el('div', 'cz-stage'), 편집칸 = el('div', 'cz-pane cz-pane-e'), 결과칸 = el('div', 'cz-pane cz-pane-r'), 보기 = (가로 && 넓은화면.matches) ? '나란히' : '편집';
    stage.dataset.v = 보기; if (가로) stage.classList.add('cz-stage-w');
    if (가로) {   // 가로 영상은 폭이 모자라 한 번에 하나만: 위쪽 탭으로 바꾼다
      var 탭줄 = el('div', 'cz-pane-tabs'); ['나란히', '편집', '결과'].forEach(function (이름) { var b = el('button', 'cz-pane-l' + (이름 === '나란히' ? ' cz-pane-both' : ''), 이름); b.type = 'button'; b.dataset.v = 이름; b.setAttribute('aria-pressed', String(이름 === 보기)); b.addEventListener('click', function () { 보기 = 이름; stage.dataset.v = 이름; [].forEach.call(탭줄.children, function (n) { n.setAttribute('aria-pressed', String(n.dataset.v === 이름)); }); 컨트롤놓기(); 결과갱신(); }); 탭줄.appendChild(b); }); stage.appendChild(탭줄);
    } else { 편집칸.appendChild(el('span', 'cz-pane-l', '편집')); 결과칸.appendChild(el('span', 'cz-pane-l', '결과')); }
    var 편집정보 = el('div', 'cz-pane-info'); 편집정보.setAttribute('aria-live', 'off');   // 편집 화면 옆 빈 자리: 고른 장면의 시간 정보(읽기 전용, 값은 오른쪽 속성에서 손본다)
    편집칸.appendChild(편집정보); 편집칸.appendChild(phone);
    // 구간 바(리졸브의 트림 막대): 영상 장면이 원본에서 쓸 구간. 양쪽 손잡이를 끌거나 화살표 키로 맞춘다. 값은 오른쪽 속성의 같은 칸과 하나로 이어진다
    var 구간바 = el('div', 'cz-trim'), 구간바연결 = null; 구간바.hidden = true;
    var 트랙 = el('div', 'cz-trim-t'), 구간띠 = el('i', 'cz-trim-r'), 손잡이 = [el('b', 'cz-trim-h'), el('b', 'cz-trim-h')], 구간글 = el('div', 'cz-trim-l'), 구간시 = el('span'), 구간길 = el('em'), 구간끝 = el('span');
    손잡이.forEach(function (h, n) { h.tabIndex = 0; h.setAttribute('role', 'slider'); h.setAttribute('aria-label', n ? '쓸 구간 끝' : '쓸 구간 시작'); h.dataset.k = n ? '끝' : '시작'; 트랙.appendChild(h); }); 트랙.insertBefore(구간띠, 트랙.firstChild); var 표시띠 = el('i', 'cz-trim-m'); 표시띠.hidden = true; 트랙.insertBefore(표시띠, 손잡이[0]);
    구간글.appendChild(구간시); 구간글.appendChild(구간길); 구간글.appendChild(구간끝); 구간바.appendChild(트랙); 구간바.appendChild(구간글); 편집칸.appendChild(구간바);
    function 구간바그리기() {
      if (!구간바연결) { 구간바.hidden = true; return; }
      var v = 구간바연결.읽기(), 시 = v[0], 끝 = v[1], 눈 = Math.max(0.5, v[2]); 구간바.hidden = false;
      구간띠.style.left = (시 / 눈 * 100) + '%'; 구간띠.style.width = Math.max(0.5, (끝 - 시) / 눈 * 100) + '%';
      손잡이[0].style.left = (시 / 눈 * 100) + '%'; 손잡이[1].style.left = (끝 / 눈 * 100) + '%';
      [[0, 시], [1, 끝]].forEach(function (d) { 손잡이[d[0]].setAttribute('aria-valuemin', d[0] ? String(시 + 0.5) : '0'); 손잡이[d[0]].setAttribute('aria-valuemax', d[0] ? String(눈) : String(끝 - 0.5)); 손잡이[d[0]].setAttribute('aria-valuenow', String(d[1])); 손잡이[d[0]].setAttribute('aria-valuetext', d[1] + '초'); });
      var 표 = 표시훅 && 표시훅.읽기 ? 표시훅.읽기() : [null, null]; 표시띠.hidden = 표[0] == null; if (표[0] != null) { 표시띠.style.left = (표[0] / 눈 * 100) + '%'; 표시띠.style.width = Math.max(0.4, ((표[1] != null ? 표[1] : 표[0]) - 표[0]) / 눈 * 100) + '%'; }   // I/O 표시(금색)
      구간시.textContent = 분초(시); 구간끝.textContent = 분초(끝); 구간길.textContent = (Math.round((끝 - 시) * 10) / 10) + 's';
    }
    손잡이.forEach(function (h) {
      var 끌림 = false, 값 = function (e) { var r = 트랙.getBoundingClientRect(), v = 구간바연결.읽기(); return Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width))) * Math.max(0.5, v[2]) * 10) / 10; };
      h.addEventListener('pointerdown', function (e) { if (!구간바연결 || e.button !== 0) return; 끌림 = true; try { h.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); h.focus(); });
      h.addEventListener('pointermove', function (e) { if (끌림 && 구간바연결) 구간바연결.쓰기(h.dataset.k, 값(e)); });
      var 끝냄 = function () { 끌림 = false; }; h.addEventListener('pointerup', 끝냄); h.addEventListener('pointercancel', 끝냄); h.addEventListener('lostpointercapture', 끝냄);
      h.addEventListener('keydown', function (e) { if (!구간바연결 || e.ctrlKey || e.altKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return; e.preventDefault(); e.stopPropagation(); var v = 구간바연결.읽기(), 지금 = h.dataset.k === '시작' ? v[0] : v[1], 걸음 = e.shiftKey ? 1 : 0.1; 구간바연결.쓰기(h.dataset.k, Math.round((지금 + ((e.key === 'ArrowLeft' || e.key === 'ArrowDown') ? -걸음 : 걸음)) * 10) / 10); });
    });
    stage.appendChild(편집칸); stage.appendChild(결과칸);
    var 결과폰 = null, 결과예약 = 0;
    function 결과갱신() {
      if (결과예약) return; 결과예약 = requestAnimationFrame(function () {
        결과예약 = 0; if (가로 && 보기 === '편집') return; if (!결과칸.offsetParent) return;   // 안 보이는 동안(휴대폰·가로의 편집 탭)은 복제하지 않는다
        var c = phone.cloneNode(false); [].forEach.call(phone.childNodes, function (n) { if (n !== 편집영상 && n !== 소스뷰 && !(n.classList && (n.classList.contains('cz-ttl-inl') || n.classList.contains('cz-lamp-pick')))) { var 복 = n.cloneNode(true); if (복.classList && 복.classList.contains('cz-ttx')) 복.style.visibility = ''; [].forEach.call(복.querySelectorAll ? 복.querySelectorAll('.cz-ttx') : [], function (x) { x.style.visibility = ''; }); c.appendChild(복); } /* 고치는 중인 제목 편집 칸은 결과 화면에 복사하지 않고, 편집 중 숨긴 제목도 결과 화면에는 보인다 */ }); c.classList.add('cz-result'); c.classList.remove('cz-sel-out'); c.setAttribute('aria-hidden', 'true'); c.inert = true; [].forEach.call(c.querySelectorAll('[tabindex],[role]'), function (n) { n.removeAttribute('tabindex'); n.removeAttribute('role'); }); [].forEach.call(c.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); }); 결과장면맞춤(c);   // 편집 영상은 복제하지 않는다(복제본이 영상을 다시 받지 않게)
        if (결과폰) 결과칸.replaceChild(c, 결과폰); else 결과칸.insertBefore(c, ctlR.parentNode === 결과칸 ? ctlR : null); 결과폰 = c; 효과재생(c);
      });
    }
    var 결과관찰 = null; try { 결과관찰 = new MutationObserver(결과갱신); 결과관찰.observe(phone, { subtree: true, attributes: true, childList: true, characterData: true }); } catch (x) {}
    결과갱신();
    pv.appendChild(stage); pv.appendChild(tools); pv.appendChild(warn);
    // 데스크톱 세로 영상: 재생 버튼은 「결과」 폰 오른쪽 아래, 점선은 「편집」 폰 왼쪽 아래에 붙는다(폭이 모자라면 폰 아래로). 데스크톱 가로 영상: 각 화면 바로 아래(편집만 볼 때는 재생도 편집 아래). 휴대폰은 아래 줄
    var 저장 = (function () { try { var o = JSON.parse(localStorage.getItem('rw_cz_layout') || '{}'); o = o && typeof o === 'object' && !Array.isArray(o) ? o : {}; var 한계값 = function (v, lo, hi) { v = Number(v); return v >= lo && v <= hi ? Math.round(v) : 0; }; return { 접힘: o.접힘 === true, lib: 한계값(o.lib, 200, 700), insp: 한계값(o.insp, 200, 700), 독: 한계값(o.독, 130, 700) }; } catch (e) { return { 접힘: false, lib: 0, insp: 0, 독: 0 }; } })();
    function 저장하기(k, v) { try { 저장[k] = v; localStorage.setItem('rw_cz_layout', JSON.stringify(저장)); } catch (e) {} }
    var ctlR = el('div', 'cz-ctl cz-ctl-r'), ctlE = el('div', 'cz-ctl cz-ctl-e'), 접기 = el('button', 'cz-tbtn cz-fold', '결과 접기'); 접기.type = 'button'; ctlR.appendChild(접기);
    var 결과접힘 = 저장.접힘 === true, 넓은 = window.matchMedia ? window.matchMedia('(min-width: 901px)') : { matches: true };
    function 컨트롤놓기() {
      var 옆 = 넓은.matches && !가로, 밑 = 넓은.matches && 가로;
      접기.hidden = 밑;
      if (옆) { ctlR.insertBefore(재생줄, ctlR.firstChild); ctlE.appendChild(gl); (결과접힘 ? 편집칸 : 결과칸).appendChild(ctlR); 편집칸.appendChild(ctlE); }
      else if (밑) { 결과칸.appendChild(ctlR); 편집칸.appendChild(ctlE); ctlE.appendChild(gl); if (보기 === '편집') ctlE.appendChild(재생줄); else ctlR.appendChild(재생줄); }
      else { tools.insertBefore(재생줄, tools.firstChild); tools.insertBefore(gl, 다시); if (ctlR.parentNode) ctlR.remove(); if (ctlE.parentNode) ctlE.remove(); }
      tools.classList.toggle('cz-tools-min', 옆 || 밑);       stage.classList.toggle('cz-r-off', 옆 && 결과접힘); 접기.textContent = 결과접힘 ? '결과 보기' : '결과 접기'; 접기.setAttribute('aria-expanded', String(!결과접힘)); 폭판정();
    }
    function 폭판정() {   // 폰 둘과 옆 버튼이 pv 안에 들어가면 옆에 붙이고, 아니면 폰 아래로
      var 옆 = 넓은.matches && !가로, h = Math.min(window.innerHeight, 940), 폭 = Math.max(90, Math.min(520, (h - dock.offsetHeight - 146) * 0.5625));
      stage.classList.toggle('cz-side', 옆 && pv.clientWidth >= (결과접힘 ? 폭 + 2 * 130 : 2 * 폭 + 2 * 140 + 260));
      편집정보.style.visibility = 편집정보.getBoundingClientRect().left < pv.getBoundingClientRect().left ? 'hidden' : '';   // 옆 빈 자리가 모자라면 잘린 채 보이지 않게 숨긴다
    }
    접기.addEventListener('click', function () { 결과접힘 = !결과접힘; 저장하기('접힘', 결과접힘); 컨트롤놓기(); if (!결과접힘) 결과갱신(); 접기.focus(); });
    var 넓은바뀜 = function () { if (가로 && !넓은.matches && 보기 === '나란히') { 보기 = '편집'; stage.dataset.v = 보기; [].forEach.call(stage.querySelectorAll('.cz-pane-tabs > button'), function (n) { n.setAttribute('aria-pressed', String(n.dataset.v === 보기)); }); } 컨트롤놓기(); 결과갱신(); }; try { if (넓은.addEventListener) 넓은.addEventListener('change', 넓은바뀜); else if (넓은.addListener) 넓은.addListener(넓은바뀜); } catch (x) {}
    var 폭관찰 = null; try { 폭관찰 = new ResizeObserver(폭판정); 폭관찰.observe(pv); 폭관찰.observe(편집정보); } catch (x) {}
    var lib = el('aside', 'cz-lib'); lib.setAttribute('aria-label', '구성과 모양'); var body = el('div', 'cz-body'); var tl = el('section', 'cz-tl'); tl.setAttribute('aria-label', '타임라인(앞 단계에서 정한 값)');
    function 속성창(열기) { dlg.classList.toggle('cz-insp-open', !!열기); 속성열기.setAttribute('aria-expanded', 열기 ? 'true' : 'false'); }   // 휴대폰(900px 이하): 속성을 아래에서 올라오는 판으로
    var insp = el('aside', 'cz-insp'); insp.setAttribute('aria-label', '속성');
    // [11-08] 속성 칸 = 다빈치 Inspector: 타임라인 쪽이면 고른 장면의 속성, 제목·자막·색·모양·문구 쪽이면 그 설정을 여기에 보여 준다(아래 칸은 타임라인만 → 스크롤 없이)
    var 장면칸 = el('div', 'cz-insp-scene'), 설정칸 = el('div', 'cz-insp-page'), 설정머리 = el('div', 'cz-insp-h cz-insp-ph2'); insp.appendChild(장면칸); insp.appendChild(설정칸); 설정칸.appendChild(설정머리);   // 오른쪽 속성(Inspector): 재생 위치의 장면 정보(읽기 전용)
    var acts = el('div', 'cz-head-acts'); var reset = el('button', 'cz-btn', '처음 모양으로'); reset.type = 'button'; var ok = el('button', 'cz-btn cz-main', '저장 후 나가기'); ok.type = 'button'; var 속성열기 = el('button', 'cz-btn cz-insp-mbtn', '속성'); 속성열기.type = 'button'; 속성열기.setAttribute('aria-expanded', 'false'); 속성열기.title = '고른 장면의 속성(휴대폰 화면)'; 속성열기.addEventListener('click', function () { 속성창(!dlg.classList.contains('cz-insp-open')); }); acts.appendChild(속성열기); acts.appendChild(reset); acts.appendChild(ok);   // 위쪽 줄 오른쪽(닫기 왼쪽)
    head.insertBefore(acts, x);
    // 「파일」 메뉴(웹 브라우저의 파일 메뉴처럼): 가져오기 · 처음 모양으로 · 적용하기. 가져오기 동작은 왼쪽 작업장이 만들 때 파일동작 에 달아 둔다
    var 파일동작 = {}, 파일메뉴닫기 = function () {};
    (function () {
      var 틀 = el('div', 'cz-fm-wrap'), 단추 = el('button', 'cz-fm-b', '파일'), 상자 = el('div', 'cz-fm'); 단추.type = 'button'; 단추.setAttribute('aria-haspopup', 'menu'); 단추.setAttribute('aria-expanded', 'false'); 상자.setAttribute('role', 'menu'); 상자.hidden = true;
      var 항목들 = [];
      var 아이콘 = {   // 항목 앞 아이콘(SVG)
        미디어: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10.2 10.4v4.2l3.6-2.1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
        웹: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M12 3c2.6 2.6 3.6 5.6 3.6 9S14.6 18.4 12 21M12 3C9.4 5.6 8.4 8.6 8.4 12s1 6.4 3.6 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
        처음: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M4 4.5v4.6h4.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        저장: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.8l4.6 4.6L19 7.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      };
      function 닫음(포커스) { if (상자.hidden) return; 상자.hidden = true; 단추.setAttribute('aria-expanded', 'false'); document.removeEventListener('pointerdown', 밖, true); if (포커스) 단추.focus(); }
      function 밖(e) { if (!틀.contains(e.target)) 닫음(false); }
      function 열기() {
        상자.textContent = ''; 항목들 = [];
        // [이름, 아이콘, 동작, 끔, 닫은 뒤 단추로 포커스 돌리기, 추가 클래스]
        var 구성 = [['내 미디어', 아이콘.미디어, function () { 파일동작.컴퓨터(); }, !파일동작.컴퓨터, true], ['웹 주소', 아이콘.웹, function () { 파일동작.주소(); }, !파일동작.주소, false], null,
          ['처음 모양으로', 아이콘.처음, function () { reset.click(); }, false, true], ['저장 후 나가기', 아이콘.저장, function () { ok.click(); }, ok.disabled, true, 'cz-fm-save']];
        if (!파일동작.컴퓨터 && !파일동작.주소) 구성.splice(0, 3); else 구성 = 구성.filter(function (d) { return !d || !((d[0] === '내 미디어' && !파일동작.컴퓨터) || (d[0] === '웹 주소' && !파일동작.주소)); });   // [12-25] 이 창에서 쓸 수 없는 가져오기는 흐리게 두지 않고 숨긴다
        구성.forEach(function (d) {
          if (!d) { 상자.appendChild(el('hr', 'cz-fm-hr')); return; }
          var b = el('button', 'cz-fm-i' + (d[5] ? ' ' + d[5] : '')); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.disabled = !!d[3];
          var ic = el('span', 'cz-fm-ic'); ic.innerHTML = d[1]; b.appendChild(ic); b.appendChild(el('span', 'cz-fm-t', d[0]));
          b.addEventListener('click', function () { 닫음(d[4]); d[2](); }); 상자.appendChild(b); 항목들.push(b);   // 닫고 나서 동작(적용하기는 창이 닫힘)
        });
        상자.hidden = false; 단추.setAttribute('aria-expanded', 'true'); document.addEventListener('pointerdown', 밖, true);
      }
      단추.addEventListener('click', function () { if (상자.hidden) { 열기(); var 첫 = 항목들.find(function (b) { return !b.disabled; }); if (첫) 첫.focus(); } else 닫음(true); });
      틀.addEventListener('keydown', function (e) {
        if (상자.hidden) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); 닫음(true); return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var 켜짐 = 항목들.filter(function (b) { return !b.disabled; }), k = 켜짐.indexOf(document.activeElement); if (!켜짐.length) return; 켜짐[(k + (e.key === 'ArrowDown' ? 1 : 켜짐.length - 1) + (k < 0 ? (e.key === 'ArrowDown' ? 0 : 1) : 0)) % 켜짐.length].focus(); }
        if (e.key === 'Tab') 닫음(false);
      });
      파일메뉴닫기 = function () { 닫음(false); };
      틀.appendChild(단추); 틀.appendChild(상자); head.insertBefore(틀, head.firstChild);
    })();
    var dock = el('section', 'cz-dock'), 그립 = el('div', 'cz-dockgrip'), 독몸 = el('div', 'cz-dockbody'); 그립.setAttribute('role', 'separator'); 그립.setAttribute('aria-orientation', 'horizontal'); 그립.setAttribute('aria-label', '아래 칸 높이 (끌거나 위·아래 화살표)'); 그립.tabIndex = 0; 독몸.appendChild(body); 독몸.appendChild(tl); dock.appendChild(그립); dock.appendChild(독몸);
    dlg.appendChild(head); dlg.appendChild(lib); dlg.appendChild(pv); dlg.appendChild(insp); dlg.appendChild(dock); ov.appendChild(dlg);
    // [12-29] 접기: 내 미디어 꾸미기와 같게 — 속성 칸을 타임라인 위까지만 두고 타임라인을 전체 폭으로(이 브라우저에 기억)
    var 속성접기 = el('button', 'cz-btn cz-inspfold-b'); 속성접기.type = 'button'; dlg.appendChild(속성접기);
    function 접힘(접, 기억) {
      dlg.classList.toggle('cz-inspfold', 접); 속성접기.setAttribute('aria-pressed', String(접));
      속성접기.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="' + (접 ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6') + '" fill="none" stroke="currentColor" stroke-width="2"/></svg>' + (접 ? '펼치기' : '접기');
      if (기억) { try { localStorage.setItem('rw_cz_fold', 접 ? '1' : '0'); } catch (e) { } window.dispatchEvent(new Event('resize')); }
    }
    속성접기.addEventListener('click', function () { 접힘(!dlg.classList.contains('cz-inspfold'), true); });
    var 처음접힘 = false; try { 처음접힘 = localStorage.getItem('rw_cz_fold') === '1'; } catch (e) { } 접힘(처음접힘);
    if (window.RWRows) RWRows.attach(tl, { key: 'rw_cz_rows', rows: function (b) { return b.querySelectorAll('.cz-trk[data-t]'); },
      min: function () { return 22; },
      apply: function (a, w) { a.forEach(function (r, i) { r.style.flex = w ? w[i] + ' 1 ' + w[i] + 'px' : ''; r.style.minHeight = w ? '22px' : ''; r.style.boxSizing = w ? 'border-box' : ''; }); } });
    // 왼쪽·오른쪽 칸 폭을 끌어서 바꾼다(리졸브의 패널 경계). 마지막 폭은 기억한다
    [['lib', '--lib-w', '왼쪽 칸 폭'], ['insp', '--insp-w', '오른쪽 칸 폭']].forEach(function (d) {
      var 칸 = d[0] === 'lib' ? lib : insp, g = el('div', 'cz-colgrip cz-colgrip-' + d[0]); g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', 'vertical'); g.setAttribute('aria-label', d[2] + ' (끌거나 좌·우 화살표)'); g.tabIndex = 0; g.setAttribute('aria-valuemin', '200'); dlg.appendChild(g);
      function 놓기(px) { var 다른 = (d[0] === 'lib' ? insp : lib).offsetWidth, 상한 = Math.max(200, Math.min(dlg.clientWidth * 0.36, dlg.clientWidth - 380 - 다른)); px = Math.round(Math.max(200, Math.min(상한, px))); dlg.style.setProperty(d[1], px + 'px'); g.setAttribute('aria-valuenow', String(px)); 저장하기(d[0], px); 폭판정(); }
      if (저장[d[0]] > 0) dlg.style.setProperty(d[1], Math.max(200, Math.min(저장[d[0]], Math.max(200, window.innerWidth * 0.3))) + 'px');   // 저장값이 지금 창보다 크면 줄여 쓴다
      g.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); var x0 = e.clientX, w0 = 칸.offsetWidth; g.setPointerCapture(e.pointerId);
        var 이동 = function (ev) { 놓기(w0 + (d[0] === 'lib' ? ev.clientX - x0 : x0 - ev.clientX)); }, 끝 = function () { g.removeEventListener('pointermove', 이동); g.removeEventListener('pointerup', 끝); g.removeEventListener('pointercancel', 끝); };
        g.addEventListener('pointermove', 이동); g.addEventListener('pointerup', 끝); g.addEventListener('pointercancel', 끝); });
      g.addEventListener('keydown', function (e) { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); var 더 = (e.key === 'ArrowRight') === (d[0] === 'lib'); 놓기(칸.offsetWidth + (더 ? 24 : -24)); });
    });
    if (저장.독 > 0) dlg.style.setProperty('--dock-h', Math.max(130, Math.min(저장.독, Math.round(window.innerHeight * 0.4))) + 'px');
    컨트롤놓기();

    function 제목숨기기() { if (잠김('제목')) { 잠긴알림('제목'); return; } if (문구시간 !== 'hide') 제목끄기전 = 문구시간; 문구시간 = 'hide'; 갱신(); 타임라인그리기(); }   // 타임라인 제목 조각 ✕·Delete = 제목 설정의 '숨기기'
    function 제목투톤(ttx, 줄들, 확, v) {   // [12-07] 서버와 같은 규칙: 두 줄이고 제목 글자색을 안 골랐으면 윗줄 흰색 + 아랫줄 강조색(안 골랐으면 노랑). 강조색을 '칠하지 않음'으로 정했으면 한 가지 색
      if (줄들.length !== 2 || 헥스.test(v.제목글자색 || '') || 선택.핵심색 === '없음') return;
      var 핵 = 핵심들.find(function (h) { return h[0] === v.핵심색; }), 강조 = 헥스.test(v.핵심색 || '') ? v.핵심색 : ((핵 && 핵[2]) || '#ffe14d');
      if (확) { if (ttx.children[0]) ttx.children[0].style.color = '#fff'; if (ttx.children[1]) ttx.children[1].style.color = 강조; return; }
      var a = el('span', '', 줄들[0]), b = el('span', '', 줄들[1]); a.style.color = '#fff'; b.style.color = 강조; ttx.textContent = ''; ttx.appendChild(a); ttx.appendChild(document.createTextNode('\n')); ttx.appendChild(b);
    }
    function 그리기미리보기() {
      var 화면 = 보일화면();
      var m = 합치기(선택, 종류), v = m.값;
      var 제목형 = !가로 && (화면 === '제목고정형' || 화면 === '가운데영상형'), 띠형 = !가로 && 화면 === '자막바형', 가운데형 = !가로 && 화면 === '가운데영상형';
      ttl.style.display = 제목형 || 가운데형 ? 'block' : 'none';
      var 줄들 = 제목줄(문구샘플), 확 = 제목확장(문구샘플, 줄들, v), 상자 = RWLayout.제목상자(W, H, { 줄수: 줄들.length, 최대폭: 확 ? 확.최대 : Math.max.apply(null, 줄들.map(function (l) { return 제목폭(l) + (v.제목자간 || 0) * Array.from(l).length * 1.06; }).concat([1])), 띠: 제목형, 높이: v.제목높이, 크기: v.제목크기, 위: v.제목위, 세로: v.제목세로, 가로: v.제목가로 });
      if (확 && 확.줄높합 > 줄들.length) 상자.크기 = Math.max(12, Math.floor(상자.크기 * 줄들.length / 확.줄높합));   // 큰 글자 구간이 있으면 서버처럼 글자를 조금 줄여 같은 칸에 넣는다
      ttl.style.background = 헥스.test(v.제목띠색 || '') ? v.제목띠색 : (가운데형 && !헥스.test(v.가운데색 || '') ? 'transparent' : '#15110e');   /* [2026-11-19] 가운데영상형 기본: 띠 대신 흐린 그림 + 검정 50% 바탕이 위까지(서버와 같음) */ ttl.style.height = (상자.띠 / H * 100) + '%';
      ttx.textContent = 줄들.join('\n'); ttx.style.display = !가로 && !(문구시간쓰기 && 문구시간 === 'hide') ? 'block' : 'none'; ttx.style.color = 헥스.test(v.제목글자색 || '') ? v.제목글자색 : '#fff200';   /* [2026-12-01] 제목은 모든 세로 구성에서 그린다(서버 문구배치와 같음). 띠가 없으면 서버처럼 검은 테두리 */ var 테 = (Math.max(2, Math.round(상자.크기 * 0.07)) / W * 100).toFixed(3) + 'cqw'; ttx.style.textShadow = (제목형 || 가운데형) ? 'none' : [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]].map(function (d) { return (d[0] * 테.replace('cqw', '')) + 'cqw ' + (d[1] * 테.replace('cqw', '')) + 'cqw 0 #000'; }).join(',');
      제목상태 = { 세로범위: 제목형 ? [(상자.높이 / 2 - Math.round(상자.크기 * 0.18)) / H, (상자.띠 - 상자.높이 / 2 + Math.round(상자.크기 * 0.18)) / H] : [(상자.높이 / 2) / H, (H * 0.25 + 상자.높이 / 2) / H], 상자: 상자, 제목형: 제목형, 기본세로: 제목형 ? 상자.띠 / 2 / H : (Math.round(H * 0.065) + 상자.높이 / 2) / H, 폭: (확 ? 확.최대 : Math.max.apply(null, 줄들.map(제목폭).concat([1]))) * 상자.크기 };
      띠손잡이.style.display = 제목형 ? 'block' : 'none'; 띠손잡이.style.top = (상자.띠 / H * 100) + '%';
      ttx.style.fontSize = (상자.크기 * 0.66 / W * 100) + 'cqw'; ttx.style.lineHeight = (상자.크기 / W * 100) + 'cqw';
      ttx.style.letterSpacing = v.제목자간 ? (v.제목자간 * 상자.크기 / W * 100).toFixed(3) + 'cqw' : ''; ttx.style.textDecoration = v.제목밑줄 ? 'underline' : ''; 제목글자그리기(ttx, 확, 상자, W);   // [12-06] 서버 \fsp(자간×글자 크기 px)·\u1 과 같은 값   // ASS 의 크기는 줄 높이, 한글 폭은 그 0.66배(서버 render.js 글자폭과 같음)
      제목투톤(ttx, 줄들, 확, v);
       ttx.style.left = ((상자.x + (v.제목자간 ? Math.round(v.제목자간 * 상자.크기 / 2) : 0)) / W * 100) + '%'; ttx.style.top = ((상자.위 !== null ? 상자.위 : Math.round(H * 0.065)) / H * 100) + '%';
      if (가운데형) {   // 영상 칸: 위는 문구 아래(서버와 같은 식), 아래 끝은 꾸미기에서 정한 값(없으면 화면 아래 안전선 78% — 유튜브 설명·채널 칸이 시작되는 자리)
        var 위비 = 상자.띠 / H,   /* [2026-11-19] 제목 띠 바로 아래(서버 render.js 가운데칸과 같음) */ 아래비 = typeof v.가운데아래 === 'number' ? Math.max(위비 + 0.12, Math.min(0.9, v.가운데아래)) : Math.max(위비 + 0.12, 0.78);
        칸상태 = { 위: 위비, 아래: 아래비 }; ctr.style.top = (위비 * 100) + '%'; ctr.style.height = ((아래비 - 위비) * 100) + '%'; 칸손잡이.style.top = (아래비 * 100) + '%';
      }
      칸손잡이.style.display = 가운데형 ? 'block' : 'none';
      var 제목칸 = 제목형 && !가운데형;   // 제목고정형: 사진은 띠 아래부터 화면 맨 아래까지(서버 render.js 의 제목칸모드와 같다). 제목을 처음 몇 초만 보이게 하면 예전처럼 전체에 깔고 띠가 덮는다
      bg.style.top = 제목칸 ? (상자.띠 / H * 100) + '%' : ''; bg.style.height = 제목칸 ? ((H - 상자.띠) / H * 100) + '%' : '';
      // [2026-12-01] 띠를 내려도 그림은 폭을 그대로 두고 남는 높이에 맞춰 위아래만 잘라 채운다(렌더 서버 render.js 칸.폭 = 화면 폭과 같음). 예전엔 비율을 지키며 줄어 양옆이 검게 남았다
      var 줄비 = 1, 줄음 = false;
      bg.style.left = 줄음 ? ((1 - 줄비) / 2 * 100) + '%' : ''; bg.style.width = 줄음 ? (줄비 * 100) + '%' : '';
      var 변 = 변형css(편집장); ctr.style.transform = 가운데형 ? 변 : '';
      if (편집영상) 편집영상.style.transform = 변; var 변있음 = !!변 || !!(변형값(편집장) && (변형값(편집장).왼 || 변형값(편집장).오 || 변형값(편집장).위 || 변형값(편집장).아래)); 줄음 = 줄음 || (변있음 && !가운데형); var 칸흐림 = 가운데형 && 변있음; ctrb.style.display = 칸흐림 ? 'block' : 'none'; if (칸흐림) { var cs2 = getComputedStyle(ctr); ctrb.style.top = ctr.style.top || cs2.top; ctrb.style.height = ctr.style.height || cs2.height; ctrb.style.background = ctr.style.background; } bgb.style.display = 줄음 ? 'block' : 'none'; if (줄음) { bgb.style.top = bg.style.top || '0'; bgb.style.height = bg.style.height || '100%'; bgb.style.background = bg.style.background; }   // 변형·자르기가 있으면 빈 곳에 흐린 같은 그림
      ctr.style.display = 가운데형 ? 'block' : 'none'; var 띠 = 가운데형 ? (헥스.test(v.가운데색 || '') ? v.가운데색 : '#000000') : '';   /* [2026-11-22] 빈 곳 기본 = 완전 검정(서버 render.js 와 같음, 민구 님). 대체: 2026-11-19 흐린 그림 */ bg.style.filter = 가운데형 && !띠 ? 'blur(5px) brightness(.5)' : ''; bg.style.visibility = 띠 ? 'hidden' : ''; phone.style.background = 띠 || ''; bg.style.transform = 가운데형 ? 'scale(1.12)' : 변형css(편집장); 편집영상맞춤(); 변형틀맞춤(); bg.style.clipPath = 가운데형 ? '' : 변형클립(편집장, bg); ctr.style.clipPath = 가운데형 ? 변형클립(편집장, ctr) : ''; if (편집영상) 편집영상.style.clipPath = 변형클립(편집장, 편집영상);   // 칸 표시가 정해진 뒤에 맞춘다
      var box = RWLayout.자막상자(W, H, { 위치: 자막위치, 크기: v.자막크기 * Math.min(W, H) / 1080, 줄수: v.줄수, 줄길이: v.줄길이, 거리: v.자막거리, 가로: v.자막가로, 안전영역: !가로 });
      sub.style.cssText = 'left:' + ((box.x + box.w / 2) / W * 100) + '%;top:' + (box.y / H * 100) + '%;width:' + (box.w / W * 100) + '%;height:' + (box.h / H * 100) + '%;font-size:' + (v.자막크기 * 0.8 / 1080 * 100 * (가로 ? 0.5625 : 1)) + 'cqw;display:' + (v.자막끄기 || opt.자막없음 ? 'none' : 'flex') + ';flex-direction:column;justify-content:flex-end;overflow:hidden;';   // 줄 칸을 잡고 글은 아래 칸부터 채운다
      if (가운데형 && !v.자막끄기) {   // 가운데영상형: 서버(render.js)와 같은 식 — 자막은 영상 칸 안(위·가운데·아래 끝)에 놓이고, 아래는 화면 아래 안전선(78%)을 넘지 않는다
        var 칸위 = 칸상태.위 * H, 칸아래 = 칸상태.아래 * H, 칸여백 = Math.round((칸아래 - 칸위) * 0.05);
        var 자막y = 자막위치 === '위' ? 칸위 + 칸여백 : 자막위치 === '가운데' ? 칸위 + (칸아래 - 칸위) / 2 - box.h / 2 : Math.min(칸아래 - 칸여백, H * 0.78) - box.h;
        sub.style.top = (자막y / H * 100) + '%'; box = Object.assign({}, box, { y: 자막y });
      }
      sub.style.fontFamily = (글꼴들.find(function (g) { return g[0] === v.글꼴; }) || 글꼴들[0])[2];
      var 겉 = 모양겉(v.자막모양); if (헥스.test(v.자막색 || '')) 겉 = Object.assign({}, 겉, { c: v.자막색 });   // 자막 글자색(모양의 색만 덮는다)
      sub.style.fontWeight = 두꺼운글꼴.indexOf(v.글꼴) >= 0 ? '500' : String(겉.w);
      sub.style.color = 겉.c;
      sub.style.webkitTextStroke = 겉.s; sub.style.paintOrder = 'stroke fill'; sub.style.textShadow = 겉.sh || 'none';
      if (띠형) { v = Object.assign({}, v, { 자막모양: '굵은흰' }); }
      sub.textContent = ''; var 글줄 = el('div'); 글줄.style.cssText = 'display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:' + v.줄수 + ';overflow:hidden;width:fit-content;align-self:center;max-width:100%;background:' + (띠형 ? '#e2a23c' : (겉.bg || 'none')) + (띠형 ? ';color:#1a1410;-webkit-text-stroke:0;padding:.3em .6em;width:100%' : ''); sub.appendChild(글줄);
      var 핵 = 핵심들.find(function (h) { return h[0] === v.핵심색; }), 핵색 = 헥스.test(v.핵심색) ? v.핵심색 : (핵 && 핵[2]);
      var 보임샘플 = (v.줄수 === 1 && /[.!?]/.test(샘플)) ? 샘플.slice(0, 샘플.search(/[.!?]/) + 1) : 샘플; var 줄 = 보임샘플.split(/(\s+)/); var 강조 = false;
      var 단어칸 = []; 줄.forEach(function (w, i) { var s = el('span', '', w); if (핵색 && i === 2) s.style.color = 핵색; 글줄.appendChild(s); if (w.trim()) 단어칸.push({ s: s, 처음색: s.style.color }); }); 읽는단어 = 단어칸;
      gbox.textContent = '';
      if (가이드켜짐 && 유튜브안내) RWLayout.가이드(W, H).forEach(function (g) { var d = el('div', 'cz-g'); d.style.cssText = 'left:' + (g.x / W * 100) + '%;top:' + (g.y / H * 100) + '%;width:' + (g.w / W * 100) + '%;height:' + (g.h / H * 100) + '%'; if (g.w < g.h * 0.5) d.classList.add('cz-g-v'); else if (가로) d.classList.add('cz-g-h'); d.appendChild(el('span', '', g.이름)); gbox.appendChild(d); });
      blk.textContent = '';
      var 문제들 = 블록검사(), 블록경고 = [];
      블록목록().forEach(function (b, i) {
        var 글자 = (window.RWPhrase ? RWPhrase.블록글정리(b.글) : String(b.글 || '').trim()); if (!글자 || 문제들[i]) return;
        var px = b.크기 * Math.min(W, H) / 1080, bs = RWLayout.블록상자(W, H, b.위치, px, Math.max(1, Math.ceil([].concat(글자).join('').length * 0.66 * px / (W * 0.9))));
        var d = el('div', 'cz-sub', 글자); d.style.cssText = 'left:' + (bs.cx / W * 100) + '%;top:' + (bs.y / H * 100) + '%;width:' + (bs.w / W * 100) + '%;font-size:' + (b.크기 * 0.8 / 1080 * 100 * (가로 ? 0.5625 : 1)) + 'cqw;font-weight:' + 모양겉(b.모양).w + ';color:' + (헥스.test(b.색 || '') ? b.색 : 모양겉(b.모양).c) + ';-webkit-text-stroke:' + 모양겉(b.모양).s + ';paint-order:stroke fill;text-shadow:' + (모양겉(b.모양).sh || 'none') + ';background:' + (모양겉(b.모양).bg || 'none') + ';font-family:' + (글꼴들.find(function (g) { return g[0] === b.글꼴; }) || 글꼴들[0])[2];
        blk.appendChild(d);
        if (Array.isArray(b.장면)) { d.dataset.scenes = b.장면.join(','); if (!장면보임(b, 편집장)) d.classList.add('cz-off'); }   // 다른 장면의 문구: 편집 화면에서는 흐리게, 결과 화면에서는 그 장면에만
        d.dataset.블록 = String(i); 끌기(d, function (dx, dy) { b.위치.가로 = 한계(b.위치.가로 + dx, 0, 1); if (b.위치.기준 !== '가운데') b.위치.거리 = 한계(b.위치.거리 + (b.위치.기준 === '위' ? dy : -dy), 0, 0.45); }, '문구 ' + (i + 1), function (n, t) { if (t === 'click') 선택하기('블록', i); });
        if (유튜브안내 && RWLayout.가이드(W, H).some(function (g) { return RWLayout.겹침비(bs, g) > 0.1; })) 블록경고.push('문구 ' + (i + 1) + '번이 유튜브가 쓰는 자리와 겹쳐요. 그대로 만들 수 있어요');
      });
      (선택.그림 || []).forEach(function (g, i) {   // 그림 문구: 서버와 같은 자리 규칙(위·아래 = 가장자리에서 거리, 가운데 = 가운데에서 거리만큼 아래)
        var im = el('img', 'cz-ovimg'); im.alt = ''; im.src = g.주소; im.draggable = false; var 위 = g.위치;
        im.style.cssText = 'position:absolute;width:' + (g.폭 * 100) + '%;left:' + (Math.min(1 - g.폭 / 2, Math.max(g.폭 / 2, 위.가로)) * 100) + '%;max-height:100%;opacity:' + (1 - (g.투명 || 0)) + ';' + (위.기준 === '아래' ? 'bottom:' + (위.거리 * 100) + '%;transform:translateX(-50%)' : 위.기준 === '가운데' ? 'top:' + (50 + 위.거리 * 100) + '%;transform:translate(-50%,-50%)' : 'top:' + (위.거리 * 100) + '%;transform:translateX(-50%)');
        if (Array.isArray(g.장면)) { im.dataset.scenes = g.장면.join(','); if (!장면보임(g, 편집장)) im.classList.add('cz-off'); }
        blk.appendChild(im);
        끌기(im, function (dx, dy) { 위.가로 = 한계(위.가로 + dx, 0, 1); if (위.기준 !== '가운데') 위.거리 = 한계(위.거리 + (위.기준 === '위' ? dy : -dy), 0, 0.45); }, '그림 ' + (i + 1));
      });
      warn.textContent = '';
      var 글 = 블록경고;
      if (!opt.자막없음 && 핵색 && 밝기(핵색) < 0.12) 글.push('단어 색이 어두워서 어두운 장면에서는 잘 안 보일 수 있어요');
      if (!opt.자막없음 && v.자막크기 * Math.min(W, H) / 1080 < H * 0.036) 글.push('글자가 작아서 휴대폰에서 읽기 어려울 수 있어요');
      if (!opt.자막없음 && 헥스.test(v.자막색 || '') && 겉.bg) { var 박스 = /^#[0-9a-f]{3}$/i.test(겉.bg) ? '#' + 겉.bg.slice(1).replace(/./g, '$&$&') : (/^#[0-9a-f]{6}$/i.test(겉.bg) ? 겉.bg : '#000000'), 큰 = Math.max(밝기(박스), 밝기(v.자막색)) + 0.05, 작 = Math.min(밝기(박스), 밝기(v.자막색)) + 0.05; if (큰 / 작 < 3) 글.push('자막 글자색이 박스 색과 비슷해서 잘 안 보일 수 있어요'); }
      if (제목형 || 가운데형) { var 띠색 = 헥스.test(v.제목띠색 || '') ? v.제목띠색 : '#15110e', 제글색 = 헥스.test(v.제목글자색 || '') ? v.제목글자색 : '#fff200', 밝 = Math.max(밝기(띠색), 밝기(제글색)) + 0.05, 어 = Math.min(밝기(띠색), 밝기(제글색)) + 0.05; if (밝 / 어 < 3) 글.push('제목 글자색과 띠 색이 비슷해서 제목이 잘 안 보일 수 있어요'); }
      if (!opt.자막없음 && v.읽는효과 && v.읽는효과 !== '끔') { var 읽색 = 헥스.test(v.읽는색 || '') ? v.읽는색 : ((핵심들.find(function (h) { return h[0] === v.읽는색; }) || [])[2] || ''); if (읽색 && 밝기(읽색) < 0.12) 글.push('읽는 글자 색이 어두워서 어두운 장면에서는 잘 안 보일 수 있어요'); }
      var 겹친 = (유튜브안내 ? RWLayout.가이드(W, H) : []).filter(function (g) { return RWLayout.겹침비(box, g) > 0.1; }).map(function (g) { return g.이름; });
      if (!opt.자막없음 && 겹친.length) 글.push('자막이 유튜브가 쓰는 자리(' + 겹친.join('·') + ')와 겹쳐요. 그대로 만들 수 있어요');
      글.forEach(function (t) { warn.appendChild(el('li', '', t)); });
      선택클래스();
    }
    function 기준값() { return 합치기({ 템플릿: 선택.템플릿 }, 종류).값; }   // 슬라이더 가운데 = 템플릿(없으면 기본) 값
    function 블록목록() { return 선택.블록 || (선택.블록 = []); }
    function 그림목록() { return 선택.그림 || (선택.그림 = []); }
    function 장면총수() { return 영상종류 === '쇼츠' ? Math.max(0, Number(T.사진수) || Number(T.장면수) || (Array.isArray(opt.자료) ? opt.자료.length : 0)) : 0; }   // 문구를 장면마다 넣을 때 고를 장면 수(쇼츠만)
    function 장면보임(x, 장) { return !Array.isArray(x.장면) || x.장면.indexOf(장) >= 0; }
    function 블록검사() {   // 블록마다 문제 문구('' = 괜찮음). 서버와 같은 phrase.js 규칙을 쓴다
      var 앞 = [], 결과 = [];
      블록목록().forEach(function (b) {
        var 글 = window.RWPhrase ? RWPhrase.블록글정리(b.글) : String(b.글 || '').trim(), 문제 = '';
        if (글 && window.RWPhrase && (RWPhrase.블록금지됨(글, '광고') || RWPhrase.블록금지됨(앞.concat(글).join(' '), '광고'))) 문제 = '쓸 수 없는 표현이에요 (광고·가격·주소·연락처·계좌 등). 고쳐 주세요';
        else if (글) 앞.push(글);
        결과.push(문제);
      });
      return 결과;
    }
    var 블록다시 = function () {}, 블록색다시 = function () {};   // 만들기() 안의 블록그리기를 가리킨다
    var 제목상태 = null;   // 마지막으로 그린 제목 상자(끌기가 쓴다)
    var 한계 = function (x, a, b) { return Math.min(b, Math.max(a, x)); }, 둘째 = function (x) { return Math.round(x * 100) / 100; };
    // ---------- 요소 선택 (컷을 누르면 아래 칸이 따라가요) ----------
    // 선택 = { 종류, 번호 }. 미리보기 요소는 값을 바꿀 때마다 다시 그려지므로 요소가 아니라 '이름표'로 기억하고, 그릴 때마다 테두리를 다시 입힌다.
    // 선택해도 값은 하나도 바뀌지 않는다: 해당 탭으로 옮기고 그 요소의 색 휠을 열어 줄 뿐이다. 모든 설정은 탭에서 그대로 할 수 있다.
    var 고름 = null, 탭이동 = function () {}, 장면쪽으로 = function () {}, 문구열기훅 = function () {}, 선택줄칩 = {}, 선택알림 = null;
    var 띠있음 = function () { var 보 = 보일화면(); return !가로 && (보 === '제목고정형' || 보 === '가운데영상형'); };
    var 대상표 = {
      '제목띠': { 이름: '제목 띠', 탭: '제목', 가능: function () { return 띠있음(); } },
      '제목글자': { 이름: '제목 글자', 탭: '제목', 가능: function () { return !가로; } },
      '자막': { 이름: '자막', 탭: '자막', 가능: function () { return !v0().자막끄기; } },
      '블록': { 이름: '문구', 탭: '문구', 가능: function (n) { return n < 블록목록().length; } },
      '바깥': { 이름: '위·아래 빈 곳', 탭: '제목', 가능: function () { return 화면 === '가운데영상형' && !가로; } }
    };
    function 선택이름() { return 고름 ? 대상표[고름.종류].이름 + (고름.종류 === '블록' ? ' ' + (고름.번호 + 1) : '') : ''; }
    function 선택하기(종류, 번호, 강제) {
      var t = 대상표[종류]; if (!t || !t.가능(번호)) return;
      var 라벨 = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('aria-label');
      고름 = { 종류: 종류, 번호: 번호 || 0 }; 탭이동(t.탭, 강제); 선택바갱신(); 그리기미리보기();
      if (라벨 && (!document.activeElement || document.activeElement === document.body)) { var 다시 = dlg.querySelector('[aria-label="' + 라벨 + '"]'); if (다시) 다시.focus(); }   // 미리보기를 다시 그리면 포커스를 잃으므로 같은 요소로 되돌린다
      if (선택알림) 선택알림.textContent = '선택: ' + 선택이름();
    }
    function 선택풀기() { if (!고름) return false; 고름 = null; 선택바갱신(); 그리기미리보기(); if (선택알림) 선택알림.textContent = '선택을 풀었어요'; return true; }
    function 선택바갱신() {   // 없어진 대상(구성 전환·블록 삭제)을 고르고 있으면 풀고, 칩의 보임·눌림을 맞춘다
      if (고름 && !대상표[고름.종류].가능(고름.번호)) { 고름 = null; 선택클래스(); if (선택알림) 선택알림.textContent = '선택을 풀었어요'; }
      Object.keys(선택줄칩).forEach(function (k) { if (k === '__해제') return; var c = 선택줄칩[k], 종류 = c.dataset.종류, 번호 = Number(c.dataset.번호 || 0), 가능 = 대상표[종류].가능(번호), 눌림 = !!고름 && 고름.종류 === 종류 && 고름.번호 === 번호, 이쪽 = !dlg.dataset.tab || (dlg.dataset.tab === '글자' ? '자막' : dlg.dataset.tab) === 대상표[종류].탭; c.style.display = 가능 && (이쪽 || 눌림) ? '' : 'none'; c.setAttribute('aria-pressed', String(눌림)); });   // 쪽마다 그 쪽 요소만(제목 = 띠·글자·빈 곳, 자막 = 자막, 문구 = 문구들)
      if (선택줄칩.__해제) 선택줄칩.__해제.style.display = 고름 ? '' : 'none';
    }
    function 선택클래스() {   // 그릴 때마다 호출: 선택한 요소에 주황 테두리 클래스를 다시 입힌다
      [].forEach.call(phone.querySelectorAll('.cz-sel'), function (n) { n.classList.remove('cz-sel'); }); phone.classList.remove('cz-sel-out'); if (!고름) return;
      if (고름.종류 === '제목띠') ttl.classList.add('cz-sel'); else if (고름.종류 === '제목글자') ttx.classList.add('cz-sel'); else if (고름.종류 === '자막') sub.classList.add('cz-sel'); else if (고름.종류 === '바깥') phone.classList.add('cz-sel-out');
      else if (고름.종류 === '블록') { var 대상 = [].slice.call(blk.children).filter(function (n) { return n.dataset.블록 === String(고름.번호); })[0]; if (대상) 대상.classList.add('cz-sel'); }
    }
    // 미리보기 끌기: 눌러서 끌면 색·크기 칸과 같은 값이 바뀐다. 방향키로도 움직인다. 끄는 동안 요소가 다시 그려져도 이어지도록 문서에서 움직임을 듣는다
    function 끌기(요소, 이동, 이름, 눌림) {   // 눌림: 끌지 않고 눌렀다 뗀(클릭) 때 부르는 함수. 움직임이 문턱(5px) 아래면 값은 하나도 바꾸지 않는다
      요소.classList.add('cz-drag'); 요소.tabIndex = 0; 요소.setAttribute('role', 'button'); 요소.setAttribute('aria-label', 이름 + ' (끌거나 방향키로 옮겨요)'); 요소.style.pointerEvents = 'auto';
      요소.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return; e.preventDefault(); var 이전x = e.clientX, 이전y = e.clientY, 시작x = e.clientX, 시작y = e.clientY, 움직였음 = false;
        function 움직임(m) { if (!움직였음) { if (Math.abs(m.clientX - 시작x) < 5 && Math.abs(m.clientY - 시작y) < 5) return; 움직였음 = true; phone.classList.add('cz-dragging'); } var r = phone.getBoundingClientRect(); 이동((m.clientX - 이전x) / r.width, (m.clientY - 이전y) / r.height); 이전x = m.clientX; 이전y = m.clientY; 그리기미리보기(); 눌림갱신(); }
        function 끝(ev) { document.removeEventListener('pointermove', 움직임); document.removeEventListener('pointerup', 끝); document.removeEventListener('pointercancel', 끝); phone.classList.remove('cz-dragging'); 끌기중단 = null; if (!움직였음) { if (눌림 && !(ev && ev.type === 'pointercancel')) 눌림(요소, 'click'); return; } 끌기정리(); 블록다시(); 갱신(); }
        끌기중단 = function () { document.removeEventListener('pointermove', 움직임); document.removeEventListener('pointerup', 끝); document.removeEventListener('pointercancel', 끝); 끌기중단 = null; };
        document.addEventListener('pointermove', 움직임); document.addEventListener('pointerup', 끝); document.addEventListener('pointercancel', 끝);
      });
      요소.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && 눌림) { e.preventDefault(); e.stopPropagation(); 눌림(요소, 'click'); return; } var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); 이동(d[0] * 0.01, d[1] * 0.01); 끌기정리(); 블록다시(); 갱신(); var 다시찾기 = dlg.querySelector('[aria-label="' + 이름 + ' (끌거나 방향키로 옮겨요)"]'); if (다시찾기 && document.activeElement !== 다시찾기) 다시찾기.focus(); });   // 다시 그려진 요소로 포커스를 돌려 방향키를 이어서 누를 수 있게
    }
    function 끌기정리() {   // 끌기가 끝나면 값을 반올림하고, 기본값과 같으면 지워서 건드리지 않은 것으로 되돌린다
      [['제목가로', 0.5, 100], ['자막가로', 0.5, 100], ['제목높이', 0.184, 1000]].forEach(function (k) { var x = 선택[k[0]]; if (x === undefined) return; x = Math.round(x * k[2]) / k[2]; if (Math.abs(x - k[1]) < (k[0] === '제목높이' ? 0.003 : 0.005)) delete 선택[k[0]]; else 선택[k[0]] = x; });
      if (선택.제목세로 !== undefined && 제목상태) { var 세 = Math.round(선택.제목세로 * 1000) / 1000; if (Math.abs(세 - 제목상태.기본세로) < 0.004) delete 선택.제목세로; else 선택.제목세로 = 세; }
      if (선택.자막거리 !== undefined) { var 기본 = 자막위치 === '위' ? (가로 ? 0.07 : 0.13) : (가로 ? 0.07 : 0.22), d = Math.round(선택.자막거리 * 100) / 100; if (Math.abs(d - 기본) < 0.005) delete 선택.자막거리; else 선택.자막거리 = d; }
      블록목록().forEach(function (b) { b.위치.가로 = Math.round(b.위치.가로 * 100) / 100; b.위치.거리 = Math.round(b.위치.거리 * 100) / 100; });
    }
    var 끌기중단 = null;
    function 자막이동(dx, dy) {
      var v = 합치기(선택, 종류).값; if (v.자막끄기) return;
      if (자막위치 !== '가운데' && 화면 !== '가운데영상형') { var 기준 = 자막위치 === '위' ? (가로 ? 0.07 : 0.13) : (가로 ? 0.07 : 0.22), d = v.자막거리 !== undefined ? v.자막거리 : 기준; 선택.자막거리 = 한계(d + (자막위치 === '위' ? dy : -dy), 0, 0.45); }
      var 반 = 한계((v.줄길이 || 0.76) / 2, 0.25, 0.5); 선택.자막가로 = 한계((v.자막가로 !== undefined ? v.자막가로 : 0.5) + dx, 반, 1 - 반);   // 자막 상자는 화면 안에 갇히므로 갈 수 있는 범위만 쓴다
    }
    function 제목이동(dx, dy) {
      var v = 합치기(선택, 종류).값, t = 제목상태; if (!t) return;
      var 지금 = v.제목세로 !== undefined ? v.제목세로 : t.기본세로; 선택.제목세로 = 한계(지금 + dy, t.세로범위[0], t.세로범위[1]); delete 선택.제목위;   // 글자는 띠 안(맨 위 ~ 맨 아래)에서 자유롭게 옮긴다
      var 반폭 = 한계((t.폭 / 2 + W * 0.02) / W, 0, 0.5); 선택.제목가로 = 한계((v.제목가로 !== undefined ? v.제목가로 : 0.5) + dx, 반폭, 1 - 반폭);
    }
    function 칸이동(dx, dy) { var v = 합치기(선택, 종류).값; 선택.가운데아래 = Math.round(한계((typeof v.가운데아래 === 'number' ? Math.max(칸상태.위 + 0.12, v.가운데아래) : 칸상태.아래) + dy, 칸상태.위 + 0.12, 0.9) * 1000) / 1000; }
    function 띠이동(dx, dy) { var v = 합치기(선택, 종류).값, h = 한계((v.제목높이 !== undefined ? v.제목높이 : 0.184) + dy, 0.1, 0.3); 선택.제목높이 = h; }
    var 읽는단어 = [], 읽는타이머 = [];
    function 읽기멈춤() { 읽는타이머.forEach(clearTimeout); 읽는타이머 = []; }
    function 읽기재생() {   // 읽는 글자 효과 미리보기: 샘플 문장을 단어마다 차례로 칠한다. 한 번 보여 주고 멈춘다
      읽기멈춤(); var v = 합치기(선택, 종류).값, 효과 = v.읽는효과 || '끔'; 읽는단어.forEach(function (d) { d.s.style.color = d.처음색; d.s.style.transform = ''; d.s.style.display = ''; });
      if (효과 === '끔') return;
      var 색 = 헥스.test(v.읽는색 || '') ? v.읽는색 : ((핵심들.find(function (h) { return h[0] === v.읽는색; }) || [])[2] || '#ffe14d');
      var 움직임 = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches), 한단어 = 380;
      읽는단어.forEach(function (d, i) {
        읽는타이머.push(setTimeout(function () { d.s.style.color = 색; if (움직임 && 효과.indexOf('커') >= 0) { d.s.style.display = 'inline-block'; d.s.style.transform = 'scale(1.12)'; } if (움직임 && 효과.indexOf('튀') >= 0) { d.s.style.display = 'inline-block'; d.s.style.transformOrigin = '50% 100%'; d.s.style.transform = 'scale(1.04,1.24)'; } }, 250 + i * 한단어));
        읽는타이머.push(setTimeout(function () { d.s.style.color = d.처음색; d.s.style.transform = ''; }, 250 + (i + 1) * 한단어));
      });
    }
    var 지난읽기 = '';
    function 갱신() { 그리기미리보기(); 눌림갱신(); var v = 합치기(선택, 종류).값, 서명 = (v.읽는효과 || '') + '|' + (v.읽는색 || ''); if (서명 !== 지난읽기) { 지난읽기 = 서명; 읽기재생(); } }   // 효과·색을 바꾼 순간에만 처음부터 한 번 재생
    다시.addEventListener('click', 읽기재생);
    function 재생멈춤() { 재생중 = false; if (재생틀) cancelAnimationFrame(재생틀); 재생틀 = 0; 재생버튼.textContent = '▶'; 재생버튼.setAttribute('aria-label', '재생'); }
    function 재생시작() {
      var 총 = Number(T.길이초) > 0 ? Number(T.길이초) : (영상종류 === '쇼츠' ? 30 : 1800), 훑기 = Math.min(총, 20);   // 긴 영상은 20초에 훑어 본다
      if (머리비 >= 0.999) 위치옮김(0);
      재생중 = true; 재생버튼.textContent = '⏸'; 재생버튼.setAttribute('aria-label', '멈춤'); 재생전 = 0; 재생장시작 = performance.now();
      var 틱 = function (now) { if (!재생중) return; if (!재생전) 재생전 = now; var 다 = Math.min(0.1, (now - 재생전) / 1000); 재생전 = now; var 다음 = 머리비 + 다 / 훑기; 위치옮김(다음); if ((합치기(선택, 종류).값.읽는효과 || '끔') !== '끔') 결과갱신(); if (다음 >= 1) { 재생멈춤(); return; } 재생틀 = requestAnimationFrame(틱); };
      재생틀 = requestAnimationFrame(틱);
    }
    재생버튼.addEventListener('click', function () { if (재생중) 재생멈춤(); else 재생시작(); });
    처음버튼.addEventListener('click', function () { 재생멈춤(); 위치옮김(0); }); 끝버튼.addEventListener('click', function () { 재생멈춤(); 위치옮김(1); });
    var 눌림목록 = [];
    function 눌림갱신() { 눌림목록.forEach(function (f) { f(); }); 값표시(); }
    function 채움(sl) {   // 가운데가 기본인 슬라이더는 가운데에서 좌우로 색이 채워진다(리졸브처럼). 한쪽 끝이 기본인 슬라이더는 그대로 둔다
      var a = Number(sl.min), b = Number(sl.max); if (!(a === -b || (a === 0 && b === 100))) return;
      sl.classList.add('cz-bi'); var p = (Number(sl.value) - a) / (b - a) * 100; sl.style.setProperty('--a', Math.min(50, p) + '%'); sl.style.setProperty('--b', Math.max(50, p) + '%');
      if (!sl.__bi) { sl.__bi = 1; sl.addEventListener('input', function () { 채움(sl); }); }
    }
    function 숫자다루기(sl, 숫자, 이름, 되돌림) {   // 리졸브처럼: 이름·숫자를 좌우로 끌면 값이 바뀌고, 두 번 누르면 처음 값, 숫자를 한 번 누르면 직접 입력
      var 바꿈 = function (n) { var a = Number(sl.min), z = Number(sl.max), st = Number(sl.step) || 1; n = Math.min(z, Math.max(a, Math.round(n / st) * st)); if (String(n) === sl.value) return; sl.value = String(n); sl.dispatchEvent(new Event('input', { bubbles: true })); };
      var 대기 = 0;
      var 끌기시작 = function (손잡이, 눌러입력) {
        손잡이.classList.add('cz-scrub'); 손잡이.addEventListener('dblclick', function (e) { e.preventDefault(); clearTimeout(대기); 되돌림(); });
        손잡이.addEventListener('pointerdown', function (e) {
          if (e.button) return; var x0 = e.clientX, v0 = Number(sl.value), 움직임 = false, 폭 = Math.max(1, Number(sl.max) - Number(sl.min));
          var 이동 = function (ev) { var dx = ev.clientX - x0; if (!움직임 && Math.abs(dx) < 4) return; 움직임 = true; 바꿈(v0 + dx * 폭 / 240); };
          var 끝 = function () { document.removeEventListener('pointermove', 이동); document.removeEventListener('pointerup', 끝); document.removeEventListener('pointercancel', 끝); if (움직임) sl.dispatchEvent(new Event('change', { bubbles: true })); else if (눌러입력) { clearTimeout(대기); 대기 = setTimeout(입력열기, 380); } };
          document.addEventListener('pointermove', 이동); document.addEventListener('pointerup', 끝); document.addEventListener('pointercancel', 끝);
        });
      };
      var 입력열기 = function () {
        var i = el('input', 'cz-numin'); i.type = 'number'; i.min = sl.min; i.max = sl.max; i.step = sl.step || '1'; i.value = sl.value; i.setAttribute('aria-label', (이름 ? 이름.textContent : '') + ' 숫자로 입력'); 숫자.style.display = 'none'; 숫자.parentNode.insertBefore(i, 숫자); i.focus(); i.select();
        var 닫음 = false, 마침 = function (적용, 출처) { if (닫음) return; 닫음 = true; if (적용 && i.value !== '' && isFinite(Number(i.value))) { 바꿈(Number(i.value)); sl.dispatchEvent(new Event('change', { bubbles: true })); } i.remove(); 숫자.style.display = ''; if (출처 !== 'blur') 숫자.focus(); };
        i.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); 마침(true); } else if (e.key === 'Escape') { e.preventDefault(); 마침(false); } });
        i.addEventListener('blur', function () { 마침(true, 'blur'); });
      };
      if (이름) 끌기시작(이름, false); 숫자.tabIndex = 0; 숫자.setAttribute('role', 'button'); 숫자.title = '끌어서 조절 · 눌러서 입력 · 두 번 누르면 처음 값'; 숫자.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); 입력열기(); } }); 끌기시작(숫자, true);
    }
    function 값표시() {   // 슬라이더마다 숫자와 '처음 값으로' 버튼을 붙인다(가운데가 기본). 되돌리기는 건드리지 않은 상태로 돌아간다
      body.querySelectorAll('.cz-row input[type=range]:not(.cz-cw-v)').forEach(function (sl) {   // 색 휠의 밝기 막대는 숫자·되돌리기를 따로 갖는다(휠 안)
        if (!sl.__o) {
          var o = el('output', 'cz-val'), b = el('button', 'cz-rst', '↺'); b.type = 'button'; b.title = '처음 값으로'; b.setAttribute('aria-label', '처음 값으로 되돌리기');
          var 되돌림 = function () { if (sl.__reset) sl.__reset(); else { sl.value = '0'; sl.dispatchEvent(new Event('input', { bubbles: true })); sl.dispatchEvent(new Event('change', { bubbles: true })); } };
          b.addEventListener('click', 되돌림);
          숫자다루기(sl, o, sl.parentNode.querySelector('label'), 되돌림);
          sl.parentNode.appendChild(o); sl.parentNode.appendChild(b); sl.__o = o;
          sl.addEventListener('input', function () { var v = Number(sl.value); o.textContent = Number(sl.min) < 0 ? (v > 0 ? '+' : '') + v : String(v); });
        }
        var v = Number(sl.value); sl.__o.textContent = Number(sl.min) < 0 ? (v > 0 ? '+' : '') + v : String(v);
        채움(sl);
      });
    }

    var 카드그림 = { '화면 구성': 'M7 3h10a2 2 0 012 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2zM9 9h6v6H9z', '영상 제작 방식': 'M4 6h16v12H4zM8 6v12M16 6v12M4 10h4M4 14h4M16 10h4M16 14h4', '문구가 보이는 시간': 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z', '자막 방식': 'M5 7h14M5 12h14M5 17h9', '모양 고르기': 'M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4zM18 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z', '제목 설정': 'M5 6h14M12 6v13M9 19h6', '자막 글자 모양': 'M4 7h16v10H4zM8 12h8M10 15h4', '읽는 글자 효과': 'M4 18l5-5 4 4 7-9M4 6h6', '자막 크기와 줄': 'M5 7h14M5 12h10M5 17h14', '자막 위치': 'M12 21s-6-5.2-6-10a6 6 0 0112 0c0 4.8-6 10-6 10zM12 11.5a1.8 1.8 0 100-3.6 1.8 1.8 0 000 3.6z', '문구': 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7' };
    function 카드(제목, 작은글, 탭) {
      var c = el('section', 'cz-card'); c.dataset.tab = 탭 || '*'; /* '*' = 모든 탭에서 보이는 카드(모양 고르기) */ var top = el('div', 'cz-ch'); var ic = el('i', 'cz-ico'); ic.setAttribute('aria-hidden', 'true');
      ic.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + (카드그림[제목 === '문구·로고' ? '문구' : 제목] || 'M5 12h14') + '"/></svg>'; top.appendChild(ic);
      var h = el('h3', '', 제목); if (작은글) h.appendChild(el('small', '', 작은글)); top.appendChild(h);
      var 화살 = el('span', 'cz-chev', '⌄'); 화살.setAttribute('aria-hidden', 'true'); top.appendChild(화살); top.setAttribute('role', 'button'); top.tabIndex = 0; top.setAttribute('aria-expanded', 'true'); top.title = '눌러서 접고 펴기';   // 카드 머리를 누르면 접힌다(편집기 패널처럼)
      var 접기 = function () { var 닫음 = c.classList.toggle('cz-fold'); top.setAttribute('aria-expanded', String(!닫음)); };
      top.addEventListener('click', 접기); top.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); 접기(); } });
      c.appendChild(top); body.appendChild(c); return c;
    }
    function 칩묶음(c, 목록, 읽기, 쓰기, 이름) {
      var wrap = el('div', 'cz-chips'); wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', 이름);
      목록.forEach(function (it) { var b = el('button', 'cz-chip', it[1]); b.type = 'button'; b.addEventListener('click', function () { 쓰기(it[0]); 갱신(); }); wrap.appendChild(b); 눌림목록.push(function () { b.setAttribute('aria-pressed', String(읽기() === it[0])); }); });
      c.appendChild(wrap);
    }

    // ===== 타임라인(읽기 전용): 앞 단계에서 정한 길이·사진·소리·자막 방식을 리졸브의 트랙처럼 보여 준다. 길이에 따라 눈금과 트랙이 달라진다 =====
    var 영상종류 = 종류 === '야담' ? '야담' : (종류 === '수면' ? '수면' : '쇼츠');
    var T = opt.타임라인 || {};
    function 시간글(초) { 초 = Math.round(초); if (초 >= 3600) { var h = Math.floor(초 / 3600), m = Math.round((초 % 3600) / 60); if (m === 60) { h += 1; m = 0; } return h + '시간' + (m ? ' ' + m + '분' : ''); } if (초 >= 60) { var mm = Math.floor(초 / 60), ss = 초 % 60; return ss ? mm + ':' + (ss < 10 ? '0' : '') + ss : mm + '분'; } return 초 + '초'; }
    function 눈금간격(초) { var 후보 = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200]; for (var i = 0; i < 후보.length; i++) if (초 / 후보[i] <= 10) return 후보[i]; return 7200; }
    var 잠금 = {}, 잠금아이콘 = '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><rect x="2" y="5.5" width="8" height="5.5" rx="1" fill="currentColor"/><path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';   // 트랙 잠금: 그 트랙의 편집(자르기·끌기·지우기·넣기)만 막는다. 화면·결과에는 영향이 없다
    function 잠김(t) { return !!잠금[t]; }
    var 효과끄기전 = null;   // 효과음 트랙을 끄기 직전의 값(개별로 꺼 둔 전환을 켤 때 그대로 살리려고)
    var 끔아이콘 = '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><circle cx="6" cy="6" r="4.3" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M3 9L9 3" stroke="currentColor" stroke-width="1.3"/></svg>', 제목끄기전 = 'all';   // 트랙 끔: 실제 결과가 바뀌는 설정(제목 숨기기 · 자막 끄기 · 자동 효과음 끄기)과 같은 값을 바꾼다
    function 효과전환수() { var S = 효과음설정(); return Math.min(Math.max(0, (클립목록.length || 1) - 1), S.최대); }
    function 끔가능(t) { return 영상종류 === '쇼츠' && ((t === '제목' && 문구시간쓰기 && 종류 !== '상품쇼츠' && !가로) || t === '자막' || (t === '효과음' && 효과음설정().켜짐 && 효과전환수() >= 1)); }
    function 끔상태(t) { if (t === '제목') return 문구시간 === 'hide'; if (t === '자막') return !!v0().자막끄기; var n = 효과전환수(); if (n < 1) return false; for (var e = 1; e <= n; e++) if (!효과음값(e).끔) return false; return true; }
    function 트랙끔(t, 끔) {
      if (잠김(t)) { 잠긴알림(t); return; } var 다시함, 되돌림;
      if (t === '제목') {
        var 전시간 = 문구시간; if (끔 && 문구시간 !== 'hide') 제목끄기전 = 문구시간; var 후시간 = 끔 ? 'hide' : 제목끄기전;
        다시함 = function () { 문구시간 = 후시간; 갱신(); 타임라인그리기(); }; 되돌림 = function () { 문구시간 = 전시간; 갱신(); 타임라인그리기(); };
      } else if (t === '자막') {
        var 전값 = 선택.자막끄기, 새로고침 = function () { 갱신(); 타임라인그리기(); 속성키 = ''; 편집고르기(편집장); };
        다시함 = function () { if (끔) 선택.자막끄기 = true; else delete 선택.자막끄기; 새로고침(); }; 되돌림 = function () { if (전값) 선택.자막끄기 = 전값; else delete 선택.자막끄기; 새로고침(); };
      } else {
        var 옛 = 선택.효과음 ? JSON.parse(JSON.stringify(선택.효과음)) : undefined, 복귀 = 끔 ? null : 효과끄기전, 적용 = function (v) { if (v && Object.keys(v).length) 선택.효과음 = v; else delete 선택.효과음; 속성키 = ''; 타임라인그리기(); };
        다시함 = function () { if (!끔 && 복귀) { 적용(JSON.parse(JSON.stringify(복귀.v || {}))); return; } if (끔) 효과끄기전 = { v: 옛 }; var 새 = JSON.parse(JSON.stringify(옛 || {})), n = 효과전환수(); for (var e = 1; e <= n; e++) { var 설 = Object.assign({}, 새[e] || {}); if (끔) 설.끔 = true; else delete 설.끔; if (Object.keys(설).length) 새[e] = 설; else delete 새[e]; } 적용(새); }; 되돌림 = function () { 적용(옛 ? JSON.parse(JSON.stringify(옛)) : undefined); };
      }
      다시함(); 기록하기({ 이름: t + (끔 ? ' 끔' : ' 켬'), undo: 되돌림, redo: 다시함 }); 알리기(t + (끔 ? ' 트랙을 껐어요 · 결과에서도 빠져요' : ' 트랙을 켰어요'));
    }
    function 가장원복() { var g = 끌가장; 끌가장 = null; if (!g) return; if (g.종류 !== '제목') opt.구간바꿈(g.i, g.s0, g.e0); }   // 제목은 놓을 때 정하므로 되돌릴 값이 없다(막대는 다시 그려진다)   // 끌던 가장자리를 원래 값으로
    function 잠긴알림(t) { 알리기(t + ' 트랙이 잠겨 있어요 · 줄 왼쪽 자물쇠로 풀어요'); return true; }
    function 잠글수있음(t) { return (t === '영상' && 편집가능()) || (영상종류 === '쇼츠' && (t === '제목' || t === '효과음' || (t === '자막' && 대본켜짐()))); }
    var 트랙그림 = (function () { var 음 = 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0', 글 = 'M5 7V5h14v2M12 5v14M9 19h6', 그 = 'M3 5h18v14H3zM8 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 16l-5-5-8 8';
      return { '제목': 글, '문구': 글, '영상': 그, '장면': 그, '겹침': 'M8 8h12v12H8zM16 8V4H4v12h4', '자막': 'M3 6h18v12H3zM7 14h4M13 14h4', '소리': 음, '음악': 음, '배경음': 음, '효과음': 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6', '원래 소리': 'M3 5h18v14H3zM10 9.5l4.5 2.5-4.5 2.5z' }; })();
    function 트랙줄(이름, 칸) { var 줄 = el('div', 'cz-trk'), 이름칸 = el('span', 'cz-trk-n', 이름); 줄.appendChild(이름칸); 줄.dataset.t = 이름;
      if (트랙그림[이름]) 이름칸.insertAdjacentHTML('afterbegin', '<svg class="cz-trk-i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + 트랙그림[이름] + '"/></svg>');
      if (잠글수있음(이름)) { 이름칸.classList.add('cz-trk-n-l'); var 잠 = el('button', 'cz-trk-lock'); 잠.type = 'button'; 잠.innerHTML = 잠금아이콘; 잠.title = 이름 + ' 트랙 잠금 · 잠그면 이 줄은 고칠 수 없어요'; 잠.setAttribute('aria-label', 이름 + ' 트랙 잠금'); 잠.setAttribute('aria-pressed', String(잠김(이름))); 줄.classList.toggle('cz-locked', 잠김(이름));
        잠.addEventListener('click', function () { 잠금[이름] = !잠금[이름]; 잠.setAttribute('aria-pressed', String(잠김(이름))); 줄.classList.toggle('cz-locked', 잠김(이름)); 알리기(이름 + ' 트랙을 ' + (잠김(이름) ? '잠갔어요' : '풀었어요')); if (이름 === '영상' || 이름 === '효과음') { 속성키 = ''; 편집고르기(편집장); } else if (이름 === '제목') 눌림갱신(); }); 이름칸.appendChild(잠); }
      if (끔가능(이름)) { 이름칸.classList.add('cz-trk-n-l'); var 끔단추 = el('button', 'cz-trk-lock cz-trk-mute'); 끔단추.type = 'button'; 끔단추.innerHTML = 끔아이콘; var 켜짐끔 = 끔상태(이름); 끔단추.title = 이름 + ' 끔 · 끄면 결과에서도 빠져요'; 끔단추.setAttribute('aria-label', 이름 + ' 끔'); 끔단추.setAttribute('aria-pressed', String(켜짐끔)); 줄.classList.toggle('cz-muted', 켜짐끔); 끔단추.addEventListener('click', function () { 트랙끔(이름, !끔상태(이름)); }); 이름칸.appendChild(끔단추); }
      var 레인 = el('div', 'cz-lane'); 줄.appendChild(레인); tl.appendChild(줄); return 레인; }
    function 조각(레인, 시작, 끝, 길이, 글, 클래스, 배경) { var p = el('i', 'cz-seg' + (클래스 ? ' ' + 클래스 : '')); p.style.left = (시작 / 길이 * 100) + '%'; p.style.width = Math.max(0.3, (끝 - 시작) / 길이 * 100) + '%'; if (글) p.appendChild(el('span', '', 글)); if (배경) p.style.backgroundImage = 'url("' + 배경 + '")'; 레인.appendChild(p); return p; }
    function 분초(초) { var m = Math.floor(초 / 60), r = 초 - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); }
    var 속성키 = '', 속성탭 = '영상', 편집영상 = null, 목고르기 = null, 목소리값 = String(opt.목소리값 || ''), 목소리성별 = opt.목소리성별 === '여' ? '여' : '남';   // 목고르기: 속성 → 소리의 목소리 고르기 화면   // 속성탭: 고른 탭(장면을 바꿔도 남음) · 편집영상: 편집 화면에서 재생 중인 영상 요소
    // ── 장면 변형(크기·위치·회전): 선택.장면별[장].변형 = { 크기 0.5~2, 가로 -0.5~0.5(+ 오른쪽), 세로 -0.5~0.5(+ 위), 회전 -180~180 }. 렌더 서버 render.js 변형정리와 같은 뜻
    function 변형값(장) { var v = 선택.장면별 && 선택.장면별[장] && 선택.장면별[장].변형; return v && typeof v === 'object' ? { 크기: Number(v.크기) || 1, 가로: Number(v.가로) || 0, 세로: Number(v.세로) || 0, 회전: Number(v.회전) || 0, 왼: Number(v.왼) || 0, 오: Number(v.오) || 0, 위: Number(v.위) || 0, 아래: Number(v.아래) || 0 } : null; }
    function 기본변형() { return { 크기: 1, 가로: 0, 세로: 0, 회전: 0, 왼: 0, 오: 0, 위: 0, 아래: 0 }; }
    function 변형클립(장, 요소) {   // 변형된 요소를 원래 칸(변형 전 자기 상자) 안으로만 보이게: 칸 모서리를 요소 안쪽 좌표로 되돌려 polygon 으로
      var v = 변형값(장); if (!(영상종류 === '쇼츠' || 분위기편()) || !v || !요소) return ''; var 자름 = v.왼 || v.오 || v.위 || v.아래; if (!변형css(장) && !자름) return ''; var w = 요소.offsetWidth || 1, h = 요소.offsetHeight || 1, a = -v.회전 * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), tx = v.가로 * w, ty = -v.세로 * h;
      var 다각 = [[0, 0], [w, 0], [w, h], [0, h]].map(function (p) { var x = p[0] - w / 2 - tx, y = p[1] - h / 2 - ty; return [(x * cs - y * sn) / v.크기 + w / 2, (x * sn + y * cs) / v.크기 + h / 2]; });
      if (자름) {   // 자르기 사각형으로 한 번 더 자른다(서버: 크기·회전 전에 crop)
        var 면 = [[0, v.왼 * w], [1, (1 - v.오) * w], [2, v.위 * h], [3, (1 - v.아래) * h]];
        면.forEach(function (f) { var 안 = function (p) { return f[0] === 0 ? p[0] >= f[1] : f[0] === 1 ? p[0] <= f[1] : f[0] === 2 ? p[1] >= f[1] : p[1] <= f[1]; }, 만남 = function (a, b) { var t = f[0] < 2 ? (f[1] - a[0]) / ((b[0] - a[0]) || 1e-9) : (f[1] - a[1]) / ((b[1] - a[1]) || 1e-9); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, 새 = [];
          다각.forEach(function (c2, i2) { var p2 = 다각[(i2 + 다각.length - 1) % 다각.length]; if (안(c2)) { if (!안(p2)) 새.push(만남(p2, c2)); 새.push(c2); } else if (안(p2)) 새.push(만남(p2, c2)); }); 다각 = 새; });
        if (!다각.length) return 'polygon(0 0, 0 0, 0 0)';
      }
      return 'polygon(' + 다각.map(function (p) { return (p[0] / w * 100).toFixed(2) + '% ' + (p[1] / h * 100).toFixed(2) + '%'; }).join(', ') + ')';
    }
    function 분위기편() { return 영상종류 === '수면' && opt.사진별 === true; }   // 분위기 영상의 내 사진: 크기·위치·효과음도 고른다
    function 변형css(장) { if (!(영상종류 === '쇼츠' || 분위기편())) return ''; var v = 변형값(장); if (!v || (v.크기 === 1 && !v.가로 && !v.세로 && !v.회전)) return ''; return 'translate(' + (v.가로 * 100) + '%,' + (-v.세로 * 100) + '%) rotate(' + v.회전 + 'deg) scale(' + v.크기 + ')'; }
    var 변형틀 = el('div', 'cz-tfbox'); 변형틀.style.display = 'none'; 변형틀.setAttribute('aria-hidden', 'true');   // 편집 화면의 그림 테두리: 안쪽을 끌면 위치, 모서리를 끌면 크기(속성 → 영상 → 변형과 같은 값)
    var 변형판 = el('i', 'cz-tfmove'); 변형틀.appendChild(변형판);   // 끌어서 옮기는 면(영상 장면이면 아래 조작 단추 자리는 비워 둔다)
    ['nw', 'ne', 'sw', 'se'].forEach(function (k) { var h = el('i', 'cz-tfk cz-tfk-' + k); h.dataset.k = k; 변형틀.appendChild(h); });
    var 변형바뀜 = null, 변형끌었음 = false;   // 변형끌었음: 방금 끌었으면 그 클릭은 선택으로 넘기지 않는다   // 속성 칸이 열려 있으면 페이더 숫자를 따라 바꾸는 함수
    function 변형쓰기(장, 새, 기록) {   // 새: {크기,가로,세로,회전} 또는 null(기본). 기록: 되돌리기에 남길지
      var 전 = 선택.장면별 && 선택.장면별[장] && 선택.장면별[장].변형 ? JSON.parse(JSON.stringify(선택.장면별[장].변형)) : undefined;
      var 정리 = function (v) { if (!v) return undefined; var o = {}; if (Math.abs(v.크기 - 1) > 0.004) o.크기 = Math.round(v.크기 * 1000) / 1000; if (Math.abs(v.가로) > 0.002) o.가로 = Math.round(v.가로 * 1000) / 1000; if (Math.abs(v.세로) > 0.002) o.세로 = Math.round(v.세로 * 1000) / 1000; if (Math.abs(v.회전) > 0.05) o.회전 = Math.round(v.회전 * 10) / 10; ['왼', '오', '위', '아래'].forEach(function (k) { if ((v[k] || 0) > 0.002) o[k] = Math.round(v[k] * 1000) / 1000; }); return Object.keys(o).length ? o : undefined; };
      var 뒤 = 정리(새), 넣기 = function (v) { var 모두 = Object.assign({}, 선택.장면별 || {}), 이것 = Object.assign({}, 모두[장] || {}); if (v === undefined) delete 이것.변형; else 이것.변형 = JSON.parse(JSON.stringify(v)); if (Object.keys(이것).length) 모두[장] = 이것; else delete 모두[장]; if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별; 그리기미리보기(); if (변형바뀜 && 편집장 === 장) 변형바뀜(); };
      넣기(뒤); if (기록 && JSON.stringify(전) !== JSON.stringify(뒤)) 기록하기({ 이름: '변형', undo: function () { 넣기(전); }, redo: function () { 넣기(뒤); } });
      return 전;
    }
    function 변형틀맞춤() {
      var 보임 = 영상종류 === '쇼츠' && Array.isArray(opt.자료) && opt.자료.length > 0 && !가로; 변형틀.style.display = 보임 ? 'block' : 'none'; if (!보임) return;
      var 원 = ctr.style.display !== 'none' ? ctr : bg; ['top', 'left', 'width', 'height'].forEach(function (k) { 변형틀.style[k] = 원.style[k] || (원 === ctr ? getComputedStyle(ctr)[k] : ''); }); var 틀v = 변형값(편집장); 변형틀.style.transform = 변형css(편집장) ? 'translate(' + (틀v.가로 * 100) + '%,' + (-틀v.세로 * 100) + '%) rotate(' + 틀v.회전 + 'deg) scale(' + Math.min(1, 틀v.크기) + ')' : '';   // 틀은 1배까지(크게 해도 모서리를 잡을 수 있게)
      변형판.style.bottom = 편집영상 ? '44px' : '0'; if (변형틀.nextSibling !== gbox) phone.insertBefore(변형틀, gbox);   // 영상보다 위, 안내선보다 아래
    }
    (function () {   // 끌기: 안쪽 = 위치, 모서리 = 크기(가운데에서 거리 비율). 놓을 때 한 번만 되돌리기에 남긴다
      var 시작 = null;
      변형틀.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); var r = 변형틀.getBoundingClientRect(), 박 = (ctr.style.display !== 'none' ? ctr : bg), 칸r = { w: 박.offsetWidth || 1, h: 박.offsetHeight || 1 };
        var v = 변형값(편집장) || 기본변형(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        시작 = { 장: 편집장, 움직임: false, x: e.clientX, y: e.clientY, v: v, 칸: 칸r, 모서리: !!e.target.dataset.k, 거리: Math.max(8, Math.hypot(e.clientX - cx, e.clientY - cy)), cx: cx, cy: cy, 전: 선택.장면별 && 선택.장면별[편집장] && 선택.장면별[편집장].변형 ? JSON.parse(JSON.stringify(선택.장면별[편집장].변형)) : undefined };
        try { 변형틀.setPointerCapture(e.pointerId); } catch (x) {}
      });
      변형틀.addEventListener('pointermove', function (e) {
        if (!시작) return; if (Math.abs(e.clientX - 시작.x) + Math.abs(e.clientY - 시작.y) > 3) 시작.움직임 = true; if (!시작.움직임) return; var v = Object.assign({}, 시작.v), 한 = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
        if (시작.모서리) v.크기 = 한(시작.v.크기 * Math.hypot(e.clientX - 시작.cx, e.clientY - 시작.cy) / 시작.거리, 0.5, 2);
        else { v.가로 = 한(시작.v.가로 + (e.clientX - 시작.x) / 시작.칸.w, -0.5, 0.5); v.세로 = 한(시작.v.세로 - (e.clientY - 시작.y) / 시작.칸.h, -0.5, 0.5); }
        변형쓰기(시작.장, v, false);
      });
      var 끝 = function () { if (!시작) return; var 장 = 시작.장, 지금 = 선택.장면별 && 선택.장면별[장] && 선택.장면별[장].변형, 전 = 시작.전; 변형끌었음 = 시작.움직임; 시작 = null; var 뒤 = 지금 ? JSON.parse(JSON.stringify(지금)) : undefined;
        if (JSON.stringify(전) !== JSON.stringify(뒤)) 기록하기({ 이름: '변형', undo: function () { 변형쓰기(장, 전 ? Object.assign(기본변형(), 전) : null, false); }, redo: function () { 변형쓰기(장, 뒤 ? Object.assign(기본변형(), 뒤) : null, false); } }); };
      변형틀.addEventListener('pointerup', 끝); 변형틀.addEventListener('pointercancel', 끝);
    })();
    function 편집영상맞춤() { if (!편집영상) return; var 원 = ctr.style.display !== 'none' ? ctr : bg; ['top', 'left', 'width', 'height'].forEach(function (k) { 편집영상.style[k] = 원.style[k] || (원 === ctr ? getComputedStyle(ctr)[k] : ''); }); }   // 영상은 보이는 그림 칸(제목 띠 아래·줄어든 폭, 가운데영상형이면 가운데 칸)과 같은 자리에
    // ── 효과음(쇼츠): 렌더링(Queue처리 v38)과 같은 규칙. 장면이 바뀌는 순간(앞 장면 끝에서 lead초 앞, 장면 안에서만)에 전환음, 앞에서부터 max개까지.
    //    고객이 바꾼 값은 선택.효과음 = { '<전환 번호>': { 끔, 번호, 음량 } } 에 둔다(전환 번호 e = 장면 e → e+1). 타임라인의 자리 기준이라 장면을 옮겨도 그 자리에 남는다.
    //    관리자 값은 사이트설정(sfx)에서 받는다. 받지 못하면 효과음 줄은 안내만 보여 준다(있다·없다를 단정하지 않는다).
    function 효과음설정() { var s = T.효과음 || {}, 수 = function (v, d, lo, hi) { v = Number(v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
      return { 받음: !!T.효과음, 켜짐: !!T.효과음 && s.auto !== false, 앞: 수(s.lead, 0.15, 0, 1), 최대: Math.floor(수(s.max, 6, 0, 20)), 음량: 수(s.vol, 0.6, 0, 2), 목록: Array.isArray(s.list) ? s.list.filter(function (x) { return x && /^sfx:[a-z0-9_-]{1,50}$/.test(String(x.id || '')); }) : [] }; }
    function 효과음있는장면(장, 수) { var S = 효과음설정(); return 영상종류 === '쇼츠' && S.켜짐 && 수 >= 2 && 장 >= 1 && 장 < 수 && 장 <= S.최대; }
    function 효과음값(e) { return (선택.효과음 && 선택.효과음[e]) || {}; }
    // ── 대본 문장 편집(쇼츠 · 내 사진·영상): 장면마다 대본 = 선택.장면별[장].대본(문자열). 자막과 목소리는 이 글에서 함께 만들어지므로 늘 같이 움직인다.
    //    처음 고칠 때 모든 장면의 대본을 화면에 보이는 대로 고정한다(보이는 것 = 만들어지는 것). 고치지 않으면 서버가 장면에 맞춰 나눈다
    var 고른문장 = null, 끌문장 = null;
    function 대본켜짐() { return 영상종류 === '쇼츠' && Array.isArray(opt.자료) && opt.자료.length > 0 && 대본문장.length > 0 && !v0().자막끄기; }
    function 문장들(글) { return (String(글 || '').match(/[^.!?。！？]+[.!?。！？]*/g) || []).map(function (x) { return x.trim(); }).filter(Boolean); }
    function 장면글(장, 수) { var 고 = 선택.장면별 && 선택.장면별[장] && 선택.장면별[장].대본; if (typeof 고 === 'string') return 고; if (대본고정됨()) return ''; var a = Math.floor((장 - 1) * 대본문장.length / 수), b = Math.max(a + 1, Math.floor(장 * 대본문장.length / 수)); return 대본문장.slice(a, b).join(' '); }
    function 대본고정됨() { return !!선택.장면별 && Object.keys(선택.장면별).some(function (k) { return typeof 선택.장면별[k].대본 === 'string'; }); }
    function 대본바꾸기(바꿀, 이름, 수) {   // 바꿀: { 장: 글 }. 처음이면 모든 장면을 고정. 되돌리기에 남긴다(대본 값과 '고침' 표시만). 고객이 직접 고친 장면만 서버가 금지 표현을 검사한다(대본고침)
      var 처음 = !대본고정됨(), 잘림 = false, 전 = {}, 뒤 = {}, 전고 = {}, 뒤고 = {};
      for (var n = 1; n <= 수; n++) { var 이것0 = 선택.장면별 && 선택.장면별[n] || {}; 전[n] = 이것0.대본; 전고[n] = 이것0.대본고침; var 바뀜 = Object.prototype.hasOwnProperty.call(바꿀, n), 글 = 바뀜 ? String(바꿀[n]) : (처음 ? 장면글(n, 수) : 전[n]); if (typeof 글 === 'string' && 글.length > 400) { 잘림 = true; 글 = 글.slice(0, 400); } 뒤[n] = 글; 뒤고[n] = 바뀜 ? true : 전고[n]; }
      var 넣기 = function (m, 고) { var 모두 = Object.assign({}, 선택.장면별 || {}); Object.keys(m).forEach(function (n) { var 이것 = Object.assign({}, 모두[n] || {}); if (m[n] === undefined) delete 이것.대본; else 이것.대본 = m[n]; if (고[n]) 이것.대본고침 = true; else delete 이것.대본고침; if (Object.keys(이것).length) 모두[n] = 이것; else delete 모두[n]; }); if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별; 속성키 = ''; 지난장 = 0; 타임라인그리기(); 결과갱신(); 문장포커스(); };   // 지난장 0: 편집·결과 화면 자막도 새 대본으로
      넣기(뒤, 뒤고); 기록하기({ 이름: 이름, undo: function () { 넣기(전, 전고); }, redo: function () { 넣기(뒤, 뒤고); } });
      if (처음) 알리기('장면마다 대본을 고정했어요 · 이제 보이는 대로 자막과 목소리가 만들어져요' + (잘림 ? ' (긴 장면은 400자까지)' : '')); else if (잘림) 알리기('한 장면 대본은 400자까지라 넘친 부분은 빠졌어요 · 되돌리기로 살릴 수 있어요');
    }
    var 포커스문장 = null;
    function 문장포커스() { if (!포커스문장) return; var f = 포커스문장; 포커스문장 = null; var a = [].slice.call(tl.querySelectorAll('.cz-t-sub.cz-t-sent')), q = a.filter(function (x) { return Number(x.dataset.s) === f.장; })[Math.max(0, f.k - 1)] || a[0]; if (q) try { q.focus({ preventScroll: true }); } catch (x) {} }
    function 문장지우기(장, k, 수) { if (잠김('자막')) { 잠긴알림('자막'); return; } 포커스문장 = { 장: 장, k: k }; var a = 문장들(장면글(장, 수)); if (!a[k]) return; var 글 = a[k]; a.splice(k, 1); var m = {}; m[장] = a.join(' '); 고른문장 = null; 대본바꾸기(m, '문장 지우기', 수); 알리기('"' + 글.slice(0, 20) + '" 문장을 지웠어요 · 자막과 목소리가 함께 빠져요'); }
    function 문장옮기기(장, k, 새장, 새자리, 수) { if (잠김('자막')) { 잠긴알림('자막'); return; } var a = 문장들(장면글(장, 수)), 글 = a[k]; if (!글) return; if (새장 === 장) { a.splice(k, 1); a.splice(Math.min(새자리, a.length), 0, 글); var m1 = {}; m1[장] = a.join(' '); 대본바꾸기(m1, '문장 옮기기', 수); return; }
      var b = 문장들(장면글(새장, 수)); a.splice(k, 1); b.splice(Math.min(새자리, b.length), 0, 글); var m = {}; m[장] = a.join(' '); m[새장] = b.join(' '); 고른문장 = { 장: 새장, k: Math.min(새자리, b.length - 1) }; 대본바꾸기(m, '문장 옮기기', 수); }
    // 고객이 넣은 효과음: 선택.효과음추가 = [{ 장면(1~), 초(장면 시작 뒤), 번호('sfx:..'), 음량?(0~2) }] 최대 20개. 렌더는 '장면 시작 + 초'에 얹는다(장면 길이가 달라도 장면 기준이라 어긋나지 않는다)
    var 고른넣은 = -1;
    function 넣은효과음() { var a = Array.isArray(선택.효과음추가) ? 선택.효과음추가 : []; return JSON.parse(JSON.stringify(a.filter(function (x) { return x && /^sfx:[a-z0-9_-]{1,50}$/.test(String(x.번호 || '')) && x.장면 >= 1 && x.초 >= 0; }))); }   // 복사본(바꿔도 원래 값은 그대로: 되돌리기용)
    function 넣은바꾸기(새, 이름, 고를) {   // 새 목록으로 바꾸고 되돌리기에 남긴다
      var 전 = JSON.parse(JSON.stringify(넣은효과음())), 뒤 = JSON.parse(JSON.stringify(새)), 넣기 = function (v, k) { if (v.length) 선택.효과음추가 = JSON.parse(JSON.stringify(v)); else delete 선택.효과음추가; 고른넣은 = k; 속성키 = ''; 타임라인그리기(); var q = k >= 0 && tl.querySelector('.cz-sfx-add[data-a="' + k + '"]'); if (q) try { q.focus({ preventScroll: true }); } catch (x) {} };
      넣기(뒤, 고를); 기록하기({ 이름: 이름, undo: function () { 넣기(전, -1); }, redo: function () { 넣기(뒤, 고를); } });
    }
    function 넣은넣기(초, 길이, 수) { if (잠김('효과음')) { 잠긴알림('효과음'); return; } 
      var S = 효과음설정(), 목록 = 넣은효과음(); if (!S.목록.length) { 알리기('넣을 효과음이 없어요'); return; } if (목록.length >= 20) { 알리기('효과음은 20개까지 넣을 수 있어요'); return; }
      var 장폭 = 길이 / Math.max(1, 수), 장 = Math.min(수, Math.floor(초 / 장폭) + 1), 기본 = S.목록.filter(function (t) { return t.kind !== 'whoosh'; })[0] || S.목록[0];
      목록.push({ 장면: 장, 초: Math.max(0, Math.min(분위기편() ? 600 : Infinity, 장폭 - 0.2, Math.round((초 - 장폭 * (장 - 1)) * 10) / 10)), 번호: 기본.id }); if (분위기편()) 목록[목록.length - 1].음량 = S.음량; 속성탭 = '소리'; 넣은바꾸기(목록, '효과음 넣기', 목록.length - 1); 편집고르기(장); 알리기(분위기편() ? '효과음을 넣었어요 · 속성 칸에서 지워요' : '효과음을 넣었어요 · 끌어서 옮기고 Delete 로 지워요');
    }
    function 넣은고르기(k) { var x = 넣은효과음()[k]; if (!x) return; 고른넣은 = k; 속성탭 = '소리'; 속성키 = ''; 편집고르기(x.장면); 효과조각.forEach(function (q) { q.classList.toggle('cz-t-sel', q.dataset.a === String(k)); }); }
    function 넣은지우기(k) { if (잠김('효과음')) { 잠긴알림('효과음'); return; } var 목록 = 넣은효과음(); if (!목록[k]) return; 목록.splice(k, 1); 넣은바꾸기(목록, '효과음 지우기', -1); 알리기('효과음을 지웠어요 · 되돌리기로 살릴 수 있어요'); }
    function 넣은옮기기(k, 비) { if (잠김('효과음')) { 잠긴알림('효과음'); return; } var 목록 = 넣은효과음(), x = 목록[k]; if (!x) return; var 길이 = Number(T.길이초) > 0 ? Number(T.길이초) : 30, 수 = Math.max(1, 클립목록.length || 1), 초 = 비 * 길이, 장폭 = 길이 / 수, 장 = Math.min(수, Math.floor(초 / 장폭) + 1); x.장면 = 장; x.초 = Math.max(0, Math.min(장폭 - 0.2, Math.round((초 - 장폭 * (장 - 1)) * 10) / 10)); 넣은바꾸기(목록, '효과음 옮기기', k); }
    function 자동효과끄기(e) { if (잠김('효과음')) { 잠긴알림('효과음'); return; } var 전 = 선택.효과음 && 선택.효과음[e] ? JSON.parse(JSON.stringify(선택.효과음[e])) : undefined, 넣기 = function (v) { var 모두 = Object.assign({}, 선택.효과음 || {}); if (v === undefined) delete 모두[e]; else 모두[e] = v; if (Object.keys(모두).length) 선택.효과음 = 모두; else delete 선택.효과음; 속성키 = ''; 타임라인그리기(); }; 넣기({ 끔: true }); 기록하기({ 이름: '효과음 끄기', undo: function () { 넣기(전); }, redo: function () { 넣기({ 끔: true }); } }); 알리기('전환 효과음을 껐어요'); }
    var 효과포커스 = '';   // 효과음 칸을 바꾼 뒤 다시 그려도 같은 칸에 포커스를 돌려준다(키보드 사용)
    var 효과듣기 = null;   // 미리 듣기 재생기(하나만). 효과음 파일은 렌더 서버가 10분짜리 임시 주소로 넘겨 준다
    function 효과음멈춤() { if (효과듣기) { try { 효과듣기.pause(); } catch (x) {} 효과듣기 = null; } }
    function 효과음듣기(id, 음량, 버튼) {
      var S = 효과음설정(), x = S.목록.filter(function (t) { return t.id === id; })[0] || S.목록.filter(function (t) { return t.kind === 'whoosh'; })[0] || S.목록[0];   // 자동이면 전환음(whoosh) 하나를 예로 들려준다
      효과음멈춤(); if (!x) { 알리기('들어 볼 효과음이 없어요'); return; }
      var a = new Audio('https://a-domes--rewind-render-upload-api.modal.run/sfx?id=' + encodeURIComponent(x.id));
      a.volume = Math.max(0, Math.min(1, 음량)); 효과듣기 = a; if (버튼) 버튼.classList.add('on');   // 브라우저 재생은 1(원래 크기)까지: 그보다 크게 고른 값은 미리 듣기에서 같은 크기로 들린다
      var 끝 = function () { if (버튼) 버튼.classList.remove('on'); if (효과듣기 === a) 효과듣기 = null; };
      a.addEventListener('ended', 끝); a.addEventListener('error', function () { 끝(); 알리기('효과음을 불러오지 못했어요'); });
      var p = a.play(); if (p && p.catch) p.catch(function () { 끝(); });
    }
    function 효과음이름(id) { var x = 효과음설정().목록.filter(function (t) { return t.id === id; })[0], k = 효과음설정().목록.indexOf(x); return x ? (x.name || ((x.kind || '소리') + ' ' + (k + 1))) : ''; }
    function 속성그리기(장, 수, 길이) {   // 재생 위치가 있는 장면의 정보. 값은 앞 단계에서 정한 것이라 여기서는 보기만 한다
      var 키 = [장, 수, 길이, T.소리, v0().자막끄기, 자막방식].join('|'); if (키 === 속성키 && 장면칸.firstChild) return;   // 재생 중 매 프레임 다시 그리면 입력 칸을 잡을 수 없다: 장면·값이 바뀔 때만 그린다
      var 옛영상 = 편집영상 || 장면칸.querySelector('video'); if (옛영상) { try { 옛영상.pause(); 옛영상.removeAttribute('src'); 옛영상.load(); } catch (x) {} if (옛영상.parentNode) 옛영상.parentNode.removeChild(옛영상); } 편집영상 = null;   // 이전 영상은 멈추고 받던 것도 끊고 편집 화면에서 뺀다
      if (목고르기) { try { 목고르기.소리멈춤(); } catch (x) {} 목고르기 = null; }
      속성키 = 키; 장면칸.textContent = ''; 구간바연결 = null; 표시훅 = null; 구간바그리기();
      var 머리 = el('div', 'cz-insp-h'); 머리.appendChild(el('b', '', '속성')); 머리.appendChild(el('span', '', '장면 ' + 장 + ' / ' + 수)); var 접기 = el('button', 'cz-insp-mclose', '✕'); 접기.type = 'button'; 접기.setAttribute('aria-label', '속성 닫기'); 접기.addEventListener('click', function () { 속성창(false); }); 머리.appendChild(접기); 장면칸.appendChild(머리);
      var 몸 = el('div', 'cz-insp-b'), 시작 = 길이 * (장 - 1) / 수, 끝 = 길이 * 장 / 수, 사진 = (T.사진 || [])[장 - 1], 자료 = (Array.isArray(opt.자료) ? opt.자료 : [])[장 - 1];
      // 쇼츠: 다빈치 인스펙터처럼 탭(영상 · 소리 · 파일). 각 탭은 내용이 있을 때만 보인다. 야담·수면은 예전처럼 정보 한 칸
      var 탭식 = 영상종류 === '쇼츠', 판 = { 영상: el('div', 'cz-insp-pane'), 소리: el('div', 'cz-insp-pane'), 파일: el('div', 'cz-insp-pane') }, 파일판 = 탭식 ? 판.파일 : 몸;
      if (!/^(blob:|https:\/\/|data:image\/)/.test(사진 || '') && 자료) { var 빈 = el('div', 'cz-insp-img cz-insp-ph' + (가로 ? '' : ' cz-v'), 자료.영상 ? '영상' : '사진'); 파일판.appendChild(빈); if (자료.이름) 파일판.appendChild(el('p', 'cz-insp-name', 자료.이름)); }
      if (/^(blob:|https:\/\/|data:image\/)/.test(사진 || '')) { var 그림 = el('div', 'cz-insp-img' + (가로 ? '' : ' cz-v')); 그림.style.backgroundImage = 'url("' + String(사진).replace(/["\\\n]/g, encodeURIComponent) + '")'; 파일판.appendChild(그림); if (자료 && 자료.이름) 파일판.appendChild(el('p', 'cz-insp-name', String(자료.이름))); }
      if (탭식) [['종류', 자료 ? (자료.영상 ? '영상' : '사진') : 'AI가 만드는 장면'], ['장면', 장 + ' / ' + 수]].forEach(function (r) { var d = el('div', 'cz-insp-r'); d.appendChild(el('span', '', r[0])); d.appendChild(el('b', '', r[1])); 판.파일.appendChild(d); });   // 시작·끝·길이는 편집 화면 옆에 이미 보인다
      if (!탭식) { var 줄들 = [['시작', 분초(시작)], ['끝', 분초(끝)], ['길이', (끝 - 시작).toFixed(1) + 's'], ['소리', T.소리 || (영상종류 === '수면' ? '배경 음악' : '목소리')], ['자막', 영상종류 === '수면' ? '없음' : (v0().자막끄기 ? '끔' : (자막방식 || '구절형'))]];
      var 줄판 = el('div', 'cz-insp-pane'); 몸.appendChild(줄판); 줄들.forEach(function (r) { var d = el('div', 'cz-insp-r'); d.appendChild(el('span', '', r[0])); d.appendChild(el('b', '', r[1])); 줄판.appendChild(d); }); }
      if (자료 && 자료.영상 && typeof opt.구간바꿈 === 'function') {   // 영상 장면: 쓸 구간. 재생할 수 있는 영상은 보면서 손잡이(시작·끝)로 정하고, 아니면 숫자로 정한다
        var 구 = el('div', 'cz-insp-set'); 구.appendChild(el('div', 'cz-insp-sh', '쓸 구간'));
        var 번호 = 장 - 1, 시초 = Number(자료.시작) >= 0 ? Number(자료.시작) : 0, 끝초 = Number(자료.끝) > 시초 ? Number(자료.끝) : 시초 + 10, 총 = 0, 최대컷 = 60;
        var 앞구간 = [시초, 끝초]; var 영 = null, 막시 = el('input', 'cz-insp-rng'), 막끝 = el('input', 'cz-insp-rng'), 글 = el('div', 'cz-insp-r'), 소수 = function (n) { return Math.round(n * 10) / 10; };
        var 반영 = function () { 구간기록(번호, 앞구간[0], 앞구간[1], 시초, 끝초); 앞구간 = [시초, 끝초]; 자료.시작 = 시초; 자료.끝 = 끝초; try { opt.구간바꿈(번호, 시초, 끝초); } catch (x) {} 글자(); var 격 = lib.querySelector('.cz-wb-grid'), 칸 = 격 && 격.children[번호]; if (칸) { var 라 = 칸.querySelector('.cz-wb-r'); if (!라) { 라 = el('i', 'cz-wb-r', ''); 칸.appendChild(라); } 라.textContent = 소수(시초) + '–' + 소수(끝초) + 's'; } };
        var 시칸 = el('input', 'cz-insp-num'), 끝칸 = el('input', 'cz-insp-num');
        function 글자() { 구간바그리기(); 글.textContent = ''; 글.appendChild(el('span', '', '길이')); 글.appendChild(el('b', '', 소수(끝초 - 시초) + 's')); if (표시 && 표시[0] != null) { 글.appendChild(el('span', '', '표시')); 글.appendChild(el('b', '', 소수(표시[0]) + '–' + (표시[1] != null ? 소수(표시[1]) : '?') + 's')); } 시칸.value = String(소수(시초)); 끝칸.value = String(소수(끝초)); if (총) { 막시.value = String(시초); 막끝.value = String(끝초); } }
        var 내림 = function (n) { return Math.floor(n * 10 + 1e-9) / 10; };
        function 보정(기준) {   // 시작 < 끝, 한 컷 0.5~60초, 영상 길이 안(끝은 내림: 영상 길이를 넘지 않게)
          if (총) { 시초 = Math.min(Math.max(0, 시초), Math.max(0, 총 - 0.5)); 끝초 = Math.min(끝초, 총); }
          if (끝초 - 시초 < 0.5) { if (기준 === '끝') { 끝초 = Math.max(끝초, 0.5); 시초 = Math.max(0, 끝초 - 0.5); } else 끝초 = 시초 + 0.5; }
          if (끝초 - 시초 > 최대컷) { if (기준 === '끝') 시초 = 끝초 - 최대컷; else 끝초 = 시초 + 최대컷; }
          시초 = Math.max(0, 소수(시초)); 끝초 = 내림(끝초); if (끝초 - 시초 < 0.4) 끝초 = 소수(시초 + 0.5);
        }
        function 맞추기(기준) { 보정(기준); 반영(); }
        var 표시 = [null, null];   // I/O 표시: 이 장면의 구간은 그대로 두고, '타임라인에 넣기'로 새 장면을 만들 때만 쓴다
        function 표시찍기(k) {
          if (!영 || !영.readyState) { 알리기('이 영상은 여기서 재생할 수 없어요'); return; }
          var t = 소수(영.currentTime); if (k === 0 && 표시[1] != null && 표시[1] < t + 0.5) 표시[1] = null; if (k === 1 && 표시[0] != null && t < 표시[0] + 0.5) 표시[0] = null;
          표시[k] = t; 글자(); 알리기((k ? '끝 ' : '시작 ') + '표시 ' + 분초(t) + (표시[0] != null && 표시[1] != null ? ' · ' + 소수(표시[1] - 표시[0]) + 's · 타임라인에 넣을 수 있어요' : ''));
        }
        function 넣기실행() { if (잠김('영상')) { 잠긴알림('영상'); return; } 
          var a = 표시[0], b = 표시[1];
          if (a == null || b == null) { 알리기('시작(I)과 끝(O)을 먼저 표시해 주세요'); return; }
          if (b - a > 최대컷) { 알리기('한 장면은 ' + 최대컷 + '초까지예요. 표시를 줄여 주세요'); return; }
          var 문제 = 복제끼우기(번호, 번호 + 1, '구간 넣기', function () { opt.구간바꿈(번호 + 1, a, b); return { undo: function () {}, redo: function () { opt.구간바꿈(번호 + 1, a, b); } }; });
          알리기(문제 || '새 장면으로 넣었어요 · 장면 ' + (번호 + 2) + ' · ' + 소수(a) + '–' + 소수(b) + 's');
        }
        var 버튼줄 = null;
        if (자료.재생주소) {
          영 = el('video', 'cz-edvid'); 영.controls = true; 영.preload = 'metadata'; 영.playsInline = true; 영.muted = false; 영.setAttribute('referrerpolicy', 'no-referrer'); 영.setAttribute('aria-label', '장면 ' + 장 + ' 영상'); 영.src = 자료.재생주소;
          if (탭식) { 편집영상 = 영; phone.insertBefore(영, gbox); 편집영상맞춤(); 변형틀맞춤();   // 쇼츠: 편집 화면에서 재생. 안내선 칸이 영상 조작 단추를 가리지 않게
            try { new IntersectionObserver(function (es) { if (!es[0].isIntersecting && 영 && !영.paused) 영.pause(); }).observe(영); } catch (x) {} }   // 편집 화면이 안 보이면(좁은 화면·보기 바꿈) 멈춘다
          else { 영.className = 'cz-insp-vid'; 구.appendChild(영); }   // 영상은 편집 화면에서 재생한다(결과 화면에는 복제하지 않음)
          영.addEventListener('loadedmetadata', function () { if (isFinite(영.duration) && 영.duration > 0) { 총 = 영.duration; [막시, 막끝].forEach(function (m) { m.min = '0'; m.max = String(내림(총)); m.disabled = 잠김('영상'); }); var 앞시 = 시초, 앞끝 = 끝초; if (시초 >= 총) 시초 = 0; 보정('시작'); if (시초 !== 앞시 || 끝초 !== 앞끝) 반영(); else 글자(); 영.currentTime = 시초; } });   // 열기만 해서는 카드 값을 바꾸지 않는다(범위를 벗어난 값만 고친다)
          영.addEventListener('error', function () { var p = el('p', 'cz-hint', '이 영상은 여기서 재생할 수 없어요. 아래 숫자로 정해 주세요.'); 구.insertBefore(p, 구.children[1] || null); 영.remove(); if (편집영상 === 영) 편집영상 = null; 영 = null; 막시.disabled = true; 막끝.disabled = true; if (버튼줄) { 버튼줄.remove(); 버튼줄 = null; } });
          영.addEventListener('pause', function () { 영.dataset.미리 = ''; });
          영.addEventListener('timeupdate', function () { if (!영.paused && 영.dataset.미리 === '1' && 영.currentTime >= 끝초) { 영.pause(); 영.dataset.미리 = ''; } });
        } else { 구.appendChild(el('p', 'cz-hint', '이 영상은 여기서 볼 수 없어요(구글 드라이브 등). 숫자로 정해 주세요.')); }
        [[막시, '쓸 구간 시작', '시작'], [막끝, '쓸 구간 끝', '끝']].forEach(function (x) { var m = x[0]; m.type = 'range'; m.step = '0.1'; m.min = '0'; m.max = '60'; m.value = x[2] === '시작' ? String(시초) : String(끝초); m.disabled = !영; m.setAttribute('aria-label', x[1]); });
        막시.addEventListener('input', function () { 막시.setAttribute('aria-valuetext', 막시.value + '초'); 시초 = Number(막시.value); 맞추기('시작'); if (영) 영.currentTime = 시초; });
        막끝.addEventListener('input', function () { 막끝.setAttribute('aria-valuetext', 막끝.value + '초'); 끝초 = Number(막끝.value); 맞추기('끝'); if (영) 영.currentTime = Math.max(0, 끝초 - 0.1); });
        var 줄시 = el('div', 'cz-insp-r cz-insp-in'); 줄시.appendChild(el('span', '', '구간 시작')); 줄시.appendChild(막시); 줄시.appendChild(시칸);
        var 줄끝 = el('div', 'cz-insp-r cz-insp-in'); 줄끝.appendChild(el('span', '', '구간 끝')); 줄끝.appendChild(막끝); 줄끝.appendChild(끝칸);
        [[시칸, '시작', '시작 초'], [끝칸, '끝', '끝 초']].forEach(function (x) { var n = x[0]; n.type = 'number'; n.min = '0'; n.step = '0.1'; n.setAttribute('aria-label', x[2]); n.addEventListener('change', function () { var v = Number(n.value); if (String(n.value).trim() === '' || !isFinite(v)) { 글자(); return; } if (x[1] === '시작') 시초 = v; else 끝초 = v; 맞추기(x[1]); if (영 && 영.readyState) 영.currentTime = x[1] === '시작' ? 시초 : Math.max(0, 끝초 - 0.1); }); });
        구.appendChild(줄시); 구.appendChild(줄끝); 구.appendChild(글);
        if (영) {
          버튼줄 = el('div', 'cz-insp-btns');
          [['지금 위치를 시작으로', function () { if (!영) return; 시초 = 소수(영.currentTime); if (끝초 <= 시초) 끝초 = 시초 + 소수(Math.min(10, Math.max(0.5, 총 - 시초))); 맞추기('시작'); }], ['지금 위치를 끝으로', function () { if (!영) return; 끝초 = 소수(영.currentTime); 맞추기('끝'); }], ['구간 재생', function () { if (!영) return; 영.currentTime = 시초; 영.dataset.미리 = '1'; 영.play(); }], ['시작 표시 (I)', function () { 표시찍기(0); }, '재생 위치를 가져올 구간의 시작으로 표시해요'], ['끝 표시 (O)', function () { 표시찍기(1); }, '재생 위치를 가져올 구간의 끝으로 표시해요'], ['타임라인에 넣기', 넣기실행, '표시한 구간을 새 장면으로, 이 장면 뒤에 넣어요(이 장면은 그대로)']].forEach(function (x) { var b = el('button', 'cz-btn', x[0]); if (x[2]) b.title = x[2]; b.type = 'button'; b.addEventListener('click', x[1]); 버튼줄.appendChild(b); });
          구.appendChild(버튼줄);
        }
        var 눈추정 = Math.max(60, Math.ceil((끝초 + 5) / 10) * 10);   // 영상 길이를 모를 때의 막대 눈금(끝을 끌어도 눈금이 흔들리지 않게 처음에 정한다)
        구간바연결 = { 읽기: function () { return [시초, 끝초, Math.max(총 || 눈추정, 끝초)]; }, 쓰기: function (기준, v) { if (!isFinite(v)) return; v = 기준 === '시작' ? Math.min(v, 끝초 - 0.5) : Math.max(v, 시초 + 0.5); if (기준 === '시작') 시초 = v; else 끝초 = v; 맞추기(기준); if (영 && 영.readyState) 영.currentTime = 기준 === '시작' ? 시초 : Math.max(0, 끝초 - 0.1); } };
        if (잠김('영상')) { [막시, 막끝, 시칸, 끝칸].forEach(function (x) { x.disabled = true; }); if (버튼줄) [].forEach.call(버튼줄.querySelectorAll('button'), function (b) { b.disabled = true; }); 구간바연결.쓰기 = function () {}; }   // 잠긴 영상 트랙: 쓸 구간도 속성에서 못 바꾼다
        if (영) 표시훅 = { 읽기: function () { return 표시; }, 시작: function () { 표시찍기(0); }, 끝: function () { 표시찍기(1); }, 넣기: 넣기실행 };
        글자(); (탭식 ? 판.영상 : 몸).appendChild(구);
        if (영 && !탭식) Array.prototype.slice.call(몸.querySelectorAll('.cz-insp-img, .cz-insp-name')).forEach(function (x) { x.remove(); });   // 재생기가 있으면 자리 표시 그림은 뺀다
      }
      if (영상종류 === '수면' && opt.사진별 === true && 장 > 40) 몸.appendChild(el('p', 'cz-hint', '움직임·전환은 40번째 사진까지 정할 수 있어요.'));
      if (영상종류 === '수면' && opt.사진별 === true && 사진 && 장 <= 40) {   // 분위기 영상(내 사진): 사진마다 움직임·전환. 값은 쇼츠와 같은 선택.장면별
        var 분칸 = el('div', 'cz-insp-set'), 분카드 = el('div', 'cz-insp-cards');
        var 분고름 = function (제목, 키, 목록, 그림) {
          var 카 = el('div', 'cz-insp-card'), 몸0 = el('div', 'cz-insp-card-b'), 고 = el('select', 'cz-insp-sel'), 장0 = 장;
          var 머0 = el('span', 'cz-insp-card-t'); 머0.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="' + 그림 + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'; 머0.appendChild(document.createTextNode(제목)); 카.appendChild(머0); 고.setAttribute('aria-label', 제목);
          목록.forEach(function (o) { var e4 = el('option', '', o[1]); e4.value = o[0]; 고.appendChild(e4); });
          고.value = (선택.장면별 && 선택.장면별[장0] && 선택.장면별[장0][키]) || '';
          고.addEventListener('change', function () {
            var 전 = (선택.장면별 && 선택.장면별[장0] && 선택.장면별[장0][키]) || undefined, 뒤 = 고.value || undefined;
            var 넣기 = function (v) { var 모두 = Object.assign({}, 선택.장면별 || {}), 이것 = Object.assign({}, 모두[장0] || {}); if (v === undefined) delete 이것[키]; else 이것[키] = v; if (Object.keys(이것).length) 모두[장0] = 이것; else delete 모두[장0]; if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별; 속성키 = ''; 타임라인그리기(); };
            넣기(뒤); 기록하기({ 이름: 제목, undo: function () { 넣기(전); }, redo: function () { 넣기(뒤); } });
          });
          몸0.appendChild(고); 카.appendChild(몸0); 분카드.appendChild(카);
        };
        분고름('움직임', '움직임', [['', '자동']].concat(['줌인', '줌아웃', '왼쪽', '오른쪽', '위', '아래', '없음'].map(function (m) { return [m, m]; })), 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3');
        if (장 < 수) 분고름('장면 전환', '전환', [['', '페이드 (기본)'], ['컷', '바로 넘김 (컷)']], 'M4 9h13l-3-3M20 15H7l3 3');
        분칸.appendChild(분카드); 몸.appendChild(분칸);
        (function (장0) {   // 화면 효과 고르기: 작은 미리보기 카드. 고른 것은 금색 테두리 + ✓
          var 칸 = el('div', 'cz-insp-set'), 머 = el('div', 'cz-insp-sh'), 격자 = el('div', 'cz-fx-grid'), 지금 = 장면효과(장0);
          머.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>화면 효과'; 칸.appendChild(머);
          ['', '눈', '비', '보슬비', '안개', '햇살', '꽃잎', '반딧불', '낙엽'].forEach(function (k) {
            var b = el('button', 'cz-fx-card'); b.type = 'button'; b.setAttribute('aria-pressed', String(k === 지금)); b.dataset.fx = k;
            var 그 = el('span', 'cz-fx-th'); if (k) 그.style.backgroundImage = 'url("assets/fx/' + 효과파일[k] + '.jpg")'; b.appendChild(그); b.appendChild(el('span', '', k || '없음'));
            if (효과막힘(장0, k)) { b.disabled = true; b.title = '실외로 확인된 사진에만 넣을 수 있어요'; }
            b.addEventListener('click', function () { if (k !== 장면효과(장0)) 효과정하기([장0], k); });
            격자.appendChild(b);
          });
          칸.appendChild(격자);
          if (['눈', '비', '보슬비'].some(function (k) { return 효과막힘(장0, k); })) 칸.appendChild(el('p', 'cz-hint', '눈·비는 실외로 확인된 사진에만 넣을 수 있어요.'));
          if (수 > 1) { var 모 = el('button', 'cz-insp-btn', '전체 장면에 적용'); 모.type = 'button'; 모.addEventListener('click', function () { var 다 = []; for (var i = 1; i <= Math.min(수, 40); i++) 다.push(i); 효과정하기(다, 장면효과(장0)); }); 칸.appendChild(모); }
          if (지금) 칸.appendChild(el('p', 'cz-hint', '효과를 넣은 장면은 사진을 움직이지 않고 만들어요.'));
          몸.appendChild(칸);
          if (((Array.isArray(opt.자료) ? opt.자료 : [])[장0 - 1] || {}).영상) return;
          var 불칸 = el('div', 'cz-insp-set'), 불머 = el('div', 'cz-insp-sh'), 목 = 불빛들(장0);
          불머.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>불빛 숨쉬기'; 불칸.appendChild(불머);
          if (!불빛가능(장0)) 불칸.appendChild(el('p', 'cz-hint', '준비된 배경은 따로 넣지 않아요. 내 사진에서 쓸 수 있어요.'));
          else {
            var 고르는중 = 불빛고름 === Number(장0), 누 = el('button', 'cz-insp-btn cz-lamp-btn', 고르는중 ? '다 골랐어요' : '사진에서 불빛 누르기'); 누.type = 'button'; 누.setAttribute('aria-pressed', String(고르는중));
            누.addEventListener('click', function () { 불빛고름 = 고르는중 ? 0 : Number(장0); 속성키 = ''; 타임라인그리기(); }); 불칸.appendChild(누);
            불칸.appendChild(el('p', 'cz-hint', 고르는중 ? '편집 화면에서 등불·스탠드·촛불을 누르세요 (' + 목.length + '/8)' : 목.length ? '불빛 ' + 목.length + '곳 · 사진 크기·위치를 바꾸면 다시 눌러 주세요.' : '빛나는 곳이 있는 사진에 잘 어울려요.'));
            if (목.length) {
              var 줄 = el('div', 'cz-insp-r cz-insp-in'), 막 = el('input', 'cz-insp-rng'); 줄.appendChild(el('span', '', '빛 크기'));
              막.type = 'range'; 막.min = '-50'; 막.max = '50'; 막.step = '1'; 막.setAttribute('aria-label', '빛 크기'); 막.value = String(Math.round(50 * Math.log(목[0].r / 0.07) / Math.log(2.3)));
              막.addEventListener('change', function () { 불빛크기 = Math.round(0.07 * Math.pow(2.3, Number(막.value) / 50) * 1000) / 1000; 불빛정하기(장0, 목.map(function (p) { return { x: p.x, y: p.y, r: 불빛크기 }; })); });
              줄.appendChild(막); 불칸.appendChild(줄);
              var 지움 = el('button', 'cz-insp-btn', '불빛 모두 지우기'); 지움.type = 'button'; 지움.addEventListener('click', function () { 불빛정하기(장0, []); }); 불칸.appendChild(지움);
            }
          }
          몸.appendChild(불칸);
        })(장);
        if (opt.긴장면확인 && 끝 - 시작 > 600) {   // 제작은 10분 넘는 장면에 확대·이동을 적용하지 않는다(정지만 됨)
          [].forEach.call(분카드.querySelectorAll('select[aria-label="움직임"] option'), function (o) { if (o.value && o.value !== '없음') o.disabled = true; });
          분칸.appendChild(el('p', 'cz-hint', '한 장이 10분을 넘으면 확대·이동은 쓸 수 없어요. 사진을 더 올리면 고를 수 있어요.'));
        }
      }
      if (영상종류 === '쇼츠') {   // 장면별 설정: 움직임(사진 장면만)·음량. 기본값이면 지워서 건드리지 않은 것으로 둔다
        var 칸 = el('div', 'cz-insp-set'), 머리 = el('div', 'cz-insp-sh cz-insp-sec'); 머리.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9h13l-3-3M20 15H7l3 3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'; 머리.appendChild(el('span', '', '움직임 및 장면')); 칸.appendChild(머리); var 칸2 = el('div', 'cz-insp-set'); 칸2.appendChild(el('div', 'cz-insp-sh', '장면 음량'));
        var 지금 = function () { return (선택.장면별 && 선택.장면별[장]) || {}; };
        var 쓰기 = function (키, 값) { var 모두 = Object.assign({}, 선택.장면별 || {}), 이것 = Object.assign({}, 모두[장] || {}); if (값 === undefined) delete 이것[키]; else 이것[키] = 값; if (Object.keys(이것).length) 모두[장] = 이것; else delete 모두[장]; if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별; };
        var 움직임들 = ['줌인', '줌아웃', '왼쪽', '오른쪽', '위', '아래', '없음'];
        var 되돌림 = function (할일, 켜짐) { var b = el('button', 'cz-insp-rs', '↺'); b.type = 'button'; b.title = '기본값으로'; b.disabled = !켜짐(); b.addEventListener('click', 할일); return b; };
        if (!(자료 && 자료.영상)) {
          var 카드들 = el('div', 'cz-insp-cards'), 줄1 = el('div', 'cz-insp-card'), 몸1 = el('div', 'cz-insp-card-b'); 줄1.appendChild(el('span', 'cz-insp-card-t', '움직임')); 줄1.appendChild(몸1);
          var 고름1 = el('select', 'cz-insp-sel'); 고름1.setAttribute('aria-label', '움직임');
          var 기본옵션 = el('option', '', '자동'); 기본옵션.value = ''; 고름1.appendChild(기본옵션);
          움직임들.forEach(function (m) { var o = el('option', '', m); o.value = m; 고름1.appendChild(o); });
          고름1.value = 지금().움직임 || '';
          var 되1 = 되돌림(function () { 쓰기('움직임', undefined); 고름1.value = ''; 되1.disabled = true; }, function () { return !!지금().움직임; });
          고름1.addEventListener('change', function () { 쓰기('움직임', 고름1.value || undefined); 되1.disabled = !고름1.value; });
          몸1.appendChild(고름1); 몸1.appendChild(되1); 카드들.appendChild(줄1);
          var 길줄 = el('div', 'cz-insp-card'), 몸2 = el('div', 'cz-insp-card-b'); 길줄.appendChild(el('span', 'cz-insp-card-t', '장면 길이')); 길줄.appendChild(몸2);   // 사진 장면을 최소 몇 초 보여 줄지(말이 더 길면 말 길이). 렌더: scene.최소길이
          var 길고름 = el('select', 'cz-insp-sel'); 길고름.setAttribute('aria-label', '장면 길이'); [['', '자동 (말 길이)'], ['3', '3초 이상'], ['5', '5초 이상'], ['7', '7초 이상'], ['10', '10초 이상'], ['15', '15초 이상']].forEach(function (o) { var e3 = el('option', '', o[1]); e3.value = o[0]; 길고름.appendChild(e3); });
          길고름.value = 지금().길이 ? String(지금().길이) : '';
          길고름.addEventListener('change', function () { var 전 = 지금().길이, 뒤 = 길고름.value ? Number(길고름.value) : undefined, 장0 = 장; var 넣기 = function (v) { var 모두 = Object.assign({}, 선택.장면별 || {}), 이것 = Object.assign({}, 모두[장0] || {}); if (v === undefined) delete 이것.길이; else 이것.길이 = v; if (Object.keys(이것).length) 모두[장0] = 이것; else delete 모두[장0]; if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별; 속성키 = ''; 타임라인그리기(); }; 넣기(뒤); 기록하기({ 이름: '장면 길이', undo: function () { 넣기(전); }, redo: function () { 넣기(뒤); } }); });
          몸2.appendChild(길고름); 카드들.appendChild(길줄); 칸.appendChild(카드들); 판.영상.insertBefore(칸, 판.영상.firstChild);
        }
        var 줄2 = el('div', 'cz-insp-r cz-insp-in'); 줄2.appendChild(el('span', '', '음량'));
        var 막대 = el('input', 'cz-insp-rng'); 막대.type = 'range'; 막대.min = '-50'; 막대.max = '50'; 막대.step = '1'; 막대.setAttribute('aria-label', '음량');   // 가운데 = 기본(100%), 왼쪽 = 작게(0~100%), 오른쪽 = 크게(~150%)
        var 값을막대 = function (v) { return v < 1 ? Math.round((v - 1) * 50) : Math.round((v - 1) * 100); };
        var 막대를값 = function (n) { return n < 0 ? 1 + n / 50 : 1 + n / 100; };
        var 퍼센트 = el('b', 'cz-insp-pc'); 막대.value = String(지금().음량 !== undefined ? 값을막대(지금().음량) : 0);
        var 퍼센트갱신 = function () { 퍼센트.textContent = Math.round(막대를값(Number(막대.value)) * 100) + '%'; };
        var 되2 = 되돌림(function () { 쓰기('음량', undefined); 막대.value = '0'; 퍼센트갱신(); 되2.disabled = true; }, function () { return 지금().음량 !== undefined; });
        막대.addEventListener('input', function () { var n = Number(막대.value); 쓰기('음량', n === 0 ? undefined : Math.round(막대를값(n) * 100) / 100); 퍼센트갱신(); 되2.disabled = n === 0; });
        퍼센트갱신(); 줄2.appendChild(막대); 줄2.appendChild(퍼센트); 줄2.appendChild(되2); 칸2.appendChild(줄2);
        if (자료 && 자료.영상) {   // 영상 장면의 소리: 무엇을 들려줄지. 저작권 음악이 있다고 한 신청은 원래 소리를 쓸 수 없다
          var 소칸 = el('div', 'cz-insp-set'); 소칸.appendChild(el('div', 'cz-insp-sh', '이 장면의 소리'));
          var 소줄 = el('div', 'cz-insp-r cz-insp-in'); 소줄.appendChild(el('span', '', '들려줄 소리'));
          var 소고름 = el('select', 'cz-insp-sel'); 소고름.setAttribute('aria-label', '이 장면의 소리');
          [['', opt.원래소리막힘 ? '자동 (대본 목소리)' : '자동 (원래 소리가 있으면 원래 소리)'], ['원래', '영상 원래 소리'], ['대본', '대본 목소리'], ['둘다', '둘 다 (원래 소리는 작게)']].forEach(function (o) { var e = el('option', '', o[1]); e.value = o[0]; if (opt.원래소리막힘 && (o[0] === '원래' || o[0] === '둘다')) e.disabled = true; 소고름.appendChild(e); });
          소고름.value = opt.원래소리막힘 && (지금().소리 === '원래' || 지금().소리 === '둘다') ? '' : (지금().소리 || '');   // 막힌 값은 자동으로 보인다(서버도 대본 목소리로 만든다)
          소고름.addEventListener('change', function () { var 전 = 지금().소리, 뒤 = 소고름.value || undefined, 장0 = 장; var 넣기 = function (v) { var 모두 = Object.assign({}, 선택.장면별 || {}), 이것 = Object.assign({}, 모두[장0] || {}); if (v === undefined) delete 이것.소리; else 이것.소리 = v; if (Object.keys(이것).length) 모두[장0] = 이것; else delete 모두[장0]; if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별; 속성키 = ''; 타임라인그리기(); }; 넣기(뒤); 기록하기({ 이름: '장면 소리', undo: function () { 넣기(전); }, redo: function () { 넣기(뒤); } }); });
          소줄.appendChild(소고름); 소칸.appendChild(소줄);
          if (opt.원래소리막힘) 소칸.appendChild(el('p', 'cz-hint', '저작권 음악이 있다고 하셔서 영상 원래 소리는 쓰지 않아요.'));
          판.소리.appendChild(소칸);
        }
        판.소리.appendChild(칸2);
        if (효과음있는장면(장, 수)) 효과음칸그리기(판.소리, 장);   // (아래에서 잠금이면 이 칸들의 단추를 막는다)
        if (효과음설정().받음 && 효과음설정().목록.length) 넣은칸그리기(판.소리, 장, 수, 길이);
        if (잠김('효과음')) [].forEach.call(판.소리.querySelectorAll('.cz-insp-sfx button:not(.cz-insp-play), .cz-insp-sfx select, .cz-insp-sfx input'), function (x) { x.disabled = true; });
      }
      if (탭식 && typeof opt.목소리바꿈 === 'function' && window.RWVoicePicker && window.RWVoiceCatalog) {   // 소리 탭 맨 위: 대본 목소리(영상 전체). 신청 화면의 목소리 고르기와 같은 값을 바꾼다
        var 목칸 = el('div', 'cz-insp-set'); 목칸.appendChild(el('div', 'cz-insp-sh', '대본 목소리 · 영상 전체'));
        var 목줄 = el('div', 'cz-insp-r cz-insp-in'), 목이름 = el('b', 'cz-insp-vn', RWVoiceCatalog.이름(목소리값) || '자동 추천'), 목단추 = el('button', 'cz-insp-btn', '바꾸기'); 목단추.type = 'button'; 목단추.setAttribute('aria-expanded', 'false');
        목줄.appendChild(el('span', '', '목소리')); 목줄.appendChild(목이름); 목줄.appendChild(목단추); 목칸.appendChild(목줄);
        var 목판 = el('div', 'cz-insp-vp'); 목판.hidden = true; 목칸.appendChild(목판);
        목단추.addEventListener('click', function () {
          if (!목판.hidden) { 목판.hidden = true; 목단추.textContent = '바꾸기'; 목단추.setAttribute('aria-expanded', 'false'); if (목고르기) 목고르기.소리멈춤(); return; }
          목판.hidden = false; 목단추.textContent = '닫기'; 목단추.setAttribute('aria-expanded', 'true');
          if (!목고르기) 목고르기 = RWVoicePicker.mount(목판, { 종류: 종류 === '상품쇼츠' ? '상품쇼츠' : '쇼츠', 성별: 목소리성별, 값: 목소리값, 바뀜: function (id) { 목소리정함(id || '', null); }, 성별바뀜: function (g) { 목소리정함(null, g); } });
        });
        function 목소리정함(id, g) {   // id 또는 성별(g)이 바뀜. 같으면 아무것도 안 한다. 신청 화면 값과 함께 바꾸고 되돌리기에 남긴다(값·성별·소리 줄 이름을 한 번에)
          var 전 = { 값: 목소리값, 성별: 목소리성별, 소리: T.소리 }, 새 = { 값: id === null ? 목소리값 : id, 성별: g || 목소리성별 };
          if (id !== null && 새.값) { var c = RWVoiceCatalog.찾기(새.값); if (c) 새.성별 = c.성별; }
          if (새.값 === 전.값 && 새.성별 === 전.성별) return;
          새.소리 = 새.값 ? RWVoiceCatalog.이름(새.값) : (전.값 || 새.성별 !== 전.성별 ? (새.성별 === '여' ? '여자' : '남자') + ' · 자동 추천' : 전.소리);
          var 넣기 = function (v, 다시) { 목소리값 = v.값; 목소리성별 = v.성별; T.소리 = v.소리; try { opt.목소리바꿈(v.값, v.성별); } catch (x) {} if (다시) { 속성키 = ''; 타임라인그리기(); } else { 목이름.textContent = RWVoiceCatalog.이름(v.값) || '자동 추천'; var 줄글 = tl.querySelector('.cz-t-wave span'); if (줄글) 줄글.textContent = '목소리 · ' + v.소리; } };
          넣기(새, false); 알리기('목소리를 바꿨어요 · ' + 새.소리);
          기록하기({ 이름: '목소리', undo: function () { 넣기(전, true); }, redo: function () { 넣기(새, true); } });
        }
        판.소리.insertBefore(목칸, 판.소리.firstChild);
      }
      if (탭식 && 대본켜짐()) 대본칸그리기(판.소리, 장, 수);
      if (자료 && (탭식 || (분위기편() && 장 <= 40 && !(opt.긴장면확인 && 끝 - 시작 > 600)))) {   // 영상 탭 맨 위: 변형(크기·위치 X·위치 Y·회전). 가운데가 기본, 놓을 때 되돌리기에 남는다
        var 변칸 = el('div', 'cz-insp-set'), 변줄들 = [];
        var 변형아이콘 = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        var 자르기아이콘 = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 3v14h14M3 7h14v14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        var 자름변환 = [function (n) { return n / 90 * 0.45; }, function (v) { return v / 0.45 * 90; }, function (v) { return Math.round(v * 100) + '%'; }];   // 자르기: 아래 끝 = 자르지 않음, 위 끝 = 45%
        var 변형묶음 = function (제목, 아이콘, 정의) {   // 제목 줄 + 세로 페이더 4개(제목 설정과 같은 믹서 카드)
          var 머 = el('div', 'cz-insp-sh cz-insp-sec'); 머.innerHTML = 아이콘; 머.appendChild(el('span', '', 제목)); 변칸.appendChild(머);
          var 믹 = el('div', 'cz-mix'); 변칸.appendChild(믹);
          정의.forEach(function (d) {
            var 칸 = !!d[7], 줄 = el('div', 'cz-row cz-fd' + (칸 ? ' cz-fd-crop' : '')); 줄.appendChild(el('label', '', d[0]));
            if (d[5]) { 줄.appendChild(el('span', 'cz-fdh cz-fdh-up', d[5])); 줄.appendChild(el('span', 'cz-fdh cz-fdh-dn', d[6])); }
            var 막 = el('input'); 막.type = 'range'; 막.min = 칸 ? '0' : '-50'; 막.max = 칸 ? '90' : '50'; 막.step = '1'; 막.setAttribute('aria-orientation', 'vertical'); 막.setAttribute('aria-label', d[0] + (칸 ? '' : ' (가운데가 기본)'));
            var 값글 = el('output', 'cz-val'), 되 = el('button', 'cz-rst', '↺'); 되.type = 'button'; 되.title = '기본값으로'; 되.setAttribute('aria-label', d[0] + ' 처음 값으로 되돌리기');
            var 지금값 = function () { var v = 변형값(장) || 기본변형(); return v[d[1]]; };
            var 그리기줄 = function () { var v = 지금값(); 막.value = String(Math.round(Math.max(Number(막.min), Math.min(Number(막.max), d[3](v))))); 값글.textContent = d[4](v); 되.disabled = d[1] === '크기' ? Math.abs(v - 1) < 0.004 : Math.abs(v) < 0.002; if (!칸) 채움(막); };
            var 시작전 = null;
            막.addEventListener('input', function () { var v = 변형값(장) || 기본변형(); if (시작전 === null) 시작전 = JSON.stringify(v); v[d[1]] = d[2](Number(막.value)); 변형쓰기(장, v, false); });
            막.addEventListener('change', function () { var 전 = 시작전 ? JSON.parse(시작전) : null; 시작전 = null; var 뒤 = 변형값(장) || 기본변형(); if (전 && JSON.stringify(전) !== JSON.stringify(뒤)) { 변형쓰기(장, 전, false); 변형쓰기(장, 뒤, true); } });
            되.addEventListener('click', function () { var v = 변형값(장) || 기본변형(); v[d[1]] = d[1] === '크기' ? 1 : 0; 변형쓰기(장, v, true); });
            줄.appendChild(막); 줄.appendChild(값글); 줄.appendChild(되); 믹.appendChild(줄); 그리기줄(); 변줄들.push(그리기줄);
          });
        };
        변형묶음('변형', 변형아이콘, [
          ['크기', '크기', function (n) { return n < 0 ? 1 + n / 100 : 1 + n / 50; }, function (v) { return v < 1 ? (v - 1) * 100 : (v - 1) * 50; }, function (v) { return Math.round(v * 100) + '%'; }, '+', '−'],
          ['위치 X', '가로', function (n) { return n / 100; }, function (v) { return v * 100; }, function (v) { return String(Math.round(v * 100)); }, '→', '←'],
          ['위치 Y', '세로', function (n) { return n / 100; }, function (v) { return v * 100; }, function (v) { return String(Math.round(v * 100)); }, '↑', '↓'],
          ['회전', '회전', function (n) { return n * 3.6; }, function (v) { return v / 3.6; }, function (v) { return Math.round(v) + '°'; }, '↻', '↺']]);
        변형묶음('자르기', 자르기아이콘, [['왼쪽', '왼'], ['오른쪽', '오'], ['위', '위'], ['아래', '아래']].map(function (c) { return ['자르기 ' + c[0], c[1], 자름변환[0], 자름변환[1], 자름변환[2], '', '', true]; }));
        변형바뀜 = function () { 변줄들.forEach(function (f) { f(); }); };
        if (탭식) 판.영상.insertBefore(변칸, 판.영상.firstChild); else 몸.appendChild(변칸);
      } else 변형바뀜 = null;
      if (탭식 && 자료 && 장 < 수) {   // 효과 탭: 이 장면에서 다음 장면으로 넘어가는 방식
        var 전칸 = el('div', 'cz-insp-set'); 전칸.appendChild(el('div', 'cz-insp-sh', '장면 전환 · 장면 ' + 장 + ' → ' + (장 + 1)));
        var 전줄 = el('div', 'cz-insp-r cz-insp-in'); 전줄.appendChild(el('span', '', '넘어가는 방식'));
        var 전고름 = el('select', 'cz-insp-sel'); 전고름.setAttribute('aria-label', '장면 전환'); [['', '페이드 (기본)'], ['컷', '바로 넘김 (컷)']].forEach(function (o) { var e2 = el('option', '', o[1]); e2.value = o[0]; 전고름.appendChild(e2); });
        var 지금전 = function () { return (선택.장면별 && 선택.장면별[장] && 선택.장면별[장].전환) || ''; }; 전고름.value = 지금전();
        전고름.addEventListener('change', function () { var 전 = 지금전() || undefined, 뒤 = 전고름.value || undefined, 장0 = 장; var 넣기 = function (v) { var 모두 = Object.assign({}, 선택.장면별 || {}), 이것 = Object.assign({}, 모두[장0] || {}); if (v === undefined) delete 이것.전환; else 이것.전환 = v; if (Object.keys(이것).length) 모두[장0] = 이것; else delete 모두[장0]; if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별; 속성키 = ''; 타임라인그리기(); }; 넣기(뒤); 기록하기({ 이름: '장면 전환', undo: function () { 넣기(전); }, redo: function () { 넣기(뒤); } }); });
        전줄.appendChild(전고름); 전칸.appendChild(전줄); 판.효과 = 판.효과 || el('div', 'cz-insp-pane'); 판.효과.appendChild(전칸);
      }
      if (분위기편() && 자료 && 장 <= 40 && 효과음설정().받음 && 효과음설정().목록.length) 넣은칸그리기(몸, 장, 수, 길이);
      if (탭식) {   // 탭 막대: 내용이 있는 탭만. 고른 탭은 장면을 바꿔도 그대로
        var 탭들 = ['영상', '소리', '효과', '파일'].filter(function (k) { return 판[k] && 판[k].childNodes.length; }); if (탭들.indexOf(속성탭) < 0) 속성탭 = 탭들[0];
        var 탭줄 = el('div', 'cz-insp-tabs'); 탭줄.setAttribute('role', 'tablist'); 탭줄.setAttribute('aria-label', '속성');
        탭들.forEach(function (k, i) { var b = el('button', 'cz-insp-tab', k); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === 속성탭)); b.tabIndex = k === 속성탭 ? 0 : -1;
          b.addEventListener('click', function () { 속성탭 = k; 탭줄.querySelectorAll('.cz-insp-tab').forEach(function (x) { var 선 = x.textContent === k; x.setAttribute('aria-selected', String(선)); x.tabIndex = 선 ? 0 : -1; }); 탭들.forEach(function (t) { 판[t].hidden = t !== k; }); });
          b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); var n = 탭줄.children[(i + d + 탭들.length) % 탭들.length]; n.click(); n.focus(); });
          탭줄.appendChild(b); });
        장면칸.appendChild(탭줄); 탭들.forEach(function (k) { 판[k].hidden = k !== 속성탭; 판[k].setAttribute('role', 'tabpanel'); 몸.appendChild(판[k]); });
      }
      장면칸.appendChild(몸);
    }
    function 문장조각들(자, 소, 길이, 수) {   // 장면마다 문장 조각(글자 수 비율). 자막(자)과 목소리(소)는 같은 자리·같은 번호라 한 쌍으로 보인다
      var 장폭 = 길이 / 수;
      for (var 장 = 1; 장 <= 수; 장++) {
        var a = 문장들(장면글(장, 수)), 합 = a.reduce(function (t, x) { return t + x.length; }, 0) || 1, 시 = 장폭 * (장 - 1) + 장폭 * 0.03, 쓸폭 = 장폭 * 0.94, 고 = (선택.장면별 && 선택.장면별[장] && 선택.장면별[장].소리) || '', 안씀 = 고 === '원래' && !opt.원래소리막힘;
        a.forEach(function (글, k) {
          var 끝 = 시 + 쓸폭 * 글.length / 합, 레 = 자 || 소, q = 조각(레, 시 + 길이 * 0.002, 끝 - 길이 * 0.002, 길이, 자 ? 글 : (k === 0 && 장 === 1 && T.소리 ? '목소리 · ' + T.소리 : ''), (자 ? 'cz-t-sub' : 'cz-t-wave') + ' cz-t-sent' + (안씀 ? ' cz-sent-off' : '') + (고른문장 && 고른문장.장 === 장 && 고른문장.k === k ? ' cz-t-sel' : ''));
          q.dataset.s = String(장); q.dataset.k = String(k); q.tabIndex = 0; q.setAttribute('role', 'button'); q.title = '장면 ' + 장 + ' · ' + 글 + (안씀 ? ' (원래 소리 장면이라 대본 목소리는 쓰지 않아요)' : '') + '\n끌어서 옮기기 · Delete 지우기 · 눌러서 고치기';
          q.addEventListener('mouseenter', function () { 문장쌍(this, true); }); q.addEventListener('mouseleave', function () { 문장쌍(this, false); });
          q.addEventListener('keydown', function (ev) { var s0 = Number(this.dataset.s), k0 = Number(this.dataset.k); if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); 문장고르기(s0, k0); } else if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); ev.stopPropagation(); 문장지우기(s0, k0, 수); } });
          시 = 끝;
        });
        if (!a.length && 자) { var 빈 = 조각(자, 장폭 * (장 - 1) + 장폭 * 0.1, 장폭 * 장 - 장폭 * 0.1, 길이, '대본 없음', 'cz-t-sentnone'); 빈.dataset.s = String(장); }
      }
    }
    function 문장쌍(q, 켬) { [].forEach.call(tl.querySelectorAll('.cz-t-sent[data-s="' + q.dataset.s + '"][data-k="' + q.dataset.k + '"]'), function (x) { x.classList.toggle('cz-pair', 켬); }); }
    function 문장고르기(장, k) { 고른문장 = { 장: 장, k: k }; 속성탭 = '소리'; 속성키 = ''; 편집고르기(장); [].forEach.call(tl.querySelectorAll('.cz-t-sent'), function (x) { x.classList.toggle('cz-t-sel', Number(x.dataset.s) === 장 && Number(x.dataset.k) === k); }); }
    function 대본칸그리기(몸, 장, 수) {   // 속성 → 소리: 이 장면의 대본(고치면 자막과 목소리가 함께 바뀐다)
      var 칸 = el('div', 'cz-insp-set'); 칸.appendChild(el('div', 'cz-insp-sh', '대본 · 장면 ' + 장));
      var 글칸 = el('textarea', 'cz-insp-txt'); 글칸.rows = 4; 글칸.maxLength = 400; 글칸.value = 장면글(장, 수); 글칸.setAttribute('aria-label', '장면 ' + 장 + ' 대본');
      var 원 = 글칸.value; 글칸.addEventListener('change', function () { var v = 글칸.value.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim(); if (v === 원.trim()) return; var m = {}; m[장] = v; 대본바꾸기(m, '대본 고치기', 수); 알리기('대본을 고쳤어요 · 자막과 목소리가 함께 바뀌어요'); });
      칸.appendChild(글칸); 칸.appendChild(el('p', 'cz-hint', '자막과 목소리는 이 글에서 함께 만들어져요. 문장 조각을 끌어 다른 장면으로 옮기거나 Delete 로 지울 수 있어요.' + ((opt.자료 || [])[장 - 1] && opt.자료[장 - 1].영상 ? ' 영상 장면은 영상 길이를 넘는 말이 잘려요. 원래 소리를 쓰는 장면은 대본 목소리가 나오지 않아요.' : '')));
      if (고른문장 && 고른문장.장 === 장) setTimeout(function () { var a = 문장들(글칸.value), 앞 = a.slice(0, 고른문장 ? 고른문장.k : 0).join(' '), 시작 = 앞 ? 앞.length + 1 : 0, 끝 = 시작 + ((a[고른문장 ? 고른문장.k : 0]) || '').length; try { 글칸.setSelectionRange(시작, 끝); } catch (x) {} }, 0);
      몸.insertBefore(칸, 몸.firstChild);
    }
    function 넣은칸그리기(몸, 장, 수, 길이) {   // 이 장면에 넣은 효과음들(고른 것이 위) + '재생 위치에 넣기'
      var S = 효과음설정(), 목록 = 넣은효과음(), 칸 = el('div', 'cz-insp-set cz-insp-sfx'); 칸.appendChild(el('div', 'cz-insp-sh', '넣은 효과음 · 장면 ' + 장));
      목록.forEach(function (x, k) {
        if (Math.min(수, x.장면) !== 장) return;
        var 줄 = el('div', 'cz-insp-r cz-insp-in' + (k === 고른넣은 ? ' cz-insp-cur' : '')); 줄.appendChild(el('span', '', x.초.toFixed(1) + '초'));
        var 고름 = el('select', 'cz-insp-sel'); 고름.setAttribute('aria-label', '넣은 효과음 소리'); S.목록.forEach(function (t) { var o = el('option', '', 효과음이름(t.id) + (t.sec ? ' · ' + t.sec + 's' : '')); o.value = t.id; 고름.appendChild(o); }); 고름.value = x.번호;
        고름.addEventListener('change', function () { var a = 넣은효과음(); a[k].번호 = 고름.value; 넣은바꾸기(a, '효과음 바꾸기', k); });
        var 듣 = el('button', 'cz-insp-play', '▶'); 듣.type = 'button'; 듣.title = '미리 듣기'; 듣.addEventListener('click', function () { if (효과듣기 && 듣.classList.contains('on')) { 효과음멈춤(); 듣.classList.remove('on'); return; } 효과음듣기(x.번호, x.음량 !== undefined ? x.음량 : S.음량, 듣); });
        var 지 = el('button', 'cz-insp-rs', '✕'); 지.type = 'button'; 지.title = '지우기 (Delete)'; 지.setAttribute('aria-label', '넣은 효과음 지우기'); 지.addEventListener('click', function () { 넣은지우기(k); });
        줄.appendChild(고름); 줄.appendChild(듣); 줄.appendChild(지); 칸.appendChild(줄);
      });
      var 넣기단추 = el('button', 'cz-insp-btn', '+ 재생 위치에 효과음 넣기'); 넣기단추.type = 'button'; 넣기단추.style.marginTop = '6px';
      넣기단추.addEventListener('click', function () { 넣은넣기(Math.max(0, Math.min(0.999, 머리비)) * 길이, 길이, 수); });
      칸.appendChild(넣기단추); 몸.appendChild(칸);
    }
    function 효과음칸그리기(몸, 장) {   // 장면 장 → 장+1 로 넘어갈 때 나오는 전환음: 사용·소리·음량. 바꾸면 되돌리기(Ctrl+Z)에 남는다(효과음 값만 되돌린다)
      var S = 효과음설정(), 지금 = function () { return 효과음값(장); };
      var 바꾸기 = function (고칠것, 포커스) {   // 고칠것: { 끔|번호|음량: 값 | undefined }. 기본값이면 지워서 건드리지 않은 것으로 둔다
        var 전 = 선택.효과음 && 선택.효과음[장] ? JSON.parse(JSON.stringify(선택.효과음[장])) : undefined, 뒤 = Object.assign({}, 전 || {});
        Object.keys(고칠것).forEach(function (k) { if (고칠것[k] === undefined) delete 뒤[k]; else 뒤[k] = 고칠것[k]; });
        if (!Object.keys(뒤).length) 뒤 = undefined; if (JSON.stringify(전) === JSON.stringify(뒤)) return;
        var 넣기 = function (v) { var 모두 = Object.assign({}, 선택.효과음 || {}); if (v === undefined) delete 모두[장]; else 모두[장] = JSON.parse(JSON.stringify(v)); if (Object.keys(모두).length) 선택.효과음 = 모두; else delete 선택.효과음; 속성키 = ''; 타임라인그리기(); };
        효과음멈춤(); 효과포커스 = 포커스 || ''; 넣기(뒤); 기록하기({ 이름: '효과음', undo: function () { 넣기(전); }, redo: function () { 넣기(뒤); } });
      };
      var 칸 = el('div', 'cz-insp-set cz-insp-sfx'); 칸.appendChild(el('div', 'cz-insp-sh', '효과음 · 장면 ' + 장 + ' → ' + (장 + 1)));
      var 꺼짐 = !!지금().끔;
      var 줄0 = el('div', 'cz-insp-r cz-insp-in'); 줄0.appendChild(el('span', '', '사용'));
      var 켬 = el('button', 'cz-insp-tg' + (꺼짐 ? '' : ' on'), 꺼짐 ? 'OFF' : 'ON'); 켬.type = 'button'; 켬.dataset.f = 'tg'; 켬.setAttribute('aria-pressed', 꺼짐 ? 'false' : 'true'); 켬.setAttribute('aria-label', '효과음 사용');
      켬.addEventListener('click', function () { 바꾸기({ 끔: 꺼짐 ? undefined : true }, 'tg'); });
      줄0.appendChild(켬); 칸.appendChild(줄0);
      var 줄1 = el('div', 'cz-insp-r cz-insp-in'); 줄1.appendChild(el('span', '', '소리'));
      var 고름 = el('select', 'cz-insp-sel'); 고름.dataset.f = 'sel'; 고름.setAttribute('aria-label', '효과음 소리'); 고름.disabled = 꺼짐;
      var 자동 = el('option', '', '자동'); 자동.value = ''; 고름.appendChild(자동);
      S.목록.forEach(function (x) { var o = el('option', '', 효과음이름(x.id) + (x.sec ? ' · ' + x.sec + 's' : '')); o.value = x.id; 고름.appendChild(o); });
      if (지금().번호 && !S.목록.some(function (x) { return x.id === 지금().번호; })) { var 옛 = el('option', '', '목록에 없는 소리 → 자동'); 옛.value = 지금().번호; 고름.appendChild(옛); }
      고름.value = 지금().번호 || '';
      var 되1 = el('button', 'cz-insp-rs', '↺'); 되1.type = 'button'; 되1.dataset.f = 'r1'; 되1.title = '기본값으로'; 되1.disabled = !지금().번호; 되1.addEventListener('click', function () { 바꾸기({ 번호: undefined }, 'sel'); });
      고름.addEventListener('change', function () { 바꾸기({ 번호: 고름.value || undefined }, 'sel'); });
      var 듣 = el('button', 'cz-insp-play', '▶'); 듣.type = 'button'; 듣.dataset.f = 'pl'; 듣.title = '미리 듣기'; 듣.setAttribute('aria-label', '효과음 미리 듣기'); 듣.disabled = 꺼짐 || !S.목록.length;
      듣.addEventListener('click', function () { if (효과듣기 && 듣.classList.contains('on')) { 효과음멈춤(); 듣.classList.remove('on'); return; } 효과음듣기(고름.value, 막대를값(Number(막대.value)), 듣); });
      줄1.appendChild(고름); 줄1.appendChild(듣); 줄1.appendChild(되1); 칸.appendChild(줄1);
      // 음량: 가운데 = 관리자 기본 음량(vol), 왼쪽 끝 = 0, 오른쪽 끝 = 2(렌더 상한). 표시는 기본 대비 %(기본이 0이면 실제 크기 %)
      var 기본 = S.음량, 값 = 지금().음량 !== undefined ? 지금().음량 : 기본;
      var 막대를값 = function (n) { return n <= 0 ? 기본 * (1 + n / 50) : 기본 + (2 - 기본) * n / 50; }, 값을막대 = function (v) { return v <= 기본 ? (기본 > 0 ? Math.round((v / 기본 - 1) * 50) : 0) : (기본 < 2 ? Math.round((v - 기본) / (2 - 기본) * 50) : 0); };
      var 줄2 = el('div', 'cz-insp-r cz-insp-in'); 줄2.appendChild(el('span', '', '음량'));
      var 막대 = el('input', 'cz-insp-rng'); 막대.type = 'range'; 막대.min = '-50'; 막대.max = '50'; 막대.step = '1'; 막대.dataset.f = 'rng'; 막대.setAttribute('aria-label', '효과음 음량'); 막대.disabled = 꺼짐;
      막대.value = String(Math.max(-50, Math.min(50, 값을막대(값))));
      var 퍼센트 = el('b', 'cz-insp-pc'), 퍼센트갱신 = function () { var v = 막대를값(Number(막대.value)); 퍼센트.textContent = Math.round((기본 > 0 ? v / 기본 : v) * 100) + '%'; };
      var 되2 = el('button', 'cz-insp-rs', '↺'); 되2.type = 'button'; 되2.dataset.f = 'r2'; 되2.title = '기본값으로'; 되2.disabled = 지금().음량 === undefined; 되2.addEventListener('click', function () { 바꾸기({ 음량: undefined }, 'rng'); });
      막대.addEventListener('input', 퍼센트갱신);
      막대.addEventListener('change', function () { var n = Number(막대.value); 바꾸기({ 음량: n === 0 ? undefined : Math.round(Math.min(2, Math.max(0, 막대를값(n))) * 100) / 100 }, 'rng'); });   // 놓을 때 한 번만 기록
      퍼센트갱신(); 줄2.appendChild(막대); 줄2.appendChild(퍼센트); 줄2.appendChild(되2); 칸.appendChild(줄2);
      몸.appendChild(칸);
      if (효과포커스) { var f = 칸.querySelector('[data-f="' + 효과포커스 + '"]'); 효과포커스 = ''; if (f && !f.disabled) try { f.focus(); } catch (x) {} else if (f) try { 켬.focus(); } catch (x) {} }
    }
    var 줌 = 1, 줌단계 = [1, 1.5, 2, 3, 4, 6, 8];   // 타임라인 확대 단계(1 = 한눈에 보기)

    // ── 편집 기록(되돌리기·다시하기)과 장면 편집 도구(나누기·삭제·복사·붙여넣기) ── 장면 = 앞 단계의 사진·영상 카드. 제목·자막·소리는 대본·목소리에서 자동으로 만들어져 직접 자르지 않는다
    var 되돌림통 = [], 다시통 = [], 붙여넣을틀 = null, 도구버튼 = {}, 도구글 = '', 장면옮기기 = null;
    var 표시훅 = null;   // 소스 뷰어의 I/O 표시(고른 영상 장면이 있을 때만): { 읽기, 시작, 끝, 넣기 }
    var 칼모드 = false, 스냅켜짐 = true, 칼터치 = null, 끌가장 = null;   // 끌가장: 영상 조각 가장자리를 끄는 중(다시 그리거나 닫을 때 원래 구간으로 돌린다)   // 타임라인 도구: 선택/칼 · 스냅(재생선이 장면 경계에 붙음)
    function 모드바꿈(칼) { var 전 = 칼모드; 칼모드 = !!칼 && 편집가능(); tl.classList.toggle('cz-knife-on', 칼모드); [].forEach.call(tl.querySelectorAll('.cz-tl-edit [data-m]'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.m === '칼' ? 칼모드 : !칼모드)); }); var 선 = tl.querySelector('.cz-t-knife'); if (선) 선.hidden = true; if (전 !== 칼모드) 알리기(칼모드 ? '칼 · 장면을 누른 자리에서 잘라요 (선택으로 돌아가기: V)' : ''); }
    function 편집가능() { return 영상종류 === '쇼츠' && Array.isArray(opt.자료) && opt.자료.length > 0 && typeof opt.자료떼기 === 'function' && typeof opt.자료붙이기 === 'function' && typeof opt.자료복제 === 'function'; }
    function 도구갱신() { var n = 클립목록.length; if (도구버튼.되돌리기) 도구버튼.되돌리기.disabled = !되돌림통.length; if (도구버튼.다시하기) 도구버튼.다시하기.disabled = !다시통.length; if (도구버튼.삭제) 도구버튼.삭제.disabled = n <= 1; if (도구버튼.붙여넣기) 도구버튼.붙여넣기.disabled = !붙여넣을틀; if (도구버튼.글) 도구버튼.글.textContent = 도구글; }
    function 알리기(글) { 도구글 = 글 || ''; if (도구버튼.글) 도구버튼.글.textContent = 도구글; }
    function 기록하기(c) { 되돌림통.push(c); if (되돌림통.length > 50) 되돌림통.shift(); 다시통.length = 0; 도구갱신(); }
    function 기록지우기() { 되돌림통.length = 0; 다시통.length = 0; 도구갱신(); }
    function 되돌리기() { var c = 되돌림통.pop(); if (!c) { 알리기('되돌릴 것이 없어요'); return; } c.undo(); 다시통.push(c); 알리기('되돌렸어요 · ' + c.이름); 도구갱신(); }
    function 다시하기() { var c = 다시통.pop(); if (!c) { 알리기('다시 할 것이 없어요'); return; } c.redo(); 되돌림통.push(c); 알리기('다시 했어요 · ' + c.이름); 도구갱신(); }
    function 효과음장면옮김(f) { ['블록', '그림'].forEach(function (키) { (선택[키] || []).forEach(function (b) { if (Array.isArray(b.장면)) b.장면 = b.장면.map(function (n) { return f(Number(n)); }).filter(function (n, k, a) { return n > 0 && a.indexOf(n) === k; }).sort(function (a, b2) { return a - b2; }); }); });   // 장면을 정한 문구도 장면 순서를 따라간다(지운 장면만 남으면 빈 목록 = 어디에도 안 보임)
      if (Array.isArray(선택.겹침)) { var 겹새 = 선택.겹침.map(function (x) { return Object.assign({}, x, { 장면: f(Number(x.장면)) }); }).filter(function (x) { return x.장면 > 0; }); if (겹새.length) 선택.겹침 = 겹새; else delete 선택.겹침; 고른겹침 = -1; }   // 겹침(V2)도 장면 번호를 따라간다
      if (!Array.isArray(선택.효과음추가)) return; var 새 = 선택.효과음추가.map(function (x) { return Object.assign({}, x, { 장면: f(Number(x.장면)) }); }).filter(function (x) { return x.장면 > 0; }); if (새.length) 선택.효과음추가 = 새; else delete 선택.효과음추가; }   // 넣은 효과음의 장면 번호도 카드 번호에 맞춘다
    function 효과정하기(장들, k) {   // 여러 장면의 화면 효과를 한 번에 정하고 되돌리기에 남긴다
      var 전 = {}, 후 = {}; 장들.forEach(function (n) { 전[n] = 장면효과(n); 후[n] = 효과막힘(n, k) ? 전[n] : k; });
      var 넣기 = function (m) {
        var 모두 = Object.assign({}, 선택.장면별 || {});
        Object.keys(m).forEach(function (n) { var 이것 = Object.assign({}, 모두[n] || {}); if (m[n]) 이것.효과 = m[n]; else delete 이것.효과; if (Object.keys(이것).length) 모두[n] = 이것; else delete 모두[n]; });
        if (Object.keys(모두).length) 선택.장면별 = 모두; else delete 선택.장면별;
        속성키 = ''; 타임라인그리기();
      };
      넣기(후); 알리기((장들.length > 1 ? '전체 장면' : '장면 ' + 장들[0]) + ' 화면 효과 · ' + (k || '없음'));
      기록하기({ 이름: '화면 효과', undo: function () { 넣기(전); }, redo: function () { 넣기(후); } });
    }
    function 장면별옮김(f) { 효과음장면옮김(f); if (!선택.장면별) return; var 새 = {}; Object.keys(선택.장면별).forEach(function (k) { var n = f(Number(k)); if (n > 0) 새[n] = 선택.장면별[k]; }); if (Object.keys(새).length) 선택.장면별 = 새; else delete 선택.장면별; }   // f(번호) → 새 번호(0이면 버림). 창 안의 장면 설정을 카드 번호에 맞춘다(저장해 둔 것은 호스트가 같은 규칙으로 맞춘다)
    function 장면별끼움(j, 항목) { var 겹 = 항목 && 항목.__묶음 ? 항목.겹침 : null, 효 = 항목 && 항목.__묶음 ? 항목.효과 : null, 문 = 항목 && 항목.__묶음 ? 항목.문구 : null; if (항목 && 항목.__묶음) 항목 = 항목.장면별; 장면별옮김(function (n) { return n >= j + 1 ? n + 1 : n; }); if (항목 !== undefined) { 선택.장면별 = 선택.장면별 || {}; 선택.장면별[j + 1] = 항목; } if (겹 && 겹.length) 선택.겹침 = (선택.겹침 || []).concat(겹.map(function (x) { return Object.assign({}, x, { 장면: j + 1 }); })); if (효 && 효.length) 선택.효과음추가 = (선택.효과음추가 || []).concat(효.map(function (x) { return Object.assign({}, x, { 장면: j + 1 }); })); if (문) 문.forEach(function (b) { if (Array.isArray(b.장면) && b.장면.indexOf(j + 1) < 0) b.장면 = b.장면.concat([j + 1]).sort(function (x, y) { return x - y; }); }); }   // j번째 자리에 새 장면
    function 장면별뺌(j) { var 문 = (선택.블록 || []).concat(선택.그림 || []).filter(function (b) { return b && Array.isArray(b.장면) && b.장면.indexOf(j + 1) >= 0; }), 항 = 선택.장면별 ? 선택.장면별[j + 1] : undefined, 효 = (Array.isArray(선택.효과음추가) ? 선택.효과음추가 : []).filter(function (x) { return Number(x.장면) === j + 1; }).map(function (x) { return Object.assign({}, x); }), 겹 = (Array.isArray(선택.겹침) ? 선택.겹침 : []).filter(function (x) { return Number(x.장면) === j + 1; }).map(function (x) { return Object.assign({}, x); }); 장면별옮김(function (n) { return n === j + 1 ? 0 : n > j + 1 ? n - 1 : n; }); return 효.length || 문.length || 겹.length ? { __묶음: true, 장면별: 항, 효과: 효, 문구: 문, 겹침: 겹 } : 항; }   // 빠진 장면의 넣은 효과음도 함께 돌려준다(되돌리기용)   // j번째 장면이 빠짐(그 설정을 돌려준다)
    function 편집끝(장) { if (장) 편집장 = 장; 지난장 = 0; if (window.__rwPoolNow) window.__rwPoolNow(true); 갱신(); 도구갱신(); }
    function 구간기록(i, 옛s, 옛e, 새s, 새e) {   // 쓸 구간을 바꾼 기록. 슬라이더를 끄는 동안(0.9초 안)은 하나로 묶는다
      if (!편집가능() || (옛s === 새s && 옛e === 새e)) return;
      var 위 = 되돌림통[되돌림통.length - 1], 지금 = Date.now();
      if (위 && 위.구간 === i && 지금 - 위.때 < 900) { 위.새 = [새s, 새e]; 위.때 = 지금; 다시통.length = 0; 도구갱신(); return; }
      var c = { 이름: '쓸 구간', 구간: i, 때: 지금, 옛: [옛s, 옛e], 새: [새s, 새e] };
      c.undo = function () { opt.구간바꿈(i, c.옛[0], c.옛[1]); 편집끝(i + 1); }; c.redo = function () { opt.구간바꿈(i, c.새[0], c.새[1]); 편집끝(i + 1); };
      기록하기(c);
    }
    function 삭제하기(i) { if (잠김('영상')) return '영상 트랙이 잠겨 있어요 · 줄 왼쪽 자물쇠로 풀어요';   // → '' 또는 안내 글. 카드는 버리지 않고 떼어 두었다가 되돌리기 때 다시 끼운다. 다른 장면의 설정은 건드리지 않고 번호만 맞춘다
      var 카드 = opt.자료떼기(i);
      if (카드 === 'busy') { 기록지우기(); opt.자료빼기(i); 장면별뺌(i); 편집끝(i + 1); return ''; }   // 올리는 중인 카드: 되돌릴 수 없는 예전 방식
      if (!카드) return '마지막 장면은 지울 수 없어요';
      var 항목 = 장면별뺌(i);
      기록하기({ 이름: '삭제', undo: function () { opt.자료붙이기(카드, i); 장면별끼움(i, 항목); 편집끝(i + 1); }, redo: function () { opt.자료떼기(i); 장면별뺌(i); 편집끝(i + 1); } });
      편집끝(i + 1); return '';
    }
    // ── 장면 겹침(V2): 선택.겹침 = [{ 장면(1~), src(https), 종류('image'|'video'), 줄(2~5), 시작비·끝비(그 장면 안 0~1), 크기(0.1~1 가로폭 비), 가로·세로(-0.5~0.5, 가운데에서 + 오른쪽·위), 투명도 }] 장면당 4·전체 40개.
    //    시간(초)이 아니라 '장면 + 장면 안 비율'로 두어, 장면 길이(나레이션이 정함)가 바뀌어도 어긋나지 않는다. 서버가 같은 값으로 입힌다(render.js 겹침입히기).
    var 고른겹침 = -1, 겹침바 = null;
    function 겹침목록() { var a = Array.isArray(선택.겹침) ? 선택.겹침 : []; return JSON.parse(JSON.stringify(a.filter(function (x) { return x && /^https:\/\//.test(String(x.src || '')) && x.장면 >= 1 && x.끝비 > x.시작비; }))); }
    function 겹침바꾸기(새, 이름, 고를) {
      var 전 = 겹침목록(), 뒤 = JSON.parse(JSON.stringify(새)), 넣기 = function (v, k) { if (v.length) 선택.겹침 = JSON.parse(JSON.stringify(v)); else delete 선택.겹침; 고른겹침 = k; 타임라인그리기(); 겹침미리보기(); };
      넣기(뒤, 고를); 기록하기({ 이름: 이름, undo: function () { 넣기(전, -1); }, redo: function () { 넣기(뒤, 고를); } });
    }
    function 겹침넣기(f, it) {   // f = 타임라인 가로 위치(0~1). 놓은 자리의 장면에, 놓은 자리부터 장면 끝까지
      if (잠김('겹침')) { 잠긴알림('겹침'); return; } if (!편집가능() || 영상종류 !== '쇼츠') { 알리기('지금은 겹쳐 놓을 수 없어요'); return; }
      var 목록 = 겹침목록(), 수 = Math.max(1, 클립목록.length || 1), 장 = Math.min(수, Math.floor(Math.min(0.9999, Math.max(0, f)) * 수) + 1), 비 = Math.min(0.8, Math.max(0, Math.round((f * 수 - (장 - 1)) * 100) / 100));
      if (!/^https:\/\/[^\s]{4,480}$/.test(String(it && it.주소 || ''))) { 알리기('겹쳐 놓을 수 없는 주소예요 · 공백 없는 https 주소(480자 이하)만 돼요'); return; }
      if (목록.length >= 40) { 알리기('겹침은 40개까지 넣을 수 있어요'); return; } if (목록.filter(function (x) { return x.장면 === 장; }).length >= 4) { 알리기('한 장면에는 겹침을 4개까지 넣을 수 있어요'); return; }
      목록.push({ 장면: 장, src: String(it.주소), 종류: it.종류 === 'video' ? 'video' : 'image', 줄: 2, 시작비: 비, 끝비: 1, 크기: 0.32, 가로: 0, 세로: 0, 투명도: 1 });
      겹침바꾸기(목록, '겹침 넣기', 목록.length - 1); 편집고르기(장); 알리기('V2 에 겹쳐 놓았어요 · 끌어서 옮기고 양끝으로 길이를 조절해요');
    }
    function 겹침지우기(k) { if (잠김('겹침')) { 잠긴알림('겹침'); return; } var 목록 = 겹침목록(); if (!목록[k]) return; 목록.splice(k, 1); 겹침바꾸기(목록, '겹침 지우기', -1); 알리기('겹침을 지웠어요 · 되돌리기로 살릴 수 있어요'); }
    function 겹침고르기(k) { 고른겹침 = k; var x = 겹침목록()[k]; if (x) 편집고르기(x.장면); 타임라인그리기(); 겹침미리보기(); var q = tl.querySelector('.cz-t-ov[data-k="' + k + '"]'); if (q) try { q.focus({ preventScroll: true }); } catch (z) {} }   // 다시 그려도 포커스를 돌려 Delete 가 이 겹침에 닿게
    function 겹침그리기(칸, 길이, 수) {   // V2 줄 안의 조각들 + 놓기 받기 + 고른 것의 크기·위치 조절
      var 목록 = 겹침목록(), 장폭 = 길이 / 수;
      if (!목록.length) 칸.appendChild(el('em', 'cz-empty', '미디어 타일을 여기로 끌어 놓으면 영상 위에 겹쳐요'));
      목록.forEach(function (x, k) {
        var q = 조각(칸, 장폭 * (x.장면 - 1 + x.시작비), 장폭 * (x.장면 - 1 + x.끝비), 길이, x.종류 === 'video' ? '영상' : '사진', 'cz-t-ov' + (k === 고른겹침 ? ' cz-t-sel' : '')); q.dataset.k = String(k); q.tabIndex = 0; q.setAttribute('role', 'button'); q.title = '겹침 ' + (k + 1) + ' · 장면 ' + x.장면;
        ['시작', '끝'].forEach(function (m) { var 손 = el('b', 'cz-t-edge'); 손.dataset.k = m; 손.title = '끌어서 ' + m + ' 조절'; q.appendChild(손); });
        if (k === 고른겹침) { var 지움 = el('button', 'cz-t-del', '✕'); 지움.type = 'button'; 지움.title = '겹침 지우기 (Delete)'; 지움.setAttribute('aria-label', '겹침 지우기'); 지움.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); 지움.addEventListener('click', function (e) { e.stopPropagation(); 겹침지우기(k); }); q.appendChild(지움); }
        q.addEventListener('keydown', function (e) { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); 겹침지우기(k); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); 겹침고르기(k); } });
        q.addEventListener('pointerdown', function (e) {
          if (e.button !== 0 || e.target.closest('.cz-t-del')) return; e.stopPropagation(); if (잠김('겹침')) { 겹침고르기(k); return; }
          var 모서리 = e.target.closest('.cz-t-edge'), 눈 = 칸.getBoundingClientRect(); 겹침바 = { k: k, 모서리: 모서리 ? 모서리.dataset.k : '', 눈: 눈, 옛: JSON.parse(JSON.stringify(목록)), 시작x: e.clientX, 움직임: false, 폭비: x.끝비 - x.시작비, 수: 수, 오프: (e.clientX - 눈.left) / Math.max(1, 눈.width) - 장폭 * (x.장면 - 1 + x.시작비) / 길이 };
          try { q.setPointerCapture(e.pointerId); } catch (z) {} 고른겹침 = k; [].forEach.call(칸.querySelectorAll('.cz-t-ov'), function (n) { n.classList.toggle('cz-t-sel', n === q); });
        });
        q.addEventListener('pointermove', function (e) {
          if (!겹침바 || 겹침바.k !== k) return; if (Math.abs(e.clientX - 겹침바.시작x) > 3) 겹침바.움직임 = true; if (!겹침바.움직임) return;
          var b = 겹침바, f = Math.min(1, Math.max(0, (e.clientX - b.눈.left) / Math.max(1, b.눈.width))), o = b.옛[k], 장 = Math.min(b.수, Math.floor(Math.min(0.9999, f) * b.수) + 1), 비 = Math.min(1, Math.max(0, f * b.수 - (장 - 1)));
          if (b.모서리 === '시작') { var 시 = Math.min(o.끝비 - 0.05, Math.max(0, f * b.수 - (o.장면 - 1))); q.style.left = (장폭 * (o.장면 - 1 + 시) / 길이 * 100) + '%'; q.style.width = (장폭 * (o.끝비 - 시) / 길이 * 100) + '%'; b.값 = { 장면: o.장면, 시작비: 시, 끝비: o.끝비 }; }
          else if (b.모서리 === '끝') { var 끝 = Math.max(o.시작비 + 0.05, Math.min(1, f * b.수 - (o.장면 - 1))); q.style.width = (장폭 * (끝 - o.시작비) / 길이 * 100) + '%'; b.값 = { 장면: o.장면, 시작비: o.시작비, 끝비: 끝 }; }
          else { var fm = Math.min(1, Math.max(0, f - b.오프)), 장m = Math.min(b.수, Math.floor(Math.min(0.9999, fm) * b.수) + 1), 시2 = Math.min(1 - b.폭비, Math.max(0, fm * b.수 - (장m - 1))); q.style.left = (장폭 * (장m - 1 + 시2) / 길이 * 100) + '%'; b.값 = { 장면: 장m, 시작비: 시2, 끝비: 시2 + b.폭비 }; }
        });
        var 끝내기 = function (e) {
          var b = 겹침바; if (!b || b.k !== k) return; 겹침바 = null; try { q.releasePointerCapture(e.pointerId); } catch (z) {}
          if (!b.움직임 || !b.값) { 겹침고르기(k); return; }
          var 새 = b.옛.map(function (n, i) { return i === k ? Object.assign({}, n, { 장면: b.값.장면, 시작비: Math.round(b.값.시작비 * 100) / 100, 끝비: Math.round(b.값.끝비 * 100) / 100 }) : n; });
          if (새[k].장면 !== b.옛[k].장면 && 새.filter(function (n) { return n.장면 === 새[k].장면; }).length > 4) { 알리기('한 장면에는 겹침을 4개까지 넣을 수 있어요'); 타임라인그리기(); return; }
          겹침바꾸기(새, '겹침 옮기기', k); 편집고르기(새[k].장면);
        };
        q.addEventListener('pointerup', 끝내기); q.addEventListener('pointercancel', function () { 겹침바 = null; 타임라인그리기(); });
      });
      칸.addEventListener('dragover', function (e) { if (!끌린창고 || 잠김('겹침')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; 칸.classList.add('cz-t-drop'); });
      칸.addEventListener('dragleave', function () { 칸.classList.remove('cz-t-drop'); });
      칸.addEventListener('drop', function (e) { 칸.classList.remove('cz-t-drop'); if (!끌린창고) return; e.preventDefault(); var r = 칸.getBoundingClientRect(), it = 끌린창고; 끌린창고 = null; 겹침넣기((e.clientX - r.left) / Math.max(1, r.width), it); });
    }
    function 겹침조절줄(판) {   // 고른 겹침의 크기·가로·세로(가운데 = 처음 값, 왼쪽 − · 오른쪽 +)
      var k = 고른겹침, x = 겹침목록()[k]; 판.textContent = ''; if (!x) return;
      var 표 = [['크기', '<rect x="4" y="4" width="16" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14 10l4-4m0 0h-3m3 0v3" fill="none" stroke="currentColor" stroke-width="2"/>', function (v) { return Math.min(1, Math.max(0.1, 0.1 * Math.pow(10, (v + 100) / 200))); }, function (y) { return Math.round(Math.log10(Math.max(0.1, y) / 0.1) * 200 - 100); }, 'v'],
        ['가로', '<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2"/>', function (v) { return v / 200; }, function (y) { return Math.round(y * 200); }, 'h'],
        ['세로', '<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2"/>', function (v) { return v / 200; }, function (y) { return Math.round(y * 200); }, 'w']];
      표.forEach(function (r, i) {
        var 칸 = el('label', 'cz-ov-adj');칸.title = r[0]; var ic = el('span', 'cz-ov-ic'); ic.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">' + r[1] + '</svg>'; 칸.appendChild(ic);
        var inp = el('input'); inp.type = 'range'; inp.min = '-100'; inp.max = '100'; inp.step = '1'; inp.value = String(r[3]([x.크기, x.가로 || 0, x.세로 || 0][i])); inp.setAttribute('aria-label', r[0]); 칸.appendChild(inp);
        var 전 = null; inp.addEventListener('input', function () { var 목 = 겹침목록(); if (!목[k]) return; if (전 === null) 전 = JSON.parse(JSON.stringify(목)); 목[k][r[0]] = Math.round(r[2](Number(inp.value)) * 1000) / 1000; 선택.겹침 = 목; var 요소 = phone.querySelector('.cz-ovp[data-k="' + k + '"]'); if (요소) { 겹침모양(요소, 목[k]); 결과갱신(); } else 겹침미리보기(); });   // 끄는 동안은 모양만 바꾼다(그림을 다시 받지 않는다)
        inp.addEventListener('change', function () { if (전 === null) return; var 뒤 = 겹침목록(), 옛 = 전; 전 = null; 기록하기({ 이름: '겹침 ' + r[0], undo: function () { 선택.겹침 = JSON.parse(JSON.stringify(옛)); 겹침미리보기(); 타임라인그리기(); }, redo: function () { 선택.겹침 = JSON.parse(JSON.stringify(뒤)); 겹침미리보기(); 타임라인그리기(); } }); });
        판.appendChild(칸);
      });
    }
    function 겹침모양(m, x) { m.style.width = (x.크기 * 100) + '%'; m.style.left = (50 + (x.가로 || 0) * 100) + '%'; m.style.top = (50 - (x.세로 || 0) * 100) + '%'; m.style.opacity = String(x.투명도 === undefined ? 1 : x.투명도); }
    function 겹침미리보기() {   // 편집 화면에 고른 장면의 겹침을 얹는다(결과 화면은 이 요소를 복제해 재생 위치 장면·시간 창에 맞춘다)
      if (typeof phone === 'undefined') return;
      [].forEach.call(phone.querySelectorAll('.cz-ovp'), function (n) { n.remove(); });
      if (영상종류 !== '쇼츠') { 결과갱신(); return; }
      겹침목록().map(function (x, k) { return { x: x, k: k }; }).sort(function (a, b) { return (a.x.줄 || 2) - (b.x.줄 || 2) || a.k - b.k; }).forEach(function (r) {
        var x = r.x, k = r.k, m = x.종류 === 'video' ? el('video', 'cz-ovp') : el('img', 'cz-ovp'); if (x.종류 === 'video') { m.muted = true; m.preload = 'metadata'; m.playsInline = true; } m.setAttribute('referrerpolicy', 'no-referrer'); m.src = x.src; m.alt = '';
        m.dataset.k = String(k); m.dataset.scenes = String(x.장면); m.dataset.s = String(x.시작비); m.dataset.e = String(x.끝비); m.classList.toggle('cz-ovp-sel', k === 고른겹침);
        겹침모양(m, x);
        m.style.display = x.장면 === 편집장 ? '' : 'none'; phone.insertBefore(m, ttl.parentNode === phone ? ttl : null);   // 제목·자막·문구보다 아래(서버도 자막을 겹침 위에 입힌다)
      });
      결과갱신();
    }
    function 덮어쓰기(i, it) {   // 미디어 타일을 장면 칸에 놓음(다빈치 덮어쓰기): 그 장면의 사진·영상만 바뀐다. 장면 번호·설정·문구·효과음은 그대로라 번호 맞춤이 없다. → '' 또는 안내 글
      if (잠김('영상')) return '영상 트랙이 잠겨 있어요 · 줄 왼쪽 자물쇠로 풀어요';
      if (!편집가능() || typeof opt.자료새틀 !== 'function' || typeof opt.자료덮기 !== 'function') return '지금은 놓을 수 없어요';
      var r = opt.자료새틀(it.주소, it.종류, i); if (!r || !r.카드) return (r && r.오류) || '넣지 못했어요';
      var 새 = r.카드, 옛 = opt.자료덮기(i, 새); if (!옛 || 옛 === 'busy') { if (새 && 새.parentNode) 새.remove(); return '올리는 중인 장면은 바꿀 수 없어요'; }
      기록하기({ 이름: '장면 바꾸기', undo: function () { opt.자료덮기(i, 옛); 편집끝(i + 1); }, redo: function () { opt.자료덮기(i, 새); 편집끝(i + 1); } });
      편집끝(i + 1); return '';
    }
    function 복제끼우기(원, j, 이름, 고칠일) {   // 원(번호 또는 틀)을 j 자리에 끼우고 기록한다. 고칠일(): 끼운 뒤 더 할 일(구간 나누기). → '' 또는 안내 글
      var 원설정 = typeof 원 === 'number' && 선택.장면별 && 선택.장면별[원 + 1] !== undefined ? JSON.parse(JSON.stringify(선택.장면별[원 + 1])) : undefined;
      var r = opt.자료복제(원, j); if (!r || !r.카드) return (r && r.오류) || '복사하지 못했어요';
      var 원대본 = 원설정 && typeof 원설정.대본 === 'string' ? 원설정.대본 : null, 원번 = typeof 원 === 'number' ? (원 >= j ? 원 + 2 : 원 + 1) : 0;   // 원번: 끼운 뒤 원래 장면의 번호
      if (원대본 !== null) { var 반 = 문장들(원대본), 앞수 = 이름.indexOf('나누') >= 0 ? Math.ceil(반.length / 2) : 반.length; 원설정 = Object.assign({}, 원설정, { 대본: 이름.indexOf('나누') >= 0 ? 반.slice(앞수).join(' ') : '' }); }   // 나누기: 뒤쪽 문장은 새 장면으로 · 복사: 새 장면은 대본 없이(같은 말이 두 번 나오지 않게)
      장면별끼움(j, 원설정);
      var 대본전 = null, 대본후 = null; if (원대본 !== null && 이름.indexOf('나누') >= 0 && 원번 && 선택.장면별 && 선택.장면별[원번]) { 대본전 = 원대본; 대본후 = 문장들(원대본).slice(0, Math.ceil(문장들(원대본).length / 2)).join(' '); 선택.장면별[원번].대본 = 대본후; }
      var 카드 = r.카드, 후0 = 고칠일 ? 고칠일(카드) : null, 후 = 대본전 === null ? 후0 : { undo: function () { if (후0) 후0.undo(); if (선택.장면별 && 선택.장면별[원번]) 선택.장면별[원번].대본 = 대본전; }, redo: function () { if (후0) 후0.redo(); if (선택.장면별 && 선택.장면별[원번]) 선택.장면별[원번].대본 = 대본후; } };
      기록하기({ 이름: 이름, undo: function () { if (후) 후.undo(); opt.자료떼기(j); 장면별뺌(j); 편집끝(j); }, redo: function () { opt.자료붙이기(카드, j); if (후) 후.redo(); 장면별끼움(j, 원설정); 편집끝(j + 1); } });
      편집끝(j + 1); return '';
    }
    function 나누기() { if (잠김('영상')) { 잠긴알림('영상'); return; }   // 재생 위치의 장면을 둘로: 영상은 쓸 구간을 그 지점에서 갈라 두 장면, 사진은 같은 사진 두 장면
      if (!편집가능()) return; var 수n = 클립목록.length, 머리 = 머리비 * 수n, i = Math.min(수n - 1, Math.max(0, Math.floor(머리 + 1e-9))), f = 머리 - i;
      var g = (Array.isArray(opt.자료) ? opt.자료 : [])[i]; if (!g) return;
      if (!g.영상) { 알리기(복제끼우기(i, i + 1, '나누기') || '나눴어요 · 같은 사진 두 장면'); return; }
      var s = Number(g.시작) >= 0 ? Number(g.시작) : 0, e = Number(g.끝) > s ? Number(g.끝) : s + 10, m = Math.round((s + (e - s) * Math.min(0.999, Math.max(0.001, f))) * 10) / 10;
      if (m - s < 0.5 || e - m < 0.5) { 알리기('나눈 조각이 0.5초보다 짧아져요. 재생 위치를 장면 안쪽에 놓아 주세요'); return; }
      var 문제 = 복제끼우기(i, i + 1, '나누기', function (카드) { opt.구간바꿈(i, s, m); opt.구간바꿈(i + 1, m, e); return { undo: function () { opt.구간바꿈(i, s, e); }, redo: function () { opt.구간바꿈(i, s, m); opt.구간바꿈(i + 1, m, e); } }; });
      알리기(문제 || '나눴어요 · ' + 분초(m)); }
    function 삭제도구() { if (잠김('영상')) { 잠긴알림('영상'); return; } if (!편집가능()) return; 알리기(삭제하기(편집장 - 1) || '지웠어요 · 되돌리기로 살릴 수 있어요'); }
    function 복사하기() { if (!편집가능()) return; var 틀 = opt.자료복사 ? opt.자료복사(편집장 - 1) : null; if (!틀) { 알리기('올리는 중인 장면은 복사할 수 없어요'); return; } 붙여넣을틀 = 틀; 알리기('복사했어요 · 장면 ' + 편집장); 도구갱신(); }
    function 붙여넣기() { if (잠김('영상')) { 잠긴알림('영상'); return; } if (!편집가능() || !붙여넣을틀) { 알리기('복사한 장면이 없어요'); return; } 알리기(복제끼우기(붙여넣을틀, 편집장, '붙여넣기') || '붙여넣었어요 · 선택한 장면 뒤'); }
    function 타임라인그리기() {
      if (끌가장) 가장원복();   // 끄는 도중 목록이 바뀌어 다시 그리면, 끌던 값은 원래대로(기록 없는 중간값을 남기지 않는다)
      var 옛왼쪽 = tl.scrollLeft; tl.style.setProperty('--tz', String(줌));
      tl.textContent = '';
      var 길이 = Number(T.길이초) > 0 ? Number(T.길이초) : (영상종류 === '쇼츠' ? 30 : 1800), 긴 = 길이 > 180;
      var 머리 = el('div', 'cz-tl-h'); 머리.appendChild(el('b', '', '타임라인')); 머리.appendChild(el('span', '', '전체 약 ' + 시간글(길이) + ' · ' + (opt.이름표 || { 쇼츠: '쇼츠', 야담: '야담', 수면: '수면음악' }[영상종류]) + (T.장면수 ? ' · 장면 ' + T.장면수 : ''))); var 도구 = el('div', 'cz-tl-tools'); 도구.setAttribute('role', 'toolbar'); 도구.setAttribute('aria-label', '타임라인 도구');
      [['이전 장면', '⏮', function () { 장면가기(-1); }], ['다음 장면', '⏭', function () { 장면가기(1); }], ['축소', '−', function () { 줌바꿈(-1); }], ['확대', '+', function () { 줌바꿈(1); }]].forEach(function (d) { var b = el('button', 'cz-tbtn', d[1]); b.type = 'button'; b.title = d[0]; if (d[1] === '−' || d[1] === '+') b.classList.add('cz-zoom'); b.setAttribute('aria-label', d[0]); b.addEventListener('click', d[2]); if (d[1] === '−') b.disabled = 줌 <= 줌단계[0]; if (d[1] === '+') b.disabled = 줌 >= 줌단계[줌단계.length - 1]; 도구.appendChild(b); });
      도구버튼 = {};
      if (편집가능()) {   // 편집 도구(리졸브의 타임라인 도구): 나누기 · 삭제 · 복사 · 붙여넣기 · 되돌리기 · 다시하기
        var 편집줄 = el('div', 'cz-tl-tools cz-tl-edit'); 편집줄.setAttribute('role', 'toolbar'); 편집줄.setAttribute('aria-label', '편집 도구');
        [['선택', function () { 모드바꿈(false); }, 'V', ' · 장면 고르기·끌기'], ['칼', function () { 모드바꿈(true); }, 'B', ' · 누른 자리에서 자르기 (키보드: S = 재생 위치에서 나누기)']].forEach(function (d) { var b = el('button', 'cz-tbtn cz-tbtn-t', d[0]); b.type = 'button'; b.title = d[0] + d[3] + ' (' + d[2] + ')'; b.dataset.m = d[0]; b.setAttribute('aria-keyshortcuts', d[2]); b.setAttribute('aria-pressed', String(d[0] === '칼' ? 칼모드 : !칼모드)); b.addEventListener('click', d[1]); 편집줄.appendChild(b); });
        var 스냅단추 = el('button', 'cz-tbtn cz-tbtn-t', '스냅'); 스냅단추.type = 'button'; 스냅단추.title = '스냅 · 재생선이 장면 경계에 붙어요'; 스냅단추.setAttribute('aria-pressed', String(스냅켜짐)); 스냅단추.addEventListener('click', function () { 스냅켜짐 = !스냅켜짐; 스냅단추.setAttribute('aria-pressed', String(스냅켜짐)); }); 편집줄.appendChild(스냅단추);
        [['되돌리기', 되돌리기, 'Ctrl+Z', ''], ['다시하기', 다시하기, 'Ctrl+Shift+Z', ''], ['나누기', 나누기, 'S', ' · 재생 위치의 장면'], ['삭제', 삭제도구, 'Delete', ' · 고른 장면'], ['복사', 복사하기, 'Ctrl+C', ' · 고른 장면'], ['붙여넣기', 붙여넣기, 'Ctrl+V', ' · 고른 장면 뒤']].forEach(function (d) { var b = el('button', 'cz-tbtn cz-tbtn-t', d[0]); b.type = 'button'; b.title = d[0] + d[3] + ' (' + d[2] + ')'; b.dataset.n = d[0]; b.setAttribute('aria-keyshortcuts', d[2]); b.addEventListener('click', function () { d[1](); var 새 = tl.querySelector('.cz-tl-edit [data-n="' + d[0] + '"]'); if (새 && !새.disabled) 새.focus(); }); 도구버튼[d[0]] = b; 편집줄.appendChild(b); });
        머리.appendChild(편집줄); 도구버튼.글 = el('span', 'cz-tl-msg', 도구글); 도구버튼.글.setAttribute('role', 'status'); 머리.appendChild(도구버튼.글);
      }
      머리.appendChild(도구); tl.appendChild(머리); 도구갱신(); tl.classList.toggle('cz-knife-on', 칼모드 && 편집가능());
      var 눈금줄 = el('div', 'cz-trk cz-ruler'); var 시각칸 = el('span', 'cz-trk-n cz-tc', 분초(0)); 눈금줄.appendChild(시각칸); var 눈금 = el('div', 'cz-lane'); 눈금줄.appendChild(눈금);
      var 간격 = 눈금간격(길이); for (var t = 0; t <= 길이 + 1e-6; t += 간격) { var k = el('i', 'cz-tick' + (t / 길이 > 0.94 ? ' cz-tick-end' : '')); k.style.left = (t / 길이 * 100) + '%'; k.appendChild(el('span', '', 시간글(t))); 눈금.appendChild(k); }
      var 끝눈금 = 눈금.querySelector('.cz-tick-end'); if (끝눈금 && 끝눈금.previousElementSibling && 끝눈금.previousElementSibling.classList.contains('cz-tick')) 끝눈금.previousElementSibling.classList.add('cz-tick-pre');   // 좁은 화면에서 끝 글자와 겹치는 바로 앞 눈금 글자(CSS 가 숨김)
      var 헤드 = el('i', 'cz-play'); 눈금.appendChild(헤드); tl.appendChild(눈금줄);
      var 선맞춤 = function () { var 줄 = tl.querySelectorAll('.cz-trk[data-t]'); if (줄.length && 헤드.isConnected) 헤드.style.bottom = (눈금.getBoundingClientRect().bottom - 줄[줄.length - 1].getBoundingClientRect().bottom) + 'px'; };   // 재생선은 마지막 트랙 끝까지만
      if (tl._선관찰) tl._선관찰.disconnect(); try { tl._선관찰 = new ResizeObserver(선맞춤); tl._선관찰.observe(tl); tl._선관찰.observe(눈금); } catch (x) {}
      var 두는곳 = function (f) {   // 재생 위치선: 눈금·트랙을 눌러 옮긴다(리졸브의 플레이헤드). 위치는 다시 그려도 남고, 미리보기 위쪽 줄에 시각·장면이 나온다
        머리비 = Math.min(1, Math.max(0, f)); 헤드.style.left = (머리비 * 100) + '%';
        var 초 = 머리비 * 길이, 장 = Math.min(수, Math.floor(머리비 * 수) + 1);
        시각칸.textContent = 분초(초);
        뷰시각.textContent = ' · ' + 시간글(초) + (영상종류 === '쇼츠' ? ' · 장면 ' + 장 : ''); 재생시간.textContent = 시간글(초) + ' / ' + 시간글(길이);
        클립목록.forEach(function (c, n) { c.classList.toggle('cz-t-cur', n === 장 - 1); });
        장면바뀜(장); if (Array.isArray(선택.겹침) && 선택.겹침.length) 결과갱신();   // 겹침은 장면 안 시간 창이 있어 재생선이 움직일 때마다 맞춘다
      };
      위치옮김 = 두는곳;
      편집고르기 = function (n) {   // 고른 장면: 편집 화면과 속성이 따라온다(재생 위치는 그대로)
        n = Math.min(수, Math.max(1, Math.round(n) || 1)); 편집장 = n;
        클립목록.forEach(function (c, k) { c.classList.toggle('cz-t-sel', k === n - 1); }); 효과조각.forEach(function (q) { q.classList.toggle('cz-t-sel', q.dataset.a !== undefined ? q.dataset.a === String(고른넣은) : Number(q.dataset.n) === n); });
        속성그리기(n, 수, 길이); 편집장면적용(n, 수); 효과겹(phone, n); 겹침미리보기();
        편집정보.textContent = ''; if (영상종류 === '쇼츠') { [['장면', n + ' / ' + 수], ['시작', 분초(길이 * (n - 1) / 수)], ['끝', 분초(길이 * n / 수)], ['길이', (길이 / 수).toFixed(1) + 's']].forEach(function (d) { var r = el('div'); r.appendChild(el('span', '', d[0])); r.appendChild(el('b', '', d[1])); 편집정보.appendChild(r); }); }
      };
      var 이동중 = false, 슬롯 = 0, 표시선 = el('i', 'cz-t-drop'); 표시선.hidden = true;
      var 끌넣은 = null, 눌린클립 = -1, 눌린효과 = 0, 눌린자리 = 0, 끌고있음 = false, 위치계산 = function (e, 붙임) { var r = 눈금.getBoundingClientRect(), f = (e.clientX - r.left) / Math.max(1, r.width); if (붙임 !== false && 스냅켜짐 && !칼모드 && 수 > 1) { var k = Math.round(f * 수) / 수; if (Math.abs(k - f) * r.width <= 6) f = k; } 두는곳(f); };   // 스냅: 장면 경계 6px 안이면 붙는다 · 칼 모드에서는 누른 자리 그대로
      if (tl.__핸들) tl.__핸들.forEach(function (h) { tl.removeEventListener(h[0], h[1]); }); tl.__핸들 = [];   // 다시 그릴 때 옛 핸들러를 걷어낸다(쌓이지 않게)
      var 달기 = function (t, f) { tl.addEventListener(t, f); tl.__핸들.push([t, f]); };
      달기('pointerdown', function (e) { if (e.target.closest('.cz-trk-n') || e.target.closest('.cz-tl-h')) return;
        var 가장 = e.target.closest && e.target.closest('.cz-t-edge');   // 영상 조각 가장자리: 끌어서 쓸 구간의 시작·끝을 조절
        if (가장 && 가장.dataset.k === '제목끝' && !칼모드 && e.button === 0) { if (잠김('제목')) { 잠긴알림('제목'); return; } var 제칸 = 가장.parentNode; 끌가장 = { 종류: '제목', x: e.clientX, 폭: Math.max(8, 제칸.parentNode.getBoundingClientRect().width), 전시간: 문구시간, 전초: 문구초, 끝0: Math.round(제목끝), 조각: 제칸, 값: Math.round(제목끝) }; try { tl.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); return; }   // 제목 오른쪽 끝: 끌어서 문구가 보이는 시간(처음 N초만)
        if (가장 && !칼모드 && 편집가능() && e.button === 0) { if (잠김('영상')) { 잠긴알림('영상'); return; } var 칸 = 가장.parentNode, 번 = 클립목록.indexOf(칸), 자 = (Array.isArray(opt.자료) ? opt.자료 : [])[번]; if (번 >= 0 && 자 && 자.영상) { var s0 = Number(자.시작) >= 0 ? Number(자.시작) : 0, e0 = Number(자.끝) > s0 ? Number(자.끝) : s0 + 10; 끌가장 = { i: 번, 쪽: 가장.dataset.k, x: e.clientX, 폭: Math.max(8, 칸.getBoundingClientRect().width), s0: s0, e0: e0, s: s0, e: e0 }; try { tl.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); return; } }
        if (칼모드 && 편집가능() && e.button === 0 && e.target.closest('.cz-t-clip')) { if (잠김('영상')) { 잠긴알림('영상'); return; } if (e.pointerType === 'touch') { 칼터치 = { x: e.clientX, y: e.clientY }; return; } e.preventDefault(); 위치계산(e, false); 나누기(); return; }   // 칼: 누른 자리에서 그 장면을 둘로(재생선도 그 자리로)
        var 문조각 = e.target.closest('.cz-t-txt'); if (문조각) { 문구열기훅(문조각.dataset.kind, Number(문조각.dataset.i)); return; } var 효과 = e.target.closest('.cz-t-sfx'); var 문 = e.target.closest('.cz-t-sent'); if (문) { if (잠김('자막')) { 문장고르기(Number(문.dataset.s), Number(문.dataset.k)); return; } 끌문장 = { 장: Number(문.dataset.s), k: Number(문.dataset.k), x: e.clientX, 움직임: false, 조각: 문 }; try { tl.setPointerCapture(e.pointerId); } catch (x) {} return; }
        if (효과 && 효과.dataset.a !== undefined) { if (잠김('효과음')) { 넣은고르기(Number(효과.dataset.a)); return; } 끌넣은 = { k: Number(효과.dataset.a), x: e.clientX, 조각: 효과, 왼: parseFloat(효과.style.left) || 0, 움직임: false }; try { tl.setPointerCapture(e.pointerId); } catch (x) {} return; } if (효과) { 눌린효과 = Number(효과.dataset.n); 눌린자리 = e.clientX; 끌고있음 = false; 눌린클립 = -1; try { tl.setPointerCapture(e.pointerId); } catch (x) {} return; }   // 효과음 조각: 누르면 그 장면을 골라 속성에 효과음 칸을 연다(재생선은 그대로)
        var 클립 = e.target.closest('.cz-t-clip'); 눌린클립 = 클립 ? 클립목록.indexOf(클립) : -1; 눌린자리 = e.clientX;
        if (눌린클립 >= 0) { try { tl.setPointerCapture(e.pointerId); } catch (x) {} return; }   // 클립 위: 움직임이 작으면 장면 고르기, 끌면 재생선 이동
        끌고있음 = true; 위치계산(e); try { tl.setPointerCapture(e.pointerId); } catch (x) {} });
      var 이동끝내기 = function () { if (이동중 && 클립목록[눌린클립]) 클립목록[눌린클립].classList.remove('cz-t-drag'); 표시선.hidden = true; 이동중 = false; };
      달기('pointermove', function (e) {
        if (끌가장 && 끌가장.종류 === '제목') { var 게 = 끌가장, 최소초 = 1; if (Math.abs(e.clientX - 게.x) > 4) 게.움직임 = true; if (!게.움직임) return; 게.값 = Math.round(Math.min(Math.min(60, 길이), Math.max(최소초, 게.끝0 + (e.clientX - 게.x) / 게.폭 * 길이))); 게.조각.style.width = Math.max(0.3, 게.값 / 길이 * 100) + '%'; 알리기('제목 · 처음 ' + 게.값 + '초만 보여요'); return; }
        if (끌가장) { var 초 = (e.clientX - 끌가장.x) / 끌가장.폭 * (길이 / 수), g = 끌가장, 반 = function (n) { return Math.round(n * 10) / 10; };   // 장면 폭 = 장면 시간(어림) 이라 그만큼 끌면 그 초만큼 바뀐다
          if (g.쪽 === '시작') { g.s = 반(Math.min(g.e0 - 0.5, Math.max(0, g.e0 - 60, g.s0 + 초))); g.e = g.e0; } else { g.e = 반(Math.max(g.s0 + 0.5, Math.min(g.s0 + 60, g.e0 + 초))); g.s = g.s0; }
          opt.구간바꿈(g.i, g.s, g.e); 알리기('장면 ' + (g.i + 1) + ' · 쓸 구간 ' + 반(g.s) + '–' + 반(g.e) + 's (' + 반(g.e - g.s) + 's)'); return; }
        if (칼모드 && 편집가능() && !끌고있음 && !끌문장 && !끌넣은) { var 칼레인 = 클립목록[0] && 클립목록[0].parentNode, 칼대상 = e.target.closest && e.target.closest('.cz-t-clip'), 칼선 = tl.querySelector('.cz-t-knife'); if (칼레인 && 칼대상) { if (!칼선) { 칼선 = el('i', 'cz-t-knife'); 칼레인.appendChild(칼선); } var 칼r = 칼레인.getBoundingClientRect(); 칼선.style.left = ((e.clientX - 칼r.left) / Math.max(1, 칼r.width) * 100) + '%'; 칼선.hidden = false; } else if (칼선) 칼선.hidden = true; }
        if (끌문장) { if (Math.abs(e.clientX - 끌문장.x) > 4) 끌문장.움직임 = true; if (끌문장.움직임) { 끌문장.조각.style.transform = 'translateX(' + (e.clientX - 끌문장.x) + 'px)'; 끌문장.조각.classList.add('cz-dragging'); } return; }
        if (끌넣은) { var 레0 = 끌넣은.조각.parentNode.getBoundingClientRect(), d = (e.clientX - 끌넣은.x) / Math.max(1, 레0.width) * 100; if (Math.abs(e.clientX - 끌넣은.x) > 3) 끌넣은.움직임 = true; if (끌넣은.움직임) 끌넣은.조각.style.left = Math.max(0, Math.min(99.5, 끌넣은.왼 + d)) + '%'; return; }
        if (눌린클립 >= 0 && 편집가능() && !잠김('영상') && !끌고있음) {   // 장면 조각을 끌면 순서가 바뀐다(리졸브처럼). 재생선 이동은 눈금을 끈다
          if (!이동중 && Math.abs(e.clientX - 눌린자리) > 4) { 이동중 = true; 클립목록[눌린클립].classList.add('cz-t-drag'); if (!표시선.parentNode) 클립목록[눌린클립].parentNode.appendChild(표시선); }
          if (이동중) { var 레 = 클립목록[눌린클립].parentNode.getBoundingClientRect(), 수n = 클립목록.length; 슬롯 = Math.min(수n, Math.max(0, Math.round((e.clientX - 레.left) / Math.max(1, 레.width) * 수n))); 표시선.hidden = false; 표시선.style.left = (슬롯 / 수n * 100) + '%'; }
          return;
        }
        if (눌린클립 >= 0 && !끌고있음 && Math.abs(e.clientX - 눌린자리) > 4) 끌고있음 = true; if (끌고있음) 위치계산(e); });
      달기('pointerup', function (e) {
        if (끌가장 && 끌가장.종류 === '제목') { var 제끈 = 끌가장; 끌가장 = null; var 후시간 = '초', 후초 = 제끈.값; if (제끈.움직임 && (후시간 !== 제끈.전시간 || 후초 !== 제끈.전초)) { 문구시간 = 후시간; 문구초 = 후초; 갱신(); 기록하기({ 이름: '제목 시간', undo: function () { 문구시간 = 제끈.전시간; 문구초 = 제끈.전초; 갱신(); 타임라인그리기(); }, redo: function () { 문구시간 = 후시간; 문구초 = 후초; 갱신(); 타임라인그리기(); } }); } 타임라인그리기(); return; }
        if (끌가장) { var 끈가 = 끌가장; 끌가장 = null; if (끈가.s !== 끈가.s0 || 끈가.e !== 끈가.e0) { 구간기록(끈가.i, 끈가.s0, 끈가.e0, 끈가.s, 끈가.e); 편집끝(끈가.i + 1); } else 편집고르기(끈가.i + 1); return; }
        if (칼터치) { var 터 = 칼터치; 칼터치 = null; if (칼모드 && 편집가능() && Math.abs(e.clientX - 터.x) <= 6 && Math.abs(e.clientY - 터.y) <= 6 && e.target.closest && e.target.closest('.cz-t-clip')) { 위치계산(e, false); 나누기(); } return; }   // 터치: 밀어서 옮기는 손가락은 자르지 않고, 거의 안 움직이고 뗄 때만 자른다
        if (끌문장) { var 끈문 = 끌문장; 끌문장 = null; if (!끈문.움직임) { 문장고르기(끈문.장, 끈문.k); return; }
          var 레1 = 끈문.조각.parentNode.getBoundingClientRect(), 비1 = Math.max(0, Math.min(0.999, (e.clientX - 레1.left) / Math.max(1, 레1.width))), 수1 = Math.max(1, 클립목록.length || 1), 새장 = Math.floor(비1 * 수1) + 1;
          var 같은 = [].filter.call(tl.querySelectorAll('.cz-t-sent[data-s="' + 새장 + '"]'), function (x) { return x.parentNode === 끈문.조각.parentNode && x !== 끈문.조각; }), 자리 = 같은.filter(function (x) { var b = x.getBoundingClientRect(); return b.left + b.width / 2 < e.clientX; }).length;
          끈문.조각.style.transform = ''; if (새장 === 끈문.장 && 자리 === 끈문.k) { 끈문.조각.classList.remove('cz-dragging'); return; }   // 제자리
          문장옮기기(끈문.장, 끈문.k, 새장, 자리, 수1); return; }
        if (끌넣은) { var 끈 = 끌넣은; 끌넣은 = null; if (끈.움직임) 넣은옮기기(끈.k, (parseFloat(끈.조각.style.left) || 0) / 100); else 넣은고르기(끈.k); return; }
        if (눌린효과 > 0) { var 효번 = 눌린효과; 눌린효과 = 0; 끌고있음 = false; 눌린클립 = -1; if (Math.abs(e.clientX - 눌린자리) <= 4) { 소스닫기(); 편집고르기(효번); } return; }
        if (이동중) { var a = 눌린클립, 도착 = 슬롯 > a ? 슬롯 - 1 : 슬롯; 이동끝내기(); 눌린클립 = -1; 끌고있음 = false; if (도착 !== a && 장면옮기기) { 편집장 = 도착 + 1; 장면옮기기(a, 도착); 알리기('순서를 바꿨어요 · 장면 ' + (a + 1) + ' → ' + (도착 + 1)); } return; }
        if (눌린클립 >= 0 && !끌고있음) { 장면쪽으로(); 소스닫기(); 편집고르기(눌린클립 + 1); } 눌린클립 = -1; 끌고있음 = false; });   // 장면을 누르면 속성 칸이 장면 속성으로
      달기('pointerleave', function () { var 선 = tl.querySelector('.cz-t-knife'); if (선) 선.hidden = true; });
      달기('pointercancel', function () { 칼터치 = null; if (끌가장) { var 제취소 = 끌가장.종류 === '제목'; 가장원복(); if (제취소) 타임라인그리기(); } if (끌문장) { 끌문장.조각.style.transform = ''; 끌문장 = null; } 끌넣은 = null; 눌린효과 = 0; 이동끝내기(); 눌린클립 = -1; 끌고있음 = false; });
      var 문구있음 = !!String(opt.문구 || '').trim(), 제목끝 = 문구초값() !== null ? Math.min(문구초값(), 길이) : 길이, 구성 = 보일화면() === '자동' ? '전체화면형' : 보일화면();
      if (영상종류 === '쇼츠' && !가로) {
        var 제 = 트랙줄('제목'); if ((문구있음 || 구성 === '제목고정형' || 구성 === '가운데영상형') && 제목끝 > 0) { var 제조각 = 조각(제, 0, 제목끝, 길이, 문구있음 ? String(opt.문구).trim() : '제목', 'cz-t-title'); if (문구시간쓰기 && 화면 !== '제목고정형' && 화면 !== '가운데영상형') { var 제손 = el('b', 'cz-t-edge'); 제손.dataset.k = '제목끝'; 제손.title = '끌어서 문구가 보이는 시간 조절'; 제조각.appendChild(제손); } if (문구시간쓰기 && 종류 !== '상품쇼츠') { var 지움 = el('button', 'cz-t-del', '✕'); 지움.type = 'button'; 지움.title = '제목 숨기기 (Delete)'; 지움.setAttribute('aria-label', '제목 숨기기'); 지움.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); 지움.addEventListener('click', function (e) { e.stopPropagation(); 제목숨기기(); }); 제조각.appendChild(지움); 제조각.tabIndex = 0; 제조각.addEventListener('keydown', function (e) { if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); 제목숨기기(); } }); } } else 제.appendChild(el('em', 'cz-empty', '제목 없음'));
      }
      var 수 = Math.max(1, Number(T.사진수) || Number(T.장면수) || (긴 ? Math.min(24, Math.max(3, Math.round(길이 / 300))) : Math.min(12, Math.max(3, Math.round(길이 / 5))))), 영 = 트랙줄(영상종류 === '쇼츠' ? '영상' : '장면'), 썸 = T.사진 || [];
      클립목록 = []; for (var i = 0; i < 수; i++) { var 새조각 = 조각(영, 길이 * i / 수, 길이 * (i + 1) / 수, 길이, 썸[i] ? '' : '장면 ' + (i + 1), 'cz-t-clip', /^(blob:|https:\/\/|data:image\/)/.test(썸[i] || '') ? 썸[i] : ''), 영상자료 = 편집가능() ? (Array.isArray(opt.자료) ? opt.자료 : [])[i] : null;
        if (영상자료 && 영상자료.영상) ['시작', '끝'].forEach(function (k) { var 손 = el('b', 'cz-t-edge'); 손.dataset.k = k; 손.title = '끌어서 쓸 구간의 ' + k + ' 조절'; 새조각.appendChild(손); });
        클립목록.push(새조각); }
      if (영상종류 === '쇼츠' && 편집가능()) { var 겹레인 = 트랙줄('겹침'), 겹줄 = 겹레인.parentNode; tl.insertBefore(겹줄, 영.parentNode); 겹침그리기(겹레인, 길이, 수); if (고른겹침 >= 0 && 겹침목록()[고른겹침]) { var 조절 = el('div', 'cz-ov-bar'); 겹침조절줄(조절); tl.insertBefore(조절, 영.parentNode); } 겹침미리보기(); }   // V2: 영상 줄 바로 위
      클립목록.forEach(function (c, k) {   // 키보드: 탭으로 닿고 Enter·Space 로 장면 고르기
        c.tabIndex = 0; c.setAttribute('role', 'button'); var 자 = (Array.isArray(opt.자료) ? opt.자료 : [])[k], 구간말 = 자 && 자.영상 && Number(자.끝) > Number(자.시작) ? ' · 영상 ' + (Math.round(Number(자.시작) * 10) / 10) + '–' + (Math.round(Number(자.끝) * 10) / 10) + 's (' + (Math.round((Number(자.끝) - Number(자.시작)) * 10) / 10) + 's)' : ''; var 장시 = 길이 / 수, 원소 = 선택.장면별 && 선택.장면별[k + 1] && 선택.장면별[k + 1].소리, 길면 = 자 && 자.영상 && 원소 !== '원래' && 원소 !== '둘다' && Number(자.끝) - Number(자.시작) > 장시 * 1.1 ? ' · 장면 약 ' + (Math.round(장시 * 10) / 10) + 's 보다 길어서 뒤가 잘릴 수 있어요' : ''; c.title = '장면 ' + (k + 1) + 구간말 + 길면; c.setAttribute('aria-label', '장면 ' + (k + 1) + 구간말 + ' 고르기');
        c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); 소스닫기(); 편집고르기(k + 1); } });
        c.addEventListener('dragover', function (e) { if (!끌린창고 || !편집가능()) return; e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'; 클립목록.forEach(function (x) { x.classList.toggle('cz-t-drop', x === c); }); });   // 놓을 자리 표시: 장면 칸에 테두리
        c.addEventListener('dragleave', function (e) { if (!c.contains(e.relatedTarget)) c.classList.remove('cz-t-drop'); });
        c.addEventListener('drop', function (e) { if (!끌린창고) return; e.preventDefault(); var it = 끌린창고; 끌린창고 = null; 클립목록.forEach(function (x) { x.classList.remove('cz-t-drop'); }); 소스닫기(); var 문제 = 덮어쓰기(k, it); 알리기(문제 || '장면 ' + (k + 1) + ' 을(를) 바꿨어요'); });
      });
      if (영상종류 === '수면' && opt.사진별 === true && 분위기편()) {   // 화면 효과 줄: 장면 위에 얹는 눈·비·안개 등
        var 효레 = 트랙줄('화면 효과'); tl.insertBefore(효레.parentNode, 영.parentNode);
        for (var 효i = 1; 효i <= Math.min(수, 40); 효i++) (function (n) {
          var k = 장면효과(n); if (!k) return;
          var q = 조각(효레, 길이 * (n - 1) / 수, 길이 * n / 수, 길이, k, 'cz-t-fx'), x = el('button', 'cz-fx-x', '×'); x.type = 'button'; x.title = '장면 ' + n + ' 효과 빼기';
          x.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); x.addEventListener('pointerup', function (e) { e.stopPropagation(); }); x.addEventListener('click', function (e) { e.stopPropagation(); 효과정하기([n], ''); });
          q.appendChild(x); q.addEventListener('click', function () { 편집고르기(n); });
        })(효i);
        if (!효레.querySelector('.cz-seg')) 효레.appendChild(el('em', 'cz-empty', '속성에서 장면에 넣을 효과를 골라요'));
      }
      var 방식 = 자막방식 || '구절형', 자막칸 = 긴 ? 30 : ({ 구절형: 3, 문장형: 5, 단어형: 1.2 }[방식] || 3), 자막수 = Math.min(긴 && 수 ? 수 * 4 : 80, Math.max(1, Math.floor(길이 / 자막칸)));
      var 문장판 = 대본켜짐(); var 자 = 트랙줄('자막'); if (문장판) 문장조각들(자, null, 길이, 수); else if (v0().자막끄기) 자.appendChild(el('em', 'cz-empty', '자막 끔')); else if (영상종류 === '수면') 자.appendChild(el('em', 'cz-empty', '음악 영상은 자막이 필요할 때만 넣어요')); else for (var j = 0; j < 자막수; j++) 조각(자, 길이 * j / 자막수 + 길이 * 0.004, 길이 * (j + 1) / 자막수 - 길이 * 0.004, 길이, '', 'cz-t-sub');
      (function () {   // 문구 줄: 글자·그림 문구가 보이는 장면(전체면 처음부터 끝까지). 누르면 그 문구 설정
        var 목록 = 블록목록().map(function (b, i) { return { 이름: '글자 ' + (i + 1), 장면: b.장면, 종류: '블록', i: i, 있음: !!String(b.글 || '').trim() }; }).concat((선택.그림 || []).map(function (g, i) { return { 이름: '그림 ' + (i + 1), 장면: g.장면, 종류: '그림', i: i, 있음: true }; })).filter(function (x) { return x.있음; });
        if (!목록.length || 영상종류 !== '쇼츠') return;
        var 문트 = 트랙줄('문구'), 폭3 = 길이 / 수;
        목록.forEach(function (x, j) {
          var 구간들 = []; if (!Array.isArray(x.장면)) 구간들.push([1, 수]); else x.장면.forEach(function (n) { if (n > 수) return; var 끝 = 구간들[구간들.length - 1]; if (끝 && 끝[1] === n - 1) 끝[1] = n; else 구간들.push([n, n]); });
          구간들.forEach(function (r) { var q = 조각(문트, 폭3 * (r[0] - 1) + 길이 * 0.003, 폭3 * r[1] - 길이 * 0.003, 길이, x.이름, 'cz-t-txt'); q.dataset.kind = x.종류; q.dataset.i = String(x.i); q.style.top = (j * 100 / 목록.length) + '%'; q.style.height = (100 / 목록.length) + '%'; q.title = x.이름 + (Array.isArray(x.장면) ? ' · 장면 ' + x.장면.join(',') : ' · 영상 내내') + ' (누르면 설정)'; });
        });
      })();
      var 소 = 트랙줄(영상종류 === '수면' ? '음악' : '소리'); if (문장판) 문장조각들(null, 소, 길이, 수); else 조각(소, 0, 길이, 길이, (영상종류 === '수면' ? '배경 음악' : '목소리') + (T.소리 ? ' · ' + T.소리 : ''), 'cz-t-wave');
      효과조각 = []; if (영상종류 === '쇼츠') {
        var 효 = 트랙줄('효과음'), S = 효과음설정(), 장폭 = 길이 / 수, 폭 = Math.max(길이 * 0.012, 0.25), 넣은 = 넣은효과음();
        if (!S.받음) 효.appendChild(el('em', 'cz-empty', '효과음 정보를 불러오지 못했어요'));
        else {
          if (S.켜짐 && 수 >= 2 && S.최대 >= 1) for (var e = 1; e < 수 && e <= S.최대; e++) {
            var 설 = 효과음값(e), 자리 = 장폭 * (e - 1) + Math.max(0, 장폭 - S.앞), 끔 = !!설.끔;   // v38: 앞 장면 시작 + max(0, 앞 장면 길이 − lead)
            var q = 조각(효, 자리, Math.min(길이, 자리 + 폭), 길이, '', 'cz-t-sfx' + (끔 ? ' cz-sfx-off' : '') + (!끔 && (설.번호 || 설.음량 !== undefined) ? ' cz-sfx-mine' : ''));
            q.dataset.n = String(e); q.tabIndex = 0; q.setAttribute('role', 'button');
            q.title = '장면 ' + e + ' → ' + (e + 1) + ' · ' + (끔 ? '사용 안 함' : (효과음이름(설.번호) || '자동') + ' · ' + Math.round((설.음량 !== undefined ? 설.음량 : S.음량) / (S.음량 || 1) * 100) + '%');
            q.setAttribute('aria-label', '효과음 ' + q.title);
            q.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); 고른넣은 = -1; 편집고르기(Number(this.dataset.n)); } else if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); ev.stopPropagation(); if (효과음값(Number(this.dataset.n)).끔 !== true) 자동효과끄기(Number(this.dataset.n)); } });
            효과조각.push(q);
          }
          넣은.forEach(function (x, k) {   // 고객이 넣은 효과음: 끌어서 옮기고, 눌러 고르고, Delete 로 지운다
            var 장 = Math.min(수, Math.max(1, x.장면)), 시 = Math.min(길이 - 0.05, 장폭 * (장 - 1) + x.초), q = 조각(효, 시, Math.min(길이, 시 + 폭), 길이, '', 'cz-t-sfx cz-sfx-add' + (고른넣은 === k ? ' cz-t-sel' : ''));
            q.dataset.a = String(k); q.tabIndex = 0; q.setAttribute('role', 'button'); q.title = '넣은 효과음 · ' + (효과음이름(x.번호) || x.번호) + ' · 장면 ' + 장 + ' · ' + x.초.toFixed(1) + '초'; q.setAttribute('aria-label', q.title + ' (Delete 로 지우기)');
            q.addEventListener('keydown', function (ev) { var i = Number(this.dataset.a); if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); 넣은고르기(i); } else if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); ev.stopPropagation(); 넣은지우기(i); } });
            효과조각.push(q);
          });
          if (!효.querySelector('.cz-t-sfx')) 효.appendChild(el('em', 'cz-empty', '효과음 없음 · 두 번 누르면 넣어요'));
          효.title = '두 번 누르면 그 자리에 효과음을 넣어요';
          달기('dblclick', function (ev) { var r = 효.getBoundingClientRect(); if (ev.clientY < r.top || ev.clientY > r.bottom || ev.clientX < r.left || ev.clientX > r.right) return; if (효과조각.some(function (q) { var b = q.getBoundingClientRect(); return ev.clientX >= b.left - 2 && ev.clientX <= b.right + 2; })) return; 넣은넣기(Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width))) * 길이, 길이, 수); });   // 타임라인이 포인터를 잡으므로 줄 위치로 판단
        }
      }
      if (영상종류 === '쇼츠' && Array.isArray(opt.자료) && opt.자료.some(function (x) { return x && x.영상; })) {   // 원래 소리 줄: 영상 장면에서 영상 자체의 소리가 나오는 곳(다빈치의 A2)
        var 원 = 트랙줄('원래 소리'), 장폭2 = 길이 / 수;
        opt.자료.forEach(function (x, k) { if (!x || !x.영상 || k >= 수) return; var 고 = (선택.장면별 && 선택.장면별[k + 1] && 선택.장면별[k + 1].소리) || '', 막힘 = !!opt.원래소리막힘;
          var 나옴 = !막힘 && (고 === '원래' || 고 === '둘다'), 자동 = !막힘 && !고;
          if (!나옴 && !자동) return;
          var q = 조각(원, 장폭2 * k + 길이 * 0.004, 장폭2 * (k + 1) - 길이 * 0.004, 길이, 고 === '둘다' ? '원래 소리 · 작게' : (자동 ? '자동' : '원래 소리'), 'cz-t-orig' + (자동 ? ' cz-orig-auto' : '') + (고 === '둘다' ? ' cz-orig-low' : ''));
          q.title = '장면 ' + (k + 1) + ' · ' + (자동 ? '원래 소리가 있으면 원래 소리 (속성 → 소리에서 바꿔요)' : 고 === '둘다' ? '원래 소리를 작게 깔고 대본 목소리' : '영상 원래 소리만');
        });
        if (!원.querySelector('.cz-seg')) 원.appendChild(el('em', 'cz-empty', '원래 소리 안 씀'));
      }
      if (영상종류 === '야담' && !document.querySelector('input[name="df-ybgm"][value="끔"]:checked')) { var 배 = 트랙줄('배경음'); 조각(배, 0, 길이, 길이, '잔잔한 배경음', 'cz-t-bgm'); }
      두는곳(머리비); 편집고르기(편집장); tl.scrollLeft = 옛왼쪽; 도구갱신(); 선맞춤();
      function 장면가기(방향) {   // 이전·다음 장면의 시작으로 재생선을 옮긴다
        var 지금 = Math.min(수 - 1, Math.floor(머리비 * 수 + 1e-6)), 시작쪽 = 지금 / 수, 목표 = 방향 > 0 ? 지금 + 1 : (머리비 - 시작쪽 > 0.002 ? 지금 : 지금 - 1);
        두는곳(Math.min(1, Math.max(0, 목표 / 수 + 1e-4))); 편집고르기(Math.min(수, Math.max(0, 목표)) + 1);   // 이전·다음 장면 버튼은 재생선과 고른 장면을 함께 옮긴다(키보드로도 장면을 고를 수 있게)
      }
      function 줌바꿈(방향) {
        var k = 줌단계.indexOf(줌) + 방향; if (k < 0 || k >= 줌단계.length) return; 줌 = 줌단계[k]; 타임라인그리기(); var 눌렀던 = tl.querySelector('.cz-tbtn[title="' + (방향 > 0 ? '확대' : '축소') + '"]'); if (눌렀던 && !눌렀던.disabled) 눌렀던.focus(); else { var 짝 = tl.querySelector('.cz-tbtn[title="' + (방향 > 0 ? '축소' : '확대') + '"]'); if (짝) 짝.focus(); }
        tl.scrollLeft = Math.max(0, 머리비 * (tl.scrollWidth - 80) + 80 - tl.clientWidth / 2);   // 재생선이 가운데 오게
      }
    }
    function v0() { return 합치기(선택, 종류).값; }
    function 타임라인만들기() { 타임라인그리기(); 눌림목록.push(타임라인그리기); }
    function 만들기() {
      body.textContent = ''; lib.textContent = ''; 눌림목록 = [];
      var c1 = 카드('모양 고르기', '골라 두면 아래 값이 알맞게 채워져요', '*');
      c1.classList.add('cz-fold'); c1.querySelector('.cz-ch').setAttribute('aria-expanded', 'false');   // 처음엔 접어 둔다(공간 절약). 머리에 지금 고른 모양이 보인다
      var 지금모양 = el('b', 'cz-now'); c1.querySelector('.cz-ch h3').appendChild(지금모양);
      눌림목록.push(function () { var t = (템플릿목록 || []).filter(function (x) { return x.id === 선택.템플릿; })[0]; 지금모양.textContent = t ? '지금: ' + t.이름 : '지금: 직접 꾸미기'; });
      var g = el('div', 'cz-grid'); c1.appendChild(g);
      var 직접 = el('button', 'cz-opt'); 직접.type = 'button'; 직접.classList.add('cz-opt-self'); 직접.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'; 직접.appendChild(el('b', '', '직접 꾸미기')); 직접.title = '템플릿 없이 아래에서 하나씩 정해요';
      직접.addEventListener('click', function () { delete 선택.템플릿; 갱신(); }); g.appendChild(직접); 눌림목록.push(function () { 직접.setAttribute('aria-pressed', String(!선택.템플릿)); });
      var 모양그룹 = function (이름, 그림) { var 머 = el('div', 'cz-shp-h'); 머.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="' + 그림 + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'; 머.appendChild(el('span', '', 이름)); var 판 = el('div', 'cz-grid cz-grid-shp'); c1.appendChild(머); c1.appendChild(판); return { 머: 머, 판: 판 }; };
      var 한줄 = 모양그룹('1줄 자막', 'M5 12h14'), 두줄 = 모양그룹('2줄 자막', 'M5 9h14M5 15h14');   // 템플릿의 기본 줄 수로 나눈다(고른 뒤 자막 탭에서 줄 수는 바꿀 수 있다)
      (템플릿목록 || []).filter(function (t) { return t.종류.indexOf(종류) >= 0; }).forEach(function (t) {
        var b = el('button', 'cz-opt'); b.type = 'button'; b.appendChild(el('b', '', t.이름)); var 겉 = 모양겉(t.기본.자막모양), 미니 = el('span', 'cz-mini'); 미니.setAttribute('aria-hidden', 'true'); 미니.innerHTML = '<svg viewBox="0 0 54 96" focusable="false">' + (화면그림[t.화면구성] || '<rect class="ph" width="54" height="96"/>') + '</svg>'; var 자막샘플 = el('i', 'cz-mini-s', '가나다'); 자막샘플.style.color = 겉.c || '#fff'; if (겉.bg) 자막샘플.style.background = 겉.bg; 자막샘플.style.fontFamily = (글꼴들.find(function (g) { return g[0] === t.기본.글꼴; }) || 글꼴들[0])[2]; if (겉.s && 겉.s !== '0') 자막샘플.style.webkitTextStroke = '0.4px #000'; 자막샘플.style.fontWeight = String(겉.w || 800); 미니.appendChild(자막샘플); b.insertBefore(미니, b.firstChild); b.title = t.설명 || '';   // 설명 글은 화면에서 빼고 마우스를 올리면 보인다
        b.addEventListener('click', function () { 선택.템플릿 = t.id; if (화면가능(t.화면구성)) { 화면 = t.화면구성; 화면바꿈 = true; } ['자막모양', '글꼴', '자막크기', '줄수', '줄길이', '핵심색', '자막색'].forEach(function (k) { delete 선택[k]; }); if (!위치바꿈) 자막위치 = t.자막위치 || 자막위치; 갱신(); });
        (Number(t.기본.줄수) >= 2 ? 두줄 : 한줄).판.appendChild(b); 눌림목록.push(function () { b.setAttribute('aria-pressed', String(선택.템플릿 === t.id)); b.style.display = (!가로 && 화면목록.length > 1 && (화면 === '자동' ? '전체화면형' : 화면) !== t.화면구성) ? 'none' : ''; });   // 고른 화면 구성의 모양만 보인다
      });
      [한줄, 두줄].forEach(function (z) { 눌림목록.push(function () { var 보임 = Array.prototype.some.call(z.판.children, function (b) { return b.style.display !== 'none'; }); z.머.style.display = z.판.style.display = 보임 ? '' : 'none'; }); });   // 그 화면 구성에 맞는 템플릿이 없으면 소제목도 숨긴다
      var 빈말 = el('p', 'cz-hint', ''); c1.insertBefore(빈말, g);
      눌림목록.push(function () { var 구성 = 화면 === '자동' ? '전체화면형' : 화면, 있음 = (템플릿목록 || []).some(function (t) { return t.종류.indexOf(종류) >= 0 && t.화면구성 === 구성; }); 빈말.textContent = (!가로 && 화면목록.length > 1) ? (있음 ? '\'' + 구성.replace('형', '') + '\' 구성에 맞는 모양만 보여요' : '이 화면 구성은 준비된 모양이 없어요. 아래에서 직접 꾸며 보세요') : ''; 빈말.style.display = 빈말.textContent ? '' : 'none'; });
      if (화면목록.length > 1 && !가로) {   // 화면 구성: 미리보기 아래에 그림 카드로 둔다
        var 판 = 카드('화면 구성', '바꾸기', '화면'); var 줄 = el('div', 'cz-lay-row'); 줄.style.gridTemplateColumns = 'repeat(' + Math.min(4, 화면목록.length) + ', minmax(0, 1fr))'; 줄.setAttribute('role', 'group'); 줄.setAttribute('aria-label', '화면 구성'); 판.appendChild(줄);
        화면목록.forEach(function (it) {
          var b = el('button', 'cz-lay-b'); b.type = 'button'; b.disabled = !!it.꺼짐; b.title = 화면설명[it.값] || '';
          var 그림 = el('span', 'cz-lay-pic'); 그림.innerHTML = '<svg viewBox="0 0 54 96" aria-hidden="true" focusable="false">' + (화면그림[it.값] || '<rect class="ph" width="54" height="96"/>') + '</svg>';
          b.appendChild(그림); b.appendChild(el('b', '', it.값.replace('형', ''))); b.appendChild(el('small', '', 화면설명[it.값] || ''));
          b.addEventListener('click', function () { 화면 = it.값; 화면바꿈 = true; var 지금t = (템플릿목록 || []).filter(function (x) { return x.id === 선택.템플릿; })[0]; if (지금t && 지금t.화면구성 !== (it.값 === '자동' ? '전체화면형' : it.값)) delete 선택.템플릿; 갱신(); }); 눌림목록.push(function () { b.setAttribute('aria-pressed', String(화면 === it.값)); }); 줄.appendChild(b);
        });
        판.appendChild(줄);
        var 지금구성 = el('b', 'cz-now'); 판.querySelector('.cz-ch h3').appendChild(지금구성);   // 접어 두고 머리에 지금 구성만 보인다(템플릿 칸을 넓게)
        눌림목록.push(function () { 지금구성.textContent = '지금: ' + (화면 === '자동' ? '전체화면형' : 화면).replace('형', ''); });
      }
      // 영상 제작 방식: 화면 구성 아래. 고르면 신청 칸의 제작 방식이 바뀐다 (요금은 분당 포인트로 보여 준다)
      if (제작방식 && 제작방식.목록 && 제작방식.목록.length) {
        var 판2 = 카드('영상 제작 방식', '요금이 달라져요', '화면'); var 줄2 = el('div', 'cz-lay-row'); 줄2.style.gridTemplateColumns = 'repeat(' + Math.min(4, 제작방식.목록.length) + ', minmax(0, 1fr))'; 줄2.setAttribute('role', 'group');
        제작방식.목록.forEach(function (it) {
          var b = el('button', 'cz-lay-b'); b.type = 'button'; b.disabled = !!it.꺼짐; b.title = it.설명 || '';
          if (it.그림) { var 그 = el('span', 'cz-lay-pic'); 그.innerHTML = it.그림; b.appendChild(그); }
          b.appendChild(el('b', '', it.값)); b.appendChild(el('small', '', it.부제 || '')); if (it.요금) b.appendChild(el('small', '', it.요금));
          b.addEventListener('click', function () { 제작값 = it.값; 제작바꿈 = true; 갱신(); }); 눌림목록.push(function () { b.setAttribute('aria-pressed', String(제작값 === it.값)); }); 줄2.appendChild(b);
        });
        판2.appendChild(줄2); var 안내2 = el('p', 'cz-mnote'); 판2.appendChild(안내2);
        눌림목록.push(function () { var it = 제작방식.목록.filter(function (x) { return x.값 === 제작값; })[0]; 안내2.textContent = it ? (it.설명 || '') : ''; });
      }
      // 제목 설정: 위쪽 제목 띠(제목고정형)·제목 글자(제목고정형·가운데영상형). 슬라이더는 모두 가운데가 기본이다
      var c1b = 카드('제목 설정', '위쪽 문구의 띠와 글자', '제목'); c1b.classList.add('cz-nested'); var 제목행들 = []; var 제목믹서 = el('div', 'cz-mix');
      var 형태행 = el('div', 'cz-mixr'), 위치행 = 형태행, 믹서행 = 형태행;   // 페이더 4개를 두 묶음(글자 형태 · 화면 위치)으로, 모두 세로로 한 줄
      제목믹서.appendChild(형태행);   // [12-07] 페이더 4개를 두 묶음이 아니라 한 줄 4열로
      var 부머리 = function (이름, 그림, 색) { var h = el('div', 'cz-nch'), i = el('i', 'cz-nci'); i.setAttribute('aria-hidden', 'true'); i.style.setProperty('--sc', 색); i.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + 그림 + '"/></svg>'; h.appendChild(i); h.appendChild(el('span', '', 이름)); return h; };
      var 칩그림 = function (b, d, 글) { b.classList.add('cz-ic'); b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>'; b.appendChild(el('span', '', 글 != null ? 글 : b.textContent)); };   // 아이콘 위 + 글씨 아래 카드형 칩(글씨는 그대로 둠)
      var 밑줄그림 = { '끔': 'M6 17L12 4l6 13M8.5 12h7', '켬': 'M6 15L12 3l6 12M8.5 10h7M5 20h14' };
      var 부카드 = function (이름, 그림, 색) { var b = el('div', 'cz-nc'); b.appendChild(부머리(이름, 그림, 색)); return b; };   // 설정 묶음 = 작은 명함 카드(색 아이콘 + 이름)
      // 제목 문구 직접 고치기(2026-12-01): 글자 바꾸기 · 띄어쓰기 · 줄바꿈('|', 최대 2줄, 18자 안). 값은 신청 화면의 위쪽 문구와 같은 것이라 opt.문구바꿈 으로 거기에도 바로 쓴다. 취소하거나 처음 모양으로 하면 열 때의 문구로 돌아간다
      var 원래문구 = String(opt.문구 || '');   // 제목문제 는 바깥(닫기 앞)에 둔다 — 적용상태가 읽는다
      var 문구행 = el('div', 'cz-ttl-edit cz-ttl-main'); var 문구이름 = el('label', '', '제목 문구'); 문구이름.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7V5h14v2M12 5v14M9 19h6"/></svg>'); 문구행.appendChild(문구이름); var 문구칸 = el('input', 'cz-ttl-in'); 문구칸.type = 'text'; 문구칸.maxLength = 18; 문구칸.value = 원래문구; 문구칸.placeholder = '화면 위쪽에 보일 제목'; 문구칸.setAttribute('aria-label', '제목 문구 (18자까지, | 로 줄바꿈)');
      var 줄바꿈단추 = el('button', 'cz-btn', '줄바꿈 넣기'); 줄바꿈단추.type = 'button'; var 문구알림 = el('p', 'cz-hint cz-ttl-msg', '미리보기 제목을 두 번 눌러도 고칠 수 있어요 · Enter 는 줄바꿈(최대 2줄) · 비우면 제목이 없어요'); 문구알림.setAttribute('role', 'status');
      문구행.appendChild(문구칸); 문구행.appendChild(줄바꿈단추);
      var 문구부 = 부카드('문구', 'M5 6V4h14v2M12 4v16M9 20h6', '#ff9f5a'); 문구부.appendChild(문구행); 문구부.appendChild(문구알림); c1b.appendChild(문구부);
      var 위치부 = 부카드('위치·크기', 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3', '#f0c060'); 위치부.appendChild(제목믹서); c1b.appendChild(위치부);
      var 정렬부 = 부카드('정렬·밑줄', 'M7 4v7a5 5 0 0010 0V4M5 21h14', '#74b6ff'); c1b.appendChild(정렬부);
      function 문구바꾸기(v, 칸도) {
        opt.문구 = v; 문구샘플 = String(v).trim() || '화면 위 제목 문구'; if (칸도) 문구칸.value = v;
        if (선택.제목구간) { var 글들 = Array.from(제목정리문(v)), 남음 = 선택.제목구간.filter(function (g) { return 구간찾기(글들, g.글, g.번 || 0) >= 0; }); if (남음.length !== 선택.제목구간.length) { if (남음.length) 선택.제목구간 = 남음; else delete 선택.제목구간; } }   // 글을 고쳐서 없어진 글자의 꾸밈은 함께 지운다(서버도 못 찾으면 건너뜀)
        제목문제 = typeof opt.문구검사 === 'function' ? (opt.문구검사(v) || '') : ''; 문구알림.textContent = 제목문제 || '미리보기 제목을 두 번 눌러도 고칠 수 있어요 · Enter 는 줄바꿈(최대 2줄) · 비우면 제목이 없어요'; 문구알림.classList.toggle('cz-bad', !!제목문제);
        if (typeof opt.문구바꿈 === 'function') { try { opt.문구바꿈(v); } catch (x) {} } 적용상태(); 갱신(); 타임라인그리기();
      }
      문구칸.addEventListener('input', function () { 문구바꾸기(문구칸.value, false); });
      // 미리보기 제목을 두 번 눌러(또는 F2) 그 자리에서 고치기(2026-12-06): Enter = 줄바꿈('|', 최대 2줄), 18자 안. 값은 위 '제목 문구' 칸과 같아 어느 쪽에서 고쳐도 서로 맞는다
      var 인라인 = null, 마지막제목눌림 = 0, 열림시각 = 0; ttx.classList.add('cz-ttx'); ttx.title = '두 번 누르면 제목 글을 고칠 수 있어요';
      function 제목인라인끝() { if (!인라인) return; var t = 인라인; 인라인 = null; 열림시각 = 0; if (t.parentNode) t.parentNode.removeChild(t); ttx.style.visibility = ''; }
      function 제목인라인시작() {
        if (인라인 && Date.now() - 열림시각 < 700) return;   // 직접 센 두 번 누르기와 브라우저의 dblclick 이 겹쳐 두 번 열리지 않게
        if (인라인 && (!인라인.isConnected || document.activeElement !== 인라인)) 제목인라인끝();   // 안 닫힌 채 남은 편집 칸은 정리하고 다시 연다
        if (인라인 || 가로 || 잠김('제목') || ttx.style.display === 'none') return;
        선택하기('제목글자', 0, true);   // 고치는 동안 제목 설정(글자 꾸미기)이 옆에 보이게
        var ta = el('textarea', 'cz-ttl-inl'); ta.rows = 2; ta.maxLength = 18; ta.spellcheck = false; ta.value = String(opt.문구 || '').replace(/\|/g, '\n'); ta.setAttribute('aria-label', '제목 글 고치기 (Enter = 줄바꿈, 바깥을 누르면 끝)');
        function 맞추기() { var cs = getComputedStyle(ttx); ta.style.left = ttx.style.left; ta.style.top = ttx.style.top; ta.style.fontSize = cs.fontSize; ta.style.lineHeight = cs.lineHeight; ta.style.letterSpacing = cs.letterSpacing; ta.style.color = cs.color; ta.style.fontFamily = cs.fontFamily; ta.style.width = (Math.max(ttx.offsetWidth, phone.clientWidth * 0.5) + 24) + 'px'; ta.style.height = (parseFloat(cs.lineHeight) * 2 || 40) + 'px'; }
        ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && ta.value.indexOf('\n') >= 0) e.preventDefault(); if (e.key === 'Escape' || (e.key === 'Enter' && e.ctrlKey)) { e.preventDefault(); ta.blur(); } e.stopPropagation(); });
        ta.addEventListener('input', function () { var 줄 = ta.value.replace(/\r/g, '').split('\n'); if (줄.length > 2) 줄 = [줄[0], 줄.slice(1).join('')]; ta.value = 줄.join('\n'); 문구바꾸기(줄.join('|'), true); 맞추기(); });
        ['select', 'mouseup', 'keyup', 'touchend', 'input'].forEach(function (ev) { ta.addEventListener(ev, function () { if (ev === 'select' && Date.now() - 열림시각 < 250) return; /* 열 때 글 전체가 자동으로 잡히는 것은 고른 글자가 아니다 */ setTimeout(function () { if (ta.isConnected) 고른글갱신(ta); }, 0); }); });   // 미리보기 편집 칸에서 드래그로 고른 글자 = 글자 꾸미기 대상(칸을 벗어나도 고른 글자는 남는다)
        ta.addEventListener('blur', 제목인라인끝); ['pointerdown', 'mousedown', 'click', 'dblclick'].forEach(function (ev) { ta.addEventListener(ev, function (e) { e.stopPropagation(); }); });
        phone.appendChild(ta); ttx.style.visibility = 'hidden'; 인라인 = ta; 열림시각 = Date.now(); 맞추기(); ta.focus(); ta.select();
      }
      ttx.addEventListener('dblclick', function (e) { e.preventDefault(); 제목인라인시작(); });
      ttx.addEventListener('keydown', function (e) { if (e.key === 'F2') { e.preventDefault(); 제목인라인시작(); } });
      줄바꿈단추.addEventListener('click', function () { var v = 문구칸.value; if (v.indexOf('|') >= 0 || v.length >= 18) { 문구칸.focus(); return; } var a = 문구칸.selectionStart == null ? v.length : 문구칸.selectionStart; 문구칸.value = v.slice(0, a) + '|' + v.slice(a); 문구바꾸기(문구칸.value, false); 문구칸.focus(); try { 문구칸.setSelectionRange(a + 1, a + 1); } catch (x) {} });
      눌림목록.push(function () { 문구행.querySelectorAll('input,button').forEach(function (b) { b.disabled = 잠김('제목'); }); });
      문구원래로 = function () { if (String(opt.문구 || '') !== 원래문구 || 문구칸.value !== 원래문구) 문구바꾸기(원래문구, true); };   // 믹서처럼 세로 페이더를 나란히(스크롤 없이 한눈에)
      function 제목슬라이더(이름, 키, 기본, 변환, 역변환, 띠만, 모양, 힌트) {
        var r = el('div', 'cz-row ' + (모양 || 'cz-fd')); r.appendChild(el('label', '', 이름)); if (힌트) { r.appendChild(el('span', 'cz-fdh cz-fdh-up', 힌트[0])); r.appendChild(el('span', 'cz-fdh cz-fdh-dn', 힌트[1])); } var sl = el('input'); sl.type = 'range'; sl.min = -50; sl.max = 50; sl.step = 1; sl.setAttribute('aria-label', '제목 ' + 이름 + ' (가운데가 기본)'); if (!모양 || 모양 === 'cz-fd') sl.setAttribute('aria-orientation', 'vertical');
        sl.addEventListener('input', function () { if (Number(sl.value) === 0) delete 선택[키]; else 선택[키] = 변환(Number(sl.value)); 갱신(); }); r.appendChild(sl); 믹서행.appendChild(r);   // 가운데(0)는 건드리지 않은 것과 같다
        눌림목록.push(function () { var v = 합치기(선택, 종류).값[키]; sl.value = String(v === undefined ? 0 : Math.round(수(역변환(v), -50, 50, 0))); });
        제목행들.push({ r: r, 띠만: !!띠만 });
      }
      var 선형 = function (기준, 아래폭, 위폭) { return [function (v) { return Math.round((기준 + v * (v < 0 ? 아래폭 : 위폭) / 50) * 1000) / 1000; }, function (x) { return (x - 기준) / ((x < 기준 ? 아래폭 : 위폭) / 50); }]; };
      var 높이식 = 선형(0.184, 0.084, 0.116), 크기식 = 선형(1, 0.5, 0.6);
      제목슬라이더('띠 높이', '제목높이', 0.184, 높이식[0], 높이식[1], true);
      제목슬라이더('글자 크기', '제목크기', 1, 크기식[0], 크기식[1], false, undefined, ['+ 크게', '− 작게']);
      제목슬라이더('글자 사이', '제목자간', 0, function (v) { return Math.round(v * 0.003 * 1000) / 1000; }, function (x) { return x / 0.003; }, false, undefined, ['+ 넓게', '− 좁게']);   // [12-06] 가운데(0) = 원래 간격, 왼쪽 − 좁게 · 오른쪽 + 넓게(서버 제목자간 -0.15~0.15)
      믹서행 = 위치행;
      제목슬라이더('위·아래', '제목세로', 0.09, function (v) { var g = 기본세로(), r = 세로범위(); return Math.round((v > 0 ? g - (g - r[0]) * (v / 50) : g + (r[1] - g) * (-v / 50)) * 1000) / 1000; }, function (x) { var g = 기본세로(), r = 세로범위(); return -(x - g) / (((x < g ? g - r[0] : r[1] - g) / 50) || 1); }, false, 'cz-fd', false, undefined, ['↑ 위', '↓ 아래']);   // 위쪽이 + (글자가 위로)
      제목슬라이더('왼쪽·오른쪽', '제목가로', 0.5, function (v) { return Math.round((0.5 + v / 100) * 100) / 100; }, function (x) { return (x - 0.5) * 100; }, false, undefined, ['→ 오른쪽', '← 왼쪽']);
      var 세로범위 = function () { return 제목상태 ? 제목상태.세로범위 : [0.02, 0.17]; };
      var 기본세로 = function () { return 제목상태 ? 제목상태.기본세로 : 0.09; };
      var 밑줄행 = el('div', 'cz-ttl-edit'); 밑줄행.appendChild(el('label', '', '밑줄')); 칩묶음(밑줄행, [['끔', '없음'], ['켬', '밑줄']], function () { return 합치기(선택, 종류).값.제목밑줄 ? '켬' : '끔'; }, function (x) { if (x === '켬') 선택.제목밑줄 = true; else delete 선택.제목밑줄; }, '제목 밑줄'); 정렬부.appendChild(밑줄행);
      Array.prototype.forEach.call(밑줄행.querySelectorAll('.cz-chip'), function (b, n) { 칩그림(b, 밑줄그림[n ? '켬' : '끔'], n ? '밑줄' : '없음'); });
      // ── 줄별 정렬 + 드래그로 고른 글자 꾸미기(2026-12-06): 값은 제목정렬(줄 순서)·제목구간([{글, 번, 밑줄, 밑줄색, 두께, 크기, 글꼴, 글자색}]) — 서버 title_range.js 가 같은 규칙으로 그린다
      var 정렬줄 = el('div', 'cz-ttl-align'), 정렬행들 = [], 정렬그림 = { '왼쪽': 'M3 4h14M3 9h9M3 14h12', '가운데': 'M3 4h14M6 9h8M4 14h12', '오른쪽': 'M3 4h14M8 9h9M5 14h12' };
      [0, 1].forEach(function (i) {
        var 행 = el('div', 'cz-ttl-edit'); var 줄라벨 = el('label', '', (i + 1) + '번째 줄'); 줄라벨.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 20 12" width="16" height="10" aria-hidden="true" style="vertical-align:-1px;margin-right:4px"><path d="' + (i ? 'M2 9h16' : 'M2 3h16') + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>'); 행.appendChild(줄라벨); var 묶 = el('div', 'cz-chips'); 묶.setAttribute('role', 'group'); 묶.setAttribute('aria-label', (i + 1) + '번째 줄 정렬');
        ['왼쪽', '가운데', '오른쪽'].forEach(function (m) {
          var b = el('button', 'cz-chip cz-ico'); b.type = 'button'; b.title = m + ' 정렬'; b.setAttribute('aria-label', (i + 1) + '번째 줄 ' + m + ' 정렬'); b.innerHTML = '<svg viewBox="0 0 20 18" width="20" height="16" aria-hidden="true"><path d="' + 정렬그림[m] + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
          b.addEventListener('click', function () { var 목 = (합치기(선택, 종류).값.제목정렬 || []).slice(0, 2); while (목.length < 2) 목.push('가운데'); 목[i] = m; if (목.every(function (x) { return x === '가운데'; })) delete 선택.제목정렬; else 선택.제목정렬 = 목; 갱신(); });
          묶.appendChild(b); 눌림목록.push(function () { b.setAttribute('aria-pressed', String(((합치기(선택, 종류).값.제목정렬 || [])[i] || '가운데') === m)); b.disabled = 잠김('제목'); });
        });
        행.appendChild(묶); 정렬줄.appendChild(행); 정렬행들.push(행);
      });
      정렬부.appendChild(정렬줄); 눌림목록.push(function () { 정렬행들[1].style.display = 제목줄(문구샘플).length > 1 ? '' : 'none'; });
      var 꾸밈판 = el('div', 'cz-ttl-deco'), 고른구간 = null, 고른이유 = '', 꾸밈안내 = el('p', 'cz-hint cz-ttl-sel', ''); 꾸밈안내.setAttribute('role', 'status'); 꾸밈판.classList.add('cz-nc'); 꾸밈판.appendChild(부머리('글자 꾸미기', 'M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z', '#6ee7a0')); 꾸밈판.appendChild(꾸밈안내);
      var 구간목록 = function () { return (선택.제목구간 || []).map(function (g) { return Object.assign({}, g); }); };
      var 지금구간 = function () { return 고른구간 ? (선택.제목구간 || []).filter(function (g) { return g.글 === 고른구간.글 && g.번 === 고른구간.번; })[0] || null : null; };
      function 고른글읽기(원천) {   // 제목 문구 칸 또는 미리보기 편집 칸에서 드래그로 고른 글자 → { 글, 번 } (번 = 같은 글 중 몇 번째인지, 서버와 같은 방식) 또는 { 이유 }. 편집 칸의 줄바꿈(\n)은 '|' 와 같은 한 글자로 본다
        var 칸 = 원천 || 문구칸, v = String(칸.value).replace(/\n/g, '|'), s0 = 칸.selectionStart, e0 = 칸.selectionEnd; if (s0 == null || e0 == null || e0 <= s0) return { 이유: '' };
        var 원 = v.slice(s0, e0); if (원.indexOf('|') >= 0) return { 이유: '줄바꿈(|)을 뺀 한 줄 안에서 골라 주세요' };
        var 앞공백 = 원.length - 원.replace(/^\s+/, '').length, 글 = 원.replace(/\*/g, '').replace(이모지식, '').replace(/\s+/g, ' ').trim(); if (!글) return { 이유: '' };
        var 앞 = v.slice(0, s0 + 앞공백).replace(/\*/g, '').replace(이모지식, '').replace(/\s+/g, ' ').replace(/^ /, ''), 시작 = Array.from(앞).length, ch = Array.from(제목정리문(v)), g = Array.from(글), from = 0, k = 0;
        for (;;) { var p = 글자찾기(ch, g, from); if (p < 0 || p > 시작 || k > 17) return { 이유: '같은 글이 겹쳐 있어 이 글자는 고를 수 없어요' }; if (p === 시작) return { 글: 글, 번: k }; from = p + g.length; k++; }
      }
      function 고른글갱신(원천) { var r = 고른글읽기(원천 && 원천.nodeType ? 원천 : null); 고른구간 = r.글 ? { 글: r.글, 번: r.번 } : null; 고른이유 = r.이유 || ''; 눌림갱신(); }
      ['select', 'mouseup', 'keyup', 'touchend'].forEach(function (ev) { 문구칸.addEventListener(ev, function () { setTimeout(고른글갱신, 0); }); });
      문구칸.addEventListener('input', 고른글갱신);
      function 구간바꾸기(변경) {
        if (!고른구간 || 잠김('제목')) return;
        var 목 = 구간목록(), i = -1; 목.forEach(function (g, n) { if (g.글 === 고른구간.글 && g.번 === 고른구간.번) i = n; });
        var g = i >= 0 ? 목[i] : { 글: 고른구간.글, 번: 고른구간.번 };
        Object.keys(변경).forEach(function (k) { if (변경[k] === null) delete g[k]; else g[k] = 변경[k]; });
        if (!g.밑줄) { delete g.밑줄색; delete g.두께; }
        var 효과 = Object.keys(g).length > 2;
        if (i >= 0) { if (효과) 목[i] = g; else 목.splice(i, 1); } else if (효과) { if (목.length >= 8) { 꾸밈안내.textContent = '꾸밀 수 있는 글자는 8곳까지예요'; return; } 목.push(g); }
        if (목.length) 선택.제목구간 = 목; else delete 선택.제목구간; 갱신();
      }
      var 꾸밈칸들 = [];   // 글자를 고른 때만 쓰는 칸(밑줄 색·굵기는 밑줄을 켠 때만)
      var 글자색줄 = el('div', 'cz-ttl-edit cz-ttl-fc'); 글자색줄.appendChild(el('label', '', '글자 색')); 꾸밈칸들.push(글자색줄);   // [12-07] 고른 글자의 색(밑줄 색을 따로 안 고르면 밑줄도 이 색)
      (function () { var 묶 = el('div', 'cz-chips cz-swatches'); 묶.setAttribute('role', 'group'); 묶.setAttribute('aria-label', '고른 글자 색');
        var 색표 = [['기본 색', null], ['흰색', '#FFFFFF'], ['노랑', '#FFE14D'], ['분홍', '#FF4D8D'], ['빨강', '#FF4D4D'], ['주황', '#FF9A3D'], ['초록', '#2EE6A6'], ['하늘', '#4DC3FF'], ['보라', '#B58CFF']];
        색표.forEach(function (it) { var b = el('button', 'cz-chip cz-sw'); b.type = 'button'; b.title = it[0]; b.setAttribute('aria-label', '글자 색 ' + it[0]); if (it[1]) b.style.setProperty('--sw', it[1]); else { b.classList.add('cz-sw-auto'); b.textContent = 'A'; } b.addEventListener('click', function () { 구간바꾸기({ 글자색: it[1] }); }); 묶.appendChild(b); 눌림목록.push(function () { var g = 지금구간(); b.setAttribute('aria-pressed', String(((g && g.글자색) || null) === it[1])); }); });
        var 직접 = el('input', 'cz-sw-in'); 직접.type = 'color'; 직접.value = '#ffe14d'; 직접.title = '직접 고르기'; 직접.setAttribute('aria-label', '글자 색 직접 고르기'); 직접.addEventListener('input', function () { 구간바꾸기({ 글자색: 직접.value.toUpperCase() }); }); 묶.appendChild(직접);
        글자색줄.appendChild(묶); })();
      var 밑줄칩 = el('div', 'cz-ttl-edit'); 밑줄칩.appendChild(el('label', '', '밑줄')); 꾸밈칸들.push(밑줄칩);
      (function () { var 묶 = el('div', 'cz-chips'); 묶.setAttribute('role', 'group'); 묶.setAttribute('aria-label', '고른 글자 밑줄');
        [['끔', '없음', null], ['켬', '밑줄', true]].forEach(function (it) { var b = el('button', 'cz-chip'); b.type = 'button'; 칩그림(b, 밑줄그림[it[0]], it[1]); b.addEventListener('click', function () { 구간바꾸기({ 밑줄: it[2] }); }); 묶.appendChild(b); 눌림목록.push(function () { var g = 지금구간(); b.setAttribute('aria-pressed', String(!!(g && g.밑줄) === (it[0] === '켬'))); }); });
        밑줄칩.appendChild(묶); })();
      var 밑줄색줄 = el('div', 'cz-ttl-edit cz-ttl-ul'); 밑줄색줄.appendChild(el('label', '', '밑줄 색')); 꾸밈칸들.push(밑줄색줄);
      (function () { var 묶 = el('div', 'cz-chips cz-swatches'); 묶.setAttribute('role', 'group'); 묶.setAttribute('aria-label', '밑줄 색');
        var 색표 = [['글자색과 같게', null], ['분홍', '#FF4D8D'], ['노랑', '#FFE14D'], ['초록', '#2EE6A6'], ['하늘', '#4DC3FF'], ['주황', '#FF9A3D'], ['보라', '#B58CFF'], ['빨강', '#FF4D4D'], ['흰색', '#FFFFFF']];
        색표.forEach(function (it) { var b = el('button', 'cz-chip cz-sw'); b.type = 'button'; b.title = it[0]; b.setAttribute('aria-label', '밑줄 색 ' + it[0]); if (it[1]) b.style.setProperty('--sw', it[1]); else { b.classList.add('cz-sw-auto'); b.textContent = 'A'; } b.addEventListener('click', function () { 구간바꾸기({ 밑줄색: it[1] }); }); 묶.appendChild(b); 눌림목록.push(function () { var g = 지금구간(); b.setAttribute('aria-pressed', String(((g && g.밑줄색) || null) === it[1])); }); });
        var 직접 = el('input', 'cz-sw-in'); 직접.type = 'color'; 직접.value = '#ff4d4d'; 직접.title = '직접 고르기'; 직접.setAttribute('aria-label', '밑줄 색 직접 고르기'); 직접.addEventListener('input', function () { 구간바꾸기({ 밑줄색: 직접.value.toUpperCase() }); }); 묶.appendChild(직접);
        밑줄색줄.appendChild(묶); })();
      var 굵기줄 = el('div', 'cz-ttl-edit cz-ttl-ul'); 굵기줄.appendChild(el('label', '', '밑줄 굵기')); 꾸밈칸들.push(굵기줄);
      (function () { var 묶 = el('div', 'cz-chips'); 묶.setAttribute('role', 'group'); 묶.setAttribute('aria-label', '밑줄 굵기');
        [[1, 2.2, '가늘게'], [2, 3.6, '보통'], [3, 5.2, '굵게']].forEach(function (it) { var b = el('button', 'cz-chip cz-ico'); b.type = 'button'; b.title = it[2]; b.setAttribute('aria-label', '밑줄 굵기 ' + it[2]); b.innerHTML = '<svg viewBox="0 0 24 14" width="24" height="14" aria-hidden="true"><text x="12" y="8" text-anchor="middle" font-size="9" font-weight="700" fill="currentColor">가</text><rect x="2" y="' + (11 - it[1] / 2) + '" width="20" height="' + it[1] + '" rx="1" fill="currentColor"/></svg>'; b.addEventListener('click', function () { 구간바꾸기({ 두께: it[0] === 1 ? null : it[0] }); }); 묶.appendChild(b); 눌림목록.push(function () { var g = 지금구간(); b.setAttribute('aria-pressed', String(((g && g.두께) || 1) === it[0])); }); });
        굵기줄.appendChild(묶); })();
      var 크기줄 = el('div', 'cz-row cz-fd-h'); 크기줄.appendChild(el('label', '', '글자 크기')); 꾸밈칸들.push(크기줄);
      (function () { var sl = el('input'); sl.type = 'range'; sl.min = -50; sl.max = 50; sl.step = 1; sl.setAttribute('aria-label', '고른 글자 크기 (가운데가 기본)');
        sl.addEventListener('input', function () { var x = Number(sl.value); 구간바꾸기({ 크기: x === 0 ? null : Math.round((1 + x * (x < 0 ? 0.5 : 0.6) / 50) * 100) / 100 }); }); 크기줄.appendChild(sl);
        눌림목록.push(function () { var g = 지금구간(), c = g && g.크기 ? g.크기 : 1; sl.value = String(Math.round(c < 1 ? (c - 1) * 50 / 0.5 : (c - 1) * 50 / 0.6)); }); })();
      var 글꼴줄 = el('div', 'cz-ttl-edit'); 글꼴줄.appendChild(el('label', '', '글꼴')); 꾸밈칸들.push(글꼴줄);
      (function () { var 묶 = el('div', 'cz-chips'); 묶.setAttribute('role', 'group'); 묶.setAttribute('aria-label', '고른 글자 글꼴');
        [['', '기본', '']].concat(글꼴들.map(function (g) { return [g[0], g[1], g[2]]; })).forEach(function (it) { var b = el('button', 'cz-chip cz-fnt', it[1]); b.type = 'button'; if (it[2]) b.style.fontFamily = it[2]; b.addEventListener('click', function () { 구간바꾸기({ 글꼴: it[0] || null }); }); 묶.appendChild(b); 눌림목록.push(function () { var g = 지금구간(); b.setAttribute('aria-pressed', String(((g && g.글꼴) || '') === it[0])); }); });
        글꼴줄.appendChild(묶); })();
      var 지움줄 = el('div', 'cz-ttl-clr'); 꾸밈칸들.push(지움줄);
      var 이구간지움 = el('button', 'cz-btn', '이 글자 꾸밈 지우기'), 모두지움 = el('button', 'cz-btn', '모든 글자 꾸밈 지우기'); 이구간지움.type = 모두지움.type = 'button';
      이구간지움.addEventListener('click', function () { if (!고른구간 || 잠김('제목')) return; 선택.제목구간 = 구간목록().filter(function (g) { return !(g.글 === 고른구간.글 && g.번 === 고른구간.번); }); if (!선택.제목구간.length) delete 선택.제목구간; 갱신(); });
      모두지움.addEventListener('click', function () { if (잠김('제목')) return; delete 선택.제목구간; 갱신(); });
      지움줄.appendChild(이구간지움); 지움줄.appendChild(모두지움);
      꾸밈칸들.forEach(function (c) { 꾸밈판.appendChild(c); }); c1b.appendChild(꾸밈판);
      눌림목록.push(function () {
        var g = 지금구간(), 켜짐 = !!고른구간 && !잠김('제목'), 밑줄켜짐 = !!(g && g.밑줄);
        꾸밈안내.textContent = 고른구간 ? '고른 글자: “' + 고른구간.글 + '”' : (고른이유 || '위 제목 문구에서 꾸밀 글자를 드래그해서 고르세요');
        꾸밈판.classList.toggle('cz-off', !켜짐); 밑줄색줄.style.display = 굵기줄.style.display = 밑줄켜짐 ? '' : 'none';
        꾸밈판.querySelectorAll('button,input').forEach(function (b) { b.disabled = !켜짐; }); 모두지움.disabled = 잠김('제목') || !(선택.제목구간 || []).length; 이구간지움.disabled = !켜짐 || !g;
      });
      var 띠힌트 = el('p', 'cz-hint', '띠 높이를 바꾸면 글자가 띠에 맞춰져요. 글자는 띠 아래 화면 위로도 옮길 수 있어요'); c1b.appendChild(띠힌트);
      눌림목록.push(function () { var 보임 = !가로, 띠 = 화면 === '제목고정형' || 화면 === '가운데영상형'; c1b.style.display = 보임 ? '' : 'none'; 제목행들.forEach(function (h) { h.r.style.display = ((h.띠만 === '가운데' && 화면 !== '가운데영상형') || (h.띠만 === true && !띠)) ? 'none' : ''; }); 띠힌트.style.display = 띠 ? '' : 'none'; });   // 띠 높이는 띠가 있는 구성에서만, 나머지(글자 크기·위아래·좌우)는 모든 세로 구성에서
      if (문구시간쓰기) {
        var c1c = 카드('문구가 보이는 시간', '화면 위쪽 문구가 나오는 시간', '제목');
        var 시간줄 = el('div', 'cz-chips'); c1c.appendChild(시간줄);
        칩묶음(시간줄, [['all', '계속 보이기'], ['초', '처음 N초만']].concat(종류 !== '상품쇼츠' ? [['hide', '숨기기']] : [])   /* 상품쇼츠는 신청 때 제목고정형이면 항상 보이므로 예전처럼 처음 N초 → 0 */, function () { return 문구시간; }, function (v) { if (v === '초' && (화면 === '제목고정형' || 화면 === '가운데영상형')) return; if (v === 'hide' && 문구시간 !== 'hide') 제목끄기전 = 문구시간; 문구시간 = v; 타임라인그리기(); }, '문구가 보이는 시간');
        var 초줄 = el('div', 'cz-secrow'), 초칸 = el('input', 'cz-secin'); 초칸.type = 'number'; 초칸.min = '0'; 초칸.max = '60'; 초칸.step = '1'; 초칸.inputMode = 'numeric'; 초칸.setAttribute('aria-label', '문구가 보이는 초'); 초칸.value = String(문구초); 초줄.appendChild(초칸); 초줄.appendChild(el('span', '', '초')); c1c.appendChild(초줄);
        초칸.addEventListener('input', function () { if (초칸.value === '') return; var n = Number(초칸.value); if (!(n >= 0)) return; 문구초 = Math.min(60, Math.round(n)); 문구시간 = '초'; 갱신(); 타임라인그리기(); });
        초칸.addEventListener('blur', function () { 초칸.value = String(문구초); });
        var 시간글 = el('p', 'cz-hint', ''); c1c.appendChild(시간글);
        눌림목록.push(function () { Array.prototype.forEach.call(시간줄.querySelectorAll('.cz-chip'), function (b) { b.disabled = 잠김('제목'); }); 초칸.disabled = 잠김('제목'); });   // 제목 트랙이 잠기면 이 카드도 막는다
        눌림목록.push(function () { var 띠 = 화면 === '제목고정형' || 화면 === '가운데영상형'; if (띠 && 문구시간 === '초') 문구시간 = 'all'; 초줄.style.display = !띠 && 문구시간 === '초' ? '' : 'none'; Array.prototype.forEach.call(시간줄.querySelectorAll('.cz-chip'), function (b) { if (b.textContent === '처음 N초만') b.style.display = 띠 ? 'none' : ''; });   /* [2026-11-19] 띠 구성은 제목이 계속 보이므로(결정 2026-11-04) 누를 수 없는 '처음 N초만'을 숨긴다 */ 시간글.textContent = 문구시간 === 'hide' ? (띠 ? '제목을 숨기면 띠 없이 화면 가득 만들어요.' : '영상에 제목이 나오지 않아요.') : 띠 ? (화면 === '제목고정형' ? '제목고정형' : '가운데영상형') + '은 위 띠가 계속 있어서 문구도 계속 보여요.' : (문구시간 === '초' ? (문구초 > 0 ? '영상이 시작하고 ' + 문구초 + '초 동안 보이다 서서히 사라져요.' : '0초로 두면 문구가 나오지 않아요.') : ''); });
      }
      if (제목방식쓰기 && 문구시간쓰기) {   // [2026-12-15] 제목 방식: 고정 / 장면마다 바뀜(제목이 계속 보일 때만)
        var c1e = 카드('제목 방식', '장면이 바뀔 때 위쪽 제목도 바뀌게 할 수 있어요', '제목');
        var 방식칩줄 = el('div', 'cz-chips'); c1e.appendChild(방식칩줄);
        칩묶음(방식칩줄, [['고정', '고정'], ['장면마다', '장면마다 바뀜']], function () { return 제목방식; }, function (v) { if (문구시간 === 'all') 제목방식 = v; }, '제목 방식');
        var 방식글 = el('p', 'cz-hint', ''); c1e.appendChild(방식글);
        눌림목록.push(function () { var 계속 = 문구시간 === 'all'; Array.prototype.forEach.call(방식칩줄.querySelectorAll('.cz-chip'), function (b) { b.disabled = 잠김('제목') || !계속; }); 방식글.textContent = !계속 ? '제목이 계속 보일 때만 고를 수 있어요' : 제목방식 === '장면마다' ? '설명·정보 영상은 장면마다 제목이 바뀌어요. 이야기·분위기 영상은 고정으로 나와요' : '처음 정한 제목이 영상 내내 보여요'; });
      }
      if (opt.자막방식 !== undefined) {   // 자막 방식은 상품쇼츠만(렌더 서버가 한 줄씩·문장째·한두 단어씩을 그린다)
        var c1d = 카드('자막 방식', '한 번에 나오는 글자 양', '자막');
        var 방식줄 = el('div', 'cz-chips'); c1d.appendChild(방식줄);
        칩묶음(방식줄, [['구절형', '한 줄씩'], ['문장형', '문장째로'], ['단어형', '한두 단어씩']], function () { return 자막방식; }, function (v) { 자막방식 = v; 자막방식바꿈 = true; }, '자막 방식');
        c1d.appendChild(el('p', 'cz-hint', '고르지 않으면 한 줄씩 나와요. 한두 단어씩은 큰 글씨가 빠르게 바뀌어요'));
      }
      var c2 = 카드('자막 글자 모양', undefined, '자막');
      var gm = el('div', 'cz-grid cz-grid-sm'); c2.appendChild(gm);   // 자막 글자 모양: 작은 견본
      모양들.forEach(function (m) { var b = el('button', 'cz-opt'); b.type = 'button'; var s = el('span', 'cz-sample', '가나다'); s.style.fontWeight = String(m[2].w); s.style.color = m[2].c === '#fff' ? 'var(--ink)' : m[2].c; s.style.textShadow = m[2].c === '#fff' ? 'none' : '0 0 1px #0006'; if (m[2].bg) { s.style.background = m[2].bg === 'rgba(0,0,0,.75)' ? '#000a' : m[2].bg; s.style.color = m[2].bg === 'rgba(0,0,0,.75)' ? '#fff' : m[2].c; s.style.padding = '0 6px'; s.style.borderRadius = '4px'; } b.appendChild(s); b.appendChild(el('small', '', m[1]));
        b.addEventListener('click', function () { 선택.자막모양 = m[0]; 갱신(); }); gm.appendChild(b); 눌림목록.push(function () { b.setAttribute('aria-pressed', String(합치기(선택, 종류).값.자막모양 === m[0])); }); });
      var c2b = 카드('글꼴 · 읽는 글자 효과', '자막에 적용돼요 · 글꼴을 고르고, 목소리가 읽는 단어를 색으로 칠해요', '글자');   // [11-07] 글꼴을 읽는 글자 효과와 같은 카드 위쪽으로(글자 모양 견본 아래에 있어 찾기 어려웠다)
      var 글꼴카드 = 부카드('글꼴', 'M5 18l5-12 5 12M7 14h6M17 8h4M19 8v10', '#74b6ff'); c2b.appendChild(글꼴카드);
      var r1 = el('div', 'cz-row'); r1.appendChild(Object.assign(el('div', 'cz-chips'), {})); 글꼴카드.appendChild(r1);
      칩묶음(r1.lastChild, 글꼴들, function () { return 합치기(선택, 종류).값.글꼴; }, function (v) { 선택.글꼴 = v; }, '글꼴');
      var 읽는카드 = 부카드('읽는 글자', 'M4 6h16M4 12h10M4 18h13', '#ffe14d'); c2b.appendChild(읽는카드);
      var r1b = el('div', 'cz-row'); var 효과줄 = el('div', 'cz-chips'); r1b.appendChild(효과줄); 읽는카드.appendChild(r1b);
      칩묶음(효과줄, 읽는효과들, function () { return 합치기(선택, 종류).값.읽는효과 || '끔'; }, function (v) { 선택.읽는효과 = v; }, '읽는 글자 효과');   // '끔'도 값으로 보낸다(바깥 자막 효과 설정보다 꾸미기에서 고른 것이 우선)
      눌림목록.push(function () { 다시.style.display = (합치기(선택, 종류).값.읽는효과 || '끔') === '끔' ? 'none' : ''; });
      읽는카드.appendChild(el('p', 'cz-hint', '위쪽 미리보기에서 바로 확인해요. 실제 영상은 목소리 속도에 맞춰 조금 달라질 수 있어요'));
      var c3 = 카드('자막 크기와 줄', '가운데가 기본이에요', '자막');
      var 줄카드 = 부카드('줄 수', 'M5 7h14M5 12h14M5 17h9', '#6ee7a0'); c3.appendChild(줄카드);
      var rl = el('div', 'cz-row'); var cl = el('div', 'cz-chips'); rl.appendChild(cl); 줄카드.appendChild(rl);
      칩묶음(cl, [[1, '1줄'], [2, '2줄'], [3, '3줄']], function () { return 합치기(선택, 종류).값.줄수; }, function (v) { 선택.줄수 = v; }, '줄 수');
      var 크기카드 = 부카드('크기·위치', 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3', '#f0c060'); c3.appendChild(크기카드);
      var 자막믹서 = el('div', 'cz-mix'); 크기카드.appendChild(자막믹서);   // [12-07] 제목 설정처럼 두 묶음(글자 형태 · 화면 위치), 페이더 4개 모두 세로 한 줄
      var 자형행 = el('div', 'cz-mixr'), 자위행 = 자형행, 자막행 = 자형행;
      자막믹서.appendChild(자형행);   // 크기 · 줄 길이 · 위치를 믹서 페이더로(가운데 = 기본, 위·오른쪽 = 크게·올림·오른쪽)
      function 자막페이더(이름, 읽기, 쓰기, 보임, 모양, 힌트) {
        var r = el('div', 'cz-row ' + (모양 || 'cz-fd')); r.appendChild(el('label', '', 이름)); if (힌트) { r.appendChild(el('span', 'cz-fdh cz-fdh-up', 힌트[0])); r.appendChild(el('span', 'cz-fdh cz-fdh-dn', 힌트[1])); } var sl = el('input'); sl.type = 'range'; sl.min = -50; sl.max = 50; sl.step = 1; sl.setAttribute('aria-label', '자막 ' + 이름 + ' (가운데가 기본)'); if (!모양) sl.setAttribute('aria-orientation', 'vertical');
        sl.addEventListener('input', function () { 쓰기(Number(sl.value)); 갱신(); }); r.appendChild(sl); 자막행.appendChild(r);   // 0은 건드리지 않은 것과 같다(키를 지운다)
        눌림목록.push(function () { sl.value = String(Math.round(수(읽기(), -50, 50, 0))); r.style.display = 보임 && !보임() ? 'none' : ''; var 끔 = !!합치기(선택, 종류).값.자막끄기; sl.disabled = 끔; r.classList.toggle('cz-off', 끔); });
      }
      자막페이더('글자 크기', function () { return (합치기(선택, 종류).값.자막크기 - 기준값().자막크기) / 0.84; }, function (v) { if (v === 0) delete 선택.자막크기; else 선택.자막크기 = Math.round(수(기준값().자막크기 + v * 0.84, 20, 200, 77) * 10) / 10; }, undefined, undefined, ['+ 크게', '− 작게']);
      자막페이더('줄 길이', function () { return (합치기(선택, 종류).값.줄길이 - 기준값().줄길이) / 0.0048; }, function (v) { if (v === 0) delete 선택.줄길이; else 선택.줄길이 = Math.round(수(기준값().줄길이 + v * 0.0048, 0.5, 1, 0.76) * 1000) / 1000; }, undefined, undefined, ['+ 길게', '− 짧게']);
      자막행 = 자위행;
      var 기본거리 = function () { return Math.round((자막위치 === '위' ? (가로 ? 0.07 : 0.13) : (가로 ? 0.07 : 0.22)) * 100); };
      var 거리부호 = function () { return 자막위치 === '위' ? -1 : 1; };   // 거리가 클수록 '위'는 아래로, '아래'는 위로 간다 → 페이더는 언제나 위쪽(+) = 올림
      자막페이더('위·아래', function () { var d0 = 기본거리(), 지금 = 선택.자막거리 !== undefined ? 선택.자막거리 * 100 : d0, 올림 = (지금 - d0) * 거리부호(); return 올림 >= 0 ? 올림 / Math.max(1, (거리부호() > 0 ? 45 - d0 : d0)) * 50 : 올림 / Math.max(1, (거리부호() > 0 ? d0 : 45 - d0)) * 50; },
        function (v) { if (v === 0) { delete 선택.자막거리; return; } var d0 = 기본거리(), 위쪽 = 거리부호() > 0 ? 45 - d0 : d0, 아래쪽 = 거리부호() > 0 ? d0 : 45 - d0, 올림 = v > 0 ? v / 50 * 위쪽 : v / 50 * 아래쪽; 선택.자막거리 = Math.round(Math.min(45, Math.max(0, d0 + 올림 * 거리부호())) * 10) / 1000; },
        function () { return 자막위치 !== '가운데' && 화면 !== '가운데영상형'; }, undefined, ['↑ 위', '↓ 아래']);
      자막페이더('왼쪽·오른쪽', function () { return (선택.자막가로 !== undefined ? Math.round(선택.자막가로 * 100) : 50) - 50; }, function (v) { if (v === 0) delete 선택.자막가로; else 선택.자막가로 = (50 + v) / 100; }, null, undefined, ['→ 오른쪽', '← 왼쪽']);
      var c4 = 카드('자막 위치', '자막이 나올 자리', '자막');
      var 자리카드 = 부카드('자막 자리', 'M12 21s-6-5.3-6-10a6 6 0 1112 0c0 4.7-6 10-6 10zM12 9.5h.01', '#ff9f5a'); c4.appendChild(자리카드);
      var rp = el('div', 'cz-chips'); 자리카드.appendChild(rp);
      칩묶음(rp, 위치들, function () { return 자막위치; }, function (v) { 자막위치 = v; 위치바꿈 = true; delete 선택.자막거리; }, '자막 위치');   // 거리는 가장자리 기준이라 위·아래가 바뀌면 처음 자리로
      var 표시카드 = 부카드('자막 표시', 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', '#a98bff'); c4.appendChild(표시카드);
      var rk = el('div', 'cz-row'); var ck = el('div', 'cz-chips'); rk.appendChild(ck); 표시카드.appendChild(rk);
      [[false, '보이기'], [true, '끄기']].forEach(function (it) { var b = el('button', 'cz-chip', it[1]); b.type = 'button'; b.addEventListener('click', function () { if (it[0]) 선택.자막끄기 = true; else delete 선택.자막끄기; 갱신(); }); ck.appendChild(b); 눌림목록.push(function () { b.setAttribute('aria-pressed', String(!!선택.자막끄기 === it[0])); }); });
      표시카드.appendChild(el('p', 'cz-hint', '자막을 끄면 목소리만 나오고 문구는 그대로 보여요'));
      var c5 = 카드('문구·로고', '영상 내내 보이는 글자·그림 · 합쳐서 최대 4개 (선택)', '문구'); c5.classList.add('cz-blk-card');
      // [11-07] 추가 단추는 맨 위(목록이 길어져도 보인다). 문구는 한 줄씩 보이고 누르면 그 문구 설정만 열린다
      var 추가줄 = el('div', 'cz-blk-add'), 추가 = el('button', 'cz-btn', '+ 글자'), 그림추가 = el('button', 'cz-btn', '+ 그림'), 그림파일 = el('input'), 추가말 = el('span', 'cz-hint cz-blk-msg');
      추가.type = 그림추가.type = 'button'; 그림파일.type = 'file'; 그림파일.accept = 'image/png,image/jpeg,image/webp'; 그림파일.hidden = true; 추가말.setAttribute('aria-live', 'polite');
      추가줄.appendChild(추가); 추가줄.appendChild(그림추가); 추가줄.appendChild(그림파일); 추가줄.appendChild(추가말); c5.appendChild(추가줄);
      var 목록칸 = el('div', 'cz-blk-list'); c5.appendChild(목록칸);
      c5.appendChild(el('p', 'cz-hint', '그림은 PNG(투명 배경 가능)·JPG·WEBP, 5MB까지예요. 로고·사진은 쓸 권리가 있는 것만 올려 주세요. 책임은 올린 분에게 있어요.'));
      var 열린문구 = null;   // { 종류: '블록' | '그림', 번호 }
      function 그림들() { return 선택.그림 || []; }   // 읽기만(빈 배열을 만들지 않는다)
      function 문구수() { return 블록목록().length + 그림들().length; }
      function 빈자리() {   // 새 문구가 다른 문구와 겹치지 않게: 비어 있는 첫 자리
        var 쓴 = 블록목록().concat(그림들()).map(function (x) { return x.위치 || {}; });
        var 후보 = [{ 기준: '위', 거리: 0.12 }, { 기준: '위', 거리: 0.24 }, { 기준: '가운데', 거리: 0 }, { 기준: '위', 거리: 0.36 }, { 기준: '아래', 거리: 0.4 }];   // 아래쪽 자막 자리(아래 25~30%)는 피한다
        var 고른 = 후보.filter(function (c) { return !쓴.some(function (w) { return w.기준 === c.기준 && Math.abs((w.거리 || 0) - c.거리) < 0.06; }); })[0] || 후보[0];
        return { 기준: 고른.기준, 거리: 고른.거리, 가로: 0.5 };
      }
      function 줄머리(종류, i, 제목, 그림주소, 문제) {   // 접힌 한 줄: 번호·내용 미리 보기·열기
        var 열림 = !!열린문구 && 열린문구.종류 === 종류 && 열린문구.번호 === i;
        var 줄 = el('div', 'cz-blk-row' + (열림 ? ' on' : '')), 머 = el('button', 'cz-blk-h'); 머.type = 'button'; 머.setAttribute('aria-expanded', String(열림));
        머.appendChild(el('b', '', (종류 === '그림' ? '그림 ' : '글자 ') + (i + 1)));
        if (그림주소) { var im = el('img', 'cz-blk-th'); im.alt = ''; im.src = 그림주소; 머.appendChild(im); }
        머.appendChild(el('span', '', 제목)); 머.appendChild(el('i', 'cz-blk-car', 열림 ? '▾' : '▸'));
        머.addEventListener('click', function () { 열린문구 = 열림 ? null : { 종류: 종류, 번호: i }; if (!열림 && 종류 === '블록') 선택하기('블록', i); 블록그리기(); });
        줄.appendChild(머); if (문제) { var 문 = el('p', 'cz-hint'); 문.style.color = 'var(--err)'; 문.textContent = 문제; 줄.appendChild(문); }
        목록칸.appendChild(줄); return 열림 ? 줄 : null;
      }
      function 블록그리기() {
        목록칸.textContent = ''; 추가.disabled = 그림추가.disabled = 문구수() >= 4; 추가.style.opacity = 그림추가.style.opacity = 추가.disabled ? '.5' : '';
        if (!문구수()) 목록칸.appendChild(el('p', 'cz-hint', '아직 문구가 없어요. 위의 + 글자 또는 + 그림을 눌러 넣어요.'));
        var 문제목록 = 블록검사();
        블록목록().forEach(function (b, i) {
          var 열칸 = 줄머리('블록', i, (String(b.글 || '').trim() || '(빈 글자)') + 장면글자(b), '', 문제목록[i] || ''); if (!열칸) return;
          var 칸 = el('div', 'cz-blk-body'); 열칸.appendChild(칸);
          var 입력 = el('input'); 입력.type = 'text'; 입력.maxLength = 40; 입력.value = b.글 || ''; 입력.placeholder = '예: 봄맞이 우리 가게'; 입력.setAttribute('aria-label', '문구 ' + (i + 1) + ' 내용'); 입력.style.cssText = 'min-height:44px;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:var(--r-md);padding:0 12px;font:inherit;width:100%;box-sizing:border-box';
          var 문제칸 = el('p', 'cz-hint'); 문제칸.style.color = 'var(--err)'; 문제칸.setAttribute('role', 'alert');
          입력.addEventListener('input', function () { b.글 = 입력.value; 문제칸.textContent = 블록검사()[i] || ''; 그리기미리보기(); 적용상태(); });
          var 글카드 = 부카드('문구', 'M5 6V4h14v2M12 4v16M9 20h6', '#ff9f5a'); 칸.appendChild(글카드); 글카드.appendChild(입력); 글카드.appendChild(문제칸); 문제칸.textContent = 블록검사()[i] || '';
          위치페이더들(칸, b, '문구 ' + (i + 1)); 장면칩들(칸, b);
          var r2 = el('div', 'cz-row'); r2.appendChild(el('label', '', '글자 크기')); var nm = el('input'); nm.type = 'number'; nm.min = 20; nm.max = 200; nm.value = b.크기; nm.setAttribute('aria-label', '문구 ' + (i + 1) + ' 크기'); nm.addEventListener('input', function () { b.크기 = Math.round(수(nm.value, 20, 200, 60)); 그리기미리보기(); }); r2.appendChild(nm);
          var 모 = el('div', 'cz-chips'); 모양들.forEach(function (m) { var k = el('button', 'cz-chip', m[1]); k.type = 'button'; k.setAttribute('aria-pressed', String(b.모양 === m[0])); k.addEventListener('click', function () { b.모양 = m[0]; 블록그리기(); 그리기미리보기(); }); 모.appendChild(k); }); r2.appendChild(모); var 모양카드 = 부카드('글자 모양', 'M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z', '#6ee7a0'); 모양카드.appendChild(r2); 칸.appendChild(모양카드);
          var 삭 = el('button', 'cz-btn', '이 글자 지우기'); 삭.type = 'button'; 삭.addEventListener('click', function () { 블록목록().splice(i, 1); 열린문구 = null; if (고름 && 고름.종류 === '블록') { if (고름.번호 === i) { 고름 = null; if (선택알림) 선택알림.textContent = '선택을 풀었어요'; } else if (고름.번호 > i) 고름.번호--; } 블록그리기(); 갱신(); 적용상태(); }); 칸.appendChild(삭);
        });
        그림들().forEach(function (g, i) { var 열칸 = 줄머리('그림', i, (g.이름 || '그림') + 장면글자(g), g.주소, ''); if (열칸) 그림칸그리기(g, i, 열칸); });
        블록색다시(); 값표시();
      }
      function 위치페이더들(칸, 대상, 이름표) {   // 문구 자리: 위·가운데·아래 + 위·아래·왼쪽·오른쪽 페이더(글자 문구와 같은 규칙)
        var 위치카드 = 부카드('위치·크기', 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3', '#f0c060'); 칸.appendChild(위치카드);
        var r1 = el('div', 'cz-row'); r1.appendChild(el('label', '', '자리')); var c = el('div', 'cz-chips'); r1.appendChild(c); 위치카드.appendChild(r1);
        [['위', '위'], ['가운데', '가운데'], ['아래', '아래']].forEach(function (it) { var k = el('button', 'cz-chip', it[1]); k.type = 'button'; k.setAttribute('aria-pressed', String(대상.위치.기준 === it[0])); k.addEventListener('click', function () { 대상.위치.기준 = it[0]; 블록그리기(); 그리기미리보기(); }); c.appendChild(k); });
        var 믹서 = el('div', 'cz-mix'); 위치카드.appendChild(믹서);
        function 페이더(이름, 읽기, 쓰기, 모양, 보임, 힌트) {
          var r = el('div', 'cz-row ' + (모양 || 'cz-fd')); r.appendChild(el('label', '', 이름)); if (힌트) { r.appendChild(el('span', 'cz-fdh cz-fdh-up', 힌트[0])); r.appendChild(el('span', 'cz-fdh cz-fdh-dn', 힌트[1])); } var sl = el('input'); sl.type = 'range'; sl.min = -50; sl.max = 50; sl.step = 1; sl.setAttribute('aria-label', 이름표 + ' ' + 이름 + ' (가운데가 기본)'); if (!모양) sl.setAttribute('aria-orientation', 'vertical');
          sl.value = String(Math.round(읽기())); sl.addEventListener('input', function () { 쓰기(Number(sl.value)); 그리기미리보기(); }); r.appendChild(sl); 믹서.appendChild(r);
          if (보임 && !보임()) r.style.display = 'none';
          return r;
        }
        var 부호 = function () { return 대상.위치.기준 === '위' ? -1 : 1; }, 기본 = 15;
        페이더('위·아래', function () { var 올림 = (대상.위치.거리 * 100 - 기본) * 부호(), 위쪽 = 부호() > 0 ? 45 - 기본 : 기본, 아래쪽 = 부호() > 0 ? 기본 : 45 - 기본; return 올림 >= 0 ? 올림 / 위쪽 * 50 : 올림 / 아래쪽 * 50; },
          function (v) { var 위쪽 = 부호() > 0 ? 45 - 기본 : 기본, 아래쪽 = 부호() > 0 ? 기본 : 45 - 기본, 올림 = v > 0 ? v / 50 * 위쪽 : v / 50 * 아래쪽; 대상.위치.거리 = Math.round(Math.min(45, Math.max(0, 기본 + 올림 * 부호())) * 10) / 1000; }, null, function () { return 대상.위치.기준 !== '가운데'; }, ['↑ 위', '↓ 아래']);
        페이더('왼쪽·오른쪽', function () { return 대상.위치.가로 * 100 - 50; }, function (v) { 대상.위치.가로 = (50 + v) / 100; }, null, null, ['→ 오른쪽', '← 왼쪽']);
        return 페이더;
      }
      function 장면칩들(칸, 대상) {   // 보이는 장면: 전체 또는 고른 장면들(여러 개). 번호는 타임라인 장면 순서
        var N = 장면총수(); if (N < 2) return;
        var 장면카드 = 부카드('보이는 장면', 'M4 6h16v12H4zM8 6v12M16 6v12M4 10h4M4 14h4M16 10h4M16 14h4', '#74b6ff'); 칸.appendChild(장면카드);
        var r = el('div', 'cz-row'); r.appendChild(el('label', '', '장면')); var c = el('div', 'cz-chips cz-scn'); r.appendChild(c); 장면카드.appendChild(r);
        var 전 = el('button', 'cz-chip', '전체'); 전.type = 'button'; 전.setAttribute('aria-pressed', String(!Array.isArray(대상.장면))); 전.addEventListener('click', function () { delete 대상.장면; 블록그리기(); 갱신(); }); c.appendChild(전);
        for (var n = 1; n <= Math.min(N, 40); n++) (function (n) { var k = el('button', 'cz-chip', String(n)); k.type = 'button'; k.title = '장면 ' + n; k.setAttribute('aria-pressed', String(Array.isArray(대상.장면) && 대상.장면.indexOf(n) >= 0));
          k.addEventListener('click', function () { var a = Array.isArray(대상.장면) ? 대상.장면.slice() : [], j = a.indexOf(n); if (j >= 0) a.splice(j, 1); else a.push(n); if (a.length) 대상.장면 = a.sort(function (x, y) { return x - y; }); else delete 대상.장면; 편집고르기(n); 블록그리기(); 갱신(); }); c.appendChild(k); })(n);
        if (Array.isArray(대상.장면) && !대상.장면.length) 장면카드.appendChild(el('p', 'cz-hint', '보이는 장면이 없어요(장면을 지웠어요). 장면을 다시 고르거나 전체를 눌러 주세요.'));
      }
      function 장면글자(x) { return Array.isArray(x.장면) ? ' · 장면 ' + (x.장면.length ? x.장면.join(',') : '없음') : ''; }
      function 그림칸그리기(g, i, 열칸) {
        var 칸 = el('div', 'cz-blk-body'); 열칸.appendChild(칸);
        var 페이더 = 위치페이더들(칸, g, '그림 ' + (i + 1)); 장면칩들(칸, g);
        페이더('크기', function () { return g.폭 <= 0.3 ? (g.폭 - 0.3) / 0.25 * 50 : (g.폭 - 0.3) / 0.6 * 50; }, function (v) { g.폭 = Math.round((0.3 + (v < 0 ? v / 50 * 0.25 : v / 50 * 0.6)) * 100) / 100; }, null, null, ['+ 크게', '− 작게']);   // 가운데 = 화면 폭의 30%
        var 투명카드 = 부카드('투명도', 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 3v18M12 8h4M12 12h4M12 16h4', '#a98bff'); 칸.appendChild(투명카드);
        var rt = el('div', 'cz-row'); rt.appendChild(el('label', '', '투명도')); var ct = el('div', 'cz-chips'); rt.appendChild(ct); 투명카드.appendChild(rt);
        [[0, '0%'], [0.25, '25%'], [0.5, '50%'], [0.75, '75%']].forEach(function (it) { var k = el('button', 'cz-chip', it[1]); k.type = 'button'; k.setAttribute('aria-pressed', String((g.투명 || 0) === it[0])); k.addEventListener('click', function () { g.투명 = it[0]; 블록그리기(); 그리기미리보기(); }); ct.appendChild(k); });
        var 삭 = el('button', 'cz-btn', '이 그림 지우기'); 삭.type = 'button'; 삭.addEventListener('click', function () { 그림목록().splice(i, 1); if (!그림목록().length) delete 선택.그림; 열린문구 = null; 블록그리기(); 갱신(); }); 칸.appendChild(삭);
      }
      문구열기훅 = function (종류, i) { 열린문구 = { 종류: 종류, 번호: i }; 탭이동('문구'); if (dlg.dataset.tab !== '문구') { var pb = dlg.querySelector('.cz-page[data-k="문구"]'); if (pb) pb.click(); } 블록그리기(); };   // 타임라인 문구 줄에서 누르면 그 문구 설정을 연다
      그림추가.addEventListener('click', function () { if (문구수() >= 4) return; 그림파일.click(); });
      그림파일.addEventListener('change', function () {
        var f = 그림파일.files && 그림파일.files[0]; 그림파일.value = ''; if (!f || 문구수() >= 4) return;
        var 올리기 = opt.그림올리기 || window.__rwUploadImage;
        if (typeof 올리기 !== 'function') { 추가말.textContent = '이 화면에서는 그림을 올릴 수 없어요.'; return; }
        추가말.textContent = '그림을 올리는 중이에요…'; 그림추가.disabled = true;
        Promise.resolve().then(function () { return 올리기(f); }).then(function (주소) {
          if (!/^https:\/\//.test(String(주소 || ''))) throw new Error('올린 그림 주소를 받지 못했어요.');
          그림목록().push({ 주소: String(주소), 이름: String(f.name || '그림').slice(0, 30), 위치: 빈자리(), 폭: 0.3, 투명: 0 }); 열린문구 = { 종류: '그림', 번호: 그림목록().length - 1 };
          추가말.textContent = '그림을 넣었어요. 미리보기에서 끌어서 옮길 수 있어요.'; 블록그리기(); 갱신();
        }).catch(function (e) { 추가말.textContent = (e && e.message) || '그림을 올리지 못했어요.'; 블록그리기(); });
      });
      추가.addEventListener('click', function () { if (문구수() >= 4) return; 블록목록().push({ 글: '', 위치: 빈자리(), 크기: 60, 모양: '굵은흰', 글꼴: 'Noto Sans CJK KR' }); 열린문구 = { 종류: '블록', 번호: 블록목록().length - 1 }; 블록그리기(); 갱신(); 적용상태(); });
      블록그리기();
      블록다시 = 블록그리기;
      끌기(ttx, 제목이동, '제목 글자', function (n, t) { if (t !== 'click') return; 선택하기('제목글자', 0, true); var 지금 = Date.now(); if (지금 - 마지막제목눌림 < 450) { 마지막제목눌림 = 0; 제목인라인시작(); } else 마지막제목눌림 = 지금; }); /* 두 번 누르기는 직접 센다: 첫 번 눌림에 제목 글이 다시 그려지면 브라우저의 dblclick 이 안 올 수 있다(꾸민 글자가 있을 때) */ 끌기(sub, 자막이동, '자막', function (n, t) { if (t === 'click') 선택하기('자막'); }); 끌기(띠손잡이, 띠이동, '제목 띠 높이', function (n, t) { if (t === 'click') 선택하기('제목띠'); }); 끌기(칸손잡이, 칸이동, '영상 칸 아래 끝', function (n, t) { if (t === 'click') 선택하기('바깥'); });
      ttl.addEventListener('click', function () { 선택하기('제목띠'); });   // 띠 빈 곳을 누르면 제목 띠 선택
      phone.addEventListener('click', function (e) { if (e.target.closest('.cz-tfbox') && 변형끌었음) { 변형끌었음 = false; return; } if (e.target.closest('.cz-tfbox') && 편집영상 && !e.target.closest('.cz-tfk')) { if (편집영상.paused) 편집영상.play().catch(function () {}); else 편집영상.pause(); } if (e.target.closest('.cz-drag, .cz-sub, .cz-edvid') || e.target === ttl) return; var 칸 = 화면 === '가운데영상형' && !가로, r = phone.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; if (칸 && e.target !== ctr && (y > 칸상태.아래 || (y > Math.max(0.235, ttl.getBoundingClientRect().height / r.height) && y < 칸상태.위))) 선택하기('바깥'); else 선택풀기(); });   // 영상 칸 위·아래 빈 곳 = 바깥, 그 밖의 빈 곳 = 선택 풀기
      // 왼쪽 라이브러리: 화면 구성 · 모양 · 영상 제작 방식. 오른쪽 인스펙터 탭: 제목 · 자막 · 문구
      // 화면 구성·영상 제작 방식은 앞의 「구성」 단계로 옮겼다 → 이 창에서는 보이지 않게 떼어 둔다(값은 그대로 들고 있어서 되돌릴 일이 없다). 왼쪽 칸은 비워 둔다
      [판, 판2].forEach(function (c) { if (c && c.parentNode) c.parentNode.removeChild(c); });
      // 작업장(왼쪽): 앞 단계에서 올린 내 사진·영상을 모아 보여 준다. 누르면 미리보기 배경이 되고, 끌면 순서(= 장면 순서)가 바뀐다. 올리기·지우기는 앞 단계에서 한다
      var 자료 = (Array.isArray(opt.자료) ? opt.자료 : []).filter(function (x) { return !!x; });   // 그림이 없는 드라이브 사진·영상도 한 장면으로 센다(순서가 앞 단계 목록과 같아야 한다)
      var 작업장 = el('section', 'cz-card cz-wb'); 작업장.setAttribute('aria-label', '미디어');
      (function () {
        var 머리 = el('div', 'cz-ch cz-wb-h'); var 제 = el('h3', '', '미디어'); 머리.appendChild(제); var 수 = el('b', 'cz-now', ''); 제.appendChild(수); 작업장.appendChild(머리);
        var 격자 = el('div', 'cz-wb-grid'); 격자.setAttribute('role', 'list'); var 안내 = el('p', 'cz-hint cz-wb-note', ''); 작업장.appendChild(격자); 작업장.appendChild(안내);
        var 고른 = -1;
        function 쓰기그림(src) { var u = /^(blob:|https:\/\/|data:image\/)/.test(String(src || '')) ? String(src).replace(/["\\\n]/g, encodeURIComponent) : ''; if (!u) { bg.style.background = ''; ctr.style.background = '#222'; bg.setAttribute('data-ph', '사진 없음'); bgb.style.background = ''; return; } bg.removeAttribute('data-ph'); bg.style.background = '#222 center / cover no-repeat url("' + u + '")'; ctr.style.background = '#222 center / cover no-repeat url("' + u + '")';  bgb.style.background = bg.style.background; }
        function 그리기() {
          격자.textContent = '';
          수.textContent = 자료.length ? '지금: ' + 자료.length + '개' : '';
          안내.textContent = opt.올림말 ? (opt.올림말() || '') : 자료.length ? '끌어서 순서 바꾸기 · 순서가 장면 순서' : (Array.isArray(opt.자료) ? '비워 두면 AI가 장면 그림을 그려요' : '이 종류는 AI가 장면 그림을 만들어서 여기에 모이는 자료가 없어요');   // 미디어 칸은 가져온 파일만 담는다(2026-12-01 민구 님: 아직 없는 AI 그림 자리는 보여 주지 않는다)
          자료.forEach(function (it, i) {
            var t = el('div', 'cz-wb-t'); t.setAttribute('role', 'listitem'); t.tabIndex = 0; t.dataset.i = String(i); t.title = (it.이름 || '') + (it.영상 ? ' (영상)' : '');
            var im = el('span', 'cz-wb-img'); if (it.src) im.style.backgroundImage = 'url("' + String(it.src).replace(/["\\\n]/g, encodeURIComponent) + '")'; else { im.classList.add('cz-wb-ph'); im.textContent = it.영상 ? '영상' : (it.이름 || '사진'); } t.appendChild(im);
            t.appendChild(el('i', 'cz-wb-n', String(i + 1))); if (it.영상) { t.appendChild(el('i', 'cz-wb-v', '▶')); if (Number(it.끝) > 0) t.appendChild(el('i', 'cz-wb-r', (Math.round((Number(it.시작) || 0) * 10) / 10) + '–' + (Math.round(Number(it.끝) * 10) / 10) + 's')); }
            if (typeof opt.자료빼기 === 'function') {   // 빼기: 앞 단계 목록에서도 같이 빠진다. 뒤 장면의 장면별 설정은 한 칸씩 당긴다
              var 엑스 = el('button', 'cz-wb-x', '×'); 엑스.type = 'button'; 엑스.setAttribute('aria-label', (i + 1) + '번 빼기'); 엑스.title = '빼기';
              엑스.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
              엑스.addEventListener('click', function (e) { e.stopPropagation(); 빼기(i); });
              t.appendChild(엑스);
            }
            if (i === 고른) t.setAttribute('aria-pressed', 'true');
            t.addEventListener('click', function () { 소스닫기(); 고른 = i; 쓰기그림(it.src); if (영상종류 === '쇼츠') 편집고르기(i + 1); Array.prototype.forEach.call(격자.children, function (c, k) { c.setAttribute('aria-pressed', String(k === i)); }); });
            t.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.altKey) { e.preventDefault(); 옮기기(i, i + (e.key === 'ArrowLeft' ? -1 : 1)); } });
            // 끌어서 순서 바꾸기(마우스·터치): 놓은 자리의 칸 앞으로 들어간다
            t.addEventListener('pointerdown', function (e) {
              if (e.button) return; var 시작x = e.clientX, 시작y = e.clientY, 끌림 = false, 놓음 = i;
              var 이동 = function (ev) {
                if (!끌림 && Math.abs(ev.clientX - 시작x) + Math.abs(ev.clientY - 시작y) < 6) return; 끌림 = true; t.classList.add('cz-wb-drag');
                var 칸들 = Array.prototype.slice.call(격자.children), 대상 = 칸들.length;
                var 최소 = 1e9; for (var k = 0; k < 칸들.length; k++) { var r = 칸들[k].getBoundingClientRect(), dx = ev.clientX < r.left ? r.left - ev.clientX : ev.clientX > r.right ? ev.clientX - r.right : 0, dy = ev.clientY < r.top ? r.top - ev.clientY : ev.clientY > r.bottom ? ev.clientY - r.bottom : 0, d = dx * dx + dy * dy; if (d < 최소) { 최소 = d; 대상 = ev.clientX < r.left + r.width / 2 ? k : k + 1; } }
                놓음 = 대상; 칸들.forEach(function (c, k) { c.classList.toggle('cz-wb-before', k === 대상 && k !== i && k !== i + 1); c.classList.toggle('cz-wb-after', 대상 === 칸들.length && k === 칸들.length - 1 && k !== i); });
              };
              var 끝 = function () { document.removeEventListener('pointermove', 이동); document.removeEventListener('pointerup', 끝); document.removeEventListener('pointercancel', 끝); t.classList.remove('cz-wb-drag'); Array.prototype.forEach.call(격자.children, function (c) { c.classList.remove('cz-wb-before'); c.classList.remove('cz-wb-after'); }); if (끌림 && 놓음 !== i && 놓음 !== i + 1) 옮기기(i, 놓음 > i ? 놓음 - 1 : 놓음); };
              document.addEventListener('pointermove', 이동); document.addEventListener('pointerup', 끝); document.addEventListener('pointercancel', 끝);
            });
            격자.appendChild(t);
          });
        }
        function 빼기(i) {
          if (i < 0 || i >= 자료.length) return;
          if (편집가능()) { var 문제 = 삭제하기(i); if (문제) { 알리기(문제); return; } if (고른 === i) { 고른 = -1; 쓰기그림(''); } else if (고른 > i) 고른--; var 다 = 격자.children[Math.min(i, 격자.children.length - 1)]; if (다) 다.focus(); return; }   // 되돌릴 수 있는 길
          기록지우기();   // 되돌릴 수 없는 삭제: 번호가 어긋나므로 기록을 비운다
          자료.splice(i, 1); if (Array.isArray(opt.자료) && opt.자료 !== 자료) opt.자료.splice(i, 1); if (Array.isArray(T.사진)) T.사진.splice(i, 1); T.사진수 = 자료.length || undefined;
          효과음장면옮김(function (n) { return n === i + 1 ? 0 : n > i + 1 ? n - 1 : n; });
          if (선택.장면별) { var 새 = {}; Object.keys(선택.장면별).forEach(function (k) { var n = Number(k); if (n === i + 1) return; 새[n > i + 1 ? n - 1 : n] = 선택.장면별[k]; }); if (Object.keys(새).length) 선택.장면별 = 새; else delete 선택.장면별; }
          if (고른 === i) { 고른 = -1; 쓰기그림(''); } else if (고른 > i) 고른--;
          try { opt.자료빼기(i); } catch (x) {}
          그리기(); 지난장 = 0; 속성키 = ''; if (typeof 타임라인그리기 === 'function') 타임라인그리기(); 갱신();
          var 다음 = 격자.children[Math.min(i, 격자.children.length - 1)]; if (다음) 다음.focus();
        }
        var 예약 = 0;
        function 지금읽기(강제) {   // 목록을 바로 다시 읽어 그린다. 강제: 구간·순서처럼 서명에 안 잡히는 변화도 속성을 새로 그린다(되돌리기용)
          if (typeof opt.자료읽기 !== 'function') return;
          {
            var 새 = (opt.자료읽기() || []).filter(function (x) { return !!x; });
            var 서명 = function (a) { return a.map(function (x) { return [x.영상 ? 1 : 0, x.재생주소 || '', x.영상 ? '' : (x.src || ''), x.이름 || ''].join('~'); }).join('|'); }, 바뀜 = 서명(자료) !== 서명(새);
            자료.length = 0; Array.prototype.push.apply(자료, 새); if (Array.isArray(opt.자료) && opt.자료 !== 자료) { opt.자료.length = 0; Array.prototype.push.apply(opt.자료, 새); }
            T.사진 = 새.map(function (x) { return x.src || ''; }); T.사진수 = 새.length || undefined;
            if (고른 >= 새.length) 고른 = -1; 그리기(); 지난장 = 0; if (바뀜 || 강제) 속성키 = ''; if (typeof 타임라인그리기 === 'function') 타임라인그리기();
          }
        }
        function 다시읽기() {   // 앞 단계 목록이 바뀌면(주소로 넣기·컴퓨터에서 올리기·썸네일 도착) 목록을 다시 읽어 온다
          if (typeof opt.자료읽기 !== 'function' || 예약) return;
          예약 = requestAnimationFrame(function () { 예약 = 0; 지금읽기(); });
        }
        window.__rwPoolRefresh = 다시읽기; window.__rwPoolNow = 지금읽기;
        if (typeof opt.사진고르기 === 'function') 파일동작.컴퓨터 = opt.사진고르기;   // 분위기 영상: 2단계 「내 사진」 올리기를 그대로 연다(사진만, 웹 주소 없음)
        if (typeof opt.자료더하기 === 'function') {   // 가져오기: 주소로 사진·영상 넣기 / 컴퓨터에서 올리기. 앞 단계 목록에 똑같이 더해진다
          var 폼 = el('div', 'cz-wb-add'); var 주소 = el('input', 'cz-wb-url'); 주소.type = 'url'; 주소.placeholder = 'https://… 사진·영상 주소'; 주소.setAttribute('aria-label', '사진·영상 주소');
          var 종 = el('span', 'cz-seg2'); 종.setAttribute('role', 'group'); 종.setAttribute('aria-label', '종류'); var 지금종류 = 'image';
          [['image', '사진'], ['video', '영상']].forEach(function (x) { var b = el('button', 'cz-chip', x[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(x[0] === 지금종류)); b.addEventListener('click', function () { 지금종류 = x[0]; Array.prototype.forEach.call(종.children, function (k, n) { k.setAttribute('aria-pressed', String(n === (x[0] === 'image' ? 0 : 1))); }); }); 종.appendChild(b); });
          var 더 = el('button', 'cz-btn', '가져오기'); 더.type = 'button'; var 알림 = el('p', 'cz-hint cz-wb-msg', ''); 알림.setAttribute('role', 'status');
          주소.addEventListener('input', function () { if (/\.(mp4|mov|webm|m4v)(\?|#|$)/i.test(주소.value)) { 지금종류 = 'video'; Array.prototype.forEach.call(종.children, function (k, n) { k.setAttribute('aria-pressed', String(n === 1)); }); } else if (/\.(jpe?g|png|webp|gif|avif)(\?|#|$)/i.test(주소.value)) { 지금종류 = 'image'; Array.prototype.forEach.call(종.children, function (k, n) { k.setAttribute('aria-pressed', String(n === 0)); }); } });
          function 넣기() { var 문제 = 창고더하기(주소.value, 지금종류); 모달알림.textContent = 문제 || ''; if (!문제) { 주소.value = ''; 모달닫기(); } }   // 가져오기 = 미디어에 모으기만 한다(장면이 되지 않는다)
          더.addEventListener('click', 넣기); 주소.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); 넣기(); } });
          폼.appendChild(주소); 폼.appendChild(종); 폼.appendChild(더);
          // 「파일 ▸ 웹 주소」: 주소를 넣고 가져오는 작은 창(모달). 가져오기 = 미디어에 모으기만
          var 모달 = el('div', 'cz-modal'); 모달.hidden = true; 모달.setAttribute('role', 'dialog'); 모달.setAttribute('aria-modal', 'true'); 모달.setAttribute('aria-label', '웹 주소로 가져오기');
          var 모달카드 = el('div', 'cz-modal-c'), 모달머리 = el('div', 'cz-modal-h'), 모달알림 = el('p', 'cz-hint cz-modal-msg', ''); 모달알림.setAttribute('role', 'status');
          var 모달아이콘 = el('span', 'cz-modal-ic'); 모달아이콘.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M12 3c2.6 2.6 3.6 5.6 3.6 9S14.6 18.4 12 21M12 3C9.4 5.6 8.4 8.6 8.4 12s1 6.4 3.6 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
          var 모달엑스 = el('button', 'cz-modal-x', '×'); 모달엑스.type = 'button'; 모달엑스.setAttribute('aria-label', '닫기'); 모달엑스.title = '닫기';
          모달머리.appendChild(모달아이콘); 모달머리.appendChild(el('h3', '', '웹 주소로 가져오기')); 모달머리.appendChild(모달엑스);
          모달카드.appendChild(모달머리); 모달카드.appendChild(el('p', 'cz-hint', '사진·영상 주소(https://…)를 넣고 가져오기를 누르면 미디어에 모여요.')); 모달카드.appendChild(폼); 모달카드.appendChild(모달알림); 모달.appendChild(모달카드); ov.appendChild(모달);
          function 모달열기() { 모달알림.textContent = ''; 모달.hidden = false; 주소.focus(); }
          function 모달닫기() { 모달.hidden = true; }
          모달엑스.addEventListener('click', 모달닫기); 모달.addEventListener('click', function (e) { if (e.target === 모달) 모달닫기(); });
          모달.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); 모달닫기(); } });
          작업장.appendChild(알림);
          // 가져온 파일: 미디어에 모이는 자료. 가져오기만으로는 장면(타임라인)이 되지 않고, 타일의 「넣기」를 눌렀을 때만 앞 단계 목록에 더해진다(검사·한도는 기존 자료더하기가 그대로 한다)
          var 창고 = [], 창고판 = el('div', 'cz-wb-pool'), 창고머리 = el('div', 'cz-wb-sub'), 창고격자 = el('div', 'cz-wb-grid cz-wb-poolgrid'); 창고판.hidden = true; 창고격자.setAttribute('role', 'list');
          창고머리.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'; 창고머리.appendChild(el('span', '', '가져온 파일'));
          창고판.appendChild(창고머리); 창고판.appendChild(창고격자); 작업장.appendChild(창고판);
          function 창고더하기(값, 종류, 이름) {
            var u = String(값 || '').trim(); if (!u) return '주소를 넣어 주세요.'; if (!/^https:\/\//i.test(u)) return '주소는 https:// 로 시작해야 해요.'; if (창고.length >= 30) return '가져온 파일이 너무 많아요 (최대 30개).';
            창고.push({ 주소: u, 종류: 종류 === 'video' ? 'video' : 'image', 이름: String(이름 || '').slice(-24) || u.replace(/[?#].*$/, '').split('/').pop().slice(-24) || u.slice(-24) }); 창고그리기(); return '';
          }
          소스닫힘훅 = function () { Array.prototype.forEach.call(창고격자.children, function (c) { c.removeAttribute('aria-pressed'); }); };
          function 창고그리기() {
            창고격자.textContent = ''; 창고판.hidden = !창고.length;
            창고.forEach(function (it, i) {
              var t = el('div', 'cz-wb-t cz-wb-p'); t.setAttribute('role', 'listitem'); t.tabIndex = 0; t.dataset.p = String(i); if (소스고정 === it) t.setAttribute('aria-pressed', 'true');
              t.addEventListener('mouseenter', function () { if (!소스고정) 소스보기(it, false); });   // 올리면 편집 화면에 보인다(영상은 첫 화면)
              t.addEventListener('mouseleave', function () { if (!소스고정) 소스닫기(); });
              t.addEventListener('click', function () { 소스고정 = it; 소스보기(it, true); Array.prototype.forEach.call(창고격자.children, function (c) { c.setAttribute('aria-pressed', String(c === t)); }); });   // 누르면 편집 화면에 고정(영상은 여기서 재생)
              t.addEventListener('keydown', function (e) { if (e.target === t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.click(); } }); t.title = it.이름 + (it.종류 === 'video' ? ' (영상)' : '');
              if (it.종류 === 'video') {   // 영상은 첫 화면만 보여 준다(재생하지 않는다)
                var v = el('video', 'cz-wb-pv'); v.muted = true; v.preload = 'metadata'; v.playsInline = true; v.setAttribute('referrerpolicy', 'no-referrer'); v.src = it.주소.replace(/#.*$/, '') + '#t=0.1';
                v.addEventListener('error', function () { if (v.parentNode) v.parentNode.removeChild(v); var ph = el('span', 'cz-wb-img cz-wb-ph', '영상'); t.insertBefore(ph, t.firstChild); }); t.appendChild(v); t.appendChild(el('i', 'cz-wb-v', '▶'));
              } else { var im = el('span', 'cz-wb-img'); im.style.backgroundImage = 'url("' + it.주소.replace(/["\\\n]/g, encodeURIComponent) + '")'; t.appendChild(im); }
              t.draggable = true;   // 타임라인 장면 칸으로 끌어 놓으면 그 장면을 바꾼다
              t.addEventListener('dragstart', function (e) { 끌린창고 = it; if (!소스고정) 소스닫기(); if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'copy'; try { e.dataTransfer.setData('text/plain', it.이름); } catch (x) {} } t.classList.add('cz-wb-drag'); });
              t.addEventListener('dragend', function () { 끌린창고 = null; t.classList.remove('cz-wb-drag'); 클립목록.forEach(function (x) { x.classList.remove('cz-t-drop'); }); });
              var 엑스 = el('button', 'cz-wb-x', '×'); 엑스.type = 'button'; 엑스.setAttribute('aria-label', '가져온 파일에서 빼기'); 엑스.title = '빼기';
              엑스.addEventListener('click', function (e) { e.stopPropagation(); if (소스고정 === it || 소스지금 === it) 소스닫기(); 창고.splice(창고.indexOf(it), 1); 창고그리기(); }); t.appendChild(엑스);
              var 넣 = el('button', 'cz-wb-in', '넣기'); 넣.type = 'button'; 넣.setAttribute('aria-label', '타임라인에 넣기'); 넣.title = '타임라인에 넣기';
              넣.addEventListener('click', function (e) { e.stopPropagation(); var 문제 = opt.자료더하기(it.주소, it.종류); 알림.textContent = 문제 || ''; if (!문제) 다시읽기(); }); t.appendChild(넣);
              창고격자.appendChild(t);
            });
          }
          // 위쪽 「파일」 메뉴가 부르는 동작: 웹 주소 = 모달 · 내 미디어 = 내 컴퓨터 파일 고르기(사진·영상 구분 없이, 올려서 미디어에 모은다)
          파일동작.주소 = 모달열기;
          if (typeof opt.미디어올리기 === 'function') {
            var 고르기 = el('input'); 고르기.type = 'file'; 고르기.multiple = true; 고르기.hidden = true; 고르기.setAttribute('aria-hidden', 'true'); 고르기.tabIndex = -1;
            고르기.accept = 'image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v'; 작업장.appendChild(고르기);
            고르기.addEventListener('change', function () { var 파일들 = Array.prototype.slice.call(고르기.files || []); 고르기.value = ''; 올리기들(파일들); });
            파일동작.컴퓨터 = function () { 고르기.click(); };
            파일동작.놓기 = 올리기들;
            var 올리는중 = false;
            function 올리기들(파일들) {
              if (!파일들.length) return; if (올리는중) { 알림.textContent = '올리는 중이에요. 끝나면 다시 골라 주세요.'; return; }
              올리는중 = true; var 실패 = [], 끝 = 0, 총 = 파일들.length; 알림.textContent = '올리는 중… (0/' + 총 + ')';
              파일들.reduce(function (pr, f) {
                return pr.then(function () {
                  var 종류 = (/^video\//.test(f.type || '') || /\.(mp4|mov|webm|m4v)$/i.test(f.name || '')) ? 'video' : 'image';
                  return Promise.resolve().then(function () { return opt.미디어올리기(f); }).then(function (주소값) { var 문제 = 창고더하기(주소값, 종류, f.name); if (문제) 실패.push(f.name + ' — ' + 문제); }, function (e) { 실패.push(f.name + ' — ' + ((e && e.message) || '올리지 못했어요.')); })
                    .then(function () { 끝++; 알림.textContent = '올리는 중… (' + 끝 + '/' + 총 + ')'; });
                });
              }, Promise.resolve()).then(function () { 올리는중 = false; 알림.textContent = 실패.length ? 실패.join(' · ') : 총 + '개를 미디어에 가져왔어요.'; });
            }
          }
        }
        function 옮기기(a, b, 기록안함) { if (!기록안함 && 잠김('영상')) { 잠긴알림('영상'); return; }
          if (b < 0 || b >= 자료.length || a === b) return; if (!기록안함 && 영상종류 === '쇼츠') 기록하기({ 이름: '순서 바꾸기', undo: function () { 옮기기(b, a, true); }, redo: function () { 옮기기(a, b, true); } });
          if (!기록안함 && 영상종류 !== '쇼츠') 기록지우기();   // 되돌리기 기록이 없는 순서 바꾸기: 앞서 쌓인 기록의 장면 번호가 어긋나므로 비운다
          장면별옮김(function (n) { var k = n - 1; return (k === a ? b : (a < b && k > a && k <= b) ? k - 1 : (a > b && k >= b && k < a) ? k + 1 : k) + 1; });   // 장면 설정(움직임·음량)은 장면을 따라 간다
          var it = 자료.splice(a, 1)[0]; 자료.splice(b, 0, it); if (Array.isArray(opt.자료) && opt.자료 !== 자료) { var o = opt.자료.splice(a, 1)[0]; opt.자료.splice(b, 0, o); } if (Array.isArray(T.사진) && T.사진.length > Math.max(a, b)) { var tp = T.사진.splice(a, 1)[0]; T.사진.splice(b, 0, tp); }   // 장면 순서(사진·정보)도 같이 옮겨 재생·속성·타임라인이 새 순서를 따른다
          if (고른 === a) 고른 = b; else if (고른 >= 0 && a < b && 고른 > a && 고른 <= b) 고른--; else if (고른 >= 0 && a > b && 고른 >= b && 고른 < a) 고른++;
          if (typeof opt.자료옮김 === 'function') { try { opt.자료옮김(a, b); } catch (x) {} }
          그리기(); 지난장 = 0; 속성키 = ''; if (typeof 타임라인그리기 === 'function') 타임라인그리기(); var 칸 = 격자.children[b]; if (칸) 칸.focus();
        }
        장면옮기기 = 옮기기;
        // 미디어 칸의 남은 자리 전체 = 「추가」 단추 + 파일 끌어다 놓기(가져올 수 있는 창만: 쇼츠·상품·분위기)
        if (파일동작.컴퓨터) {
          if (typeof opt.사진놓기 === 'function') 파일동작.놓기 = opt.사진놓기;
          var 추가 = el('button', 'cz-wb-drop'); 추가.type = 'button';
          추가.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
          추가.appendChild(el('b', '', '내 미디어 추가')); 추가.appendChild(el('small', '', typeof opt.사진고르기 === 'function' ? '사진 파일을 끌어다 놓아도 돼요' : '사진·영상 파일을 끌어다 놓아도 돼요'));
          추가.addEventListener('click', function () { 파일동작.컴퓨터(); }); 작업장.appendChild(추가);
          var 파일끌림 = function (e) { return !!파일동작.놓기 && !!e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; };
          lib.addEventListener('dragover', function (e) { if (!파일끌림(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; 추가.classList.add('cz-wb-over'); });
          lib.addEventListener('dragleave', function (e) { if (!lib.contains(e.relatedTarget)) 추가.classList.remove('cz-wb-over'); });
          lib.addEventListener('drop', function (e) { 추가.classList.remove('cz-wb-over'); if (!파일끌림(e)) return; e.preventDefault(); 파일동작.놓기(Array.prototype.slice.call(e.dataTransfer.files || [])); });
        }
        작업장.classList.toggle('cz-wb-wide', !!가로);
        if (!파일동작.컴퓨터) 안내.classList.add('cz-wb-empty');   // 가져올 수 없는 창(야담·일반 롱폼): 남은 자리를 안내 칸으로 채운다
        그리기();
      })();
      lib.appendChild(작업장);
      var 모양판 = null; if (c1) { c1.dataset.tab = '*'; c1.classList.remove('cz-fold'); var 머리1 = c1.querySelector('.cz-ch'); if (머리1) 머리1.setAttribute('aria-expanded', 'true'); 모양판 = el('section', 'cz-shapepg'); 모양판.setAttribute('aria-label', '모양 고르기'); 모양판.appendChild(c1); }
      // 색 페이지(리졸브 컬러 페이지): 색은 전부 여기서 고른다. 칸마다 휠 하나 — 제목 띠 · 제목 글자 · 자막 · 위·아래 빈 곳 · 단어 · 읽는 글자 · 문구(글자마다). 값은 꾸미기 안의 같은 칸을 그대로 쓴다(새 기능 없음)
      var 색판 = el('section', 'cz-colpg'); 색판.setAttribute('aria-label', '색');
      function 색칸(이름, 키, 기본색, 읽기, 설명) {   // 기본색과 같은 색을 고르면 '안 고른 것'으로 되돌린다(템플릿·구성이 바뀌어도 따라가도록). ↺ 는 안 고른 상태로
        var 칸 = el('div', 'cz-colpg-c'); 칸.appendChild(el('h4', '', 이름)); var 바탕 = function () { return 읽기() || (typeof 기본색 === 'function' ? 기본색() : 기본색) || '#808080'; };
        var 휠 = 색휠({ 이름: 이름, 페이지형: true, 기본hex: 기본색, 쓰기: function (hx) { 선택[키] = hx; var 기 = typeof 기본색 === 'function' ? 기본색() : 기본색; if (기 && hx.toLowerCase() === String(기).toLowerCase()) delete 선택[키]; 갱신(); }, 기본으로: function () { delete 선택[키]; 갱신(); } });
        칸.appendChild(휠.box); if (설명) 칸.appendChild(el('p', 'cz-hint', 설명));
        눌림목록.push(function () { 휠.맞추기(바탕()); }); 색판.appendChild(칸); return 칸;
      }
      var 값읽기 = function (키, 기본) { return function () { var x = 합치기(선택, 종류).값[키]; return 헥스.test(x || '') ? x : (기본 || ''); }; };
      var 띠칸 = 색칸('제목 띠 색', '제목띠색', '#15110e', 값읽기('제목띠색', '#15110e'));
      var 제글칸 = 색칸('제목 글자색', '제목글자색', '#fff200', 값읽기('제목글자색', '#fff200'));
      var 자기본 = function () { return 모양겉(합치기(선택, 종류).값.자막모양).c.replace(/^#fff$/i, '#FFFFFF'); };
      var 자막색칸 = 색칸('자막 글자색', '자막색', 자기본, 값읽기('자막색', ''));
      var 빈곳칸 = 색칸('위·아래 빈 곳', '가운데색', '', 값읽기('가운데색', ''), '↺ 로 되돌리면 검정으로 보여요');
      var 단어칸 = 색칸('단어 색', '핵심색', '', function () { return 이름색(합치기(선택, 종류).값.핵심색) || ''; }, '대본에서 중요한 단어에 칠해져요. ↺ 는 모양의 기본값으로 돌려요');
      var 단어없음 = el('button', 'cz-btn', '칠하지 않음'); 단어없음.type = 'button'; 단어없음.addEventListener('click', function () { 선택.핵심색 = '없음'; 갱신(); }); 단어칸.appendChild(단어없음);
      눌림목록.push(function () { 단어없음.setAttribute('aria-pressed', String(합치기(선택, 종류).값.핵심색 === '없음')); });
      var 읽는칸 = 색칸('읽는 글자 색', '읽는색', '#FFE14D', function () { return 이름색(합치기(선택, 종류).값.읽는색 || '노랑') || '#FFE14D'; }, '읽는 글자 효과를 켰을 때 칠하는 색이에요');
      var 색없음 = el('p', 'cz-hint', '「문구·로고」에서 글자를 넣으면 여기에서 색을 고를 수 있어요'); 색없음.style.display = 'none'; 색판.appendChild(색없음);   // 음악만 쓰는 분위기 영상(자막 없음)
      var 블록색칸들 = [];   // 문구마다 하나(글자를 더하거나 지우면 다시 만든다)
      var 블록색맞추기 = function () { 블록색칸들.forEach(function (c) { c.맞추기(); }); };
      블록색다시 = function () {
        블록색칸들.forEach(function (c) { if (c.칸.parentNode) c.칸.parentNode.removeChild(c.칸); }); 블록색칸들 = [];
        블록목록().forEach(function (b, i) {
          var 칸 = el('div', 'cz-colpg-c'); 칸.appendChild(el('h4', '', '문구 ' + (i + 1) + ' 색')); var 바탕 = function () { return 헥스.test(b.색 || '') ? b.색 : 모양겉(b.모양).c.replace(/^#fff$/i, '#FFFFFF'); };
          var 휠 = 색휠({ 이름: '문구 ' + (i + 1), 페이지형: true, 기본hex: function () { return 모양겉(b.모양).c.replace(/^#fff$/i, '#FFFFFF'); }, 쓰기: function (hx) { b.색 = hx; 그리기미리보기(); }, 기본으로: function () { delete b.색; 휠.맞추기(바탕()); 그리기미리보기(); } });
          칸.appendChild(휠.box); 색판.appendChild(칸); 휠.맞추기(바탕()); 블록색칸들.push({ 칸: 칸, 맞추기: function () { 휠.맞추기(바탕()); } });
        });
      };
      눌림목록.push(function () {
        var 보임 = !가로 && (화면 === '제목고정형' || 화면 === '가운데영상형'), 값 = 합치기(선택, 종류).값;
        띠칸.style.display = 보임 ? '' : 'none'; 제글칸.style.display = !가로 ? '' : 'none'; 빈곳칸.style.display = !가로 && 화면 === '가운데영상형' ? '' : 'none'; 읽는칸.style.display = (값.읽는효과 || '끔') === '끔' ? 'none' : ''; 블록색맞추기();
        if (opt.자막없음) { [자막색칸, 단어칸, 읽는칸].forEach(function (c) { c.style.display = 'none'; }); 색없음.style.display = !블록색칸들.length && 제글칸.style.display === 'none' ? '' : 'none'; }
      });
      블록색다시();
      독몸.appendChild(색판);
      var 빈탭 = el('p', 'cz-card cz-hintcard', '이 화면 구성에는 위쪽 제목 띠가 없어요. 제목 띠가 필요하면 앞의 「구성」 단계에서 제목고정이나 가운데영상을 골라요.'); 빈탭.dataset.tab = '제목'; body.appendChild(빈탭);
      눌림목록.push(function () { 빈탭.style.display = (띠없음 || 화면 === '제목고정형' || 화면 === '가운데영상형') ? 'none' : ''; });
      var 띠없음 = 가로 || 화면목록.length < 2;   // 화면 구성을 고를 수 없으면(가로·롱폼 세로) 제목 띠도 없다
      var 탭순서 = 띠없음 ? ['자막', '글자', '문구'] : ['제목', '자막', '글자', '문구'], 있는탭 = 탭순서.filter(function (t) { return !(opt.자막없음 && (t === '자막' || t === '글자')) && body.querySelector('.cz-card[data-tab="' + t + '"]'); });   // 자막없음 = 읽는 글이 없는 분위기 영상(음악만)
      var 머리줄 = el('div', 'cz-bodyhead'); body.insertBefore(머리줄, body.firstChild);   // 탭 + 선택 줄(스크롤해도 위에 붙어 있다)
      var 선택줄 = el('div', 'cz-selbar'); 선택줄.setAttribute('role', 'group'); 선택줄.setAttribute('aria-label', '꾸밀 요소 고르기 (미리보기를 눌러도 돼요)'); 선택줄.appendChild(el('span', 'cz-selbar-l', '선택'));
      [['제목띠', '제목 띠', 0], ['제목글자', '제목 글자', 0], ['자막', '자막', 0], ['블록', '문구 1', 0], ['블록', '문구 2', 1], ['블록', '문구 3', 2], ['블록', '문구 4', 3], ['바깥', '빈 곳', 0]].forEach(function (c) {
        var b = el('button', 'cz-chip', c[1]); b.type = 'button'; b.dataset.종류 = c[0]; b.dataset.번호 = String(c[2]); b.dataset.k = '선택-' + c[0] + (c[0] === '블록' ? (c[2] + 1) : ''); b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { if (고름 && 고름.종류 === c[0] && 고름.번호 === c[2]) 선택풀기(); else 선택하기(c[0], c[2]); }); 선택줄칩[c[0] + c[2]] = b; 선택줄.appendChild(b);
      });
      var 풀기 = el('button', 'cz-chip cz-selbar-x', '해제'); 풀기.type = 'button'; 풀기.setAttribute('aria-label', '선택 풀기 (Esc)'); 풀기.addEventListener('click', 선택풀기); 선택줄칩.__해제 = 풀기; 선택줄.appendChild(풀기);
      선택알림 = el('span', 'cz-sr'); 선택알림.setAttribute('aria-live', 'polite'); 선택줄.appendChild(선택알림); 머리줄.appendChild(선택줄); 눌림목록.push(선택바갱신); 선택바갱신();
      body.id = 'cz-panel'; body.setAttribute('role', 'group');
      function 탭보이기(t) { [].forEach.call(body.querySelectorAll('.cz-card[data-tab]'), function (c) { c.classList.toggle('cz-tabhide', c.dataset.tab !== '*' && c.dataset.tab !== t); }); }
      // 아래 칸 위쪽의 페이지 막대(리졸브의 페이지): 타임라인 · 제목 · 자막 · 색 · 모양 · 문구. 누르면 타임라인 자리에 그 설정이 나타난다
      var 페이지줄 = el('div', 'cz-pages'); 페이지줄.setAttribute('role', 'tablist'); 페이지줄.setAttribute('aria-label', '작업 화면');
      var 쪽그림 = { '타임라인': 'M4 7h16M4 12h10M4 17h13', '제목': 'M5 6h14M12 6v13M9 19h6', '자막': 'M4 6h16v12H4zM8 11h8M8 14.5h5', '글자': 'M5 18l5-12 5 12M7 14h6M17 8h4M19 8v10', '색': 'M12 3a9 9 0 100 18c1.4 0 2-1 1.6-2-.5-1.2.2-2.5 1.6-2.5H17a4 4 0 004-4c0-5-4-9.5-9-9.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01', '모양': 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z', '문구': 'M12 3v8M8.5 11h7l-1.5 4h-4zM12 15v6' };
      var 쪽목록 = ['타임라인', '제목', '자막', '글자', '색', '모양', '문구'].filter(function (n) { return n === '타임라인' || n === '색' || (n === '모양' ? !!모양판 && !opt.자막없음 : 있는탭.indexOf(n) >= 0); });
      function 페이지보기(k) {
        var 글자쪽 = 있는탭.indexOf(k) >= 0; dlg.dataset.pg = 글자쪽 ? 'text' : ({ '타임라인': 'tl', '색': 'color', '모양': 'shape' })[k] || 'tl'; dlg.dataset.tab = 글자쪽 ? k : ''; if (글자쪽) 탭보이기(k); 선택바갱신();   // tab: 선택 줄에서 이 쪽과 관계없는 칩을 숨긴다(제목 쪽에는 자막 칩 없음)
        Array.prototype.forEach.call(페이지줄.children, function (b) { var 선 = b.dataset.k === k; b.setAttribute('aria-selected', String(선)); b.tabIndex = 선 ? 0 : -1; }); if (k === '색') 눌림갱신();
        설정머리.textContent = ''; var 머리그림 = ({ '제목': ['M5 6V4h14v2M12 4v16M9 20h6', '#f0c060'], '자막': ['M4 6h16v12H4zM7 14h5M14 14h3', '#6ee7a0'], '글자': ['M5 18l5-12 5 12M7 14h6M17 8h4M19 8v10', '#74b6ff'], '색': ['M12 3a9 9 0 100 18c1.4 0 2-1 2-2s-.6-1.6-.6-2.6S14.6 14 16 14h2a3 3 0 003-3c0-4.4-4-8-9-8zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01', '#ff7ab8'], '모양': ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', '#74b6ff'], '문구': ['M12 3l2.6 5.4 5.9.9-4.3 4.1 1 5.9L12 16.5 6.8 19.3l1-5.9L3.5 9.3l5.9-.9z', '#b69cff'] })[k]; if (머리그림) { var 머리아이콘 = el('i', 'cz-nci cz-hico'); 머리아이콘.setAttribute('aria-hidden', 'true'); 머리아이콘.style.setProperty('--sc', 머리그림[1]); 머리아이콘.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + 머리그림[0] + '"/></svg>'; 설정머리.appendChild(머리아이콘); } 설정머리.appendChild(el('b', '', k === '문구' ? '문구·로고' : k)); var 장면으로 = el('button', 'cz-insp-btn', '장면 속성'); 장면으로.type = 'button'; 장면으로.addEventListener('click', function () { 페이지보기('타임라인'); }); 설정머리.appendChild(장면으로);
        insp.scrollTop = 0; if (k !== '타임라인' && window.matchMedia && window.matchMedia('(max-width: 900px)').matches) 속성창(true);   // 휴대폰: 설정은 아래에서 올라오는 판으로
      }
      쪽목록.forEach(function (n, i) { var b = el('button', 'cz-page'); b.type = 'button'; b.dataset.k = n; b.setAttribute('role', 'tab'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + 쪽그림[n] + '"/></svg><span>' + (n === '문구' ? '문구·로고' : n) + '</span>';
        b.addEventListener('click', function () { 페이지보기(n); });
        b.addEventListener('keydown', function (e) { var 다음 = e.key === 'ArrowRight' ? (i + 1) % 쪽목록.length : e.key === 'ArrowLeft' ? (i + 쪽목록.length - 1) % 쪽목록.length : e.key === 'Home' ? 0 : e.key === 'End' ? 쪽목록.length - 1 : -1; if (다음 < 0) return; e.preventDefault(); 페이지보기(쪽목록[다음]); 페이지줄.children[다음].focus(); });
        페이지줄.appendChild(b); });
      dock.insertBefore(페이지줄, 독몸); if (모양판) 독몸.appendChild(모양판);
      [body, 색판, 모양판].forEach(function (n) { if (n) 설정칸.appendChild(n); });   // 설정은 속성 칸으로(아래 칸은 타임라인만)
      장면쪽으로 = function () { if (dlg.dataset.pg && dlg.dataset.pg !== 'tl') 페이지보기('타임라인'); };
      탭이동 = function (t, 강제) { var 지금 = dlg.dataset.pg; if (!강제 && (지금 === 'color' || 지금 === 'shape' || (t === '자막' && dlg.dataset.tab === '글자'))) return; if (있는탭.indexOf(t) >= 0) 페이지보기(t); };   // 미리보기에서 요소를 누르면 그 설정으로(색·모양을 보는 중이면 그대로)
      페이지보기('타임라인');
      // 아래 칸 높이 조절: 손잡이를 위로 끌면 페이지 막대와 타임라인(설정)이 함께 커지고, 미리보기는 그만큼만 줄어든다
      (function () {
        var 가장 = 130; function 최대() { return Math.max(가장, dlg.clientHeight - head.offsetHeight - 276); }
        function 놓기(px) { px = Math.round(Math.max(가장, Math.min(최대(), px))); dlg.style.setProperty('--dock-h', px + 'px'); 그립.setAttribute('aria-valuenow', String(px)); 저장하기('독', px); 폭판정(); }
        그립.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); var y0 = e.clientY, h0 = dock.offsetHeight; 그립.setPointerCapture(e.pointerId);
          var 이동 = function (ev) { 놓기(h0 + (y0 - ev.clientY)); }, 끝 = function () { 그립.removeEventListener('pointermove', 이동); 그립.removeEventListener('pointerup', 끝); 그립.removeEventListener('pointercancel', 끝); };
          그립.addEventListener('pointermove', 이동); 그립.addEventListener('pointerup', 끝); 그립.addEventListener('pointercancel', 끝); });
        그립.addEventListener('keydown', function (e) { if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return; e.preventDefault(); 놓기(dock.offsetHeight + (e.key === 'ArrowUp' ? 24 : -24)); });
      })();
      타임라인만들기();
    }
    var 문구원래로 = function () {}, 제목문제 = '';
    function 닫기(결과) { if (!결과) 문구원래로(); if (끌가장) 가장원복(); 효과음멈춤(); if (목고르기) { try { 목고르기.소리멈춤(); } catch (x) {} } if (!결과 && 되돌림통.length) { try { while (되돌림통.length) 되돌림통.pop().undo(); } catch (x) {} }   /* 취소: 이 창에서 한 장면 편집(카드)도 함께 되돌린다 */
      파일메뉴닫기(); 소스닫기(); window.__rwPoolRefresh = null; window.__rwPoolNow = null; try { if (넓은.removeEventListener) 넓은.removeEventListener('change', 넓은바뀜); else if (넓은.removeListener) 넓은.removeListener(넓은바뀜); } catch (x) {} if (폭관찰) 폭관찰.disconnect(); if (결과관찰) 결과관찰.disconnect(); if (결과예약) cancelAnimationFrame(결과예약); 읽기멈춤(); 재생멈춤(); if (끌기중단) 끌기중단(); document.removeEventListener('keydown', 키); document.body.style.overflow = 이전스크롤; ov.remove(); if (이전포커스 && 이전포커스.focus) 이전포커스.focus(); if (결과 && typeof opt.onDone === 'function') opt.onDone(결과); }
    function 키(e) {
      if (e.key === 'Escape') { e.preventDefault(); if (칼모드) { 모드바꿈(false); return; } if (선택풀기()) return; 닫기(null); return; }   // 고른 요소가 있으면 선택만 풀고, 없을 때만 창을 닫는다
      if (편집가능() && !e.altKey && !e.repeat) {   // 타임라인 편집 단축키(글 쓰는 칸에서는 그대로 둔다. 슬라이더·체크 칸은 글 칸이 아니다)
        var 대 = e.target, 글칸 = 대 && (대.isContentEditable || 대.tagName === 'TEXTAREA' || 대.tagName === 'SELECT' || (대.tagName === 'INPUT' && !/^(range|checkbox|radio|button|submit|color)$/i.test(대.type))), 모 = e.ctrlKey || e.metaKey, 키값 = String(e.key).toLowerCase();
        if (!글칸) {
          if (모 && !e.shiftKey && 키값 === 'z') { e.preventDefault(); 되돌리기(); return; }
          if (모 && ((e.shiftKey && 키값 === 'z') || (!e.shiftKey && 키값 === 'y'))) { e.preventDefault(); 다시하기(); return; }
          if (모 && !e.shiftKey && 키값 === 'c' && !String(window.getSelection && window.getSelection())) { e.preventDefault(); 복사하기(); return; }
          if (모 && !e.shiftKey && 키값 === 'v') { e.preventDefault(); 붙여넣기(); return; }
          if (!모 && !e.shiftKey && e.code === 'KeyS') { e.preventDefault(); 나누기(); return; }
          if (!모 && !e.shiftKey && 표시훅 && (e.code === 'KeyI' || e.code === 'KeyO')) { e.preventDefault(); if (e.code === 'KeyI') 표시훅.시작(); else 표시훅.끝(); return; }
          if (!모 && !e.shiftKey && e.code === 'KeyB') { e.preventDefault(); 모드바꿈(true); return; }
          if (!모 && !e.shiftKey && e.code === 'KeyV') { e.preventDefault(); 모드바꿈(false); return; }
          if (!모 && e.key === 'Delete') { e.preventDefault(); 삭제도구(); return; }
        }
      }
      if (e.key !== 'Tab') return;
      var f = [].slice.call(dlg.querySelectorAll('button,input,select,[tabindex]:not([tabindex="-1"])')).filter(function (n) { return !n.disabled && n.offsetParent !== null; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
    x.addEventListener('click', function () { 닫기(null); });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) 닫기(null); });
    gc.addEventListener('change', function () { 가이드켜짐 = gc.checked; 그리기미리보기(); });
    reset.addEventListener('click', function () { 문구원래로(); 속성키 = ''; 고름 = null; 선택 = {}; 화면 = 기본화면(); 화면바꿈 = false; 자막위치 = '아래'; 위치바꿈 = false; 초기화함 = true; 블록다시(); 갱신(); });
    function 적용상태() { var 제목막힘 = !!제목문제, 막힘 = 블록검사().some(Boolean) || 제목막힘; ok.disabled = 막힘; ok.style.opacity = 막힘 ? '.5' : ''; ok.title = 제목막힘 ? '제목 문구를 먼저 고쳐 주세요' : (막힘 ? '문구의 쓸 수 없는 표현을 먼저 고쳐 주세요' : ''); }
    ok.addEventListener('click', function () { if (ok.disabled) return;
      if (선택.그림) { 선택.그림 = 선택.그림.filter(function (g) { return /^https:\/\//.test(String(g.주소 || '')); }).slice(0, Math.max(0, 4 - (선택.블록 || []).filter(function (b) { return String(b.글 || '').trim(); }).length)).map(function (g) { return { 주소: g.주소, 위치: { 기준: g.위치.기준, 거리: Math.round(g.위치.거리 * 100) / 100, 가로: Math.round(g.위치.가로 * 100) / 100 }, 폭: g.폭, 투명: g.투명 || 0, 장면: Array.isArray(g.장면) ? g.장면.slice() : undefined }; }); if (!선택.그림.length) delete 선택.그림; }   // 이름(화면용)은 빼고 보낸다
      if (선택.블록) { 선택.블록 = 선택.블록.filter(function (b) { return String(b.글 || '').trim(); }).map(function (b) { return Object.assign({ 글: String(b.글).trim(), 위치: b.위치, 크기: b.크기, 모양: b.모양, 글꼴: b.글꼴 }, 헥스.test(b.색 || '') ? { 색: b.색 } : {}, Array.isArray(b.장면) ? { 장면: b.장면.slice() } : {}); }); if (!선택.블록.length) delete 선택.블록; }
      if (선택.자막크기 !== undefined) 선택.자막크기 = Math.round(선택.자막크기); if (선택.줄길이 !== undefined) 선택.줄길이 = Math.round(선택.줄길이 * 100) / 100; if (선택.자막거리 !== undefined) 선택.자막거리 = Math.round(선택.자막거리 * 100) / 100;   /* 페이더로 만든 소수는 여기서 정리한다 */
      if (대본고정됨()) { var 수끝 = Math.max(1, 클립목록.length || 1); for (var 끝n = 1; 끝n <= 수끝; 끝n++) { 선택.장면별 = 선택.장면별 || {}; if (typeof (선택.장면별[끝n] || {}).대본 !== 'string') 선택.장면별[끝n] = Object.assign({}, 선택.장면별[끝n] || {}, { 대본: '' }); } }   // 고정했으면 대본 없는 장면은 말 없음(서버가 다른 나레이션을 쓰지 않게)
      var m = 합치기(선택, 종류); 닫기({ compose: Object.assign({}, 선택), 문구시간: 문구시간쓰기 ? (문구시간 === 'hide' ? '0s' : 문구시간 === '초' ? 문구초 + 's' : 'all') : undefined, 제목방식: 제목방식쓰기 && 문구시간쓰기 ? (문구시간 === 'all' ? 제목방식 : '고정') : undefined, 자막방식: opt.자막방식 !== undefined ? 자막방식 : undefined, 자막위치: 자막위치, 화면구성: 화면바꿈 ? 화면 : (opt.화면구성 || 화면), 제작방식: 제작바꿈 ? 제작값 : undefined, 위치바뀜: 자막위치 !== 처음위치, 초기화: 초기화함 && !Object.keys(선택).length && 자막위치 === '아래' }); });
    document.addEventListener('keydown', 키);
    var 이전스크롤 = document.body.style.overflow; document.body.style.overflow = 'hidden'; dlg.tabIndex = -1;
    document.body.appendChild(ov); dlg.focus();
    템플릿불러오기().then(function () { 만들기(); 갱신(); 적용상태(); x.focus(); });
  }

  window.RWCompose = { open: open, 요약: 요약, 불러오기: 템플릿불러오기, 합치기: 합치기 };
})();
