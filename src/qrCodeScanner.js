const video = document.createElement("video");
video.muted = true;
video.setAttribute("playsinline", ""); // keeps iOS Safari from going fullscreen

const canvasElement = document.getElementById("qr-canvas");
const canvas = canvasElement.getContext("2d", { willReadFrequently: true });

const qrResult = document.getElementById("qr-result");
const outputData = document.getElementById("outputData");
const statusText = document.getElementById("status");
const btnScanQR = document.getElementById("btn-scan-qr");
const scanOptions = document.getElementById("scan-options");
const btnCamera = document.getElementById("use-camera");
const btnPicture = document.getElementById("use-picture");
const btnStop = document.getElementById("stop-camera");
const pictureInput = document.getElementById("picture");

const SCAN_INTERVAL = 150; // ms between attempts to read the camera
const PICTURE_SIZES = [1000, 1800, 600]; // longest side, in pixels, to try in turn

let lastScan = 0;

btnScanQR.onclick = () => {
  scanOptions.hidden = !scanOptions.hidden;
  qrResult.hidden = true;
  statusText.textContent = "";
};

btnCamera.onclick = async () => {
  if (!navigator.mediaDevices) {
    statusText.textContent = "This browser can't use the camera here. Choose a picture instead.";
    return;
  }

  scanOptions.hidden = true;
  btnScanQR.hidden = true;
  statusText.textContent = "Starting the camera…";
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" }
    });
    await video.play();
  } catch (error) {
    stopCamera();
    scanOptions.hidden = false;
    statusText.textContent = cameraProblem(error);
    return;
  }

  statusText.textContent = "Point the camera at a QR code.";
  canvasElement.hidden = false;
  btnStop.hidden = false;
  requestAnimationFrame(tick);
};

btnStop.onclick = () => {
  stopCamera();
  statusText.textContent = "";
};

btnPicture.onclick = () => {
  pictureInput.value = ""; // so the same picture can be chosen twice
  pictureInput.click();
};

pictureInput.onchange = async () => {
  const file = pictureInput.files[0];
  if (!file) return;

  statusText.textContent = "Reading the picture…";
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const data = readPicture(image);
    if (data === null) {
      statusText.textContent =
        "No QR code found in that picture. Try a closer, sharper one.";
    } else {
      showResult(data);
    }
  } catch (error) {
    statusText.textContent = "That file couldn't be opened as a picture. Try a JPG or PNG.";
  } finally {
    URL.revokeObjectURL(url);
  }
};

function tick(now) {
  if (!video.srcObject) return;

  if (video.readyState >= video.HAVE_CURRENT_DATA) {
    draw(video, video.videoWidth, video.videoHeight);
    if (now - lastScan > SCAN_INTERVAL) {
      lastScan = now;
      const data = readCanvas();
      if (data !== null) {
        stopCamera();
        showResult(data);
        return;
      }
    }
  }
  requestAnimationFrame(tick);
}

// A code can be missed at one size and found at another, so try a few.
function readPicture(image) {
  const longest = Math.max(image.naturalWidth, image.naturalHeight);
  for (const size of PICTURE_SIZES) {
    const scale = Math.min(1, size / longest);
    draw(
      image,
      Math.round(image.naturalWidth * scale),
      Math.round(image.naturalHeight * scale)
    );
    const data = readCanvas();
    if (data !== null) return data;
  }
  return null;
}

function draw(source, width, height) {
  canvasElement.width = width;
  canvasElement.height = height;
  canvas.fillStyle = "white"; // behind pictures with a transparent background
  canvas.fillRect(0, 0, width, height);
  canvas.drawImage(source, 0, 0, width, height);
}

function readCanvas() {
  const { width, height } = canvasElement;
  const code = jsQR(canvas.getImageData(0, 0, width, height).data, width, height);
  return code && code.data ? code.data : null;
}

function stopCamera() {
  if (video.srcObject) {
    video.srcObject.getTracks().forEach(track => track.stop());
    video.srcObject = null;
  }
  canvasElement.hidden = true;
  btnStop.hidden = true;
  btnScanQR.hidden = false;
}

function showResult(data) {
  outputData.textContent = "";
  if (/^https?:\/\//i.test(data)) {
    const link = document.createElement("a");
    link.href = data;
    link.rel = "noopener noreferrer";
    link.target = "_blank";
    link.textContent = data;
    outputData.append(link);
  } else {
    outputData.textContent = data;
  }
  statusText.textContent = "";
  scanOptions.hidden = true;
  qrResult.hidden = false;
}

function cameraProblem(error) {
  if (error.name === "NotAllowedError") {
    return "Camera access is blocked. Allow it in your browser's site settings, or choose a picture.";
  }
  if (error.name === "NotFoundError") {
    return "No camera found on this device. Choose a picture instead.";
  }
  return "The camera couldn't start. Another app may be using it. You can choose a picture instead.";
}
