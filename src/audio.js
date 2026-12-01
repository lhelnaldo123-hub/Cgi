// audio.js: everything about sound.
// All sound goes through one mixer, so what you hear is also what gets recorded.

let ctx, recDest, videoSrc, micSrc;
const buffers = {};

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    recDest = ctx.createMediaStreamDestination(); // the recording listens here
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function recordingStream() { ensureAudio(); return recDest.stream; }

// Send a sound to the speakers and to the recording
function out(node) { node.connect(ctx.destination); node.connect(recDest); }

// Uploaded video: its sound is played and recorded through the mixer
export function attachVideo(video) {
  ensureAudio();
  if (videoSrc) return;
  videoSrc = ctx.createMediaElementSource(video);
  out(videoSrc);
}

// Camera: the microphone is recorded only (not played back, so no echo)
export function attachMic(stream) {
  ensureAudio();
  if (micSrc) { micSrc.disconnect(); micSrc = null; }
  if (stream && stream.getAudioTracks().length) {
    micSrc = ctx.createMediaStreamSource(new MediaStream(stream.getAudioTracks()));
    micSrc.connect(recDest);
  }
}

// Play your own sound file, for example assets/sounds/boom.mp3
export async function playSound(url) {
  ensureAudio();
  try {
    if (!buffers[url]) {
      const res = await fetch(url);
      buffers[url] = await ctx.decodeAudioData(await res.arrayBuffer());
    }
    const src = ctx.createBufferSource();
    src.buffer = buffers[url];
    out(src);
    src.start();
  } catch (e) {
    console.warn("Sound not found:", url);
  }
}

// Built-in sci-fi sounds, so effects have sound before you add any files
function sweep(from, to, seconds, volume) {
  ensureAudio();
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), gain = ctx.createGain(), lp = ctx.createBiquadFilter();
  osc.type = "sawtooth";
  lp.type = "lowpass"; lp.frequency.value = 2200;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + seconds * 0.7);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(lp); lp.connect(gain); out(gain);
  osc.start(t); osc.stop(t + seconds + 0.05);
}
export const powerUp = () => sweep(120, 900, 0.7, 0.22);
export const powerDown = () => sweep(700, 90, 0.5, 0.18);
