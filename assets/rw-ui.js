// 떠 있는 화면 부품 공용 파일: 토스트 · 확인창(모달) · 툴팁. 유리 효과는 떠 있는 것에만 쓴다.
//  RWUI.toast(글, { action:'되돌리기', onAction:fn })   alt·onAlt = 단추 하나 더   RWUI.hide()
//  RWUI.confirm({ title, msg, ok, cancel }).then(function (yes) {})   alt = 가운데 단추 하나 더(누르면 'alt'. 이때는 ok · alt · cancel 순서로 놓이고 처음 초점은 ok)
//  <button data-tip="설명">  → 마우스를 올리거나 키보드로 고르면 말풍선
(function () {
  'use strict';
  var CSS = [
    '.rwu-glass{background:rgba(32,34,40,.72);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid rgba(255,255,255,.14);box-shadow:0 12px 36px rgba(0,0,0,.6);color:#f3f4f6;font:500 15px/1.5 "IBM Plex Sans KR","Noto Sans KR","Noto Sans CJK KR",sans-serif;box-sizing:border-box}',
    '.rwu-glass *{box-sizing:border-box}',
    '.rwu-glass button{font:inherit;margin:0;min-height:0;width:auto;box-shadow:none;transform:none;letter-spacing:normal;cursor:pointer;line-height:1.3}',
    '.rwu-glass button:focus-visible{outline:2px solid #e2a23c;outline-offset:2px}',
    '.rwu-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:9600;display:flex;align-items:center;gap:12px;padding:10px 12px 10px 16px;border-radius:12px;width:max-content;max-width:calc(100vw - 24px)}',
    '.rwu-toast[hidden]{display:none}.rwu-toast svg{width:20px;height:20px;flex:none;fill:none;stroke:#e2a23c;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '.rwu-toast button{flex:none;height:36px;padding:0 14px;border-radius:8px;border:1px solid #e2a23c;background:transparent;color:#f6cf86;font-weight:700}.rwu-toast button:hover{background:#e2a23c;color:#1a1204}',
    '.rwu-back{position:fixed;inset:0;z-index:9700;background:rgba(0,0,0,.62);display:grid;place-items:center;padding:16px}',
    '.rwu-box{width:min(420px,100%);border-radius:16px;padding:20px}.rwu-box h3{margin:0 0 8px;font-family:inherit;font-size:18px;font-weight:600;line-height:1.4;letter-spacing:normal;color:#fff}.rwu-box p{margin:0 0 18px;color:#c9ccd4;font-weight:400;word-break:keep-all}',
    '.rwu-row{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}.rwu-row button{height:44px;padding:0 18px;border-radius:10px;border:1px solid #454852;background:#17181b;color:#f3f4f6}.rwu-row button:hover{border-color:#e2a23c}.rwu-row button.rwu-yes{background:#e2a23c;border-color:#e2a23c;color:#1a1204;font-weight:700}',
    '.rwu-tip{position:fixed;z-index:9800;pointer-events:none;padding:5px 10px;border-radius:8px;font-size:14px;max-width:min(260px,calc(100vw - 16px));word-break:keep-all}.rwu-tip[hidden]{display:none}'
  ].join('');
  var box = null, timer = 0, tip = null, asking = null;
  function make(cls, html) {
    if (!document.getElementById('rwu-style')) { var s = document.createElement('style'); s.id = 'rwu-style'; s.textContent = CSS; document.head.appendChild(s); }
    var d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; document.body.appendChild(d); return d;
  }

  function hide() { clearTimeout(timer); if (box) { box.hidden = true; box.textContent = ''; } }
  function toast(msg, o) {
    o = o || {};
    if (!box) { box = make('rwu-glass rwu-toast'); box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); box.addEventListener('mouseenter', function () { clearTimeout(timer); }); box.addEventListener('mouseleave', wait); box.addEventListener('focusin', function () { clearTimeout(timer); }); box.addEventListener('focusout', wait); }
    hide();
    box.__ms = o.action ? 6000 : 2600;
    box.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span></span>';
    box.querySelector('span').textContent = msg;
    [[o.action, o.onAction], [o.alt, o.onAlt]].forEach(function (a) {
      if (!a[0]) return;
      var b = document.createElement('button'); b.type = 'button'; b.textContent = a[0];
      b.onclick = function () { hide(); a[1](); }; box.appendChild(b);
    });
    box.hidden = false; wait();
  }
  function wait() { clearTimeout(timer); timer = setTimeout(hide, box.__ms); }

  function confirm(o) {
    if (asking) return asking;
    asking = new Promise(function (done) {
      var from = document.activeElement;
      var back = make('rwu-back', '<div class="rwu-glass rwu-box" role="alertdialog" aria-modal="true" aria-labelledby="rwu-h" aria-describedby="rwu-p"><h3 id="rwu-h"></h3><p id="rwu-p"></p><div class="rwu-row"><button type="button" data-a="0"></button><button type="button" class="rwu-yes" data-a="1"></button></div></div>');
      var b = back.querySelectorAll('button');
      back.querySelector('h3').textContent = o.title; back.querySelector('p').textContent = o.msg || '';
      b[0].textContent = o.cancel || '취소'; b[1].textContent = o.ok || '확인';
      if (o.alt) {
        var 가운데 = document.createElement('button'); 가운데.type = 'button'; 가운데.dataset.a = '2'; 가운데.textContent = o.alt;
        b[0].parentNode.append(b[1], 가운데, b[0]); b = back.querySelectorAll('button');
      }
      var end = function (yes) { window.removeEventListener('keydown', key, true); back.remove(); asking = null; if (from && from.isConnected) from.focus(); done(yes); };
      // window 에서 먼저 받아 뒤 창(꾸미기)의 Esc 처리로 넘어가지 않게 한다
      var key = function (e) {
        e.stopPropagation();
        if (e.repeat) return e.preventDefault();   // 눌린 채인 Esc 가 창을 바로 닫지 않게
        if (e.key === 'Escape') { e.preventDefault(); end(false); }
        else if (e.key === 'Tab') { e.preventDefault(); if (o.alt) b[(Array.prototype.indexOf.call(b, document.activeElement) + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); else (document.activeElement === b[0] ? b[1] : b[0]).focus(); }
      };
      window.addEventListener('keydown', key, true);
      back.addEventListener('click', function (e) { e.stopPropagation(); var t = e.target.closest('button'); if (t) end(t.dataset.a === '2' ? 'alt' : t.dataset.a === '1'); else if (e.target === back) end(false); });
      b[0].focus();
    });
    return asking;
  }

  function show(el) {
    if (!tip) { tip = make('rwu-glass rwu-tip'); tip.setAttribute('role', 'tooltip'); }
    tip.textContent = el.getAttribute('data-tip'); tip.hidden = false;
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = (r.top - h - 8 > 4 ? r.top - h - 8 : r.bottom + 8) + 'px';
  }
  function off() { if (tip) tip.hidden = true; }
  var target = function (e) { return e.target.closest && e.target.closest('[data-tip]'); };
  document.addEventListener('pointerover', function (e) { var t = e.pointerType === 'mouse' && target(e); if (t) show(t); else off(); }, true);
  document.addEventListener('focusin', function (e) { var t = target(e); if (t && t.matches(':focus-visible')) show(t); }, true);
  ['focusout', 'pointerdown', 'keydown', 'scroll'].forEach(function (n) { document.addEventListener(n, off, true); });

  window.RWUI = { toast: toast, hide: hide, confirm: confirm };
})();
