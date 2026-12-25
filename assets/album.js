// 「내 미디어」 앨범 화면 ①(1·2단계) — 관리자에게만. 설계: 본부 docs/내미디어_설계_v1.md
// 사진·영상은 이 브라우저에서 미리 보기만 한다(올리지 않음). 신청 데이터(payload)에는 아무것도 넣지 않는다.
(function () {
  'use strict';
  var MAX = 200;
  // 테마·디자인은 여기 한 곳에 (지금은 추모 파노라마만. 다른 테마는 화면 확정 뒤 추가)
  var THEMES = { 추모: { 이름: '추모 파노라마', 바탕: '#000000', 여백: 0.012, 초: 6, 글꼴: "'Nanum Myeongjo','Noto Serif KR',serif", 전환: '흐름' } };
  var S = { form: '쇼츠', items: [], sec: THEMES.추모.초, color: '원본', sel: null, t: 0, play: false, last: 0, seq: 0, msg: '', theme: '추모' };
  var root = null, shape = null, ui = {};

  var type = function () { var r = document.querySelector('input[name="df-type"]:checked'); return r ? r.value : ''; };
  var isOn = function () { return !!(window.__rwIsAdmin && window.__rwIsAdmin()); };
  var el = function (h) { var d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstElementChild; };
  var ico = function (d) { return '<svg class="al-i" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var I = {
    frame: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v14M16 5v14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    color: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z"/>',
    date: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    wide: '<rect x="2.5" y="7" width="19" height="10" rx="2.5"/>',
    tall: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/>',
    play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M8 5v14M16 5v14"/>'
  };

  var CSS = [
    // 2단계 앨범 화면은 넓게: 이 단계에서만 가운데 칸을 넓히고 옆의 빈 칸을 접는다
    '.split-row:has(#df-fields.pw-on[data-pwstep="2"] #al-root:not(.df-hide))>.direct-form-wrap{flex:1 1 auto;width:100%;max-width:none}',
    '.split-row:has(#df-fields.pw-on[data-pwstep="2"] #al-root:not(.df-hide))>:not(.direct-form-wrap){display:none}',
    '.direct-form-wrap:has(#df-fields.pw-on[data-pwstep="2"] #al-root:not(.df-hide))>.direct-form-inner{max-width:980px;width:100%}',
    '.al-i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.al-card{border:1px solid var(--line);border-radius:14px;padding:14px;margin-bottom:12px;background:var(--bg)}',
    '.al-h{display:flex;align-items:center;gap:8px;font-weight:700;margin-bottom:10px}.al-h small{margin-left:auto;font-weight:400;color:var(--ink-dim)}',
    '.al-row{display:flex;gap:8px;flex-wrap:wrap}',
    '.al-b{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:9px 14px;font:inherit;font-size:.86rem;cursor:pointer}',
    '.al-b:hover{border-color:#a58aff;background:rgba(138,99,224,.22)}',
    '.al-b.on{border-color:#e2a23c;box-shadow:0 0 0 1px #e2a23c}.al-b.on::after{content:"✓";color:#e2a23c}',
    '.al-srcs{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:640px){.al-srcs{grid-template-columns:1fr}}',
    '.al-src{border:1.5px dashed var(--line);border-radius:12px;padding:12px}.al-src p{margin:8px 0 0;font-size:.78rem;color:var(--ink-dim)}.al-src.over{border-color:#a58aff}',
    '.al-stage{position:relative;overflow:hidden;background:#000;border:1px solid var(--line);border-radius:12px;margin:0 auto;width:100%;aspect-ratio:16/9}',
    '.al-stage.tall{width:min(100%,300px);aspect-ratio:9/16}',
    '.al-strip{position:absolute;left:0;top:0;height:100%;will-change:transform}',
    '.al-cell{position:absolute;top:50%;transform:translateY(-50%);display:block}.al-cell img,.al-cell video{display:block;width:100%;height:100%}',
    '.al-stage.흑백 .al-cell img,.al-stage.흑백 .al-cell video{filter:grayscale(1)}.al-stage.세피아 .al-cell img,.al-stage.세피아 .al-cell video{filter:sepia(.85)}',
    '.al-title{position:absolute;top:50%;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;text-align:center;color:#f4efe6;padding:0 12px;box-sizing:border-box;word-break:keep-all}',
    '.al-empty[hidden]{display:none!important}.al-empty{position:absolute;inset:0;display:grid;place-items:center;color:var(--ink-dim);font-size:.86rem;text-align:center;padding:20px}',
    '.al-ctl{display:flex;gap:10px;align-items:center;margin-top:10px}.al-ctl input[type=range]{flex:1;min-width:0}.al-time{font-variant-numeric:tabular-nums;font-size:.82rem;color:var(--ink-dim)}',
    '.al-thumbs{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px}',
    '.al-th{position:relative;flex:none;width:88px;height:66px;border:2px solid transparent;border-radius:8px;overflow:hidden;background:#111;cursor:grab;padding:0}',
    '.al-th:hover{border-color:#a58aff}.al-th.on{border-color:#e2a23c}.al-th img,.al-th video{width:100%;height:100%;object-fit:contain;pointer-events:none}',
    '.al-th span{position:absolute;left:3px;bottom:2px;font-size:.68rem;background:rgba(0,0,0,.7);color:#fff;border-radius:4px;padding:0 4px}',
    '.al-th i{position:absolute;right:2px;top:2px;width:20px;height:20px;border-radius:50%;background:rgba(0,0,0,.75);color:#fff;font-style:normal;font-size:.8rem;line-height:20px;text-align:center;cursor:pointer}.al-th i:hover{background:#c0392b}',
    '.al-in{flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);padding:9px 12px;font:inherit}',
    '.al-sel{display:flex;gap:8px;align-items:center;margin-top:4px}.al-sel[hidden]{display:none}.al-note{font-size:.78rem;color:var(--ink-dim);margin:8px 0 0}'
  ].join('');

  // ── 촬영 날짜(JPEG EXIF DateTimeOriginal). 없으면 파일 수정 시각 ──
  function shotAt(f) {
    return f.slice(0, 131072).arrayBuffer().then(function (buf) {
      var s = new TextDecoder('latin1').decode(buf), m = /(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(s);
      return m && +m[1] > 1800 ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : f.lastModified;
    }).catch(function () { return f.lastModified; });
  }
  function load(it) {
    return new Promise(function (ok) {
      var n = document.createElement(it.video ? 'video' : 'img');
      var done = function () { var w = n.videoWidth || n.naturalWidth, h = n.videoHeight || n.naturalHeight; if (!w || !h) return ok(false); it.w = w; it.h = h; it.dur = it.video && isFinite(n.duration) ? n.duration : 0; it.node = n; ok(true); };
      if (it.video) { n.muted = true; n.playsInline = true; n.preload = 'auto'; n.onloadeddata = done; } else { n.onload = done; n.alt = ''; }
      n.onerror = function () { ok(false); };
      n.src = it.url;
    });
  }
  function add(files) {
    var list = Array.prototype.filter.call(files, function (f) { return /^(image|video)\//.test(f.type); });
    var room = MAX - S.items.length, over = list.length - room;
    list = list.slice(0, Math.max(0, room));
    var bad = 0;
    Promise.all(list.map(function (f) {
      var it = { id: ++S.seq, name: f.name, video: /^video\//.test(f.type), url: URL.createObjectURL(f), title: '', at: 0 };
      return shotAt(f).then(function (at) { it.at = at; return load(it); }).then(function (good) { if (good) return it; bad++; URL.revokeObjectURL(it.url); return null; });
    })).then(function (got) {
      S.items = S.items.concat(got.filter(Boolean));
      S.msg = (over > 0 ? MAX + '개까지만 넣었어요. ' : '') + (bad ? '열 수 없는 파일 ' + bad + '개는 뺐어요.' : '');
      layout(); thumbs();
    });
  }

  // ── 파노라마 배치: 자르지 않고, 원본보다 키우지 않고, 화면에 다 들어오게 ──
  var P = { cells: [], keys: [], total: 0, W: 0, H: 0 };
  function layout() {
    if (!root) return;
    var st = ui.stage, th = THEMES[S.theme], W = st.clientWidth, H = st.clientHeight;
    if (!W || !H) return;
    P.W = W; P.H = H; P.cells = []; P.keys = [];
    ui.strip.textContent = ''; st.style.background = th.바탕;
    st.className = 'al-stage ' + S.color + (S.form === '쇼츠' ? ' tall' : '');
    ui.empty.hidden = !!S.items.length;
    var gap = Math.max(4, W * th.여백), x = 0, t = 0;
    var key = function (tt, pos) { P.keys.push([tt, pos]); };
    S.items.forEach(function (it, i) {
      if (it.title) {
        var tw = W * 0.6, d = el('<div class="al-title"></div>'); d.textContent = it.title;
        d.style.cssText = 'left:' + x + 'px;width:' + tw + 'px;font-family:' + th.글꼴 + ';font-size:' + Math.round(Math.min(W, H) * 0.085) + 'px';
        ui.strip.appendChild(d);
        var tc = x + tw / 2 - W / 2; key(t + 1, tc); key(t + 3, tc); t += 3.5; x += tw + gap;
      }
      var k = Math.min((H * 0.86) / it.h, (W * 0.94) / it.w, Math.max(1, H / 720)), w = it.w * k, h = it.h * k;
      var c = el('<div class="al-cell"></div>'); c.style.left = x + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px'; c.appendChild(it.node);
      ui.strip.appendChild(c);
      var mid = x + w / 2 - W / 2, cell = { it: it, mid: mid, from: null, to: null };
      if (it.video) { var v = Math.max(1, it.dur); key(t + 1, mid); cell.from = t + 1; cell.to = t + 1 + v; key(cell.to, mid); t += v + 2; }
      else { key(t + S.sec / 2, mid); t += S.sec; }
      P.cells.push(cell); x += w + gap;
    });
    P.total = t;
    if (P.keys.length) { key(t, P.keys[P.keys.length - 1][1]); P.keys.unshift([0, P.keys[0][1]]); }
    S.t = Math.min(S.t, t);
    ui.len.textContent = S.items.length ? mmss(t) : '0:00';
    ui.count.textContent = '사진 ' + S.items.filter(function (i) { return !i.video; }).length + ' · 영상 ' + S.items.filter(function (i) { return i.video; }).length;
    ui.note.textContent = S.msg;
    paint(true);
  }
  function posAt(t) {
    var k = P.keys; if (!k.length) return 0;
    for (var i = 1; i < k.length; i++) if (t <= k[i][0]) { var a = k[i - 1], b = k[i], d = b[0] - a[0]; return d > 0 ? a[1] + (b[1] - a[1]) * (t - a[0]) / d : b[1]; }
    return k[k.length - 1][1];
  }
  function paint(seek) {
    ui.strip.style.transform = 'translateX(' + (-posAt(S.t)) + 'px)';
    P.cells.forEach(function (c) {
      if (!c.it.video) return;
      var v = c.it.node, inside = S.t >= c.from && S.t < c.to;
      if (inside && S.play) { if (seek || v.paused) { v.currentTime = S.t - c.from; v.muted = false; v.play().catch(function (e) { if (!S.play || e.name === 'AbortError') return; v.muted = true; v.play().catch(function () { }); }); } }
      else { if (!v.paused) v.pause(); if (seek) v.currentTime = Math.max(0, Math.min(c.it.dur, S.t - c.from)); }
    });
    ui.seek.max = String(P.total || 1); ui.seek.value = String(S.t);
    ui.time.textContent = mmss(S.t) + ' / ' + mmss(P.total);
  }
  var mmss = function (s) { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function play(on) {
    if (on && !S.items.length) return;
    if (on && S.t >= P.total) S.t = 0;
    S.play = on; S.last = 0;
    ui.play.innerHTML = ico(on ? I.pause : I.play) + (on ? '멈춤' : '재생');
    paint(true);
    if (on) requestAnimationFrame(tick);
  }
  function tick(now) {
    if (!S.play) return;
    if (!root.isConnected || !root.offsetParent) return play(false);
    if (S.last) S.t += Math.min(0.1, (now - S.last) / 1000);
    S.last = now;
    if (S.t >= P.total) { S.t = P.total; return play(false); }
    paint(false); requestAnimationFrame(tick);
  }

  // ── 아래 사진 줄 ──
  function move(from, to) { if (from < 0 || to < 0 || from === to) return; S.items.splice(to, 0, S.items.splice(from, 1)[0]); layout(); thumbs(); }
  var at = function (id) { return S.items.findIndex(function (i) { return i.id === id; }); };
  function thumbs() {
    if (!root) return;
    ui.thumbs.textContent = '';
    S.items.forEach(function (it, i) {
      var b = el('<div class="al-th" draggable="true" tabindex="0" role="button"><span></span><i role="button" aria-label="빼기">×</i></div>');
      var m = document.createElement(it.video ? 'video' : 'img'); m.src = it.video ? it.url + '#t=0.1' : it.url; if (it.video) { m.muted = true; m.preload = 'metadata'; } else m.alt = it.name;
      b.insertBefore(m, b.firstChild);
      b.querySelector('span').textContent = (i + 1) + (it.video ? ' 영상' : '') + (it.title ? ' · 소제목' : '');
      b.classList.toggle('on', S.sel === it.id);
      b.title = it.name;
      b.addEventListener('click', function (e) {
        var j = at(it.id);
        if (e.target.tagName === 'I') { play(false); S.items.splice(j, 1); URL.revokeObjectURL(it.url); if (S.sel === it.id) S.sel = null; layout(); thumbs(); return; }
        S.sel = it.id; var c = P.cells[j]; play(false); if (c) { S.t = c.from != null ? c.from : (P.keys.find(function (k) { return k[1] === c.mid; }) || [0])[0]; paint(true); } thumbs();
      });
      b.addEventListener('keydown', function (e) { var j = at(it.id); if (e.key === 'ArrowLeft') { move(j, j - 1); } else if (e.key === 'ArrowRight' && j < S.items.length - 1) { move(j, j + 1); } else if (e.key === 'Enter') b.click(); });
      b.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/x-al', String(it.id)); e.dataTransfer.effectAllowed = 'move'; });
      b.addEventListener('dragover', function (e) { e.preventDefault(); });
      b.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); var id = +e.dataTransfer.getData('text/x-al'); if (id) move(at(id), at(it.id)); });
      ui.thumbs.appendChild(b);
    });
    var cur = S.items[at(S.sel)];
    ui.selbox.hidden = !cur;
    if (cur && document.activeElement !== ui.title) ui.title.value = cur.title;
  }

  function build(host) {
    var h = function (i, t, extra) { return '<div class="al-h">' + ico(i) + '<span>' + t + '</span>' + (extra || '') + '</div>'; };
    root = el('<div class="df-field df-blk al-root" data-pw="2" id="al-root">'
      + '<div class="al-card">' + h(I.clock, '영상 길이', '<small id="al-count"></small>') + '<div style="font-size:1.5rem;font-weight:800" id="al-len">0:00</div>'
      + '<div class="al-h" style="margin:8px 0 4px;font-weight:500">' + ico(I.clock) + '<span>사진 한 장 보이는 시간</span><small id="al-secv"></small></div><input type="range" id="al-sec" min="3" max="9" step="0.5" style="width:100%" aria-label="사진 한 장 보이는 시간"></div>'
      + '<div class="al-card"><div class="al-srcs"><div class="al-src" id="al-drop">' + h(I.photo, '내 사진·영상') + '<button type="button" class="al-b" id="al-pick">' + ico(I.photo) + '올리기</button><input type="file" id="al-file" accept="image/*,video/*" multiple hidden><p>지금은 미리 보기만 해요. 파일은 서버로 보내지 않아요.</p></div>'
      + '<div class="al-src">' + h(I.link, '구글 드라이브 폴더 링크') + '<p>앨범 화면 연결은 준비 중이에요. 신청할 때는 아래 기존 칸을 써 주세요.</p></div></div></div>'
      + '<div class="al-card">' + h(I.frame, '추모 파노라마 미리보기') + '<div class="al-stage" id="al-stage"><div class="al-strip" id="al-strip"></div><div class="al-empty" id="al-empty">사진·영상을 올리면 여기에서 옆으로 흘러가요</div></div>'
      + '<div class="al-ctl"><button type="button" class="al-b" id="al-play">' + ico(I.play) + '재생</button><input type="range" id="al-seek" min="0" max="1" step="0.1" value="0" aria-label="재생 위치"><span class="al-time" id="al-time">0:00 / 0:00</span></div>'
      + '<div class="al-h" style="margin:14px 0 6px">' + ico(I.color) + '<span>색</span></div><div class="al-row" id="al-color">' + ['원본', '흑백', '세피아'].map(function (c) { return '<button type="button" class="al-b" data-c="' + c + '">' + ico(I.color) + c + '</button>'; }).join('') + '</div></div>'
      + '<div class="al-card">' + h(I.photo, '순서', '<button type="button" class="al-b" id="al-bydate" style="margin-left:auto">' + ico(I.date) + '촬영 날짜순</button>') + '<div class="al-thumbs" id="al-thumbs"></div>'
      + '<div class="al-sel" id="al-selbox" hidden>' + ico(I.text) + '<input type="text" class="al-in" id="al-title" maxlength="20" placeholder="이 사진 앞에 넣을 소제목 (예: 어린 시절)"></div>'
      + '<p class="al-note">끌어서 순서를 바꿔요. ×를 누르면 빠져요.</p><p class="al-note" id="al-note" role="status"></p></div></div>');
    host.insertBefore(root, host.querySelector(':scope > [data-pw]'));
    ['stage', 'strip', 'empty', 'seek', 'time', 'play', 'thumbs', 'selbox', 'title', 'note', 'len', 'count', 'sec', 'secv', 'file'].forEach(function (k) { ui[k] = root.querySelector('#al-' + k); });
    var q = function (s) { return root.querySelector(s); };
    q('#al-pick').addEventListener('click', function () { ui.file.click(); });
    ui.file.addEventListener('change', function (e) { e.stopPropagation(); add(ui.file.files); ui.file.value = ''; });
    var drop = q('#al-drop');
    var hasFiles = function (e) { return Array.prototype.indexOf.call((e.dataTransfer && e.dataTransfer.types) || [], 'Files') >= 0; };
    root.addEventListener('dragover', function (e) { if (hasFiles(e)) e.preventDefault(); });
    root.addEventListener('drop', function (e) { if (hasFiles(e) && !drop.contains(e.target)) { e.preventDefault(); add(e.dataTransfer.files); } });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('over'); add(e.dataTransfer.files); });
    ui.sec.value = String(S.sec);
    var secText = function () { ui.secv.textContent = S.sec + '초'; }; secText();
    ui.sec.addEventListener('input', function () { play(false); S.sec = +ui.sec.value; secText(); layout(); });
    ui.play.addEventListener('click', function () { play(!S.play); });
    ui.seek.addEventListener('input', function () { play(false); S.t = +ui.seek.value; paint(true); });
    var colors = function () { q('#al-color').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === S.color); b.setAttribute('aria-pressed', String(b.dataset.c === S.color)); }); };
    colors();
    q('#al-color').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.color = b.dataset.c; colors(); ui.stage.classList.remove('원본', '흑백', '세피아'); ui.stage.classList.add(S.color); });
    q('#al-bydate').addEventListener('click', function () { play(false); S.items.sort(function (a, b) { return a.at - b.at; }); S.t = 0; layout(); thumbs(); });
    ui.title.addEventListener('input', function (e) { e.stopPropagation(); var cur = S.items[at(S.sel)]; if (!cur) return; cur.title = ui.title.value.trim(); play(false); layout();
      var th = ui.thumbs.children[at(S.sel)]; if (th) th.querySelector('span').textContent = (at(S.sel) + 1) + (cur.video ? ' 영상' : '') + (cur.title ? ' · 소제목' : ''); });
    if (window.ResizeObserver) new ResizeObserver(function () { if (ui.stage.clientWidth !== P.W || ui.stage.clientHeight !== P.H) layout(); }).observe(ui.stage);
    layout(); thumbs();
  }

  function buildShape(after) {
    var b = function (v, t, s, i) { return '<button type="button" class="al-b" data-f="' + v + '">' + ico(i) + '<b>' + t + '</b><span style="color:var(--ink-dim)">' + s + '</span></button>'; };
    shape = el('<section class="df-sec al-shape df-hide" style="--c:#74b6ff"><div class="al-h">' + ico(I.frame) + '<span>영상 모양</span></div><div class="al-row">' + b('롱폼', '롱폼', '가로 16:9', I.wide) + b('쇼츠', '쇼츠', '세로 9:16', I.tall) + '</div></section>');
    after.insertAdjacentElement('afterend', shape);
    shape.addEventListener('click', function (e) {   // 고른 값은 기존 신청 칸(df-mdForm)에 그대로 넣는다
      var x = e.target.closest('button[data-f]'); if (!x) return;
      var r = document.querySelector('input[name="df-mdForm"][value="' + x.dataset.f + '"]'); if (!r) return;
      r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); readForm();
    });
    readForm();
  }
  function readForm() {
    var r = document.querySelector('input[name="df-mdForm"]:checked'), f = r ? r.value : '쇼츠';
    if (f !== S.form) { S.form = f; play(false); layout(); }
    drawShape();
  }
  function drawShape() { shape.querySelectorAll('button[data-f]').forEach(function (b) { b.classList.toggle('on', b.dataset.f === S.form); b.setAttribute('aria-pressed', String(b.dataset.f === S.form)); }); }

  function sync() {
    var fields = document.getElementById('df-fields'); if (!fields) return;
    var on = isOn() && type() === '내자료' && fields.classList.contains('pw-on');
    if (on) {
      if (!document.getElementById('al-style')) { var st = document.createElement('style'); st.id = 'al-style'; st.textContent = CSS; document.head.appendChild(st); }
      var host = fields.querySelector('.df-mymedia'), types = document.getElementById('df-types');
      if (host && !host.querySelector('#al-root')) build(host);
      if (types && !fields.querySelector('.al-shape')) buildShape(types.closest('.df-sec'));
      shape = fields.querySelector('.al-shape') || shape;
      var dup = document.getElementById('df-mdForms'); if (dup && dup.closest('.df-field')) dup.closest('.df-field').style.display = 'none';   // 1단계로 옮겼다
      if (shape) readForm();
    }
    var s1 = on && fields.dataset.pwstep === '1';
    var sh = fields.querySelector('.al-shape');
    if (sh) { if (sh.classList.contains('df-hide') === s1) sh.classList.toggle('df-hide', !s1); if (sh.classList.contains('pw-cur') !== s1) sh.classList.toggle('pw-cur', s1); }
    var r = fields.querySelector('#al-root');
    if (r && r.classList.contains('df-hide') === on) r.classList.toggle('df-hide', !on);
    if (S.play && !(on && fields.dataset.pwstep === '2')) play(false);
  }
  var queued = 0;
  var soon = function () { if (!queued) queued = requestAnimationFrame(function () { queued = 0; sync(); }); };
  new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-pwstep'] });
  setInterval(sync, 1000);   // 관리자 여부는 로그인 조회 뒤에 늦게 정해진다

})();
