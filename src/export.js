// export.js: records the video + effects together into one video file.
// Every frame, main.js calls drawFrame(); this copies video and effects
// onto a hidden canvas, and the browser records that canvas.

let canvas, ctx, recorder, chunks = [], startedAt = 0, active = false, mime = "";

const TYPES = [
  "video/mp4;codecs=avc1,mp4a.40.2",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];

export const isRecording = () => active;
export const elapsedSeconds = () => Math.floor((performance.now() - startedAt) / 1000);

export function startRecording(w, h, audioStream) {
  if (typeof MediaRecorder === "undefined") return false;
  mime = TYPES.find(t => MediaRecorder.isTypeSupported(t)) || "";
  canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  ctx = canvas.getContext("2d");
  chunks = [];
  const stream = canvas.captureStream(30);
  if (audioStream) audioStream.getAudioTracks().forEach(t => stream.addTrack(t));
  recorder = new MediaRecorder(stream, {
    ...(mime ? { mimeType: mime } : {}),
    videoBitsPerSecond: 8_000_000,
  });
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  recorder.start(1000);
  startedAt = performance.now();
  active = true;
  return true;
}

export function drawFrame(video, fxBack, person, fx, subs, mirrored) {
  if (!active) return;
  const w = canvas.width, h = canvas.height;
  ctx.save();
  if (mirrored) { ctx.translate(w, 0); ctx.scale(-1, 1); } // match the on-screen selfie view
  ctx.drawImage(video, 0, 0, w, h);
  ctx.drawImage(fxBack, 0, 0, w, h);  // effects behind the person
  ctx.drawImage(person, 0, 0, w, h);  // the person cutout
  ctx.drawImage(fx, 0, 0, w, h);      // effects in front
  ctx.restore();
  ctx.drawImage(subs, 0, 0, w, h); // subtitles are never mirrored
}

export function stopRecording() {
  return new Promise(resolve => {
    active = false;
    recorder.onstop = () => {
      const type = recorder.mimeType || mime || "video/webm";
      resolve({ blob: new Blob(chunks, { type }), ext: type.includes("mp4") ? "mp4" : "webm" });
    };
    recorder.stop();
  });
}
