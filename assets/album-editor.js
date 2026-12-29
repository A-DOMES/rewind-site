// 「내 미디어」 영상 꾸미기 창 (내 미디어 전용 · 일반 영상 꾸미기 compose.js 와 따로).
// 설계: 본부 docs/내미디어_설계_v1.md 4차 · 시안 docs/시안/내미디어_꾸미기_시안_20261226.html
// 장면 목록(앨범, shared/album-model.js)은 album.js 가 갖고, 여기서는 사본(D)을 고치다가 「저장 후 나가기」 때 돌려준다.
// 자료의 순서 바꾸기·빼기·추가만 2단계 목록에 바로 반영된다(그때 사본도 함께 맞춘다). 신청 데이터(payload)에는 아무것도 넣지 않는다.
(function () {
  'use strict';

  var A = window.RWAlbumScene, M = window.RWAlbumModel;   // 그리기·장면 목록 계산은 렌더 서버와 함께 쓰는 shared/
  var 글꼴 = A.글꼴, 스타일 = A.스타일, 모양 = A.모양, 움직임 = A.움직임, 전환 = A.전환, 카드초 = A.카드초, 테두리 = A.테두리,
    copy = A.copy, esc = A.esc, look = A.look, 자리값 = A.자리값, scene = A.scene, 넘김 = A.넘김,
    pic = A.pic, 색필터 = A.색필터, 채움 = A.채움,
    장수 = A.장수, 구성 = A.구성;

  var I = {
    file: 'M4 6h6l2 2h8v11H4z', wand: 'M5 19 15 9M14 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1zM19 12l.6 1.4L21 14l-1.4.6L19 16l-.6-1.4L17 14l1.4-.6z', undo: 'M4 9h10a5 5 0 0 1 0 10h-3M4 9l4-4M4 9l4 4', redo: 'M20 9H10a5 5 0 0 0 0 10h3M20 9l-4-4M20 9l-4 4', fold: 'M6 15l6-6 6 6', unfold: 'M6 9l6 6 6-6', x: 'M6 6l12 12M18 6 6 18',
    photo: 'M3 5h18v14H3zM8 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 16l-5-5-8 8', plus: 'M12 5v14M5 12h14', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', film: 'M3 5h18v14H3zM10 9.5l4.5 2.5-4.5 2.5z', copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
    time: 'M4 6h16M4 12h10M4 18h13', pal: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.4-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10M8 10h.01M12 7h.01M16 10h.01', lay: 'M4 4h16v16H4zM4 10h16M11 10v10', txt: 'M5 7V5h14v2M12 5v14M9 19h6',
    mus: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0', pos: 'M12 3v18M3 12h18', sl: 'M6 4v16M12 4v16M18 4v16M4 9h4M10 15h4M16 8h4', play: 'M7 5l12 7-12 7z', rew: 'M11 6l-8 6 8 6zM21 6l-8 6 8 6z', fwd: 'M3 6l8 6-8 6zM13 6l8 6-8 6z', pause: 'M8 5v14M16 5v14',
    clk: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2', mov: 'M4 12h16M14 6l6 6-6 6', cc: 'M3 6h18v12H3zM7 14h4M13 14h4', down: 'M6 9l6 6 6-6', up: 'M6 15l6-6 6 6', rot: 'M20 12a8 8 0 1 1-2.4-5.7M20 3v4.5h-4.5', size: 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7', del: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5'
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
    '#ae .btn{height:40px;padding:0 16px;border:1px solid #34363d;border-radius:9px;background:#17181b;font-weight:500;display:inline-flex;gap:8px;align-items:center;justify-content:center;white-space:nowrap;flex:none;width:auto}#ae .btn:hover{border-color:#e2a23c}#ae .btn:disabled{opacity:.4;cursor:default;border-color:#34363d}#ae .btn.main{background:#e2a23c;border-color:#e2a23c;color:#1a1204;font-weight:700}',
    '#ae .menu{position:absolute;left:16px;top:52px;z-index:20;background:#17181b;border:1px solid #34363d;border-radius:10px;padding:6px;display:grid;gap:2px;min-width:220px}#ae .menu[hidden]{display:none}#ae .menu button{display:flex;gap:9px;align-items:center;padding:10px 12px;border-radius:7px;text-align:left}#ae .menu button:hover{background:rgba(59,130,246,.32)}',
    '#ae .btn.save{background:rgba(59,130,246,.32);border:1px solid #3b82f6;color:#fff;font-weight:700}#ae .btn.save:hover{border-color:#3b82f6;background:rgba(59,130,246,.55)}',
    '#ae .hd{height:46px;flex:none;display:flex;align-items:center;gap:9px;padding:0 14px;font-size:17px;font-weight:600;border-bottom:1px solid #292b31}#ae .hd .ae-i{color:#e2a23c}#ae .hd small{margin-left:auto;font-size:15px;font-weight:400;color:#a9adb8}',
    '#ae .med{grid-area:m;border-right:1px solid #292b31;background:#0c0d0f;display:flex;flex-direction:column;min-height:0}#ae .mg{padding:12px;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(112px,100%),1fr));grid-auto-rows:92px;gap:8px;overflow:auto;flex:1;min-height:0;align-content:start}',
    '#ae .th{position:relative;border-radius:8px;border:2px solid transparent;overflow:hidden;background:#111;cursor:pointer}#ae .th:hover{border-color:#7b6233}#ae .th.on{border-color:#e2a23c}#ae .th .ae-m{pointer-events:none}',
    '#ae .th b{position:absolute;left:4px;top:4px;min-width:24px;height:24px;line-height:24px;text-align:center;border-radius:6px;background:rgba(0,0,0,.75);font-size:14px;font-weight:600}#ae .th.on b{background:#e2a23c;color:#1a1204}',
    '#ae .th .mk{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.8);color:#f6cf86;font-style:normal;font-size:12px;line-height:18px;text-align:center}#ae .ai-draft{margin:6px 0 0;color:#f6cf86;font-size:13px}',
    '#ae .th .del{position:absolute;right:4px;top:4px;width:24px;height:24px;border-radius:50%;background:rgba(0,0,0,.75);font-size:15px;line-height:24px}#ae .th .del:hover{background:#c0392b}',
    '#ae .med>.btn{margin:10px 12px 12px;padding:0}',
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
    window.RWAlbumCanvas.CSS,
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
    '#ae .cl{cursor:pointer}#ae .cl .xx{position:absolute;right:3px;top:3px;width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,.78);font-size:14px;line-height:22px;text-align:center;z-index:2}#ae .cl .xx:hover{background:#c0392b}#ae .cl.ch{padding:22px 4px 2px;white-space:normal}#ae .cl.ch span{overflow:hidden;max-width:100%;max-height:2.5em;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere}',
    '#ae .cl.nul{border-style:dashed;background:#101114;color:#7d828e;display:grid;place-items:center}#ae .hole{position:absolute;border:2px dashed #e2a23c;border-radius:.6cqw;display:flex;flex-direction:column;gap:.6cqw;align-items:center;justify-content:center;color:#f6cf86;background:rgba(20,18,12,.72);font-size:max(13px,2cqw);font-weight:500;text-align:center;pointer-events:none}#ae .hole.on{border-style:solid;border-width:4px}#ae .st:not(.big) .hole{border-width:1px;background:none}#ae .big.ed.into{outline-width:4px}#ae .ed{cursor:grab}#ae .ph .hand{height:34px;margin:-5px 0;padding:0 12px;font-size:15px;cursor:grab;touch-action:none}#ae .ph .hand .ae-i{width:18px;height:18px}#ae .ph .hand[hidden]{display:none}',
    '#ae .cl.drag{opacity:.4}#ae .drop{position:absolute;width:4px;margin-left:-2px;border-radius:2px;background:#e2a23c;z-index:7;pointer-events:none}#ae.dragging,#ae.dragging *{cursor:grabbing!important}#ae .th.out{opacity:.4}',
    '#ae .pg .btn{margin:auto 0 auto auto;height:40px;font-size:16px;color:#f3f4f6;border:1px solid #34363d;flex:none}#ae .pg .btn+.btn{margin-left:4px}#ae .pg .btn:hover{border-color:#e2a23c}',
    '#ae .mu{border-radius:7px;background:repeating-linear-gradient(90deg,#1d5560 0 3px,#17434c 3px 6px);padding-left:10px;line-height:32px;font-weight:500}',
    '#ae .head{position:absolute;top:0;bottom:0;width:16px;margin-left:-7px;z-index:6;cursor:ew-resize;touch-action:none}#ae .head::before{content:"";position:absolute;left:7px;top:0;bottom:0;width:2px;background:#ff5a4d}#ae .head::after{content:"";position:absolute;left:1px;top:0;width:14px;height:14px;border-radius:3px 3px 7px 7px;background:#ff5a4d}#ae .head:hover::before,#ae .head.act::before{left:6px;width:4px}',
    '#ae.fold{grid-template-areas:"t t t" "m p s" "b b b" "l l l"}#ae.fold .tl{padding-right:10px}#ae.fold .sz.ins-s{bottom:calc(var(--tl,212px) + 54px)}#ae.fold .sz.h{right:0}',
    '#ae .pg .hs{display:flex;align-items:center;gap:6px;margin-left:auto;padding:0 10px;border-right:1px solid #34363d}#ae .pg .hs+.btn{margin-left:10px}#ae .pg .hs .btn{margin:0;align-self:center;height:40px;padding:0 12px;font-size:15px;border:1px solid #34363d;border-radius:9px;color:#f3f4f6}#ae .pg .hs .btn:hover:not(:disabled){border-color:#e2a23c;color:#f6cf86}#ae .pg .hs .btn:disabled{opacity:.35;cursor:default}',
    '#ae .ins{position:relative}#ae .ins .foldbtn{position:absolute;right:10px;top:7px;height:32px;padding:0 10px;font-size:14px;z-index:2}#ae .ins .hd{padding-right:104px}@media(max-width:900px){#ae .pg .hs .btn{font-size:0;gap:0}#ae .ins .foldbtn{display:none}#ae .ins .hd{padding-right:14px}}',
    '#ae .pg{container-type:inline-size}@container (max-width:1200px){#ae .pg{padding:0 6px}#ae .pg>button[data-p]{padding:0 7px;font-size:15px;gap:5px}#ae .pg .btn{font-size:14px;padding:0 6px;gap:4px}#ae .pg .hs{padding:0 5px}#ae .pg .hs .btn{font-size:0;gap:0;padding:0 10px}#ae .pg .hs+.btn{margin-left:6px}}@container (min-width:500px) and (max-width:780px){#ae .pg>button[data-p]{font-size:0;gap:0;padding:0 11px}#ae .pg .btn{font-size:13px;padding:0 6px}#ae .pg .hs .btn{font-size:0;padding:0 8px}}',
    '#ae .ins{grid-area:s;border-left:1px solid #292b31;background:#0c0d0f;display:flex;flex-direction:column;min-height:0}#ae .pb{flex:1;min-height:0;overflow:auto;padding:10px 14px 6px;display:flex;flex-direction:column;gap:9px}#ae .pb>*{flex:none}',
    '#ae .cd{background:#141518;border:1px solid #292b31;border-radius:12px;padding:12px}#ae .ct{display:flex;align-items:center;gap:8px;font-size:17px;font-weight:600;margin-bottom:10px}#ae .ct .ae-i{color:#e2a23c}#ae .ct small{margin-left:auto;font-weight:400;font-size:15px;color:#a9adb8}#ae .btn.all{height:32px;padding:0 10px;font-size:15px}#ae .ct .all{margin:-5px 0 -5px auto}',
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
    '@media(max-width:480px){#ae .top h2{display:none}#ae .top{gap:6px}#ae .top>.btn:not([data-act="close"]){padding:0 10px}}',
    '@media(max-width:400px){#ae .top>.btn:not([data-act="close"]),#ae .top>.nc{padding:0 8px;font-size:14px}}',
    '#ae .med>.btn[data-act="put"][hidden]{display:none}@media(pointer:coarse){#ae .cl,#ae .th{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}#ae .cl .xx::after,#ae .th .del::after{content:"";position:absolute;inset:-7px}#ae .th .del::after{inset:-3px}}',
    '@media(max-width:900px){#ae{display:flex;flex-direction:column;overflow-y:auto;overflow-x:hidden}#ae>*{flex:none}#ae .top{height:58px;gap:8px;padding:0 10px}#ae .top h2{font-size:17px}#ae .top .rs,#ae .vw,#ae .ph .hand{display:none}#ae .top{order:-2}#ae .pn.e{order:-1}#ae .med{flex-direction:row;align-items:center;gap:8px;border:0;background:none;padding:8px 12px 0}#ae .med .hd{display:none}#ae .mg .th:not(.on) .del{display:none}#ae .mg{display:flex;overflow-x:auto;overflow-y:hidden;padding:0;flex:1;min-width:0}#ae .mg .th{flex:none;width:72px;height:72px;touch-action:manipulation}#ae .med>.btn{margin:0;flex:none;height:44px;padding:0 10px}#ae .top .btn{padding:0 11px}#ae .pv{display:contents}#ae .pn{padding:10px 12px 0;flex:none}#ae .pn.e{position:sticky;top:0;z-index:5;background:#000;padding-bottom:10px}#ae .pn.e .ctl{height:44px;justify-content:center}#ae .pn.e .ctl .btn{height:44px}#ae .fit{height:52vw;container-type:size;flex:none}#ae.tall .fit{height:60vh}#ae.tall .pn.e .fit{height:36vh}',
    '@media(max-width:900px){body:has(#ae) .rwu-toast{top:66px;bottom:auto}}',   // 휴대폰: 알림이 타임라인을 덮지 않게 위로
    '#ae .tl{order:3;padding-top:8px;margin-top:6px;height:212px}#ae .tlg{grid-template-columns:92px minmax(640px,auto)}#ae .pg{order:4;height:56px;margin-top:4px;padding:0 4px}#ae .pg button{padding:0 13px}#ae .ins{order:5;border:0}#ae .pb{overflow:visible;padding:12px}#ae .two{grid-template-columns:128px 1fr}#ae .two .cd{padding:10px 8px}}',
    "@media(min-width:901px){#ae .tl .tlg{grid-template-columns:124px 1fr;grid-template-rows:minmax(74px,3fr) minmax(34px,1fr) minmax(34px,1fr) minmax(36px,1.2fr);row-gap:0}#ae .tl{padding-bottom:0}#ae .tl .tlg>.n::before{min-width:28px;text-align:center;font-size:11px;font-weight:700;line-height:19px;border-radius:3px;background:#3a3c44;color:#fff;content:\"V1\"}#ae .tl .tlg>.n:nth-child(3)::before{content:\"ST1\"}#ae .tl .tlg>.n:nth-child(5)::before{content:\"ST2\"}#ae .tl .tlg>.n:nth-child(7)::before{content:\"A1\"}}",
    "#ae .tl .tlg>.n{--c:#3f6596;gap:7px;padding-left:10px;background:#24252b;border-left:4px solid var(--c);border-bottom:1px solid #0d0e10}#ae .tl .tlg>.n:nth-child(3){--c:#7a5bb0}#ae .tl .tlg>.n:nth-child(5){--c:#9a7231}#ae .tl .tlg>.n:nth-child(7){--c:#2a6e4b}",
    "#ae .tl .tlg>.tr{background:#1b1c21;border-bottom:1px solid #0d0e10;padding:3px 0;box-sizing:border-box}#ae .tl .tlg>.n:nth-child(7),#ae .tl .tlg>.tr:nth-child(8){border-top:3px solid #000}",
    "#ae .tl .cl{border-width:1px;border-color:#4a6f9e;border-radius:3px}#ae .tl .cl.s{display:block;align-content:center}#ae .tl .cl.s:not(.e){background:#7a5bb0;border-color:#9a7fd0;color:#fff}#ae .tl .cl.s.c:not(.e){background:#8a672e;border-color:#b08a45}#ae .tl .cl.s.e{background:#1b1c21;border-color:#34363d}",
    "#ae .tl .cl.s:hover:hover:hover,#ae .tl .cl:hover{border-color:#e2a23c}#ae .tl .cl.on,#ae .tl .cl.s.on.on.on{border-width:2px;border-color:#e2a23c}",
    "#ae .tl .mu{height:100%;display:flex;align-items:center;box-sizing:border-box;border-radius:3px;border:1px solid #2f7a55;color:#fff;background:#1d4d36 url(\"data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='60' height='20' fill='%237be0a8' fill-opacity='.28'><rect x='0' y='8' width='2' height='4'/><rect x='6' y='5' width='2' height='10'/><rect x='12' y='7' width='2' height='6'/><rect x='18' y='3' width='2' height='14'/><rect x='24' y='9' width='2' height='2'/><rect x='30' y='4' width='2' height='12'/><rect x='36' y='7' width='2' height='6'/><rect x='42' y='2' width='2' height='16'/><rect x='48' y='8' width='2' height='4'/><rect x='54' y='6' width='2' height='8'/></svg>\");background-size:60px 100%}",
    "#ae .ins .cd{background:#121724;border-color:#2b344f}#ae .ins .ct{margin:-12px -12px 10px;padding:9px 12px;background:#1a2135;border-bottom:1px solid #2b344f;border-radius:11px 11px 0 0;font-weight:700}",
  ].join('') + A.넘김CSS;
  var FONTS = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&family=Black+Han+Sans&family=Do+Hyeon&family=Jua&family=Gowun+Batang:wght@400;700&family=Nanum+Brush+Script&family=Nanum+Pen+Script&family=Nanum+Myeongjo:wght@400;700&display=swap';

  var api = null, root = null, D = null, U = null, C = null, 지난 = null, 지난넘침 = '';
  var q = function (s) { return root.querySelector(s); };

  function assets() {
    if (!document.getElementById('ae-style')) { var st = document.createElement('style'); st.id = 'ae-style'; st.textContent = CSS; document.head.appendChild(st); }
    if (!document.getElementById('ae-fonts')) { var l = document.createElement('link'); l.id = 'ae-fonts'; l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l); }
  }

  // ── 자료 · 시간표 ──
  var items = function () { return api.items(); };
  var 시간표 = function () { return M.시간표(D, items(), api.sec, true); };   // 빈 장면은 길이 0 인 줄(빈: 1). { rows:[{kind, id, from, len, …}], total }
  var 장면줄 = function (T) { return T.rows.filter(function (r) { return r.kind === 'item'; }); };
  var lookOf = function (sc) { return sc.카드 ? M.카드모양(D, sc.카드) : M.값(D, sc); };
  // 지금 장면(시간표의 줄). 다른 장면에 합쳐졌으면 그 장면
  function cur() {
    if (U.page === 'card') {   // 시작·끝 화면도 장면처럼 고친다
      var k = 카드키(), sc = M.카드장면(D, k), list = items(), it = list.filter(function (x) { return sc.p[0] && x.id === sc.p[0].i; })[0] || list[k === 'end' ? list.length - 1 : 0];
      return { kind: 'item', id: k, sc: sc, its: [it], it: it, i: list.indexOf(it), len: 카드초, card: true };
    }
    var 줄 = 장면줄(시간표()), n = 줄.findIndex(function (r) { return r.id === U.cur; });
    if (n < 0) n = 줄.findIndex(function (r) { return r.sc.p.some(function (x) { return x.원 && x.원.id === U.cur; }); });
    if (n < 0) n = Math.min(U.at, 줄.length - 1);
    U.at = n; U.cur = 줄[n].id;
    return 줄[n];
  }
  var 장면번호 = function (id) { return 장면줄(시간표()).findIndex(function (r) { return r.id === id; }) + 1; };   // 타임라인의 장면 번호
  var seekTo = function (id) { var r = 시간표().rows.filter(function (x) { return x.id === id; })[0]; if (r) U.time = r.from + Math.min(0.6, r.len / 2); };
  var mmss = function (s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // 장면 하나(편집·결과·견본용)
  function itemScene(r, over) { return scene(Object.assign(M.그릴것(D, 시간표(), r, { color: D.color, tall: api.tall }), over || {})); }
  // 장면 모양 견본: 눌렀을 때의 모습 그대로(모자란 칸은 점선)
  function 모양견본(r, over) {
    var al = Object.assign({}, D, { tl: [copy(r.sc)], prev: null });
    M.배치바꾸기(al, r.id, over.v.l);
    var T = M.시간표(al, items(), api.sec, true), 줄 = T.rows.filter(function (x) { return x.id === r.id; })[0];
    return scene(Object.assign(M.그릴것(al, T, 줄, { color: D.color, tall: api.tall }), over)) + 빈칸들(al, 줄.sc, over.v);
  }
  // 빈 칸 점선. 장면 그림(scene) 위에 덮는 층이라 결과·영상에는 나오지 않는다. 말 = 편집화면에서만 적는 안내
  function 빈칸들(al, sc, v, 말) {
    return M.빈칸(al, items(), sc).map(function (s) {
      var b = A.배치칸(v.l, api.tall, v.sw)[s], 끝 = b[2] === 100 ? 'inset:4%' : 'left:' + b[0] + '%;top:' + b[1] + '%;width:' + b[2] + '%;height:' + b[3] + '%';
      return '<div class="hole" data-hole="' + s + '" style="' + 끝 + '">' + (말 ? ic('photo') + 말 : '') + '</div>';
    }).join('');
  }
  var 카드키 = function () { return U.card ? 'end' : 'start'; };
  function cardScene(end) {
    return scene(Object.assign(M.카드그릴것(D, items(), end ? 'end' : 'start', { color: D.color, tall: api.tall }), { 잡기: true }));
  }
  function chapterScene(r) { return scene({ it: r.it, v: look(D.all.st), tt: r.ch.tx, ct: '', style: D.all.st, color: D.color, tall: api.tall, card: 'chapter', no: r.no }); }
  var rowScene = function (r) { return r.kind === 'item' ? itemScene(r) : r.kind === 'chapter' ? chapterScene(r) : cardScene(r.kind === 'end'); };
  // 완성 구성 (누르기 전 모습은 D.prev 에 두어 되돌릴 수 있게)
  function compose(key) {
    묻고(M.꾸민수(D, items()), function (전부) {
      var 전 = 기억();
      M.구성넣기(D, items(), { tall: api.tall, sec: api.sec }, key, 전부);
      U.cur = null; U.at = 0; U.time = 0; draw();
      알림('표지·장·마무리까지 구성했어요. 글은 눌러서 고치세요', 전);
    });
  }
  function uncompose() {
    var 자료 = cur().it;
    M.구성전으로(D, items());
    if (자료) U.cur = M.장면찾기(D, 자료.id).id;
    seekTo(cur().id);
  }

  // 그림이 그대로면 다시 만들지 않는다(영상 요소가 처음으로 되돌아가지 않게)
  // 끄는 동안: 구조가 같으면 style 만 바꾼다(그림·영상 요소를 다시 만들지 않는다)
  function 모양만(el, html) {
    if (el.__h === html) return;
    var t = document.createElement('template'); t.innerHTML = html;
    var 옛 = el.querySelectorAll('*'), 새 = t.content.querySelectorAll('*'), 꼴 = function (list) { return Array.prototype.map.call(list, function (n) { return n.tagName + (n.getAttribute('src') || '') + n.childNodes.length; }).join(); };
    if (el.textContent !== t.content.textContent || 꼴(옛) !== 꼴(새)) return setStage(el, html);
    새.forEach(function (n, k) { var s = n.getAttribute('style'); if (s !== 옛[k].getAttribute('style')) 옛[k].setAttribute('style', s); });
    el.__h = html;
  }
  function setStage(el, html) { if (el.__h !== html) { el.__h = html; el.innerHTML = html; } }

  // 움직임(사진 겹만)과 파노라마 흐름
  function 움직이기(el, mv, p) {
    var move = mv === 1 ? 'scale(' + (0.91 + 0.09 * p) + ')' : mv === 2 ? 'scale(' + (1 - 0.09 * p) + ')' : mv === 3 ? 'scale(.92) translateX(' + (3 - 6 * p) + '%)' : '';
    var 꽉움직임 = mv === 1 ? 'scale(' + (1 + 0.1 * p) + ')' : mv === 2 ? 'scale(' + (1.1 - 0.1 * p) + ')' : mv === 3 ? 'scale(1.08) translateX(' + (3 - 6 * p) + '%)' : '';   // 화면 가득(쇼츠 「여행」)
    el.querySelectorAll('.ae-m').forEach(function (m) { if (!/blur|scale\(1\.1[25]\)/.test(m.getAttribute('style'))) m.style.transform = /--fill:1/.test(m.getAttribute('style')) ? 꽉움직임 : move; });
  }
  function 흘리기(strip, f) { strip.style.transform = (strip.getAttribute('data-v') ? 'translateY(' : 'translateX(') + (-(f - 0.5) * +strip.getAttribute(f < 0.5 ? 'data-a' : 'data-b')) + '%)'; }
  // 넘김 바탕에 깔리는 앞 장면 = 그 장면이 끝난 모습 그대로
  function 마지막모습(el, r) {
    if (r.kind !== 'item') return;
    움직이기(el, lookOf(r.sc).mv, 1);
    var strip = el.querySelector('.ae-strip');
    if (strip) 흘리기(strip, 1);
    if (r.영상) el.querySelectorAll('video').forEach(function (vd) {
      var 끝 = function () { vd.currentTime = Math.max(0.1, (r.영상.dur || 0) - 0.05); };
      if (vd.__end) return; vd.__end = 1;
      if (vd.readyState) 끝(); else vd.addEventListener('loadedmetadata', 끝, { once: true });
    });
  }

  // 시간표의 줄에 해당하는 타임라인 칸(순번이 아니라 이름으로 찾는다)
  var 칸찾기 = function (tk, r) { return tk.querySelector('[data-r-id="' + r.id + '"]'); };
  // ── 결과 화면(재생 위치) ──
  function result() {
    var P = M.시간표(D, items(), api.sec), R = q('#ae-R');   // 빈 장면은 결과에 나오지 않는다
    U.time = Math.max(0, Math.min(P.total, U.time));
    var r = P.rows.filter(function (x) { return U.time >= x.from && U.time < x.from + x.len; })[0] || P.rows[P.rows.length - 1];
    if (!r) return;
    var into = U.time - r.from, p = r.len ? Math.min(1, into / r.len) : 0, html;
    if (r.kind === 'item') html = itemScene(r, { live: true });
    else html = rowScene(r);
    var v = r.kind === 'item' ? lookOf(r.sc) : { mv: 0, tr: 1 };
    var 넘 = v.tr === 'pano' ? 0 : v.tr, k = U.play && 넘 ? Math.min(1, into / 0.6) : 1;   // 파노라마는 넘김 없이 띠가 흐른다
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
      if (r.영상) { var 끝 = 1 + (r.영상.dur || 0); f = into < 1 ? into / 2 : into < 끝 ? 0.5 : 0.5 + Math.min(1, into - 끝) / 2; }
      if (!U.play) f = 0.5;
      흘리기(strip, f);
    }
    Object.assign(fx.style, 넘김(넘, k));
    fx.querySelectorAll('video.ae-live').forEach(function (vd) {
      var 초 = (r.영상 || {}).dur || 0, at = Math.max(0, Math.min(초, into - 1));
      if (U.play && into >= 1 && into < 1 + 초) { if (vd.paused) { vd.currentTime = at; vd.play().catch(function () { }); } }
      else { if (!vd.paused) vd.pause(); if (!U.play && vd.readyState && Math.abs(vd.currentTime - Math.max(0.1, at)) > 0.3) vd.currentTime = Math.max(0.1, at); }
    });
    소리맞춤();
    q('#ae-seek').max = String(P.total || 1); q('#ae-seek').value = String(U.time);
    q('#ae-tm').textContent = mmss(U.time) + ' / ' + mmss(P.total);
    var head = q('.head'), tk = q('#ae-tk');
    var 칸n = tk && 칸찾기(tk, r);
    if (head && 칸n) head.style.left = (칸n.offsetLeft + 칸n.offsetWidth * p) + 'px';
    var pl = q('#ae-pl'); if (pl.__on !== U.play) { pl.__on = U.play; pl.innerHTML = ic(U.play ? 'pause' : 'play'); pl.setAttribute('aria-label', U.play ? '멈춤' : '재생'); pl.setAttribute('data-tip', U.play ? '멈춤' : '재생'); }
  }
  function 소리맞춤() {
    if (!소리) return;
    if (!U.play || U.stop) { if (!소리.paused) 소리.pause(); return; }   // 전환 맛보기에는 내지 않는다
    if (소리.seeking || (!소리.paused && 소리.readyState < 3)) return;   // 불러오는 중에는 위치를 다시 잡지 않는다
    var 길 = 소리.duration, at = 길 > 0 && isFinite(길) ? U.time % 길 : U.time;
    if (소리.paused || Math.abs(소리.currentTime - at) > 0.3) { try { 소리.currentTime = at; } catch (e) { } }
    if (소리.paused) 소리.play().catch(function () { });
  }
  function tick(now) {
    if (!root || !U.play) return;
    if (U.last) U.time += Math.min(0.1, (now - U.last) / 1000);
    U.last = now;
    if (U.time >= 시간표().total) { U.time = 시간표().total; U.play = false; }
    if (U.stop && U.time >= U.stop) { U.time = U.stop; U.play = false; U.stop = 0; }
    result();
    if (U.play) requestAnimationFrame(tick);
  }
  function play(on) {
    if (on && U.time >= 시간표().total - 0.05) U.time = 0;
    U.play = on; U.last = 0; U.stop = 0; result();
    if (on) requestAnimationFrame(tick);
  }

  // 재생 위치 옮기기: 재생 중이면 그대로 이어서 재생
  var 감기 = 0, 반복 = 0, 소리 = null, 곡이름 = '';
  function skip(s) { U.stop = 0; U.time = Math.max(0, Math.min(시간표().total, U.time + s)); result(); }
  function skipEnd() { clearTimeout(감기); clearInterval(반복); }
  function seekAt(x) {   // 타임라인의 화면 x → 시간
    var P = 시간표(), tk = q('#ae-tk');
    var cells = P.rows.map(function (r) { return { r: r, el: 칸찾기(tk, r) }; });
    var c = cells.filter(function (k) { return x < k.el.getBoundingClientRect().right; })[0] || cells[cells.length - 1];
    var b = c.el.getBoundingClientRect();
    U.time = c.r.from + c.r.len * Math.max(0, Math.min(0.999, (x - b.left) / b.width));
    var tl = q('.tl'), v = tl.getBoundingClientRect();   // 가장자리로 끌면 따라 넘어간다
    if (x > v.right - 30) tl.scrollLeft += 16; else if (x < v.left + 134) tl.scrollLeft -= 16;
    result();
  }

  var 모두단추 = function (카드, 꾸밈) { return '<button type="button" class="btn all" data-all="' + 카드 + '"' + (꾸밈 || '') + '>모두 적용</button>'; };
  // 모두 = 이 카드의 값을 모든 장면에 넣는 「모두 적용」 단추(album-model.js 카드값의 이름)
  var card = function (i, t, body, small, 모두) { return '<section class="cd"><div class="ct">' + ic(i) + t + (small ? '<small>' + small + '</small>' : '') + (모두 ? 모두단추(모두) : '') + '</div>' + body + '</section>'; };
  var on = function (c) { return c ? ' on' : ''; };

  // 긴 목록은 4개만 보인다(고른 것이 뒤에 있으면 네 번째 자리에). 더 보기를 누르면 그 자리에서 펼쳐지고, 창을 닫을 때까지 기억한다.
  // 칸 = [값, html] 목록, 고른 = 고른 값, 끝 = 펼쳤을 때만 맨 끝에 붙는 칸
  function 접기(이름, 칸, 고른, 끝) {
    var 폄 = U.more[이름], 보임 = 칸.slice(0, 4), 뒤 = 칸.slice(4).filter(function (k) { return k[0] === 고른; })[0];
    if (뒤) 보임[3] = 뒤;
    return '<div class="g2">' + (폄 ? 칸 : 보임).map(function (k) { return k[1]; }).join('') + (폄 && 끝 || '') + '</div>'
      + (칸.length > 4 ? '<button type="button" class="btn" data-more="' + 이름 + '" aria-expanded="' + !!폄 + '" style="width:100%;margin-top:8px">' + (폄 ? '접기' : '더 보기') + ic(폄 ? 'up' : 'down') + '</button>' : '');
  }

  // 고른 글(소제목·설명·추가한 글)의 글꼴·위치·색·크기. 표 = 시작·끝 화면(자리 9칸·「모두 적용」 없음)
  function 글설정(sc, v, w) {
    var 표 = !!sc.카드, 덧 = M.글찾기(sc, w), o = 덧 || v[w], 띠 = !표 && !덧 && !!(스타일[v.st] || {}).band, 회전 = C.글자회전(w);
    if (!띠 && U.ck === 'band') U.ck = 'color';
    var 색 = U.ck === 'band' ? D.all.band[w] || '' : o[U.ck];
    loadColor(색);
      return card('txt', '글꼴', '<div class="g4">' + Object.keys(글꼴).map(function (k) { return '<div class="op f' + on(o.font === k) + '" role="button" tabindex="0" data-f="' + k + '" style="font-family:' + esc(글꼴[k]) + ';font-size:' + (/글씨/.test(k) ? 25 : k.length > 3 ? 16 : 19) + 'px;line-height:38px">' + k + '</div>'; }).join('') + '</div>', '', 표 ? '' : 'font')
        + '<div' + (표 || v.l === 'side' || 덧 ? '' : ' class="two"') + '>' + (표 || v.l === 'side' || 덧 ? '' : card('pos', '위치', '<div class="p9">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<button type="button" class="' + on(자리값(v, w) === n && !(sc.pos && sc.pos[w])).trim() + '" data-o="' + n + '" data-tip="' + 자리(n) + '" aria-label="' + 자리(n) + '"><i></i></button>'; }).join('') + '</div>' + 모두단추('pos', ' style="width:100%;margin-top:8px"')))
        + card('pal', '색', '<div class="wh"><div><div class="cw" id="ae-cw" role="slider" tabindex="0" aria-label="색상환"></div><input class="br" type="range" min="10" max="100" value="' + U.bri + '" id="ae-bri" aria-label="밝기"></div><div class="ck">'
          + [['color', '글자'], ['bg', '배경'], ['ol', '테두리']].map(function (a) { return '<button type="button" class="' + on(U.ck === a[0]).trim() + '" data-c="' + a[0] + '"><i style="background:' + (o[a[0]] || 'linear-gradient(135deg,transparent 46%,#ff5a4d 46% 54%,transparent 54%)') + '"></i>' + a[1] + '</button>'; }).join('')
          + (띠 ? '<button type="button" class="' + on(U.ck === 'band').trim() + '" data-c="band"><i style="background:' + (D.all.band[w] || (w === 't' ? '#1b3f8f' : '#060a16')) + '"></i>띠</button>' : '')
          + (U.ck !== 'color' && 색 ? '<button type="button" data-none="1">' + (U.ck === 'band' ? '처음 색' : '없음') + '</button>' : '') + '</div></div>', U.ck === 'band' ? '영상 전체' : '', U.ck === 'band' || 표 ? '' : 'color') + '</div>'
        + card('sl', '크기와 간격', '<div class="fd">' + [['size', '크기'], ['ls', '글자 간격']].concat(표 || 회전 || 덧 ? [] : [['dy', '위아래'], ['dx', '좌우']]).map(function (a) { return '<div><output>' + (o[a[0]] > 0 ? '+' : '') + o[a[0]] + '</output><input class="v" type="range" min="-50" max="50" value="' + o[a[0]] + '" id="ae-f' + a[0] + '" data-v="' + a[0] + '"><label for="ae-f' + a[0] + '">' + a[1] + '</label></div>'; }).join('') + 회전 + '</div><div class="sg" style="margin-top:10px">' + [['밑줄 끄기', 0], ['밑줄 켜기', 1]].map(function (a) { return '<button type="button" class="' + on((o.u || 0) === a[1]).trim() + '" data-u="' + a[1] + '">' + ic('txt') + a[0] + '</button>'; }).join('') + '</div>', '', 표 ? '' : 'size');
  }
  // ── 오른쪽 속성 칸 ──
  var 자리 = function (n) { return ['위', '가운데', '아래'][Math.floor(n / 3)] + ' ' + ['왼쪽', '가운데', '오른쪽'][n % 3]; };
  function 카드보기(end, st) {   // 시작·끝 화면을 이 스타일로 그려 본 작은 그림
    var 칸 = M.카드장면(D, end ? 'end' : 'start'), 원래 = 칸.own, 잠깐 = Object.assign({}, 원래);   // 원래 것은 그대로(키 순서가 바뀌면 기록이 고친 것으로 본다)
    if (st) 잠깐.st = st; else delete 잠깐.st;
    칸.own = 잠깐;
    var x = cardScene(!!end);
    칸.own = 원래;
    return x;
  }
  function inspector() {
    var r = cur(), i = r.i, it = r.it || items()[0], sc = r.sc, v = lookOf(sc), page = U.page, h = '';
    var H = { time: ['clk', '장면 시간'], style: ['pal', '스타일'], lay: ['lay', '장면'], txt: ['txt', '글자'], card: ['film', '시작·끝 화면'], chap: ['film', '장 제목'] }[page];
    if (page === 'style') {
      h = card('wand', '완성 구성', 접기('compose', Object.keys(구성).map(function (k) {
          return [k, '<div class="op' + on(D.all.st === k) + '" role="button" tabindex="0" data-compose="' + k + '"><div class="st">' + scene({ it: items()[0], v: look(k), tt: 구성[k].글.title, sub: D.sub, style: k, color: D.color, tall: api.tall, card: 'cover' }) + '</div>' + 스타일[k].이름 + '</div>'];
        }), D.all.st)
        + (D.prev ? '<button type="button" class="btn" data-uncompose="1" style="width:100%;margin-top:8px">' + ic('undo') + '구성 전으로</button>' : ''), '표지부터 마무리까지');
      h += card('pal', '스타일', 접기('st', Object.keys(스타일).filter(function (k) { return !스타일[k].구성만 || k === v.st; }).map(function (k) {
        return [k, '<div class="op' + on(v.st === k) + '" role="button" tabindex="0" data-st="' + k + '"><div class="st">' + scene({ it: it, prev: items()[i - 1], next: items()[i + 1], v: look(k), tt: sc.tt || '소제목', ct: sc.ct || '설명', style: k, color: D.color, tall: api.tall, film: D.all.film }) + '</div>' + 스타일[k].이름 + '</div>'];
      }), v.st), '', 'st');
      h += card('film', '시작과 끝', '<div class="g2">' + [0, 1].map(function (e) {
        var t = e ? D.ending : D.title;
        return '<div class="op" role="button" tabindex="0" data-card="' + e + '"><div class="st">' + (M.카드있나(D, e ? 'end' : 'start') ? cardScene(!!e) : '<div style="position:absolute;inset:0;display:grid;place-items:center;color:#7d828e;font-size:8cqw">없음</div>') + '</div>' + (e ? '끝 화면' : '시작 화면') + '</div>';
      }).join('') + '</div>');
    } else if (page === 'lay') {
      var 파 = v.tr === 'pano', 앞 = items()[i - 1] || items()[i + 1] || it, 겹 = function (x, cls) { return '<div class="' + cls + '" style="position:absolute;inset:0;background:#222">' + pic(x, 채움, 'cover', 색필터[D.color]) + '</div>'; };
      h = C.사진카드() + card('mov', '전환', 접기('tr', [['pano', '<div class="op' + on(파) + '" role="button" tabindex="0" data-pano="1"><div class="st">' + itemScene(r, { v: Object.assign({}, v, { tr: 'pano' }), tt: '', ct: '' }) + '</div>파노라마</div>']]
        .concat(전환.map(function (k, n) { return [n, '<div class="op' + on(!파 && v.tr === n) + '" role="button" tabindex="0" data-r="' + n + '"><div class="st">' + 겹(앞, '') + 겹(it, n ? 'tr' + n : '') + '</div>' + k + '</div>']; })), v.tr,
        '<div class="op f" role="button" tabindex="0" data-mix="1" style="line-height:38px">섞기</div>'), '', 'tr');
      if (파) h += card('film', '필름', '<div class="sg">' + [['끄기', 0, 'x'], ['켜기', 1, 'film']].map(function (a) { return '<button type="button" class="' + on(!!D.all.film === !!a[1]).trim() + '" data-film="' + a[1] + '">' + ic(a[2]) + a[0] + '</button>'; }).join('') + '</div>', '영상 전체');
      h += card('lay', '장면 배치', 접기('l', Object.keys(모양).map(function (k) {
        return [k, '<div class="op' + on(v.l === k) + '" role="button" tabindex="0" data-l="' + k + '"><div class="st">' + 모양견본(r, { v: Object.assign({}, v, { l: k, tr: 0 }), tt: sc.tt || '소제목' }) + '</div>' + 모양[k] + '</div>'];
      }), v.l), '', 'l');
      if (v.l === 'side') {
        var 고름 = function (라벨, 아이콘, k, val, list) { return '<div class="sg" aria-label="' + 라벨 + '">' + list.map(function (a) { return '<button type="button" class="' + on(val === a[1]).trim() + '" data-' + k + '="' + a[1] + '">' + ic(아이콘) + a[0] + '</button>'; }).join('') + '</div>'; };
        h += card('photo', '사진+글', 고름('사진 자리', 'photo', 'sw', v.sw, api.tall ? [['사진 위', 0], ['사진 아래', 1]] : [['사진 왼쪽', 0], ['사진 오른쪽', 1]])
          + 고름('밑줄', 'txt', 'ul', v.ul, [['밑줄 끄기', 0], ['밑줄 켜기', 1]])
          + (v.ul ? '<div class="fd">' + [['uw', '두께'], ['ulen', '길이']].map(function (a) { return '<div><output>' + (v[a[0]] > 0 ? '+' : '') + v[a[0]] + '</output><input class="v" type="range" min="-50" max="50" value="' + v[a[0]] + '" id="ae-f' + a[0] + '" data-ul="' + a[0] + '"><label for="ae-f' + a[0] + '">' + ic('sl') + a[1] + '</label></div>'; }).join('') + '</div>' : ''), '', 'side');
      }
      if (v.l === 'frame' || 장수[v.l]) h += card('photo', '테두리', '<div class="g2">' + 테두리.map(function (k, n) {
        return '<div class="op f' + on(v.fr === n) + '" role="button" tabindex="0" data-fr="' + n + '" style="line-height:38px">' + k + '</div>';
      }).join('') + '</div>', '', 'fr');
    } else if (page === 'txt') {
      if (U.who !== 't' && U.who !== 'c' && !M.글찾기(sc, U.who)) U.who = 'c';
      var w = U.who, 덧 = M.글찾기(sc, w);
      h = '<div class="sg"><button type="button" class="' + on(w === 't') + '" data-w="t">' + ic('txt') + '소제목</button><button type="button" class="' + on(w === 'c') + '" data-w="c">' + ic('cc') + '설명</button>' + (sc.add || []).map(function (a, n) { return '<button type="button" class="' + on(w === a.id) + '" data-w="' + a.id + '">' + ic('plus') + '글 ' + (n + 1) + '</button>'; }).join('') + '</div>'
        + '<input class="in" id="ae-tv" type="text" maxlength="' + (w === 't' ? 20 : 40) + '" aria-label="' + (덧 ? '글' : w === 't' ? '소제목' : '설명') + '" placeholder="' + (덧 ? '비우면 이 글은 빠져요' : w === 't' ? '새 묶음이 시작될 때만 적어 주세요' : '비워 두면 사진만 나와요') + '" value="' + esc(덧 ? 덧.tx : w === 't' ? sc.tt : sc.ct) + '">' + (!덧 && window.RWAlbumAI && window.RWAlbumAI.초안인가(sc, w === 't' ? 'tt' : 'ct') ? '<p class="ai-draft">AI 초안 · 확인해 주세요</p>' : '') + 글설정(sc, v, U.who);
    } else if (page === 'time') {
      h = card('clk', '보이는 시간', r.영상 ? '<p class="note">영상은 영상 길이 그대로(앞뒤 1초) 보여요.</p>' : '<div class="sec"><button type="button" data-d="-1" data-tip="1초 줄이기" aria-label="1초 줄이기">−</button><output>' + (v.sec || api.sec) + '초</output><button type="button" data-d="1" data-tip="1초 늘리기" aria-label="1초 늘리기">+</button></div>', '', r.영상 ? '' : 'sec')
        + card('mov', '움직임', '<div class="g2">' + 움직임.map(function (k, n) { return '<div class="op f' + on(v.mv === n) + '" role="button" tabindex="0" data-m="' + n + '" style="line-height:38px">' + k + '</div>'; }).join('') + '</div>', '', 'mv');
    } else if (page === 'chap') {
      h = card('txt', '장 제목', '<input class="in" id="ae-ch" type="text" maxlength="20" aria-label="장 제목" placeholder="' + 새장 + '" value="' + esc(장().tx) + '">', '3초');
    } else {
      var end = U.card, 내 = sc.own;
      if (U.who !== 't' && !M.글찾기(sc, U.who)) U.who = 't';
      var 덧 = M.글찾기(sc, U.who), 보기 = function (st) { return 카드보기(end, st); };
      var 스타일칸 = [['', '기본']].concat(Object.keys(스타일).filter(function (k) { return !스타일[k].구성만 && k !== D.all.st; }).map(function (k) { return [k, k]; })).map(function (a) {
        return [a[0], '<div class="op' + on((내.st || '') === a[0]) + '" role="button" tabindex="0" data-cst="' + a[0] + '"><div class="st">' + 보기(a[0]) + '</div>' + a[1] + '</div>'];
      });
      h = card('film', end ? '끝 인사말' : '시작 제목', '<input class="in" id="ae-cardtx" type="text" maxlength="' + (end ? 40 : 30) + '" aria-label="' + (end ? '끝 인사말' : '시작 제목') + '" placeholder="적으면 ' + (end ? '끝' : '시작') + ' 화면이 생겨요" value="' + esc(end ? D.ending : D.title) + '">'
        + (구성[D.all.st] ? '<input class="in" id="ae-sub" type="text" maxlength="40" aria-label="이름과 날짜" placeholder="이름 · 날짜 (시작·끝 화면에 함께 나와요)" value="' + esc(D.sub) + '" style="margin-top:8px">' : ''), '3초')
        + card('pal', '스타일', 접기('cst', 스타일칸, 내.st || ''))
        + (end && 구성[D.all.st] ? '' : card('photo', '바탕 사진', '<div class="g4">' + items().filter(function (x) { return !x.video; }).map(function (x) { return '<div class="op' + on(r.it && r.it.id === x.id) + '" role="button" tabindex="0" data-bgp="' + x.id + '" aria-label="' + (items().indexOf(x) + 1) + '번 사진"><div class="st">' + pic(x, 채움, 'cover', 색필터[D.color]) + '</div></div>'; }).join('') + '</div>'))
        + ((sc.add || []).length ? '<div class="sg"><button type="button" class="' + on(U.who === 't') + '" data-w="t">' + ic('txt') + (end ? '인사말' : '제목') + '</button>' + sc.add.map(function (a, n) { return '<button type="button" class="' + on(U.who === a.id) + '" data-w="' + a.id + '">' + ic('plus') + '글 ' + (n + 1) + '</button>'; }).join('') + '</div>' : '')
        + (덧 ? '<input class="in" id="ae-tv" type="text" maxlength="40" aria-label="글" placeholder="비우면 이 글은 빠져요" value="' + esc(덧.tx) + '">' : '')
        + 글설정(sc, v, U.who);
    }
    q('#ae-ih').innerHTML = ic(H[0]) + H[1] + '<small>' + (page === 'card' || page === 'chap' ? '' : '장면 ' + 장면번호(r.id) + ' / ' + 장면줄(시간표()).length) + '</small>';
    var pb = q('#ae-pb'), 위 = pb.scrollTop, 같은 = pb.__page === page;
    pb.innerHTML = h; pb.scrollTop = 같은 ? 위 : 0; pb.__page = page;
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

  var 좁음 = function () { return window.matchMedia('(max-width:900px)').matches; };   // 휴대폰 배치
  function media() {
    var list = items(), i = cur().i, 폰 = 좁음(), 고른사진 = 폰 && list.some(function (it) { return it.id === U.md; });
    q('#ae-cnt').textContent = list.length + '개';
    var mg = q('#ae-mg');
    q('[data-act="put"]').hidden = !고른사진;
    var 왼 = mg.scrollLeft;
    var 표시 = (api && api.marks && api.marks()) || {};
    setStage(mg, list.map(function (it, n) {
      return '<div class="th' + on(폰 ? it.id === U.md : n === i) + (M.장면찾기(D, it.id) ? '' : ' out') + '" role="button" tabindex="0" data-md="' + it.id + '" aria-label="' + (n + 1) + '번">' + pic(it, 채움, 'cover', 색필터[D.color]) + '<b>' + (n + 1) + '</b>' + (표시[it.id] ? '<em class="mk">' + 표시[it.id] + '</em>' : '')
        + (list.length > 1 ? '<button type="button" class="del" data-del="' + it.id + '" data-tip="빼기" aria-label="' + (n + 1) + '번 빼기">×</button>' : '') + '</div>';
    }).join(''));
    mg.scrollLeft = 왼;   // 휴대폰의 사진 한 줄: 다시 그려도 넘긴 자리 그대로
  }
  var 지움 = function (id, 이름) { return '<button type="button" class="xx" data-x="' + id + '" data-tip="지우기" aria-label="' + 이름 + ' 지우기">×</button>'; };
  var 장면칸 = function () { return U.page !== 'chap'; };
  function timeline() {
    var 초점 = document.activeElement, 초점id = 초점 && root.contains(초점) && 초점.classList.contains('cl') ? 초점.getAttribute('data-r-id') : null;
    var i = cur().id, 칸들 = 시간표().rows.filter(function (r) { return r.kind === 'item' || r.kind === 'chapter'; });
    var 시작 = M.카드있나(D, 'start'), 끝남 = M.카드있나(D, 'end');   // 시작·끝 칸은 넣었을 때만 있다(타임라인 = 영상 시간)
    var GT = 'style="grid-template-columns:' + (시작 ? [카드초] : []).concat(칸들.map(function (c) { return c.빈 ? 카드초 : c.len; }), 끝남 ? [카드초] : []).map(function (x) { return 'minmax(0,' + x + 'fr)'; }).join(' ') + ';min-width:' + (칸들.length * (좁음() ? 92 : 74) + 160) + 'px"';
    var row = function (k, cls) {
      return '<div class="tr" ' + GT + '>' + (시작 ? '<span></span>' : '') + 칸들.map(function (c) { if (c.ch) return '<span></span>'; var t = c.sc[k]; return '<button type="button" class="cl s ' + cls + (t ? '' : ' e') + on(c.id === i && 장면칸()) + '" data-s="' + c.id + '" data-w="' + (k === 'tt' ? 't' : 'c') + '">' + esc(t || '+') + '</button>'; }).join('') + (끝남 ? '<span></span>' : '') + '</div>';
    };
    var 끝칸 = function (e) { var t = e ? D.ending : D.title, id = e ? 'end' : 'start', 이름 = e ? '끝' : '시작'; return '<div class="cl card' + on(U.page === 'card' && U.card === e) + '" role="button" tabindex="0" data-card="' + e + '" data-r-id="' + id + '" title="' + esc(t) + '">' + 이름 + 지움(id, 이름 + ' 화면') + '</div>'; };
    var tl = q('.tl'), 왼 = tl.scrollLeft, 번 = 0;
    tl.innerHTML = '<div class="tlg"><div class="n">' + ic('photo') + '장면</div><div class="tr" id="ae-tk" ' + GT + '>' + (시작 ? 끝칸(0) : '') + 칸들.map(function (c) {
      if (c.ch) return '<div class="cl card ch' + on(U.page === 'chap' && U.ch === c.id) + '" role="button" tabindex="0" data-r-id="' + c.id + '" data-s="' + c.sc.id + '" data-ch="' + c.id + '" title="' + esc(c.ch.tx) + '"><span>' + esc(c.ch.tx) + '</span>' + 지움(c.id, '장 제목') + '</div>';
      var 이름 = ++번 + '번 장면', 사진 = c.its.map(function (it) { return items().indexOf(it) + 1; }).join('·');   // 칸의 번호 = 장면 번호, 마우스를 올리면 사진 번호
      if (c.빈) return '<div class="cl nul' + on(c.id === i && 장면칸()) + '" role="button" tabindex="0" data-r-id="' + c.id + '" data-s="' + c.id + '" title="빈 장면" aria-label="' + 이름 + ' (빈 장면)">' + ic('photo') + '<b>' + 번 + '</b>' + 지움(c.id, 이름) + '</div>';
      return '<div class="cl' + on(c.id === i && 장면칸()) + '" role="button" tabindex="0" data-r-id="' + c.id + '" data-s="' + c.id + '" title="' + (사진 ? '사진 ' + 사진 : '글') + '" aria-label="' + 이름 + '">' + pic(c.it, 채움, 'cover', 색필터[D.color]) + '<b>' + 번 + '</b><em>' + Math.round(c.len) + '초</em>' + 지움(c.id, 이름) + '</div>';
    }).join('') + (끝남 ? 끝칸(1) : '') + '</div><div class="n">' + ic('txt') + '소제목</div>' + row('tt', '') + '<div class="n">' + ic('cc') + '설명</div>' + row('ct', 'c')
      + '<div class="n">' + ic('mus') + '음악</div><div class="tr" ' + GT.replace(/grid-template-columns:[^;]*;/, '') + '><div class="mu">' + esc(곡이름 ? api.music() + ' · ' + 곡이름 : api.music()) + '</div></div><div class="head"></div></div>';
    tl.scrollLeft = 왼;
    if (초점id) { var el = tl.querySelector('.cl[data-r-id="' + 초점id + '"]'); if (el) el.focus(); }
  }
  // 고친 것 중 아직 영상에 못 넣는 것 (있으면 신청이 막힌다 — album.js cannotSubmit 과 같은 기준)
  function pending() {
    var list = items(), out = [];
    if (window.RWAlbum && window.RWAlbum.on && window.RWAlbum.on()) return out;   // 앨범 신청이 열리면 모두 영상에 반영된다
    if (list.some(function (it) { return it.src === 'local'; })) out.push('내 컴퓨터 자료');
    if (api.partial && api.partial()) out.push('폴더에서 뺀 자료');
    if (장면줄(시간표()).some(function (r) { return r.sc.tt.trim() || r.sc.ct.trim(); })) out.push('소제목·설명');
    if (장면줄(시간표()).some(function (r) { return (r.sc.add || []).some(function (a) { return a.tx.trim(); }); })) out.push('추가한 글');
    if (M.카드있나(D, 'start') || M.카드있나(D, 'end')) out.push('시작·끝 화면');
    if (M.바뀜(D, list, api.sec)) out.push('꾸민 모양');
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
    if (U.page === 'chap' && !장줄()) U.page = 'lay';
    var r = cur();
    q('#ae-vw').querySelectorAll('button').forEach(function (b, n) { b.classList.toggle('on', U.view === n); b.setAttribute('aria-pressed', U.view === n); });
    q('.pv').classList.toggle('one', U.view > 0); q('.pn.e').classList.toggle('off', U.view === 2); q('.pn.r').classList.toggle('off', U.view === 1);
    편집그리기(r);
    q('#ae-el').textContent = U.page === 'card' ? (U.card ? '끝 화면' : '시작 화면') : U.page === 'chap' ? '장 제목' : '장면 ' + 장면번호(r.id);
    q('.hand').hidden = U.page === 'card';
    root.querySelectorAll('.pg [data-card]').forEach(function (b) { var 켜 = U.page === 'card' && U.card === +b.dataset.card; b.classList.toggle('on', 켜); b.setAttribute('aria-pressed', 켜); }); q('#ae-E').style.cursor = U.page === 'card' ? 'default' : '';
    q('#ae-pg').querySelectorAll('[data-p]').forEach(function (b) { b.classList.toggle('on', b.dataset.p === U.page); b.setAttribute('aria-pressed', b.dataset.p === U.page); });
    media(); timeline(); inspector(); result(); badge();
  }
  // 편집 화면은 지금 장면만 그린다. 파노라마의 앞뒤 장면이 이어지는 띠는 결과 화면에 나온다
  var 편집그림 = function (r) { return itemScene(r, { hint: true, befores: [], afters: [] }); };
  var 편집화면 = function (r) { return U.page === 'card' ? cardScene(!!U.card) : U.page === 'chap' ? chapterScene(장줄()) : 편집그림(r); };
  // 빈 칸 점선은 장면 그림 위에 따로 얹는다(파노라마에서는 줄어든 장면 안)
  function 편집그리기(r, 끄는) {
    var E = q('#ae-E');
    E.querySelectorAll('.hole').forEach(function (h) { h.remove(); });
    (끄는 ? 모양만 : setStage)(E, 편집화면(r));
    if (장면칸() && U.page !== 'card') (E.querySelector('.ae-cell') || E).insertAdjacentHTML('beforeend', 빈칸들(D, r.sc, lookOf(r.sc), '사진을 넣으세요'));
    C.틀();
  }
  var 장 = function () { return D.tl.filter(function (e) { return e.id === U.ch; })[0]; };
  var 장줄 = function () { return 시간표().rows.filter(function (x) { return x.id === U.ch; })[0]; };
  var 새장 = '새 장';
  // 값만 바뀔 때(끌기·페이더·글 입력): 조작 중인 칸은 다시 만들지 않는다
  function preview() { var r = cur(); 편집그리기(r); result(); badge(); }

  function patch(o) {
    if ('band' in o) { D.all.band = Object.assign({}, D.all.band); D.all.band[U.who] = o.band; return; }   // 띠 색은 영상 전체
    var 덧 = M.글찾기(cur().sc, U.who); if (덧) return Object.assign(덧, o);
    var own = cur().sc.own; own[U.who] = Object.assign({}, own[U.who], o); }
  function setPos(n) {   // 소제목과 설명는 같은 줄에 두지 않는다(글이 겹친다)
    var sc = cur().sc, v = lookOf(sc), me = v[U.who], other = U.who === 't' ? 'c' : 't', z = v[other], old = me.pos;
    patch({ pos: n }); M.글제자리(sc, U.who);   // 손으로 옮긴 자리 대신 고른 자리로
    if (!(sc.pos && sc.pos[other]) && Math.floor(z.pos / 3) === Math.floor(n / 3)) sc.own[other] = Object.assign({}, sc.own[other], { pos: Math.floor(old / 3) * 3 + z.pos % 3 });
  }
  // 장면 배치: 모자란 칸은 빈 칸으로 남고, 줄이면 남는 사진은 바로 뒤 장면으로 나간다
  function 배치(l) {
    var 전 = 기억(), 수 = D.tl.length, 옮긴 = !!cur().sc.pos || cur().sc.p.some(function (x) { return x.x != null; });
    M.배치바꾸기(D, cur().id, l); draw();
    if (D.tl.length > 수) 알림('사진 ' + (D.tl.length - 수) + '장은 바로 뒤 장면으로 나갔어요', 전);
    else if (옮긴) 알림('손으로 옮긴 것을 배치 자리로 돌렸어요', 전);
  }
  // 파노라마 장면이 하나도 없으면 필름도 끈다(끌 곳이 없어진다)
  function 필름정리() { if (D.all.film && !장면줄(시간표()).some(function (r) { return lookOf(r.sc).tr === 'pano'; })) D.all.film = 0; }
  // 따로 바꾼 장면(수)이 있으면 먼저 묻는다. f(전부) = 그대로 두기면 false, 모두 바꾸기면 true, 취소면 부르지 않는다
  function 묻고(수, f) {
    if (!수) return f(false);
    window.RWUI.confirm({ title: '따로 바꾼 장면이 ' + 수 + '개 있습니다', msg: '이 장면들도 바꿀까요?', ok: '그대로 두기', alt: '모두 바꾸기', cancel: '취소' }).then(function (답) { if (root && 답) f(답 === 'alt'); });
  }
  // 되돌리기: 앨범 전체의 직전 상태 하나. 그 뒤에 또 고쳤으면 되돌리지 않는다(뒤의 것까지 사라진다)
  var 기억 = function () { return { 값: copy({ all: D.all, tl: D.tl, title: D.title, ending: D.ending, sub: D.sub, prev: D.prev, card: D.card }), 장면: U.cur }; };
  function 알림(말, 전, 더) {   // 더 = { 단추, 할일 }: 되돌리기 앞에 놓는 단추
    var 후 = snapshot(), 되 = function () {
      if (!root) return;
      if (snapshot() !== 후) return window.RWUI.toast('그 뒤에 고친 것이 있어 되돌리지 않았어요');
      play(false); Object.assign(D, 전.값); U.cur = 전.장면; seekTo(cur().id); draw();
    };
    if (!더) return window.RWUI.toast(말, { action: '되돌리기', onAction: 되 });
    window.RWUI.toast(말, { action: 더.단추, onAction: function () { if (root && snapshot() === 후) 더.할일(); }, alt: '되돌리기', onAlt: 되 });
  }
  // ── 타임라인: 지우기 · 옮기기 · 사진 넣기 · 장 제목 ──
  function 지우기(id) {
    var 전 = 기억(), 말;
    if (id === 'start' || id === 'end') { D[id === 'end' ? 'ending' : 'title'] = ''; var 빈 = M.카드장면(D, id); 빈.add = []; 빈.own = {}; 빈.p = []; delete 빈.pos; U.pick = null; 말 = (id === 'end' ? '끝' : '시작') + ' 화면을 없앴어요'; }
    else if (D.tl.some(function (e) { return e.id === id && e.k === 'ch'; })) { D.tl = D.tl.filter(function (e) { return e.id !== id; }); 말 = '장 제목을 지웠어요'; }
    else {
      var 현재 = cur().id === id;
      if (!M.장면삭제(D, items(), id)) return window.RWUI.toast('마지막 장면은 지울 수 없어요');
      필름정리(); if (현재) seekTo(cur().id);
      말 = '장면을 지웠어요. 사진은 미디어에 남아 있어요';
    }
    draw(); 알림(말, 전);
  }
  function 옮긴뒤(id) {   // 옮긴 것을 보여 준다
    var r = 시간표().rows.filter(function (x) { return x.id === id; })[0];
    if (r && r.kind === 'chapter') { U.page = 'chap'; U.ch = id; U.cur = r.sc.id; }
    else { U.cur = id; if (U.page === 'card' || U.page === 'chap') U.page = 'lay'; }
    seekTo(id); draw();
  }
  function 옮기기(id, 뒤) { if (M.옮기기(D, id, 뒤)) 옮긴뒤(id); }
  function 사진넣기(i, 뒤) {
    var 전 = 기억(), 앞모습 = snapshot(), r = M.사진넣기(D, i, 뒤);
    옮긴뒤(r.id);
    if (!r.겹) { if (snapshot() !== 앞모습) 알림('사진을 타임라인에 놓았어요', 전); return; }
    var 겹 = 장면번호(r.겹);
    if (!겹) return 알림('사진을 넣었어요', 전);
    겹알림('이 사진은 장면 ' + 겹 + '에도 있어요', '거기서 빼기', r.겹, i, 전);
  }
  function 겹알림(말, 단추, id, i, 전) {   // 다른 장면(id)에도 있는 사진 i: 단추를 누르면 거기서 뺀다
    알림(말, 전, { 단추: 단추, 할일: function () {
      var 앞 = 기억(); M.사진빼기(D, id, i); 필름정리(); draw(); 알림('그 장면에서 뺐어요', 앞);
    } });
  }
  // 미디어 → 편집화면: 지금 장면에 넣는다. 칸·곳 = 끌어 놓은 빈 칸과 자리(두 번 누르면 없음: 앞 칸부터)
  function 장면에넣기(i, 칸, 곳) {
    if (U.page === 'card') return 바탕사진(i);
    var 전 = 기억(), 번 = items().findIndex(function (x) { return x.id === i; }) + 1 + '번 사진', r = M.장면에넣기(D, items(), cur().id, i, 칸, 곳);
    if (!장면칸()) U.page = 'lay';
    필름정리(); seekTo(cur().id); draw();
    if (r.이미) return window.RWUI.toast('이미 이 장면에 있어요');
    if (r.영상) return window.RWUI.toast('영상은 한 장면에 하나만 넣을 수 있어요');
    var 겹 = 장면번호(r.겹), 합 = r.합침 ? 번 + '의 원래 장면을 합쳤어요' : '';
    if (겹 && D.tl.filter(function (e) { return e.id === r.겹; })[0].p.length === 1) return 겹알림((합 ? 합 + '. ' : 번 + '은 ') + '꾸민 장면 ' + 겹 + '에도 있어요', '그 장면도 빼기', r.겹, i, 전);
    if (겹) return 겹알림((합 ? 합 + '. ' : 번 + '은 ') + '장면 ' + 겹 + '에도 있어요', '거기서 빼기', r.겹, i, 전);
    알림(합 || 번 + '을 넣었어요', 전);
  }
  function 바탕사진(i) {
    var it = items().filter(function (x) { return x.id === i; })[0];
    if (!it || it.video) return window.RWUI.toast('바탕에는 사진을 골라 주세요');
    M.카드장면(D, 카드키()).p = [{ i: i, s: 0 }]; draw();
  }
  // 시작·끝 화면을 연다(글이 있으면 재생 막대도 그리로)
  function 카드열기(e) {
    play(false); U.page = 'card'; U.card = e; U.who = 't'; U.pick = null;
    var r = 시간표().rows.filter(function (x) { return x.kind === (e ? 'end' : 'start'); })[0];
    if (r) U.time = r.from + 0.6;
    draw();
    var t = q('#ae-cardtx'); if (t && !t.value && !좁음()) t.focus();
  }
  // 「새 장면」: 재생 막대 자리에 빈 장면. 이미 빈 장면이 있으면 그것을 연다
  function 새장면() {
    var 빈 = D.tl.filter(M.빈장면)[0];
    옮긴뒤(빈 ? 빈.id : M.빈장면넣기(D, M.막대자리(D, items(), api.sec, U.time)));
    var c = q('#ae-tk .cl[data-r-id="' + U.cur + '"]'); if (c) c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function 장넣기() {
    play(false);
    var id = M.장제목넣기(D, M.막대자리(D, items(), api.sec, U.time), 새장);
    옮긴뒤(id);
    var t = q('#ae-ch'); if (t) { t.focus(); t.select(); }
  }
  // 끌기: 미디어 → 편집화면(지금 장면에)·타임라인(새로 끼우기)·미디어(순서), 편집화면·타임라인 칸 → 타임라인(옮기기). 놓을 자리는 금색 세로선
  function 놓을곳(x, y) {
    var tl = q('.tl'), v = tl.getBoundingClientRect(), 선 = q('.drop');
    if (x < v.left || x > v.right || y < v.top || y > v.bottom) { if (선) 선.remove(); return null; }
    if (x > v.right - 30) tl.scrollLeft += 16; else if (x < v.left + 134) tl.scrollLeft -= 16;
    var 칸들 = Array.prototype.slice.call(root.querySelectorAll('#ae-tk .cl[data-s]'));
    var k = 칸들.filter(function (c) { var b = c.getBoundingClientRect(); return b.left + b.width / 2 < x; }).length, c = 칸들[k], 끝 = 칸들[칸들.length - 1];
    if (!선) { 선 = document.createElement('div'); 선.className = 'drop'; }
    var g = q('.tlg'), tk = q('#ae-tk'); if (선.parentNode !== g) g.appendChild(선);
    선.style.left = (c ? c.offsetLeft - 1.5 : 끝.offsetLeft + 끝.offsetWidth + 1.5) + 'px';
    선.style.top = tk.offsetTop + 'px'; 선.style.height = tk.offsetHeight + 'px';
    return { 뒤: c ? c.getAttribute('data-r-id') : null };
  }
  // 미디어를 편집화면 위로 끌 때: 놓일 빈 칸(없으면 화면 전체)을 금색으로. 돌려주는 값 = 화면 안이면 { 칸, 곳 }
  function 편집위(x, y) {
    var E = q('#ae-E'), b = E.getBoundingClientRect(), 안 = x >= b.left && x <= b.right && y >= b.top && y <= b.bottom, 칸들 = Array.prototype.slice.call(E.querySelectorAll('.hole'));
    var 든 = 칸들.filter(function (h) { var c = h.getBoundingClientRect(); return x >= c.left && x <= c.right && y >= c.top && y <= c.bottom; })[0] || 칸들[0];
    칸들.forEach(function (h) { h.classList.toggle('on', 안 && h === 든); });
    E.classList.toggle('into', 안 && !든);
    return 안 ? { 칸: 든 && +든.dataset.hole, 곳: { x: (x - b.left) / b.width * 100, y: (y - b.top) / b.height * 100, 비: b.width / b.height } } : null;
  }
  function 끄는중(e, d) {
    if (!d.on) {
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 6) return;
      d.on = true; play(false); root.classList.add('dragging');
    }
    var 칸n = !d.md && q('#ae-tk .cl[data-r-id="' + d.id + '"]'); if (칸n) 칸n.classList.add('drag');
    놓을곳(e.clientX, e.clientY);
    if (d.md) 편집위(e.clientX, e.clientY);
  }
  var 클릭버림 = function () { U.끌었음 = true; setTimeout(function () { if (U) U.끌었음 = false; }, 0); };   // 손을 뗄 때 따라오는 click 은 버린다
  function 끌기끝(d, e) {   // e 없음 = 취소(Esc·pointercancel)
    root.classList.remove('dragging'); 편집위(-1, -1);
    var 선 = q('.drop'); if (선) 선.remove();
    root.querySelectorAll('.cl.drag').forEach(function (c) { c.classList.remove('drag'); });
    if (!d.on) { if (d.빈곳 && e && U.pick) C.놓기(); return; }   // 빈 곳을 누르면 고른 것을 푼다
    클릭버림();
    if (!e) return;
    var 곳 = 놓을곳(e.clientX, e.clientY); 선 = q('.drop'); if (선) 선.remove();
    if (곳) return d.md ? 사진넣기(d.id, 곳.뒤) : 옮기기(d.id, 곳.뒤);
    if (!d.md) return;
    var 안 = 편집위(e.clientX, e.clientY); 편집위(-1, -1);
    if (안) return 장면에넣기(d.id, 안.칸, 안.곳);
    var 밑 = document.elementFromPoint(e.clientX, e.clientY), t = 밑 && 밑.closest('#ae-mg .th');
    if (t && +t.dataset.md !== d.id) api.move(d.id, +t.dataset.md);
  }

  function 모두적용(카드) {
    var id = cur().id, who = U.who, 수 = M.따로수(D, items(), id, 카드, who);
    묻고(수, function (전부) {
      var 전 = 기억();
      M.모두적용(D, items(), id, 카드, who, 전부); 필름정리(); seekTo(cur().id); draw();
      알림(카드 === 'mix' ? '장면마다 다른 전환을 넣었어요' : 수 && !전부 ? '따로 바꾼 장면 ' + 수 + '개는 그대로 두고 적용했어요' : '모든 장면에 적용했어요', 전);
    });
  }

  var snapshot = function () { return JSON.stringify({ all: D.all, title: D.title, ending: D.ending, sub: D.sub, tl: D.tl, card: D.card }); };
  // 「글자 넣기」: 지금 장면 가운데에 새 글. 오른쪽 입력칸에서 바로 고쳐 쓴다
  function 글자넣기() {
    if (!장면칸()) return window.RWUI.toast('타임라인에서 장면을 고른 뒤 눌러 주세요');
    var sc = cur().sc;
    if ((sc.add || []).length >= 10) return window.RWUI.toast('한 장면에는 글을 10개까지 넣을 수 있어요');
    play(false);
    var 전 = 기억(), id = M.글넣기(D, cur().id, lookOf(sc).c.font);
    U.pick = { sc: sc.id, k: id }; U.who = id; if (U.page !== 'card') U.page = 'txt';
    draw();
    var t = q('#ae-tv'); if (t) { t.focus(); t.select(); }
    알림('글자를 넣었어요', 전);
  }
  function apply() {
    M.정리(D);   // 빈 장면은 지운다
    var 앨범 = copy(D); delete 앨범.color;
    ['title', 'ending', 'sub'].forEach(function (k) { 앨범[k] = 앨범[k].trim(); });
    앨범.tl.forEach(function (e) { if (e.k === 'sc') { e.tt = e.tt.trim(); e.ct = e.ct.trim(); } });
    var a = api; close(); a.apply(앨범);
    window.RWUI.toast('저장했어요');
  }
  function cancel() {
    if (snapshot() === 지난) return close();
    play(false);
    window.RWUI.confirm({ title: '저장하지 않고 닫을까요?', msg: '이 창에서 고친 모양과 글이 사라져요. 빼거나 순서를 바꾼 것은 그대로예요.', ok: '닫기', cancel: '계속 고치기' }).then(function (yes) { if (yes) close(); });
  }
  function 숨김() { if (document.hidden && root) play(false); }   // 다른 탭으로 가면 음악도 멈춘다
  function close() {
    if (!root) return;
    U.play = false; U.drag = null; skipEnd(); C.닫기(); window.RWUI.hide();
    if (소리) { 소리.pause(); 소리 = null; }
    document.removeEventListener('keydown', key, true); 기록듣기(false); document.removeEventListener('visibilitychange', 숨김);
    document.documentElement.style.overflow = 지난넘침;
    var back = U.back; root.remove(); root = null;
    if (back && back.isConnected) back.focus();
  }
  // 되돌리기 · 다시 실행: 손을 뗀 뒤의 모습을 한 단계씩 쌓는다. 자료가 늘거나 줄면 새로 시작한다(지운 파일은 되살릴 수 없다)
  var 쌓 = [], 앞날 = [], 자료표 = '', 예약 = 0;
  var 자료들 = function () { return items().map(function (x) { return x.id; }).join(); };
  var 지금 = function () { return { k: snapshot(), m: 기억() }; };
  function 새기록() { clearTimeout(예약); 쌓 = [지금()]; 앞날 = []; 자료표 = 자료들(); 단추상태(); }
  function 단추상태() { var u = q('[data-act="undo"]'), r = q('[data-act="redo"]'); if (u) u.disabled = 쌓.length < 2; if (r) r.disabled = !앞날.length; }
  function 기록() {
    clearTimeout(예약);
    if (!root || U.drag) return;
    if (자료들() !== 자료표) return 새기록();
    if (snapshot() === 쌓[쌓.length - 1].k) return;
    쌓.push(지금()); if (쌓.length > 60) 쌓.shift();
    앞날 = []; 단추상태();
  }
  function 나중기록(e) { if (e.type === 'keyup' && e.target.closest && e.target.closest('textarea,input[type=text],input:not([type])')) return;   // 글 입력은 멈춘 뒤 한 단계로
    clearTimeout(예약); 예약 = setTimeout(기록, e.type === 'input' ? 600 : 0); }
  function 기록듣기(켬) { ['click', 'input', 'pointerup', 'pointercancel', 'keyup', 'dblclick'].forEach(function (t) { document[켬 ? 'addEventListener' : 'removeEventListener'](t, 나중기록); }); }
  function 오가기(앞으로) {
    if (U.drag) return;
    기록();
    var 곳;
    if (앞으로) { if (!앞날.length) return; 곳 = 앞날.pop(); 쌓.push(곳); }
    else { if (쌓.length < 2) return; 앞날.push(쌓.pop()); 곳 = 쌓[쌓.length - 1]; }
    var 장면 = 앞으로 ? 곳.m.장면 : 앞날[앞날.length - 1].m.장면;   // 고친 장면을 보여 준다
    play(false); Object.assign(D, copy(곳.m.값)); U.pick = null;
    U.cur = D.tl.some(function (e) { return e.id === 장면; }) ? 장면 : 곳.m.장면;
    seekTo(cur().id); draw(); 단추상태();
  }
  function fold(접) {
    root.classList.toggle('fold', 접);
    q('.foldbtn').innerHTML = ic(접 ? 'unfold' : 'fold') + (접 ? '펼치기' : '접기');
    q('.foldbtn').setAttribute('aria-pressed', 접);
  }

  function reset() { var 전 = 기억(); M.처음모양(D, items()); draw(); 알림('처음 모양으로 돌렸어요. 글은 남아 있어요', 전); }

  function key(e) {
    if (!root) return;
    if (e.key === 'Escape' && U.drag && U.drag.item) { e.preventDefault(); e.stopPropagation(); var d = U.drag; U.drag = null; 끌기끝(d); return; }
    if (e.key === 'Escape' && U.drag && U.drag.캔) { e.preventDefault(); e.stopPropagation(); var 캔 = U.drag; U.drag = null; C.end(캔); return; }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !(e.target.closest && e.target.closest('textarea,input:not([type=range])'))) {
      var 글쇠 = e.code === 'KeyZ' ? (e.shiftKey ? 1 : 0) : e.code === 'KeyY' ? 1 : null;
      if (글쇠 !== null) { e.preventDefault(); e.stopPropagation(); return 오가기(!!글쇠); }
    }
    if (C.key(e)) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); var m = q('.menu'); if (!m.hidden) m.hidden = true; else cancel(); return; }
    var t = e.target;
    if (t.dataset && t.dataset.sz) {
      var k = t.dataset.sz, step = k === 'tl' ? { ArrowUp: 20, ArrowDown: -20 } : k === 'ml' ? { ArrowRight: 20, ArrowLeft: -20 } : { ArrowLeft: 20, ArrowRight: -20 };
      if (step[e.key]) { e.preventDefault(); resize(k, sizeNow(k) + step[e.key]); return result(); }
      if (e.key === 'Enter') { e.preventDefault(); resize(k, null); return result(); }
    }
    if (t.classList && t.classList.contains('cl') && !t.classList.contains('s') && q('.tl').contains(t)) {   // 타임라인 칸: ←→ 옮기기 · Delete 지우기
      var id = t.getAttribute('data-r-id');
      if (e.key === 'Delete' && t.querySelector('.xx')) { e.preventDefault(); return 지우기(id); }
      var 방향 = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (방향 && t.hasAttribute('data-s')) {
        e.preventDefault();
        var ids = Array.prototype.map.call(root.querySelectorAll('#ae-tk .cl[data-s]'), function (c) { return c.getAttribute('data-r-id'); }), n = ids.indexOf(id);
        if (n + 방향 >= 0 && n + 방향 < ids.length) { play(false); 옮기기(id, ids[방향 < 0 ? n - 1 : n + 2] || null); var el = q('.cl[data-r-id="' + id + '"]'); if (el) el.focus(); }
        return;
      }
    }
    if ((e.key === 'Enter' || e.key === ' ') && t.getAttribute && t.getAttribute('role') === 'button' && t.tagName === 'DIV') { e.preventDefault(); t.click(); }
  }

  function removeItem(id) {
    var a = api, n = items().findIndex(function (x) { return x.id === id; });
    var 줄 = 장면줄(시간표());
    if (items().length > 1 && 줄.every(function (r) { return r.its.every(function (x) { return x.id === id; }); })) return window.RWUI.toast('마지막 장면의 사진은 뺄 수 없어요');
    a.remove(id);
    if (n < 0 || items().some(function (x) { return x.id === id; })) return;
    window.RWUI.toast((n + 1) + '번을 뺐어요', { action: '되돌리기', onAction: function () { if (!root) return; a.restore(id); var sc = M.장면찾기(D, id); if (sc) { U.cur = sc.id; seekTo(sc.id); } draw(); var t = q('.th[data-md="' + id + '"]'); if (t) t.focus(); } });
  }

  function click(e) {
    if (U.끌었음) return;
    var menu = q('.menu');
    if (!e.target.closest('[data-menu]')) menu.hidden = true;
    var b = e.target.closest('button,[role=button]'); if (!b || !root.contains(b)) return;
    var d = b.dataset;
    if (d.menu) { menu.hidden = !menu.hidden; return; }
    if (d.act === 'add') return api.add();
    if (d.act === 'apply') return apply();
    if (d.act === 'close') return cancel();
    if (d.act === 'reset') return reset();
    if (d.act === 'undo' || d.act === 'redo') return 오가기(d.act === 'redo');
    if (d.act === 'fold') { var 접 = !root.classList.contains('fold'); try { localStorage.setItem('ae-fold', 접 ? '1' : '0'); } catch (x) { } fold(접); return draw(); }
    if (b.id === 'ae-pl') return play(!U.play);
    if (d.skip) { if (!e.detail) skip(+d.skip); return; }
    if (b.id === 'ae-nc') return window.RWUI.toast(pendingMsg(pending()));
    if (d.del) { play(false); return removeItem(+d.del); }
    play(false);
    if (d.x) return 지우기(d.x);
    if (d.act === 'erase') return C.지우기();
    if (d.act === 'addtext') return 글자넣기();
    if (d.act === 'put') { var 사진 = U.md; U.md = null; return 장면에넣기(사진); }
    if (d.act === 'chap') return 장넣기();
    if (d.act === 'scene') return 새장면();
    if (d.hand) return window.RWUI.toast('타임라인으로 끌어 놓으면 이 장면이 옮겨져요');
    if (d.view) U.view = +d.view;
    else if (d.p) U.page = d.p;
    else if (d.compose) return compose(d.compose);
    else if (d.all) return 모두적용(d.all);
    else if (d.uncompose) uncompose();
    else if (d.md && 좁음()) {
      // 휴대폰: 한 번 = 고르기(장면은 그대로), 두 번 = 지금 장면에 넣기
      var 전 = U.누름, 때 = Date.now();
      U.누름 = { id: d.md, 때: 때 }; U.md = +d.md;
      if (e.detail && 전 && 전.id === d.md && 때 - 전.때 < 500) { U.누름 = U.md = null; return 장면에넣기(+d.md); }
    }
    else if (d.md) {
      if (U.page === 'card') return 바탕사진(+d.md);
      // 두 번 누르기 = 지금 장면에 넣기. 첫 번째 누름이 그 사진의 장면으로 옮겨 가므로, 누르기 전 장면을 기억했다가 거기에 넣는다
      var 앞 = U.누름, 지금 = Date.now();
      U.누름 = { id: d.md, 때: 지금, 장면: cur().id };
      if (e.detail && 앞 && 앞.id === d.md && 지금 - 앞.때 < 500) { U.누름 = null; U.cur = 앞.장면; return 장면에넣기(+d.md); }
      var 든 = M.장면찾기(D, +d.md); if (!든) return window.RWUI.toast('두 번 누르거나 끌어 놓으면 다시 나와요'); U.cur = 든.id; seekTo(U.cur); if (U.page === 'card' || U.page === 'chap') U.page = 'lay'; }
    else if (d.s) { U.pick = null; U.cur = d.s; seekTo(U.cur); if (d.ch) { U.page = 'chap'; U.ch = d.ch; seekTo(d.ch); } else if (d.w) { U.who = d.w; U.page = 'txt'; } else if (U.page === 'card' || U.page === 'chap') U.page = 'lay'; }
    else if (d.card != null) return 카드열기(+d.card);
    else if (d.bgp) return 바탕사진(+d.bgp);
    else if (d.cst != null) { var 내 = cur().sc.own; if (d.cst) 내.st = d.cst; else delete 내.st; }
    else if (d.more) { U.more[d.more] = !U.more[d.more]; inspector(); q('[data-more="' + d.more + '"]').focus(); return; }
    else if (d.w) { U.who = d.w; U.pick = null; }
    else if (d.film != null) D.all.film = +d.film;
    else if (d.st) { M.장면스타일(D, cur().id, d.st); 필름정리(); }
    else if (d.l) return 배치(d.l);
    else if (d.pano) cur().sc.own.tr = 'pano';
    else if (d.mix) return 모두적용('mix');
    else if (d.sw != null) cur().sc.own.sw = +d.sw;
    else if (d.ul != null) cur().sc.own.ul = +d.ul;
    else if (d.fr != null) cur().sc.own.fr = +d.fr;
    else if (d.c) U.ck = d.c;
    else if (d.none) { var o = {}; o[U.ck] = ''; patch(o); }
    else if (d.u != null) patch({ u: +d.u });
    else if (d.f) patch({ font: d.f });
    else if (d.o) setPos(+d.o);
    else if (d.d) { var x = cur().sc; x.own.sec = Math.max(1, Math.min(7, (lookOf(x).sec || api.sec) + +d.d)); seekTo(U.cur); }
    else if (d.m) cur().sc.own.mv = +d.m;
    else if (d.r) {
      cur().sc.own.tr = +d.r; 필름정리(); draw();
      var 줄 = cur();
      if (+d.r) { U.time = 줄.from; play(true); U.stop = 줄.from + Math.min(1.2, 줄.len - 0.05); }
      return;
    }
    else return;
    draw();
  }
  function input(e) {
    var t = e.target;
    if (t.id === 'ae-seek') { var 값 = +t.value; play(false); U.time = 값; return result(); }
    if (C.input(t)) return;
    if (t.dataset.v) { var o = {}; o[t.dataset.v] = +t.value; patch(o); t.previousElementSibling.textContent = (t.value > 0 ? '+' : '') + t.value; }
    else if (t.dataset.ul) { cur().sc.own[t.dataset.ul] = +t.value; t.previousElementSibling.textContent = (t.value > 0 ? '+' : '') + t.value; }
    else if (t.id === 'ae-bri') { U.bri = +t.value; paintColor(); }
    else if (t.id === 'ae-tv') { var 덧 = M.글찾기(cur().sc, U.who); if (덧) 덧.tx = t.value; else cur().sc[U.who === 't' ? 'tt' : 'ct'] = t.value; timeline(); }
    else if (t.id === 'ae-cardtx') { D[U.card ? 'ending' : 'title'] = t.value; timeline(); var 줄 = 시간표().rows.filter(function (x) { return x.kind === (U.card ? 'end' : 'start'); })[0]; if (줄) U.time = 줄.from + 0.6; root.querySelectorAll('[data-cst] .st').forEach(function (x) { x.innerHTML = 카드보기(U.card, x.parentNode.dataset.cst); }); }
    else if (t.id === 'ae-sub') D.sub = t.value;
    else if (t.id === 'ae-ch') { var c = 장(); c.tx = t.value.trim() ? t.value : 새장; delete c.auto; timeline(); }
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
    if (U.drag && !e.isPrimary) { if (U.drag.캔) C.down(e); return; }   // 끄는 중의 둘째 손가락은 두 손가락 조작에만
    var z = e.target.closest('.sz');
    if (z) { e.preventDefault(); z.classList.add('act'); U.drag = { sz: z.dataset.sz, el: z, x: e.clientX, y: e.clientY, from: sizeNow(z.dataset.sz) }; return; }
    if (e.target.id === 'ae-cw') { e.preventDefault(); play(false); U.drag = { wheel: true }; pickColor(e); return; }
    var h = e.target.closest('.head');
    if (h) { e.preventDefault(); play(false); h.classList.add('act'); U.drag = { seek: true, el: h }; return; }
    if (C.down(e)) return;   // 편집화면의 사진·글자·선택 틀 손잡이
    var 편 = e.pointerType !== 'touch' && e.button === 0 && U.page !== 'card' && e.target.closest('.hand,#ae-E');
    if (편) {   // 편집화면(「타임라인으로」·화면의 빈 곳) → 타임라인: 보고 있는 장면이 통째로 옮겨진다
      e.preventDefault();
      U.drag = { item: true, 빈곳: 편.id === 'ae-E', id: U.page === 'chap' ? U.ch : cur().id, x: e.clientX, y: e.clientY };
      return;
    }
    if (e.pointerType === 'touch') 길게(e);
    var 잡 = e.pointerType !== 'touch' && e.button === 0 && !e.target.closest('.xx,.del') && e.target.closest('#ae-mg .th,#ae-tk .cl[data-s]');
    if (잡) {   // 터치는 칸을 밀어 넘기는 데 쓴다. 옮기기는 길게 누른 뒤(길게)
      e.preventDefault(); 잡.focus({ preventScroll: true });
      U.drag = { item: true, md: !!잡.dataset.md, id: 잡.dataset.md ? +잡.dataset.md : 잡.getAttribute('data-r-id'), x: e.clientX, y: e.clientY };
      return;
    }
    var k = e.target.closest('[data-skip]');
    if (k && e.button === 0) { skipEnd(); skip(+k.dataset.skip); 감기 = setTimeout(function () { 반복 = setInterval(function () { if (root) skip(+k.dataset.skip); }, 150); }, 400); return; }
  }
  // 터치: 타임라인 칸을 0.35초 누르고 있으면 끌기가 시작된다. 그 전에 밀면 타임라인이 넘어간다
  var 누르는중 = null;
  function 길게끝() { if (누르는중) clearTimeout(누르는중.t); 누르는중 = null; }
  function 길게(e) {
    길게끝();
    var 칸 = !e.target.closest('.xx') && e.target.closest('#ae-tk .cl[data-s]'); if (!칸 || !e.isPrimary) return;
    var x = e.clientX, y = e.clientY, pid = e.pointerId, id = 칸.getAttribute('data-r-id');
    누르는중 = { x: x, y: y, t: setTimeout(function () {
      누르는중 = null; if (!root || U.drag) return;
      U.drag = { item: true, on: true, 길게: true, pid: pid, id: id, x: x, y: y }; play(false); root.classList.add('dragging'); 칸.classList.add('drag');
      if (navigator.vibrate) navigator.vibrate(15);
    }, 350) };
  }
  function moveP(e) {
    if (!root) return;
    if (누르는중 && Math.abs(e.clientX - 누르는중.x) + Math.abs(e.clientY - 누르는중.y) > 8) 길게끝();
    var d = U.drag; if (d && d.pid != null && !d.캔 && e.pointerId !== d.pid) return; if (!d) return C.hover(e);
    if (d.캔) return C.move(e, d);
    if (d.item) return 끄는중(e, d);
    if (d.wheel) return pickColor(e);
    if (d.seek) return seekAt(e.clientX);
    if (d.sz) return resize(d.sz, d.from + (d.sz === 'ml' ? e.clientX - d.x : d.sz === 'ins' ? d.x - e.clientX : d.y - e.clientY));
  }
  function up(e) { skipEnd(); 길게끝(); if (!root || !U.drag) return;
    var 끄 = U.drag; if (끄.pid != null && e.pointerId !== 끄.pid && e.pointerId !== 끄.pid2) return;   // 다른 손가락·손바닥
    if (U.drag.길게 && Math.abs(e.clientX - U.drag.x) + Math.abs(e.clientY - U.drag.y) < 8) { U.drag = null; root.classList.remove('dragging'); var 선 = q('.drop'); if (선) 선.remove(); root.querySelectorAll('.cl.drag').forEach(function (c) { c.classList.remove('drag'); }); return; } if (U.drag.캔) { var 캔 = U.drag; U.drag = null; if (캔.on) 클릭버림(); return C.end(캔, e.type === 'pointerup' ? e : null); } if (U.drag.item) { var d = U.drag; U.drag = null; return 끌기끝(d, e.type === 'pointerup' ? e : null); } var wheel = U.drag.wheel, z = U.drag.el; U.drag = null; if (z) { z.classList.remove('act'); return result(); } if (wheel && U.ck === 'band') draw(); }   // 「처음 색」 버튼이 바로 보이게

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
    var 곡 = a.musicFile && a.musicFile();
    if (곡) { 소리 = new Audio(곡.url); 소리.loop = true; 소리.preload = 'auto'; 소리.addEventListener('error', function () { 소리 = null; window.RWUI.toast('음악 파일을 열지 못했어요'); }); }
    곡이름 = 곡 ? 곡.name : '';
    D = Object.assign(copy(a.album), { color: a.color });
    U = { cur: null, at: 0, page: 'style', who: 't', ck: 'color', hs: [0, 0], bri: 100, view: 0, card: 0, more: {}, time: 0, play: false, last: 0, drag: null, pick: null, back: document.activeElement };
    root = document.createElement('div'); root.id = 'ae'; root.className = a.tall ? 'tall' : ''; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '영상 꾸미기');
    root.innerHTML = '<header class="top"><button type="button" class="btn" data-menu="1" aria-haspopup="true">' + ic('file') + '파일</button><div class="menu" hidden><button type="button" data-act="add">' + ic('photo') + '내 미디어 추가</button><button type="button" data-act="reset">' + ic('undo') + '처음 모양으로</button><button type="button" class="save" data-act="apply">' + ic('copy') + '저장 후 나가기</button></div>'
      + '<h2>' + ic('wand') + '영상 꾸미기</h2><button type="button" class="nc" id="ae-nc" hidden>연결 전</button><span class="sp"></span><button type="button" class="btn rs" data-act="reset">' + ic('undo') + '처음 모양으로</button><button type="button" class="btn save" data-act="apply">저장 후 나가기</button><button type="button" class="btn" data-act="close" aria-label="닫기" data-tip="닫기" style="padding:0 10px">' + ic('x') + '</button></header>'
      + '<aside class="med"><div class="hd">' + ic('photo') + '미디어<small id="ae-cnt"></small></div><div class="mg" id="ae-mg"></div><button type="button" class="btn" data-act="put" hidden>' + ic('plus') + '넣기</button><button type="button" class="btn" data-act="add">' + ic('plus') + '추가</button></aside>'
      + '<main class="pv"><div class="vw" id="ae-vw">' + ['나란히', '편집', '결과'].map(function (k, n) { return '<button type="button" data-view="' + n + '">' + k + '</button>'; }).join('') + '</div>'
      + '<section class="pn e"><div class="ph">' + ic('edit') + '편집<button type="button" class="btn hand" data-hand="1" data-tip="끌어서 장면 옮기기">' + ic('time') + '타임라인으로</button><small id="ae-el"></small></div><div class="fit"><div class="st big ed" id="ae-E" tabindex="-1"></div><div class="pk" id="ae-K"></div></div><div class="ctl"><button type="button" class="btn" data-act="addtext">' + ic('txt') + '글자 넣기</button><button type="button" class="btn" data-act="erase" disabled>' + ic('del') + '지우기</button></div></section>'
      + '<section class="pn r"><div class="ph">' + ic('film') + '결과<small>움직임 미리 보기</small></div><div class="fit"><div class="st big" id="ae-R"></div></div><div class="ctl"><button type="button" class="pl sk" data-skip="-2" data-tip="2초 뒤로" aria-label="2초 뒤로">' + ic('rew') + '</button><button type="button" class="pl" id="ae-pl"></button><button type="button" class="pl sk" data-skip="2" data-tip="2초 앞으로" aria-label="2초 앞으로">' + ic('fwd') + '</button><input type="range" id="ae-seek" min="0" max="1" step="0.1" value="0" aria-label="재생 위치"><span id="ae-tm"></span></div></section></main>'
      + '<nav class="pg" id="ae-pg">' + [['time', '타임라인', 'time'], ['style', '스타일', 'pal'], ['lay', '장면', 'lay'], ['txt', '글자', 'txt']].map(function (p) { return '<button type="button" data-p="' + p[0] + '">' + ic(p[2]) + p[1] + '</button>'; }).join('') + '<span class="hs"><button type="button" class="btn" data-act="undo" data-tip="Ctrl+Z" aria-label="되돌리기" disabled>' + ic('undo') + '되돌리기</button><button type="button" class="btn" data-act="redo" data-tip="Ctrl+Y" aria-label="다시 실행" disabled>' + ic('redo') + '다시 실행</button></span>'
      + '<button type="button" class="btn" data-card="0">' + ic('film') + '시작 화면</button><button type="button" class="btn" data-card="1">' + ic('film') + '끝 화면</button><button type="button" class="btn" data-act="scene">' + ic('plus') + '새 장면</button><button type="button" class="btn" data-act="chap">' + ic('plus') + '장 제목</button></nav>'
      + '<section class="tl" aria-label="타임라인"></section>'
      + [['v ml', 'ml', '미디어 칸 폭'], ['v ins-s', 'ins', '속성 칸 폭'], ['h', 'tl', '타임라인 높이']].map(function (a) { return '<div class="sz ' + a[0] + '" data-sz="' + a[1] + '" role="separator" tabindex="0" aria-label="' + a[2] + '" data-tip="' + a[2] + ' 조절"></div>'; }).join('')
      + '<aside class="ins"><button type="button" class="btn foldbtn" data-act="fold"></button><div class="hd" id="ae-ih"></div><div class="pb" id="ae-pb"></div></aside>';
    document.body.appendChild(root);
    지난넘침 = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    root.addEventListener('click', click);
    root.addEventListener('input', input);
    root.addEventListener('pointerdown', down);
    root.addEventListener('touchmove', function (e) { var d = U.drag; if (d && (d.item || d.캔 && !d.누르기만)) e.preventDefault(); }, { passive: false });   // 끄는 동안에는 화면이 넘어가지 않게
    root.addEventListener('contextmenu', function (e) { if (누르는중 || U.drag) e.preventDefault(); });
    if (window.RWRows) RWRows.attach(q('.tl'), { key: 'rw_ae_rows', rows: function (b) { return b.querySelectorAll('.tlg > .n'); }, parts: function (r) { return [r, r.nextElementSibling]; },
      min: function (r, i) { return i ? 30 : 48; },
      apply: function (a, w) { var g = a[0].parentNode; g.style.gridTemplateRows = w ? w.map(function (x, i) { return 'minmax(' + (i ? 30 : 48) + 'px,' + x + 'fr)'; }).join(' ') : ''; } });
    root.addEventListener('dblclick', function (e) { var z = e.target.closest('.sz'); if (z) { resize(z.dataset.sz, null); result(); } });
    loadSize();
    var 접힘 = false; try { 접힘 = localStorage.getItem('ae-fold') === '1'; } catch (e) { } fold(접힘);
    root.addEventListener('change', function (e) { e.stopPropagation(); });   // 마법사의 입력 감시에 섞이지 않게
    root.addEventListener('dragstart', function (e) { e.preventDefault(); });   // 그림이 브라우저 방식으로 끌리지 않게
    document.addEventListener('keydown', key, true); document.addEventListener('visibilitychange', 숨김);
    C = window.RWAlbumCanvas.만들기({ root: function () { return root; }, q: q, ic: ic, D: function () { return D; }, U: function () { return U; }, tall: function () { return api.tall; }, items: items, cur: cur, look: lookOf, 장면칸: 장면칸,
      그리기: function (끄는) { 편집그리기(cur(), 끄는); }, 미리: function () { 편집그리기(cur(), true); result(); badge(); }, draw: draw, play: play, 기억: 기억, 되살리기: function (전) { Object.assign(D, 전.값); }, 알림: 알림,
      지운뒤: function () { 필름정리(); seekTo(cur().id); draw(); }, 열림: function () { return !!root; }, 놓을곳: 놓을곳, 옮기기: 옮기기, toast: window.RWUI.toast });
    M.카드장면(D, 'start'); M.카드장면(D, 'end');
    지난 = snapshot();
    draw();   // 첫 장면 · 재생 막대는 0초(시작 화면)에 둔다
    새기록(); 기록듣기(true);
    q('[data-act="close"]').focus();
  }
  window.addEventListener('pointermove', moveP);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);

  window.RWAlbumEditor = {
    open: open,
    refresh: function () { if (root) { draw(); 기록(); } },   // 2단계 목록이 바뀌면(추가·순서·빼기) 다시 그린다
    close: close,
    draft: function () { return root ? D : null; },   // 고치는 중인 사본(자료를 추가·빼기·순서 바꾸기 할 때 album.js 가 함께 맞춘다)
    이름: function (k) { return (스타일[k] || 스타일.추모).이름; },
    assets: assets,
    // 6단계 카드의 미리보기 한 장 (list = 고른 자료, r = 보여 줄 장면, T = 시간표)
    still: function (al, list, T, r, 화면) {
      var o = M.그릴것(al, T, r, 화면);
      return scene(Object.assign(o, { no: undefined, befores: undefined, afters: undefined, prev: list[r.i - 1], next: list[r.i + 1] }));
    }
  };
})();
