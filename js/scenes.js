/* 液晶の演出。状態 v を受け取って 640x280 に描くだけ */
(function (root) {
  'use strict';
  const A = root.Art, S = root.Slot, { W, H, FLOOR, text, box, ell, mouse, mouseHead, cat, catHead, milk, symbol, rays, water } = A;
  const NOTICE = { white: '#ffffff', blue: '#57aefc', purple: '#b07be0', yellow: '#ffd93b', pink: '#ff8fb1', red: '#ff3b30' };
  const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

  function steam(c, t, col, n, power) {
    for (let i = 0; i < n; i++) {
      const k = (t * .22 * power + i * .618) % 1, x = (i * 137) % W + Math.sin(t + i) * 14;
      c.globalAlpha = (1 - k) * .38 * Math.min(1, power);
      ell(c, x, H - 10 - k * 210, 22 + k * 40, 18 + k * 32, col);
    }
    c.globalAlpha = 1;
  }
  const band = (c, y, h, fill) => { c.fillStyle = fill; c.fillRect(0, y, W, h); };
  function pill(c, x, y, w, label, value, col = '#173a5e') {
    box(c, x, y, w, 34, 17, 'rgba(255,253,244,.94)', col, 3);
    text(c, label, x + 14, y + 18, 13, col, null, 0, 'left'); text(c, value, x + w - 14, y + 18, 20, '#c9252b', null, 0, 'right');
  }

  /* 湯温計: 連続成功でゲージが上がる */
  function thermo(c, x, y, heat, level, t) {
    const L = S.LEVELS[level], h = Math.min(heat, 4);
    box(c, x, y, 74, 196, 12, 'rgba(255,253,244,.95)', A.INK, 3);
    text(c, '次の成功', x + 37, y + 15, 12, '#6b4a35', null);
    for (let i = 0; i < 5; i++) {
      const yy = y + 170 - i * 31, on = i === h;
      box(c, x + 7, yy - 13, 60, 26, 7, on ? (Math.sin(t * 8) > 0 ? '#ff5a3c' : '#e0302c') : i < h ? '#ffb199' : '#e8e2d2');
      text(c, `+${L.gain[i]}G`, x + 37, yy, 16, on ? '#fff' : i < h ? '#b23a24' : '#9b917d', null);
    }
  }

  const K = {
    title(c, v) {
      A.STAGES.bath(c, v.t * 30, v.t);
      mouse(c, 320, 226, 1.25, { pose: 'cheer', face: 'happy', t: v.t }); water(c, 222, v.t);
      steam(c, v.t, '#fff', 14, 1); text(c, 'BIG中の7ビタで、湯上がりを伸ばせ！', 320, 36, 25, '#fff', '#173a5e', 7);
    },

    walk(c, v) {
      const rt = v.m.rt > 0, st = rt ? 'street' : v.stage;
      A.STAGES[st](c, v.scroll, v.t);
      const n = v.notice, sad = v.sadUntil > v.t;
      if (st === 'roten') steam(c, v.t, '#dfe4ff', 8, .8);
      if (n && n.col) steam(c, v.t - n.t0, NOTICE[n.col], 16, Math.min(1.6, (v.t - n.t0) * 5));
      mouse(c, 250, 258, 1.2, { pose: sad ? 'sad' : v.spinning ? 'walk' : n && n.item !== undefined ? 'cheer' : 'stand', face: n && n.item !== undefined && !v.spinning ? 'happy' : sad ? 'calm' : 'normal', t: v.t });
      if (n && n.item !== undefined) {                       // 図柄が降ってくる = 対応役のお知らせ
        const k = ease((v.t - n.t0) * 2.6); c.save(); c.translate(420, -40 + k * 190); c.rotate((1 - k) * 2); c.scale(1.15, 1.15);
        ell(c, 0, 0, 74, 44, 'rgba(255,255,255,.9)', NOTICE[n.col] || '#fff', 5); symbol(c, n.item); c.restore();
      }
      if (n && n.say) { box(c, 300, 104, 150, 46, 20, '#fff', A.INK, 3); text(c, n.say, 375, 128, 20, '#c9252b', null); }
      if (!rt && v.m.cz > 0) {
        band(c, 0, 40, 'rgba(20,90,80,.85)'); text(c, 'ほかほかチャンス', 20, 21, 20, '#fff', '#0b3a34', 5, 'left'); text(c, 'BIGで湯上がり+30G', 330, 21, 14, '#d5fff2', null);
        text(c, `残り ${v.m.cz}G`, 620, 21, 22, '#ffe14a', '#0b3a34', 5, 'right');
      }
      if (rt) {
        band(c, 0, 46, 'rgba(120,20,40,.82)'); text(c, '湯上がりタイム', 20, 24, 22, '#ffe08a', '#4a0d18', 5, 'left');
        text(c, '残り', 452, 25, 16, '#fff', null, 0, 'right'); text(c, String(v.m.rt), 540, 25, 36, '#fff', '#4a0d18', 7, 'right'); text(c, 'G', 552, 28, 20, '#ffe08a', null, 0, 'left');
        if (v.chain > 1) text(c, `${v.chain}連チャン中`, 320, 66, 18, '#fff', '#b3271e');
      }
    },

    battle(c, v) {
      if (v.battle.type === 'dash') { K.dash(c, v); return; }
      const b = v.battle, k = b.phase === 'fight' ? b.game / 3 : 1, hot = ['#4fc0c8', '#e58a4a', '#e2503a'][Math.min(2, b.game - 1)];
      A.STAGES.bath(c, 0, v.t);
      c.fillStyle = `rgba(226,60,30,${k * .28})`; c.fillRect(0, 0, W, H);
      const win = b.phase === 'win', lose = b.phase === 'lose', sh = b.phase === 'fight' ? Math.sin(v.t * 40) * k * 2 : 0;
      c.save(); c.translate(190 + sh, win ? 150 : lose ? 226 : 186); c.scale(1.75, 1.75); mouseHead(c, { heat: win ? .3 : k * .9, face: win ? 'happy' : lose ? 'dizzy' : b.game > 1 ? 'hot' : 'calm' }); c.restore();
      catHead(c, 450 - sh, win ? 232 : 182, 1.6, { heat: lose ? .3 : k * .9, face: win ? 'dizzy' : lose ? 'calm' : b.game > 1 ? 'hot' : 'calm' });
      water(c, 214, v.t * (1 + k * 2), hot, 'rgba(255,255,255,.7)'); steam(c, v.t, '#fff', 12, .7 + k);
      const col = { white: '#fff', red: '#ff5a43', gold: '#ffd23f' }[b.col];
      if (b.phase === 'fight') {
        band(c, 0, 50, 'rgba(20,30,50,.78)'); text(c, 'のぼせ我慢くらべ', 320, 26, 28, col, '#3a0d0d');
        for (let i = 0; i < 3; i++) ell(c, 570 + i * 22, 26, 8, 8, i < b.game ? '#ff5a43' : '#59657c', '#fff', 2);
        text(c, `${[42, 45, 48][b.game - 1]}℃`, 320, 128, 54, '#fff', '#b3271e', 10);
      } else text(c, win ? '勝った！' : 'のぼせた…', 320, 104, 58, win ? '#ffd23f' : '#cfe3ff', win ? '#a3151d' : '#24385e', 12);
    },

    /* 牛乳ダッシュ: 最後の1本をネコと取り合う */
    dash(c, v) {
      const b = v.battle, fight = b.phase === 'fight', win = b.phase === 'win';
      A.STAGES.locker(c, fight ? v.t * (260 + b.game * 130) : 296 * .9, v.t);
      if (fight) {
        for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(W - ((v.t * 1100 + i * 173) % (W + 160)), 60 + (i * 47) % 170, 90, 3); }
        const gap = [210, 160, 105][b.game - 1] + Math.sin(v.t * 3) * 12;
        cat(c, 400 - gap, 266, 1.25, { pose: 'walk', t: v.t, face: b.game > 2 ? 'hot' : 'calm' }); mouse(c, 420, 262, 1.2, { pose: 'walk', t: v.t, face: b.game > 2 ? 'hot' : 'normal' });
        band(c, 0, 50, 'rgba(60,24,10,.82)'); text(c, '牛乳ダッシュ', 320, 26, 28, { white: '#fff', red: '#ff5a43', gold: '#ffd23f' }[b.col], '#3a0d0d');
        for (let i = 0; i < 3; i++) ell(c, 570 + i * 22, 26, 8, 8, i < b.game ? '#ff5a43' : '#59657c', '#fff', 2);
        text(c, `あと${[30, 15, 5][b.game - 1]}m`, 540, 92, 40, '#fff', '#b3271e', 9);
      } else {
        cat(c, 450, 268, 1.35, { t: v.t, face: win ? 'dizzy' : 'happy', hold: !win }); mouse(c, 200, 264, 1.45, { t: v.t, pose: win ? 'stand' : 'sad', hold: win, face: win ? 'happy' : 'dizzy' });
        text(c, win ? '最後の1本ゲット！' : 'とられた…', 320, 66, 48, win ? '#ffd23f' : '#cfe3ff', win ? '#a3151d' : '#24385e', 12);
      }
    },

    confirm(c, v) {
      rays(c, v.t, '#e0302c', '#ff8a3c'); mouse(c, 110, 264, 1.5, { pose: 'cheer', face: 'happy', t: v.t });
      const s = 1 + Math.max(0, .5 - (v.t - v.t0) * 1.8);
      c.save(); c.translate(390, 92); c.scale(s, s); text(c, 'ボーナス確定', 0, 0, 56, '#ffe14a', '#6d0f18', 13); c.restore();
      c.save(); c.translate(300, 190); symbol(c, S.SEVEN); c.restore(); text(c, 'を狙え！', 440, 192, 42, '#fff', '#6d0f18', 10);
    },

    start(c, v) {
      const big = v.m.mode === 'BIG', s = 1 + Math.max(0, 1 - (v.t - v.t0) * 3);
      rays(c, v.t * 4, big ? '#d81f2a' : '#1d7f8a', big ? '#ffc93c' : '#5cc7c9');
      c.save(); c.translate(320, 130); c.scale(s, s); text(c, big ? 'BIG BONUS' : 'REG BONUS', 0, 0, 78, '#fff', '#3a0d18', 18); c.restore();
      text(c, big ? `湯かげん：${S.LEVELS[v.m.level].name}` : '牛乳で、ひとやすみ', 320, 218, 24, '#fff', '#3a0d18');
    },

    big(c, v) {
      const ot = v.by === 'mouse'; rays(c, v.t, ot ? '#f2842f' : '#1c4fc4', ot ? '#ffb03d' : '#3f86ee', 300, 200); water(c, 236, v.t);
      mouse(c, 300, 262, 1.45, { pose: 'cheer', face: 'happy', t: v.t });
      for (let i = 0; i < 6; i++) { const k = (v.t * .35 + i / 6) % 1; c.save(); c.translate(120 + i * 74, -30 + k * 320); c.rotate(v.t * 2 + i); c.scale(.55, .55); c.globalAlpha = .8; symbol(c, [S.BELL, S.MELON, S.CHERRY][i % 3]); c.restore(); }
      pill(c, 14, 12, 176, '獲得', `${v.m.paid}枚`); pill(c, 14, 54, 176, '湯上がり', `${S.RT_BASE + v.m.rtStock}G`);
      thermo(c, 552, 12, v.m.heat, v.m.level, v.t);
    },

    reg(c, v) {
      A.STAGES.locker(c, v.scroll, v.t); mouse(c, 300, 260, 1.45, { pose: v.spinning ? 'walk' : 'stand', face: 'happy', hold: true, t: v.t }); pill(c, 14, 12, 176, '獲得', `${v.m.paid}枚`);
    },

    cut(c, v) {
      const q = v.cut, k = ease((v.t - v.t0) * 4), L = S.LEVELS[v.m.level], last = q.last, all = q.targets.length === 3;
      rays(c, v.t * 2, last ? '#5a0d1d' : '#123a5e', last ? '#b3151f' : '#1f6b94');
      c.save(); c.translate((1 - k) * W, 0);
      A.path(c, 'M -20 44 L 660 18 V 190 L -20 216 Z', last ? '#ffcf3f' : '#fff7e0', A.INK, 5);
      c.save(); c.translate(112, 130); c.scale(2.3, 2.3); mouseHead(c, { face: q.judge ? (q.judge.ok ? 'happy' : 'dizzy') : 'normal', heat: Math.min(1, v.m.heat * .2) }); c.restore();
      text(c, last ? '湯上がり 一番勝負' : `湯かげんチャレンジ・${L.name}`, 400, 60, last ? 28 : 22, last ? '#b3151f' : '#173a5e', null);
      c.save(); c.translate(264, 126); c.scale(q.sym === S.MOUSE ? .8 : 1.1, q.sym === S.MOUSE ? .8 : 1.1); symbol(c, q.sym); c.restore();
      text(c, all ? '全リール中段へ' : q.run ? '3連を枠いっぱいに' : `${q.targets.map(r => '左中右'[r]).join('・')}リール中段へ`, 330, 108, 27, '#c9252b', null, 0, 'left');
      text(c, q.win === 1 ? 'ビタ押し！' : `${q.win}コマ以内！`, 330, 148, 34, '#c9252b', null, 0, 'left');
      c.restore();
      if (!q.judge) S.LEVELS.forEach((l, i) => {               // 難易度の選択 (1・2・3キー、タップでも)
        const on = i === v.m.level, x = 14 + i * 206, g = last ? l.last : l.gain[Math.min(v.m.heat, 4)];
        box(c, x, 226, 200, 46, 10, on ? '#e0302c' : 'rgba(255,253,244,.9)', on ? '#ffe14a' : A.INK, on ? 5 : 3);
        text(c, `${i + 1} ${l.name}`, x + 12, 250, 20, on ? '#fff' : '#6b4a35', null, 0, 'left'); text(c, `+${g}G`, x + 190, 250, 22, on ? '#ffe14a' : '#c9252b', null, 0, 'right');
      });
      else {
        const j = q.judge, s = 1 + Math.max(0, .6 - (v.t - j.t0) * 3);
        c.fillStyle = 'rgba(10,16,30,.74)'; c.fillRect(0, 0, W, H);
        c.save(); c.translate(320, 112); c.scale(s, s); text(c, j.ok ? (j.gain ? `+${j.gain}G` : '成功！') : j.near ? 'おしい！' : 'はずれ', 0, 0, j.ok ? 92 : 64, j.ok ? '#ffe14a' : '#cfe3ff', j.ok ? '#a3151d' : '#24385e', 18); c.restore();
        text(c, j.msg, 320, 188, 24, '#fff', '#10182a');
        if (j.ok && j.heat > 1) text(c, `${j.heat}連続成功`, 320, 226, 26, '#ff9a6b', '#3a0d18');
      }
    },

    end(c, v) {
      const e = v.end, big = e.mode === 'BIG'; A.STAGES.roten(c, v.t * 14, v.t); water(c, 228, v.t, '#4b7fae', '#b9d8f0');
      c.save(); c.translate(110, 214); c.scale(1.6, 1.6); mouseHead(c, { face: 'calm', heat: .3 }); c.restore(); steam(c, v.t, '#fff', 8, .8);
      box(c, 216, 26, 396, 196, 14, 'rgba(255,253,244,.96)', A.INK, 4); text(c, `${e.mode} 終了`, 414, 54, 22, '#6b4a35', null);
      if (big) {
        text(c, `${e.paid}枚 獲得`, 414, 92, 32, '#173a5e', null); text(c, `チャレンジ ${e.hits} / ${e.tries} 成功`, 414, 130, 20, '#6b4a35', null);
        text(c, `湯上がりタイム ${e.rt}G`, 414, 180, 34, '#c9252b', null);
      } else {
        text(c, `${e.paid}枚 獲得`, 350, 112, 28, '#173a5e', null); text(c, 'ほかほかチャンス突入', 350, 160, 18, '#1d7f5a', null);
        const f = e.fuda; box(c, 490, 76, 88, 128, 10, f.col, A.INK, 4); ell(c, 534, 90, 5, 5, A.INK); text(c, f.ch, 534, 146, 50, '#2d1a12', null);
      }
    },
  };

  root.Scenes = { draw(c, v) { c.save(); c.clearRect(0, 0, W, H); K[v.kind](c, v); if (v.flash > 0) { c.fillStyle = `rgba(255,255,255,${v.flash})`; c.fillRect(0, 0, W, H); } c.restore(); } };
})(window);
