/* 出玉シミュレーション:  node tools/sim.js [1条件あたりのG数]
   目押し成功率(1リールあたり)ごとに、技術介入でどれだけ変わるかも出す */
const S = require('../js/machine.js');
const { Machine, SETTINGS, STRIPS, parse, Reels, LEVELS } = S;
const { check } = require('./find-strips.js');
const G = +process.argv[2] || 1e6;
const reels = new Reels(STRIPS.map(parse));
console.log('配列チェック(蹴飛ばし・引き込み保証):', check(reels) ? 'OK' : 'NG');

function run(setting, level, skill) {
  const m = new Machine({ setting, level, reels });
  let inn = 0, out = 0, big = 0, reg = 0, normal = 0, bad = 0, rtSum = 0, ends = 0, miss = 0;
  for (let i = 0; i < G; i++) {
    const mode = m.mode, held = m.held;
    inn += m.cost;
    const f = m.lever();
    for (const r of [0, 1, 2]) {
      let p = Math.random() * 21 | 0;
      if (f.small === 'tech') { p = f.aim[r] + (Math.random() < skill ? 0 : 5); }
      else if (held || f.small === 'melon') p += m.bestPress(r, p);   // 気づいた後は目押しする
      m.stop(r, p);
    }
    const res = m.finish(); out += res.pay;
    if (mode === 'normal') {
      normal++;
      if (['replay', 'bell'].includes(f.small) && res.role !== f.small && !res.start) bad++;
      if (res.role && res.role !== f.small) bad++;
      if (held && !res.start && !f.small) miss++;
    }
    if (res.start) res.start.mode === 'BIG' ? big++ : reg++;
    if (res.end && res.end.mode === 'BIG') { ends++; rtSum += res.end.rt; }
  }
  return { 設定: setting, 湯かげん: LEVELS[level].name, 成功率: skill * 100 + '%', BIG: '1/' + (normal / big).toFixed(0), REG: '1/' + (normal / reg).toFixed(0),
    平均湯上がりG: +(rtSum / ends).toFixed(1), 機械割: (out / inn * 100).toFixed(1) + '%', 矛盾: bad, 揃え損ね: miss };
}
const rows = [];
for (const s of Object.keys(SETTINGS)) rows.push(run(+s, 1, 0.5));
for (const [lv, k] of [[0, 0], [0, .7], [0, 1], [1, .3], [1, .7], [1, 1], [2, .5], [2, .8], [2, 1]]) rows.push(run(1, lv, k));
console.table(rows);
