// 「내 미디어」 AI 자동 편집: 6단계 안의 줄 · 안내 창 · 진행 · 결과 · 「AI 편집 전으로」. 설계: 본부 docs/AI편집_설계_v1.md §2
// 설정 AI편집_사용 + 기능 공개 'AI편집' 이면 서버(n8n album-ai)를 부른다. 주소에 ?aimock=1 을 붙인 탭은 가짜 답(시험용, 포인트 안 씀).
(function () {
  'use strict';
  try { var q = /[?&]aimock=([01])/.exec(location.search); if (q) sessionStorage.setItem('rw_aimock', q[1]); } catch (e) {}
  var 시험 = function () { try { return sessionStorage.getItem('rw_aimock') === '1'; } catch (e) { return false; } };
  var API = 'https://bald-buffalo.pikapod.net/webhook/album-ai';
  var 설정 = function () { var c = window.__rwAlbumCfg; return (c && c.ai) || null; };
  var 진짜 = function () { var c = 설정(); return !!(c && c.on && window.RWFlags && window.RWFlags.has('AI편집') && window.RWMedia); };
  var 요금 = function () { var c = 설정(); return 시험() || !c ? 15 : c.price; };
  var S = { 전: null, mark: null, 끝: '', 창: null, host: null };
  var svg = function (d) { return '<svg class="ai-i" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var I = {
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    mood: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    order: '<path d="M7 4v16M3 16l4 4 4-4M14 6h7M14 12h5M14 18h3"/>',
    memo: '<path d="M4 20l1-4L16 5l3 3L8 19z M14 7l3 3"/>',
    good: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    count: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/>'
  };
  var 분위기들 = [['추모', '추모'], ['여행', '여행'], ['돌', '돌·생일'], ['결혼', '결혼'], ['칠순', '칠순·환갑'], ['운동회', '운동회'], ['회사', '회사'], ['일상', '일상']];
  var 장점 = ['사진을 시간순으로 놓아요', '장면 시간과 화면 전환을 정해요', '어울리는 사진을 함께 보여 줘요', '분위기에 맞는 글꼴을 골라요', '짧은 글 초안을 써요'];
  var 한계들 = function () { return ['날짜가 없는 사진은 순서가 틀릴 수 있어요', 'AI는 이름과 관계를 몰라요. 글을 꼭 확인해 주세요', '비슷한 사진은 빼지 않고 표시만 해요', '사진을 고치거나 선명하게 만들지 않아요', '영상은 내용을 보지 않고 순서만 정해요', '결과가 마음에 들지 않아도 ' + 요금() + 'P는 돌려드리지 않아요. AI가 만들지 못하면 모두 돌려드려요']; };
  var CSS = '.ai-i{width:20px;height:20px;fill:none;stroke:#e2a23c;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}'
    + '#al-ai{margin-top:12px}#al-ai .ai-done{margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}#al-ai .ai-done p{margin:0;flex:1 1 100%}'
    + '.ai-back{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.8);display:grid;place-items:center;padding:12px}'
    + '.ai-box{box-sizing:border-box;width:min(720px,100%);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow-y:auto;background:#000;border:1px solid var(--line);border-radius:16px;padding:20px;color:var(--ink);display:grid;gap:16px}'
    + '.ai-box h3{margin:0;font-size:1.15rem;display:flex;gap:8px;align-items:center}.ai-h{display:flex;gap:8px;align-items:center;font-weight:600;margin:0 0 8px}'
    + '.ai-chips{display:flex;flex-wrap:wrap;gap:8px}.ai-chips button{border:1.5px solid var(--line);background:transparent;color:var(--ink);border-radius:10px;padding:8px 14px;font:inherit;cursor:pointer}.ai-chips button:hover{border-color:#e2a23c}'
    + '.ai-chips button.on{border-color:#e2a23c;box-shadow:0 0 0 1px #e2a23c}.ai-chips button.on::after{content:" ✓";color:#e2a23c}'
    + '.ai-box input{box-sizing:border-box;width:100%;background:transparent;border:1px solid var(--line);border-radius:10px;color:var(--ink);font:inherit;padding:10px 12px}'
    + '.ai-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:640px){.ai-two{grid-template-columns:1fr}}.ai-two section{border:1px solid var(--line);border-radius:12px;padding:12px 14px}.ai-two ul{margin:0;padding-left:18px;display:grid;gap:4px}'
    + '.ai-note{margin:0;line-height:1.5}.ai-row{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}.ai-test{margin:0;border:1px dashed #e2a23c;border-radius:10px;padding:8px 12px;color:#f6cf86}';

  var 복사 = function (o) { return JSON.parse(JSON.stringify(o)); };
  var 글 = function (s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; };
  var mmss = function (s) { s = Math.round(s); return (s >= 60 ? Math.floor(s / 60) + '분 ' : '') + (s % 60) + '초'; };

  function 예상(list) {
    var 영 = 0, n = 0; list.forEach(function (it) { if (it.video || it.isVideo) 영 += it.isVideo ? it.dsec || 0 : it.dur || 0; else n++; });
    var 초 = (window.__rwAlbumCfg && window.__rwAlbumCfg.sec) || 5;
    return [n * 초 * 0.8 + 영, n * 초 * 1.1 + 9 + 영];
  }

  // 가짜 답: 서버가 줄 편집안과 같은 모양
  function 가짜안(list, 순서) {
    var 번호 = list.map(function (it, n) { return n; });
    if (순서 === '시간순') 번호.sort(function (a, b) { return (list[a].at || 0) - (list[b].at || 0) || a - b; });
    var tl = [], k = 0, 멘트 = ['함께한 하루', '오래 기억할 순간', '웃음이 가득했던 날'];
    for (var i = 0; i < 번호.length; k++) {
      var 둘 = k % 6 === 3 && i + 1 < 번호.length, e = { p: 둘 ? [번호[i], 번호[i + 1]] : [번호[i]] };
      if (k % 5 === 1) e.ct = 멘트[(k / 5 | 0) % 멘트.length];
      tl.push(e); i += e.p.length;
    }
    return { title: '우리의 소중한 날', ending: '고맙습니다', tl: tl, mark: { dup: list.length > 1 ? [[번호[0], 번호[1]]] : [], check: list.length > 2 ? [{ i: 번호[2], why: '흐릿한 사진' }] : [] } };
  }

  function 닫기() { if (!S.창) return; S.창.remove(); S.창 = null; document.removeEventListener('keydown', 키); }
  function 키(e) { if (e.key === 'Escape' && S.창 && !S.창.dataset.busy) 닫기(); }

  function 열기() {
    var host = S.host, list = host.list();
    if (!list.length) return;
    닫기();
    var r = 예상(list), 가 = host.price(r[0]), 나 = host.price(r[1]), 사 = list.filter(function (it) { return !(it.video || it.isVideo); }).length;
    var 머리 = function (i, t) { return '<p class="ai-h">' + svg(i) + t + '</p>'; };
    var 칩 = function (k, v, t, on) { return '<button type="button" data-' + k + '="' + v + '" aria-pressed="' + !!on + '"' + (on ? ' class="on"' : '') + '>' + t + '</button>'; };
    var 목록 = function (a) { return '<ul>' + a.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; };
    var back = document.createElement('div'); back.className = 'ai-back';
    back.innerHTML = '<div class="ai-box" role="dialog" aria-modal="true" aria-labelledby="ai-h"><h3 id="ai-h">' + svg(I.spark) + 'AI 자동 편집</h3>'
      + (시험() ? '<p class="ai-test">시험용 화면이에요. 결과는 가짜이고 포인트는 빠지지 않아요.</p>' : '<div id="ai-again" hidden></div>')
      + '<div>' + 머리(I.mood, '분위기') + '<div class="ai-chips" id="ai-mood">' + 분위기들.map(function (m) { return 칩('m', m[0], m[1]); }).join('') + '</div></div>'
      + '<div>' + 머리(I.order, '순서') + '<div class="ai-chips" id="ai-order">' + 칩('o', '시간순', '시간순으로', true) + 칩('o', '그대로', '지금 순서 그대로') + '</div></div>'
      + '<div>' + 머리(I.memo, '알려 줄 내용 (선택)') + '<input id="ai-memo" type="text" maxlength="100" aria-label="알려 줄 내용" placeholder="이름, 날짜, 행사 이름. 적은 것만 글에 써요"></div>'
      + '<div class="ai-two"><section>' + 머리(I.good, 'AI가 해 드려요') + 목록(장점) + '</section><section>' + 머리(I.warn, '알아 두세요') + 목록(한계들()) + '</section></div>'
      + '<p class="ai-h">' + svg(I.count) + '<span>사진 ' + 사 + '장 · 예상 영상 길이 약 ' + mmss(r[0]) + ' ~ ' + mmss(r[1]) + ' · AI 편집 ' + 요금() + 'P' + (가 ? ' · 영상 제작 예상 ' + (가 === 나 ? 가 : 가 + '~' + 나) + 'P (신청할 때 따로)' : '') + 내포인트() + '</span></p>'
      + (host.꾸몄나() ? '<p class="ai-note">지금 꾸민 모양이 바뀌어요. 쓴 글은 남아요. 언제든 AI 편집 전으로 돌릴 수 있어요.</p>' : '')
      + '<p class="ai-note">' + svg(I.eye) + ' AI 편집을 위해 사진을 작게 줄여 Google Gemini에 보내요. 얼굴로 누구인지 찾지 않아요. 원하지 않으면 직접 꾸미기를 쓰세요. <a href="./terms.html" target="_blank" rel="noopener">개인정보처리방침</a></p>'
      + '<div class="ai-row"><button type="button" class="cz-btn" id="ai-self">직접 꾸미기</button><button type="button" class="cz-btn cz-main" id="ai-go" disabled>' + 요금() + 'P 쓰고 시작</button></div></div>';
    document.body.appendChild(back); S.창 = back; document.addEventListener('keydown', 키);
    var 고른 = { m: '', o: '시간순' };
    back.addEventListener('click', function (e) {
      if (e.target === back && !back.dataset.busy) return 닫기();
      var b = e.target.closest('button'); if (!b || back.dataset.busy) return;
      if (b.id === 'ai-self') { 닫기(); return host.꾸미기(); }
      if (b.id === 'ai-go') return (시험() ? 시작 : 보내기)(고른, back.querySelector('#ai-memo').value.trim());
      if (b.id === 'ai-more') return 이어받기(list.slice());
      if (b.id === 'ai-old') { try { return 채우기(list.slice(), 지난, {}); } catch (err) { console.error(err); return 실패('화면은 그대로예요. 다시 눌러 주세요.'); } }
      var k = b.dataset.m ? 'm' : b.dataset.o ? 'o' : ''; if (!k) return;
      고른[k] = b.dataset[k];
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      back.querySelector('#ai-go').disabled = !고른.m;
    });
    back.querySelector('#ai-mood button').focus();
    // 같은 사진의 지난 결과(7일)가 있으면 무료로 다시 채울 수 있게 한다
    var tok = 토큰(); 지난 = null;
    if (!시험() && tok) 부르기('-status', { idToken: tok, fingerprint: 지문(list) }).then(function (j) {
      if (S.창 !== back || back.dataset.busy || !j) return;
      var 완 = j.state === 'done' && j.result, 중 = j.state === 'running' && j.jobId;
      if (!완 && !중) return;
      지난 = 완 ? j.result : j.jobId;
      var d = back.querySelector('#ai-again'); d.hidden = false;
      d.innerHTML = '<button type="button" class="cz-btn" id="' + (완 ? 'ai-old">지난 AI 편집 다시 채우기 (무료)' : 'ai-more">진행 중인 AI 편집 이어 받기') + '</button>';
    }).catch(function () {});
  }

  var 지난 = null;
  var 토큰 = function () { return (window.__rwAI && window.__rwAI.token && window.__rwAI.token()) || ''; };
  var 내포인트 = function () { var b = !시험() && window.__rwAI && window.__rwAI.balance && window.__rwAI.balance(); return typeof b === 'number' && isFinite(b) ? ' · 내 포인트 ' + b + 'P' : ''; };
  // 같은 사진인지 알아보는 값: 파일 이름·크기·수정 시각 또는 드라이브 번호
  function 지문(list) {
    var t = list.map(function (it) { return it.fid || (it.name + ':' + (it.file ? it.file.size + ':' + it.file.lastModified : '')); }).join('|'), a = 5381, b = 52711;
    for (var i = 0; i < t.length; i++) { a = (a * 33 ^ t.charCodeAt(i)) >>> 0; b = (b * 31 + t.charCodeAt(i)) >>> 0; }
    return list.length + '-' + a.toString(36) + b.toString(36);
  }
  function 부르기(끝, body) {
    var ac = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ac) ac.abort(); }, 70000);
    return fetch(API + 끝, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ac ? ac.signal : undefined })
      .then(function (r) { return r.json(); }).then(function (j) { clearTimeout(tm); return j; }, function (e) { clearTimeout(tm); throw e; });
  }
  var 새번호 = function () { var a = new Uint32Array(4); window.crypto.getRandomValues(a); return Array.prototype.map.call(a, function (n) { return n.toString(36); }).join('-').slice(0, 40); };
  var 잠깐 = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };

  function 실패(말) {
    var back = S.창; if (!back) return;
    var box = back.firstChild;
    box.innerHTML = '<h3>' + svg(I.warn) + '만들지 못했어요</h3><p class="ai-note">' + 글(말) + '</p><div class="ai-row"><button type="button" class="cz-btn" id="ai-close">닫기</button></div>';
    delete back.dataset.busy;
    box.querySelector('button').addEventListener('click', function (ev) { ev.stopPropagation(); 닫기(); });
  }

  // 받은 편집안을 화면에 넣는다. list = 보낼 때의 자료 순서(편집안의 번호)
  function 채우기(list, 안, 고른) {
    var host = S.host, cfg = window.__rwAlbumCfg || {}, 전 = host.snapshot();
    var r = window.RWAlbumAI.채우기(전.al, list, 안, { tall: host.tall(), 분위기: 고른.m, 고객글: 고른.글, 번호: list.map(function (it) { return it.id; }), 최대분: cfg.maxMin });
    S.전 = S.전 || 전; S.mark = r.mark;   // 두 번 해도 되돌리기는 처음으로
    S.끝 = '사진 ' + list.length + '개를 모두 넣었어요 · ' + mmss(r.총초) + (host.price(r.총초) ? ' · 영상 제작 예상 ' + host.price(r.총초) + 'P' : '') + (r.넘침 ? ' · 너무 길어요. 사진을 줄여 주세요' : '');
    host.apply(r.al, r.sec);
    S.후 = JSON.stringify(host.snapshot());
    닫기();
  }

  // 상태를 10초마다 물어 끝나면 채운다(새 작업 · 이어 받기 함께)
  function 기다림(list, jobId, 답고름, 돌려) {
    var 말 = S.창.querySelector('#ai-prog'), 시작시각 = Date.now(), 쓰기 = function (t) { 말.textContent = t; };
    var 끝내기 = function () { if (window.__rwAI && window.__rwAI.refresh) window.__rwAI.refresh(); };
    var 받음 = function (j) {   // 끝났으면 true
      if (j.state === 'done' && j.result) { 채우기(list, j.result, 답고름); 끝내기(); return true; }
      if (j.state === 'failed' || j.state === 'done') { 실패(j.refunded ? 돌려 + '를 돌려드렸어요.' : '포인트가 빠졌다면 30~40분 안에 돌려드려요.'); 끝내기(); return true; }
      if (j.progress && j.progress.단계) 쓰기(j.progress.단계 + (j.progress.전체 ? ' ' + j.progress.완료 + ' / ' + j.progress.전체 : '') + '…');
      return false;
    };
    var 묻기 = function () {
      if (Date.now() - 시작시각 > 35 * 60000) return 실패('답을 받지 못했어요. 만들지 못한 경우 포인트는 자동으로 돌려드려요. 잠시 뒤 다시 열어 확인해 주세요.');
      return 잠깐(10000).then(function () { return 부르기('-status', { idToken: 토큰(), jobId: jobId }); }).then(function (j) {
        if (j && j.ok && j.state === 'none') return 실패('요청이 닿지 않았어요. 포인트는 빠지지 않았어요. 다시 눌러 주세요.');
        if (j && j.ok && 받음(j)) return;
        return 묻기();
      }, 묻기).catch(function (e) { console.error(e); 실패('화면을 채우지 못했어요. 창을 다시 열면 무료로 다시 채울 수 있어요.'); });
    };
    return { 쓰기: 쓰기, 받음: 받음, 묻기: 묻기, 끝내기: 끝내기 };
  }
  function 진행창() {
    S.창.dataset.busy = '1';
    S.창.firstChild.innerHTML = '<h3>' + svg(I.spark) + 'AI 자동 편집</h3><p class="ai-note" id="ai-prog" role="status" aria-live="polite"></p>';
  }
  function 이어받기(list) {
    var jobId = 지난; 진행창();
    var w = 기다림(list, jobId, {}, '포인트'); w.쓰기('사진을 보는 중…'); w.묻기();
  }

  // 진짜 길: 올리기 → album-ai(차감) → 상태. 올리기가 먼저라서 올리다 실패하면 돈이 안 빠진다
  function 보내기(고른, 고객글) {
    var host = S.host, back = S.창, list = host.list().slice(), token = 토큰(), c = 설정(), price = 요금();
    var 사진수 = list.filter(function (it) { return !(it.video || it.isVideo); }).length;
    var 막힘 = !token ? '로그인한 뒤 다시 눌러 주세요.' : host.whole() ? '드라이브 폴더 안의 사진을 먼저 불러와 주세요.' : !사진수 ? '사진이 있어야 해요.' : 사진수 > c.maxPhotos ? '사진은 ' + c.maxPhotos + '장까지예요. 지금 ' + 사진수 + '장이에요.' : '';
    진행창();
    if (막힘) return 실패(막힘);
    var jobId = 새번호(), fp = 지문(list), w = 기다림(list, jobId, { m: 고른.m, 글: 고객글 }, price + 'P'), 쓰기 = w.쓰기, 받음 = w.받음, 묻기 = w.묻기, 끝내기 = w.끝내기;
    쓰기('사진 올리는 중…');
    host.upload(list, token, function (n, 전체) { 쓰기('사진 올리는 중 ' + n + ' / ' + 전체 + '…'); }).then(function () {
      var photos = list.map(function (it) {
        var 영상 = !!(it.video || it.isVideo), o = { w: Math.round(it.dw || it.w) || 0, h: Math.round(it.dh || it.h) || 0, at: it.at || 0, atOk: !!it.atOk, video: 영상 };
        if (!영상) { if (it.src === 'drive') o.f = it.fid; else o.u = it.up && it.up.u; }
        return o;
      });
      쓰기('사진을 보는 중…');
      var body = { idToken: token, jobId: jobId, mood: 고른.m, order: 고른.o === '그대로' ? 'now' : 'time', note: 고객글, price: price, tall: host.tall(), fingerprint: fp, photos: photos };
      // 답을 못 받으면 같은 작업ID 로 상태를 묻는다(다시 보내지 않는다)
      return 부르기('', body).then(function (j) {
        if (!j || j.ok !== true) { if (j && j.state === 'failed') return 받음(j); return 실패((j && j.message) || '요청을 처리하지 못했어요.'); }
        끝내기();
        if (!받음(j)) return 묻기();
      }, 묻기);
    }).catch(function (e) { console.error(e); 실패((e && e.message) || '사진을 올리지 못했어요. 포인트는 빠지지 않았어요.'); });
  }

  function 시작(고른, 고객글) {
    var back = S.창, list = S.host.list().slice(), n = list.length;
    back.dataset.busy = '1';
    var box = back.firstChild;
    box.innerHTML = '<h3>' + svg(I.spark) + 'AI 자동 편집</h3><p class="ai-note" id="ai-prog" role="status" aria-live="polite"></p>';
    var 말 = box.querySelector('#ai-prog'), 단계 = ['사진 올리는 중 ' + n + '장', '사진을 보는 중 ' + n + '장', '화면을 채우는 중'], k = 0;
    (function 다음() {
      if (S.창 !== back) return;
      if (k < 단계.length) { 말.textContent = 단계[k++] + '…'; return setTimeout(다음, 500); }
      try { 채우기(list, 가짜안(list, 고른.o), { m: 고른.m, 글: 고객글 }); }
      catch (e) { console.error(e); 실패('화면은 그대로예요. 다시 눌러 주세요.'); }
    })();
  }

  function 되돌리기() {
    if (!S.전) return;
    if (JSON.stringify(S.host.snapshot()) === S.후 || !window.RWUI) return 돌리기();
    window.RWUI.confirm({ title: 'AI 편집 전으로 돌릴까요?', msg: 'AI 편집 뒤에 직접 고친 내용도 함께 없어져요.', ok: '돌리기', cancel: '그대로 두기' }).then(function (yes) { if (yes) 돌리기(); });
  }
  function 돌리기() {
    if (!S.전) return;
    var 전 = S.전; S.전 = null; S.mark = null; S.끝 = '';
    S.host.restore(복사(전));
    if (window.RWUI) window.RWUI.toast('AI 편집 전으로 돌렸어요');
  }

  // 6단계 카드 안의 줄. 화면을 다시 그릴 때마다 불린다
  function 그리기(card, host) {
    S.host = host;
    var box = card.querySelector('#al-ai');
    if (!(시험() || 진짜()) || !window.RWAlbumAI) { if (box) box.remove(); return; }
    if (!document.getElementById('ai-style')) { var st = document.createElement('style'); st.id = 'ai-style'; st.textContent = CSS; document.head.appendChild(st); }
    if (!box) {
      box = document.createElement('div'); box.id = 'al-ai';
      box.innerHTML = '<div class="cz-entry"><i class="cz-entry-ico">' + svg(I.spark) + '</i><div class="cz-entry-txt"><b></b><small>사진을 보고 순서와 화면을 먼저 채워 드려요</small></div><button type="button" class="cz-btn" data-ai="open">알아보기</button></div><div class="ai-done" hidden></div>';
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ai]'); if (!b) return;
        if (b.dataset.ai === 'open') 열기(); else if (b.dataset.ai === 'undo') 되돌리기(); else S.host.꾸미기();
      });
      card.insertBefore(box, card.querySelector('#al-posstage'));
    }
    box.querySelector('.cz-entry-txt b').textContent = 'AI 자동 편집 · ' + 요금() + 'P';
    box.querySelector('[data-ai="open"]').disabled = !host.list().length;
    var 끝 = box.querySelector('.ai-done'), 내용 = S.전 ? '<p>' + 글(S.끝) + '</p><p>AI가 쓴 글은 초안이에요. 확인해 주세요.</p><button type="button" class="cz-btn" data-ai="compose">꾸미기에서 보기</button><button type="button" class="cz-btn" data-ai="undo">AI 편집 전으로</button>' : '';
    if (끝.innerHTML !== 내용) 끝.innerHTML = 내용;
    끝.hidden = !S.전;
  }

  // 꾸미기 창의 미디어 칸 표시: { 자료 id: '비슷한 사진' | '확인할 사진' }
  function 표시() {
    var o = {}; if (!S.mark) return o;
    S.mark.dup.forEach(function (g) { g.forEach(function (id) { o[id] = '비슷한 사진'; }); });
    S.mark.check.forEach(function (x) { o[x.i] = '확인할 사진'; });
    return o;
  }

  window.RWAlbumAIUI = { 그리기: 그리기, 표시: 표시, 닫기: 닫기 };
})();
