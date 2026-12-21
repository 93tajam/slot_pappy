/* 効果音とBGM。すべて WebAudio でその場で合成する(音源ファイルなし) */
(function (root) {
  'use strict';
  let ac = null, master = null, bgmBus = null, volume = 0.5, current = null, timer = null;

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = n => {
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    return 440 * Math.pow(2, (SEMI[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12);
  };

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = volume; master.connect(ac.destination);
    bgmBus = ac.createGain(); bgmBus.gain.value = 0.5; bgmBus.connect(master);
    if (current) { const c = current; current = null; bgm(c); }
  }

  function tone(f, t, d, { type = 'square', v = 0.12, to = null, bus = master, a = 0.004 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(bus); o.start(t); o.stop(t + d + 0.02);
  }
  let noiseBuf = null;
  function noise(t, d, { v = 0.1, hp = 2000, bus = master } = {}) {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const b = noiseBuf.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.5, d + 0.02);
  }
  const seq = (notes, step, o) => notes.split(' ').forEach((n, i) => { if (n !== '.') tone(freq(n), ac.currentTime + i * step, step * 1.6, o); });

  const FX = {
    bet() { [0, 0.06, 0.12].forEach((d, i) => tone(520 + i * 130, ac.currentTime + d, 0.07, { type: 'triangle', v: 0.2 })); },
    lend() { for (let i = 0; i < 8; i++) tone(1800 + Math.random() * 900, ac.currentTime + i * 0.045, 0.06, { type: 'triangle', v: 0.1 }); },
    lever() { const t = ac.currentTime; tone(170, t, 0.12, { v: 0.16, to: 420 }); noise(t, 0.05, { v: 0.12 }); },
    stop(i) { const t = ac.currentTime; tone([330, 392, 494][i], t, 0.1, { type: 'triangle', v: 0.3, to: 180 }); noise(t, 0.03, { v: 0.14, hp: 900 }); },
    replay() { seq('A5 E5 A5', 0.07, { type: 'triangle', v: 0.16 }); },
    pay(n) { for (let i = 0; i < n; i++) tone(i % 2 ? 1320 : 1568, ac.currentTime + i * 0.055, 0.05, { v: 0.06 }); },
    notice(lv) { seq(['E5 G5', 'E5 A5 C6', 'E5 A5 C6 E6 C6 E6'][lv], 0.06, { v: 0.08 }); },
    splash() { const t = ac.currentTime; noise(t, 0.35, { v: 0.16, hp: 700 }); tone(520, t, 0.25, { type: 'sine', v: 0.15, to: 120 }); },
    dark(n) { const t = ac.currentTime; tone([620, 470, 330][n - 1], t, 0.28, { type: 'sine', v: 0.22, to: 90 }); },
    tenpai() { seq('D5 A5 D6', 0.06, { type: 'sawtooth', v: 0.07 }); },
    confirm() {
      const t = ac.currentTime;
      tone(300, t, 0.5, { type: 'sawtooth', v: 0.1, to: 2400 });
      'C6 E6 G6 C7 G6 C7'.split(' ').forEach((n, i) => tone(freq(n), t + 0.42 + i * 0.075, 0.4, { type: 'triangle', v: 0.2 }));
    },
    lose() { seq('E4 D#4 D4 . C4 . A3', 0.12, { type: 'triangle', v: 0.2 }); },
    add() { seq('G5 B5 D6 G6', 0.05, { v: 0.09 }); },
    fanfare() {
      seq('G4 G4 . B4 D5 . G5 . E5 F#5 G5 . . A5 B5', 0.1, { v: 0.1 });
      seq('D4 D4 . G4 B4 . D5 . C5 C5 D5 . . F#5 G5', 0.1, { type: 'triangle', v: 0.14 });
    },
    end() { seq('D5 B4 G4 A4 . B4 G4', 0.12, { type: 'triangle', v: 0.18 }); },
  };

  // メロディは本作用の書き下ろし。1マス=8分音符
  const SONGS = {
    seven: { bpm: 172, lead: 'square', mel: 'D5 . B4 D5 E5 . G5 . E5 D5 B4 . A4 B4 D5 . G5 . E5 G5 A5 . B5 A5 G5 E5 D5 E5 G5 . . . B5 . A5 G5 E5 . G5 . A5 G5 E5 D5 B4 . D5 . E5 E5 G5 E5 D5 B4 A4 B4 G4 . B4 D5 G5 . . .',
      bass: 'G2 G3 G2 G3 E2 E3 E2 E3 A2 A3 A2 A3 D2 D3 D2 D3 G2 G3 G2 G3 C3 G3 C3 G3 A2 A3 D3 A2 G2 G3 D3 D3', drum: 1 },
    mouse: { bpm: 150, lead: 'triangle', mel: 'A4 C5 D5 . F5 . D5 C5 A4 . C5 . D5 . . . F5 G5 A5 . G5 F5 D5 . C5 D5 F5 D5 C5 . A4 . D5 . D5 F5 G5 . A5 . C6 A5 G5 F5 G5 . D5 . F5 D5 C5 A4 C5 . D5 F5 D5 . C5 . D5 . . .',
      bass: 'D3 A3 D3 A3 C3 G3 C3 G3 A#2 F3 A#2 F3 A2 E3 A2 E3 D3 A3 D3 A3 F2 C3 F2 C3 G2 D3 C3 G2 D3 A3 D3 D3', drum: 1 },
    reg: { bpm: 138, lead: 'triangle', mel: 'E5 . C5 D5 E5 . G5 . A5 G5 E5 C5 D5 . . . E5 . G5 A5 C6 . A5 G5 E5 D5 C5 D5 C5 . . .',
      bass: 'C3 G3 C3 G3 A2 E3 A2 E3 F2 C3 F2 C3 G2 D3 G2 D3', drum: 1 },
    rt: { bpm: 128, lead: 'sine', mel: 'G4 . A4 C5 . A4 G4 . E4 . G4 A4 . . . . C5 . D5 E5 . D5 C5 . A4 . C5 G4 . . . . E5 . D5 C5 . D5 A4 . C5 . A4 G4 . E4 G4 . A4 . C5 D5 . C5 A4 . G4 . . . . . . .',
      bass: 'C3 E3 G3 E3 A2 C3 E3 C3 F2 A2 C3 A2 G2 B2 D3 B2', drum: 0 },
    battle: { bpm: 165, lead: 'sawtooth', mel: 'E4 E4 G4 E4 A4 E4 G4 E4 E4 E4 G4 A4 A#4 A4 G4 E4 E4 E4 G4 E4 A4 E4 C5 A4 B4 A4 G4 F#4 E4 . E5 .',
      bass: 'E2 E2 E3 E2 E2 E2 E3 E2 C3 C3 C3 C3 B2 B2 B2 B2', drum: 1 },
  };

  function bgm(name) {
    if (current === name) return;
    current = name; clearInterval(timer);
    if (!name || !ac) return;
    const s = SONGS[name], step = 30 / s.bpm, mel = s.mel.split(' '), bass = s.bass.split(' ');
    let i = 0, t = ac.currentTime + 0.08;
    timer = setInterval(() => {
      if (t < ac.currentTime - 0.5) t = ac.currentTime + 0.05;   // タブ復帰時に溜まった音を捨てる
      while (t < ac.currentTime + 0.18) {
        const n = mel[i % mel.length];
        if (n !== '.') tone(freq(n), t, step * 1.5, { type: s.lead, v: s.lead === 'sawtooth' || s.lead === 'square' ? 0.11 : 0.28, bus: bgmBus });
        if (i % 2 === 0) tone(freq(bass[(i / 2) % bass.length]), t, step * 1.8, { type: 'triangle', v: 0.26, bus: bgmBus });
        if (s.drum) { noise(t, 0.03, { v: i % 2 ? 0.1 : 0.04, hp: 6000, bus: bgmBus }); if (i % 4 === 0) tone(140, t, 0.12, { type: 'sine', v: 0.5, to: 45, bus: bgmBus }); if (i % 4 === 2) noise(t, 0.09, { v: 0.16, hp: 1500, bus: bgmBus }); }
        i++; t += step;
      }
    }, 40);
  }

  root.Sound = {
    init, bgm,
    play(name, ...a) { if (ac && volume > 0) FX[name](...a); },
    setVolume(v) { volume = v; if (master) master.gain.value = v; },
  };
})(window);
