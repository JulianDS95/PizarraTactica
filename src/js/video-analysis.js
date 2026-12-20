// Client-side Video Analysis & Biomechanics Module (100% local in browser)
// Supports frame-by-frame playback, slow-motion, A-B trim loop, manual 3-point
// goniometer angles, line/axis inclination, arrows, circles, on-demand MediaPipe
// Pose Landmarker skeleton detection, session snapshots, and annotated PNG export.

const FRAME_STEP_SEC = 1 / 30;

const GESTURE_PRESETS = {
  scrum:
    'Entrada al scrum: buscá espalda recta (inclinación cercana a 0°–15°), rodillas ~100°–125° y cadera alineada con los hombros en el impacto.',
  kick:
    'Patada / remate: revisá la inclinación del tronco al apoyar, la flexión de la rodilla de apoyo (~140°–165°) y la extensión de la pierna ejecutora al impacto.',
  sprint:
    'Carrera y apoyo: observá el ángulo de rodilla en máxima flexión, la extensión de cadera en el empuje y el ángulo de codo (~85°–100°).'
};

const POSE_CONNECTIONS = [
  [11, 12],
  [11, 13], [13, 15],
  [12, 14], [14, 16],
  [11, 23], [12, 24],
  [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31],
  [24, 26], [26, 28], [28, 30], [30, 32]
];

