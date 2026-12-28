// Background music: two original loops, composed and rendered by tools/build_music.py.
//  - 'lobby'  MARKAS: 82 bpm, electric piano, guitar and small bronze gongs over a soft beat.
//  - 'war'    PERANG: 112 bpm, low strings, horns and big drums, with a quiet middle part.
// Each file carries PAD seconds of its own end in front and of its start behind, so looping between PAD and
// PAD + len has no gap or click. Only the playing track stays decoded (a decoded one takes ~40 MB).
const PAD = 0.25;
const TRACKS = {
  lobby: { url: new URL('../../media/lobby.mp3?v=1', import.meta.url).href, len: 40 * 4 * 60 / 82, vol: 0.7 },
  war: { url: new URL('../../media/war.mp3?v=1', import.meta.url).href, len: 48 * 4 * 60 / 112, vol: 0.55 },
};

export function createMusic() {
  let ctx = null, want = null, cur = null; // cur = { name, src, gain } of the track that plays (or is loading)
  const files = {};
  const file = (name) => (files[name] ??= fetch(TRACKS[name].url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .catch((e) => { delete files[name]; throw e; }));

  function fade(sec) {
    const old = cur; cur = null;
    if (!old?.src) return;
    const now = ctx.currentTime, g = old.gain.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + sec);
    old.src.stop(now + sec);
  }
  async function start(name) {
    const me = cur = { name }, T = TRACKS[name];
    try {
      const buf = await ctx.decodeAudioData((await file(name)).slice(0)); // decoding empties the array it gets
      if (cur !== me) return;
      const src = me.src = ctx.createBufferSource(), gain = me.gain = ctx.createGain(), now = ctx.currentTime;
      src.buffer = buf; src.loop = true; src.loopStart = PAD; src.loopEnd = PAD + T.len;
      gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(T.vol, now + 0.8);
      src.connect(gain).connect(ctx.destination); src.start(now, PAD);
    } catch { if (cur === me) cur = null; } // no connection: the next tap tries again
  }
  return {
    // call from a user gesture (browsers block audio before one)
    unlock() {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!ctx && AC) ctx = new AC();
      if (ctx?.state === 'suspended') ctx.resume();
      if (ctx && want && !cur) start(want);
    },
    // 'lobby' | 'war' | null (silence)
    play(name) {
      want = name || null;
      if (!ctx || want === (cur?.name || null)) return;
      fade(0.4);
      if (want) start(want);
    },
    stop() { want = null; if (ctx) fade(0.3); },
    pause(on) { if (!ctx) return; on ? ctx.suspend() : ctx.resume(); },
  };
}
