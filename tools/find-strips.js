/* リール配列の探索: 条件を満たす配列が見つかるまでランダムに作って検証する
   node tools/find-strips.js */
const S = require('../js/machine.js');
const { N, Reels, tableFor, parse } = S;

const REST = ['7MMMBBwwwcc', '7BBBwwwwccc', '7BBBwwwwccc'];   // リプレイ5・ベル5 以外の11コマ
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const spaced = () => { let p = Math.random() * N | 0; return shuffle([4, 4, 4, 4, 5]).map(g => (p = (p + g) % N)); };

function strip(r) {
  for (;;) {
    const s = Array(N).fill(null);
    for (const p of spaced()) s[p] = 'r';
    const m = spaced(); if (m.some(p => s[p])) continue;
    for (const p of m) s[p] = 'b';
    const rest = shuffle([...REST[r]]);
    if (r === 0) {                                   // 左リールだけネズミ3連
      const k = s.findIndex((_, i) => [0, 1, 2].every(d => s[(i + d) % N] === null)); if (k < 0) continue;
      for (let d = 0; d < 3; d++) { s[(k + d) % N] = 'M'; rest.splice(rest.indexOf('M'), 1); }
    }
    for (let i = 0; i < N; i++) if (!s[i]) s[i] = rest.pop();
    const at = i => s[(i + N) % N];
    if (s.some((c, i) => c === at(i + 1) && !(r === 0 && c === 'M'))) continue;
    const gap = c => { const ps = s.flatMap((x, i) => x === c ? [i] : []); return Math.max(...ps.map((p, i) => i + 1 < ps.length ? ps[i + 1] - p : ps[0] + N - p)); };
    if (gap('w') > 8) continue;
    const i7 = s.indexOf('7');
    if (r === 0) { const d = (s.findIndex((c, i) => c === 'M' && at(i - 1) === 'M' && at(i + 1) === 'M') - i7 + N) % N; if (d < 8 || d > 13) continue; }  // 7と3連は反対側に
    if (r === 2 && ![1, 2, 3].some(d => at(i7 + d) === 'B')) continue; // 7を狙えば REG も引き込める
    return s.join('');
  }
}

// どの押し順・どのタイミングでも: 違法な揃い方をしない / 必ず取れる役は必ず取れる
function check(reels) {
  const always = (small, bonus, val) => {
    const t = tableFor(reels, small, bonus);
    for (let r = 0; r < 3; r++) for (let p = 0; p < N; p++) {
      const v = reels.slip(t, [null, null, null], r, p).value;
      if (!(v >= val - 1e-9)) return false;
    }
    return true;
  };
  return always(null, null, 0) && always('replay', null, 1000) && always('bell', null, 10)
    && always('bbell', null, 10) && always('melon', null, 0) && always('cherry', null, 0)
    && ['BIG', 'REG'].every(b => always('replay', b, 1000) && [null, 'bell', 'melon', 'cherry'].every(s => always(s, b, 0)));
}

if (require.main === module) {
  const t0 = Date.now(); let tries = 0, best = null, found = 0;
  while (Date.now() - t0 < 90000 && found < 40) {
    tries++;
    const strips = [0, 1, 2].map(strip);
    const reels = new Reels(strips.map(parse));
    if (!check(reels)) continue;
    found++;
    // スイカ・ボーナスの引き込みやすさで選ぶ
    const avg = (s, b, w) => { const t = tableFor(reels, s, b); let x = 0; for (let p = 0; p < N; p++) x += reels.slip(t, [null, null, null], 0, p).value; return x / N / w; };
    const score = avg('melon', null, 20) + avg(null, 'BIG', 100) + avg(null, 'REG', 100);
    if (!best || score > best.score) { best = { score, strips }; console.log(found, tries, score.toFixed(3), strips.join(' ')); }
  }
  console.log({ tries, found, best });
}
module.exports = { check };
