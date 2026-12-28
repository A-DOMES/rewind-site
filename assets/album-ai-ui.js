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
  var NS = 'al-ai-blank-';   // 「비워 두고」를 고른 사진 묶음(지문)은 다시 채울 때도 비운다
  var svg = function (d, 색) { return '<svg class="ai-i"' + (색 ? ' style="stroke:' + 색 + '"' : '') + ' viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var I = {
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    mood: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    order: '<path d="M7 4v16M3 16l4 4 4-4M14 6h7M14 12h5M14 18h3"/>',
    memo: '<path d="M4 20l1-4L16 5l3 3L8 19z M14 7l3 3"/>',
    good: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    count: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/>',
    plane: '<path d="M3 13l18-8-5 15-4-6zM12 14l9-9"/>', baby: '<circle cx="12" cy="13" r="8"/><path d="M12 5c0-2 2-2 2-1M9 12h.01M15 12h.01M9 16c2 2 4 2 6 0"/>',
    ring: '<circle cx="12" cy="15" r="6"/><path d="M9 4h6l2 3-5 3-5-3z"/>', cake: '<path d="M4 21V12h16v9zM4 16c3 2 5-2 8 0s5 2 8 0M8 12V8M12 12V8M16 12V8M8 5h.01M12 5h.01M16 5h.01"/>',
    flag: '<path d="M5 21V4M5 4h13l-3 4 3 4H5"/>', office: '<path d="M5 21V4h10v17M15 10h4v11M3 21h18M8 8h.01M12 8h.01M8 12h.01M12 12h.01M8 16h.01M12 16h.01"/>',
    candle: '<path d="M9 11h6v10H9zM12 3c2 2.5 2 5 0 5s-2-2.5 0-5z"/>', clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    point: '<circle cx="12" cy="12" r="9"/><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', brush: '<path d="M4 20c4 0 5-2 5-4a3 3 0 0 0-5 1zM10 14L20 4"/>'
  };
  // [값, 이름, 아이콘, 색, 흐린 예시]
  var 분위기들 = [['일상', '일상', I.spark, '#f0b53a', '예: 우리 가족 나들이, 2026년 5월'], ['여행', '여행', I.plane, '#5ab0ff', '예: 제주 가족 여행, 2026년 5월'], ['돌', '돌·생일', I.baby, '#ffb86b', '예: 서준이 첫 생일, 2026년 5월 3일'], ['결혼', '결혼', I.ring, '#8fd8ff', '예: 민수와 지영의 결혼식, 2026년 5월 3일'], ['칠순', '칠순·환갑', I.cake, '#ff8fb1', '예: 어머니 칠순 잔치, 2026년 5월'], ['운동회', '운동회', I.flag, '#7fe07f', '예: 햇살초 가을 운동회, 2026년'], ['회사', '회사', I.office, '#b9c4d6', '예: 창립 10주년 행사, 2026년'], ['추모', '추모', I.candle, '#e8d9b0', '예: 아버지를 기억하며, 1950~2026']];
  var 장점 = ['사진을 시간순으로 놓아요', '장면 시간과 화면 전환을 정해요', '어울리는 사진을 함께 보여 줘요', '분위기에 맞는 글꼴을 골라요', '짧은 글 초안을 써요'];
  var 한계들 = function () { return ['날짜가 없는 사진은 순서가 틀릴 수 있어요', 'AI는 이름과 관계를 몰라요. 글을 꼭 확인해 주세요', '비슷한 사진은 빼지 않고 표시만 해요', '사진을 고치거나 선명하게 만들지 않아요', '영상은 내용을 보지 않고 순서만 정해요', '결과가 마음에 들지 않아도 ' + 요금() + 'P는 돌려드리지 않아요. AI가 만들지 못하면 모두 돌려드려요']; };
  var CSS = '.ai-i{width:20px;height:20px;fill:none;stroke:#e2a23c;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}'
    + '#al-ai{margin-top:12px}#al-ai .ai-done{margin-top:10px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}#al-ai .ai-done p{margin:0;flex:1 1 100%}'
    + '.ai-back{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.8);display:grid;place-items:center;padding:12px}'
    + '.ai-box{box-sizing:border-box;width:min(720px,100%);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow-y:auto;background:#000;border:1px solid var(--line);border-radius:16px;padding:20px;color:var(--ink);display:grid;gap:16px}'
    + '#al-ai .ai-done .cz-btn.ai-main{background:#e2a23c!important;border:1px solid #e2a23c!important;color:#111!important;opacity:1!important}#al-ai .ai-done .ai-main .ai-i{stroke:#111!important}#al-ai .ai-done .ai-sub{background:transparent!important;border:0!important;box-shadow:none!important}'
    + '.ai-box:not(.ai-msg)>.ai-row:last-child{position:sticky;bottom:-20px;margin-bottom:-20px;padding:10px 0 20px;background:#000;z-index:1}'
    + '.ai-box{position:relative;word-break:keep-all}.ai-x{position:absolute;right:10px;top:10px;width:40px;height:40px;display:grid;place-items:center;background:transparent;border:1px solid transparent;border-radius:10px;cursor:pointer;padding:0}.ai-x:hover{border-color:#e2a23c}'
    + '.ai-chips button{display:inline-flex;gap:6px;align-items:center}.ai-help{margin:0 0 8px;color:var(--ink-dim);font-size:.9rem}.ai-sum{display:flex;flex-wrap:wrap;gap:8px}.ai-sum span{display:inline-flex;gap:6px;align-items:center;border:1px solid var(--line);border-radius:20px;padding:5px 11px;font-weight:600;font-size:.9rem}'
    + '.ai-back.msg{background:rgba(0,0,0,.62)}.ai-box.ai-msg{width:min(440px,100%);border:2px solid #e0a030;box-shadow:0 0 18px rgba(224,160,48,.25);background:rgba(31,24,8,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);text-align:center;justify-items:center;padding:26px 22px 22px}.ai-box.ai-msg.err{border-color:#ff6b6b;box-shadow:0 0 18px rgba(255,107,107,.25);background:rgba(34,15,16,.72)}'
    + '.ai-msg h3{justify-content:center}.ai-msg .ai-ico{width:58px;height:58px;border-radius:50%;background:rgba(224,160,48,.16);display:grid;place-items:center}.ai-msg .ai-ico .ai-i{width:30px;height:30px}.ai-msg .ai-pt{display:flex;gap:8px;justify-content:center;align-items:center;width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.35);border-radius:10px;padding:10px;font-weight:700}.ai-msg .ai-row{width:100%}.ai-msg .ai-row .cz-btn{flex:1;justify-content:center}.ai-msg .ai-row .cz-btn.safe{border:2px solid #e0a030}'
    + '.ai-blank{width:100%;max-height:46vh;overflow-y:auto;display:grid;gap:10px}.ai-blank>div{display:flex;gap:10px;align-items:center}.ai-blank img,.ai-blank video{width:84px;height:84px;flex:none;object-fit:contain;background:#000;border:1px solid var(--line);border-radius:8px}.ai-blank section{flex:1;min-width:0;display:grid;gap:6px}.ai-blank label{display:flex;gap:6px;align-items:center;margin:0}.ai-blank label span{flex:none;width:52px;font-size:.85rem;color:var(--ink-dim)}.ai-blank input{flex:1;min-width:0}'
    + '#al-ai .ai-done .ai-main{flex:1 1 100%;justify-content:center;font-size:1.05rem;padding:12px}#al-ai .ai-sub{background:transparent;border:0;color:var(--ink-dim);text-decoration:underline;cursor:pointer;font:inherit;padding:4px 2px}#al-ai .ai-sub:hover{color:#f6cf86}'
    + '.ai-box h3{margin:0;font-size:1.15rem;display:flex;gap:8px;align-items:center}.ai-h{display:flex;gap:8px;align-items:center;font-weight:600;margin:0 0 8px}'
    + '.ai-chips{display:flex;flex-wrap:wrap;gap:8px}.ai-chips button{border:1.5px solid var(--line);background:transparent;color:var(--ink);border-radius:10px;padding:8px 14px;font:inherit;cursor:pointer}.ai-chips button:hover{border-color:#e2a23c}'
    + '.ai-chips button.on{border-color:#e2a23c;box-shadow:0 0 0 1px #e2a23c}.ai-chips button.on::after{content:" ✓";color:#e2a23c}'
    + '.ai-box input{box-sizing:border-box;width:100%;background:transparent;border:1px solid var(--line);border-radius:10px;color:var(--ink);font:inherit;padding:10px 12px}'
    + '.ai-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:640px){.ai-two{grid-template-columns:1fr}}.ai-two section{border:1px solid #1f5c3d;border-top:4px solid #4fd88a;background:#04140c;border-radius:12px;padding:12px 14px}.ai-two section+section{border-color:#5c4618;border-top-color:#e0a030;background:#140f02}.ai-two ul{margin:0;padding-left:18px;display:grid;gap:4px}'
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

  function 닫기() { if (!S.창) return; if (S.host && S.host.다시그리기 && S.창.querySelector('.ai-blank')) S.host.다시그리기(); S.창.remove(); S.창 = null; document.removeEventListener('keydown', 키); }
  function 키(e) { if (e.key === 'Escape' && S.창 && !S.창.dataset.busy) 닫기(); }

  function 열기() {
    var host = S.host, list = host.list();
    if (!list.length) return;
    닫기();
    var r = 예상(list), 가 = host.price(r[0]), 나 = host.price(r[1]), 사 = list.filter(function (it) { return !(it.video || it.isVideo); }).length;
    var 머리 = function (i, t) { return '<p class="ai-h">' + svg(i) + t + '</p>'; };
    var 칩 = function (k, v, t, on, i, 색) { return '<button type="button" data-' + k + '="' + v + '" aria-pressed="' + !!on + '"' + (on ? ' class="on"' : '') + '>' + svg(i, 색) + t + '</button>'; };
    var 목록 = function (a) { return '<ul>' + a.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; };
    var back = document.createElement('div'); back.className = 'ai-back';
    back.innerHTML = '<div class="ai-box" role="dialog" aria-modal="true" aria-labelledby="ai-h">' + 엑스() + '<h3 id="ai-h">' + svg(I.spark) + 'AI 자동 편집</h3>'
      + (시험() ? '<p class="ai-test">시험용 화면이에요. 결과는 가짜이고 포인트는 빠지지 않아요.</p>' : '<div id="ai-again" hidden></div>')
      + '<div>' + 머리(I.mood, '분위기') + '<div class="ai-chips" id="ai-mood">' + 분위기들.map(function (m) { return 칩('m', m[0], m[1], m[0] === '일상', m[2], m[3]); }).join('') + '</div></div>'
      + '<div>' + 머리(I.order, '순서') + '<div class="ai-chips" id="ai-order">' + 칩('o', '시간순', '시간순으로', true, I.clock, '#9fd0ff') + 칩('o', '그대로', '지금 순서 그대로', false, I.order) + '</div></div>'
      + '<div>' + 머리(I.memo, '영상 글에 넣을 이름·날짜 (선택)') + '<p class="ai-help">AI는 누구인지, 무슨 날인지 몰라요. 적어 주면 영상 글에 써요.</p><input id="ai-memo" type="text" maxlength="100" aria-label="영상 글에 넣을 이름·날짜" placeholder="' + 분위기들[0][4] + '"></div>'
      + '<div class="ai-two"><section>' + 머리(I.good, 'AI가 해 드려요') + 목록(장점) + '</section><section>' + 머리(I.warn, '알아 두세요') + 목록(한계들()) + '</section></div>'
      + '<div><div class="ai-sum"><span>' + svg(I.count) + '사진 ' + 사 + '장</span><span>' + svg(I.clock, '#9fd0ff') + '예상 ' + mmss(r[0]) + ' ~ ' + mmss(r[1]) + '</span><span>' + svg(I.spark) + 'AI 편집 ' + 요금() + 'P</span>' + (내포인트() === null ? '' : '<span>' + svg(I.point, '#ffc940') + '내 포인트 ' + 내포인트() + 'P</span>') + '</div>' + (가 ? '<p class="ai-help" style="margin:6px 0 0">영상 제작 예상 ' + (가 === 나 ? 가 : 가 + '~' + 나) + 'P (신청할 때 따로)</p>' : '') + '</div>'
      + (host.꾸몄나() ? '<p class="ai-note">지금 꾸민 모양이 바뀌어요. 쓴 글은 남아요. 언제든 AI 편집 전으로 돌릴 수 있어요.</p>' : '')
      + '<p class="ai-note">' + svg(I.eye) + ' AI 편집을 위해 사진을 작게 줄여 Google Gemini에 보내요. 얼굴로 누구인지 찾지 않아요. 원하지 않으면 직접 꾸미기를 쓰세요. <a href="./terms.html" target="_blank" rel="noopener">개인정보처리방침</a></p>'
      + '<div class="ai-row"><button type="button" class="cz-btn" id="ai-self">' + svg(I.brush, '#cfd3da') + '직접 꾸미기</button><button type="button" class="cz-btn cz-main" id="ai-go">' + svg(I.spark, '#1a1204') + 요금() + 'P 쓰고 AI 자동 편집 시작</button></div></div>';
    document.body.appendChild(back); S.창 = back; document.addEventListener('keydown', 키);
    var 고른 = { m: '일상', o: '시간순' };
    back.addEventListener('click', function (e) {
      if (e.target === back && !back.dataset.busy) return 닫기();
      var b = e.target.closest('button'); if (!b || back.dataset.busy) return;
      if (b.classList.contains('ai-x')) return 닫기();
      if (b.id === 'ai-self') { 닫기(); return host.꾸미기(); }
      if (b.id === 'ai-go') return 묻고시작(고른, back.querySelector('#ai-memo').value.trim());
      if (b.id === 'ai-more') return 이어받기(list.slice());
      if (b.id === 'ai-old') { try { return 채우기(list.slice(), 지난, {}); } catch (err) { console.error(err); return 실패({ 말: '화면은 그대로예요. 다시 눌러 주세요.' }); } }
      var k = b.dataset.m ? 'm' : b.dataset.o ? 'o' : ''; if (!k) return;
      고른[k] = b.dataset[k];
      b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      if (k === 'm') back.querySelector('#ai-memo').placeholder = 분위기들.filter(function (m) { return m[0] === 고른.m; })[0][4];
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
  var 내포인트 = function () { var b = !시험() && window.__rwAI && window.__rwAI.balance && window.__rwAI.balance(); return typeof b === 'number' && isFinite(b) ? b : null; };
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

  var 엑스 = function () { return '<button type="button" class="ai-x" aria-label="닫기">' + svg(I.x, '#aaa') + '</button>'; };
  // 안내 창(확인·오류): 지금 창을 바꿔 그린다. o = { 오류, 제목, 말, 포인트, 단추:[[이름, 할 일, 모양]] }
  function 안내(o) {
    var back = S.창; if (!back) return;
    var box = back.firstChild; back.className = 'ai-back msg'; delete back.dataset.busy;
    box.className = 'ai-box ai-msg' + (o.오류 ? ' err' : ''); box.setAttribute('role', 'alertdialog');
    box.innerHTML = 엑스() + '<div class="ai-ico">' + svg(I.warn) + '</div><h3 id="ai-h">' + 글(o.제목) + '</h3><p class="ai-note">' + 글(o.말).replace(/\n/g, '<br>') + '</p>'
      + (o.포인트 ? '<div class="ai-pt">' + svg(I.point, '#ffc940') + '<span>' + 글(o.포인트) + '</span></div>' : '')
      + '<div class="ai-row">' + o.단추.map(function (d, i) { return '<button type="button" class="cz-btn ' + (d[2] || '') + '" data-d="' + i + '">' + d[0] + '</button>'; }).join('') + '</div>';
    box.onclick = function (e) {
      var t = e.target.closest('button'); if (!t) return;
      e.stopPropagation();
      if (t.classList.contains('ai-x')) return 닫기();
      var f = o.단추[+t.dataset.d][1]; if (f) f(); else 닫기();
    };
    box.querySelector('.ai-row button').focus();
  }
  // o = { 제목, 말, 포인트, 다시 }. 영어 오류 원문은 보이지 않는다
  function 실패(o) {
    안내({ 오류: true, 제목: o.제목 || '만들지 못했어요', 말: o.말, 포인트: o.포인트, 단추: o.다시 ? [['닫기'], ['다시 시도', 열기, 'cz-main']] : [['닫기']] });
  }
  var 안빠짐 = '포인트는 빠지지 않았어요', 확인중 = '환불 확인 중이에요. 빠졌다면 30~40분 안에 돌려드려요';
  function 다시확인() {
    var back = document.createElement('div'); back.className = 'ai-back'; back.innerHTML = '<div class="ai-box" aria-modal="true" aria-labelledby="ai-h"></div>';
    닫기(); document.body.appendChild(back); S.창 = back; document.addEventListener('keydown', 키);
    back.addEventListener('click', function (e) { if (e.target === back) 닫기(); });
    var p = 내포인트();
    안내({ 제목: 'AI 편집을 다시 할까요?', 말: '지금 고친 모양과 AI가 쓴 글이 바뀔 수 있어요.\n직접 쓰거나 고친 글은 남아요.', 포인트: '시작하면 ' + 요금() + 'P가 다시 빠져요' + (p === null ? '' : ' · 내 포인트 ' + p + 'P'), 단추: [['취소', null, 'safe'], ['다시 편집하기', 열기, 'cz-main']] });
  }

  // 시작 전에: 글 없는 사진이 있으면 차감 전에 묻는다. AI 는 고객이 골랐을 때만 빈 곳을 쓴다
  function 묻고시작(고른, 고객글) {
    var host = S.host, back = S.창, 빈 = host.빈사진();
    var 가기 = function (비움) { 고른.비움 = 비움; (시험() ? 시작 : 보내기)(고른, 고객글); };
    if (!빈.length) return 가기(true);   // 묻지 않았으면 AI 는 사진 글을 새로 쓰지 않는다
    var box = back.firstChild; box.className = 'ai-box';
    box.innerHTML = 엑스() + '<h3 id="ai-h">' + svg(I.memo) + '글이 없는 사진이 ' + 빈.length + '장 있어요</h3><p class="ai-note">소제목과 설명을 적을까요? 비워 둬도 괜찮아요. 적은 글은 5단계에도 들어가요.</p><div class="ai-blank"></div>'
      + '<p class="ai-help">「AI가 초안 쓰기」를 고르면 AI가 몇 장에 짧게 써요. 아직 포인트는 빠지지 않았어요.</p><div class="ai-row"><button type="button" class="cz-btn" data-b="ai">AI가 초안 쓰기</button><button type="button" class="cz-btn cz-main" data-b="go">비워 두고 시작</button></div>';
    var 목록 = box.querySelector('.ai-blank');
    빈.forEach(function (x, n) {
      var row = document.createElement('div'), m = host.그림(x.it), sec = document.createElement('section'); if (!x.it.video) m.loading = 'lazy';
      [['소제목', 'tt', 20], ['설명', 'ct', 40]].forEach(function (f) {
        var l = document.createElement('label'); l.innerHTML = '<span>' + f[0] + '</span><input type="text" maxlength="' + f[2] + '" aria-label="' + (n + 1) + '번째 빈 사진 ' + f[0] + '">';
        l.lastChild.addEventListener('input', function (e) {
          host.글쓰기(x.id, f[1], e.target.value.trim());
          box.querySelector('[data-b="go"]').textContent = Array.prototype.some.call(목록.querySelectorAll('input'), function (i) { return i.value.trim(); }) ? '적은 대로 시작' : '비워 두고 시작';
        });
        sec.appendChild(l);
      });
      row.appendChild(m); row.appendChild(sec); 목록.appendChild(row);
    });
    box.onclick = function (e) { var t = e.target.closest('[data-b]'); if (!t) return; e.stopPropagation(); box.onclick = null; host.다시그리기(); 가기(t.dataset.b === 'go'); };
    box.querySelector('input').focus();
  }

  // 받은 편집안을 화면에 넣는다. list = 보낼 때의 자료 순서(편집안의 번호)
  function 채우기(list, 안, 고른) {
    var host = S.host, cfg = window.__rwAlbumCfg || {}, 전 = host.snapshot();
    var r = window.RWAlbumAI.채우기(전.al, list, 안, { tall: host.tall(), 분위기: 고른.m, 고객글: 고른.글, 번호: list.map(function (it) { return it.id; }), 최대분: cfg.maxMin });
    var 비움 = 고른.비움;
    try { var k = NS + 지문(list); if (비움 === undefined) 비움 = localStorage.getItem(k) === '1'; else if (비움) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch (e) {}
    if (비움) AI글빼기(r, list, 전.al);
    S.전 = S.전 || 전; S.mark = r.mark;   // 두 번 해도 되돌리기는 처음으로
    S.끝 = '사진 ' + list.length + '개를 모두 넣었어요 · ' + mmss(r.총초) + (host.price(r.총초) ? ' · 영상 제작 예상 ' + host.price(r.총초) + 'P' : '') + (r.넘침 ? ' · 너무 길어요. 사진을 줄여 주세요' : '');
    host.apply(r.al, r.sec);
    S.후 = JSON.stringify(host.snapshot());
    닫기();
    host.꾸미기();   // 끝나면 꾸미기 창이 바로 열린다
  }
  // 「비워 두고」: AI 가 쓴 장면 글과 장 제목 화면을 뺀다(고객 글은 그대로)
  // 전에 AI 가 써서 고객이 이미 본 글은 그대로 둔다
  function AI글빼기(r, list, 전al) {
    var 전글 = {}; 전al.tl.forEach(function (e) { if (e.k === 'sc' && e.p.length) 전글[e.p[0].i] = e; });
    r.al.tl = r.al.tl.filter(function (e) { return !(e.k === 'ch' && e.auto); });
    r.al.tl.forEach(function (e) {
      if (e.k !== 'sc') return;
      var 옛 = e.p.length && 전글[e.p[0].i], 남 = {};
      ['tt', 'ct'].forEach(function (k) {
        if (e[k] && !window.RWAlbumAI.초안인가(e, k)) return;   // 고객 글
        e[k] = 옛 && 옛[k] && window.RWAlbumAI.초안인가(옛, k) ? 옛[k] : '';
        if (e[k]) 남[k] = e[k];
      });
      if (남.tt || 남.ct) e.ai = 남; else delete e.ai;
      if (!e.tt && !e.ct && e.auto && e.auto.l === 'side') delete e.auto.l;   // 글 자리만 남지 않게
    });
    if (window.RWAlbumModel) r.총초 = window.RWAlbumModel.시간표(r.al, list.map(function (it) { return it.isVideo && !it.video ? Object.assign({}, it, { video: true, dur: it.dsec || 0 }) : it; }), r.sec).total;
  }

  // 상태를 10초마다 물어 끝나면 채운다(새 작업 · 이어 받기 함께)
  function 기다림(list, jobId, 답고름, 돌려) {
    var 말 = S.창.querySelector('#ai-prog'), 시작시각 = Date.now(), 쓰기 = function (t) { 말.textContent = t; };
    var 끝내기 = function () { if (window.__rwAI && window.__rwAI.refresh) window.__rwAI.refresh(); };
    var 받음 = function (j) {   // 끝났으면 true
      if (j.state === 'done' && j.result) {
        try { 채우기(list, j.result, 답고름); 끝내기(); }
        catch (e) { console.error(e); 실패({ 말: '화면을 채우지 못했어요.\n창을 다시 열면 무료로 다시 채울 수 있어요.' }); }
        return true;
      }
      if (j.state === 'failed' || j.state === 'done') { 실패({ 제목: 'AI 편집을 마치지 못했어요', 말: '사진은 그대로 있어요.\n잠시 뒤 다시 해 주세요.', 포인트: j.refunded ? 돌려 + '는 모두 돌려드렸어요' : 확인중, 다시: true }); 끝내기(); return true; }
      if (j.progress && j.progress.단계) 쓰기(j.progress.단계 + (j.progress.전체 ? ' ' + j.progress.완료 + ' / ' + j.progress.전체 : '') + '…');
      return false;
    };
    var 묻기 = function () {
      if (Date.now() - 시작시각 > 35 * 60000) return 실패({ 제목: '답을 받지 못했어요', 말: '잠시 뒤 다시 열어 확인해 주세요.', 포인트: '만들지 못한 경우 포인트는 자동으로 돌려드려요' });
      return 잠깐(10000).then(function () { return 부르기('-status', { idToken: 토큰(), jobId: jobId }); }).then(function (j) {
        if (j && j.ok && j.state === 'none') return 실패({ 제목: '시작하지 못했어요', 말: '요청이 닿지 않았어요.\n다시 해 주세요.', 포인트: 안빠짐, 다시: true });
        if (j && j.ok && 받음(j)) return;
        return 묻기();
      }, 묻기).catch(function (e) { console.error(e); 실패({ 말: '화면을 채우지 못했어요.\n창을 다시 열면 무료로 다시 채울 수 있어요.' }); });
    };
    return { 쓰기: 쓰기, 받음: 받음, 묻기: 묻기, 끝내기: 끝내기 };
  }
  function 진행창() {
    S.창.dataset.busy = '1'; S.창.className = 'ai-back'; S.창.firstChild.className = 'ai-box'; S.창.firstChild.onclick = null;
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
    if (막힘) return 실패({ 제목: '시작하지 못했어요', 말: 막힘, 포인트: 안빠짐 });
    var jobId = 새번호(), fp = 지문(list), w = 기다림(list, jobId, { m: 고른.m, 글: 고객글, 비움: 고른.비움 }, price + 'P'), 보냄 = false, 쓰기 = w.쓰기, 받음 = w.받음, 묻기 = w.묻기, 끝내기 = w.끝내기;
    쓰기('사진 올리는 중…');
    host.upload(list, 토큰, function (n, 전체) { 쓰기('사진 올리는 중 ' + n + ' / ' + 전체 + '…'); }).then(function () {
      var photos = list.map(function (it) {
        var 영상 = !!(it.video || it.isVideo), o = { w: Math.round(it.dw || it.w) || 0, h: Math.round(it.dh || it.h) || 0, at: it.at || 0, atOk: !!it.atOk, video: 영상 };
        if (!영상) { if (it.src === 'drive') o.f = it.fid; else o.u = it.up && it.up.u; }
        return o;
      });
      쓰기('사진을 보는 중…');
      var body = { idToken: token, jobId: jobId, mood: 고른.m, order: 고른.o === '그대로' ? 'now' : 'time', note: 고객글, price: price, tall: host.tall(), fingerprint: fp, photos: photos };
      // 답을 못 받으면 같은 작업ID 로 상태를 묻는다(다시 보내지 않는다)
      보냄 = true;
      try { if (고른.비움) localStorage.setItem(NS + fp, '1'); else localStorage.removeItem(NS + fp); } catch (e) {}
      return 부르기('', body).then(function (j) {
        if (!j || j.ok !== true) {
          if (j && j.state === 'failed') return 받음(j);
          if (j && j.ok === false) {   // 서버가 차감 여부를 모르는 거절은 「안 빠졌다」고 하지 않는다
            var 모름 = /빠졌다면|처리하지 못했어요/.test(j.message || '');
            return 실패({ 제목: '시작하지 못했어요', 말: j.message || '요청을 처리하지 못했어요.', 포인트: 모름 ? 확인중 : 안빠짐, 다시: !모름 });
          }
          return 묻기();   // 뜻을 알 수 없는 답: 상태를 물어 확인한다
        }
        끝내기();
        if (!받음(j)) return 묻기();
      }, 묻기);
    }).catch(function (e) {
      console.error(e);
      if (보냄) return 실패({ 제목: 'AI 편집을 마치지 못했어요', 말: '창을 다시 열어 확인해 주세요.', 포인트: 확인중 });
      var m = (e && e.message) || '';
      실패({ 제목: '시작하지 못했어요', 말: /[가-힣]/.test(m) ? m : '사진을 올리는 중에 문제가 생겼어요.\n인터넷 연결을 확인하고 다시 해 주세요.', 포인트: 안빠짐, 다시: true });
    });
  }

  function 시작(고른, 고객글) {
    var back = S.창, list = S.host.list().slice(), n = list.length;
    back.dataset.busy = '1';
    var box = back.firstChild; box.className = 'ai-box'; box.onclick = null;
    box.innerHTML = '<h3>' + svg(I.spark) + 'AI 자동 편집</h3><p class="ai-note" id="ai-prog" role="status" aria-live="polite"></p>';
    var 말 = box.querySelector('#ai-prog'), 단계 = ['사진 올리는 중 ' + n + '장', '사진을 보는 중 ' + n + '장', '화면을 채우는 중'], k = 0;
    (function 다음() {
      if (S.창 !== back) return;
      if (k < 단계.length) { 말.textContent = 단계[k++] + '…'; return setTimeout(다음, 500); }
      try { 채우기(list, 가짜안(list, 고른.o), { m: 고른.m, 글: 고객글, 비움: 고른.비움 }); }
      catch (e) { console.error(e); 실패({ 말: '화면은 그대로예요. 다시 눌러 주세요.' }); }
    })();
  }

  function 되돌리기() {
    if (!S.전) return;
    if (!window.RWUI) return 돌리기();   // 다시 편집 사이에 쓴 글도 함께 없어지므로 늘 묻는다
    window.RWUI.confirm({ title: 'AI 편집 전으로 돌릴까요?', msg: 'AI 편집 뒤에 직접 쓰고 고친 내용도 함께 없어져요.', ok: '돌리기', cancel: '그대로 두기' }).then(function (yes) { if (yes) 돌리기(); });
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
        if (b.dataset.ai === 'open') 열기(); else if (b.dataset.ai === 'again') 다시확인(); else if (b.dataset.ai === 'undo') 되돌리기(); else S.host.꾸미기();
      });
      card.insertBefore(box, card.querySelector('#al-posstage'));
    }
    box.querySelector('.cz-entry-txt b').textContent = 'AI 자동 편집 · ' + 요금() + 'P';
    box.querySelector('[data-ai="open"]').disabled = !host.list().length;
    var 끝 = box.querySelector('.ai-done'), 내용 = S.전 ? '<p><b>AI 편집을 마쳤어요</b><br>' + 글(S.끝) + '</p><p>AI가 쓴 글은 초안이에요. 확인해 주세요.</p><button type="button" class="cz-btn cz-main ai-main" data-ai="compose">' + svg(I.brush, '#1a1204') + '꾸미기 열기</button><button type="button" class="ai-sub" data-ai="again">AI 다시 편집 (' + 요금() + 'P)</button><button type="button" class="ai-sub" data-ai="undo">AI 편집 전으로</button>' : '';
    box.querySelector('.cz-entry').style.display = S.전 ? 'none' : '';
    var 원래칸 = card.querySelector(':scope > .cz-entry'); if (원래칸) 원래칸.style.display = S.전 ? 'none' : '';   // AI 뒤에는 「꾸미기 열기」 하나만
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
