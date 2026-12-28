// 「내 미디어」 AI 자동 편집: AI 가 준 편집안을 검증하고 장면 목록(앨범)으로 채운다. 화면을 모르는 순수 함수.
// 설계: docs/AI편집_설계_v1.md §4-2 · §4-3 · §5. 서버는 저장 전에 검증(), 화면은 채우기()(안에서 검증을 한 번 더 한다).
//
// 편집안 = { v, mood, title, ending, sub, font:{ t, c }, tr, tl:[{ ch } · { p:[번호], l, sec, tt, ct, pos, tilt, tr, fr, mv }], mark:{ dup, check, rot } }
//   글자색은 받지 않는다: 배치·바탕에 맞춘 처음 색을 써야 고객이 배치를 바꿔도 읽힌다(밝은 종이 위에서는 어두운 글자로 바뀐다)
//   번호 = 신청한 순서, 0부터(album-submit 명세 src 의 자리와 같다)
// 옵션(모두 없어도 된다)
//   tall · 최대분 · 분위기(고객이 고른 것, 편집안의 mood 보다 먼저) · 설정({ 추모초, … } 시트 설정 탭)
//   고객글 = 「알려 줄 내용」. 여기와 고객이 쓴 글에 있는 숫자·호칭만 AI 글에 쓸 수 있다
//   사실 = 번호별 1차 분석 [{ kind, faceAt }](검증에만. 서버가 정한 글 자리·배치는 편집안에 남는다)
//   내글 = 번호별 고객이 쓴 글 { 번호: { tt, ct } }, 있는 사진은 묶지 않는다(검증에만. 채우기는 앨범에서 스스로 찾는다)
//   번호 = 신청한 순서의 지금 자료 id(채우기에만. 없어진 자료는 null). 안 주면 list 순서 그대로로 본다
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var A = node ? require('./album-scene') : root.RWAlbumScene, M = node ? require('./album-model') : root.RWAlbumModel, copy = A.copy;

  var 기본설정 = { 추모초: 5, 기본초: 4, 비슷한초: 4, 강조초: 6, 마지막초: 7, 최소초: 3 };   // 최소초 = 길이를 줄일 때의 바닥
  // 초 = 설정 이름, 더 = 거기에 더하는 초
  // 안전 = 지어낸 제목·끝말 대신 쓸 완성 구성의 글(없으면 비운다)
  var B = function (st, 초, 더, tr, t, c, 기울기, 안전) { return { st: st, 초: 초, 더: 더, tr: tr, font: { t: t, c: c }, 기울기: 기울기, 안전: 안전 }; };
  var 여행 = B('여행', '기본초', 0, 1, '고딕', '손글씨', true, null);
  var 분위기 = {
    추모: B('추모', '추모초', 0, 'pano', '명조', '고운바탕', false, '추모식'),
    여행: 여행, 일상: 여행,
    돌: B('돌', '기본초', 0, 5, '주아체', '손글씨', true, null),   // 돌이 아닌 생일도 있어 「첫 번째 생일」을 쓰지 않는다
    결혼: B('결혼', '기본초', 1, 1, '명조', '고운바탕', false, '결혼'),
    칠순: B('잔치', '기본초', 1, 1, '명조', '고운바탕', false, '잔치'),
    운동회: B('운동회', '기본초', 0, 2, '굵은 제목', '고딕', true, '운동회'),
    회사: B('회사', '기본초', 0, 1, '고딕', '고딕', false, '회사')
  };
  var 글자크기 = { 손글씨: 25, 붓글씨: 25, '굵은 제목': 16 };   // 글꼴마다 보이는 크기가 달라 맞춘 값(스타일 표와 같다)
  var 글길이 = { title: 30, ending: 40, sub: 40, ch: 20, tt: 20, ct: 40 }, 손글씨길이 = 20, 긴글 = 20;
  var 배치이름 = [null, 'full', 'pair', 'three', 'four'], 한장배치 = { full: 1, frame: 1, side: 1 };
  var 묶음간격 = 5, 멘트간격 = 4;   // 이 장면 수마다 1번까지
  var 반듯이 = { group: 1, formal: 1, document: 1 };   // 단체·영정·글씨 사진: 묶지도 기울이지도 않는다
  // 앞말(시·외·큰…)까지 한 낱말로 뽑아 고객 글의 낱말과 똑같을 때만 둔다(「시어머니」가 있어도 「어머니」는 지어낸 것)
  var 호칭 = /(?:외|친|시|증|고|큰|작은|새|막내|양)*(?:할아버[지님]|할머[니님]|할배|할매|할미|할범|아버[지님]|어머[니님]|아빠|엄마|조부모|조부|조모|부모|부친|모친|백부|백모|숙부|숙모|삼촌|고모부|고모|이모부|이모|아들|딸(?!기)|손자|손녀|손주|며느리|사위|누나|누님|누이|언니|오빠|동생|사촌|조카)|시누이|시누|시숙|올케|장인|장모|남편|아내|배우자|형제|자매|남매|형님|형수|형부|매형|매부|매제|처형|처제|처남|제수|당숙|사돈/g;

  var 있음 = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var 정수 = function (v, a, b) { return typeof v === 'number' && v % 1 === 0 && v >= a && v <= b; };
  var 것 = function (o) { return o && typeof o === 'object' ? o : {}; }, 줄 = function (a) { return Array.isArray(a) ? a : []; };
  var 영상 = function (it) { return !!(it.video || it.isVideo); };
  var 전환값 = function (v) { return v === 'pano' || 정수(v, 0, A.전환.length - 1); };
  var 낱말 = function (s, re) { return s.match(re) || []; }, 사진수 = function (자료) { return 자료.filter(function (it) { return !영상(it); }).length; };
  var 분위기값 = function (안, o) { var k = o.분위기 || 안.mood; return typeof k === 'string' && 있음(분위기, k) ? k : '일상'; };
  function 초표(기, o) {
    var s = {}, 준 = 것(o.설정); Object.keys(기본설정).forEach(function (k) { s[k] = 정수(준[k], 1, 7) ? 준[k] : 기본설정[k]; });
    s.기본 = Math.min(7, s[기.초] + 기.더);
    return s;
  }

  // ── 글: 너무 길거나 지어낸 숫자·가족 호칭이 있으면 버린다(자르면 문장이 깨진다) ──
  var 펴기 = function (s) { return typeof s === 'string' ? s.normalize('NFKC').replace(/[\x00-\x1f\x7f\s]+/g, ' ').replace(/\p{Surrogate}/gu, '').trim() : ''; };
  function 쓸글(tx, 길이, 고객글) {
    var s = 펴기(tx);
    var 지어냄 = [/\d+/g, 호칭].some(function (re) { var 쓴 = 낱말(고객글, re); return 낱말(s, re).some(function (w) { return 쓴.indexOf(w) < 0; }); });
    return s.length > 길이 || 지어냄 ? '' : s;
  }

  // ── 사진: 모든 번호가 정확히 한 번. 고친 = 빠짐·겹침·모르는 번호의 수(영상은 AI 에 보내지 않으니 빠져도 세지 않는다) ──
  function 사진맞추기(tl, 자료) {
    var 씀 = {}, 고친 = 0, 장 = '', 장면들 = [];
    줄(tl).forEach(function (e) {
      e = 것(e);
      if (typeof e.ch === 'string') { 장 = e.ch; return; }
      var p = 줄(e.p).filter(function (n) { if (정수(n, 0, 자료.length - 1) && !씀[n]) return (씀[n] = true); 고친++; return false; });
      if (!p.length) return;
      장면들.push(Object.assign({}, e, { p: p, 장: 장 })); 장 = '';
    });
    var 어디 = function (n) { return 장면들.findIndex(function (e) { return e.p.indexOf(n) >= 0; }); };
    자료.forEach(function (it, n) {
      if (씀[n]) return;
      var 앞 = -1, 뒤 = -1, k;
      if (it.atOk) 자료.forEach(function (x, i) {   // 날짜 자리: 바로 앞 날짜의 사진 뒤, 없으면 바로 뒤 날짜의 사진 앞
        if (!씀[i] || !x.atOk) return;
        if (x.at <= it.at) { if (앞 < 0 || x.at >= 자료[앞].at) 앞 = i; } else if (뒤 < 0 || x.at < 자료[뒤].at) 뒤 = i;
      });
      if (앞 < 0 && 뒤 < 0) {   // 원래 이웃 옆
        for (k = n - 1; k >= 0 && 앞 < 0; k--) if (씀[k]) 앞 = k;
        for (k = n + 1; k < 자료.length && 앞 < 0 && 뒤 < 0; k++) if (씀[k]) 뒤 = k;
      }
      var 새 = { p: [n], 장: '' }, 자리 = 앞 >= 0 ? 어디(앞) + 1 : 뒤 >= 0 ? 어디(뒤) : 0;
      if (앞 < 0 && 뒤 >= 0) { 새.장 = 장면들[자리].장; 장면들[자리].장 = ''; }
      장면들.splice(자리, 0, 새); 씀[n] = true; if (!영상(it)) 고친++;
    });
    return { 장면들: 장면들, 고친: 고친 };
  }

  // 함께 못 나오는 묶음은 한 장씩 푼다. 글과 장 제목은 첫 사진에 남는다
  function 묶음맞추기(장면들, 홀로) {
    var out = [], 지난 = -묶음간격;
    장면들.forEach(function (e) {
      var n = e.p.length;
      if (n === 1) return out.push(e);
      if (n <= 4 && out.length - 지난 >= 묶음간격 && !e.p.some(홀로)) { 지난 = out.length; return out.push(e); }
      e.p.forEach(function (x, k) { out.push(k ? { p: [x], 장: '' } : { p: [x], 장: e.장, tt: e.tt, ct: e.ct, pos: e.pos }); });
    });
    return out;
  }

  // 글이 놓일 줄(0 위 · 2 아래)에 얼굴이 있는지. 한 장이면 화면에서 사진이 차지하는 높이까지 본다(위아래가 비면 얼굴과 겹치지 않는다)
  function 막힌줄(p, 자료, 사실, tall) {
    var 위 = false, 아래 = false;
    p.forEach(function (n) {
      var it = 자료[n], r = it.w && it.h ? it.w / it.h : 4 / 3, 높이 = p.length > 1 ? 100 : Math.min(100, (tall ? 9 / 16 : 16 / 9) / r * 100), 시작 = 50 - 높이 / 2;
      줄(것(사실[n]).faceAt).forEach(function (f) {
        var k = Math.floor(f / 3);
        if (시작 + k * 높이 / 3 < 20) 위 = true;
        if (시작 + (k + 1) * 높이 / 3 > 80) 아래 = true;
      });
    });
    return { 0: 위, 2: 아래 };
  }
  // 글 자리(pos = 멘트의 자리, 멘트가 없으면 소제목의 자리. 둘 다 있으면 소제목은 반대 줄). 놓을 줄이 없으면 「사진+글」, 여러 장이면 글을 뺀다
  function 글자리(e, 막힘) {
    var 원 = 정수(e.pos, 0, 8) && Math.floor(e.pos / 3) !== 1 ? e.pos : e.ct ? 7 : 1, 행 = Math.floor(원 / 3), 칸 = 원 % 3;
    delete e.pos;
    if (!e.tt && !e.ct) { if (e.l === 'side') e.l = 'full'; return; }
    if (e.l === 'side') return;
    if (막힘[0] && 막힘[2] || e.tt && e.ct && (막힘[0] || 막힘[2])) {
      if (e.p.length === 1) e.l = 'side'; else e.tt = e.ct = '';
      return;
    }
    e.pos = (막힘[행] ? 2 - 행 : 행) * 3 + 칸;
  }

  // 한 사진은 표시마다 한 번만(그래서 개수가 사진 수를 넘지 못한다)
  function 표시맞추기(mark, n) {
    var 처음 = function () { var 씀 = {}; return function (i) { return 정수(i, 0, n - 1) && !씀[i] && (씀[i] = true); }; }, 겹 = {}, 확 = 처음(), 돌 = 처음(); mark = 것(mark);
    return {
      dup: 줄(mark.dup).map(function (g) {
        g = 줄(g).filter(function (i, k, a) { return 정수(i, 0, n - 1) && !겹[i] && a.indexOf(i) === k; });
        if (g.length > 1) g.forEach(function (i) { 겹[i] = true; });
        return g;
      }).filter(function (g) { return g.length > 1; }),
      check: 줄(mark.check).filter(function (x) { return x && 확(x.i); }).map(function (x) { return { i: x.i, why: 펴기(x.why).slice(0, 20) }; }),
      rot: 줄(mark.rot).filter(function (x) { return x && [90, 180, 270].indexOf(x.deg) >= 0 && 돌(x.i); }).map(function (x) { return { i: x.i, deg: x.deg }; })
    };
  }

  // 편집안을 규칙에 맞게 고친다. 자료 = 신청한 순서의 [{ w, h, video·isVideo, at, atOk }]
  // 돌려주는 값 = { 안, 고친, 비율 }. 비율이 0.1 을 넘으면 서버가 다시 묻는다(§5-1). 고친 안을 다시 넣어도 그대로다
  function 검증(안, 자료, o) {
    안 = 것(안); o = o || {};
    var 이름 = 분위기값(안, o), 기 = 분위기[이름], 초 = 초표(기, o), 사실 = 줄(o.사실), 내글 = o.내글 || {}, font = 것(안.font);
    var 고객글 = 펴기(o.고객글) + ' ' + Object.keys(내글).map(function (n) { return 펴기(내글[n].tt) + ' ' + 펴기(내글[n].ct); }).join(' ');
    var 맞춤 = 사진맞추기(안.tl, 자료), 표시 = 표시맞추기(안.mark, 자료.length), 비슷 = {}, tl = [];
    표시.dup.forEach(function (g) { g.forEach(function (n) { 비슷[n] = true; }); });
    var 반듯 = function (n) { return 영상(자료[n]) || !!반듯이[것(사실[n]).kind]; };
    var 전환 = 전환값(안.tr) ? 안.tr : 기.tr, 둘째, 지난멘트 = -멘트간격, 지난기울기 = -2;

    var 장면들 = 묶음맞추기(맞춤.장면들, function (n) { return 반듯(n) || !!내글[n]; });
    장면들.forEach(function (e, k) {
      var n = e.p[0], 수 = e.p.length, 내 = 내글[n] || {}, ct = 쓸글(e.ct, 글길이.ct, 고객글);
      var s = { p: e.p, l: 수 > 1 ? 배치이름[수] : typeof e.l === 'string' && 있음(한장배치, e.l) ? e.l : 'full', tt: 내.tt || 쓸글(e.tt, 글길이.tt, 고객글), ct: 내.ct || '', pos: e.pos };
      if (!s.ct && ct && k - 지난멘트 >= 멘트간격) { s.ct = ct; 지난멘트 = k; }
      글자리(s, 막힌줄(s.p, 자료, 사실, o.tall));
      if (전환값(e.tr) && e.tr !== 전환 && (둘째 === undefined || 둘째 === e.tr)) s.tr = 둘째 = e.tr;
      if (정수(e.fr, 0, A.테두리.length - 1) && !(e.fr === 5 && 수 > 1 && !기.기울기)) s.fr = e.fr;   // 여러 장의 인화사진 테두리는 사진을 기울인다
      if (정수(e.mv, 0, A.움직임.length - 1)) s.mv = e.mv;
      if (typeof e.tilt === 'number' && e.tilt && s.l === 'frame' && 기.기울기 && !반듯(n) && k - 지난기울기 > 1) {
        s.tilt = (e.tilt < 0 ? -1 : 1) * Math.max(2, Math.min(3, Math.abs(e.tilt))); 지난기울기 = k;
      }
      s.sec = 정수(e.sec, 1, 7) ? e.sec : k === 장면들.length - 1 ? 초.마지막초 : 수 > 1 ? Math.min(7, 초.기본 + (수 > 2 ? 2 : 1))
        : 것(사실[n]).kind === 'group' || (s.tt + s.ct).length > 긴글 ? 초.강조초 : 비슷[n] ? 초.비슷한초 : 초.기본;
      ['tt', 'ct'].forEach(function (w) { if (!s[w]) delete s[w]; });
      var 장 = 쓸글(e.장, 글길이.ch, 고객글); if (장) tl.push({ ch: 장 });
      tl.push(s);
    });

    var 카드글 = function (k) { var s = 쓸글(안[k], 글길이[k], 고객글); return s || !펴기(안[k]) || !기.안전 ? s : A.구성[기.안전].글[k] || ''; };
    var 글꼴 = function (k) { return typeof font[k] === 'string' && 있음(A.글꼴, font[k]) ? font[k] : 기.font[k]; };
    return {
      안: { v: 1, mood: 이름, title: 카드글('title'), ending: 카드글('ending'), sub: 카드글('sub'), font: { t: 글꼴('t'), c: 글꼴('c') }, tr: 전환, tl: tl, mark: 표시 },
      고친: 맞춤.고친, 비율: 맞춤.고친 / Math.max(1, 사진수(자료))
    };
  }

  // ── 채우기 전 앨범에서 남길 것(고객이 쓴 글·장 제목·빼 둔 사진의 장면) ──
  // AI 가 넣은 글은 장면의 ai:{ tt, ct } 와 al.ai:{ title, ending, sub } 에 적어 둔다. 지금 글이 그대로면 초안, 고객이 고쳤으면 고객 글이다
  var 초안인가 = function (e, k) { return !!e[k] && !!e.ai && e.ai[k] === e[k]; };   // e = 장면 또는 앨범
  function 남길것(al, 보임) {
    var 글 = {}, 앞에 = {}, 뒤에 = {}, 맨앞 = [], 맨뒤 = [], 뺀 = [], 사이 = [], 앞 = null, 카드 = {};
    var 고객 = function (e, k) { return e[k].trim() && !초안인가(e, k) ? e[k] : ''; };
    var 넣기 = function (o, i, 들) { o[i] = (o[i] || []).concat(들); };
    // 사진과 사진 사이의 장 제목·글만 있는 장면: 첫 장 제목부터는 다음 사진(i) 앞에, 그 앞의 글은 앞 사진 뒤에. 서로의 순서는 그대로
    var 나누기 = function (i) {
      var n = 사이.findIndex(function (e) { return e.k === 'ch'; }), 글들 = 사이.slice(0, n < 0 ? 사이.length : n), 장들 = 사이.slice(글들.length);
      if (앞 == null) 맨앞 = 맨앞.concat(글들); else 넣기(뒤에, 앞, 글들);
      if (i == null) 맨뒤 = 장들; else if (장들.length) 넣기(앞에, i, 장들);
      사이 = [];
    };
    al.tl.forEach(function (e) {
      if (e.k === 'ch') { if (!e.auto && e.tx.trim()) 사이.push(e); return; }
      if (!e.p.length) { if (!M.빈장면(e)) 사이.push(Object.assign({}, e, { own: {}, auto: {}, pos: undefined })); return; }
      var p = e.p.map(function (x) { return x.i; }), 든 = p.filter(function (i) { return 보임[i]; });
      var g = { tt: 고객(e, 'tt'), ct: 고객(e, 'ct'), add: 줄(e.add).filter(function (a) { return a.tx.trim(); }) };
      p.filter(function (i) { return !보임[i]; }).forEach(function (i, k) { 뺀.push(새장면(al, i, !든.length && !k ? g : { tt: '', ct: '' })); });
      if (!든.length) return;
      나누기(든[0]); 앞 = 든[든.length - 1];
      if (g.tt || g.ct || g.add.length) 넣기(글, 든[0], g);
    });
    나누기(null);
    ['title', 'ending', 'sub'].forEach(function (k) {   // 완성 구성이 넣은 제목·끝말도 고객 글이 아니다
      카드[k] = Object.keys(A.구성).some(function (n) { return A.구성[n].글[k] === al[k]; }) ? '' : 고객(al, k);
    });
    return { 글: 글, 앞에: 앞에, 뒤에: 뒤에, 맨앞: 맨앞, 맨뒤: 맨뒤, 뺀: 뺀, 카드: 카드 };
  }
  var 새장면 = function (al, i, 글) { return Object.assign({ k: 'sc', id: M.새이름(al, 's'), tt: 글.tt, ct: 글.ct, p: [{ i: i, s: 0 }], own: {}, auto: {} }, 글.add && 글.add.length ? { add: 글.add } : null); };

  // 편집안의 번호를 지금 자료의 자리로. 없어진 자료는 건너뛰고 새 자료는 맨 뒤 장면으로
  function 번호맞추기(안, list, 번호) {
    if (!번호) return 안;
    var 자리 = {}, 새번호 = {}; 안 = Object.assign({}, 것(안));
    list.forEach(function (it, n) { 자리[it.id] = n; });
    번호.forEach(function (id, n) { if (id != null && 있음(자리, id)) { 새번호[n] = 자리[id]; delete 자리[id]; } });
    var 없음 = function (n) { return 정수(n, 0, 번호.length - 1) && !있음(새번호, n); }, 바꿈 = function (n) { return 있음(새번호, n) ? 새번호[n] : -1; };
    안.tl = 줄(안.tl).map(function (e) { e = 것(e); return Array.isArray(e.p) ? Object.assign({}, e, { p: e.p.filter(function (n) { return !없음(n); }).map(바꿈) }) : e; })
      .concat(Object.keys(자리).map(function (id) { return 자리[id]; }).sort(function (a, b) { return a - b; }).map(function (n) { return { p: [n] }; }));
    var mark = 것(안.mark), 옮김 = function (x) { return Object.assign({}, x, { i: 바꿈(것(x).i) }); };
    안.mark = { dup: 줄(mark.dup).map(function (g) { return 줄(g).map(바꿈); }), check: 줄(mark.check).map(옮김), rot: 줄(mark.rot).map(옮김) };
    return 안;
  }

  // 액자를 조금 줄여 기울인다. 네 모서리가 화면 밖이면 똑바로 둔다
  function 기울이기(al, list, sc, 도, tall) {
    var 줄임 = 0.86, W = tall ? 9 : 16, H = tall ? 16 : 9, g = M.사진자리(al, list, sc, sc.p[0].i, tall), a = Math.abs(도) * Math.PI / 180, w = g.w * 줄임 / 100 * W, h = g.h * 줄임 / 100 * H;
    if (w * Math.cos(a) + h * Math.sin(a) > W || h * Math.cos(a) + w * Math.sin(a) > H) return;
    var x = M.사진풀기(al, list, sc, sc.p[0].i, tall);
    x.w *= 줄임; x.h *= 줄임; x.r = 도;
  }

  // 드라이브 영상은 화면에서 그림이지만 길이는 영상으로 센다(album-submit 길이용 과 같다)
  var 길이용 = function (list) { return list.map(function (it) { return it.isVideo && !it.video ? Object.assign({}, it, { video: true, dur: it.dsec || 0 }) : it; }); };
  // 아무리 줄여도 드는 초(차감 전에 한도와 비교한다): 한 장씩 모두 넣고 끝까지 줄인 길이. 고객의 장 제목·글 장면·겹쳐 쓴 장면도 든다
  function 최소길이(al, list, o) {
    return 채우기(al, list, { title: '제목', ending: '끝', tl: list.map(function (it, n) { return { p: [n] }; }) }, Object.assign({}, o, { 번호: null, 최대분: 0.001 })).총초;
  }
  // 한도를 넘으면 기본초와 장면별 초를 1초씩 함께 최소초까지 줄이고, 그래도 넘으면 AI 장 제목을 뺀다
  function 길이맞추기(al, list, sec, 바닥, 한도) {
    var 자료 = 길이용(list), 총 = function () { return M.시간표(al, 자료, sec).total; }, 줄임 = function (v) { return v > 바닥 ? v - 1 : v; };
    for (var k = 0; k < 7 && 총() > 한도; k++) {
      sec = 줄임(sec);
      al.tl.forEach(function (e) { if (e.k === 'sc' && e.auto.sec) e.auto.sec = 줄임(e.auto.sec); });
    }
    if (총() > 한도) al.tl = al.tl.filter(function (e) { return !(e.k === 'ch' && e.auto); });
    return { sec: sec, 총초: 총() };
  }

  // 편집안으로 새 앨범을 만든다(받은 al 은 그대로라 되돌리기에 쓸 수 있다). list = 고른 자료(지금 순서)
  // 돌려주는 값 = { al, sec: 사진 한 장 초, 총초, 넘침: 줄여도 한도를 넘는지, 고친, 비율, mark: 자료 id 로 바꾼 표시 }
  function 채우기(al, list, 안, o) {
    o = o || {}; al = copy(al);
    var 보임 = {}, 쓴글 = [o.고객글]; list.forEach(function (it) { 보임[it.id] = true; });
    var 남 = 남길것(al, 보임), 내글 = {}, 읽기 = function (e) { 쓴글.push(e.tx, e.tt, e.ct); 줄(e.add).forEach(읽기); };
    list.forEach(function (it, n) { if (남.글[it.id]) 내글[n] = 남.글[it.id][0]; else if (남.앞에[it.id]) 내글[n] = {}; });   // 앞에 장 제목이 있는 사진도 혼자 나온다
    [남.글, 남.앞에, 남.뒤에].forEach(function (o) { Object.keys(o).forEach(function (i) { o[i].forEach(읽기); }); });
    남.맨앞.concat(남.맨뒤, 남.뺀).forEach(읽기); Object.keys(남.카드).forEach(function (k) { 쓴글.push(남.카드[k]); });
    var r = 검증(번호맞추기(안, list, o.번호), list, Object.assign({}, o, { 사실: null, 내글: 내글, 고객글: 쓴글.map(펴기).join(' ') })), 새 = r.안;
    var 기 = 분위기[새.mood], 초 = 초표(기, o), 글자 = {}, 장있음 = 남.맨뒤.length || Object.keys(남.앞에).length;

    ['t', 'c'].forEach(function (k) { 글자[k] = { font: 새.font[k], size: 글자크기[새.font[k]] || 0 }; });
    al.prev = null;   // 남겨 두면 「구성 전으로」가 AI 편집까지 지운다
    al.all = { st: 기.st, l: 'full', film: 0, band: al.all.band, tr: 새.tr, t: 글자.t, c: 글자.c };   // l = 풀린 사진·나중에 넣은 사진도 자르지 않게
    al.ai = {};
    ['title', 'ending', 'sub'].forEach(function (k) { al[k] = 남.카드[k] || 새[k]; if (!남.카드[k] && 새[k]) al.ai[k] = 새[k]; });
    ['start', 'end'].forEach(function (k) { var c = al.card && al.card[k]; if (c) { c.own = {}; c.auto = {}; c.p = []; delete c.pos; } });
    if (A.구성[기.st]) M.카드장면(al, 'end').auto.st = '추모';   // 완성 구성의 끝 화면은 사진을 자르므로 흐린 바탕 한 장으로

    var 글모양 = function (sc, e) {
      var 자리 = {};
      if (e.pos != null) { 자리[e.ct ? 'c' : 't'] = e.pos; if (e.tt && e.ct) 자리.t = 7 - 3 * Math.floor(e.pos / 3); }
      [['t', 'tt'], ['c', 'ct']].forEach(function (w) {
        var k = w[0], v = {};
        if (!sc[w[1]]) return;
        if (자리[k] != null && 자리[k] !== A.스타일[기.st][k].pos) v.pos = 자리[k];
        if (/글씨$/.test(글자[k].font) && sc[w[1]].length > 손글씨길이) { v.font = /글씨$/.test(글자.t.font) ? '고딕' : 글자.t.font; v.size = 글자크기[v.font] || 0; }
        if (Object.keys(v).length) sc.auto[k] = v;
      });
    };
    var tl = 남.맨앞;
    새.tl.forEach(function (e) {
      if (e.ch) { if (!장있음) tl.push({ k: 'ch', id: M.새이름(al, 'c'), tx: e.ch, auto: 1 }); return; }   // 고객이 쓴 장 제목이 있으면 그것만
      var ids = e.p.map(function (n) { return list[n].id; }), 글 = 남.글[ids[0]] || [], 내 = 글[0] || {};
      var sc = 새장면(al, ids[0], { tt: e.tt || '', ct: e.ct || '', add: 내.add });
      ids.slice(1).forEach(function (i, k) { sc.p.push({ i: i, s: k + 1, 원: { id: M.새이름(al, 's'), own: {}, auto: {} } }); });
      ['tt', 'ct'].forEach(function (k) { if (sc[k] && !내[k]) (sc.ai = sc.ai || {})[k] = sc[k]; });
      if (e.l !== al.all.l) sc.auto.l = e.l;
      if (e.sec !== 초.기본) sc.auto.sec = e.sec;
      ['tr', 'fr', 'mv'].forEach(function (k) { if (e[k] !== undefined) sc.auto[k] = e[k]; });
      글모양(sc, e);
      tl = tl.concat(남.앞에[ids[0]] || [], sc);
      if (e.tilt) 기울이기(al, list, sc, e.tilt, o.tall);
      글.slice(1).forEach(function (g) { var 더 = 새장면(al, ids[0], g); 글모양(더, g); tl.push(더); });   // 고객이 같은 사진을 두 번 쓰며 적은 글도 남긴다
      ids.forEach(function (i) { tl = tl.concat(남.뒤에[i] || []); });
    });
    al.tl = tl.concat(남.맨뒤, 남.뺀);

    var 한도 = Math.min((o.최대분 || 60) * 60, o.tall ? 600 : Infinity), 길 = 길이맞추기(al, list, 초.기본, 초.최소초, 한도);
    var 아이디 = function (x) { return Object.assign({}, x, { i: list[x.i].id }); };
    return {
      al: al, sec: 길.sec, 총초: 길.총초, 넘침: 길.총초 > 한도, 고친: r.고친, 비율: r.비율,
      mark: { dup: 새.mark.dup.map(function (g) { return g.map(function (n) { return list[n].id; }); }), check: 새.mark.check.map(아이디), rot: 새.mark.rot.map(아이디) }
    };
  }

  var api = { 분위기: 분위기, 기본설정: 기본설정, 검증: 검증, 채우기: 채우기, 최소길이: 최소길이, 초안인가: 초안인가 };
  if (node) module.exports = api; else root.RWAlbumAI = api;
})(this);
