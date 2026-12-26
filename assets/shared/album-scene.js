// 「내 미디어」 장면 그리기 — 꾸미기 창(album-editor.js)과 렌더 서버가 함께 쓰는 순수 함수.
// 원본은 사이트 assets/shared/album-scene.js = 본부 album-scene.js (둘은 같아야 한다: 본부 test/site_sync_test.js).
(function (root) {
  'use strict';

  var 글꼴 = {
    고딕: "'IBM Plex Sans KR','Noto Sans KR','Noto Sans CJK KR',sans-serif", 명조: "'Nanum Myeongjo','Noto Serif CJK KR',serif",
    '굵은 제목': "'Black Han Sans','Noto Sans CJK KR',sans-serif", 도현체: "'Do Hyeon',sans-serif", 주아체: "'Jua',sans-serif",
    고운바탕: "'Gowun Batang','Noto Serif CJK KR',serif", 붓글씨: "'Nanum Brush Script',cursive", 손글씨: "'Nanum Pen Script',cursive"
  };
  var T = function (font, color, pos, size) { return { font: font, color: color, bg: '', ol: '', pos: pos, size: size || 0, ls: 0, dy: 0, dx: 0 }; };
  // 전체 스타일 4종. 사진 색은 바꾸지 않는다(색은 3단계 원본·흑백·세피아). 추모 = 파노라마, 액자 없음.
  var 스타일 = {
    기념: { 이름: '기념 · 생일', l: 'full', t: T('굵은 제목', '#ffe08a', 7, 18), c: T('고딕', '#ffffff', 1), bg: '#2a1320' },
    여행: { 이름: '여행 · 일상', l: 'label', t: T('고딕', '#ffffff', 1), c: T('손글씨', '#ffffff', 7, 25), bg: '#0e1a22' },
    행사: { 이름: '행사 · 회사', l: 'full', t: T('고딕', '#ffffff', 1), c: T('고딕', '#ffffff', 7), bg: '#10182c', band: true },
    추모: { 이름: '잔잔 · 추모', l: 'pano', t: T('명조', '#f5ead6', 1), c: T('명조', '#ffffff', 7), bg: '#000000' }
  };
  var 모양 = { pano: '파노라마', full: '꽉 채우기', frame: '액자', pair: '두 장', label: '이름표', card: '중간 제목' };
  var 움직임 = ['자동', '확대', '축소', '옆으로'], 전환 = ['없음', '페이드', '밀기', '흐리게', '위로 밀기', '확대', '원형', '닦기', '번쩍', '회전'];
  var 종이 = '#efe8da';   // 액자·두 장 바탕(검정이 보이지 않게)
  var 카드초 = 3;
  var 기본 = '여행';   // 처음 골라져 있는 스타일
  var 테두리 = ['흰색', '나무', '금색', '폴라로이드'];   // 액자·두 장 (ed.fr 번호)
  var 테CSS = ['border:.9cqw solid #fff', 'border:2.4cqw solid;border-image:repeating-linear-gradient(35deg,#8a5a32 0 1.2cqw,#6b4223 1.2cqw 2.4cqw) 1',
    'border:2cqw solid;border-image:linear-gradient(135deg,#8c6a24,#f6df96,#a97f2c,#fbeab0,#8c6a24) 1', 'border:1.6cqw solid #fff;border-bottom-width:7cqw'];

  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  // 사진 한 장의 보이는 모습 = 스타일 기본 + 그 사진에서 바꾼 값
  function look(style, ed) {
    ed = ed || {};
    var st = 스타일[ed.st] ? ed.st : style, s = 스타일[st] || 스타일.추모;   // ed.st = 이 장면만 다른 스타일
    var v = { st: st, fr: ed.fr || 0, own: { t: !!(ed.t && ed.t.color), c: !!(ed.c && ed.c.color) }, moved: { t: !!(ed.t && ed.t.pos != null), c: !!(ed.c && ed.c.pos != null) }, l: ed.l || s.l, t: Object.assign({}, s.t, ed.t), c: Object.assign({}, s.c, ed.c), mv: ed.mv || 0, tr: ed.tr != null ? ed.tr : (ed.l || s.l) === 'pano' ? 0 : 1, sec: ed.sec || 0 };
    return v;
  }
  // 이름표: 위치를 직접 고르지 않았으면 글은 아래 이름 띠에
  var 자리값 = function (v, k) { return v.l === 'label' && !v.moved[k] ? 7 : v[k].pos; };
  // 「두 장」은 다음 사진을 함께 보여 주므로 그 사진은 따로 나오지 않는다. 돌려주는 값 = { 숨는 자리: 함께 보이는 앞 자리 }
  // 글(tx)이 있는 사진은 합치지 않는다(글이 말없이 빠지지 않게). 영상도 합치지 않는다(isVideo = 드라이브 영상)
  var 짝됨 = function (a, b, tx) { return !!(a && b && !a.video && !a.isVideo && !b.video && !b.isVideo && !(tx.title || '').trim() && !(tx.cap || '').trim()); };
  function 묶음(list, lk, 글) {
    var h = {};
    list.forEach(function (it, i) { if (h[i] == null && lk(it).l === 'pair' && list[i + 1] && 짝됨(it, list[i + 1], 글 ? 글(list[i + 1]) : list[i + 1])) h[i + 1] = i; });
    return h;
  }
  // 영상 속 시간: 사진 = 정한 초, 영상 = 영상 길이 + 2초 (3단계 파노라마 미리보기와 같은 식)
  var 길이 = function (it, sec, ed) { return it.video ? Math.max(1, it.dur || 0) + 2 : ((ed && ed.sec) || sec); };

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // ── 장면 그리기 (편집·결과·견본이 같은 함수) ──
  var 색필터 = { 원본: '', 흑백: 'filter:grayscale(1);', 세피아: 'filter:sepia(.85);' };
  // 사진(또는 영상) 한 겹. fit: cover | contain. still = 견본·타임라인처럼 작은 곳(영상도 첫 장면만)
  function pic(it, box, fit, extra, live) {
    var st = 'position:absolute;' + box + ';' + (extra || '');
    if (!it) return '';
    if (it.video) return '<video class="ae-m' + (live ? ' ae-live' : '') + '" style="' + st + 'object-fit:' + fit + ';width:100%;height:100%" src="' + esc(it.url) + '#t=0.1" muted playsinline preload="' + (live ? 'auto' : 'metadata') + '"></video>';
    return '<img class="ae-m" alt="" draggable="false" referrerpolicy="no-referrer" style="' + st + 'object-fit:' + fit + ';width:100%;height:100%" src="' + esc(it.url) + '">';
  }
  var 채움 = 'inset:0';
  var 칸 = function (box, inner, extra) { return '<div style="position:absolute;' + box + ';overflow:hidden;' + (extra || '') + '">' + inner + '</div>'; };
  // o = { it, prev, next, v(look), tt, ct, style, color, tall, live, p(진행 0~1, 파노라마 흐름), card }
  function scene(o) {
    var v = o.v, d = 스타일[v.st] || 스타일.추모, it = o.it, f = 색필터[o.color] || '', l = o.card ? 'card' : v.l;
    var m = function (x, fit, extra, live) { return pic(x, 채움, fit, f + (extra || ''), live); };
    var 종이판 = l === 'frame' || l === 'pair';
    var h = '<div class="ae-bg" style="position:absolute;inset:0;background:' + (종이판 ? 종이 : d.bg) + '"></div>';
    // 액자: 사진 비율 그대로, 주어진 칸(x·y·w·h, 화면의 %) 안에서 가장 크게
    var 액자 = function (x, bx, by, bw, bh, live) {   // 테두리 = v.fr
      var R = o.tall ? 9 / 16 : 16 / 9, r = x && x.w && x.h ? x.w / x.h : 4 / 3, w = bw, hh = w * R / r;
      if (hh > bh) { hh = bh; w = hh * r / R; }
      return 칸('left:' + (bx + (bw - w) / 2) + '%;top:' + (by + (bh - hh) / 2) + '%;width:' + w + '%;height:' + hh + '%', m(x, 'cover', '', live), 'box-sizing:border-box;' + (테CSS[v.fr] || 테CSS[0]) + ';background:#fff;box-shadow:0 .8cqw 2.4cqw rgba(40,28,10,.35)');
    };
    if (l === 'full') h += 칸(채움, m(it, 'cover', '', o.live));
    else if (l === 'label') {   // 사진을 자르지 않고, 아래에 이름 띠
      var 띠 = o.tt || o.ct;
      h += 칸('left:0;right:0;top:0;height:' + (띠 ? (o.tall ? 70 : 62) : 100) + '%', m(it, 'contain', '', o.live));
      if (띠 && !d.band) h += 칸('left:0;right:0;bottom:0;height:' + (o.tall ? 30 : 38) + '%', '', 'background:rgba(0,0,0,.72);border-top:.7cqw solid #e2a23c');
    }
    else if (l === 'pano') {
      // 자르지 않고 높이를 맞춰 한 줄로 이어진다. 앞뒤 사진이 옆에 보이고, 재생하면 왼쪽으로 흐른다
      var 폭 = function (x) { if (!x || !x.w || !x.h) return 80; var box = o.tall ? 9 / 16 : 16 / 9; return Math.min(94, (x.w / x.h) / box * 86); };
      var 틈 = 3.5, w = 폭(it), 왼 = (100 - w) / 2, 거리 = function (x) { return x ? w / 2 + 틈 + 폭(x) / 2 : 0; };
      var 하나 = function (x, left, wd, live) { return x ? 칸('left:' + left + '%;top:7%;width:' + wd + '%;height:86%', m(x, 'contain', '', live)) : ''; };
      h += '<div class="ae-strip" data-a="' + 거리(o.prev) + '" data-b="' + 거리(o.next) + '" style="position:absolute;inset:0">' + 하나(o.prev, 왼 - 틈 - 폭(o.prev), 폭(o.prev)) + 하나(it, 왼, w, o.live) + 하나(o.next, 왼 + w + 틈, 폭(o.next)) + (o.film ? 필름(0) + 필름(1) : '') + '</div>';
    }
    else if (l === 'frame') h += 액자(it, 9, 13, 82, 72, o.live);
    else if (l === 'pair') {
      var 둘 = o.mate;
      if (!둘) h += 액자(it, 9, 13, 82, 72, o.live);   // 함께 보일 사진이 없으면 한 장 액자
      else h += o.tall ? 액자(it, 6, 9, 88, 39, o.live) + 액자(둘, 6, 52, 88, 39) : 액자(it, 3, 14, 45, 70, o.live) + 액자(둘, 52, 14, 45, 70);
    } else h += 칸(채움, m(it, 'cover', 'transform:scale(1.12);filter:blur(2cqw) brightness(.38);'));
    if (d.band && l !== 'card') {
      if (o.tt) h += '<div style="position:absolute;left:0;right:0;top:0;height:15%;background:#1b3f8f"></div>';
      if (o.ct) h += '<div style="position:absolute;left:0;right:0;bottom:0;height:15%;background:rgba(6,10,22,.8)"></div>';
    }
    var tx = function (k, text, base) {
      if (!text) return '';
      var s = v[k], q = 자리값(v, k), b = base * (1 + s.size / 60), ex = '';
      if (l === 'card') { q = k === 't' ? 4 : 7; b *= k === 't' ? 1.7 : 1; }
      var r = Math.floor(q / 3), c = q % 3, y = ['top:4%', 'top:50%', 'bottom:4%'][r], x = ['left:4%', 'left:50%', 'right:4%'][c];
      if (l === 'label' && r === 2) y = k === 't' ? (o.tall ? 'bottom:18%' : 'bottom:26%') : 'bottom:3%';
      return '<div class="ae-tx" data-k="' + k + '" style="' + y + ';' + x + ';transform:translate(calc(' + (c === 1 ? '-50%' : '0px') + ' + ' + (s.dx / 4) + 'cqw),calc(' + (r === 1 ? '-50%' : '0px') + ' - ' + (s.dy / 5) + 'cqw));'
        + 'text-align:' + ['left', 'center', 'right'][c] + ';font-family:' + 글꼴[s.font].replace(/"/g, "'") + ';font-size:' + (b * (o.tall ? 1.6 : 1)).toFixed(2) + 'cqw;color:' + (종이판 && Math.floor(q / 3) !== 1 && !d.band && !v.own[k] && !s.bg && !s.ol ? (ex = 'text-shadow:none;', '#2b2418') : s.color) + ';letter-spacing:' + (s.ls / 50) + 'em;font-weight:' + (s.font === '굵은 제목' ? 400 : 600) + ';'
        + (s.ol ? '-webkit-text-stroke:.8cqw ' + s.ol + ';paint-order:stroke fill;' : '') + ex + (s.bg ? 'background:' + s.bg + ';padding:.4cqw 1.5cqw;' : '') + '">' + esc(text) + '</div>';
    };
    return h + tx('t', o.tt, 5.6) + tx('c', o.ct, 4);
  }

  // 필름 가장자리: 파노라마 띠 안에 있어 사진과 함께 흐른다
  function 필름(아래) {
    return '<div class="ae-film" style="position:absolute;left:-150%;right:-150%;height:6.4%;' + (아래 ? 'bottom' : 'top') + ':0;background:#2a2118">'
      + '<div style="position:absolute;left:0;right:0;top:24%;bottom:24%;background:repeating-linear-gradient(90deg,#efe8da 0 1.1cqw,transparent 1.1cqw 2.6cqw)"></div></div>';
  }
  // 화면 넘김: k = 0(시작) → 1(끝). 결과 화면과 견본 카드가 같은 식을 쓴다
  function 넘김(n, k) {
    var r = 1 - k, o = { opacity: 1, transform: '', filter: '', clipPath: '' };
    if (n === 1) o.opacity = k;
    else if (n === 2) o.transform = 'translateX(' + r * 100 + '%)';
    else if (n === 3) { o.opacity = k; o.filter = k < 1 ? 'blur(' + r * 12 + 'px)' : ''; }
    else if (n === 4) o.transform = 'translateY(' + r * 100 + '%)';
    else if (n === 5) { o.opacity = k; o.transform = 'scale(' + (1 + r * 0.5) + ')'; }
    else if (n === 6) o.clipPath = k < 1 ? 'circle(' + k * 75 + '% at 50% 50%)' : '';
    else if (n === 7) o.clipPath = k < 1 ? 'inset(0 ' + r * 100 + '% 0 0)' : '';
    else if (n === 8) o.filter = k < 1 ? 'brightness(' + (1 + r * 4) + ')' : '';
    else if (n === 9) { o.opacity = k; o.transform = 'rotate(' + r * -12 + 'deg) scale(' + (0.6 + k * 0.4) + ')'; }
    return o;
  }
  var 넘김CSS = 전환.map(function (x, n) {
    if (!n) return '';
    var f = function (k) { var o = 넘김(n, k); return 'opacity:' + o.opacity + ';transform:' + (o.transform || 'none') + ';filter:' + (o.filter || 'none').replace('12px', '6px') + ';clip-path:' + (o.clipPath || 'none'); };
    var mid = function (k) { var o = 넘김(n, k); return 'opacity:' + o.opacity + ';transform:' + (o.transform || 'none') + ';filter:' + (o.filter || 'blur(0px)') + ';clip-path:' + (o.clipPath || (n === 6 ? 'circle(75% at 50% 50%)' : 'inset(0 0 0 0)')); };
    return '@keyframes ae-tr' + n + '{0%{' + f(0) + '}45%{' + mid(0.999) + '}100%{' + mid(0.999) + '}}#ae .tr' + n + '{animation:ae-tr' + n + ' 2s ease-out infinite}';
  }).join('') + '@media (prefers-reduced-motion:reduce){#ae [class^="tr"]{animation:none}}';

  // 장면 그림에 필요한 CSS (무대 .ae-mini 또는 꾸미기 창 #ae)
  var 무대CSS = '.ae-mini{position:relative;overflow:hidden;background:#000;container-type:inline-size;border-radius:8px;width:min(100cqw,calc(100cqh * 16 / 9));aspect-ratio:16/9;text-align:left}.ae-mini.tall{width:min(100cqw,calc(100cqh * 9 / 16));aspect-ratio:9/16}.ae-mini img,#ae img{display:block;max-width:none;margin:0;border:0;border-radius:0}', 글자CSS = '.ae-mini .ae-tx,#ae .ae-tx{position:absolute;width:max-content;max-width:92%;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;line-height:1.25;text-shadow:0 .2cqw .6cqw rgba(0,0,0,.75),0 0 2cqw rgba(0,0,0,.45)}';

  var api = { 글꼴: 글꼴, 스타일: 스타일, 모양: 모양, 움직임: 움직임, 전환: 전환, 종이: 종이, 카드초: 카드초, 기본: 기본, 테두리: 테두리, copy: copy, esc: esc, look: look, 자리값: 자리값, 짝됨: 짝됨, 묶음: 묶음, 길이: 길이, pic: pic, 색필터: 색필터, 채움: 채움, scene: scene, 넘김: 넘김, 넘김CSS: 넘김CSS, 무대CSS: 무대CSS, 글자CSS: 글자CSS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RWAlbumScene = api;
})(this);
