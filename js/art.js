/* 絵はすべてコードで描く(画像ファイルなし) */
(function (root) {
  'use strict';
  const S = root.Slot, TAU = Math.PI * 2;
  const FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Yu Gothic UI","Meiryo",sans-serif';
  const INK = '#2d1a12';

  const ell = (c, x, y, rx, ry, fill, stroke, lw = 3, rot = 0) => {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  };
  const box = (c, x, y, w, h, r, fill, stroke, lw = 3) => {
    c.beginPath(); c.roundRect(x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
  };
  const path = (c, d, fill, stroke, lw = 3) => {
    const p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(p); }
  };
  function text(c, s, x, y, size, fill = '#fff', stroke = INK, lw = size / 5, align = 'center') {
    c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeText(s, x, y); }
    c.fillStyle = fill; c.fillText(s, x, y);
  }

  /* ---- ネズミ「ちゅう吉」 原点=足もと中央、身長およそ110 ---- */
  const FUR = '#f0bd74', CREAM = '#fff4df', PINK = '#f29a94', HAPPI = '#2c8a68';
  function mouseHead(c, o = {}) {
    const { face = 'normal', look = 0, heat = 0, towel = true } = o;
    const fur = heat > 0 ? mix(FUR, '#e8563c', heat * 0.6) : FUR;
    for (const s of [-1, 1]) { ell(c, s * 26, -19, 15, 15, fur, INK); ell(c, s * 26, -18, 8.5, 9, PINK); }
    path(c, 'M -31 2 C -31 -18 -17 -25 0 -25 C 17 -25 31 -18 31 2 C 31 17 16 24 0 24 C -16 24 -31 17 -31 2 Z', fur, INK);
    ell(c, look * 5, 11, 17, 11, CREAM);
    ell(c, -20 + look * 4, 8, 5.5, 4, 'rgba(240,100,90,.55)'); ell(c, 20 + look * 4, 8, 5.5, 4, 'rgba(240,100,90,.55)');
    const dx = look * 5; c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round';
    for (const s of [-1, 1]) {
      const x = s * 13 + dx;
      if (face === 'happy') { c.beginPath(); c.arc(x, 0, 5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else if (face === 'dizzy') { c.beginPath(); c.moveTo(x - 4, -6); c.lineTo(x + 4, 2); c.moveTo(x + 4, -6); c.lineTo(x - 4, 2); c.stroke(); }
      else if (face === 'hot') { c.beginPath(); c.moveTo(x - 5 * s, -6); c.lineTo(x + 3 * s, -2); c.lineTo(x - 5 * s, 2); c.stroke(); }
      else if (face === 'calm') { c.beginPath(); c.arc(x, -4, 5, Math.PI * .1, Math.PI * .9); c.stroke(); }
      else { ell(c, x, -2, 3.6, 4.4, INK); ell(c, x + 1.2, -3.6, 1.4, 1.4, '#fff'); }
    }
    ell(c, dx, 5, 4.6, 3.6, '#d9605c', INK, 2);
    c.lineWidth = 2.4; c.beginPath();
    if (face === 'dizzy' || face === 'hot') { c.moveTo(dx - 7, 15); c.quadraticCurveTo(dx - 3, 11, dx, 15); c.quadraticCurveTo(dx + 3, 19, dx + 7, 15); c.stroke(); }
    else if (face === 'happy') { c.moveTo(dx - 7, 12); c.quadraticCurveTo(dx, 23, dx + 7, 12); c.closePath(); c.fillStyle = '#c93a34'; c.fill(); c.stroke(); }
    else { c.moveTo(dx - 5, 13); c.quadraticCurveTo(dx, 17, dx + 5, 13); c.stroke(); }
    c.lineWidth = 1.4; c.beginPath();
    for (const s of [-1, 1]) { c.moveTo(dx + s * 15, 9); c.lineTo(dx + s * 34, 5); c.moveTo(dx + s * 15, 12); c.lineTo(dx + s * 33, 14); } c.stroke();
    if (towel) { c.save(); c.translate(0, -26); c.rotate(-0.06); box(c, -14, -6, 28, 11, 4, '#fff', INK, 2.6); c.fillStyle = '#d4483a'; c.fillRect(-7, -4.6, 4, 8.4); c.fillRect(4, -4.6, 3, 8.4); c.restore(); }
  }

  function mouse(c, x, y, sc, o = {}) {
    const { pose = 'stand', t = 0, hold = null, flip = false } = o;
    c.save(); c.translate(x, y); c.scale(flip ? -sc : sc, sc);
    const w = pose === 'walk' ? Math.sin(t * 13) : 0;
    const bob = pose === 'walk' ? Math.abs(w) * 4 : pose === 'cheer' ? Math.abs(Math.sin(t * 8)) * 12 : Math.sin(t * 2.5);
    c.translate(0, -bob);
    const tail = `M -14 -12 C -40 -6 -60 -14 -56 ${-34 + w * 6} C -53 ${-50 + w * 6} -36 ${-46 + w * 4} -42 ${-34 + w * 4}`;
    path(c, tail, null, INK, 9); path(c, tail, null, PINK, 4.5);
    ell(c, -10 + w * 8, -3 - Math.max(0, w) * 5, 11, 6, FUR, INK); ell(c, 10 - w * 8, -3 - Math.max(0, -w) * 5, 11, 6, FUR, INK);
    path(c, 'M -23 -10 C -30 -36 -20 -62 0 -62 C 20 -62 30 -36 23 -10 C 14 0 -14 0 -23 -10 Z', FUR, INK);
    path(c, 'M -25 -20 C -28 -42 -19 -61 -8 -61 L 0 -40 L 8 -61 C 19 -61 28 -42 25 -20 C 10 -13 -10 -13 -25 -20 Z', HAPPI, INK);
    path(c, 'M -9 -60 L 0 -38 L 9 -60 M 0 -38 V -16', null, '#fff', 4);
    const arm = (s, ax, ay) => { const d = `M ${s * 17} -48 Q ${s * 31} ${(-48 + ay) / 2 - 8} ${ax} ${ay}`; path(c, d, null, INK, 16); path(c, d, null, HAPPI, 10.5); ell(c, ax, ay, 6, 6, FUR, INK, 2.6); };
    if (pose === 'cheer') { arm(-1, -38, -86); arm(1, 38, -86); }
    else if (hold) { arm(-1, 0, -36); arm(1, 18, -34); }
    else if (pose === 'sad') { arm(-1, -21, -20); arm(1, 21, -20); }
    else { arm(-1, -25 - w * 9, -28); arm(1, 25 - w * 9, -28); }
    if (hold) { c.save(); c.translate(12, -44); c.scale(.36, .36); milk(c); c.restore(); }
    c.save(); c.translate(0, -78); if (pose === 'cheer') c.rotate(Math.sin(t * 8) * .09); if (pose === 'sad') c.translate(0, 5);
    mouseHead(c, { look: pose === 'walk' ? 1 : 0, ...o }); c.restore();
    c.restore();
  }

  /* ---- ネコ「番頭のごろ兵衛」 大きな灰色のトラ猫 ---- */
  const GREY = '#8c9bb0', DARK = '#596a82';
  function catHead(c, x, y, sc, o = {}) {
    const { face = 'calm', heat = 0, flip = false } = o;
    const fur = mix(GREY, '#e0523a', heat * 0.6);
    c.save(); c.translate(x, y); c.scale(flip ? -sc : sc, sc);
    path(c, 'M -38 -10 L -35 -42 L -12 -28 Z', fur, INK); path(c, 'M 38 -10 L 35 -42 L 12 -28 Z', fur, INK);
    path(c, 'M -32 -20 L -31 -34 L -20 -27 Z', PINK); path(c, 'M 32 -20 L 31 -34 L 20 -27 Z', PINK);
    ell(c, 0, 0, 45, 30, fur, INK);
    path(c, 'M -43 -2 h 11 M -41 8 h 9 M 43 -2 h -11 M 41 8 h -9', null, DARK, 4.5);
    ell(c, -9, 12, 13, 10, '#f3f1ea'); ell(c, 9, 12, 13, 10, '#f3f1ea');
    path(c, 'M -37 -16 Q 0 -30 37 -16', null, INK, 12); path(c, 'M -37 -16 Q 0 -30 37 -16', null, '#8757b8', 7);   // ねじり鉢巻き
    path(c, 'M -24 -22 l 6 5 M -8 -25 l 5 6 M 8 -25 l 5 6 M 22 -22 l 6 5', null, '#e6d5f7', 2.5);
    for (const s of [-1, 1]) {
      if (face === 'dizzy') path(c, `M ${s * 18 - 5} -6 l 9 9 m 0 -9 l -9 9`, null, INK, 3.2);
      else if (face === 'hot') path(c, `M ${s * 24} -6 L ${s * 13} -1 L ${s * 24} 4`, null, INK, 3.2);
      else if (face === 'happy') path(c, `M ${s * 18 - 7} 2 q 7 -9 14 0`, null, INK, 3.2);
      else { path(c, `M ${s * 18 - 8} -3 h 16`, null, INK, 3.6); ell(c, s * 18, 0, 3, 3.4, INK); }
    }
    path(c, 'M -5 4 h 10 l -5 5 Z', '#4a3236', INK, 2);
    path(c, face === 'dizzy' || face === 'hot' ? 'M -9 18 q 4 -5 9 0 t 9 0' : 'M -11 13 q 6 7 11 0 q 5 7 11 0', null, INK, 2.6);
    path(c, 'M -20 11 L -48 8 M -20 15 L -46 20 M 20 11 L 48 8 M 20 15 L 46 20', null, INK, 1.5);
    c.restore();
  }
  function cat(c, x, y, sc, o = {}) {
    const { t = 0, pose = 'stand', hold = false } = o, w = pose === 'walk' ? Math.sin(t * 10) : 0;
    c.save(); c.translate(x, y - Math.abs(w) * 4); c.scale(sc, sc);
    const tail = `M -26 -18 C -58 -14 -64 -50 ${-50 + w * 5} -66`; path(c, tail, null, INK, 17); path(c, tail, null, GREY, 11);
    ell(c, -15 + w * 10, -4, 14, 7, GREY, INK); ell(c, 15 - w * 10, -4, 14, 7, GREY, INK);
    path(c, 'M -33 -12 C -42 -48 -28 -74 0 -74 C 28 -74 42 -48 33 -12 C 18 0 -18 0 -33 -12 Z', GREY, INK);
    box(c, -22, -54, 44, 44, 7, '#34437c', INK); text(c, '番', 0, -32, 24, '#fff', null);
    for (const s of [-1, 1]) { const d = hold ? `M ${s * 28} -52 Q ${s * 46} -70 ${s * 12} -86` : `M ${s * 28} -52 Q ${s * 48} ${-44 + w * 6} ${s * 40 + w * 8} -26`; path(c, d, null, INK, 18); path(c, d, null, GREY, 12); }
    catHead(c, 0, -92, .92, o);
    if (hold) { c.save(); c.translate(40, -98); c.rotate(.25); c.scale(.55, .55); milk(c); c.restore(); }
    c.restore();
  }

  function milk(c) {
    path(c, 'M -11 -27 H 11 V -16 C 11 -9 20 -7 20 3 V 26 Q 20 32 14 32 H -14 Q -20 32 -20 26 V 3 C -20 -7 -11 -9 -11 -16 Z', '#fffdf6', INK, 3.5);
    box(c, -14, -34, 28, 9, 4, '#8a4fb0', INK, 3); box(c, -18, 4, 36, 17, 0, '#8a4fb0'); text(c, '牛乳', 0, 13, 14, '#fff', null);
  }

  function mix(a, b, k) {
    const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b);
    return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
  }

  /* ---- リール図柄 中心原点、だいたい 150x70 に収まる ---- */
  function symbol(c, id) {
    c.save();
    if (id === S.SEVEN) {
      const d = 'M -44 -28 H -24 V -21 C -10 -33 10 -20 24 -28 H 46 C 40 -10 20 2 18 32 H -16 C -16 12 0 -2 12 -11 C 0 -6 -14 -14 -24 -6 V 2 H -44 Z';
      path(c, d, null, INK, 12); path(c, d, null, '#fff', 7);
      const g = c.createLinearGradient(0, -30, 0, 32); g.addColorStop(0, '#5fa4ff'); g.addColorStop(.5, '#1f55d6'); g.addColorStop(1, '#102a86'); path(c, d, g);
      c.save(); c.clip(new Path2D(d)); for (let i = 0; i < 9; i++) path(c, `M ${-44 + i * 13} 34 l 26 -66`, null, 'rgba(190,220,255,.34)', 3.5); c.restore();
    } else if (id === S.MOUSE) {                        // 湯ぶねのふちから顔を出すネズミ
      for (const q of [-1, 1]) { path(c, `M ${q * 26} 22 Q ${q * 44} 4 ${q * 60} 14`, null, INK, 17); path(c, `M ${q * 26} 22 Q ${q * 44} 4 ${q * 60} 14`, null, HAPPI, 11); ell(c, q * 62, 15, 8, 8, FUR, INK, 3); }
      c.translate(0, 8); c.scale(1.2, 1.08); mouseHead(c, { face: 'happy' });
    } else if (id === S.BAR) {
      box(c, -62, -27, 124, 54, 4, '#fff', INK, 4); box(c, -55, -20, 110, 40, 2, '#23222b', INK, 3);
      c.font = `900 34px "Arial Black","Helvetica Neue",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.strokeStyle = '#d4282d'; c.lineWidth = 6; c.strokeText('BAR', 0, 2); c.fillStyle = '#fff'; c.fillText('BAR', 0, 2);
    } else if (id === S.BELL) {
      ell(c, 6, 27, 9, 7, '#e39a12', INK, 3.5); ell(c, 0, -28, 9, 7, '#ffd836', INK, 3.5);
      const g = c.createLinearGradient(-40, 0, 40, 0); g.addColorStop(0, '#ffe96b'); g.addColorStop(.45, '#ffd21f'); g.addColorStop(1, '#eda20f');
      path(c, 'M -20 -25 C -10 -31 10 -31 20 -25 C 27 -8 27 8 44 21 Q 0 33 -44 21 C -27 8 -27 -8 -20 -25 Z', g, INK, 3.5);
      path(c, 'M -20 -17 Q 0 -11 20 -17 M -33 12 Q 0 22 33 12', null, '#b5750a', 3); path(c, 'M -15 -8 Q -15 1 -20 7', null, 'rgba(255,255,255,.9)', 5);
    } else if (id === S.REP) {
      ell(c, 0, 0, 54, 28, '#fff', INK, 4); ell(c, 0, 0, 46, 21, '#8fd0fb');
      c.font = '900 28px "Arial Rounded MT Bold","Helvetica Neue",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeText('REP', 0, 2); c.fillStyle = '#1b62c9'; c.fillText('REP', 0, 2);
    } else if (id === S.MELON) {
      const d = 'M 18 -29 C -14 -34 -42 -18 -48 0 C -42 18 -14 34 18 29 Z'; path(c, d, '#3fae55', INK, 3.5);
      c.save(); c.clip(new Path2D(d)); path(c, 'M -50 -4 l 9 -8 l 8 8 l 9 -11 l 9 9 l 9 -12 l 9 9 l 12 -11 M -46 13 l 9 -8 l 8 9 l 9 -9 l 9 11 l 9 -9 l 9 11 l 12 -9', null, '#155f2c', 6); c.restore();
      ell(c, 20, 0, 22, 30, '#e9f7cf', INK, 3.5); ell(c, 20, 0, 16, 24, '#f0473f');
      for (const [x, y] of [[14, -11], [25, -12], [19, -1], [12, 8], [27, 6], [20, 14]]) ell(c, x, y, 1.8, 3, INK);
    } else if (id === S.CHERRY) {
      path(c, 'M -20 2 Q -14 -16 0 -27 M 12 8 Q 8 -12 0 -27 M -4 -4 Q -4 -16 0 -27', null, INK, 7); path(c, 'M -20 2 Q -14 -16 0 -27 M 12 8 Q 8 -12 0 -27', null, '#7a9a3a', 3);
      path(c, 'M 2 -27 C 18 -38 44 -30 54 -10 C 34 -4 12 -8 2 -27 Z', '#4dbb62', INK, 3.5); path(c, 'M 6 -26 Q 28 -22 46 -12 M 20 -23 l 6 -7 M 31 -18 l 8 -6 M 22 -20 l 2 8', null, '#1f7a38', 2.5);
      for (const [x, y, r] of [[-6, 0, 12], [-22, 13, 14], [10, 15, 15]]) { ell(c, x, y, r, r, '#e32b35', INK, 3.5); ell(c, x - r * .35, y - r * .35, r * .26, r * .2, '#fff'); }
    }
    c.restore();
  }

  /* リールの7: 枠なし・幅いっぱい。上下のマスに少しはみ出す大きさで、白と金のフチをつける */
  function bigSeven(c, w, h, im) {
    if (!im) { c.save(); c.translate(w / 2, h / 2); c.scale(w / 106, h / 78); symbol(c, S.SEVEN); c.restore(); return; }
    const tint = (col, op) => { const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const g = k.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = op; g.fillStyle = col; g.fillRect(0, 0, k.width, k.height); return k; };
    const ring = (k, r) => { for (let i = 0; i < 24; i++) c.drawImage(k, 11 + Math.cos(i / 24 * TAU) * r, 11 + Math.sin(i / 24 * TAU) * r, w - 22, h - 22); };
    c.imageSmoothingQuality = 'high'; ring(tint('#e0202b', 'source-in'), 9); ring(tint('#ffd23f', 'source-in'), 6.5); ring(tint('#fff', 'source-in'), 2.5);
    c.drawImage(tint('rgba(0,70,235,.62)', 'source-atop'), 11, 11, w - 22, h - 22);
  }

  /* ---- 背景 640x280 ---- */
  const W = 640, H = 280, FLOOR = 222;
  const repeat = (scroll, span, fn) => { const s = ((scroll % span) + span) % span; for (let x = -s; x < W + span; x += span) fn(x, Math.round((x + scroll) / span)); };
  const grad = (c, y0, y1, ...cs) => { const g = c.createLinearGradient(0, y0, 0, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };

  function tiles(c, y0, y1, size, fill, line, scroll) {
    c.fillStyle = fill; c.fillRect(0, y0, W, y1 - y0); c.strokeStyle = line; c.lineWidth = 1.5; c.beginPath();
    for (let y = y0; y <= y1; y += size) { c.moveTo(0, y); c.lineTo(W, y); }
    repeat(scroll, size, x => { c.moveTo(x, y0); c.lineTo(x, y1); }); c.stroke();
  }
  function slantFloor(c, scroll, a, b) {
    c.fillStyle = a; c.fillRect(0, FLOOR, W, H - FLOOR); c.strokeStyle = b; c.lineWidth = 2; c.beginPath();
    repeat(scroll, 54, x => { c.moveTo(x, FLOOR); c.lineTo(x - 40, H); }); c.moveTo(0, FLOOR + 22); c.lineTo(W, FLOOR + 22); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, FLOOR, W, 5);
  }

  const STAGES = {
    bath(c, s) {
      tiles(c, 0, FLOOR, 26, '#d3ece6', '#b3d8d1', s * .6);
      repeat(s * .6, 520, x => {
        box(c, x + 20, 14, 300, 118, 4, grad(c, 14, 132, '#7cc4ea', '#d8f0f7'), '#7a5230', 6);
        c.save(); c.beginPath(); c.rect(x + 23, 17, 294, 112); c.clip();
        ell(c, x + 272, 44, 17, 17, '#ff7a4d');
        path(c, `M ${x + 50} 104 L ${x + 128} 44 q 10 -6 20 0 L ${x + 226} 104 Z`, '#4672b4');
        path(c, `M ${x + 108} 60 L ${x + 128} 44 q 10 -6 20 0 L ${x + 168} 60 l -11 8 l -10 -7 l -9 9 l -10 -9 l -9 6 Z`, '#fff');
        c.fillStyle = '#2f9aa8'; c.fillRect(x + 20, 102, 300, 30);
        for (let i = 0; i < 9; i++) path(c, `M ${x + 30 + i * 34} ${112 + i % 2 * 8} q 8 -6 16 0`, null, '#bfeef0', 2.5);
        path(c, `M ${x + 18} 104 q 24 -26 52 -2 Z`, '#2f7d4d'); path(c, `M ${x + 242} 104 q 40 -30 84 0 Z`, '#2f7d4d'); c.restore();
        for (const k of [372, 448]) {
          box(c, x + k, 70, 52, 66, 6, grad(c, 70, 136, '#eefafc', '#b5d6de'), '#8aa7ad', 3); path(c, `M ${x + k + 10} 122 l 26 -38`, null, 'rgba(255,255,255,.9)', 5);
          path(c, `M ${x + k + 26} 152 v 12 h 14 v 10`, null, '#75868b', 6); ell(c, x + k + 16, 152, 5, 5, '#d8453a'); ell(c, x + k + 36, 152, 5, 5, '#3a78d8');
        }
      });
      c.fillStyle = '#1e7f86'; c.fillRect(0, 186, W, 10); slantFloor(c, s, '#7cb9b6', '#63a3a0');
    },
    locker(c, s) {
      c.fillStyle = grad(c, 0, FLOOR, '#f7cf93', '#e39d5c'); c.fillRect(0, 0, W, FLOOR);
      repeat(s * .6, 480, x => {
        for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
          box(c, x + 16 + i * 50, 26 + j * 42, 46, 38, 3, (i * 3 + j) % 4 ? '#b9763c' : '#a96831', '#6f3f1d', 2.5);
          text(c, 'いろはにほへとちりぬるをわかよたれそつね'[i + j * 5], x + 33 + i * 50, 44 + j * 42, 15, '#ffe9bf', null); ell(c, x + 52 + i * 50, 46 + j * 42, 3, 3, '#f1c44b');
        }
        box(c, x + 296, 40, 150, 74, 4, '#fff6dd', '#6f3f1d', 4); text(c, 'お風呂あがりに', x + 371, 60, 14, '#8a4fb0', null); text(c, '牛乳', x + 371, 88, 28, '#8a4fb0', null);
        box(c, x + 302, 132, 140, 78, 6, '#e8f5f7', '#57727a', 4);
        for (let i = 0; i < 6; i++) { c.save(); c.translate(x + 322 + i * 20, 178); c.scale(.46, .78); milk(c); c.restore(); }
      });
      slantFloor(c, s, '#c98b4d', '#a66c35');
    },
    roten(c, s, t) {
      c.fillStyle = grad(c, 0, 200, '#111a44', '#33407e', '#8f5a8f'); c.fillRect(0, 0, W, FLOOR);
      for (let i = 0; i < 40; i++) ell(c, (i * 97) % W, (i * 53) % 120, 1.4, 1.4, `rgba(255,255,255,${.35 + .5 * Math.abs(Math.sin(t * 1.4 + i))})`);
      ell(c, 516, 58, 30, 30, '#ffeeb0'); ell(c, 505, 52, 25, 25, 'rgba(255,255,255,.35)');
      repeat(s * .25, 400, x => path(c, `M ${x - 20} 178 L ${x + 110} 84 L ${x + 210} 160 L ${x + 290} 104 L ${x + 420} 178 Z`, '#1c2450'));
      repeat(s * .6, 22, x => box(c, x, 122, 19, 92, 5, '#b59a4c', '#5e4d20', 2)); c.fillStyle = '#5e4d20'; c.fillRect(0, 140, W, 6); c.fillRect(0, 190, W, 6);
      repeat(s * .8, 320, x => {
        path(c, `M ${x + 60} 222 V 128`, null, '#4a2c1a', 7); box(c, x + 36, 92, 48, 46, 8, '#ffcf6b', '#7c2d1a', 4); ell(c, x + 60, 115, 60, 52, 'rgba(255,200,90,.14)'); text(c, '湯', x + 60, 116, 24, '#b3271e', null);
        path(c, `M ${x + 160} 224 q 4 -44 46 -40 q 44 -6 54 40 Z`, '#5b617c', INK, 3); path(c, `M ${x + 168} 200 q 22 -20 42 -14`, null, '#8b92b0', 4);
      });
      slantFloor(c, s, '#4b5272', '#363c58');
    },
    street(c, s, t) {
      c.fillStyle = grad(c, 0, 200, '#3a2a6a', '#d8577a', '#ffb565'); c.fillRect(0, 0, W, FLOOR);
      repeat(s * .25, 300, x => { path(c, `M ${x} 190 V 110 h 60 v -30 h 70 v 44 h 60 v -24 h 70 V 190 Z`, '#57306e'); });
      repeat(s * .7, 420, (x, n) => {
        box(c, x + 10, 78, 180, 144, 2, '#7a4427', INK, 3); path(c, `M ${x - 4} 80 L ${x + 24} 46 H ${x + 176} L ${x + 204} 80 Z`, '#3c4a63', INK, 3);
        box(c, x + 30, 128, 140, 90, 2, '#ffe6a6', INK, 3);
        const kind = ['ラムネ', 'だんご', 'おでん'][((n % 3) + 3) % 3];
        for (let i = 0; i < 3; i++) { box(c, x + 34 + i * 44, 108, 43, 36, 2, '#b3271e', INK, 2.5); text(c, kind[i], x + 55 + i * 44, 126, 24, '#fff', null); }
        path(c, `M ${x + 260} 222 V 70 h 40`, null, '#3b2417', 7); const sw = Math.sin(t * 2 + n) * 3;
        ell(c, x + 300 + sw, 100, 17, 22, '#ff6a3d', INK, 3); ell(c, x + 300 + sw, 100, 46, 50, 'rgba(255,170,80,.18)');
      });
      slantFloor(c, s, '#9b6a6a', '#7e5055');
    },
  };

  const rays = (c, t, a, b, cx = W / 2, cy = 150) => {
    c.fillStyle = a; c.fillRect(0, 0, W, H); c.fillStyle = b;
    for (let i = 0; i < 12; i++) { const q = i / 12 * TAU + t * .25; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, 460, q, q + TAU / 24); c.fill(); }
  };
  function water(c, y, t, col = '#4fc0c8', hi = '#b9f0ef') {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, y + Math.sin(x * .03 + t * 2.2) * 4); c.lineTo(W, H); c.fill();
    for (let i = 0; i < 12; i++) path(c, `M ${(i * 61 + t * 12) % (W + 40) - 20} ${y + 18 + (i * 29) % 46} q 9 -6 18 0`, null, hi, 3);
  }

  root.Art = { W, H, FLOOR, FONT, INK, TAU, ell, box, path, text, mouse, mouseHead, catHead, cat, milk, symbol, bigSeven, STAGES, rays, water, mix, grad };
})(window);
