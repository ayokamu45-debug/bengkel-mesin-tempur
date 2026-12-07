// Background music (v1.3): two original chiptune loops, synthesised live with WebAudio (no files).
//  - 'lobby'  HANGAR: 96 bpm, A minor, calm arpeggios + triangle bass; the lead melody joins on the
//             second 8 bars.
//  - 'war'    PERANG: 150 bpm, E minor, pumping octave bass, kick/snare/hat, fast arps; the heroic
//             lead joins on the second 8 bars.
// Voices are NES-style: pulse waves (12.5/25/50% duty), a triangle bass and a noise channel.
// A lookahead scheduler queues 16th-note steps; switching tracks fades out and back in.

const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const midi = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return 12 * (+m[2] + 1) + NOTE[m[1]]; };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CHORD = { m: [0, 3, 7], M: [0, 4, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10] };

// melody: per bar, [step, note, length in 16ths]
const TRACKS = {
  lobby: {
    bpm: 96,
    chords: [['A2', 'm'], ['A2', 'm'], ['F2', 'M7'], ['F2', 'M7'], ['D2', 'm7'], ['D2', 'm7'], ['E2', 'm'], ['E2', 'm']],
    lead: [
      [[0, 'E5', 6], [6, 'D5', 2], [8, 'C5', 4], [12, 'A4', 4]],
      [[0, 'B4', 8], [8, 'C5', 4], [12, 'D5', 4]],
      [[0, 'C5', 6], [6, 'A4', 2], [8, 'F4', 8]],
      [[4, 'G4', 4], [8, 'A4', 4], [12, 'C5', 4]],
      [[0, 'D5', 6], [6, 'F5', 2], [8, 'E5', 4], [12, 'D5', 4]],
      [[0, 'A4', 12]],
      [[0, 'B4', 6], [6, 'D5', 2], [8, 'E5', 4], [12, 'G5', 4]],
      [[0, 'E5', 8], [8, 'D5', 4], [12, 'B4', 4]],
    ],
    bar(v, b, chord, root) {
      // soft triangle bass: root, then the fifth
      v.tri(root, 0, 6, 0.22); v.tri(root + 7, 8, 4, 0.16); v.tri(root + 12, 12, 3, 0.12);
      // shimmering 12.5% arpeggio, two octaves up
      const tones = chord.map((c) => root + 24 + c), seq = [0, 1, 2, 3, 2, 1, 0, 1];
      for (let s = 0; s < 16; s++) v.pulse(tones[seq[s % 8] % tones.length] + (s >= 8 && b % 2 ? 12 : 0), s, 1, 0.125, 0.035);
      for (const s of [2, 6, 10, 14]) v.hat(s, 0.012);
    },
    leadVol: 0.05, leadDuty: 0.25,
  },
  war: {
    bpm: 150,
    chords: [['E2', 'm'], ['E2', 'm'], ['C2', 'M'], ['D2', 'M'], ['E2', 'm'], ['E2', 'm'], ['C2', 'M'], ['B1', 'M']],
    lead: [
      [[0, 'E5', 3], [3, 'E5', 1], [4, 'G5', 4], [8, 'B5', 4], [12, 'A5', 2], [14, 'G5', 2]],
      [[0, 'F#5', 6], [6, 'E5', 2], [8, 'D5', 4], [12, 'E5', 4]],
      [[0, 'G5', 3], [3, 'G5', 1], [4, 'E5', 4], [8, 'C5', 4], [12, 'D5', 2], [14, 'E5', 2]],
      [[0, 'F#5', 8], [8, 'A5', 4], [12, 'F#5', 4]],
      [[0, 'E5', 3], [3, 'E5', 1], [4, 'G5', 4], [8, 'B5', 4], [12, 'A5', 2], [14, 'G5', 2]],
      [[0, 'B5', 6], [6, 'A5', 2], [8, 'G5', 4], [12, 'F#5', 4]],
      [[0, 'E5', 4], [4, 'G5', 4], [8, 'C6', 4], [12, 'B5', 4]],
      [[0, 'D#5', 4], [4, 'F#5', 4], [8, 'B5', 8]],
    ],
    bar(v, b, chord, root) {
      // pumping octave bass on 8ths
      for (let s = 0; s < 16; s += 2) v.tri(root + (s % 4 ? 12 : 0), s, 2, 0.26);
      // drums
      v.kick(0, 0.5); v.kick(8, 0.5); if (b % 2) v.kick(10, 0.4);
      v.snare(4, 0.16); v.snare(12, 0.16); if (b === 7) { v.snare(14, 0.12); v.snare(15, 0.12); }
      for (let s = 0; s < 16; s += 2) v.hat(s + 1, 0.02);
      // fast 25% arpeggio
      const tones = chord.map((c) => root + 24 + c);
      for (let s = 0; s < 16; s++) v.pulse(tones[s % tones.length] + (s % 6 === 5 ? 12 : 0), s, 1, 0.25, 0.028);
    },
    leadVol: 0.06, leadDuty: 0.5,
  },
};

