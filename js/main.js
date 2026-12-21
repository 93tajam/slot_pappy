/* 進行・操作・表示 */
(function () {
  'use strict';
  const { Machine, N, SEVEN, MOUSE, BAR, BELL, REP, MELON, CHERRY, LEVELS, LINES, mod } = Slot;
  const $ = id => document.getElementById(id), rnd = Math.random, pick = a => a[rnd() * a.length | 0];
  const KEY = 'yukemuri-nezumi-v1', OLD = 'yukemuri-kawauso-v1';

  /* ---- セーブ ---- */
  const fresh = () => ({ medals: 0, lent: 0, games: 0, total: 0, big: 0, reg: 0, hist: [], diff: [0], chain: 0, tries: 0, hits: 0, setSel: 0, setting: 1 + (rnd() * 6 | 0), m: null, announced: false, by: 'seven' });
  const save = Object.assign(fresh(), { opts: { vol: .5, speed: 28, comp: 0, assist: true, level: 0, skin: 'hand' }, stamps: {}, streak: 0 });
  try { const o = JSON.parse(localStorage.getItem(KEY) || (localStorage.getItem(OLD) || 'null').replace(/"otter"/g, '"mouse"')); if (o) { Object.assign(save, o, { opts: Object.assign(save.opts, o.opts) }); } } catch (e) { /* 保存できない環境でも遊べる */ }
  const M = new Machine({ setting: save.setting, level: save.opts.level });
  const MKEYS = ['mode', 'held', 'rt', 'cz', 'czHit', 'paid', 'rtStock', 'heat', 'tries', 'hits', 'freeSpin', 'pos'];
  if (save.m) for (const k of MKEYS) if (k in save.m) M[k] = save.m[k];
  function store() { save.m = {}; for (const k of MKEYS) save.m[k] = M[k]; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* 同上 */ } }
  delete save.prac;
  const net = () => save.medals - save.lent;

  /* ---- 画面の状態 ---- */
  const v = { t: 0, t0: 0, kind: 'title', stage: 'bath', scroll: 0, spinning: false, notice: null, battle: null, cut: null, end: null, flash: 0, sadUntil: 0, chain: save.chain, by: save.by, m: M };
  const show = (kind, extra) => { Object.assign(v, extra); if (v.kind !== kind) v.t0 = v.t; v.kind = kind; };
  const reels = [0, 1, 2].map(i => ({ pos: M.pos[i], v: 0, st: 'stop', target: 0, at: 0, bounce: 1 }));
  let dark = 0, stops = 0, phase = 'title', busy = 0, flag = null, auto = false, autoAt = 0, payShown = 0, payTo = 0, win = null, plan = null, silent = 0, stageLeft = 0, timers = [];
  const P = { errs: [] };
  const later = (ms, f) => timers.push({ at: v.t + ms / 1000, f });

  /* ---- 進行 ---- */
  function lend() { save.medals += 50; save.lent += 50; Sound.play('lend'); }

  function lever() {
    if (phase !== 'idle' || v.t < busy) return;
    win = null; payShown = payTo = 0; v.notice = null; dark = 0; stops = 0; for (const r of reels) r.off = false;
    if (M.cost) { if (save.medals < 3) lend(); save.medals -= 3; Sound.play('bet'); }
    const before = M.mode;
    flag = M.lever();
    if (before === 'normal') { save.games++; save.total++; direct(); }
    else if (flag.small === 'tech') cutIn();
    else show(M.mode === 'BIG' ? 'big' : 'reg');
    if (before === 'normal' && M.rt > 0 && !save.announced) Sound.bgm('rt');
    spin(); ui();
  }
  function spin() { phase = 'spin'; v.spinning = true; Sound.play('lever'); reels.forEach((r, i) => { r.st = 'spin'; r.at = v.t; r.lap = 0; r.at0 = Infinity; }); }
  const isRun = (r, k) => { const R = M.reels; return R.at(r, k) === MOUSE && R.at(r, k - 1) === MOUSE && R.at(r, k + 1) === MOUSE; };
  /* 難易度 1・2・3。カットインを見てからでも、左リールを止める前なら選び直せる */
  function setLevel(l) {
    if (!M.setLevel(l, phase === 'spin')) return;
    save.opts.level = l; if (phase === 'spin' && M.flag.small === 'tech') { flag = M.flag; const t = v.t0; cutIn(); v.t0 = t; } store(); ui();
  }
  function cutIn() { v.t0 = v.t; show('cut', { cut: { last: flag.last, win: flag.win, targets: flag.targets, sym: flag.sym, run: flag.sym === MOUSE && flag.targets.length === 1 && isRun(flag.targets[0], flag.aim[flag.targets[0]]), judge: null, errs: [] } }); Sound.play('notice', flag.last ? 2 : 1); }

  /* 通常時の演出を決める */
  function direct() {
    if (save.announced) { show('confirm'); return; }
    if (v.battle && v.battle.phase === 'fight') { v.battle.game++; Sound.play('notice', 1); show('battle'); return; }
    v.battle = null;
    if (plan && --plan.wait <= 0) { v.battle = { game: 1, phase: 'fight', col: plan.col, type: rnd() < .5 ? 'dash' : 'bath' }; plan = null; show('battle'); Sound.bgm('battle'); return; }
    show('walk');
    const s = flag.small, x = rnd();
    const battle = real => { plan = { wait: 1 + (rnd() * 2 | 0), col: real ? pick(['white', 'red', 'red', 'gold']) : pick(['white', 'white', 'white', 'red']) }; };
    if (flag.won) {
      silent = 0;
      if (x < .12) { announce(); return; }
      if (x < .62) battle(true);
    } else if (M.held && !plan) { if (++silent > 1 && x < .4) rnd() < .6 ? battle(true) : (flag.late = true); }
    else if (!M.held && !plan && x < ({ melon: .25, cherry: .1 }[s] || .002)) battle(false);
    // リール消灯: 止めるたびに暗くなる。3つ消えたらボーナス確定
    const z = rnd();
    dark = M.held ? (z < .3 ? 3 : z < .5 ? 2 : 0) : s === 'melon' ? (z < .4 ? 2 : z < .7 ? 1 : 0) : s === 'cherry' ? (z < .2 ? 2 : z < .5 ? 1 : 0) : z < .01 ? 2 : z < .06 ? 1 : 0;
    // ステージ移動: 露天風呂はチャンス
    if (stageLeft > 0) stageLeft--; else {
      const hot = rnd() < (M.held ? .3 : 1 / 150); v.stage = hot ? 'roten' : pick(['bath', 'bath', 'locker']); stageLeft = hot ? 8 : 20 + (rnd() * 15 | 0);
    }
    const tell = (col, item, lv, say) => { v.notice = { t0: v.t, col, item, say }; Sound.play('notice', lv); }, y = rnd();
    if (M.held && y < .45) tell('red', undefined, 2, pick(['あつい…！', 'なにか来る！']));
    else if (s === 'melon' && y < .85) tell('yellow', MELON, 1);
    else if (s === 'cherry' && y < .75) tell('pink', CHERRY, 1);
    else if (s === 'bell' && y < .3) tell('purple', BELL, 0);
    else if (s === 'replay' && y < (M.rt ? .08 : .3)) tell('blue', REP, 0);
    else if (!s && y < .06) tell(pick(['white', 'blue', 'purple', 'white']), undefined, 0, '…？');
  }
  function announce() { save.announced = true; plan = null; v.battle = null; v.flash = 1; show('confirm'); v.t0 = v.t; Sound.bgm(null); Sound.play('confirm'); ui(); }

  /* stamp: 押した瞬間の時刻。描画フレームとのズレを補って、見えていた位置で判定する */
  function press(i, stamp) {
    const r = reels[i];
    if (phase !== 'spin' || r.st !== 'spin' || v.t - r.at < .32) return;
    const dt = Math.max(-.05, Math.min(.05, ((stamp || performance.now()) - lastTs) / 1000));
    const seen = r.pos + r.v * (dt - save.opts.comp / 1000);
    let at = Math.ceil(seen);
    if (save.opts.assist && M.mode === 'normal' && save.announced) at += M.bestPress(i, at);
    const res = M.stop(i, at);
    r.target = at + res.slip; r.st = 'stopping'; r.off = ++stops <= dark; if (r.off) Sound.play('dark', stops);
    if (r.target < r.pos) r.pos = r.target;
    if (res.aimed) {
      let e = seen - (flag.aim[i] - flag.win / 2); e = mod(e + N / 2, N) - N / 2;
      const ms = e / r.v * 1000; v.cut.errs.push(ms); P.errs.push({ e, ms }); if (P.errs.length > 20) P.errs.shift(); compUi();
      Sound.play(res.hit ? 'tenpai' : 'stop', i);
    } else {
      const n = M.stopped.filter(p => p !== null).length;
      Sound.play('stop', i); if (n === 2 && flag.small !== 'tech' && tenpai()) Sound.play('tenpai');
    }
    ui();
  }
  const tenpai = () => LINES.some(l => { const s = l.map((row, i) => M.stopped[i] === null ? null : M.reels.at(i, M.stopped[i] + row)).filter(x => x !== null); return s[0] === SEVEN && s[1] === SEVEN; });

  function judge(ok, gain, heat) {
    const es = v.cut.errs, worst = es.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0), n = Math.abs(Math.round(worst));
    v.cut.judge = { ok, gain, heat, t0: v.t, near: n < 110, msg: n < 3 ? 'ドンピシャ！' : `${n}ms ${worst > 0 ? '遅い' : '早い'}` };
    if (ok) { v.flash = .8; Sound.play('add'); } else Sound.play('splash');
  }

  function allStopped() {
    phase = 'idle'; v.spinning = false;
    const res = M.finish();
    if (res.pay) { save.medals += res.pay; payTo = res.pay; Sound.play('pay', res.pay); }
    if (res.role === 'replay') Sound.play('replay');
    if (res.lines.length) win = { lines: res.lines, t0: v.t };

    if (res.tech) {
      save.tries++; if (res.tech.ok) { save.hits++; save.streak++; } else save.streak = 0;
      judge(res.tech.ok, res.tech.gain, res.tech.heat); busy = v.t + .55;
      if (res.tech.ok) { if (flag.sym === MOUSE) stamp('mouse'); if (flag.win === 1) stamp('bita'); if (flag.win === 1 && save.streak >= 3) stamp('bita3'); if (res.tech.heat >= 5) stamp('heat'); if (res.tech.last) stamp('last'); }
    }
    if (res.start) bonusStart(res.start);
    else if (res.end) bonusEnd(res.end);
    else if (M.mode === 'normal') {
      if (v.battle && v.battle.phase === 'fight' && v.battle.game === 3) {
        if (M.held) { v.battle.phase = 'win'; v.flash = 1; Sound.bgm(null); Sound.play('confirm'); busy = v.t + 1; later(1300, () => { if (M.held && !save.announced) { save.announced = true; show('confirm'); ui(); store(); } }); }
        else { v.battle.phase = 'lose'; Sound.bgm(M.rt ? 'rt' : null); Sound.play('lose'); busy = v.t + .6; }
      } else if (flag.late && !save.announced) announce();
      if (res.rtEnd) { Sound.bgm(null); Sound.play('end'); v.sadUntil = v.t + 2; save.chain = v.chain = 0; }
    }
    save.diff.push(net()); if (save.diff.length > 4000) save.diff = save.diff.filter((_, i) => i % 2 === 0);
    if (net() >= 1000) stamp('plus');
    store(); ui();
  }

  function bonusStart(s) {
    const big = s.mode === 'BIG'; if (!save.announced) stamp('self');
    save.announced = false; plan = null; v.battle = null; silent = 0;
    save.chain = v.chain = save.chain + 1; save.by = v.by = save.chain > 1 ? 'mouse' : 'seven'; big ? save.big++ : save.reg++;
    save.hist.unshift({ m: s.mode, g: save.games }); save.hist.length = Math.min(save.hist.length, 14); save.games = 0;
    v.flash = 1; show('start'); v.t0 = v.t; busy = v.t + 1.7; Sound.bgm(null); Sound.play('fanfare');
    later(1650, () => { show(big ? 'big' : 'reg'); Sound.bgm(big ? save.by : 'reg'); });
    stamp(big ? 'big' : 'reg'); if (save.chain >= 3) stamp('chain');
  }
  function bonusEnd(e) {
    if (e.mode === 'REG') {       // 終了画面の湯札 = 設定のヒント
      const s = M.setting, x = rnd();
      e.fuda = s === 6 && x < .12 ? { ch: '極', col: '#ffd23f' } : s >= 4 && x < .3 ? { ch: '松', col: '#9fd6a8' } : s % 2 === 0 && x < .55 ? { ch: '竹', col: '#c9d6e6' } : { ch: '並', col: '#dba765' };
    }
    if (e.mode === 'BIG' && e.tries && e.hits === e.tries) stamp('perfect'); if (e.rt >= 100) stamp('hundred');
    const wait = e.mode === 'BIG' ? 1500 : 500; busy = v.t + wait / 1000 + .8;
    if (!M.rt) save.chain = v.chain = 0;
    later(wait, () => { v.end = e; show('end'); Sound.bgm(null); Sound.play('end'); });
  }

  function advance(ts) {
    if (phase === 'idle') lever();
    else if (phase === 'spin') { const i = reels.findIndex(r => r.st === 'spin'); if (i >= 0) press(i, ts); }
  }

  /* ---- 湯めぐり帳 ---- */
  const STAMPS = { big: ['一番風呂', '初めてのBIG'], reg: ['牛乳一本', '初めてのREG'], mouse: ['ちゅう吉三連', 'ネズミ3連を枠いっぱい'], self: ['目利き', '告知前に自力で揃える'], bita: ['ビタ', 'ビタ押し成功'], bita3: ['三度のビタ', 'ビタ3連続成功'],
    heat: ['熱湯', '5連続で湯温MAX'], last: ['一番勝負', '最終Gを成功'], perfect: ['湯の達人', 'BIG中すべて成功'], hundred: ['長湯', '湯上がり100G以上'], chain: ['はしご湯', '3連チャン'], plus: ['大入り', '差枚+1000'] };
  function stamp(k) { if (save.stamps[k]) return; save.stamps[k] = 1; const el = $('toast'); el.textContent = `湯めぐり帳「${STAMPS[k][0]}」`; el.classList.add('on'); later(2600, () => el.classList.remove('on')); stampUi(); }
  const stampUi = () => { $('stamps').innerHTML = Object.entries(STAMPS).map(([k, [a, b]]) => `<li class="${save.stamps[k] ? 'got' : ''}"><b>${a}</b>${b}</li>`).join(''); };

  /* ---- 表示 ---- */
  function ui() {
    $('mMedal').textContent = save.medals;
    $('mCountLabel').textContent = M.rt && M.mode === 'normal' ? '湯上がり' : 'ゲーム'; $('mCount').textContent = M.rt && M.mode === 'normal' ? M.rt : save.games;
    $('lamp').classList.toggle('on', save.announced);
    document.querySelectorAll('.stop').forEach((b, i) => { const on = phase === 'spin' && reels[i].st === 'spin'; b.classList.toggle('on', on); b.classList.toggle('aim', on && flag.small === 'tech' && flag.targets.includes(i)); });
    $('btnLever').classList.toggle('ready', phase === 'idle');
    const lock = phase === 'spin' && flag.small === 'tech' && M.stopped.some(p => p !== null);
    document.querySelectorAll('#levels button').forEach((b, i) => { b.classList.toggle('on', i === M.level); b.disabled = lock; });
    if (phase !== 'spin') {
      $('dBig').textContent = save.big; $('dReg').textContent = save.reg; $('dTotal').textContent = save.total; const d = net(); $('dNet').textContent = (d > 0 ? '+' : '') + d;
      $('dHit').textContent = save.tries ? `チャレンジ成功 ${save.hits} / ${save.tries}（${Math.round(save.hits / save.tries * 100)}%）` : '';
      $('hist').innerHTML = save.hist.map(h => `<li class="${h.m}">${h.g}G ${h.m}</li>`).join(''); graph();
    }
  }
  function graph() {
    const c = $('graph').getContext('2d'), d = save.diff, w = 640, h = 240, m = Math.max(200, ...d.map(Math.abs)) * 1.1; c.clearRect(0, 0, w, h);
    c.strokeStyle = '#bfa67e'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
    c.fillStyle = '#6b4a35'; c.font = `22px ${Art.FONT}`; c.fillText('+' + Math.round(m / 1.1), 6, 24); c.fillText('-' + Math.round(m / 1.1), 6, h - 8);
    c.strokeStyle = '#d4282d'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); d.forEach((y, i) => c.lineTo(i / Math.max(300, d.length - 1) * w, h / 2 - y / m * h / 2)); c.stroke();
  }
  const avgErr = () => near().reduce((s, x) => s + x.ms, 0) / near().length;
  const near = () => P.errs.filter(x => Math.abs(x.e) < 4);   // 大外しは補正の計算に入れない

  /* ---- リール描画 ---- */
  const CW = 204, CH = 74, SH = 96, RW = 640, RH = 250, X = [8, 218, 428], CY = RH / 2, SC = 2;
  const HAND = { [SEVEN]: 'seven', [BAR]: 'bar', [BELL]: 'bell', [REP]: 'rep', [MELON]: 'melon', [CHERRY]: 'cherry' }, hand = {}, cells = {};
  function skin() {
    const cell = (key, f, h = CH) => { const k = cells[key] || (cells[key] = document.createElement('canvas')); k.width = CW * SC; k.height = h * SC; const c = k.getContext('2d'); c.scale(SC, SC); f(c); };
    for (let id = 0; id < 7; id++) {
      const im = save.opts.skin === 'hand' && hand[id];
      if (id === SEVEN) cell(id, c => Art.bigSeven(c, CW, SH, im), SH);
      else cell(id, c => { c.translate(CW / 2, CH / 2); if (im) { const z = Math.min((CW - 40) / im.width, (CH - 4) / im.height); c.imageSmoothingQuality = 'high'; c.drawImage(im, -im.width * z / 2, -im.height * z / 2, im.width * z, im.height * z); } else Art.symbol(c, id); });
    }
    tables();
  }
  /* 7だけ縦にはみ出すので、マスの中心 y を基準に描く */
  const put = (c, id, x, y, sx = 1, sy = 1) => { const h = id === SEVEN ? SH : CH; c.drawImage(cells[id], x, y - h * sy / 2, CW * sx, h * sy); };

  /* ---- 配列表 (上が21番。リールは下向きに回る) ---- */
  const TW = 640, TR = 50, TG = 46, TC = (TW - TG) / 3;
  function table(cv, strips) {
    cv.width = TW; cv.height = TR * N; const c = cv.getContext('2d'); c.fillStyle = '#fbf7ec'; c.fillRect(0, 0, TW, cv.height);
    for (let k = 0; k < N; k++) {
      const y = (N - 1 - k) * TR; c.fillStyle = '#2d1a12'; c.fillRect(0, y, TG, TR); Art.text(c, String(k + 1), TG / 2, y + TR / 2 + 1, 22, '#ffe9bf', null);
      for (let i = 0; i < 3; i++) { if (strips[i][k] === SEVEN) c.fillStyle = '#ffe9a8', c.fillRect(TG + i * TC, y, TC, TR); else if (strips[i][k] === MOUSE) c.fillStyle = '#ffd9d2', c.fillRect(TG + i * TC, y, TC, TR); put(c, strips[i][k], TG + i * TC + 2, y + TR / 2, (TC - 4) / CW, TR / CH); }
      c.fillStyle = 'rgba(45,26,18,.16)'; c.fillRect(TG, y, TW, 1);
    }
  }
  function tables() { table($('tblGame'), M.reels.strips); }

  const rc = $('reels').getContext('2d'), lc = $('lcd').getContext('2d'); lc.scale(2, 2);
  function drawReels() {
    const c = rc; c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#12383f'; c.fillRect(0, 0, RW, RH);
    reels.forEach((r, i) => {
      const x = X[i]; c.save(); c.beginPath(); c.roundRect(x, 6, CW, RH - 12, 8); c.clip(); c.fillStyle = '#fbf7ec'; c.fillRect(x, 0, CW, RH);
      const off = r.st === 'stop' && r.bounce < 1 ? Math.sin(r.bounce * Math.PI) * 5 * (1 - r.bounce) : 0, b = Math.floor(r.pos);
      for (const top of [0, 1]) for (let k = b - 2; k <= b + 3; k++) if ((M.reels.at(i, k) === SEVEN) === !!top) put(c, M.reels.at(i, k), x, CY - (k - r.pos) * CH + off);
      if (r.off && r.st === 'stop' && !win) { c.fillStyle = 'rgba(8,10,26,.66)'; c.fillRect(x, 0, CW, RH); }
      c.fillStyle = Art.grad(c, 0, RH, 'rgba(20,20,30,.6)', 'rgba(20,20,30,0)', 'rgba(20,20,30,0)', 'rgba(20,20,30,0)', 'rgba(20,20,30,.6)'); c.fillRect(x, 0, CW, RH); c.restore();
      if (v.kind === 'cut' && v.cut.targets.includes(i)) {
        const hit = flag && flag.hit && flag.hit[i]; Art.box(c, x + 3, CY - CH / 2, CW - 6, CH, 8, null, hit === true ? '#23c45e' : hit === false ? '#7b8794' : Math.sin(v.t * 14) > 0 ? '#ff3b30' : '#ffd23f', 6);
      }
    });
    if (win && Math.sin((v.t - win.t0) * 16) > -.3) for (const l of win.lines) {
      
      LINES[l].forEach((row, i) => { c.save(); c.translate(X[i], CY - row * CH - CH / 2); c.fillStyle = '#fffbe0'; c.fillRect(0, 0, CW, CH); put(c, M.reels.at(i, M.pos[i] + row), 0, CH / 2); Art.box(c, 3, 3, CW - 6, CH - 6, 8, null, '#ff3b30', 6); c.restore(); });
    }
  }

  /* ---- ループ ---- */
  let lastTs = performance.now();
  function frame(ts) {
    // 多少カクついても、回転は実時間どおりに進める
    const dt = Math.min(.25, Math.max(0, (ts - lastTs) / 1000)); lastTs = ts; v.t += dt;
    const due = timers.filter(x => x.at <= v.t); timers = timers.filter(x => x.at > v.t); due.forEach(x => x.f());
    for (const r of reels) {
      if (r.st === 'stop') { r.bounce = Math.min(1, r.bounce + dt * 7); continue; }
      r.v = save.opts.speed * Math.min(1, (v.t - r.at) / .22); r.pos += r.v * dt;
      if (r.st === 'stopping' && r.pos >= r.target) { r.pos = mod(r.target, N); r.st = 'stop'; r.bounce = 0; }
      else if (r.st === 'spin' && r.pos >= N) { r.pos -= N; const at = ts - r.pos / r.v * 1000; if (r.lap > r.at0) $('lap').textContent = `リール1周 ${((at - r.lap) / 1000).toFixed(3)}秒（実測）`; r.lap = at; r.at0 = r.at; }
    }
    if (phase === 'spin' && reels.every(r => r.st === 'stop')) allStopped();
    if (v.spinning) v.scroll += dt * 120;
    v.flash = Math.max(0, v.flash - dt * 2.5);
    if (payShown < payTo) { payShown = Math.min(payTo, payShown + dt * 18); } $('mPay').textContent = Math.floor(payShown);
    if (auto && v.t > autoAt && v.t > busy) { // チャレンジだけは自分で押す
      if (!(phase === 'spin' && flag.small === 'tech')) { advance(); autoAt = v.t + (phase === 'spin' ? .22 + rnd() * .1 : .3); }
    }
    drawReels(); Scenes.draw(lc, v); requestAnimationFrame(frame);
  }

  /* ---- 操作 ---- */
  function begin() { Sound.init(); if (phase === 'title') { $('titleCard').remove(); phase = 'idle'; resume(); } ui(); }
  function resume() { if (save.announced) show('confirm'); else if (M.mode !== 'normal') { show(M.mode === 'BIG' ? 'big' : 'reg'); Sound.bgm(M.mode === 'BIG' ? save.by : 'reg'); } else { show('walk'); Sound.bgm(M.rt ? 'rt' : null); } }
  function setAuto(on) { auto = on; $('btnAuto').setAttribute('aria-pressed', auto); }
  function tab(k) { document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === k)); document.querySelectorAll('.tab').forEach(e => e.classList.toggle('on', e.id === 'tab-' + k)); }
  const tap = (el, f) => { el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); Sound.init(); f(e.timeStamp); }); el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); f(e.timeStamp); } }); };

  $('btnStart').onclick = begin;
  tap($('btnLever'), () => lever());
  document.querySelectorAll('.stop').forEach((b, i) => tap(b, ts => press(i, ts)));
  $('lcd').addEventListener('pointerdown', e => { const b = $('lcd').getBoundingClientRect(); if (v.kind === 'cut' && !v.cut.judge && (e.clientY - b.top) / b.height > .78) setLevel(Math.min(2, Math.floor((e.clientX - b.left) / b.width * 3))); });
  tap($('reels'), () => 0); $('reels').addEventListener('pointerdown', e => { const b = $('reels').getBoundingClientRect(), i = Math.floor(((e.clientX - b.left) / b.width * RW - 5) / 210); if (phase === 'spin') { if (i >= 0 && i < 3) press(i, e.timeStamp); } else lever(); });
  $('btnAuto').onclick = () => setAuto(!auto);
  addEventListener('keydown', e => {
    if (e.repeat || e.metaKey || e.ctrlKey || /^(INPUT|SELECT)$/.test(e.target.tagName)) return;
    if (/^[123]$/.test(e.key) && phase !== 'title') { setLevel(+e.key - 1); return; }
    const i = { z: 0, x: 1, c: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (e.code === 'Space') { e.preventDefault(); Sound.init(); phase === 'title' ? begin() : advance(e.timeStamp); }
    else if (i !== undefined && phase !== 'title') { e.preventDefault(); press(i, e.timeStamp); }
    else if (e.key.toLowerCase() === 'a' && phase !== 'title') setAuto(!auto);
  });
  document.querySelector('.tabs').onclick = e => e.target.dataset.tab && tab(e.target.dataset.tab);
  $('levels').innerHTML = LEVELS.map((L, i) => `<button data-l="${i}"><b>${i + 1}. ${L.name}</b><span>${['左にネズミ3連（3コマ以内）', '左リールに7をビタ押し', '全リールに7をビタ押し'][i]}</span><em>+${L.gain[0]}〜${L.gain[4]}G</em></button>`).join('');
  $('levels').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; setLevel(+b.dataset.l); };
  function compUi() { const g = near(); $('btnCalib').disabled = g.length < 5; $('errAvg').textContent = g.length ? `直近${g.length}回の平均 ${(x => (x > 0 ? '+' : '') + x)(Math.round(avgErr()))}ms` : 'BIG中の目押しで測ります'; $('oComp').value = save.opts.comp; $('oCompV').textContent = `${save.opts.comp > 0 ? '+' : ''}${save.opts.comp}ms`; }
  $('btnCalib').onclick = () => { save.opts.comp = Math.max(-60, Math.min(120, 2 * Math.round((save.opts.comp + avgErr()) / 2))); P.errs = []; compUi(); store(); };
  $('oVol').value = save.opts.vol; Sound.setVolume(save.opts.vol); $('oVol').oninput = e => { save.opts.vol = +e.target.value; Sound.setVolume(save.opts.vol); store(); };
  $('oSpeed').value = save.opts.speed; $('oSpeed').onchange = e => { save.opts.speed = +e.target.value; e.target.blur(); store(); };
  compUi(); $('oComp').oninput = e => { save.opts.comp = +e.target.value; compUi(); store(); };
  $('oSkin').value = save.opts.skin; $('oSkin').onchange = e => { save.opts.skin = e.target.value; e.target.blur(); skin(); store(); };
  $('oAssist').checked = save.opts.assist; $('oAssist').onchange = e => { save.opts.assist = e.target.checked; e.target.blur(); store(); };
  $('oSet').value = save.setSel; $('oSet').onchange = e => { save.setSel = +e.target.value; M.setting = save.setting = save.setSel || 1 + (rnd() * 6 | 0); $('btnReveal').textContent = '設定の答え合わせ'; e.target.blur(); store(); };
  $('btnReveal').onclick = e => { e.target.textContent = `この台は設定${M.setting}でした`; };
  $('btnReset').onclick = () => {
    if (phase === 'spin') return;
    const keep = { opts: save.opts, stamps: save.stamps, streak: 0, setSel: save.setSel }; Object.assign(save, fresh(), keep); if (save.setSel) save.setting = save.setSel;
    Object.assign(M, { setting: save.setting, mode: 'normal', held: null, rt: 0, cz: 0, czHit: false, paid: 0, rtStock: 0, heat: 0, tries: 0, hits: 0, freeSpin: false, force: null });
    Object.assign(v, { battle: null, notice: null, chain: 0 }); plan = null; timers = []; $('toast').classList.remove('on'); win = null; $('btnReveal').textContent = '設定の答え合わせ'; if (phase !== 'title') resume(); store(); ui();
  };
  document.querySelectorAll('[data-force]').forEach(b => b.onclick = () => { if (M.mode === 'normal' && !M.held) { M.force = b.dataset.force; $('toast').textContent = `次のゲームで${b.dataset.force}`; $('toast').classList.add('on'); later(1500, () => $('toast').classList.remove('on')); } });

  window.__slot = { M, save, v, reels, press, lever, get phase() { return phase; } };   // 動作確認用
  skin(); for (const id in HAND) { const im = new Image(); im.onload = () => { hand[id] = im; skin(); }; im.src = `assets/${HAND[id]}.png`; }
  stampUi(); ui(); requestAnimationFrame(frame);
})();
