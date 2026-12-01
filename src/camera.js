// camera.js: gets video onto the screen (live camera or an uploaded file)

let stream = null;

function stopStream() {
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null;
}

// Returns the stream, so the microphone can be recorded
export async function startCamera(video) {
  stopStream();
  video.removeAttribute("src");
  video.muted = true; // never play your own voice back (echo)
  const cam = { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: cam, audio: true });
  } catch (e) {
    stream = await navigator.mediaDevices.getUserMedia({ video: cam, audio: false }); // no mic
  }
  video.srcObject = stream;
  await video.play();
  return stream;
}

export async function loadFile(video, file) {
  stopStream();
  video.srcObject = null;
  video.src = URL.createObjectURL(file);
  video.loop = true;
  video.controls = false;
  video.muted = false;
  try {
    await video.play();
  } catch (e) {            // some phones block sound until you tap Record
    video.muted = true;
    await video.play();
  }
}
