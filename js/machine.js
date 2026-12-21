/* 台の中身: リール配列・滑り制御・内部抽選・状態管理 (画面には一切依存しない) */
(function (root) {
  'use strict';

  const N = 21;
  const SEVEN = 0, MOUSE = 1, BAR = 2, BELL = 3, REP = 4, MELON = 5, CHERRY = 6;

  // 添字が増えるほど「上」の図柄。リールは上から下へ流れるので、位置は時間とともに増える。
  // 7=青7 M=ネズミ B=BAR b=ベル r=リプレイ w=スイカ c=チェリー
  const STRIPS = ['rcwbrMMMbrwBbrcBbrw7b', 'bc7rbBwcrbcwrbBwrbBwr', '7rBbwrBcbrcwbrBwbcrwb'];

  const CODE = { '7': SEVEN, M: MOUSE, B: BAR, b: BELL, r: REP, w: MELON, c: CHERRY };
  const parse = s => Array.from(s, c => CODE[c]);

  // 有効ライン (下段=-1 中段=0 上段=1)
  const LINES = [[0, 0, 0], [1, 1, 1], [-1, -1, -1], [1, 0, -1], [-1, 0, 1]];

  const BIT = { BIG7: 1, REG: 4, REPLAY: 8, BELL: 16, MELON: 32, CHERRY: 64, REACH: 128 };
  const MAX_SLIP = 4;
  const mod = (a, n) => ((a % n) + n) % n;

  function lineBits(a, b, c) {
    if (a === SEVEN && b === SEVEN && c === SEVEN) return BIT.BIG7;
    if (a === SEVEN && b === SEVEN && c === BAR) return BIT.REG;
    if (a === REP && b === REP && c === REP) return BIT.REPLAY;
    if (a === BELL && b === BELL && c === BELL) return BIT.BELL;
    if (a === MELON && b === MELON && c === MELON) return BIT.MELON;
    // 7とBARだけの一直線 = リーチ目
    const bonus = x => x === SEVEN || x === BAR;
    if (bonus(a) && bonus(b) && bonus(c)) return BIT.REACH;
    return 0;
  }

  /* 停止制御: 全停止形の価値から逆算し、
     「成立していない役は絶対に揃えない」「成立役はできるだけ引き込む」滑りを選ぶ */
  class Reels {
    constructor(strips) {
      this.strips = strips;
      this.masks = new Uint8Array(N * N * N);
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (let c = 0; c < N; c++)
        this.masks[(a * N + b) * N + c] = this.calcMask(a, b, c);
      this.cache = new Map();
    }
    at(reel, pos) { return this.strips[reel][mod(pos, N)]; }
    calcMask(a, b, c) {
      let m = 0;
      for (const [x, y, z] of LINES) m |= lineBits(this.at(0, a + x), this.at(1, b + y), this.at(2, c + z));
      for (let r = -1; r <= 1; r++) if (this.at(0, a + r) === CHERRY) m |= BIT.CHERRY;
      return m;
    }
    mask(p) { return this.masks[(p[0] * N + p[1]) * N + p[2]]; }

    /* ok: 揃ってよい役のビット, w: [bit, 価値] */
    table(key, ok, w) {
      let t = this.cache.get(key);
      if (t) return t;
      const full = new Float64Array(N * N * N);
      for (let i = 0; i < full.length; i++) {
        const m = this.masks[i];
        if (m & ~ok) { full[i] = -Infinity; continue; }
        let v = 0;
        for (const [b, s] of w) if (m & b) v += s;
        full[i] = v;
      }
      const idx = (r, p, r2, p2, r3, p3) => { const q = [0, 0, 0]; q[r] = p; q[r2] = p2; q[r3] = p3; return (q[0] * N + q[1]) * N + q[2]; };
      // two[r]: r だけが残っている状態の期待価値。添字は残り以外の2リール
      const two = [0, 1, 2].map(r => {
        const [a, b] = [0, 1, 2].filter(x => x !== r);
        const out = new Float64Array(N * N);
        for (let pa = 0; pa < N; pa++) for (let pb = 0; pb < N; pb++) {
          let sum = 0;
          for (let p = 0; p < N; p++) {
            let best = -Infinity;
            for (let k = 0; k <= MAX_SLIP; k++) best = Math.max(best, full[idx(a, pa, b, pb, r, (p + k) % N)]);
            sum += best;
          }
          out[pa * N + pb] = sum / N;
        }
        return out;
      });
      const twoV = (rest, a, pa, pb) => two[rest][a < 3 - rest - a ? pa * N + pb : pb * N + pa];
      const one = [0, 1, 2].map(r => {
        const out = new Float64Array(N);
        const others = [0, 1, 2].filter(x => x !== r);
        for (let p = 0; p < N; p++) {
          let sum = 0;
          for (const nx of others) {
            const rest = 3 - r - nx;
            for (let q = 0; q < N; q++) {
              let best = -Infinity;
              for (let k = 0; k <= MAX_SLIP; k++) best = Math.max(best, twoV(rest, r, p, (q + k) % N));
              sum += best;
            }
          }
          out[p] = sum / (2 * N);
        }
        return out;
      });
      t = { full, one, twoV };
      this.cache.set(key, t);
      return t;
    }

    value(t, stopped, reel, pos) {
      const p = stopped.slice(); p[reel] = pos;
      const done = [0, 1, 2].filter(i => p[i] !== null);
      if (done.length === 3) return t.full[(p[0] * N + p[1]) * N + p[2]];
      if (done.length === 2) return t.twoV(3 - done[0] - done[1], done[0], p[done[0]], p[done[1]]);
      return t.one[reel][pos];
    }

    /* press: 押した瞬間の中段位置。戻り値は滑りコマ数 */
    slip(t, stopped, reel, press) {
      let best = -Infinity, slip = 0;
      for (let k = 0; k <= MAX_SLIP; k++) {
        const v = this.value(t, stopped, reel, (press + k) % N);
        if (v > best + 1e-9) { best = v; slip = k; }
      }
      return { slip, value: best };
    }
  }

  /* 成立フラグ → 制御テーブル */
  function tableFor(reels, small, bonus) {
    let ok = 0; const w = [];
    const add = (b, s) => { ok |= b; w.push([b, s]); };
    if (bonus === 'BIG') { add(BIT.BIG7, 100); }
    if (bonus === 'REG') add(BIT.REG, 100);
    if (bonus) add(BIT.REACH, 0.5);
    if (small === 'replay') add(BIT.REPLAY, 1000);
    if (small === 'bell' || small === 'bbell') add(BIT.BELL, 10);
    if (small === 'melon') add(BIT.MELON, 20);
    if (small === 'cherry') add(BIT.CHERRY, 5);
    return reels.table((small || '-') + '/' + (bonus || '-'), ok, w);
  }

  /* ---- 抽選 ---- */
  const PAY = { bell: 8, melon: 5, cherry: 2, bbell: 15 };
  const ODDS = { replay: 1 / 7.3, bell: 1 / 7.6, melon: 1 / 80, cherry: 1 / 40 };
  const RT_REPLAY = 1 / 1.5;
  const OVERLAP = { melon: 0.09, cherry: 0.05 };     // レア役とボーナスの重複率
  const SETTINGS = {                              // [BIG分母, REG分母]
    1: [300, 440], 2: [292, 410], 3: [283, 375], 4: [272, 335], 5: [262, 300], 6: [248, 262],
  };
  const BIG_PAY = 345, REG_PAY = 120, RT_BASE = 20, CZ_GAMES = 20, CZ_GAIN = 30, CHALLENGE = 1 / 3.5;

  /* 技術介入「湯かげんチャレンジ」
     sym: 狙う図柄 / win: 中段に止められる猶予コマ数(1=ビタ) / reels: 狙うリール / gain: 連続成功ごとの上乗せG / last: 最終Gの一番勝負(3リールとも7、猶予はlastWin) */
  const LEVELS = [
    { name: 'ぬる湯', sym: MOUSE, win: 3, reels: [0], gain: [3, 4, 5, 6, 8], last: 15, lastWin: 3 },
    { name: 'あつ湯', sym: SEVEN, win: 1, reels: [0], gain: [5, 7, 10, 12, 15], last: 30, lastWin: 2 },
    { name: '激あつ', sym: SEVEN, win: 1, reels: [0, 1, 2], gain: [10, 15, 20, 30, 50], last: 50, lastWin: 1 },
  ];

  class Machine {
    constructor(opt = {}) {
      this.reels = opt.reels || new Reels(STRIPS.map(parse));
      this.rng = opt.rng || Math.random;
      this.setting = opt.setting || 1;
      this.mode = 'normal';      // normal | BIG | REG
      this.held = null;          // 持ち越し中のボーナス
      this.rt = 0;               // 湯上がりタイム残りG
      this.cz = 0;               // REG後「ほかほかチャンス」残りG
      this.czHit = false;        // チャンス中にボーナスを引いたか
      this.paid = 0;             // ボーナス中の払い出し累計
      this.rtStock = 0;
      this.freeSpin = false;     // リプレイ
      this.level = opt.level || 0; // 湯かげん
      this.heat = 0;             // 連続成功数
      this.tries = 0; this.hits = 0;
      this.force = null;
      this.pos = [0, 0, 0];
      this.flag = null;
    }
    get cost() { return this.freeSpin ? 0 : 3; }

    draw() {
      const r = this.rng;
      if (this.mode === 'BIG') {
        const last = this.paid + PAY.bbell >= BIG_PAY;
        return last || r() < CHALLENGE ? this.challenge(last) : { small: 'bbell', won: null };
      }
      if (this.mode === 'REG') return { small: 'bbell', won: null };
      if (this.force) {
        const f = this.force; this.force = null;
        if (f === 'BIG' || f === 'REG') return { small: null, won: this.held ? null : f };
        return { small: f, won: null };
      }
      // ボーナス成立中はRTの高確率リプレイを止める(揃えられなくなるため)
      const rep = this.rt > 0 && !this.held ? RT_REPLAY : ODDS.replay;
      let x = r(), small = null;
      for (const [k, p] of [['replay', rep], ['bell', ODDS.bell], ['melon', ODDS.melon], ['cherry', ODDS.cherry]]) {
        if (x < p) { small = k; break; }
        x -= p;
      }
      let won = null;
      if (!this.held) {
        const [b, g] = SETTINGS[this.setting];
        const total = 1 / b + 1 / g;
        const shared = ODDS.melon * OVERLAP.melon + ODDS.cherry * OVERLAP.cherry;
        const none = 1 - rep - ODDS.bell - ODDS.melon - ODDS.cherry;
        const p = small === null ? (total - shared) / none : (OVERLAP[small] || 0);
        if (r() < p) won = r() < (1 / b) / total ? 'BIG' : 'REG';
      }
      return { small, won };
    }

    challenge(last) {
      const L = LEVELS[this.level];
      const sym = last ? SEVEN : L.sym;
      return { small: 'tech', won: null, last, sym, win: last ? L.lastWin : L.win, targets: last ? [0, 1, 2] : L.reels, aim: [0, 1, 2].map(r => this.aimIndex(r, sym)), hit: [null, null, null] };
    }

    /* 狙う位置。3連があればその真ん中 */
    aimIndex(reel, sym) {
      const s = this.reels.strips[reel], run = s.findIndex((c, i) => c === sym && s[mod(i - 1, N)] === sym && s[(i + 1) % N] === sym);
      return run >= 0 ? run : s.indexOf(sym);      // その図柄が無いリールは -1
    }

    /* 難易度の変更。カットイン中も、1つ目のリールを止めるまでは選び直せる */
    setLevel(l, spinning) {
      const tech = spinning && this.flag && this.flag.small === 'tech';
      if (tech && this.stopped.some(p => p !== null)) return false;
      this.level = l; if (tech) this.flag = this.challenge(this.flag.last);
      return true;
    }

    lever() {
      this.freeSpin = false;
      this.flag = this.draw();
      if (this.flag.won) { this.held = this.flag.won; this.czHit = this.cz > 0; }
      this.stopped = [null, null, null];
      this.table = tableFor(this.reels, this.flag.small, this.mode === 'normal' ? this.held : null);
      return this.flag;
    }

    stop(reel, press) {
      press = mod(press, N);
      if (this.flag.small === 'tech') return this.stopTech(reel, press);
      const { slip } = this.reels.slip(this.table, this.stopped, reel, press);
      const p = (press + slip) % N;
      this.stopped[reel] = p; this.pos[reel] = p;
      return { pos: p, slip };
    }

    /* チャレンジ中は押した所でそのまま止まる。猶予コマ内の狙った図柄だけ中段へ引き込む */
    stopTech(reel, press) {
      const aimed = this.flag.targets.includes(reel);
      const d = this.flag.aim[reel] < 0 ? N : mod(this.flag.aim[reel] - press, N);
      const hit = d < (aimed ? this.flag.win : MAX_SLIP + 1);
      const slip = hit ? d : 0, p = (press + slip) % N;
      if (aimed) this.flag.hit[reel] = hit;
      this.stopped[reel] = p; this.pos[reel] = p;
      return { pos: p, slip, aimed, hit };
    }
    get techOk() { return this.flag.targets.every(r => this.flag.hit[r]); }

    /* 目押しアシスト: 一番価値の高い押し位置のうち from から最も近いもの */
    bestPress(reel, from) {
      from = mod(from, N);
      let best = -Infinity, at = 0;
      for (let d = 0; d < N; d++) {
        const v = this.reels.slip(this.table, this.stopped, reel, (from + d) % N).value;
        if (v > best + 1e-9) { best = v; at = d; }
      }
      return at;
    }

    winLines(bits) {
      const out = [];
      LINES.forEach((l, i) => {
        if (lineBits(...l.map((row, r) => this.reels.at(r, this.pos[r] + row))) & bits) out.push(i);
      });
      return out;
    }

    finish() {
      const m = this.reels.mask(this.stopped);
      const res = { mask: m, pay: 0, role: null, start: null, end: null, tech: null, rtEnd: false, lines: [], missed: null };
      const small = this.flag.small;
      if (this.mode !== 'normal') {
        res.pay = PAY.bbell; res.role = 'bbell';
        if (small === 'tech') {
          const L = LEVELS[this.level], ok = this.techOk;
          res.tech = { ok, last: this.flag.last, gain: ok ? (this.flag.last ? L.last : L.gain[Math.min(this.heat, 4)]) : 0 };
          this.tries++; if (ok) this.hits++;
          this.heat = ok ? this.heat + 1 : 0;
          res.tech.heat = this.heat; this.rtStock += res.tech.gain;
        } else res.lines = this.winLines(BIT.BELL);
        this.paid += res.pay;
        if (this.paid >= (this.mode === 'BIG' ? BIG_PAY : REG_PAY)) {
          res.end = { mode: this.mode, paid: this.paid, rt: this.mode === 'BIG' ? RT_BASE + this.rtStock : 0, tries: this.tries, hits: this.hits };
          this.rt += res.end.rt; this.cz = this.mode === 'REG' ? CZ_GAMES : 0;
          this.mode = 'normal'; this.paid = 0; this.rtStock = 0; this.heat = 0; this.tries = 0; this.hits = 0;
        }
        return res;
      }
      if (this.cz > 0) this.cz--;
      if (this.rt > 0) { this.rt--; if (this.rt === 0) res.rtEnd = true; }
      if (m & BIT.REPLAY) { res.role = 'replay'; this.freeSpin = true; res.lines = this.winLines(BIT.REPLAY); }
      else if (m & BIT.BELL) { res.role = 'bell'; res.lines = this.winLines(BIT.BELL); }
      else if (m & BIT.MELON) { res.role = 'melon'; res.lines = this.winLines(BIT.MELON); }
      else if (m & BIT.CHERRY) res.role = 'cherry';
      if (res.role) res.pay = PAY[res.role] || 0;
      if (small && !res.role) res.missed = small;
      const b = m & (BIT.BIG7 | BIT.REG);
      if (b) {
        res.lines = this.winLines(b);
        res.start = { mode: this.held };
        this.mode = this.held; this.held = null; this.paid = 0;
        this.rtStock = this.mode === 'BIG' && this.czHit ? CZ_GAIN : 0; this.czHit = false; this.cz = 0; res.rtEnd = false;
      }
      return res;
    }
  }

  const api = { N, SEVEN, MOUSE, BAR, BELL, REP, MELON, CHERRY, BIT, LINES, STRIPS, parse, mod, Reels, Machine, tableFor, SETTINGS, PAY, BIG_PAY, REG_PAY, LEVELS, RT_BASE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Slot = api;
})(typeof window !== 'undefined' ? window : globalThis);
