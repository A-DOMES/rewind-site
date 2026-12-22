/* 목소리·자막 설정 카드 (모든 영상 종류가 같이 쓰는 화면 부품)
 *  - new.html 의 "직접 설정하기"에서 쓴다. 선택은 명함 카드(.df-comp .ccard)로, 속도·음높이는 막대로 고른다
 *  - 색은 화면의 색 변수(--ink, --amber …)만 써서 밝게·검정·숲·와인 4가지 테마에서 그대로 읽힌다
 *  - 고른 값은 RWVoice.value() 로 꺼내 접수(body.voice)에 보낸다. 규칙은 접수 v3.26 / 렌더링 서버 voice.js 와 같다
 *  - 영상 종류별 처음 값은 KIND_DEFAULT 한 곳에서 정한다 (렌더링 서버 voice.js 의 종류기본과 같은 값)
 */
(function () {
  'use strict';

  // 종류별 처음 값. 빈 칸이면 서버가 기본값을 쓰므로, 상품쇼츠 말고는 지금 동작과 같다
  var KIND_DEFAULT = {
    '상품쇼츠': { speed: 1.3, tone: '보통', pause: '짧게', subSize: '보통', subStyle: '구절형', subFx: '끔', subKey: '끔', subPos: '하단' },
    // 그 밖의 종류: 아무것도 고르지 않은 상태가 처음 값이다(= 영상에 맞게 자동). 직접 건드린 것만 접수로 보낸다
    '_': { speed: 1.0, tone: '', pause: '', subSize: '', subStyle: '', subFx: '', subKey: '', subPos: '' }
  };
  // 종류별로 가리는 항목 (그 종류의 렌더링이 지원하지 않거나, 이미 다른 칸이 있는 것)
  //  쇼츠: JSON2Video 가 쉼·자막 크기·끊기·켜고 끄기를 지원하지 않고, 자막 위치는 기존 칸이 있다
  //  야담: 자막을 끄는 기능이 없다 / 분위기 영상: 기분·읽는 속도·자막 구성(그림+음성)은 기존 칸이 이미 있다
  var SUB_ALL = ['subOn', 'subPos', 'subSize', 'subStyle', 'subFx', 'subKey'];   // 자막 설정은 모든 종류에서 '영상 꾸미기' 창 안에서 한다(미리보기를 보며 고르도록). 여기서는 목소리 설정만
  var KIND_HIDE = { '상품쇼츠': SUB_ALL.slice(), '쇼츠': ['pause'].concat(SUB_ALL), '야담': ['bgm'].concat(SUB_ALL), '수면음악': ['bgm', 'tone'].concat(SUB_ALL) };   // 배경음악 선택(bgm)은 쇼츠·상품쇼츠만: 야담·분위기 영상은 소리 층·음악 칸이 따로 있다
  // 야담·수면음악 렌더링은 자막 방식·강조와 '아주 크게'를 아직 넘기지 않는다(화면 비율에 맞게 자동). 넘기게 되면 위 목록과 여기서 뺀다
  var KIND_NO_XL = ['야담', '수면음악'];
  var SPEED_MIN = 0.7, SPEED_MAX = 1.5;
  var YT_SPEED = 1.3;   // 「유튜브용」 기준 위치(쇼핑 쇼츠에 많이 쓰는 빠르기). 시험 영상을 듣고 이 값만 바꾸면 된다
  var TICKS = [{ v: 0.85, short: '느림', name: '느리게' }, { v: 1.0, short: '보통', name: '보통' }, { v: 1.12, short: '조금빠름', name: '조금 빠르게' }, { v: 1.3, short: '유튜브용', name: '빠르게' }, { v: 1.5, short: '매우빠름', name: '매우 빠르게' }];
  // 말 속도 막대: 가운데(500) = 보통 ×1, 왼쪽 = 느리게(0.7까지), 오른쪽 = 빠르게(1.5까지). 값의 범위는 그대로
  function posToSpeed(p) { p = Math.min(1000, Math.max(0, p)); return p <= 500 ? SPEED_MIN + (1 - SPEED_MIN) * p / 500 : 1 + (SPEED_MAX - 1) * (p - 500) / 500; }
  function speedToPos(v) { v = Math.min(SPEED_MAX, Math.max(SPEED_MIN, v)); return Math.round(v <= 1 ? (v - SPEED_MIN) / (1 - SPEED_MIN) * 500 : 500 + (v - 1) / (SPEED_MAX - 1) * 500); }
  window.__rwSpeedPos = { toSpeed: function (p) { return Math.round(posToSpeed(p) * 100) / 100; }, toPos: speedToPos };   // 사이트 다른 곳(참고 영상 값 채우기)이 막대 위치 ↔ 속도를 바꿀 때 쓴다
  var PITCH_MIN = -6, PITCH_MAX = 6;
  var DICT_MAX = 20;

  var I = {
    music: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2.5 4 2.5S16 14 16 14M9 9.5h.01M15 9.5h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
    leaf: '<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19c3-4 6-6 10-8"/>',
    drop: '<path d="M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z"/>',
    flat: '<circle cx="12" cy="12" r="9"/><path d="M8 15h8M9 9.5h.01M15 9.5h.01"/>',
    short: '<path d="M5 12h4M15 12h4"/>',
    mid: '<path d="M4 12h5M15 12h5"/>',
    long: '<path d="M3 12h4M17 12h4"/>',
    capOn: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15h6M7 11h10"/>',
    capOff: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M4 20 20 4"/>',
    posBottom: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 17h10"/>',
    posMid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 12h10"/>',
    posTop: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 7h10"/>',
    sizeS: '<path d="M8 17 12 7l4 10M9.5 13h5"/>',
    sizeM: '<path d="M6.5 18 12 5l5.5 13M8.5 13.5h7"/>',
    sizeL: '<path d="M5 19 12 3l7 16M7.5 14h9"/>',
    brkShort: '<path d="M5 8h8M5 12h14M5 16h10"/>',
    brkSent: '<path d="M4 9h16M4 15h12"/>',
    brkWord: '<path d="M7 12h4M13 12h4"/><path d="M9 8v8"/>',
    fxColor: '<path d="M5 17 12 5l7 12"/><path d="M8 13h8" stroke-width="3"/>',
    fxGrow: '<path d="M6 18 12 6l6 12M9 14h6"/><path d="M3 9V3h6"/>',
    fxBoth: '<path d="M5 18 12 5l7 13M8.5 14h7"/><circle cx="19" cy="5" r="2"/>',
    gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="m12 17 4-5"/><path d="M12 6v1.5M6.3 8.5l1 1M17.7 8.5l-1 1"/>',
    headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    play: 'M8 5v14l11-7z',
    chev: '<path d="m6 9 6 6 6-6"/>',
    pitch: '<path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4"/>',
    pauseG: '<path d="M9 5v14M15 5v14"/>',
    dict: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
    tune: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  function svg(p, fill) { return '<svg viewBox="0 0 24 24" aria-hidden="true"' + (fill ? ' style="fill:currentColor;stroke:none"' : '') + '>' + (fill ? '<path d="' + p + '"/>' : p) + '</svg>'; }

  function card(name, value, title, desc, icon, checked) {
    return '<label><input type="radio" name="' + name + '" value="' + value + '"' + (checked ? ' checked' : '') + '><span class="ccard"><span class="ci">' + svg(icon) + '</span><b>' + title + '</b>' + (desc ? '<small>' + desc + '</small>' : '') + '</span></label>';
  }
  function group(label, name, cards, hint, icon) {   // icon 이 있으면 명함카드: 아이콘 칸 + 제목
    var lab = '<label class="vp-lab" id="' + name + '-l">' + label + '</label>';
    if (icon) lab = '<div class="vp-ch"><span class="vp-ico">' + svg(icon) + '</span>' + lab + '</div>';
    return '<div class="df-field vp-group' + (icon ? ' vp-cardbox' : '') + '" data-vp="' + name.replace(/^vp-/, '') + '">' + lab + '<div class="df-comp" role="radiogroup" aria-labelledby="' + name + '-l">' + cards + '</div>' + (hint ? '<p class="df-hint">' + hint + '</p>' : '') + '</div>';
  }

  var CSS = '' +
    '.vp-speed{display:flex;flex-direction:column;gap:2px}' +
    '.vp-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px}' +
    '.vp-now{font-weight:700;color:var(--amber);font-size:1rem;font-variant-numeric:tabular-nums}' +
    '.vp-range{width:100%;height:44px;margin:0;accent-color:var(--amber);cursor:pointer}' +
    '.vp-ticks{position:relative;height:28px;margin:-6px 8px 0}' +
    '.vp-ticks span{position:absolute;top:0;transform:translateX(-50%);font-size:.88rem;color:var(--ink-dim);white-space:nowrap;text-align:center}' +
    '.vp-ticks span::before{content:"";display:block;width:2px;height:6px;margin:0 auto 2px;background:var(--line-strong,var(--line));border-radius:1px}' +
    '.vp-ticks span em{display:block;font-style:normal;font-size:.8em;opacity:.8}.vp-ticks span.yt{color:var(--amber);font-weight:700}.vp-ticks span.yt::before{background:var(--amber);height:12px}#vp-speed ~ .vp-ticks span:last-child{transform:translateX(-80%)}' +
    '.vp-ticks span.on{color:var(--ink);font-weight:700}.vp-ticks span.on::before{background:var(--amber)}' +
    '.vp-play{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}' +
    '.vp-btn{min-height:44px;padding:0 18px;border-radius:22px;border:0;background:var(--amber);color:var(--on-amber);font:inherit;font-size:.95rem;font-weight:700;display:inline-flex;align-items:center;gap:8px;cursor:pointer}' +
    '.vp-btn:disabled{background:transparent;border:1px dashed var(--line-strong,var(--line));color:var(--ink-faint);cursor:not-allowed}' +
    '.vp-btn svg{width:16px;height:16px}' +
    '.vp-note{font-size:.84rem;color:var(--ink-dim)}' +
    '.vp-more{margin:2px 0 14px;border:1px solid var(--line);border-radius:12px;background:transparent}' +
    '.vp-more>summary{list-style:none;min-height:48px;padding:0 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;font-size:.95rem;font-weight:600;color:var(--ink);border-radius:12px}' +
    '.vp-more>summary::-webkit-details-marker{display:none}' +
    '.vp-more>summary:focus-visible{outline:2px solid var(--amber);outline-offset:2px}' +
    '.vp-more>summary .vp-mi{flex:none;width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;background:var(--bg2,rgba(255,255,255,.06));color:var(--ink-dim)}.vp-more>summary .vp-mi svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.vp-more>summary .vp-mt{flex:1;min-width:0;margin-left:2px}' +
    '.vp-more>summary .vp-sum{font-size:.82rem;font-weight:400;color:var(--ink-dim);text-align:right;min-width:0}' +
    '.vp-more>summary .vp-chev{flex:none;width:18px;height:18px;transition:transform .15s}.vp-more[open]>summary .vp-chev{transform:rotate(180deg)}' +
    '.vp-more>summary .vp-chev svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.vp-body{padding:6px 14px 4px;border-top:1px solid var(--line)}' +
    '.vp-body .df-field{margin-top:16px}' +
    '.vp-dict{display:flex;flex-direction:column;gap:8px}' +
    '.vp-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 40px;gap:8px;align-items:center}' +
    '.vp-pair input{min-width:0;min-height:44px}' +
    '.vp-del{min-width:40px;min-height:44px;border:0;background:transparent;color:var(--ink-faint);font-size:1.2rem;cursor:pointer;border-radius:8px}' +
    '.vp-del:hover,.vp-del:focus-visible{color:var(--ink);background:color-mix(in srgb,var(--amber) 14%,var(--bg))}' +
    '.vp-add{min-height:44px;border:1px dashed var(--line-strong,var(--line));border-radius:10px;background:transparent;color:var(--ink-dim);font:inherit;font-size:.9rem;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px}' +
    '.vp-add:hover,.vp-add:focus-visible{border-color:var(--amber);color:var(--ink)}.vp-add[hidden]{display:none}' +
    '.vp-add svg{width:16px;height:16px;fill:none;stroke:var(--amber);stroke-width:2;stroke-linecap:round}' +
    '.vp-ai{margin:0 0 14px;font-size:.82rem;line-height:1.55;color:var(--ink-dim)}' +
    '[data-vp][hidden],.vp-more[hidden],.vp-more.vp-moved{display:none!important}' +
    '.vp-ch{display:flex;align-items:center;gap:8px;min-width:0}.vp-group>.vp-ch{margin-bottom:10px}' +
    '.vp-ico{width:28px;height:28px;border-radius:8px;flex:none;display:inline-grid;place-items:center;background:color-mix(in srgb,var(--amber) 18%,transparent)}' +
    '.vp-ico svg{width:16px;height:16px;fill:none;stroke:var(--amber);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.vp-pitch-l{display:flex;justify-content:space-between;font-size:.76rem;color:var(--ink-dim);margin:-4px 8px 0}';

  function injectCss() {
    if (document.getElementById('vp-css')) return;
    var s = document.createElement('style'); s.id = 'vp-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  var opts = {};
  var root = null;

  function def(kind) { return KIND_DEFAULT[kind] || KIND_DEFAULT._; }

  function sectionHtml(o) {
    opts = o || {};
    var d = def(opts.kind);
    var cls = opts.cls || '';
    var tone = group('목소리 분위기', 'vp-tone',
      card('vp-tone', '보통', '보통', '꾸밈 없이 또렷하게', I.flat, d.tone === '보통') +
      card('vp-tone', '기쁘게', '기쁘게', '밝고 들뜬 느낌', I.smile, d.tone === '기쁘게') +
      card('vp-tone', '따뜻하게', '따뜻하게', '다정하게 말해 줘요', I.sun, d.tone === '따뜻하게') +
      card('vp-tone', '차분하게', '차분하게', '낮고 안정된 느낌', I.leaf, d.tone === '차분하게') +
      card('vp-tone', '슬프게', '슬프게', '가라앉은 느낌', I.drop, d.tone === '슬프게'), '', I.smile);
    var bgm = group('배경음악', 'vp-bgm',
      card('vp-bgm', '넣기', '넣기', '영상 분위기에 맞는 곡이 깔려요', I.music, true) +
      card('vp-bgm', '끄기', '넣지 않기', '목소리만 들려줘요', I.capOff, false), '', I.music);
    var pause = group('문장 사이 쉼', 'vp-pause',
      card('vp-pause', '짧게', '짧게', '빠르게 이어져요', I.short, d.pause === '짧게') +
      card('vp-pause', '보통', '보통', '기본 호흡', I.mid, d.pause === '보통') +
      card('vp-pause', '길게', '길게', '여유 있게 쉬어요', I.long, d.pause === '길게'), '', I.pauseG);
    var subOn = group('자막', 'vp-subOn',
      card('vp-subOn', '켜기', '자막 켜기', '말과 함께 글자가 나와요', I.capOn, true) +
      card('vp-subOn', '끄기', '자막 끄기', '목소리만 들려줘요', I.capOff, false));
    var subPos = group('자막 위치', 'vp-subPos',
      card('vp-subPos', '하단', '아래', '화면 아래쪽', I.posBottom, d.subPos === '하단') +
      card('vp-subPos', '가운데', '가운데', '화면 한가운데', I.posMid, d.subPos === '가운데') +
      card('vp-subPos', '상단', '위', '화면 위쪽', I.posTop, d.subPos === '상단'));
    var subSize = group('자막 크기', 'vp-subSize',
      card('vp-subSize', '작게', '작게', '', I.sizeS, d.subSize === '작게') +
      card('vp-subSize', '보통', '보통', '', I.sizeM, d.subSize === '보통') +
      card('vp-subSize', '크게', '크게', '', I.sizeL, d.subSize === '크게') +
      card('vp-subSize', '아주크게', '아주 크게', '잘 안 보이는 분도 편해요', I.sizeL, d.subSize === '아주크게'));
    var subStyle = group('자막 방식', 'vp-subStyle',
      card('vp-subStyle', '구절형', '한 줄씩', '한 줄에 알맞게, 말 흐름대로', I.brkShort, d.subStyle === '구절형') +
      card('vp-subStyle', '문장형', '문장째로', '문장 하나를 통째로, 최대 두 줄', I.brkSent, d.subStyle === '문장형') +
      card('vp-subStyle', '단어형', '한두 단어씩', '큰 글씨가 빠르게 바뀌어요', I.brkWord, d.subStyle === '단어형'), '고르지 않으면 가로 영상은 문장째로, 세로 영상은 한 줄씩 나와요.');
    var subFx = group('읽는 말 강조', 'vp-subFx',
      card('vp-subFx', '끔', '없음', '', I.capOn, d.subFx === '끔') +
      card('vp-subFx', '색', '색', '읽는 말만 노랗게', I.fxColor, d.subFx === '색') +
      card('vp-subFx', '커짐', '커짐', '읽는 말이 살짝 커져요', I.fxGrow, d.subFx === '커짐') +
      card('vp-subFx', '색+커짐', '색+커짐', '둘 다', I.fxBoth, d.subFx === '색+커짐'), '말하는 순간과 조금 어긋날 수 있어요. 어색하면 없음으로 두세요.');
    var subKey = group('핵심 단어 색', 'vp-subKey',
      card('vp-subKey', '끔', '없음', '', I.capOn, d.subKey === '끔') +
      card('vp-subKey', '분홍', '분홍', '*별표*로 감싼 말만', I.fxColor, d.subKey === '분홍') +
      card('vp-subKey', '노랑', '노랑', '*별표*로 감싼 말만', I.fxColor, d.subKey === '노랑') +
      card('vp-subKey', '초록', '초록', '*별표*로 감싼 말만', I.fxColor, d.subKey === '초록'), '대본에서 강조할 말을 *별표*로 감싸면 그 말만 색이 칠해져요. 별표는 화면과 음성에 나오지 않아요. 제목이 두 줄이면 둘째 줄도 이 색이에요.');
    var style = opts.showStyle ? group('문장 끝 억양', 'vp-style',   // [2026-11-23] 대본의 '말투'(글)와 헷갈리지 않게 — 이건 목소리 끝맺음
      card('vp-style', '', '기본', '', I.flat, true) +
      card('vp-style', '또렷하게', '또렷하게 끝맺기', '', I.short, false) +
      card('vp-style', '부드럽게', '부드럽게 올리기', '', I.smile, false) +
      card('vp-style', '여운', '여운 남기기', '', I.long, false), '효과는 미리 듣고 정해 주세요.') : '';

    var tickHtml = TICKS.map(function (t) { return '<span data-v="' + t.v + '" style="left:' + (speedToPos(t.v) / 10).toFixed(2) + '%">' + t.short + '<em>×' + t.v + '</em></span>'; }).join('');
    return '<section class="df-sec df-voice ' + cls + '" style="--c:#ff9a78"><div class="df-sec-head"><span class="df-sec-ico">' + svg(I.mic) + '</span><div><h3>말 속도와 분위기</h3><p>그대로 두어도 영상에 알맞게 맞춰져 있어요. 바꾸고 싶은 것만 골라 주세요</p></div></div>' +
      '<div class="df-field vp-speed vp-cardbox" data-vp="speed"><div class="vp-row"><span class="vp-ch"><span class="vp-ico">' + svg(I.gauge) + '</span><label class="vp-lab" for="vp-speed">말 속도</label></span><span class="vp-now" id="vp-speed-now" aria-live="polite"></span></div>' +
      '<input class="vp-range" id="vp-speed" type="range" min="0" max="1000" step="1" value="' + speedToPos(d.speed) + '"><div class="vp-ticks" aria-hidden="true">' + tickHtml + '</div>' +
      '<p class="df-hint" id="vp-speed-hint"></p></div>' +
      tone + bgm +
      '<details class="vp-more" id="vp-more"><summary><span class="vp-mi">' + svg(I.tune) + '</span><span class="vp-mt">자세히 · 음높이, 쉼, 발음 사전</span><span class="vp-sum" id="vp-sum"></span><span class="vp-chev">' + svg(I.chev) + '</span></summary><div class="vp-body">' +
      '<div class="df-field vp-speed vp-cardbox" data-vp="pitch"><div class="vp-row"><span class="vp-ch"><span class="vp-ico">' + svg(I.pitch) + '</span><label class="vp-lab" for="vp-pitch">음높이</label></span><span class="vp-now" id="vp-pitch-now"></span></div><input class="vp-range" id="vp-pitch" type="range" min="' + PITCH_MIN + '" max="' + PITCH_MAX + '" step="1" value="0"><div class="vp-ticks vp-pticks" aria-hidden="true"><span style="left:0%" data-p="' + PITCH_MIN + '">낮게</span><span style="left:50%" data-p="0">기본</span><span style="left:100%" data-p="' + PITCH_MAX + '">높게</span></div></div>' +
      style + pause + subOn + subPos + subSize + subStyle + subFx + subKey +
      '<div class="df-field vp-cardbox" data-vp="dict"><label class="vp-ch vp-lab"><span class="vp-ico">' + svg(I.dict) + '</span><span>발음 사전 <span class="opt">선택 · 최대 ' + DICT_MAX + '개</span></span></label><p class="df-hint" style="margin:0 0 8px">제품명·영어 이름처럼 잘못 읽는 말을 알려 주세요. 자막에는 원래 글자가 그대로 나와요.</p><div class="vp-dict" id="vp-dict"></div></div>' +
      '</div></details>' +
      '<div class="vp-play" data-vp="preview"><div class="vp-pv-txt"><b><span class="vp-ico">' + svg(I.headphones) + '</span>최종 미리 듣기</b><small>위에서 고른 목소리·속도·분위기와 자세히 설정까지 모두 적용해서, 실제 영상에서 들릴 소리를 미리 들어봐요</small></div><button type="button" class="vp-btn" id="vp-preview" disabled>' + svg(I.play, true) + '미리 듣기</button><span class="vp-note" id="vp-preview-note">미리 듣기는 곧 열려요. 지금은 고른 값대로 만들어요</span></div>' +
      '<p class="vp-ai">AI 목소리가 들어간 영상은 유튜브에 올릴 때 "변경된 콘텐츠" 표시 안내를 확인해 주세요.</p></section>';
  }

  function $(id) { return document.getElementById(id); }
  function checked(name) { var el = document.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ''; }
  var kindCur = '상품쇼츠', touched = {}, touchedAny = false;
  function vis(n) { var e = document.querySelector('[data-vp="' + n + '"]'); return !!e && !e.hidden; }
  function sends(n) { return kindCur === '상품쇼츠' || !!touched[n]; }   // 상품쇼츠는 화면의 값을 모두 보내고, 다른 종류는 직접 건드린 것만 보낸다
  function nearest(v) { var best = TICKS[0]; TICKS.forEach(function (t) { if (Math.abs(t.v - v) < Math.abs(best.v - v)) best = t; }); return best; }

  function speedValue() { var n = parseFloat($('vp-speed') && $('vp-speed').value); return isFinite(n) ? Math.round(posToSpeed(n) * 100) / 100 : 1.0; }
  function setSpeed(v) { $('vp-speed').value = String(speedToPos(v)); }
  function pitchValue() { var n = parseInt($('vp-pitch') && $('vp-pitch').value, 10); return isFinite(n) ? Math.min(PITCH_MAX, Math.max(PITCH_MIN, n)) : 0; }

  function dictPairs() {
    var out = [], seen = {};
    document.querySelectorAll('#vp-dict .vp-pair').forEach(function (r) {
      var w = r.querySelector('.vp-w').value.trim().replace(/\s+/g, ' '), s = r.querySelector('.vp-r').value.trim().replace(/\s+/g, ' ');
      if (!w || !s || w.length > 20 || s.length > 40 || seen[w]) return;
      seen[w] = 1; out.push([w, s]);
    });
    return out.slice(0, DICT_MAX);
  }

  function summary() {
    if (!$('vp-speed')) return '';
    var parts = [];
    if (vis('speed') && sends('speed')) parts.push(nearest(speedValue()).name);
    if (vis('tone')) { var t = checked('vp-tone'); if ((t && sends('tone')) || kindCur === '상품쇼츠') parts.push(t || '보통'); }
    if (vis('subOn')) parts.push(checked('vp-subOn') === '끄기' ? '자막 꺼짐' : '자막 켜짐');
    var extra = 0;
    if (vis('pitch') && sends('pitch')) extra++;
    if (vis('pause') && sends('pause') && checked('vp-pause')) extra++;
    if (vis('subSize') && sends('subSize') && checked('vp-subSize')) extra++;
    if (vis('subStyle') && sends('subStyle') && checked('vp-subStyle')) extra++;
    if (vis('subFx') && sends('subFx') && checked('vp-subFx')) extra++;
    if (vis('subKey') && sends('subKey') && checked('vp-subKey')) extra++;
    if (vis('dict') && dictPairs().length) extra++;
    if (kindCur !== '상품쇼츠' && extra) parts.push('자세히 ' + extra + '개');
    return parts.length ? parts.join(' · ') : '기본 설정';
  }

  function refresh() {
    if (!$('vp-speed')) return;
    var v = speedValue(), t = nearest(v);
    $('vp-speed-now').textContent = t.name + ' ×' + v.toFixed(2);
    $('vp-speed').style.setProperty('--vp-pct', (speedToPos(v) / 10).toFixed(2) + '%');   // 채워진 막대 길이
    var pct = Math.round((v - 1) * 100);
    $('vp-speed-hint').textContent = Math.abs(pct) < 2 ? '보통 속도예요' : (pct > 0 ? '보통보다 약 ' + pct + '% 빠르게 말해요. ' + (kindCur === '야담' ? '영상 길이는 그대로 맞춰 써요' : '같은 대본이면 영상이 그만큼 짧아져요') : '보통보다 약 ' + (-pct) + '% 느리게 말해요. ' + (kindCur === '야담' ? '영상 길이는 그대로 맞춰 써요' : '같은 대본이면 영상이 그만큼 길어져요'));
    document.querySelectorAll('#vp-speed ~ .vp-ticks span').forEach(function (s) { s.classList.toggle('on', t.v === parseFloat(s.dataset.v) && Math.abs(v - t.v) < 0.06); s.classList.toggle('yt', parseFloat(s.dataset.v) === YT_SPEED); });
    var p = pitchValue(); $('vp-pitch-now').textContent = p === 0 ? '기본' : (p > 0 ? '+' + p : String(p));
    var pc = (0 - PITCH_MIN) / (PITCH_MAX - PITCH_MIN) * 100, pp = (p - PITCH_MIN) / (PITCH_MAX - PITCH_MIN) * 100;   // 가운데(기본)에서 고른 쪽으로 채운다
    $('vp-pitch').style.setProperty('--vp-a', Math.min(pc, pp).toFixed(2) + '%'); $('vp-pitch').style.setProperty('--vp-b', Math.max(pc, pp).toFixed(2) + '%');
    document.querySelectorAll('.vp-pticks span').forEach(function (s) { s.classList.toggle('on', parseInt(s.dataset.p, 10) === p); });
    if ($('vp-sum')) $('vp-sum').textContent = summary();
    var off = vis('subOn') && checked('vp-subOn') === '끄기';
    ['vp-subPos', 'vp-subSize', 'vp-subStyle', 'vp-subFx', 'vp-subKey'].forEach(function (n) { document.querySelectorAll('input[name="' + n + '"]').forEach(function (i) { i.disabled = off; }); var g = document.getElementById(n + '-l'); if (g && g.parentNode) g.parentNode.style.opacity = off ? '.45' : ''; });
    if (typeof opts.onChange === 'function') opts.onChange(value());
  }

  function addPair(w, s) {
    var list = $('vp-dict'); if (!list) return;
    var n = list.querySelectorAll('.vp-pair').length; if (n >= DICT_MAX) return;
    var d = document.createElement('div'); d.className = 'vp-pair';
    d.innerHTML = '<input class="vp-w" type="text" maxlength="20" placeholder="단어 (예: iPhone)" aria-label="단어"><input class="vp-r" type="text" maxlength="40" placeholder="읽는 소리 (예: 아이폰)" aria-label="읽는 소리"><button type="button" class="vp-del" aria-label="이 줄 지우기">×</button>';
    if (w) d.querySelector('.vp-w').value = w; if (s) d.querySelector('.vp-r').value = s;
    list.insertBefore(d, list.querySelector('.vp-add'));
    syncAdd();
  }
  function syncAdd() {
    var list = $('vp-dict'); if (!list) return;
    var add = list.querySelector('.vp-add'), n = list.querySelectorAll('.vp-pair').length;
    add.hidden = n >= DICT_MAX;
  }

  // 목소리 미리 듣기: 고른 목소리·속도·음높이·분위기로 짧은 문장을 읽어 들려준다 (서버가 계정당 하루 횟수를 제한한다)
  var PREVIEW_API = 'https://a-domes--rewind-render-upload-api.modal.run/preview', host = null, pvAudio = null;
  function setHost(h) { host = h || null; var b = $('vp-preview'); if (b) bindPreview(); }
  // 속도 1.0·분위기 보통·음높이 0 이고 Gemini 샘플이 있는 고른 목소리면 { url, 이름 }, 아니면 null(새로 만들어 들려 준다)
  function 기본값샘플() {
    if (window.RWVoiceEngine !== 'gemini' || !window.RWVoiceCatalog || !host || !host.voiceId) return null;
    var 톤 = (host.tone && host.tone()) || checked('vp-tone') || '보통', v = RWVoiceCatalog.찾기(host.voiceId());
    if (!v || !v.들림 || Math.abs(speedValue() - 1) > 0.005 || pitchValue() !== 0 || ['보통', '중립', ''].indexOf(톤) < 0) return null;
    return { url: v.샘플, 이름: v.이름 };
  }
  function bindPreview() {
    var b = $('vp-preview'), note = $('vp-preview-note'); if (!b || b.dataset.bound) return;
    if (!host) return;   // 바깥에서 로그인·성별 정보를 알려 주기 전에는 막아 둔다
    b.dataset.bound = '1';
    b.disabled = false; if (note) note.textContent = '값을 바꾸지 않으면 고른 목소리 샘플을, 바꾸면 그 값으로 새로 만들어 읽어 줘요 · 하루 30번까지';
    var label = b.lastChild;
    b.addEventListener('click', function () {
      // [2026-12-14 민구 님] 고른 목소리 그대로(속도 1.0·분위기 보통·음높이 0)이면 목소리 카드의 샘플을 그대로 들려 준다 = 카드에서 듣던 소리와 같다(Gemini 는 읽을 때마다 억양이 달라서 새로 만들면 달라진다). 값을 바꾸면 아래처럼 새로 만든다
      var 샘플 = 기본값샘플();
      if (샘플) {
        if (pvAudio) { try { pvAudio.pause(); } catch (e) {} pvAudio = null; }
        pvAudio = new Audio(샘플.url); pvAudio.onended = function () { if (note) note.textContent = '「' + 샘플.이름 + '」 선택한 목소리 그대로예요 · 속도·분위기를 바꾸면 그 값으로 들려 줘요'; };
        if (note) note.textContent = '「' + 샘플.이름 + '」 목소리를 들려 주는 중이에요';
        pvAudio.play().catch(function () { if (note) note.textContent = '재생하지 못했어요. 다시 눌러 주세요'; });
        return;
      }
      var token = host.token && host.token();
      if (!token) { if (note) note.textContent = '로그인한 뒤에 들어 볼 수 있어요'; return; }
      if (pvAudio) { try { pvAudio.pause(); } catch (e) {} pvAudio = null; }
      b.disabled = true; if (note) note.textContent = '목소리를 만드는 중이에요… (몇 초 걸려요)';
      var body = { idToken: token, speed: speedValue(), pitch: pitchValue(), tone: (host.tone && host.tone()) || checked('vp-tone') || '보통', voiceId: host.voiceId ? host.voiceId() : '', gender: host.gender ? host.gender() : '', age: host.age ? host.age() : '', text: host.text ? host.text() : '',
        engine: window.RWVoiceEngine === 'gemini' ? 'gemini' : 'minimax', model: window.RWVoiceModel || '' };   // 관리자 설정 목소리엔진(new.html applySiteVoice)
      fetch(PREVIEW_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return null; }).then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (r) {
          if (!r.ok || !r.d || !r.d.url) throw new Error((r.d && r.d.오류) || '목소리를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요');
          var 읽은 = r.d.목소리 ? ((window.RWVoiceCatalog && RWVoiceCatalog.이름(r.d.목소리)) || r.d.목소리) : '';   // 서버가 실제로 읽은 목소리(확인용)
          pvAudio = new Audio(r.d.url); pvAudio.onended = function () { if (note) note.textContent = (읽은 ? '「' + 읽은 + '」 목소리로 읽었어요 · ' : '') + '다시 들으려면 눌러 주세요 · 오늘 ' + r.d.남은횟수 + '번 남았어요'; };
          if (note) note.textContent = 읽은 ? '「' + 읽은 + '」 목소리로 읽는 중이에요' : '재생 중이에요';
          return pvAudio.play();
        })
        .catch(function (e) { if (note) note.textContent = (e && e.message) || '재생하지 못했어요. 다시 눌러 주세요'; })
        .then(function () { b.disabled = false; });
    });
  }

  function init(el) {
    root = el || document;
    injectCss();
    var list = $('vp-dict'); if (!list || list.dataset.ready) return;
    list.dataset.ready = '1';
    bindPreview();
    touched = {}; touchedAny = false;      // 새로 그린 화면이므로 건드린 기록도 처음부터
    var add = document.createElement('button'); add.type = 'button'; add.className = 'vp-add'; add.innerHTML = svg(I.plus) + '단어 추가';
    list.appendChild(add);
    addPair();
    list.addEventListener('click', function (e) {
      if (e.target.closest('.vp-add')) { addPair(); var ps = list.querySelectorAll('.vp-pair'); ps[ps.length - 1].querySelector('.vp-w').focus(); return; }
      var del = e.target.closest('.vp-del');
      if (del) { var pairs = list.querySelectorAll('.vp-pair'); if (pairs.length > 1) del.closest('.vp-pair').remove(); else { pairs[0].querySelector('.vp-w').value = ''; pairs[0].querySelector('.vp-r').value = ''; } syncAdd(); }
    });
    var sp = $('vp-speed');
    sp.addEventListener('input', function () {          // 눈금 가까이에서는 눈금 값으로 붙는다
      var v = speedValue(), t = nearest(v);
      if (Math.abs(v - t.v) <= 0.025) setSpeed(t.v);
      touched.speed = touchedAny = true;
      refresh();
    });
    root.addEventListener('change', function (e) { if (e.target && /^vp-/.test(e.target.name || e.target.id || '')) { if (e.target.name) touched[e.target.name.replace(/^vp-/, '')] = touchedAny = true; refresh(); } });
    $('vp-pitch').addEventListener('input', function () { touched.pitch = touchedAny = true; refresh(); });
    setKind(opts.kind || kindCur);
  }

  /* 접수(body.voice)로 보낼 값. 서버가 한 번 더 검사하고 범위를 맞춘다 */
  var extra = {};   // 영상 꾸미기 창에서 고른 값(자막 방식). 상품쇼츠만 접수로 보낸다
  function setExtra(o) { extra = o || {}; }
  function getExtra() { return extra; }
  function value() {
    if (!$('vp-speed')) return null;
    var v = {}, all = kindCur === '상품쇼츠';
    if (vis('speed') && sends('speed')) v.speed = Math.round(speedValue() * 100) / 100;
    if (vis('pitch') && sends('pitch')) v.pitch = pitchValue();
    if (vis('tone')) { var t = checked('vp-tone'); if (t && sends('tone')) v.tone = t; else if (all) v.tone = '보통'; }
    if (vis('pause') && sends('pause')) { var pz = checked('vp-pause'); if (pz) v.pause = pz; }
    if (vis('subSize') && sends('subSize')) { var sz = checked('vp-subSize'); if (sz) v.subtitleSize = sz; }
    if (vis('subStyle') && sends('subStyle')) { var ss = checked('vp-subStyle'); if (ss) v.subtitleStyle = ss; }
    if (vis('subFx') && sends('subFx')) { var sf = checked('vp-subFx'); if (sf) v.subtitleEffect = sf; }
    if (vis('subKey') && sends('subKey')) { var sk = checked('vp-subKey'); if (sk) v.subtitleKeyColor = sk; }
    if (vis('subOn')) v.subtitleOff = checked('vp-subOn') === '끄기';
    if (vis('style') && sends('style')) { var st = checked('vp-style'); if (st) v.style = st; }
    if (vis('dict')) { var pairs = dictPairs(); if (pairs.length) v.pronounce = pairs; }
    if (all && ['구절형', '문장형', '단어형'].indexOf(extra.subtitleStyle) >= 0) v.subtitleStyle = extra.subtitleStyle;
    return Object.keys(v).length ? v : null;
  }
  // 자막 위치는 기존 접수 항목(captionPos: 하단·가운데·상단)으로 보낸다. 자막을 끄면 보낼 것이 없다
  // 배경음악: '넣지 않기'를 고르고 그 칸이 보이는 종류(쇼츠·상품쇼츠)일 때만 true. 기본(넣기)이면 아무것도 보내지 않아 지금 동작 그대로다
  function bgmOff() { var sec = $('vp-speed') && $('vp-speed').closest('.df-voicesec'); return vis('bgm') && !(sec && sec.classList.contains('df-hide')) && checked('vp-bgm') === '끄기'; }   // 카드가 숨겨진 화면(분위기 영상 등)에서는 예전에 고른 값이 새지 않게 구역의 숨김도 본다
  function captionPos() { return !vis('subPos') || !sends('subPos') || (vis('subOn') && checked('vp-subOn') === '끄기') ? '' : (checked('vp-subPos') || ''); }

  // 영상 종류가 바뀌면 보이는 항목과 처음 값을 맞춘다. 사용자가 이미 건드렸다면 값은 그대로 두고 보이는 항목만 바꾼다
  function setKind(kind) {
    kindCur = KIND_HIDE[kind] ? kind : '쇼츠';
    var hide = KIND_HIDE[kindCur] || [];
    var noXl = KIND_NO_XL.indexOf(kindCur) >= 0;
    document.querySelectorAll('input[name="vp-subSize"][value="아주크게"]').forEach(function (i) { var l = i.closest('label'); if (l) l.hidden = noXl; if (noXl && i.checked) { i.checked = false; delete touched.subSize; } });
    document.querySelectorAll('[data-vp]').forEach(function (e) { e.hidden = hide.indexOf(e.getAttribute('data-vp')) >= 0; });
    var more = $('vp-more');
    if (more) { var anyIn = ['pitch', 'pause', 'subOn', 'subPos', 'subSize', 'subStyle', 'subFx', 'subKey', 'dict'].some(function (n) { return vis(n); }); more.hidden = !anyIn; }
    if ($('vp-speed')) {
      var d = def(kindCur);
      if (!touched.speed) setSpeed(d.speed);
      if (!touched.pitch) $('vp-pitch').value = '0';
      // 직접 건드리지 않은 항목만 이 종류의 처음 값으로 되돌린다 (건드린 것은 그대로)
      [['tone', d.tone], ['pause', d.pause], ['subSize', d.subSize], ['subStyle', d.subStyle], ['subFx', d.subFx], ['subKey', d.subKey], ['subPos', d.subPos]].forEach(function (g) {
        if (touched[g[0]]) return;
        document.querySelectorAll('input[name="vp-' + g[0] + '"]').forEach(function (i) { i.checked = !!g[1] && i.value === g[1]; });
      });
      if (hide.indexOf('subOn') >= 0) { var on = document.querySelector('input[name="vp-subOn"][value="켜기"]'); if (on) on.checked = true; delete touched.subOn; }   // 자막을 끌 수 없는 종류로 오면 켜진 상태로
    }
    refresh();
  }


  /* 상품쇼츠 '꾸미기' 단계: 접어 둔 "자세히" 묶음(음높이·쉼·자막·발음 사전)을 다른 단계 화면으로 옮겨 펼쳐 보여 준다.
   *  같은 칸을 그대로 옮기므로 값·전송 규칙은 그대로다. 상품쇼츠가 아닐 때는 원래 자리(접힌 자세히)로 되돌린다.
   *  posIcon(값)이 있으면 자막 위치 카드의 작은 그림을 그 그림으로 바꿔 쓴다(그림은 되돌릴 때 원래 아이콘으로 복원) */
  var POS_TEXT = { '하단': ['아래쪽', '앱 버튼 위 · 기본'], '가운데': ['가운데', '화면 한가운데'], '상단': ['위쪽', '화면 위쪽'] };
  function detach(slot, posIcon) {
    var more = $('vp-more'), body = more && more.querySelector('.vp-body');
    if (!slot || !body) return;
    slot.appendChild(body);
    more.classList.add('vp-moved');
    document.querySelectorAll('input[name="vp-subPos"]').forEach(function (i) {
      var ci = i.parentNode.querySelector('.ci'); if (!ci) return;
      if (ci.dataset.orig === undefined) ci.dataset.orig = ci.innerHTML;
      ci.innerHTML = posIcon ? posIcon(i.value) : ci.dataset.orig;
      var b = i.parentNode.querySelector('b'), sm = i.parentNode.querySelector('small'), t = POS_TEXT[i.value];
      if (b && sm && t) { if (b.dataset.orig === undefined) { b.dataset.orig = b.textContent; sm.dataset.orig = sm.textContent; } b.textContent = posIcon ? t[0] : b.dataset.orig; sm.textContent = posIcon ? t[1] : sm.dataset.orig; }   // 그림 카드에서는 쇼츠 앱 기준 이름을 쓴다
      i.parentNode.classList.toggle('vp-poslp', !!posIcon);
    });
    if (slot.classList) slot.classList.add('vp-detached');
    var h = document.querySelector('.df-voice .df-sec-head h3'); if (h) { if (h.dataset.orig === undefined) h.dataset.orig = h.textContent; h.textContent = '목소리'; }   // 자막은 꾸미기 단계로 옮겨 갔다
  }
  function attach() {
    var more = $('vp-more'); if (!more) return;
    var body = document.querySelector('.vp-detached > .vp-body');
    if (body) { var slot = body.parentNode; more.appendChild(body); slot.classList.remove('vp-detached'); }
    more.classList.remove('vp-moved');
    var h = document.querySelector('.df-voice .df-sec-head h3'); if (h && h.dataset.orig !== undefined) { h.textContent = h.dataset.orig; delete h.dataset.orig; }
    document.querySelectorAll('input[name="vp-subPos"]').forEach(function (i) {
      var ci = i.parentNode.querySelector('.ci'); if (ci && ci.dataset.orig !== undefined) { ci.innerHTML = ci.dataset.orig; delete ci.dataset.orig; }
      i.parentNode.classList.remove('vp-poslp');
      var b = i.parentNode.querySelector('b'), sm = i.parentNode.querySelector('small');
      if (b && sm && b.dataset.orig !== undefined) { b.textContent = b.dataset.orig; sm.textContent = sm.dataset.orig; delete b.dataset.orig; delete sm.dataset.orig; }
    });
  }

  window.RWVoice = {
    setKind: setKind, setHost: setHost,
    sectionHtml: sectionHtml, init: init, setExtra: setExtra, getExtra: getExtra, detach: detach, attach: attach, value: value, summary: summary, captionPos: captionPos, bgmOff: bgmOff,
    defaults: def, previewReady: true
  };
})();
