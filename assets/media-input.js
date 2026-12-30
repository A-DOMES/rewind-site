/* 사진·영상 카드 공용 부품 (RWMedia)
 * - "내 컴퓨터에서 고르기"(버튼·끌어다 놓기): 브라우저에서 사진을 줄인 뒤 저장소(B2)로 바로 올린다.
 *   올리기 허락(서명 주소)은 렌더 서버의 upload_api 가 로그인 확인 후 내준다. 파일은 서버를 거치지 않는다.
 * - 올린 사진은 주소(읽기 주소)로 바뀌어 일반 사진 주소 칸(.pimg-url)에 들어간다 → 신청·검사·서버 처리는 주소 방식과 똑같다.
 * - 카드 순서 바꾸기: 손잡이(⠿)를 끌거나 ▲▼ 버튼. 순서 = 화면 위에서 아래 = 장면 순서.
 * 쓰는 법: RWMedia.mount(list, host)   list = .pimg-list 요소
 *   host = { max(): 최대 개수, used(): 지금 쓰는 개수, addCard(): 새 카드(없으면 null), emptyCard(): 비어 있는 카드(없으면 null),
 *            token(): 구글 토큰, changed(): 목록이 바뀌었을 때 부르는 함수, pc: 컴퓨터에서 올리기 칸을 보일지 }
 * 한도 숫자는 아래 LIMITS 한 곳에서만 바꾼다(서버 한도는 시트 '설정'에서 받고, 못 받으면 uploadsign.py 기본값). */
