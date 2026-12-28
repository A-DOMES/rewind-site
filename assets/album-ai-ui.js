// 「내 미디어」 AI 자동 편집: 6단계 안의 줄 · 안내 창 · 진행 · 결과 · 「AI 편집 전으로」. 설계: 본부 docs/AI편집_설계_v1.md §2
// 지금은 서버 연결 전이라 가짜 답(시험용)만 있다. 주소에 ?aimock=1 을 붙인 탭에서만 보이고 포인트는 쓰지 않는다.
(function () {
  'use strict';
  try { var q = /[?&]aimock=([01])/.exec(location.search); if (q) sessionStorage.setItem('rw_aimock', q[1]); } catch (e) {}
  var 시험 = function () { try { return sessionStorage.getItem('rw_aimock') === '1'; } catch (e) { return false; } };
  var 요금 = 15;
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
  var 한계 = ['날짜가 없는 사진은 순서가 틀릴 수 있어요', 'AI는 이름과 관계를 몰라요. 글을 꼭 확인해 주세요', '비슷한 사진은 빼지 않고 표시만 해요', '사진을 고치거나 선명하게 만들지 않아요', '영상은 내용을 보지 않고 순서만 정해요', '결과가 마음에 들지 않아도 ' + 요금 + 'P는 돌려드리지 않아요. AI가 만들지 못하면 모두 돌려드려요'];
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
      + '<p class="ai-test">시험용 화면이에요. 아직 AI에 연결 전이라 결과는 가짜이고 포인트는 빠지지 않아요.</p>'
      + '<div>' + 머리(I.mood, '분위기') + '<div class="ai-chips" id="ai-mood">' + 분위기들.map(function (m) { return 칩('m', m[0], m[1]); }).join('') + '</div></div>'
      + '<div>' + 머리(I.order, '순서') + '<div class="ai-chips" id="ai-order">' + 칩('o', '시간순', '시간순으로', true) + 칩('o', '그대로', '지금 순서 그대로') + '</div></div>'
      + '<div>' + 머리(I.memo, '알려 줄 내용 (선택)') + '<input id="ai-memo" type="text" maxlength="100" aria-label="알려 줄 내용" placeholder="이름, 날짜, 행사 이름. 적은 것만 글에 써요"></div>'
      + '<div class="ai-two"><section>' + 머리(I.good, 'AI가 해 드려요') + 목록(장점) + '</section><section>' + 머리(I.warn, '알아 두세요') + 목록(한계) + '</section></div>'
      + '<p class="ai-h">' + svg(I.count) + '<span>사진 ' + 사 + '장 · 예상 영상 길이 약 ' + mmss(r[0]) + ' ~ ' + mmss(r[1]) + ' · AI 편집 ' + 요금 + 'P' + (가 ? ' · 영상 제작 예상 ' + (가 === 나 ? 가 : 가 + '~' + 나) + 'P (신청할 때 따로)' : '') + '</span></p>'
      + (host.꾸몄나() ? '<p class="ai-note">지금 꾸민 모양이 바뀌어요. 쓴 글은 남아요. 언제든 AI 편집 전으로 돌릴 수 있어요.</p>' : '')
      + '<p class="ai-note">' + svg(I.eye) + ' AI 편집을 위해 사진을 작게 줄여 Google Gemini에 보내요. 얼굴로 누구인지 찾지 않아요. 원하지 않으면 직접 꾸미기를 쓰세요. <a href="./terms.html" target="_blank" rel="noopener">개인정보처리방침</a></p>'
      + '<div class="ai-row"><button type="button" class="cz-btn" id="ai-self">직접 꾸미기</button><button type="button" class="cz-btn cz-main" id="ai-go" disabled>' + 요금 + 'P 쓰고 시작</button></div></div>';
    document.body.appendChild(back); S.창 = back; document.addEventListener('keydown', 키);
    var 고른 = { m: '', o: '시간순' };
    back.addEventListener('click', function (e) {
      if (e.target === back && !back.dataset.busy) return 닫기();
      var b = e.target.closest('button'); if (!b || back.dataset.busy) return;
      if (b.id === 'ai-self') { 닫기(); return host.꾸미기(); }
      if (b.id === 'ai-go') return 시작(고른, back.querySelector('#ai-memo').value.trim());
      var k = b.dataset.m ? 'm' : b.dataset.o ? 'o' : ''; if (!k) return;
      고른[k] = b.dataset[k];
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      back.querySelector('#ai-go').disabled = !고른.m;
    });
    back.querySelector('#ai-mood button').focus();
  }

  function 시작(고른, 고객글) {
    var host = S.host, back = S.창, list = host.list().slice(), n = list.length;
    back.dataset.busy = '1';
    var box = back.firstChild;
    box.innerHTML = '<h3>' + svg(I.spark) + 'AI 자동 편집</h3><p class="ai-note" id="ai-prog" role="status" aria-live="polite"></p>';
    var 말 = box.querySelector('#ai-prog'), 단계 = ['사진 올리는 중 ' + n + '장', '사진을 보는 중 ' + n + '장', '화면을 채우는 중'], k = 0;
    (function 다음() {
      if (S.창 !== back) return;
      if (k < 단계.length) { 말.textContent = 단계[k++] + '…'; return setTimeout(다음, 500); }
      try {
        var cfg = window.__rwAlbumCfg || {}, 전 = host.snapshot();
        var r = window.RWAlbumAI.채우기(전.al, list, 가짜안(list, 고른.o), { tall: host.tall(), 분위기: 고른.m, 고객글: 고객글, 번호: list.map(function (it) { return it.id; }), 최대분: cfg.maxMin });
        S.전 = S.전 || 전; S.mark = r.mark;   // 두 번 해도 되돌리기는 처음으로 S.끝 = '사진 ' + n + '개를 모두 넣었어요 · ' + mmss(r.총초) + (host.price(r.총초) ? ' · 영상 제작 예상 ' + host.price(r.총초) + 'P' : '') + (r.넘침 ? ' · 너무 길어요. 사진을 줄여 주세요' : '');
        host.apply(r.al, r.sec);
        S.후 = JSON.stringify(host.snapshot());
        닫기();
      } catch (e) {
        console.error(e);
        box.innerHTML = '<h3>' + svg(I.warn) + '만들지 못했어요</h3><p class="ai-note">화면은 그대로예요. 다시 눌러 주세요.</p><div class="ai-row"><button type="button" class="cz-btn" id="ai-self">닫기</button></div>';
        delete back.dataset.busy;
        box.querySelector('button').addEventListener('click', function (ev) { ev.stopPropagation(); 닫기(); });
      }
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
    if (!시험() || !window.RWAlbumAI) { if (box) box.remove(); return; }
    if (!document.getElementById('ai-style')) { var st = document.createElement('style'); st.id = 'ai-style'; st.textContent = CSS; document.head.appendChild(st); }
    if (!box) {
      box = document.createElement('div'); box.id = 'al-ai';
      box.innerHTML = '<div class="cz-entry"><i class="cz-entry-ico">' + svg(I.spark) + '</i><div class="cz-entry-txt"><b>AI 자동 편집 · ' + 요금 + 'P</b><small>사진을 보고 순서와 화면을 먼저 채워 드려요</small></div><button type="button" class="cz-btn" data-ai="open">알아보기</button></div><div class="ai-done" hidden></div>';
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ai]'); if (!b) return;
        if (b.dataset.ai === 'open') 열기(); else if (b.dataset.ai === 'undo') 되돌리기(); else S.host.꾸미기();
      });
      card.insertBefore(box, card.querySelector('#al-posstage'));
    }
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
