// 「내 미디어」 장면 그리기 — 꾸미기 창(album-editor.js)과 렌더 서버가 함께 쓰는 순수 함수.
// 원본은 사이트 assets/shared/album-scene.js = 본부 album-scene.js (둘은 같아야 한다: 본부 test/site_sync_test.js).
(function (root) {
  'use strict';

  var 글꼴 = {
    고딕: "'IBM Plex Sans KR','Noto Sans KR','Noto Sans CJK KR',sans-serif", 명조: "'Nanum Myeongjo','Noto Serif CJK KR',serif",
    '굵은 제목': "'Black Han Sans','Noto Sans CJK KR',sans-serif", 도현체: "'Do Hyeon',sans-serif", 주아체: "'Jua',sans-serif",
    고운바탕: "'Gowun Batang','Noto Serif CJK KR',serif", 붓글씨: "'Nanum Brush Script',cursive", 손글씨: "'Nanum Pen Script',cursive"
  };
  var T = function (font, color, pos, size) { return { font: font, color: color, bg: '', ol: '', pos: pos, size: size || 0, ls: 0, dy: 0, dx: 0, u: 0 }; };
  // 전체 스타일 4종. 사진 색은 바꾸지 않는다(색은 3단계 원본·흑백·세피아). 추모 = 파노라마, 액자 없음.
  var 스타일 = {
    기념: { 이름: '기념 · 생일', l: 'full', t: T('굵은 제목', '#ffe08a', 7, 18), c: T('고딕', '#ffffff', 1), bg: '#2a1320' },
    여행: { 이름: '여행 · 일상', l: 'label', t: T('고딕', '#ffffff', 1), c: T('손글씨', '#ffffff', 7, 25), bg: '#0e1a22' },
    행사: { 이름: '행사 · 회사', l: 'full', t: T('고딕', '#ffffff', 1), c: T('고딕', '#ffffff', 7), bg: '#10182c', band: true },
    잔치: { 이름: '칠순 · 환갑', l: 'frame', t: T('명조', '#ffe7ae', 1), c: T('고딕', '#ffffff', 7), bg: '#1d1309', 잔치: true },
    추모: { 이름: '잔잔 · 추모', l: 'full', tr: 'pano', t: T('명조', '#f5ead6', 1), c: T('명조', '#ffffff', 7), bg: '#000000' },
    // 아래 다섯은 「완성 구성」 전용(스타일 목록에는 안 나온다)
    추모식: { 이름: '추모', 구성만: true, l: 'frame', t: T('명조', '#f5ead6', 1), c: T('명조', '#ffffff', 7), bg: '#0b0b0d', 종이: '#141417' },
    돌: { 이름: '돌잔치', 구성만: true, l: 'frame', t: T('주아체', '#fff3c4', 1), c: T('손글씨', '#ffffff', 7, 25), bg: '#3a2226', 종이: '#fbe3dc' },
    결혼: { 이름: '결혼', 구성만: true, l: 'frame', t: T('명조', '#fff1d6', 1), c: T('고운바탕', '#ffffff', 7), bg: '#221d16', 종이: '#f8f3e8' },
    운동회: { 이름: '운동회', 구성만: true, l: 'frame', t: T('굵은 제목', '#ffd23f', 1, 16), c: T('고딕', '#ffffff', 7), bg: '#0d3f86', 종이: '#cfe6ff' },
    회사: { 이름: '회사 행사', 구성만: true, l: 'frame', t: T('고딕', '#ffffff', 1), c: T('고딕', '#ffffff', 7), bg: '#0a1022', 종이: '#17233f' }
  };
  // 완성 구성: 장 이름(장 수별) · 배치 순서 · 액자 테두리 · 전환 · 자동 글 · 표지 색
  // 카드: 바탕(표지) · 선(강조색) · 제(표지 제목색) · 글(표지 작은 글색) · 글꼴 · 밝(장·마무리의 제목색, 어두운 사진 위)
  var C = function (바탕, 선, 제, 글, 글꼴, 밝) { return { 바탕: 바탕, 선: 선, 제: 제, 글: 글, 글꼴: 글꼴, 밝: 밝 }; };
  var 구성 = {
    잔치: { 장: [['소중한 날들'], ['지난 날', '우리 가족'], ['젊은 날', '우리 가족', '오늘'], ['어린 시절', '젊은 날', '우리 가족', '오늘']],
      배치: ['frame', 'full', 'three', 'frame', 'pair', 'full', 'four', 'frame'], 액자: [2, 4, 0], 글: { title: '우리의 소중한 날들', ending: '사랑합니다. 늘 건강하세요' },
      카드: C('radial-gradient(120% 90% at 50% 40%,#3a2813,#140c05)', '#d9b56a', '#ffe7ae', '#f3ead8', '명조', '#ffe7ae') },
    추모식: { 장: [['소중한 기억'], ['지난 날', '함께한 시간'], ['젊은 날', '함께한 시간', '영원한 기억'], ['어린 시절', '젊은 날', '함께한 시간', '영원한 기억']],
      배치: ['frame', 'full', 'frame', 'pair', 'frame', 'full'], 액자: [0], 전환: 3, 글: { title: '그리운 마음을 담아', ending: '영원히 기억하겠습니다' },
      카드: C('radial-gradient(120% 90% at 50% 40%,#1d1d22,#000)', '#bdb6a6', '#f5ead6', '#d8d3c8', '명조', '#f5ead6') },
    돌: { 장: [['우리 아기'], ['태어난 날', '첫 생일'], ['태어난 날', '쑥쑥 자라요', '첫 생일'], ['태어난 날', '백일', '쑥쑥 자라요', '첫 생일']],
      배치: ['frame', 'pair', 'full', 'three', 'frame', 'four'], 액자: [3, 0], 전환: 5, 글: { title: '첫 번째 생일', ending: '건강하게 자라 주렴' },
      카드: C('radial-gradient(120% 90% at 50% 40%,#fff8ef,#f7d5cd)', '#e08a7a', '#8a3b3b', '#7a5550', '주아체', '#fff3c4') },
    결혼: { 장: [['우리 이야기'], ['첫 만남', '약속'], ['첫 만남', '함께한 날들', '약속'], ['첫 만남', '함께한 날들', '프러포즈', '약속']],
      배치: ['frame', 'full', 'pair', 'frame', 'full', 'three'], 액자: [0, 2], 전환: 1, 글: { title: '두 사람의 시작', ending: '함께해 주셔서 감사합니다' },
      카드: C('radial-gradient(120% 90% at 50% 40%,#fffdf8,#ece0cb)', '#b59a6a', '#4a3b2a', '#6d5d48', '명조', '#fff1d6') },
    운동회: { 장: [['우리 모두'], ['준비 운동', '응원'], ['준비 운동', '경기', '응원'], ['입장', '경기', '응원', '시상']],
      배치: ['four', 'full', 'three', 'pair', 'frame', 'four'], 액자: [3, 0], 전환: 2, 글: { title: '신나는 운동회', ending: '모두 수고했어요' },
      카드: C('radial-gradient(120% 90% at 50% 40%,#2585e8,#0b3a80)', '#ffd23f', '#ffffff', '#eaf4ff', '굵은 제목', '#ffd23f') },
    회사: { 장: [['함께한 순간'], ['첫걸음', '성과'], ['첫걸음', '함께', '성과'], ['첫걸음', '과정', '함께', '성과']],
      배치: ['full', 'three', 'frame', 'pair', 'full', 'four'], 액자: [0], 전환: 7, 글: { title: '함께 만든 시간', ending: '감사합니다. 앞으로도 함께해요' },
      카드: C('linear-gradient(135deg,#1b2b52,#080d1c)', '#6fb3ff', '#ffffff', '#c9dcf5', '고딕', '#ffffff') }
  };
  var 모양 = { full: '꽉 채우기', frame: '액자', side: '사진+글', pair: '두 장', three: '세 장', four: '네 장', label: '이름표', card: '중간 제목' };
  // 전환 값(tr) = 아래 목록의 번호, 또는 'pano'(파노라마: 앞뒤 장면이 한 줄로 이어져 흐른다)
  var 움직임 = ['자동', '확대', '축소', '옆으로'], 전환 = ['없음', '페이드', '밀기', '흐리게', '위로 밀기', '확대', '원형', '닦기', '번쩍', '회전', '책장', '커튼', '블라인드', '뒤집기'];
  var 종이 = '#efe8da';   // 액자·두 장 바탕(검정이 보이지 않게)
  var 카드초 = 3;
  var 기본 = '여행';   // 처음 골라져 있는 스타일
  var 테두리 = ['흰색', '나무', '금색', '폴라로이드', '앨범 모서리', '인화사진'];   // 액자·여러 장 (ed.fr 번호)
  var 장수 = { pair: 2, three: 3, four: 4 };   // 한 화면에 함께 나오는 사진 수
  var 테CSS = ['border:.9cqw solid #fff', 'border:2.4cqw solid;border-image:repeating-linear-gradient(35deg,#8a5a32 0 1.2cqw,#6b4223 1.2cqw 2.4cqw) 1',
    'border:2cqw solid;border-image:linear-gradient(135deg,#8c6a24,#f6df96,#a97f2c,#fbeab0,#8c6a24) 1', 'border:1.6cqw solid #fff;border-bottom-width:7cqw',
    'border:.5cqw solid #fff', 'border:1.3cqw solid #fbf7ee'];

  var copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  // 사진 한 장의 보이는 모습 = 스타일 기본 + 그 사진에서 바꾼 값
  function look(style, ed) {
    ed = ed || {};
    var st = 스타일[ed.st] ? ed.st : style, s = 스타일[st] || 스타일.추모;   // ed.st = 이 장면만 다른 스타일
    var v = { st: st, fr: ed.fr || 0, own: { t: !!(ed.t && ed.t.color), c: !!(ed.c && ed.c.color) }, moved: { t: !!(ed.t && ed.t.pos != null), c: !!(ed.c && ed.c.pos != null) }, l: ed.l || s.l, t: Object.assign({}, s.t, ed.t), c: Object.assign({}, s.c, ed.c), mv: ed.mv || 0, tr: ed.tr != null ? ed.tr : s.tr != null ? s.tr : 1, sec: ed.sec || 0, ch: (ed.ch || '').trim() };   // ch = 이 사진 앞에 나오는 장 제목
    // 「사진+글」 값은 그 모양일 때만 (다른 모양으로 돌아가면 「꾸민 모양」으로 남지 않게)
    var 옆글 = v.l === 'side' ? ed : {};
    v.sw = 옆글.sw ? 1 : 0; v.ul = 옆글.ul === 0 ? 0 : 1; v.uw = 옆글.uw || 0; v.ulen = 옆글.ulen || 0;
    return v;
  }
  // 이름표: 위치를 직접 고르지 않았으면 글은 아래 이름 띠에
  var 자리값 = function (v, k) { return v.l === 'label' && !v.moved[k] ? 7 : v[k].pos; };
  // 「두 장·세 장·네 장」은 다음 사진들을 함께 보여 주므로 그 사진들은 따로 나오지 않는다. 돌려주는 값 = { 숨는 자리: 함께 보이는 앞 자리 }
  // 글(tx)이 있는 사진은 합치지 않는다(글이 말없이 빠지지 않게). 영상도 합치지 않는다(isVideo = 드라이브 영상)
  var 짝됨 = function (a, b, tx) { return !!(a && b && !a.video && !a.isVideo && !b.video && !b.isVideo && !(tx.title || '').trim() && !(tx.cap || '').trim()); };
  // i 번과 함께 나오는 사진들. 새 장이 시작되는 사진에서 멈춘다
  function 짝들(list, i, n, lk, 글) {
    var out = [];
    for (var k = 1; k < n; k++) { var b = list[i + k]; if (!b || !짝됨(list[i], b, 글 ? 글(b) : b) || (lk && lk(b).ch)) break; out.push(b); }
    return out;
  }
  function 묶음(list, lk, 글) {
    var h = {};
    list.forEach(function (it, i) { if (h[i] != null) return; var n = 장수[lk(it).l]; if (n) 짝들(list, i, n, lk, 글).forEach(function (b, k) { h[i + k + 1] = i; }); });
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
  // 완성 구성의 표지·장 제목·마무리 (card: 'cover' | 'chapter' | 'end')
  function 잔치카드(o) {
    var T0 = 구성[o.v.st].카드, 금 = T0.선, f = 색필터[o.color] || '', 명 = 글꼴[T0.글꼴].replace(/"/g, "'"), 고 = 글꼴.고딕.replace(/"/g, "'"), K = o.tall ? 1.6 : 1;
    var 글 = function (text, size, color, font, extra) { return text ? '<div style="font-family:' + font + ';font-size:' + (size * K).toFixed(2) + 'cqw;color:' + color + ';line-height:1.35;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;' + (extra || '') + '">' + esc(text) + '</div>' : ''; };
    var 줄 = '<div style="width:14cqw;height:.3cqw;background:' + 금 + ';margin:2cqw auto"></div>';
    var 글칸 = function (box, inner) { return '<div style="position:absolute;' + box + ';display:flex;flex-direction:column;justify-content:center;text-align:center">' + inner + '</div>'; };
    var 뜬 = '';   // 손으로 옮긴 제목은 글 칸 밖(화면 기준 자리)
    var 제목 = function (size, color, font, extra) {
      var 손 = 손글(o, 't');
      if (!o.tt || !o.고친 && !손 && !o.잡기) return 글(o.tt, size, color, font, extra);
      var 고친 = o.고친 || {};
      if (고친.font) font = 글꼴[고친.font].replace(/"/g, "'");
      if (고친.color) color = 고친.color;
      if (고친.size) size *= 1 + 고친.size / 60;
      extra = (extra || '') + (고친.ls ? ';letter-spacing:' + (고친.ls / 50) + 'em' : '') + (고친.u ? ';text-decoration:underline' : '') + (고친.ol ? ';-webkit-text-stroke:.8cqw ' + 고친.ol + ';paint-order:stroke fill' : '') + (고친.bg ? ';background:' + 고친.bg + ';padding:.4cqw 1.5cqw' : '');
      var el = '<div class="ae-tx" data-k="t" style="' + (손 || 'position:relative;max-width:100%;') + 'text-align:center;font-family:' + font + ';font-size:' + (size * K).toFixed(2) + 'cqw;color:' + color + ';line-height:1.35;white-space:pre-wrap;word-break:keep-all;' + extra + '">' + esc(o.tt) + '</div>';
      if (!손) return el.replace('position:relative;max-width:100%;', 'position:relative;max-width:100%;align-self:center;' + (/text-shadow/.test(extra) ? '' : 'text-shadow:none;'));   // 옮기지 않은 제목은 원래 글 자리 그대로
      뜬 += el; return '';
    };
    var h = '<div style="position:absolute;inset:0;background:' + T0.바탕 + '"></div>';
    var 흐림 = function (x) { return pic(x, 채움, 'cover', f + 'transform:scale(1.12);filter:blur(1.6cqw) brightness(.3);'); };
    if (o.card === 'cover') {
      var x = o.it;
      h += 금테칸(x, o.tall ? [10, 8, 80, 50] : [6, 12, 46, 76], o.tall, 금, pic(x, 채움, 'contain', f + '--nc:1;'));
      h += 글칸(o.tall ? 'left:6%;right:6%;top:60%;bottom:5%' : 'left:55%;right:5%;top:10%;bottom:10%', 제목(5, T0.제, 명, 'font-weight:700') + 줄 + 글(o.sub, 2.6, T0.글, 고));
    } else if (o.card === 'chapter') {
      h += 흐림(o.it) + 글칸('left:8%;right:8%;top:0;bottom:0', 글(String(o.no || 1), 2.4, 금, 명) + 줄 + 글(o.tt, 6, T0.밝, 명, 'font-weight:700;text-shadow:0 .3cqw 1cqw #000'));
    } else {
      var 모음 = (o.all || [o.it]).filter(function (x) { return x && !x.video; }).slice(0, 8), 열 = o.tall ? 2 : 4, 행 = Math.ceil(모음.length / 열);
      h += 모음.map(function (x, k) { var 남 = k >= 모음.length - (모음.length % 열 || 열) ? (모음.length % 열 || 열) : 열; return 칸('left:' + (k % 열) * 100 / 남 + '%;top:' + Math.floor(k / 열) * 100 / 행 + '%;width:' + 100 / 남 + '%;height:' + 100 / 행 + '%', pic(x, 채움, 'cover', f + 'filter:brightness(.34);'), 'box-sizing:border-box;border:.25cqw solid #140c05'); }).join('');
      h += 글칸('left:8%;right:8%;top:0;bottom:0', 제목(5, T0.밝, 명, 'font-weight:700;text-shadow:0 .3cqw 1cqw #000') + 줄 + 글(o.sub, 2.4, '#f3ead8', 고, 'text-shadow:0 .2cqw .6cqw #000'));
    }
    return h + 뜬;
  }

  // 금색 이중 테두리 사진: 칸 b=[x,y,w,h](%) 안에서 사진 비율 그대로 가장 크게
  function 금테칸(x, b, tall, 금, inner, 놓) {   // 놓 = 손으로 놓은 사진(테두리 배율·각도)
    var R = tall ? 9 / 16 : 16 / 9, r = x && x.w && x.h ? x.w / x.h : 4 / 3, w = b[2], hh = w * R / r;
    if (hh > b[3]) { hh = b[3]; w = hh * r / R; }
    return 칸('left:' + (b[0] + (b[2] - w) / 2) + '%;top:' + (b[1] + (b[3] - hh) / 2) + '%;width:' + w + '%;height:' + hh + '%', inner, (놓 && 놓.r ? 'transform:rotate(' + 놓.r + 'deg);' : '') + 배(놓, 'box-sizing:border-box;border:.5cqw solid ' + 금 + ';outline:.2cqw solid ' + 금 + '99;outline-offset:1cqw;box-shadow:0 1cqw 3cqw rgba(0,0,0,.5)'));
  }

  // 손으로 옮긴 글의 자리(o.pos = { t·c: { x, y, w, r } }): 가운데 x·y, 줄 폭 w(폭 손잡이를 쓴 때만), 각도 r. 없으면 빈 글자
  function 손글(o, k) {
    var p = o.pos && o.pos[k];
    return p ? 'left:' + p.x + '%;top:' + p.y + '%;' + (p.w ? 'width:' + p.w + '%;max-width:none;box-sizing:border-box;' : '') + 'transform:translate(-50%,-50%) rotate(' + (p.r || 0) + 'deg);' : '';
  }
  // 손으로 놓은 사진의 테두리·그림자를 처음 폭(b)과의 비율만큼 함께 키운다
  var 배 = function (y, css) { var k = y && y.b ? y.w / y.b : 1; return k === 1 ? css : css.replace(/([\d.]+)cqw/g, function (_, n) { return (n * k).toFixed(3) + 'cqw'; }); };

  // 사진+글: 한쪽에 사진, 다른 쪽에 소제목 · 밑줄 · 멘트 (세로 영상은 위아래). v.sw = 자리 바꿈, v.uw·v.ulen = 밑줄 두께·길이(-50~50, 0 = 기본)
  function 사진글(o, 놓은) {   // 놓은 = { 비움: 칸의 사진을 손으로 옮겼는지, 본: 칸에 남은 사진, 그림 }
    var v = o.v, d = 스타일[v.st] || 스타일.추모, T0 = 구성[v.st] && 구성[v.st].카드, 금 = T0 ? T0.선 : '#d9b56a';
    var b = 배치칸('side', o.tall, v.sw)[0];
    var 글자리 = o.tall ? (v.sw ? 'left:6%;right:6%;top:5%;bottom:62%' : 'left:6%;right:6%;top:62%;bottom:5%') : (v.sw ? 'left:5%;right:55%;top:10%;bottom:10%' : 'left:55%;right:5%;top:10%;bottom:10%');
    var h = '<div class="ae-bg" style="position:absolute;inset:0;background:' + (T0 ? T0.바탕 : d.bg) + '"></div>'
      + (놓은.비움 ? '' : 금테칸(놓은.본, b, o.tall, 금, pic(놓은.본, 채움, 'contain', (색필터[o.color] || '') + '--nc:1;', o.live))) + 놓은.그림;
    var 색 = function (k) { return !T0 || v.own[k] ? v[k].color : k === 't' ? T0.제 : T0.글; };
    var tx = function (k, text, base, 숨) {   // 숨 = 손으로 옮긴 글이 있던 자리(보이지 않게 두어 다른 글과 밑줄이 따라 움직이지 않는다)
      if (!text) return '';
      var s = v[k], 손 = !숨 && 손글(o, k);
      return '<div class="ae-tx"' + (숨 ? ' aria-hidden="true"' : ' data-k="' + k + '"') + ' style="' + (숨 ? 'visibility:hidden;' : '') + (손 || 'position:relative;transform:translate(' + (s.dx / 4) + 'cqw,' + (-s.dy / 5) + 'cqw);') + 'text-align:center;font-family:' + 글꼴[s.font].replace(/"/g, "'")
        + ';font-size:' + (base * (1 + s.size / 60) * (o.tall ? 1.6 : 1)).toFixed(2) + 'cqw;color:' + 색(k) + ';letter-spacing:' + (s.ls / 50) + 'em;font-weight:' + (s.font === '굵은 제목' ? 400 : 600) + ';'
        + (T0 && !v.own[k] && /^#[0-8]/.test(T0.제) ? 'text-shadow:none;' : '')   // 밝은 바탕의 어두운 글은 그림자 없이
        + (s.u ? 'text-decoration:underline;' : '') + (s.ol ? '-webkit-text-stroke:.8cqw ' + s.ol + ';paint-order:stroke fill;' : '') + (s.bg ? 'background:' + s.bg + ';padding:.4cqw 1.5cqw;' : '') + '">' + esc(text) + '</div>';
    };
    var 줄 = v.ul && (o.tt || o.ct) ? '<div class="ae-ul" style="flex:none;width:' + (14 * (1 + v.ulen / 55)).toFixed(2) + 'cqw;max-width:100%;height:' + (0.3 * Math.pow(4, v.uw / 50)).toFixed(3) + 'cqw;background:' + 색('t') + ';margin:1.2cqw 0"></div>' : '';
    var 안 = tx('t', o.tt, 5, !!손글(o, 't')) + 줄 + tx('c', o.ct, 3, !!손글(o, 'c'));
    if (!안 && o.hint) 안 = '<div style="font-size:' + (o.tall ? 4 : 2.4) + 'cqw;color:#ffffff;opacity:.5;text-align:center">글 탭에서 글을 적으세요</div>';
    return h + '<div style="position:absolute;' + 글자리 + ';display:flex;flex-direction:column;justify-content:center;align-items:center">' + 안 + '</div>'
      + (손글(o, 't') ? tx('t', o.tt, 5) : '') + (손글(o, 'c') ? tx('c', o.ct, 3) : '');
  }

  // 완성 구성: 순서를 고르게 장으로 나누고, 배치를 섞는다. 돌려주는 값 = 사진마다의 ed (list 순서)
  // 장들 = { 자리: 장 제목 } 을 주면 장을 새로 나누지 않고 그 자리만 쓴다
  function 잔치구성(list, tall, sec, 글, key, 장들) {
    var K = 구성[key] || 구성.잔치, n = list.length, 장 = Math.min(4, Math.floor(n / 3)), 시작 = {}, out = [], p = 0, 움 = 0;
    for (var c = 0; c < 장; c++) 시작[Math.round(c * n / 장)] = K.장[장 - 1][c];
    if (장들) 시작 = 장들;
    for (var i = 0; i < n; i++) out.push(시작[i] ? { ch: 시작[i] } : {});
    for (i = 0; i < n; ) {
      var it = list[i], e = out[i], r = it.w && it.h ? it.w / it.h : 4 / 3, t = 글 ? 글(it) : it;
      var 꽉 = tall ? r <= 0.75 : r >= 1.45, 끝 = i + 1;
      while (끝 < n && !out[끝].ch && 짝됨(it, list[끝], 글 ? 글(list[끝]) : list[끝])) 끝++;
      var 있음 = 끝 - i, l = K.배치[p++ % K.배치.length];
      if (it.video || it.isVideo) l = 꽉 ? 'full' : 'label';
      else if ((t.title || '').trim() || (t.cap || '').trim()) l = 'frame';
      else {
        if (장수[l] > 있음) l = 있음 >= 3 ? 'three' : 있음 === 2 ? 'pair' : 'frame';
        if (l === 'full' && !꽉) l = !tall && r < 1 && 있음 >= 2 ? 'pair' : 'frame';
      }
      e.l = l;
      if (K.전환 != null) e.tr = K.전환;
      if (l === 'frame' || 장수[l]) e.fr = l === 'frame' ? K.액자[p % K.액자.length] : l === 'four' ? 0 : 5;
      if (장수[l]) e.sec = Math.min(7, sec + (l === 'pair' ? 1 : 2));
      else e.mv = 1 + (움++ % 2);
      i += 장수[l] || 1;
    }
    return out;
  }

  // 파노라마 띠에 놓이는 단위 u = 사진, 또는 장면 { it, mate, v, tt, ct, … }. 사진 1장(꽉 채우기·이름표)이면 사진이 그대로 이어지고, 그 밖은 장면 전체가 한 칸이 된다
  var 띠사진 = function (u) { return u && u.v ? u.it : u; };
  var 사진만 = function (u) { return !u.v || !!u.it && !덧글있음(u) && !(u.mate && u.mate.length) && !(u.놓음 && u.놓음.length) && (u.v.l === 'full' || u.v.l === 'label'); };
  // 장면 전체를 작은 화면 하나로(글자·테두리는 cqw 라 함께 줄어든다). 옆 장면은 눌리지 않는다
  var 작은장면 = function (u, live, 옆) { return '<div class="ae-cell" style="position:absolute;inset:0;overflow:hidden;container-type:inline-size' + (옆 ? ';pointer-events:none' : '') + '">' + scene(Object.assign({}, u, { v: Object.assign({}, u.v, { tr: 0 }), live: live })) + '</div>'; };

  // 배치의 칸 [왼쪽, 위, 폭, 높이](%). 한 장짜리 배치는 사진이 놓이는 곳 하나
  function 배치칸(l, tall, sw) {
    if (l === 'side') return [tall ? [10, sw ? 42 : 8, 80, 50] : [sw ? 48 : 6, 12, 46, 76]];
    if (l === 'pair') return tall ? [[6, 9, 88, 39], [6, 52, 88, 39]] : [[3, 14, 45, 70], [52, 14, 45, 70]];
    if (l === 'three') return tall ? [[6, 7, 88, 44], [4, 54, 45, 33], [51, 54, 45, 33]] : [[3, 10, 56, 80], [62, 10, 35, 38], [62, 52, 35, 38]];
    if (l === 'four') return tall ? [[4, 12, 45, 36], [51, 12, 45, 36], [4, 51, 45, 36], [51, 51, 45, 36]] : [[4, 8, 44, 40], [52, 8, 44, 40], [4, 52, 44, 40], [52, 52, 44, 40]];
    return [[0, 0, 100, 100]];
  }
  // 배치가 정한 사진의 자리 = { x, y(가운데), w, h, r } (화면의 %). 손으로 옮기기 시작할 때 이 값에서 시작해야 사진이 튀지 않는다
  // 꽉 채우기는 화면 밖으로 잘린 부분까지. 띠 = 파노라마에서 사진 한 장이 그대로 이어지는 장면('pano' | 'film'): 옮기면 줄어든 장면 한 칸(폭 띠크기 %) 안에 놓인다
  var 띠크기 = { pano: 86, film: 69 };
  function 사진자리(v, s, it, tall, 띠) {
    var R = tall ? 9 / 16 : 16 / 9, r = it.w && it.h ? it.w / it.h : 4 / 3, b = 배치칸(v.l, tall, v.sw), S = 띠크기[띠] || 100;
    if (v.l === 'frame') return { x: 50, y: 50, w: 100, h: 100, r: 0 };
    b = 띠 ? [0, 0, (띠 === 'pano' ? 94 : tall ? 69 : 78) / S * 100, (띠 === 'film' && tall ? 70 : S) / S * 100] : b[s] || b[0];
    var w = b[2], h = w * R / r;
    var 꽉 = v.l === 'label' && tall && !it.video && !it.isVideo;
    if (꽉 && !띠 ? h < b[3] : h > b[3]) { h = b[3]; w = h * r / R; }
    return { x: 띠 ? 50 : b[0] + b[2] / 2, y: 띠 ? 50 : b[1] + b[3] / 2, w: w, h: h, r: 장수[v.l] && v.fr === 5 ? (s % 2 ? 2 : -2) : 0 };
  }
  // 손으로 놓은 사진의 높이(%): 사진 비율대로. 화면을 채우던 액자는 여백까지 한 덩어리라 적어 둔 높이(h)
  var 놓은높이 = function (y, it, l, tall) { return l === 'frame' && y.s != null && y.h ? y.h : y.w * (tall ? 9 / 16 : 16 / 9) / (it.w && it.h ? it.w / it.h : 4 / 3); };
  // o = { it, mate, 칸(칸 번호별 사진, 빈 칸은 비움), 놓음(손으로 놓은 사진 { it, x, y, w, r, b, s: 원래 칸 }), pos(손으로 옮긴 소제목·멘트), prev, next, befores, afters(띠에 놓을 앞뒤 단위), v(look), tt, ct, style, color, tall, live, p(진행 0~1, 파노라마 흐름), card }
  // 「글자 넣기」로 넣은 글(o.add): 가운데 x·y, 줄 폭 w(폭 손잡이를 쓴 때만), 각도 r
  function 덧글(o) {
    return o.add.map(function (s) {
      if (!s.tx.trim()) return '';
      return '<div class="ae-tx" data-k="' + s.id + '" style="left:' + s.x + '%;top:' + s.y + '%;' + (s.w ? 'width:' + s.w + '%;max-width:none;box-sizing:border-box;' : 'width:max-content;max-width:92%;') + 'transform:translate(-50%,-50%) rotate(' + (s.r || 0) + 'deg);text-align:center;font-family:' + (글꼴[s.font] || 글꼴.고딕).replace(/"/g, "'")
        + ';font-size:' + (4 * (1 + s.size / 60) * (o.tall ? 1.6 : 1)).toFixed(2) + 'cqw;color:' + s.color + ';letter-spacing:' + (s.ls / 50) + 'em;font-weight:' + (s.font === '굵은 제목' ? 400 : 600) + ';' + (s.u ? 'text-decoration:underline;' : '')
        + (s.ol ? '-webkit-text-stroke:.8cqw ' + s.ol + ';paint-order:stroke fill;' : '') + (s.bg ? 'background:' + s.bg + ';padding:.4cqw 1.5cqw;' : '') + '">' + esc(s.tx) + '</div>';
    }).join('');
  }
  var 덧글있음 = function (o) { return !!(o.add && o.add.some(function (s) { return s.tx.trim(); })); };
  function scene(o) {
    var h = 장면그림(o);
    // 파노라마에서 작은 장면 한 칸이 되는 경우는 그 칸 안에서 이미 그렸다
    if (o.card === true || !덧글있음(o) || !o.card && o.v.tr === 'pano' && !사진만(o)) return h;
    return h + 덧글(o);
  }
  function 장면그림(o) {
    if (o.card && o.card !== true && 구성[o.v.st]) return 잔치카드(o);
    var 띠임 = !o.card && o.v.tr === 'pano', 한장 = 띠임 && 사진만(o);
    var v = 띠임 ? Object.assign({}, o.v, { l: 'pano' }) : o.v, d = 스타일[v.st] || 스타일.추모, it = o.it, f = 색필터[o.color] || '', l = o.card ? 'card' : v.l;
    var m = function (x, fit, extra, live) { return pic(x, 채움, fit, f + (extra || ''), live); };
    var 종이판 = !!장수[l];
    var h = '<div class="ae-bg" style="position:absolute;inset:0;background:' + (종이판 ? d.종이 || 종이 : d.bg) + '"></div>';
    var 네모 = function (y, hh) { return 'left:' + (y.x - y.w / 2) + '%;top:' + (y.y - hh / 2) + '%;width:' + y.w + '%;height:' + hh + '%'; }, 돌림 = function (y) { return y && y.r ? 'transform:rotate(' + y.r + 'deg);' : ''; };
    // 액자: 사진 비율 그대로, 주어진 칸(x·y·w·h, 화면의 %) 안에서 가장 크게
    // 액자 한 장 = 화면 가득. 비율이 거의 같을 때만 채우고, 다르면 자르지 않고 여백(매트)을 둔다
    var 꽉액자 = function (x, live, 놓, hh) {   // 놓·hh = 손으로 놓은 자리와 높이
      var R = (o.tall ? 9 / 16 : 16 / 9) * (놓 ? 놓.w / hh : 1), r = x && x.w && x.h ? x.w / x.h : 4 / 3, 맞음 = Math.max(r / R, R / r) <= 1.03;
      return 칸(놓 ? 네모(놓, hh) : 채움, 칸(맞음 ? 채움 : 'inset:2%', m(x, 'contain', 맞음 ? '--nc:1;' : '', live)) + 모서리들(놓), 'box-sizing:border-box;' + 돌림(놓) + 배(놓, 테CSS[v.fr] || 테CSS[0]) + ';background:' + (d.종이 || 종이));
    };
    var 모서리들 = function (놓) {
      return v.fr !== 4 ? '' : ['left:0;top:0;clip-path:polygon(0 0,100% 0,0 100%)', 'right:0;top:0;clip-path:polygon(0 0,100% 0,100% 100%)', 'left:0;bottom:0;clip-path:polygon(0 0,100% 100%,0 100%)', 'right:0;bottom:0;clip-path:polygon(100% 0,100% 100%,0 100%)']
        .map(function (p) { return '<div style="position:absolute;' + 배(놓, 'width:3.6cqw;height:3.6cqw;') + 'background:#3a2a18;' + p + '"></div>'; }).join('');
    };
    var 액자 = function (x, bx, by, bw, bh, live, 기울기, 각, 놓) {   // 테두리 = v.fr. 각 = 손으로 돌린 각도(없으면 배치 그대로)
      var R = o.tall ? 9 / 16 : 16 / 9, r = x && x.w && x.h ? x.w / x.h : 4 / 3, w = bw, hh = w * R / r;
      if (hh > bh) { hh = bh; w = hh * r / R; }
      var 인화 = 각 != null ? (각 ? 'transform:rotate(' + 각 + 'deg);' : '') : v.fr === 5 ? 'transform:rotate(' + (기울기 % 2 ? 2 : -2) + 'deg);' : '';
      return 칸('left:' + (bx + (bw - w) / 2) + '%;top:' + (by + (bh - hh) / 2) + '%;width:' + w + '%;height:' + hh + '%', m(x, 'contain', '--nc:1;', live) + 모서리들(놓), 'box-sizing:border-box;' + 인화 + 배(놓, 테CSS[v.fr] || 테CSS[0]) + ';background:#fff;box-shadow:' + 배(놓, '0 .8cqw 2.4cqw') + ' rgba(40,28,10,.35)');
    };
    // 손으로 놓은 사진: 가운데 x·y, 폭 w, 각도 r. 배치 칸에 있던 사진(s 있음)은 그 배치의 모습 그대로, 밖에 놓은 사진은 액자
    var 놓음 = o.놓음 || [], 비움 = 놓음.some(function (y) { return y.s != null; });
    var 놓은것 = function () {
      return 놓음.map(function (y) {
        var L = o.v.l, hh = 놓은높이(y, y.it, L, o.tall), 구 = 구성[v.st] && 구성[v.st].카드;
        if (y.s == null || 장수[L]) return 액자(y.it, y.x - y.w / 2, y.y - hh / 2, y.w, hh, o.live, 0, y.r || 0, y);
        if (L === 'side') return 금테칸(y.it, [y.x - y.w / 2, y.y - hh / 2, y.w, hh], o.tall, 구 ? 구.선 : '#d9b56a', m(y.it, 'contain', '--nc:1;', o.live), y);
        if (L === 'frame') return 꽉액자(y.it, o.live, y, hh);
        return 칸(네모(y, hh), m(y.it, 'cover', '', o.live), 돌림(y));
      }).join('');
    };
    var 본 = 비움 || 놓음.length && !(o.칸 && o.칸[0]) ? null : it;   // 배치 칸에 남아 있는 사진
    if (!o.card && !띠임 && l === 'side') return 사진글(o, { 비움: 비움, 본: 본, 그림: 놓은것() });
    if (l === 'full') {   // 사진을 자르지 않는다: 가장 크게, 남는 곳은 같은 사진의 흐린 모습(영상은 바탕색). --nc = 고정본 시험용 표시
      if (본 && !본.video && !본.isVideo) h += 칸(채움, pic(본, 채움, 'cover', f + 'transform:scale(1.12);filter:blur(2cqw) brightness(.55);'));
      h += 칸(채움, m(본, 'contain', '--nc:1;', o.live));
    }
    else if (l === 'label') {   // 사진을 자르지 않고, 아래에 이름 띠
      var 띠 = o.tt || o.ct;
      // 롱폼: 정사각형·세로 사진은 자르지 않고, 빈 양옆을 같은 사진의 흐린 모습으로 채운다
      if (!o.tall && it && !it.video && !it.isVideo && it.w && it.h && it.w / it.h < 1.45) h += 칸(채움, pic(it, 채움, 'cover', f + 'transform:scale(1.12);filter:blur(2cqw) brightness(.55);'));
      // 쇼츠: 사진으로 세로 화면을 가득 채운다(롱폼·영상은 자르지 않는다)
      h += 칸(채움, m(본, o.tall && 본 && !본.video && !본.isVideo ? 'cover' : 'contain', o.tall && 본 && !본.video && !본.isVideo ? '--fill:1;' : '', o.live)) + 놓은것();   // 글은 사진 위에
      if (띠 && !d.band) h += 칸('left:0;right:0;bottom:0;height:' + (o.tall ? 30 : 42) + '%', '', 'background:linear-gradient(transparent,rgba(0,0,0,.78))');
    }
    else if (l === 'pano' && o.film) h += 필름띠(o, m);
    else if (l === 'pano') {
      // 자르지 않고 높이를 맞춰 한 줄로 이어진다. 앞뒤 사진이 옆에 보이고, 재생하면 왼쪽으로 흐른다
      var 폭 = function (u) { if (u && !사진만(u)) return 86; var x = 띠사진(u); if (!x || !x.w || !x.h) return 80; var box = o.tall ? 9 / 16 : 16 / 9; return Math.min(94, (x.w / x.h) / box * 86); };
      var 틈 = 3.5, w = 폭(o), 왼 = (100 - w) / 2, 거리 = function (x) { return x ? w / 2 + 틈 + 폭(x) / 2 : 0; };
      var 하나 = function (x, left, wd, live, 옆) { return x ? 칸('left:' + left + '%;top:7%;width:' + wd + '%;height:86%', 사진만(x) ? m(띠사진(x), 'contain', '', live) : 작은장면(x, live, 옆)) : ''; };
      var 앞들 = o.befores || [o.prev], 뒤들 = o.afters || [o.next], 줄 = 하나(o, 왼, w, o.live), 끝 = 왼;
      앞들.forEach(function (x) { if (x && 끝 > -50) { 끝 -= 틈 + 폭(x); 줄 = 하나(x, 끝, 폭(x), false, true) + 줄; } });
      끝 = 왼 + w;
      뒤들.forEach(function (x) { if (x && 끝 < 150) { 줄 += 하나(x, 끝 + 틈, 폭(x), false, true); 끝 += 틈 + 폭(x); } });
      h += '<div class="ae-strip" data-a="' + 거리(o.prev) + '" data-b="' + 거리(o.next) + '" style="position:absolute;inset:0">' + 줄 + '</div>';
    }
    else if (l === 'frame') h += 비움 ? '' : 꽉액자(본, o.live);
    else if (장수[l]) {
      var 함께 = o.칸 || [it].concat(o.mate || []);   // 빈 칸은 자리를 지킨다(바탕만 보인다)
      배치칸(l, o.tall).forEach(function (b, k) { if (함께[k]) h += 액자(함께[k], b[0], b[1], b[2], b[3], o.live, k); });
    } else h += 칸(채움, m(it, 'cover', 'transform:scale(1.12);filter:blur(2cqw) brightness(.38);'));
    if (!띠임 && l !== 'label') h += 놓은것();
    if (띠임 && !한장) return h;   // 글은 작은 장면 안에 들어 있다
    if (d.band && l !== 'card') {
      if (o.tt) h += '<div style="position:absolute;left:0;right:0;top:0;height:15%;background:' + (o.band && o.band.t || '#1b3f8f') + '"></div>';
      if (o.ct) h += '<div style="position:absolute;left:0;right:0;bottom:0;height:15%;background:' + (o.band && o.band.c || 'rgba(6,10,22,.8)') + '"></div>';
    }
    var 쌓기 = l === 'label' && o.tt && o.ct && !v.moved.t && !v.moved.c;
    var tx = function (k, text, base, 숨) {   // 숨 = 사진글() 과 같다
      if (!text) return '';
      var 손 = !숨 && 손글(o, k), s = v[k], q = 자리값(v, k), b = base * (1 + s.size / 60), ex = '';
      if (l === 'card') { q = k === 't' ? 4 : 7; b *= k === 't' ? 1.7 : 1; }
      var r = Math.floor(q / 3), c = q % 3, y = ['top:4%', 'top:50%', 'bottom:4%'][r], x = ['left:4%', 'left:50%', 'right:4%'][c];
      if (l === 'label' && r === 2) y = k === 't' ? (o.tall ? 'bottom:12%' : 'bottom:17%') : 'bottom:4%';
      if (d.band && !o.tall && r === 0 && l !== 'card') y = 'top:1.5%';   // 소제목이 위 띠 안에 들어가게
      if (쌓기) { y = 'position:relative'; x = 'flex:none'; }
      return '<div class="ae-tx"' + (숨 ? ' aria-hidden="true"' : ' data-k="' + k + '"') + ' style="' + (숨 ? 'visibility:hidden;' : '') + (손 || y + ';' + x + ';transform:translate(calc(' + (c === 1 && !쌓기 ? '-50%' : '0px') + ' + ' + (s.dx / 4) + 'cqw),calc(' + (r === 1 ? '-50%' : '0px') + ' - ' + (s.dy / 5) + 'cqw));')
        + 'text-align:' + ['left', 'center', 'right'][c] + ';font-family:' + 글꼴[s.font].replace(/"/g, "'") + ';font-size:' + (b * (o.tall ? 1.6 : 1)).toFixed(2) + 'cqw;color:' + (종이판 && !/^#[01]/.test(d.종이 || 종이) && Math.floor(q / 3) !== 1 && !d.band && !v.own[k] && !s.bg && !s.ol ? (ex = 'text-shadow:none;', '#2b2418') : s.color) + ';letter-spacing:' + (s.ls / 50) + 'em;font-weight:' + (s.font === '굵은 제목' ? 400 : 600) + ';'
        + (s.u ? 'text-decoration:underline;' : '') + (s.ol ? '-webkit-text-stroke:.8cqw ' + s.ol + ';paint-order:stroke fill;' : '') + ex + (s.bg ? 'background:' + s.bg + ';padding:.4cqw 1.5cqw;' : '') + '">' + esc(text) + '</div>';
    };
    if (쌓기) return h + '<div style="position:absolute;left:0;right:0;bottom:4%;display:flex;flex-direction:column;align-items:center;gap:1cqw">' + tx('t', o.tt, 5.6, !!손글(o, 't')) + tx('c', o.ct, 4, !!손글(o, 'c')) + '</div>'
      + (손글(o, 't') ? tx('t', o.tt, 5.6) : '') + (손글(o, 'c') ? tx('c', o.ct, 4) : '');
    return h + tx('t', o.tt, 5.6) + tx('c', o.ct, 4);
  }

  // 필름: 사진이 검은 필름의 칸 안에 담겨 흐른다. 가로 영상은 화면 폭을 가득 채워 옆으로, 세로 영상은 높이를 가득 채워 위로
  function 필름띠(o, m) {
    var 세로 = o.tall, R = 세로 ? 9 / 16 : 16 / 9, 띠 = 86, 구멍폭 = 8.5;   // 띠 = 흐르는 반대 방향에서 필름이 차지하는 %
    var 사진 = 띠 - 구멍폭 * 2;                                             // 칸(사진)이 차지하는 %
    // 칸 길이(흐르는 방향 %) = 사진 비율 그대로, 너무 좁거나 넓지 않게
    var 길 = function (u) { if (u && !사진만(u)) return 사진; var x = 띠사진(u), r = x && x.w && x.h ? x.w / x.h : 4 / 3; return 세로 ? Math.max(30, Math.min(70, 사진 * R / r)) : Math.max(30, Math.min(78, 사진 * r / R)); };
    var 틈 = 2.2, L = 길(o), 시작 = (100 - L) / 2, 거리 = function (x) { return x ? L / 2 + 틈 + 길(x) / 2 : 0; };
    var 자리 = function (a, len) { return 세로 ? 'top:' + a + '%;height:' + len + '%;left:' + (50 - 사진 / 2) + '%;width:' + 사진 + '%' : 'left:' + a + '%;width:' + len + '%;top:' + (50 - 사진 / 2) + '%;height:' + 사진 + '%'; };
    var 번호 = function (a, n) { return n == null ? '' : '<div style="position:absolute;' + (세로 ? 'top:' + a + '%;left:' + (50 + 사진 / 2 + 0.3) + '%;writing-mode:vertical-rl' : 'left:' + a + '%;top:' + (50 + 사진 / 2 + 0.2) + '%') + ';z-index:2;font:600 ' + (세로 ? 2.4 : 1.4) + 'cqw/1 monospace;color:#e8a63a;text-shadow:0 0 .4cqw #000;white-space:nowrap">▸ ' + n + '</div>'; };
    var 칸하나 = function (x, a, n, live, 옆) { return x ? 칸(자리(a, 길(x)), 사진만(x) ? m(띠사진(x), 'contain', '', live) : 작은장면(x, live, 옆), 'background:#000;border-radius:.6cqw') + 번호(a + 1, n) : ''; };
    var 구멍 = function (끝) {
      var 무늬 = 세로 ? 'repeating-linear-gradient(180deg,#efe8da 0 1.6cqw,transparent 1.6cqw 4.4cqw)' : 'repeating-linear-gradient(90deg,#efe8da 0 1.1cqw,transparent 1.1cqw 2.8cqw)';
      var 곳 = (50 - 띠 / 2) + 구멍폭 * 0.22;
      return '<div style="position:absolute;' + (세로 ? (끝 ? 'right:' : 'left:') + 곳 + '%;width:' + 구멍폭 * 0.45 + '%;top:-150%;bottom:-150%' : (끝 ? 'bottom:' : 'top:') + 곳 + '%;height:' + 구멍폭 * 0.45 + '%;left:-150%;right:-150%') + ';background:' + 무늬 + '"></div>';
    };
    var 바탕 = '<div style="position:absolute;' + (세로 ? 'left:' + (50 - 띠 / 2) + '%;width:' + 띠 + '%;top:-150%;bottom:-150%' : 'top:' + (50 - 띠 / 2) + '%;height:' + 띠 + '%;left:-150%;right:-150%') + ';background:#111013;box-shadow:0 0 3cqw rgba(0,0,0,.6)"></div>';
    var 번 = o.no, 칸들 = 칸하나(o, 시작, 번, o.live), 끝 = 시작, 옆번 = function (x, n) { return x.no || (번 ? n : null); };
    (o.befores || [o.prev]).forEach(function (x, k) { if (x && 끝 > -50) { 끝 -= 틈 + 길(x); 칸들 = 칸하나(x, 끝, 옆번(x, 번 - 1 - k), false, true) + 칸들; } });
    끝 = 시작 + L;
    (o.afters || [o.next]).forEach(function (x, k) { if (x && 끝 < 150) { 칸들 += 칸하나(x, 끝 + 틈, 옆번(x, 번 + 1 + k), false, true); 끝 += 틈 + 길(x); } });
    // 필름통: 첫 사진 앞에만 (상표 없는 우리 그림)
    var 통 = '';
    if (!o.prev) {
      var 크 = Math.max(0, 시작 - 틈);
      if (크 > 6) {   // 둥근 몸통 + 위아래 뚜껑 + 감개 꼭지
        var 조각 = function (p, len, q, wid, bg, extra) {   // p·len = 흐르는 방향, q·wid = 필름 폭 방향 (통 안에서의 %)
          return '<div style="position:absolute;' + (세로 ? 'top:' + p + '%;height:' + len + '%;left:' + q + '%;width:' + wid + '%' : 'left:' + p + '%;width:' + len + '%;top:' + q + '%;height:' + wid + '%') + ';background:' + bg + ';' + (extra || '') + '"></div>';
        };
        var 결 = 'linear-gradient(' + (세로 ? '180deg' : '90deg') + ',';
        통 = 조각(0, 크, 50 - 띠 / 2 - 3, 띠 + 6, 'transparent', '') .replace('"></div>', '">'
          + 조각(8, 84, 6, 88, 결 + '#6e4c10,#e6b443 22%,#ffe08a 38%,#d9a02c 70%,#5f400b)')
          + 조각(8, 84, 36, 28, 결 + '#3a0d0d,#a2262a 35%,#c8383a 45%,#4a1010)')
          + 조각(4, 92, 1, 7, 결 + '#111,#777 38%,#222 75%,#0b0b0b)', 'border-radius:.6cqw')
          + 조각(4, 92, 92, 7, 결 + '#111,#777 38%,#222 75%,#0b0b0b)', 'border-radius:.6cqw')
          + 조각(34, 32, -4, 5.5, 결 + '#111,#999 45%,#222)', 'border-radius:.5cqw')
          + '</div>');
      }
    }
    return '<div class="ae-strip" data-v="' + (세로 ? 1 : '') + '" data-a="' + 거리(o.prev) + '" data-b="' + 거리(o.next) + '" style="position:absolute;inset:0">' + 바탕 + 구멍(0) + 구멍(1) + 통
      + 칸들 + '</div>';
  }
  // 화면 넘김: k = 0(시작) → 1(끝). 결과 화면과 견본 카드가 같은 식을 쓴다
  function 넘김(n, k) {
    var r = 1 - k, o = { opacity: 1, transform: '', filter: '', clipPath: '' };
    o.transformOrigin = n === 10 ? 'left center' : '';
    if (n === 1) o.opacity = k;
    else if (n === 2) o.transform = 'translateX(' + r * 100 + '%)';
    else if (n === 3) { o.opacity = k; o.filter = k < 1 ? 'blur(' + r * 1.6 + 'cqw)' : ''; }
    else if (n === 4) o.transform = 'translateY(' + r * 100 + '%)';
    else if (n === 5) { o.opacity = k; o.transform = 'scale(' + (1 + r * 0.5) + ')'; }
    else if (n === 6) o.clipPath = k < 1 ? 'circle(' + k * 75 + '% at 50% 50%)' : '';
    else if (n === 7) o.clipPath = k < 1 ? 'inset(0 ' + r * 100 + '% 0 0)' : '';
    else if (n === 8) o.filter = k < 1 ? 'brightness(' + (1 + r * 4) + ')' : '';
    else if (n === 9) { o.opacity = k; o.transform = 'rotate(' + r * -12 + 'deg) scale(' + (0.6 + k * 0.4) + ')'; }
    else if (n === 10) { o.transform = k < 1 ? 'perspective(1600px) rotateY(' + r * -90 + 'deg)' : ''; o.filter = k < 1 ? 'brightness(' + (0.55 + 0.45 * k) + ')' : ''; }   // 책장 넘기기
    else if (n === 11) o.clipPath = k < 1 ? 'inset(0 ' + r * 50 + '% 0 ' + r * 50 + '%)' : '';   // 커튼
    else if (n === 12) {   // 블라인드: 가로 여섯 칸이 위에서부터 열린다
      var p = [];
      for (var j = 0; j < 6; j++) { var a = (j * 100 / 6).toFixed(2), b = (j * 100 / 6 + k * 100 / 6).toFixed(2); p.push('0% ' + a + '%', '100% ' + a + '%', '100% ' + b + '%', '0% ' + b + '%', '0% ' + a + '%'); }
      o.clipPath = k < 1 ? 'polygon(' + p.join(',') + ')' : '';
    }
    else if (n === 13) o.transform = k < 1 ? 'perspective(1600px) rotateY(' + r * 90 + 'deg)' : '';
    return o;
  }
  var 넘김CSS = 전환.map(function (x, n) {
    if (!n) return '';
    var f = function (k) { var o = 넘김(n, k); return 'opacity:' + o.opacity + ';transform:' + (o.transform || 'none') + ';filter:' + (o.filter || 'none').replace('1.6cqw', '6px') + ';clip-path:' + (o.clipPath || 'none') + (o.transformOrigin ? ';transform-origin:' + o.transformOrigin : ''); };
    var mid = function (k) { var o = 넘김(n, k); return 'opacity:' + o.opacity + ';transform:' + (o.transform || (n === 10 || n === 13 ? 'perspective(1600px) rotateY(0deg)' : 'none')) + ';filter:' + (o.filter || (n === 10 ? 'brightness(1)' : 'blur(0px)')) + ';clip-path:' + (n === 12 ? 넘김(12, 0.999).clipPath : o.clipPath || (n === 6 ? 'circle(75% at 50% 50%)' : 'inset(0 0 0 0)')) + (o.transformOrigin ? ';transform-origin:' + o.transformOrigin : ''); };
    return '@keyframes ae-tr' + n + '{0%{' + f(0) + '}45%{' + mid(0.999) + '}100%{' + mid(0.999) + '}}#ae .tr' + n + '{animation:ae-tr' + n + ' 2s ease-out infinite}';
  }).join('') + '@media (prefers-reduced-motion:reduce){#ae [class^="tr"]{animation:none}}';

  // 장면 그림에 필요한 CSS (무대 .ae-mini 또는 꾸미기 창 #ae)
  var 무대CSS = '.ae-mini{position:relative;overflow:hidden;background:#000;container-type:inline-size;border-radius:8px;width:min(100cqw,calc(100cqh * 16 / 9));aspect-ratio:16/9;text-align:left}.ae-mini.tall{width:min(100cqw,calc(100cqh * 9 / 16));aspect-ratio:9/16}.ae-mini img,#ae img{display:block;max-width:none;margin:0;border:0;border-radius:0}', 글자CSS = '.ae-mini .ae-tx,#ae .ae-tx{position:absolute;width:max-content;max-width:92%;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;line-height:1.25;text-shadow:0 .2cqw .6cqw rgba(0,0,0,.75),0 0 2cqw rgba(0,0,0,.45)}';

  var api = { 글꼴: 글꼴, 스타일: 스타일, 모양: 모양, 움직임: 움직임, 전환: 전환, 종이: 종이, 카드초: 카드초, 기본: 기본, 테두리: 테두리, 장수: 장수, 배치칸: 배치칸, 사진자리: 사진자리, 놓은높이: 놓은높이, 띠크기: 띠크기, 짝들: 짝들, 잔치구성: 잔치구성, 구성: 구성, copy: copy, esc: esc, look: look, 자리값: 자리값, 짝됨: 짝됨, 묶음: 묶음, 길이: 길이, pic: pic, 색필터: 색필터, 채움: 채움, scene: scene, 넘김: 넘김, 넘김CSS: 넘김CSS, 무대CSS: 무대CSS, 글자CSS: 글자CSS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RWAlbumScene = api;
})(this);