(function () {
  'use strict';
  var API = 'https://a-domes--rewind-render-upload-api.modal.run/sign';
  var LIMITS = { longSide: 2048, quality: 0.88, maxMB: 20, batch: 30, putTries: 2, conc: 3, videoMB: 150, videoMax: 5, videoDay: 10, audioMB: 30, audioMax: 5 };   // maxMB·videoMB·videoMax 는 기본값이고, 사이트 설정(upload)을 받으면 setLimits 로 덮어쓴다(서버도 같은 시트 값을 쓴다)
  var VIDEO_EXT = { mp4: 'video/mp4', m4v: 'video/x-m4v', mov: 'video/quicktime', webm: 'video/webm' };
  function videoType(f) { var m = /\.([a-z0-9]+)$/i.exec(f.name || ''), e = m ? m[1].toLowerCase() : ''; if (VIDEO_EXT[e]) return VIDEO_EXT[e]; return /^video\/(mp4|quicktime|webm|x-m4v)$/.test(f.type) ? f.type : ''; }
  var AUDIO_EXT = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4' };   // 소리 파일(내 음악·내 목소리). 서버(uploadsign.py)가 받는 모양과 같다
  function audioType(f) { var m = /\.([a-z0-9]+)$/i.exec(f.name || ''), e = m ? m[1].toLowerCase() : ''; return AUDIO_EXT[e] || null; }
  var OK_TYPE = { 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1 };
  var CSS = ''
    + '.mm-card{margin:0 0 var(--sp-3,12px)}.mm-card.mm-over{border-color:var(--accent,#e2a23c)!important;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent,#e2a23c) 40%,transparent)}'
    + '.mm-card .pimg-top{margin-bottom:2px}'
    + '.mm-pick{min-height:38px;padding:0 var(--sp-3,12px);border-radius:var(--r-pill,999px);border:1px solid var(--accent,#e2a23c);background:var(--accent,#e2a23c);color:var(--on-gold,#1a1306);font:inherit;font-weight:600;font-size:.88rem;cursor:pointer}'
    + '.mm-pick:hover,.mm-pick:focus-visible{filter:brightness(1.08)}.mm-pick:disabled{opacity:.45;cursor:not-allowed}'
    + '.mm-hint{margin:0;color:var(--ink-faint);font-size:var(--fs-xs,.8rem)}'
    + '.mm-count{margin:2px 0 0;color:var(--ink-faint);font-size:var(--fs-xs,.8rem)}'
    + '.mm-how{margin:0 0 var(--sp-3,12px)}'
    + '.mm-msg{margin:0 0 var(--sp-3,12px);font-size:var(--fs-sm,.88rem);color:var(--err,#d4663f)}.mm-msg:empty{display:none}'
    + '.pimg-card[data-src="pc"] .pimg-url,.pimg-card[data-src="pc"] .pm-type,.pimg-card[data-src="pc"] .pm-range{display:none}'
    + '.pimg-name{display:block;font-size:.9rem;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.mm-bar2{height:6px;border-radius:99px;background:var(--line);overflow:hidden;margin-top:8px}.mm-bar2>i{display:block;height:100%;width:0;background:var(--accent,#e2a23c);transition:width .15s}'
    + '.pimg-card[data-up="ok"] .mm-bar2{display:none}'
    + '.mm-retry{margin-top:6px;min-height:36px;padding:0 12px;border-radius:var(--r-md,10px);border:1px solid var(--err,#d4663f);background:none;color:var(--err,#d4663f);font:inherit;cursor:pointer}'
    + '.pimg-mv{display:inline-flex;align-items:center;gap:2px;margin-left:auto}.pimg-mv[hidden]{display:none}'
    + '.pimg-mv button{border:0;background:transparent;color:var(--ink-faint);cursor:pointer;min-width:30px;min-height:30px;border-radius:6px;font-size:.8rem;line-height:1}'
    + '.pimg-mv button:hover,.pimg-mv button:focus-visible{color:var(--ink);background:color-mix(in srgb,var(--accent,#e2a23c) 14%,transparent)}'
    + '.mm-au.mm-over{outline:2px solid var(--accent,#e2a23c);outline-offset:4px;border-radius:var(--r-md,10px)}'
    + '.mm-au-list{list-style:none;margin:var(--sp-2,8px) 0 0;padding:0;display:grid;gap:var(--sp-2,8px)}'
    + '.mm-au-li{border:1px solid var(--line);border-radius:var(--r-md,10px);padding:8px 12px;background:var(--surface,#000)}.mm-au-li:hover{border-color:var(--accent,#e2a23c)}'
    + '.mm-au-row{display:flex;align-items:center;gap:8px}.mm-au-row b{flex:1;min-width:0;font-weight:500;font-size:.9rem;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.mm-au-row:has(.pimg-mv){flex-wrap:wrap}.mm-au-row:has(.pimg-mv) b{flex:1 1 110px}.mm-au-row:has(.pimg-mv) .mm-au-st{min-width:0}'
    + '.mm-au-th{width:36px;height:36px;object-fit:cover;border-radius:6px;flex:none}'
    + '.mm-au-st{font-size:var(--fs-xs,.8rem);color:var(--ink-faint)}.mm-au-li[data-up="fail"] .mm-au-st{color:var(--err,#d4663f)}.mm-au-li[data-up="ok"] .mm-bar2{display:none}'
    + '.mm-au-x{border:0;background:transparent;color:var(--ink-faint);cursor:pointer;min-width:30px;min-height:30px;border-radius:6px}.mm-au-x:hover,.mm-au-x:focus-visible{color:var(--ink);background:color-mix(in srgb,var(--accent,#e2a23c) 14%,transparent)}'
    + '.pimg-grip{cursor:grab;touch-action:none;font-size:1rem!important}'
    + '.mm-au.mm-grid{display:flex;flex-direction:column}.mm-au.mm-grid .pimg-top{order:3}.mm-au.mm-grid .mm-pick{display:none}'
    + '.mm-au.mm-grid .mm-au-list{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;counter-reset:mmno;margin-top:0}'
    + '.mm-au.mm-grid .mm-au-list:not(:has(.mm-au-li)){display:none}'
    + '.mm-au.mm-grid .mm-au-li{position:relative;counter-increment:mmno;padding:0;overflow:hidden;border-radius:12px;min-width:0}.mm-au.mm-grid .mm-au-li:hover{border-color:#8a8a94}'
    + '.mm-au.mm-grid .mm-au-li::before{content:counter(mmno);position:absolute;left:6px;top:6px;min-width:22px;height:22px;border-radius:11px;background:#000;color:#fff;font-size:.75rem;font-weight:700;display:grid;place-items:center;z-index:1}'
    + '.mm-au.mm-grid .mm-au-row,.mm-au.mm-grid .mm-au-row:has(.pimg-mv){display:grid;grid-template-columns:1fr 1fr 1fr;gap:0;justify-items:center}'
    + '.mm-au.mm-grid .mm-au-th{grid-area:1/1/2/4;width:100%;height:84px;border-radius:0;cursor:grab}'
    + '.mm-au.mm-grid .mm-au-row b{grid-area:2/1/3/4;justify-self:stretch;padding:6px 8px 0;font-size:.8rem}'
    + '.mm-au.mm-grid .mm-au-st{grid-area:3/1/4/4;font-size:.72rem;text-align:center}.mm-au.mm-grid .mm-au-li[data-up="ok"] .mm-au-st{display:none}'
    + '.mm-au.mm-grid .pimg-mv{display:contents}.mm-au.mm-grid .pimg-up{grid-area:4/1}.mm-au.mm-grid .pimg-down{grid-area:4/2}.mm-au.mm-grid .mm-au-x{grid-area:4/3}'
    + '.mm-au.mm-grid .pimg-up,.mm-au.mm-grid .pimg-down{font-size:0!important}.mm-au.mm-grid .pimg-up::before{content:"\\2039";font-size:1.4rem}.mm-au.mm-grid .pimg-down::before{content:"\\203A";font-size:1.4rem}'
    + '.mm-au.mm-grid .pimg-up,.mm-au.mm-grid .pimg-down,.mm-au.mm-grid .mm-au-x{width:100%;min-height:36px}'
    + '.mm-au.mm-grid .pimg-grip{position:absolute;right:4px;top:4px;background:rgba(0,0,0,.65);color:#fff}'
    + '.mm-au.mm-grid .mm-bar2{margin:4px 8px 8px}.mm-au.mm-grid .mm-retry{width:100%}'
    + '.mm-au.mm-grid .mm-au-more button{width:100%;height:100%;min-height:146px;border:1px dashed var(--line);border-radius:12px;background:transparent;color:var(--ink-faint);font:inherit;font-size:.8rem;cursor:pointer}.mm-au.mm-grid .mm-au-more button:hover{border-color:#8a8a94;color:var(--ink)}'
    + '.mm-au.mm-grid .mm-dlg{position:static;display:block;width:auto;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;color:inherit;overflow:visible}'
    + '.mm-au.mm-grid .mm-dlg-h,.mm-au.mm-grid .mm-dlg-f{display:none}'
    + '.mm-au.mm-grid .mm-dlg:not(:modal) .mm-au-li:nth-child(n+7){display:none}.mm-au.mm-grid .mm-dlg:not(:modal) .mm-au-list:has(.mm-au-li:nth-child(6)) .mm-au-more{display:none}'
    + '.mm-au.mm-grid .mm-all{display:none;align-items:center;justify-content:center;gap:8px;width:100%;height:44px;margin-top:10px;border:1px solid var(--line);border-radius:12px;background:rgba(0,0,0,.35);color:var(--ink);font:inherit;font-weight:700;cursor:pointer}.mm-au.mm-grid .mm-all:hover{border-color:#8a8a94}'
    + '.mm-au.mm-grid .mm-au-li.mm-extra{border-color:#ff8a5c}'
    + '.mm-au.mm-grid .mm-dlg:modal{position:fixed;width:min(760px,calc(100vw - 24px));box-sizing:border-box;max-height:calc(100dvh - 32px);overflow:auto;margin:auto;padding:18px;border:1px solid rgba(160,170,210,.3);border-radius:18px;background:#1a1c27;color:#f4f4f5}.mm-au.mm-grid .mm-dlg:modal::backdrop{background:rgba(0,0,0,.84)}'
    + '.mm-au.mm-grid .mm-dlg:modal .mm-dlg-h{display:flex;align-items:center;gap:10px;margin-bottom:14px}.mm-au.mm-grid .mm-dlg:modal .mm-dlg-h b{font-size:1.1rem}.mm-au.mm-grid .mm-dlg:modal .mm-dlg-h button{margin-left:auto;min-height:42px;padding:0 20px;border:1px solid var(--line);border-radius:12px;background:#000;color:#fff;font:inherit;cursor:pointer}'
    + '.mm-au.mm-grid .mm-dlg:modal .mm-dlg-f{display:block;margin:12px 0 0;font-size:.8rem;color:#b6b6bd}'
    + '.mm-au.mm-grid .mm-dlg:modal .mm-au-list{grid-template-columns:repeat(5,minmax(0,1fr))}@media (max-width:600px){.mm-au.mm-grid .mm-dlg:modal .mm-au-list{grid-template-columns:repeat(3,minmax(0,1fr))}}'
    + '.mm-au.mm-grid .mm-dlg:modal .pimg-up,.mm-au.mm-grid .mm-dlg:modal .pimg-down,.mm-au.mm-grid .mm-dlg:modal .mm-au-more{display:none}.mm-au.mm-grid .mm-dlg:modal .mm-au-row b{padding-bottom:6px}'
    + '.mm-au.mm-grid .mm-dlg:modal .mm-au-x{position:absolute;right:4px;top:4px;width:30px;min-height:30px;border-radius:15px;background:rgba(0,0,0,.75);color:#fff}'
    + '.mm-au.mm-grid .mm-dlg:modal .pimg-grip{display:none}@media (pointer:coarse){.mm-au.mm-grid .mm-dlg:modal .pimg-grip{display:block;top:52px}}'
    + '.pimg-list:not(.mm-on) .pimg-mv{display:none}.pimg-card.mm-drag,.mm-au-li.mm-drag{opacity:.85;outline:2px solid var(--accent,#e2a23c);position:relative;z-index:2}';
  var cssDone = false;
  function injectCss() { if (cssDone) return; cssDone = true; var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); }

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
  function fkey(f) { return f.name + '|' + f.size + '|' + f.lastModified; }

  // ---------- 사진 줄이기: 긴 변 2048px, JPG. 휴대폰 원본(5MB↑)이 1~2MB 로 줄어 올리기도 제작도 빨라진다 ----------
  function toBlob(canvas) { return new Promise(function (ok) { canvas.toBlob(ok, 'image/jpeg', LIMITS.quality); }); }
  function openImage(file) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return viaImg(file); });
    }
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); ok(im); };
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error('open')); };
      im.src = u;
    });
  }
  function shrink(file) {
    return openImage(file).then(function (im) {
      var w0 = im.width || im.naturalWidth, h0 = im.height || im.naturalHeight;
      if (!w0 || !h0) throw new Error('size');
      var k = Math.min(1, LIMITS.longSide / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
      if (im.close) im.close();
      return toBlob(c);
    }).then(function (b) {
      if (!b || !b.size) throw new Error('blob');
      if (b.size > LIMITS.maxMB * 1024 * 1024) throw new Error('big');
      return b;
    });
  }

  // ---------- 서명 주소 받기 / 올리기 ----------
  // 영상 첫 장면 그림(작은 미리보기). 브라우저가 못 여는 영상(예: 일부 HEVC)이면 null — 그래도 올리기는 계속한다(열 수 있는지는 서버가 확인한다)
  function videoThumb(card, f) {
    return new Promise(function (ok) {
      var v = document.createElement('video'), u = URL.createObjectURL(f), done = false, tm = 0;
      function end(b) { if (done) return; done = true; clearTimeout(tm); try { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); } catch (e) { } ok(b || null); }
      tm = setTimeout(function () { end(null); }, 8000);
      v.muted = true; v.playsInline = true; v.preload = 'metadata';
      v.onloadeddata = function () { try { v.currentTime = Math.min(0.1, (v.duration || 0.2) / 2); } catch (e) { end(null); } };
      v.onseeked = function () {
        try {
          var w = v.videoWidth, h = v.videoHeight; if (!w || !h) return end(null);
          var k = Math.min(1, 320 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(function (b) { end(b); }, 'image/jpeg', 0.8);
        } catch (e) { end(null); }
      };
      v.onerror = function () { end(null); };
      v.src = u;
    });
  }
  function sign(host, items) {   // items = [{name, size}] → Promise<[{putUrl, readUrl, contentType}]>
    var token = host.token();
    if (!token) return Promise.reject(new Error('로그인이 필요해요. 로그인한 뒤 다시 올려 주세요.'));
    var ac = typeof AbortController === 'function' ? new AbortController() : null, tm = ac ? setTimeout(function () { ac.abort(); }, 20000) : 0;
    return fetch(API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ac ? ac.signal : undefined,
      body: JSON.stringify({ idToken: token, files: items.map(function (x) { return { name: x.name, type: x.type || 'image/jpeg', size: x.size, bg: x.bg }; }) })
    }).then(function (r) { clearTimeout(tm); return r.json().catch(function () { return null; }).then(function (d) { return { ok: r.ok, d: d }; }); },
      function () { clearTimeout(tm); throw new Error('연결이 불안정해요. 잠시 뒤 다시 시도해 주세요.'); })
      .then(function (r) {
        if (r.ok && r.d && r.d.ok && r.d.files && r.d.files.length === items.length) return r.d.files;
        throw new Error((r.d && r.d.오류) || '올리기 준비에 실패했어요. 잠시 뒤 다시 시도해 주세요.');
      });
  }
  function put(card, item, blob) {   // Promise: 올리기 성공
    return new Promise(function (ok, no) {
      var x = new XMLHttpRequest(), bar = card.querySelector('.mm-bar2>i');
      x.open('PUT', item.putUrl);
      x.setRequestHeader('Content-Type', item.contentType || 'image/jpeg');
      x.upload.onprogress = function (e) { if (e.lengthComputable && bar) bar.style.width = Math.round(e.loaded / e.total * 100) + '%'; };
      x.onload = function () { x.status >= 200 && x.status < 300 ? ok() : no(new Error('http ' + x.status)); };
      x.onerror = function () { no(new Error('network')); };
      x.ontimeout = function () { no(new Error('timeout')); };
      x.timeout = Math.max(120000, Math.round((blob.size || 0) / 100000) * 1000);   // 느린 회선에서도 영상(큰 파일)이 끊기지 않게: 초당 100KB 기준
      x.send(blob);
    });
  }

  function mount(list, host) {
    if (!list || list.__mmMounted) return; list.__mmMounted = true;
    injectCss();
    var pcOn = !!host.pc;
    var ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5"/><path d="M7.5 9.5L12 5l4.5 4.5"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/></svg>';
    // 주소 카드(사진·영상 1)와 같은 명함카드 모양. 안내 글은 접어 두어 화면이 빽빽하지 않게 한다
    var bar = pcOn ? el('<div class="pimg-card mm-card"><span class="pimg-th">' + ICO + '</span><div class="pimg-body"><div class="pimg-top"><b>' + (host.title || '내 컴퓨터에서 올리기') + '</b><button type="button" class="mm-pick">사진·영상 고르기</button></div><p class="mm-hint">사진·영상을 여기로 끌어다 놓아도 돼요' + (host.paste ? ' · 복사한 사진은 Ctrl+V' : '') + ' · JPG·PNG·WEBP · MP4·MOV·WEBM</p><p class="mm-count" aria-live="polite"></p><input type="file" class="mm-file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm" hidden></div></div>') : null;
    var noteUl = '<ul><li>사진은 <b>JPG·PNG·WEBP</b>, 영상은 <b>MP4·MOV·WEBM</b>을 올릴 수 있어요. 영상은 한 개 <b>'+LIMITS.videoMB+'MB</b>까지, 최대 <b>'+LIMITS.videoMax+'개</b>예요.</li><li>영상은 줄이지 않고 그대로 올라가서 시간이 걸릴 수 있어요. 올린 뒤 영상 꾸미기에서 쓸 구간을 정해요.</li><li>올린 사진·영상은 영상 제작에만 쓰고, 제작이 끝나면 지워요.</li><li>올리는 사진·영상은 본인 것이어야 하고, 책임은 올린 분에게 있어요.</li></ul>';
    // host.helpId 가 있으면 안내를 밑에 펼치지 않고, 그 칸(제목 줄 「자세히 보기」 버튼이 여는 칸)에 넣는다(상품쇼츠)
    var note = (!pcOn || host.helpId) ? null : el('<details class="pd-how mm-how"><summary>내 컴퓨터에서 올릴 때 알아 두세요</summary>' + noteUl + '</details>');
    if (pcOn && host.helpId) { var helpBox = document.getElementById(host.helpId); if (helpBox) helpBox.innerHTML = noteUl; }
    var msg = !pcOn ? null : el('<p class="mm-msg" role="status"></p>');
    var say = function (t) { if (msg) msg.textContent = t || ''; };
    if (pcOn) {
      list.parentNode.insertBefore(bar, list); list.parentNode.insertBefore(msg, list); if (note) list.parentNode.insertBefore(note, list);
      var drive = list.parentNode.querySelector('.pd-how:not(.mm-how)'); if (drive) list.parentNode.insertBefore(drive, list);   // '드라이브로 올리는 방법'은 주소 카드 바로 위로(컴퓨터 올리기 → 주소 순서)
      // 안내는 사진·영상을 올리거나 주소를 넣은 뒤에만 보인다(처음엔 숨김, 나타날 때 펼친 채로)
      if (note) {
        note.style.display = 'none';
        var noteTick = 0, noteOn = false;
        var noteSync = function () {
          noteTick = 0;
          var any = Array.prototype.some.call(list.querySelectorAll('.pimg-card'), function (c) { var u = c.querySelector('.pimg-url'); return (u && u.value.trim()) || c.dataset.up === 'busy'; });
          if (any === noteOn) return; noteOn = any;
          note.style.display = any ? '' : 'none'; if (any) note.open = true;
        };
        var noteAsk = function () { if (!noteTick) noteTick = requestAnimationFrame(noteSync); };
        new MutationObserver(noteAsk).observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-up', 'class'] });
        ['input', 'change', 'click'].forEach(function (n) { list.addEventListener(n, noteAsk); });
      }
      var file = bar.querySelector('.mm-file'), pick = bar.querySelector('.mm-pick');
      pick.addEventListener('click', function () { file.click(); });
      file.addEventListener('change', function () { take(Array.prototype.slice.call(file.files)); file.value = ''; });
      ['dragenter', 'dragover'].forEach(function (n) { bar.addEventListener(n, function (e) { e.preventDefault(); bar.classList.add('mm-over'); }); });
      ['dragleave', 'drop'].forEach(function (n) { bar.addEventListener(n, function (e) { e.preventDefault(); bar.classList.remove('mm-over'); }); });
      bar.addEventListener('drop', function (e) { take(Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || [])); });
      if (host.paste) {   // 사진을 복사해 Ctrl+V 로 붙여넣기 (글자 칸에 붙여넣을 때와, 올리기 칸이 안 보일 때는 건드리지 않는다)
        document.addEventListener('paste', function (e) {
          if (!bar.offsetParent) return;
          var t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '') || (t && t.isContentEditable)) return;
          var fs = Array.prototype.slice.call((e.clipboardData && e.clipboardData.files) || []).filter(function (f) { return /^image\//.test(f.type); });
          if (!fs.length) return; e.preventDefault(); take(fs);
        });
      }
    }

    function seen() {   // 이미 올렸거나 올리는 중인 파일 (같은 파일을 두 번 넣지 않는다)
      var s = {}; list.querySelectorAll('.pimg-card[data-fk]').forEach(function (c) { s[c.dataset.fk] = 1; }); return s;
    }
    function take(files) {
      say('');
      if (!files.length) return;
      var room = host.max() - host.used(), sk = { badvideo: 0, bigvideo: 0, vfull: 0, type: 0, dup: 0, full: 0 }, have = seen(), ok = [], vok = 0, vids = list.querySelectorAll('.pimg-card[data-type="video"]').length;
      files.forEach(function (f) {
        var vt = videoType(f);
        if (!vt && (/^video\//.test(f.type) || /\.(avi|mkv|wmv|flv|3gp)$/i.test(f.name))) { sk.badvideo++; return; }
        if (vt) {
          if (f.size > LIMITS.videoMB * 1024 * 1024) { sk.bigvideo++; return; }
          var k0 = fkey(f); if (have[k0]) { sk.dup++; return; } have[k0] = 1;
          if (vids + vok >= LIMITS.videoMax) { sk.vfull++; return; }
          if (ok.length >= room) { sk.full++; return; }
          vok++; f.__vt = vt; ok.push(f); return;
        }
        if (!OK_TYPE[f.type]) { sk.type++; return; }
        var k = fkey(f); if (have[k]) { sk.dup++; return; } have[k] = 1;
        if (ok.length >= room) { sk.full++; return; }
        ok.push(f);
      });
      var t = [];
      if (sk.badvideo) t.push('영상은 MP4·MOV·WEBM만 올릴 수 있어요 (' + sk.badvideo + '개 건너뜀).');
      if (sk.bigvideo) t.push('영상 한 개는 ' + LIMITS.videoMB + 'MB까지예요 (' + sk.bigvideo + '개 건너뜀). 짧게 잘라서 올리거나 드라이브 주소로 넣어 주세요.');
      if (sk.vfull) t.push('영상은 최대 ' + LIMITS.videoMax + '개까지예요 (' + sk.vfull + '개 건너뜀).');
      if (sk.type) t.push('사진은 JPG·PNG·WEBP만 올릴 수 있어요 (' + sk.type + '개 건너뜀).');
      if (sk.dup) t.push('이미 넣은 사진 ' + sk.dup + '장은 건너뛰었어요.');
      if (sk.full) t.push('최대 ' + host.max() + '개까지라 ' + sk.full + '장은 넣지 못했어요.');
      say(t.join(' '));
      if (!ok.length) return;
      var cards = ok.map(function (f) {
        var c = host.emptyCard() || host.addCard(); if (!c) return null;
        c.dataset.src = 'pc'; c.dataset.up = 'busy'; c.dataset.fk = fkey(f); c.dataset.type = f.__vt ? 'video' : 'image';
        var body = c.querySelector('.pimg-body');
        if (!body.querySelector('.pimg-name')) body.insertBefore(el('<span class="pimg-name"></span>'), c.querySelector('.pimg-url'));
        body.querySelector('.pimg-name').textContent = f.name;
        if (!body.querySelector('.mm-bar2')) body.insertBefore(el('<div class="mm-bar2" aria-hidden="true"><i></i></div>'), c.querySelector('.pimg-state'));
        c.querySelector('.mm-bar2>i').style.width = '0';
        var st = c.querySelector('.pimg-state'); st.className = 'pimg-state'; st.textContent = f.__vt ? '영상 준비 중…' : '사진 준비 중…';
        var old = c.querySelector('.mm-retry'); if (old) old.remove();
        c.__mm = { file: f, blob: null };
        return c;
      }).filter(Boolean);
      host.changed();
      run(cards);
    }
    function fail(c, text) {
      c.dataset.up = 'fail';
      var st = c.querySelector('.pimg-state'); st.className = 'pimg-state bad'; st.textContent = text;
      if (!c.querySelector('.mm-retry')) { var b = el('<button type="button" class="mm-retry">다시 시도</button>'); st.parentNode.insertBefore(b, st.nextSibling); }
      host.changed();
    }
    function run(cards) {   // 줄이기 → 서명 → 올리기. 한 번에 여러 장이어도 서명은 묶어서 한 번만 받는다
      var jobs = cards.map(function (c) {
        var m = c.__mm;
        var p = m.blob ? Promise.resolve(m.blob) : (m.file.__vt ? videoThumb(c, m.file) : shrink(m.file)).then(function (b) {
          m.blob = m.file.__vt ? m.file : b;   // 영상은 줄이지 않고 원본 그대로 올린다(b 는 첫 장면 그림)
          if (m.url) URL.revokeObjectURL(m.url);
          if (b && b !== m.file) { m.url = URL.createObjectURL(b); var th = c.querySelector('.pimg-th'); th.innerHTML = ''; var im = new Image(); im.alt = ''; im.src = m.url; th.appendChild(im); }
          return m.blob;
        });
        return p.then(function () { return true; }, function () { fail(c, m.file.__vt ? '이 영상은 열 수 없어요. 다른 영상으로 바꿔 주세요.' : '이 사진은 열 수 없어요. 다른 사진으로 바꿔 주세요.'); return false; });
      });
      Promise.all(jobs).then(function (oks) {
        var live = cards.filter(function (c, i) { return oks[i] && c.isConnected; });
        var chunks = []; for (var i = 0; i < live.length; i += LIMITS.batch) chunks.push(live.slice(i, i + LIMITS.batch));
        return chunks.reduce(function (pr, ch) { return pr.then(function () { return upload(ch); }); }, Promise.resolve());
      });
    }
    function upload(cards) {
      cards.forEach(function (c) { c.querySelector('.pimg-state').textContent = '올리는 중…'; });
      return sign(host, cards.map(function (c) { return { name: c.__mm.file.name, size: c.__mm.blob.size, type: c.__mm.file.__vt || 'image/jpeg' }; })).then(function (items) {
        cards.forEach(function (c, i) { c.__mm.sig = { it: items[i], at: Date.now() }; });   // 다시 시도할 때 아직 유효하면 같은 주소로 올린다(서명을 또 받으면 하루 한도가 한 번 더 깎인다)
        var q = cards.map(function (c, i) { return { c: c, it: items[i] }; }), run1 = function () {
          var n = q.shift(); if (!n) return Promise.resolve();
          return one(n.c, n.it).then(run1);
        };
        var w = []; for (var k = 0; k < Math.min(LIMITS.conc, q.length); k++) w.push(run1());
        return Promise.all(w);
      }, function (e) { cards.forEach(function (c) { if (c.isConnected) fail(c, e.message || '올리기에 실패했어요.'); }); });
    }
    function retry(c) {
      var g = c.__mm.sig, 유효초 = (c.__mm.file.__vt ? 3300 : 800) * 1000;   // 서버 주소 유효 시간(영상 1시간·사진 15분)보다 조금 짧게
      if (g && c.__mm.blob && Date.now() - g.at < 유효초) return one(c, g.it);
      return run([c]);
    }
    function one(c, it, tries) {
      tries = tries || 1;
      if (!c.isConnected) return Promise.resolve();
      return put(c, it, c.__mm.blob).then(function () {
        if (!c.isConnected) return;
        var inp = c.querySelector('.pimg-url'); inp.value = it.readUrl;
        c.dataset.up = 'ok'; c.__mm.blob = null;
        var st = c.querySelector('.pimg-state'); st.className = 'pimg-state'; st.textContent = '올렸어요';
        inp.dispatchEvent(new Event('input', { bubbles: true }));   // 사진 주소 칸과 같은 길로 미리보기·확인 칸이 따라온다
        host.changed();
      }, function (err) {
        if (tries < LIMITS.putTries) return one(c, it, tries + 1);
        if (String((err && err.message) || '') !== 'network' && c.__mm) c.__mm.sig = null;   // 연결 문제가 아닌 실패(서명 불일치 등)는 다시 시도할 때 새 서명을 받는다
        var why = String((err && err.message) || ''); try { console.warn('[올리기 실패]', why); } catch (x) {}
        // 'network' = 브라우저가 저장소 답을 받지 못함(저장소가 이 사이트를 허용하지 않을 때도 이렇게 보인다), 'http 403' = 서명 주소가 맞지 않음
        fail(c, why === 'network' ? '올리지 못했어요. 인터넷을 확인하고 다시 시도해 주세요. 계속 안 되면 저장소 설정 문제일 수 있어요. (오류: 연결 거부)' : why.indexOf('http ') === 0 ? '올리지 못했어요. 저장소가 파일을 받지 않았어요. (오류: ' + why.slice(5) + ')' : '올리지 못했어요. 인터넷을 확인하고 다시 시도해 주세요.');
      });
    }
    list.addEventListener('click', function (e) {
      var rt = e.target.closest('.mm-retry'); if (rt) { var c = rt.closest('.pimg-card'); rt.remove(); c.dataset.up = 'busy'; c.querySelector('.pimg-state').textContent = '다시 올리는 중…'; c.querySelector('.mm-bar2>i').style.width = '0'; host.changed(); retry(c); return; }
      var up = e.target.closest('.pimg-up'), dn = e.target.closest('.pimg-dn');
      if (up || dn) {
        var cd = (up || dn).closest('.pimg-card'), sib = up ? cd.previousElementSibling : cd.nextElementSibling;
        if (sib && sib.classList.contains('pimg-card')) { up ? list.insertBefore(cd, sib) : list.insertBefore(sib, cd); host.changed(); (up || dn).focus(); }
      }
    });
    // 손잡이를 끌어서 순서 바꾸기 (마우스·터치 공용)
    list.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('.pimg-grip'); if (!g) return;
      var card = g.closest('.pimg-card'); e.preventDefault();
      card.classList.add('mm-drag');
      // 카드를 옮기면 손잡이도 문서에서 떼었다 붙여지므로, 움직임은 손잡이가 아니라 문서 전체에서 듣는다
      var move = function (ev) {
        var cards = Array.prototype.filter.call(list.children, function (n) { return n.classList.contains('pimg-card') && n !== card; });
        var ref = null;
        for (var i = 0; i < cards.length; i++) { var r = cards[i].getBoundingClientRect(); if (ev.clientY < r.top + r.height / 2) { ref = cards[i]; break; } }
        var target = ref || list.querySelector('.pimg-add') || null;
        if (target !== card.nextElementSibling) list.insertBefore(card, target);
      };
      var end = function () {
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', end);
        card.classList.remove('mm-drag'); host.changed();
      };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
    });
    list.__mm = { changed: function () { host.changed(); }, setCount: function (t) { if (bar) bar.querySelector('.mm-count').textContent = t; }, release: function (c) { if (c.__mm && c.__mm.url && !c.__mm.shared) URL.revokeObjectURL(c.__mm.url); } };
  }


  // ---------- 소리 올리기(내 음악·내 목소리): 파일 목록 + 내 컴퓨터에서 고르기 ----------
  // RWMedia.audio(box, { max, token(), changed() }) → { urls(), busy(), names(), count() }.  올린 주소(읽기 주소)는 urls() 로 받는다.
  // 목록을 한 번에 n개씩만 처리한다(휴대폰에서 100장을 한꺼번에 풀지 않게)
  function pool(list, n, fn) {
    var i = 0, out = new Array(list.length);
    function next() { if (i >= list.length) return Promise.resolve(); var k = i++; return Promise.resolve(fn(list[k])).then(function (r) { out[k] = r; return next(); }); }
    var w = []; for (var j = 0; j < Math.min(n, list.length); j++) w.push(next());
    return Promise.all(w).then(function () { return out; });
  }
  function audio(box, o) {
    if (!box) return null; if (box.__au) return box.__au;
    injectCss();
    var items = [], seq = 0, say;
    var root = el('<div class="mm-au"><div class="pimg-top"><button type="button" class="mm-pick">내 컴퓨터에서 올리기</button><span class="mm-hint"></span></div><p class="mm-msg" role="status"></p><ul class="mm-au-list"></ul><input type="file" class="mm-file" accept="' + (o.image ? '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp' : '.mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/mp4') + '" multiple hidden></div>');
    box.appendChild(root);
    var pick = root.querySelector('.mm-pick'), file = root.querySelector('.mm-file'), ul = root.querySelector('.mm-au-list'), hint = root.querySelector('.mm-hint'), msg = root.querySelector('.mm-msg');
    say = function (t) { msg.textContent = t || ''; };
    var more = null;   // grid: 마지막 칸 「더 넣기」(.mm-au-li 가 아니라 장수에 안 들어간다)
    if (o.grid) {
      root.classList.add('mm-grid');
      more = el('<li class="mm-au-more"><button type="button">＋<br>더 넣기</button></li>'); ul.appendChild(more);
      more.firstChild.addEventListener('click', function () { file.click(); });
      // 카드에는 두 줄(6장)만. 「모두 보기」는 같은 목록을 큰 창으로 연다(순서·빼기 동작이 그대로)
      var dlg = el('<dialog class="mm-dlg" open><div class="mm-dlg-h"><b></b><button type="button">닫기</button></div><p class="mm-dlg-f">끌어서 순서를 바꿀 수 있어요. ✕ 를 누르면 그 사진만 빠져요. 주황 테두리는 남는 사진이에요.</p></dialog>');
      var all = el('<button type="button" class="mm-all"></button>');
      root.insertBefore(dlg, ul); dlg.insertBefore(ul, dlg.lastChild); root.insertBefore(all, dlg.nextSibling);
      var inline = function () { if (dlg.open) dlg.close(); dlg.setAttribute('open', ''); };
      all.addEventListener('click', function () { dlg.removeAttribute('open'); dlg.showModal(); });
      dlg.querySelector('button').addEventListener('click', inline);
      dlg.addEventListener('close', function () { if (!dlg.open) dlg.setAttribute('open', ''); });
      new MutationObserver(function () {
        var n = ul.querySelectorAll('.mm-au-li').length;
        all.style.display = n > 6 ? 'flex' : 'none'; all.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>모두 보기 ' + n + '장'; dlg.querySelector('b').textContent = '사진 모두 보기 · ' + n + '장';
        if (!n && dlg.matches(':modal')) inline();
      }).observe(ul, { childList: true });
    }
    function max() { return o.image ? (o.max || 100) : (o.max ? Math.min(o.max, LIMITS.audioMax) : LIMITS.audioMax); }   // 시트 설정(audioMax)이 더 작으면 그 값
    function paintHint() { hint.textContent = o.grid ? '번호 순서대로 나와요 · 끌어서 순서를 바꿀 수 있어요 · JPG·PNG·WEBP' : o.image ? 'JPG·PNG·WEBP · 최대 ' + max() + '장 · 올리기 전에 자동으로 줄여요 · 위에서부터 차례로 나와요' : 'MP3·WAV·M4A · 한 개 ' + LIMITS.audioMB + 'MB까지' + (max() > 1 ? ' · 최대 ' + max() + '개' : ''); }
    paintHint();
    function changed() { if (o.changed) o.changed(); }
    function paint(it) {
      var li = it.li; li.dataset.up = it.state;
      li.querySelector('.mm-au-st').textContent = it.state === 'ok' ? '올렸어요' : it.state === 'fail' ? it.msg : it.state === 'prep' ? '준비 중…' : '올리는 중…';
      var rt = li.querySelector('.mm-retry'); if (it.state === 'fail' && !rt && !(o.image && !it.blob)) { var b = el('<button type="button" class="mm-retry">다시 시도</button>'); li.appendChild(b); } else if (it.state !== 'fail' && rt) rt.remove();
    }
    function upOne(it) {
      it.state = 'busy'; paint(it); changed();
      var g = it.sig && Date.now() - it.sig.at < 800 * 1000 ? Promise.resolve(it.sig.it) : sign({ token: o.token }, [{ name: it.file.name, size: (it.blob || it.file).size, type: it.type, bg: it.file.rwUp || it.file.rwBg }]).then(function (a) { it.sig = { it: a[0], at: Date.now() }; return a[0]; });
      return g.then(function (sg) {
        return put(it.li, sg, it.blob || it.file).catch(function () { return put(it.li, sg, it.blob || it.file); }).then(function () { it.url = sg.readUrl; it.state = 'ok'; }, function () { it.sig = null; throw new Error('올리지 못했어요. 인터넷을 확인하고 다시 시도해 주세요.'); });
      }).catch(function (e) { it.state = 'fail'; it.msg = e.message || '올리기에 실패했어요.'; }).then(function () { if (it.li.isConnected) paint(it); changed(); });
    }
    function take(files) {
      say(''); if (!files.length) return;
      var sk = { type: 0, big: 0, dup: 0, full: 0 }, have = {}; items.forEach(function (x) { have[fkey(x.file)] = 1; });
      var add = [];
      files.forEach(function (f) {
        var t = o.image ? (OK_TYPE[f.type] ? 'image/jpeg' : null) : audioType(f); if (!t) { sk.type++; return; }
        if (!o.image && f.size > LIMITS.audioMB * 1024 * 1024) { sk.big++; return; }
        var k = fkey(f); if (have[k]) { sk.dup++; return; } have[k] = 1;
        if (items.length + add.length >= max()) { sk.full++; return; }
        add.push({ file: f, type: t });
      });
      var t = [];
      if (sk.type) t.push(o.image ? '사진은 JPG·PNG·WEBP만 올릴 수 있어요 (' + sk.type + '장 건너뜀).' : '소리는 MP3·WAV·M4A만 올릴 수 있어요 (' + sk.type + '개 건너뜀).');
      if (sk.big) t.push('한 개는 ' + LIMITS.audioMB + 'MB까지예요 (' + sk.big + '개 건너뜀).');
      if (sk.dup) t.push('이미 넣은 파일 ' + sk.dup + '개는 건너뛰었어요.');
      if (sk.full) t.push('최대 ' + max() + (o.image ? '장' : '개') + '까지라 ' + sk.full + (o.image ? '장' : '개') + '는 넣지 못했어요.');
      say(t.join(' '));
      add.forEach(function (it) {
        it.id = ++seq; it.state = 'busy';
        it.li = el('<li class="mm-au-li"><div class="mm-au-row"><b></b><span class="mm-au-st"></span>' + (o.image ? '<span class="pimg-mv"><button type="button" class="pimg-grip" aria-label="끌어서 순서 바꾸기" title="끌어서 순서 바꾸기">⠿</button><button type="button" class="pimg-up" aria-label="위로">▲</button><button type="button" class="pimg-down" aria-label="아래로">▼</button></span>' : '') + '<button type="button" class="mm-au-x" aria-label="빼기">✕</button></div><div class="mm-bar2" aria-hidden="true"><i></i></div></li>');
        it.li.querySelector('b').textContent = it.file.rwBg ? it.file.name.replace(/^배경-|\.jpg$/g, '') : it.file.name; it.li.__it = it; ul.insertBefore(it.li, more); items.push(it);
      });
      if (!add.length) return;
      changed();
      // 사진은 먼저 줄인다(긴 변 2048px). 서명은 묶어서 받는다(하루 한도가 한 번씩만 깎인다)
      pool(add, LIMITS.conc, function (it) {
        if (!o.image) { paint(it); return Promise.resolve(it); }
        it.state = 'prep'; paint(it);
        return shrink(it.file).then(function (b) {
          it.blob = b; it.state = 'busy'; paint(it);
          var im = new Image(); im.alt = ''; im.className = 'mm-au-th'; it.th = URL.createObjectURL(b); im.src = it.th; it.li.querySelector('.mm-au-row').insertBefore(im, it.li.querySelector('b')); return it;
        }, function () { it.state = 'fail'; it.msg = '이 사진은 열 수 없어요. ✕ 로 빼 주세요.'; paint(it); return null; });
      }).then(function (rs) {
        var good = rs.filter(Boolean), chunks = []; for (var i = 0; i < good.length; i += LIMITS.batch) chunks.push(good.slice(i, i + LIMITS.batch));
        changed();
        return chunks.reduce(function (pr, ch) {
          return pr.then(function () {
            return sign({ token: o.token }, ch.map(function (it) { return { name: it.file.name, size: (it.blob || it.file).size, type: it.type, bg: it.file.rwUp || it.file.rwBg }; })).then(function (a) {
              ch.forEach(function (it, i) { it.sig = { it: a[i], at: Date.now() }; });
              return pool(ch, LIMITS.conc, upOne);
            }, function (e) { ch.forEach(function (it) { it.state = 'fail'; it.msg = e.message || '올리기에 실패했어요.'; if (it.li.isConnected) paint(it); }); changed(); });
          });
        }, Promise.resolve());
      });
    }
    pick.addEventListener('click', function () { file.click(); });
    file.addEventListener('change', function () { take(Array.prototype.slice.call(file.files)); file.value = ''; });
    ['dragenter', 'dragover'].forEach(function (n) { root.addEventListener(n, function (e) { e.preventDefault(); root.classList.add('mm-over'); }); });
    ['dragleave', 'drop'].forEach(function (n) { root.addEventListener(n, function (e) { e.preventDefault(); root.classList.remove('mm-over'); }); });
    root.addEventListener('drop', function (e) { take(Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || [])); });
    ul.addEventListener('mm-reup', function (e) { var it = e.target.__it; if (it && (it.state === 'ok' || it.state === 'fail')) { it.sig = null; it.url = ''; upOne(it); } });
    ul.addEventListener('click', function (e) {
      var li = e.target.closest('.mm-au-li'); if (!li) return; var it = li.__it;
      if (e.target.closest('.mm-au-x')) { items = items.filter(function (x) { return x !== it; }); if (it.th) URL.revokeObjectURL(it.th); li.remove(); say(''); changed(); }
      else if (e.target.closest('.mm-retry')) upOne(it);
      else {   // 사진 순서: ▲▼ 한 칸씩
        var up = e.target.closest('.pimg-up'), dn = e.target.closest('.pimg-down'), sib = up ? li.previousElementSibling : dn ? li.nextElementSibling : null;
        if (sib && sib.__it) { up ? ul.insertBefore(li, sib) : ul.insertBefore(sib, li); reorder(); (up || dn).focus(); }
      }
    });
    function reorder() { items = Array.prototype.map.call(ul.querySelectorAll('.mm-au-li'), function (n) { return n.__it; }); changed(); }   // 화면 순서 = urls() 순서
    ul.addEventListener('pointerdown', function (e) {   // 손잡이를 끌어서 순서 바꾸기 (마우스·터치 공용)
      var g = e.target.closest(o.grid && e.pointerType === 'mouse' ? '.pimg-grip, .mm-au-th' : '.pimg-grip'); if (!g) return;
      var li = g.closest('.mm-au-li'); e.preventDefault(); li.classList.add('mm-drag');
      var move = function (ev) {
        var ref = Array.prototype.filter.call(ul.querySelectorAll('.mm-au-li'), function (n) { var r = n.getBoundingClientRect(); return n !== li && (o.grid ? ev.clientY < r.top || (ev.clientY < r.bottom && ev.clientX < r.left + r.width / 2) : ev.clientY < r.top + r.height / 2); })[0] || more;
        if (ref !== li.nextElementSibling) ul.insertBefore(li, ref);
      };
      var end = function () {
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', end); document.removeEventListener('pointercancel', end);
        li.classList.remove('mm-drag'); reorder();
      };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
    });
    box.__au = {
      urls: function () { return items.filter(function (x) { return x.state === 'ok'; }).map(function (x) { return x.url; }); },
      names: function () { return items.filter(function (x) { return x.state === 'ok'; }).map(function (x) { return x.file.name; }); },
      busy: function () { return items.some(function (x) { return x.state === 'busy' || x.state === 'prep'; }); },
      failed: function () { return items.some(function (x) { return x.state === 'fail'; }); },
      repaint: paintHint
    };
    return box.__au;
  }

  // 시트 '설정'(site-config 의 upload 블록)에서 받은 한도로 바꾼다. 범위 밖이거나 숫자가 아닌 값은 무시한다. 이미 그려진 안내 문구는 다음에 그릴 때부터 바뀐다.
  function setLimits(u) {
    if (!u || typeof u !== 'object') return;
    function pick(v, lo, hi, set) { v = Number(v); if (isFinite(v) && v >= lo && v <= hi) set(Math.round(v)); }
    pick(u.photoMB, 1, 30, function (v) { LIMITS.maxMB = v; });
    pick(u.videoMB, 10, 300, function (v) { LIMITS.videoMB = v; });
    pick(u.videoMax, 1, 10, function (v) { LIMITS.videoMax = v; });
    pick(u.videoDay, 1, 50, function (v) { LIMITS.videoDay = v; });
    pick(u.audioMB, 1, 100, function (v) { LIMITS.audioMB = v; });
    pick(u.audioMax, 1, 10, function (v) { LIMITS.audioMax = v; });
  }
  // 그림 한 장 올리기(영상 꾸미기의 그림 문구): 줄이지 않고 그대로(PNG 투명 유지). 5MB까지. → Promise<읽기 주소>
  function uploadOne(file, token) {
    if (!file || !OK_TYPE[file.type]) return Promise.reject(new Error('그림은 PNG·JPG·WEBP만 올릴 수 있어요.'));
    if (file.size > 5 * 1048576) return Promise.reject(new Error('그림은 5MB까지 올릴 수 있어요.'));
    return sign({ token: function () { return token; } }, [{ name: file.name || 'image', size: file.size, type: file.type }]).then(function (items) {
      return put(document.createElement('div'), items[0], file).then(function () { return items[0].readUrl; });
    });
  }
  // 영상 꾸미기 「파일 ▸ 내 미디어」: 사진이면 uploadOne 그대로, 영상이면 원본 그대로 올린다(한도는 LIMITS.videoMB). → Promise<읽기 주소>
  function uploadFile(file, token) {
    var vt = file && videoType(file);
    if (!vt) return uploadOne(file, token);
    if (file.size > LIMITS.videoMB * 1048576) return Promise.reject(new Error('영상 한 개는 ' + LIMITS.videoMB + 'MB까지 올릴 수 있어요.'));
    return sign({ token: function () { return token; } }, [{ name: file.name || 'video', size: file.size, type: vt }]).then(function (items) {
      return put(document.createElement('div'), items[0], file).then(function () { return items[0].readUrl; });
    });
  }
  // 「내 미디어」 신청 때 한꺼번에 올리기. 사진은 줄이고 영상은 그대로. 올린 것은 it.up 에 남겨 다시 올리지 않는다(20시간).
  // items = [{ file, video, up? }] · token() = 로그인 값(오래 걸리므로 묶음마다 새로 읽는다) → Promise (하나라도 실패하면 거절)
  function uploadMany(items, token, progress) {
    var 남은 = items.filter(function (it) { return !(it.up && Date.now() - it.up.at < 72e6); }), 끝 = items.length - 남은.length;
    var 알림 = function () { if (progress) progress(끝, items.length); };
    var 묶음 = [], b = [], v = 0;
    남은.forEach(function (it) {
      if (b.length >= LIMITS.batch || (it.video && v >= LIMITS.videoMax)) { 묶음.push(b); b = []; v = 0; }
      b.push(it); if (it.video) v++;
    });
    if (b.length) 묶음.push(b);
    알림();
    return 묶음.reduce(function (pr, ch) {
      return pr.then(function () {
        return pool(ch, LIMITS.conc, function (it) {
          if (it.video) return Promise.resolve({ blob: it.file, type: videoType(it.file), name: it.file.name });
          return shrink(it.file).then(function (bl) { return { blob: bl, type: 'image/jpeg', name: it.file.name.replace(/\.[^.]*$/, '') + '.jpg' }; });
        }).then(function (up) {
          return sign({ token: token }, up.map(function (u) { return { name: u.name, type: u.type, size: u.blob.size }; })).then(function (sg) {
            var 실패 = null;   // 실패해도 같은 묶음의 나머지는 끝까지 올린다(다시 누를 때 덜 올린다)
            return pool(ch.map(function (it, i) { return i; }), LIMITS.conc, function (i) {
              var d = document.createElement('div');
              return put(d, sg[i], up[i].blob).catch(function () { return put(d, sg[i], up[i].blob); })
                .then(function () { ch[i].up = { u: sg[i].readUrl, at: Date.now() }; 끝++; 알림(); }, function () { 실패 = new Error('올리지 못한 파일이 있어요(' + ch[i].file.name + '). 인터넷을 확인하고 다시 눌러 주세요.'); });
            }).then(function () { if (실패) throw 실패; });
          });
        });
      });
    }, Promise.resolve());
  }
  function fits(file) {   // 신청 전에 걸러낼 수 있는 것
    var v = videoType(file);
    if (v) return file.size > LIMITS.videoMB * 1048576 ? '영상 한 개는 ' + LIMITS.videoMB + 'MB까지예요 (' + file.name + '). 큰 영상은 구글 드라이브 폴더로 넣어 주세요.' : '';
    return /^video\//.test(file.type) ? '올릴 수 없는 영상 형식이에요 (' + file.name + '). MP4·MOV·WEBM 으로 바꿔 주세요.' : '';
  }
  window.RWMedia = { videoDay: function () { return LIMITS.videoDay; }, uploadMany: uploadMany, fits: fits, mount: mount, audio: audio, setLimits: setLimits, uploadOne: uploadOne, uploadFile: uploadFile };
})();
