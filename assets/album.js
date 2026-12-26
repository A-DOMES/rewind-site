// 「내 미디어」 2단계(자료 고르기 · 파노라마 미리보기). 설계: 본부 docs/내미디어_설계_v1.md
// 카드 모양은 야담 2단계와 같은 기존 명함카드(nc-card). 내 컴퓨터 파일은 미리 보기만 하고(올리지 않음),
// 드라이브 폴더는 목록·작은 그림만 불러온다. 신청 데이터(payload)에는 아무것도 넣지 않는다.
(function () {
  'use strict';
  var MAX = 200;
  // 테마·디자인은 여기 한 곳에 (지금은 추모 파노라마만. 다른 테마는 화면 확정 뒤 추가)
  var THEMES = { 추모: { 이름: '추모 파노라마', 바탕: '#000000', 여백: 0.012, 초: 6, 글꼴: "'Nanum Myeongjo','Noto Serif KR',serif", 전환: '흐름' } };
  var S = { form: '쇼츠', items: [], sec: THEMES.추모.초, color: '원본', sel: null, t: 0, play: false, last: 0, seq: 0, msg: '', theme: '추모' };
  var LIST_URL = 'https://bald-buffalo.pikapod.net/webhook/drive-list';
  var D = { id: '', state: '', msg: '', seq: 0 };   // 드라이브: state = '' | loading | ok | whole(목록을 못 봐 폴더 전체) | error
  var sel = function () { return S.items.filter(function (i) { return !i.off; }); };
  var root = null, ui = {};

  var type = function () { var r = document.querySelector('input[name="df-type"]:checked'); return r ? r.value : ''; };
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
    play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M8 5v14M16 5v14"/>'
  };

  var CSS = [
    '.al-i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.al-row{display:flex;gap:8px;flex-wrap:wrap}',
    '.al-b{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--line);background:transparent;color:var(--ink);border-radius:10px;padding:8px 14px;font:inherit;font-size:.86rem;cursor:pointer}',
    '.al-b:hover{border-color:#a58aff;background:rgba(138,99,224,.22)}',
    '.al-b.on{border-color:#e2a23c;box-shadow:0 0 0 1px #e2a23c}.al-b.on::after{content:"✓";color:#e2a23c}',
    '.al-over{outline:2px dashed #a58aff;outline-offset:3px}',
    '.al-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px;margin-top:10px;max-height:300px;overflow-y:auto;padding:2px}.al-grid:empty{display:none}',
    '.al-tile{position:relative;aspect-ratio:1;border:2px solid var(--line);border-radius:10px;overflow:hidden;background:#000;cursor:pointer;padding:0}',
    '.al-tile:hover{border-color:#a58aff}.al-tile.on{border-color:#e2a23c}.al-tile img,.al-tile video{width:100%;height:100%;object-fit:contain;pointer-events:none}',
    '.al-tile:not(.on) img,.al-tile:not(.on) video{opacity:.35}',
    '.al-tile b{position:absolute;left:4px;top:4px;width:20px;height:20px;border-radius:6px;border:1.5px solid #fff;background:rgba(0,0,0,.6);color:#1a1306;font-size:.8rem;line-height:18px;text-align:center}.al-tile.on b{background:#e2a23c;border-color:#e2a23c}',
    '.al-tile i{position:absolute;right:3px;top:3px;width:20px;height:20px;border-radius:50%;background:rgba(0,0,0,.75);color:#fff;font-style:normal;font-size:.8rem;line-height:20px;text-align:center}.al-tile i:hover{background:#c0392b}',
    '.al-tile span{position:absolute;left:3px;bottom:2px;font-size:.66rem;background:rgba(0,0,0,.7);color:#fff;border-radius:4px;padding:0 4px}',
    '.al-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}.al-bar[hidden]{display:none}.al-bar small{margin-left:auto;color:var(--ink-dim)}',
    '#df-md-drive-field .al-b{margin-top:8px}',
    '.al-stage{position:relative;overflow:hidden;background:#000;border:1px solid var(--line);border-radius:12px;margin:0 auto;width:100%;aspect-ratio:16/9}',
    '.al-stage.tall{width:min(100%,300px);aspect-ratio:9/16}',
    '.al-strip{position:absolute;left:0;top:0;height:100%;will-change:transform}',
    '.al-cell{position:absolute;top:50%;transform:translateY(-50%);display:block}.al-cell img,.al-cell video{display:block;width:100%;height:100%}',
    '.al-stage.흑백 .al-cell img,.al-stage.흑백 .al-cell video{filter:grayscale(1)}.al-stage.세피아 .al-cell img,.al-stage.세피아 .al-cell video{filter:sepia(.85)}',
    '.al-title{position:absolute;top:50%;transform:translateY(-50%);display:flex;align-items:center;justify-content:center;text-align:center;color:#f4efe6;padding:0 12px;box-sizing:border-box;word-break:keep-all}',
    '.al-empty[hidden]{display:none!important}.al-empty{position:absolute;inset:0;display:grid;place-items:center;color:var(--ink-dim);font-size:.86rem;text-align:center;padding:20px}',
    '.al-ctl{display:flex;gap:10px;align-items:center;margin-top:10px}.al-ctl input[type=range]{flex:1;min-width:0}.al-time{font-variant-numeric:tabular-nums;font-size:.82rem;color:var(--ink-dim)}',
    '.al-thumbs{margin-top:10px;display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px}',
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
      if (it.src === 'drive') n.referrerPolicy = 'no-referrer';
      n.src = it.url;
    });
  }
  function add(files) {
    var all = Array.prototype.slice.call(files);
    var list = all.filter(function (f) { return /^(image|video)\//.test(f.type); });
    var room = MAX - S.items.length, over = list.length - room;
    list = list.slice(0, Math.max(0, room));
    var bad = all.filter(function (f) { return !/^(image|video)\//.test(f.type); }).length;
    Promise.all(list.map(function (f) {
      var it = { id: ++S.seq, src: 'local', name: f.name, video: /^video\//.test(f.type), url: URL.createObjectURL(f), title: '', at: 0 };
      return shotAt(f).then(function (at) { it.at = at; return load(it); }).then(function (good) { if (good) return it; bad++; URL.revokeObjectURL(it.url); return null; });
    })).then(function (got) {
      S.items = S.items.concat(got.filter(Boolean));
      S.msg = (over > 0 ? MAX + '개까지만 넣었어요. ' : '') + (bad ? '열 수 없는 파일 ' + bad + '개는 뺐어요. 아이폰 HEIC 사진은 JPG로 바꿔 주세요.' : '');
      draw();
    });
  }

  // ── 드라이브 폴더 ──
  var folderId = function (v) { var m = /drive\.google\.com\/\S*(?:folders\/|id=)([A-Za-z0-9_-]{10,})/.exec(v || ''); return m ? m[1] : ''; };
  function dropDrive() { S.items = S.items.filter(function (i) { return i.src !== 'drive'; }); }
  function loadDrive(force) {
    var inp = document.getElementById('df-driveLink'), id = folderId(inp ? inp.value.trim() : '');
    if (id === D.id && !force) return;
    var seq = ++D.seq; D.id = id; dropDrive();
    if (!id) { D.state = ''; D.msg = ''; draw(); return; }
    D.state = 'loading'; D.msg = '폴더를 불러오는 중이에요…'; draw();
    var token = window.__rwAI && window.__rwAI.token && window.__rwAI.token();
    var whole = function (why) { if (D.seq !== seq) return; D.state = 'whole'; D.msg = why + ' 폴더 안의 자료를 모두 써요.'; draw(); };
    if (!token) return whole('로그인하면 폴더 안을 볼 수 있어요. 지금은');
    fetch(LIST_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token, folderId: id }) })
      .then(function (r) { return r.json().then(function (d) { if (typeof d.ok !== 'boolean') throw new Error('shape'); return d; }); })
      .then(function (d) {
        if (D.seq !== seq) return;
        if (!d.ok) { D.state = 'error'; D.msg = d.error || '폴더를 열 수 없어요.'; draw(); return; }
        var files = (d.files || []).slice(0, Math.max(0, MAX - S.items.length));
        if ((d.files || []).length && !files.length) { D.state = 'error'; D.msg = MAX + '개가 이미 찼어요. 올린 파일을 지우고 다시 불러와 주세요.'; draw(); return; }
        return Promise.all(files.map(function (f) {
          var it = { id: ++S.seq, src: 'drive', name: f.name, video: false, isVideo: f.type === 'video', url: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(f.id) + '&sz=w1600', title: '', at: f.takenAt ? Date.parse(f.takenAt) || 0 : 0 };
          return load(it).then(function (good) { return good ? it : null; });
        })).then(function (got) {
          if (D.seq !== seq) return;
          got = got.filter(Boolean);
          if (!got.length && files.length) return whole('작은 그림을 불러오지 못했어요. 지금은');
          S.items = S.items.concat(got);
          D.state = got.length ? 'ok' : 'error';
          D.msg = got.length ? (d.more || got.length < (d.files || []).length ? '일부만 불러왔어요.' : '') : '폴더에서 볼 수 있는 사진·영상이 없어요.';
          draw();
        });
      })
      .catch(function () { whole('폴더 안 목록을 아직 볼 수 없어요. 지금은'); });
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
    var list = sel();
    var gap = Math.max(4, W * th.여백), x = 0, t = 0;
    var key = function (tt, pos) { P.keys.push([tt, pos]); };
    list.forEach(function (it, i) {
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
    var v = list.filter(function (i) { return i.video || i.isVideo; }).length;
    ui.len.textContent = list.length ? mmss(t) : '0:00';
    ui.count.textContent = '사진 ' + (list.length - v) + ' · 영상 ' + v;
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
    if (on && !sel().length) return;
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

  // ── 자료 칸(고르기·빼기) · 순서 줄 ──
  var at = function (id) { return S.items.findIndex(function (i) { return i.id === id; }); };
  function move(from, to) { if (from < 0 || to < 0 || from === to) return; S.items.splice(to, 0, S.items.splice(from, 1)[0]); draw(); }
  function media(it) {
    var m = document.createElement(it.video ? 'video' : 'img');
    if (it.src === 'drive') m.referrerPolicy = 'no-referrer';
    m.src = it.video ? it.url + '#t=0.1' : it.url;
    if (it.video) { m.muted = true; m.preload = 'metadata'; } else m.alt = it.name;
    return m;
  }
  function tiles(box, src) {
    box.textContent = '';
    S.items.filter(function (i) { return i.src === src; }).forEach(function (it) {
      var b = el('<button type="button" class="al-tile' + (it.off ? '' : ' on') + '" aria-pressed="' + !it.off + '"><b>' + (it.off ? '' : '✓') + '</b></button>');
      b.insertBefore(media(it), b.firstChild); b.title = it.name;
      if (it.video || it.isVideo) b.appendChild(el('<span>영상</span>'));
      if (src === 'local') b.appendChild(el('<i aria-label="지우기">×</i>'));
      b.addEventListener('click', function (e) {
        play(false);
        if (e.target.tagName === 'I') { S.items.splice(at(it.id), 1); URL.revokeObjectURL(it.url); } else it.off = !it.off;
        if (S.sel === it.id && (it.off || at(it.id) < 0)) S.sel = null;
        draw();
      });
      box.appendChild(b);
    });
  }
  function bulk(bar, src) {
    var all = S.items.filter(function (i) { return i.src === src; });
    bar.hidden = !all.length;
    bar.querySelector('small').textContent = all.filter(function (i) { return !i.off; }).length + ' / ' + all.length + '개 고름';
  }
  function thumbs() {
    ui.thumbs.textContent = '';
    var list = sel();
    list.forEach(function (it, i) {
      var b = el('<div class="al-th" draggable="true" tabindex="0" role="button"><span></span></div>');
      b.insertBefore(media(it), b.firstChild);
      b.querySelector('span').textContent = (i + 1) + (it.video || it.isVideo ? ' 영상' : '') + (it.title ? ' · 소제목' : '');
      b.classList.toggle('on', S.sel === it.id);
      b.title = it.name;
      b.addEventListener('click', function () {
        S.sel = it.id; var c = P.cells[i]; play(false); if (c) { S.t = c.from != null ? c.from : (P.keys.find(function (k) { return k[1] === c.mid; }) || [0])[0]; paint(true); } thumbs();
      });
      b.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' && i > 0) move(at(it.id), at(list[i - 1].id)); else if (e.key === 'ArrowRight' && i < list.length - 1) move(at(it.id), at(list[i + 1].id)); else if (e.key === 'Enter') b.click(); });
      b.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/x-al', String(it.id)); e.dataTransfer.effectAllowed = 'move'; });
      b.addEventListener('dragover', function (e) { e.preventDefault(); });
      b.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); var id = +e.dataTransfer.getData('text/x-al'); if (id) move(at(id), at(it.id)); });
      ui.thumbs.appendChild(b);
    });
    var cur = S.items[at(S.sel)];
    ui.selbox.hidden = !cur;
    if (cur && document.activeElement !== ui.title) ui.title.value = cur.title;
  }
  function draw() {
    if (!root) return;
    tiles(ui.localgrid, 'local'); tiles(ui.drivegrid, 'drive');
    bulk(ui.localbar, 'local'); bulk(ui.drivebar, 'drive');
    ui.drivemsg.textContent = D.msg;
    ui.preview.hidden = !sel().length;
    layout(); thumbs();
    ui.drivemsg.dispatchEvent(new Event('change', { bubbles: true }));   // 마법사가 「다음」 버튼을 다시 판단한다
  }

  function build(host) {
    var head = function (i, t, hint) { return '<div class="df-h"><span class="hi"><svg viewBox="0 0 24 24" aria-hidden="true">' + i + '</svg></span><span>' + t + '</span>' + (hint || '') + '</div>'; };
    var card = function (id, inner) { return el('<div class="df-field df-blk nc-card" data-pw="2" id="' + id + '">' + inner + '</div>'); };
    var bar = function (id) { return '<div class="al-bar" id="' + id + '" hidden><button type="button" class="al-b" data-all="1">모두 고르기</button><button type="button" class="al-b" data-all="0">모두 빼기</button><small></small></div>'; };
    var sv = function (d) { return '<i class="mi" aria-hidden="true"><svg viewBox="0 0 24 24">' + d + '</svg></i>'; };
    var len = card('al-root', head(I.clock, '영상 길이') + '<span class="df-h-opt">사진 한 장 3초 ~ 9초</span>'
      + '<div class="df-sublab">' + sv('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>') + '<span>빠른 선택</span></div>'
      + '<div class="len-chips" id="al-chips">' + [4, 5, 6, 8].map(function (n) { return '<button type="button" class="len-chip" data-s="' + n + '">' + n + '초</button>'; }).join('') + '</div>'
      + '<div class="yd-inrow"><div class="df-sublab">' + sv('<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>') + '<span>직접 입력</span></div><div class="len-read">총 <b id="al-len">0:00</b> <span class="len-sub" id="al-count"></span></div></div>'
      + '<div class="rwctl"><input type="range" id="al-sec" min="3" max="9" step="0.5" aria-label="사진 한 장 보이는 시간"></div>'
      + '<div class="len-pick"><div class="len-box"><button type="button" data-d="-0.5" aria-label="0.5초 줄이기">−</button><input type="number" id="al-secn" inputmode="decimal" min="3" max="9" step="0.5" aria-label="초"><button type="button" data-d="0.5" aria-label="0.5초 늘리기">＋</button></div><span class="len-unit">초</span></div>'
      + '<p class="df-hint" id="al-secnote">사진 한 장이 보이는 시간이에요. 영상은 끝까지 재생돼요.</p>');
    var photo = card('al-photo', head(I.photo, '내 사진·영상', '<span class="cmb-hint">선택 · 최대 ' + MAX + '개</span>')
      + '<p class="df-hint">올린 순서대로 영상에 나와요. 눌러서 고르고 빼요. 내 컴퓨터 자료는 지금 미리보기만 되고, 신청은 드라이브 폴더로 해 주세요.</p>'
      + '<button type="button" class="mm-pick" id="al-pick">내 컴퓨터에서 올리기</button><input type="file" id="al-file" accept="image/*,video/*" multiple hidden>'
      + '<p class="df-hint">사진·영상 · 최대 ' + MAX + '개 · 이 칸에 끌어다 놓아도 돼요</p><p class="al-note" id="al-note" role="status"></p>'
      + bar('al-localbar') + '<div class="al-grid" id="al-localgrid"></div>');
    var preview = card('al-preview', head(I.frame, '파노라마 미리보기')
      + '<div class="al-stage" id="al-stage"><div class="al-strip" id="al-strip"></div></div>'
      + '<div class="al-ctl"><button type="button" class="al-b" id="al-play">' + ico(I.play) + '재생</button><input type="range" id="al-seek" min="0" max="1" step="0.1" value="0" aria-label="재생 위치"><span class="al-time" id="al-time">0:00 / 0:00</span></div>'
      + '<div class="al-bar"><div class="al-row" id="al-color">' + ['원본', '흑백', '세피아'].map(function (c) { return '<button type="button" class="al-b" data-c="' + c + '">' + ico(I.color) + c + '</button>'; }).join('') + '</div><button type="button" class="al-b" id="al-bydate">' + ico(I.date) + '촬영 날짜순</button></div>'
      + '<div class="al-thumbs" id="al-thumbs"></div>'
      + '<div class="al-sel" id="al-selbox" hidden>' + ico(I.text) + '<input type="text" class="al-in" id="al-title" maxlength="20" placeholder="이 사진 앞에 넣을 소제목 (예: 어린 시절)"></div>'
      + '<p class="al-note">아래 줄에서 끌어서 순서를 바꿔요.</p>');
    var drive = host.querySelector('#df-md-drive-field');
    host.insertBefore(len, drive); host.insertBefore(photo, drive); host.insertBefore(preview, drive.nextSibling);
    root = len;
    var q = function (s) { return host.querySelector(s); };
    ['stage', 'strip', 'seek', 'time', 'play', 'thumbs', 'selbox', 'title', 'note', 'len', 'count', 'sec', 'secn', 'file', 'localbar', 'localgrid', 'drivebar', 'drivegrid', 'drivemsg', 'preview'].forEach(function (k) { ui[k] = q('#al-' + k); });
    q('#al-pick').addEventListener('click', function () { ui.file.click(); });
    ui.file.addEventListener('change', function (e) { e.stopPropagation(); add(ui.file.files); ui.file.value = ''; });
    var hasFiles = function (e) { return Array.prototype.indexOf.call((e.dataTransfer && e.dataTransfer.types) || [], 'Files') >= 0; };
    host.addEventListener('dragover', function (e) { if (hasFiles(e) && !host.querySelector('#al-root').classList.contains('df-hide')) { e.preventDefault(); photo.classList.add('al-over'); } });
    host.addEventListener('dragleave', function (e) { if (!host.contains(e.relatedTarget)) photo.classList.remove('al-over'); });
    host.addEventListener('drop', function (e) { photo.classList.remove('al-over'); if (hasFiles(e)) { e.preventDefault(); add(e.dataTransfer.files); } });
    [[ui.localbar, 'local'], [ui.drivebar, 'drive']].forEach(function (p) {
      p[0].addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; play(false); S.items.forEach(function (i) { if (i.src === p[1]) i.off = b.dataset.all === '0'; }); draw(); });
    });
    var inp = q('#df-driveLink'), tm = 0;
    inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { loadDrive(); }, 500); });
    q('#al-driveload').addEventListener('click', function () { loadDrive(true); });
    var showSec = function () {
      ui.sec.value = ui.secn.value = String(S.sec); ui.sec.style.setProperty('--p', (S.sec - 3) / 6);
      q('#al-chips').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', +b.dataset.s === S.sec); b.setAttribute('aria-pressed', String(+b.dataset.s === S.sec)); });
    };
    var setSec = function (v) { play(false); if (isFinite(v)) S.sec = Math.max(3, Math.min(9, Math.round(v * 2) / 2)); showSec(); layout(); };
    showSec();
    ui.sec.addEventListener('input', function () { setSec(+ui.sec.value); });
    ui.secn.addEventListener('change', function (e) { e.stopPropagation(); setSec(parseFloat(ui.secn.value)); });
    len.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setSec(b.dataset.s ? +b.dataset.s : S.sec + +b.dataset.d); });
    ui.play.addEventListener('click', function () { play(!S.play); });
    ui.seek.addEventListener('input', function () { play(false); S.t = +ui.seek.value; paint(true); });
    var colors = function () { q('#al-color').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === S.color); b.setAttribute('aria-pressed', String(b.dataset.c === S.color)); }); };
    colors();
    q('#al-color').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.color = b.dataset.c; colors(); ui.stage.classList.remove('원본', '흑백', '세피아'); ui.stage.classList.add(S.color); });
    q('#al-bydate').addEventListener('click', function () { play(false); S.items.sort(function (a, b) { return a.at - b.at; }); S.t = 0; draw(); });
    ui.title.addEventListener('input', function (e) { e.stopPropagation(); var cur = S.items[at(S.sel)]; if (!cur) return; cur.title = ui.title.value.trim(); play(false); layout();
      var i = sel().indexOf(cur), th = ui.thumbs.children[i]; if (th) th.querySelector('span').textContent = (i + 1) + (cur.video || cur.isVideo ? ' 영상' : '') + (cur.title ? ' · 소제목' : ''); });
    if (window.ResizeObserver) new ResizeObserver(function () { if (ui.stage.clientWidth !== P.W || ui.stage.clientHeight !== P.H) layout(); }).observe(ui.stage);
    draw(); loadDrive();
  }

  // 마법사(new.html)가 쓰는 값: 고른 자료 수 · 막힌 이유 · 아직 만들 수 없는 이유
  window.RWAlbum = {
    count: function () { var v = document.getElementById('df-driveLink'), same = folderId(v ? v.value : '') === D.id; return sel().filter(function (i) { return same || i.src !== 'drive'; }).length + (D.state === 'whole' && same ? 1 : 0); },
    driveMsg: function () { return D.state === 'error' || D.state === 'loading' ? D.msg : ''; },
    summary: function () { var n = sel().length; return (n ? '고른 사진·영상 ' + n + '개' : '') + (D.state === 'whole' ? (n ? ' + ' : '') + '드라이브 폴더 전체' : ''); },
    cannotSubmit: function () {
      var v = document.getElementById('df-driveLink');
      if (sel().some(function (i) { return i.src === 'local'; })) return '내 컴퓨터에서 고른 자료로 만드는 기능은 아직 연결 전이에요. 지금 신청하려면 드라이브 폴더 자료만 골라 주세요.';
      if (!folderId(v ? v.value : '')) return '지금은 구글 드라이브 폴더로만 신청할 수 있어요. 폴더 링크를 넣어 주세요.';
      if (S.items.some(function (i) { return i.src === 'drive' && i.off; })) return '폴더에서 일부만 골라 만드는 기능은 아직 연결 전이에요. 모두 고르거나, 쓸 파일만 담은 폴더 링크를 넣어 주세요.';
      return '';
    }
  };

  // 영상 모양은 1단계의 기존 카드(df-mdForm)를 따른다
  function readForm() {
    var r = document.querySelector('input[name="df-mdForm"]:checked'), f = r ? r.value : '쇼츠';
    if (f !== S.form) { S.form = f; play(false); layout(); }
  }
  document.addEventListener('change', function (e) { if (e.target && e.target.name === 'df-mdForm') readForm(); });

  function sync() {
    var fields = document.getElementById('df-fields'); if (!fields) return;
    var on = type() === '내자료' && fields.classList.contains('pw-on');
    if (on) {
      if (!document.getElementById('al-style')) { var st = document.createElement('style'); st.id = 'al-style'; st.textContent = CSS; document.head.appendChild(st); }
      var host = fields.querySelector('.df-mymedia');
      if (host && !host.querySelector('#al-root')) build(host);
      readForm();
    }
    ['#al-root', '#al-photo', '#al-preview'].forEach(function (s) { var r = fields.querySelector(s); if (r && r.classList.contains('df-hide') === on) r.classList.toggle('df-hide', !on); });
    if (S.play && !(on && fields.dataset.pwstep === '2')) play(false);
  }
  var queued = 0;
  var soon = function () { if (!queued) queued = requestAnimationFrame(function () { queued = 0; sync(); }); };
  new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-pwstep'] });

})();
