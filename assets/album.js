// 「내 미디어」 2단계(자료 고르기) · 3단계(파노라마 미리보기 · 예상 길이). 설계: 본부 docs/내미디어_설계_v1.md
// 카드 모양은 야담 2단계와 같은 기존 명함카드(nc-card). 내 컴퓨터 파일은 미리 보기만 하고(올리지 않음),
// 드라이브 폴더는 목록·작은 그림만 불러온다. 6단계 꾸미기 창은 album-editor.js. 신청 데이터(payload)에는 아무것도 넣지 않는다.
(function () {
  'use strict';
  var MAX = 200;
  // 테마·디자인은 여기 한 곳에 (지금은 추모 파노라마만. 다른 테마는 화면 확정 뒤 추가)
  var THEMES = { 추모: { 이름: '추모 파노라마', 바탕: '#000000', 여백: 0.035, 초: 3, 글꼴: "'Nanum Myeongjo','Noto Serif KR',serif", 전환: '흐름' } };
  var S = { form: '쇼츠', items: [], sec: THEMES.추모.초, color: '원본', sel: null, t: 0, play: false, last: 0, seq: 0, msg: '', theme: '추모' };
  var LIST_URL = 'https://bald-buffalo.pikapod.net/webhook/drive-list';
  var D = { id: '', state: '', msg: '', seq: 0 };   // 드라이브: state = '' | loading | ok | whole(목록을 못 봐 폴더 전체) | error
  var sel = function () { return S.items.filter(function (i) { return !i.off; }); };
  var root = null, ui = {};
  // 장면 목록(shared/album-model.js): 소제목·멘트·꾸민 값은 모두 여기 한 곳. 폴더를 다시 불러와도 주소로 이어져 남는다
  var M = window.RWAlbumModel; S.al = M.새앨범();
  var 앨범 = function () { ['title', 'ending'].forEach(function (k) { var e = input(k === 'title' ? 'df-mdTitle' : 'df-mdEnding'); S.al[k] = e ? e.value.trim() : ''; }); return S.al; };
  var 시간표 = function () { return M.시간표(앨범(), sel(), S.sec); };
  var 장면줄 = function () { return 시간표().rows.filter(function (r) { return r.kind === 'item'; }); };
  var 장면 = function (it) { return M.장면찾기(S.al, it.id); };
  var 글있음 = function (sc) { return !!(sc && (sc.tt || sc.ct)); };
  // 자료를 추가·빼기·순서 바꾸기 하면 꾸미기 창이 고치는 중인 사본에도 똑같이 한다
  function 양쪽(f) { f(S.al); var d = E() && E().draft(); if (d) f(d); }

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
    pen: '<path d="M4 20l1-4L16 5l3 3L8 19z M14 7l3 3"/>',
    play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M8 5v14M16 5v14"/>'
  };

  var CSS = [
    '.al-i{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '.al-row{display:flex;gap:8px;flex-wrap:wrap}',
    '.al-b{display:inline-flex;align-items:center;gap:7px;border:1.5px solid var(--line);background:transparent;color:var(--ink);border-radius:10px;padding:8px 14px;font:inherit;font-size:.86rem;cursor:pointer}',
    '.al-b:hover{border-color:#a58aff;background:rgba(138,99,224,.22)}',
    '.al-b.on{border-color:#e2a23c;box-shadow:0 0 0 1px #e2a23c}.al-b.on::after{content:"✓";color:#e2a23c}',
    '#al-root[hidden]{display:none!important}.al-lenrow{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;margin:6px 0 8px}.al-lenrow b{font-size:1.2rem}.df-mypv:not(.al-long) #al-preview>.df-h{display:none}.al-lenrow span{color:var(--ink-dim);font-size:.86rem}',
    '#al-sec{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;flex:1 1 100%}#df-fields #al-sec .len-chip{padding-left:0;padding-right:0;min-width:0}',
    '.al-lenbar{border:1px solid var(--line);border-radius:7px;padding:12px 14px}.al-lenbar div{height:18px;border-radius:4px;background:rgba(127,127,127,.25);overflow:hidden}.al-lenbar i{display:block;height:100%;width:0;background:#ffb347}',
    '.al-ticks{display:flex;justify-content:space-between;color:var(--ink-faint);font-size:.74rem;margin:6px 2px 0}',
    '.al-over{outline:2px dashed #a58aff;outline-offset:3px}',
    '.al-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px;margin-top:10px;max-height:300px;overflow-y:auto;padding:2px}.al-grid:empty{display:none}',
    '.al-tile{position:relative;aspect-ratio:1;border:2px solid var(--line);border-radius:10px;overflow:hidden;background:#000;cursor:pointer;padding:0}',
    '.al-tile:hover{border-color:#a58aff}.al-tile.on{border-color:#e2a23c}.al-tile img,.al-tile video{width:100%;height:100%;object-fit:contain;pointer-events:none}',
    '.al-tile:not(.on) img,.al-tile:not(.on) video{opacity:.35}',
    '.al-tile b{position:absolute;left:4px;top:4px;min-width:20px;height:20px;padding:0 2px;border-radius:6px;border:1.5px solid #fff;background:rgba(0,0,0,.6);color:#1a1306;font-size:.8rem;line-height:18px;text-align:center}.al-tile.on b{background:#e2a23c;border-color:#e2a23c}',
    '.al-tile i{position:absolute;right:3px;top:3px;width:20px;height:20px;border-radius:50%;background:rgba(0,0,0,.75);color:#fff;font-style:normal;font-size:.8rem;line-height:20px;text-align:center}.al-tile i:hover{background:#c0392b}',
    '.al-tile span{position:absolute;left:3px;bottom:2px;font-size:.66rem;background:rgba(0,0,0,.7);color:#fff;border-radius:4px;padding:0 4px}',
    '.al-cap{position:absolute;left:50%;transform:translateX(-50%);width:max(100%,9em);box-sizing:border-box;bottom:0;padding:6px 8px;text-shadow:0 1px 3px #000,0 0 8px #000;text-align:center;color:#f4efe6;line-height:1.3;word-break:keep-all;overflow-wrap:anywhere}',
    '.al-pop{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.4);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);display:grid;place-items:center;padding:16px}.al-box{width:min(560px,100%);max-height:100%;overflow-y:auto;background:linear-gradient(rgba(242,193,78,.2),rgba(242,193,78,.2)),rgba(22,22,24,.62);border:2px solid rgba(242,193,78,.65);border-radius:14px;padding:14px}',
    'html[data-theme="light"] .al-box{background:#fff8e6}html[data-theme="light"] .al-box .al-in{background:#fff;color:#111}',
    '.al-head{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid rgba(242,193,78,.35)}.al-head svg{color:#f2c14e}html[data-theme="light"] .al-head svg{color:#9a6b00}',
    '.al-big{height:min(34vh,300px);background:#000;border-radius:10px}.al-big img,.al-big video{width:100%;height:100%;object-fit:contain}.al-box .al-in{display:block;width:100%;box-sizing:border-box;margin-top:4px}.al-box .al-bar small{margin:0 auto}.al-box .al-in{background:#000;color:#fff;border:1px solid rgba(242,193,78,.45);border-radius:8px;padding:9px 11px}.al-box .al-in:focus{outline:2px solid #f2c14e;outline-offset:0;border-color:#f2c14e;box-shadow:none}.al-box .al-b[data-go="0"]{background:#f2c14e;border-color:#f2c14e;color:#1a1400;font-weight:700}',
    '.al-lab small{color:var(--ink-dim)}.al-ex{margin:10px auto 0;width:min(220px,100%);text-align:center}.al-ex svg{display:block;width:100%}.al-ex figcaption{font-size:.76rem;color:var(--ink-dim);margin-top:4px}',
    '.al-lab{display:flex;gap:7px;align-items:center;margin-top:10px;font-size:.86rem}',
    '.al-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}.al-bar[hidden]{display:none}.al-bar small{margin-left:auto;color:var(--ink-dim)}',
    '#df-md-drive-field .al-b{margin-top:8px}',
    '#df-fields #al-photo .df-h{flex-wrap:wrap;align-items:center}#df-fields #al-photo .df-h .mm-pick{margin:0 0 0 auto;width:auto}',
    '.al-foot{display:flex;justify-content:space-between;gap:6px 16px;flex-wrap:wrap;font-size:.78rem;color:var(--ink-dim);opacity:.8;margin-top:12px}',
    '.al-stage{position:relative;overflow:hidden;background:#000;border:1px solid var(--line);border-radius:12px;margin:0 auto;width:100%;aspect-ratio:16/9}',
    '.al-stage.tall{width:min(100%,300px);aspect-ratio:9/16}',
    '.al-strip{position:absolute;left:0;top:0;height:100%;will-change:transform}',
    '.al-cell{position:absolute;top:50%;transform:translateY(-50%);display:block}.al-cell img,.al-cell video{display:block;width:100%;height:100%}',
    '.al-stage.흑백 .al-cell img,.al-stage.흑백 .al-cell video{filter:grayscale(1)}.al-stage.세피아 .al-cell img,.al-stage.세피아 .al-cell video{filter:sepia(.85)}',
    '.al-title{position:absolute;left:50%;transform:translateX(-50%);width:max(100%,9em);box-sizing:border-box;top:0;padding:6px 8px;text-align:center;color:#f4efe6;line-height:1.3;text-shadow:0 1px 3px #000,0 0 8px #000;word-break:keep-all;overflow-wrap:anywhere}',
    '.al-empty[hidden]{display:none!important}.al-empty{position:absolute;inset:0;display:grid;place-items:center;color:var(--ink-dim);font-size:.86rem;text-align:center;padding:20px}',
    '.al-ctl{display:flex;gap:10px;align-items:center;margin-top:10px}.al-ctl input[type=range]{flex:1;min-width:0}.al-time{font-variant-numeric:tabular-nums;font-size:.82rem;color:var(--ink-dim)}',
    '.al-thumbs{margin-top:10px;display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px}',
    '.al-th{position:relative;flex:none;width:88px;height:66px;border:2px solid transparent;border-radius:8px;overflow:hidden;background:#111;cursor:grab;padding:0}',
    '.al-th:hover{border-color:#a58aff}.al-th.on{border-color:#e2a23c}.al-th img,.al-th video{width:100%;height:100%;object-fit:contain;pointer-events:none}',
    '.al-th span{position:absolute;left:3px;bottom:2px;font-size:.68rem;background:rgba(0,0,0,.7);color:#fff;border-radius:4px;padding:0 4px}',
    '.al-th i{position:absolute;right:2px;top:2px;width:20px;height:20px;border-radius:50%;background:rgba(0,0,0,.75);color:#fff;font-style:normal;font-size:.8rem;line-height:20px;text-align:center;cursor:pointer}.al-th i:hover{background:#c0392b}',
    '.al-in{flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);padding:9px 12px;font:inherit}',
    '.al-note{font-size:.78rem;color:var(--ink-dim);margin:8px 0 0}',
    '.al-posstage{container-type:inline-size;margin:12px -6px 0}'
    // 휴대폰 한 대를 세우거나 눕힌다: 긴 쪽 L · 짧은 쪽 S 는 쇼츠·롱폼이 같고, 눕힌 것은 세운 높이의 가운데
    + '.al-phone{--L:min(100cqw - 4px,480px);--S:calc((var(--L) - 20px) * 9 / 16 + 20px);box-sizing:border-box;width:var(--L);height:var(--S);margin:calc((var(--L) - var(--S)) / 2) auto;padding:10px;border-radius:36px;background:#0a0908;box-shadow:0 0 0 1.5px #3a322b}.al-posstage.tall .al-phone{width:var(--S);height:var(--L);margin:0 auto}.al-screen{container-type:size;width:100%;height:100%;border-radius:27px;overflow:hidden;display:grid;place-items:center}.al-screen .ae-mini{border-radius:0}',
    '.al-posgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}',
    '.al-slist{max-height:420px;overflow-y:auto;display:grid;gap:8px;margin-top:8px;padding:2px}.al-sr{display:flex;gap:10px;align-items:flex-start}.al-sf{flex:1;min-width:0;display:grid;gap:6px}.al-sl{display:flex;gap:8px;align-items:center;margin:0}.al-sl>span{display:flex;gap:4px;align-items:center;flex:none;width:76px;font-size:.85rem;color:var(--ink-dim)}.al-sl .al-in{flex:1;min-width:0}',
    '.al-sth{position:relative;flex:none;width:88px;height:88px;padding:0;border:2px solid var(--line);border-radius:8px;overflow:hidden;background:#000;cursor:pointer}.al-sth:hover{border-color:#e2a23c}.al-sth img,.al-sth video{width:100%;height:100%;object-fit:contain;pointer-events:none}.al-sth span{position:absolute;left:3px;bottom:2px;font-size:.68rem;background:rgba(0,0,0,.7);color:#fff;border-radius:4px;padding:0 4px}'
  ].join('');

  // ── 촬영 날짜(JPEG EXIF DateTimeOriginal). 없으면 파일 수정 시각 ──
  function shotAt(f) {
    return f.slice(0, 131072).arrayBuffer().then(function (buf) {
      var s = new TextDecoder('latin1').decode(buf), m = /(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(s);
      return m && +m[1] > 1800 ? { at: new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime(), ok: true } : { at: f.lastModified, ok: false };
    }).catch(function () { return { at: f.lastModified, ok: false }; });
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
      var it = { id: ++S.seq, src: 'local', name: f.name, video: /^video\//.test(f.type), url: URL.createObjectURL(f), at: 0, file: f };
      return shotAt(f).then(function (d) { it.at = d.at; it.atOk = d.ok; return load(it); }).then(function (good) { if (good) return it; bad++; URL.revokeObjectURL(it.url); return null; });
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
          var it = { id: ++S.seq, src: 'drive', fid: f.id, dsec: f.sec || 0, dw: f.w || 0, dh: f.h || 0, name: f.name, video: false, isVideo: f.type === 'video', url: 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(f.id) + '&sz=w1600', at: f.takenAt ? Date.parse(f.takenAt) || 0 : 0, atOk: !!(f.takenAt && Date.parse(f.takenAt)) };
          return load(it).then(function (good) { return good ? it : null; });
        })).then(function (got) {
          if (D.seq !== seq) return;
          got = got.filter(Boolean);
          if (!got.length && files.length) return whole('작은 그림을 불러오지 못했어요. 지금은');
          S.items = S.items.concat(got);
          var 주소들 = (d.files || []).map(function (f) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(f.id) + '&sz=w1600'; });
          양쪽(function (al) { M.자료잇기(al, S.items, 주소들); });
          S.items = M.장면순서(S.al, S.items);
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
    if (!W || !H) { P.W = 0; return; }   // 안 보일 때 바뀐 내용은 다시 보일 때 그린다
    P.W = W; P.H = H; P.cells = []; P.keys = [];
    ui.strip.textContent = ''; st.style.background = th.바탕;
    st.className = 'al-stage ' + S.color + (S.form === '쇼츠' ? ' tall' : '');
    var T = 시간표(), 줄 = T.rows.filter(function (r) { return r.kind === 'item'; }), list = sel(), 앞 = T.rows[0] && T.rows[0].kind === 'start' ? T.rows[0].len : 0, 끝 = T.rows.filter(function (r) { return r.kind === 'end'; }).length * 3;
    var capped = 줄.some(function (r) { return r.sc.ct; });   // 멘트가 있으면 아래에 자리를 둔다
    var gap = Math.max(4, W * th.여백), x = 0;
    var key = function (tt, pos) { P.keys.push([tt, pos]); };
    // 미리보기 시간 = 시간표에서 시작 화면을 뺀 시간(장 제목 시간은 들어 있다). 여러 장 장면은 첫 사진에만 글이, 첫 사진(영상이 있으면 영상)에만 시간이 있다
    줄.forEach(function (r) { (r.its.length ? r.its : [null]).forEach(function (it, 째) {   // null = 사진 없이 글만 있는 장면
      var t = r.from - 앞, lk = E() && M.값(S.al, r.sc);
      var k = it && Math.min((H * 0.86) / it.h, (W * 0.94) / it.w, Math.max(1, H / 720)), w = it ? it.w * k : W * 0.7, h = it ? it.h * k : H * 0.86;
      var c = el('<div class="al-cell"></div>'); c.style.left = x + 'px'; c.style.width = w + 'px'; c.style.height = h + 'px'; var 겉 = it && (it.node.parentNode && ui.strip.contains(it.node) ? it.node.cloneNode() : it.node); if (겉) c.appendChild(겉); else c.style.background = lk ? window.RWAlbumScene.스타일[lk.st].bg : '#111';   // 같은 사진이 두 장면에 나오면 사본
      var fs = Math.max(11, Math.round(Math.min(W, H) * 0.045));   // 글자는 사진 안에: 소제목 = 상단 가운데, 멘트 = 하단 가운데 (영상 길이는 늘지 않는다)
      if (!째) [['al-title', r.sc.tt, fs * 1.3, 't'], ['al-cap', r.sc.ct, fs, 'c']].forEach(function (t) { if (!t[1]) return; var d = el('<div class="' + t[0] + '"></div>'), x = lk && lk[t[3]]; d.textContent = t[1]; d.style.cssText = 'font-family:' + (x ? window.RWAlbumScene.글꼴[x.font] : th.글꼴) + ';font-size:' + Math.round(t[2] * (x ? 1 + x.size / 60 : 1)) + 'px' + (x ? ';color:' + x.color + (x.bg ? ';background-color:' + x.bg : '') : ''); place(d, x ? x.pos : (t[3] === 't' ? 1 : 7)); c.appendChild(d); });
      ui.strip.appendChild(c);
      if (!it) { key(t + r.len / 2, x + w / 2 - W / 2); x += w + gap; return; }
      var mid = x + w / 2 - W / 2, cell = { it: it, node: 겉, mid: mid, from: null, to: null };
      if (r.영상 ? it !== r.영상 : 째) cell.from = Math.max(0, t + r.len / 2);   // 시간 없음. 작은 그림을 누르면 함께 나오는 장면으로
      else if (it.video) { var v = Math.max(1, it.dur); key(t + 1, mid); cell.from = t + 1; cell.to = t + 1 + v; key(cell.to, mid); }
      else key(t + r.len / 2, mid);
      P.cells.push(cell); x += w + gap;
    }); });
    var t = T.total - 앞 - 끝;
    P.total = t;
    if (P.keys.length) { key(t, P.keys[P.keys.length - 1][1]); P.keys.unshift([0, P.keys[0][1]]); }
    S.t = Math.min(S.t, t);
    var v = list.filter(function (i) { return i.video || i.isVideo; }).length;
    var all = 켜짐() ? 총초() : T.total;   // 시작 제목·끝 인사말 화면까지 (꾸미기 창과 같은 시간표). 신청할 수 있으면 드라이브 영상 길이까지
    var s = Math.round(all), max = [60, 300, 600, 1800].filter(function (m) { return all <= m; })[0] || Math.ceil(all / 600) * 600;   // 막대 끝은 길이에 맞춰 1·5·10·30분, 넘으면 10분 단위
    var n3 = max === 300 || max === 600 ? 5 : 3;   // 눈금 칸 수
    ui.len.textContent = (s >= 60 ? Math.floor(s / 60) + '분 ' : '') + (s % 60) + '초';
    ui.count.textContent = '사진 ' + (list.length - v) + '장 · 영상 ' + v + '개';
    ui.fill.style.width = (all / max * 100) + '%';
    ui.ticks.innerHTML = Array.apply(null, Array(n3 + 1)).map(function (_, n) { var v = Math.round(max * n / n3); return '<span>' + (v && v < 60 ? v + '초' : Math.round(v / 60) + '분') + '</span>'; }).join('');
    ui.note.textContent = S.msg;
    ui.sechint.hidden = !(capped && S.sec < 4);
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
      var v = c.node, inside = S.t >= c.from && S.t < c.to;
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
  function move(from, to) { if (from < 0 || to < 0 || from === to) return; S.items.splice(to, 0, S.items.splice(from, 1)[0]); 양쪽(function (al) { M.순서옮김(al, S.items, S.items[to].id); }); draw(); }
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
      var b = el('<button type="button" draggable="true" class="al-tile' + (it.off ? '' : ' on') + '" aria-pressed="' + !it.off + '"><b>' + (it.off ? '' : sel().indexOf(it) + 1) + '</b></button>');
      b.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/x-al', String(it.id)); e.dataTransfer.effectAllowed = 'move'; });
      b.addEventListener('dragover', function (e) { e.preventDefault(); });
      b.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); var id = +e.dataTransfer.getData('text/x-al'); if (id && at(id) >= 0 && S.items[at(id)].src === it.src) move(at(id), at(it.id)); });
      b.insertBefore(media(it), b.firstChild); b.title = it.name;
      if (it.video || it.isVideo) b.appendChild(el('<span>영상</span>'));
      if (src === 'local') b.appendChild(el('<i aria-label="지우기">×</i>'));
      b.addEventListener('click', function (e) {
        play(false);
        if (e.target.tagName === 'I') { S.items.splice(at(it.id), 1); 양쪽(function (al) { M.자료빼기(al, it.id); }); URL.revokeObjectURL(it.url); } else it.off = !it.off;
        if (S.sel === it.id && (it.off || at(it.id) < 0)) S.sel = null;
        draw();
      });
      box.appendChild(b);
    });
  }
  // 소제목·설명이 사진의 어디에 나오는지 보여 주는 작은 예시 (글 창 안)
  var EXAMPLE = '<figure class="al-ex"><svg viewBox="0 0 200 122" role="img" aria-label="예시: 소제목은 사진 위, 설명은 사진 아래"><rect width="200" height="122" rx="6" fill="#4a5a6a"/><circle cx="72" cy="62" r="13" fill="#c9a98a"/><path d="M54 100q18-34 36 0z" fill="#2f3a46"/><circle cx="130" cy="68" r="11" fill="#c9a98a"/><path d="M115 100q15-28 30 0z" fill="#6a4a4a"/><rect width="200" height="24" fill="#000" fill-opacity=".45"/><rect y="100" width="200" height="22" fill="#000" fill-opacity=".45"/><g fill="#fff" text-anchor="middle"><text x="100" y="17" font-size="13">어린 시절</text><text x="100" y="115" font-size="10">마당에서 동생과</text></g></svg><figcaption>예시 · 위 = 소제목, 아래 = 설명</figcaption></figure>';
  // 글 창: 큰 사진 + 소제목·설명 두 칸 + 예시 그림. 이전·다음으로 고른 자료를 이어서 쓴다(화면은 길어지지 않는다)
  function caption(id) {
    var list = sel(), i = list.findIndex(function (x) { return x.id === id; });
    if (i < 0) return;
    var pop = el('<div class="al-pop" role="dialog" aria-modal="true" aria-label="장면 꾸미기"><div class="al-box"><div class="al-head"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="M3 17l5-5 4 4 2-2 4 4"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L15 12l-3.5.5.5-3.5z"/></svg><span>장면 꾸미기</span></div><div class="al-big"></div><label class="al-lab">' + ico(I.text) + '소제목 <small>새 묶음이 시작될 때만</small></label><input type="text" class="al-in al-t" maxlength="20" placeholder="예: 어린 시절"><label class="al-lab">' + ico(I.pen) + '설명 <small>이 사진 설명</small></label><input type="text" class="al-in al-c" maxlength="40" placeholder="비워 두면 사진만 나와요">' + EXAMPLE + '<div class="al-bar al-mvbar"><span>순서</span><button type="button" class="al-b" data-mv="-1">◀ 앞으로</button><button type="button" class="al-b" data-mv="1">뒤로 ▶</button></div><div class="al-bar"><button type="button" class="al-b" data-go="-1">이전</button><small></small><button type="button" class="al-b" data-go="1">다음</button><button type="button" class="al-b" data-go="0">닫기</button></div></div></div>');
    var inp = pop.querySelector('.al-c'), tin = pop.querySelector('.al-t');
    var show = function () {
      var it = list[i], big = pop.querySelector('.al-big');
      big.textContent = ''; big.appendChild(media(it)); if (it.video) big.firstChild.controls = true;
      inp.value = (장면(it) || {}).ct || ''; tin.value = (장면(it) || {}).tt || ''; inp.disabled = tin.disabled = !장면(it); pop.querySelector('.al-bar small').textContent = (i + 1) + ' / ' + list.length;
      pop.querySelector('[data-go="-1"]').disabled = !i; pop.querySelector('[data-go="1"]').disabled = i === list.length - 1;
      pop.querySelector('[data-mv="-1"]').disabled = !i; pop.querySelector('[data-mv="1"]').disabled = i === list.length - 1;
      inp.focus();
    };
    var close = function () { document.removeEventListener('keydown', key); pop.remove(); draw(); };
    var go = function (n) { if (!n) return close(); i = Math.max(0, Math.min(list.length - 1, i + n)); show(); };
    var key = function (e) { if (e.key === 'Escape') close(); else if (e.key === 'Enter' && (e.target === inp || e.target === tin) && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); go(i === list.length - 1 ? 0 : 1); } };
    inp.addEventListener('input', function () { 장면(list[i]).ct = inp.value.trim(); });
    tin.addEventListener('input', function () { 장면(list[i]).tt = tin.value.trim(); });
    pop.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && b.dataset.mv) { var n = i + +b.dataset.mv; move(at(list[i].id), at(list[n].id)); list = sel(); i = n; show(); }
      else if (b) go(+b.dataset.go); else if (e.target === pop) close(); });
    document.addEventListener('keydown', key);
    document.body.appendChild(pop); show();
  }
  var caps = function () { return 장면줄().filter(function (r) { return r.sc.ct; }).length; };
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
      b.querySelector('span').textContent = (i + 1) + (it.video || it.isVideo ? ' 영상' : '') + ((장면(it) || {}).tt && 장면(it).p[0].i === it.id ? ' · 소제목' : '');
      b.classList.toggle('on', S.sel === it.id);
      b.title = it.name;
      if (list.length > 1) b.appendChild(el('<i aria-label="빼기">×</i>'));   // 마지막 하나는 뺄 수 없다
      b.addEventListener('click', function (e) {
        if (e.target.tagName === 'I') { play(false); it.off = true; if (S.sel === it.id) S.sel = null; draw(); return; }
        S.sel = it.id; var c = P.cells.filter(function (x) { return x.it === it; })[0]; play(false); if (c) { S.t = c.from != null ? c.from : (P.keys.find(function (k) { return k[1] === c.mid; }) || [0])[0]; paint(true); } thumbs();
      });
      b.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' && i > 0) move(at(it.id), at(list[i - 1].id)); else if (e.key === 'ArrowRight' && i < list.length - 1) move(at(it.id), at(list[i + 1].id)); else if (e.key === 'Enter') b.click(); });
      b.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/x-al', String(it.id)); e.dataTransfer.effectAllowed = 'move'; });
      b.addEventListener('dragover', function (e) { e.preventDefault(); });
      b.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); var id = +e.dataTransfer.getData('text/x-al'); if (id) move(at(id), at(it.id)); });
      ui.thumbs.appendChild(b);
    });
  }
  // 5단계 「화면 소제목·설명」: 장면의 글을 영상 순서대로 읽고 고친다(꾸미기와 같은 값). 사진 오른쪽에 두 칸
  function counted() { var n = 장면줄().length; ui.scount.textContent = n ? caps() + ' / ' + n + '장 작성' : ''; }
  function script() {
    var list = 장면줄(); ui.slist.textContent = ''; counted();
    if (!list.length) return ui.slist.appendChild(el('<p class="al-note">2단계에서 사진을 고르면 여기에 모여요.</p>'));
    list.forEach(function (r, i) {
      var it = r.it, sc = r.sc;
      var row = el('<div class="al-sr"><button type="button" class="al-sth" aria-label="' + (i + 1) + '번 장면 꾸미기" title="크게 보기"><span>' + (i + 1) + (!it ? ' 글' : it.video || it.isVideo ? ' 영상' : '') + '</span></button><div class="al-sf"></div></div>');
      var b = row.firstChild, box = row.lastChild, m = it && media(it);
      if (it) {
        if (!it.video) m.loading = 'lazy';
        b.insertBefore(m, b.firstChild);
        b.addEventListener('click', function () { play(false); caption(it.id); });
      } else { b.disabled = true; b.title = '글만 있는 장면'; b.style.cssText = 'cursor:default;border-color:var(--line)'; }
      [['title', 20, '소제목', 'tt', I.text], ['cap', 40, '설명', 'ct', I.pen]].forEach(function (f) {
        var inp = el('<input type="text" class="al-in" data-k="' + f[0] + '" maxlength="' + f[1] + '" aria-label="' + (i + 1) + '번 ' + f[2] + '" placeholder="' + (f[0] === 'cap' ? '사진 아래 설명 (비워도 돼요)' : '사진 위 소제목 (비워도 돼요)') + '">');
        inp.value = sc[f[3]];
        inp.addEventListener('input', function () { (S.al.tl.filter(function (e) { return e.id === sc.id; })[0] || 장면(it))[f[3]] = inp.value.trim(); counted(); });
        inp.addEventListener('change', function () { draw(true); });   // 목록은 다시 그리지 않는다(다음 칸의 커서 유지)
        var 줄칸 = el('<label class="al-sl"><span>' + ico(f[4]) + f[2] + '</span></label>'); 줄칸.appendChild(inp); box.appendChild(줄칸);
      });
      ui.slist.appendChild(row);
    });
  }
  // 3단계 파노라마의 글 자리(9칸)
  function place(d, n) {
    var r = Math.floor(n / 3);
    d.style.textAlign = ['left', 'center', 'right'][n % 3];
    d.style.top = r === 0 ? '0' : r === 1 ? '50%' : 'auto';
    d.style.bottom = r === 2 ? '0' : 'auto';
    d.style.transform = 'translate(-50%,' + (r === 1 ? '-50%' : '0') + ')';
  }
  // 6단계: 「영상 꾸미기」 카드 + 미리보기 한 장. 고르는 일은 꾸미기 창(album-editor.js)에서 한다
  var E = function () { return window.RWAlbumEditor; };
  // 꾸미기에서 기본 모양과 달라진 것이 있는지 (지금 고른 자료 기준)
  var changed = function () { return !!E() && sel().length > 0 && M.바뀜(앨범(), sel(), S.sec); };
  var summaryLine = function () { return (E() ? E().이름(S.al.all.st) : '') + (changed() ? '' : ' (기본)'); };
  function position() {
    var box = ui.posstage, T = 시간표(), 줄 = T.rows.filter(function (r) { return r.kind === 'item'; }), 볼 = 줄.filter(function (r) { return 글있음(r.sc); })[0] || 줄[0];
    box.textContent = ''; box.className = 'al-posstage' + (S.form === '쇼츠' ? ' tall' : '');
    ui.sum.textContent = summaryLine();
    ui.open.disabled = !볼;
    if (!볼) return box.appendChild(el('<p class="al-note">2단계에서 사진을 고르면 여기에 보여요.</p>'));
    if (!E()) return;
    E().assets();
    var c = el('<div class="ae-mini' + (S.form === '쇼츠' ? ' tall' : '') + '"></div>');
    c.innerHTML = E().still(S.al, sel(), T, 볼, { color: S.color, tall: S.form === '쇼츠' });
    var 폰 = el('<div class="al-phone"><div class="al-screen"></div></div>');
    폰.firstChild.appendChild(c);
    box.appendChild(폰);
  }
  var input = function (id) { return document.getElementById(id); };
  function openEditor() {
    if (!E() || !장면줄().length) return;
    play(false);
    E().open({
      marks: function () { return window.RWAlbumAIUI ? window.RWAlbumAIUI.표시() : {}; },
      items: sel, sec: S.sec, color: S.color, album: 앨범(), tall: S.form === '쇼츠',
      music: function () { var r = document.querySelector('input[name="df-ybgm"]:checked'), v = r ? r.value : ''; return v === '내음악' ? '내 음악' : /없/.test(v) ? '음악 없음' : '배경음악'; },
      musicFile: function () {   // 4단계에서 올린 내 음악(미리 듣기). 없으면 null
        var r = document.querySelector('input[name="df-ybgm"]:checked'), b = input('df-yd-music-up'), a = r && r.value === '내음악' && b && b.__au;
        return a && a.urls()[0] ? { url: a.urls()[0], name: a.names()[0] } : null;
      },
      add: function () { ui.file.click(); },
      move: function (from, to) { move(at(from), at(to)); },
      remove: function (id) { var it = S.items[at(id)]; if (it && sel().length > 1) { it.off = true; if (S.sel === id) S.sel = null; draw(); } },
      partial: function () { return S.items.some(function (i) { return i.src === 'drive' && i.off; }); },
      restore: function (id) { var it = S.items[at(id)]; if (it) { it.off = false; draw(); } },
      apply: function (r) {
        S.al = r;
        [['df-mdTitle', r.title], ['df-mdEnding', r.ending]].forEach(function (p) { var e = input(p[0]); if (e.value.trim() !== p[1]) { e.value = p[1]; e.dispatchEvent(new Event('input', { bubbles: true })); } });
        draw();
      }
    });
  }
  // AI 자동 편집(album-ai-ui.js)이 쓰는 값
  function 초칩() { ui.sec.querySelectorAll('button').forEach(function (x) { var on = +x.dataset.n === S.sec; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); }
  function 새앨범넣기(al, sec, 순서유지) {
    play(false); S.al = al; S.sec = sec; S.t = 0; 초칩();
    [['df-mdTitle', al.title], ['df-mdEnding', al.ending]].forEach(function (p) { var e = input(p[0]); if (e) e.value = p[1] || ''; });
    if (!순서유지) S.items = M.장면순서(S.al, S.items); draw();
    var e = input('df-mdTitle'); if (e) e.dispatchEvent(new Event('input', { bubbles: true }));
  }
  var AI = {
    list: sel, tall: function () { return S.form === '쇼츠'; }, 꾸미기: openEditor, 꾸몄나: changed,
    price: function (초) { var c = 설정(); return c && c.base != null && window.RWAlbumSubmit ? window.RWAlbumSubmit.가격(초, c) : 0; },
    snapshot: function () { return JSON.parse(JSON.stringify({ al: 앨범(), 순서: S.items.map(function (i) { return i.url; }), sec: S.sec })); },
    restore: function (v) {
      // 주소로 맞춘다: 드라이브 폴더를 다시 불러오면 번호(id)가 바뀐다
      var 자리 = function (i) { var n = v.순서.indexOf(i.url); return n < 0 ? v.순서.length : n; };
      S.items.sort(function (a, b) { return 자리(a) - 자리(b); });
      M.자료잇기(v.al, S.items);   // 먼저 이어야 새 번호의 장면·글이 남는다
      var 있음 = S.items.map(function (i) { return String(i.id); });
      Object.keys(v.al.url).forEach(function (k) { if (있음.indexOf(k) < 0) M.자료빼기(v.al, +k); });
      새앨범넣기(v.al, v.sec, true);
    },
    apply: 새앨범넣기,
    // 글이 하나도 없는 사진. 쓰면 5단계와 같은 값에 들어간다
    빈사진: function () {
      var 고객 = function (sc, k) { return !!(sc[k] || '').trim(); };   // 화면에 글이 보이면 빈 사진이 아니다
      return 장면줄().filter(function (r) { return r.it && !(r.it.video || r.it.isVideo) && !고객(r.sc, 'tt') && !고객(r.sc, 'ct'); }).map(function (r) { return { id: r.sc.id, it: r.it }; });
    },
    글쓰기: function (id, k, v) { var e = S.al.tl.filter(function (x) { return x.id === id; })[0]; if (e) e[k] = v; },
    그림: function (it) { return media(it); }, 다시그리기: draw,
    whole: function () { return D.state === 'whole'; },   // 드라이브 폴더 안을 아직 못 본 상태
    upload: function (list, token, progress) { return window.RWMedia.uploadMany(list.filter(function (i) { return i.src === 'local' && !i.video; }), token, progress); }
  };
  function draw(keepScript) {
    if (!root) return;
    양쪽(function (al) { M.자료잇기(al, S.items); });   // 새로 온 자료는 맨 뒤 장면으로
    tiles(ui.localgrid, 'local'); tiles(ui.drivegrid, 'drive');
    bulk(ui.localbar, 'local'); bulk(ui.drivebar, 'drive');
    ui.drivemsg.textContent = D.msg;
    var oh = document.getElementById('al-oldhint'); if (oh) oh.hidden = 켜짐();
    ui.preview.hidden = root.hidden = !sel().length;
    ui.pvnone.hidden = !!sel().length;
    layout(); thumbs();
    if (keepScript !== true) script();
    position();
    var six = document.getElementById('al-pos'); if (six && window.RWAlbumAIUI) window.RWAlbumAIUI.그리기(six, AI);
    if (E()) E().refresh();
    ui.drivemsg.dispatchEvent(new Event('change', { bubbles: true }));   // 마법사가 「다음」 버튼을 다시 판단한다
  }

  function build(host) {
    var head = function (i, t, hint) { return '<div class="df-h"><span class="hi"><svg viewBox="0 0 24 24" aria-hidden="true">' + i + '</svg></span><span>' + t + '</span>' + (hint || '') + '</div>'; };
    var card = function (id, inner) { return el('<div class="df-field df-blk nc-card" data-pw="' + (id === 'al-photo' ? 2 : 3) + '" id="' + id + '">' + inner + '</div>'); };
    var bar = function (id) { return '<div class="al-bar" id="' + id + '" hidden><button type="button" class="al-b" data-all="1">모두 고르기</button><button type="button" class="al-b" data-all="0">모두 빼기</button><button type="button" class="al-b" data-bydate="1">' + ico(I.date) + '촬영 날짜순</button><small></small></div>'; };
    var len = card('al-root', head(I.clock, '예상 영상 길이')
      + '<div class="al-lenrow"><b id="al-len">0:00</b><span id="al-count"></span></div>'
      + '<div class="al-lenbar" aria-hidden="true"><div><i id="al-fill"></i></div></div><div class="al-ticks" id="al-ticks"></div>');
    var photo = card('al-photo', head(I.photo, '내 미디어', '<button type="button" class="mm-pick" id="al-pick">내 컴퓨터에서 가져오기</button><input type="file" id="al-file" accept="image/*,video/*" multiple hidden>')
      + '<p class="df-hint">올린 순서대로 영상에 나와요. 번호가 영상 순서예요. 끌어서 바꾸고, 눌러서 고르고 빼요. 소제목·설명은 5단계에서 써요.<span id="al-oldhint"> 내 컴퓨터 자료는 지금 미리보기만 되고, 신청은 드라이브 폴더로 해 주세요.</span></p>'
      + '<div class="al-foot"><span>사진·영상 · 최대 ' + MAX + '개</span><span>선택 · 이 칸에 끌어다 놓아도 돼요</span></div><p class="al-note" id="al-note" role="status"></p>'
      + bar('al-localbar') + '<div class="al-grid" id="al-localgrid"></div>');
    var preview = card('al-preview', head(I.frame, '파노라마 미리보기')
      + '<div class="al-stage" id="al-stage"><div class="al-strip" id="al-strip"></div></div>'
      + '<div class="al-ctl"><button type="button" class="al-b" id="al-play">' + ico(I.play) + '재생</button><input type="range" id="al-seek" min="0" max="1" step="0.1" value="0" aria-label="재생 위치"><span class="al-time" id="al-time">0:00 / 0:00</span></div>'
      + '<div class="al-bar">' + ico(I.clock) + '<span>사진 한 장</span><div class="len-chips" id="al-sec" role="group" aria-label="사진 한 장 시간">' + [1, 2, 3, 4, 5, 6, 7].map(function (n) { return '<button type="button" class="len-chip' + (n === S.sec ? ' on' : '') + '" aria-pressed="' + (n === S.sec) + '" data-n="' + n + '">' + n + '초</button>'; }).join('') + '</div></div><p class="al-note" id="al-sechint" hidden>설명이 길면 4초 이상을 권장해요.</p>'
      + '<div class="al-bar"><div class="al-row" id="al-color">' + ['원본', '흑백', '세피아'].map(function (c) { return '<button type="button" class="al-b" data-c="' + c + '">' + ico(I.color) + c + '</button>'; }).join('') + '</div><button type="button" class="al-b" id="al-bydate">' + ico(I.date) + '촬영 날짜순</button></div>'
      + '<div class="al-thumbs" id="al-thumbs"></div>'
      + '<p class="al-note">아래 줄에서 끌어서 순서를 바꿔요. ×를 누르면 빠지고, 2단계에서 다시 고를 수 있어요.</p>');
    var cuts = el('<div class="df-field df-blk nc-card" data-pw="5" id="al-script">' + head('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>', '화면 소제목·설명', '<span class="cmb-hint" id="al-scount"></span>')
      + '<p class="df-hint">영상 순서대로예요. 쓰고 싶은 사진만 적으세요. 사진을 누르면 크게 보고 순서도 바꿀 수 있어요.</p><div class="al-slist" id="al-slist"></div></div>');
    var ending = host.querySelector('#df-mdEnding').closest('.df-field'); ending.parentNode.insertBefore(cuts, ending);
    var six = el('<div class="df-field df-blk nc-card" data-pw="6" id="al-pos"><div class="cz-entry"><i class="cz-entry-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 11h10M7 15h5"/><path d="M17.5 14.2l.6 1.2 1.2.6-1.2.6-.6 1.2-.6-1.2-1.2-.6 1.2-.6z"/></svg></i><div class="cz-entry-txt"><b>영상 꾸미기</b><small>스타일 · 장면 모양 · 글자 · 시간</small><span class="cz-sum" id="al-sum" aria-live="polite"></span></div><button type="button" class="cz-btn" id="al-compose-open">꾸미기</button></div><div class="al-posstage" id="al-posstage"></div></div>');
    host.appendChild(six);
    six.querySelector('#al-compose-open').addEventListener('click', openEditor);
    if (E()) E().assets();
    var drive = host.querySelector('#df-md-drive-field'), pv = document.querySelector('#df-fields .df-mypv');
    host.insertBefore(photo, drive); pv.appendChild(preview); pv.appendChild(len);
    root = len;
    var q = function (s) { return document.querySelector('#df-fields ' + s); };
    ['stage', 'strip', 'seek', 'time', 'play', 'thumbs', 'note', 'len', 'count', 'fill', 'ticks', 'file', 'localbar', 'localgrid', 'drivebar', 'drivegrid', 'drivemsg', 'preview', 'pvnone', 'sec', 'sechint', 'scount', 'slist', 'posstage', 'sum'].forEach(function (k) { ui[k] = q('#al-' + k); });
    ui.open = q('#al-compose-open');
    q('#al-pick').addEventListener('click', function () { ui.file.click(); });
    ui.file.addEventListener('change', function (e) { e.stopPropagation(); add(ui.file.files); ui.file.value = ''; });
    var hasFiles = function (e) { return Array.prototype.indexOf.call((e.dataTransfer && e.dataTransfer.types) || [], 'Files') >= 0; };
    host.addEventListener('dragover', function (e) { if (hasFiles(e) && !photo.classList.contains('df-hide')) { e.preventDefault(); photo.classList.add('al-over'); } });
    host.addEventListener('dragleave', function (e) { if (!host.contains(e.relatedTarget)) photo.classList.remove('al-over'); });
    host.addEventListener('drop', function (e) { photo.classList.remove('al-over'); if (hasFiles(e)) { e.preventDefault(); add(e.dataTransfer.files); } });
    [[ui.localbar, 'local'], [ui.drivebar, 'drive']].forEach(function (p) {
      p[0].addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; play(false); S.items.forEach(function (i) { if (i.src === p[1]) i.off = b.dataset.all === '0'; }); draw(); });
    });
    ['#df-mdTitle', '#df-mdEnding'].forEach(function (id) { q(id).addEventListener('input', function () { layout(); }); });
    var inp = q('#df-driveLink'), tm = 0;
    inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { loadDrive(); }, 500); });
    q('#al-driveload').addEventListener('click', function () { loadDrive(true); });
    ui.play.addEventListener('click', function () { play(!S.play); });
    ui.sec.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      play(false); S.sec = +b.dataset.n; S.t = 0;
      M.고치기(S.al, sel(), null, function (e) { delete e.own.sec; delete e.auto.sec; }); delete S.al.all.sec;
      ui.sec.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      layout();
    });
    ui.seek.addEventListener('input', function () { var v = +ui.seek.value; play(false); S.t = v; paint(true); });   // 멈추면 막대가 옛 값으로 돌아가므로 먼저 읽는다
    var colors = function () { q('#al-color').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === S.color); b.setAttribute('aria-pressed', String(b.dataset.c === S.color)); }); };
    colors();
    q('#al-color').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.color = b.dataset.c; colors(); ui.stage.classList.remove('원본', '흑백', '세피아'); ui.stage.classList.add(S.color); });
    var byDate = function () { play(false); S.items.sort(function (a, b) { return a.at - b.at; }); 양쪽(function (al) { M.순서대로(al, S.items); }); S.t = 0; draw(); };
    q('#al-bydate').addEventListener('click', byDate);
    document.querySelectorAll('#df-fields [data-bydate]').forEach(function (b) { b.addEventListener('click', byDate); });
    if (window.ResizeObserver) new ResizeObserver(function () { if (ui.stage.clientWidth !== P.W || ui.stage.clientHeight !== P.H) layout(); }).observe(ui.stage);
    draw(); loadDrive();
  }

  // ── 앨범 신청(설정 앨범_사용 + 기능 공개 '앨범'). 꺼져 있으면 아래 옛 안내 그대로 ──
  var 설정 = function () { return window.__rwAlbumCfg || null; };
  var 켜짐 = function () { var c = 설정(); return !!(c && c.on && window.RWAlbumSubmit && window.RWFlags && window.RWFlags.has('앨범')); };
  var 음악 = function () {   // → { bgm, urls, 문제 }
    var r = document.querySelector('input[name="df-ybgm"]:checked'), v = r ? r.value : '';
    if (v === '끔') return { bgm: '끔' };
    if (v !== '내음악') return { bgm: '' };
    var b = input('df-yd-music-up'), a = b && b.__au, ok = input('df-yd-musicRights');
    if (!a || a.busy()) return { 문제: '음악 파일이 아직 올라가는 중이에요. 잠시 뒤 다시 눌러 주세요.' };
    if (!a.urls().length) return { 문제: '4단계에서 음악 파일을 올려 주세요.' };
    if (!ok || !ok.checked) return { 문제: '내 음악을 쓰시려면 사용 권리 확인에 체크해 주세요.' };
    return { bgm: '', urls: a.urls() };
  };
  var 총초 = function () { return window.RWAlbumSubmit.총초(앨범(), sel(), S.sec); };
  var 값 = function () { var 초 = 총초(); return { 초: 초, 분: Math.round(초 / 60 * 1000) / 1000, 가격: window.RWAlbumSubmit.가격(초, 설정()), 형태: S.form }; };
  function 막힘() {
    var c = 설정(), list = sel(), v = input('df-driveLink'), link = v ? v.value.trim() : '';
    if (link && D.state === 'loading') return '드라이브 폴더를 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.';
    if (link && (D.state === 'whole' || D.state === 'error' || folderId(link) !== D.id)) return D.msg || '드라이브 폴더 안을 볼 수 없어요. 로그인한 뒤 「불러오기」를 눌러 주세요.';
    if (!list.length) return '사진·영상을 하나 이상 골라 주세요.';
    if (list.length > c.maxCount) return '사진·영상은 ' + c.maxCount + '개까지 넣을 수 있어요.';
    for (var i = 0; i < list.length; i++) {
      var it = list[i]; if (!window.RWAlbumSubmit.영상인가(it)) continue;
      var d = it.isVideo ? it.dsec : it.dur, w = it.isVideo ? it.dw : it.w, h = it.isVideo ? it.dh : it.h;
      if (!(d > 0)) return '길이를 알 수 없는 영상이 있어요 (' + it.name + '). 잠시 뒤 다시 불러오거나 빼 주세요.';
      if (d > 1800) return '영상 한 개는 30분까지예요 (' + it.name + ').';
      if (Math.max(w, h) > 4096) return '너무 큰 영상이에요 (' + it.name + ', 가로·세로 4096까지).';
    }
    for (var j = 0; j < list.length; j++) if (list[j].src === 'local') { var why = window.RWMedia.fits(list[j].file); if (why) return why; }
    var 새영상 = list.filter(function (x) { return x.src === 'local' && x.video && !x.up; }).length;
    if (새영상 > window.RWMedia.videoDay()) return '내 컴퓨터 영상은 하루에 ' + window.RWMedia.videoDay() + '개까지 올릴 수 있어요. 더 넣으려면 구글 드라이브 폴더를 써 주세요.';
    var 초 = 총초();
    if (!(초 > 0)) return '장면이 없어요. 사진이나 영상을 넣어 주세요.';
    if (초 > c.maxMin * 60) return '영상은 ' + c.maxMin + '분까지 만들 수 있어요. 지금 약 ' + Math.ceil(초 / 60) + '분이에요.';
    if (S.form === '쇼츠' && 초 > 600) return '쇼츠(세로) 모양은 10분까지예요. 1단계에서 롱폼을 골라 주세요.';
    return 음악().문제 || '';
  }
  // 확인 화면에서 본 것과 지금 화면이 같은지 견주는 표(올린 주소는 뺀다)
  function 표() {
    if (!켜짐()) return '';
    var list = sel(); 총초();
    var m = window.RWAlbumSubmit.명세(앨범(), list, S.sec, S.color); m.src.forEach(function (o) { delete o.u; });
    return JSON.stringify([m, list.map(function (x) { return [x.src, x.fid || x.name, x.file ? x.file.size : 0]; }), 음악(), S.form]);
  }
  // 신청 단추를 누른 뒤: 올리고 → 접수에 보낼 값
  function 보낼것(token, progress) {
    var why = 막힘(); if (why) return Promise.reject(new Error(why));
    var list = sel(), al = 앨범(), 곡 = 음악(), sec = S.sec, color = S.color;
    var 올릴 = list.filter(function (i) { return i.src === 'local'; });
    return window.RWMedia.uploadMany(올릴, token, progress).then(function () {
      var 초 = window.RWAlbumSubmit.총초(al, list, sec);
      var p = { album: window.RWAlbumSubmit.명세(al, list, sec, color), videoLength: String(Math.round(초 / 60 * 1000) / 1000), estimatedPrice: window.RWAlbumSubmit.가격(초, 설정()) };
      if (곡.bgm) p.bgm = 곡.bgm;
      if (곡.urls) { p.customMusicUrls = 곡.urls; p.musicRights = true; }
      return p;
    });
  }

  // 마법사(new.html)가 쓰는 값: 고른 자료 수 · 막힌 이유 · 아직 만들 수 없는 이유
  window.RWAlbum = {
    on: 켜짐, quote: 값, stamp: 표, payload: 보낼것,
    count: function () { var v = document.getElementById('df-driveLink'), same = folderId(v ? v.value : '') === D.id; return sel().filter(function (i) { return same || i.src !== 'drive'; }).length + (D.state === 'whole' && same ? 1 : 0); },
    driveMsg: function () { return D.state === 'error' || D.state === 'loading' ? D.msg : ''; },
    summary: function () { var n = sel().length; return (n ? '고른 사진·영상 ' + n + '개' : '') + (caps() ? ' · 설명 ' + caps() + '개' : '') + (n ? ' · 사진 한 장 ' + S.sec + '초' : '') + (n && S.edited ? ' · 꾸미기 ' + summaryLine() : '') + (D.state === 'whole' ? (n ? ' + ' : '') + '드라이브 폴더 전체' : ''); },
    cannotSubmit: function () {
      if (켜짐()) return 막힘();
      var v = document.getElementById('df-driveLink');
      if (sel().some(function (i) { return i.src === 'local'; })) return '내 컴퓨터에서 고른 자료로 만드는 기능은 아직 연결 전이에요. 지금 신청하려면 드라이브 폴더 자료만 골라 주세요.';
      if (!folderId(v ? v.value : '')) return '지금은 구글 드라이브 폴더로만 신청할 수 있어요. 폴더 링크를 넣어 주세요.';
      if (S.items.some(function (i) { return i.src === 'drive' && i.off; })) return '폴더에서 일부만 골라 만드는 기능은 아직 연결 전이에요. 모두 고르거나, 쓸 파일만 담은 폴더 링크를 넣어 주세요.';
      if (장면줄().some(function (r) { return (r.sc.add || []).length; })) return '추가한 글을 영상에 넣는 기능은 아직 연결 전이에요. 지금 신청하려면 꾸미기 편집화면에서 추가한 글을 지워 주세요.';
      if (장면줄().some(function (r) { return 글있음(r.sc); })) return '소제목·설명을 영상에 넣는 기능은 아직 연결 전이에요. 지금 신청하려면 5단계에서 소제목·설명을 비워 주세요.';
      if (['df-mdTitle', 'df-mdEnding'].some(function (id) { var e = document.getElementById(id); return e && e.value.trim(); })) return '시작 제목·끝 인사말을 영상에 넣는 기능은 아직 연결 전이에요. 지금 신청하려면 5단계에서 비워 주세요.';
      if (changed()) return '꾸미기에서 고른 모양을 영상에 넣는 기능은 아직 연결 전이에요. 지금 신청하려면 6단계 꾸미기에서 「처음 모양으로」를 누르고 저장해 주세요.';
      return '앨범 영상 제작은 준비 중이에요. 화면에서 고른 모양 그대로 만들어지도록 연결하고 있어요.';
    }
  };

  // 영상 모양은 1단계의 기존 카드(df-mdForm)를 따른다
  function readForm() {
    var r = document.querySelector('input[name="df-mdForm"]:checked'), f = r ? r.value : '쇼츠';
    if (f !== S.form) { S.form = f; play(false); layout(); if (root) position(); }   // 6단계 미리보기 카드도 새 모양으로
  }
  document.addEventListener('change', function (e) { if (e.target && e.target.name === 'df-mdForm') readForm(); });

  function sync() {
    var fields = document.getElementById('df-fields'); if (!fields) return;
    var on = type() === '내자료' && fields.classList.contains('pw-on');
    if (on) {
      if (!document.getElementById('al-style')) { var st = document.createElement('style'); st.id = 'al-style'; st.textContent = CSS; document.head.appendChild(st); }
      var host = fields.querySelector('.df-mymedia');
      if (host && fields.querySelector('.df-mypv') && !host.querySelector('#al-photo')) build(host);
      readForm();
    }
    ['#al-root', '#al-photo', '#al-preview'].forEach(function (s) { var r = fields.querySelector(s); if (r && r.classList.contains('df-hide') === on) r.classList.toggle('df-hide', !on); });
    if (S.play && !(on && fields.dataset.pwstep === '3')) play(false);
    if (!on && E()) E().close();
    if (!on && window.RWAlbumAIUI) window.RWAlbumAIUI.닫기();
  }
  var queued = 0;
  var soon = function () { if (!queued) queued = requestAnimationFrame(function () { queued = 0; sync(); }); };
  new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-pwstep'] });

})();
