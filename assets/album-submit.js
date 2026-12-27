// 「내 미디어」 신청: 꾸미기 값 → 접수에 보낼 album 명세 · 길이 · 가격. (본부 n8n/src_앨범/접수_앨범.js 와 같은 규칙)
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./shared/album-model.js'));
  else root.RWAlbumSubmit = factory(root.RWAlbumModel);
})(this, function (M) {
  'use strict';
  // 드라이브 영상은 화면에서는 작은 그림이지만 서버에서는 영상이다. 길이 계산에는 영상으로 센다
  var 영상인가 = function (it) { return !!(it.video || it.isVideo); };
  var 길이용 = function (list) { return list.map(function (it) { return it.isVideo ? Object.assign({}, it, { video: true, dur: it.dsec || 0 }) : it; }); };
  var 총초 = function (al, list, sec) { return M.시간표(al, 길이용(list), sec).total; };
  var 가격 = function (초, cfg) { var 분 = Math.round(초 / 60 * 1000) / 1000; return Math.max(1, Math.round(cfg.base + 분 * cfg.perMin)); };

  // list = 쓸 자료(영상에 나오는 순서). 주소(u)·드라이브 번호(f)는 올린 뒤 값이어야 한다
  function 명세(al, list, sec, color) {
    var 번호 = {}; list.forEach(function (it, n) { 번호[it.id] = n; });
    var 합침 = function (auto, own) {   // 서버는 v 를 「직접 고른 값」으로 읽는다
      var v = Object.assign({}, auto, own);
      ['t', 'c'].forEach(function (k) { if ((auto && auto[k]) || (own && own[k])) v[k] = Object.assign({}, auto && auto[k], own && own[k]); });
      return v;
    };
    var 자리 = function (p) {
      return (p || []).filter(function (x) { return 번호[x.i] !== undefined; }).map(function (x) {
        var o = Object.assign({}, x, { i: 번호[x.i] }); delete o.원;
        if (o.s === undefined || o.s === null) { o.s = 0; delete o.h; }   // 손으로 놓은 사진: 칸 번호는 그림에 쓰이지 않지만 서버가 요구한다
        return o;
      });
    };
    var 덧 = function (a) { return (a || []).map(function (x) { var o = Object.assign({}, x); delete o.id; return o; }); };
    var 장면 = function (e) {
      var o = { p: 자리(e.p), v: 합침(e.auto, e.own) };
      if (e.pos) o.pos = e.pos;
      if (e.add && e.add.length) o.add = 덧(e.add);
      return o;
    };
    var tl = [];
    al.tl.forEach(function (e) {
      if (e.k === 'ch') { if (e.tx.trim()) tl.push({ k: 'ch', tx: e.tx }); return; }
      var o = 장면(e);
      if (e.p.length && !o.p.length) return;   // 빼 둔 사진만 있는 장면
      tl.push(Object.assign({ k: 'sc', tt: e.tt, ct: e.ct }, o));
    });
    var card = {};
    ['start', 'end'].forEach(function (k) { var e = al.card && al.card[k]; if (e) card[k] = 장면(e); });
    return {
      src: list.map(function (it) {
        var o = { k: 영상인가(it) ? 'video' : 'image', w: Math.round(it.isVideo ? it.dw : it.w) || 0, h: Math.round(it.isVideo ? it.dh : it.h) || 0 };
        if (o.k === 'video') o.d = Math.round((it.isVideo ? it.dsec : it.dur) * 10) / 10;
        if (it.src === 'drive') o.f = it.fid; else o.u = it.up && it.up.u;
        return o;
      }),
      tl: tl, card: card, all: al.all, title: al.title || '', ending: al.ending || '', sub: al.sub || '', sec: sec, color: color
    };
  }
  return { 명세: 명세, 총초: 총초, 가격: 가격, 영상인가: 영상인가 };
});
