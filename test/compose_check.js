// 영상 꾸미기 창 동작 시험(Playwright): 타임라인 칼 · 소스 뷰어 I/O 표시 · 타임라인에 넣기 · 되돌리기.
// 신청 화면 6단계까지 가지 않고, 작은 가짜 호스트로 RWCompose.open 을 직접 연다. 영상 시험은 ffmpeg 가 있을 때만(없으면 칼 시험만).
// 실행: PW_CHROME=/usr/bin/google-chrome node test/compose_check.js   (출력은 ✓/✗ 한 줄씩)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(path.join(process.env.PW_MODULE || '/home/claude/.npm-global/lib/node_modules/playwright'))); }
const R = path.join(__dirname, '..'), 형식 = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4', '.webm': 'video/webm' };
let bad = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) bad++; };
const 임시 = fs.mkdtempSync(path.join(os.tmpdir(), 'rwc-')), 영상 = path.join(임시, 'clip.webm');   // 시험용 크롬은 H.264 를 못 틀 수 있어 VP8 webm 을 쓴다
let 영상있음 = false; try { execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc=size=160x284:rate=10', '-t', '12', '-c:v', 'libvpx', '-b:v', '200k', '-y', 영상]); 영상있음 = true; } catch (e) {}
const 쪽 = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/assets/compose.css"><body style="background:#000">
<script src="/assets/shared/layout.js"></script><script src="/assets/shared/phrase.js"></script><script src="/assets/shared/pace.js"></script><script src="/assets/tlrows.js"></script><script src="/assets/compose.js"></script>
<script>
window.cards = [{ 영상: true, src: '', 이름: 'a.mp4', 시작: 0, 끝: 10, 재생주소: '/__clip.webm' }, { 영상: false, src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', 이름: 'b.png', 시작: 0, 끝: 0, 재생주소: '' }];
const 복 = c => JSON.parse(JSON.stringify(c));
window.__올림 = []; window.__문구 = []; RWCompose.open({ 종류: '쇼츠', 문구바꿈: v => window.__문구.push(v), 문구검사: v => /금지/.test(v) ? '쓸 수 없는 표현' : '', 미디어올리기: f => { window.__올림.push(f.name); return Promise.resolve('https://example.com/up-' + f.name); }, 자료더하기: (u, k) => { (window.__더기록 = window.__더기록 || []).push([u, k]); return ''; }, 자료: window.cards.map(복), 자료읽기: () => window.cards.map(복),
  구간바꿈: (i, s, e) => { const c = window.cards[i]; if (c && c.영상) { c.시작 = s; c.끝 = e; } },
  자료떼기: i => window.cards.length <= 1 ? null : window.cards.splice(i, 1)[0], 자료붙이기: (c, i) => { window.cards.splice(i, 0, c); }, 자료빼기: i => { window.cards.splice(i, 1); },
  자료복사: i => window.cards[i] ? 복(window.cards[i]) : null, 자료복제: (원, j) => { const 틀 = typeof 원 === 'number' ? window.cards[원] : 원; if (!틀) return { 오류: '없음' }; const n = 복(틀); window.cards.splice(j, 0, n); return { 카드: n }; },
  자료새틀: (주소, 종류) => ({ 카드: { 영상: 종류 === 'video', src: 종류 === 'video' ? '' : 주소, 이름: 주소.slice(-8), 시작: 0, 끝: 종류 === 'video' ? 10 : 0, 재생주소: 종류 === 'video' ? 주소 : '' } }), 자료덮기: (i, 새) => { const 옛 = window.cards[i]; if (!옛 || !새) return null; window.cards[i] = 새; return 옛; },
  타임라인: { 길이초: 30, 사진: window.cards.map(c => c.src), 사진수: 2, 소리: '', 효과음: { auto: true, lead: 0.15, max: 6, vol: 0.6, list: [{ id: 'sfx:w1', kind: 'whoosh', name: 'w' }] } }, 화면목록: [{ 값: '제목고정형' }, { 값: '전체화면형' }], 화면구성: '전체화면형', 문구시간: 'all', 문구: '제목', 샘플: '샘플 문장', 대본: '', onDone() {} });
</script>`;
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/__h') { const g = (/[?&]g=([^&]+)/.exec(q.url) || [])[1]; r.writeHead(200, { 'content-type': 'text/html' }); r.end(((x) => /[?&]t=1/.test(q.url) ? x.replace("RWCompose.open({ 종류: '쇼츠',", "RWCompose.open({ 제목방식쓰기: true, 제목방식: window.__처음방식 || '고정', 종류: '쇼츠',").replace('onDone() {}', 'onDone(r) { window.__끝 = r; }') : x)(g ? 쪽.replace("화면구성: '전체화면형'", "화면구성: '" + decodeURIComponent(g) + "', 문구: '얼음이 뜨는 이유', 화면목록: [{ 값: '전체화면형' }, { 값: '제목고정형' }, { 값: '자막바형' }, { 값: '가운데영상형' }]") : 쪽)); return; }
  const f = u === '/__clip.webm' ? 영상 : path.join(R, u.replace(/^\/+/, '')); if (!(f === 영상 || f.startsWith(R)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  const 크기 = fs.statSync(f).size, 범위 = /bytes=(\d*)-(\d*)/.exec(q.headers.range || ''), 헤더 = { 'content-type': 형식[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes' };
  if (범위) { const a = Number(범위[1]) || 0, b = 범위[2] ? Number(범위[2]) : 크기 - 1; r.writeHead(206, Object.assign(헤더, { 'content-range': `bytes ${a}-${b}/${크기}`, 'content-length': b - a + 1 })); fs.createReadStream(f, { start: a, end: b }).pipe(r); return; }
  r.writeHead(200, Object.assign(헤더, { 'content-length': 크기 })); fs.createReadStream(f).pipe(r);
});
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port;
  const b = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const c = await b.newContext({ viewport: { width: 1400, height: 900 } }), p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 160)));
    await p.goto(base + '/__h'); await p.waitForSelector('.cz-tl-edit', { timeout: 8000 }); await p.waitForTimeout(400);
    ok(오류.length === 0, '꾸미기 창: 열기 오류 없음 ' + 오류.join(' | '));
    ok(await p.evaluate(() => { const z = document.querySelector('.cz-lib .cz-wb-drop'), l = document.querySelector('.cz-lib'); return !!z && z.getBoundingClientRect().height >= 100 && l.scrollWidth <= l.clientWidth + 1; }), '미디어 칸: 남은 자리에 「추가」·끌어다 놓기 · 가로 넘침 없음');
    ok(await p.evaluate(() => document.querySelector('.cz-wb-drop b').textContent === '내 미디어 추가'), '미디어 칸: 단추 이름 「내 미디어 추가」');
    ok(await p.evaluate(() => { const t = [...document.querySelectorAll('.cz-lib .cz-wb-t:not(.cz-wb-p)')]; return t.length > 0 && t.every(x => { const b = x.querySelector('.cz-wb-x'); return b && Number(getComputedStyle(b).opacity) > 0.5; }); }), '미디어 칸: 사진마다 × 가 늘 보임');
    if (await p.evaluate(() => !!document.querySelector('.cz-pane-tabs'))) ok(await p.evaluate(() => !!document.querySelector('.cz-pane-r > .cz-ctl .cz-tp') && !!document.querySelector('.cz-pane-e > .cz-ctl label')), '가로 영상: 재생 단추는 결과 화면 아래 · 유튜브 영역은 편집 화면 아래');
    ok(await p.evaluate(() => { const e = [...document.querySelectorAll('.cz-phone .cz-sub')]; return e.length >= 2 && e.every(x => x.textContent.trim() && x.getBoundingClientRect().width > 20); }), '미리보기: 편집·결과 화면에 대본(자막)이 그려짐');   // [12-07] cz-sub 클래스를 cz-nc 로 잘못 바꿔 대본이 사라졌던 일의 재발 방지
    // 속성 패널: 변형·자르기는 제목 설정과 같은 세로 페이더 명함카드(믹서 2묶음 × 4개)
    await p.locator('.cz-lib .cz-wb-t, .cz-lib [data-i], .cz-lib img').first().click({ timeout: 3000 }).catch(() => {});
    ok(await p.evaluate(() => { const m = [...document.querySelectorAll('.cz-insp .cz-mix')].filter(x => x.offsetParent); return m.length === 2 && m.every(x => x.children.length === 4 && x.querySelectorAll('input[aria-orientation=vertical]').length === 4); }), '속성: 변형·자르기가 세로 페이더 4개씩 두 묶음');
    ok(await p.evaluate(() => { const f = document.querySelectorAll('.cz-insp .cz-mix')[0].querySelectorAll('input')[0]; const v0 = f.value; f.value = '30'; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); const o = document.querySelectorAll('.cz-insp .cz-mix')[0].querySelectorAll('output')[0].textContent; return v0 === '0' && /%$/.test(o) && o !== '100%'; }), '속성: 크기 페이더를 올리면 값 표시가 바뀜');
    ok(await p.evaluate(() => { const r = document.querySelectorAll('.cz-insp .cz-mix')[0].querySelectorAll('.cz-rst')[0]; r.click(); return document.querySelectorAll('.cz-insp .cz-mix')[0].querySelectorAll('output')[0].textContent === '100%'; }), '속성: 되돌리기 버튼이 크기를 100%로');
    ok(await p.evaluate(() => { const f = document.querySelectorAll('.cz-insp .cz-mix')[1].querySelectorAll('input')[0]; return f.min === '0' && f.value === '0'; }), '속성: 자르기 페이더는 아래 끝 = 자르지 않음');
    // 사진 장면의 속성: 움직임·장면 길이도 명함카드 2장
    await p.evaluate(() => { const t = document.querySelectorAll('.cz-lib .cz-wb-t, .cz-lib [data-i]'); if (t[1]) t[1].click(); });
    await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const c = [...document.querySelectorAll('.cz-insp .cz-insp-card')]; return c.length === 2 && c.every(x => x.querySelector('select')); }) || await p.evaluate(() => !document.querySelector('.cz-insp-card')), '속성: 사진 장면의 움직임·장면 길이가 명함카드(영상 장면에는 없음)');
    // 타임라인: 마지막 트랙은 바닥에 붙고, 줄 사이 선을 끌면 두 줄만 바뀌며, 접기는 속성 칸을 좁힌다
    const 줄 = () => p.evaluate(() => { const t = document.querySelector('.cz-tl'), a = [...t.querySelectorAll('.cz-trk[data-t]')].filter(x => x.offsetHeight); return { 틈: t.getBoundingClientRect().bottom - a[a.length - 1].getBoundingClientRect().bottom, h: a.map(x => x.offsetHeight), y: a[1].getBoundingClientRect().top, x: a[1].getBoundingClientRect().left + 300 }; });
    await p.setViewportSize({ width: 1400, height: 1200 }); await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('.cz-dlg').style.setProperty('--dock-h', '600px')); await p.waitForTimeout(150);
    const 전 = await 줄(); ok(Math.abs(전.틈) <= 2, '타임라인: 마지막 트랙이 바닥에 붙음 (' + 전.틈.toFixed(1) + ')');
    await p.mouse.move(전.x, 전.y); await p.mouse.down(); await p.mouse.move(전.x, 전.y - 20, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(150);
    const 후 = await 줄(); ok(후.h[0] < 전.h[0] - 10 && 후.h[1] > 전.h[1] + 10 && Math.abs(후.틈) <= 2, '타임라인: 줄 사이 선을 끌면 높이가 바뀜 ' + 전.h.join('/') + ' → ' + 후.h.join('/'));
    await p.mouse.dblclick(후.x, 후.y); await p.waitForTimeout(150); ok(Math.abs((await 줄()).h[0] - 전.h[0]) <= 2, '타임라인: 선 두 번 누르면 원래 높이');
    const 배치 = () => p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), d = r('.cz-dlg'), k = r('.cz-dock'), i = r('.cz-insp'); return { 창: Math.round(d.width), 독: Math.round(k.width), 속: Math.round(i.width), 속바닥: Math.round(i.bottom), 독바닥: Math.round(k.bottom), 독위: Math.round(k.top) }; }), 펼 = await 배치();
    ok(Math.abs(펼.속바닥 - 펼.독바닥) <= 2 && 펼.독 < 펼.창 - 펼.속 + 4, '펼침: 속성 칸이 맨 아래까지 · 타임라인은 그 왼쪽까지 ' + JSON.stringify(펼));
    await p.click('.cz-inspfold-b'); const 접 = await 배치(); ok(접.독 >= 접.창 - 4 && 접.속 === 펼.속 && Math.abs(접.속바닥 - 접.독위) <= 2, '접기: 속성 칸은 타임라인 위까지만 · 타임라인 전체 폭 ' + JSON.stringify(접));
    await p.click('.cz-inspfold-b'); ok((await 배치()).독 === 펼.독, '접기: 펼치면 원래대로');
    /* 글자 폭이 넓은 환경에서도 타임라인 머리줄의 글이 세로로 쌓이지 않아야 한다 */
    { const st = await p.addStyleTag({ content: '*{letter-spacing:.09em !important}' }); await p.waitForTimeout(150); const h = await p.evaluate(() => document.querySelector('.cz-tl-h').offsetHeight); ok(h < 90, '타임라인 머리줄: 글자가 넓어도 세로로 안 쌓임 (' + h + ')'); await st.evaluate(e => e.remove()); }
    await p.setViewportSize({ width: 1400, height: 900 }); await p.evaluate(() => document.querySelector('.cz-dlg').style.removeProperty('--dock-h')); await p.waitForTimeout(200);
    const 칼 = p.locator('.cz-tl-edit [data-m="칼"]'), 선택 = p.locator('.cz-tl-edit [data-m="선택"]');
    ok(await 선택.getAttribute('aria-pressed') === 'true' && await 칼.getAttribute('aria-pressed') === 'false', '도구: 처음엔 선택 모드');
    await p.keyboard.press('b'); ok(await 칼.getAttribute('aria-pressed') === 'true' && await p.evaluate(() => !!document.querySelector('.cz-tl.cz-knife-on')), '도구: B 키 = 칼 모드');
    await p.keyboard.press('v'); ok(await 선택.getAttribute('aria-pressed') === 'true', '도구: V 키 = 선택 모드');
    await 칼.click(); const 클립 = p.locator('.cz-t-clip').first(), 상자 = await 클립.boundingBox();
    await p.mouse.move(상자.x + 상자.width * 0.5, 상자.y + 상자.height / 2); await p.waitForTimeout(80);
    ok(await p.evaluate(() => { const k = document.querySelector('.cz-t-knife'); return !!k && !k.hidden; }), '칼: 장면 위에 마우스를 올리면 자를 자리 선이 보임');
    await p.mouse.click(상자.x + 상자.width * 0.5, 상자.y + 상자.height / 2); await p.waitForTimeout(250);
    let 카드 = await p.evaluate(() => window.cards.map(c => [c.영상, c.시작, c.끝]));
    ok(카드.length === 3 && 카드[0][1] === 0 && Math.abs(카드[0][2] - 5) < 0.2 && Math.abs(카드[1][1] - 5) < 0.2 && 카드[1][2] === 10, '칼: 영상 장면 가운데를 누르면 0–5 / 5–10 두 장면 ' + JSON.stringify(카드));
    await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(200);
    카드 = await p.evaluate(() => window.cards.map(c => [c.영상, c.시작, c.끝]));
    ok(카드.length === 2 && 카드[0][2] === 10, '칼: 되돌리기로 한 장면으로 돌아옴');
    await p.keyboard.press('Escape'); ok(await 선택.getAttribute('aria-pressed') === 'true' && await p.locator('.cz-tl-edit').count() === 1, '칼: Esc = 선택으로(창은 안 닫힘)');
    {   // 4단계: 영상 조각 가장자리 끌기 · 트랙 잠금
      const 읽 = () => p.evaluate(() => window.cards.map(c => [c.영상, c.시작, c.끝]));
      const 끌기 = async (쪽, 비) => { const 손 = await p.locator('.cz-t-clip').first().locator('.cz-t-edge[data-k="' + 쪽 + '"]').boundingBox(), 칸 = await p.locator('.cz-t-clip').first().boundingBox(); const x = 손.x + 손.width / 2, y = 손.y + 손.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 칸.width * 비 / 2, y, { steps: 3 }); await p.mouse.move(x + 칸.width * 비, y, { steps: 3 }); await p.mouse.up(); await p.waitForTimeout(250); };
      ok(await p.locator('.cz-t-clip').first().locator('.cz-t-edge').count() === 2 && await p.locator('.cz-t-clip').nth(1).locator('.cz-t-edge').count() === 0, '조각 끌기: 영상 장면에만 시작·끝 손잡이(사진 장면엔 없음)');
      await 끌기('끝', -1 / 3); let 카드 = await 읽();
      ok(Math.abs(카드[0][2] - 5) <= 0.3 && 카드[0][1] === 0, '조각 끌기: 끝 손잡이를 왼쪽으로 1/3 끌면 쓸 구간 끝이 10→약 5초 ' + JSON.stringify(카드[0]));
      await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(200); 카드 = await 읽();
      ok(카드[0][1] === 0 && 카드[0][2] === 10, '조각 끌기: 되돌리기로 0–10 으로 돌아옴');
      await 끌기('시작', 0.2); 카드 = await 읽();
      ok(Math.abs(카드[0][1] - 3) <= 0.3 && 카드[0][2] === 10, '조각 끌기: 시작 손잡이를 오른쪽으로 끌면 시작이 약 3초 ' + JSON.stringify(카드[0]));
      await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(200);
      const 잠금 = p.locator('.cz-trk-n', { hasText: '영상' }).locator('.cz-trk-lock'); await 잠금.click();
      ok(await 잠금.getAttribute('aria-pressed') === 'true' && await p.locator('.cz-t-clip').first().locator('.cz-t-edge').first().isHidden(), '잠금: 영상 트랙을 잠그면 손잡이가 사라짐');
      ok(await p.locator('.cz-insp-num').first().isDisabled(), '잠금: 잠긴 영상 트랙은 속성의 쓸 구간 칸도 못 바꿈');
      await p.keyboard.press('s'); await p.waitForTimeout(150); ok((await 읽()).length === 2, '잠금: 잠긴 영상 트랙은 S(나누기)가 막힘');
      await p.locator('.cz-tl-edit [data-m="칼"]').click(); const 상2 = await p.locator('.cz-t-clip').first().boundingBox(); await p.mouse.click(상2.x + 상2.width * 0.5, 상2.y + 상2.height / 2); await p.waitForTimeout(150);
      ok((await 읽()).length === 2, '잠금: 잠긴 영상 트랙은 칼도 막힘'); await p.keyboard.press('Escape');
      await 잠금.click(); ok(await 잠금.getAttribute('aria-pressed') === 'false', '잠금: 다시 누르면 풀림');
    }
    {   // 4단계 2차: 트랙 끔(실제 설정과 연결) · 제목 길이 끌기
      const 끔 = t => p.locator('.cz-trk-n', { hasText: t }).locator('.cz-trk-mute'), 눌림 = async t => await 끔(t).getAttribute('aria-pressed');
      ok(await 끔('제목').count() === 1 && await 끔('자막').count() === 1 && await 끔('효과음').count() === 1 && await 끔('영상').count() === 0, '끔: 제목·자막·효과음 줄에만 끔 단추');
      const 줄상자 = async () => ({ 줄: await p.locator('.cz-trk', { hasText: '제목' }).first().locator('.cz-lane').boundingBox(), 조각: await p.locator('.cz-t-title').boundingBox() });
      let 상 = await 줄상자(); ok(Math.abs(상.조각.width / 상.줄.width - 1) < 0.03, '제목: 처음엔 영상 내내(전체 폭)');
      const 손 = await p.locator('.cz-t-title .cz-t-edge').boundingBox(); await p.mouse.move(손.x + 손.width / 2, 손.y + 손.height / 2); await p.mouse.down(); await p.mouse.move(손.x - 상.줄.width / 3, 손.y + 손.height / 2, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(250);
      상 = await 줄상자(); ok(Math.abs(상.조각.width / 상.줄.width - 2 / 3) < 0.05, '제목: 오른쪽 끝을 1/3 끌면 처음 약 20초만 보임');
      await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(200); 상 = await 줄상자(); ok(Math.abs(상.조각.width / 상.줄.width - 1) < 0.03, '제목: 되돌리기로 영상 내내');
      { const 손2 = await p.locator('.cz-t-title .cz-t-edge').boundingBox(); await p.mouse.click(손2.x + 손2.width / 2, 손2.y + 손2.height / 2); await p.waitForTimeout(150); const 상2 = await 줄상자(); ok(Math.abs(상2.조각.width / 상2.줄.width - 1) < 0.03, '제목: 손잡이를 끌지 않고 누르기만 하면 값이 바뀌지 않음'); }
      await 끔('제목').click(); await p.waitForTimeout(150);
      ok(await 눌림('제목') === 'true' && await p.locator('.cz-t-title').count() === 0, '끔: 제목 끔 = 제목 숨기기(조각이 사라짐)');
      await 끔('제목').click(); await p.waitForTimeout(150); ok(await 눌림('제목') === 'false' && await p.locator('.cz-t-title').count() === 1, '끔: 다시 누르면 제목이 돌아옴');
      {   // [12-06] 제목 자간 슬라이더 · 밑줄: 눌러 보면 미리보기 제목에 바로 반영
        await p.locator('.cz-t-title').click(); await p.waitForTimeout(250);
        ok(await p.locator('.cz-mix .cz-row', { hasText: '글자 사이' }).count() === 1 && await p.locator('.cz-chip', { hasText: '밑줄' }).count() >= 1, '제목 탭: 글자 사이 슬라이더 + 밑줄 단추');
        await p.locator('.cz-page', { hasText: /^\s*제목\s*$/ }).first().click(); await p.waitForTimeout(200);
        await p.locator('.cz-chip', { hasText: '밑줄' }).first().click({ timeout: 3000 }); await p.waitForTimeout(150);
        ok(await p.evaluate(() => [...document.querySelectorAll('div')].some(d => /underline/.test(d.style.textDecoration))), '밑줄 켬: 미리보기 제목에 밑줄');
        await p.locator('.cz-chip', { hasText: '없음' }).first().click(); await p.waitForTimeout(100);
      }
      {   // [12-06] 제목 구간 꾸미기(드래그로 고른 글자 → 밑줄 색·굵기·크기·글꼴) · 줄별 정렬
        const 칸 = p.locator('.cz-ttl-in'), 판 = p.locator('.cz-ttl-deco');
        ok(await 판.count() === 1 && await 판.locator('button:not([disabled])').count() === 0, '글자 꾸미기: 글자를 고르기 전에는 단추가 모두 꺼져 있음');
        await 칸.fill('구들장 비밀|한옥 구들장'); await p.waitForTimeout(100);
        ok(await p.evaluate(() => { const 줄 = c => [...(document.querySelector('.cz-phone') || document).querySelectorAll('span')].filter(d => d.style.color === c).map(d => d.textContent).join('/'); return 줄('rgb(255, 255, 255)').includes('구들장 비밀') && 줄('rgb(255, 225, 77)') === '한옥 구들장'; }), '두 줄 제목: 색을 안 골랐으면 윗줄 흰색 · 아랫줄 노랑(서버와 같은 규칙)');
        const 고르기 = (a, b) => p.evaluate(([a, b]) => { const i = document.querySelector('.cz-ttl-in'); i.focus(); i.setSelectionRange(a, b); i.dispatchEvent(new Event('select', { bubbles: true })); i.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); }, [a, b]);
        await 고르기(0, 3); await p.waitForTimeout(150);
        ok(/구들장/.test(await 판.locator('.cz-ttl-sel').innerText()) && await 판.locator('.cz-chip:not([disabled])').count() > 0, '글자 꾸미기: 드래그로 고르면 “구들장”이 보이고 단추가 켜짐');
        await 판.locator('.cz-chip', { hasText: '밑줄' }).click(); await p.waitForTimeout(120);
        ok(await 판.locator('[aria-label="밑줄 색 빨강"]').count() === 1 && await 판.locator('[aria-label="밑줄 굵기 굵게"]').isVisible(), '밑줄을 켜면 색·굵기 칸이 나타남');
        await 판.locator('[aria-label="밑줄 색 빨강"]').click(); await 판.locator('[aria-label="밑줄 굵기 굵게"]').click(); await p.waitForTimeout(120);
        const 밑 = await p.evaluate(() => [...(document.querySelector('.cz-phone') || document).querySelectorAll('span')].filter(d => /underline/.test(d.style.textDecoration)).map(d => ({ 글: d.textContent, 색: d.style.textDecorationColor, 굵기: d.style.textDecorationThickness })));
        ok(밑.length === 1 && 밑[0].글 === '구들장' && /255, 77, 77|#ff4d4d/i.test(밑[0].색) && parseFloat(밑[0].굵기) > 0, '미리보기: 고른 글자(첫 번째 “구들장”)에만 빨간 밑줄 ' + JSON.stringify(밑));
        await 고르기(10, 13); await p.waitForTimeout(150);
        await 판.locator('.cz-chip', { hasText: '밑줄' }).click(); await p.waitForTimeout(100);
        ok((await p.evaluate(() => [...(document.querySelector('.cz-phone') || document).querySelectorAll('span')].filter(d => /underline/.test(d.style.textDecoration)).map(d => d.textContent))).join() === '구들장,구들장', '같은 글이 둘이어도 고른 쪽(두 번째)에만 따로 밑줄');
        await 판.locator('input[type=range]').evaluate(el => { el.value = '30'; el.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(100);
        ok(await p.evaluate(() => [...(document.querySelector('.cz-phone') || document).querySelectorAll('span')].some(d => /^1[0-9]{2}(\.\d+)?%$/.test(d.style.fontSize) && d.textContent === '구들장')), '글자 크기 슬라이더: 고른 글자만 커짐(%)');
        await 판.locator('.cz-chip', { hasText: '주아체' }).click(); await p.waitForTimeout(100);
        ok(await p.evaluate(() => [...(document.querySelector('.cz-phone') || document).querySelectorAll('span')].some(d => /Jua/.test(d.style.fontFamily) && d.textContent === '구들장')), '글꼴: 고른 글자만 주아체');
        await 판.locator('[aria-label="글자 색 분홍"]').click(); await p.waitForTimeout(100);   // [12-07] 고른 글자의 색
        ok(await p.evaluate(() => [...(document.querySelector('.cz-phone') || document).querySelectorAll('span')].filter(d => /255, 77, 141|#ff4d8d/i.test(d.style.color)).map(d => d.textContent).join() === '구들장'), '글자 색: 고른 글자(두 번째 “구들장”)만 분홍');
        await 판.locator('[aria-label="글자 색 기본 색"]').click(); await p.waitForTimeout(100);
        ok(!(await p.evaluate(() => [...(document.querySelector('.cz-phone') || document).querySelectorAll('span')].some(d => /255, 77, 141/.test(d.style.color)))), '글자 색: 기본 색을 누르면 원래대로');
        const 정렬 = i => p.locator('.cz-ttl-align .cz-ttl-edit').nth(i);
        ok(await 정렬(0).locator('button').count() === 3 && await 정렬(1).isVisible(), '줄 정렬: 두 줄이면 줄마다 왼쪽·가운데·오른쪽');
        await 정렬(0).locator('[aria-label$="왼쪽 정렬"]').click(); await 정렬(1).locator('[aria-label$="오른쪽 정렬"]').click(); await p.waitForTimeout(120);
        const 줄정렬 = await p.evaluate(() => [...(document.querySelector('.cz-phone') || document).querySelectorAll('div')].filter(d => /^(left|right|center)$/.test(d.style.textAlign) && d.style.lineHeight && d.style.whiteSpace === 'pre').map(d => d.style.textAlign));
        ok(줄정렬.slice(-2).join() === 'left,right', '미리보기: 첫 줄 왼쪽 · 둘째 줄 오른쪽 ' + 줄정렬.join());
        await 정렬(0).locator('[aria-label$="가운데 정렬"]').click(); await 정렬(1).locator('[aria-label$="가운데 정렬"]').click(); await p.waitForTimeout(100);
        await 칸.fill('가나다 라마'); await p.waitForTimeout(120);
        ok(await p.evaluate(() => [...(document.querySelector('.cz-phone') || document).querySelectorAll('span')].filter(d => /underline/.test(d.style.textDecoration)).length === 0), '글을 고쳐 없어진 글자의 꾸밈은 함께 지워짐');
        await 칸.fill('제목'); await p.waitForTimeout(100);
      }
      {   // [12-06] 미리보기 제목을 두 번 눌러 그 자리에서 고치기 + Enter 줄바꿈
        const 제 = p.locator('.cz-phone').first().locator('.cz-ttx'); await 제.dblclick(); await p.waitForTimeout(150);
        const 입 = p.locator('.cz-phone').first().locator('.cz-ttl-inl'); ok(await 입.count() === 1, '미리보기 제목 두 번 누름: 그 자리에서 고치는 칸이 열림');
        await 입.fill('가나다'); await 입.press('Enter'); await 입.pressSequentially('라마'); await p.waitForTimeout(150);
        ok(await p.locator('.cz-ttl-in').inputValue() === '가나다|라마', '미리보기에서 Enter 로 줄바꿈 → 위 제목 문구 칸에 가나다|라마');
        await 입.press('Enter'); ok((await 입.inputValue()).split('\n').length === 2, '줄바꿈은 한 번만(최대 2줄)');
        await 입.press('Escape'); await p.waitForTimeout(120);
        ok(await p.locator('.cz-ttl-inl').count() === 0 && await 제.evaluate(e => e.style.visibility !== 'hidden'), 'Esc: 고치기가 끝나고 제목이 다시 보임');
        await p.locator('.cz-ttl-in').fill('제목'); await p.waitForTimeout(100);
      }
      {   // [12-06 밤] 미리보기에서 바로 꾸미기: 색 쪽에 있어도 제목을 누르면 제목 설정, 편집 칸에서 고른 글자 = 글자 꾸미기 대상, 칸을 벗어나도 남음, 다시 열림
        await p.locator('.cz-page[data-k="색"]').click(); await p.waitForTimeout(100);
        const 제 = p.locator('.cz-phone').first().locator('.cz-ttx'); await 제.click(); await p.waitForTimeout(200);
        ok(await p.locator('.cz-page[data-k="제목"]').getAttribute('aria-selected') === 'true', '색 쪽에서 미리보기 제목을 누르면 제목 설정 쪽으로 옮겨감');
        await p.locator('.cz-page[data-k="색"]').click(); await p.waitForTimeout(100);
        await 제.dblclick(); await p.waitForTimeout(200);
        const 입 = p.locator('.cz-phone').first().locator('.cz-ttl-inl');
        ok(await 입.count() === 1 && await p.locator('.cz-page[data-k="제목"]').getAttribute('aria-selected') === 'true', '색 쪽에서 제목을 두 번 누르면 편집 칸이 열리고 제목 설정이 옆에 보임');
        await 입.fill('구들장 비밀'); await 입.press('Enter'); await 입.pressSequentially('한옥 구들장'); await p.waitForTimeout(150);
        await p.evaluate(() => { const t = document.querySelector('.cz-ttl-inl'); t.focus(); t.setSelectionRange(0, 3); t.dispatchEvent(new Event('select', { bubbles: true })); t.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); }); await p.waitForTimeout(150);
        const 판 = p.locator('.cz-ttl-deco');
        ok(/구들장/.test(await 판.locator('.cz-ttl-sel').innerText()) && await 판.locator('.cz-chip:not([disabled])').count() > 0, '미리보기 편집 칸에서 드래그로 고른 “구들장”이 글자 꾸미기 대상이 됨');
        await 판.locator('.cz-chip', { hasText: '밑줄' }).first().click(); await p.waitForTimeout(150);
        ok(await p.locator('.cz-ttl-inl').count() === 0 && /구들장/.test(await 판.locator('.cz-ttl-sel').innerText()), '속성 칸을 눌러 편집 칸이 닫혀도 고른 글자는 남아 있음');
        await 제.dblclick(); await p.waitForTimeout(150);
        ok(await p.locator('.cz-ttl-inl').count() === 1, '꾸민 뒤에도 제목을 두 번 누르면 다시 편집 칸이 열림');
        await p.locator('.cz-ttl-inl').press('Escape'); await p.waitForTimeout(100);
        await p.locator('.cz-ttl-in').fill('제목'); await p.waitForTimeout(100);
      }
      await 끔('자막').click(); await p.waitForTimeout(150); ok(await 눌림('자막') === 'true' && /자막 끔/.test(await p.locator('.cz-trk', { hasText: '자막' }).first().innerText()), '끔: 자막 끔 = 자막 끄기');
      await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(200); ok(await 눌림('자막') === 'false', '끔: 되돌리기로 자막이 켜짐');
      await 끔('효과음').click(); await p.waitForTimeout(150); ok(await 눌림('효과음') === 'true' && await p.locator('.cz-sfx-off').count() >= 1, '끔: 효과음 끔 = 자동 전환음 전부 끔');
      await 끔('효과음').click(); await p.waitForTimeout(150); ok(await 눌림('효과음') === 'false' && await p.locator('.cz-sfx-off').count() === 0, '끔: 다시 누르면 전환음이 켜짐');
      const 제잠 = p.locator('.cz-trk-n', { hasText: '제목' }).locator('.cz-trk-lock:not(.cz-trk-mute)'); await 제잠.click(); await 끔('제목').click(); await p.waitForTimeout(120);
      ok(await 눌림('제목') === 'false', '잠금: 잠긴 제목 줄은 끔도 막힘'); await 제잠.click();
    }
    if (!영상있음) console.log('· ffmpeg 가 없어 영상 시험(I/O·넣기)은 건너뜀');
    else {
      await p.locator('.cz-t-clip').first().click();
      const 재생됨 = await p.waitForFunction(() => { const v = document.querySelector('video.cz-edvid'); return v && v.readyState >= 1 && v.duration > 0; }, null, { timeout: 8000 }).then(() => true, () => false);
      if (!재생됨) console.log('· 이 브라우저에서 시험 영상을 틀 수 없어 I/O·넣기 시험은 건너뜀'); else {
      const 찍기 = async (초, 키) => { await p.evaluate(t => { const v = document.querySelector('video.cz-edvid'); v.pause(); v.currentTime = t; }, 초); await p.waitForTimeout(250); await p.keyboard.press(키); await p.waitForTimeout(100); };
      await 찍기(2, 'i'); await 찍기(8, 'o');
      ok(await p.evaluate(() => { const m = document.querySelector('.cz-trim-m'); return !!m && !m.hidden; }), 'I/O: 시작·끝을 표시하면 구간 바에 금색 표시띠');
      카드 = await p.evaluate(() => window.cards.map(c => [c.영상, c.시작, c.끝]));
      ok(카드.length === 2 && 카드[0][1] === 0 && 카드[0][2] === 10, 'I/O: 표시만으로는 이 장면의 쓸 구간이 바뀌지 않음');
      await p.getByRole('button', { name: '타임라인에 넣기' }).click(); await p.waitForTimeout(300);
      카드 = await p.evaluate(() => window.cards.map(c => [c.영상, c.시작, c.끝]));
      ok(카드.length === 3 && 카드[0][1] === 0 && 카드[0][2] === 10 && 카드[1][1] === 2 && 카드[1][2] === 8, '넣기: 표시한 2–8초가 이 장면 뒤에 새 장면으로, 원래 장면은 그대로 ' + JSON.stringify(카드));
      await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(200);
      ok((await p.evaluate(() => window.cards.length)) === 2, '넣기: 되돌리기로 새 장면이 빠짐');
      await p.locator('.cz-t-clip').first().click(); await p.waitForTimeout(300);
      await p.getByRole('button', { name: '타임라인에 넣기' }).click(); await p.waitForTimeout(150);
      ok(await p.evaluate(() => window.cards.length) === 2, '넣기: 표시가 없으면 아무것도 넣지 않음');
      }
    }
    {   // 파일 메뉴(시안): 내 미디어 · 웹 주소 · 처음 모양으로 · 저장 후 나가기
      await p.locator('.cz-fm-b').click(); await p.waitForTimeout(100);
      const 메뉴 = () => p.evaluate(() => [...document.querySelectorAll('.cz-fm .cz-fm-i')].map(b => b.textContent.trim()));
      const m = await 메뉴(); ok(JSON.stringify(m) === '["내 미디어","웹 주소","처음 모양으로","저장 후 나가기"]', '파일 메뉴: 내 미디어 · 웹 주소 · 처음 모양으로 · 저장 후 나가기 ' + JSON.stringify(m));
      ok(await p.evaluate(() => [...document.querySelectorAll('.cz-fm .cz-fm-i')].every(b => b.querySelector('.cz-fm-ic svg')) && !!document.querySelector('.cz-fm .cz-fm-hr') && !!document.querySelector('.cz-fm .cz-fm-save')), '파일 메뉴: 항목마다 SVG 아이콘 · 구분선 · 저장 후 나가기 강조');
      const 점 = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
      const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.cz-fm-i', { hasText: '내 미디어' }).click()]);
      ok(fc.isMultiple(), '내 미디어: 파일 선택창이 바로 열리고 여러 개 고를 수 있음');
      const 전장수 = await p.evaluate(() => document.querySelectorAll('.cz-wb-grid:not(.cz-wb-poolgrid) .cz-wb-t').length);
      await fc.setFiles([{ name: 'a.gif', mimeType: 'image/gif', buffer: 점 }, { name: 'b.mp4', mimeType: 'video/mp4', buffer: Buffer.from('x') }]); await p.waitForTimeout(400);
      ok(JSON.stringify(await p.evaluate(() => window.__올림)) === '["a.gif","b.mp4"]', '내 미디어: 고른 파일을 올림(사진·영상 구분 없이)');
      ok(await p.locator('.cz-wb-pool .cz-wb-t').count() === 2 && await p.evaluate(() => document.querySelectorAll('.cz-wb-grid:not(.cz-wb-poolgrid) .cz-wb-t').length) === 전장수 && ((await p.locator('.cz-wb-pool .cz-wb-t').nth(1).getAttribute('title')) || '').includes('영상'), '내 미디어: 미디어의 「가져온 파일」에만 모임(장면은 안 늘고 영상은 영상으로)');
      for (let i = 0; i < 2; i++) { await p.locator('.cz-wb-pool .cz-wb-t').first().hover(); await p.locator('.cz-wb-pool .cz-wb-x').first().click(); await p.waitForTimeout(60); }
      ok(await p.locator('.cz-wb-pool .cz-wb-t').count() === 0, '내 미디어: 빼면 원래대로');
      await p.locator('.cz-fm-b').click(); await p.locator('.cz-fm-i', { hasText: '웹 주소' }).click(); await p.waitForTimeout(100);
      ok(await p.evaluate(() => { const d = document.querySelector('.cz-modal'); return !!d && !d.hidden && d.getAttribute('role') === 'dialog' && document.activeElement === document.querySelector('.cz-wb-url'); }), '웹 주소: 모달이 뜨고 주소 칸에 커서');
      await p.keyboard.press('Escape'); await p.waitForTimeout(80);
      ok(await p.evaluate(() => document.querySelector('.cz-modal').hidden) && await p.locator('.cz-dlg, .cz-ov').first().isVisible(), '웹 주소: Esc 는 모달만 닫음(꾸미기 창은 그대로)');
      await p.locator('.cz-fm-b').click(); await p.locator('.cz-fm-i', { hasText: '웹 주소' }).click(); await p.waitForTimeout(80);
    }
    {   // 가져오기 = 미디어에 모으기만(장면이 되지 않음) · 「넣기」를 눌러야 타임라인(앞 단계 목록)에 더해짐
      const 장수 = () => p.evaluate(() => document.querySelectorAll('.cz-wb-grid:not(.cz-wb-poolgrid) .cz-wb-t').length), 클립수 = () => p.locator('.cz-t-clip').count(), 기록 = () => p.evaluate(() => window.__더기록 || []);
      const 전장 = await 장수(), 전클립 = await 클립수();
      await p.locator('.cz-wb-url').fill('not-a-url'); await p.locator('.cz-wb-add .cz-btn').click(); await p.waitForTimeout(80);
      ok(await p.locator('.cz-modal-msg').textContent() !== '' && await p.locator('.cz-wb-pool .cz-wb-t').count() === 0, '가져오기: https 가 아닌 주소는 막힘');
      await p.locator('.cz-wb-url').fill('https://example.com/a.mp4'); await p.locator('.cz-wb-add .cz-btn').click(); await p.waitForTimeout(120);
      ok(await p.locator('.cz-wb-pool .cz-wb-t').count() === 1 && !(await p.locator('.cz-wb-pool').evaluate(e => e.hidden)), '가져오기: 미디어의 「가져온 파일」에 타일이 생김');
      ok((await 기록()).length === 0 && await 장수() === 전장 && await 클립수() === 전클립, '가져오기: 가져오기만으로는 장면·타임라인이 늘지 않음 · 앞 단계 목록도 그대로');
      await p.locator('.cz-wb-pool .cz-wb-in').click(); await p.waitForTimeout(120);
      ok(JSON.stringify(await 기록()) === '[["https://example.com/a.mp4","video"]]', '넣기: 눌렀을 때만 앞 단계 목록에 더함(주소·종류가 그대로)');
      await p.locator('.cz-wb-pool .cz-wb-t').hover(); await p.locator('.cz-wb-pool .cz-wb-x').click(); await p.waitForTimeout(80);
      ok(await p.locator('.cz-wb-pool .cz-wb-t').count() === 0 && await p.locator('.cz-wb-pool').evaluate(e => e.hidden), '가져온 파일: 빼면 타일이 사라지고 구역도 숨겨짐');
    }
    {   // 미디어 → 편집 화면: 올리면 첫 화면 · 누르면 고정(영상은 여기서 재생) · 결과 화면에는 안 섞임 · 장면을 고르면 닫힘
      const 점 = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
      await p.route('https://example.com/**', r => /\.gif/.test(r.request().url()) ? r.fulfill({ contentType: 'image/gif', body: 점 }) : (영상있음 ? r.fulfill({ contentType: 'video/webm', body: fs.readFileSync(영상) }) : r.abort()));
      const 넣어 = async (주소) => { await p.locator('.cz-fm-b').click(); await p.locator('.cz-fm-i', { hasText: '웹 주소' }).click(); await p.waitForTimeout(80); await p.locator('.cz-wb-url').fill(주소); await p.locator('.cz-wb-add .cz-btn').click(); await p.waitForTimeout(120); };
      await 넣어('https://example.com/p.gif'); if (영상있음) await 넣어('https://example.com/q.mp4');
      const 덮 = () => p.evaluate(() => { const v = document.querySelector('.cz-phone:not(.cz-result) .cz-srcv'); return v && !v.hidden ? { 고정: v.classList.contains('cz-srcfix'), 종류: (v.querySelector('.cz-srcm') || {}).tagName, 조작: !!(v.querySelector('video') || {}).controls, 닫기: !!v.querySelector('.cz-srcx') } : null; });
      const 타일 = p.locator('.cz-wb-pool .cz-wb-t');
      await p.mouse.move(2, 2); await p.waitForTimeout(150);   // 가져오기 단추를 누른 자리에 새 타일이 생겼을 수 있어 마우스를 먼저 치운다
      ok(await 덮() === null, '미디어→편집화면: 처음엔 덮개가 없음(장면 편집 그대로)');
      await 타일.nth(0).hover(); await p.waitForTimeout(150); let d = await 덮();
      ok(d && d.종류 === 'IMG' && !d.고정 && !d.닫기, '미디어→편집화면: 사진 위에 마우스를 올리면 편집 화면에 보임(고정 아님)');
      ok(await p.evaluate(() => document.querySelectorAll('.cz-result .cz-srcv').length) === 0, '미디어→편집화면: 결과 화면에는 덮개가 섞이지 않음');
      await p.locator('.cz-tl-edit').hover(); await p.waitForTimeout(150);
      ok(await 덮() === null, '미디어→편집화면: 마우스를 치우면 사라짐');
      if (영상있음) {
        await 타일.nth(1).hover(); await p.waitForTimeout(250); d = await 덮();
        ok(d && d.종류 === 'VIDEO' && !d.고정 && !d.조작, '미디어→편집화면: 영상은 올리면 첫 화면만(재생 조작 없음)');
        await 타일.nth(1).click(); await p.waitForTimeout(250); d = await 덮();
        ok(d && d.고정 && d.종류 === 'VIDEO' && d.조작 && d.닫기 && await 타일.nth(1).getAttribute('aria-pressed') === 'true', '미디어→편집화면: 누르면 편집 화면에 고정되고 영상 재생 조작이 생김');
        await p.evaluate(() => { const v = document.querySelector('.cz-phone:not(.cz-result) .cz-srcv video'); v.muted = true; return v.play(); }); await p.waitForTimeout(500);
        ok(await p.evaluate(() => { const v = document.querySelector('.cz-phone:not(.cz-result) .cz-srcv video'); return !v.paused && v.currentTime > 0.1; }), '미디어→편집화면: 고정한 영상이 편집 화면에서 재생됨');
        await 타일.nth(0).hover(); await p.waitForTimeout(150);
        ok((await 덮()).종류 === 'VIDEO', '미디어→편집화면: 고정해 둔 동안 다른 파일에 올려도 바뀌지 않음');
        await p.locator('.cz-t-clip').first().click(); await p.waitForTimeout(200);
        ok(await 덮() === null && await 타일.nth(1).getAttribute('aria-pressed') === null, '미디어→편집화면: 타임라인의 장면을 고르면 덮개가 닫히고 장면 편집으로 돌아감');
        await 타일.nth(1).click(); await p.waitForTimeout(150); await p.locator('.cz-srcx').click(); await p.waitForTimeout(100);
        ok(await 덮() === null, '미디어→편집화면: 닫기(×)로 고정을 풀 수 있음');
        await 타일.nth(1).click(); await p.waitForTimeout(150); await 타일.nth(1).hover(); await p.locator('.cz-wb-pool .cz-wb-t').nth(1).locator('.cz-wb-x').click(); await p.waitForTimeout(100);
        ok(await 덮() === null && await p.locator('.cz-wb-pool .cz-wb-t').count() === 1, '미디어→편집화면: 고정한 파일을 빼면 덮개도 닫힘');
      }
      await 타일.nth(0).click(); await p.waitForTimeout(100); ok((await 덮() || {}).고정 === true, '미디어→편집화면: 사진도 누르면 고정');
      await p.locator('.cz-srcx').click(); await 타일.nth(0).hover(); await p.locator('.cz-wb-pool .cz-wb-x').click(); await p.waitForTimeout(100);
      ok(await p.locator('.cz-wb-pool .cz-wb-t').count() === 0 && await 덮() === null, '미디어→편집화면: 다 빼면 정리됨');
    }
    {   // 미디어 → 타임라인 끌어 놓기(덮어쓰기): 놓을 자리 표시 · 그 장면만 바뀜 · 장면 수 그대로 · 되돌리기/다시하기
      const 점 = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
      await p.route('https://example.com/**', r => r.fulfill({ contentType: 'image/gif', body: 점 }));
      await p.locator('.cz-fm-b').click(); await p.locator('.cz-fm-i', { hasText: '웹 주소' }).click(); await p.waitForTimeout(80); await p.locator('.cz-wb-url').fill('https://example.com/drop.gif'); await p.locator('.cz-wb-add .cz-btn').click(); await p.waitForTimeout(150);
      await p.mouse.move(2, 2); await p.waitForTimeout(100);
      const 읽 = () => p.evaluate(() => window.cards.map(c => [c.영상, c.src.slice(-8)]));
      const 전 = await 읽(), 전클립 = await p.locator('.cz-t-clip').count(), 타일 = p.locator('.cz-wb-pool .cz-wb-t').first();
      ok(await 타일.getAttribute('draggable') === 'true', '끌어 놓기: 미디어 타일은 끌 수 있음');
      const 첫 = p.locator('.cz-t-clip').first(), 둘째 = p.locator('.cz-t-clip').nth(1);
      await 타일.dispatchEvent('dragstart', { dataTransfer: await p.evaluateHandle(() => new DataTransfer()) });
      const dt = await p.evaluateHandle(() => new DataTransfer());
      await 둘째.dispatchEvent('dragover', { dataTransfer: dt }); await p.waitForTimeout(50);
      ok(await p.evaluate(() => [...document.querySelectorAll('.cz-t-clip')].map(c => c.classList.contains('cz-t-drop'))).then(a => a.join()) === 'false,true', '끌어 놓기: 장면 칸 위에 끌면 그 칸에만 놓을 자리 표시');
      await 둘째.dispatchEvent('drop', { dataTransfer: dt }); await p.waitForTimeout(250);
      let 후 = await 읽();
      ok(후.length === 전.length && JSON.stringify(후[0]) === JSON.stringify(전[0]) && 후[1][1] === 'drop.gif' && !후[1][0], '끌어 놓기: 놓은 장면(2번)만 새 그림으로 바뀌고 다른 장면·장면 수는 그대로 ' + JSON.stringify(후));
      ok(await p.locator('.cz-t-clip').count() === 전클립 && await p.locator('.cz-t-drop').count() === 0, '끌어 놓기: 타임라인 칸 수 그대로 · 표시는 사라짐');
      await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(200);
      ok(JSON.stringify(await 읽()) === JSON.stringify(전), '끌어 놓기: 되돌리기로 원래 장면으로 돌아옴');
      await p.locator('.cz-tl-edit [data-n="다시하기"]').click(); await p.waitForTimeout(200);
      ok((await 읽())[1][1] === 'drop.gif', '끌어 놓기: 다시하기로 다시 바뀜');
      await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(150);
      {   // 겹침(V2): 줄 있음 · 타일을 V2 에 놓으면 그 장면에 · 편집 화면에 얹힘 · 크기 조절 · 지우기/되돌리기
        const 레인 = p.locator('.cz-lane:has(.cz-empty:text("겹쳐"))'); ok(await 레인.count() === 1, '겹침: V2 줄이 영상 줄 위에 있음');
        ok(await p.evaluate(() => { const r = [...document.querySelectorAll('.cz-trk')].map(t => (t.querySelector('.cz-trk-n') || {}).textContent || ''); return r.findIndex(x => x.includes('겹침')) < r.findIndex(x => x.includes('영상')) && r.findIndex(x => x.includes('겹침')) >= 0; }), '겹침: V2 줄이 영상 줄보다 위');
        await p.locator('.cz-wb-pool .cz-wb-t').first().dispatchEvent('dragstart', { dataTransfer: await p.evaluateHandle(() => new DataTransfer()) });
        const dt2 = await p.evaluateHandle(() => new DataTransfer()), 상자 = await 레인.boundingBox();
        await 레인.dispatchEvent('dragover', { dataTransfer: dt2, clientX: 상자.x + 상자.width * 0.55, clientY: 상자.y + 5 }); await 레인.dispatchEvent('drop', { dataTransfer: dt2, clientX: 상자.x + 상자.width * 0.55, clientY: 상자.y + 5 }); await p.waitForTimeout(250);
        ok(await p.locator('.cz-t-ov').count() === 1, '겹침: V2 에 놓으면 조각 1개');
        ok(await p.evaluate(() => { const m = document.querySelector('.cz-phone .cz-ovp'); return !!m && m.getAttribute('src') === 'https://example.com/drop.gif'; }), '겹침: 편집 화면에 겹침 그림이 얹힘');
        ok(await p.locator('.cz-ov-adj input').count() === 3, '겹침: 고르면 크기·가로·세로 조절줄');
        const 폭전 = await p.evaluate(() => document.querySelector('.cz-phone .cz-ovp').style.width);
        await p.locator('.cz-ov-adj input').first().evaluate(e => { e.value = '100'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(150);
        ok(await p.evaluate(() => document.querySelector('.cz-phone .cz-ovp').style.width) === '100%' && 폭전 !== '100%', '겹침: 크기 슬라이더를 오른쪽 끝으로 하면 가로폭 100%');
        await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(150);
        ok(await p.evaluate(() => document.querySelector('.cz-phone .cz-ovp').style.width) === 폭전, '겹침: 크기 되돌리기');
        await p.locator('.cz-t-ov .cz-t-del').click(); await p.waitForTimeout(150);
        ok(await p.locator('.cz-t-ov').count() === 0 && await p.locator('.cz-phone .cz-ovp').count() === 0, '겹침: 지우면 조각·그림 모두 사라짐');
        await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(150);
        ok(await p.locator('.cz-t-ov').count() === 1, '겹침: 지우기 되돌리기로 다시 생김');
        await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(100); await p.locator('.cz-tl-edit [data-n="되돌리기"]').click(); await p.waitForTimeout(100);
        ok(await p.locator('.cz-t-ov').count() === 0, '겹침: 처음으로 되돌리면 없음');
      }
      await p.locator('.cz-wb-pool .cz-wb-t').first().hover(); await p.locator('.cz-wb-pool .cz-wb-x').click(); await p.waitForTimeout(100);
    }
    {   // 제목 문구 직접 고치기: 글자 바꾸기 · 줄바꿈 · 신청 화면에 바로 반영 · 쓸 수 없는 표현 막기 · 처음 모양으로/취소 = 원래 문구
      const 제목탭 = p.locator('.cz-page[data-k="제목"]').first(); await 제목탭.click(); await p.waitForTimeout(200);
      const 칸 = p.locator('.cz-ttl-in'); ok(await 칸.count() === 1 && await 칸.inputValue() === '제목', '제목 문구: 입력 칸이 있고 지금 문구가 들어 있음');
      await 칸.fill('얼음이 뜨는 이유'); await p.waitForTimeout(150);
      ok(await p.evaluate(() => window.__문구.slice(-1)[0]) === '얼음이 뜨는 이유', '제목 문구: 고치면 신청 화면 값(문구바꿈)에 바로 반영');
      ok(await p.evaluate(() => [...document.querySelectorAll('.cz-phone > div')].some(d => d.style.fontWeight === '800' && d.textContent === '얼음이 뜨는 이유')), '제목 문구: 미리보기가 바로 바뀜');
      await 칸.fill('얼음이뜨는'); await 칸.evaluate(e => e.setSelectionRange(3, 3)); await p.locator('.cz-ttl-edit .cz-btn').click(); await p.waitForTimeout(150);
      ok(await 칸.inputValue() === '얼음이|뜨는', '제목 문구: 줄바꿈 넣기 = 커서 자리에 |');
      ok(await p.evaluate(() => [...document.querySelectorAll('.cz-phone > div')].some(d => d.style.fontWeight === '800' && d.textContent === '얼음이\n뜨는')), '제목 문구: 미리보기에서 두 줄로 나뉨');
      await p.locator('.cz-ttl-edit .cz-btn').click(); ok(await 칸.inputValue() === '얼음이|뜨는', '제목 문구: 줄바꿈은 한 번만');
      await 칸.fill('금지어'); await p.waitForTimeout(120);
      ok(await p.evaluate(() => { const o = document.querySelector('.cz-head-acts .cz-main'); return !!o && o.disabled; }), '제목 문구: 쓸 수 없는 표현이면 저장 후 나가기가 막힘');
      await 칸.fill('얼음이 뜨는 이유'); await p.waitForTimeout(100);
      await p.locator('.cz-head-acts .cz-btn', { hasText: '처음 모양으로' }).click(); await p.waitForTimeout(200);
      ok(await 칸.inputValue() === '제목' && await p.evaluate(() => window.__문구.slice(-1)[0]) === '제목', '제목 문구: 처음 모양으로 = 열 때의 문구로');
    }
    {   // 제목은 모든 세로 구성에서 같게: 그려지고, 끌어 옮기고, 글자색·크기·위아래·좌우가 있다(띠 높이·띠 색만 띠 구성에서)
      for (const g of ['전체화면형', '제목고정형', '자막바형', '가운데영상형']) {
        const q = await c.newPage(); q.on('pageerror', e => 오류.push(g + ': ' + String(e).slice(0, 120))); await q.goto(base + '/__h?g=' + encodeURIComponent(g)); await q.waitForSelector('.cz-tl-edit', { timeout: 8000 }); await q.waitForTimeout(500);
        const 띠 = g === '제목고정형' || g === '가운데영상형';
        const 상태 = await q.evaluate(() => { const ttx = [...document.querySelectorAll('.cz-phone > div')].find(d => d.style.fontWeight === '800' || d.style.fontWeight === '800'); const r = ttx && ttx.getBoundingClientRect(); return { 보임: !!ttx && getComputedStyle(ttx).display !== 'none' && r.width > 5, 글: ttx ? ttx.textContent : '' }; });
        ok(상태.보임 && /제목/.test(상태.글), g + ': 미리보기에 제목이 나옴 ' + JSON.stringify(상태));
        await q.locator('.cz-insp-tab, .cz-page').filter({ hasText: /^제목$/ }).first().click().catch(() => {}); await q.waitForTimeout(200);
        const 행 = await q.evaluate(() => [...document.querySelectorAll('.cz-row label')].filter(l => l.offsetParent !== null).map(l => l.textContent.trim()));
        ok(['글자 크기', '위·아래', '왼쪽·오른쪽'].every(t => 행.includes(t)), g + ': 제목 탭에 글자 크기·위·아래·좌우 ' + JSON.stringify(행));
        ok(행.includes('띠 높이') === 띠, g + ': 띠 높이는 띠 구성에서만 ' + 띠);
        await q.locator('.cz-insp-tab, .cz-page').filter({ hasText: /^색$/ }).first().click().catch(() => {}); await q.waitForTimeout(200);
        const 색 = await q.evaluate(() => [...document.querySelectorAll('.cz-colpg *')].filter(e => e.children.length === 0 && e.offsetParent !== null).map(e => e.textContent.trim()).filter(Boolean));
        ok(색.some(t => t === '제목 글자색'), g + ': 색 탭에 제목 글자색 ' + JSON.stringify(색.slice(0, 6)));
        ok(색.some(t => t === '제목 띠 색') === 띠, g + ': 제목 띠 색은 띠 구성에서만');
        const 앞 = await q.evaluate(() => { const t = [...document.querySelectorAll('.cz-phone > div')].find(d => d.style.fontWeight === '800'); return t.getBoundingClientRect().top; });
        const 상자 = await q.evaluate(() => { const t = [...document.querySelectorAll('.cz-phone > div')].find(d => d.style.fontWeight === '800'); const r = t.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
        await q.mouse.move(상자[0], 상자[1]); await q.mouse.down(); await q.mouse.move(상자[0], 상자[1] + 60, { steps: 6 }); await q.mouse.up(); await q.waitForTimeout(250);
        const 뒤 = await q.evaluate(() => { const t = [...document.querySelectorAll('.cz-phone > div')].find(d => d.style.fontWeight === '800'); return t.getBoundingClientRect().top; });
        ok(뒤 - 앞 > 8, g + ': 제목을 끌어 아래로 옮기면 따라 움직임 (' + Math.round(앞) + '→' + Math.round(뒤) + ')');
        await q.close();
      }
    }
    {   // [2026-12-15] 제목 방식 칸: 고정 / 장면마다 바뀜 — 제목이 계속 보일 때만 고를 수 있고, 닫을 때 값이 돌아옴
      const q = await c.newPage(); q.on('pageerror', e => 오류.push('제목방식: ' + String(e).slice(0, 120))); await q.goto(base + '/__h?t=1&g=' + encodeURIComponent('제목고정형')); await q.waitForSelector('.cz-tl-edit', { timeout: 8000 }); await q.locator('.cz-pages button', { hasText: '제목' }).first().click(); await q.waitForTimeout(400);
      const 칩 = txt => q.locator('.cz-chip', { hasText: txt });
      ok(await 칩('장면마다 바뀜').count() === 1, '제목 방식 칸: "고정 / 장면마다 바뀜" 칩이 있음');
      ok(await 칩('장면마다 바뀜').isEnabled(), '제목이 계속 보일 때 고를 수 있음');
      await 칩('장면마다 바뀜').click(); await q.waitForTimeout(150);
      ok((await 칩('장면마다 바뀜').getAttribute('aria-pressed')) === 'true', '장면마다 바뀜을 누르면 눌린 표시');
      await 칩('숨기기').click(); await q.waitForTimeout(150);
      ok(await 칩('장면마다 바뀜').isDisabled(), '제목을 숨기면 제목 방식은 막힘');
      await 칩('계속 보이기').click(); await q.waitForTimeout(150);
      ok(await 칩('장면마다 바뀜').isEnabled() && (await 칩('장면마다 바뀜').getAttribute('aria-pressed')) === 'true', '다시 계속 보이기로 돌리면 고른 값이 남아 있음');
      await q.locator('.cz-btn.cz-main', { hasText: '저장 후 나가기' }).first().click(); await q.waitForTimeout(250);
      ok(await q.evaluate(() => window.__끝 && window.__끝.제목방식) === '장면마다', '적용하면 제목방식 = 장면마다 로 돌아옴');
      await q.close();
      const q2 = await c.newPage(); await q2.goto(base + '/__h?t=1&g=' + encodeURIComponent('제목고정형')); await q2.waitForSelector('.cz-tl-edit', { timeout: 8000 }); await q2.locator('.cz-pages button', { hasText: '제목' }).first().click(); await q2.waitForTimeout(300);
      await q2.locator('.cz-chip', { hasText: '장면마다 바뀜' }).click(); await q2.locator('.cz-chip', { hasText: '숨기기' }).click(); await q2.locator('.cz-btn.cz-main', { hasText: '저장 후 나가기' }).first().click(); await q2.waitForTimeout(250);
      ok(await q2.evaluate(() => window.__끝 && window.__끝.제목방식) === '고정', '제목을 숨긴 채 적용하면 제목방식 = 고정');
      await q2.close();
      const q3 = await c.newPage(); await q3.goto(base + '/__h?g=' + encodeURIComponent('제목고정형')); await q3.waitForSelector('.cz-tl-edit', { timeout: 8000 }); await q3.locator('.cz-pages button', { hasText: '제목' }).first().click();
      ok(await q3.locator('.cz-chip', { hasText: '장면마다 바뀜' }).count() === 0, '기능이 닫혀 있으면(제목방식쓰기 없음) 제목 방식 칸이 안 보임'); await q3.close();
    }
    // [12-25] 야담·분위기 가로: 유튜브 영역 안내·겹침 경고 없음(일반 롱폼·쇼츠는 그대로)
    for (const [이름, 옵션, 안내] of [['야담', { 종류: '야담', 화면: '가로' }, false], ['분위기', { 종류: '수면', 화면: '가로' }, false], ['일반 롱폼', { 종류: '야담', 이름표: '롱폼', 화면: '가로' }, true]]) {
      const y = await c.newPage(); y.on('pageerror', e => 오류.push(String(e).slice(0, 160))); await y.goto(base + '/__h'); await y.waitForSelector('.cz-tl-edit', { timeout: 8000 });
      await y.evaluate(o => { document.querySelectorAll('.cz-ov').forEach(e => e.remove()); RWCompose.open(Object.assign({ 타임라인: { 길이초: 60, 사진: [], 사진수: 0, 소리: '' }, 화면목록: [{ 값: '전체화면형' }], 화면구성: '전체화면형', 샘플: '샘플 문장', 값: {}, onDone() {} }, o)); }, 옵션); await y.waitForTimeout(500);
      const r = await y.evaluate(() => ({ 선: document.querySelectorAll('.cz-g').length, 칸: [...document.querySelectorAll('.cz-ov label')].some(e => e.offsetParent && /유튜브 영역/.test(e.textContent)), 경고: /유튜브가 쓰는 자리/.test((document.querySelector('.cz-warn') || {}).textContent || ''), 말: (document.querySelector('.cz-vnote') || {}).textContent }));
      ok(안내 ? (r.선 > 0 && r.칸 && /제목은/.test(r.말)) : (r.선 === 0 && !r.칸 && !r.경고 && !/제목/.test(r.말)), 이름 + ' 가로: 유튜브 영역 안내 ' + (안내 ? '있음' : '없음') + ' ' + JSON.stringify(r)); await y.close();
    }
    // [12-25] 가로 화면: 재생 단추가 결과 화면 아래 가운데 · 가져올 수 없는 창(야담 사진 미연결·일반 롱폼)은 「내 미디어」「웹 주소」를 숨김
    {
      const y = await c.newPage(); y.on('pageerror', e => 오류.push(String(e).slice(0, 160))); await y.setViewportSize({ width: 1366, height: 860 }); await y.goto(base + '/__h'); await y.waitForSelector('.cz-tl-edit', { timeout: 8000 });
      await y.evaluate(() => { document.querySelectorAll('.cz-ov').forEach(e => e.remove()); RWCompose.open({ 종류: '야담', 이름표: '롱폼', 타임라인: { 길이초: 60, 사진: [], 사진수: 0, 소리: '' }, 화면: '가로', 화면목록: [{ 값: '전체화면형' }], 화면구성: '전체화면형', 샘플: '샘플 문장', 값: {}, onDone() {} }); }); await y.waitForTimeout(700);
      const 어긋남 = await y.evaluate(() => { const m = e => { const r = e.getBoundingClientRect(); return r.x + r.width / 2; }; const 칸 = document.querySelector('.cz-pane-r'), tp = [...칸.querySelectorAll('.cz-tp')].find(e => e.offsetParent), ph = 칸.querySelector('.cz-phone'); return tp && ph ? Math.round(m(tp.parentElement) - m(ph)) + ',' + Math.round(m(tp) - m(ph)) : '없음'; });
      ok(어긋남 !== '없음' && Math.abs(Number(어긋남.split(',')[1])) <= 60, '가로 화면: 재생 단추·시간이 결과 화면 가운데 (어긋남 px ' + 어긋남 + ')');
      await y.click('.cz-fm-b'); const 메뉴 = await y.evaluate(() => [...document.querySelectorAll('.cz-fm .cz-fm-i')].map(b => b.textContent.trim()).join() + '|' + document.querySelectorAll('.cz-fm-hr').length);
      ok(메뉴 === '처음 모양으로,저장 후 나가기|0', '일반 롱폼 파일 메뉴: 가져오기 항목 숨김 ' + 메뉴); await y.close();
    }
    ok(오류.length === 0, '꾸미기 창: 시험 중 오류 없음 ' + 오류.join(' | '));
    await c.close();
  } finally { await b.close(); srv.close(); fs.rmSync(임시, { recursive: true, force: true }); }
  console.log(bad ? '\n== 실패 ' + bad + '개' : '\n== 모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
