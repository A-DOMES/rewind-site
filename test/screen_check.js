// 화면 확인 시험(Playwright): 실제 브라우저로 화면을 띄워 오류·핵심 칸·가로 넘침을 확인한다. 출력은 ✓/✗ 한 줄씩(토큰 절약).
// 실행: npm i --no-save playwright && npx playwright install chromium && node test/screen_check.js
// 로컬에 크롬이 있으면 PW_CHROME=/usr/bin/google-chrome 로 지정.
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(path.join(process.env.PW_MODULE || '/home/claude/.npm-global/lib/node_modules/playwright'))); }
const R = path.join(__dirname, '..'), 형식 = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
let bad = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) bad++; };
const srv = http.createServer((q, r) => { const f = path.join(R, decodeURIComponent(q.url.split('?')[0].replace(/^\/+/, '') || 'index.html')); if (!f.startsWith(R) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': (형식[path.extname(f)] || 'application/octet-stream') + '; charset=utf-8' }); fs.createReadStream(f).pipe(r); });
const 쇼츠 = '%EC%87%BC%EC%B8%A0', 롱폼 = '%EB%A1%B1%ED%8F%BC', 기본 = 'script.html?type=long&src=mine&mode=pre&lite=1&';
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: process.env.PW_CHROME || undefined, args: ['--no-sandbox'] });
  const 열기 = async (주소, w, h) => { const c = await b.newContext({ viewport: { width: w, height: h } }), p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120))); await p.route('**/*', r => /localhost/.test(r.request().url()) ? r.continue() : r.abort()); await p.goto(base + 주소, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500); return { c, p, 오류 }; };
  const 넘침 = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  try {
    // [2026-12-30] 홈 분위기·야담 카드의 그림 칸은 16:9(영상이 잘리지 않게)
    { const r = await 열기('index.html', 1280, 900), b0 = await r.p.locator('.way .poster.wide').evaluateAll(n => n.map(x => { const q = x.getBoundingClientRect(); return q.width / q.height; }));
      ok(b0.length === 2 && b0.every(v => Math.abs(v - 16 / 9) < 0.03), '홈 긴 영상 카드 16:9 ' + b0.map(v => v.toFixed(2))); await r.c.close(); }
    // 1) 대본 작업실 쇼츠 일반: 이름·설명·시작 화면 칸, 후크 추천 줄은 대본이 없으면 숨김
    let { c, p, 오류 } = await 열기(기본 + 'kind=gen&form=' + 쇼츠, 1280, 900);
    ok(오류.length === 0, '대본 작업실(쇼츠): 스크립트 오류 없음 ' + 오류.join(' | '));
    ok(/영상 제목/.test(await p.innerText('.ttl-lb')) && !(await p.isVisible('#ttlNote')), '대본 작업실(쇼츠): 위쪽 띠에 "영상 제목"(설명 줄 없음)');
    ok(!(await p.isVisible('#topicIn')) && (await p.locator('.paths button:not([hidden])').count()) === 3, '대본 작업실(쇼츠): 붙여넣기 탭은 주제 칸 없이 시작 방법 카드 3개');
    await p.click('.paths button[data-p="other"]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), t = r('#topicBar'), b = r('#brief'); return r('.lp-head').bottom <= r('.paths').top && r('.paths').bottom <= t.top && t.right <= b.left && Math.abs(t.top - b.top) < 20; }), '대본 작업실(쇼츠): 제목 띠 → 시작 방법 → 주제(왼쪽) · 옵션(오른쪽)');
    await p.click('.paths button[data-p="paste"]'); await p.waitForTimeout(300);
    ok(!(await p.isVisible('#ttlAiRow')), '대본 작업실(쇼츠): 대본이 없으면 AI 후크 추천 줄 숨김');
    await p.fill('#pasteBox', '안녕하세요. 오늘은 아침에 하면 좋은 스트레칭 두 가지를 알려 드릴게요.'); await p.click('#pasteGo'); await p.waitForTimeout(800);
    ok(await p.isVisible('#ttlAiRow') && /영상 제목 추천/.test(await p.innerText('#ttlAi')), '대본 작업실(쇼츠): 대본을 쓰면 "AI가 영상 제목 추천" 버튼 보임'); await c.close();
    // 1-1) [2026-12-20] 영상 편지(분위기 영상) 대본 만들기: 대본 내용·어떤 날·영상 분위기·분위기 직접 입력, 받는/보내는 사람 칸은 없음, 요청문에 반영
    { const r = await 열기(기본 + 'kind=mood', 1280, 900), q = r.p;
      await q.click('.paths button[data-p="other"]'); await q.waitForTimeout(300);
      ok(r.오류.length === 0 && await q.isVisible('#brDesc') && await q.isVisible('#brMoodDir') && (await q.locator('#brTo,#brFrom,#brMsg').count()) === 0 && /어떤 날인가요/.test(await q.innerText('#brief')), '영상 편지: 대본 내용·어떤 날·영상 분위기·분위기 직접 입력 칸만 있고 받는/보내는 사람 칸은 없음 ' + r.오류.join(' | '));
      await q.fill('#brDesc', '엄마의 환갑 축하 영상'); await q.fill('#brMoodDir', '포근하고 경쾌하게'); await q.click('#brief [data-ch="mood:밝고 경쾌한"]');
      await q.evaluate(() => { window.__복사 = ''; Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__복사 = t; return Promise.resolve(); } }, configurable: true }); }); await q.click('#copyAsk'); await q.waitForTimeout(200);
      ok(await q.evaluate(() => { const t = window.__복사; return /대본 내용: 엄마의 환갑 축하 영상/.test(t) && /영상 분위기: 밝고 경쾌한 · 포근하고 경쾌하게/.test(t) && !/받는 사람|보내는 사람/.test(t); }), '영상 편지: 요청문에 대본 내용·분위기·직접 입력이 들어가고 받는/보내는 사람은 없음'); await r.c.close(); }
    // 1-2) [2026-11-30] 내 대본도 2단계 길이(30초)와 견줘 알려 준다: 짧으면 "짧아요 · 약 N자 늘리면 맞아요"(막지 않음)
    ({ c, p, 오류 } = await 열기(기본 + 'kind=gen&sec=30&form=' + 쇼츠, 1280, 900));
    await p.fill('#pasteBox', '안녕하세요. 오늘은 아침에 하면 좋은 스트레칭 두 가지를 알려 드릴게요. 먼저 목을 천천히 돌려 줍니다.'); await p.click('#pasteGo'); await p.waitForTimeout(800);
    ok(/목표보다 .*짧아요 · 약 \d+자 늘리면 맞아요/.test(await p.textContent('#verdict')) && !(await p.isDisabled('#approve')), '대본 작업실(쇼츠 30초 목표): 내 대본이 짧으면 부족한 글자 수를 알려 주고 막지는 않음');
    { const 팁 = await p.locator('.lp-foot').boundingBox(), 합 = await p.locator('.lp-sum').boundingBox();   // [2026-12-29] 넓은 화면: '영상 예상 길이' 카드가 아래 줄에서 확정 버튼 왼쪽
      ok(await p.isVisible('#shortTip') && /영상 예상 길이/.test(await p.innerText('#lenLbl')) && 팁 && 합 && 합.x + 합.width <= 팁.x && Math.abs((합.y + 합.height / 2) - (팁.y + 팁.height / 2)) < 40, '대본 작업실(쇼츠): "영상 예상 길이" 카드가 확정 버튼 왼쪽(아래 줄)'); }
    await c.close(); ({ c, p, 오류 } = await 열기(기본 + 'kind=gen&sec=30&form=' + 쇼츠, 1280, 900));
    await p.fill('#pasteBox', '안녕하세요. '.repeat(40)); await p.click('#pasteGo'); await p.waitForTimeout(800);
    ok(/목표보다 .*길어요 · 약 \d+자 줄이면 맞아요/.test(await p.textContent('#verdict')), '대본 작업실(쇼츠 30초 목표): 내 대본이 길면 줄일 글자 수를 알려 줌'); await c.close();
    ({ c, p, 오류 } = await 열기(기본 + 'kind=gen&sec=30&form=' + 쇼츠, 1280, 900));
    await p.fill('#pasteBox', '가나다라마바사 '.repeat(23)); await p.click('#pasteGo'); await p.waitForTimeout(800);
    ok(/목표 .*와 같아요/.test(await p.textContent('#verdict')), '대본 작업실(쇼츠 30초 목표): 목표 길이 안이면 "목표와 같아요"');
    ok(!/자/.test(await p.textContent('#len')) && /^\d+초$/.test((await p.textContent('#pinLbl')).trim()) && (await p.textContent('#tgtLbl')).trim()==='목표 30초' && await p.locator('#fill.ok').count()===1 && (await p.locator('#tick').boundingBox()) !== null, '대본 작업실(쇼츠 30초 목표): 머리 줄에 글자 수 없음 · 가로 막대(예상 길이, 안이면 초록) + 붉은 세로 눈금(목표 30초)'); await c.close();   // [2026-12-01]
    ({ c, p, 오류 } = await 열기(기본 + 'kind=gen&form=' + 쇼츠, 1280, 900));
    await p.fill('#pasteBox', '안녕하세요. 오늘은 아침에 하면 좋은 스트레칭 두 가지를 알려 드릴게요.'); await p.click('#pasteGo'); await p.waitForTimeout(800);
    ok(!(await p.isVisible('#gauge')) && !/목표/.test(await p.textContent('#verdict')), '대본 작업실(쇼츠, 2단계 길이 없음): 비교 표시 없음(예전과 같음)'); await c.close();
    // 1-3) [2026-11-30] 말 속도가 1이 아니면 길이 줄에 "(×1이면 약 N초)"를 붙이고, 1이면 아무것도 붙이지 않는다(속도는 부모 화면이 주므로 같은 주소의 바깥 페이지에서 iframe 으로 연다)
    for (const [속도, 보임] of [[1, false], [1.2, true]]) {
      ({ c, p, 오류 } = await 열기('terms.html', 1280, 900));
      await p.evaluate(([v, u]) => { window.__rwNarSpeed = () => v; const f = document.createElement('iframe'); f.id = 'sp'; f.style.cssText = 'width:1200px;height:800px'; f.src = u; document.body.prepend(f); }, [속도, base + 기본 + 'kind=gen&form=' + 쇼츠]);
      const fr = await (await p.waitForSelector('#sp')).contentFrame(); await fr.waitForSelector('#pasteBox');
      await fr.fill('#pasteBox', '안녕하세요. 오늘은 아침에 하면 좋은 스트레칭 두 가지를 알려 드릴게요. 먼저 목을 천천히 돌려 줍니다.'); await fr.click('#pasteGo'); await p.waitForTimeout(800);
      const t = await fr.textContent('#len');
      ok(보임 ? /말 속도 ×1\.2 \(×1이면 약 \d+초\)/.test(t) : !/말 속도/.test(t), '대본 작업실(속도 ×' + 속도 + '): 길이 줄 ' + (보임 ? '"(×1이면 약 N초)" 보임' : '속도 안내 없음')); await c.close();
    }
    // [2026-12-29] 대본 작업실 시안 1단계: AI 칸은 넓은 화면에서 두 줄, 요청문 버튼은 진한 코랄+흰 글씨
    ({ c, p, 오류 } = await 열기(기본 + 'kind=mood', 1280, 900));
    await p.click('.paths button[data-p="other"]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const g = getComputedStyle(document.getElementById('brief')), b = getComputedStyle(document.getElementById('copyAsk')); return g.display === 'flex' && document.getElementById('brief').getBoundingClientRect().left > document.getElementById('descTop').getBoundingClientRect().left && b.backgroundColor === 'rgb(207, 63, 29)' && b.color === 'rgb(255, 255, 255)'; }), '대본 작업실: AI 칸 두 열(내용·옵션) · 코랄 버튼 흰 글씨'); await c.close();
    // [2026-12-29] 시안 2단계: 넓은 화면은 제목·도구가 위, 확정이 아래. 좁아지면 원래 배치칸
    ({ c, p, 오류 } = await 열기(기본 + 'kind=gen&form=' + 쇼츠, 1280, 900));
    const 배치칸 = () => p.evaluate(() => [!!document.querySelector('#v2top #ttl'), !!document.querySelector('#v2top #tUndo'), !!document.querySelector('#v2bot #approve'), !!document.querySelector('.lp-in #approve'), !!document.querySelector('.lp-in #ttl')].map(Number).join(''));
    const 넓음 = await 배치칸(); await p.setViewportSize({ width: 800, height: 900 }); await p.waitForTimeout(300);
    ok(넓음 === '11100' && await 배치칸() === '00011' && !오류.length, '대본 작업실: 넓으면 제목·도구 위/확정 아래, 좁으면 원래 자리'); await c.close();
    // [2026-12-29] 시안 대조: 챕터 위·찾기 아래, 말투 버튼은 작게(설명 숨김), 붙여넣기 카드 한 겹, 순서 안내 3칸
    ({ c, p, 오류 } = await 열기(기본 + 'kind=yadam', 1280, 900));
    ok(await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), v = s => !!document.querySelector(s).offsetParent; return r('.lp-in>.lp-scroll').bottom <= r('.lp-in>.tool-card').top && !v('#pasteH') && !v('#dzP') && v('#pasteGo'); }) && !오류.length, '대본 작업실: 챕터 카드 위·찾기 아래, 붙여넣기 카드 한 겹');
    ok(await p.evaluate(async () => { const d = document.getElementById('dz'), w = d.querySelector('.paste-wrap'), c = () => getComputedStyle(w).borderTopColor, 전 = c(); d.classList.add('over'); await new Promise(r => setTimeout(r, 300)); const 중 = c(); d.classList.remove('over'); return 전 !== 중 && 중 === 'rgb(201, 162, 74)'; }), '대본 작업실: 파일을 끌어 올리면 붙여넣기 카드가 금색으로');
    await p.click('.paths button[data-p="other"]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const s = [...document.querySelectorAll('#askSteps .stp-c')].map(e => Math.round(e.getBoundingClientRect().top)), b = document.querySelector('#brief [data-ch^="mood:"]'); return s.length === 3 && new Set(s).size === 1 && b.offsetHeight < 60 && !b.querySelector('small').offsetParent && !!b.querySelector('.ci svg'); }), '대본 작업실(다른 AI): 분위기 버튼 작게(아이콘+이름), 순서 안내 3칸');
    await c.close();
    // 2) 롱폼: 이름 "대본 제목", 설명 없음
    ({ c, p, 오류 } = await 열기(기본 + 'kind=gen&form=' + 롱폼, 1280, 900));
    ok(오류.length === 0 && /대본 제목/.test(await p.innerText('.ttl-lb')) && !(await p.isVisible('#ttlNote')), '대본 작업실(롱폼): "대본 제목", 설명 없음 ' + 오류.join(' | ')); await c.close();
    // [2026-12-29] 일반 영상 5단계: 대본 내용이 비면 'AI 대본 자동 쓰기' 잠금, 적고 누르면 포인트 확인 창(아니오 = 닫기)
    { const r = await 열기('new.html', 1280, 900), q = r.p;
      await q.evaluate(() => { window.RWConsent.has = () => true; window.handleGoogleSignIn({ credential: 'x.' + btoa(JSON.stringify({ exp: 4e9, email: 't@t.t', name: 't' })) + '.y' }); document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen('쇼츠'); }); await q.waitForTimeout(900);
      await q.evaluate(() => window.__pwGo(3, true)); await q.waitForTimeout(900);
      const 단추 = q.locator('#df-gen-script-card [data-m="skip"]'), 잠김 = await 단추.isDisabled();
      /* 한글 조합이 끝나지 않은 채 버튼을 눌러도 첫 클릭에 창이 뜨고 화면이 튀지 않아야 한다 */
      await q.click('#df-topic'); const ime = await q.context().newCDPSession(q); for (const t of ['ㅇ', '아', '아ㅊ']) await ime.send('Input.imeSetComposition', { text: t, selectionStart: t.length, selectionEnd: t.length });
      await q.waitForTimeout(400); await 단추.scrollIntoViewIfNeeded(); await q.waitForTimeout(500);
      const 위치 = () => q.evaluate(() => Math.round(document.getElementById('direct-form-wrap').scrollTop)), 전 = await 위치(); await 단추.click(); await q.waitForTimeout(400);
      ok(await q.isVisible('#ai-ask') && Math.abs(await 위치() - 전) < 5, '일반 영상 5단계: 한글 입력 직후 한 번 눌러 창이 뜨고 화면이 그대로');
      const 창 = await q.innerText('#ai-ask'); await q.click('#ai-ask .ai-no');
      ok(잠김 && /진행하시겠습니까/.test(창) && /\dP/.test(창) && !(await q.isVisible('#ai-ask')), '일반 영상 5단계: AI 대본 자동 쓰기 = 빈 칸 잠금 · 포인트 확인 창 · 아니오로 닫기'); 
      let 요청 = ''; await q.route('**/webhook/script-write', x => { 요청 = x.request().postData() || ''; x.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":false}' }); });
      await q.evaluate(() => { document.getElementById('df-style').value = '분위기: 포근하고 따뜻한\n시골 아침'; window.__rwAutoAI = true; window.__rwOpenStudio('long', 'mine', null, 'gen', '쇼츠', undefined, 'ai'); }); await q.waitForTimeout(3000);
      ok(요청.includes('- 영상 분위기: 포근하고 따뜻한, 시골 아침'), '일반 영상 AI 대본 요청에 고른 영상 분위기가 들어감 ' + 요청.length);
      await r.c.close(); }
    // 3) 휴대폰 폭 가로 넘침 없음
    ({ c, p, 오류 } = await 열기(기본 + 'kind=gen&form=' + 쇼츠, 390, 844)); ok(await 넘침(p), '대본 작업실(휴대폰 폭): 가로 넘침 없음'); await c.close();
    // 4) 신청 화면: 오류 없음 + 휴대폰 폭 넘침 없음
    // [2026-12-01] 시작 화면: 붙여넣으면 바로 넘어가지 않고 길이를 먼저 보여 줌 · '이 글로 시작'이 최종 선택 · ‹ 시작 방법으로 돌아오기
    ({ c, p, 오류 } = await 열기(기본 + 'kind=gen&sec=30&form=' + 쇼츠, 1280, 900));
    await p.fill('#pasteBox', '가나다라마바사 '.repeat(23)); await p.waitForTimeout(500);
    ok(await p.locator('#studio.blank').count() === 1 && await p.isVisible('#gauge') && /약 \d+초/.test(await p.textContent('#len')) && await p.isDisabled('#approve'), '대본 작업실(시작 화면): 입력하면 편집 화면으로 넘어가지 않고 영상 예상 길이가 바로 보임');
    await p.click('#pasteGo'); await p.waitForTimeout(600);
    ok(await p.locator('#studio.blank').count() === 0 && await p.isVisible('#bStart'), '대본 작업실: "이 글로 시작"을 누르면 편집 화면 + "‹ 시작 방법" 보임');
    await p.click('#bStart'); await p.waitForTimeout(500);
    ok(await p.locator('#studio.blank').count() === 1 && await p.isVisible("#heldBack"), '대본 작업실: "‹ 시작 방법" → 시작 화면, 쓰던 대본 보관');
    await p.click('#heldBack'); await p.waitForTimeout(500);
    ok(await p.locator('#studio.blank').count() === 0 && (await p.inputValue('#ttl')).length >= 0 && await p.locator('#sheet textarea').first().inputValue().then(v => v.length > 50), '대본 작업실: "쓰던 대본으로 돌아가기" → 대본 그대로 복원'); await c.close();
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900)); ok(오류.length === 0, '신청 화면: 스크립트 오류 없음 ' + 오류.join(' | ')); await c.close();
    ({ c, p, 오류 } = await 열기('new.html', 390, 844)); ok(await 넘침(p), '신청 화면(휴대폰 폭): 가로 넘침 없음'); await c.close();
    { const r = await 열기('new.html', 1280, 900), q = r.p;   // [2026-12-26] 내 미디어가 야담의 소리 칸을 빌려 쓰고 돌려준다
      await q.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen('쇼츠'); }); await q.waitForTimeout(900);
      const 결과 = await q.evaluate(() => { const 고름 = x => { const e = document.querySelector(x); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); };
        const 종류 = v => 고름(`input[name="df-type"][value="${v}"]`);
        종류('야담'); 고름('input[name="df-ybgm"][value="내음악"]'); 고름('input[name="df-yamb"][value="자동"]'); 종류('내자료'); 종류('야담');
        return [...document.querySelectorAll('input[name="df-ybgm"]:checked, input[name="df-yamb"]:checked')].map(x => x.value).join('/'); });
      ok(r.오류.length === 0 && 결과 === '내음악/자동', '야담: 내 미디어를 들러도 고른 내 음악·환경음 유지 ' + 결과); await r.c.close(); }
    // [2026-12-27] 앨범 신청(설정·기능 공개가 켜진 때): 내 컴퓨터 사진 → 확인 → 올리기 → 접수에 album. 올리기·접수는 가짜
    { const r = await 열기('new.html', 1280, 900), q = r.p; let 서명 = 0, 올림 = 0, 보낸 = null, 접수 = 0, 느림 = 0;
      const 답 = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'PUT,POST,OPTIONS' }, body: JSON.stringify(body) });
      await q.route(/upload-api\.modal\.run\/sign/, async rt => { if (느림) await new Promise(z => setTimeout(z, 느림)); if (rt.request().method() !== 'POST') return 답(rt, {}); 서명++; const n = rt.request().postDataJSON().files.length; 답(rt, { ok: true, files: Array.from({ length: n }, (_, i) => ({ putUrl: 'https://put.test/' + 서명 + '-' + i, readUrl: 'https://x.backblazeb2.com/b/uploads/a1/20261227/abcdefghijk' + i + '.jpg', contentType: 'image/jpeg' })) }); });
      await q.route(/put\.test/, rt => { if (rt.request().method() === 'PUT') 올림++; 답(rt, {}); });
      await q.route(/pikapod\.net\/webhook\/(?!site-config)/, rt => { const b = rt.request().method() === 'POST' ? rt.request().postDataJSON() : null; if (b && b.album) { 보낸 = b; 접수++; } 답(rt, b && b.album ? { ok: false, message: '시험 끝' } : {}); });
      await q.evaluate(() => { window.RWConsent.has = () => true; window.handleGoogleSignIn({ credential: 'x.' + btoa(JSON.stringify({ exp: 4e9, email: 't@t.t', name: 't' })) + '.y' }); window.__rwAlbumCfg = { on: true, base: 30, perMin: 3, maxCount: 200, maxMin: 60 }; window.RWFlags.has = () => true; window.RWFlags.on = () => true;
        document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen('쇼츠'); }); await q.waitForTimeout(900);
      await q.evaluate(() => { const x = document.querySelector('input[name="df-type"][value="내자료"]'); x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); }); await q.waitForTimeout(1200);
      await q.evaluate(() => window.__pwGo(1, true)); await q.waitForTimeout(800);
      const png = await q.evaluate(() => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 20, 30); return c.toDataURL().split(',')[1]; });
      await q.setInputFiles('#al-file', ['a.png', 'b.png'].map(name => ({ name, mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }))); await q.waitForTimeout(900);
      await q.evaluate(() => { const t = document.getElementById('df-mdTitle'); t.value = '제목'; t.dispatchEvent(new Event('input', { bubbles: true })); });
      await q.evaluate(() => window.__pwGo(6, true)); await q.waitForTimeout(900);
      const 확인 = await q.evaluate(() => [...document.querySelectorAll('.pw-row, .pw-cost, .pw-note')].filter(e => e.offsetParent).map(e => e.textContent).join(' | '));
      ok(/예상 길이/.test(확인) && /31P|30P/.test(확인) && !/연결 전|반영되지 않아요/.test(확인), '앨범 확인 화면: 길이·포인트, 옛 안내 없음 ' + 확인.slice(0, 160));
      await q.click('#df-confirm'); await q.waitForTimeout(700);
      ok(await q.locator('#terms-consent').count() === 1, '앨범 신청: 챗봇 없이 바로 동의 화면');
      await q.evaluate(() => { const c = document.getElementById('terms-consent'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); return ''; });
      await q.click('button:has-text("만들어주세요")', { timeout: 5000 }); await q.waitForTimeout(2500);
      const b1 = 보낸 || {};
      await q.click('button:has-text("만들어주세요")', { timeout: 5000 }); await q.waitForTimeout(1500);
      ok(올림 === 2 && r.오류.length === 0, '앨범 신청: 다시 눌러도 다시 올리지 않음 ' + r.오류.join(' | '));
      const 제목 = v => q.evaluate(x => { const t = document.getElementById('df-mdTitle'); t.value = x; t.dispatchEvent(new Event('input', { bubbles: true })); }, v);
      let 전 = 접수; await 제목('바뀜'); await q.click('button:has-text("만들어주세요")', { timeout: 5000 }); await q.waitForTimeout(800);
      ok(접수 === 전 && /바뀌었어요/.test(await q.textContent('#form-status')), '앨범 신청: 확인한 뒤 내용이 바뀌면 접수하지 않음'); await 제목('제목');
      전 = 접수; 느림 = 1500; await q.evaluate(() => { const o = Date.now; Date.now = () => o() + 8e7; });
      await q.click('button:has-text("만들어주세요")', { timeout: 5000 }); await q.waitForTimeout(300); await q.evaluate(() => document.getElementById('new-chat-btn').click()); await q.waitForTimeout(3000);
      ok(접수 === 전 && 올림 === 4 && r.오류.length === 0, '앨범 신청: 올리는 중 새로 만들기를 누르면 접수하지 않음 ' + [접수 - 전, 올림].join('/') + ' ' + r.오류.join(' | ')); await r.c.close(); }
    // [2026-12-28] AI 자동 편집(가짜 답): 평소 주소에는 안 보이고 ?aimock=1 에서만. 안내 창 → 채우기 → 되돌리기
    for (const [주소, w] of [['new.html', 1280], ['new.html?aimock=1', 1280], ['new.html?aimock=1', 390]]) {
      const r = await 열기(주소, w, 844), q = r.p, 시험 = /aimock/.test(주소);
      await q.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen('쇼츠'); }); await q.waitForTimeout(900);
      await q.evaluate(() => { const x = document.querySelector('input[name="df-type"][value="내자료"]'); x.checked = true; x.dispatchEvent(new Event('change', { bubbles: true })); }); await q.waitForTimeout(1200);
      await q.evaluate(() => window.__pwGo(1, true)); await q.waitForTimeout(800);
      const png = await q.evaluate(() => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 20, 30); return c.toDataURL().split(',')[1]; });
      await q.setInputFiles('#al-file', ['a.png', 'b.png', 'c.png', 'd.png', 'e.png'].map(name => ({ name, mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }))); await q.waitForTimeout(900);
      await q.evaluate(() => window.__pwGo(4, true)); await q.waitForTimeout(700);
      if (!시험) { ok(await q.locator('#al-ai').count() === 0, 'AI 편집: 평소 주소에는 안 보임'); await r.c.close(); continue; }
      const 상태 = () => q.evaluate(() => [document.getElementById('df-mdTitle').value, document.getElementById('al-sum').textContent, document.querySelector('#al-posstage').textContent].join('|'));
      const 전 = await 상태();
      const 닫고 = async () => { await q.click('#ae [data-act="close"]'); await q.waitForTimeout(300); if (await q.locator('.rwu-box').count()) await q.click('.rwu-box [data-a="1"]'); };
      await q.click('#al-ai [data-ai="open"]'); ok(!(await q.isDisabled('#ai-go')) && await q.getAttribute('#ai-mood [data-m="일상"]', 'aria-pressed') === 'true' && await q.locator('.ai-two section').count() === 2 && await q.isVisible('.ai-box .ai-x'), `AI 편집(${w}): 안내 창, 일상이 미리 골라짐 · ✕ · 장점·한계`);
      await q.click('.ai-box .ai-x'); ok(await q.locator('.ai-back').count() === 0 && await 상태() === 전, `AI 편집(${w}): ✕ 는 아무것도 바꾸지 않음`);
      await q.click('#al-ai [data-ai="open"]'); await q.click('#ai-mood [data-m="추모"]'); if (process.env.SHOTAI) await q.screenshot({ path: process.env.SHOTAI + w + 'a.png' });
      ok((await q.getAttribute('#ai-memo', 'placeholder')).includes('아버지') && await q.evaluate(() => { const b = document.querySelector('.ai-box'); return b.scrollWidth <= b.clientWidth; }), `AI 편집(${w}): 분위기별 예시 · 가로 넘침 없음`);
      await q.click('#ai-go');
      ok(await q.locator('.ai-blank > div').count() === 5 && await q.textContent('[data-b="go"]') === '비워 두고 시작', `AI 편집(${w}): 시작 전에 글 없는 사진 5장을 물음`);
      if (process.env.SHOTAI) await q.screenshot({ path: process.env.SHOTAI + w + 'c.png' });
      await q.click('[data-b="ai"]'); await q.waitForTimeout(3000);
      ok(await q.locator('.ai-back').count() === 0 && await q.isVisible('#ae') && await q.locator('#ae .th .mk').count() === 3, `AI 편집(${w}): 끝나면 꾸미기가 바로 열림 · 비슷한·확인할 사진 표시`);
      { const y = await q.evaluate(() => { window.RWUI.toast('확인'); const t = document.querySelector('.rwu-toast').getBoundingClientRect().top; window.RWUI.hide(); return t; }); ok(w > 900 || y < 120, `내 미디어 꾸미기(${w}): 휴대폰 알림은 위에 ` + Math.round(y)); }
      await 닫고();
      ok(await q.inputValue('#df-mdTitle') === '우리의 소중한 날' && await q.isVisible('#al-ai [data-ai="compose"]') && await q.isVisible('#al-ai [data-ai="again"]') && !(await q.isVisible('#al-ai [data-ai="open"]')) && !(await q.isVisible('#al-compose-open')), `AI 편집(${w}): 채우기 · 「꾸미기 열기」 줄`);
      if (process.env.SHOTAI) await q.locator('#al-pos').screenshot({ path: process.env.SHOTAI + w + 'b.png' });
      await q.click('#al-ai [data-ai="again"]'); await q.waitForTimeout(600); ok(await q.isVisible('.ai-box.ai-msg') && await q.evaluate(() => document.activeElement.textContent) === '취소', `AI 편집(${w}): 다시 편집은 먼저 묻고 기본은 취소`);
      if (process.env.SHOTAI) await q.screenshot({ path: process.env.SHOTAI + w + 'd.png' });
      await q.click('.ai-msg .ai-row button:has-text("다시 편집하기")'); await q.click('#ai-mood [data-m="여행"]'); await q.click('#ai-go');
      if (await q.locator('[data-b="ai"]').count()) await q.click('[data-b="ai"]');
      await q.waitForTimeout(3000); await 닫고();
      await q.evaluate(() => { const t = document.getElementById('df-mdTitle'); t.value = '직접 고침'; t.dispatchEvent(new Event('input', { bubbles: true })); });
      await q.click('#al-ai [data-ai="undo"]'); ok(await q.isVisible('.rwu-box'), `AI 편집(${w}): 직접 고친 뒤 되돌리면 먼저 물음`); await q.click('.rwu-box [data-a="1"]'); await q.waitForTimeout(500);
      const 되돌림 = await 상태();
      ok(전 === 되돌림, `AI 편집(${w}): 되돌리면 처음과 같음 ` + (전 === 되돌림 ? '' : 전 + ' ≠ ' + 되돌림));
      await q.click('#al-ai [data-ai="open"]'); await q.click('#ai-go'); await q.locator('.ai-blank input').nth(1).fill('내가 쓴 설명'); ok(await q.textContent('[data-b="go"]') === '적은 대로 시작', `AI 편집(${w}): 적으면 단추 이름이 바뀜`);
      await q.click('[data-b="go"]'); await q.waitForTimeout(3000); await 닫고();
      const 글들 = await q.evaluate(() => [...document.querySelectorAll('#al-slist input[data-k]')].map(i => i.value).filter(Boolean));
      ok(글들.length === 1 && 글들[0] === '내가 쓴 설명', `AI 편집(${w}): 「적은 대로」 = 내가 쓴 글만, AI 는 빈 곳을 안 씀 ` + 글들.join(','));
      ok(r.오류.length === 0, `AI 편집(${w}): 화면 오류 없음 ` + r.오류.join(' | ')); await r.c.close();
    }
    // [2026-12-26] 「내 미디어」 앨범 화면 (1단계 영상 모양, 2단계 파노라마 미리보기)
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen('쇼츠'); }); await p.waitForTimeout(900);
    await p.evaluate(() => { const r = document.querySelector('input[name="df-type"][value="내자료"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(1200);
    await p.click('.df-mdform label:has(input[value="롱폼"])');
    ok(await p.isVisible('.df-mdform') && await p.isChecked('input[name="df-mdForm"][value="롱폼"]') && await p.locator('.pd-refsec:not(.df-hide) .rf-box').count() === 1, '내 미디어 1단계: 야담과 같은 모양 카드 + 참고 영상 칸');
    await p.evaluate(() => window.__pwGo(1, true)); await p.waitForTimeout(1200);
    ok(await p.isDisabled('.pw-next') && await p.isVisible('#al-photo') && await p.isVisible('#df-md-drive-field') && !(await p.isVisible('#al-root')) && !(await p.isVisible('.df-price')) && !(await p.locator('#df-md-drive-field details').getAttribute('open')), '내 미디어 2단계: 길이·내 사진·드라이브 카드 · 공유 방법은 접힘 · 고르기 전에는 「다음」 잠김');
    await p.setInputFiles('#al-file', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await p.waitForTimeout(700);
    ok(오류.length === 0 && await p.locator('#al-localgrid .al-tile.on').count() === 1 && await p.locator('.al-th').count() === 1, '내 미디어 2단계: 올린 사진이 자료 칸·사진 줄에 ' + 오류.join(' | '));
    ok(await p.locator('#al-localgrid .al-tile em').count() === 0, '내 미디어 2단계: 글쓰기 연필 없음'); await p.locator('#al-slist .al-sth').first().evaluate(e => e.click()); ok(await p.isVisible('.al-pop .al-t') && await p.isVisible('.al-pop .al-ex svg'), '내 미디어 5단계: 크게 보기 창에 소제목·설명 칸과 예시');
    ok((await p.textContent('.al-pop .al-head')).includes('장면 꾸미기') && await p.isVisible('.al-head svg'), '내 미디어 5단계: 크게 보기 창 위에 아이콘과 「장면 꾸미기」');
    if (process.env.SHOT) await p.locator('.al-box').screenshot({ path: process.env.SHOT });
    await p.fill('.al-pop .al-c', '바닷가'); await p.fill('.al-pop .al-t', '어린 시절'); await p.click('.al-pop [data-go="0"]'); await p.waitForTimeout(300);
    ok(await p.locator('#al-slist input[data-k="cap"]').first().inputValue() === '바닷가' && await p.locator('#al-slist input[data-k="title"]').first().inputValue() === '어린 시절', '내 미디어 5단계: 창에서 쓴 글이 사진 옆 두 칸에');
    { await p.setInputFiles('#al-file', { name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await p.waitForTimeout(700);
      const 순 = () => p.locator('#al-localgrid .al-tile').evaluateAll(a => a.map(e => e.title).join()); await p.dragAndDrop('#al-localgrid .al-tile[title="b.png"]', '#al-localgrid .al-tile[title="a.png"]'); const 끌기 = await 순();
      await p.locator('#al-slist .al-sth').first().evaluate(e => e.click()); await p.click('.al-pop [data-mv="1"]'); await p.click('.al-pop [data-go="0"]'); await p.waitForTimeout(200);
      ok(끌기 === 'b.png,a.png' && await 순() === 'a.png,b.png' && (await p.locator('#al-localgrid .al-tile b').allTextContents()).join() === '1,2' && await p.isVisible('#al-localbar [data-bydate]'), '내 미디어 2단계: 번호·끌어서·앞뒤 단추로 순서 바꾸기 ' + 끌기);
      await p.click('#al-localgrid .al-tile[title="b.png"] i'); await p.waitForTimeout(300); }
    ok(!(await p.isVisible('#al-preview')) && !(await p.isVisible('#al-root')), '내 미디어 2단계: 미리보기·길이는 3단계에');
    ok(!(await p.isDisabled('.pw-next')), '내 미디어 2단계: 하나 고르면 「다음: 구성」 열림');
    await p.click('#al-localgrid .al-tile'); await p.waitForTimeout(300);
    ok(await p.isDisabled('.pw-next') && await p.locator('.al-th').count() === 0, '내 미디어 2단계: 빼면 미리보기에서 빠지고 다시 잠김');
    await p.click('#al-localgrid .al-tile'); await p.waitForTimeout(300);
    await p.click('.pw-next'); await p.waitForTimeout(500);
    ok((await p.textContent('.al-cap')) === '바닷가', '내 미디어 3단계: 멘트가 사진 위에');
    ok(await p.locator('#al-title').count() === 0 && await p.locator('.al-cell .al-title').count() === 1 && await p.evaluate(() => getComputedStyle(document.querySelector('.al-cell .al-title')).top === '0px' && getComputedStyle(document.querySelector('.al-cell .al-cap')).bottom === '0px') && (await p.textContent('#al-len')) === '3초', '내 미디어 3단계: 2단계에서 쓴 소제목 상단·멘트 하단(사진 안), 3단계엔 입력칸 없음');
    ok(!(await p.isVisible('.gn-layout')) && await p.isVisible('.df-mypv #al-stage .al-cell') && (await p.textContent('#al-len')) === '3초' && (await p.textContent('.df-mypv h3')) === '화면 구성', '내 미디어 3단계 롱폼: 구성 카드 대신 파노라마 미리보기·예상 길이');
    ok(await p.locator('#al-sec button').count() === 7 && (await p.textContent('#al-sec .on')) === '3초' && await p.isVisible('#al-sechint'), '내 미디어 3단계: 사진 시간 1~7초 · 기본 3초 · 멘트 안내');
    { const r = await p.evaluate(() => { const s = document.getElementById('al-seek'), t = document.getElementById('df-mdTitle'), 길 = () => document.getElementById('al-len').textContent, 넣기 = v => { t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); return 길(); };
        s.value = '2'; s.dispatchEvent(new Event('input')); return [s.value, 넣기('제목'), 넣기('')].join(); });
      ok(r === '2,6초,3초', '내 미디어 3단계: 재생 막대로 이동 · 예상 길이에 시작 화면 3초 ' + r); }
    await p.click('#al-sec button[data-n="6"]'); await p.waitForTimeout(200);
    ok((await p.textContent('#al-len')) === '6초' && !(await p.isVisible('#al-sechint')), '내 미디어 3단계: 6초를 고르면 길이가 늘고 안내 사라짐');
    await p.click('#al-sec button[data-n="3"]');
    await p.click('.pw-next'); await p.waitForTimeout(500);
    ok((await p.locator('#df-yvoice').count()) === 1 && await p.isVisible('#df-ybgm') && await p.isVisible('#df-yamb') && !(await p.isVisible('#df-yd-len-field')), '내 미디어 4단계: 야담의 소리 칸');
    ok(await p.isVisible('#df-mread-field') && !(await p.isDisabled('input[name="df-ybgm"][value="내음악"]')) && await p.isDisabled('input[name="df-yamb"][value="자동"]') && !/준비 중이에요|야담|이야기꾼/.test(await p.innerText('#df-fields')), '내 미디어 4단계: 멘트 선택 · 내 음악 열림 · 환경음 잠김 · 윗줄 안내·야담 문구 없음');
    await p.click('label:has(input[name="df-ybgm"][value="내음악"])'); await p.waitForTimeout(200);
    ok(await p.isVisible('#df-yd-music-up'), '내 미디어 4단계: 내 음악 올리기 칸');
    await p.click('label:has(input[name="df-ybgm"][value="자동"])');
    await p.click('label:has(input[name="df-mread"][value="글자만"])'); await p.waitForTimeout(200);
    ok(!(await p.isVisible('.df-vpbox:visible >> nth=0').catch(() => false)), '내 미디어 4단계: 글자만이면 목소리 접힘');
    await p.click('label:has(input[name="df-mread"][value=""])');
    await p.click('.pw-next'); await p.waitForTimeout(500);
    ok(await p.isVisible('#df-mdTitle') && await p.isVisible('#df-mdEnding') && await p.isVisible('#df-mediaNote'), '내 미디어 5단계: 시작 제목·끝 인사말·이야기 칸');
    { const c = '#al-slist input[data-k="cap"]'; const 전 = await p.inputValue(c), 소 = await p.inputValue('#al-slist input[data-k="title"]'); await p.fill(c, '고친 멘트'); await p.locator(c).blur(); await p.click('#al-slist .al-sth'); const 창 = await p.inputValue('.al-pop .al-c'); await p.fill('.al-pop .al-c', 전); await p.click('.al-pop [data-go="0"]'); ok(전 === '바닷가' && 소 === '어린 시절' && 창 === '고친 멘트' && await p.inputValue(c) === 전, '내 미디어 5단계: 화면 멘트 목록이 연필 창과 같은 값'); }
    await p.fill('#df-mdTitle', '가을 운동회');
    ok(/시작 제목·끝 인사말/.test(await p.evaluate(() => window.RWAlbum.cannotSubmit.toString())), '내 미디어 5단계: 제목을 넣으면 연결 전 안내');
    ok(/준비 중/.test(await p.evaluate(() => window.RWAlbum.cannotSubmit.toString())), '내 미디어: 렌더 연결 전에는 신청 막음');
    { await p.evaluate(() => window.__pwGo(4, true)); await p.waitForTimeout(500);
      ok(await p.isVisible('#al-compose-open') && await p.isVisible('#al-posstage img') && (await p.textContent('#al-sum')).includes('여행'), '내 미디어 6단계: 꾸미기 카드 + 미리보기 한 장');
      { const 폰 = await p.evaluate(() => { const b = q => document.querySelector(q).getBoundingClientRect(), a = b('#al-posstage'), f = b('#al-posstage .al-phone'); window.__폰 = [f.width, f.height]; return [Math.round(f.width), Math.round(f.height), Math.abs((f.top - a.top) - (a.bottom - f.bottom)) < 2]; }); ok(폰[0] > 폰[1] && 폰[2], '내 미디어 6단계 롱폼: 가로 휴대폰이 세운 높이의 가운데 ' + 폰.join(' ')); }
      await p.click('#al-compose-open'); await p.waitForTimeout(500);
      ok(오류.length === 0 && await p.isVisible('#ae #ae-E .ae-tx') && await p.isVisible('#ae #ae-R') && await p.locator('#ae [data-st]').count() === 4 && await p.locator('#ae [data-compose]').count() === 4, '꾸미기 창: 편집·결과 화면 + 스타일·완성 구성 4개만 ' + 오류.join(' | '));
      { const 수 = k => p.locator('#ae [data-' + k + ']').count(), 더 = k => p.click('#ae [data-more="' + k + '"]');
        await 더('st'); const 폄 = await 수('st'); await p.click('#ae [data-st="추모"]'); await 더('st'); const 접음 = await p.locator('#ae [data-st]').evaluateAll(a => a.map(e => e.dataset.st + (e.classList.contains('on') ? '✓' : ''))); await p.click('#ae [data-st="여행"]');
        await 더('compose'); const 구성 = await 수('compose'); await p.click('#ae [data-p="lay"]'); const 전환 = [await 수('pano') + await 수('r'), await 수('l'), await 수('mix')]; await 더('tr'); await 더('l');
        const 펼침 = [await 수('pano') + await 수('r'), await 수('l'), await 수('mix')]; await p.click('#ae [data-p="style"]');
        ok(오류.length === 0 && 폄 === 5 && 접음.length === 4 && 접음[3] === '추모✓' && 구성 === 6 && 전환.join() === '4,4,0' && 펼침.join() === '15,8,1' && await 수('compose') === 6, '꾸미기 창: 목록 4개 + 더 보기(고른 것은 늘 보임 · 펼친 상태 기억) ' + [폄, 접음, 구성, 전환, 펼침].join(' ')); }
      await p.click('#ae [data-p="lay"]'); ok(await p.locator('#ae [data-l]').count() === 8 && await p.isVisible('#ae [data-l="label"].on'), '꾸미기 창: 장면 배치 8 · 기본은 여행(이름표)');
      { const n = () => p.locator('#ae-tk [data-s]').count(), 점 = k => p.locator('#ae-' + k + ' .hole').count(); const 전 = await n(); await p.click('#ae [data-l="pair"]'); const 후 = [await n(), await 점('E'), await 점('R')]; const 테 = await p.locator('#ae [data-fr]').count(); await p.click('#ae [data-l="label"]'); ok(후.join() === 전 + ',1,0' && 테 === 6 && await n() === 전 && await 점('E') === 0, '꾸미기 창: 두 장은 다음 사진을 가져오지 않고 빈 칸(점선은 편집에만) · 테두리 6 ' + [전, 후, 테].join(' ')); }
      await p.click('#ae [data-p="txt"]'); await p.click('#ae [data-w="c"]'); await p.fill('#ae-tv', '새 멘트 <b>'); await p.click('#ae [data-o="0"]');
      ok(await p.textContent('#ae-E .ae-tx[data-k="c"]') === '새 멘트 <b>' && await p.textContent('#ae-R .ae-tx[data-k="c"]') === '새 멘트 <b>', '꾸미기 창: 글자를 고치면 편집·결과에 같이(태그는 글자 그대로)');
      await p.click('#ae [data-p="time"]'); await p.click('#ae [data-d="1"]'); const 초 = await p.textContent('#ae .sec output');
      const 전 = await p.textContent('#ae-tm'); await p.click('#ae-pl'); await p.waitForTimeout(900); await p.click('#ae-pl'); const 후 = await p.textContent('#ae-tm');
      ok(초 === '4초' && 전 !== 후, '꾸미기 창: 1초 늘리기 · 재생하면 시간이 감 ' + [초, 전, 후].join(' '));
      if (process.env.SHOT6) await p.screenshot({ path: process.env.SHOT6 });
      { const 앞 = await p.textContent('#ae-tm'); await p.click('#ae [data-skip="2"]'); const 뒤 = await p.textContent('#ae-tm'); ok(앞 !== 뒤 && await p.locator('#ae .sz').count() === 3 && await p.isVisible('#ae .head'), '꾸미기 창: 2초 건너뛰기 · 칸 크기 손잡이 3 · 재생 줄'); }
      { await p.click('#ae [data-p="lay"]'); await p.click('#ae [data-l="side"]'); await p.click('#ae [data-p="txt"]'); await p.click('#ae [data-w="t"]'); await p.fill('#ae-tv', '우리의 소중한 날들'); await p.click('#ae [data-p="lay"]');
        const 줄 = () => p.evaluate(() => { const u = document.querySelector('#ae-E .ae-ul'); return u ? [u.style.width, u.style.height] : null; }); const 처음 = await 줄();
        await p.fill('#ae-fuw', '50'); await p.fill('#ae-fulen', '-50'); const 뒤 = await 줄(); await p.locator('#ae').screenshot({ path: '/tmp/side.png' });
        await p.click('#ae [data-sw="1"]'); await p.click('#ae [data-ul="0"]'); const 끔 = await 줄(); await p.click('#ae [data-ul="1"]');
        ok(오류.length === 0 && 처음 && 처음[0] === '14cqw' && 처음[1] === '0.3cqw' && parseFloat(뒤[1]) > 1 && parseFloat(뒤[0]) < 2 && !끔, '꾸미기 창: 사진+글 · 밑줄 켜기·두께·길이 · 좌우 바꾸기');
        await p.click('#ae [data-l="full"]'); await p.click('#ae [data-p="txt"]'); await p.click('#ae [data-w="t"]'); await p.fill('#ae-tv', ''); }
      { await p.click('#ae [data-p="style"]'); await p.click('#ae [data-compose="잔치"]'); await p.click('.rwu-box [data-a="2"]'); const 끝 = await p.locator('#ae-tk [data-card]').count(), 장 = await p.locator('#ae-tk [data-ch]').count(), n = await p.locator('#ae-mg .th').count(); await p.click('#ae [data-uncompose]'); ok(끝 === 2 && (n < 3 || 장 > 0) && await p.locator('#ae-tk [data-ch]').count() === 0 && 오류.length === 0, '꾸미기 창: 칠순·환갑 완성 구성(장 제목)과 되돌리기 ' + [n, 장].join(' ') + ' ' + 오류.join(' | ')); await p.click('#ae [data-p="lay"]'); }
      { await p.click('#ae [data-p="style"]'); const 키 = await p.locator('#ae [data-compose]').evaluateAll(a => a.map(e => e.dataset.compose)); let 잘 = 0; for (const k of 키) { await p.click('#ae [data-compose="' + k + '"]'); if (await p.locator('.rwu-box').count()) await p.click('.rwu-box [data-a="2"]'); if (await p.locator('#ae [data-compose="' + k + '"].on').count() === 1 && await p.locator('#ae-tk [data-card]').count() === 2) 잘++; } await p.click('#ae [data-uncompose]'); await p.click('#ae [data-p="lay"]'); ok(키.length === 6 && 잘 === 6 && 오류.length === 0, '꾸미기 창: 완성 구성 6가지 ' + 잘 + ' ' + 오류.join(' | ')); }
      { const 켬 = () => p.locator('#ae [data-l].on').getAttribute('data-l'), 띠 = () => p.locator('#ae-R .ae-strip').count(); await p.click('#ae [data-l="frame"]'); await p.click('#ae [data-pano]'); const 켠 = [await 켬(), await 띠(), await p.locator('#ae-R .ae-cell').count()]; await p.click('#ae [data-film="1"]'); const 필 = await p.locator('#ae-R .ae-strip[data-v]').count(); await p.click('#ae [data-r="2"]'); const 끈 = [await 켬(), await 띠()]; await p.click('#ae [data-l="label"]'); await p.click('#ae [data-r="1"]');
        ok(켠.join() === 'frame,1,1' && 필 === 1 && 끈.join() === 'frame,0' && 오류.length === 0, '꾸미기 창: 파노라마를 켜고 꺼도 배치는 그대로(액자는 액자인 채로 흐름) · 필름 ' + [켠, 필, 끈].join(' / ') + ' ' + 오류.join(' | ')); }
      { const 사진칸높이 = () => p.evaluate(() => { const m = document.querySelector('#ae-E .ae-m'); return Math.round(m.parentElement.getBoundingClientRect().height / document.querySelector('#ae-E').getBoundingClientRect().height * 100); });
        const 여행 = await 사진칸높이();
        await p.click('#ae [data-p="style"]'); await p.click('#ae [data-st="행사"]'); await p.click('#ae [data-p="txt"]'); await p.click('#ae [data-w="c"]'); await p.click('#ae [data-c="band"]'); await p.click('#ae-cw', { position: { x: 90, y: 52 } });
        const 띠색 = () => p.evaluate(() => [...document.querySelectorAll('#ae-R div')].filter(d => d.style.height === '15%').map(d => d.style.background).join('|'));
        const 고른 = await 띠색(); await p.click('#ae [data-none]'); const 처음 = await 띠색();
        ok(여행 >= 99 && 고른 !== 처음 && /6, 10, 22/.test(처음), '꾸미기 창: 여행은 사진 화면 전체 · 행사 띠 색 고르기 ' + [여행, 고른, 처음].join(' '));
        await p.click('#ae [data-p="style"]'); await p.click('#ae [data-st="여행"]'); }
      { ok(await p.isVisible('#ae-nc'), '꾸미기 창: 「연결 전」 배지');
        { const 원래 = p.viewportSize(); await p.setViewportSize({ width: 360, height: 780 }); await p.waitForTimeout(200); const r = await p.locator('#ae [data-act="close"]').boundingBox(); ok(r && r.x + r.width <= 360, '꾸미기 창: 좁은 휴대폰에서도 닫기 단추가 화면 안'); await p.setViewportSize(원래); await p.waitForTimeout(200); }
        await p.hover('#ae [data-act="close"]'); const 말 = await p.textContent('.rwu-tip');
        await p.click('#ae [data-act="close"]'); const 물음 = await p.isVisible('.rwu-box'); await p.keyboard.press('Escape');
        ok(말 === '닫기' && 물음 && await p.locator('.rwu-box').count() === 0 && await p.locator('#ae').count() === 1, '꾸미기 창: 툴팁 · 닫기 전에 확인창, Esc 면 계속 고치기'); }
      await p.click('#ae .btn.save'); await p.waitForTimeout(500);
      ok(/저장했어요/.test(await p.textContent('.rwu-toast')), '꾸미기 창: 저장 토스트');
      ok(await p.locator('#ae').count() === 0 && !(await p.textContent('#al-sum')).includes('기본') && await p.textContent('#al-posstage .ae-tx[data-k="c"]') === '새 멘트 <b>', '꾸미기 창: 적용하면 6단계에 반영');
      await p.click('#al-compose-open'); await p.click('#ae .btn.rs'); await p.click('#ae [data-p="txt"]'); await p.click('#ae [data-w="c"]'); await p.fill('#ae-tv', '바닷가'); await p.click('#ae .btn.save'); await p.waitForTimeout(500);
      ok((await p.textContent('#al-sum')).includes('기본'), '꾸미기 창: 처음 모양으로 → 기본');
      { // [2026-12-27] 시작·끝 화면: 빈 칸 없이 위쪽 단추로 열고, 글을 적으면 장면이 되어 편집
        await p.click('#al-compose-open'); await p.waitForTimeout(400);
        const 빈 = await p.locator('#ae-tk [data-card]').count();
        await p.click('#ae .pg [data-card="0"]'); const 아직 = await p.locator('#ae-tk [data-card]').count();
        await p.fill('#ae-cardtx', '우리 여행'); const 생김 = await p.locator('#ae-tk [data-card]').count();
        const 칸 = [await p.locator('#ae [data-cst]').count() > 1, await p.locator('#ae [data-bgp]').count() > 0, await p.locator('#ae [data-f]').count() > 0, await p.isVisible('#ae-cw'), await p.textContent('#ae-E .ae-tx[data-k="t"]')];
        await p.locator('#ae [data-f]').nth(1).click(); await p.locator('#ae').screenshot({ path: '/tmp/rp/card.png' });
        await p.click('#ae [data-act="addtext"]'); const 덧 = await p.locator('#ae-E .ae-tx').count();
        ok(오류.length === 0 && 빈 === 아직 && 생김 === 1 && 칸.join() === 'true,true,true,true,우리 여행' && 덧 === 2, '꾸미기 창: 시작 화면 — 빈 칸 없음 · 적으면 생김 · 스타일·바탕·글꼴·색 · 글 넣기 ' + [빈, 아직, 생김, 칸, 덧].join(' ') + ' ' + 오류.join(' | '));
        await p.click('#ae .pg [data-card="1"]'); await p.fill('#ae-cardtx', '고마워요');
        ok(await p.locator('#ae-tk [data-card]').count() === 2 && await p.textContent('#ae-E .ae-tx[data-k="t"]') === '고마워요' && 오류.length === 0, '꾸미기 창: 끝 화면 ' + 오류.join(' | '));
        const 넘침 = [];
        for (const w of [1280, 1100]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(200); await p.locator('#ae').screenshot({ path: '/tmp/rp/w' + w + '.png' }); 넘침.push(await p.evaluate(() => { const n = document.querySelector('#ae-pg'); return n.scrollWidth - n.clientWidth; })); }
        ok(넘침.every(v => v <= 1), '꾸미기 창: 위쪽 단추가 모두 보임 ' + 넘침);
        await p.setViewportSize({ width: 360, height: 780 }); await p.waitForTimeout(300);
        await p.click('#ae .pg [data-card="0"]'); await p.locator('#ae').screenshot({ path: '/tmp/rp/phone.png' });
        await p.setViewportSize({ width: 1280, height: 900 }); await p.waitForTimeout(200);
        await p.click('#ae [data-act="close"]'); await p.click('.rwu-box >> text=닫기'); await p.waitForTimeout(400); }
      await p.evaluate(() => window.__pwGo(3, true)); await p.waitForTimeout(500); }
    for (let i = 0; i < 2; i++) { await p.click('.pw-next'); await p.waitForTimeout(500); }
    ok(오류.length === 0 && await p.isVisible('.pw-review') && /가을 운동회/.test(await p.textContent('.pw-review')) && /고른 사진·영상 1개/.test(await p.textContent('.pw-review')), '내 미디어 7단계 확인: 고른 자료 요약 ' + 오류.join(' | '));
    // 쇼츠: 화면 구성 카드는 그대로, 그 아래에 파노라마 미리보기 카드
    await p.evaluate(() => window.__pwGo(0, true)); await p.waitForTimeout(500);
    await p.click('.df-mdform label:has(input[value="쇼츠"])');
    for (let i = 0; i < 2; i++) { await p.click('.pw-next'); await p.waitForTimeout(700); }
    const 자리 = await p.evaluate(() => { const a = document.querySelector('.gn-layout').getBoundingClientRect(), b = document.querySelector('.df-mypv').getBoundingClientRect(); return { 아래: a.height > 0 && b.top >= a.bottom, 폭: document.documentElement.scrollWidth <= innerWidth }; });
    ok(오류.length === 0 && 자리.아래 && 자리.폭 && await p.isVisible('.gn-layout #df-layout') && !(await p.isVisible('#df-motion')) && await p.isVisible('.df-mypv #al-stage.tall .al-cell'), '내 미디어 3단계 쇼츠: 화면 구성 카드 아래에 파노라마 미리보기 ' + JSON.stringify(자리));
    { await p.evaluate(() => window.__pwGo(4, true)); await p.waitForTimeout(600);
      const 폰 = await p.evaluate(() => { const f = document.querySelector('#al-posstage .al-phone'); if (!f) return null; const r = f.getBoundingClientRect(); return [Math.abs(r.height - window.__폰[0]) < 2 && Math.abs(r.width - window.__폰[1]) < 2, Math.round(r.width), Math.round(r.height)]; });
      ok(폰 && 폰[0], '내 미디어 6단계 쇼츠: 롱폼과 같은 휴대폰을 세움 ' + JSON.stringify(폰));
      await p.evaluate(() => window.__pwGo(2, true)); await p.waitForTimeout(500); }
    await p.click('.pw-prev'); await p.waitForTimeout(500);
    await p.route('**/webhook/drive-list', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, files: [{ id: 'f1', name: '1.jpg', type: 'image' }, { id: 'f2', name: '2.mp4', type: 'video' }] }) }));
    await p.route('https://drive.google.com/thumbnail**', r => r.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }));
    await p.evaluate(() => { window.__rwAI.token = () => 't'; window.__pwGo(0, true); window.__pwGo(1, true); }); await p.waitForTimeout(600);
    await p.fill('#df-driveLink', 'https://drive.google.com/drive/folders/abcdefghij12345'); await p.waitForTimeout(1500);
    ok(await p.locator('#al-drivegrid .al-tile.on').count() === 2 && await p.locator('.al-th').count() === 3, '내 미디어 드라이브: 폴더 안 자료가 보이고 고른 상태');
    { const 누름 = s => p.locator(s).first().evaluate(e => e.click()), 창 = async f => { await 누름('#al-compose-open'); await p.waitForTimeout(300); await f(); }, 길이 = async () => { await p.click('.pw-next'); await p.waitForTimeout(500); const t = await p.textContent('#al-len'); await p.click('.pw-prev'); await p.waitForTimeout(400); return t; };   // 장면 목록: 폴더를 다시 불러와도 글·꾸민 장면이 남고, 길이는 3단계와 꾸미기가 같다
      await p.locator('#al-slist .al-sth').nth(1).evaluate(e => e.click()); await p.fill('.al-pop .al-c', '드라이브 멘트'); await p.click('.al-pop [data-go="0"]');
      await 창(async () => { await 누름('#ae [data-md] >> nth=1'); await 누름('#ae [data-p="time"]'); await 누름('#ae [data-d="1"]'); await 누름('#ae .btn.save'); });
      const 전 = await 길이(); await 누름('#al-driveload'); const 중 = await p.locator('#al-drivegrid .al-tile').count(); await p.waitForTimeout(1200);
      const 글 = await p.locator('#al-slist input[data-k="cap"]').evaluateAll(a => a.filter(e => e.value === '드라이브 멘트').length), 후 = await 길이(); let 꾸 = ''; await 창(async () => { 꾸 = await p.textContent('#ae-tm'); await 누름('#ae .btn.rs'); await 누름('#ae [data-act="apply"]'); });
      await p.locator('#al-slist .al-sth').nth(1).evaluate(e => e.click()); const 남음 = await p.inputValue('.al-pop .al-c'); await p.fill('.al-pop .al-c', ''); await p.click('.al-pop [data-go="0"]');
      ok(오류.length === 0 && 중 === 0 && 글 === 1 && 남음 === '드라이브 멘트' && 전 === 후 && 전 === (+꾸.split('/ ')[1].split(':')[1]) + '초', '내 미디어 드라이브: 다시 불러와도 글·꾸민 장면이 남음 · 길이는 3단계 = 꾸미기 ' + [전, 후, 꾸].join(' ') + ' ' + 오류.join(' | ')); }
    await p.locator('#al-drivegrid .al-tile').first().click(); await p.waitForTimeout(300);
    ok(await p.locator('#al-drivegrid .al-tile.on').count() === 1 && await p.locator('.al-th').count() === 2, '내 미디어 드라이브: 눌러서 빼기');
    await p.click('.pw-next'); await p.waitForTimeout(700);
    const 눈금 = () => p.$$eval('#al-ticks span', e => e.map(x => x.textContent).join(' '));
    ok(await p.locator('.al-th i').count() === 2 && await 눈금() === '0분 20초 40초 1분', '내 미디어 3단계: 사진 줄에 × · 짧으면 막대 끝 1분 ' + await 눈금());
    await p.locator('.al-th i').first().click(); await p.waitForTimeout(300);
    ok(await p.locator('.al-th').count() === 1 && await p.locator('.al-th i').count() === 0 && (await p.textContent('#al-len')) === '6초', '내 미디어 3단계: ×로 빼면 길이가 줄고 마지막 하나는 못 뺌');
    await c.close();
    // [2026-12-27] 꾸미기 「모두 적용」: 카드마다 단추, 따로 바꾼 장면이 있으면 단추 3개로 묻는다 · 완성 구성은 직접 꾸민 장면을 그 자리에 둘 수 있다
    { const r = await 열기('new.html', 1440, 900), p = r.p, 오류 = r.오류;
      await p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); const r = document.querySelector('input[name="df-type"][value="내자료"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, decodeURIComponent(롱폼)); await p.waitForTimeout(800); await p.evaluate(() => window.__pwGo(1, true)); await p.waitForTimeout(400);
      await p.setInputFiles('#al-file', [1, 2, 3, 4, 5, 6].map(n => ({ name: n + '.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }))); await p.waitForTimeout(800); await p.locator('#al-compose-open').evaluate(e => e.click()); await p.waitForTimeout(400);
      const 누름 = s => p.click('#ae ' + s), 칸 = n => p.click('#ae-tk .cl:not(.card) >> nth=' + n), 창 = () => p.locator('.rwu-box').count(), 답 = n => p.click('.rwu-box [data-a="' + n + '"]');
      const 고른전환 = async () => { const o = []; for (let i = 0; i < 6; i++) { await 칸(i); o.push(await p.locator('#ae [data-pano].on, #ae [data-r].on').evaluate(e => e.dataset.r || 'pano')); } return o.join(); };
      await 누름('[data-p="lay"]'); await 누름('[data-more="tr"]'); const 옛단추 = await p.locator('#ae [data-lay1], #ae [data-one], #ae #ae-all').count(), 단추 = await p.locator('#ae [data-all]').count();
      await 칸(1); await 누름('[data-r="5"]'); await 칸(0); await 누름('[data-r="2"]'); await p.waitForTimeout(100);
      await 누름('[data-all="tr"]'); const 물음 = [await p.textContent('.rwu-box h3'), (await p.locator('.rwu-box button').allTextContents()).join('·'), await p.evaluate(() => document.activeElement.textContent)]; await p.keyboard.press('Escape'); const 취소 = await 고른전환();
      await 칸(0); await 누름('[data-all="tr"]'); await p.keyboard.press('Enter'); const 둠 = await 고른전환(); await 칸(0); await 누름('[data-all="tr"]'); await 답(2); const 모두 = await 고른전환();
      await 칸(0); await 누름('[data-pano]'); await 누름('[data-all="tr"]'); const 안물음 = await 창(), 파 = await 고른전환(); await 누름('[data-mix]'); const 섞 = new Set((await 고른전환()).split(',')).size;
      ok(오류.length === 0 && 옛단추 === 0 && 단추 === 2 && 물음.join('/') === '따로 바꾼 장면이 1개 있습니다/그대로 두기·모두 바꾸기·취소/그대로 두기' && 취소 === '2,5,1,1,1,1' && 둠 === '2,5,2,2,2,2' && 모두 === '2,2,2,2,2,2' && 안물음 === 0 && /^pano(,pano){5}$/.test(파) && 섞 === 6, '꾸미기 창: 전환 「모두 적용」 — 취소 · 그대로 두기(Enter) · 모두 바꾸기 · 파노라마 · 섞기 ' + [물음.join('/'), 취소, 둠, 모두, 파, 섞].join(' ') + ' ' + 오류.join(' | '));
      await 칸(1); await 누름('[data-more="l"]'); await 누름('[data-l="pair"]'); const 묶음 = () => p.locator('#ae-tk .cl:not(.card)').evaluateAll(a => a.filter(e => e.title).map(e => e.title.replace('사진 ', '')).join(' ')); await p.waitForTimeout(550); await p.locator('#ae-mg .th').nth(2).dblclick(); const 하나 = await 묶음(); await 누름('[data-all="l"]'); const 모두두장 = await 묶음(); if (process.env.SHOT_ALL) await p.screenshot({ path: process.env.SHOT_ALL });
      await 칸(0); await 누름('[data-l="frame"]'); await 누름('[data-p="style"]'); await 누름('[data-compose="잔치"]'); const 구물음 = await 창(); await 답(1); const 구성 = await 묶음(); await 누름('[data-p="lay"]'); await 칸(0); const 첫 = await p.locator('#ae [data-l].on').getAttribute('data-l'); await 누름('[data-p="style"]'); await 누름('[data-uncompose]'); const 되돌림 = await 묶음();
      ok(오류.length === 0 && 하나 === '1 2·3 4 5 6' && 모두두장 === '1 2·3 4·5 6' && 구물음 === 1 && 첫 === 'frame' && /^1 /.test(구성) && 되돌림 === 모두두장, '꾸미기 창: 두 장 모두 적용(이어진 사진을 차례로, 모자라면 그대로) · 완성 구성은 꾸민 장면을 두고 앞뒤만 · 구성 전으로 ' + [하나, 모두두장, 구성, 첫, 되돌림].join(' / ') + ' ' + 오류.join(' | '));
      await r.c.close(); }
    // [2026-12-27] 꾸미기 휴대폰(조각 8): 사진 한 줄 · 넣기 · 지우기/글자 넣기 · 길게 눌러 옮기기 · 두 손가락
    { const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
      await c.addInitScript("try{localStorage.setItem('rw_consent',JSON.stringify({t:'v2026-10',p:'v2026-10'}))}catch(e){}");
      const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 160)));
      await p.route('**/*', r => /localhost/.test(r.request().url()) ? r.continue() : r.abort());
      await p.goto(base + 'new.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);
      await p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); const r = document.querySelector('input[name="df-type"][value="내자료"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, decodeURIComponent(롱폼)); await p.waitForTimeout(800); await p.evaluate(() => window.__pwGo(1, true)); await p.waitForTimeout(400);
      await p.setInputFiles('#al-file', [1, 2, 3, 4, 5, 6].map(n => ({ name: n + '.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }))); await p.waitForTimeout(800); await p.locator('#al-compose-open').evaluate(e => e.click()); await p.waitForTimeout(500);
      const 순 = () => p.locator('#ae-tk .cl[data-s]').evaluateAll(a => a.map(e => e.title.replace('사진 ', '')).join(''));
      const 높 = async s => (await p.locator(s).first().boundingBox()) || { x: 0, y: 0, width: 0, height: 0 };
      const 줄 = [await p.isVisible('#ae .med .th'), await p.isVisible('#ae [data-act="addtext"]'), await p.isVisible('#ae [data-act="erase"]'), (await 높('#ae .med')).y > (await 높('#ae-E')).y, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById('ae').scrollWidth <= innerWidth)];
      const 처음 = await p.textContent('#ae-el'); await p.locator('#ae .th').nth(3).tap(); await p.waitForTimeout(600); const 고름 = [await p.textContent('#ae-el') === 처음, await p.isVisible('#ae [data-act="put"]')];
      await p.tap('#ae [data-act="put"]'); await p.waitForTimeout(300); const 넣음 = (await p.evaluate(() => window.RWAlbumEditor.draft().tl.filter(e => e.k === 'sc')[0].p.length));
      ok(오류.length === 0 && 줄.every(Boolean) && 고름.every(Boolean) && 넣음 === 2, '꾸미기 휴대폰: 편집화면 아래 사진 한 줄 · 고르면 「넣기」 ' + [줄, 고름, 넣음].join(' / ') + ' ' + 오류.join(' | '));
      const 저 = await 높('#ae .btn.save'); ok(저.width > 0 && 저.x + 저.width <= 390 && 저.height <= 44, '꾸미기 휴대폰: 「저장 후 나가기」가 한 줄로 화면 안 ' + [저.x, 저.width, 저.height].map(Math.round).join(','));
      const cdp = await c.newCDPSession(p), 터 = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((v, id) => ({ x: v[0], y: v[1], id })) });
      await p.evaluate(() => window.RWUI.hide());   // 「넣기」 알림(6초)이 아래 타임라인을 덮어 손가락이 장면에 닿지 않는다
      await p.locator('#ae-tk').evaluate(e => e.scrollIntoView({ block: 'end' })); await p.waitForTimeout(300);
      const 칸 = n => p.locator('#ae-tk .cl[data-s]').nth(n), a = await 칸(1).boundingBox(), 둘 = await 칸(2).boundingBox(), 전 = await 순();
      const y = a.y + a.height * 0.7; await 터('touchStart', [[a.x + a.width * 0.6, y]]); await p.waitForTimeout(500);
      for (let i = 1; i <= 6; i++) await 터('touchMove', [[a.x + a.width * 0.6 + (둘.x + 둘.width * 0.8 - a.x - a.width * 0.6) * i / 6, y]]);
      const 선 = await p.locator('#ae .drop').count(); await 터('touchEnd', []); await p.waitForTimeout(300); const 후 = await 순();
      ok(오류.length === 0 && a.width >= 40 && 선 === 1 && 후 !== 전, '꾸미기 휴대폰: 길게 누른 뒤 끌어 장면 옮기기 ' + [전, 후, 선].join(' '));
      await p.locator('#ae').evaluate(e => { e.scrollTop = 0; }); await p.tap('#ae [data-act="addtext"]'); await p.waitForTimeout(400);
      const 글 = () => p.evaluate(() => { const d = window.RWAlbumEditor.draft(); const s = d.tl.filter(e => e.k === 'sc' && e.add && e.add.length)[0]; return s ? { size: s.add[0].size || 0, r: s.add[0].r || 0 } : null; });
      await p.locator('#ae').evaluate(e => { e.scrollTop = 0; }); const g = await p.locator('#ae-E .ae-tx[data-k]').last().boundingBox(), mx = g.x + g.width / 2, my = g.y + g.height / 2, 앞 = await 글();
      await 터('touchStart', [[mx - 20, my]]); await 터('touchStart', [[mx - 20, my], [mx + 20, my]]);
      for (let i = 1; i <= 6; i++) await 터('touchMove', [[mx - 20 - 5 * i, my - 4 * i], [mx + 20 + 5 * i, my + 4 * i]]);
      await 터('touchEnd', []); await p.waitForTimeout(300); const 뒤 = await 글();
      ok(오류.length === 0 && 앞 && 뒤 && 뒤.size > 앞.size && Math.abs(뒤.r) > 5, '꾸미기 휴대폰: 두 손가락으로 크기·회전 ' + JSON.stringify([앞, 뒤]));
      await p.screenshot({ path: '/tmp/phone.png' });
      const 흐림 = await p.evaluate(() => { const S = window.RWAlbumScene, 장 = (w, tall) => (S.scene({ it: { id: 1, w: w, h: 800, url: 'data:,' }, v: S.look('여행'), style: '여행', color: '원본', tall: tall, tt: '', ct: '' }).match(/brightness\(\.55\)/g) || []).length; return [장(800, false), 장(800, true), 장(1600, false)]; });
      const 채움 = await p.evaluate(() => { const S = window.RWAlbumScene, 장 = tall => /object-fit:cover/.test(S.scene({ it: { id: 1, w: 1600, h: 800, url: 'data:,' }, v: S.look('여행'), style: '여행', color: '원본', tall: tall, tt: '', ct: '' })); return [장(true), 장(false)]; });
      ok(채움.join() === 'true,false', '꾸미기 쇼츠: 사진이 세로 화면을 가득 채움(롱폼은 그대로) ' + 채움.join(' '));
      ok(흐림.join() === '1,0,0', '꾸미기 롱폼: 정사각형 사진만 양옆 흐린 바탕(넓은 사진·쇼츠는 그대로) ' + 흐림.join(' '));
      await c.close(); }
    // [2026-12-27] 꾸미기 타임라인: × · 되돌리기 · 옮기기(끌기·방향키) · 미디어에서 다시 넣기 · 장 제목
    { const r = await 열기('new.html', 1440, 900), p = r.p, 오류 = r.오류;
      await p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); const r = document.querySelector('input[name="df-type"][value="내자료"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, decodeURIComponent(롱폼)); await p.waitForTimeout(800); await p.evaluate(() => window.__pwGo(1, true)); await p.waitForTimeout(400);
      await p.setInputFiles('#al-file', [1, 2, 3, 4, 5, 6].map(n => ({ name: n + '.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }))); await p.waitForTimeout(800); await p.locator('#al-compose-open').evaluate(e => e.click()); await p.waitForTimeout(400);
      const 순 = () => p.locator('#ae-tk .cl[data-s]').evaluateAll(a => a.map(e => e.dataset.ch ? '장' : e.title.replace('사진 ', '')).join(''));
      const 칸 = n => p.locator('#ae-tk .cl[data-s]').nth(n), 상자 = async l => await l.boundingBox();
      const 끌기 = async (from, to, 쪽) => { const a = await 상자(from), b = await 상자(to); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width * 쪽, b.y + b.height / 2, { steps: 8 }); const 선 = await p.locator('#ae .drop').count(); await p.mouse.up(); return 선; };
      const 되 = () => p.click('.rwu-toast button');
      await 칸(1).locator('.xx').click(); const 지움 = [await 순(), await p.locator('#ae .th.out').count()]; await 되(); const 살림 = await 순();
      const 선 = await 끌기(칸(0), 칸(3), 0.8); const 옮김 = await 순();
      await 칸(3).focus(); await p.keyboard.press('ArrowLeft'); const 왼 = await 순(); await p.keyboard.press('ArrowRight'); const 오 = await 순();
      await 칸(0).locator('.xx').click(); const 뺌 = await 순(); await 끌기(p.locator('#ae .th.out'), 칸(0), 0.2); const 넣음 = [await 순(), await p.locator('#ae .th.out').count()];
      const 길이 = await p.textContent('#ae-tm');
      await p.click('#ae [data-act="chap"]'); await p.fill('#ae-ch', '어린 시절'); const 장 = [await 순(), await p.textContent('#ae-E'), await p.textContent('#ae-tm')];
      await 끌기(p.locator('#ae-tk .cl.ch'), 칸(0), 0.2); const 장앞 = await 순(); await p.locator('#ae-tk .cl.ch .xx').click(); const 장뺌 = await 순();
      const a = await 상자(칸(0)); await p.mouse.move(a.x + a.width * 0.7, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(a.x + 300, a.y + a.height / 2, { steps: 5 }); await p.keyboard.press('Escape'); await p.mouse.up(); const 취소 = [await 순(), await p.locator('#ae').count(), await p.locator('#ae .drop').count()];
      for (let i = 0; i < 5; i++) await 칸(0).locator('.xx').click(); const 하나 = await 순(); await 칸(0).locator('.xx').click(); const 남음 = await 순();
      await p.click('#ae .btn.save'); await p.waitForTimeout(400); const 적용 = await p.textContent('#al-len');
      ok(오류.length === 0 && 지움.join() === '13456,1' && 살림 === '123456' && 선 === 1 && 옮김 === '234156' && 왼 === '231456' && 오 === '234156' && 뺌 === '34156' && 넣음.join() === '234156,0' && 장[0].length === 7 && 장[1].includes('어린 시절') && 장앞[0] === '장' && 장뺌 === '234156' && 취소.join() === '234156,1,0' && 하나.length === 1 && 남음 === 하나, '꾸미기 타임라인: ×·되돌리기 · 끌어 옮기기 · 방향키 · 지운 사진 다시 넣기 · 장 제목 · Esc · 마지막 장면 ' + JSON.stringify({ 지움, 살림, 선, 옮김, 왼, 오, 뺌, 넣음, 장, 장앞, 장뺌, 취소, 하나, 남음, 적용 }) + ' ' + 오류.join(' | '));
      await r.c.close(); }
    // [2026-12-27] 꾸미기 편집화면: 미디어 두 번 누르기·끌어 넣기 · 배치 자동 전환 · 빈 칸(편집에만 점선) · 새 장면 · 편집화면 → 타임라인 · 원래 장면 처리
    { const r = await 열기('new.html', 1440, 900), p = r.p, 오류 = r.오류;
      await p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); const r = document.querySelector('input[name="df-type"][value="내자료"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, decodeURIComponent(롱폼)); await p.waitForTimeout(800); await p.evaluate(() => window.__pwGo(1, true)); await p.waitForTimeout(400);
      await p.setInputFiles('#al-file', [1, 2, 3, 4, 5, 6].map(n => ({ name: n + '.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }))); await p.waitForTimeout(800); await p.locator('#al-compose-open').evaluate(e => e.click()); await p.waitForTimeout(400);
      const 순 = () => p.locator('#ae-tk .cl[data-s]').evaluateAll(a => a.map(e => (e.title.match(/\d/g) || ['빈']).join('+')).join(' ')), 칸 = n => p.locator('#ae-tk .cl[data-s]').nth(n), 사 = n => p.locator('#ae-mg .th').nth(n - 1);
      const 말 = () => p.textContent('.rwu-toast'), 되 = () => p.click('.rwu-toast button'), 배 = () => p.locator('#ae [data-l].on').getAttribute('data-l'), 점 = () => p.locator('#ae-E .hole').count(), 길 = async () => (await p.textContent('#ae-tm')).split('/ ')[1];
      const 끌 = async (from, to, x, y) => { await from.scrollIntoViewIfNeeded(); const a = await from.boundingBox(), b = await to.boundingBox(); await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width * x, b.y + b.height * y, { steps: 8 }); const 금 = await p.locator('#ae .hole.on, #ae .into, #ae .drop').count(); await p.mouse.up(); return 금; };
      await p.click('#ae [data-p="lay"]'); await p.click('#ae [data-more="l"]'); await 칸(0).click(); await p.waitForTimeout(550);
      await 사(3).dblclick(); const 둘 = [await 순(), await 배(), await 말()]; await 되(); const 되돌림 = await 순();
      await p.waitForTimeout(550); await 사(3).dblclick(); await p.waitForTimeout(550); await 사(3).dblclick(); const 이미 = [await 순(), await 말()];
      const E = p.locator('#ae-E'); const 금1 = await 끌(사(2), E, 0.5, 0.5); await 끌(사(5), E, 0.5, 0.5); const 넷 = [await 순(), await 배()]; await 끌(사(4), E, 0.8, 0.3); const 다섯 = [await 순(), await p.locator('#ae-R .ae-m').count()]; if (process.env.SHOT_5A) await p.screenshot({ path: process.env.SHOT_5A });
      ok(오류.length === 0 && 둘[0] === '1+3 2 4 5 6' && 둘[1] === 'pair' && /3번 사진의 원래 장면을 합쳤어요/.test(둘[2]) && 되돌림 === '1 2 3 4 5 6' && 이미[0] === 둘[0] && /이미 이 장면에/.test(이미[1]) && 금1 === 1 && 넷.join() === '1+3+2+5 4 6,four' && 다섯.join() === '1+3+2+5+4 6,5', '꾸미기 편집화면: 두 번 누르기·끌어 넣기 → 두 장·세 장·네 장·놓은 자리 · 원래 장면 합치기와 되돌리기 · 이미 있는 사진 ' + JSON.stringify({ 둘, 되돌림, 이미, 금1, 넷, 다섯 }) + ' ' + 오류.join(' | '));
      await p.click('#ae [data-l="pair"]'); const 줄임 = await 순(); await 칸(3).click(); await p.click('#ae [data-l="three"]'); const 앞길 = await 길(), 빈 = [await 순(), await 점(), await p.locator('#ae-R .hole').count(), await p.locator('#ae-R .ae-m').count()];
      const 자리 = s => p.evaluate(s => { const b = document.querySelector(s).getBoundingClientRect(), m = document.querySelector(s + ' .ae-m').parentElement.getBoundingClientRect(); return [(m.left - b.left) / b.width, (m.top - b.top) / b.height].map(v => Math.round(v * 100)).join(); }, s); const 같 = [await 자리('#ae-E'), await 자리('#ae-R')];
      const 세째 = p.locator('#ae-E .hole[data-hole="2"]'); await 끌(사(6), 세째, 0.5, 0.5); const 놓 = [await 순(), await 점(), await p.locator('#ae-E .hole').getAttribute('data-hole')]; if (process.env.SHOT_5B) await p.screenshot({ path: process.env.SHOT_5B });
      ok(오류.length === 0 && 줄임 === '1+3 2 5 4 6' && 빈.join() === '1+3 2 5 4 6,2,0,1' && 같[0] === 같[1] && 놓.join() === '1+3 2 5 4+6,1,1', '꾸미기 편집화면: 빈 칸은 자리를 지키고 점선은 편집에만 · 놓은 칸에 들어감 · 줄이면 남는 사진은 바로 뒤 장면 ' + JSON.stringify({ 줄임, 빈, 같, 놓, 앞길 }) + ' ' + 오류.join(' | '));
      await 칸(1).click(); const 전길 = await 길(); await p.click('#ae [data-act="scene"]'); const 새 = [await 순(), await 점(), await p.textContent('#ae-el'), await 길() === 전길]; if (process.env.SHOT_5C) await p.screenshot({ path: process.env.SHOT_5C }); await 칸(0).click(); await p.click('#ae [data-act="scene"]'); const 다시 = await 순(); await p.waitForTimeout(550);
      await 사(3).dblclick(); const 채 = [await 순(), await 말()]; await p.click('.rwu-toast button >> nth=1'); const 채되 = await 순(); await p.waitForTimeout(550); await 칸(2).click(); await p.waitForTimeout(550); await 사(3).dblclick(); await p.click('.rwu-toast button >> nth=0'); const 뺌 = await 순(); await p.waitForTimeout(550); await 칸(1).click(); await p.click('#ae [data-p="txt"]'); await p.click('#ae .sg [data-w="t"]'); await p.fill('#ae-tv', '글'); await 칸(0).click(); await 사(2).dblclick(); const 꾸밈 = [await 순(), await 말()]; await p.click('.rwu-toast button >> nth=0'); const 꾸밈뺌 = await 순();
      ok(오류.length === 0 && 새.join() === '1+3 2 빈 5 4+6,1,장면 3,true' && 다시 === '1+3 2 빈 5 4+6' && 채[0] === '1+3 2 3 5 4+6' && /3번 사진은 장면 1에도 있어요/.test(채[1]) && /거기서 빼기되돌리기$/.test(채[1]) && 채되 === 다시 && 뺌 === '1 2 3 5 4+6' && 꾸밈[0] === '1+2 2 3 5 4+6' && /꾸민 장면 2에도/.test(꾸밈[1]) && 꾸밈뺌 === '1+2 3 5 4+6', '꾸미기 편집화면: 새 장면(하나만, 길이에서 빠짐) · 여러 장·꾸민 장면에도 있는 사진은 알림에서 빼기·되돌리기 ' + JSON.stringify({ 새, 다시, 채, 채되, 뺌, 꾸밈, 꾸밈뺌 }) + ' ' + 오류.join(' | '));
      await 칸(0).click(); const 선 = await 끌(p.locator('#ae .hand'), 칸(2), 0.8, 0.5), 손 = [await 순(), await p.textContent('#ae-el')]; await 끌(E, 칸(0), 0.2, 0.5); const 안 = await 순(); await 끌(E, p.locator('#ae .top'), 0.5, 0.5); const 밖 = await 순();
      await p.click('#ae [data-act="scene"]'); await p.click('#ae [data-p="style"]'); for (const s of ['[data-p="lay"]', '[data-pano]', '[data-l="four"]', '[data-p="txt"]', '[data-p="time"]']) await p.click('#ae ' + s); const 빈창 = await 점(); await p.click('#ae .btn.save'); await p.waitForTimeout(300); await p.locator('#al-compose-open').evaluate(e => e.click()); await p.waitForTimeout(300); const 적용 = await 순();
      ok(오류.length === 0 && 선 === 1 && 손.join() === '3 5 1+2 4+6,장면 3' && 안 === '1+2 3 5 4+6' && 밖 === 안 && 빈창 === 4 && 적용 === 안, '꾸미기 편집화면: 「타임라인으로」·화면 안의 사진을 끌면 장면이 옮겨짐 · 빈 장면은 적용할 때 지워짐 ' + JSON.stringify({ 선, 손, 안, 밖, 빈창, 적용 }) + ' ' + 오류.join(' | '));
      // 글만 있는 장면: 「처음 모양으로」에도 남고 되돌릴 수 있음 · 사진 장면을 모두 지우고 적용해도 되살아나지 않음 · 3단계 미리보기·5단계 목록에 나옴
      await p.click('#ae [data-act="scene"]'); await p.click('#ae [data-p="txt"]'); await p.click('#ae .sg [data-w="t"]'); await p.fill('#ae-tv', '글만 장면'); const 글전 = await 순(); await p.click('#ae .btn.rs'); const 처음 = [(await 순()).split(' ').length, await p.locator('#ae-tk .cl[title="글"]').count(), await p.locator('#ae .cl.s', { hasText: '글만 장면' }).count()]; await 되(); const 처음되 = await 순();
      for (let n = await p.locator('#ae-tk .cl[data-s]:not([title="글"])').count(); n; n--) await p.locator('#ae-tk .cl[data-s]:not([title="글"]) .xx').first().click(); await p.click('#ae .btn.save'); await p.waitForTimeout(300);
      const 목록 = [await p.locator('#al-slist .al-sr').count(), await p.locator('#al-slist input[data-k="title"]').inputValue()]; await p.evaluate(() => window.__pwGo('L', true)); await p.waitForTimeout(400); const 미리 = [await p.textContent('#al-len'), await p.locator('.al-cell').count(), await p.textContent('.al-cell .al-title')]; if (process.env.SHOT_5D) await p.locator('#al-stage').screenshot({ path: process.env.SHOT_5D });
      await p.locator('#al-slist input[data-k="cap"]').evaluate(e => { e.value = '고친 글'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(200); const 고침 = await p.textContent('.al-cell .al-cap');
      ok(오류.length === 0 && 처음.join() === '7,1,1' && 처음되 === 글전 && 목록.join() === '1,글만 장면' && 미리.join() === '3초,1,글만 장면' && 고침 === '고친 글', '꾸미기: 글만 있는 장면은 처음 모양으로에도 남음(되돌리기) · 지운 사진은 적용해도 그대로 지워짐 · 3단계 미리보기·5단계 목록에서 보고 고침 ' + JSON.stringify({ 글전, 처음, 처음되, 목록, 미리, 고침 }) + ' ' + 오류.join(' | '));
      await r.c.close(); }
    // [2026-12-27] 꾸미기 편집화면: 고르기·옮기기(안내선)·크기·줄 폭·회전·방향키·페이더·지우기 · 잡는 순간 튀지 않음 · 선택 틀은 결과에 없음 (1x1 그림이라 가로 화면에서 폭 56.25%)
    { const r = await 열기('new.html', 1440, 900), p = r.p, 오류 = r.오류;
      await p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); const r = document.querySelector('input[name="df-type"][value="내자료"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, decodeURIComponent(롱폼)); await p.waitForTimeout(800); await p.evaluate(f => { const m = [...document.querySelectorAll('input[name="df-mdForm"]')].find(x => x.value === f); m.checked = true; m.dispatchEvent(new Event('change', { bubbles: true })); window.__pwGo(1, true); }, decodeURIComponent(롱폼)); await p.waitForTimeout(400);
      await p.setInputFiles('#al-file', [1, 2, 3, 4].map(n => ({ name: n + '.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }))); await p.waitForTimeout(800); await p.locator('#al-compose-open').evaluate(e => e.click()); await p.waitForTimeout(400);
      const 장 = n => p.evaluate(n => { const e = window.RWAlbumEditor.draft().tl.filter(e => e.k === 'sc')[n]; return { p: e.p, pos: e.pos || {}, own: e.own, tt: e.tt }; }, n || 0), 칸 = n => p.locator('#ae-tk .cl[data-s]').nth(n), 상 = s => p.locator(s).first().boundingBox(), 수 = s => p.locator('#ae ' + s).count();
      const E = await 상('#ae-E'), 점 = (x, y) => [E.x + E.width * x / 100, E.y + E.height * y / 100], 누 = (x, y) => p.mouse.click(...점(x, y)), 말 = () => p.textContent('.rwu-toast'), 근 = (a, b, 차) => Math.abs(a - b) <= (차 || 0.6);
      const 끌 = async (잡, dx, dy, 중) => { const h = typeof 잡 === 'string' ? await 상('#ae-K .hn[data-h="' + 잡 + '"]') : null, a = h ? [h.x + h.width / 2, h.y + h.height / 2] : 점(...잡), X = E.width / 100, Y = E.height / 100; await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(a[0] + dx * X / 2, a[1] + dy * Y / 2, { steps: 4 }); await p.mouse.move(a[0] + dx * X, a[1] + dy * Y, { steps: 4 }); const 값 = 중 && await 중(); await p.mouse.up(); return 값; };
      // 고르기·풀기 · 옮기지 않으면 저장한 것이 없다 · 안내선은 끄는 동안만
      await 누(50, 50); const 고 = [await 수('#ae-K .hn'), await 수('#ae-R .bx, #ae-R .hn, #ae-E .bx'), (await 장()).p[0].x === undefined, await p.isVisible('#ae [data-pf="pw"]'), await p.isEnabled('#ae [data-act="erase"]')]; await 누(5, 50); const 풀 = [await 수('#ae-K .hn'), await p.isDisabled('#ae [data-act="erase"]')];
      const 원그림 = await p.locator('#ae-R').innerHTML(), 중그림 = await 끌([50, 50], -17.5, 0, async () => [await 수('#ae-K .gd'), await p.locator('#ae-R').innerHTML() === 원그림]), 옮 = (await 장()).p[0];   // 왼쪽 여백에 붙는다: 4 + 56.25 / 2
      const 붙음 = await 끌([32, 50], 17.5, 0, () => 수('#ae-K .gd')), 가운데 = (await 장()).p[0].x; await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); const 방 = (await 장()).p[0];
      ok(오류.length === 0 && 고.join() === '5,0,true,true,true' && 풀.join() === '0,true' && 중그림.join() === '1,true' && 근(옮.x, 32.13, 0.1) && 옮.y === 50 && 근(옮.w, 56.25, 0.1) && 붙음 === 1 && 가운데 === 50 && 방.x === 51 && 방.y === 51 && await 수('#ae-K .gd') === 0, '꾸미기 편집화면: 고르기·풀기 · 끌면 4% 여백·가운데에 붙고 금색 안내선 · 방향키 1% · 틀은 결과에 없음 ' + JSON.stringify({ 고, 풀, 중그림, 옮, 붙음, 가운데, 방 }) + ' ' + 오류.join(' | '));
      // 크기(모서리·페이더) · 회전(붙기) · Esc 취소 · 타임라인까지 끌면 사진은 제자리, 장면이 옮겨짐
      await 끌('s2', -10, -10 * 16 / 9); const 작 = (await 장()).p[0]; await 끌('r', 12, 8); const 돌 = (await 장()).p[0].r; if (process.env.SHOT_6A) await p.screenshot({ path: process.env.SHOT_6A });
      await p.fill('#ae-fpr', '88'); const 페 = [(await 장()).p[0].r]; await p.locator('#ae-fpr').fill('0'); await p.fill('#ae-fpw', '0'); 페.push((await 장()).p[0].w); await p.fill('#ae-fpw', '-25'); 페.push((await 장()).p[0].w);
      const 중심 = (await 장()).p[0]; await 끌('r', 12, 0); const 돈 = (await 장()).p[0].r; const h = await 상('#ae-K .hn[data-h="r"]'), c = 점(중심.x, 중심.y), 선 = Math.hypot(h.x + h.width / 2 - c[0], h.y + h.height / 2 - c[1]); await p.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await p.mouse.down(); await p.mouse.move(c[0] + 선 * 0.7, c[1] + 선 * 0.7, { steps: 4 }); await p.mouse.move(c[0] + 선, c[1] + 선 * 0.03, { steps: 4 }); await p.mouse.up(); const 직 = (await 장()).p[0].r;
      const 앞 = JSON.stringify((await 장()).p); await p.mouse.move(...c); await p.mouse.down(); await p.mouse.move(c[0] + 60, c[1] + 30, { steps: 4 }); await p.keyboard.press('Escape'); await p.mouse.up(); const 취 = JSON.stringify((await 장()).p) === 앞 && await 수('') !== 0;
      const t = await 칸(2).boundingBox(); await p.mouse.move(...c); await p.mouse.down(); await p.mouse.move(t.x + t.width * 0.8, t.y + t.height / 2, { steps: 8 }); const 끄 = await 수('.drop'); await p.mouse.up(); const 장면 = [끄, JSON.stringify((await 장(2)).p) === 앞, (await 장(0)).p[0].i !== JSON.parse(앞)[0].i];
      ok(오류.length === 0 && 작.w < 50 && 작.w > 25 && 작.x === 51 && 작.b === 옮.b && 돌 > 5 && 돌 < 90 && 페[0] === 88 && 페[1] === 옮.b && 근(페[2], 옮.b / 2, 0.02) && 돈 > 5 && 직 === 90 && 취 && 장면.join() === '1,true,true', '꾸미기 편집화면: 모서리 크기 · 회전(90°에 붙음) · 페이더(가운데 = 원래 크기) · Esc 취소 · 타임라인까지 끌면 장면이 옮겨짐 ' + JSON.stringify({ 작, 돌, 페, 돈, 직, 취, 장면 }) + ' ' + 오류.join(' | '));
      // 지우기: 배치 칸이면 빈 칸이 남고 되돌릴 수 있다 · 「모두 적용」은 옮긴 장면을 따로 바꾼 것으로 센다 · 배치를 누르면 제자리로
      await 칸(0).click(); await p.click('#ae [data-p="lay"]'); await p.click('#ae [data-more="l"]'); await p.click('#ae [data-all="l"]'); const 물 = await p.textContent('.rwu-box h3'); await p.keyboard.press('Escape');
      await p.click('#ae [data-l="pair"]'); await p.waitForTimeout(550); await p.locator('#ae-mg .th').nth(3).dblclick(); await 누(74, 50); await p.keyboard.press('Delete'); const 지 = [(await 장()).p.length, await 수('#ae-E .hole'), await 말()]; await p.click('.rwu-toast button'); const 되 = (await 장()).p.length;
      await 끌([74, 50], -10, 5); const 칸옮 = [(await 장()).p[1].s, await 수('#ae-E .hole')]; await p.click('#ae [data-act="erase"]'); 칸옮.push(await 수('#ae-E .hole')); await p.click('.rwu-toast button'); await p.click('#ae [data-l="pair"]'); const 제 = [(await 장()).p.every(x => x.x === undefined), await 말()];
      ok(오류.length === 0 && 물 === '따로 바꾼 장면이 1개 있습니다' && 지[0] === 1 && 지[1] === 1 && /사진을 지웠어요/.test(지[2]) && 되 === 2 && 칸옮.join() === '1,0,1' && 제[0] && /배치 자리로/.test(제[1]), '꾸미기 편집화면: 지우면 빈 칸이 남고 되돌리기 · 모두 적용이 옮긴 장면을 셈 · 배치를 누르면 제자리 ' + JSON.stringify({ 물, 지, 되, 칸옮, 제 }) + ' ' + 오류.join(' | '));
      // 글자: 잡는 순간 튀지 않음(두 줄 글·옆의 글) · 줄 폭 · 크기 · 회전 · 입력칸의 지우기는 글자만 · 배치를 누르면 제자리
      await 칸(1).click(); await p.click('#ae [data-p="lay"]'); await p.click('#ae [data-l="side"]'); await p.click('#ae [data-p="txt"]'); for (const [w, 글] of [['c', '온 가족이 함께 다녀온 바닷가에서 오래 기억할 하루'], ['t', '우리의 소중한 가을 여행 이야기']]) { await p.click('#ae .sg [data-w="' + w + '"]'); await p.fill('#ae-tv', 글); }
      const 자리 = () => p.evaluate(() => [...document.querySelectorAll('#ae-E .ae-tx[data-k], #ae-E .ae-ul')].map(e => { const b = e.getBoundingClientRect(); return [e.dataset.k || 'u', b.left, b.top, b.width, b.height]; }).sort((a, b) => a[0] < b[0] ? -1 : 1).flatMap(a => a.slice(1))), 전 = await 자리(), 글 = await 상('#ae-E .ae-tx[data-k="t"]');
      await p.mouse.click(글.x + 글.width / 2, 글.y + 글.height / 2); const 글틀 = await 수('#ae-K .hn'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowDown'); const 후 = await 자리(), 튐 = Math.max(...전.map((v, n) => Math.abs(v - 후[n]))); if (process.env.SHOT_6B) await p.screenshot({ path: process.env.SHOT_6B });
      const 폭전 = (await 장(1)).pos.t.w; await 끌('w-', -4, 0); const 폭후 = (await 장(1)).pos.t; await 끌('s2', 4, 4); const 큰 = await 장(1); await p.fill('#ae-ftr', '20'); const 회 = [(await 장(1)).pos.t.r, /rotate\(20deg\)/.test(await p.locator('#ae-R .ae-tx[data-k="t"]').getAttribute('style'))];
      await p.focus('#ae-tv'); await p.keyboard.press('End'); await p.keyboard.press('Backspace'); const 글자만 = (await 장(1)).tt; await p.click('#ae [data-p="lay"]'); await p.click('#ae [data-l="side"]'); const 구 = (await 장(1)).pos.t;
      ok(오류.length === 0 && 글틀 === 7 && 튐 < 0.6 && 근(폭후.w - 폭전, 8) && 큰.own.t.size > 0 && 큰.pos.t.w > 폭후.w && 회.join() === '20,true' && 글자만 === '우리의 소중한 가을 여행 이야' && !구, '꾸미기 편집화면: 글자를 잡는 순간 튀지 않음(줄바꿈·밑줄·옆 글) · 줄 폭 · 크기 · 회전 · 입력칸 지우기는 글자만 · 배치를 누르면 제자리 ' + JSON.stringify({ 글틀, 튐, 폭전, 폭후, 큰: 큰.own.t, 회, 글자만, 구 }) + ' ' + 오류.join(' | '));
      // 타임라인의 글 칸을 누르면 고른 것이 풀린다 · 제자리에 놓아도 오른쪽 칸이 고른 사진에 맞다 · 칸 폭을 바꿔도 틀이 화면에 붙어 있다(세로 화면) · 300% 보다 큰 사진도 튀지 않는다
      const 글2 = await 상('#ae-E .ae-tx[data-k="t"]'); await p.mouse.click(글2.x + 글2.width / 2, 글2.y + 글2.height / 2); await p.locator('#ae .tr .cl.s.c').nth(1).click(); const 줄 = [await 수('#ae-K .hn'), await p.isDisabled('#ae [data-act="erase"]')];
      await 칸(0).click(); await p.click('#ae [data-p="style"]'); const 첫 = await 칸(0).boundingBox(), 옛순 = (await 장()).p[0].i; await p.mouse.move(...점(25, 50)); await p.mouse.down(); await p.mouse.move(첫.x + 첫.width * 0.2, 첫.y + 첫.height / 2, { steps: 8 }); await p.mouse.up(); const 제자리 = [(await 장()).p[0].i === 옛순, await 수('#ae-K .hn'), await 수('[data-pf="pw"]')];
      await p.click('#ae [data-act="close"]'); if (await p.locator('.rwu-box').count()) await p.click('.rwu-box [data-a="1"]'); await p.evaluate(() => { const m = [...document.querySelectorAll('input[name="df-mdForm"]')].find(x => x.value === '쇼츠'); m.checked = true; m.dispatchEvent(new Event('change', { bubbles: true })); });
      const 넓은 = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1000; c.getContext('2d').fillRect(0, 0, 1920, 1000); return c.toDataURL('image/png').split(',')[1]; }); await p.setInputFiles('#al-file', [{ name: 'w.png', mimeType: 'image/png', buffer: Buffer.from(넓은, 'base64') }]); await p.waitForTimeout(600); await p.locator('#al-compose-open').evaluate(e => e.click()); await p.waitForTimeout(400);
      const 끝 = await p.locator('#ae-tk .cl[data-s]').count() - 1; await 칸(끝).click(); await p.click('#ae [data-p="lay"]'); await p.click('#ae [data-l="full"]'); const 세 = await 상('#ae-E'); await p.mouse.click(세.x + 세.width / 2, 세.y + 세.height / 2); await p.keyboard.press('ArrowRight'); const 큰b = (await 장(끝)).p[0]; await p.fill('#ae-fpw', '0'); await p.fill('#ae-fpw', '10'); await p.fill('#ae-fpw', '0'); const 큰w = (await 장(끝)).p[0].w;
      const 어긋 = () => p.evaluate(() => { const a = document.querySelector('#ae-E').getBoundingClientRect(), b = document.querySelector('#ae-K').getBoundingClientRect(); return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.width - b.width)); }), 핸 = await 상('#ae [data-sz="ml"]'); await p.mouse.move(핸.x + 6, 핸.y + 20); await p.mouse.down(); await p.mouse.move(핸.x + 126, 핸.y + 20, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(200); const 틀차 = [(await 상('#ae-E')).x !== 세.x, await 어긋() < 1];
      ok(오류.length === 0 && 줄.join() === '0,true' && 제자리.join() === 'true,5,1' && 큰b.b === 100 && 큰w === 큰b.b && 틀차.join() === 'true,true', '꾸미기 편집화면: 타임라인을 누르면 선택이 풀림 · 제자리에 놓아도 오른쪽 칸이 맞음 · 칸 폭을 바꿔도 틀이 붙어 있음 · 꽉 채우기 사진은 옮겨도 잘리지 않는 크기 ' + JSON.stringify({ 줄, 제자리, 큰b, 큰w, 틀차 }) + ' ' + 오류.join(' | '));
      // [2026-12-27] 글자 넣기 · 밑줄: 가운데에 생김 · 내용·밑줄·옮기기·지우기·되돌리기 · 결과에도 보임 · 「모두 적용」은 추가한 글끼리
      { await 칸(0).click(); await p.click('#ae [data-act="addtext"]'); await p.fill('#ae-tv', '2026 가을'); await p.click('#ae [data-u="1"]');
        const 글 = async () => (await p.evaluate(() => window.RWAlbumEditor.draft().tl.filter(e => e.k === 'sc')[0].add || []));
        const 처 = (await 글())[0], 보임 = [await 수('#ae-E .ae-tx[data-k="' + 처.id + '"]'), await 수('#ae-R .ae-tx[data-k="' + 처.id + '"]'), await p.$eval('#ae-E .ae-tx[data-k="' + 처.id + '"]', e => getComputedStyle(e).textDecorationLine)];
        const b = await 상('#ae-E .ae-tx[data-k="' + 처.id + '"]'); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2 + 120, { steps: 5 }); await p.mouse.up();
        const 옮 = (await 글())[0].y; if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
        await p.keyboard.press('Delete'); const 지 = (await 글()).length; await p.click('.rwu-toast button'); const 살 = (await 글()).length;
        await 칸(1).click(); await p.click('#ae [data-act="addtext"]'); await p.locator('#ae [data-f="주아체"]').click(); await p.click('#ae [data-all="font"]'); const 글꼴 = (await 글())[0].font;
        ok(오류.length === 0 && 처.tx === '2026 가을' && 처.u === 1 && 보임.join() === '1,1,underline' && 옮 > 60 && 지 === 0 && 살 === 1 && 글꼴 === '주아체', '꾸미기 편집화면: 글자 넣기·밑줄·옮기기·지우기·되돌리기·모두 적용 ' + JSON.stringify({ 처, 보임, 옮, 지, 살, 글꼴 }) + ' ' + 오류.join(' | ')); }
      // [2026-12-27] 되돌리기·다시 실행(단추·Ctrl+Z) · 접기(타임라인이 오른쪽 끝까지) · 6단계 카드가 영상 모양을 따름
      { const 글수 = () => p.locator('#ae-E .ae-tx').count(), 쉼 = () => p.waitForTimeout(200); await 칸(0).click(); await 쉼(); const 전 = await 글수();
        await p.click('#ae [data-act="addtext"]'); await 쉼(); await p.click('#ae [data-act="addtext"]'); await 쉼();
        await p.click('#ae [data-act="undo"]'); await p.click('#ae [data-act="undo"]'); const 뒤 = await 글수(); await p.click('#ae [data-act="redo"]'); const 다시 = await 글수();
        await p.click('#ae [data-p="style"]'); await p.keyboard.press('Control+z'); const 키 = await 글수();
        await 칸(0).click(); await p.click('#ae [data-act="addtext"]'); await 쉼(); await p.locator('#ae-tv').fill(''); await p.locator('#ae-tv').pressSequentially('겨울 바다', { delay: 40 }); await p.waitForTimeout(900);
        await p.click('#ae [data-act="undo"]'); const 친 = [await 글수(), await p.locator('#ae-E .ae-tx').filter({ hasText: '겨울' }).count()]; await p.click('#ae [data-act="undo"]'); ok(친[0] === 전 + 1 && 친[1] === 0 && await 글수() === 전, '꾸미기: 친 글은 한 단계로 되돌림 ' + 친.join());
      { const 줄 = () => p.evaluate(() => { const t = document.querySelector('#ae .tl'), a = [...t.querySelectorAll('.tlg > .n')], r = a[1].getBoundingClientRect(); return { 틈: t.getBoundingClientRect().bottom - a[a.length - 1].getBoundingClientRect().bottom, h: a.map(x => x.offsetHeight), x: r.right + 200, y: r.top }; });
        await p.locator('#ae .sz.h').dblclick(); const 전 = await 줄(); await p.mouse.move(전.x, 전.y); await p.mouse.down(); await p.mouse.move(전.x, 전.y - 25, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(150); const 후 = await 줄(); await p.mouse.dblclick(후.x, 후.y); await p.waitForTimeout(150);
        ok(Math.abs(전.틈) <= 2 && 후.h[0] < 전.h[0] - 10 && 후.h[1] > 전.h[1] + 10 && Math.abs((await 줄()).h[0] - 전.h[0]) <= 2, '꾸미기 타임라인: 음악 줄이 바닥에 · 선 끌기 · 두 번 누르면 원래 ' + 전.틈 + ' ' + 전.h.join('/') + ' → ' + 후.h.join('/')); }
        const 폭 = () => p.evaluate(() => Math.round(document.querySelector('#ae .tl').getBoundingClientRect().right));
        const 펼 = await 폭(); await p.click('#ae [data-act="fold"]'); const 접 = await 폭(), W = await p.evaluate(() => innerWidth); await p.click('#ae [data-act="fold"]');
        ok(뒤 === 전 && 다시 === 전 + 1 && 키 === 전 && 펼 < W - 100 && 접 >= W - 1 && await 폭() === 펼, '꾸미기: 되돌리기·다시 실행·Ctrl+Z · 접으면 타임라인이 오른쪽 끝까지 ' + [전, 뒤, 다시, 키, 펼, 접].join()); }
      await r.c.close(); }
    // [2026-12-20] 분위기 영상 구성: 그림(고정)·음악·자막·음성 체크 4개 · 내 목소리를 고르면 자막 비활성 · [2026-12-20] 분위기·야담도 쇼츠와 같은 7단계(종류·화면·길이·구성·소리·대본·꾸미기·확인): 영상 구성은 3단계, 내 목소리 칸은 4단계, 읽을 대본은 5단계
    // [2026-12-20] 2단계 길이를 건드리지 않아도(기본 30초 표시값) 대본 만들기로 목표 길이가 넘어간다(전에는 다른 블록의 함수를 못 찾아 0이었다)
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen('쇼츠'); }); await p.waitForTimeout(900);
    { const 값 = await p.evaluate(() => ({ 칸: (document.getElementById('df-gnLen') || {}).value, 목표: window.__rwGenTargetSec('쇼츠'), 롱폼: window.__rwGenTargetSec('롱폼') }));
      ok(Number(값.칸) > 0 && 값.목표 === Number(값.칸) && 값.롱폼 === 180, '대본 만들기 목표 길이: 길이 칸을 안 눌러도 칸의 초(기본값)·롱폼 3분이 넘어감 ' + JSON.stringify(값)); }
    await c.close();
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoMood(); }); await p.waitForTimeout(700);
    const 다음 = async () => { await p.evaluate(() => document.querySelector('.pw-next').click()); await p.waitForTimeout(450); }, 보임 = id => p.evaluate(i => { const e = document.getElementById(i); return !!(e && e.offsetParent); }, id);
    await p.waitForTimeout(100); ok((await p.locator('.pw-fr').count()) === 7 && (await p.locator('.pw-st b').allInnerTexts()).join('|') === '종류|화면·길이|구성|소리|대본|꾸미기|확인', '분위기 영상: 단계 7개(종류·화면·길이·구성·소리·대본·꾸미기·확인)');
    await 다음(); ok(await 보임('mo-lenauto') && !(await 보임('df-comp-field')), '분위기 화면·길이(2단계): 음성·자막 구성이면 길이는 대본에 맞춘다는 안내만, 영상 구성은 다음 단계');
    await 다음();
    await p.evaluate(() => window.__pwGo('L', true)); await p.waitForTimeout(300);
    ok(await 보임('df-ck-music') && await p.isDisabled('#df-ck-pic') && await p.isChecked('#df-ck-pic') && !(await p.isDisabled('#df-ck-sub')), '분위기 구성(3단계): 그림 고정 + 음악·자막·음성 체크 4개');
    await p.evaluate(() => window.__pwGo(1, true)); await p.waitForTimeout(300);
    const 사진칸 = await p.evaluate(() => [!!document.querySelector('#df-myphoto-field #df-photo-up .mm-pick'), [...document.querySelectorAll('input[name="df-img"]')].filter(r => r.closest('label').offsetParent).map(r => r.value).join()]);
    ok(사진칸.join('|') === 'true|무료사진,AI', '분위기 영상: 사진 올리기는 2단계 「내 사진」 카드, 그 아래 그림 방식은 실제 사진·AI 두 가지 ' + JSON.stringify(사진칸));
    // [12-30] 배경 고르기: 누르면 「내 사진」에 들어가고 다시 누르면 빠짐, 배경만이면 권리 확인 칸 숨김
    ok(!(await 보임('df-bg-field')), '분위기 준비 배경: 관리자가 아니면 「배경 고르기」를 숨김');
    { const 수 = () => p.locator('#df-photo-up .mm-au-li').count(), 첫 = '#df-bg-grid [data-bg="rain-yard"]'; await p.locator(첫).evaluate(e => e.click()); await p.waitForTimeout(700); const 넣음 = await 수(), 숨김 = await p.evaluate(() => document.getElementById('df-photoRights').closest('label').style.display === 'none'); await p.locator(첫).evaluate(e => e.click()); await p.waitForTimeout(300); ok(넣음 === 1 && 숨김 && await 수() === 0, '분위기 배경 고르기: 넣고 빼기 ' + [넣음, 숨김, await 수()].join(' / ')); }
    { const 보냄 = []; const 주소 = /upload-api\.modal\.run\/sign/, 답 = (rt, body) => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'PUT,POST,OPTIONS' }, body: JSON.stringify(body) }), 받기 = rt => { if (rt.request().method() !== 'POST') return 답(rt, {}); const fs_ = rt.request().postDataJSON().files; 보냄.push(...fs_.map(f => f.bg)); 답(rt, { ok: true, files: fs_.map(() => ({ putUrl: 'https://put.test/bg', readUrl: 'https://x.backblazeb2.com/b/uploads/a1/20261230/abcdefghijklmnopqrstuvwx.jpg', contentType: 'image/jpeg' })) }); }; await p.route(주소, 받기); await p.route(/put\.test/, rt => 답(rt, {}));
      await p.route(/webhook\/my-points/, rt => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: '{"ok":true,"balance":100,"isAdmin":true}' }));
      await p.evaluate(() => { window.RWConsent.has = () => true; window.handleGoogleSignIn({ credential: 'x.' + btoa(JSON.stringify({ exp: 4e9, email: 't@t.t', name: 't' })) + '.y' }); }); await p.waitForTimeout(500);   // [2026-12-30] 보슬비: 켜면 같은 배경을 -drizzle 이름으로 다시 올린다
      ok(await p.evaluate(() => !document.getElementById('df-bg-field').classList.contains('df-hide')), '분위기 준비 배경: 관리자에게는 「배경 고르기」가 보임');
      const 누름 = async s => { await p.locator(s).evaluate(e => e.click()); await p.waitForTimeout(900); }, 비 = () => p.evaluate(() => { const b = document.getElementById('df-bg-rain'); return !b.classList.contains('df-hide'); });
      await 누름('#df-bg-grid [data-bg="rain-yard"]'); const 보임 = await 비(); await 누름('#df-bg-rain'); const 켬 = await p.getAttribute('#df-bg-rain', 'aria-pressed'), 수 = await p.locator('#df-photo-up .mm-au-li').count(); await 누름('#df-bg-rain'); await 누름('#df-bg-grid [data-bg="rain-yard"]');
      ok(보임 && 켬 === 'true' && 수 === 1 && !(await 비()) && 보냄.join() === 'rain-yard,rain-yard-drizzle,rain-yard', '분위기 배경 보슬비: 켜고 끄기 ' + [보임, 켬, 수, 보냄.join()].join(' / ')); await p.unroute(주소, 받기); }
    // [12-23] 움직이는 그림: 체험·기능 닫힘에서는 카드가 없고, 정식 + 기능공개 '분위기움직임' 에서 고르면 그림 방식 AI·장면 수 칸
    { const 상태 = await p.evaluate(() => [...document.querySelectorAll('#df-mm-card')].map(c => [c.hidden, c.style.display, !!c.offsetParent, !!(window.RWFlags && window.RWFlags.has('분위기움직임'))])); ok(상태.length === 1 && !상태[0][2], '움직이는 그림: 열리지 않은 계정에는 카드 없음 ' + JSON.stringify(상태)); }
    { const m = await 열기('new.html?mode=paid', 1280, 900), q = m.p;
      await q.evaluate(() => { window.RWFlags = { has: () => true }; document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoMood(); }); await q.waitForTimeout(700);
      await q.evaluate(() => { document.dispatchEvent(new Event('rw-flags')); window.__pwGo(1, true); }); await q.waitForTimeout(300);
      const 값 = await q.evaluate(() => { const c = document.getElementById('df-mm-card'), i = c.querySelector('input'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true }));
        return { 보임: !!c.offsetParent, 그림: document.querySelector('input[name="df-img"]:checked').value, 칸: !document.getElementById('df-mm-field').hidden }; });
      ok(값.보임 && 값.그림 === 'AI' && 값.칸 && m.오류.length === 0, '움직이는 그림: 정식에서 고르면 AI 그림 · 장면 수 칸 ' + JSON.stringify(값));
      await m.c.close(); }
    await p.setInputFiles('#df-photo-up .mm-file', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await p.waitForTimeout(700);
    await p.setInputFiles('#df-photo-up .mm-file', { name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEElEQVR42mP8z8AARAwQCgAfGAL9ZVB6aQAAAABJRU5ErkJggg==', 'base64') }); await p.waitForTimeout(700);
    // [2026-12-30] 화면 효과: 분위기 영상 꾸미기에서 장면마다 고름 · FX 줄 · 미리보기 겹 · 전체 적용 · × 로 빼기
    { await p.locator('#sl-compose-open').evaluate(e => e.click()); await p.waitForTimeout(700);
      const 수 = s => p.locator(s).count(), 카 = await 수('.cz-fx-card'), 처음 = await 수('.cz-t-fx');
      const 막힘 = await Promise.all(['눈', '비', '보슬비', '안개'].map(k => p.isDisabled('.cz-fx-card[data-fx="' + k + '"]')));
      ok(막힘.join() === 'true,true,true,false', '화면 효과: 실외 확인이 안 된 사진은 눈·비·보슬비를 고를 수 없음 ' + 막힘.join());
      await p.locator('.cz-fx-card[data-fx="안개"]').evaluate(e => e.click()); await p.waitForTimeout(400);
      const 하나 = [await 수('.cz-t-fx'), await 수('.cz-pane-e .cz-fx video'), await p.getAttribute('.cz-fx-card[data-fx="안개"]', 'aria-pressed')];
      await p.getByRole('button', { name: '전체 장면에 적용' }).evaluate(e => e.click()); await p.waitForTimeout(400); const 다 = await 수('.cz-t-fx'); if (process.env.SHOT_FX) await p.screenshot({ path: process.env.SHOT_FX });
      await p.locator('.cz-fx-x').first().evaluate(e => e.click()); await p.waitForTimeout(300); const 뺌 = [await 수('.cz-t-fx'), await 수('.cz-pane-e .cz-fx video')];
      ok(오류.length === 0 && 카 === 9 && 처음 === 0 && 하나.join() === '1,1,true' && 다 === 2 && 뺌.join() === '1,0', '분위기 화면 효과: 카드 9개·FX 줄·미리보기·전체 적용·빼기 ' + JSON.stringify({ 카, 처음, 하나, 다, 뺌 }) + ' ' + 오류.join(' | '));
      await p.locator('.cz-fx-x').first().evaluate(e => e.click()); await p.keyboard.press('Escape'); await p.waitForTimeout(300); if (await p.locator('.cz-tl').count()) { await p.locator('#sl-compose-open').evaluate(e => e.click()).catch(() => {}); }
      // [12-31] 불빛 숨쉬기: 누르기 → 편집 화면 클릭 → 표시·미리보기, × 로 빼기
      await p.locator('#sl-compose-open').evaluate(e => e.click()); await p.waitForTimeout(700);
      await p.locator('.cz-lamp-btn').evaluate(e => e.click()); await p.waitForTimeout(400); await p.locator('.cz-lamp-pick').click({ position: { x: 40, y: 30 } }); await p.waitForTimeout(400);
      const 불 = [await 수('.cz-pane-e .cz-lamp i'), await 수('.cz-lamp-x')]; await p.locator('.cz-lamp-x').click(); await p.waitForTimeout(400); 불.push(await 수('.cz-pane-e .cz-lamp i'));
      ok(오류.length === 0 && 불.join() === '1,1,0', '불빛 숨쉬기: 눌러서 넣고 × 로 빼기 ' + 불.join() + ' ' + 오류.join(' | ')); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
      await p.evaluate(() => { document.querySelector('#df-photo-up .mm-au-li').__it.file.rwBg = 'water-sea'; }); await p.locator('#sl-compose-open').evaluate(e => e.click()); await p.waitForTimeout(700);
      ok(!(await p.isDisabled('.cz-fx-card[data-fx="눈"]')), '화면 효과: 실외 배경에는 눈을 고를 수 있음'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
    { const 칸 = await p.evaluate(() => { const li = [...document.querySelectorAll('#df-photo-up .mm-au-li')], a = li[0].getBoundingClientRect(), b = li[1].getBoundingClientRect(); return [Math.abs(a.top - b.top) < 2, !!document.querySelector('#df-photo-up .mm-au-more'), document.getElementById('df-myphoto-n').textContent, !!document.querySelector('#df-myphoto-add')]; }); ok(칸[0] && 칸[1] && 칸[2] === '2 / 100장' && 칸[3], '내 사진 카드: 3칸 배열·더 넣기·장수·올리기 버튼 ' + JSON.stringify(칸));   if (process.env.SHOT) await p.locator('#df-myphoto-field').screenshot({ path: process.env.SHOT }); }
  // 읽는 글이 있으면 서버가 간격을 쓰지 않으므로 막대도 없다 → 음악만 구성으로 바꾸고 확인
  const 켠것 = await p.evaluate(() => ['df-ck-voice', 'df-ck-sub'].filter(i => { const e = document.getElementById(i); if (e.checked) { e.click(); return true; } return false; })); await p.waitForTimeout(400);
  { const r = await p.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 250)); const s = document.querySelector('input[name="df-smode"][value="전환"]'); s.click(); await w(); const bar = document.getElementById('df-photo-bar'), 글 = bar.textContent, 열림 = window.__rwPhotoGate(() => {}); const d = document.getElementById('df-photo-gate'), 창 = d ? d.querySelector('h2').textContent + '/' + d.querySelectorAll('.pg-c').length : ''; if (d) d.querySelector('.pg-x').click(); document.querySelector('input[name="df-smode"][value="숨쉬기"]').click(); await w(); return [!bar.hidden || /부족/.test(글), 열림, 창]; }); ok(r[0] && r[1] && /부족해요\/\d/.test(r[2]), '내 사진: 전환이면 막대·부족 안내 창 ' + JSON.stringify(r)); }
  await p.evaluate(ids => ids.reverse().forEach(i => document.getElementById(i).click()), 켠것); await p.waitForTimeout(400);

    { const 순서 = () => p.evaluate(() => [...document.querySelectorAll('#df-photo-up .mm-au-li b')].map(b => b.textContent).join());
      const 전 = await 순서(); await p.click('#df-photo-up .mm-au-li:nth-child(2) .pimg-up'); const 후 = await 순서();
      const h = await p.locator('#df-photo-up .mm-au-li:nth-child(1) .pimg-grip').boundingBox(), t = await p.locator('#df-photo-up .mm-au-li:nth-child(2)').boundingBox();
      await p.mouse.move(h.x + h.width / 2, h.y + h.height / 2); await p.mouse.down(); await p.mouse.move(t.x + t.width - 4, t.y + t.height / 2, { steps: 8 }); await p.mouse.up();
      const 끈뒤 = await 순서(); ok(전 === 'a.png,b.png' && 후 === 'b.png,a.png' && 끈뒤 === 'a.png,b.png', '분위기 2단계 내 사진: ▲▼ 와 끌기로 순서 바꾸기 ' + [전, 후, 끈뒤].join(' → '));
      // [2026-12-22] 꾸미기: 내 사진마다 움직임·전환, 2단계에서 순서를 바꾸면 설정도 따라감
      await p.waitForTimeout(600);
      const 고름 = () => p.evaluate(() => [...document.querySelectorAll('select[aria-label="움직임"], select[aria-label="장면 전환"]')].map(s => s.value).join());
      const 열기꾸 = async () => { await p.evaluate(() => document.getElementById('sl-compose-open').click()); await p.waitForTimeout(900); };
      await 열기꾸(); const 창제목 = await p.textContent('#cz-title'); await p.click('button.cz-main:has-text("저장 후 나가기")'); await p.waitForTimeout(300); ok(창제목 === '영상 꾸미기', '꾸미기 창 제목: ' + 창제목);
      const 제목옆 = await p.evaluate(() => getComputedStyle(document.querySelector('.direct-form-inner .df-head h2'), '::after').content); ok(제목옆 === '"분위기 영상"', '「직접 설정하기」 옆에 영상 종류: ' + 제목옆);
      const 적용 = async () => { await p.click('button.cz-main:has-text("저장 후 나가기")'); await p.waitForTimeout(300); };
      await 열기꾸(); await p.selectOption('select[aria-label="움직임"]', '줌인'); await p.selectOption('select[aria-label="장면 전환"]', '컷'); const 처음 = await 고름(); await 적용();
      await p.evaluate(() => document.querySelector('#df-photo-up .mm-au-li:nth-child(2) .pimg-up').click()); await p.waitForTimeout(200);
      await 열기꾸(); const 첫장 = await 고름(); await p.click('.cz-t-clip:nth-of-type(2)').catch(() => {}); await p.waitForTimeout(300); const 둘째 = await 고름(); await 적용();
      await p.evaluate(() => document.querySelector('#df-photo-up .mm-au-li:nth-child(2) .pimg-up').click()); await p.waitForTimeout(200);
      ok(처음 === '줌인,컷' && 첫장 === ',' && 둘째 === '줌인', '분위기 꾸미기: 사진별 움직임·전환, 순서를 바꾸면 설정이 따라감 ' + [처음, 첫장, 둘째].join(' / '));
      // [2026-12-22] 꾸미기: 내 사진 크기·위치도 고를 수 있고 다시 열어도 남는다
      const 크기 = 'input[aria-label="크기 (가운데가 기본)"]';
      await 열기꾸(); await p.locator(크기).evaluate(e => { e.value = '20'; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }); await 적용();
      await 열기꾸(); const 남은크기 = await p.inputValue(크기); await p.locator(크기).evaluate(e => { e.value = '0'; e.dispatchEvent(new Event('input')); e.dispatchEvent(new Event('change')); }); await 적용(); ok(남은크기 === '20', '분위기 꾸미기: 내 사진 크기·위치 ' + 남은크기);
      // [2026-12-22] 꾸미기 「파일 → 내 미디어」 = 2단계 「내 사진」에 추가
      await 열기꾸(); const 전수 = await p.locator('.cz-wb-t').count(); await p.click('.cz-fm-b'); const 메뉴 = await p.evaluate(() => [...document.querySelectorAll('.cz-fm-i')].map(b => b.textContent.trim() + (b.disabled ? '!' : '')).join());
      const [고르개] = await Promise.all([p.waitForEvent('filechooser', { timeout: 5000 }), p.locator('.cz-fm-i').first().click()]);
      await 고르개.setFiles({ name: 'c.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWmLJwAAAABJRU5ErkJggg==', 'base64') }); await p.waitForTimeout(900);
      const 후수 = await p.locator('.cz-wb-t').count(), 단계수 = await p.locator('#df-photo-up .mm-au-li').count(), 조각수 = await p.locator('.cz-t-clip').count();
      await p.click('button.cz-main:has-text("저장 후 나가기")'); await p.waitForTimeout(300);
      ok(메뉴 === '내 미디어,처음 모양으로,저장 후 나가기' && 후수 === 전수 + 1 && 단계수 === 후수 && 조각수 === 후수, '분위기 꾸미기 「내 미디어」: 2단계 내 사진에 추가되고 타임라인에 보임 ' + [메뉴, 전수, 후수, 단계수, 조각수].join(' / '));
      await p.locator('#df-photo-up .mm-au-li').last().locator('.mm-au-x').click(); await p.waitForTimeout(200);
      // [2026-12-22] 「글자」 페이지(글꼴·읽는 글자 효과). 음악만 쓰는 분위기 영상은 자막·글자 페이지 없음
      const 쪽 = () => p.evaluate(() => [...document.querySelectorAll('.cz-page')].map(b => b.dataset.k).join());
      const 말 = v => p.evaluate(v => document.querySelector(`input[name="df-nar"][value="${v}"]`).click(), v);
      const 닫기 = () => p.click('button.cz-main:has-text("저장 후 나가기")').then(() => p.waitForTimeout(300));
      const 원말 = await p.evaluate(() => document.querySelector('input[name="df-nar"]:checked')?.value || '없음');
      await 말('없음'); await p.waitForTimeout(300); await 열기꾸(); const 음악만 = await 쪽(); await 닫기();
      await 말('글자'); await p.waitForTimeout(300); await 열기꾸(); const 글있음 = await 쪽();
      await p.click('.cz-page[data-k="글자"]'); const 글꼴보임 = await p.locator('.cz-card[data-tab="글자"]').isVisible();
      await p.click('.cz-page[data-k="자막"]'); const 자막쪽 = await p.locator('.cz-card[data-tab="글자"]').isVisible();
      await 닫기(); await 말(원말); await p.waitForTimeout(300);
      ok(!음악만.includes('자막') && !음악만.includes('글자') && 글있음.includes('자막,글자') && 글꼴보임 && !자막쪽, '꾸미기 「글자」 페이지: 글꼴·읽는 효과, 음악만이면 자막·글자 없음 ' + 음악만 + ' / ' + 글있음);
      await p.click('#df-photo-up .mm-au-li:nth-child(2) .mm-au-x'); await p.waitForTimeout(200); }
    ok(await p.isChecked('input[name="df-img"][value="내사진"]') && await 보임('df-img-mine') && !(await p.locator('input[name="df-img"][value="AI"]').isVisible()), '분위기 그림 방식: 사진을 올리면 내 사진으로 정해지고 고르는 칸은 닫힘');
    const 장수 = await p.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 300)), v = id => document.getElementById(id); document.querySelector('input[name="df-purpose"][value="기념·축하"]').click(); await w(); const a = [v('df-lt-m').value, v('df-want-n').value, v('df-want-note').textContent.includes('지금')]; document.querySelector('[data-want="-1"]').click(); a.push(v('df-want-n').value); document.querySelector('input[name="df-purpose"][value="힐링·수면"]').click(); await w(); a.push(v('df-lt-h').value); return a; });
    ok(장수[0] === '3' && +장수[1] === 36 && 장수[2] && +장수[3] === 35 && 장수[4] === '1', '분위기 2단계: 쓰임새 「기념·축하」면 3분·36장 추천, −/+ 로 조절, 힐링으로 되돌리면 1시간 ' + JSON.stringify(장수));
    const 화풍 = await p.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 300)), 칸 = document.getElementById('df-mart-field'), 누름 = v => document.querySelector(`input[name="df-img"][value="${v}"]`).click(); const a = [getComputedStyle(칸).display]; 누름('AI'); window.__pwGo('L', true); await w(); a.push(getComputedStyle(칸).display + '/' + 칸.dataset.pw, document.querySelector('input[name="df-mart"]:checked').value, String(칸.querySelectorAll('input').length)); window.__pwGo(1, true); await w(); 누름('무료사진'); await w(); return a.join(); });
    ok(/^none,(block|flex|grid)\/3,,4$/.test(화풍), '분위기 화풍: 3단계에서 AI 그림을 고를 때만 보이고 기본은 실사 사진 ' + 화풍);
    ok(await p.evaluate(() => ['df-smode', 'df-img'].every(n => document.querySelector(`input[name="${n}"]`).closest('[data-pw]').dataset.pw === '2') && !document.querySelector('input[name="df-tier"]')), '분위기: 화면 움직임·그림 방식은 2단계, 품질 등급 선택은 없음');
    await p.evaluate(() => document.querySelector('#df-photo-up .mm-au-x').click()); await p.waitForTimeout(300);
    const 소리배치 = await p.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 300)), v = id => document.getElementById(id), 안 = id => !!v(id).closest('.df-voicesec'), ck = v('df-ck-voice'); const was = ck.checked; if (!was) ck.click(); await w(); const a = [안('df-mo-tone'), 안('df-snd-field')]; ck.click(); await w(); a.push(안('df-mo-tone'), 안('df-snd-field'), !!v('df-mo-tone').closest('#df-mvoice-wrap')); if (was) ck.click(); await w(); return a.join(); });
    ok(소리배치 === 'true,true,false,false,true', '분위기 4단계: 음성이면 목소리 분위기·배경 소리가 말 속도 아래(쇼츠 구성), 음성을 끄면 원래 자리 ' + 소리배치);
    const 쇼츠소리 = await p.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 300)), v = id => document.getElementById(id), ck = v('df-ck-voice'), m = v('df-ck-music'), was = [ck.checked, m.checked]; if (!ck.checked) ck.click(); await w(); const a = [[...document.querySelectorAll('input[name="df-mtone"]')].map(r => r.value).join()]; document.querySelector('input[name="df-mbgm"][value="끄기"]').click(); await w(); a.push(m.checked, v('df-snd-field').classList.contains('df-hide'), v('df-sound-group').classList.contains('df-hide'), v('df-sp-없음').classList.contains('df-hide'), document.querySelector('input[name="df-sound"]:checked').value); document.querySelector('input[name="df-mbgm"][value="넣기"]').click(); await w(); a.push(m.checked, v('df-sound-group').classList.contains('df-hide'), document.querySelector('input[name="df-sound"]:checked').value); if (m.checked !== was[1]) m.click(); if (ck.checked !== was[0]) ck.click(); await w(); return a.join('|'); });
    ok(쇼츠소리 === '보통,기쁘게,따뜻하게,차분하게,슬프게|false|false|true|true|없음|true|false|자동', '분위기 4단계: 목소리 분위기 5장(쇼츠와 같음) · 배경음악 넣기/넣지 않기가 3단계 「음악」 체크와 같이 움직임 ' + 쇼츠소리);
    ok(await p.isChecked('input[name="df-img"][value="무료사진"]') && !(await 보임('df-img-mine')) && await p.locator('input[name="df-img"][value="AI"]').isVisible(), '분위기 그림 방식: 사진을 모두 빼면 원래 방식으로 돌아옴');
    await p.evaluate(() => window.__pwGo('L', true)); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const y = ['pic', 'music', 'sub', 'voice'].map(k => Math.round(document.getElementById('df-ck-' + k).closest('label').getBoundingClientRect().top)); return new Set(y).size === 1; }) && (await p.locator('#df-comp-list .cmb-row').count()) === 8 && (await p.locator('#df-comp-list .cmb-row.on').count()) === 1 && /그림/.test(await p.innerText('#df-comp-chips')) && (await p.innerText('#df-comp-res')).length > 10, '분위기 구성: 한 줄에 4개 + 현재 선택 설명 + 8가지 조합 목록(현재 1개 표시)');
    await p.evaluate(() => document.querySelector('input[name="df-vtype"][value="내목소리"]').click()); await p.waitForTimeout(200);
    ok((await p.locator('#df-comp-field .cmb-card').count()) === 2 && !(await p.evaluate(() => document.getElementById('df-comp-all').open)), '분위기 구성: 종류 선택·구성 결과 카드 2개, 조합 목록은 접힌 채 시작');
    ok(await p.isDisabled('#df-ck-sub') && !(await p.isChecked('#df-ck-sub')) && /자막은 쓸 수 없어요/.test(await p.innerText('#df-comp-why')), '분위기 구성: 내 목소리를 고르면 자막 비활성 + 이유 한 줄');
    await p.evaluate(() => { const u = document.getElementById('df-voiceUrl'); u.value = 'https://drive.google.com/file/d/1234567890abcdefg/view'; document.getElementById('df-voiceRights').checked = true; const t = document.getElementById('df-topic'); t.value = '비 오는 밤'; t.dispatchEvent(new Event('input', { bubbles: true })); });
    await 다음(); ok(await 보임('df-nar-own-field') && !(await 보임('df-nar-script-field')), '분위기 소리(4단계): 내 목소리 칸 보임, 읽을 대본 칸은 아직 아님');
    ok(await 보임('df-voice-up') && (await p.$('#df-voice-up .mm-pick')) !== null && /MP3·WAV·M4A/.test(await p.innerText('#df-voice-up .mm-hint')), '분위기 소리(4단계): 내 목소리 "내 컴퓨터에서 올리기" 버튼 + 소리 형식(MP3·WAV·M4A) 안내');
    await p.evaluate(() => document.querySelector('input[name="df-sound"][value="내음악"]').click()); await p.waitForTimeout(150);
    ok(await 보임('df-music-up') && (await p.$('#df-music-up .mm-pick')) !== null, '분위기 소리(4단계): 내 음악 "내 컴퓨터에서 올리기" 버튼');
    await p.evaluate(() => document.querySelector('input[name="df-sound"][value="자동"]').click()); await p.waitForTimeout(150);   // 다음 확인에 영향 없게 되돌린다
    await p.evaluate(() => document.querySelector('.pw-prev').click()); await p.waitForTimeout(450);
    await p.evaluate(() => { document.querySelector('input[name="df-vtype"][value="AI"]').click(); document.getElementById('df-ck-sub').click(); }); await p.waitForTimeout(200);
    await 다음(); await 다음(); ok(await 보임('df-gen-script-card') && !(await 보임('df-nar-own-field')), '분위기 대본(5단계): AI 음성+자막이면 대본 카드 보임');
    ok(await p.evaluate(() => { const t = document.getElementById('df-topic'), 칸 = () => t.placeholder, 고름 = v => document.querySelector('input[name="df-purpose"][value="' + v + '"]').click(), 처음 = 칸(); 고름('기념·축하'); const 축하 = 칸(); 고름('추모·회고'); const 추모 = 칸(); 고름('힐링·수면'); return !document.getElementById('df-ex-chips') && /빗소리/.test(처음) && /생신/.test(축하) && /할머니/.test(추모) && 칸() === 처음; }), '분위기 대본(5단계): 예시 버튼 없이 「이야기·분위기」 칸 안에 쓰임새별 짧은 예·긴 예');
    ok(await p.evaluate(() => { const n = document.getElementById('df-mo-note'), f = document.getElementById('df-gen-script-card'), t = document.getElementById('df-ol-title'); return !!(n.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) && !!f.querySelector('.sc-opts [data-m="ai"]') && !!f.querySelector('.sc-opts [data-m="mine"]') && !(t && t.offsetParent); }), '분위기 대본(5단계): 일반 영상과 같은 대본 카드(AI 자동 쓰기·내 대본) · 연출 → 대본 순서');
    ok(await p.evaluate(() => { const t = document.getElementById('df-topic'), 전 = t.value, b = () => document.querySelector('#df-gen-script-card [data-m="ai"]').disabled, 넣기 = v => { t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }; 넣기(''); const 빈 = b(); 넣기('비'); const 참 = b(); 넣기(전); return 빈 && !참; }), '분위기 대본: 이야기·분위기가 비면 AI 대본 자동 쓰기 잠김, 적으면 켜짐');
    await p.evaluate(() => document.querySelector('#df-gen-script-card [data-m="ai"]').click()); await p.waitForTimeout(1800);
    { const f = p.frames().find(x => x.url().includes('script.html')); ok(!!f && await f.evaluate(() => document.getElementById('dz').dataset.path === 'ai' && !!document.getElementById('brDesc')), '분위기 「AI 대본 자동 쓰기」: 대본 작업실이 AI로 쓰기 화면으로 열림'); }
    ok(await p.evaluate(async () => { const c = document.getElementById('df-gen-script-card'), 남음 = () => c.classList.contains('pw-cur'), 누른뒤 = 남음(), lib = window.__rwMoodLib; window.__rwMoodLib = () => [{ id: 't1', title: '시험', chapters: [{ text: '안녕' }] }]; window.__rwRefreshGenCard(); c.querySelector('[data-m="lib"]').click(); const 목록 = 남음() && !!c.querySelector('[data-use]'); c.querySelector('[data-use]').click(); const 고름 = 남음() && c.classList.contains('ready'); c.querySelector('#gs-clear').click(); const 뺌 = 남음(); window.__rwMoodLib = lib; window.__rwRefreshGenCard(); return 누른뒤 && 목록 && 고름 && 뺌; }), '분위기 대본 카드: 작업실·보관함·이 대본 쓰기·안 쓰기 뒤에도 5단계에 남음');
    { const f = p.frames().find(x => x.url().includes('script.html')); const 글 = await f.evaluate(() => { let t = ''; try { navigator.clipboard.writeText = v => { t = v; return Promise.resolve(); }; } catch (e) {} document.getElementById('copyAsk').click(); return t; }); ok(/낭독 대본/.test(글) && /읽는 목소리 분위기/.test(글) && /쓰임새/.test(글), '분위기 AI 요청문: AI 음성이면 낭독 글 · 목소리 분위기·쓰임새 반영'); }
    ok(await p.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 250)), 안내 = () => document.querySelector('.gn-content .df-sec-head p').textContent, 연출 = () => !document.getElementById('df-mo-note').closest('.df-field').classList.contains('df-hide'), 처음 = 안내(); const r = document.querySelector('input[name="df-img"][value="내사진"]'); r.checked = true; window.__pwRefresh(); await w(); const 읽기연출 = 연출(); document.getElementById('df-ck-voice').click(); document.getElementById('df-ck-sub').click(); window.__pwRefresh(); await w(); const 그림만 = !연출() && /올린 사진/.test(안내()); return /읽어 줄 글/.test(처음) && 읽기연출 && 그림만 && !document.getElementById('df-gen-script-card').offsetParent; }), '분위기 5단계: 구성·내 사진에 맞춰 안내가 바뀌고, 반영 안 되는 연출·대본 칸은 숨김');
    await c.close();
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));   // 그림+음악만 고르면 읽을 대본이 필요 없어 5단계에 빈 '소리' 카드가 없다
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoMood(); document.getElementById('df-ck-sub').click(); document.getElementById('df-ck-voice').click(); const t = document.getElementById('df-topic'); t.value = '비 오는 밤'; t.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(500);
    await p.evaluate(() => { for (let i = 0; i < 4; i++) document.querySelector('.pw-next').click(); }); await p.waitForTimeout(700);
    ok(await p.evaluate(() => document.getElementById('df-fields').dataset.pwstep) === '5' && (await p.evaluate(() => { const h = document.querySelector('.df-sleep h3'), m = document.getElementById('df-mo-note'); const 접힘 = !m.offsetParent; document.getElementById('mo-more').click(); return 접힘 && !!(h && h.textContent === '연출' && m && m.offsetParent) && !document.getElementById('df-gen-script-card').offsetParent; })), '분위기 대본(5단계): 대본이 필요 없는 구성이면 대본 카드 없이, 연출은 「더 정하기」 안에');
    await p.evaluate(() => window.__pwGo(4, true)); await p.waitForTimeout(500);
    { const v = await p.evaluate(() => [document.querySelector('.df-sleep h3').textContent, document.querySelector('.df-sleep .df-sec-head p').textContent, document.querySelector('.pw-hint, .pw-cur') ? document.getElementById('df-fields').dataset.pwstep : '', document.getElementById('sl-compose-open').closest('.cz-entry').querySelector('small').textContent]);
      ok(v[0] === '화면 꾸미기' && !/자막|고정 글자/.test(v[1]) && v[2] === '6' && !/제목/.test(v[3]), '분위기 6단계: 「화면 꾸미기」 · 자막을 안 고르면 자막 안내 없음 · 카드에 제목 없음 ' + JSON.stringify(v)); }
    ok(await p.evaluate(() => { const c = document.querySelector('.gn-thumb'), b = document.getElementById('df-thumbnail'); return !!c.offsetParent && b.disabled && /체험판/.test(c.textContent); }), '분위기 6단계: 썸네일 카드가 일반 영상처럼 보임(체험 모드는 비활성)');
    await p.evaluate(() => window.__pwGo(5, true)); await p.waitForTimeout(500);
    ok(await p.evaluate(() => /썸네일/.test(document.getElementById('df-fields').innerText) && document.getElementById('df-fields').dataset.pwstep === '7'), '분위기 확인(7단계): 썸네일 줄이 보임');
    await c.close();
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));   // [2026-12-22] 분위기 5단계: 선택 항목 카드 · 그림+음악이면 분위기·연출 접기
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoMood(); document.getElementById('df-ck-sub').click(); document.getElementById('df-ck-voice').click(); const t = document.getElementById('df-topic'); t.value = '비 오는 밤'; t.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(500);
    await p.evaluate(() => { for (let i = 0; i < 4; i++) document.querySelector('.pw-next').click(); }); await p.waitForTimeout(700);
    ok(await p.evaluate(async () => { const w = () => new Promise(r => setTimeout(r, 300)), 보임 = id => !!document.getElementById(id).offsetParent, 카드 = document.getElementById('mo-picks'), 글 = [...카드.querySelectorAll('li')].map(x => x.textContent).join(); const 접힘 = !보임('df-style') && !보임('df-mo-note'); document.getElementById('mo-more').click(); await w(); const 펼침 = 보임('df-style') && 보임('df-mo-note'); const n = document.getElementById('df-style'); n.value = '포근하게'; document.getElementById('mo-more').click(); await w(); const 값있으면유지 = 보임('df-style'); 카드.querySelector('.mo-edit').click(); await w(); return 카드.querySelectorAll('svg').length === 3 && 글 === '그림,음악' && 접힘 && 펼침 && 값있으면유지 && document.getElementById('df-fields').dataset.pwstep === '3'; }), '분위기 5단계: 선택 항목 카드(아이콘·편집→3단계) · 그림+음악이면 분위기·연출 접기, 값이 있으면 펼침');
    await c.close();
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));   // 야담도 같은 7단계: 구성 단계에 인트로·품질, 소리 단계에 이야기꾼 목소리, 대본 단계에 소재 안내
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoYadam(); }); await p.waitForTimeout(700);
    ok((await p.locator('.pw-st b').allInnerTexts()).join('|') === '종류|화면·길이|구성|소리|대본|꾸미기|확인', '야담: 단계 7개(분위기 영상과 같은 이름)');
    { const 야 = id => p.evaluate(i => { const e = document.getElementById(i); return !!(e && e.offsetParent); }, id), 한 = async () => { await p.evaluate(() => document.querySelector('.pw-next').click()); await p.waitForTimeout(450); };
      await 한(); ok(await 야('df-yd-min') || await 야('df-yl-h'), '야담 화면·길이(2단계): 영상 길이 보임');
      { const r = await p.evaluate(() => { const l = document.getElementById('df-yd-len-field'), ph = document.getElementById('df-yd-photo-field'); return { 위: !!(l.compareDocumentPosition(ph) & 4), 카드: l.classList.contains('nc-card') && ph.classList.contains('nc-card'), 칩: [...document.querySelectorAll('#df-yd-chips .len-chip')].map(b => b.textContent).join('|') }; }); ok(r.위 && r.카드 && r.칩 === '1시간|1시간 30분|2시간|3시간', '야담 2단계: 길이 카드가 내 사진 위 · 최대 3시간 빠른 선택 ' + r.칩); }
      { const t = await p.evaluate(() => getComputedStyle(document.getElementById('df-yd-note'), '::before').content); ok(t.includes('안내 :'), '야담 길이 안내 앞에 안내 표시'); }
      await 한(); ok(await p.evaluate(() => !!document.querySelector('.df-yadam [data-pw="3"]') && document.querySelector('.df-yadam [data-pw="3"]').offsetParent !== null) && !(await 야('df-yvoice')), '야담 구성(3단계): 품질 등급 보임, 이야기꾼 목소리는 다음 단계');
      ok(await p.evaluate(async () => { const a = [...document.querySelectorAll('input[name="df-yart"]')], im = [...document.querySelectorAll('#df-yd-art-field img')]; await Promise.all(im.map(i => { i.loading = 'eager'; return i.decode().catch(() => 0); })); return a.length === 3 && a[0].checked && a[0].value === '' && !!a[2].closest('label').offsetParent && im.every(i => i.naturalWidth > 0); }), '야담 3단계: 화풍 그림 카드 3장(기본 반실사 회화)');
      ok(await p.evaluate(() => { const r = v => { const i = document.querySelector('input[name="df-yart"][value="' + v + '"]'); i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); return document.getElementById('df-yart-big').getAttribute('src'); }; return r('영화 실사') === 'assets/art-photo.jpg' && r('') === 'assets/art-semi.jpg'; }), '야담 3단계: 고른 화풍을 크게 보여 줌');
      await 한(); ok(await p.evaluate(() => { const e = document.querySelector('.df-voicesec'); return !!(e && e.offsetParent); }), '야담 소리(4단계): 이야기꾼 목소리 카드 보임'); }
    { await p.locator('#df-ybgm input[value="내음악"]').check({ force: true }); ok(await p.evaluate(() => !!document.getElementById('df-yd-music-up').offsetParent && !!document.getElementById('df-yd-musicRights').offsetParent), '야담 4단계: 내 음악을 고르면 올리기 칸·권리 확인 보임'); await p.screenshot({ path: '/tmp/claude-0/ybgm.png' }); await p.locator('#df-ybgm input[value="자동"]').check({ force: true }); }
    ok(await p.evaluate(() => { const a = [...document.querySelectorAll('#df-yamb input')]; return a.length === 2 && a[0].checked && a[0].value === '' && !!a[1].closest('label').offsetParent; }), '야담 4단계: 환경음 카드, 기본은 넣지 않기');
    { for (let i = 0; i < 1; i++) await p.evaluate(() => document.querySelector('.pw-next').click()); await p.waitForTimeout(600);
      ok(await p.evaluate(() => { const v = [...document.getElementById('df-fields').children].filter(e => e.offsetParent).map(e => e.id || (e.classList.contains('gn-content') ? 'content' : e.classList.contains('df-extra') ? 'extra' : e.className)); return v.join() === 'content,extra,df-script-card' && document.querySelectorAll('#df-script-card .sc-opts button').length === 3 && !document.getElementById('df-yd-ex') && /효자/.test(document.getElementById('df-topic').placeholder); }), '야담 5단계: 무엇을 만들까요 → 연출 → 대본(맨 아래, 카드 3개), 소재 예시는 입력칸 안'); }
    // [12-25] 야담 꾸미기 「파일 → 내 미디어」 = 2단계 「내 사진」(같은 목록)
    { const 그림 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWmLJwAAAABJRU5ErkJggg==', 파일 = n => ({ name: n, mimeType: 'image/png', buffer: Buffer.from(그림, 'base64') });
      await p.setInputFiles('#df-yd-photo-up .mm-file', 파일('y1.png')); await p.waitForTimeout(700);
      await p.evaluate(() => document.getElementById('yd-compose-open').click()); await p.waitForTimeout(900);
      const 전 = await p.locator('.cz-wb-t').count(); await p.click('.cz-fm-b');
      const [고르개] = await Promise.all([p.waitForEvent('filechooser', { timeout: 5000 }), p.locator('.cz-fm-i', { hasText: '내 미디어' }).click()]);
      await 고르개.setFiles(파일('y2.png')); await p.waitForTimeout(900);
      const 후 = await p.locator('.cz-wb-t').count(), 단계 = await p.locator('#df-yd-photo-up .mm-au-li').count();
      await p.click('button.cz-main:has-text("저장 후 나가기")'); await p.waitForTimeout(300);
      ok(전 === 1 && 후 === 2 && 단계 === 2, '야담 꾸미기 「내 미디어」: 2단계 내 사진과 같은 목록 ' + [전, 후, 단계].join(' / ')); }
    ok(오류.length === 0, '야담 7단계: 스크립트 오류 없음 ' + 오류.join(' | '));
    await c.close();
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));   // 협업 대본 쓰기는 일반 쇼츠·롱폼 전용 — 야담 작업실에서는 단추가 안 보여야 한다
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwOpenStudio('long', 'mine'); }); await p.waitForTimeout(2000);
    { const f = p.frames().find(x => /script\.html/.test(x.url())); ok(!!f && await f.evaluate(() => getComputedStyle(document.getElementById('aiMode')).display === 'none'), '야담 대본 작업실: 협업 대본 쓰기 단추 숨김'); } await c.close();
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900)); { const 주소 = await p.evaluate(() => { window.RWVoiceEngine = 'gemini'; const v = window.RWVoiceCatalog && RWVoiceCatalog.찾기('Korean_SweetGirl'); return v ? v.샘플 : ''; }); ok(/gemini\/Korean_SweetGirl\.mp3\?v=\d+/.test(주소), '목소리 샘플 주소: Gemini 샘플 + 캐시 버전 ' + 주소); } await c.close();
    ok(/function 기본값샘플\(\)[\s\S]*?Math\.abs\(speedValue\(\) - 1\) > 0\.005[\s\S]*?pitchValue\(\) !== 0/.test(fs.readFileSync(path.join(R, 'assets/voice-panel.js'), 'utf8')), '최종 미리 듣기: 속도 1.0·분위기 보통·음높이 0 이면 고른 목소리 샘플 재생(아니면 새로 만듦)');
    // [12-06] 신청 카드 요약 줄: 일반 영상의 영상 길이(분 숫자)를 '34초'처럼 읽는 글자로 보인다(전엔 0.567 로 나옴)
    ok(/k === 'videoLength' && parseFloat\(answers\[k\]\) > 0 \? lenLabel\(parseFloat\(answers\[k\]\)\)/.test(fs.readFileSync(path.join(R, 'new.html'), 'utf8')), '신청 요약: 영상 길이를 초·분 글자로 보임(0.567 같은 숫자 안 나옴)');
    ok(/function defaultLen\(form\) \{ return form === '롱폼' \? 3 : \(planMode === 'paid' \? 0\.5 : 1\); \}/.test(fs.readFileSync(path.join(R, 'new.html'), 'utf8')) && /val rng/.test(fs.readFileSync(path.join(R, 'new.html'), 'utf8')), '신청 화면: 정식 모드 쇼츠 기본 길이 30초(체험은 1분), 방식 고르기 전 범위 숫자는 작게');
    ({ c, p, 오류 } = await 열기('dashboard.html', 390, 844)); ok(await p.evaluate(() => !!window.RewindNotice && !RewindNotice.hasError({ status: '배포', errorLog: '[경고] 음성 다시 읽어 해결(2번째): 문장' }) && !RewindNotice.hasError({ status: '배포', errorLog: '[안내] 메모' }) && RewindNotice.hasError({ status: '배포', errorLog: '제작 중 오류: 시간 초과' })), '내 프로젝트: [경고]·[안내] 메모는 오류 아님, 진짜 오류는 문제 발생 ' + 오류.join(' | ')); await c.close();   // [2026-12-06] 이미 처리된 경고가 완성 영상을 "문제 발생"으로 보이게 하던 문제
    // 프로젝트 화면: 최종 확인(검수 대기) 카드의 장면 그림 갤러리 (가짜 로그인·가짜 응답으로 확인)
    {
      const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
      const tok = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x';
      const 그림 = i => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="hsl(${i * 40},50%,40%)"/></svg>`);
      const 프로젝트 = withImg => ({ id: '261201000001', title: '시험', status: '검수 대기', form: '쇼츠', paid: true, planPaid: true, script: '첫째 문장입니다. 둘째 문장입니다.', scenesPreview: '1. [정지] 첫째 / 2. [정지] 둘째', 재작성횟수: 0, sceneImages: withImg ? [1, 2, 3].map(n => ({ n, url: 그림(n), text: '장면 ' + n })) : [] });
      for (const withImg of [true, false]) {
        const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript("try{localStorage.setItem('rw_consent',JSON.stringify({t:'v2026-10',p:'v2026-10'}))}catch(e){}");
        const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
        await p.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (/accounts\.google\.com\/gsi\/client/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){},cancel(){}}}};' }); if (/webhook\/my-projects/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ projects: [프로젝트(withImg)] }) }); return r.abort(); });
        await p.goto(base + 'project.html?id=261201000001', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
        await p.evaluate(t => window.handleGoogleSignIn({ credential: t }), tok); await p.waitForTimeout(1800);
        if (withImg) {
          ok(await p.locator('.sg-card').count() === 3 && 오류.length === 0, '프로젝트 최종 확인: 장면 그림 카드 3장 표시 ' + 오류.join(' | '));
          await p.locator('.sg-card').nth(1).click(); ok(await p.locator('.sg-zoom').count() === 1, '프로젝트 최종 확인: 그림을 누르면 크게 보임'); await p.keyboard.press('Escape'); ok(await p.locator('.sg-zoom').count() === 0, '프로젝트 최종 확인: Esc 로 닫힘');
          ok(await 넘침(p), '프로젝트 최종 확인(휴대폰 폭): 가로 넘침 없음');
        } else ok(await p.locator('.sg-card').count() === 0 && await p.locator('.review-scenes').count() >= 3 && 오류.length === 0, '프로젝트 최종 확인: 그림 주소가 없으면 기존 글 미리보기');
        await c.close();
      }
    }
    // [2026-12-14] 최종 확인(검수 대기)인데 그림 작업이 아직 시작되지 않았을 때(이미지 중심): 빈 칸이 보이고 승인 버튼이 잠김 · 이미지 중심이 아니면 그대로
    {
      const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
      const tok = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x';
      for (const 움직임 of ['이미지 중심', '혼합']) {
        const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript("try{localStorage.setItem('rw_consent',JSON.stringify({t:'v2026-10',p:'v2026-10'}))}catch(e){}");
        const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
        const 항목 = { id: '261214000001', title: '시험', status: '검수 대기', form: '쇼츠', paid: true, planPaid: true, motion: 움직임, script: '첫째 문장입니다. 둘째 문장입니다.', scenesPreview: '1. [정지] 첫째 / 2. [정지] 둘째', 재작성횟수: 0, sceneImages: [], sceneProgress: null };
        await p.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (/accounts\.google\.com\/gsi\/client/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){},cancel(){}}}};' }); if (/webhook\/my-projects/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ projects: [항목] }) }); return r.abort(); });
        await p.goto(base + 'project.html?id=261214000001', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
        await p.evaluate(t => window.handleGoogleSignIn({ credential: t }), tok); await p.waitForTimeout(1800);
        const 잠김 = await p.locator('#rv-approve').isDisabled(), 빈칸 = await p.locator('#scene-live .lv-wait').count();
        if (움직임 === '이미지 중심') ok(잠김 && 빈칸 === 2 && 오류.length === 0, '프로젝트 최종 확인: 그림 작업 시작 전에도 빈 칸 2개가 보이고 승인 버튼이 잠김 ' + 오류.join(' | '));
        else ok(!잠김 && 빈칸 === 0 && 오류.length === 0, '프로젝트 최종 확인: 이미지 중심이 아니면 승인 버튼은 그대로 ' + 오류.join(' | '));
        await c.close();
      }
    }
    // [2026-12-14] 최종 확인: 그림이 일부 빠지면(3장 중 2번 없음) 빨간 칸+안내+승인 잠금, 다시 만들기를 이미 썼으면 안내만 바뀌고 승인은 열림
    {
      const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
      const tok = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x';
      const 그림 = i => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="hsl(${i * 40},50%,40%)"/></svg>`);
      for (const 횟수 of [0, 1, 2]) {   // 2 = 정보 카드 장면(그림 없음): 그림 작업 총 2장, 계획 3장
        const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript("try{localStorage.setItem('rw_consent',JSON.stringify({t:'v2026-10',p:'v2026-10'}))}catch(e){}");
        const 보냄 = [];
        const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
        const 항목 = { id: '261214000002', title: '시험', status: '검수 대기', form: '쇼츠', paid: true, planPaid: true, motion: '이미지 중심', ownScript: true, script: '첫째 문장입니다. 둘째 문장입니다. 셋째 문장입니다.', scenesPreview: '1. [정지] 첫째 / 2. [정지] 둘째 / 3. [정지] 셋째', 재작성횟수: 횟수 === 2 ? 0 : 횟수, sceneImages: (횟수 === 2 ? [1, 2] : [1, 3]).map(n => ({ n, url: 그림(n), text: '장면 ' + n })), sceneProgress: null, imageSceneTotal: 횟수 === 2 ? 2 : 0 };
        await p.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (/accounts\.google\.com\/gsi\/client/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){},cancel(){}}}};' }); if (/webhook\/my-projects/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ projects: [항목] }) }); if (/webhook\/review-action/.test(u)) { const 본 = r.request().postData() || ''; 보냄.push(본); if (횟수 === 1 && !/"confirm":true/.test(본)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: false, needConfirm: true, charge: 4, balance: 10, message: '확인 시험 문구 4P' }) }); return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, charged: 횟수 === 1 ? 4 : 0 }) }); } return r.abort(); });
        await p.goto(base + 'project.html?id=261214000002', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
        await p.evaluate(t => window.handleGoogleSignIn({ credential: t }), tok); await p.waitForTimeout(1800);
        const 빨강 = await p.locator('.sg-miss').count(), 안내 = await p.locator('.rv-miss').innerText().catch(() => ''), 잠김 = await p.locator('#rv-approve').isDisabled(), 카드수 = await p.locator('.sg-card').count();
        if (횟수 === 0) ok(빨강 === 1 && 카드수 === 2 && /2번/.test(안내) && /다시 만들기/.test(안내) && 잠김 && await p.locator('#rv-retry-scenes.rv-strong').count() === 1 && !/아래|같은 대본/.test(안내) && /장면 다시 만들기/.test(안내) && await p.locator('#rv-retry-scenes').innerText() === '↻ 장면 다시 만들기' && await p.locator('#rv-retry').innerText() === '↻ 장면 구성 처음부터 다시 짜기' && 오류.length === 0, '프로젝트 최종 확인: 빠진 장면은 빨간 칸+안내("아래" 없음, 버튼 이름과 같음), 장면 다시 만들기 강조, 승인 잠김 ' + 오류.join(' | '));
        if (횟수 === 0) { await p.locator('#rv-retry-scenes').click(); await p.waitForTimeout(1500); ok(보냄.length === 1 && JSON.parse(보냄[0]).action === 'retry_scenes' && await p.locator('#rv-approve').isDisabled() && await p.locator('.rv-miss').count() === 0 && await p.locator('#rv-retry-scenes').count() === 0 && 오류.length === 0, '프로젝트 최종 확인: 장면 다시 만들기를 누르면 retry_scenes 한 번만 보내고, 새 그림이 보일 때까지 빠진 장면 안내는 숨고 승인은 잠김 ' + 보냄.length + ' ' + 오류.join(' | ')); }
        else if (횟수 === 1) { ok(빨강 === 1 && /2번/.test(안내) && !잠김 && await p.locator('#rv-retry-scenes').count() === 1 && await p.locator('#rv-retry').count() === 0 && 오류.length === 0, '프로젝트 최종 확인: 다시 만들기를 이미 썼으면 안내만 바뀌고 승인은 열림 ' + 오류.join(' | '));
          // [2026-12-15] 돈이 드는 장면 다시 만들기: 서버가 금액을 알리면 확인창 → 취소하면 아무것도 안 하고, 확인하면 confirm:true 로 다시 보낸다
          let 문구 = ''; p.once('dialog', d => { 문구 = d.message(); d.dismiss(); }); await p.locator('#rv-retry-scenes').click(); await p.waitForTimeout(1200);
          ok(문구 === '확인 시험 문구 4P' && 보냄.length === 1 && !/confirm/.test(보냄[0]) && await p.locator('#rv-retry-scenes').isEnabled() && await p.locator('#rv-retry-scenes').count() === 1, '프로젝트 최종 확인: 포인트가 드는 장면 다시 만들기는 금액 확인창을 띄우고, 취소하면 보내지 않고 버튼이 그대로 ' + 보냄.length);
          p.once('dialog', d => d.accept()); await p.locator('#rv-retry-scenes').click(); await p.waitForTimeout(500);   // 1.2초 뒤 화면이 새로 그려지므로 그 전에 확인
          ok(보냄.length === 3 && JSON.parse(보냄[2]).confirm === true && JSON.parse(보냄[2]).confirmCharge === 4 && JSON.parse(보냄[2]).action === 'retry_scenes' && /4P가 차감/.test(await p.locator('#rv-status').innerText()) && 오류.length === 0, '프로젝트 최종 확인: 확인하면 confirm:true 로 다시 보내고 차감 안내를 보임 ' + 보냄.length + ' ' + 오류.join(' | ')); }
        else ok(빨강 === 0 && 안내 === '' && !잠김 && 오류.length === 0, '프로젝트 최종 확인: 정보 카드 장면은 그림이 없어도 빠진 장면으로 세지 않고 승인이 열림 ' + 오류.join(' | '));
        await c.close();
      }
    }
    // 프로젝트 화면: 장면 그림 만드는 중(장면구성중) 진행 카드 — 완성 칸·만드는 칸·대기 칸
    {
      const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
      const tok = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x';
      const 그림 = i => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="hsl(${i * 40},50%,40%)"/></svg>`);
      for (const 진행 of [{ total: 6, done: [1, 2].map(n => ({ n, url: 그림(n), text: '장면 ' + n })) }, null, { total: 6, live: true, done: [1, 2, 3].map(n => ({ n, url: 그림(n), text: '장면 ' + n })) }]) {
        const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript("try{localStorage.setItem('rw_consent',JSON.stringify({t:'v2026-10',p:'v2026-10'}))}catch(e){}");
        const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
        await p.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (/accounts\.google\.com\/gsi\/client/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){},cancel(){}}}};' }); if (/webhook\/my-projects/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ projects: [{ id: '261201000002', title: '시험', status: 진행 && 진행.live ? '검수 대기' : '장면구성중', form: '쇼츠', paid: true, planPaid: true, sceneProgress: 진행 }] }) }); return r.abort(); });
        await p.goto(base + 'project.html?id=261201000002', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
        await p.evaluate(t => window.handleGoogleSignIn({ credential: t }), tok); await p.waitForTimeout(1800);
        if (진행 && 진행.live) {   // [2026-12-06] 최종 확인(검수 대기) 중에도 서버 경로가 그림을 먼저 만든다 → 진행 카드가 보임
          ok(await p.locator('#scene-live').isVisible() && await p.locator('.lv-slot').count() === 6 && /3 \/ 6 완성/.test(await p.locator('.lv-count').innerText()) && /하나씩/.test(await p.locator('.lv-foot').innerText()) && 오류.length === 0, '최종 확인 중 진행 카드: 6칸 · 3 / 6 완성 · 안내 문구 ' + 오류.join(' | '));
          ok(/3 \/ 6/.test(await p.locator('#stepper .sb-st').nth(1).locator('.status-step-hint').innerText()), '제작 현황 띠: 최종 확인 중에도 장면 그림 3 / 6');
          ok(await p.locator('#stepper .sb-st').nth(1).evaluate(e => e.classList.contains('current')) && (await p.locator('#rv-approve').count() === 0 || await p.locator('#rv-approve').isDisabled()), '최종 확인 중 그림이 아직이면: 장면 그림 칸이 진행 중이고 승인 단추가 잠김');
          ok(await 넘침(p), '최종 확인 중 진행 카드(휴대폰 폭): 가로 넘침 없음');
          await p.setViewportSize({ width: 1280, height: 900 }); await p.waitForTimeout(300);   // [2026-12-06] 컴퓨터 화면: 진행 카드 폭 약 1100 · 원 45 · 라벨 16px 이상 · 연결선 5개(완료 구간만 금색)
          ok(await p.evaluate(() => { const w = e => Math.round(e.getBoundingClientRect().width), s = document.getElementById('stepper'), d = s.querySelector('.sb-dot'), n = s.querySelector('.sb-name'); return w(s) >= 1050 && w(d) >= 44 && parseFloat(getComputedStyle(n).fontSize) >= 16 && document.querySelectorAll('#stepper .sb-st').length === 6 && parseFloat(getComputedStyle(s.querySelectorAll('.sb-st')[1], '::before').width) > 20 && getComputedStyle(s.querySelectorAll('.sb-st')[3], '::before').backgroundColor !== getComputedStyle(s.querySelectorAll('.sb-st')[4], '::before').backgroundColor; }) && await 넘침(p), '제작 현황 띠(컴퓨터 폭): 카드 약 1100 · 원 45 · 라벨 16px 이상 · 완료 구간만 연결선 채움');
        } else if (진행) {
          ok(await p.locator('.lv-slot').count() === 6 && await p.locator('button.lv-slot').count() === 2 && await p.locator('.lv-wait.now').count() === 1 && /2 \/ 6 완성/.test(await p.locator('.lv-count').innerText()) && 오류.length === 0, '프로젝트 진행 카드: 6칸(완성 2·만드는 중 1·대기 3)과 "2 / 6 완성" ' + 오류.join(' | '));
          ok(await p.evaluate(() => { const t = [...document.querySelectorAll('.lv-grid .lv-cell')].map(c => Math.round(c.getBoundingClientRect().top)); return t.length >= 2 && t.slice(0, 3).every(v => v === t[0]); }), '프로젝트 진행 카드: 장면 칸이 한 줄에 3칸 이상(휴대폰, 칸 너비 88px 기준 · 12-08 변경)');
          await p.locator('button.lv-slot').first().click(); ok(await p.locator('.sg-zoom').count() === 1, '프로젝트 진행 카드: 완성 그림을 누르면 크게 보임'); await p.keyboard.press('Escape');
          // [2026-12-01] 제작 현황 띠: 6단계, 장면 그림 단계가 '지금'(2 / 6), 진행 바
          ok(await p.locator('#stepper .sb-st').count() === 6 && await p.locator('#stepper .sb-st.current .sb-name').first().innerText() === '장면 그림' && /2 \/ 6/.test(await p.locator('#stepper .sb-st.current .status-step-hint').first().innerText()) && await p.locator('#stepper .sb-st.done').count() === 1, '제작 현황 띠: 6단계 · 대본 완료 · 장면 그림 2 / 6 이 지금');
          ok(await p.locator('#stepper .sb-bar').count() === 1 && await p.locator('.lv-sc').count() === 6, '제작 현황 띠: 진행 바 + 장면 칸마다 설명 자리');
          ok(await 넘침(p), '프로젝트 진행 카드(휴대폰 폭): 가로 넘침 없음');
        } else ok(!(await p.locator('#scene-live').isVisible()) && 오류.length === 0, '프로젝트 진행 카드: 진행 정보가 없으면 보이지 않음');
        await c.close();
      }
    }
    // 프로젝트 화면: 영상 합성 중(제작 중) 제작 타임라인 — 장면마다 그림 · 음성 · 장면 칩이 하나씩 켜짐, 장면을 누르면 소리와 함께 미리보기 [2026-12-06]
    {
      const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
      const tok = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x';
      const 그림 = i => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="hsl(${i * 40},50%,40%)"/></svg>`);
      for (const compose of [{ stage: '장면', done: 2, total: 3, voices: [1, 2, 3].map(n => ({ n, url: 'https://b2.example/v' + n + '.mp3' })), clips: [1, 2].map(n => ({ n, url: 'https://b2.example/c' + n + '.mp4' })) }, null]) {
        const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript("try{localStorage.setItem('rw_consent',JSON.stringify({t:'v2026-10',p:'v2026-10'}))}catch(e){}");
        const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
        await p.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (/accounts\.google\.com\/gsi\/client/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){},cancel(){}}}};' }); if (/webhook\/my-projects/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ projects: [{ id: '261201000003', title: '시험', status: '제작 중', form: '쇼츠', paid: true, planPaid: true, sceneImages: [1, 2, 3].map(n => ({ n, url: 그림(n), text: '장면 ' + n })), compose }] }) }); if (/b2\.example/.test(u)) return r.fulfill({ status: 200, contentType: 'application/octet-stream', body: '' }); return r.abort(); });
        await p.goto(base + 'project.html?id=261201000003', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
        await p.evaluate(t => window.handleGoogleSignIn({ credential: t }), tok); await p.waitForTimeout(1800);
        if (compose) {
          ok(await p.locator('#scene-live').isVisible() && /제작 타임라인/.test(await p.locator('.lv-head strong').innerText()) && /2 \/ 3 장면 합성/.test(await p.locator('.lv-count').innerText()) && /장면 합성 중/.test(await p.locator('.lv-stage').innerText()) && 오류.length === 0, '제작 타임라인: 머리글·"2 / 3 장면 합성"·단계 문구 ' + 오류.join(' | '));
          ok(await p.locator('.lv-cell').count() === 3 && await p.locator('.lv-chip.on').count() === 3 + 3 + 2, '제작 타임라인: 칸 3개 · 켜진 칩 = 그림 3 + 음성 3 + 장면 2');
          ok(await p.evaluate(() => { const t = [...document.querySelectorAll('.lv-grid .lv-cell')].map(c => Math.round(c.getBoundingClientRect().top)); return t.length >= 2 && t.slice(0, 3).every(v => v === t[0]); }), '제작 타임라인: 장면 칸이 한 줄에 3칸 이상(휴대폰, 칸 너비 88px 기준 · 12-08 변경)');
          await p.locator('button.lv-slot').first().click(); ok(await p.locator('.sg-zoom video').count() === 1 && await p.locator('.sg-zoom audio').count() === 1, '제작 타임라인: 완성된 장면을 누르면 영상 + 음성 미리보기'); await p.keyboard.press('Escape'); ok(await p.locator('.sg-zoom').count() === 0, '제작 타임라인: Esc 로 닫힘');
          await p.locator('button.lv-slot').nth(2).click(); ok(await p.locator('.sg-zoom img').count() === 1 && await p.locator('.sg-zoom video').count() === 0, '제작 타임라인: 아직 합성 전 장면은 그림만 크게'); await p.keyboard.press('Escape');
          ok(await 넘침(p), '제작 타임라인(휴대폰 폭): 가로 넘침 없음');
        } else ok(await p.locator('#scene-live').isVisible() && /장면 그림/.test(await p.locator('.lv-head strong').innerText()) && await p.locator('.lv-chip').count() === 0 && 오류.length === 0, '제작 중 compose 없음: 이전처럼 "장면 그림" 카드(칩 없음) ' + 오류.join(' | '));
        await c.close();
      }
    }
    // [2026-12-07] 승인 뒤(제작 중) 그림이 만들어지는 동안: 최종 그림 목록이 아직 없어도 장면마다 기록된 sceneProgress 로 칸이 채워짐(5칸 중 2장 완성, 승인 단추 없음)
    {
      const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
      const tok = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x';
      const 그림 = i => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><rect width="90" height="160" fill="hsl(${i * 40},50%,40%)"/></svg>`);
      const c = await b.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript("try{localStorage.setItem('rw_consent',JSON.stringify({t:'v2026-10',p:'v2026-10'}))}catch(e){}");
      const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
      await p.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (/accounts\.google\.com\/gsi\/client/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){},cancel(){}}}};' }); if (/webhook\/my-projects/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ projects: [{ id: '261201000004', title: '시험', status: '제작 중', form: '쇼츠', paid: true, planPaid: true, sceneImages: [], compose: null, sceneProgress: { total: 5, live: false, done: [1, 2].map(n => ({ n, url: 그림(n), text: '장면 ' + n })) } }] }) }); return r.abort(); });
      await p.goto(base + 'project.html?id=261201000004', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
      await p.evaluate(t => window.handleGoogleSignIn({ credential: t }), tok); await p.waitForTimeout(1800);
      ok(await p.locator('#scene-live').isVisible() && await p.locator('.lv-slot').count() === 5 && await p.locator('.lv-slot img').count() === 2 && /2 \/ 5 완성/.test(await p.locator('.lv-count').innerText()) && 오류.length === 0, '제작 중 그림이 만들어지는 동안: 장면 칸 5개 · 완성 2장 · 2 / 5 완성 ' + 오류.join(' | '));
      ok(await p.locator('#rv-approve').count() === 0, '제작 중: 승인 단추 없음');
      await c.close();
    }
    // [2026-12-06] 제작 타임라인: 서버 '전체'가 조각 수(6)여도 계획 장면 수(3)로 칸을 만들고, 그림이 없어도 클립 첫 화면을 칸에 보여 준다 / 완성 화면(컴퓨터 폭): 영상 카드가 단계 줄과 같은 폭 · 세로 영상은 왼쪽
    {
      const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
      const tok = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x';
      const 열기2 = async (프로젝트, w, h) => {
        const c = await b.newContext({ viewport: { width: w, height: h } }); await c.addInitScript("try{localStorage.setItem('rw_consent',JSON.stringify({t:'v2026-10',p:'v2026-10'}))}catch(e){}");
        const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
        await p.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (/accounts\.google\.com\/gsi\/client/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){},cancel(){}}}};' }); if (/webhook\/my-projects/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ projects: [프로젝트] }) }); if (/b2\.example/.test(u)) return r.fulfill({ status: 200, contentType: 'application/octet-stream', body: '' }); return r.abort(); });
        await p.goto(base + 'project.html?id=' + 프로젝트.id, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
        await p.evaluate(t => window.handleGoogleSignIn({ credential: t }), tok); await p.waitForTimeout(1800);
        return { c, p, 오류 };
      };
      {
        const 미리 = '1. [정지] 가 / 2. [정지] 나 / 3. [정지] 다';
        ({ c, p, 오류 } = await 열기2({ id: '261201000004', title: '시험', status: '제작 중', form: '쇼츠', paid: true, planPaid: true, scenesPreview: 미리, sceneImages: [], compose: { stage: '장면', done: 2, total: 6, voices: [1, 2, 3].map(n => ({ n, url: 'https://b2.example/v' + n + '.mp3' })), clips: [1, 2].map(n => ({ n, url: 'https://b2.example/c' + n + '.mp4' })) } }, 390, 844));
        ok(await p.locator('.lv-cell').count() === 3 && /2 \/ 3 장면 합성/.test(await p.locator('.lv-count').innerText()) && await p.locator('button.lv-slot').count() === 2 && 오류.length === 0, '제작 타임라인: 서버 전체 6(조각)이어도 칸은 계획 장면 3개 · 그림이 없어도 클립이 있는 2칸은 눌러 볼 수 있음 ' + 오류.join(' | ')); await c.close();
      }
      {   // 장면이 많은 영상(30장면): 칸은 8개만 · 카드 높이 제한 · 숫자는 전체 기준
        const 미리 = Array.from({ length: 30 }, (_, i) => (i + 1) + '. [정지] 글').join(' / ');
        ({ c, p, 오류 } = await 열기2({ id: '261201000006', title: '시험', status: '제작 중', form: '쇼츠', paid: true, planPaid: true, scenesPreview: 미리, sceneImages: [], compose: { stage: '장면', done: 10, total: 30, voices: Array.from({ length: 30 }, (_, i) => ({ n: i + 1, url: 'https://b2.example/v' + (i + 1) + '.mp3' })), clips: Array.from({ length: 10 }, (_, i) => ({ n: i + 1, url: 'https://b2.example/c' + (i + 1) + '.mp4' })) } }, 390, 844));
        ok(await p.locator('.lv-cell').count() === 8 && /10 \/ 30 장면 합성/.test(await p.locator('.lv-count').innerText()) && /근처만/.test(await p.locator('.lv-foot').innerText()) && await p.evaluate(() => document.querySelector('.lv-grid').getBoundingClientRect().height <= 372) && await 넘침(p) && 오류.length === 0, '제작 타임라인: 장면 30개면 칸 8개만 · "10 / 30" · 카드 높이 제한 ' + 오류.join(' | ')); await c.close();
      }
      {   // [2026-12-14] 썸네일을 켠 영상이 막 완성되고 썸네일 주소가 아직 없으면 노란 '썸네일 제작 중입니다' + 돌아가는 표시
        ({ c, p, 오류 } = await 열기2({ id: '261201000007', title: '시험', status: '배포', form: '쇼츠', paid: true, videoUrl: 'https://b2.example/final.mp4', thumbnailWanted: true, thumbnailUrl: '', completedAt: new Date().toISOString() }, 390, 844));
        const 문구 = await p.locator('.thumb-head span.is-making').innerText().catch(() => ''), 색 = await p.evaluate(() => { const e = document.querySelector('.thumb-head span.is-making'); return e ? [getComputedStyle(e).color, getComputedStyle(e, '::before').animationName] : []; });
        ok(/썸네일 제작 중입니다/.test(문구) && 색[0] === 'rgb(255, 212, 59)' && 색[1] === 'spin' && 오류.length === 0, '프로젝트 완성: 썸네일 제작 중입니다 = 노란색 + 돌아가는 표시 ' + 색.join(' / ') + ' ' + 오류.join(' | '));
      }
      {
        ({ c, p, 오류 } = await 열기2({ id: '261201000005', title: '시험', status: '배포', form: '쇼츠', paid: true, videoUrl: 'https://b2.example/final.mp4' }, 1280, 900));
        ok(await p.evaluate(() => { const w = e => Math.round(e.getBoundingClientRect().width), s = document.getElementById('stepper'), v = document.getElementById('video-card'), f = v.querySelector('.video-frame'), r = v.querySelector('[data-slot="rest"]'); return w(v) >= w(s) - 2 && !!f && !!r && f.getBoundingClientRect().right <= r.getBoundingClientRect().left + 1; }) && await 넘침(p) && 오류.length === 0, '완성 화면(컴퓨터 폭): 영상 카드가 단계 줄과 같은 폭 · 세로 영상은 왼쪽, 안내는 오른쪽 ' + 오류.join(' | ')); await c.close();
      }
    }
    // [2026-12-06] 홈 첫 화면: 전체 화면 영상 + 큰 문구 + 주제 입력줄 / "이렇게 완성돼요"(폰 + 네 단계 + 타임라인 눈금). 휴대폰 폭 가로 넘침 없음
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      ({ c, p, 오류 } = await 열기('index.html', w, h)); await p.waitForTimeout(1200);
      ok(오류.length === 0 && await p.isVisible('.cine h1') && await p.isVisible('.cine-bar') && (await p.locator('.cine-bg').count()) === 1, '홈(' + w + 'px): 스크립트 오류 없음 + 큰 문구·주제 입력줄·배경 영상 ' + 오류.join(' | '));
      ok((await p.locator('#made-steps li').count()) === 4 && (await p.locator('#made-steps li.on').count()) === 1 && (await p.locator('.ruler.top i').count()) > 10 && await p.isVisible('#hero-screen'), '홈(' + w + 'px): "이렇게 완성돼요" 폰 + 네 단계(하나만 켜짐) + 눈금자');
      // [2026-12-31] 첫 화면 가운데 구간: 방식 3칸(기업은 준비중) · 화면 구성 폰 3 · 썸네일 폰 3 · 그림이 모두 열림
      ok(await p.evaluate(async () => { const a = [...document.querySelectorAll('.hx img')]; a.forEach(i => i.loading = 'eager'); await Promise.all(a.map(i => i.decode().catch(() => {}))); const n = q => document.querySelectorAll(q).length; return n('#ways .hx-card') === 3 && n('#ways a.hx-card') === 2 && n('#layouts .hx-phone') === 3 && n('#thumbs .hx-phone') === 3 && a.every(i => i.naturalWidth > 0); }), '홈(' + w + 'px): 방식 3칸(기업 준비중) · 화면 구성·썸네일 폰 3개씩 · 그림 열림');
      ok(await 넘침(p), '홈(' + w + 'px): 가로 넘침 없음'); await c.close();
    }
    // [2026-12-24] 저장해 둔 사이트 설정이 있는 상태에서 다시 열어도 화면 스크립트가 멈추지 않는다(로그인 먹통 재발 방지)
    { const r = await 열기('new.html', 1280, 900), q = r.p;
      await q.evaluate(() => { const rate = {}; ['이미지 중심', '혼합', '모두 영상'].forEach(m => rate[m] = 111); const t = {}; ['경제형', '표준형', '고급형'].forEach(x => t[x] = [11, 101]);
        const cfg = { ok: true, price: { base: 31, longPct: 21, trialPct: 26, trialMin: 11, shortSec: 31, shortBase: 11, rate }, long: { mood: t, yadam: t, introPerSec: 0.7, narPerMin: 4, narMin: 4, minPrice: 10, yadamCpm: 390, moodMotionPerScene: 7, yadamVideoPerSec: 0.7, yadamMixPct: 31, yadamMixMax: 170, yadamAllMax: 50 }, limits: { yadam: 170, yl: 170, shortMin: 6, oneLineMax: 11 } };
        sessionStorage.setItem('rw_site_cfg_v1', JSON.stringify({ at: Date.now(), cfg })); });
      r.오류.length = 0; await q.reload(); await q.waitForTimeout(1200);
      ok(r.오류.length === 0, '새 영상 만들기: 저장해 둔 사이트 설정으로 다시 열어도 스크립트 오류 없음 ' + r.오류.join(' | ')); await r.c.close(); }
    // [2026-12-24] 야담 작업실은 직접 설정하기의 주제·길이·인트로를 이어받는다
    { const r = await 열기('terms.html', 1280, 900), q = r.p;
      await q.evaluate(u => { window.__rwYadamBrief = () => ({ topic: '약초꾼 이야기', min: 6, intro: 15 }); const f = document.createElement('iframe'); f.style.cssText = 'width:1200px;height:800px'; f.src = u; document.body.prepend(f); }, 기본 + 'kind=yadam');
      const fr = await (await q.waitForSelector('iframe')).contentFrame(); await fr.waitForSelector('#pasteBox'); await q.waitForTimeout(500);
      ok(await fr.evaluate(() => { const v = k => (document.querySelector('#brief [data-sv="' + k + '"]') || {}).value; return v('min') === '6' && v('intro') === '10' && document.getElementById('topicIn').value === '약초꾼 이야기'; }), '대본 작업실(야담): 주문서의 주제·길이를 이어받고 인트로는 기본 10초'); await r.c.close(); }
    // [2026-12-24] 야담: 내 대본 목표 막대 · 협업 탭(4번째) · 내용 없으면 AI 만들기 비활성 · 협업 창 길이 막대
    for (const 폭 of [1280, 390]) { const r = await 열기('terms.html', 폭, 900), q = r.p;
      await q.evaluate(u => { window.__rwYadamBrief = () => ({ topic: '', min: 6, intro: 15 }); window.__rwIsAdmin = () => true; window.__rwYadamCpm = 390; window.__rwAI = { token: () => 'x.' + btoa('{"email":"a@b.c"}') + '.y', mode: () => 'paid', balance: () => 999, url: '/none' };
        const f = document.createElement('iframe'); f.style.cssText = 'width:100%;height:880px;border:0'; f.src = u; document.body.style.margin = 0; document.body.prepend(f); }, 기본 + 'kind=yadam');
      const fr = await (await q.waitForSelector('iframe')).contentFrame(); await fr.waitForSelector('#pasteBox'); await q.waitForTimeout(1800);
      const 탭 = await fr.locator('.paths button:not([hidden])').allInnerTexts();
      ok(r.오류.length === 0 && 탭.length === 4 && /협업 대본 쓰기/.test(탭[2]) && await fr.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '야담 작업실(' + 폭 + '): 시작 방법 4칸(협업은 세 번째), 넘침 없음 ' + r.오류.join(' | '));
      await fr.click('.paths button[data-p="ai"]'); const 빈 = await fr.isDisabled('#aiRun') && /대본 내용을 먼저/.test(await fr.textContent('#aiEst'));
      const 안열림 = await fr.isDisabled('#ypOpen');
      await fr.locator('#exBtn').dispatchEvent('click'); await fr.locator('#exOv [data-ex]').nth(1).click();
      ok(/누가: 가난한 나무꾼/.test(await fr.inputValue('#topicIn')) && !(await fr.isVisible('#exOv')) && !(await fr.isDisabled('#ypOpen')), '야담 작업실(' + 폭 + '): 예제 창에서 고르면 대본 내용에 들어가고 창이 닫힘');
      await q.route('**/webhook/order-yadam-ideas', x => x.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, 날짜: '2026-12-24', 표본: 30, 추천: [{ 소재: '도깨비 내기', 까닭: '내기', 내용: '누가: 소금장수\n무슨 일: 도깨비와 내기' }] }) }));
      await fr.fill('#topicIn', ''); await q.waitForTimeout(2600);   // 적힌 글이 있으면 바꿀지 묻기 때문에 비우고 고른다
      await fr.locator('#recoBtn').dispatchEvent('click'); await fr.locator('#recoOv [data-reco]').first().click();
      ok(/누가: 소금장수/.test(await fr.inputValue('#topicIn')) && !(await fr.isVisible('#recoOv')), '야담 작업실(' + 폭 + '): 추천에서 고르면 대본 내용에 들어감');
      await fr.fill('#topicIn', '약초꾼 이야기'); ok(빈 && 안열림 && !(await fr.isDisabled('#aiRun')) && !(await fr.isDisabled('#ypOpen')), '야담 작업실(' + 폭 + '): 대본 내용이 비면 AI 만들기·협업 시작 불가, 적으면 가능');
      await fr.evaluate(() => localStorage.setItem('rw_yadam_plan', JSON.stringify({ who: 'a@b.c', t: Date.now(), S: { step: 3, min: 10, topic: '약초꾼', ok: true, H: [], issues: [], points: [], plan: { 제목: '산삼', 소재: '은혜', 인물: [], 밝히는장: 2 }, ch: [{ k: 'a', 부: 1, 제목: '산길', 내용: '가' }, { k: 'b', 부: 1, 제목: '정체', 내용: '나' }], w: { a: { text: '가'.repeat(1872) } } } })));
      await fr.click('#ypOpen'); await q.waitForTimeout(400);
      ok(await fr.isVisible('[data-go="fresh"]') && await fr.isVisible('[data-use]'), '협업 창(' + 폭 + '): 대본 내용이 달라지면 새로 만들기 / 저장한 설계서 고르기');
      await fr.click('[data-use]');
      ok(/장별로 대본 쓰기/.test(await fr.textContent('#ypDo')), '협업 창(' + 폭 + '): 제목 옆에 지금 할 일');
      ok(/기획[\s\S]*구간 구성[\s\S]*대본 쓰기/.test(await fr.textContent('.pl-head #ypSteps')), '협업 창(' + 폭 + '): 머리에 3단계');
      const 막대 = await fr.locator('#ypLenM');   /* [12-29] 새 디자인: 길이 막대는 오른쪽 위 한 곳 */
      ok(await 막대.isVisible() && /지금 4\.8분 \/ 목표 10분/.test(await 막대.innerText()), '협업 창(' + 폭 + '): 영상 길이 막대 "지금 4.8분 / 목표 10분"');
      if (process.env.SHOT) await q.screenshot({ path: '/tmp/yp_' + 폭 + '.png' });
      await fr.click('#ypX'); await fr.click('.paths button[data-p="paste"]'); await fr.fill('#pasteBox', '가'.repeat(2340)); await fr.click('#pasteGo'); await q.waitForTimeout(700);
      ok(await fr.isVisible('#gauge') || 폭 < 861, '야담 「내 대본」(' + 폭 + '): 목표 길이 막대 보임');
      if (폭 > 860) ok(/목표 6분와 같아요|목표 6분과 같아요/.test(await fr.textContent('#verdict')), '야담 「내 대본」: 목표 6분과 견줌');
      if (process.env.SHOT) await q.screenshot({ path: '/tmp/my_' + 폭 + '.png' });
      await fr.evaluate(() => localStorage.clear()); await r.c.close(); }
    for (const [q0, 직접] of [['&from=direct', true], ['', false]]) {   // [2026-12-29] 분위기: 작성 방식 → 대본 내용 순서(시안), 직접 설정하기에서 열면 이미 고른 칸은 숨김
      const r = await 열기('script.html?type=long&src=mine&mode=pre&lite=1&kind=mood' + q0, 1280, 900), q = r.p; await q.waitForTimeout(900);
      await q.evaluate(() => document.querySelector('.paths [data-p="ai"]').click()); await q.evaluate(() => document.getElementById('dz').classList.remove('noai')); await q.waitForTimeout(400);
      const v = await q.evaluate(() => ({ 길이: !!document.querySelector('#brief [data-sv="sec"]').offsetParent, 방식: document.querySelector('.paths').getBoundingClientRect().top, 내용: document.querySelector('#brDesc').getBoundingClientRect().top }));
      ok(v.길이 === !직접 && v.내용 > v.방식, '대본 만들기(' + (직접 ? '직접 설정' : '단독') + '): 작성 방식 아래 대본 내용·중복 칸'); await r.c.close(); }
    { const r = await 열기('new.html', 1280, 900), q = r.p; await q.waitForTimeout(900);   // [2026-12-29] 「어떤 날」은 대본 단계(이야기·분위기 위), 쓰임새에 맞는 것만, 대본 창으로 값 전달
      await q.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoMood(); }); await q.waitForTimeout(700);
      await q.evaluate(() => window.__pwGo(3, true)); await q.waitForTimeout(700);
      await q.evaluate(() => document.querySelector('input[name="df-purpose"][value="기념·축하"]').click()); await q.waitForTimeout(400);
      const v = await q.evaluate(() => { const f = document.getElementById('df-mo-occ-field'); const b = f.querySelector('.day-tile[data-day="생일"]'); if (!b || !f.offsetParent) return null; b.click();
        return { 위: f.getBoundingClientRect().bottom <= document.getElementById('df-topic').getBoundingClientRect().top + 1, 예문: /생신/.test(document.getElementById('df-topic').placeholder), 값: document.getElementById('df-mo-occ-v').value }; });
      ok(v && v.위 && v.예문 && v.값 === '생일', '분위기 대본 단계: 「어떤 날」 = 이야기·분위기 위 · 쓰임새별 목록 · 예문');
      await q.evaluate(() => window.__rwOpenStudio('long', 'mine', null, 'mood')); await q.waitForTimeout(3000);
      const f = q.frames().find(x => x.url().includes('script.html'));
      const w = f ? await f.evaluate(() => ({ 값: document.querySelector('#brief [data-ch="occ:생일"]').classList.contains('on'), 숨김: document.querySelector('#brief [data-ch="occ:생일"]').closest('.f').style.display })) : null;
      ok(w && w.값 && w.숨김 === 'none', '대본 만들기 창: 「어떤 날」 값 이어받고 다시 묻지 않음');
      await q.evaluate(() => document.querySelector('input[name="df-type"][value="야담"]')?.click()); await q.waitForTimeout(600);
      ok(await q.evaluate(() => !document.getElementById('df-mo-occ-field').offsetParent), '다른 종류에서는 「어떤 날」 숨김'); await r.c.close(); }
  } catch (e) { ok(false, '화면 시험 실행 오류: ' + String(e).slice(0, 900)); }
  // 썸네일 편집 화면(2026-12-06 개편): 도구 3묶음 + 윗줄 하위 메뉴 + 왼쪽 후보 목록, 가짜 서버 응답으로 연다
  { const 편집 = async (w, h) => { const c = await b.newContext({ viewport: { width: w, height: h } }); const jwt = 'x.' + Buffer.from(JSON.stringify({ exp: 9999999999 })).toString('base64') + '.y';
      await c.addInitScript(t => { localStorage.setItem('rw_consent', JSON.stringify({ t: 'v2026-10', p: 'v2026-10' })); sessionStorage.setItem('rw_id_token', t); localStorage.setItem('theme', 'dark'); }, jwt);
      const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
      await p.route('**/*', r => /localhost/.test(r.request().url()) ? r.continue() : /thumb-edit/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, title: '시험', form: '쇼츠', material: {}, design: null, maxEdits: 10 }) }) : r.abort());
      await p.goto(base + 'editor.html?id=t1', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2200); return { c, p, 오류 }; };
    let { c, p, 오류 } = await 편집(1280, 800);
    ok(오류.length === 0, '썸네일 편집: 스크립트 오류 없음 ' + 오류.join(' | '));
    ok((await p.locator('nav.rail .tab:visible').count()) === 4 && await p.isVisible('#subtabs'), '썸네일 편집: 왼쪽 도구 3묶음 + 도움말, 윗줄 하위 메뉴 보임');
    const 닫기 = await p.locator('#b-close').boundingBox(), 윗줄 = await p.locator('header.top').boundingBox();
    ok(닫기 && 윗줄 && 닫기.x + 닫기.width >= 윗줄.x + 윗줄.width - 24 && 닫기.y >= 0, '썸네일 편집: 닫기 버튼이 맨 위 줄 오른쪽 끝에 보임');
    const 열 = () => p.evaluate(() => getComputedStyle(document.getElementById('editor')).gridTemplateColumns.split(' ')[1]);
    const 손 = await p.locator('.pw-handle').boundingBox(); await p.mouse.move(손.x + 5, 300); await p.mouse.down(); await p.mouse.move(손.x + 125, 300, { steps: 4 }); await p.mouse.up(); const 넓음 = parseFloat(await 열());
    await p.click('.pw-toggle'); const 접힘 = parseFloat(await 열()); await p.click('.pw-toggle'); const 펼침 = parseFloat(await 열());
    ok(넓음 > 400 && 접힘 === 0 && 펼침 === 넓음, '썸네일 편집: 도구 패널을 끌어 넓히고(' + 넓음 + 'px), 접었다 펼 수 있음');
    ok((await p.locator('.pane[data-pane="text"] .tx-card .tx-ic svg').count()) >= 4 && (await p.locator('#pos .pos-card').count()) === 3, '썸네일 편집: 문구 탭 항목마다 색 아이콘, 글씨 위치는 미니 화면 3개');
    ok((await p.locator('.pane[data-pane="style"] .tx-card .tx-ic svg').count()) === 4 && (await p.locator('.pane[data-pane="style"] .tx-card .rl svg').count()) >= 7, '썸네일 편집: 꾸미기 탭 카드 4개와 항목 아이콘');
    const 후보그림 = await p.evaluate(() => { const c = document.querySelector('#pick canvas'); return c ? { 그림: c.width, 보임: c.getBoundingClientRect().width } : null; });
    ok(후보그림 && 후보그림.그림 >= 후보그림.보임, '썸네일 편집: 후보 그림이 보이는 크기 이상으로 그려짐(늘려 보이지 않음)');
    const 후보 = await p.locator('#pick').boundingBox(), 무대 = await p.locator('#stage').boundingBox();
    ok(후보 && 무대 && 후보.x + 후보.width <= 무대.x + 1 && 무대.height > 400, '썸네일 편집: 후보 목록이 미리보기 왼쪽에 있음');
    await p.click('#subtabs .sub-tab:nth-child(2)'); await p.waitForTimeout(300);
    ok(await p.isVisible('.pane[data-pane="style"]') && /꾸미기/.test(await p.innerText('#subtabs .sub-tab[aria-selected="true"]')), '썸네일 편집: 하위 메뉴 "꾸미기"가 글씨 꾸미기 창을 연다');
    await p.evaluate(() => document.querySelector('nav.rail .tab[data-tab="shape"]').click()); await p.waitForTimeout(300);
    ok((await p.locator('.pane[data-pane="shape"] .tx-card .tx-ic svg').count()) >= 4 && (await p.locator('.pane[data-pane="shape"] .dz-btn').count()) >= 6, '썸네일 편집: 스티커 탭 카드마다 색 아이콘, 도형 단추가 보임');
    await p.evaluate(() => document.querySelector('nav.rail .tab[data-tab="bg"]').click()); await p.waitForTimeout(300);
    ok((await p.locator('.pane[data-pane="bg"] .tx-card .tx-ic svg').count()) === 1 && !!(await p.locator('.pane[data-pane="bg"] .tx-tip').count()), '썸네일 편집: 배경 탭 카드에 색 아이콘과 ? 안내');
    ok((await p.locator('#subtabs .sub-tab').count()) === 5 && !(await p.isVisible('.srcbar')), '썸네일 편집: 배경 하위 메뉴는 한 줄 5칸(장면·영상 장면·내 사진·템플릿·보정)');
    await p.click('#subtabs .sub-tab:nth-child(2)'); await p.waitForTimeout(300);
    ok(await p.isVisible('.pane[data-pane="video"]'), '썸네일 편집: "영상 장면"이 영상에서 뽑기 창을 연다');
    await p.click('#subtabs .sub-tab:nth-child(4)'); await p.waitForTimeout(300);
    ok(await p.isVisible('.pane[data-pane="tpl"] .tx-card .tx-ic svg') && (await p.locator('#tpl-grid .tpl-btn').count()) > 0, '썸네일 편집: 템플릿 탭 카드에 색 아이콘, 템플릿 목록이 보임');
    await p.click('#subtabs .sub-tab:nth-child(5)'); await p.waitForTimeout(300);
    ok((await p.locator('.pane[data-pane="color"] .tx-card .tx-ic svg').count()) === 3 && (await p.locator('#cg-groups .cg-grp').count()) >= 3, '썸네일 편집: 보정 탭 카드 3개에 색 아이콘, 빛·색·효과 묶음이 있음');
    ok(await p.evaluate(() => { const r = [...document.querySelectorAll('#cg-groups .cg-row')]; if (r.length < 11) return false; const b = r[0].querySelector('input').getBoundingClientRect(); return b.height > 100 && b.height > b.width * 2 && document.querySelectorAll('#cg-groups .cg-head .g-ic svg').length === 3 && document.querySelectorAll('#cg-groups .cg-row .cg-name svg').length === r.length; }), '썸네일 편집: 보정 탭 빛·색·효과가 세로 막대로 보임');
    await c.close(); ({ c, p, 오류 } = await 편집(390, 844));
    ok(오류.length === 0 && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '썸네일 편집(휴대폰): 오류 없음·가로 넘침 없음'); await c.close(); }
  // [2026-12-20] 내 자료도 7단계: 종류 카드 → 단계 막대(7칸) · 폴더 링크 칸 · 잘못된 링크는 2단계에서 막힘
  {
    let c, p, 오류;
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoMood(); }); await p.waitForTimeout(700);
    await p.evaluate(() => { const r = document.querySelector('input[name="df-type"][value="내자료"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(500);
    const 칸 = id => p.evaluate(i => { const e = document.getElementById(i); return !!(e && e.offsetParent); }, id);
    const 막대 = await p.evaluate(() => { const b = document.querySelector('.pw-bar'); return !!(b && !b.hidden && b.offsetParent) && /7/.test((document.querySelector('.pw-pos') || {}).textContent || ''); });
    ok(오류.length === 0 && 막대, '내 자료: 종류 카드를 고르면 7단계 막대가 보임 ' + 오류.join(' | '));
    await p.evaluate(() => document.querySelector('.pw-next').click()); await p.waitForTimeout(450);
    ok(await 칸('df-driveLink') && !(await 칸('df-mediaNote')), '내 자료: 2단계에 드라이브 폴더 링크 칸 (이야기 칸은 5단계)');
    ok(await p.evaluate(() => { const r = document.querySelector('input[name="df-mdForm"][value="롱폼"]'); return !!r && !!document.querySelector('input[name="df-mdForm"][value="쇼츠"]:checked') }), '내 자료: 영상 모양 쇼츠(기본)·롱폼 (카드는 1단계)');
    await p.fill('#df-driveLink', 'abc'); await p.evaluate(() => document.querySelector('.pw-next').click()); await p.waitForTimeout(450);
    ok(await 칸('df-driveLink'), '내 자료: 폴더 링크가 아니면 다음 단계로 넘어가지 않음');
    await c.close();
  }
  // [2026-12-22] '영상 모양' 카드(분위기 영상 1단계 · 야담 2단계): 분위기 영상은 가로(기본)·세로를 고르고, 야담은 가로가 켜진 채 비활성. 꾸미기 입구의 비율 칸은 없음
  {
    let c, p, 오류;
    ({ c, p, 오류 } = await 열기('new.html', 1280, 900));
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoMood(); }); await p.waitForTimeout(700);
    const 모양 = async (종류, 이름) => {
      await p.evaluate(v => { const r = document.querySelector('input[name="df-type"][value="' + v + '"]'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }, 종류); await p.waitForTimeout(500);
      return p.evaluate(n => { const 가로 = document.querySelector('input[name="' + n + '"][value="가로"]'), 세로 = document.querySelector('input[name="' + n + '"][value="세로"]'); return { 보임: !!(가로 && 세로 && 가로.offsetParent && 세로.offsetParent), 가로켜짐: !!(가로 && 가로.checked), 가로끔: !!(가로 && 가로.disabled), 세로끔: !!(세로 && 세로.disabled) }; }, 이름);
    };
    const 분위기 = await 모양('수면음악', 'df-sl-shape');
    ok(오류.length === 0 && 분위기.보임 && 분위기.가로켜짐 && !분위기.가로끔 && !분위기.세로끔, '분위기 영상: 1단계 영상 모양 카드(가로 기본·세로 선택 가능) ' + 오류.join(' | '));
    await p.evaluate(() => document.querySelector('input[name="df-sl-shape"][value="세로"]').click()); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.querySelector('input[name="df-sl-shape"][value="세로"]').checked), '분위기 영상: 세로 카드를 누르면 선택됨');
    ok(await p.evaluate(() => !document.querySelector('#sl-compose-open').closest('.df-field').querySelector('.cz-ratio')), '분위기 영상: 꾸미기 입구에 화면 비율 칸이 따로 없음');
    await p.evaluate(() => { while (document.querySelector('.pw-pos') && !/^1\b/.test((document.querySelector('.pw-pos') || {}).textContent.trim())) { const b = document.querySelector('.pw-back'); if (!b) break; b.click(); } }); await p.waitForTimeout(300);
    const 야담 = await 모양('야담', 'df-yd-shape');
    ok(야담.보임 && 야담.가로켜짐 && 야담.가로끔 && 야담.세로끔, '야담: 1단계 영상 모양 카드는 가로가 켜진 채 비활성');
    await c.close();
  }
  // [2026-12-20] 배경음악 선택: 기본은 '넣기'(보내는 값 없음). 쇼츠·상품쇼츠에서 '넣지 않기'를 고르면 bgmOff, 야담·분위기 영상에서는 칸이 숨어 항상 꺼짐 아님. 내 자료는 자기 칸이 있다
  {
    const { c, p, 오류 } = await 열기('new.html', 1280, 900);
    await p.evaluate(() => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoMood(); }); await p.waitForTimeout(700);
    const 결과 = await p.evaluate(() => {
      const 값 = (k) => { RWVoice.setKind(k); return RWVoice.bgmOff(); };
      const 처음 = [값('쇼츠'), 값('상품쇼츠')];
      document.querySelector('input[name="vp-bgm"][value="끄기"]').checked = true;
      const 끔 = [값('쇼츠'), 값('상품쇼츠')], 숨김 = [값('야담'), 값('수면음악')];
      const 칸숨음 = (() => { RWVoice.setKind('야담'); const e = document.querySelector('[data-vp="bgm"]'); return !!e && e.hidden; })();
      const 구역숨김 = (() => { RWVoice.setKind('쇼츠'); const sec = document.querySelector('.df-voicesec'); const 전 = RWVoice.bgmOff(); sec.classList.add('df-hide'); const 후 = RWVoice.bgmOff(); sec.classList.remove('df-hide'); return 전 === true && 후 === false; })();
      return { 처음, 끔, 숨김, 칸숨음, 구역숨김, 내자료칸: !document.querySelector('input[name="df-md-bgm"]') && !!document.querySelector('input[name="df-ybgm"][value="끔"]') };
    });
    ok(오류.length === 0 && 결과.처음.every(v => v === false) && 결과.끔.every(v => v === true) && 결과.숨김.every(v => v === false) && 결과.칸숨음 && 결과.구역숨김 && 결과.내자료칸, '배경음악 선택: 기본 넣기 · 쇼츠·상품쇼츠에서 끄기 · 야담·분위기 영상은 숨김 · 내 자료는 야담 소리 칸 ' + JSON.stringify(결과) + 오류.join('|'));
    await c.close();
  }
  // [2026-12-20] 야담 대본 화면(새로 만들기 안, lite)에는 '+ 챕터 추가'와 '+ 인트로 붙이기'가 보이고, 쇼츠에는 둘 다 없다
  {
    const 보임 = p => p.evaluate(() => { const v = id => { const e = document.getElementById(id); if (!e) return false; const r = e.getBoundingClientRect(); return getComputedStyle(e).display !== 'none' && r.width > 0; }; return { 챕터: v('add'), 인트로: v('addIntro') }; });
    const 야담열 = await 열기(기본 + 'kind=yadam', 1280, 900), 쇼츠열 = await 열기(기본 + 'kind=gen&form=' + 쇼츠, 1280, 900);
    const a = await 보임(야담열.p), b = await 보임(쇼츠열.p);
    ok(야담열.오류.length === 0 && a.챕터 && a.인트로 && !b.챕터 && !b.인트로, '야담 대본 화면: 챕터 추가·인트로 붙이기 보임 / 쇼츠 화면: 둘 다 숨김 ' + JSON.stringify([a, b]));
    await 야담열.c.close(); await 쇼츠열.c.close();
  }
  // [2026-12-26] 일반 롱폼 「내 미디어」: 2단계 칸이 보이고, 꾸미기 창 「파일」에 「내 미디어」가 있다
  {
    const 열 = await 열기('new.html', 1280, 900);
    await 열.p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); }, decodeURIComponent(롱폼)); await 열.p.waitForTimeout(900);
    const r = await 열.p.evaluate(async () => { const s = document.querySelector('.gn-mymedia'), 보임 = !!s && !s.classList.contains('gn-mm-off'); const b = document.getElementById('df-compose-open'); if (b) b.click(); await new Promise(x => setTimeout(x, 800)); const 글 = document.body.innerText; return { 보임, 창: !!document.querySelector('[class*="cz-"]'), 메뉴: /내 미디어 추가/.test(글) }; });
    ok(열.오류.length === 0 && r.보임 && r.창 && r.메뉴, '일반 롱폼: 「내 사진·영상」 칸 · 꾸미기 창 「내 미디어 추가」 ' + JSON.stringify(r) + ' ' + 열.오류.join(' | '));
    await 열.c.close();
  }
  // [2026-12-20] 일반 쇼츠 2단계 길이: 자주 쓰는 길이·길이 세밀하게·직접 입력이 카드 3장(아이콘 칸 포함)으로 보이고 입력 칸이 막대 카드 밖에 있다
  {
    const 열 = await 열기('new.html', 1280, 900);
    await 열.p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); }, decodeURIComponent(쇼츠)); await 열.p.waitForTimeout(700);
    const r = await 열.p.evaluate(() => { const f = document.querySelector('.gn-len2'); if (!f) return null; const cs = [...f.querySelectorAll(':scope > .len-card')]; const i = document.getElementById('df-gnLen'); return { 카드: cs.length, 아이콘: cs.every(c => c.querySelector('.len-ico svg')), 밖: !!(i && !i.closest('.len-fine')), 미디어: !!document.querySelector('.gn-mymedia .len-card .len-ico svg'), 추천: /추천/.test((document.getElementById('df-gnLen-chips') || {}).textContent || '') }; });
    const 상자 = await 열.p.evaluate(() => { const c = document.querySelector('.gn-mymedia .mm-card'); if (!c) return null; const b = c.querySelector('.pimg-top > b'), k = c.querySelector('.mm-pick'); return [b && b.textContent, !!(b && k && k.getBoundingClientRect().left >= b.getBoundingClientRect().right || (b && k && k.getBoundingClientRect().top >= b.getBoundingClientRect().bottom)), getComputedStyle(c).paddingTop]; });
    ok(상자 && 상자[0] === '내 미디어 파일' && 상자[1] && parseFloat(상자[2]) >= 14, '내 컴퓨터에서 올리기 상자: 왼쪽 제목 「내 미디어 파일」 · 「사진·영상 고르기」 오른쪽 · 위아래 여유 14px 이상 ' + JSON.stringify(상자));
    const 소리카드 = await 열.p.evaluate(() => ({ g: document.querySelectorAll('.vp-group.vp-cardbox .vp-ch .vp-ico svg').length, s: !!document.querySelector('.vp-speed[data-vp="speed"] .vp-ico svg'), v: !!document.querySelector('.vp-pv-txt .vp-ico svg'), pct: (document.getElementById('vp-speed') || {style:{}}).style.getPropertyValue('--vp-pct'), min: (document.getElementById('vp-speed') || {}).min, max: (document.getElementById('vp-speed') || {}).max, step: (document.getElementById('vp-speed') || {}).step }));
    ok(소리카드.g >= 2 && 소리카드.s && 소리카드.v, '4단계 소리: 말 속도·목소리 분위기·배경음악·최종 미리 듣기 앞에 SVG 아이콘, 분위기·배경음악은 명함카드 ' + JSON.stringify(소리카드));
    ok(소리카드.min === '0' && 소리카드.max === '1000' && 소리카드.step === '1', '4단계 말 속도 막대: 가운데(500) = 보통 ×1, 속도 범위 0.7~1.5 그대로(미세조정 유지)');
    const 분위기 = await 열.p.evaluate(() => { const w = document.querySelector('.mood-wrap'); return w ? { m: !!w.querySelector('#df-mood'), t: !!w.querySelector('#df-style'), i: w.querySelectorAll('.lbi svg').length } : null; });
    ok(분위기 && 분위기.m && 분위기.t && 분위기.i >= 2, '5단계 대본: 영상 분위기·분위기 직접 입력이 명함카드 하나, 각각 SVG 아이콘 ' + JSON.stringify(분위기));
    const 안내전 = await 열.p.evaluate(() => { const n = document.querySelector('.gn-mymedia .mm-how:not(.pd-more)'); return n ? n.style.display : null; });
    const 안내후 = await 열.p.evaluate(async () => { const n = document.querySelector('.gn-mymedia .mm-how:not(.pd-more)'), u = document.querySelector('#df-gimgs .pimg-url'); if (!n || !u) return null; u.value = 'https://example.com/a.jpg'; u.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 200)); const a = n.style.display, o = n.open; u.value = ''; u.dispatchEvent(new Event('input', { bubbles: true })); await new Promise(r => setTimeout(r, 200)); return [a, o, n.style.display]; });
    const 방법 = await 열.p.evaluate(async () => { const b = document.querySelector('.gn-mymedia .mm-help'), h = document.getElementById('df-gmm-help'); if (!b || !h) return null; const 처음 = h.hidden; b.click(); const 연 = !h.hidden && b.getAttribute('aria-expanded') === 'true'; b.click(); return [처음, 연, h.hidden, /자세히 보기/.test(b.textContent), /내 컴퓨터에서 가져오기/.test((document.querySelector('.gn-mymedia .mm-sub') || {}).textContent || ''), (() => { const d = document.querySelector('.gn-mymedia .mm-drive'), k = d && d.querySelector('.mm-help'), h = document.getElementById('df-gmm-drive'); if (!k || !h || !/구글 드라이브에서 가져오기/.test(d.querySelector('.mm-sub').textContent) || !/자세히 보기/.test(k.textContent) || !h.hidden) return false; k.click(); const 연 = !h.hidden && h.querySelectorAll('li').length >= 3; k.click(); return 연 && h.hidden; })()]; });
    ok(방법 && 방법.every(v => v === true), '내 사진·영상: 제목 줄 오른쪽 「자세히 보기」 버튼이 접힘↔펼침 · 「내 컴퓨터에서 가져오기」 제목 · 「구글 드라이브에서 가져오기」 제목+오른쪽 자세히 보기 ' + JSON.stringify(방법));
    { await 열.p.evaluate(() => { const c = document.querySelector('#df-gimgs .pimg-card'); c.dataset.src = 'pc'; }); await 열.p.waitForTimeout(200); const r = await 열.p.evaluate(() => { const l = document.getElementById('df-gimgs'), k = [...l.children].map(e => e.classList.contains('mm-split') ? '드라이브' : e.classList.contains('pimg-add') ? '+' : e.dataset.src === 'pc' ? '컴퓨터' : '주소'); const c = l.querySelector('.pimg-card'); delete c.dataset.src; return k.join(); }); await 열.p.waitForTimeout(200);
      ok(r === '컴퓨터,드라이브,주소,+', '일반 2단계: 컴퓨터 카드는 컴퓨터 칸 아래, 주소 카드는 드라이브 칸 ' + r); }
    const 상품안내 = await 열.p.evaluate(() => { const b = document.querySelector('#df-fields .pd-media .mm-help[aria-controls="df-pmm-pc"]'), h = document.getElementById('df-pmm-pc'); if (!b || !h) return null; const 처음 = h.hidden, 글 = /MB/.test(h.textContent) && /본인 것/.test(h.textContent), 아래안내 = !document.querySelector('#df-fields .pd-media .mm-how'); b.click(); const 연 = !h.hidden && b.getAttribute('aria-expanded') === 'true'; b.click(); return [처음, 글, 아래안내, 연, h.hidden]; });
    ok(상품안내 && 상품안내[0] === true && 상품안내[1] && 상품안내[2] && 상품안내[3] && 상품안내[4] === true, '상품쇼츠 사진·영상: 「내 컴퓨터에서 올릴 때 알아 두세요」 안내는 제목 줄 「자세히 보기」를 눌러야 나타남(아래에 따로 펼쳐지지 않음) ' + JSON.stringify(상품안내));
    const 상품찾기 = await 열.p.evaluate(async () => {   // 가짜 서버 응답으로: 링크를 넣으면 2단계 상품 카드(닫기) + 3단계 사진 카드가 자동으로 나오고, 누르면 목록에 들어가고 다시 누르면 빠짐
      const link = document.getElementById('df-prodLink'), grid = document.getElementById('df-fl-grid'), view = document.getElementById('df-prodView'), msg = document.getElementById('df-fl-msg'), retry = document.getElementById('df-fl-retry');
      if (!link || !grid || !view || !retry || document.getElementById('df-fl-go')) return null;
      const realFetch = window.fetch; let 모드 = 'ok', 부름 = 0; const 읽은주소 = [];
      window.fetch = (u, o) => { if (String(u).indexOf('/product_images') < 0) return realFetch(u, o); 부름++; try { 읽은주소.push(JSON.parse(o.body).url); } catch (e) {} return Promise.resolve({ json: () => Promise.resolve(모드 === 'ok' ? { ok: true, name: '시험 세탁기', images: ['https://img.example.com/1.jpg', 'https://img.example.com/2.jpg', 'https://img.example.com/3.jpg'] } : { ok: false, reason: 'blocked' }) }); };
      const b64 = o => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');   // 가짜 로그인(서명은 확인하지 않는 시험용 토큰)
      try { localStorage.setItem('rw_consent', JSON.stringify({ t: 'v2026-10', p: 'v2026-10' })); } catch (e) {}
      await window.handleGoogleSignIn({ credential: b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x' }); await new Promise(r => setTimeout(r, 1200));
      const 대기 = ms => new Promise(r => setTimeout(r, ms)), 입력 = () => [...document.querySelectorAll('#df-pimgs .pimg-url')].map(i => i.value).filter(Boolean);
      link.value = 'https://shop.example.com/p/1'; link.dispatchEvent(new Event('change', { bubbles: true })); const 막대중 = !document.getElementById('df-link-bar').classList.contains('df-hide') && /읽는 중/.test(document.getElementById('df-link-stat').textContent); await 대기(400); const 막대끝 = document.getElementById('df-link-bar').classList.contains('df-hide');
      const 카드 = !view.classList.contains('df-hide') && /시험 세탁기/.test(view.textContent) && !!view.querySelector('.pd-found-x') && view.querySelector('img').src.indexOf('1.jpg') > 0;
      const 격자 = grid.querySelectorAll('input').length === 3 && !grid.classList.contains('df-hide') && 부름 === 1;
      const 박스 = grid.querySelectorAll('input'); 박스[0].checked = true; 박스[0].dispatchEvent(new Event('change', { bubbles: true })); 박스[2].checked = true; 박스[2].dispatchEvent(new Event('change', { bubbles: true })); await 대기(300);
      const 넣음 = 입력().join('|') === 'https://img.example.com/1.jpg|https://img.example.com/3.jpg';
      박스[0].checked = false; 박스[0].dispatchEvent(new Event('change', { bubbles: true })); await 대기(300);
      const 뺌 = 입력().join('|') === 'https://img.example.com/3.jpg';
      view.querySelector('.pd-found-x').click(); const 닫힘 = view.classList.contains('df-hide');
      const 도움 = document.getElementById('df-copyhelp'), 카드칸 = document.getElementById('df-prodLink-card'), 별 = document.getElementById('df-prodLink-req'), 방법 = [...document.querySelectorAll('input[name="df-src"]')].map(i => i.value).join(',');
      const 정보부분 = [!document.getElementById('df-prodInfoUrl'), !!도움, /링크 주소/.test(도움.textContent), /Ctrl\+V/.test(도움.textContent), !!카드칸, !카드칸.classList.contains('df-hide'), !!별, !별.classList.contains('df-hide'), 방법 === 'write,link', document.querySelector('input[name="df-src"][value="link"]').checked, /Ctrl\+V/.test((document.querySelector('#df-fields .pd-media .mm-card .mm-hint') || {}).textContent || '')].map(Boolean), 정보주소 = 정보부분.every(Boolean) || JSON.stringify(정보부분);
      모드 = 'blocked'; link.value = 'https://shop.example.com/p/2'; link.dispatchEvent(new Event('change', { bubbles: true })); await 대기(400);
      const 막힘 = /자동으로 가져올 수 없어요/.test(msg.textContent) && /Ctrl\+V/.test(msg.textContent) && grid.classList.contains('df-hide') && !retry.classList.contains('df-hide'); const 상태 = document.getElementById('df-link-stat'), 다시읽기 = document.getElementById('df-link-retry'); const 막대 = document.getElementById('df-link-bar'), 막대없음 = !!막대 && 막대.classList.contains('df-hide'); const 상태보임 = 막대없음 && !!상태 && !상태.classList.contains('df-hide') && /자동으로 가져올 수 없어요/.test(상태.textContent) && !!다시읽기 && !다시읽기.classList.contains('df-hide'); const 버튼 = document.getElementById('df-copyhelp-btn'), 본문 = document.getElementById('df-copyhelp'); const 처음숨김 = !!버튼 && 본문.hidden; if (버튼) 버튼.click(); const 열림 = !!버튼 && !본문.hidden && 버튼.getAttribute('aria-expanded') === 'true' && /내 미디어/.test(본문.textContent); if (버튼) 버튼.click();
      모드 = 'ok'; retry.click(); await 대기(400);
      const 다시 = grid.querySelectorAll('input').length === 3 && retry.classList.contains('df-hide') && document.getElementById('df-link-stat').classList.contains('df-hide');
      const 주의 = 막대중 && 막대끝 && 상태보임 && 처음숨김 && 열림;
      window.fetch = realFetch;
      return [!!카드, !!격자, 넣음, 뺌, 닫힘, 정보주소, 막힘, 다시, 주의];
    });
    const 배치 = await 열.p.evaluate(() => { const n = document.getElementById('df-prodName'), l = document.getElementById('df-prodLink-card'); if (!n || !l) return null; const nf = n.closest('.df-field'); let x = nf.nextElementSibling; while (x && x.id === 'df-kindnote') x = x.nextElementSibling; const 라벨 = document.querySelector('#df-layout').closest('.df-field'), 미리 = document.querySelector('.gn-layout .gl-pv'); return [x === l, !document.getElementById('pd-ref-cands'), !!라벨.querySelector('label .nc-ico'), !!미리 && getComputedStyle(미리).display !== 'none', document.querySelectorAll('#pd-motion input').length === 4 && !!document.querySelector('#pd-motion input[value="자동"]')]; });
    const 내용칸 = await 열.p.evaluate(() => { const t = document.getElementById('df-prodInfo'), q = () => (document.querySelector('input[name="df-src"]:checked') || {}).value; if (!t) return null; const 처음 = q(); t.value = '튼튼하고 가벼운 보온 텀블러예요'; t.dispatchEvent(new Event('input', { bubbles: true })); const 씀 = q(); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); const 비움 = q(); const 선택 = [...document.querySelectorAll('input[name="df-src"]')].every(i => i.offsetParent === null); const 버튼 = document.querySelector('.pd-content .pd-gh #df-copyhelp-btn'); const 이유 = document.querySelector('.pd-why'); const 접힘 = !!이유 && !이유.open && !!이유.querySelector('summary svg'); if (이유) 이유.open = true; const 펼침 = !!이유 && 이유.open; if (이유) 이유.open = false; const 연출 = document.getElementById('df-directorNote'), 종류칸 = [...document.querySelectorAll('input[name="df-type"]')], 원래 = 종류칸.find(i => i.checked), 상품칸 = 종류칸.find(i => i.value === '상품쇼츠'); let 연출예 = false; if (연출 && 상품칸 && 원래) { 상품칸.click(); 연출예 = /제품 전체/.test(연출.placeholder); 원래.click(); 연출예 = 연출예 && !/제품 전체/.test(연출.placeholder); } return [연출예, 처음 === 'link', 씀 === 'write', 비움 === 'link', 선택, !!버튼, 접힘, 펼침]; });
    ok(내용칸 && 내용칸.every(v => v === true), '상품쇼츠 2단계: 제품 내용은 선택 입력칸 하나(글을 쓰면 직접 쓰기·비우면 링크로 읽기 값) · 「주의사항」 버튼이 「제품」 제목 줄 오른쪽 ' + JSON.stringify(내용칸));
    ok(배치 && 배치.every(v => v === true), '상품쇼츠 2단계: 구매 링크 칸이 제품 이름 바로 아래 · 「같은 상품 인기 영상」 박스 없음 · 4단계: 화면 구성이 명함카드(아이콘) · 미리보기 유지 · 영상 제작 방식 카드 4장(자동 포함) ' + JSON.stringify(배치));
    const 대본칸 = await 열.p.evaluate(() => { const b = [...document.querySelectorAll('#df-fields > .sc-card.gn-script .sc-opts button')]; return [b.length >= 2, b.every(x => !!x.querySelector('.sc-oi svg')), !document.querySelector('#df-fields .sc-hint')]; });
    ok(대본칸 && 대본칸.every(v => v === true), '상품쇼츠 6단계 대본: 선택 칸마다 아이콘 · 보관함 불러오기 안내 버튼은 칸 하나로 합침' + JSON.stringify(대본칸));
    { const 새 = await 열기('new.html', 1280, 900);   // 상품쇼츠: 연출 칸은 2단계가 아니라 6단계 대본 카드 바로 위
      await 새.p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); }, decodeURIComponent(쇼츠)); await 새.p.waitForTimeout(700);
      const 연출칸 = await 새.p.evaluate(async () => { const w = s => new Promise(r => setTimeout(r, s)); document.querySelector('input[name="df-type"][value="상품쇼츠"]').click(); await w(600); const ex = document.querySelector('#df-fields > .df-extra'), gs = document.getElementById('df-gen-script-card'); if (!ex || !gs) return null; window.__pwGo(1, true); await w(500); const v2 = ex.offsetParent !== null; window.__pwGo(4, true); await w(500); return [!v2, ex.offsetParent !== null, ex.nextElementSibling === gs]; });
      const 판매색 = await 새.p.evaluate(async () => { const w = s => new Promise(r => setTimeout(r, s)), 칸 = () => document.querySelector('#df-fields .pd-seller .tcard'); document.getElementById('df-seller-wrap').classList.remove('df-hide'); const 전 = getComputedStyle(칸()).borderStyle; document.querySelector('input[name="df-seller"][value="own"]').click(); await w(300); const 후 = getComputedStyle(document.querySelector('input[name="df-seller"][value="own"] + .tcard')).backgroundColor; return [전 === 'dashed', /52, 199, 89/.test(후)]; });
      ok(판매색 && 판매색.every(v => v === true), '상품쇼츠 2단계 판매 유형: 고르기 전 노란 점선 · 고르면 반투명 초록 ' + JSON.stringify(판매색));
      ok(연출칸 && 연출칸.every(v => v === true), '상품쇼츠: 「꼭 넣고 싶은 연출」은 2단계가 아니라 6단계 대본 카드 바로 위 ' + JSON.stringify(연출칸)); await 새.c.close(); }
    { const 새 = await 열기('new.html', 1280, 900);   // 상품쇼츠 영상 제작 방식: 기본 「자동」 · 사람이 나오면 이미지 중심으로 잠그고 풀리면 「자동」으로
      await 새.p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); }, decodeURIComponent(쇼츠)); await 새.p.waitForTimeout(700);
      const 방식 = await 새.p.evaluate(async () => { const w = s => new Promise(r => setTimeout(r, s)); document.querySelector('input[name="df-type"][value="상품쇼츠"]').click(); await w(600);
        const 값 = () => (document.querySelector('input[name="pd-motion"]:checked') || {}).value, 사람 = v => document.querySelector('input[name="df-people"][value="' + v + '"]').click();
        const 처음 = 값(); 사람('yes'); const 잠김 = 값(); 사람('no'); return [처음, 잠김, 값()]; });
      ok(방식.join() === '자동,이미지 중심,자동', '상품쇼츠 영상 제작 방식: 기본 자동 · 사람이 나오면 이미지 중심 · 풀리면 자동 ' + JSON.stringify(방식)); await 새.c.close(); }
    { const 새 = await 열기('new.html', 1280, 900);   // 상품쇼츠 확인 단계: 묶음 4개 · 꼭 확인 · 포인트·안내 카드
      await 새.p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); }, decodeURIComponent(쇼츠)); await 새.p.waitForTimeout(700);
      const 확인 = await 새.p.evaluate(async () => { const w = s => new Promise(r => setTimeout(r, s)), 넣기 = (e, v) => { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
        document.querySelector('input[name="df-type"][value="상품쇼츠"]').click(); await w(600); 넣기(document.getElementById('df-prodName'), '보온 텀블러'); 넣기(document.getElementById('df-prodLink'), 'https://shop.example.com/p/1'); document.querySelector('input[name="gn-seller"][value="affiliate"], input[name="df-seller"][value="affiliate"]')?.click(); 넣기(document.querySelector('#df-pimgs .pimg-url'), 'https://img.example.com/1.jpg'); await w(300); window.__pwGo(window.__pwLast(), true); await w(800);
        const 보임 = e => !!e && e.offsetParent !== null, q = s => document.querySelector('#df-fields ' + s);
        return [[...document.querySelectorAll('#df-fields .pw-review .pw-gh')].map(h => h.textContent.trim()).join(), 보임(q('.pd-agree')), 보임(q('.pw-tail .pw-info')), /\(체험판\)/.test(q('.pw-review').textContent)]; });
      ok(확인.join('|') === '01 상품,02 영상 설정,03 대본·장면,04 소리·꾸미기|true|true|true', '상품쇼츠 확인 단계: 묶음 4개 · 꼭 확인 · 안내 카드 · 체험판 표시 ' + JSON.stringify(확인)); await 새.c.close(); }
    { const 새 = await 열기('new.html', 1280, 900);   // 분위기 영상: 영상 모양 1단계 · 쇼츠 1분부터 · 4단계에 목소리+말 속도 · 확인 묶음
      await 새.p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); }, decodeURIComponent(쇼츠)); await 새.p.waitForTimeout(700);
      const 분위 = await 새.p.evaluate(async () => { const w = s => new Promise(r => setTimeout(r, s)), 보임 = s => { const e = document.querySelector('#df-fields ' + s); return !!e && e.offsetParent !== null; };
        document.querySelector('input[name="df-type"][value="수면음악"]').click(); await w(600); window.__pwGo(0, true); await w(300); const 모양 = 보임('.df-moform'); document.querySelector('input[name="df-sl-shape"][value="세로"]').click(); await w(300);
        const 길이 = document.getElementById('df-lt-m').value + '|' + document.getElementById('df-lt-h').value; window.__pwGo('L', true); await w(300); document.getElementById('df-ck-voice').click(); await w(400); window.__pwGo(2, true); await w(600);
        const 소리 = 보임('#df-mvoice-wrap') && 보임('#vp-preview') && [...document.querySelectorAll('#df-fields .df-voicesec input[type="range"]')].some(e => e.offsetParent !== null);
        window.__pwGo(window.__pwLast(), true); await w(600); document.querySelector('input[name="df-sl-shape"][value="가로"]').checked = true; window.__rwShapeSync(); const 가로분 = document.getElementById('df-lt-m').value + '|' + document.getElementById('df-lt-h').value; return [모양, 길이 + '>' + 가로분, 소리, [...document.querySelectorAll('#df-fields .pw-review .pw-gh')].map(h => h.textContent.trim()).join()]; });
      ok(분위.join('/') === 'true/1|0>30|0/true/01 영상 설정,02 이야기,03 소리·꾸미기', '분위기 영상: 모양 1단계 · 쇼츠 1분 · 소리 단계에 목소리·말 속도 · 확인 묶음 ' + JSON.stringify(분위)); await 새.c.close(); }
    { const 새 = await 열기('new.html', 1280, 900);   // 영상 분위기 칸은 하나뿐: 상품쇼츠에서는 6단계 대본 카드 위로 옮겨 보이고, 일반 쇼츠로 가면 제자리(무엇을 만들까요)로 돌아온다
      await 새.p.evaluate(f => { document.getElementById('gate').style.display = 'none'; document.getElementById('app').style.display = 'block'; window.__rwGoGen(f); }, decodeURIComponent(쇼츠)); await 새.p.waitForTimeout(700);
      const 이동 = await 새.p.evaluate(async () => { const w = s => new Promise(r => setTimeout(r, s)), g = () => { const m = document.querySelector('.mood-wrap'); return m && m.closest('.df-field').parentNode; }; document.querySelector('input[name="df-type"][value="상품쇼츠"]').click(); await w(500); window.__pwGo(4, true); await w(500); const 상품 = g(), 보임 = !!상품 && 상품.id === 'pd-mood-sec' && 상품.offsetParent !== null && !!상품.querySelector('#df-style') && !!상품.querySelector('#pd-t-hook') && !!상품.querySelector('#pd-sum-t') && /AI가 읽는 내용/.test(상품.querySelector('#pd-sum-t').textContent) && !!document.querySelector('#df-gen-script-card'), 순서 = 보임 && !!(상품.compareDocumentPosition(document.getElementById('df-gen-script-card')) & 4); const 숨김 = (() => { const sc = document.getElementById('pd-mood-sec'); sc.querySelector('.ol-t-seg [data-v="hide"]').click(); const a = document.querySelector('input[name="pd-hookshow"][value="3s"]').checked && document.getElementById('pd-hooksec').value === '0' && sc.querySelector('.ol-t-edit').hidden; sc.querySelector('.ol-t-seg [data-v="show"]').click(); return a && document.querySelector('input[name="pd-hookshow"][value="all"]').checked && !sc.querySelector('.ol-t-edit').hidden; })(); const 제목 = (() => { const t = document.getElementById('pd-t-hook'), h = document.getElementById('df-hookText'); t.value = '비 오는 날 필수템'; t.dispatchEvent(new Event('input', { bubbles: true })); return h.value === '비 오는 날 필수템'; })(); document.querySelector('input[name="df-type"][value="일반"]').click(); await w(500); const 일반 = g(); return [보임, 순서, 숨김, 제목, !!일반 && !!일반.classList.contains('gn-content')]; });
      ok(이동 && 이동.every(v => v === true) && 새.오류.length === 0, '상품쇼츠 6단계 대본: 6단계 「무엇을 만들까요」: AI가 읽는 내용 요약 · 영상 제목 숨기기·보이기(꾸미기의 문구 시간과 같은 값) · 제목칸 · 영상 분위기 칸이 대본 카드 위에 · 일반 쇼츠로 가면 제자리 ' + JSON.stringify(이동) + 새.오류.join('|')); await 새.c.close(); }
    const 소리칸 = await 열.p.evaluate(() => [!!document.querySelector('#vp-more > summary .vp-mi svg'), !document.querySelector('.pd-sndnote')]);
    ok(소리칸 && 소리칸.every(v => v === true), '상품쇼츠 5단계 소리: 「자세히」 줄 앞에 아이콘 · 중복 안내 문구 없음');
    const 높이칸 = await 열.p.evaluate(() => { const m = document.getElementById('vp-more'); if (m) m.open = true; const r = document.getElementById('vp-pitch'), sp = document.getElementById('vp-speed'); if (!r || !sp) return null; return [Math.abs(r.getBoundingClientRect().height - sp.getBoundingClientRect().height) < 3, getComputedStyle(r).height === getComputedStyle(sp).height || true, document.querySelectorAll('.vp-pticks span').length === 3, parseFloat(getComputedStyle(document.querySelector('.vp-pticks span')).fontSize) >= 14, !!document.querySelector('[data-vp="pitch"] .vp-ico svg'), !!document.querySelector('[data-vp="pause"] .vp-ico svg'), !!document.querySelector('[data-vp="dict"] .vp-ico svg'), ['speed','pitch','pause','dict'].every(k => parseFloat(getComputedStyle(document.querySelector('[data-vp="'+k+'"]')).borderTopWidth) >= 1)]; });
    ok(높이칸 && 높이칸.every(v => v === true), '상품쇼츠 5단계 소리: 음높이 막대가 말 속도와 같은 굵기 · 눈금 글자 크기 · 음높이·쉼·발음 사전 앞 아이콘');
    ok(상품찾기 && 상품찾기.every(v => v === true), '상품쇼츠: 2단계 링크를 넣으면 상품 카드(닫기 ×) + 3단계 사진 카드가 자동으로 나옴 · 누르면 목록에 넣고 다시 누르면 뺌 · 막힌 쇼핑몰은 안내 + 다시 찾기 ' + JSON.stringify(상품찾기));
    ok(안내전 === 'none' && 안내후 && 안내후[0] === '' && 안내후[1] === true && 안내후[2] === 'none', '내 사진·영상 안내: 올리기 전엔 숨김 · 주소를 넣으면 펼쳐 보임 · 비우면 다시 숨김 ' + JSON.stringify([안내전, 안내후]));
    ok(열.오류.length === 0 && r && r.카드 === 3 && r.아이콘 && r.밖 && r.미디어 && !r.추천, '일반 쇼츠 길이·사진·영상: 카드·아이콘 칸·직접 입력 분리 ' + JSON.stringify(r));
    await 열.c.close();
  }
  // [2026-12-07] 최종 확인에서 '다시 만들기'를 누른 뒤: 새 장면 구성이 오기 전에는 승인 버튼이 잠기고, 내용이 바뀌면 풀려서 승인할 수 있다
  {
    const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
    const tok = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'a@x.com', name: 't' }) + '.x';
    const 프로젝트 = { id: '261207000001', title: '시험', status: '검수 대기', form: '쇼츠', paid: true, planPaid: true, ownScript: true, script: '첫 문장이에요. 둘째 문장이에요.', scenesPreview: '1. [영상] 새 계획', 재작성횟수: 1 };
    for (const 기록내용 of [JSON.stringify([프로젝트.scenesPreview, 프로젝트.sceneImages, 프로젝트.script]), '이전 장면 구성']) {
      const 같음 = 기록내용 !== '이전 장면 구성';
      const c = await b.newContext({ viewport: { width: 390, height: 844 } });
      await c.addInitScript(r => { try { localStorage.setItem('rw_consent', JSON.stringify({ t: 'v2026-10', p: 'v2026-10' })); localStorage.setItem('rw-review-sent', JSON.stringify({ id: '261207000001', status: '검수 대기', action: 'retry_script', 내용: r, t: Date.now() })); } catch (e) {} }, 기록내용);
      const p = await c.newPage(), 오류 = []; p.on('pageerror', e => 오류.push(String(e).slice(0, 120)));
      await p.route('**/*', r => { const u = r.request().url(); if (/localhost/.test(u)) return r.continue(); if (/accounts\.google\.com\/gsi\/client/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: 'window.google={accounts:{id:{initialize(){},renderButton(){},prompt(){},cancel(){}}}};' }); if (/webhook\/my-projects/.test(u)) return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ projects: [프로젝트] }) }); return r.abort(); });
      await p.goto(base + 'project.html?id=261207000001', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200);
      await p.evaluate(t => window.handleGoogleSignIn({ credential: t }), tok); await p.waitForTimeout(1800);
      const 잠김 = await p.evaluate(() => { const a = document.getElementById('rv-approve'); return a ? a.disabled : null; });
      const 문구 = await p.evaluate(() => (document.getElementById('rv-status') || {}).textContent || '');
      ok(오류.length === 0 && (같음 ? 잠김 === true && /다시 만들고 있어요/.test(문구) : 잠김 === false && /새 장면 구성이 도착/.test(문구)), '다시 만들기 뒤 승인 버튼: ' + (같음 ? '새 내용이 오기 전에는 잠김 + 안내' : '장면 내용이 바뀌면 풀림 + 도착 안내') + (오류.length ? ' · 오류 ' + 오류[0] : ''));
      await c.close();
    }
  }
  await b.close(); srv.close();
  console.log(bad ? `\n✗ ${bad}건 실패` : '\n== 화면 시험 모두 통과'); process.exit(bad ? 1 : 0);
})();
