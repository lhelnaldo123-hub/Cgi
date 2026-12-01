// main.js: connects the buttons to the camera, the tracker and the effects

import { startCamera, loadFile } from "./camera.js";
import { initTracker, detect, drawBody, wantMask, drawPerson } from "./tracking.js";
import { initScene, resize, render } from "./scene.js";
import { effects, setEffect, activeCount, backCount, updateEffects } from "./effects/index.js";
import { toPose, smoothPoints } from "./effects/utils.js";
import { ensureAudio, attachVideo, attachMic, recordingStream, playSound, powerUp, powerDown } from "./audio.js";
import { drawSubtitles, startLive, stopLive, captionsSupported, getCues, addCue, removeCue, importCues, parseSubtitleFile } from "./subtitles.js";
import { startRecording, stopRecording, drawFrame, isRecording, elapsedSeconds } from "./export.js";

const $ = id => document.getElementById(id);
const video = $("video"), overlay = $("overlay"), stage = $("stage");
const status = $("status"), btnTrack = $("btnTrack");
const btnRecord = $("btnRecord"), saveLink = $("saveLink");

let showSkeleton = false;
let trackerReady = false;
let smoothed = null;
let source = null; // "camera" or "file"
let sfxOn = true;

const say = text => { status.textContent = text; };

try {
  initScene($("fx"), $("fxback"));
} catch (e) {
  say("This device can’t show 3D effects (WebGL is off).");
}

async function ensureTracker() {
  if (trackerReady) return true;
  say("Loading body tracking…");
  try {
    await initTracker();
    trackerReady = true;
    say("Tracking is ready.");
    return true;
  } catch (e) {
    say("Tracking failed to load. Check your internet connection and try again.");
    return false;
  }
}

function ready() {
  btnTrack.disabled = false;
  btnRecord.disabled = false;
  say("Video is playing. Turn on an effect or body tracking.");
}

$("btnCamera").onclick = async () => {
  try {
    ensureAudio();
    const stream = await startCamera(video);
    attachMic(stream);
    setCaptions(false);
    stage.classList.add("mirror");
    source = "camera";
    ready();
    if (!stream.getAudioTracks().length) say("Video is playing, but the microphone is off, so clips will have no sound.");
  } catch (e) {
    say("Camera blocked. Allow camera access in your browser settings and try again.");
  }
};

$("fileInput").addEventListener("click", () => ensureAudio());
$("fileInput").onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    await loadFile(video, file);
    attachVideo(video);
    attachMic(null);
    setCaptions(false);
    stage.classList.remove("mirror");
    source = "file";
    ready();
  } catch (err) {
    say("This video couldn’t be played. Try an MP4 file.");
  }
};

btnTrack.onclick = async () => {
  showSkeleton = !showSkeleton;
  btnTrack.classList.toggle("on", showSkeleton);
  btnTrack.textContent = showSkeleton ? "Hide body tracking" : "Show body tracking";
  if (showSkeleton) await ensureTracker();
};

// One button per effect
for (const fx of effects) {
  const b = document.createElement("button");
  b.textContent = fx.name;
  b.setAttribute("aria-pressed", "false");
  b.onclick = async () => {
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    b.classList.toggle("on", on);
    setEffect(fx.id, on);
    if (sfxOn) {
      ensureAudio();
      if (on) { fx.sound ? playSound(fx.sound) : powerUp(); } else powerDown();
    }
    if (on) await ensureTracker();
  };
  $("effects").appendChild(b);
}

// Effect sounds on/off
const btnSfx = $("btnSfx");
btnSfx.onclick = () => {
  sfxOn = !sfxOn;
  btnSfx.setAttribute("aria-pressed", String(sfxOn));
  btnSfx.classList.toggle("on", sfxOn);
  btnSfx.textContent = sfxOn ? "Effect sounds on" : "Effect sounds off";
};

