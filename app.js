
const video = document.getElementById('video');
const distanceEl = document.getElementById('distance');
const statusEl = document.getElementById('status');

let currentStream = null;
let facingMode = 'user';

async function startCamera() {
  if (currentStream) currentStream.getTracks().forEach(t => t.stop());
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode }
  });
  currentStream = stream;
  video.srcObject = stream;
}

document.getElementById('btnFront').onclick = () => {
  facingMode = 'user';
  startCamera();
};

document.getElementById('btnBack').onclick = () => {
  facingMode = { exact: 'environment' };
  startCamera();
};

// ---- LiDAR / WebXR ----
let xrSession = null;
let xrRefSpace = null;
let lastDepth = null;

document.getElementById('btnAR').onclick = async () => {
  if (!navigator.xr) {
    statusEl.innerHTML = '<span class="error">Ошибка: WebXR не поддерживается этим браузером</span>';
    return;
  }

  try {
    xrSession = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['depth-sensing'],
      depthSensing: {
        usagePreference: ['cpu-optimized'],
        dataFormatPreference: ['float32']
      }
    });

    xrRefSpace = await xrSession.requestReferenceSpace('local');
    statusEl.textContent = 'LiDAR активен';
    xrSession.requestAnimationFrame(onXRFrame);

  } catch (e) {
    statusEl.innerHTML = '<span class="error">Ошибка: LiDAR недоступен на устройстве</span>';
  }
};

function onXRFrame(t, frame) {
  const pose = frame.getViewerPose(xrRefSpace);
  if (pose) {
    const view = pose.views[0];
    const depthInfo = frame.getDepthInformation(view);
    if (depthInfo) {
      const x = Math.floor(depthInfo.width / 2);
      const y = Math.floor(depthInfo.height / 2);
      const d = depthInfo.getDepth(x, y); // метры
      if (Number.isFinite(d)) {
        lastDepth = d;
      }
    }
  }
  xrSession.requestAnimationFrame(onXRFrame);
}

// ---- 0.1 сек обновление + сглаживание ----
let smooth = null;
setInterval(() => {
  if (lastDepth) {
    smooth = smooth == null ? lastDepth : smooth * 0.7 + lastDepth * 0.3;
    distanceEl.textContent = smooth.toFixed(2) + ' м';
  }
}, 100);
