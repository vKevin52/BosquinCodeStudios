const videoInput = document.getElementById('videoInput');
const video = document.getElementById('video');
const startTimeInput = document.getElementById('startTime');
const endTimeInput = document.getElementById('endTime');
const watermarkInput = document.getElementById('watermark');
const fontSizeInput = document.getElementById('fontSize');
const previewBtn = document.getElementById('previewBtn');
const exportBtn = document.getElementById('exportBtn');
const statusEl = document.getElementById('status');
const downloadLink = document.getElementById('downloadLink');
const videoMeta = document.getElementById('videoMeta');

let videoUrl = '';

function setStatus(message) {
  statusEl.textContent = message;
}

function clampRange() {
  const duration = Number(video.duration || 0);
  const start = Number(startTimeInput.value || 0);
  const end = Number(endTimeInput.value || 0);

  if (!duration) return { start: 0, end: 0 };

  const fixedStart = Math.min(Math.max(0, start), duration - 0.1);
  const fixedEnd = Math.min(Math.max(fixedStart + 0.1, end), duration);

  startTimeInput.value = fixedStart.toFixed(1);
  endTimeInput.value = fixedEnd.toFixed(1);

  return { start: fixedStart, end: fixedEnd };
}

videoInput.addEventListener('change', () => {
  const file = videoInput.files?.[0];
  if (!file) return;

  if (videoUrl) URL.revokeObjectURL(videoUrl);
  videoUrl = URL.createObjectURL(file);
  video.src = videoUrl;
  downloadLink.classList.add('hidden');
  setStatus('Video cargado. Ajusta inicio/fin y exporta cuando quieras.');

  video.onloadedmetadata = () => {
    startTimeInput.value = '0.0';
    endTimeInput.value = video.duration.toFixed(1);
    videoMeta.textContent = `Duración: ${video.duration.toFixed(2)}s · Resolución: ${video.videoWidth}x${video.videoHeight}`;
  };
});

[startTimeInput, endTimeInput].forEach((input) => {
  input.addEventListener('change', clampRange);
});

previewBtn.addEventListener('click', async () => {
  if (!video.src) {
    setStatus('Primero carga un video para previsualizar.');
    return;
  }

  const { start, end } = clampRange();
  setStatus(`Previsualizando del segundo ${start.toFixed(1)} al ${end.toFixed(1)}.`);

  video.currentTime = start;
  await video.play();

  const stopAt = () => {
    if (video.currentTime >= end) {
      video.pause();
      video.removeEventListener('timeupdate', stopAt);
      setStatus('Previsualización finalizada.');
    }
  };

  video.addEventListener('timeupdate', stopAt);
});

exportBtn.addEventListener('click', async () => {
  if (!video.src) {
    setStatus('Primero carga un video para exportar.');
    return;
  }

  const { start, end } = clampRange();
  if (end <= start) {
    setStatus('El tiempo de fin debe ser mayor que el inicio.');
    return;
  }

  setStatus('Exportando... Esto puede tardar unos segundos.');
  exportBtn.disabled = true;

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth || 1280;
  canvas.height = video.videoHeight || 720;
  const ctx = canvas.getContext('2d');

  const stream = canvas.captureStream(30);
  const recordedChunks = [];

  let mimeType = 'video/webm;codecs=vp9';
  if (!MediaRecorder.isTypeSupported(mimeType)) {
    mimeType = 'video/webm;codecs=vp8';
  }

  const recorder = new MediaRecorder(stream, { mimeType });
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) recordedChunks.push(event.data);
  };

  const drawFrame = () => {
    if (video.paused || video.ended) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const watermark = watermarkInput.value.trim();
    if (watermark) {
      const fontSize = Number(fontSizeInput.value || 28);
      ctx.font = `${fontSize}px sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 3;
      const x = 20;
      const y = canvas.height - 24;
      ctx.strokeText(watermark, x, y);
      ctx.fillText(watermark, x, y);
    }

    requestAnimationFrame(drawFrame);
  };

  recorder.start();
  video.currentTime = start;
  await video.play();
  drawFrame();

  await new Promise((resolve) => {
    const onTimeUpdate = () => {
      if (video.currentTime >= end) {
        video.pause();
        video.removeEventListener('timeupdate', onTimeUpdate);
        resolve();
      }
    };

    video.addEventListener('timeupdate', onTimeUpdate);
  });

  recorder.stop();

  await new Promise((resolve) => {
    recorder.onstop = resolve;
  });

  const blob = new Blob(recordedChunks, { type: mimeType });
  const outputUrl = URL.createObjectURL(blob);
  downloadLink.href = outputUrl;
  downloadLink.classList.remove('hidden');

  setStatus(`Exportación lista. Tamaño: ${(blob.size / 1024 / 1024).toFixed(2)} MB`);
  exportBtn.disabled = false;
});

setStatus('Listo. Carga un video para comenzar a editar.');
