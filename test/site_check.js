/* 사이트 시험 관문 (GitHub 자동 검사 + 푸시 전 수동 실행: node test/site_check.js)
 * 1) 모든 HTML 안 스크립트·assets/*.js 문법 검사 (화면이 통째로 멈추는 실수 방지)
 * 2) 주문 화면(new.html)이 보내는 신청 데이터(payload) 항목 목록이 고정본(test/payload_keys.json)과 같은지
 *    - 항목을 일부러 바꿨다면: node test/site_check.js --update 로 고정본을 새로 만들고, 웹_신청_접수가 받는지 함께 확인
 * 3) 요금 기본값이 new.html 과 index.html 에서 같은지
 * 4) 공개 저장소에 비밀값·시트 ID 가 들어가지 않았는지 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..'); let bad = 0;
const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) bad++; };
const htmls = fs.readdirSync(R).filter(f => f.endsWith('.html'));
const jss = fs.readdirSync(path.join(R, 'assets')).filter(f => f.endsWith('.js')).map(f => 'assets/' + f);

// 1) 문법
const 문법 = [];
for (const f of htmls) {
  const s = fs.readFileSync(path.join(R, f), 'utf8'); let i = 0;
  for (const m of s.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
    i++; const attr = m[1] || '';
    if (/\ssrc=/.test(attr) || /type=["'](application\/(ld\+)?json|text\/template)/i.test(attr) || !m[2].trim()) continue;
    try { new vm.Script(m[2], { filename: f + '#script' + i }); } catch (e) { 문법.push(f + ' 스크립트 ' + i + ': ' + e.message); }
  }
}
for (const f of jss) { try { new vm.Script(fs.readFileSync(path.join(R, f), 'utf8'), { filename: f }); } catch (e) { 문법.push(f + ': ' + e.message); } }
ok(!문법.length, `스크립트 문법 (HTML ${htmls.length}개 · JS ${jss.length}개)` + (문법.length ? '\n   ' + 문법.join('\n   ') : ''));

// 2) payload 항목 고정본
const nw = fs.readFileSync(path.join(R, 'new.html'), 'utf8');
const 키 = new Set();
const 첫 = nw.match(/const payload = \{([^\n]*)\};/); ok(!!첫, 'new.html 의 payload 시작 줄을 찾음');
if (첫) for (const m of 첫[1].matchAll(/(?:^|,)\s*(\w+)\s*:/g)) 키.add(m[1]);
for (const m of nw.matchAll(/\bpayload\.(\w+)\s*=(?!=)/g)) 키.add(m[1]);
const 지금 = [...키].sort(), 고정파일 = path.join(__dirname, 'payload_keys.json');
if (process.argv.includes('--update')) { fs.writeFileSync(고정파일, JSON.stringify(지금, null, 1) + '\n'); console.log('고정본을 새로 썼어요 (' + 지금.length + '개)'); }
const 고정 = JSON.parse(fs.readFileSync(고정파일, 'utf8'));
const 더 = 지금.filter(k => !고정.includes(k)), 빠짐 = 고정.filter(k => !지금.includes(k));
ok(!더.length && !빠짐.length, `신청 데이터 항목 ${지금.length}개가 고정본과 같음` + (더.length ? '\n   새로 생김: ' + 더.join(', ') : '') + (빠짐.length ? '\n   없어짐: ' + 빠짐.join(', ') : ''));

// 3) 요금 기본값
const ix = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
const 표 = (s, re) => { const m = s.match(re); return m ? m[1].replace(/\s/g, '') : null; };
const nr = 표(nw, /const MOTION_RATE = (\{[^}]*\})/), ir = 표(ix, /const RATE = (\{[^}]*\})/);
ok(nr && nr === ir, `분당 요금 같음 (new ${nr} / index ${ir})`);
const nb = nw.match(/let PRICE_BASE = (\d+), PRICE_LONG_PCT = (\d+)/), ib = ix.match(/let BASE = (\d+), LONG_PCT = (\d+)/);
ok(nb && ib && nb[1] === ib[1] && nb[2] === ib[2], `기본료·60분 초과 할증 같음 (new ${nb && nb.slice(1)} / index ${ib && ib.slice(1)})`);
const ns = nw.match(/let PRICE_SHORT_SEC = (\d+), PRICE_SHORT_BASE = (\d+)/), is = ix.match(/let SHORT_SEC = (\d+), SHORT_BASE = (\d+)/);
ok(ns && is && ns[1] === is[1] && ns[2] === is[2], `짧은 영상 기준초·기본료 같음 (new ${ns && ns.slice(1)} / index ${is && is.slice(1)})`);

// 4) 비밀값
const 금지 = [/AIza[0-9A-Za-z_-]{30,}/, /\bsk-[A-Za-z0-9_-]{20,}/, /ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /RENDER_TOKEN\s*[=:]\s*['"][^'"]+/, /1LV5rPihWM6t8J3L2Co585r2cC11Z7sVO/];
const 걸림 = [];
for (const f of [...htmls, ...jss]) { const s = fs.readFileSync(path.join(R, f), 'utf8'); 금지.forEach(re => { if (re.test(s)) 걸림.push(f + ' ← ' + re.source.slice(0, 12)); }); }
ok(!걸림.length, '비밀값·시트 ID 없음' + (걸림.length ? '\n   ' + 걸림.join('\n   ') : ''));

// AI 대본 확인 창의 요금 = 대본 작업실 요금 (2026-12-29)
{ const n = require('fs').readFileSync(require('path').join(__dirname, '..', 'new.html'), 'utf8'), s = require('fs').readFileSync(require('path').join(__dirname, '..', 'script.html'), 'utf8');
  const a = n.match(/pm: ([\d.]+), minP: ([\d.]+)/), b = s.match(/var AI_PM=([\d.]+),AI_MIN_P=([\d.]+)/);
  ok(!!a && !!b && +a[1] === +b[1] && +a[2] === +b[2], 'AI 대본 요금: 확인 창 = 대본 작업실'); }
// 5) 한마디 영상(20초 이하) — 20초 이상과 같은 대본 단계, AI 대본만 막힘 (통합 설계서 2026-11-29)
ok(!/payload\.script = \{ title: t\.slice/.test(nw), '한마디: 주제 칸을 대본으로 보내는 예전 처리 없음');
ok(/function 한마디중\(\) \{[\s\S]{0,420}return gnSnapLen\(inp\.value\) <= ONE_LINE_MAX;/.test(nw) && !/!inp \|\| window\.__rwGenScript\) return false/.test(nw), '한마디: 내 대본이 있어도 길이만 보고 판정');
ok(/data-m="skip" aria-pressed="'\+\(mode==='skip'&&!비움\)\+'"'\+\(ol\?' disabled/.test(nw) && /if\(!g&&olNow&&mode==='skip'\)\{mode='mine'/.test(nw), '한마디: AI 대본 버튼만 막고 시작은 내 대본');
ok(/window\.__rwOneKeep/.test(nw) && /function genLen\(x,opt\)\{[^\n]*__rwOneKeep\(charsOf\(x\),sp\)[^\n]*Math\.round\(k\/60\*1000\)\/1000/.test(nw), '한마디: 대본이 고른 길이 안이면 길이 그대로 — 고르는 식은 genLen 한 곳');
ok(/\(window\.__rwGenLen \|\| window\.__rwGenMin\)\(x, \{/.test(nw) && /\(window\.__rwGenLen \|\| window\.__rwGenMin\)\(gx, \{/.test(nw) && /function lenText\(x\)\{return fmtUm\(x\.form,genLen\(x\)\)\}/.test(nw), '길이 정하기: pinGen·신청 값·길이 글이 모두 genLen');
// 행동 시험: genLen·__rwOneKeep 을 꺼내 가짜 화면으로 돌린다 (10초·49자 → 10초 유지, 20초·150자 → 대본 길이, 긴 대본·롱폼 불변)
{
  const vm = require('vm'), 키 = nw.match(/window\.__rwOneKeep = function[\s\S]*?\n  \};/)[0], 길 = nw.match(/function genLen\(x,opt\)\{[^\n]*\}/)[0];
  const 상 = nw.match(/function 한마디상한\([^\n]*\}/)[0], 넘 = nw.match(/window\.__rwOneOver = function[\s\S]*?\n  \};/)[0];
  const 만들기 = (초, 한마디) => { const w = {}; vm.runInNewContext('var window=w;var ONE_LINE_CPS=6.05;var ONE_LINE_MAX=20;function 한마디중(){return ON}function gnSnapLen(v){return Number(v)}var document={getElementById:function(){return{value:SEC}}};function narSpeed(){return 1}function useMin(x,o){return Math.round(x.chars/6.05)/60}function charsOf(x){return x.chars}' + 상 + 키 + 넘 + 길 + ';w.g=genLen;w.o=window.__rwOneOver;w.k=window.__rwOneKeep;', Object.assign(w, { w, ON: 한마디, SEC: 초 })); return w; };
  const a = 만들기(10, true), b = 만들기(20, true), c = 만들기(10, true), d = 만들기(10, false);
  ok(Math.abs(a.g({ chars: 49 }) * 60 - 10) < 0.05, '10초·49자 → 10초 유지(15초 바닥으로 올리지 않음)');
  ok(Math.abs(b.g({ chars: 150 }) * 60 - Math.round(150 / 6.05)) < 1e-6 && b.g({ chars: 100 }) * 60 > 19.9 && b.g({ chars: 100 }) * 60 < 20.1, '20초·150자 → 고른 안이면 20초, 넘치면 대본 길이: ' + b.g({ chars: 150 }) * 60);
  ok(Math.abs(c.g({ chars: 200 }) * 60 - Math.round(200 / 6.05)) < 1e-6, '10초인데 200자 → 대본 길이(고른 초를 넘음)');
  // 넘침 안내: 10초 상한 = floor(10.5×6.05)=63자
  ok(a.o(63, 1) === null && a.o(0, 1) === null, '10초·63자 이내 → 경고 없음');
  const 초과1 = a.o(200, 1); ok(초과1 && 초과1.초 === 10 && 초과1.상한 === 63 && 초과1.맞는초 > 20 && 초과1.한마디유지 === false, '10초·200자 → 경고, 맞는 길이 안내(20초 넘으면 일반 영상 알림): ' + JSON.stringify(초과1));
  const 넘2 = a.o(90, 1); ok(넘2 && 넘2.맞는초 <= 20 && 넘2.한마디유지 === true && 90 <= Math.floor((넘2.맞는초 + 0.5) * 6.05), '10초·90자 → 20초 안의 맞는 길이 안내: ' + JSON.stringify(넘2));
  ok(d.o(200, 1) === null, '한마디 아님 → 경고 없음');
  ok(a.g({ chars: 90 }) * 60 > 10.5, '넘으면 영상 길이는 대본 따라(경고로 알림)');
  ok(Math.abs(d.g({ chars: 49 }) - Math.round(49 / 6.05) / 60) < 1e-9, '한마디 아님(롱폼·20초 초과) → 대본 길이 그대로');
}
ok(/가운데\.disabled = on/.test(nw), '한마디: 가운데영상형 선택 막음');
ok(/function 한마디제목채우기\(on\)/.test(nw) && /gnHookShow = h\.value\.trim\(\) \? 'all' : '0s'/.test(nw), '한마디: 주제·내 대본 제목을 꾸미기 위쪽 문구에 채우고, 제목이 있으면 보이기가 기본');
ok(!/df-ol-est|한마디분량|df-oneline-note/.test(nw) && /tb\.id = 'df-ol-title'/.test(nw), '한마디: 예전 전용 흐리기·분량 안내 없음, 제목 숨기기·보이기 카드는 있음');
ok(/function 제목카드쓰기\(/.test(nw) && /tb\.hidden = !\(제목카드쓰기\(\) && on\)/.test(nw), '제목 카드: 일반 쇼츠 20초 이하에서만 보임(2026-12-28 결정)');
ok(!/webhook\/hook-suggest|후크추천받기|df-ol-ai|data-cand/.test(nw), '신청 화면: AI 후크 추천 버튼 없음(대본 작업실에서만, 2026-11-29 결정)');
ok(/id="df-ol-hook"/.test(nw) && /h\.value = e\.target\.value/.test(nw) && /비워 두면 AI가 만들어요/.test(nw), '영상 제목: 직접 쓰기 칸이 위쪽 문구(df-hookText) 한 곳으로 모임, 비우면 AI');
ok(/class="lbi"[^>]*><svg[\s\S]{0,200}<\/i>대본 내용 /.test(nw) && /<\/i>영상 제목 <span class="lb-note">영상 상단에 보이는 제목이에요/.test(nw) && /어떤 이야기로 만들지 핵심 내용을 적어주세요/.test(nw), '대본 내용·영상 제목 라벨: 색감 아이콘 + 설명 문구(2026-12-20 시안)');
const ws = fs.readFileSync(path.join(R, 'script.html'), 'utf8');
ok(/id="ttlAi"/.test(ws) && /webhook\/hook-suggest/.test(ws) && /hook:\(hookUsed&&cfg\.kind==='gen'&&cfg\.form==='쇼츠'/.test(ws), '대본 작업실: AI 후크 추천 버튼·후보 선택 줄·확정 때 hook 전달(내 대본 일반 쇼츠만)');
ok(/id="ttlLbT">대본 제목<\/span><\/span><span class="ttl-note" id="ttlNote" hidden>영상 상단에 보이는 제목이에요 \(18자까지\)/.test(ws) && /lt\.textContent=vt\?'영상 제목':'대본 제목'/.test(ws) && /\.ttlai-row\[hidden\],\.ttlpick\[hidden\]\{display:none\}/.test(ws), '대본 작업실: 왼쪽 이름 "영상 제목"+설명(쇼츠 일반만 보임), AI 후크 추천 줄은 hidden 이면 안 보임');
ok(/hook:String\(d\.hook\|\|''\)/.test(nw) && /__rwGenScript \|\| \{\}\)\.hook/.test(nw), '신청 화면: 작업실에서 고른 후크를 위쪽 문구에 먼저 채움');

const 테마 = fs.readFileSync(path.join(R, 'assets', 'rw-theme.css'), 'utf8');
ok(/html:root \.breadcrumb \{ font-size: 1rem;/.test(테마) && /\.breadcrumb \.crumb-back \{ min-height: 44px;/.test(테마) && /\.breadcrumb \.here \{ color: var\(--ink\); font-weight: 700;/.test(테마), '상단 길 안내: 글자 1rem · 버튼 높이 44px · 현재 화면 굵게(공통 한 곳)');
ok(/\.crumb-bar \.cb-back \{ min-height: 44px;/.test(fs.readFileSync(path.join(R, 'new.html'), 'utf8')), '새 영상 만들기 화면 상단 길 안내도 같은 크기(버튼 44px)');
const 신청화면 = fs.readFileSync(path.join(R, 'new.html'), 'utf8');
ok(/mode==='mine'&&window\.__rwOpenStudio\)window\.__rwOpenStudio\('long','mine',null,'gen',f\)/.test(신청화면) && !/id="gs-open"/.test(신청화면), '내 대본을 누르면 바로 대본 작업실이 열리고 별도 "대본 만들기" 버튼은 없다');
ok(/const TF_DESC = \{/.test(신청화면) && !/kd\.ex\.forEach/.test(신청화면), '주제 찾기 첫 화면: 주제 예시 대신 짧은 설명(아이콘 그대로)');
ok(['short','long','yadam','mood'].every(k => new RegExp('#topic-hub \\.tf-card\\[data-k="'+k+'"\\][^}]*kind-'+k+'\\.webp').test(신청화면) && fs.existsSync(path.join(R,'assets','kind-'+k+'.webp'))), '주제 찾기 영상 종류 카드: 대본 만들기와 같은 종류 그림·색');
const 테마2 = fs.readFileSync(path.join(R, 'assets', 'rw-theme.css'), 'utf8');
ok(!/\.kd::after\{display:none!important\}/.test(테마2) && /rw-theme\.css\?v=(2026122(1[l-z]|[2-9][a-z])|202[7-9]\d{4}[a-z])/.test(신청화면), '대본 만들기 종류 카드: 오른쪽 그림을 숨기지 않는다(주제 찾기와 같은 디자인)');
ok(!/sh-priv[^}]*max-height/.test(fs.readFileSync(path.join(R, 'assets', 'screens.css'), 'utf8')) && /대본은 <b>이 브라우저의 보관함<\/b>에만 저장되고, 영상 제작을 시작할 때만/.test(신청화면), '대본 보관함 안내: 마우스로 접고 펴는 동작 없이 전부 보이고 문구는 짧게');
ok(/localeCompare\(b\[0\], 'ko'\)/.test(신청화면) && /localeCompare\(b\.p, 'ko'\)/.test(신청화면) && /cal-layout/.test(신청화면) && /cal-card/.test(신청화면) && /calCnt\(/.test(신청화면) && /\.cal-list \{ overflow-y: auto/.test(신청화면) && /is-drag/.test(신청화면) && /\.cal-chips \{ display: grid;/.test(신청화면) && !/cal-bar/.test(신청화면), '상품 캘린더: 왼쪽 보는 방법 버튼 · 오른쪽 세부 항목(가나다 순) · 상품은 줄 목록');
ok(['dashboard.html', 'project.html', 'editor.html'].every(f => /rw-theme\.css\?v=20261130c/.test(fs.readFileSync(path.join(R, f), 'utf8'))), '공통 스타일 새 버전 주소(캐시 갱신)');
{ const 카탈로그 = fs.readFileSync(path.join(R, 'assets', 'voice-catalog.js'), 'utf8'), 아이디 = [...new Set([...카탈로그.matchAll(/\['(Korean_[A-Za-z]+)', '[남여]'/g)].map(m => m[1]))];   // [2026-11-30] 목소리 목록 ↔ Gemini 샘플 파일
  const 없다고함 = (카탈로그.match(/제미니샘플없음 = \[([^\]]*)\]/) || [, ''])[1].match(/Korean_[A-Za-z]+/g) || [], 실제없음 = 아이디.filter(i => !fs.existsSync(path.join(R, 'assets', 'voice-samples', 'gemini', i + '.mp3')));
  ok(아이디.length > 30 && JSON.stringify([...없다고함].sort()) === JSON.stringify(실제없음.sort()), 'Gemini 미리 듣기 파일이 없는 목소리 = 목록에서 숨기는 목소리' + (실제없음.length ? ' (' + 실제없음.length + '개)' : '')); }
console.log(bad ? `\n✗ ${bad}건 실패` : '\n== 모두 통과'); process.exit(bad ? 1 : 0);