const VOL = 0.7; // master level (0.5 was too quiet, 1.6 too loud)

export function createMusic() {
  let ctx = null, master = null, noise = null, bus = null;
  const waves = {};
  let track = null, want = null, step = 0, nextT = 0, timer = null;

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = VOL;
    // a gentle compressor so the louder mix never clips on phone speakers
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.15;
    master.connect(comp).connect(ctx.destination);
    // white-noise buffer for drums
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  // pulse wave of a given duty, from its Fourier series
  function pulseWave(duty) {
    if (waves[duty]) return waves[duty];
    const N = 32, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) re[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    return (waves[duty] = ctx.createPeriodicWave(re, im));
  }
  function tone(t, dur, f, vol, set) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    set(o); o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.setValueAtTime(vol * 0.8, t + Math.max(0.01, dur - 0.03)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  function hit(t, dur, vol, filter, freq) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = filter; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  // voice helpers bound to one bar starting at time t0 with 16th length st
  function voices(t0, st) {
    const at = (s) => t0 + s * st;
    return {
      pulse: (m, s, len, duty, vol) => tone(at(s), len * st * 0.9, hz(m), vol, (o) => o.setPeriodicWave(pulseWave(duty))),
      tri: (m, s, len, vol) => tone(at(s), len * st * 0.95, hz(m), vol, (o) => { o.type = 'triangle'; }),
      hat: (s, vol) => hit(at(s), 0.04, vol, 'highpass', 7000),
      snare: (s, vol) => hit(at(s), 0.14, vol, 'bandpass', 1800),
      kick: (s, vol) => {
        const t = at(s), o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g).connect(bus); o.start(t); o.stop(t + 0.2);
      },
    };
  }
  // queue whole bars a little ahead of the clock
  function tick() {
    if (!track) return;
    const T = TRACKS[track], st = 60 / T.bpm / 4;
    while (nextT < ctx.currentTime + 0.3) {
      const bar = Math.floor(step / 16) % 16, b = bar % 8;
      const [r, q] = T.chords[b], v = voices(nextT, st);
      T.bar(v, b, CHORD[q], midi(r));
      if (bar >= 8) for (const [s, n, len] of T.lead[b]) v.pulse(midi(n), s, len, T.leadDuty, T.leadVol);
      step += 16; nextT += st * 16;
    }
  }
  // Each track plays into its own bus. Switching fades the old bus out and unplugs it, so notes
  // that were already queued (long lead notes ring for ~2 s) can never pile on the next track.
  function fadeBus(sec) {
    if (!bus) return;
    const old = bus, now = ctx.currentTime;
    bus = null;
    old.gain.cancelScheduledValues(now); old.gain.setValueAtTime(old.gain.value, now); old.gain.linearRampToValueAtTime(0.0001, now + sec);
    setTimeout(() => old.disconnect(), sec * 1000 + 100);
  }
  function start(name) {
    fadeBus(0.3);
    track = name; step = 0; nextT = ctx.currentTime + 0.1;
    bus = ctx.createGain(); bus.connect(master);
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.6);
    clearInterval(timer); timer = setInterval(tick, 60); tick();
  }
  return {
    // call from a user gesture (browsers block audio before one)
    unlock() { if (!init()) return; if (ctx.state === 'suspended') ctx.resume(); if (want && !track) start(want); },
    // 'lobby' | 'war' | null (silence)
    play(name) {
      want = name || null;
      if (!ctx || want === track) return;
      if (!want) { this.stop(); return; }
      if (!track) { start(want); return; }
      const next = want;
      fadeBus(0.35);
      track = null; clearInterval(timer);
      setTimeout(() => { if (want === next) start(next); }, 380);
    },
    stop() {
      want = null; track = null; clearInterval(timer);
      if (ctx) fadeBus(0.3);
    },
    pause(on) { if (!ctx) return; on ? ctx.suspend() : ctx.resume(); },
  };
}
