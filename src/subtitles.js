// subtitles.js: subtitle text on the video.
// Camera: live captions from your voice (browser speech recognition).
// Uploaded video: subtitle lines you add or import from an .srt / .vtt file.

const SR = typeof window !== "undefined" ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const captionsSupported = !!SR;

const cues = [];
let liveText = "", liveAt = 0, recognizer = null, wanted = false;

// ---- subtitle lines -------------------------------------------------------
export const getCues = () => cues;
const sortCues = () => cues.sort((a, b) => a.start - b.start);
export function addCue(text, start, end) { cues.push({ text, start, end }); sortCues(); }
export function removeCue(i) { cues.splice(i, 1); }
export function importCues(list) { cues.push(...list); sortCues(); }

const toSeconds = s => s.trim().replace(",", ".").split(":").map(Number).reduce((a, n) => a * 60 + n, 0);

// Reads .srt and .vtt text into a list of lines
export function parseSubtitleFile(text) {
  const out = [];
  for (const block of text.replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = block.split("\n");
    const i = lines.findIndex(l => l.includes("-->"));
    if (i < 0) continue;
    const [a, b] = lines[i].split("-->");
    const start = toSeconds(a), end = toSeconds(b.trim().split(/\s+/)[0]);
    const body = lines.slice(i + 1).join("\n").replace(/<[^>]+>/g, "").trim();
    if (body && end > start) out.push({ text: body, start, end });
  }
  return out;
}

// ---- live captions --------------------------------------------------------
export function startLive(lang, onError) {
  if (!SR) return false;
  wanted = true;
  recognizer = new SR();
  recognizer.continuous = true;
  recognizer.interimResults = true;
  recognizer.lang = lang;
  recognizer.onresult = e => {
    liveText = e.results[e.results.length - 1][0].transcript.trim();
    liveAt = performance.now();
  };
  recognizer.onerror = e => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") { wanted = false; onError?.(e.error); }
  };
  recognizer.onend = () => { if (wanted) setTimeout(() => { try { recognizer.start(); } catch (e) {} }, 300); };
  try { recognizer.start(); } catch (e) {}
  return true;
}

export function stopLive() {
  wanted = false;
  liveText = "";
  if (recognizer) { try { recognizer.stop(); } catch (e) {} }
}

// ---- drawing --------------------------------------------------------------
function currentText(video, source) {
  if (source === "camera") {
    if (!liveText || performance.now() - liveAt > 3500) return "";
    return liveText.length > 110 ? liveText.slice(-110).replace(/^\S*\s/, "") : liveText;
  }
  const t = video.currentTime;
  const cue = cues.find(c => t >= c.start && t <= c.end);
  return cue ? cue.text : "";
}

function wrap(ctx, text, maxWidth) {
  const lines = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
      else line = test;
    }
    if (line) lines.push(line);
  }
  return lines;
}

// Draws onto its own canvas, which is also copied into recordings
export function drawSubtitles(canvas, video, source) {
  const w = video.videoWidth, h = video.videoHeight;
  if (!w) return;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  const text = currentText(video, source);
  if (!text) return;

  const size = Math.round(h * 0.055);
  ctx.font = `700 ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  ctx.textAlign = "center";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.9)";
  ctx.fillStyle = "#ffffff";
  const lines = wrap(ctx, text, w * 0.84).slice(-3);
  const lineH = size * 1.25;
  let y = h * 0.92 - (lines.length - 1) * lineH;
  for (const l of lines) { ctx.strokeText(l, w / 2, y); ctx.fillText(l, w / 2, y); y += lineH; }
}
