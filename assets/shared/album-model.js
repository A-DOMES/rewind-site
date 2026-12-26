// 「내 미디어」 장면 목록(앨범) 계산 — 화면을 모르는 순수 함수. 사이트(album.js · album-editor.js)와 렌더 서버가 함께 쓴다.
// 원본은 본부 album-model.js, 사이트 assets/shared/album-model.js 는 사본(본부 test/site_sync_test.js). 설계: 본부 docs/내미디어_편집화면_설계_v1.md §3
//
// 앨범 = { v:2, title, ending, sub, all:{ st, film, band, … }, tl:[ 장면 · 장 제목 ], url:{ 자료 id: 주소 }, seq, prev }
//   장 제목 = { k:'ch', id, tx }
//   장면   = { k:'sc', id, tt, ct, p:[{ i: 자료 id, s: 칸 번호, 원? }], own:{ 직접 고른 값 }, auto:{ 구성이 넣은 값 } }
//   원 = 함께 나오는 사진이 원래 있던 장면(id·own·auto). 배치를 되돌리면 그 장면으로 돌아간다.
// list = 지금 고른 자료(순서 = 사진 번호). tl 에 있어도 list 에 없는 사진(빼 둔 것·불러오는 중)은 시간표에서만 빠지고 장면은 남는다.
(function (root) {
  'use strict';
  var A = typeof module !== 'undefined' && module.exports ? require('./album-scene') : root.RWAlbumScene, copy = A.copy;

  var 새앨범 = function () { return { v: 2, title: '', ending: '', sub: '', all: { st: A.기본, film: 0, band: {} }, tl: [], url: {}, seq: 0, prev: null }; };
  var 새이름 = function (al, 앞) { return 앞 + (++al.seq); };
  var 표 = function (list) { var m = {}; list.forEach(function (it, n) { m[it.id] = { it: it, n: n }; }); return m; };
  var 장면인가 = function (e) { return e.k === 'sc'; };
  // 지금 장면 목록과 「구성 전」 목록에 똑같이 할 일
  var 두목록 = function (al, f) { f(al); if (al.prev) f(al.prev); };

  // ── 값 정하는 순서: 직접 고른 값(own) → 구성이 넣은 값(auto) → 장면에 따로 고른 스타일 → 영상 전체(all) → 영상 스타일 ──
  function 값(al, sc) {
    var own = sc.own || {}, auto = sc.auto || {}, all = al.all, st = own.st || auto.st, ed = st ? { st: st } : {};
    var 고름 = function (k, 전체) { var v = own[k] !== undefined ? own[k] : auto[k] !== undefined ? auto[k] : 전체 ? all[k] : undefined; if (v !== undefined) ed[k] = v; };
    고름('l', false); 고름('pv', false); 고름('tr', !st);
    ['t', 'c'].forEach(function (k) { ed[k] = Object.assign({}, st ? null : all[k], auto[k], own[k]); });
    ['fr', 'mv', 'sec', 'sw', 'ul', 'uw', 'ulen'].forEach(function (k) { 고름(k, true); });
    return A.look(all.st, ed);
  }

  // ── 시간표: [{ kind:'start'|'chapter'|'item'|'end', id, from, len, … }] ──
  // item = { sc, its: 이 장면의 자료들, it: 첫 자료, i: 첫 자료의 자리 } · chapter = { it: 뒤 장면의 첫 자료, sc: 뒤 장면, no }
  function 시간표(al, list, sec) {
    var m = 표(list), rows = [], t = 0, 장 = 0, 기다림 = [], 앞 = null;
    var 넣기 = function (r) { r.from = t; t += r.len; rows.push(r); return r; };
    if (al.title.trim()) 넣기({ kind: 'start', id: 'start', len: A.카드초 });
    al.tl.forEach(function (e) {
      if (e.k === 'ch') { if (e.tx.trim()) 기다림.push(넣기({ kind: 'chapter', id: e.id, ch: e, len: A.카드초, no: ++장 })); return; }
      var its = e.p.filter(function (x) { return m[x.i]; }).map(function (x) { return m[x.i].it; });
      if (!its.length && (e.p.length || !(e.tt.trim() || e.ct.trim()))) return;   // 빈 장면·빼 둔 사진만 있는 장면
      var 영상 = its.filter(function (it) { return it.video; })[0];
      앞 = 넣기({ kind: 'item', id: e.id, sc: e, its: its, it: its[0], i: its[0] ? m[its[0].id].n : -1, len: A.길이(영상 || its[0] || {}, sec, { sec: 값(al, e).sec }) });
      기다림.forEach(function (c) { c.it = 앞.it; c.sc = e; }); 기다림 = [];
    });
    기다림.forEach(function (c) { if (앞) { c.it = 앞.it; c.sc = 앞.sc; } });
    if (al.ending.trim()) 넣기({ kind: 'end', id: 'end', len: A.카드초 });
    return { rows: rows, total: t };
  }

  // 장면 하나를 그릴 때 scene() 에 넘기는 값. 화면 = { color, tall }
  function 그릴것(al, T, r, 화면) {
    var 줄 = T.rows.filter(function (x) { return x.kind === 'item'; }), k = 줄.findIndex(function (x) { return x.id === r.id; }), 자료 = function (x) { return x.it; };
    var 앞들 = 줄.slice(Math.max(0, k - 3), k).reverse().map(자료), 뒤들 = 줄.slice(k + 1, k + 4).map(자료);
    return { no: r.i + 1, it: r.it, prev: 앞들[0], next: 뒤들[0], befores: 앞들, afters: 뒤들, mate: r.its.slice(1), v: 값(al, r.sc), tt: r.sc.tt, ct: r.sc.ct,
      style: al.all.st, color: 화면.color, tall: 화면.tall, film: al.all.film, band: al.all.band };
  }

  // ── 사진 한 장씩 펼치기 ↔ 다시 묶기 ──
  // 펼친 줄 = { id, i, own, auto, tt, ct, 묶음: 지금 함께 있는 장면 } 또는 { 그대로: 장 제목·빈 장면 }
  function 펼치기(al) {
    var 줄 = [];
    al.tl.forEach(function (e) {
      if (!장면인가(e) || !e.p.length) return 줄.push({ 그대로: e });
      e.p.forEach(function (x, k) {
        var 원 = k ? x.원 || { id: 새이름(al, 's'), own: {}, auto: {} } : e;
        줄.push({ id: 원.id, i: x.i, own: 원.own, auto: 원.auto, tt: k ? '' : e.tt, ct: k ? '' : e.ct, 묶음: e.id });
      });
    });
    return 줄;
  }
  // 두 장·세 장·네 장은 바로 뒤 사진을 함께 넣는다. 글 있는 사진·영상·장 제목에서 멈춘다. 이미 함께 있던 사진은 그대로 둔다
  function 묶기(al, 줄, list) {
    var m = 표(list), 씀 = {};
    al.tl = [];
    줄.forEach(function (e, n) {
      if (씀[n]) return;
      if (e.그대로) return al.tl.push(e.그대로);
      var sc = { k: 'sc', id: e.id, tt: e.tt, ct: e.ct, p: [{ i: e.i, s: 0 }], own: e.own, auto: e.auto }, 수 = A.장수[값(al, sc).l] || 1;
      for (var k = n + 1; k < 줄.length && sc.p.length < 수; k++) {
        var b = 줄[k];
        if (씀[k]) continue;
        if (b.그대로) break;
        if (!b.묶음 || b.묶음 !== e.묶음) {
          if (!m[b.i]) continue;   // 빼 둔 사진은 건너뛴다
          if (!m[e.i] || !A.짝됨(m[e.i].it, m[b.i].it, { title: b.tt, cap: b.ct })) break;
        }
        sc.p.push({ i: b.i, s: sc.p.length, 원: { id: b.id, own: b.own, auto: b.auto } }); 씀[k] = 1;
      }
      al.tl.push(sc);
    });
  }
  // 장면의 값을 고친다: id 가 있으면 그 장면, 없으면 모두(함께 나오는 사진의 원래 장면까지). 배치가 바뀌면 다시 묶인다
  function 고치기(al, list, id, f) {
    var 줄 = 펼치기(al), n = 0;
    줄.forEach(function (e) { if (!e.그대로 && (!id || e.id === id)) f(e, n++); });
    묶기(al, 줄, list);
  }
  // 옛 모양(사진마다 ed · title · cap, 순서 = items) → 장면 목록. 완성 구성(A.잔치구성)의 결과가 이 모양이다
  function 옛것바꾸기(al, items) {
    var 줄 = [];
    items.forEach(function (it) {
      var own = copy(it.ed || {}), 장 = (own.ch || '').trim();
      delete own.ch;
      if (장) 줄.push({ 그대로: { k: 'ch', id: 새이름(al, 'c'), tx: 장 } });
      줄.push({ id: 새이름(al, 's'), i: it.id, own: own, auto: {}, tt: it.title || '', ct: it.cap || '' });
    });
    묶기(al, 줄, items);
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
        delete al.url[옛];
      } else 새것.push(it);
      al.url[it.id] = it.url;
    });
    if (주소들) 옛것.forEach(function (k) { if (al.url[k] != null && 주소들.indexOf(al.url[k]) < 0) 자료빼기(al, +k); });
    if (!새것.length) return;
    var 줄 = 펼치기(al);
    새것.forEach(function (it) { 줄.push({ id: 새이름(al, 's'), i: it.id, own: {}, auto: {}, tt: '', ct: '' }); });
    묶기(al, 줄, items.filter(function (it) { return !it.off; }));
  }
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
    if (e && tx.trim()) e.tx = tx;
    else if (e) al.tl.splice(al.tl.indexOf(e), 1);
    else if (tx.trim()) al.tl.splice(al.tl.findIndex(function (x) { return x.id === id; }), 0, { k: 'ch', id: 새이름(al, 'c'), tx: tx });
  }

  // ── 완성 구성 ──
  // 구성이 넣어 준 글인지(직접 쓴 글은 건드리지 않는다)
  var 자동글인가 = function (k, v) { return Object.keys(A.구성).some(function (n) { return A.구성[n].글[k] === v; }); };
  function 구성넣기(al, list, o, key) {   // o = { tall, sec }. 누르기 전 모습은 prev 에 두어 되돌릴 수 있게
    var m = 표(list), 줄 = 펼치기(al).filter(function (e) { return !e.그대로; }), 들 = 줄.filter(function (e) { return m[e.i]; });
    if (!al.prev) al.prev = copy({ all: al.all, tl: al.tl, title: al.title, ending: al.ending });
    al.all = { st: key, film: 0, band: al.all.band };
    A.잔치구성(들.map(function (e) { return Object.assign({}, m[e.i].it, { title: e.tt, cap: e.ct }); }), o.tall, o.sec, null, key).forEach(function (ed, k) { 들[k].ed = ed; });
    var 새줄 = [];
    줄.forEach(function (e) {
      var ed = e.ed || {};
      if (ed.ch) 새줄.push({ 그대로: { k: 'ch', id: 새이름(al, 'c'), tx: ed.ch } });
      delete ed.ch;
      새줄.push({ id: e.id, i: e.i, own: ed, auto: {}, tt: e.tt, ct: e.ct, 묶음: e.id });
    });
    묶기(al, 새줄, list);
    ['title', 'ending'].forEach(function (k) { if (!al[k].trim() || 자동글인가(k, al[k])) al[k] = A.구성[key].글[k]; });
  }
  // 누르기 전으로: 장면 목록·스타일·필름을 되돌린다. 그 뒤에 쓴 글은 남기고, 그 뒤에 추가한 자료는 맨 뒤에 붙인다
  function 구성전으로(al, list) {
    var p = al.prev, 지금 = al.tl.filter(장면인가);
    if (!p) return;
    p.tl.filter(장면인가).forEach(function (e) {
      var 글들 = 지금.filter(function (c) { return c.p.length && e.p.some(function (x) { return x.i === c.p[0].i; }); });
      ['tt', 'ct'].forEach(function (k) { e[k] = 글들.map(function (c) { return c[k]; }).filter(Boolean)[0] || ''; });
    });
    al.tl = p.tl; al.all = Object.assign({}, p.all, { band: al.all.band }); al.prev = null;
    ['title', 'ending'].forEach(function (k) { if (자동글인가(k, al[k])) al[k] = p[k]; });
    var 줄 = 펼치기(al);
    지금.forEach(function (c) { c.p.forEach(function (x, k) { if (!장면찾기(al, x.i)) 줄.push({ id: 새이름(al, 's'), i: x.i, own: {}, auto: {}, tt: k ? '' : c.tt, ct: k ? '' : c.ct }); }); });
    묶기(al, 줄, list);
  }
  // 처음 모양으로: 글만 남기고 꾸민 것·장 제목을 모두 지운다
  function 처음모양(al, list) {
    al.all = { st: A.기본, film: 0, band: {} }; al.sub = ''; al.prev = null;
    ['title', 'ending'].forEach(function (k) { if (자동글인가(k, al[k])) al[k] = ''; });
    묶기(al, 펼치기(al).filter(function (e) { return !e.그대로; }).map(function (e) { return Object.assign(e, { own: {}, auto: {} }); }), list);
  }
  // 기본 모양과 달라진 것이 있는지 (지금 고른 자료 기준)
  function 바뀜(al, list, sec) {
    var 처음 = JSON.stringify(A.look(A.기본));
    return al.all.st !== A.기본 || !!al.all.film || 시간표(al, list, sec).rows.some(function (r) {
      if (r.kind !== 'item') return r.kind === 'chapter';
      var v = 값(al, r.sc); if (v.sec === sec) v.sec = 0;
      return JSON.stringify(v) !== 처음;
    });
  }

  var api = { 새앨범: 새앨범, 값: 값, 시간표: 시간표, 그릴것: 그릴것, 고치기: 고치기, 옛것바꾸기: 옛것바꾸기, 장면찾기: 장면찾기, 자료빼기: 자료빼기, 자료잇기: 자료잇기, 순서옮김: 순서옮김, 순서대로: 순서대로, 장면순서: 장면순서,
    앞장: 앞장, 장제목: 장제목, 구성넣기: 구성넣기, 구성전으로: 구성전으로, 처음모양: 처음모양, 바뀜: 바뀜 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RWAlbumModel = api;
})(this);