// Live captions (camera)
const btnCaptions = $("btnCaptions");
let captionsOn = false;
const captionError = () => { setCaptions(false); say("Captions need microphone access and an internet connection."); };
function setCaptions(on) {
  captionsOn = on;
  btnCaptions.classList.toggle("on", on);
  btnCaptions.setAttribute("aria-pressed", String(on));
  if (on) { startLive($("capLang").value, captionError); say("Live captions are on. Start talking."); }
  else stopLive();
}
btnCaptions.onclick = () => {
  if (!captionsSupported) { say("Live captions aren’t supported in this browser. Try Chrome or Safari."); return; }
  if (!captionsOn && source !== "camera") { say("Live captions work with the camera. For an uploaded video, add subtitle lines below."); return; }
  setCaptions(!captionsOn);
};
$("capLang").onchange = () => { if (captionsOn) { stopLive(); startLive($("capLang").value, captionError); } };

// Subtitle lines (uploaded video)
const cueList = $("cueList");
function renderCues() {
  cueList.innerHTML = "";
  getCues().forEach((c, i) => {
    const li = document.createElement("li");
    li.textContent = `${c.start.toFixed(1)}–${c.end.toFixed(1)}s  ${c.text}`;
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.onclick = () => { removeCue(i); renderCues(); };
    li.append(" ", del);
    cueList.appendChild(li);
  });
}
$("cueNow").onclick = () => {
  const t = video.currentTime || 0;
  $("cueStart").value = t.toFixed(1);
  $("cueEnd").value = (t + 3).toFixed(1);
};
function addLine() {
  const text = $("cueText").value.trim();
  const s = parseFloat($("cueStart").value), e = parseFloat($("cueEnd").value);
  if (!text) { say("Type the subtitle text first."); return; }
  if (!(e > s)) { say("The end time must be after the start time."); return; }
  addCue(text, s, e);
  $("cueText").value = "";
  $("cueStart").value = e.toFixed(1);
  $("cueEnd").value = (e + 3).toFixed(1);
  renderCues();
}
$("cueAdd").onclick = addLine;
$("cueText").onkeydown = ev => { if (ev.key === "Enter") addLine(); };
$("srtInput").onchange = async ev => {
  const f = ev.target.files[0];
  if (!f) return;
  const list = parseSubtitleFile(await f.text());
  ev.target.value = "";
  if (!list.length) { say("No subtitle lines found in that file."); return; }
  importCues(list);
  renderCues();
  say(`Added ${list.length} subtitle lines.`);
};

// Record / stop
btnRecord.onclick = async () => {
  ensureAudio();
  if (isRecording()) { finishRecording(); return; }
  if (!startRecording(video.videoWidth, video.videoHeight, recordingStream())) {
    say("Recording isn’t supported in this browser. Try Chrome or Safari.");
    return;
  }
  saveLink.hidden = true;
  if (source === "file") {              // record an uploaded video from the start, to the end
    video.muted = false;
    video.loop = false;
    video.currentTime = 0;
    video.onended = finishRecording;
    video.play().catch(() => {});
  }
  btnRecord.classList.add("rec");
  say("Recording…");
};

async function finishRecording() {
  if (!isRecording()) return;
  video.onended = null;
  const { blob, ext } = await stopRecording();
  if (source === "file") { video.loop = true; video.play().catch(() => {}); }
  btnRecord.classList.remove("rec");
  btnRecord.textContent = "Record";
  saveLink.href = URL.createObjectURL(blob);
  saveLink.download = `cgi-studio-${Date.now()}.${ext}`;
  saveLink.hidden = false;
  say("Your clip is ready. Tap Save video.");
}

const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function loop(ms) {
  requestAnimationFrame(loop);
  const w = video.videoWidth, h = video.videoHeight;
  if (!w) return;
  resize(w, h);

  const needBack = backCount() > 0;
  wantMask(needBack);
  let pose = null;
  if (trackerReady && (showSkeleton || activeCount() > 0)) {
    const raw = detect(video);
    smoothed = raw ? smoothPoints(smoothed, raw) : null;
    if (smoothed) pose = toPose(smoothed, w, h);
  } else {
    smoothed = null;
  }
  drawBody(overlay, video, showSkeleton ? smoothed : null);
  updateEffects(pose, ms / 1000);
  render(needBack);
  drawPerson($("person"), video, needBack);
  drawSubtitles($("subs"), video, source);
  if (isRecording()) {
    drawFrame(video, $("fxback"), $("person"), $("fx"), $("subs"), stage.classList.contains("mirror"));
    btnRecord.textContent = "Stop " + clock(elapsedSeconds());
  }
}
requestAnimationFrame(loop);
