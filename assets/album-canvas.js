// 「내 미디어」 꾸미기 창의 편집화면 조작: 사진·글자 고르기 · 옮기기 · 크기 · 줄 폭 · 회전 · 지우기. 설계: 본부 docs/내미디어_편집화면_설계_v1.md §2-6
// 창(album-editor.js)이 열릴 때 만들고, 창의 값과 함수는 x 로 받는다. 선택 틀·안내선은 장면 그림 위에 따로 덮는 층(#ae-K)이라 결과 화면·영상에는 나오지 않는다.
(function () {
  'use strict';
  var A = window.RWAlbumScene, M = window.RWAlbumModel, 여백 = 4, 자석 = 6, 도 = Math.PI / 180;   // 여백 = 안내선이 붙는 화면 가장자리(%), 자석 = 붙는 거리(px)

  var CSS = '#ae #ae-E:focus-visible{outline:1px solid #e2a23c!important;outline-offset:0!important}#ae .pn.e .fit{position:relative}#ae .pk{position:absolute;z-index:4;pointer-events:none}#ae .pk .cp{position:absolute;inset:0;clip-path:inset(-2px)}'
    + '#ae .pk .bx{position:absolute;transform-origin:center;border:2px solid #e2a23c}#ae .pk .bx.hv{border-width:1px}#ae .pk .gd{position:absolute;background:#e2a23c}'
    + '#ae .pk .hn{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;display:grid;place-items:center;pointer-events:auto;touch-action:none}#ae .pk .hn::before{content:"";width:12px;height:12px;border-radius:50%;border:2px solid #e2a23c;background:#fff}#ae .pk .hn:hover::before{background:#e2a23c}'
    + '#ae .pk .hn.wd::before{width:8px;height:16px;border-radius:4px}#ae .pk .hn.ro{width:28px;height:28px;margin:-14px 0 0 -14px;border-radius:50%;border:2px solid #e2a23c;background:#1c160b;color:#f6cf86;cursor:grab}#ae .pk .hn.ro::before{display:none}#ae .pk .hn.ro:hover{background:#e2a23c;color:#1a1204}#ae .pk .hn.ro .ae-i{width:16px;height:16px}'
    + '#ae .ctl .btn{color:#f3f4f6}@media(pointer:coarse){#ae .pk .bx:not(.hv){pointer-events:auto;touch-action:none}#ae .pk .hn::after{content:"";position:absolute;inset:-11px}#ae .pk .hn.ro::after{inset:-10px}#ae .pn.e .fit{touch-action:pan-y}}';

  // x = { root, q, ic, D, U, tall, items, cur, look, 장면칸, 그리기(모양만), 미리, draw, play, 기억, 되살리기, 알림, 지운뒤, 열림, 놓을곳, 옮기기, toast }
  function 만들기(x) {
    var 위 = null, 선들 = [];   // 위 = 마우스가 올라간 것, 선들 = 지금 보이는 안내선 [['x'|'y', %]]
    var E = function () { return x.q('#ae-E'); };
    var 같음 = function (a, b) { return !!a && !!b && a.k === b.k && a.i === b.i; };
    var 묶 = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, 둘째 = function (v) { return Math.round(v * 100) / 100; }, 각 = function (r) { r = ((r + 180) % 360 + 360) % 360 - 180; return r === -180 ? 180 : r; };
    var 돌린 = function (a, b, r) { var c = Math.cos(r * 도), s = Math.sin(r * 도); return [a * c - b * s, a * s + b * c]; };

    // 고른 것 = { i: 자료 id } 또는 { k: 't'·'c' }. 다른 장면으로 갔거나 지워졌으면 없음
    function 고른() {
      var u = x.U(), p = u.pick;
      if (!p || !x.장면칸() || u.view === 2) return null;
      var sc = x.cur().sc;
      return p.sc === sc.id && 있나(sc, p) ? p : null;
    }
    var 소멘 = function (k) { return k === 't' || k === 'c'; };   // 소제목·멘트. 그 밖의 k = 추가한 글의 id
    var 있나 = function (sc, p) { return p.k ? 소멘(p.k) ? !!sc[p.k === 't' ? 'tt' : 'ct'] : !!M.글찾기(sc, p.k) : sc.p.some(function (y) { return y.i === p.i; }) && x.items().some(function (it) { return it.id === p.i; }); };

    // 좌표의 바탕(편집화면 안의 px) = 화면 전체. 파노라마에서 줄어든 장면이면 그 칸, 파노라마의 사진 한 장이면 옮긴 뒤에 놓일 칸
    function 바탕(것) {
      var e = E(), W = e.clientWidth, H = e.clientHeight, 칸 = e.querySelector('.ae-cell');
      if (칸) { var a = e.getBoundingClientRect(), b = 칸.getBoundingClientRect(); return { l: b.left - a.left, t: b.top - a.top, w: b.width, h: b.height }; }
      var S = 것.i != null && x.look(x.cur().sc).tr === 'pano' ? A.띠크기[x.D().all.film ? 'film' : 'pano'] / 100 : 1;
      return { l: W * (1 - S) / 2, t: H * (1 - S) / 2, w: W * S, h: H * S };
    }
    // 지금 보이는 자리(편집화면 안의 px): 가운데 x·y, 폭·높이(돌리기 전), 각도 r, 바탕 B
    function 재기(것) {
      var B = 바탕(것), sc = x.cur().sc;
      if (것.i != null) { var g = M.사진자리(x.D(), x.items(), sc, 것.i, x.tall()); return { x: B.l + g.x * B.w / 100, y: B.t + g.y * B.h / 100, w: g.w * B.w / 100, h: g.h * B.h / 100, r: g.r, B: B }; }
      var el = E().querySelector('.ae-tx[data-k="' + 것.k + '"]'); if (!el) return null;
      var a = E().getBoundingClientRect(), b = el.getBoundingClientRect(), c = getComputedStyle(el);
      return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: parseFloat(c.width), h: parseFloat(c.height), r: 소멘(것.k) ? sc.pos && sc.pos[것.k] ? sc.pos[것.k].r : 0 : M.글찾기(sc, 것.k).r, B: B };
    }
    // 고칠 값을 돌려준다. 처음이면 지금 보이는 자리를 그대로 적는다(잡는 순간 튀지 않게)
    function 풀기(것) {
      var sc = x.cur().sc;
      if (것.i != null) return M.사진풀기(x.D(), x.items(), sc, 것.i, x.tall());
      if (!소멘(것.k)) return M.글찾기(sc, 것.k);
      sc.pos = sc.pos || {};
      if (!sc.pos[것.k]) {
        var g = 재기(것), el = E().querySelector('.ae-tx[data-k="' + 것.k + '"]'), p = sc.pos[것.k] = { x: 둘째((g.x - g.B.l) / g.B.w * 100), y: 둘째((g.y - g.B.t) / g.B.h * 100), r: 0 };
        // 좁은 글 칸(사진+글)에서 줄이 바뀐 글은 그 폭을 지킨다. 다른 배치는 옮겨도 최대 폭이 같다
        if (x.look(sc).l === 'side' && g.w >= el.parentElement.clientWidth * 0.92 - 1) p.w = 폭올림(g);
      }
      return sc.pos[것.k];
    }
    var 폭올림 = function (g) { return Math.min(100, Math.ceil(g.w / g.B.w * 10000 + 1) / 100); };   // 반올림으로 줄이 더 바뀌지 않게
    // 화면의 이 자리에 보이는 것: 글자 → 나중에 놓은 사진 → 배치 칸의 사진
    function 맞은것(cx, cy) {
      var a = E().getBoundingClientRect(), px = cx - a.left, py = cy - a.top, sc = x.cur().sc;
      if (px < 0 || py < 0 || px > a.width || py > a.height) return null;
      var 놓 = sc.p.filter(function (y) { return y.x != null; }), 칸 = sc.p.filter(function (y) { return y.x == null; });
      if (sc.카드) { 놓 = []; 칸 = []; }   // 시작·끝 화면의 바탕 사진은 고르지 않는다(글자만)
      var 들 = (sc.add || []).map(function (a) { return { k: a.id }; }).reverse().concat([{ k: 'c' }, { k: 't' }], x.look(sc).l === 'card' ? 놓.reverse() : 놓.reverse().concat(칸.reverse()));   // 중간 제목의 흐린 사진은 바탕이라 못 고른다
      return 들.map(function (y) { return y.k ? y : { i: y.i }; }).filter(function (y) {
        var g = 있나(sc, y) && 재기(y); if (!g) return false;
        var v = 돌린(px - g.x, py - g.y, -g.r); return Math.abs(v[0]) <= g.w / 2 && Math.abs(v[1]) <= g.h / 2;
      })[0] || null;
    }

    // ── 선택 틀 · 손잡이 · 안내선 ──
    function 틀() {
      var e = E(), K = x.q('#ae-K'), p = 고른(), W = e.clientWidth, H = e.clientHeight, h = '', 단 = x.q('[data-act="erase"]');
      단.disabled = !p;
      K.style.cssText = 'left:' + (e.offsetLeft + e.clientLeft) + 'px;top:' + (e.offsetTop + e.clientTop) + 'px;width:' + W + 'px;height:' + H + 'px';
      var 상자 = function (g, 더, 얇) { return '<div class="bx' + (얇 ? ' hv' : '') + '" style="left:' + (g.x - g.w / 2 - 더) + 'px;top:' + (g.y - g.h / 2 - 더) + 'px;width:' + (g.w + 더 * 2) + 'px;height:' + (g.h + 더 * 2) + 'px;transform:rotate(' + g.r + 'deg)"></div>'; };
      var g = p && W && 재기(p), 더 = p && p.k ? 6 : 0;   // 글자는 틀을 조금 띄운다
      if (위 && !같음(위, p) && x.장면칸() && 있나(x.cur().sc, 위)) { var 위g = 재기(위); if (위g) h += 상자(위g, 위.k ? 6 : 0, true); }
      if (g) h += 상자(g, 더);
      if (g && 선들.length) h += 선들.map(function (s) { return '<div class="gd" style="' + (s[0] === 'x' ? 'top:' + g.B.t + 'px;height:' + g.B.h + 'px;width:2px;margin-left:-1px;left:' + (g.B.l + g.B.w * s[1] / 100) : 'left:' + g.B.l + 'px;width:' + g.B.w + 'px;height:2px;margin-top:-1px;top:' + (g.B.t + g.B.h * s[1] / 100)) + 'px"></div>'; }).join('');
      h = '<div class="cp">' + h + '</div>';
      if (g) {
        var a = g.w / 2 + 더, b = g.h / 2 + 더;
        var 점 = function (이름, u, v, 안) { var c = 돌린(u, v, g.r); return { n: 이름, x: 묶(g.x + c[0], 안, W - 안), y: 묶(g.y + c[1], 안, H - 안), 밖: g.x + c[0] < 안 || g.x + c[0] > W - 안 || g.y + c[1] < 안 || g.y + c[1] > H - 안 }; };
        var 손 = function (c, 꼴, 속) { return '<div class="hn ' + 꼴 + '" data-h="' + c.n + '" style="left:' + c.x + 'px;top:' + c.y + 'px' + (꼴 === 'ro' ? '' : ';cursor:' + 커서(c.n, g.r)) + '">' + (속 || '') + '</div>'; };
        // 틀이 화면보다 크면 손잡이는 화면 가장자리에 둔다. 회전 손잡이는 위 → 아래 → 왼쪽 → 오른쪽 가운데 자리가 있는 곳(없으면 왼쪽 가운데: 위·아래 가운데는 글이 있는 자리라 가리지 않게)
        var 회들 = [[0, -b - 26], [0, b + 26], [-a - 26, 0], [a + 26, 0]].map(function (v) { return 점('r', v[0], v[1], 16); }), 회 = 회들.filter(function (c) { return !c.밖; })[0] || 회들[2];
        h += 손(회, 'ro', x.ic('rot')) + (p.k ? 손(점('w-', -a, 0, 0), 'wd') + 손(점('w+', a, 0, 0), 'wd') : '') + [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (s, n) { return 손(점('s' + n, s[0] * a, s[1] * b, 0), ''); }).join('');
      }
      if (K.__h !== h) { K.__h = h; K.innerHTML = h; }
    }
    var 커서 = function (n, r) { var 각도 = ({ s0: 45, s1: 135, s2: 45, s3: 135 }[n] || 0) + r; return ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][((Math.round(각도 / 45) % 4) + 4) % 4]; };

    function 고르기(것) {
      var u = x.U();
      u.pick = Object.assign({ sc: x.cur().id }, 것);
      if (것.k) u.who = 것.k;
      if (u.page !== 'card') u.page = 것.k ? 'txt' : 'lay';
      x.draw();
    }
    function 놓기() { x.U().pick = null; x.draw(); }

    // ── 끌기(pointer 이벤트). 돌려주는 값 = 이 창이 맡았는지 ──
    function down(e) {
      if (e.button || !x.장면칸()) return false;
      if (e.pointerType === 'touch' && 두손가락(e)) return true;
      var 손 = e.target.closest('#ae-K .hn'), p = 고른(), 안 = 손 || e.target.closest('#ae-E,#ae-K .bx');
      if (!안) return false;
      var 터치 = e.pointerType === 'touch';
      if (터치 && !e.isPrimary && x.U().drag) return true;
      // 터치: 손잡이의 넓힌 누름 자리가 작은 틀을 덮는다. 보이는 손잡이 밖이면서 고른 것 위면 옮기기
      if (터치 && 손 && p) { var hr = 손.getBoundingClientRect(); if (Math.hypot(e.clientX - hr.left - hr.width / 2, e.clientY - hr.top - hr.height / 2) > hr.width / 2 && 같음(맞은것(e.clientX, e.clientY), p)) 손 = null; }
      var 것 = 손 ? p : 맞은것(e.clientX, e.clientY);
      if (!것) return false;   // 빈 곳: 창이 맡는다(누르면 풀기, 끌면 장면 옮기기)
      var d = { 캔: true, pid: e.pointerId, 것: 것, 누른: 손 && 맞은것(e.clientX, e.clientY) || 것, 할: 손 ? 손.dataset.h : 'move', x: e.clientX, y: e.clientY };
      if (터치 && !손) {   // 터치: 고른 사진만 끌린다(아니면 화면 넘기기). 글자는 바로 끌린다
        if (p && e.target.closest('.bx')) d.것 = p; else if (!것.k) d.누르기만 = true;
      }
      if (!d.누르기만) e.preventDefault();
      if (!터치) E().focus({ preventScroll: true });   // 글 입력칸에 있던 초점을 옮겨 Delete·방향키가 고른 것에 듣게
      x.play(false); 위 = null;
      x.U().drag = d;
      return true;
    }
    function 시작(d) {
      d.on = true; d.전 = x.기억();
      x.U().pick = Object.assign({ sc: x.cur().id }, d.것); if (d.것.k) x.U().who = d.것.k;
      d.g0 = 재기(d.것);
      d.t = 풀기(d.것); x.그리기();
      d.g = 재기(d.것); d.s = Object.assign({}, d.t);
      if (d.것.k) d.크 = 소멘(d.것.k) ? x.look(x.cur().sc)[d.것.k].size : d.t.size;
      var a = E().getBoundingClientRect(); d.cx = a.left + E().clientLeft + d.g.x; d.cy = a.top + E().clientTop + d.g.y;
    }
    // 두 손가락: 고른 것(또는 첫 손가락이 잡은 것)의 크기와 회전
    function 두손가락(e) {
      var d = x.U().drag;
      if (!d || !d.캔 || d.pid === e.pointerId || !e.target.closest('#ae-E,#ae-K')) return false;
      if (d.두) return true;   // 셋째 손가락은 무시
      var p = 고른(); if (p) d.것 = p;
      e.preventDefault(); d.누르기만 = false; d.할 = 'two';
      // 이미 끌고 있었으면 지금 값에서 이어 간다
      if (d.on) { d.s = Object.assign({}, d.t); if (d.것.k) d.크 = 소멘(d.것.k) ? x.look(x.cur().sc)[d.것.k].size : d.t.size; }
      선들 = []; d.곳 = null; x.root().classList.remove('dragging'); var 선 = x.q('.drop'); if (선) 선.remove();
      d.두 = {}; d.두[d.pid] = [d.lx == null ? d.x : d.lx, d.ly == null ? d.y : d.ly]; d.두[e.pointerId] = [e.clientX, e.clientY];
      d.pid2 = e.pointerId; d.처음 = 벌림(d);
      return true;
    }
    var 벌림 = function (d) { var a = d.두[d.pid], b = d.두[d.pid2]; return { 길이: Math.max(8, Math.hypot(b[0] - a[0], b[1] - a[1])), 각: Math.atan2(b[1] - a[1], b[0] - a[0]) / 도 }; };
    var 붙은각 = function (r) { var 곧 = Math.round(r / 90) * 90; return 각(Math.abs(r - 곧) <= 3 ? 곧 : Math.round(r)); };
    function move(e, d) {
      if (d.두) {
        if (!d.두[e.pointerId]) return;
        d.두[e.pointerId] = [e.clientX, e.clientY];
        var 지금 = 벌림(d);
        if (!d.on) { if (Math.abs(지금.길이 - d.처음.길이) < 4 && Math.abs(각(지금.각 - d.처음.각)) < 2) return; 시작(d); }
        Object.assign(d.t, d.s); 크기(d.것, d.t, d.s, d.크, 지금.길이 / d.처음.길이);
        d.t.r = 붙은각(d.s.r + 각(지금.각 - d.처음.각));
        return x.그리기(true);
      }
      if (e.pointerId !== d.pid) return;
      d.lx = e.clientX; d.ly = e.clientY;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.on) { if (Math.abs(dx) + Math.abs(dy) < 4) return; if (d.누르기만) { d.멀리 = true; return; } 시작(d); }
      선들 = [];
      Object.assign(d.t, d.s);
      if (d.할 === 'move') {
        // 사진을 타임라인까지 끌면 사진은 제자리로 돌아가고 장면 전체가 옮겨진다
        d.곳 = d.것.k ? null : x.놓을곳(e.clientX, e.clientY);
        x.root().classList.toggle('dragging', !!d.곳);
        if (!d.곳) 옮김(d, dx, dy);
      } else if (d.할 === 'r') {
        var r = 각(d.s.r + (Math.atan2(e.clientY - d.cy, e.clientX - d.cx) - Math.atan2(d.y - d.cy, d.x - d.cx)) / 도), 곧 = Math.round(r / 90) * 90;
        d.t.r = 각(Math.abs(r - 곧) <= 3 ? 곧 : Math.round(r));
      } else if (d.할[0] === 'w') {   // 줄 폭: 가운데는 그대로, 양쪽이 함께
        var 폭 = d.g.w + 2 * (d.할 === 'w+' ? 1 : -1) * 돌린(dx, dy, -d.s.r)[0];
        d.t.w = 둘째(묶(폭 / d.g.B.w * 100, 5, 100));
      } else 크기(d.것, d.t, d.s, d.크, Math.hypot(e.clientX - d.cx, e.clientY - d.cy) / Math.max(4, Math.hypot(d.x - d.cx, d.y - d.cy)));
      x.그리기(true);
    }
    // 가운데(50%)와 4% 여백에 붙는다. 그 방향으로 움직이지 않았으면 붙지 않는다(잡는 순간 튀지 않게)
    function 옮김(d, dx, dy) {
      var g = d.g, r = d.s.r * 도, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
      [['x', dx, g.B.w, (g.w * c + g.h * s) / 2], ['y', dy, g.B.h, (g.w * s + g.h * c) / 2]].forEach(function (a) {
        var 반 = a[3] / a[2] * 100, v = d.s[a[0]] + a[1] / a[2] * 100;
        if (Math.abs(a[1]) >= 2) {
          var 붙 = [[50, 50], [여백 + 반, 여백], [100 - 여백 - 반, 100 - 여백]].map(function (k) { return [Math.abs(v - k[0]) * a[2] / 100, k[0], k[1]]; })
            .filter(function (k) { return k[0] <= 자석 && k[1] >= 0 && k[1] <= 100; }).sort(function (m, n) { return m[0] - n[0]; })[0];
          if (붙) { v = 붙[1]; 선들.push([a[0], 붙[2]]); }
        }
        d.t[a[0]] = 둘째(묶(v, 0, 100));
      });
    }
    // 크기를 처음 값(s)의 배(배수)로. 사진 = 폭(테두리는 따라 커진다), 글자 = 글자 크기(폭을 정했으면 폭도 함께)
    function 크기(것, t, s, 크, 배수) {
      if (것.i != null) { t.w = 둘째(묶(s.w * 배수, 5, Math.max(300, t.b))); if (s.h) t.h = 둘째(s.h * t.w / s.w); return; }
      var 새 = Math.round(묶(60 * ((1 + 크 / 60) * 배수 - 1), -50, 180)), sc = x.cur().sc;
      if (소멘(것.k)) sc.own[것.k] = Object.assign({}, sc.own[것.k], { size: 새 }); else t.size = 새;
      if (s.w) t.w = 둘째(묶(s.w * (60 + 새) / (60 + 크), 5, 100));
    }
    function end(d, e) {   // e 없음 = 취소(Esc·pointercancel): 끌기 전으로
      선들 = []; x.root().classList.remove('dragging'); var 선 = x.q('.drop'); if (선) 선.remove();
      if (!d.on) { if (e && !d.멀리) 고르기(d.누른); return; }
      if (!e || d.곳) x.되살리기(d.전);
      if (x.U().page !== 'card') x.U().page = d.것.k ? 'txt' : 'lay';
      else d.곳 = null;
      if (e && d.곳) x.옮기기(x.cur().id, d.곳.뒤);
      x.draw();   // 제자리에 놓아 옮겨진 것이 없어도 오른쪽 칸을 맞춘다
    }
    // 마우스를 올리면 고를 것에 얇은 틀
    function hover(e) {
      if (e.pointerType === 'touch') return;
      var 전 = 위; 위 = x.장면칸() && e.target.closest && e.target.closest('#ae-E') ? 맞은것(e.clientX, e.clientY) : null;
      if (!(전 === 위 || 같음(전, 위))) 틀();
    }

    // ── 키보드: 방향키 1% · Delete · Esc 로 풀기 ──
    function key(e) {
      var p = 고른(), t = e.target;
      if (!p || !(t === document.body || x.root().contains(t)) || t.closest('input,.cl,.th,.sz')) return false;
      if (e.key === 'Escape') { if (!x.q('.menu').hidden) return false; 놓기(); }
      else if (e.key === 'Delete' || e.key === 'Backspace') { x.play(false); 지우기(); }
      else {
        var v = { ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', -1], ArrowDown: ['y', 1] }[e.key]; if (!v) return false;
        x.play(false); var y = 풀기(p); y[v[0]] = 둘째(묶(y[v[0]] + v[1], 0, 100)); x.미리();
      }
      e.preventDefault(); e.stopPropagation(); return true;
    }
    function 지우기() {
      var p = 고른(), 전 = x.기억(); if (!p) return;
      if (!M.비우기(x.D(), x.items(), x.cur().id, p)) return x.toast('마지막 장면은 비울 수 없어요');
      x.U().pick = null; x.지운뒤(); x.알림(p.k ? (p.k === 't' ? '소제목을' : p.k === 'c' ? '멘트를' : '글을') + ' 지웠어요' : '사진을 지웠어요. 미디어에 남아 있어요', 전);
    }

    // ── 오른쪽 페이더(가운데 = 원래 값) ──
    var 페이더 = function (이름, 값, 끝, 아이콘, 라벨) { return '<div><output>' + (값 > 0 ? '+' : '') + 값 + '</output><input class="v" type="range" min="-' + 끝 + '" max="' + 끝 + '" value="' + 값 + '" id="ae-f' + 이름 + '" data-pf="' + 이름 + '"><label style="display:flex;gap:4px;align-items:center" for="ae-f' + 이름 + '">' + x.ic(아이콘) + 라벨 + '</label></div>'; };
    function 사진카드() {   // 고른 사진의 크기(처음 잡을 때의 폭이 0, 끝은 4배·1/4배)와 회전
      var p = 고른(); if (!p || p.k) return '';
      var y = x.cur().sc.p.filter(function (y) { return y.i === p.i; })[0], g = M.사진자리(x.D(), x.items(), x.cur().sc, p.i, x.tall());
      return '<section class="cd"><div class="ct">' + x.ic('photo') + '선택한 사진<small>' + (x.items().findIndex(function (it) { return it.id === p.i; }) + 1) + '번</small></div><div class="fd">'
        + 페이더('pw', Math.round(묶(50 * Math.log(y.x != null ? y.w / y.b : 1) / Math.log(4), -50, 50)), 50, 'size', '크기') + 페이더('pr', Math.round(g.r), 180, 'rot', '회전') + '</div></section>';
    }
    // 글자 탭: 고르거나 옮긴 글이면 위아래·좌우 페이더(배치 자리에서 밀기) 대신 회전을 보인다
    function 글자회전(who) {
      var p = 고른(), sc = x.cur().sc, 옮 = sc.pos && sc.pos[who];
      if (!소멘(who)) return 페이더('tr', Math.round(M.글찾기(sc, who).r), 180, 'rot', '회전');
      return 있나(sc, { k: who }) && (옮 || p && p.k === who) ? 페이더('tr', 옮 ? Math.round(옮.r) : 0, 180, 'rot', '회전') : '';
    }
    function input(t) {
      var f = t.dataset.pf; if (!f) return false;
      var p = f === 'tr' ? { k: x.U().who } : 고른(); if (!p) return true;
      var y = 풀기(p);
      if (f === 'pw') 크기(p, y, { w: y.b, h: y.h && y.h * y.b / y.w }, 0, Math.pow(4, t.value / 50));
      else y.r = +t.value;
      t.previousElementSibling.textContent = (t.value > 0 ? '+' : '') + t.value;
      x.미리(); return true;
    }

    var 눈 = window.ResizeObserver && new ResizeObserver(function () { if (x.열림()) 틀(); });
    if (눈) { 눈.observe(E()); 눈.observe(E().parentElement); }   // 칸 폭만 바뀌면 화면 크기는 같고 자리만 옮겨진다
    if (document.fonts) document.fonts.ready.then(function () { if (x.열림()) 틀(); });
    return { 틀: 틀, down: down, move: move, end: end, hover: hover, key: key, input: input, 지우기: 지우기, 놓기: 놓기, 고른: 고른, 사진카드: 사진카드, 글자회전: 글자회전, 닫기: function () { if (눈) 눈.disconnect(); } };
  }
  window.RWAlbumCanvas = { CSS: CSS, 만들기: 만들기 };
})();