function computeAngleDeg(a, b, c) {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const m1 = Math.hypot(v1x, v1y);
  const m2 = Math.hypot(v2x, v2y);
  if (m1 < 1e-4 || m2 < 1e-4) return 0;
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (m1 * m2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function computeLineInclinationDeg(p1, p2) {
  const dx = Math.abs(p2.x - p1.x);
  const dy = Math.abs(p2.y - p1.y);
  if (dx < 1e-4 && dy < 1e-4) return 0;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function formatSec(sec) {
  const v = Math.max(0, Number(sec) || 0);
  return v.toFixed(2) + 's';
}

export function initVideoAnalysis(options = {}) {
  const showToast = typeof options.showToast === 'function' ? options.showToast : () => {};
  const getClubName = typeof options.getClubName === 'function' ? options.getClubName : () => '';

  const tabBoard = document.getElementById('tabWorkspaceBoard');
  const tabVideo = document.getElementById('tabWorkspaceVideo');
  const boardView = document.getElementById('boardWorkspaceView');
  const videoView = document.getElementById('videoAnalysisView');

  if (!tabBoard || !tabVideo || !boardView || !videoView) {
    return null;
  }

  const videoInput = document.getElementById('vaVideoInput');
  const btnUpload = document.getElementById('btnVaUpload');
  const btnUploadInner = document.getElementById('btnVaUploadInner');
  const btnExportPng = document.getElementById('btnVaExportPng');
  const toolGroup = document.getElementById('vaToolGroup');
  const colorGroup = document.getElementById('vaColorGroup');
  const btnDetectPose = document.getElementById('btnVaDetectPose');
  const btnUndo = document.getElementById('btnVaUndo');
  const btnClear = document.getElementById('btnVaClear');
  const stage = document.getElementById('vaStage');
  const dropPrompt = document.getElementById('vaDropPrompt');
  const videoEl = document.getElementById('vaVideoEl');
  const overlayCanvas = document.getElementById('vaOverlayCanvas');
  const toolBanner = document.getElementById('vaToolBanner');
  const controlsWrap = document.getElementById('vaControls');
  const seekBar = document.getElementById('vaSeekBar');
  const trimHighlight = document.getElementById('vaTrimRangeHighlight');
  const btnPrevFrame = document.getElementById('btnVaPrevFrame');
  const btnPlayPause = document.getElementById('btnVaPlayPause');
  const btnNextFrame = document.getElementById('btnVaNextFrame');
  const timeLabel = document.getElementById('vaTimeLabel');
  const speedGroup = document.getElementById('vaSpeedGroup');
  const btnSetTrimIn = document.getElementById('btnVaSetTrimIn');
  const btnSetTrimOut = document.getElementById('btnVaSetTrimOut');
  const btnClearTrim = document.getElementById('btnVaClearTrim');
  const statusBar = document.getElementById('vaStatusBar');
  const presetGroup = document.getElementById('vaPresetGroup');
  const presetTip = document.getElementById('vaPresetTip');
  const anglesCount = document.getElementById('vaAnglesCount');
  const anglesList = document.getElementById('vaAnglesList');
  const btnSaveSnapshot = document.getElementById('btnVaSaveSnapshot');
  const snapshotsList = document.getElementById('vaSnapshotsList');

  const ctx = overlayCanvas.getContext('2d');

  const st = {
    activeView: 'board',
    videoUrl: '',
    videoFileName: '',
    hasVideo: false,
    videoW: 1280,
    videoH: 720,
    duration: 0,
    playbackRate: 0.5,
    trimIn: null,
    trimOut: null,
    tool: 'angle', // angle | line | arrow | circle
    color: '#facc15',
    // Stored annotations in normalized video coordinates (0..1)
    annotations: [],
    pendingAnglePts: [],
    dragStart: null,
    dragCurrent: null,
    poseLandmarks: null, // array of 33 {x,y,z,visibility}
    poseAngles: [], // computed from poseLandmarks
    poseBusy: false,
    poseLandmarker: null,
    snapshots: [],
    angleCounter: 0
  };

  function setStatus(msg, isError = false) {
    if (!statusBar) return;
    if (!msg) {
      statusBar.textContent = '';
      statusBar.classList.add('is-hidden');
      statusBar.classList.remove('is-error');
      return;
    }
    statusBar.textContent = msg;
    statusBar.classList.remove('is-hidden');
    statusBar.classList.toggle('is-error', Boolean(isError));
  }

  function updateToolBanner() {
    if (!toolBanner || !st.hasVideo) {
      if (toolBanner) toolBanner.classList.add('is-hidden');
      return;
    }
    if (st.tool === 'angle') {
      const n = st.pendingAnglePts.length;
      toolBanner.textContent =
        n === 0
          ? 'Ángulo: tocá el primer punto (ej. cadera)'
          : n === 1
            ? 'Ángulo: tocá el vértice / articulación (ej. rodilla)'
            : 'Ángulo: tocá el tercer punto (ej. tobillo)';
      toolBanner.classList.remove('is-hidden');
    } else if (st.tool === 'line') {
      toolBanner.textContent = 'Arrastrá para trazar un eje o línea con su inclinación';
      toolBanner.classList.remove('is-hidden');
    } else if (st.tool === 'arrow') {
      toolBanner.textContent = 'Arrastrá para marcar una flecha de empuje o carrera';
      toolBanner.classList.remove('is-hidden');
    } else if (st.tool === 'circle') {
      toolBanner.textContent = 'Arrastrá para resaltar un punto de apoyo o contacto';
      toolBanner.classList.remove('is-hidden');
    }
  }

  function switchWorkspaceView(view) {
    const target = view === 'video' ? 'video' : 'board';
    st.activeView = target;
    tabBoard.classList.toggle('is-active', target === 'board');
    tabBoard.setAttribute('aria-selected', target === 'board' ? 'true' : 'false');
    tabVideo.classList.toggle('is-active', target === 'video');
    tabVideo.setAttribute('aria-selected', target === 'video' ? 'true' : 'false');
    boardView.classList.toggle('is-hidden', target !== 'board');
    videoView.classList.toggle('is-hidden', target !== 'video');
    if (target === 'video' && st.hasVideo) {
      syncOverlaySize();
      drawOverlay();
    } else if (target === 'board' && !videoEl.paused) {
      videoEl.pause();
      updatePlayButton();
    }
  }

  tabBoard.addEventListener('click', () => switchWorkspaceView('board'));
  tabVideo.addEventListener('click', () => switchWorkspaceView('video'));

  function setControlsEnabled(enabled) {
    controlsWrap.classList.toggle('is-disabled', !enabled);
    [
      btnExportPng,
      btnDetectPose,
      btnPrevFrame,
      btnPlayPause,
      btnNextFrame,
      seekBar,
      btnSetTrimIn,
      btnSetTrimOut,
      btnSaveSnapshot
    ].forEach((el) => {
      if (el) el.disabled = !enabled;
    });
    updateActionButtons();
  }

  function updateActionButtons() {
    const hasAny = st.annotations.length > 0 || Boolean(st.poseLandmarks) || st.pendingAnglePts.length > 0;
    if (btnUndo) btnUndo.disabled = !st.hasVideo || (st.annotations.length === 0 && st.pendingAnglePts.length === 0);
    if (btnClear) btnClear.disabled = !st.hasVideo || !hasAny;
  }

  function updatePlayButton() {
    if (!btnPlayPause) return;
    btnPlayPause.textContent = videoEl.paused ? '▶ Reproducir' : '❚❚ Pausar';
  }

  function updateTimeUI() {
    const dur = st.duration || 0;
    const cur = Math.min(dur, Math.max(0, videoEl.currentTime || 0));
    if (timeLabel) timeLabel.textContent = formatSec(cur) + ' / ' + formatSec(dur);
    if (seekBar && dur > 0) {
      seekBar.value = String((cur / dur) * 100);
    }
    if (trimHighlight && dur > 0) {
      const hasTrim = st.trimIn !== null || st.trimOut !== null;
      if (hasTrim) {
        const startPct = ((st.trimIn ?? 0) / dur) * 100;
        const endPct = ((st.trimOut ?? dur) / dur) * 100;
        trimHighlight.style.left = startPct + '%';
        trimHighlight.style.width = Math.max(0.5, endPct - startPct) + '%';
        trimHighlight.classList.add('is-active');
      } else {
        trimHighlight.classList.remove('is-active');
      }
    }
    if (btnClearTrim) {
      btnClearTrim.classList.toggle('is-hidden', st.trimIn === null && st.trimOut === null);
    }
  }

  function syncOverlaySize() {
    if (!st.hasVideo || !videoEl || !overlayCanvas) return;
    const vw = videoEl.videoWidth || 1280;
    const vh = videoEl.videoHeight || 720;
    st.videoW = vw;
    st.videoH = vh;
    const rect = videoEl.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const displayW = Math.max(1, Math.round(rect.width || stage.clientWidth || vw));
    const displayH = Math.max(1, Math.round(rect.height || (displayW * vh) / vw));
    overlayCanvas.width = Math.round(displayW * dpr);
    overlayCanvas.height = Math.round(displayH * dpr);
    overlayCanvas.style.width = displayW + 'px';
    overlayCanvas.style.height = displayH + 'px';
    overlayCanvas.style.left = videoEl.offsetLeft + 'px';
    overlayCanvas.style.top = videoEl.offsetTop + 'px';
  }

  function getNormPointFromEvent(e) {
    const rect = overlayCanvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width);
    const y = (e.clientY - rect.top) / Math.max(1, rect.height);
    return {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y))
    };
  }

  function drawBadge(targetCtx, text, x, y, bgColor, textColor, scaleFactor = 1) {
    targetCtx.save();
    const fontSize = Math.round(13 * scaleFactor);
    targetCtx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const padX = 7 * scaleFactor;
    const padY = 4 * scaleFactor;
    const w = targetCtx.measureText(text).width + padX * 2;
    const h = fontSize + padY * 2;
    const bx = Math.max(4, Math.min(targetCtx.canvas.width - w - 4, x - w / 2));
    const by = Math.max(4, Math.min(targetCtx.canvas.height - h - 4, y - h / 2));
    targetCtx.fillStyle = bgColor;
    targetCtx.beginPath();
    if (targetCtx.roundRect) {
      targetCtx.roundRect(bx, by, w, h, 6 * scaleFactor);
    } else {
      targetCtx.rect(bx, by, w, h);
    }
    targetCtx.fill();
    targetCtx.fillStyle = textColor;
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = 'center';
    targetCtx.fillText(text, bx + w / 2, by + h / 2);
    targetCtx.restore();
  }

  function drawAnnotationsOnContext(targetCtx, width, height, scaleFactor = 1) {
    // 1. Automatic Pose Skeleton (if detected)
    if (st.poseLandmarks && st.poseLandmarks.length >= 33) {
      const lm = st.poseLandmarks;
      targetCtx.save();
      targetCtx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
      targetCtx.lineWidth = 3 * scaleFactor;
      targetCtx.lineCap = 'round';
      POSE_CONNECTIONS.forEach(([i, j]) => {
        const a = lm[i];
        const b = lm[j];
        if (!a || !b) return;
        if ((a.visibility ?? 1) < 0.35 || (b.visibility ?? 1) < 0.35) return;
        targetCtx.beginPath();
        targetCtx.moveTo(a.x * width, a.y * height);
        targetCtx.lineTo(b.x * width, b.y * height);
        targetCtx.stroke();
      });
      lm.forEach((p, idx) => {
        if (idx < 11) return; // focus on body joints
        if ((p.visibility ?? 1) < 0.35) return;
        targetCtx.beginPath();
        targetCtx.arc(p.x * width, p.y * height, 4.5 * scaleFactor, 0, Math.PI * 2);
        targetCtx.fillStyle = '#0b1120';
        targetCtx.fill();
        targetCtx.lineWidth = 2 * scaleFactor;
        targetCtx.strokeStyle = '#34d399';
        targetCtx.stroke();
      });
      targetCtx.restore();

      st.poseAngles.forEach((pa) => {
        drawBadge(
          targetCtx,
          `${pa.short}: ${pa.deg.toFixed(0)}°`,
          pa.vx * width,
          pa.vy * height - 16 * scaleFactor,
          'rgba(6, 78, 59, 0.9)',
          '#a7f3d0',
          scaleFactor * 0.92
        );
      });
    }

    // 2. Manual annotations
    const drawItem = (ann) => {
      const color = ann.color || '#facc15';
      targetCtx.save();
      targetCtx.strokeStyle = color;
      targetCtx.fillStyle = color;
      targetCtx.lineWidth = 3 * scaleFactor;
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';

      if (ann.type === 'angle') {
        const ax = ann.a.x * width;
        const ay = ann.a.y * height;
        const bx = ann.b.x * width;
        const by = ann.b.y * height;
        const cx = ann.c.x * width;
        const cy = ann.c.y * height;
        const deg = computeAngleDeg({ x: ax, y: ay }, { x: bx, y: by }, { x: cx, y: cy });

        targetCtx.beginPath();
        targetCtx.moveTo(ax, ay);
        targetCtx.lineTo(bx, by);
        targetCtx.lineTo(cx, cy);
        targetCtx.stroke();

        // Draw arc between BA and BC
        const ang1 = Math.atan2(ay - by, ax - bx);
        const ang2 = Math.atan2(cy - by, cx - bx);
        let diff = ang2 - ang1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const arcR = Math.min(34 * scaleFactor, Math.min(Math.hypot(ax - bx, ay - by), Math.hypot(cx - bx, cy - by)) * 0.45);
        if (arcR > 4) {
          targetCtx.beginPath();
          targetCtx.arc(bx, by, arcR, ang1, ang1 + diff, diff < 0);
          targetCtx.strokeStyle = 'rgba(255,255,255,0.85)';
          targetCtx.lineWidth = 2 * scaleFactor;
          targetCtx.stroke();
        }

        [
          { x: ax, y: ay },
          { x: bx, y: by },
          { x: cx, y: cy }
        ].forEach((pt, idx) => {
          targetCtx.beginPath();
          targetCtx.arc(pt.x, pt.y, (idx === 1 ? 6 : 4.5) * scaleFactor, 0, Math.PI * 2);
          targetCtx.fillStyle = color;
          targetCtx.fill();
          targetCtx.strokeStyle = '#0f172a';
          targetCtx.lineWidth = 1.8 * scaleFactor;
          targetCtx.stroke();
        });

        const midAng = ang1 + diff / 2;
        const lx = bx + Math.cos(midAng) * (arcR + 24 * scaleFactor);
        const ly = by + Math.sin(midAng) * (arcR + 24 * scaleFactor);
        drawBadge(
          targetCtx,
          `${deg.toFixed(1)}°`,
          lx,
          ly,
          'rgba(15, 23, 42, 0.9)',
          color,
          scaleFactor
        );
      } else if (ann.type === 'line') {
        const x1 = ann.a.x * width;
        const y1 = ann.a.y * height;
        const x2 = ann.b.x * width;
        const y2 = ann.b.y * height;
        targetCtx.beginPath();
        targetCtx.moveTo(x1, y1);
        targetCtx.lineTo(x2, y2);
        targetCtx.stroke();
        const inc = computeLineInclinationDeg({ x: x1, y: y1 }, { x: x2, y: y2 });
        if (Math.hypot(x2 - x1, y2 - y1) > 24 * scaleFactor) {
          drawBadge(
            targetCtx,
            `${inc.toFixed(1)}° horiz.`,
            (x1 + x2) / 2,
            (y1 + y2) / 2 - 16 * scaleFactor,
            'rgba(15, 23, 42, 0.88)',
            color,
            scaleFactor * 0.9
          );
        }
      } else if (ann.type === 'arrow') {
        const x1 = ann.a.x * width;
        const y1 = ann.a.y * height;
        const x2 = ann.b.x * width;
        const y2 = ann.b.y * height;
        targetCtx.beginPath();
        targetCtx.moveTo(x1, y1);
        targetCtx.lineTo(x2, y2);
        targetCtx.stroke();
        const ang = Math.atan2(y2 - y1, x2 - x1);
        const head = 13 * scaleFactor;
        targetCtx.beginPath();
        targetCtx.moveTo(x2, y2);
        targetCtx.lineTo(x2 - head * Math.cos(ang - Math.PI / 6), y2 - head * Math.sin(ang - Math.PI / 6));
        targetCtx.lineTo(x2 - head * Math.cos(ang + Math.PI / 6), y2 - head * Math.sin(ang + Math.PI / 6));
        targetCtx.closePath();
        targetCtx.fill();
      } else if (ann.type === 'circle') {
        const cx = ann.a.x * width;
        const cy = ann.a.y * height;
        const rx = ann.b.x * width;
        const ry = ann.b.y * height;
        const r = Math.max(8 * scaleFactor, Math.hypot(rx - cx, ry - cy));
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, r, 0, Math.PI * 2);
        targetCtx.stroke();
      }
      targetCtx.restore();
    };

    st.annotations.forEach(drawItem);

    // 3. In-progress angle clicks
    if (st.pendingAnglePts.length > 0) {
      targetCtx.save();
      targetCtx.strokeStyle = st.color;
      targetCtx.fillStyle = st.color;
      targetCtx.lineWidth = 2.5 * scaleFactor;
      if (st.pendingAnglePts.length === 2) {
        targetCtx.beginPath();
        targetCtx.moveTo(st.pendingAnglePts[0].x * width, st.pendingAnglePts[0].y * height);
        targetCtx.lineTo(st.pendingAnglePts[1].x * width, st.pendingAnglePts[1].y * height);
        targetCtx.stroke();
      }
      st.pendingAnglePts.forEach((pt) => {
        targetCtx.beginPath();
        targetCtx.arc(pt.x * width, pt.y * height, 5.5 * scaleFactor, 0, Math.PI * 2);
        targetCtx.fill();
        targetCtx.strokeStyle = '#0f172a';
        targetCtx.lineWidth = 1.6 * scaleFactor;
        targetCtx.stroke();
      });
      targetCtx.restore();
    }

    // 4. Drag preview
    if (st.dragStart && st.dragCurrent && st.tool !== 'angle') {
      drawItem({
        type: st.tool,
        a: st.dragStart,
        b: st.dragCurrent,
        color: st.color
      });
    }
  }

  function drawOverlay() {
    if (!overlayCanvas || !ctx) return;
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    if (!st.hasVideo) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    drawAnnotationsOnContext(ctx, overlayCanvas.width, overlayCanvas.height, dpr);
  }

  function getAllAngleEntries() {
    const entries = [];
    st.poseAngles.forEach((pa) => {
      entries.push({
        source: 'pose',
        label: pa.label,
        value: `${pa.deg.toFixed(1)}°`,
        color: '#34d399'
      });
    });
    st.annotations.forEach((ann, idx) => {
      if (ann.type === 'angle') {
        const deg = computeAngleDeg(
          { x: ann.a.x * st.videoW, y: ann.a.y * st.videoH },
          { x: ann.b.x * st.videoW, y: ann.b.y * st.videoH },
          { x: ann.c.x * st.videoW, y: ann.c.y * st.videoH }
        );
        entries.push({
          source: 'manual',
          annIndex: idx,
          label: ann.label || 'Ángulo',
          value: `${deg.toFixed(1)}°`,
          color: ann.color || '#facc15'
        });
      } else if (ann.type === 'line') {
        const inc = computeLineInclinationDeg(
          { x: ann.a.x * st.videoW, y: ann.a.y * st.videoH },
          { x: ann.b.x * st.videoW, y: ann.b.y * st.videoH }
        );
        entries.push({
          source: 'manual',
          annIndex: idx,
          label: ann.label || 'Inclinación',
          value: `${inc.toFixed(1)}°`,
          color: ann.color || '#facc15'
        });
      }
    });
    return entries;
  }

  function renderAnglesPanel() {
    if (!anglesList || !anglesCount) return;
    const entries = getAllAngleEntries();
    anglesCount.textContent = String(entries.length);
    anglesList.innerHTML = '';
    if (entries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'va-empty-note';
      empty.textContent =
        'Elegí «Ángulo (3 pts)» y tocá extremo → articulación → extremo, o usá «Detectar pose (IA)».';
      anglesList.appendChild(empty);
      return;
    }

    entries.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'va-angle-row';

      const dot = document.createElement('span');
      dot.className = 'va-angle-dot';
      dot.style.backgroundColor = item.color;
      row.appendChild(dot);

      if (item.source === 'manual') {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'va-angle-label-input';
        input.value = item.label;
        input.maxLength = 32;
        input.setAttribute('aria-label', 'Nombre de la medición');
        input.addEventListener('input', () => {
          if (st.annotations[item.annIndex]) {
            st.annotations[item.annIndex].label = input.value;
          }
        });
        row.appendChild(input);
      } else {
        const lbl = document.createElement('span');
        lbl.className = 'va-angle-label-text';
        lbl.textContent = item.label;
        row.appendChild(lbl);
      }

      const val = document.createElement('strong');
      val.className = 'va-angle-value';
      val.textContent = item.value;
      row.appendChild(val);

      if (item.source === 'manual') {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'va-angle-del';
        del.textContent = '×';
        del.title = 'Eliminar medición';
        del.addEventListener('click', () => {
          st.annotations.splice(item.annIndex, 1);
          drawOverlay();
          renderAnglesPanel();
          updateActionButtons();
        });
        row.appendChild(del);
      }

      anglesList.appendChild(row);
    });
  }

  function renderCompositeSnapshotDataUrl() {
    if (!st.hasVideo || !videoEl.videoWidth || !videoEl.videoHeight) return null;
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    const entries = getAllAngleEntries();
    const footerH = entries.length > 0 ? Math.round(Math.max(54, vh * 0.095)) : 40;
    const scaleFactor = Math.max(1, vw / 820);

    const out = document.createElement('canvas');
    out.width = vw;
    out.height = vh + footerH;
    const octx = out.getContext('2d');

    octx.drawImage(videoEl, 0, 0, vw, vh);
    drawAnnotationsOnContext(octx, vw, vh, scaleFactor);

    // Clean summary footer bar
    octx.fillStyle = '#0b1120';
    octx.fillRect(0, vh, vw, footerH);
    octx.fillStyle = 'rgba(96, 165, 250, 0.35)';
    octx.fillRect(0, vh, vw, 2);

    const club = (getClubName() || 'Táctika').trim();
    const leftText = `${club} · Frame ${formatSec(videoEl.currentTime)}`;
    const fontSize = Math.round(13 * scaleFactor);
    octx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    octx.fillStyle = '#e2e8f0';
    octx.textBaseline = 'middle';
    octx.textAlign = 'left';
    octx.fillText(leftText, 18 * scaleFactor, vh + footerH / 2);

    if (entries.length > 0) {
      const summary = entries
        .slice(0, 6)
        .map((e) => `${e.label}: ${e.value}`)
        .join('   ·   ');
      octx.font = `600 ${Math.round(12 * scaleFactor)}px system-ui, -apple-system, sans-serif`;
      octx.fillStyle = '#5eead4';
      octx.textAlign = 'right';
      octx.fillText(summary, vw - 18 * scaleFactor, vh + footerH / 2, vw * 0.68);
    }

    return out.toDataURL('image/png');
  }

  function downloadDataUrl(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function renderSnapshotsList() {
    if (!snapshotsList) return;
    snapshotsList.innerHTML = '';
    if (st.snapshots.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'va-empty-note';
      empty.textContent = 'Guardá momentos clave (ej. Crouch vs Set) para compararlos o descargarlos.';
      snapshotsList.appendChild(empty);
      return;
    }

    st.snapshots.forEach((snap, idx) => {
      const card = document.createElement('div');
      card.className = 'va-snap-card';

      const img = document.createElement('img');
      img.src = snap.dataUrl;
      img.alt = snap.label;
      img.className = 'va-snap-img';
      card.appendChild(img);

      const meta = document.createElement('div');
      meta.className = 'va-snap-meta';
      const title = document.createElement('span');
      title.textContent = snap.label;
      meta.appendChild(title);

      const actions = document.createElement('div');
      actions.className = 'va-snap-actions';
      const dl = document.createElement('button');
      dl.type = 'button';
      dl.className = 'btn btn-ghost btn-xs';
      dl.textContent = 'PNG';
      dl.addEventListener('click', () => {
        downloadDataUrl(snap.dataUrl, `analisis-${snap.stamp}.png`);
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-ghost btn-xs';
      del.textContent = '×';
      del.title = 'Quitar captura';
      del.addEventListener('click', () => {
        st.snapshots.splice(idx, 1);
        renderSnapshotsList();
      });
      actions.appendChild(dl);
      actions.appendChild(del);
      meta.appendChild(actions);

      card.appendChild(meta);
      snapshotsList.appendChild(card);
    });
  }

  function loadVideoFile(file) {
    if (!file) return;
    if (!file.type.startsWith('video/') && !/\.(mp4|mov|webm|m4v|ogv)$/i.test(file.name || '')) {
      setStatus('Formato no compatible. Subí un clip MP4, MOV o WebM.', true);
      return;
    }
    setStatus('', false);
    if (st.videoUrl) {
      URL.revokeObjectURL(st.videoUrl);
    }
    st.videoUrl = URL.createObjectURL(file);
    st.videoFileName = file.name || 'clip.mp4';
    st.annotations = [];
    st.pendingAnglePts = [];
    st.poseLandmarks = null;
    st.poseAngles = [];
    st.trimIn = null;
    st.trimOut = null;
    videoEl.src = st.videoUrl;
    videoEl.playbackRate = st.playbackRate;
    videoEl.load();
  }

  videoEl.addEventListener('loadedmetadata', () => {
    st.hasVideo = true;
    st.duration = videoEl.duration || 0;
    videoEl.playbackRate = st.playbackRate;
    dropPrompt.classList.add('is-hidden');
    videoEl.classList.remove('is-hidden');
    overlayCanvas.classList.remove('is-hidden');
    setControlsEnabled(true);
    syncOverlaySize();
    updateTimeUI();
    updatePlayButton();
    updateToolBanner();
    renderAnglesPanel();
    drawOverlay();
    setStatus(`Video cargado localmente: ${st.videoFileName} (${formatSec(st.duration)}).`);
  });

  videoEl.addEventListener('error', () => {
    setStatus('No se pudo reproducir este archivo de video. Probá exportarlo en MP4 (H.264).', true);
  });

  videoEl.addEventListener('timeupdate', () => {
    if (!st.hasVideo) return;
    if (st.trimOut !== null && videoEl.currentTime >= st.trimOut) {
      videoEl.currentTime = st.trimIn ?? 0;
    }
    updateTimeUI();
  });

  videoEl.addEventListener('play', () => {
    // Clear ephemeral pose overlay when resuming playback so skeleton doesn't freeze out of sync
    if (st.poseLandmarks) {
      st.poseLandmarks = null;
      st.poseAngles = [];
      renderAnglesPanel();
      drawOverlay();
    }
    updatePlayButton();
  });

  videoEl.addEventListener('pause', () => {
    updatePlayButton();
    updateTimeUI();
  });

  const openPicker = () => {
    if (videoInput) {
      videoInput.value = '';
      videoInput.click();
    }
  };
  if (btnUpload) btnUpload.addEventListener('click', openPicker);
  if (btnUploadInner) btnUploadInner.addEventListener('click', (e) => {
    e.stopPropagation();
    openPicker();
  });
  if (dropPrompt) {
    dropPrompt.addEventListener('click', openPicker);
    dropPrompt.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPicker();
      }
    });
  }
  if (videoInput) {
    videoInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) loadVideoFile(file);
    });
  }

  ['dragenter', 'dragover'].forEach((ev) => {
    stage.addEventListener(ev, (e) => {
      e.preventDefault();
      e.stopPropagation();
      stage.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach((ev) => {
    stage.addEventListener(ev, (e) => {
      e.preventDefault();
      e.stopPropagation();
      stage.classList.remove('is-dragover');
    });
  });
  stage.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) loadVideoFile(file);
  });

  // Drawing / Goniometer pointer events
  overlayCanvas.addEventListener('pointerdown', (e) => {
    if (!st.hasVideo) return;
    if (!videoEl.paused) videoEl.pause();
    const pt = getNormPointFromEvent(e);
    if (st.tool === 'angle') {
      st.pendingAnglePts.push(pt);
      if (st.pendingAnglePts.length === 3) {
        st.angleCounter += 1;
        st.annotations.push({
          type: 'angle',
          a: st.pendingAnglePts[0],
          b: st.pendingAnglePts[1],
          c: st.pendingAnglePts[2],
          color: st.color,
          label: `Ángulo ${st.angleCounter}`
        });
        st.pendingAnglePts = [];
        renderAnglesPanel();
      }
      updateToolBanner();
      updateActionButtons();
      drawOverlay();
      return;
    }
    st.dragStart = pt;
    st.dragCurrent = pt;
    overlayCanvas.setPointerCapture?.(e.pointerId);
  });

  overlayCanvas.addEventListener('pointermove', (e) => {
    if (!st.dragStart || st.tool === 'angle') return;
    st.dragCurrent = getNormPointFromEvent(e);
    drawOverlay();
  });

  overlayCanvas.addEventListener('pointerup', () => {
    if (!st.dragStart || !st.dragCurrent || st.tool === 'angle') return;
    const dist = Math.hypot(
      (st.dragCurrent.x - st.dragStart.x) * st.videoW,
      (st.dragCurrent.y - st.dragStart.y) * st.videoH
    );
    if (dist > 8) {
      st.annotations.push({
        type: st.tool,
        a: st.dragStart,
        b: st.dragCurrent,
        color: st.color,
        label: st.tool === 'line' ? 'Eje' : ''
      });
      renderAnglesPanel();
      updateActionButtons();
    }
    st.dragStart = null;
    st.dragCurrent = null;
    drawOverlay();
  });

  // Toolbar controls
  if (toolGroup) {
    toolGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-va-tool]');
      if (!btn) return;
      st.tool = btn.dataset.vaTool;
      st.pendingAnglePts = [];
      st.dragStart = null;
      st.dragCurrent = null;
      toolGroup.querySelectorAll('[data-va-tool]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      updateToolBanner();
      drawOverlay();
    });
  }

  if (colorGroup) {
    colorGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-va-color]');
      if (!btn) return;
      st.color = btn.dataset.vaColor;
      colorGroup.querySelectorAll('[data-va-color]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
    });
  }

  if (btnUndo) {
    btnUndo.addEventListener('click', () => {
      if (st.pendingAnglePts.length > 0) {
        st.pendingAnglePts.pop();
      } else {
        st.annotations.pop();
      }
      updateToolBanner();
      renderAnglesPanel();
      updateActionButtons();
      drawOverlay();
    });
  }

  if (btnClear) {
    btnClear.addEventListener('click', () => {
      st.annotations = [];
      st.pendingAnglePts = [];
      st.poseLandmarks = null;
      st.poseAngles = [];
      updateToolBanner();
      renderAnglesPanel();
      updateActionButtons();
      drawOverlay();
    });
  }

  // Playback & Frame Stepping
  const stepFrame = (dir) => {
    if (!st.hasVideo) return;
    if (!videoEl.paused) videoEl.pause();
    const next = Math.max(0, Math.min(st.duration, videoEl.currentTime + dir * FRAME_STEP_SEC));
    videoEl.currentTime = next;
    updateTimeUI();
  };

  if (btnPrevFrame) btnPrevFrame.addEventListener('click', () => stepFrame(-1));
  if (btnNextFrame) btnNextFrame.addEventListener('click', () => stepFrame(1));

  if (btnPlayPause) {
    btnPlayPause.addEventListener('click', () => {
      if (!st.hasVideo) return;
      if (videoEl.paused) {
        if (st.trimOut !== null && videoEl.currentTime >= st.trimOut) {
          videoEl.currentTime = st.trimIn ?? 0;
        }
        videoEl.play().catch(() => {});
      } else {
        videoEl.pause();
      }
    });
  }

  if (seekBar) {
    seekBar.addEventListener('input', () => {
      if (!st.hasVideo || !st.duration) return;
      if (!videoEl.paused) videoEl.pause();
      videoEl.currentTime = (Number(seekBar.value) / 100) * st.duration;
      updateTimeUI();
    });
  }

  if (speedGroup) {
    speedGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-va-speed]');
      if (!btn) return;
      const spd = Number(btn.dataset.vaSpeed) || 0.5;
      st.playbackRate = spd;
      videoEl.playbackRate = spd;
      speedGroup.querySelectorAll('[data-va-speed]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
    });
  }

  if (btnSetTrimIn) {
    btnSetTrimIn.addEventListener('click', () => {
      if (!st.hasVideo) return;
      st.trimIn = videoEl.currentTime;
      if (st.trimOut !== null && st.trimOut <= st.trimIn) st.trimOut = null;
      updateTimeUI();
      showToast('Inicio A marcado en ' + formatSec(st.trimIn));
    });
  }
  if (btnSetTrimOut) {
    btnSetTrimOut.addEventListener('click', () => {
      if (!st.hasVideo) return;
      st.trimOut = videoEl.currentTime;
      if (st.trimIn !== null && st.trimOut <= st.trimIn) st.trimIn = 0;
      updateTimeUI();
      showToast('Fin B marcado en ' + formatSec(st.trimOut));
    });
  }
  if (btnClearTrim) {
    btnClearTrim.addEventListener('click', () => {
      st.trimIn = null;
      st.trimOut = null;
      updateTimeUI();
    });
  }

  // Gesture presets
  if (presetGroup) {
    presetGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-va-preset]');
      if (!btn) return;
      const key = btn.dataset.vaPreset;
      presetGroup.querySelectorAll('[data-va-preset]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      if (presetTip && GESTURE_PRESETS[key]) {
        presetTip.textContent = GESTURE_PRESETS[key];
      }
    });
  }

  // On-demand MediaPipe Pose Landmarker (runs 100% locally in browser)
  async function ensurePoseLandmarker() {
    if (st.poseLandmarker) return st.poseLandmarker;
    setStatus('Cargando detector de pose en tu navegador (primera vez)…');
    const vision = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs');
    const fileset = await vision.FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
    );
    st.poseLandmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
        delegate: 'GPU'
      },
      runningMode: 'IMAGE',
      numPoses: 1
    });
    return st.poseLandmarker;
  }

  if (btnDetectPose) {
    btnDetectPose.addEventListener('click', async () => {
      if (!st.hasVideo || st.poseBusy) return;
      if (!videoEl.paused) videoEl.pause();
      st.poseBusy = true;
      btnDetectPose.disabled = true;
      try {
        const landmarker = await ensurePoseLandmarker();
        setStatus('Analizando postura del cuadro actual…');
        const tmp = document.createElement('canvas');
        tmp.width = videoEl.videoWidth || 640;
        tmp.height = videoEl.videoHeight || 360;
        tmp.getContext('2d').drawImage(videoEl, 0, 0, tmp.width, tmp.height);
        const result = landmarker.detect(tmp);
        if (!result || !result.landmarks || !result.landmarks[0]) {
          st.poseLandmarks = null;
          st.poseAngles = [];
          setStatus(
            'No se distinguió una persona clara en este frame (en scrums cerrados usá el modo manual «Ángulo (3 pts)»).',
            true
          );
          drawOverlay();
          renderAnglesPanel();
          return;
        }
        const lm = result.landmarks[0];
        st.poseLandmarks = lm;
        const w = tmp.width;
        const h = tmp.height;
        const toPx = (idx) => ({ x: lm[idx].x * w, y: lm[idx].y * h });
        const visOk = (indices) => indices.every((i) => (lm[i]?.visibility ?? 1) >= 0.45);
        const computed = [];

        const candidates = [
          { label: 'Cadera izq.', short: 'Cad. I', pts: [11, 23, 25] },
          { label: 'Cadera der.', short: 'Cad. D', pts: [12, 24, 26] },
          { label: 'Rodilla izq.', short: 'Rod. I', pts: [23, 25, 27] },
          { label: 'Rodilla der.', short: 'Rod. D', pts: [24, 26, 28] },
          { label: 'Codo izq.', short: 'Codo I', pts: [11, 13, 15] },
          { label: 'Codo der.', short: 'Codo D', pts: [12, 14, 16] }
        ];
        candidates.forEach((c) => {
          if (!visOk(c.pts)) return;
          const deg = computeAngleDeg(toPx(c.pts[0]), toPx(c.pts[1]), toPx(c.pts[2]));
          computed.push({
            label: c.label,
            short: c.short,
            deg,
            vx: lm[c.pts[1]].x,
            vy: lm[c.pts[1]].y
          });
        });

        // Trunk inclination vs horizontal (shoulder-to-hip)
        if (visOk([11, 23])) {
          const deg = computeLineInclinationDeg(toPx(11), toPx(23));
          computed.push({
            label: 'Tronco vs piso',
            short: 'Tronco',
            deg,
            vx: (lm[11].x + lm[23].x) / 2,
            vy: (lm[11].y + lm[23].y) / 2
          });
        }

        st.poseAngles = computed;
        setStatus(`Pose detectada: ${computed.length} ángulos calculados en este frame.`);
        renderAnglesPanel();
        updateActionButtons();
        drawOverlay();
      } catch {
        setStatus(
          'No se pudo iniciar la detección automática de pose (sin conexión o bloqueada). El goniómetro manual «Ángulo (3 pts)» funciona sin conexión.',
          true
        );
      } finally {
        st.poseBusy = false;
        btnDetectPose.disabled = !st.hasVideo;
      }
    });
  }

  // Export & Session Snapshots
  if (btnExportPng) {
    btnExportPng.addEventListener('click', () => {
      const url = renderCompositeSnapshotDataUrl();
      if (!url) return;
      const stamp = formatSec(videoEl.currentTime).replace('.', '-');
      downloadDataUrl(url, `tactika-video-${stamp}.png`);
      showToast('Captura PNG anotada descargada');
    });
  }

  if (btnSaveSnapshot) {
    btnSaveSnapshot.addEventListener('click', () => {
      const url = renderCompositeSnapshotDataUrl();
      if (!url) return;
      const stamp = formatSec(videoEl.currentTime);
      st.snapshots.unshift({
        dataUrl: url,
        label: `Frame ${stamp}`,
        stamp: stamp.replace('.', '-')
      });
      if (st.snapshots.length > 8) st.snapshots.pop();
      renderSnapshotsList();
      showToast('Frame guardado en la sesión');
    });
  }

  // Keep overlay synced on resize & keyboard shortcuts inside video tab
  window.addEventListener('resize', () => {
    if (st.activeView === 'video' && st.hasVideo) {
      syncOverlaySize();
      drawOverlay();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (st.activeView !== 'video' || !st.hasVideo) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'ArrowLeft') {
      e.preventDefault();
      stepFrame(-1);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      stepFrame(1);
    } else if (e.code === 'Space') {
      e.preventDefault();
      btnPlayPause?.click();
    }
  });

  return { switchWorkspaceView };
}
