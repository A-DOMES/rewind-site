// 「내 미디어」 장면 목록(앨범) 계산 — 화면을 모르는 순수 함수. 사이트(album.js · album-editor.js)와 렌더 서버가 함께 쓴다.
// 원본은 본부 album-model.js, 사이트 assets/shared/album-model.js 는 사본(본부 test/site_sync_test.js). 설계: 본부 docs/내미디어_편집화면_설계_v1.md §3
//
// 앨범 = { v:2, title, ending, sub, all:{ st, film, band, … }, tl:[ 장면 · 장 제목 ], url:{ 자료 id: 주소 }, seq, prev }
//   all = 「모두 적용」한 영상 전체 값(배치 l 은 AI 편집만 넣는다) · tr = 전환 번호 또는 'pano'(파노라마)
//   장 제목 = { k:'ch', id, tx, auto: 1 이면 완성 구성이 넣은 것 }
//   장면   = { k:'sc', id, tt, ct, p:[{ i: 자료 id, s: 칸 번호, 원? } 또는 { i, s?, x, y, w, r, b, h?, 원? }(손으로 놓은 자리: 가운데 x·y, 폭 w, %, 각도 r, 처음 폭 b. s = 옮기기 전의 칸, 없으면 배치 밖에 놓은 사진)],
//              pos:{ t·c: { x, y, r, w? } }(소제목·멘트를 손으로 옮겼을 때만), own:{ 직접 고른 값 }, auto:{ 구성이 넣은 값 } }
//   원 = 함께 나오는 사진이 원래 있던 장면(id·own·auto). 배치를 되돌리면 그 장면으로 돌아간다.
// list = 지금 고른 자료(순서 = 사진 번호). tl 에 있어도 list 에 없는 사진(빼 둔 것·불러오는 중)은 시간표에서만 빠지고 장면은 남는다.
(function (root) {
  'use strict';
  var A = typeof module !== 'undefined' && module.exports ? require('./album-scene') : root.RWAlbumScene, copy = A.copy;

  var 새앨범 = function () { return { v: 2, title: '', ending: '', sub: '', all: { st: A.기본, film: 0, band: {} }, tl: [], url: {}, seq: 0, prev: null }; };
  var 새이름 = function (al, 앞) { return 앞 + (++al.seq); };
  var 표 = function (list) { var m = {}; list.forEach(function (it, n) { m[it.id] = { it: it, n: n }; }); return m; };
  var 장면인가 = function (e) { return e.k === 'sc'; };
  // 추가한 글(「글자 넣기」): sc.add = [{ id, tx, x, y, r, w?, font, color, bg, ol, u, size, ls }]
  var 덧 = function (e) { return (e.add || []).some(function (a) { return a.tx.trim(); }); };
  var 글찾기 = function (sc, k) { return (sc.add || []).filter(function (a) { return a.id === k; })[0]; };
  function 글넣기(al, id, font) {
    var sc = al.tl.filter(function (e) { return e.id === id; })[0] || 카드장면(al, id), add = sc.add || (sc.add = []), y = sc.카드 ? 72 : 50;   // 시작·끝 화면은 제목이 가운데라 아래에
    while (y < 90 && add.some(function (a) { return a.x === 50 && a.y === y; })) y += 10;
    var a = { id: 새이름(al, 'a'), tx: '새 글', x: 50, y: y, r: 0, font: font, color: '#ffffff', bg: '', ol: '', u: 0, size: 0, ls: 0 };
    add.push(a); return a.id;
  }
  // 지금 장면 목록과 「구성 전」 목록에 똑같이 할 일
  var 두목록 = function (al, f) { f(al); if (al.prev) f(al.prev); };

  // ── 값 정하는 순서: 직접 고른 값(own) → 구성이 넣은 값(auto) → 장면에 따로 고른 스타일 → 영상 전체(all) → 영상 스타일 ──
  function 값(al, sc) {
    var own = sc.own || {}, auto = sc.auto || {}, all = al.all, st = own.st, ed = st ? { st: st } : {};
    var 고름 = function (k, 전체) { var v = own[k] !== undefined ? own[k] : auto[k] !== undefined ? auto[k] : 전체 ? all[k] : undefined; if (v !== undefined) ed[k] = v; };
    고름('l', !st); 고름('tr', !st);
    ['t', 'c'].forEach(function (k) { ed[k] = Object.assign({}, st ? null : all[k], auto[k], own[k]); });
    ['fr', 'mv', 'sec', 'sw', 'ul', 'uw', 'ulen'].forEach(function (k) { 고름(k, true); });
    return A.look(all.st, ed);
  }

  // ── 시작·끝 화면 = 장면처럼 고치는 칸(al.card.start·end). 글(tt)은 al.title·al.ending 그대로, p = 고른 바탕 사진(없으면 첫·마지막 사진)
  function 카드장면(al, k) {
    var c = al.card || (al.card = {}), e = c[k] || (c[k] = { k: 'sc', id: k, p: [], own: {}, auto: {} }), 글 = k === 'end' ? 'ending' : 'title';
    Object.defineProperties(e, {   // 저장(JSON)에는 남지 않는다
      tt: { configurable: true, get: function () { return al[글]; }, set: function (v) { al[글] = v; } },
      ct: { configurable: true, get: function () { return ''; }, set: function () { } },
      카드: { configurable: true, value: k }
    });
    return e;
  }
  var 카드있나 = function (al, k) { return !!al[k === 'end' ? 'ending' : 'title'].trim() || !!(al.card && al.card[k] && 덧(al.card[k])); };
  // 카드의 모양 = 영상 전체 스타일 + 이 카드에서 직접 고른 것(스타일·글)
  function 카드모양(al, k) {
    var e = 카드장면(al, k), own = e.own, st = own.st || (e.auto || {}).st, ed = {};   // auto.st = AI 편집이 고른 끝 화면
    if (st) ed.st = st;
    if (own.t) ed.t = own.t;
    var v = A.look(al.all.st, ed), 구 = A.구성 && A.구성[v.st];
    if (구) v.t = Object.assign({}, v.t, { size: 0, font: 구.카드.글꼴, color: k === 'end' ? 구.카드.밝 : 구.카드.제 }, own.t || {});   // 완성 구성 카드의 처음 값(그림과 속성 칸이 같게)
    return v;
  }
  var 카드자동비움 = function (al) { ['start', 'end'].forEach(function (k) { if (al.card && al.card[k]) al.card[k].auto = {}; }); };
  function 카드그릴것(al, list, k, 화면) {
    var e = 카드장면(al, k), m = 표(list), 고른 = e.p[0] && m[e.p[0].i];
    return { it: 고른 ? 고른.it : list[k === 'end' ? list.length - 1 : 0], v: 카드모양(al, k), tt: e.tt, ct: '', add: e.add, pos: e.pos, style: al.all.st, color: 화면.color, tall: 화면.tall, card: k === 'end' ? 'end' : 'cover', sub: al.sub, all: list, 고친: e.own.t };
  }

  // ── 시간표: [{ kind:'start'|'chapter'|'item'|'end', id, from, len, … }] ──
  // item = { sc, its: 이 장면의 자료들, it: 첫 자료, i: 첫 자료의 자리, 영상: 이 장면의 영상(하나까지) } · chapter = { it: 뒤 장면의 첫 자료, sc: 뒤 장면, no }
  // 빈도 = 사진·글이 모두 없는 빈 장면도 길이 0 인 줄(빈: 1)로 넣는다(꾸미기 창의 타임라인·편집화면만)
  function 시간표(al, list, sec, 빈도) {
    var m = 표(list), rows = [], t = 0, 장 = 0, 기다림 = [], 앞 = null;
    var 넣기 = function (r) { r.from = t; t += r.len; rows.push(r); return r; };
    if (카드있나(al, 'start')) 넣기({ kind: 'start', id: 'start', len: A.카드초 });
    al.tl.forEach(function (e) {
      if (e.k === 'ch') { if (e.tx.trim()) 기다림.push(넣기({ kind: 'chapter', id: e.id, ch: e, len: A.카드초, no: ++장 })); return; }
      var its = e.p.filter(function (x) { return m[x.i]; }).map(function (x) { return m[x.i].it; });
      if (빈도 && 빈장면(e)) return 넣기({ kind: 'item', id: e.id, sc: e, its: [], i: -1, len: 0, 빈: 1 });
      if (!its.length && (e.p.length || !(e.tt.trim() || e.ct.trim() || 덧(e)))) return;   // 빈 장면·빼 둔 사진만 있는 장면
      var 영상 = its.filter(function (it) { return it.video; })[0];
      앞 = 넣기({ kind: 'item', id: e.id, sc: e, its: its, it: its[0], i: its[0] ? m[its[0].id].n : -1, 영상: 영상, len: A.길이(영상 || its[0] || {}, sec, { sec: 값(al, e).sec }) });
      기다림.forEach(function (c) { c.it = 앞.it; c.sc = e; }); 기다림 = [];
    });
    기다림.forEach(function (c) { if (앞) { c.it = 앞.it; c.sc = 앞.sc; } });
    if (카드있나(al, 'end')) 넣기({ kind: 'end', id: 'end', len: A.카드초 });
    return { rows: rows, total: t };
  }

  // 장면 하나를 그릴 때 scene() 에 넘기는 값. 화면 = { color, tall }
  function 그릴것(al, T, r, 화면) {
    var 줄 = T.rows.filter(function (x) { return x.kind === 'item' && !x.빈; }), k = r.빈 ? 줄.length + 9 : 줄.findIndex(function (x) { return x.id === r.id; });   // 빈 장면은 앞뒤가 없다
    var 자료 = function (x, i) { return x.its.filter(function (it) { return it.id === i; })[0]; };
    var 장면 = function (x) {
      var 칸 = [], 놓음 = [];
      x.sc.p.forEach(function (y) { var it = 자료(x, y.i); if (!it) return; if (자유(y)) 놓음.push(Object.assign({}, y, { it: it })); else 칸[y.s] = it; });
      return { no: x.i + 1, it: x.it, mate: x.its.slice(1), 칸: 칸, 놓음: 놓음, v: 값(al, x.sc), tt: x.sc.tt, ct: x.sc.ct, add: x.sc.add, pos: x.sc.pos, style: al.all.st, color: 화면.color, tall: 화면.tall, film: al.all.film, band: al.all.band };
    };
    var 앞들 = 줄.slice(Math.max(0, k - 3), k).reverse().map(장면), 뒤들 = 줄.slice(k + 1, k + 4).map(장면);
    return Object.assign(장면(r), { prev: 앞들[0], next: 뒤들[0], befores: 앞들, afters: 뒤들 });
  }

  // ── 사진 한 장씩 펼치기 ↔ 다시 묶기 ──
  // 펼친 줄 = { id, i, own, auto, tt, ct, 칸: 그 장면에서의 자리, 묶음: 지금 함께 있는 장면 } 또는 { 그대로: 장 제목·빈 장면 }
  function 펼치기(al, 일부) {   // 일부 = 이 장면들만(없으면 모두)
    var 줄 = [];
    (일부 || al.tl).forEach(function (e) {
      if (!장면인가(e) || !e.p.length) return 줄.push({ 그대로: e });
      e.p.forEach(function (x, k) {
        var 원 = k ? x.원 || { id: 새이름(al, 's'), own: {}, auto: {} } : e;
        줄.push({ id: 원.id, i: x.i, 칸: x, own: 원.own, auto: 원.auto, tt: k ? '' : e.tt, ct: k ? '' : e.ct, pos: k ? null : e.pos, add: k ? null : e.add, ai: k ? null : e.ai, 묶음: e.id });
      });
    });
    return 줄;
  }
  // 펼친 줄을 다시 장면으로 묶는다. 묶음이 같은 사진만 한 장면이 되고, 제 칸 번호를 지킨다(번호가 없거나 새 배치에 없는 칸이면 빈 칸을 앞부터).
  // 배치의 칸보다 많은 사진은 바로 뒤에 1장 장면으로 나간다. 손으로 옮긴 사진(x)은 칸을 쓰지 않는다
  function 묶기(al, 줄) {
    var 씀 = {};
    al.tl = [];
    줄.forEach(function (e, n) {
      if (씀[n]) return;
      if (e.그대로) return al.tl.push(e.그대로);
      var sc = { k: 'sc', id: e.id, tt: e.tt, ct: e.ct, p: [], own: e.own, auto: e.auto }, 수 = A.장수[값(al, sc).l] || 1, 들 = [], 찬 = {}, 칸수 = 0;
      if (e.pos) sc.pos = e.pos;
      if (e.ai) sc.ai = e.ai;   // AI 가 넣은 글(초안 표시)
      for (var k = n; k < 줄.length; k++) {
        var b = 줄[k];
        if (b.그대로) break;
        if (k > n && (씀[k] || !b.묶음 || b.묶음 !== e.묶음)) continue;
        if (!자유(b.칸) && 칸수 >= 수) { b.묶음 = null; [b.own, b.auto].forEach(function (o) { if (A.장수[o.l]) delete o.l; }); continue; }
        if (!자유(b.칸)) 칸수++;
        들.push([b, Object.assign({}, b.칸, { i: b.i })]); 씀[k] = 1;
      }
      var add = [].concat.apply([], 들.map(function (d) { return d[0].add || []; })); if (add.length) sc.add = add;
      들.forEach(function (d) { var x = d[1]; if (자유(x)) return; if (x.s < 수 && !찬[x.s]) 찬[x.s] = 1; else delete x.s; });
      들.forEach(function (d, k) {
        var x = d[1];
        if (!자유(x) && x.s == null) { x.s = 0; while (찬[x.s]) x.s++; 찬[x.s] = 1; }
        if (자유(x) && x.s != null) { if (x.s < 수 && !찬[x.s]) 찬[x.s] = 1; else delete x.s; }   // 옮긴 사진도 제 칸을 지킨다
        delete x.원; if (k) x.원 = { id: d[0].id, own: d[0].own, auto: d[0].auto };
        sc.p.push(x);
      });
      칸순(sc);
      al.tl.push(sc);
    });
  }
  var 자유 = function (x) { return !!x && x.x != null; };   // 배치 칸이 아니라 손으로 놓은 자리에 있는 사진
  var 칸순 = function (sc) { sc.p.sort(function (a, b) { return (a.s == null ? 9 : a.s) - (b.s == null ? 9 : b.s); }); };   // 칸 순서대로, 배치 밖에 놓은 사진은 뒤(위에 그린다)
  var 글옮김 = function (e, who) { return !!(e.pos && e.pos[who] && e[who === 't' ? 'tt' : 'ct'].trim()); };
  var 옮긴장면 = function (e) { return 장면인가(e) && (e.p.some(자유) || 글옮김(e, 't') || 글옮김(e, 'c')); };   // 손으로 옮긴 사진·글이 있는 장면
  // 이 장면의 배치에서 비어 있는 칸 번호들
  function 빈칸(al, list, sc) {
    var m = 표(list), n = A.장수[값(al, sc).l] || 1, 든 = sc.p.filter(function (x) { return m[x.i] && x.s != null; }), out = [];
    if (n === 1) return 든.length ? [] : [0];
    for (var s = 0; s < n; s++) if (!든.some(function (x) { return x.s === s; })) out.push(s);
    return out;
  }
  var 빈장면 = function (e) { return 장면인가(e) && !e.p.length && !e.tt.trim() && !e.ct.trim() && !덧(e); };
  var 글만장면 = function (e) { return 장면인가(e) && !e.p.length && !빈장면(e); };
  function 정리(al) { 두목록(al, function (T) { T.tl.forEach(function (e) { if (e.add) e.add = e.add.filter(function (a) { return a.tx.trim(); }); }); T.tl = T.tl.filter(function (e) { return !빈장면(e); }); }); ['start', 'end'].forEach(function (k) { var e = al.card && al.card[k]; if (e && e.add) e.add = e.add.filter(function (a) { return a.tx.trim(); }); }); }   // 빈 장면을 지운다
  // 장면의 값을 고친다: id 가 있으면 그 장면, 없으면 모두(함께 나오는 사진의 원래 장면까지). 배치의 칸이 줄면 남는 사진은 뒤로 나간다
  function 고치기(al, list, id, f) {
    var 줄 = 펼치기(al), n = 0;
    줄.forEach(function (e) { if (!e.그대로 && (!id || e.id === id)) f(e, n++); });
    묶기(al, 줄);
  }
  // 손으로 옮긴 사진과 글을 배치 자리로
  function 제자리(sc) {
    sc.p = sc.p.map(function (x) { return !자유(x) ? x : x.s == null ? { i: x.i, 원: x.원 } : { i: x.i, s: x.s, 원: x.원 }; });
    delete sc.pos; 칸순(sc);
  }
  function 글제자리(sc, who) { if (!sc.pos) return; delete sc.pos[who]; if (!있나(sc.pos)) delete sc.pos; }
  // 이 장면의 배치를 바꾼다. 손으로 옮긴 사진은 배치 자리로 돌아가고, 남는 사진은 바로 뒤 장면으로 나간다(다음 사진을 가져오지 않는다)
  function 배치바꾸기(al, id, l) {
    var sc = al.tl.filter(function (e) { return e.id === id; })[0];
    제자리(sc);
    sc.own.l = l;
    묶기(al, 펼치기(al));
  }
  // ── 자료(사진·영상)와 장면 목록 맞추기 ──
  var 장면찾기 = function (al, i) { return al.tl.filter(function (e) { return 장면인가(e) && e.p.some(function (x) { return x.i === i; }); })[0]; };
  function 자료빼기(al, i) {   // 자료를 아주 지웠을 때. 그 사진 때문에 비게 된 장면은 함께 지운다
    두목록(al, function (T) {
      T.tl = T.tl.filter(function (e) {
        if (!장면인가(e) || !e.p.some(function (x) { return x.i === i; })) return true;
        e.p = e.p.filter(function (x) { return x.i !== i; });
        return e.p.length > 0;
      });
    });
    ['start', 'end'].forEach(function (k) { var e = al.card && al.card[k]; if (e) e.p = e.p.filter(function (x) { return x.i !== i; }); });
    delete al.url[i];
  }
  // 처음 보는 자료는 맨 뒤에 장면으로 붙인다. 드라이브를 다시 불러와 id 가 바뀐 자료는 주소로 찾아 잇는다.
  // 주소들 = 불러오기에 성공한 폴더의 주소 목록(이때만, 목록에 없는 자료의 장면을 지운다)
  function 자료잇기(al, items, 주소들) {
    var 있음 = 표(items), 새것 = [];
    var 옛것 = Object.keys(al.url).filter(function (k) { return !있음[k]; });
    items.forEach(function (it) {
      if (al.url[it.id] != null) return;
      var 옛 = 옛것.filter(function (k) { return al.url[k] === it.url; })[0];
      if (옛 != null) {
        두목록(al, function (T) { T.tl.forEach(function (e) { if (장면인가(e)) e.p.forEach(function (x) { if (x.i === +옛) x.i = it.id; }); }); });
        ['start', 'end'].forEach(function (k) { var e = al.card && al.card[k]; if (e) e.p.forEach(function (x) { if (x.i === +옛) x.i = it.id; }); });
        delete al.url[옛];
      } else 새것.push(it);
      al.url[it.id] = it.url;
    });
    if (주소들) 옛것.forEach(function (k) { if (al.url[k] != null && 주소들.indexOf(al.url[k]) < 0) 자료빼기(al, +k); });
    var 남은 = items.filter(function (it) { return !it.off; });
    // 보일 장면이 하나도 없으면(남긴 장면의 사진을 모두 뺀 때) 다시 만든다. 글만 있는 장면이 있으면 두고, 지운 사진을 되살리지 않는다
    if (!새것.length && !남은.some(function (it) { return 장면찾기(al, it.id); }) && !al.tl.some(글만장면)) 새것 = 남은;
    if (!새것.length) return;
    새것.forEach(function (it) { al.tl.push(새장면(al, it.id)); });
  }
  var 새장면 = function (al, i) { return { k: 'sc', id: 새이름(al, 's'), tt: '', ct: '', p: i == null ? [] : [{ i: i, s: 0 }], own: {}, auto: {} }; };
  var 한장 = function (e) { return 장면인가(e) && e.p.length === 1; };
  // 자료 순서를 옮긴 뒤: 그 사진의 1장 장면만 따라 옮긴다(여러 장 장면·장 제목은 제자리)
  function 순서옮김(al, items, id) {
    두목록(al, function (T) {
      var sc = 장면찾기(T, id), n = items.findIndex(function (it) { return it.id === id; }), k, 곁;
      if (!sc || !한장(sc)) return;
      T.tl.splice(T.tl.indexOf(sc), 1);
      for (k = n - 1; k >= 0 && !곁; k--) 곁 = 장면찾기(T, items[k].id);
      if (곁) return T.tl.splice(T.tl.indexOf(곁) + 1, 0, sc);
      for (k = n + 1; k < items.length && !곁; k++) 곁 = 장면찾기(T, items[k].id);
      T.tl.splice(곁 ? T.tl.indexOf(곁) : T.tl.length, 0, sc);
    });
  }
  // 자료를 한꺼번에 다시 늘어놓은 뒤(촬영 날짜순): 1장 장면끼리만 그 순서로
  function 순서대로(al, items) {
    var m = 표(items), 자리 = function (e) { return m[e.p[0].i] ? m[e.p[0].i].n : items.length; };
    두목록(al, function (T) {
      var 줄 = T.tl.filter(한장).sort(function (a, b) { return 자리(a) - 자리(b); }), n = 0;
      T.tl = T.tl.map(function (e) { return 한장(e) ? 줄[n++] : e; });
    });
  }
  // 장면 목록에 나오는 순서로 자료를 늘어놓는다(드라이브를 다시 불러와 자료 순서가 처음으로 돌아갔을 때)
  function 장면순서(al, items) {
    var 순 = {}, n = 0;
    al.tl.forEach(function (e) { if (장면인가(e)) e.p.forEach(function (x) { if (순[x.i] == null) 순[x.i] = n++; }); });
    return items.map(function (it, k) { return [순[it.id] == null ? n + k : 순[it.id], it]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
  }

  // ── 장 제목: 장면 바로 앞의 것을 읽고 고친다(사이에 빼 둔 사진만 있으면 건너뛴다) ──
  function 앞장(al, list, id) {
    var m = 표(list), n = al.tl.findIndex(function (e) { return e.id === id; });
    while (--n >= 0) { var e = al.tl[n]; if (e.k === 'ch') return e; if (!e.p.length || e.p.some(function (x) { return m[x.i]; })) return null; }
    return null;
  }
  function 장제목(al, list, id, tx) {
    var e = 앞장(al, list, id);
    if (e && tx.trim()) { e.tx = tx; delete e.auto; }
    else if (e) al.tl.splice(al.tl.indexOf(e), 1);
    else if (tx.trim()) al.tl.splice(al.tl.findIndex(function (x) { return x.id === id; }), 0, { k: 'ch', id: 새이름(al, 'c'), tx: tx });
  }

  // ── 타임라인 조작: 지우기 · 옮기기 · 넣기 · 장 제목. 뒤 = 이 항목 앞에 놓는다(null = 맨 뒤) ──
  var 끼우기 = function (al, e, 뒤) { var n = al.tl.findIndex(function (x) { return x.id === 뒤; }); al.tl.splice(n < 0 ? al.tl.length : n, 0, e); };
  // 장면만 지운다(사진은 자료에 남는다). 보이는 마지막 장면 하나는 못 지운다
  function 장면삭제(al, list, id) {
    var 줄 = 시간표(al, list, 1).rows.filter(function (r) { return r.kind === 'item'; }), sc = al.tl.filter(function (e) { return e.id === id; })[0];
    if (!sc || (줄.length === 1 && 줄[0].id === id)) return false;
    al.tl.splice(al.tl.indexOf(sc), 1);
    // 「구성 전으로」에서도 되살아나지 않게
    var 뺀 = sc.p.map(function (x) { return x.i; }).filter(function (i) { return !장면찾기(al, i); });
    if (al.prev) al.prev.tl = al.prev.tl.filter(function (e) {
      if (!장면인가(e) || !e.p.some(function (x) { return 뺀.indexOf(x.i) >= 0; })) return true;
      e.p = e.p.filter(function (x) { return 뺀.indexOf(x.i) < 0; });
      return e.p.length > 0;
    });
    return true;
  }
  function 옮기기(al, id, 뒤) {
    var n = al.tl.findIndex(function (e) { return e.id === id; }), e = al.tl[n];
    if (!e || id === 뒤) return false;
    al.tl.splice(n, 1); 끼우기(al, e, 뒤);
    if (al.tl.indexOf(e) === n) return false;
    if (e.k === 'ch') delete e.auto;
    return true;
  }
  // 자료의 사진을 타임라인에 놓는다. 글·꾸밈 없는 1장 장면에 있던 사진은 그 장면이 옮겨지고, 아니면 1장 장면이 새로 생긴다(겹 = 그 사진이 이미 있는 장면)
  function 사진넣기(al, i, 뒤) {
    var 든 = al.tl.filter(function (e) { return 장면인가(e) && e.p.some(function (x) { return x.i === i; }); }), 첫 = 든[0];
    if (든.length === 1 && 한장(첫) && !첫.tt.trim() && !첫.ct.trim() && !꾸민장면(첫)) { 옮기기(al, 첫.id, 뒤); return { id: 첫.id }; }
    var sc = 새장면(al, i);
    끼우기(al, sc, 뒤);
    return { id: sc.id, 겹: 첫 && 첫.id };
  }
  // 자료의 사진을 장면(id)에 넣는다. 칸 = 놓은 빈 칸 번호(없으면 앞 칸부터), 곳 = 놓은 자리 { x, y, 비 }(%, 화면 가로세로 비율)
  // 빈 칸이 없으면 배치가 바뀐다: 1장 → 두 장 → 세 장 → 네 장. 다섯째부터, 또는 손으로 옮긴 사진이 있으면 놓은 자리에
  // 그 사진의 원래 장면: 글·꾸밈 없는 1장 장면이면 뺀다(합침). 아니면 둔다(겹 = 그 장면). 못 넣으면 { 이미 } · { 영상 }
  var 다음배치 = [null, 'pair', 'three', 'four'];
  function 장면에넣기(al, list, id, i, 칸, 곳) {
    var m = 표(list), sc = al.tl.filter(function (e) { return e.id === id; })[0], it = m[i].it, 영상인가 = function (x) { return !!(x && (x.video || x.isVideo)); };
    if (sc.p.some(function (x) { return x.i === i; })) return { 이미: 1 };
    if (영상인가(it) && sc.p.some(function (x) { return m[x.i] && 영상인가(m[x.i].it); })) return { 영상: 1 };
    var l = 값(al, sc).l, 빈 = 빈칸(al, list, sc), n = A.장수[l] || 1, x = { i: i };
    // 빼 둔 사진이 쥐고 있는 칸은 비운다(그 사진은 바로 뒤 장면으로)
    var 치우기 = function (안) {
      sc.p.filter(안).forEach(function (h) { sc.p.splice(sc.p.indexOf(h), 1); var 새 = 새장면(al, h.i); if (h.원) { 새.own = h.원.own; 새.auto = h.원.auto; } al.tl.splice(al.tl.indexOf(sc) + 1, 0, 새); });
    };
    if (빈.length) {
      x.s = 빈.indexOf(칸) >= 0 ? 칸 : 빈[0];
      치우기(function (h) { return !m[h.i] && h.s != null && (n === 1 || h.s === x.s); });
    } else if (n < 4 && !sc.p.some(자유)) {
      치우기(function (h) { return !m[h.i]; });
      if (n === 1) sc.p.forEach(function (h) { h.s = 0; });
      l = 다음배치[n]; x.s = n;
    } else {
      var 묶 = function (v) { return Math.max(0, Math.min(100, v)); }, r = it.w && it.h ? it.w / it.h : 4 / 3, R = 곳 && 곳.비 || 16 / 9;
      x.x = 묶(곳 ? 곳.x : 50); x.y = 묶(곳 ? 곳.y : 50); x.w = x.b = Math.round(Math.min(40, 80 * r / R) * 10) / 10; x.r = 0;   // 폭 40%. 세로로 긴 사진은 높이 80% 까지
    }
    sc.own.l = l;   // 손으로 넣은 장면 = 직접 고른 배치(완성 구성이 말없이 풀지 않게)
    var 다른 = al.tl.filter(function (e) { return e !== sc && 장면인가(e) && e.p.some(function (y) { return y.i === i; }); });
    var 합칠 = 다른.filter(function (e) { return 한장(e) && !e.tt.trim() && !e.ct.trim() && !꾸민장면(e); }), 첫 = 합칠[0];
    al.tl = al.tl.filter(function (e) { return 합칠.indexOf(e) < 0; });
    if (sc.p.length) x.원 = 첫 ? { id: 첫.id, own: 첫.own, auto: 첫.auto } : { id: 새이름(al, 's'), own: {}, auto: {} };
    sc.p.push(x); 칸순(sc);
    var 겹 = 다른.filter(function (e) { return 합칠.indexOf(e) < 0; })[0];
    return { 합침: 합칠.length, 겹: 겹 && 겹.id };
  }
  function 빈장면넣기(al, 뒤) { var e = 새장면(al); 끼우기(al, e, 뒤); return e.id; }
  function 사진빼기(al, id, i) {   // 장면에서 그 사진만(칸은 빈 칸으로 남는다)
    var sc = al.tl.filter(function (e) { return e.id === id; })[0];
    if (!sc) return;
    sc.p = sc.p.filter(function (x) { return x.i !== i; });
    if (!sc.p.length) al.tl.splice(al.tl.indexOf(sc), 1);
  }
  // ── 편집화면: 손으로 옮기기 · 지우기 ──
  // 사진 i 의 지금 자리 { x, y, w, h, r }. 옮기지 않았으면 배치가 정한 자리
  function 사진자리(al, list, sc, i, tall) {
    var m = 표(list), x = sc.p.filter(function (y) { return y.i === i; })[0], it = m[i].it, v = 값(al, sc);
    if (자유(x)) return { x: x.x, y: x.y, w: x.w, h: A.놓은높이(x, it, v.l, tall), r: x.r || 0 };
    var 홀로 = sc.p.filter(function (y) { return m[y.i]; }).length === 1 && (v.l === 'full' || v.l === 'label') && !덧(sc);   // 파노라마에서 그대로 이어지는 사진
    return A.사진자리(v, x.s, it, tall, v.tr === 'pano' && 홀로 ? (al.all.film ? 'film' : 'pano') : null);
  }
  // 사진을 손으로 놓은 것으로 바꾼다(자리는 지금 그대로). 돌려주는 값 = 고칠 { x, y, w, r, b, h? }
  function 사진풀기(al, list, sc, i, tall) {
    var x = sc.p.filter(function (y) { return y.i === i; })[0], 둘째 = function (n) { return Math.round(n * 100) / 100; };
    if (자유(x)) return x;
    var g = 사진자리(al, list, sc, i, tall);
    x.x = 둘째(g.x); x.y = 둘째(g.y); x.w = x.b = 둘째(g.w); x.r = g.r;
    if (값(al, sc).l === 'frame') x.h = 둘째(g.h);
    return x;
  }
  // 장면에서 사진(것.i)이나 글(것.k = 't'·'c')을 지운다. 장면은 남는다(사진이 있던 칸은 빈 칸). 보이는 장면이 하나도 안 남으면 지우지 않는다
  function 비우기(al, list, id, 것) {
    if (id === 'start' || id === 'end') {
      var 칸 = 카드장면(al, id);
      if (것.k === 't') 칸.tt = ''; else 칸.add = (칸.add || []).filter(function (a) { return a.id !== 것.k; });
      return true;
    }
    var sc = al.tl.filter(function (e) { return e.id === id; })[0], k = 것.k === 't' ? 'tt' : 'ct', p = sc.p, 글 = sc[k];
    if (것.k && 것.k !== 't' && 것.k !== 'c') {
      var add = sc.add; sc.add = add.filter(function (a) { return a.id !== 것.k; });
      if (!시간표(al, list, 1).rows.some(function (r) { return r.kind === 'item'; })) { sc.add = add; return false; }
      return true;
    }
    if (것.k) sc[k] = ''; else sc.p = p.filter(function (x) { return x.i !== 것.i; });
    if (!시간표(al, list, 1).rows.some(function (r) { return r.kind === 'item'; })) { sc.p = p; sc[k] = 글; return false; }
    if (것.k) 글제자리(sc, 것.k);
    return true;
  }
  function 장제목넣기(al, 뒤, tx) { var e = { k: 'ch', id: 새이름(al, 'c'), tx: tx }; 끼우기(al, e, 뒤); return e.id; }
  // 재생 막대 자리: 장면 중간이면 그 장면 뒤, 경계면 그 자리, 시작 화면이면 맨 앞, 끝 화면이면 맨 뒤
  function 막대자리(al, list, sec, t) {
    var rows = 시간표(al, list, sec).rows, 가운데 = rows.filter(function (r) { return r.kind === 'item' || r.kind === 'chapter'; });
    var r = rows.filter(function (x) { return t >= x.from && t < x.from + x.len; })[0];
    if (!r || r.kind === 'end') return null;
    var 다음 = r.kind === 'start' ? 가운데[0] : t - r.from <= 0.05 ? r : 가운데[가운데.indexOf(r) + 1];
    return 다음 ? 다음.id : null;
  }

  // ── 모두 적용 ──
  // 카드마다 넣는 값. 글자 카드(font·color·size·pos)는 소제목(t)·멘트(c) 가운데 고른 쪽(who)에만 넣는다
  var 카드값 = { st: ['st', 'l', 't', 'c', 'tr'], l: ['l'], tr: ['tr'], fr: ['fr'], side: ['sw', 'ul', 'uw', 'ulen'], sec: ['sec'], mv: ['mv'], font: ['font'], color: ['color', 'bg', 'ol'], size: ['size', 'ls', 'dy', 'dx', 'u'], pos: ['pos'] };
  var 글자카드 = { font: 1, color: 1, size: 1, pos: 1 };
  var 스타일따름 = { l: 1, tr: 1 };   // 장면에 따로 고른 스타일이 영상 전체 값을 가리는 것(글자 값도 같다)
  var 있나 = function (o) { return !!o && Object.keys(o).some(function (k) { return typeof o[k] !== 'object' || Object.keys(o[k]).length > 0; }); };
  var 꾸민장면 = function (e) { return 장면인가(e) && (있나(e.own) || 옮긴장면(e) || 덧(e)); };
  var 자동배치제외 = function (m, e) { return !!(e.tt.trim() || e.ct.trim() || 덧(e) || !e.p.length || e.p.some(function (x) { var it = m[x.i] && m[x.i].it; return it && (it.video || it.isVideo); })); };   // 글·영상이 있는 장면
  // 이 카드의 값을 장면에서 직접 골랐고(또는 장면 스타일에서 왔고) 새로 넣을 값과 다른가
  function 따로인가(al, m, 지금, e, 카드, who) {
    if (e === 지금) return false;
    if (카드 === 'st') return 카드값.st.some(function (k) { return typeof e.own[k] === 'object' ? 있나(e.own[k]) : e.own[k] !== undefined; });
    if (카드 === 'l' && 자동배치제외(m, e)) return false;
    if (카드 === 'l' && 옮긴장면(e) || 카드 === 'pos' && 글옮김(e, who)) return true;   // 손으로 옮긴 자리
    var 글자 = 글자카드[카드], 고름 = function (o) { return (글자 ? (o || {})[who] : o) || {}; }, own = 고름(e.own), auto = 고름(e.auto), 이 = 고름(값(al, e)), 새 = 고름(값(al, 지금));
    return (카드 === 'mix' ? ['tr'] : 카드값[카드]).some(function (k) {
      if (own[k] === undefined && !(e.own.st && auto[k] === undefined && (글자 || 스타일따름[k]))) return false;
      return 카드 === 'mix' || 이[k] !== 새[k];
    });
  }
  // 「모두 적용」 전에 물어볼, 따로 바꾼 장면 수(보이는 장면만). 카드 'mix' = 전환 섞기
  function 따로수(al, list, id, 카드, who) {
    var m = 표(list), 지금 = al.tl.filter(function (e) { return e.id === id; })[0];
    if (글찾기(지금, who)) return 0;
    return 시간표(al, list, 1).rows.filter(function (r) { return r.kind === 'item' && 따로인가(al, m, 지금, r.sc, 카드, who); }).length;
  }
  var 섞기순 = [1, 2, 10, 3, 11, 6, 13, 12, 5];
  // 지금 장면(id)의 카드 값을 영상 전체에 넣는다. 전부 = 따로 바꾼 장면까지
  function 모두적용(al, list, id, 카드, who, 전부) {
    var m = 표(list), 지금 = al.tl.filter(function (e) { return e.id === id; })[0], v = 값(al, 지금);
    // 추가한 글의 글자 카드는 추가한 글끼리
    var 본 = 글자카드[카드] && 글찾기(지금, who);
    if (본) return al.tl.forEach(function (e) { (e.add || []).forEach(function (a) { 카드값[카드].forEach(function (k) { if (본[k] !== undefined) a[k] = 본[k]; }); }); });
    var 대상 = al.tl.filter(function (e) { return 장면인가(e) && (전부 || !따로인가(al, m, 지금, e, 카드, who)); });
    if (카드 === 'l') return 배치적용(al, list, m, 지금, v.l, 대상);
    if (카드 === 'mix') return 대상.forEach(function (e, n) { delete e.own.tr; e.auto.tr = 섞기순[n % 섞기순.length]; });
    // 함께 나오는 사진의 원래 장면에도 같이(배치를 풀었을 때 옛 값이 나오지 않게)
    var 모두 = []; 대상.forEach(function (e) { 모두.push(e); e.p.forEach(function (x) { if (x.원) 모두.push(x.원); }); });
    // 「그대로 두기」한 장면: 영상 전체 값이 바뀌어도 지금 모습 그대로이게 장면에 적어 둔다
    var 둔 = [];
    al.tl.forEach(function (e) { if (장면인가(e) && 대상.indexOf(e) < 0) { 둔.push(e); e.p.forEach(function (x) { if (x.원) 둔.push(x.원); }); } });
    if (카드 === 'st') {
      둔.forEach(function (e) {
        if (e.own.st || v.st === al.all.st) return;
        e.own.st = al.all.st;
        ['t', 'c'].forEach(function (k) { if (al.all[k]) e.auto[k] = Object.assign({}, al.all[k], e.auto[k]); });
        ['tr', 'l'].forEach(function (k) { if (al.all[k] !== undefined && e.auto[k] === undefined) e.auto[k] = al.all[k]; });
      });
      al.all.st = v.st; ['t', 'c', 'tr', 'l'].forEach(function (k) { delete al.all[k]; }); 카드자동비움(al);
      return 모두.forEach(function (e) { 스타일비우기(e); });
    }
    var 둔전 = 둔.map(function (e) { return 값(al, e); });
    var 글자 = 글자카드[카드], 칸 = function (o) { if (!글자) return o; o[who] = Object.assign({}, o[who]); return o[who]; }, 정리 = function (o) { if (글자 && !있나(o[who])) delete o[who]; };
    var 읽기 = function (w, k) { return 글자 ? w[who][k] : w[k]; }, 같음 = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    카드값[카드].forEach(function (k) {
      var 지금값 = 글자 ? v[who][k] : v[k], 고른 = [지금.own, 지금.auto].concat(지금.own.st ? [] : [al.all]).some(function (o) { return (글자 ? o[who] || {} : o)[k] !== undefined; });
      var 넣기 = 고른 || !!지금.own.st && (글자 || !!스타일따름[k]);   // 스타일의 처음 값 그대로면 따로 적지 않고 비운다
      if (카드 === 'pos' && !고른) 넣기 = false;
      if (넣기) 칸(al.all)[k] = 지금값; else delete 칸(al.all)[k];
      정리(al.all);
      모두.forEach(function (e) {
        delete 칸(e.own)[k]; delete 칸(e.auto)[k];
        // 장면 스타일이 영상 전체 값을 가리거나, 비운 뒤의 값이 지금 장면과 다르면 장면에 적는다
        if ((넣기 && e.own.st && (글자 || 스타일따름[k])) || (지금값 !== undefined && !같음(읽기(값(al, e), k), 지금값))) 칸(e.auto)[k] = 지금값;
        정리(e.own); 정리(e.auto);
      });
      둔.forEach(function (e, n) {
        var 옛 = 읽기(둔전[n], k);
        if (옛 !== undefined && !같음(읽기(값(al, e), k), 옛)) 칸(e.auto)[k] = 옛;
      });
    });
    if (카드 === 'pos') 대상.forEach(function (e) { if (e !== 지금) 글제자리(e, who); });
    if (카드 === 'pos') {   // 소제목과 멘트가 같은 줄이면 다른 쪽을 옮긴다(글이 겹친다)
      var 다른 = who === 't' ? 'c' : 't';
      모두.forEach(function (e) {
        var w = 값(al, e), 줄 = Math.floor(w[who].pos / 3);
        if (w.moved[who] && Math.floor(w[다른].pos / 3) === 줄) { delete (e.own[다른] || {}).pos; e.auto[다른] = Object.assign({}, e.auto[다른], { pos: (줄 === 2 ? 0 : 2) * 3 + w[다른].pos % 3 }); }
      });
    }
  }
  // 장면 스타일을 바꿀 때 함께 비우는 값. 사진이 2장 이상이면 배치는 둔다(스타일의 배치는 모두 1장용이라 사진이 흩어진다)
  function 스타일비우기(e) {
    if (e.p && e.p.length === 1 && !자유(e.p[0])) e.p[0].s = 0;
    [e.own, e.auto].forEach(function (o) { ['st', 't', 'c', 'tr'].concat(e.p && e.p.length > 1 ? [] : ['l']).forEach(function (k) { delete o[k]; }); });
    // 손으로 옮긴 액자(여백까지 한 덩어리, h 있음)는 액자로 둔다. 다른 배치가 되면 모양과 크기가 달라진다
    if (e.p && e.p.some(function (x) { return 자유(x) && x.h; })) e.auto.l = 'frame';
  }
  function 장면스타일(al, id, st) { var e = al.tl.filter(function (x) { return x.id === id; })[0]; 스타일비우기(e); e.own.st = st; }
  // 배치: 대상 장면을 한 장씩 풀어 새 배치를 적는다. 두 장~네 장은 이어진 사진을 차례로 묶고(제외 장면·장 제목·지금 장면·직접 같은 배치로 만든 장면에서 끊고), 모자라게 남은 사진은 묶지 않는다
  function 배치적용(al, list, m, 지금, l, 대상) {
    var 수 = A.장수[l] || 1, 풀 = {}, 줄, 모음 = [];
    대상.forEach(function (e) { if (e !== 지금 && !자동배치제외(m, e) && 옮긴장면(e)) 제자리(e); });
    대상.forEach(function (e) { if (e !== 지금 && !자동배치제외(m, e) && !(수 > 1 && e.own.l === l)) 풀[e.id] = e.p.length; });
    if (지금.own.l !== undefined) { 지금.auto.l = l; delete 지금.own.l; }
    줄 = 펼치기(al);
    var 적기 = function () {
      if (모음.length === 수) 모음.forEach(function (e, k) { e.묶음 = 모음[0].id; if (!k) { delete e.own.l; e.auto.l = l; } });
      if (모음.length === 수) 모음 = [];
    };
    줄.forEach(function (e) {
      if (e.그대로 || !풀[e.묶음]) { if (e.그대로 || m[e.i]) 모음 = []; return; }
      e.칸 = null;
      if (풀[e.묶음] > 1) { [e.own, e.auto].forEach(function (o) { if (A.장수[o.l]) delete o.l; }); e.묶음 = null; }
      if (!m[e.i]) return;   // 빼 둔 사진은 건너뛴다
      모음.push(e); 적기();
    });
    묶기(al, 줄);
  }

  // ── 완성 구성 ──
  // 구성이 넣어 준 글인지(직접 쓴 글은 건드리지 않는다)
  var 자동글인가 = function (k, v) { return Object.keys(A.구성).some(function (n) { return A.구성[n].글[k] === v; }); };
  var 꾸민수 = function (al, list) { return 시간표(al, list, 1).rows.filter(function (r) { return r.kind === 'item' && 꾸민장면(r.sc); }).length; };
  // o = { tall, sec }. 누르기 전 모습은 prev 에 두어 되돌릴 수 있게. 전부 = 직접 꾸민 장면까지 풀어서 구성(아니면 그 자리에 그대로 두고 앞뒤만)
  // 직접 넣거나 고친 장 제목이 있으면 그것만 쓰고, 없으면 구성이 장을 나눈다
  function 구성넣기(al, list, o, key, 전부) {
    var m = 표(list), 내장 = al.tl.some(function (e) { return e.k === 'ch' && !e.auto; }), 들 = [], 장들 = {}, 줄 = [];
    if (!al.prev) al.prev = copy({ all: al.all, tl: al.tl, title: al.title, ending: al.ending, 끝: al.card && al.card.end && al.card.end.auto });
    카드자동비움(al);
    al.tl.forEach(function (e) {
      if (e.k === 'ch') { if (내장 && !e.auto) { 줄.push({ 그대로: e }); 장들[들.length] = '-'; } return; }
      if (빈장면(e)) return;
      if ((!전부 && 꾸민장면(e)) || !e.p.length) {   // 그대로 둔다: 스타일에서 오던 배치·전환·테두리가 새 구성을 따라 바뀌지 않게 적어 둔다
        var v = 값(al, e); ['l', 'tr', 'fr'].forEach(function (k) { if (e.own[k] === undefined) e.auto[k] = v[k]; });
        var 첫 = m[(e.p[0] || {}).i]; 줄.push({ 그대로: e, 째: 들.length }); 들.push(Object.assign({}, 첫 && 첫.it, { video: true })); return;   // 영상처럼 넘겨 묶음을 끊는다
      }
      펼치기(al, [e]).forEach(function (x) { if (x.그대로) return; x.own = {}; x.auto = {}; x.칸 = null; x.pos = null; x.묶음 = x.id; 줄.push(x); if (m[x.i]) { x.째 = 들.length; 들.push(Object.assign({}, m[x.i].it, { title: x.tt || (덧(x) ? '글' : ''), cap: x.ct })); } });
    });
    al.all = { st: key, film: 0, band: al.all.band };
    var eds = A.잔치구성(들, o.tall, o.sec, null, key, 내장 ? 장들 : null), 새줄 = [], 머리 = null, 남음 = 0;
    줄.forEach(function (x) {
      var ed = eds[x.째];
      if (ed && ed.ch && !내장) 새줄.push({ 그대로: { k: 'ch', id: 새이름(al, 'c'), tx: ed.ch, auto: 1 } });
      새줄.push(x);
      if (!ed || x.그대로) return;
      delete ed.ch;
      if (남음 > 0) { x.묶음 = 머리; 남음--; return; }
      x.auto = ed; 머리 = x.id; 남음 = (A.장수[ed.l] || 1) - 1;
    });
    묶기(al, 새줄);
    ['title', 'ending'].forEach(function (k) { if (!al[k].trim() || 자동글인가(k, al[k])) al[k] = A.구성[key].글[k]; });
  }
  // 누르기 전으로: 장면 목록·스타일·필름을 되돌린다. 그 뒤에 쓴 글은 남기고, 그 뒤에 추가한 자료는 맨 뒤에 붙인다
  function 구성전으로(al, list) {
    var p = al.prev, 지금 = al.tl.filter(장면인가);
    if (!p) return;
    // 추가한 글은 하나씩 한 곳에만 돌려준다: 구성 전에 있던 장면 → 같은 장면 → 그 사진이 든 첫 장면(남으면 아래에서 새 장면으로)
    var 남은 = {}, 옛장면 = p.tl.filter(장면인가);
    지금.forEach(function (c) { (c.add || []).forEach(function (a) { 남은[a.id] = a; }); });
    옛장면.forEach(function (e) { e.add = (e.add || []).map(function (a) { var x = 남은[a.id]; delete 남은[a.id]; return x; }).filter(Boolean); });
    지금.forEach(function (c) {
      var 곳 = 옛장면.filter(function (e) { return e.id === c.id; })[0] || 옛장면.filter(function (e) { return c.p.length && e.p.some(function (x) { return x.i === c.p[0].i; }); })[0];
      c.add = (c.add || []).filter(function (a) { if (!남은[a.id]) return false; if (!곳) return true; 곳.add.push(a); delete 남은[a.id]; return false; });
    });
    옛장면.forEach(function (e) {
      var 글들 = 지금.filter(function (c) { return !e.p.length || !c.p.length ? c.id === e.id : e.p.some(function (x) { return x.i === c.p[0].i; }); });
      ['tt', 'ct'].forEach(function (k) { e[k] = 글들.map(function (c) { return c[k]; }).filter(Boolean)[0] || ''; });
      if (!e.add.length) delete e.add;
    });
    // 「구성 뒤에」 따로 생긴 글 있는 장면(같은 사진을 한 번 더 넣은 것)도 남긴다
    var 겹글 = 지금.filter(function (c) {
      return c.p.length && (c.tt.trim() || c.ct.trim() || 덧(c)) && !p.tl.some(function (e) { return 장면인가(e) && e.tt === c.tt && e.ct === c.ct && e.p.some(function (x) { return x.i === c.p[0].i; }); });
    });
    var 글만 = 지금.filter(function (c) { return 글만장면(c) && !p.tl.some(function (e) { return e.id === c.id; }); });   // 사진 없이 글만 있는 장면도
    al.tl = p.tl; al.all = Object.assign({}, p.all, { band: al.all.band }); al.prev = null;
    if (al.card && al.card.end) al.card.end.auto = p.끝 || {};
    ['title', 'ending'].forEach(function (k) { if (자동글인가(k, al[k])) al[k] = p[k]; });
    var 줄 = 펼치기(al);
    지금.forEach(function (c) { c.p.forEach(function (x, k) { if (!장면찾기(al, x.i)) 줄.push({ id: 새이름(al, 's'), i: x.i, own: {}, auto: {}, tt: k ? '' : c.tt, ct: k ? '' : c.ct, add: k ? null : c.add }); }); });
    겹글.forEach(function (c) { 줄.push({ id: 새이름(al, 's'), i: c.p[0].i, own: {}, auto: {}, tt: c.tt, ct: c.ct, add: c.add }); });
    글만.forEach(function (c) { 줄.push({ 그대로: c }); });
    묶기(al, 줄); 정리(al);
  }
  // 처음 모양으로: 글만 남기고 꾸민 것·장 제목을 모두 지운다
  function 처음모양(al, list) {
    al.all = { st: A.기본, film: 0, band: {} }; al.sub = ''; al.prev = null;
    ['start', 'end'].forEach(function (k) { var c = al.card && al.card[k]; if (c) { c.own = {}; c.auto = {}; c.p = []; delete c.pos; } });
    ['title', 'ending'].forEach(function (k) { if (자동글인가(k, al[k])) al[k] = ''; });
    // 사진마다 1장 장면을 자료 순서로(지운 사진은 되살리고, 글 없는 겹친 장면은 뺀다). 빼 둔 사진의 장면은 뒤에 남긴다
    // 사진 없이 글만 있는 장면은 앞에 있던 사진 뒤에 그대로 남긴다
    var 글만 = [], 앞 = null;
    al.tl.forEach(function (e) { if (글만장면(e)) { e.own = {}; e.auto = {}; delete e.pos; 글만.push([e, 앞]); } else if (장면인가(e) && e.p.length) 앞 = e.p[e.p.length - 1].i; });
    var 줄 = 펼치기(al).filter(function (e) { return !e.그대로; }), 새줄 = [];
    list.forEach(function (it) {
      var 든 = 줄.filter(function (e) { return e.i === it.id; }), 글 = 든.filter(function (e) { return e.tt.trim() || e.ct.trim() || 덧(e); });
      새줄 = 새줄.concat(글.length ? 글 : 든.length ? [든[0]] : [{ id: 새이름(al, 's'), i: it.id, tt: '', ct: '' }]);
    });
    var 남 = 표(list);
    새줄 = 새줄.concat(줄.filter(function (e) { return !남[e.i]; }));
    새줄.forEach(function (e) { Object.assign(e, { own: {}, auto: {}, 칸: null, pos: null, 묶음: e.id }); });
    글만.reverse().forEach(function (x) { var n = 새줄.map(function (e) { return e.i; }).lastIndexOf(x[1]); 새줄.splice(n + 1, 0, { 그대로: x[0] }); });
    묶기(al, 새줄);
  }
  // 기본 모양과 달라진 것이 있는지 (지금 고른 자료 기준)
  function 바뀜(al, list, sec) {
    var 처음 = JSON.stringify(A.look(A.기본)), rows = 시간표(al, list, sec).rows, 나온 = [];
    rows.forEach(function (r) { if (r.kind === 'item') r.its.forEach(function (it) { 나온.push(it.id); }); });
    if (나온.join() !== list.map(function (it) { return it.id; }).join()) return true;   // 지운 장면·옮긴 순서
    var 카드고침 = ['start', 'end'].some(function (k) { var e = al.card && al.card[k]; return !!e && 카드있나(al, k) && (있나(e.own) || e.p.length > 0 || !!e.pos || 덧(e)); });
    return 카드고침 || al.all.st !== A.기본 || !!al.all.film || rows.some(function (r) {
      if (r.kind !== 'item') return r.kind === 'chapter';
      if (옮긴장면(r.sc) || 덧(r.sc)) return true;
      var v = 값(al, r.sc); if (v.sec === sec) v.sec = 0;
      return JSON.stringify(v) !== 처음;
    });
  }

  var api = { 카드장면: 카드장면, 카드있나: 카드있나, 카드모양: 카드모양, 카드그릴것: 카드그릴것, 글찾기: 글찾기, 글넣기: 글넣기, 새앨범: 새앨범, 값: 값, 시간표: 시간표, 그릴것: 그릴것, 고치기: 고치기, 묶기: 묶기, 새이름: 새이름, 장면찾기: 장면찾기, 자료빼기: 자료빼기, 자료잇기: 자료잇기, 순서옮김: 순서옮김, 순서대로: 순서대로, 장면순서: 장면순서,
    앞장: 앞장, 장제목: 장제목, 장면삭제: 장면삭제, 옮기기: 옮기기, 사진넣기: 사진넣기, 사진빼기: 사진빼기, 사진자리: 사진자리, 사진풀기: 사진풀기, 글제자리: 글제자리, 비우기: 비우기, 장면에넣기: 장면에넣기, 빈장면넣기: 빈장면넣기, 빈칸: 빈칸, 빈장면: 빈장면, 배치바꾸기: 배치바꾸기, 정리: 정리, 장제목넣기: 장제목넣기, 막대자리: 막대자리, 따로수: 따로수, 모두적용: 모두적용, 장면스타일: 장면스타일, 꾸민수: 꾸민수, 구성넣기: 구성넣기, 구성전으로: 구성전으로, 처음모양: 처음모양, 바뀜: 바뀜 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RWAlbumModel = api;
})(this);
