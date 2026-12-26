// 「내 미디어」 영상 꾸미기 창 (내 미디어 전용 · 일반 영상 꾸미기 compose.js 와 따로).
// 설계: 본부 docs/내미디어_설계_v1.md 4차 · 시안 docs/시안/내미디어_꾸미기_시안_20261226.html
// 자료(순서·소제목·멘트)는 album.js 가 갖고, 여기서는 사본(draft)을 고치다가 「적용하기」 때 돌려준다.
// 순서 바꾸기·빼기·추가만 2단계 목록에 바로 반영된다. 신청 데이터(payload)에는 아무것도 넣지 않는다.
(function () {
  'use strict';

  var A = window.RWAlbumScene;   // 그리기는 렌더 서버와 함께 쓰는 shared/album-scene.js
  var 글꼴 = A.글꼴, 스타일 = A.스타일, 모양 = A.모양, 움직임 = A.움직임, 전환 = A.전환, 카드초 = A.카드초, 기본 = A.기본, 테두리 = A.테두리,
    copy = A.copy, esc = A.esc, look = A.look, 자리값 = A.자리값, 짝됨 = A.짝됨, 묶음 = A.묶음, 길이 = A.길이, scene = A.scene, 넘김 = A.넘김,
    pic = A.pic, 색필터 = A.색필터, 채움 = A.채움,
    장수 = A.장수, 짝들 = A.짝들, 잔치구성 = A.잔치구성, 구성 = A.구성;

  var I = {
    file: 'M4 6h6l2 2h8v11H4z', wand: 'M5 19 15 9M14 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1zM19 12l.6 1.4L21 14l-1.4.6L19 16l-.6-1.4L17 14l1.4-.6z', undo: 'M4 9h10a5 5 0 0 1 0 10h-3M4 9l4-4M4 9l4 4', x: 'M6 6l12 12M18 6 6 18',
    photo: 'M3 5h18v14H3zM8 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 16l-5-5-8 8', plus: 'M12 5v14M5 12h14', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', film: 'M3 5h18v14H3zM10 9.5l4.5 2.5-4.5 2.5z', copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
    time: 'M4 6h16M4 12h10M4 18h13', pal: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10M8 10h.01M12 7h.01M16 10h.01', lay: 'M4 4h16v16H4zM4 10h16M11 10v10', txt: 'M5 7V5h14v2M12 5v14M9 19h6',
    mus: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0', pos: 'M12 3v18M3 12h18', sl: 'M6 4v16M12 4v16M18 4v16M4 9h4M10 15h4M16 8h4', play: 'M7 5l12 7-12 7z', rew: 'M11 6l-8 6 8 6zM21 6l-8 6 8 6z', fwd: 'M3 6l8 6-8 6zM13 6l8 6-8 6z', pause: 'M8 5v14M16 5v14',
    clk: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2', mov: 'M4 12h16M14 6l6 6-6 6', cc: 'M3 6h18v12H3zM7 14h4M13 14h4', down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6'
  };
  var ic = function (n) { return '<svg class="ae-i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + I[n] + '"/></svg>'; };
  // ── 색 (색상환 → #rrggbb) ──
  function hex(h, s, v) {
    var f = function (n) { var k = (n + h / 60) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); };
    return '#' + f(5) + f(3) + f(1);
  }

  var CSS = [
    '#ae{position:fixed;inset:0;z-index:9000;background:#000;color:#f3f4f6;font:400 15px/1.45 "IBM Plex Sans KR","Noto Sans KR","Noto Sans CJK KR",sans-serif;display:grid;grid-template:58px minmax(0,1fr) 54px var(--tl,212px)/var(--ml,150px) minmax(0,1fr) var(--ins,408px);grid-template-areas:"t t t" "m p s" "b b s" "l l s";text-align:left;overflow:hidden}',
    '#ae *{box-sizing:border-box}',
    '#ae button,#ae input{font:inherit;color:inherit;margin:0;letter-spacing:normal;text-transform:none;min-height:0;box-shadow:none;width:auto}',
    '#ae button{cursor:pointer;background:none;border:0;padding:0;line-height:1.3;transform:none}',
    '#ae button:focus-visible,#ae input:focus-visible{outline:2px solid #e2a23c;outline-offset:2px}',
    '#ae .ae-i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}',
    '#ae .top{grid-area:t;display:flex;align-items:center;gap:12px;padding:0 16px;border-bottom:1px solid #292b31;background:#0c0d0f;position:relative}',
    '#ae .top h2{white-space:nowrap;font-size:19px;font-weight:600;margin:0;display:flex;gap:9px;align-items:center;color:#f3f4f6;font-family:inherit}#ae .top h2 .ae-i{color:#e2a23c}#ae .sp{flex:1}',
    '#ae .nc{height:28px;padding:0 10px;border:1px solid #e2a23c;border-radius:14px;font-size:14px;font-weight:600;color:#f6cf86;background:#1c160b;white-space:nowrap;flex:none}#ae .nc[hidden]{display:none}#ae .nc:hover{background:#e2a23c;color:#1a1204}',
    '#ae .btn{height:40px;padding:0 16px;border:1px solid #34363d;border-radius:9px;background:#17181b;font-weight:500;display:inline-flex;gap:8px;align-items:center;justify-content:center;white-space:nowrap;flex:none;width:auto}#ae .btn:hover{border-color:#e2a23c}#ae .btn.main{background:#e2a23c;border-color:#e2a23c;color:#1a1204;font-weight:700}',
    '#ae .menu{position:absolute;left:16px;top:52px;z-index:20;background:#17181b;border:1px solid #34363d;border-radius:10px;padding:6px;display:grid;gap:2px;min-width:220px}#ae .menu[hidden]{display:none}#ae .menu button{display:flex;gap:9px;align-items:center;padding:10px 12px;border-radius:7px;text-align:left}#ae .menu button:hover{background:#2a2c33}',
    '#ae .hd{height:46px;flex:none;display:flex;align-items:center;gap:9px;padding:0 14px;font-size:17px;font-weight:600;border-bottom:1px solid #292b31}#ae .hd .ae-i{color:#e2a23c}#ae .hd small{margin-left:auto;font-size:15px;font-weight:400;color:#a9adb8}',
    '#ae .med{grid-area:m;border-right:1px solid #292b31;background:#0c0d0f;display:flex;flex-direction:column;min-height:0}#ae .mg{padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(112px,100%),1fr));grid-auto-rows:92px;gap:8px;overflow:auto;flex:1;min-height:0;align-content:start}',
    '#ae .th{position:relative;border-radius:8px;border:2px solid transparent;overflow:hidden;background:#111;cursor:pointer}#ae .th:hover{border-color:#7b6233}#ae .th.on{border-color:#e2a23c}#ae .th .ae-m{pointer-events:none}',
    '#ae .th b{position:absolute;left:4px;top:4px;min-width:24px;height:24px;line-height:24px;text-align:center;border-radius:6px;background:rgba(0,0,0,.75);font-size:14px;font-weight:600}#ae .th.on b{background:#e2a23c;color:#1a1204}',
    '#ae .th .del{position:absolute;right:4px;top:4px;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.75);font-size:15px;line-height:24px}#ae .th .del:hover{background:#c0392b}',
    '#ae .med>.btn{margin:10px 12px 12px;padding:0}#ae .ft .btn{width:100%}',
    '#ae .pv{grid-area:p;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);gap:10px 14px;padding:10px 14px;min-width:0;min-height:0;background:#000}',
    '#ae .vw{grid-column:1/-1;display:flex;gap:6px;justify-content:center}#ae .vw button{height:40px;padding:0 18px;border:1px solid #34363d;border-radius:9px;font-size:16px;color:#a9adb8}#ae .vw button:hover{border-color:#e2a23c}#ae .vw .on{border-color:#e2a23c;color:#f6cf86;background:#1c160b;font-weight:600}',
    '#ae .pv.one{grid-template-columns:minmax(0,1fr)}#ae .pv.one .off{display:none}',
    '#ae .pn{min-width:0;min-height:0;display:flex;flex-direction:column}#ae .ph{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:600;margin-bottom:8px}#ae .ph .ae-i{color:#e2a23c}#ae .ph small{margin-left:auto;font-size:15px;color:#a9adb8;font-weight:400;white-space:nowrap;overflow:hidden}',
    '#ae .fit{flex:1;min-height:0;container-type:size;display:flex;align-items:center;justify-content:center}',
    '#ae .st{position:relative;width:min(100cqw,calc(100cqh * 16 / 9));aspect-ratio:16/9;container-type:inline-size;overflow:hidden;background:#000;border-radius:8px;flex:none}',
    '#ae.tall .fit .st{width:min(100cqw,calc(100cqh * 9 / 16));aspect-ratio:9/16}',
    '#ae .big{outline:1px solid #33353c}#ae .big.ed{outline-color:#e2a23c}',
    A.무대CSS,
    A.글자CSS,
    '#ae .ed .ae-tx{cursor:move;touch-action:none;outline:1.5px dashed #e2a23c;outline-offset:.8cqw}',
    '#ae .ctl{height:46px;margin-top:8px;flex:none;display:flex;align-items:center;gap:10px;color:#a9adb8;font-size:15px}#ae .ctl .pl{width:46px;height:40px;flex:none;border:1px solid #e2a23c;border-radius:9px;color:#f6cf86;display:grid;place-items:center;background:#1c160b}',
    '#ae .ctl input[type=range]{flex:1;min-width:0;height:6px;accent-color:#e2a23c;background:transparent;padding:0;border:0}',
    '#ae .ctl .pl.sk{width:38px;border-color:#34363d;background:none;color:#f3f4f6}#ae .ctl .pl.sk:hover{border-color:#e2a23c;color:#f6cf86}#ae .ctl{gap:8px}#ae .ctl span{white-space:nowrap}',
    '#ae .pg{grid-area:b;display:flex;gap:4px;padding:0 10px;border-top:1px solid #292b31;border-bottom:1px solid #292b31;background:#0f1012;align-items:stretch;overflow-x:auto}',
    '#ae .pg button{padding:0 20px;font-size:17px;font-weight:500;color:#a9adb8;display:flex;gap:8px;align-items:center;border-bottom:3px solid transparent;white-space:nowrap}#ae .pg button:hover{color:#fff;background:#17181b}#ae .pg .on{color:#f6cf86;border-color:#e2a23c;font-weight:600}',
    '#ae .tl{grid-area:l;background:#0a0b0c;padding:10px 14px 10px 0;overflow:auto;min-width:0}#ae .tlg{display:grid;grid-template-columns:104px 1fr;grid-template-rows:minmax(74px,1fr) 34px 34px 34px;height:100%;row-gap:5px;position:relative;min-width:100%}',
    '#ae .n{display:flex;align-items:center;gap:7px;padding-left:14px;font-size:15px;font-weight:500}#ae .n .ae-i{width:18px;height:18px;color:#a9adb8}#ae .tr{display:grid;gap:3px;min-width:0}',
    '#ae .cl{position:relative;border:2px solid #30333b;border-radius:7px;background:#1a1c21;min-width:0;overflow:hidden;font-size:15px;text-align:left}#ae .cl:hover{border-color:#7b6233}#ae .cl.on{border-color:#e2a23c}#ae .cl .ae-m{pointer-events:none}',
    '#ae .cl b{position:absolute;left:5px;top:5px;background:rgba(0,0,0,.78);border-radius:5px;padding:0 7px;font-size:14px;font-weight:600;line-height:22px}#ae .cl em{position:absolute;right:5px;bottom:5px;background:rgba(0,0,0,.78);border-radius:5px;padding:0 6px;font-size:14px;font-style:normal;line-height:21px}',
    '#ae .cl.card{display:grid;place-items:center;text-align:center;font-weight:600;background:#20222a;white-space:nowrap}#ae .cl.s{padding:0 9px;white-space:nowrap;text-overflow:ellipsis;line-height:28px;background:#232a3a}#ae .cl.s.c{background:#2a2434}#ae .cl.s.e{background:#101114;border-style:dashed;color:#7d828e}',
    '#ae .mu{border-radius:7px;background:repeating-linear-gradient(90deg,#1d5560 0 3px,#17434c 3px 6px);padding-left:10px;line-height:32px;font-weight:500}',
    '#ae .head{position:absolute;top:0;bottom:0;width:16px;margin-left:-7px;z-index:6;cursor:ew-resize;touch-action:none}#ae .head::before{content:"";position:absolute;left:7px;top:0;bottom:0;width:2px;background:#ff5a4d}#ae .head::after{content:"";position:absolute;left:1px;top:0;width:14px;height:14px;border-radius:3px 3px 7px 7px;background:#ff5a4d}#ae .head:hover::before,#ae .head.act::before{left:6px;width:4px}',
    '#ae .ins{grid-area:s;border-left:1px solid #292b31;background:#0c0d0f;display:flex;flex-direction:column;min-height:0}#ae .pb{flex:1;min-height:0;overflow:auto;padding:10px 14px 6px;display:flex;flex-direction:column;gap:9px}#ae .pb>*{flex:none}#ae .ft{padding:12px 14px;border-top:1px solid #292b31;background:#0f1012}#ae .ft[hidden]{display:none}#ae .ft .btn{width:100%;height:46px;border-color:#e2a23c;color:#f6cf86;font-size:16px;font-weight:600}',
    '#ae .cd{background:#141518;border:1px solid #292b31;border-radius:12px;padding:12px}#ae .ct{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:600;margin-bottom:10px}#ae .ct .ae-i{color:#e2a23c}#ae .ct small{margin-left:auto;font-weight:400;font-size:15px;color:#a9adb8}',
    '#ae .g2{display:grid;gap:10px;grid-template-columns:1fr 1fr}#ae .g4{display:grid;gap:8px;grid-template-columns:repeat(4,1fr)}',
    '#ae .op{position:relative;border:2px solid #292b31;border-radius:11px;padding:6px 6px 8px;background:#101114;font-size:16px;font-weight:500;text-align:center;min-width:0;cursor:pointer}#ae .op:hover{border-color:#7b6233;background:#17181b}#ae .op .st{width:100%;margin-bottom:7px;border-radius:6px;pointer-events:none}#ae .op.on{border-color:#e2a23c;color:#f6cf86;font-weight:600}',
    '#ae .op.on::before{content:"✓";position:absolute;z-index:2;right:10px;top:10px;width:24px;height:24px;line-height:24px;border-radius:50%;background:#e2a23c;color:#1a1204;font-weight:700}',
    '#ae .op.f{padding:0 2px;height:42px;white-space:nowrap;overflow:hidden}#ae .op.f::before{display:none}',
    '#ae .sg{display:grid;grid-template-columns:1fr 1fr;gap:8px}#ae .sg button{height:46px;border:2px solid #292b31;border-radius:11px;font-size:17px;font-weight:500;display:flex;gap:8px;align-items:center;justify-content:center;background:#101114}#ae .sg button:hover{border-color:#7b6233}#ae .sg .on{border-color:#e2a23c;color:#f6cf86;font-weight:600;background:#1c160b}',
    '#ae .in{width:100%;height:46px;flex:none;border:1px solid #34363d;border-radius:10px;background:#000;padding:0 14px;font-size:16px;color:#fff}',
    '#ae .two{display:grid;grid-template-columns:146px minmax(0,1fr);gap:8px}#ae .two .cd{padding:12px 10px}',
    '#ae .p9{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#ae .p9 button{height:42px;border:2px solid #292b31;border-radius:8px;background:#101114;display:grid;place-items:center}#ae .p9 i{width:9px;height:9px;border-radius:50%;background:#6d727f}#ae .p9 button:hover{border-color:#7b6233}#ae .p9 .on{border-color:#e2a23c;background:#1c160b}#ae .p9 .on i{width:20px;height:7px;border-radius:3px;background:#e2a23c}',
    '#ae .wh{display:flex;gap:10px;align-items:center;justify-content:center}#ae .cw{width:104px;height:104px;border-radius:50%;background:radial-gradient(#fff,transparent 68%),conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red);position:relative;cursor:crosshair;flex:none;touch-action:none}#ae .br{width:104px;height:20px;margin:8px 0 0;accent-color:#e2a23c;display:block;padding:0}',
    '#ae .ck{display:grid;gap:6px;flex:1}#ae .ck button{height:40px;border:2px solid #292b31;border-radius:9px;background:#101114;font-size:15px;display:flex;align-items:center;gap:7px;padding:0 8px;white-space:nowrap}#ae .ck button:hover{border-color:#7b6233}#ae .ck .on{border-color:#e2a23c;color:#f6cf86;font-weight:600}#ae .ck i{width:18px;height:18px;border-radius:50%;border:1px solid #8b909c}',
    '#ae .fd{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#ae .fd div{display:flex;flex-direction:column;align-items:center;gap:5px;background:#101114;border:1px solid #292b31;border-radius:10px;padding:8px 2px}#ae .fd output{font-size:15px;font-weight:600;color:#f6cf86}#ae .fd label{font-size:15px;font-weight:500;margin:0;white-space:nowrap}',
    '#ae .fd input[type=range].v{writing-mode:vertical-lr;direction:rtl;appearance:none;-webkit-appearance:none;background:none;width:34px;height:92px;padding:0;border:0;cursor:pointer}#ae .v::-webkit-slider-runnable-track{width:6px;height:100%;background:linear-gradient(#050506,#2b2d33);border-radius:3px;box-shadow:0 0 0 1px #33353c;margin:0 auto}#ae .v::-webkit-slider-thumb{-webkit-appearance:none;width:32px;height:18px;margin-left:-13px;border-radius:4px;border:1px solid #111;background:linear-gradient(#f4f4f5,#9fa2aa 42%,#e2a23c 43% 57%,#8d9098 58%,#d5d6da)}',
    '#ae .sec{display:flex;align-items:center;gap:12px}#ae .sec output{flex:1;text-align:center;font-size:20px;font-weight:600;color:#f6cf86}#ae .sec button{width:46px;height:44px;border:1px solid #34363d;border-radius:9px;font-size:22px}#ae .sec button:hover{border-color:#e2a23c}',
    '#ae .note{font-size:15px;color:#a9adb8;margin:8px 0 0}',
    '#ae .sz{position:absolute;z-index:15;touch-action:none;display:grid;place-items:center}#ae .sz::before{content:"";background:#34363d;border-radius:3px}#ae .sz:hover::before,#ae .sz.act::before,#ae .sz:focus-visible::before{background:#e2a23c}#ae .sz:focus-visible{outline:0}',
    '#ae .sz.v{width:12px;top:58px;cursor:col-resize}#ae .sz.v::before{width:4px;height:56px}#ae .sz.ml{left:calc(var(--ml,150px) - 6px);bottom:calc(var(--tl,212px) + 54px)}#ae .sz.ins-s{right:calc(var(--ins,408px) - 6px);bottom:0}',
    '#ae .sz.h{height:10px;left:0;right:var(--ins,408px);bottom:calc(var(--tl,212px) + 49px);cursor:row-resize}#ae .sz.h::before{height:4px;width:64px}',
    '@media(max-width:900px){#ae .sz{display:none}}',
    '@media(max-width:480px){#ae .top h2{display:none}}',
    '@media(max-width:900px){#ae{display:flex;flex-direction:column;overflow-y:auto;overflow-x:hidden}#ae>*{flex:none}#ae .top{height:58px;gap:8px;padding:0 10px}#ae .top h2{font-size:17px}#ae .top .rs,#ae .med,#ae .vw{display:none}#ae .top .btn{padding:0 11px}#ae .pv{display:contents}#ae .pn{padding:10px 12px 0;flex:none}#ae .pn.e{position:sticky;top:0;z-index:5;background:#000;padding-bottom:10px}#ae .pn.e .ctl{display:none}#ae .fit{height:52vw;container-type:size;flex:none}#ae.tall .fit{height:60vh}#ae.tall .pn.e .fit{height:42vh}',
    '#ae .tl{order:3;padding-top:8px;margin-top:6px;height:212px}#ae .tlg{grid-template-columns:92px 640px}#ae .pg{order:4;height:56px;margin-top:4px;padding:0 4px}#ae .pg button{padding:0 13px}#ae .ins{order:5;border:0}#ae .pb{overflow:visible;padding:12px}#ae .two{grid-template-columns:128px 1fr}#ae .two .cd{padding:10px 8px}#ae .ft{position:sticky;bottom:0}}'
  ].join('') + A.넘김CSS;
  var FONTS = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Black+Han+Sans&family=Do+Hyeon&family=Jua&family=Gowun+Batang:wght@400;700&family=Nanum+Brush+Script&family=Nanum+Pen+Script&family=Nanum+Myeongjo:wght@400;700&display=swap';

  var api = null, root = null, D = null, U = null, 지난 = null, 지난넘침 = '';
  var q = function (s) { return root.querySelector(s); };

  function assets() {
    if (!document.getElementById('ae-style')) { var st = document.createElement('style'); st.id = 'ae-style'; st.textContent = CSS; document.head.appendChild(st); }
    if (!document.getElementById('ae-fonts')) { var l = document.createElement('link'); l.id = 'ae-fonts'; l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l); }
  }

  // ── 자료 · 시간표 ──
  var items = function () { return api.items(); };
  var ed = function (it) { return D.ed[it.id] || (D.ed[it.id] = copy(it.ed || {})); };
  var text = function (it) { return D.text[it.id] || (D.text[it.id] = { title: it.title || '', cap: it.cap || '' }); };
  var lookOf = function (it) { return look(D.style, ed(it)); };
  var 숨김 = function (list) { return 묶음(list, lookOf, text); };
  // i 번 앞뒤에서 실제로 나오는 사진, 두 장일 때 짝
  var 옆 = function (list, h, i, d) { for (var j = i + d; list[j]; j += d) if (h[j] == null) return list[j]; };
  var 짝 = function (list, i, l) { return 짝들(list, i, 장수[l || lookOf(list[i]).l] || 2, lookOf, root ? text : null); };
  function plan() {   // [{kind:'start'|'item'|'end', it, i, from, len}]
    var list = items(), out = [], t = 0;
    var push = function (kind, len, it, i) { out.push({ kind: kind, it: it, i: i, from: t, len: len }); t += len; };
    if (D.title.trim()) push('start', 카드초);
    var h = 숨김(list);
    var 장 = 0;
    list.forEach(function (it, i) { if (h[i] != null) return; if ((ed(it).ch || '').trim()) { push('chapter', 카드초, it, i); out[out.length - 1].no = ++장; } push('item', 길이(it, api.sec, ed(it)), it, i); });
    if (D.ending.trim()) push('end', 카드초);
    var 순 = 0; out.forEach(function (r) { r.n = r.kind === 'start' ? 0 : ++순; });   // n = 타임라인 칸 번호
    return { rows: out, total: t };
  }
  var cur = function () { var list = items(); var i = list.findIndex(function (x) { return x.id === U.cur; }); if (i < 0) { i = Math.min(U.at || 0, list.length - 1); U.cur = list[i] && list[i].id; } var h = 숨김(list); if (h[i] != null) { i = h[i]; U.cur = list[i].id; } U.at = i; return i; };
  var seekTo = function (id) { var r = plan().rows.filter(function (x) { return x.kind === 'item' && x.it.id === id; })[0]; if (r) U.time = r.from + Math.min(0.6, r.len / 2); };
  var mmss = function (s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  var 여럿 = function (list, h, i, d) { var out = []; for (var j = i + d; list[j] && out.length < 3; j += d) if (h[j] == null) out.push(list[j]); return out; };
  // 고른 사진 한 장(편집·견본용)
  function itemScene(i, over) {
    var list = items(), it = list[i], tx = text(it), h = 숨김(list);
    return scene(Object.assign({ no: i + 1, it: it, prev: 옆(list, h, i, -1), next: 옆(list, h, i, 1), befores: 여럿(list, h, i, -1), afters: 여럿(list, h, i, 1), mate: 짝(list, i, over && over.v && over.v.l), v: lookOf(it), tt: tx.title, ct: tx.cap, style: D.style, color: D.color, tall: api.tall, film: D.film, band: D.band }, over || {}));
  }
  function cardScene(end, style) {
    var list = items(), it = end ? list[list.length - 1] : list[0], s = style || D.style;
    return scene({ it: it, v: look(s), tt: end ? D.ending : D.title, ct: '', style: s, color: D.color, tall: api.tall, card: end ? 'end' : 'cover', sub: D.sub, all: list });
  }
  function chapterScene(r) { return scene({ it: r.it, v: look(D.style), tt: ed(r.it).ch, ct: '', style: D.style, color: D.color, tall: api.tall, card: 'chapter', no: r.no }); }
  var rowScene = function (r) { return r.kind === 'item' ? itemScene(r.i) : r.kind === 'chapter' ? chapterScene(r) : cardScene(r.kind === 'end'); };
  // 구성이 넣어 준 글인지(직접 쓴 글은 건드리지 않는다)
  var 자동글인가 = function (k, v) { return Object.keys(구성).some(function (n) { return 구성[n].글[k] === v; }); };
  // 완성 구성 (누르기 전 모습은 D.prev 에 두어 되돌릴 수 있게)
  function compose(key) {
    var list = items(), keep = {};
    list.forEach(function (it) { keep[it.id] = copy(ed(it)); });
    if (!D.prev) D.prev = { style: D.style, film: D.film, title: D.title, ending: D.ending, sub: D.sub, ed: keep };
    D.style = key; D.film = 0;
    잔치구성(list, api.tall, api.sec, text, key).forEach(function (e, i) { D.ed[list[i].id] = e; });
    ['title', 'ending'].forEach(function (k) { if (!D[k].trim() || 자동글인가(k, D[k])) D[k] = 구성[key].글[k]; });
    U.cur = list[0].id; U.time = 0;
    window.RWUI.toast('표지·장·마무리까지 구성했어요. 글은 눌러서 고치세요');
  }
  function uncompose() {
    var p = D.prev; if (!p) return;
    D.style = p.style; D.film = p.film; D.prev = null;
    ['title', 'ending'].forEach(function (k) { if (자동글인가(k, D[k])) D[k] = p[k]; });   // 직접 쓴 글은 그대로 둔다
    Object.keys(p.ed).forEach(function (id) { D.ed[id] = p.ed[id]; });
    items().forEach(function (it) { if (!p.ed[it.id]) D.ed[it.id] = {}; });
    seekTo(U.cur);
  }

  // 그림이 그대로면 다시 만들지 않는다(영상 요소가 처음으로 되돌아가지 않게)
  function setStage(el, html) { if (el.__h !== html) { el.__h = html; el.innerHTML = html; } }

  // 움직임(사진 겹만)과 파노라마 흐름
  function 움직이기(el, mv, p) {
    var move = mv === 1 ? 'scale(' + (1 + 0.1 * p) + ')' : mv === 2 ? 'scale(' + (1.1 - 0.1 * p) + ')' : mv === 3 ? 'scale(1.08) translateX(' + (3 - 6 * p) + '%)' : '';
    el.querySelectorAll('.ae-m').forEach(function (m) { if (!/blur|scale\(1\.1[25]\)/.test(m.getAttribute('style'))) m.style.transform = move; });
  }
  function 흘리기(strip, f) { strip.style.transform = (strip.getAttribute('data-v') ? 'translateY(' : 'translateX(') + (-(f - 0.5) * +strip.getAttribute(f < 0.5 ? 'data-a' : 'data-b')) + '%)'; }
  // 넘김 바탕에 깔리는 앞 장면 = 그 장면이 끝난 모습 그대로
  function 마지막모습(el, r) {
    if (r.kind !== 'item') return;
    움직이기(el, lookOf(r.it).mv, 1);
    var strip = el.querySelector('.ae-strip');
    if (strip) 흘리기(strip, 1);
    el.querySelectorAll('video').forEach(function (vd) {
      var 끝 = function () { vd.currentTime = Math.max(0.1, (r.it.dur || 0) - 0.05); };
      if (vd.__end) return; vd.__end = 1;
      if (vd.readyState) 끝(); else vd.addEventListener('loadedmetadata', 끝, { once: true });
    });
  }

  // ── 결과 화면(재생 위치) ──
  function result() {
    var P = plan(), R = q('#ae-R');
    U.time = Math.max(0, Math.min(P.total, U.time));
    var r = P.rows.filter(function (x) { return U.time >= x.from && U.time < x.from + x.len; })[0] || P.rows[P.rows.length - 1];
    if (!r) return;
    var into = U.time - r.from, p = r.len ? Math.min(1, into / r.len) : 0, html;
    if (r.kind === 'item') html = itemScene(r.i, { live: true });
    else html = rowScene(r);
    var v = r.kind === 'item' ? lookOf(r.it) : { mv: 0, tr: 1 };
    var k = U.play && v.tr ? Math.min(1, into / 0.6) : 1;
    var 앞 = k < 1 ? P.rows[P.rows.indexOf(r) - 1] : null;
    var under = !앞 ? '' : '<div style="position:absolute;inset:0">' + rowScene(앞) + '</div>';
    setStage(R, under + '<div class="ae-fx" style="position:absolute;inset:0">' + html + '</div>');
    var fx = R.lastChild;
    // 움직임은 사진 겹에만, 장면 전환은 화면 전체에 (멈춰 있을 때는 원래 모습)
    움직이기(fx, U.play ? v.mv : 0, p);
    if (앞) 마지막모습(R.firstChild, 앞);
    var strip = fx.querySelector('.ae-strip');
    if (strip) {   // 앞 사진과의 가운데 → 이 사진 → 다음 사진과의 가운데. 영상은 재생하는 동안 멈춘다
      var f = p;
      if (r.it.video) { var 끝 = 1 + (r.it.dur || 0); f = into < 1 ? into / 2 : into < 끝 ? 0.5 : 0.5 + Math.min(1, into - 끝) / 2; }
      if (!U.play) f = 0.5;
      흘리기(strip, f);
    }
    Object.assign(fx.style, 넘김(v.tr, k));
    fx.querySelectorAll('video.ae-live').forEach(function (vd) {
      var at = Math.max(0, Math.min(r.it.dur || 0, into - 1));
      if (U.play && into >= 1 && into < 1 + (r.it.dur || 0)) { if (vd.paused) { vd.currentTime = at; vd.play().catch(function () { }); } }
      else { if (!vd.paused) vd.pause(); if (!U.play && vd.readyState && Math.abs(vd.currentTime - Math.max(0.1, at)) > 0.3) vd.currentTime = Math.max(0.1, at); }
    });
    q('#ae-seek').max = String(P.total || 1); q('#ae-seek').value = String(U.time);
    q('#ae-tm').textContent = mmss(U.time) + ' / ' + mmss(P.total);
    var head = q('.head'), tk = q('#ae-tk');
    var 칸n = tk && tk.children[r.n];
    if (head && 칸n) head.style.left = (칸n.offsetLeft + 칸n.offsetWidth * p) + 'px';
    var pl = q('#ae-pl'); if (pl.__on !== U.play) { pl.__on = U.play; pl.innerHTML = ic(U.play ? 'pause' : 'play'); pl.setAttribute('aria-label', U.play ? '멈춤' : '재생'); pl.setAttribute('data-tip', U.play ? '멈춤' : '재생'); }
  }
  function tick(now) {
    if (!root || !U.play) return;
    if (U.last) U.time += Math.min(0.1, (now - U.last) / 1000);
    U.last = now;
    if (U.time >= plan().total) { U.time = plan().total; U.play = false; }
    if (U.stop && U.time >= U.stop) { U.time = U.stop; U.play = false; U.stop = 0; }
    result();
    if (U.play) requestAnimationFrame(tick);
  }
  function play(on) {
    if (on && U.time >= plan().total - 0.05) U.time = 0;
    U.play = on; U.last = 0; U.stop = 0; result();
    if (on) requestAnimationFrame(tick);
  }

  // 재생 위치 옮기기: 재생 중이면 그대로 이어서 재생
  var 감기 = 0, 반복 = 0;
  function skip(s) { U.stop = 0; U.time = Math.max(0, Math.min(plan().total, U.time + s)); result(); }
  function skipEnd() { clearTimeout(감기); clearInterval(반복); }
  function seekAt(x) {   // 타임라인의 화면 x → 시간
    var P = plan(), tk = q('#ae-tk'), list = items();
    var cells = P.rows.map(function (r) { return { r: r, el: tk.children[r.n] }; });
    var c = cells.filter(function (k) { return x < k.el.getBoundingClientRect().right; })[0] || cells[cells.length - 1];
    var b = c.el.getBoundingClientRect();
    U.time = c.r.from + c.r.len * Math.max(0, Math.min(0.999, (x - b.left) / b.width));
    var tl = q('.tl'), v = tl.getBoundingClientRect();   // 가장자리로 끌면 따라 넘어간다
    if (x > v.right - 30) tl.scrollLeft += 16; else if (x < v.left + 134) tl.scrollLeft -= 16;
    result();
  }

  var card = function (i, t, body, small) { return '<section class="cd"><div class="ct">' + ic(i) + t + (small ? '<small>' + small + '</small>' : '') + '</div>' + body + '</section>'; };
  var on = function (c) { return c ? ' on' : ''; };

  // 긴 목록은 4개만 보인다(고른 것이 뒤에 있으면 네 번째 자리에). 더 보기를 누르면 그 자리에서 펼쳐지고, 창을 닫을 때까지 기억한다.
  // 칸 = [값, html] 목록, 고른 = 고른 값, 끝 = 펼쳤을 때만 맨 끝에 붙는 칸
  function 접기(이름, 칸, 고른, 끝) {
    var 폄 = U.more[이름], 보임 = 칸.slice(0, 4), 뒤 = 칸.slice(4).filter(function (k) { return k[0] === 고른; })[0];
    if (뒤) 보임[3] = 뒤;
    return '<div class="g2">' + (폄 ? 칸 : 보임).map(function (k) { return k[1]; }).join('') + (폄 && 끝 || '') + '</div>'
      + (칸.length > 4 ? '<button type="button" class="btn" data-more="' + 이름 + '" aria-expanded="' + !!폄 + '" style="width:100%;margin-top:8px">' + (폄 ? '접기' : '더 보기') + ic(폄 ? 'up' : 'down') + '</button>' : '');
  }

  // ── 오른쪽 속성 칸 ──
  var 자리 = function (n) { return ['위', '가운데', '아래'][Math.floor(n / 3)] + ' ' + ['왼쪽', '가운데', '오른쪽'][n % 3]; };
  function inspector() {
    var i = cur(), it = items()[i], v = lookOf(it), tx = text(it), page = U.page, h = '';
    var H = { time: ['clk', '장면 시간'], style: ['pal', '스타일'], lay: ['lay', '장면 모양'], txt: ['txt', '글자'], card: ['film', '시작·끝 화면'] }[page];
    if (page === 'style') {
      h = card('wand', '완성 구성', 접기('compose', Object.keys(구성).map(function (k) {
          return [k, '<div class="op' + on(D.style === k) + '" role="button" tabindex="0" data-compose="' + k + '"><div class="st">' + scene({ it: items()[0], v: look(k), tt: 구성[k].글.title, sub: D.sub, style: k, color: D.color, tall: api.tall, card: 'cover' }) + '</div>' + 스타일[k].이름 + '</div>'];
        }), D.style)
        + (D.prev ? '<button type="button" class="btn" data-uncompose="1" style="width:100%;margin-top:8px">' + ic('undo') + '구성 전으로</button>' : ''), '표지부터 마무리까지');
      h += card('pal', '스타일', '<div class="sg" style="margin-bottom:10px">' + [['전체', 0, 'film'], ['이 장면만', 1, 'photo']].map(function (a) { return '<button type="button" class="' + on(!!U.one === !!a[1]).trim() + '" data-one="' + a[1] + '">' + ic(a[2]) + a[0] + '</button>'; }).join('') + '</div>' + 접기('st', Object.keys(스타일).filter(function (k) { return !스타일[k].구성만 || k === D.style; }).map(function (k) {
        return [k, '<div class="op' + on((U.one ? v.st : D.style) === k) + '" role="button" tabindex="0" data-st="' + k + '"><div class="st">' + scene({ it: it, prev: items()[i - 1], next: items()[i + 1], mate: 짝(items(), i, look(k, ed(it)).l), v: look(k), tt: tx.title || '소제목', ct: tx.cap || '멘트', style: k, color: D.color, tall: api.tall, film: D.film }) + '</div>' + 스타일[k].이름 + '</div>'];
      }), U.one ? v.st : D.style), U.one ? '사진 ' + (i + 1) : '영상 전체');
      h += card('film', '시작과 끝', '<div class="g2">' + [0, 1].map(function (e) {
        var t = e ? D.ending : D.title;
        return '<div class="op" role="button" tabindex="0" data-card="' + e + '"><div class="st">' + (t ? cardScene(!!e) : '<div style="position:absolute;inset:0;display:grid;place-items:center;color:#7d828e;font-size:8cqw">없음</div>') + '</div>' + (e ? '끝 화면' : '시작 화면') + '</div>';
      }).join('') + '</div>');
    } else if (page === 'lay') {
      var 파 = v.l === 'pano', 앞 = items()[i - 1] || items()[i + 1] || it, 겹 = function (x, cls) { return '<div class="' + cls + '" style="position:absolute;inset:0;background:#222">' + pic(x, 채움, 'cover', 색필터[D.color]) + '</div>'; };
      h = '<div class="sg">' + [['전체', 0, 'film'], ['이 장면만', 1, 'photo']].map(function (a) { return '<button type="button" class="' + on(!!U.lay1 === !!a[1]).trim() + '" data-lay1="' + a[1] + '">' + ic(a[2]) + a[0] + '</button>'; }).join('') + '</div>';
      h += card('mov', '전환', 접기('tr', [['pano', '<div class="op' + on(파) + '" role="button" tabindex="0" data-pano="1"><div class="st">' + itemScene(i, { v: Object.assign({}, v, { l: 'pano' }), tt: '', ct: '' }) + '</div>파노라마</div>']]
        .concat(전환.map(function (k, n) { return [n, '<div class="op' + on(!파 && v.tr === n) + '" role="button" tabindex="0" data-r="' + n + '"><div class="st">' + 겹(앞, '') + 겹(it, n ? 'tr' + n : '') + '</div>' + k + '</div>']; })), 파 ? 'pano' : v.tr,
        U.lay1 ? '' : '<div class="op f" role="button" tabindex="0" data-mix="1" style="line-height:38px">섞기</div>'), U.lay1 ? '사진 ' + (i + 1) : '영상 전체');
      if (파) h += card('film', '필름', '<div class="sg">' + [['끄기', 0, 'x'], ['켜기', 1, 'film']].map(function (a) { return '<button type="button" class="' + on(!!D.film === !!a[1]).trim() + '" data-film="' + a[1] + '">' + ic(a[2]) + a[0] + '</button>'; }).join('') + '</div>', '파노라마');
      h += card('lay', '장면 모양', 접기('l', Object.keys(모양).filter(function (k) { return k !== 'pano'; }).map(function (k) {
        return [k, '<div class="op' + on(v.l === k) + '" role="button" tabindex="0" data-l="' + k + '"><div class="st">' + itemScene(i, { v: Object.assign({}, v, { l: k }), tt: tx.title || '소제목' }) + '</div>' + 모양[k] + '</div>'];
      }), v.l), U.lay1 ? '사진 ' + (i + 1) : '영상 전체');
      if (v.l === 'side') {
        var 고름 = function (라벨, 아이콘, k, val, list) { return '<div class="sg" aria-label="' + 라벨 + '">' + list.map(function (a) { return '<button type="button" class="' + on(val === a[1]).trim() + '" data-' + k + '="' + a[1] + '">' + ic(아이콘) + a[0] + '</button>'; }).join('') + '</div>'; };
        h += card('photo', '사진+글', 고름('사진 자리', 'photo', 'sw', v.sw, api.tall ? [['사진 위', 0], ['사진 아래', 1]] : [['사진 왼쪽', 0], ['사진 오른쪽', 1]])
          + 고름('밑줄', 'txt', 'ul', v.ul, [['밑줄 끄기', 0], ['밑줄 켜기', 1]])
          + (v.ul ? '<div class="fd">' + [['uw', '두께'], ['ulen', '길이']].map(function (a) { return '<div><output>' + (v[a[0]] > 0 ? '+' : '') + v[a[0]] + '</output><input class="v" type="range" min="-50" max="50" value="' + v[a[0]] + '" id="ae-f' + a[0] + '" data-ul="' + a[0] + '"><label for="ae-f' + a[0] + '">' + ic('sl') + a[1] + '</label></div>'; }).join('') + '</div>' : ''), U.lay1 ? '사진 ' + (i + 1) : '영상 전체');
      }
      h += card('film', '장 제목', '<input class="in" id="ae-ch" type="text" maxlength="20" aria-label="장 제목" placeholder="이 사진부터 새 장이면 적어 주세요" value="' + esc(ed(it).ch || '') + '">', '3초');
      if (v.l === 'frame' || 장수[v.l]) h += card('photo', '테두리', '<div class="g2">' + 테두리.map(function (k, n) {
        return '<div class="op f' + on(v.fr === n) + '" role="button" tabindex="0" data-fr="' + n + '" style="line-height:38px">' + k + '</div>';
      }).join('') + '</div>');
    } else if (page === 'txt') {
      var w = U.who, o = v[w], 띠 = !!(스타일[v.st] || {}).band;
      if (!띠 && U.ck === 'band') U.ck = 'color';
      var 색 = U.ck === 'band' ? D.band[w] || '' : o[U.ck];
      loadColor(색);
      h = '<div class="sg"><button type="button" class="' + on(w === 't') + '" data-w="t">' + ic('txt') + '소제목</button><button type="button" class="' + on(w === 'c') + '" data-w="c">' + ic('cc') + '멘트</button></div>'
        + '<input class="in" id="ae-tv" type="text" maxlength="' + (w === 't' ? 20 : 40) + '" aria-label="' + (w === 't' ? '소제목' : '멘트') + '" placeholder="' + (w === 't' ? '새 묶음이 시작될 때만 적어 주세요' : '비워 두면 사진만 나와요') + '" value="' + esc(w === 't' ? tx.title : tx.cap) + '">'
        + card('txt', '글꼴', '<div class="g4">' + Object.keys(글꼴).map(function (k) { return '<div class="op f' + on(o.font === k) + '" role="button" tabindex="0" data-f="' + k + '" style="font-family:' + esc(글꼴[k]) + ';font-size:' + (/글씨/.test(k) ? 25 : k.length > 3 ? 16 : 19) + 'px;line-height:38px">' + k + '</div>'; }).join('') + '</div>')
        + '<div' + (v.l === 'side' ? '' : ' class="two"') + '>' + (v.l === 'side' ? '' : card('pos', '위치', '<div class="p9">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<button type="button" class="' + on(자리값(v, w) === n).trim() + '" data-o="' + n + '" data-tip="' + 자리(n) + '" aria-label="' + 자리(n) + '"><i></i></button>'; }).join('') + '</div>'))
        + card('pal', '색', '<div class="wh"><div><div class="cw" id="ae-cw" role="slider" tabindex="0" aria-label="색상환"></div><input class="br" type="range" min="10" max="100" value="' + U.bri + '" id="ae-bri" aria-label="밝기"></div><div class="ck">'
          + [['color', '글자'], ['bg', '배경'], ['ol', '테두리']].map(function (a) { return '<button type="button" class="' + on(U.ck === a[0]).trim() + '" data-c="' + a[0] + '"><i style="background:' + (o[a[0]] || 'linear-gradient(135deg,transparent 46%,#ff5a4d 46% 54%,transparent 54%)') + '"></i>' + a[1] + '</button>'; }).join('')
          + (띠 ? '<button type="button" class="' + on(U.ck === 'band').trim() + '" data-c="band"><i style="background:' + (D.band[w] || (w === 't' ? '#1b3f8f' : '#060a16')) + '"></i>띠</button>' : '')
          + (U.ck !== 'color' && 색 ? '<button type="button" data-none="1">' + (U.ck === 'band' ? '처음 색' : '없음') + '</button>' : '') + '</div></div>') + '</div>'
        + card('sl', '크기와 간격', '<div class="fd">' + [['size', '크기'], ['ls', '글자 간격'], ['dy', '위아래'], ['dx', '좌우']].map(function (a) { return '<div><output>' + (o[a[0]] > 0 ? '+' : '') + o[a[0]] + '</output><input class="v" type="range" min="-50" max="50" value="' + o[a[0]] + '" id="ae-f' + a[0] + '" data-v="' + a[0] + '"><label for="ae-f' + a[0] + '">' + a[1] + '</label></div>'; }).join('') + '</div>');
    } else if (page === 'time') {
      h = card('clk', '보이는 시간', it.video ? '<p class="note">영상은 영상 길이 그대로(앞뒤 1초) 보여요.</p>' : '<div class="sec"><button type="button" data-d="-1" data-tip="1초 줄이기" aria-label="1초 줄이기">−</button><output>' + (v.sec || api.sec) + '초</output><button type="button" data-d="1" data-tip="1초 늘리기" aria-label="1초 늘리기">+</button></div>', '사진 ' + (i + 1))
        + card('mov', '움직임', '<div class="g2">' + 움직임.map(function (k, n) { return '<div class="op f' + on(v.mv === n) + '" role="button" tabindex="0" data-m="' + n + '" style="line-height:38px">' + k + '</div>'; }).join('') + '</div>');
    } else {
      var end = U.card;
      h = card('film', end ? '끝 인사말' : '시작 제목', '<input class="in" id="ae-cardtx" type="text" maxlength="' + (end ? 40 : 30) + '" aria-label="' + (end ? '끝 인사말' : '시작 제목') + '" placeholder="비워 두면 ' + (end ? '끝' : '시작') + ' 화면이 없어요" value="' + esc(end ? D.ending : D.title) + '">'
        + (구성[D.style] ? '<input class="in" id="ae-sub" type="text" maxlength="40" aria-label="이름과 날짜" placeholder="이름 · 날짜 (시작·끝 화면에 함께 나와요)" value="' + esc(D.sub) + '" style="margin-top:8px">' : ''), '3초');
    }
    q('#ae-ih').innerHTML = ic(H[0]) + H[1] + '<small>' + (page === 'card' ? '' : '사진 ' + (i + 1) + ' / ' + items().length) + '</small>';
    var pb = q('#ae-pb'), 위 = pb.scrollTop, 같은 = pb.__page === page;
    pb.innerHTML = h; pb.scrollTop = 같은 ? 위 : 0; pb.__page = page;
    q('.ft').hidden = page === 'style' || page === 'card' || page === 'lay';
    wheelDot();
  }
  function loadColor(c) {
    var m = /^#([0-9a-f]{6})$/i.exec(c || ''), n = m ? parseInt(m[1], 16) : 0xffffff;
    var r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, hi = Math.max(r, g, b), d = hi - Math.min(r, g, b);
    var h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    U.hs = [h * 60, hi ? d / hi : 0]; U.bri = Math.max(10, Math.round(hi * 100));
  }
  function wheelDot() {
    var w = q('#ae-cw'); if (!w) return;
    var a = (U.hs[0] - 90) * Math.PI / 180, r = U.hs[1] * 52;
    w.innerHTML = '<i style="position:absolute;width:16px;height:16px;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 1.5px #000;transform:translate(-50%,-50%);left:' + (52 + Math.cos(a) * r) + 'px;top:' + (52 + Math.sin(a) * r) + 'px;pointer-events:none"></i>';
  }

  function media() {
    var list = items(), i = cur();
    q('#ae-cnt').textContent = list.length + '개';
    var mg = q('#ae-mg');
    setStage(mg, list.map(function (it, n) {
      return '<div class="th' + on(n === i) + '" role="button" tabindex="0" draggable="true" data-s="' + it.id + '" aria-label="' + (n + 1) + '번">' + pic(it, 채움, 'cover', 색필터[D.color]) + '<b>' + (n + 1) + '</b>'
        + (list.length > 1 ? '<button type="button" class="del" data-del="' + it.id + '" data-tip="빼기" aria-label="' + (n + 1) + '번 빼기">×</button>' : '') + '</div>';
    }).join(''));
  }
  function timeline() {
    var all = items(), 숨 = 숨김(all), ai = cur(), list = all.filter(function (x, n) { return 숨[n] == null; }), i = list.indexOf(all[ai]), 칸들 = [];
    list.forEach(function (it) { if ((ed(it).ch || '').trim()) 칸들.push({ it: it, ch: ed(it).ch, sec: 카드초 }); 칸들.push({ it: it, sec: 길이(it, api.sec, ed(it)) }); });
    var GT = 'style="grid-template-columns:' + [카드초].concat(칸들.map(function (c) { return c.sec; }), [카드초]).map(function (x) { return 'minmax(0,' + x + 'fr)'; }).join(' ') + ';min-width:' + (칸들.length * 74 + 160) + 'px"';
    var row = function (k, cls) {
      return '<div class="tr" ' + GT + '><span></span>' + 칸들.map(function (c) { if (c.ch) return '<span></span>'; var it = c.it, n = list.indexOf(it), t = text(it)[k]; return '<button type="button" class="cl s ' + cls + (t ? '' : ' e') + on(n === i && U.page !== 'card') + '" data-s="' + it.id + '" data-w="' + (k === 'title' ? 't' : 'c') + '">' + esc(t || '+') + '</button>'; }).join('') + '<span></span></div>';
    };
    var 끝칸 = function (e) { var t = e ? D.ending : D.title; return '<button type="button" class="cl card' + on(U.page === 'card' && U.card === e) + '" data-card="' + e + '" title="' + esc(t) + '">' + (e ? '끝' : '시작') + (t ? '' : ' +') + '</button>'; };
    var tl = q('.tl'), 왼 = tl.scrollLeft;
    tl.innerHTML = '<div class="tlg"><div class="n">' + ic('photo') + '장면</div><div class="tr" id="ae-tk" ' + GT + '>' + 끝칸(0) + 칸들.map(function (c) {
      var it = c.it, n = list.indexOf(it);
      if (c.ch) return '<button type="button" class="cl card" data-s="' + it.id + '" data-ch="1" title="' + esc(c.ch) + '">' + esc(c.ch) + '</button>';
      return '<button type="button" class="cl' + on(n === i && U.page !== 'card') + '" data-s="' + it.id + '" aria-label="' + (all.indexOf(it) + 1) + '번 장면">' + pic(it, 채움, 'cover', 색필터[D.color]) + '<b>' + (all.indexOf(it) + 1) + (function (a) { var k = a; while (숨[k + 1] === a) k++; return k > a ? (k > a + 1 ? '~' : '·') + (k + 1) : ''; })(all.indexOf(it)) + '</b><em>' + Math.round(c.sec) + '초</em></button>';
    }).join('') + 끝칸(1) + '</div><div class="n">' + ic('txt') + '소제목</div>' + row('title', '') + '<div class="n">' + ic('cc') + '멘트</div>' + row('cap', 'c')
      + '<div class="n">' + ic('mus') + '음악</div><div class="tr" ' + GT.replace(/grid-template-columns:[^;]*;/, '') + '><div class="mu">' + esc(api.music()) + '</div></div><div class="head"></div></div>';
    tl.scrollLeft = 왼;
  }
  // 고친 것 중 아직 영상에 못 넣는 것 (있으면 신청이 막힌다 — album.js cannotSubmit 과 같은 기준)
  function pending() {
    var list = items(), out = [], base = JSON.stringify(look(기본));
    if (list.some(function (it) { return it.src === 'local'; })) out.push('내 컴퓨터 자료');
    if (api.partial && api.partial()) out.push('폴더에서 뺀 자료');
    if (list.some(function (it) { var t = text(it); return t.title.trim() || t.cap.trim(); })) out.push('소제목·멘트');
    if (D.title.trim() || D.ending.trim()) out.push('시작·끝 화면');
    if (D.style !== 기본 || D.film || list.some(function (it) { var v = look(기본, ed(it)); if (v.sec === api.sec) v.sec = 0; return JSON.stringify(v) !== base; })) out.push('꾸민 모양');
    return out;
  }
  var pendingMsg = function (p) { return p.join(', ') + ': 아직 영상에 넣을 수 없어 신청이 막혀요.'; };
  function badge() {
    var b = q('#ae-nc'), p = pending();
    b.hidden = !p.length;
    if (p.length) { b.setAttribute('data-tip', pendingMsg(p)); b.setAttribute('aria-label', '연결 전. ' + pendingMsg(p)); }
  }
  function draw() {
    if (!root) return;
    if (!items().length) return close();
    var i = cur(), it = items()[i];
    q('#ae-vw').querySelectorAll('button').forEach(function (b, n) { b.classList.toggle('on', U.view === n); b.setAttribute('aria-pressed', U.view === n); });
    q('.pv').classList.toggle('one', U.view > 0); q('.pn.e').classList.toggle('off', U.view === 2); q('.pn.r').classList.toggle('off', U.view === 1);
    var E = q('#ae-E');
    setStage(E, U.page === 'card' ? cardScene(!!U.card) : itemScene(i, { p: null, hint: true }));
    q('#ae-el').textContent = U.page === 'card' ? (U.card ? '끝 화면' : '시작 화면') : '사진 ' + (i + 1) + ' / ' + items().length;
    q('#ae-pg').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.p === U.page); b.setAttribute('aria-pressed', b.dataset.p === U.page); });
    media(); timeline(); inspector(); result(); badge();
  }
  // 값만 바뀔 때(끌기·페이더·글 입력): 조작 중인 칸은 다시 만들지 않는다
  function preview() { var i = cur(); setStage(q('#ae-E'), U.page === 'card' ? cardScene(!!U.card) : itemScene(i, { hint: true })); result(); badge(); }

  function patch(o) {
    if ('band' in o) { D.band = Object.assign({}, D.band); D.band[U.who] = o.band; return; }   // 띠 색은 영상 전체
    var it = items()[cur()], e = ed(it); e[U.who] = Object.assign({}, e[U.who], o); }
  function setPos(n) {   // 소제목과 멘트는 같은 줄에 두지 않는다(글이 겹친다)
    var v = lookOf(items()[cur()]), me = v[U.who], other = U.who === 't' ? 'c' : 't', z = v[other], old = me.pos;
    patch({ pos: n });
    if (Math.floor(z.pos / 3) === Math.floor(n / 3)) { var it = items()[cur()], e = ed(it); e[other] = Object.assign({}, e[other], { pos: Math.floor(old / 3) * 3 + z.pos % 3 }); }
  }
  function sameRow(it, who) {   // 소제목·멘트가 같은 줄이면 다른 쪽을 옮긴다
    var v = lookOf(it), other = who === 't' ? 'c' : 't', r = Math.floor(v[who].pos / 3), z = v[other].pos;
    if (Math.floor(z / 3) !== r) return;
    var e = ed(it); e[other] = Object.assign({}, e[other], { pos: (r === 2 ? 0 : 2) * 3 + z % 3 });
  }
  // 장면 탭: 「전체」면 모든 사진, 「이 장면만」이면 고른 사진
  var 대상 = function () { return U.lay1 ? [items()[cur()]] : items(); };
  // 파노라마가 아닌 것으로 바꿀 때: 그 장면의 원래 모양으로(원래가 파노라마면 액자)
  function 파노라마넣기(it) { var e = ed(it); if (lookOf(it).l !== 'pano') e.pv = e.l || ''; e.l = 'pano'; delete e.tr; }
  function 파노라마풀기(it) {
    var e = ed(it); if (lookOf(it).l !== 'pano') return;
    if (e.pv) e.l = e.pv; else delete e.l;
    delete e.pv; if (lookOf(it).l === 'pano') e.l = 'frame';
  }
  // 파노라마 장면이 하나도 없으면 필름도 끈다(끌 곳이 없어진다)
  function 필름정리() { if (D.film && !items().some(function (it) { return lookOf(it).l === 'pano'; })) D.film = 0; }
  function setTr(it, n) { 파노라마풀기(it); ed(it).tr = n; }
  var 섞기순 = [1, 2, 10, 3, 11, 6, 13, 12, 5];
  function applyAll() {
    var src = ed(items()[cur()]), v = lookOf(items()[cur()]);
    items().forEach(function (it) {
      var e = ed(it);
      if (U.page === 'txt') { if (src[U.who]) e[U.who] = copy(src[U.who]); else delete e[U.who]; sameRow(it, U.who); }
      if (U.page === 'time') { if (!items()[cur()].video) e.sec = src.sec || 0; e.mv = v.mv; }
    });
    window.RWUI.toast('모든 사진에 적용했어요');
  }

  var snapshot = function () {
    var o = { style: D.style, film: D.film, band: D.band, title: D.title, ending: D.ending, sub: D.sub, items: items().map(function (it) { var e = ed(it), t = text(it); return [it.id, t.title, t.cap, e]; }) };
    return JSON.stringify(o);
  };
  function apply() {
    var edm = {}, tx = {};
    items().forEach(function (it) { edm[it.id] = copy(ed(it)); tx[it.id] = text(it); });
    var 결과 = { style: D.style, film: D.film, band: D.band, ed: edm, text: tx, title: D.title.trim(), ending: D.ending.trim(), sub: D.sub.trim(), prev: D.prev };
    var a = api; close(); a.apply(결과);
    window.RWUI.toast('적용했어요');
  }
  function cancel() {
    if (snapshot() === 지난) return close();
    play(false);
    window.RWUI.confirm({ title: '적용하지 않고 닫을까요?', msg: '이 창에서 고친 모양과 글이 사라져요. 빼거나 순서를 바꾼 것은 그대로예요.', ok: '닫기', cancel: '계속 고치기' }).then(function (yes) { if (yes) close(); });
  }
  function close() {
    if (!root) return;
    U.play = false; U.drag = null; skipEnd(); window.RWUI.hide();
    document.removeEventListener('keydown', key, true);
    document.documentElement.style.overflow = 지난넘침;
    var back = U.back; root.remove(); root = null;
    if (back && back.isConnected) back.focus();
  }
  function reset() { D.style = 기본; D.film = 0; D.band = {}; D.sub = ''; D.prev = null;
    ['title', 'ending'].forEach(function (k) { if (자동글인가(k, D[k])) D[k] = ''; }); items().forEach(function (it) { D.ed[it.id] = {}; }); draw(); }

  function key(e) {
    if (!root) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); var m = q('.menu'); if (!m.hidden) m.hidden = true; else cancel(); return; }
    var t = e.target;
    if (t.dataset && t.dataset.sz) {
      var k = t.dataset.sz, step = k === 'tl' ? { ArrowUp: 20, ArrowDown: -20 } : k === 'ml' ? { ArrowRight: 20, ArrowLeft: -20 } : { ArrowLeft: 20, ArrowRight: -20 };
      if (step[e.key]) { e.preventDefault(); resize(k, sizeNow(k) + step[e.key]); return result(); }
      if (e.key === 'Enter') { e.preventDefault(); resize(k, null); return result(); }
    }
    if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute && t.getAttribute('role') === 'button' && t.tagName === 'DIV') { e.preventDefault(); t.click(); }
  }

  function removeItem(id) {
    var a = api, n = items().findIndex(function (x) { return x.id === id; });
    var 다음 = items()[n + 1], 장 = n >= 0 && ed(items()[n]).ch, 옮김 = !!(장 && 다음 && !ed(다음).ch);
    a.remove(id);
    if (n < 0 || items().some(function (x) { return x.id === id; })) return;
    if (옮김) { ed(다음).ch = 장; draw(); }
    window.RWUI.toast((n + 1) + '번을 뺐어요', { action: '되돌리기', onAction: function () { if (!root) return; if (옮김) delete ed(다음).ch; U.cur = id; a.restore(id); seekTo(id); draw(); var t = q('.th[data-s="' + id + '"]'); if (t) t.focus(); } });
  }

  function click(e) {
    var menu = q('.menu');
    if (!e.target.closest('[data-menu]')) menu.hidden = true;
    var b = e.target.closest('button,[role=button]'); if (!b || !root.contains(b)) return;
    var d = b.dataset;
    if (d.menu) { menu.hidden = !menu.hidden; return; }
    if (d.act === 'add') return api.add();
    if (d.act === 'apply') return apply();
    if (d.act === 'close') return cancel();
    if (d.act === 'reset') return reset();
    if (b.id === 'ae-pl') return play(!U.play);
    if (d.skip) { if (!e.detail) skip(+d.skip); return; }
    if (b.id === 'ae-nc') return window.RWUI.toast(pendingMsg(pending()));
    if (d.del) { play(false); return removeItem(+d.del); }
    play(false);
    if (d.view) U.view = +d.view;
    else if (d.p) U.page = d.p;
    else if (d.compose) compose(d.compose);
    else if (d.uncompose) uncompose();
    else if (d.s) { U.cur = +d.s; U.lay1 = 1; seekTo(U.cur); if (d.ch) { U.page = 'lay'; var 장줄 = plan().rows.filter(function (x) { return x.kind === 'chapter' && x.it.id === U.cur; })[0]; if (장줄) U.time = 장줄.from + 0.6; } else if (d.w) { U.who = d.w; U.page = 'txt'; } else if (U.page === 'card') U.page = 'lay'; }
    else if (d.card != null) { U.page = 'card'; U.card = +d.card; var r = plan().rows.filter(function (x) { return x.kind === (U.card ? 'end' : 'start'); })[0]; if (r) U.time = r.from + 0.6; }
    else if (d.more) { U.more[d.more] = !U.more[d.more]; inspector(); q('[data-more="' + d.more + '"]').focus(); return; }
    else if (d.w) U.who = d.w;
    else if (d.one != null) U.one = +d.one;
    else if (d.lay1 != null) U.lay1 = +d.lay1;
    else if (d.film != null) D.film = +d.film;
    else if (d.st) {
      if (U.one) { var y = ed(items()[cur()]); y.st = d.st; delete y.l; delete y.t; delete y.c; delete y.tr; delete y.pv; }
      else { D.style = d.st; items().forEach(function (it) { var x = ed(it); delete x.st; delete x.l; delete x.t; delete x.c; delete x.tr; delete x.pv; }); }
      필름정리();
    }
    else if (d.l) {
      var 전 = cur(), 목 = items();
      대상().forEach(function (it) { var x = ed(it); if (lookOf(it).l === 'pano') delete x.tr; x.l = d.l; delete x.pv; });
      필름정리();
      if (U.lay1 && d.l === 'pair' && 목[전 + 1] && (text(목[전 + 1]).title || text(목[전 + 1]).cap)) window.RWUI.toast((전 + 2) + '번 사진에는 글이 있어 합치지 않았어요');
    }
    else if (d.pano) 대상().forEach(파노라마넣기);
    else if (d.mix) { items().forEach(function (it, n) { setTr(it, 섞기순[n % 섞기순.length]); }); 필름정리(); window.RWUI.toast('장면마다 다른 전환을 넣었어요'); }
    else if (d.sw != null) 대상().forEach(function (it) { ed(it).sw = +d.sw; });
    else if (d.ul != null) 대상().forEach(function (it) { ed(it).ul = +d.ul; });
    else if (d.fr != null) 대상().forEach(function (it) { ed(it).fr = +d.fr; });
    else if (d.c) U.ck = d.c;
    else if (d.none) { var o = {}; o[U.ck] = ''; patch(o); }
    else if (d.f) patch({ font: d.f });
    else if (d.o) setPos(+d.o);
    else if (d.d) { var x = ed(items()[cur()]); x.sec = Math.max(1, Math.min(7, (x.sec || api.sec) + +d.d)); seekTo(U.cur); }
    else if (d.m) ed(items()[cur()]).mv = +d.m;
    else if (d.r) {
      대상().forEach(function (it) { setTr(it, +d.r); }); 필름정리(); draw();
      var 줄 = plan().rows.filter(function (x) { return x.kind === 'item' && x.it.id === U.cur; })[0];
      if (줄 && +d.r) { U.time = 줄.from; play(true); U.stop = 줄.from + Math.min(1.2, 줄.len - 0.05); }
      return;
    }
    else if (b.id === 'ae-all') { applyAll(); timeline(); result(); badge(); return; }
    else return;
    draw();
  }
  function input(e) {
    var t = e.target;
    if (t.id === 'ae-seek') { var 값 = +t.value; play(false); U.time = 값; return result(); }
    if (t.dataset.v) { var o = {}; o[t.dataset.v] = +t.value; patch(o); t.previousElementSibling.textContent = (t.value > 0 ? '+' : '') + t.value; }
    else if (t.dataset.ul) { 대상().forEach(function (it) { ed(it)[t.dataset.ul] = +t.value; }); t.previousElementSibling.textContent = (t.value > 0 ? '+' : '') + t.value; }
    else if (t.id === 'ae-bri') { U.bri = +t.value; paintColor(); }
    else if (t.id === 'ae-tv') { text(items()[cur()])[U.who === 't' ? 'title' : 'cap'] = t.value; timeline(); }
    else if (t.id === 'ae-cardtx') { D[U.card ? 'ending' : 'title'] = t.value; timeline(); }
    else if (t.id === 'ae-sub') D.sub = t.value;
    else if (t.id === 'ae-ch') { ed(items()[cur()]).ch = t.value; timeline(); }
    else return;
    preview();
  }
  function paintColor() {
    var o = {}; o[U.ck] = hex(U.hs[0], U.hs[1], U.bri / 100); patch(o);
    var i = q('.ck .on i'); if (i) i.style.background = o[U.ck];
  }
  function pickColor(e) {
    var w = q('#ae-cw'), r = w.getBoundingClientRect(), x = e.clientX - r.left - 52, y = e.clientY - r.top - 52;
    U.hs = [(Math.atan2(y, x) * 180 / Math.PI + 450) % 360, Math.min(1, Math.hypot(x, y) / 52)];
    wheelDot(); paintColor(); preview();
  }
  function down(e) {
    var z = e.target.closest('.sz');
    if (z) { e.preventDefault(); z.classList.add('act'); U.drag = { sz: z.dataset.sz, el: z, x: e.clientX, y: e.clientY, from: sizeNow(z.dataset.sz) }; return; }
    if (e.target.id === 'ae-cw') { e.preventDefault(); play(false); U.drag = { wheel: true }; pickColor(e); return; }
    var h = e.target.closest('.head');
    if (h) { e.preventDefault(); play(false); h.classList.add('act'); U.drag = { seek: true, el: h }; return; }
    var k = e.target.closest('[data-skip]');
    if (k && e.button === 0) { skipEnd(); skip(+k.dataset.skip); 감기 = setTimeout(function () { 반복 = setInterval(function () { if (root) skip(+k.dataset.skip); }, 150); }, 400); return; }
    var x = e.target.closest('#ae-E .ae-tx');
    if (!x || U.page === 'card') return;
    e.preventDefault(); play(false);
    U.who = x.dataset.k;
    var o = lookOf(items()[cur()])[U.who];
    U.drag = { x: e.clientX, y: e.clientY, a: o.dx, b: o.dy, w: q('#ae-E').clientWidth, moved: false };
  }
  function moveP(e) {
    var d = U && U.drag; if (!d) return;
    if (d.wheel) return pickColor(e);
    if (d.seek) return seekAt(e.clientX);
    if (d.sz) return resize(d.sz, d.from + (d.sz === 'ml' ? e.clientX - d.x : d.sz === 'ins' ? d.x - e.clientX : d.y - e.clientY));
    var c = function (v) { return Math.round(Math.max(-50, Math.min(50, v))); };
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 2) d.moved = true;
    patch({ dx: c(d.a + (e.clientX - d.x) / d.w * 400), dy: c(d.b - (e.clientY - d.y) / d.w * 500) });
    preview();
  }
  function up() { skipEnd(); if (!root || !U.drag) return; var wheel = U.drag.wheel, z = U.drag.el; U.drag = null; if (z) { z.classList.remove('act'); return result(); } if (!wheel) { U.page = 'txt'; draw(); } else if (U.ck === 'band') draw(); }   // 「처음 색」 버튼이 바로 보이게

  // ── 칸 크기 조절: 끌기 · 방향키 · 두 번 누르면 원래대로 (이 브라우저에만 기억) ──
  var 크기 = { ml: [150, 110], ins: [408, 360], tl: [212, 150] }, SZ = {};
  var 저장칸 = 'rw_ae_size';
  function resize(k, val) {
    var W = root.clientWidth, H = root.clientHeight, max = k === 'tl' ? H - 58 - 54 - 240 : k === 'ml' ? Math.min(420, W - (SZ.ins || 408) - 420) : Math.min(640, W - (SZ.ml || 150) - 420);
    if (val == null) { delete SZ[k]; root.style.removeProperty('--' + k); }
    else { SZ[k] = Math.round(Math.max(크기[k][1], Math.min(max, val))); root.style.setProperty('--' + k, SZ[k] + 'px'); }
    try { localStorage.setItem(저장칸, JSON.stringify(SZ)); } catch (e) { }
  }
  function loadSize() {
    var s = {}; try { s = JSON.parse(localStorage.getItem(저장칸)) || {}; } catch (e) { }
    SZ = {}; if (window.innerWidth > 900) ['ml', 'ins', 'tl'].forEach(function (k) { if (typeof s[k] === 'number') resize(k, s[k]); });
  }
  var sizeNow = function (k) { return SZ[k] || 크기[k][0]; };

  function open(a) {
    if (root || !a.items().length) return;
    api = a; assets();
    D = { style: a.style, film: a.film || 0, band: a.band || {}, color: a.color, title: a.title, ending: a.ending, sub: a.sub || '', prev: a.prev || null, ed: {}, text: {} };
    U = { cur: null, at: 0, page: 'style', one: 0, lay1: 0, who: 't', ck: 'color', hs: [0, 0], bri: 100, view: 0, card: 0, more: {}, time: 0, play: false, last: 0, drag: null, back: document.activeElement };
    root = document.createElement('div'); root.id = 'ae'; root.className = a.tall ? 'tall' : ''; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '영상 꾸미기');
    root.innerHTML = '<header class="top"><button type="button" class="btn" data-menu="1" aria-haspopup="true">' + ic('file') + '파일</button><div class="menu" hidden><button type="button" data-act="add">' + ic('photo') + '내 미디어 추가</button><button type="button" data-act="reset">' + ic('undo') + '처음 모양으로</button><button type="button" data-act="apply">' + ic('copy') + '적용하고 닫기</button></div>'
      + '<h2>' + ic('wand') + '영상 꾸미기</h2><button type="button" class="nc" id="ae-nc" hidden>연결 전</button><span class="sp"></span><button type="button" class="btn rs" data-act="reset">' + ic('undo') + '처음 모양으로</button><button type="button" class="btn main" data-act="apply">적용하기</button><button type="button" class="btn" data-act="close" aria-label="닫기" data-tip="닫기" style="padding:0 10px">' + ic('x') + '</button></header>'
      + '<aside class="med"><div class="hd">' + ic('photo') + '미디어<small id="ae-cnt"></small></div><div class="mg" id="ae-mg"></div><button type="button" class="btn" data-act="add">' + ic('plus') + '추가</button></aside>'
      + '<main class="pv"><div class="vw" id="ae-vw">' + ['나란히', '편집', '결과'].map(function (k, n) { return '<button type="button" data-view="' + n + '">' + k + '</button>'; }).join('') + '</div>'
      + '<section class="pn e"><div class="ph">' + ic('edit') + '편집<small id="ae-el"></small></div><div class="fit"><div class="st big ed" id="ae-E"></div></div><div class="ctl">글자는 끌어서 옮겨요</div></section>'
      + '<section class="pn r"><div class="ph">' + ic('film') + '결과<small>움직임 미리 보기</small></div><div class="fit"><div class="st big" id="ae-R"></div></div><div class="ctl"><button type="button" class="pl sk" data-skip="-2" data-tip="2초 뒤로" aria-label="2초 뒤로">' + ic('rew') + '</button><button type="button" class="pl" id="ae-pl"></button><button type="button" class="pl sk" data-skip="2" data-tip="2초 앞으로" aria-label="2초 앞으로">' + ic('fwd') + '</button><input type="range" id="ae-seek" min="0" max="1" step="0.1" value="0" aria-label="재생 위치"><span id="ae-tm"></span></div></section></main>'
      + '<nav class="pg" id="ae-pg">' + [['time', '타임라인', 'time'], ['style', '스타일', 'pal'], ['lay', '장면', 'lay'], ['txt', '글자', 'txt']].map(function (p) { return '<button type="button" data-p="' + p[0] + '">' + ic(p[2]) + p[1] + '</button>'; }).join('') + '</nav>'
      + '<section class="tl" aria-label="타임라인"></section>'
      + [['v ml', 'ml', '미디어 칸 폭'], ['v ins-s', 'ins', '속성 칸 폭'], ['h', 'tl', '타임라인 높이']].map(function (a) { return '<div class="sz ' + a[0] + '" data-sz="' + a[1] + '" role="separator" tabindex="0" aria-label="' + a[2] + '" data-tip="' + a[2] + ' 조절"></div>'; }).join('')
      + '<aside class="ins"><div class="hd" id="ae-ih"></div><div class="pb" id="ae-pb"></div><div class="ft"><button type="button" class="btn" id="ae-all">' + ic('copy') + '<span>모든 사진에 적용</span></button></div></aside>';
    document.body.appendChild(root);
    지난넘침 = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    root.addEventListener('click', click);
    root.addEventListener('input', input);
    root.addEventListener('pointerdown', down);
    root.addEventListener('dblclick', function (e) { var z = e.target.closest('.sz'); if (z) { resize(z.dataset.sz, null); result(); } });
    loadSize();
    root.addEventListener('change', function (e) { e.stopPropagation(); });   // 마법사의 입력 감시에 섞이지 않게
    var mg = q('#ae-mg');
    mg.addEventListener('dragstart', function (e) { var t = e.target.closest('.th'); if (t) e.dataTransfer.setData('text/x-ae', t.dataset.s); });
    mg.addEventListener('dragover', function (e) { e.preventDefault(); });
    mg.addEventListener('drop', function (e) { e.preventDefault(); var t = e.target.closest('.th'), id = +e.dataTransfer.getData('text/x-ae'); if (t && id) { play(false); api.move(id, +t.dataset.s); } });
    document.addEventListener('keydown', key, true);
    U.cur = items()[0].id;   // 재생 막대는 0초(시작 화면)에 둔다
    지난 = snapshot();
    draw();
    q('[data-act="close"]').focus();
  }
  window.addEventListener('pointermove', moveP);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  window.RWAlbumEditor = {
    open: open,
    refresh: function () { if (root) draw(); },   // 2단계 목록이 바뀌면(추가·순서·빼기) 다시 그린다
    close: close,
    look: look, 기본: 기본, 묶음: 묶음, 글꼴: 글꼴, 이름: function (k) { return (스타일[k] || 스타일.추모).이름; },
    assets: assets,
    // 6단계 카드의 미리보기 한 장 (list = 고른 자료, i = 보여 줄 자리)
    still: function (list, i, o) {
      var it = list[i];
      return scene({ it: it, prev: list[i - 1], next: list[i + 1], mate: 짝들(list, i, 장수[look(o.style, it.ed).l] || 2, function (x) { return look(o.style, x.ed); }), v: look(o.style, it.ed), tt: it.title, ct: it.cap, style: o.style, color: o.color, tall: o.tall, film: o.film, band: o.band });
    }
  };
})();
