// Client-side Video & Image Analysis / Biomechanics Module (100% local in browser)
// Supports videos (frame-by-frame playback, slow-motion, A-B trim loop) and static
// images (PNG, JPG, WebP), manual 3-point goniometer angles, line/axis inclination,
// arrows, circles, sport-adapted gesture presets, on-demand MediaPipe Pose Landmarker
// skeleton detection, session snapshots, and annotated PNG export.

const FRAME_STEP_SEC = 1 / 30;

const SPORT_GESTURE_PRESETS = {
  rugby: [
    {
      id: 'scrum',
      label: 'Scrum',
      tip: 'Entrada al scrum: buscá espalda recta (0°–15° vs piso), rodillas ~100°–125° y cadera alineada con los hombros en el impacto.'
    },
    {
      id: 'kick',
      label: 'Patada',
      tip: 'Patada a palos / juego: revisá la inclinación del tronco al apoyar, rodilla de apoyo (~140°–165°) y extensión de la pierna ejecutora.'
    },
    {
      id: 'tackle',
      label: 'Tackle',
      tip: 'Postura de tackle: chequeá rodillas flexionadas (~105°–130°), espalda plana con cabeza afuera y cadera baja para empujar.'
    }
  ],
  football: [
    {
      id: 'shot',
      label: 'Remate',
      tip: 'Remate / pase largo: observá inclinación lateral del tronco, distancia del pie de apoyo y flexión de rodilla de apoyo (~135°–160°).'
    },
    {
      id: 'header',
      label: 'Cabeceo',
      tip: 'Salto y cabeceo: medí la flexión de rodillas en la carga previa (~110°–135°), arqueo del tronco y extensión completa al impactar.'
    },
    {
      id: 'sprint',
      label: 'Sprint',
      tip: 'Aceleración y carrera: revisá el ángulo del tronco en salida (~35°–50° vs piso), extensión de cadera y codos cerca de 90°.'
    }
  ],
  futsal: [
    {
      id: 'puntazo',
      label: 'Remate rápido',
      tip: 'Remate en espacio reducido: verificá centro de gravedad bajo, rodilla de apoyo firme y recorrido corto del tobillo al impacto.'
    },
    {
      id: 'pivot',
      label: 'Frenada / giro',
      tip: 'Frenada y cambio de dirección: controlá rodilla sin colapso hacia adentro, flexión de cadera y base de pies ancha.'
    },
    {
      id: 'pass',
      label: 'Pase tenso',
      tip: 'Control y pase con suela/interior: analizá inclinación del tronco sobre la pelota y alineación cadera–rodilla–tobillo.'
    }
  ],
  basketball: [
    {
      id: 'jumpshot',
      label: 'Tiro',
      tip: 'Tiro en suspensión: buscá codo de tiro alineado (~85°–95° antes de soltar), muñeca cargada y rodillas en ~120°–140°.'
    },
    {
      id: 'layup',
      label: 'Bandeja',
      tip: 'Impulso y bandeja: observá la flexión de la pierna de batida, elevación de rodilla libre y extensión del brazo en el punto alto.'
    },
    {
      id: 'defense',
      label: 'Defensa',
      tip: 'Postura defensiva: chequeá cadera baja, rodillas ~100°–125° y tronco erguido (60°–75° vs piso) con peso equilibrado.'
    }
  ],
  volleyball: [
    {
      id: 'spike',
      label: 'Remate',
      tip: 'Ataque / remate: revisá la carga de rodillas en batida (~105°–130°), apertura de hombro y codo del brazo ejecutor alto al contacto.'
    },
    {
      id: 'receive',
      label: 'Recepción',
      tip: 'Mancheta / recepción: controlá rodillas flexionadas (~110°–135°), inclinación estable del tronco y plataforma de brazos plana.'
    },
    {
      id: 'block',
      label: 'Bloqueo',
      tip: 'Salto de bloqueo: medí la flexión previa simétrica de ambas rodillas, tronco vertical y extensión total de brazos sobre la red.'
    }
  ],
  hockey: [
    {
      id: 'dragflick',
      label: 'Arrastrada',
      tip: 'Córner corto / arrastrada: analizá profundidad de la zancada, rodilla delantera flexionada (~95°–120°) y eje bajo de hombros.'
    },
    {
      id: 'hit',
      label: 'Pegada',
      tip: 'Pegada / barrida: revisá separación de pies, inclinación del tronco hacia la bocha y rotación de cadera en el golpe.'
    },
    {
      id: 'stance',
      label: 'Postura def.',
      tip: 'Postura defensiva baja: verificá cadera descendida, espalda firme sin encorvarse y alineación rodilla–tobillo en el desplazamiento.'
    }
  ],
  handball: [
    {
      id: 'jumpshot',
      label: 'Salto y tiro',
      tip: 'Lanzamiento en salto: controlá carga de batida, armado del codo (~90° o más abierto) y rotación del tronco respecto a la cadera.'
    },
    {
      id: 'feint',
      label: 'Finta',
      tip: 'Finta y cambio de dirección: observá flexión de rodilla en el apoyo de freno, inclinación del cuerpo y estabilidad de tobillo.'
    },
    {
      id: 'defense',
      label: 'Defensa',
      tip: 'Desplazamiento y contacto defensivo: buscá base ancha, centro de gravedad bajo y brazos activos cerca de la altura del hombro.'
    }
  ]
};

const SPORT_LABELS = {
  rugby: 'Rugby',
  football: 'Fútbol',
  futsal: 'Futsal',
  basketball: 'Básquet',
  volleyball: 'Vóley',
  hockey: 'Hockey',
  handball: 'Handball'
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

function isImageFile(file) {
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  if (type.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|gif|bmp)$/i.test(name);
}

function isVideoFile(file) {
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  if (type.startsWith('video/')) return true;
  return /\.(mp4|mov|webm|m4v|ogv)$/i.test(name);
}

export function initVideoAnalysis(options = {}) {
  const showToast = typeof options.showToast === 'function' ? options.showToast : () => {};
  const getClubName = typeof options.getClubName === 'function' ? options.getClubName : () => '';
  const getActiveSport = typeof options.getActiveSport === 'function'
    ? options.getActiveSport
    : () => {
        const sel = document.getElementById('sportSelect');
        return (sel && sel.value) || 'rugby';
      };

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
  const imageEl = document.getElementById('vaImageEl');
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
  const presetSportBadge = document.getElementById('vaPresetSportBadge');
  const anglesCount = document.getElementById('vaAnglesCount');
  const anglesList = document.getElementById('vaAnglesList');
  const btnSaveSnapshot = document.getElementById('btnVaSaveSnapshot');
  const snapshotsList = document.getElementById('vaSnapshotsList');
  const sportSelectEl = document.getElementById('sportSelect');

  const ctx = overlayCanvas.getContext('2d');

  const st = {
    activeView: 'board',
    mediaUrl: '',
    mediaFileName: '',
    mediaType: 'video', // 'video' | 'image'
    hasMedia: false,
    mediaW: 1280,
    mediaH: 720,
    duration: 0,
    playbackRate: 0.5,
    trimIn: null,
    trimOut: null,
    tool: 'angle', // angle | line | arrow | circle
    color: '#facc15',
    annotations: [],
    pendingAnglePts: [],
    dragStart: null,
    dragCurrent: null,
    poseLandmarks: null,
    poseAngles: [],
    poseBusy: false,
    poseLandmarker: null,
    snapshots: [],
    angleCounter: 0,
    imageSnapCounter: 0,
    activeSport: 'rugby',
    activePresetId: ''
  };

  function getActiveMediaEl() {
    if (st.mediaType === 'image' && imageEl) return imageEl;
    return videoEl;
  }

  function getMediaNaturalSize() {
    if (st.mediaType === 'image' && imageEl) {
      return {
        w: imageEl.naturalWidth || 0,
        h: imageEl.naturalHeight || 0
      };
    }
    return {
      w: (videoEl && videoEl.videoWidth) || 0,
      h: (videoEl && videoEl.videoHeight) || 0
    };
  }

  function renderGesturePresetsForSport(sportId) {
    const normalized = SPORT_GESTURE_PRESETS[sportId] ? sportId : 'rugby';
    st.activeSport = normalized;
    const list = SPORT_GESTURE_PRESETS[normalized];
    if (presetSportBadge) {
      presetSportBadge.textContent = SPORT_LABELS[normalized] || 'Rugby';
    }
    if (!presetGroup) return;

    const currentValid = list.some((p) => p.id === st.activePresetId);
    const activeId = currentValid ? st.activePresetId : list[0].id;
    st.activePresetId = activeId;

    presetGroup.innerHTML = '';
    list.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'va-preset-btn' + (preset.id === activeId ? ' is-active' : '');
      btn.dataset.vaPreset = preset.id;
      btn.textContent = preset.label;
      presetGroup.appendChild(btn);
    });

    const activePreset = list.find((p) => p.id === activeId) || list[0];
    if (presetTip && activePreset) {
      presetTip.textContent = activePreset.tip;
    }
  }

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
    if (!toolBanner || !st.hasMedia) {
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
    if (target === 'video') {
      renderGesturePresetsForSport(getActiveSport());
      if (st.hasMedia) {
        syncOverlaySize();
        drawOverlay();
      }
    } else if (target === 'board' && videoEl && !videoEl.paused) {
      videoEl.pause();
      updatePlayButton();
    }
  }

  tabBoard.addEventListener('click', () => switchWorkspaceView('board'));
  tabVideo.addEventListener('click', () => switchWorkspaceView('video'));

  if (sportSelectEl) {
    sportSelectEl.addEventListener('change', () => {
      renderGesturePresetsForSport(sportSelectEl.value || getActiveSport());
    });
  }

  function setControlsEnabled(enabled) {
    const isVideoMode = st.mediaType === 'video';
    const videoControlsOn = enabled && isVideoMode;
    controlsWrap.classList.toggle('is-disabled', !enabled);
    controlsWrap.classList.toggle('is-image-mode', enabled && !isVideoMode);

    [btnExportPng, btnDetectPose, btnSaveSnapshot].forEach((el) => {
      if (el) el.disabled = !enabled;
    });

    [
      btnPrevFrame,
      btnPlayPause,
      btnNextFrame,
      seekBar,
      btnSetTrimIn,
      btnSetTrimOut
    ].forEach((el) => {
      if (el) el.disabled = !videoControlsOn;
    });

    if (speedGroup) {
      speedGroup.querySelectorAll('button').forEach((btn) => {
        btn.disabled = !videoControlsOn;
      });
    }

    if (btnSaveSnapshot) {
      btnSaveSnapshot.textContent = isVideoMode ? '+ Guardar frame' : '+ Guardar captura';
    }

    updateActionButtons();
  }

  function updateActionButtons() {
    const hasAny = st.annotations.length > 0 || Boolean(st.poseLandmarks) || st.pendingAnglePts.length > 0;
    if (btnUndo) btnUndo.disabled = !st.hasMedia || (st.annotations.length === 0 && st.pendingAnglePts.length === 0);
    if (btnClear) btnClear.disabled = !st.hasMedia || !hasAny;
  }

  function updatePlayButton() {
    if (!btnPlayPause) return;
    btnPlayPause.textContent = videoEl.paused ? '▶ Reproducir' : '❚❚ Pausar';
  }

  function updateTimeUI() {
    if (st.mediaType === 'image') {
      if (timeLabel) timeLabel.textContent = 'Imagen estática';
      if (seekBar) seekBar.value = '0';
      if (trimHighlight) trimHighlight.classList.remove('is-active');
      if (btnClearTrim) btnClearTrim.classList.add('is-hidden');
      return;
    }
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
    if (!st.hasMedia || !overlayCanvas) return;
    const mediaEl = getActiveMediaEl();
    if (!mediaEl) return;
    const { w: nw, h: nh } = getMediaNaturalSize();
    const mw = nw || 1280;
    const mh = nh || 720;
    st.mediaW = mw;
    st.mediaH = mh;
    const rect = mediaEl.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const displayW = Math.max(1, Math.round(rect.width || stage.clientWidth || mw));
    const displayH = Math.max(1, Math.round(rect.height || (displayW * mh) / mw));
    overlayCanvas.width = Math.round(displayW * dpr);
    overlayCanvas.height = Math.round(displayH * dpr);
    overlayCanvas.style.width = displayW + 'px';
    overlayCanvas.style.height = displayH + 'px';
    overlayCanvas.style.left = mediaEl.offsetLeft + 'px';
    overlayCanvas.style.top = mediaEl.offsetTop + 'px';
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
        if (idx < 11) return;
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
    if (!st.hasMedia) return;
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
          { x: ann.a.x * st.mediaW, y: ann.a.y * st.mediaH },
          { x: ann.b.x * st.mediaW, y: ann.b.y * st.mediaH },
          { x: ann.c.x * st.mediaW, y: ann.c.y * st.mediaH }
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
          { x: ann.a.x * st.mediaW, y: ann.a.y * st.mediaH },
          { x: ann.b.x * st.mediaW, y: ann.b.y * st.mediaH }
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
    const mediaEl = getActiveMediaEl();
    const { w: mw, h: mh } = getMediaNaturalSize();
    if (!st.hasMedia || !mediaEl || !mw || !mh) return null;
    const entries = getAllAngleEntries();
    const footerH = entries.length > 0 ? Math.round(Math.max(54, mh * 0.095)) : 40;
    const scaleFactor = Math.max(1, mw / 820);

    const out = document.createElement('canvas');
    out.width = mw;
    out.height = mh + footerH;
    const octx = out.getContext('2d');

    octx.drawImage(mediaEl, 0, 0, mw, mh);
    drawAnnotationsOnContext(octx, mw, mh, scaleFactor);

    octx.fillStyle = '#0b1120';
    octx.fillRect(0, mh, mw, footerH);
    octx.fillStyle = 'rgba(96, 165, 250, 0.35)';
    octx.fillRect(0, mh, mw, 2);

    const club = (getClubName() || 'Táctika').trim();
    const sportLbl = SPORT_LABELS[st.activeSport] || '';
    const momentText = st.mediaType === 'image' ? 'Imagen' : `Frame ${formatSec(videoEl.currentTime)}`;
    const leftText = [club, sportLbl, momentText].filter(Boolean).join(' · ');
    const fontSize = Math.round(13 * scaleFactor);
    octx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    octx.fillStyle = '#e2e8f0';
    octx.textBaseline = 'middle';
    octx.textAlign = 'left';
    octx.fillText(leftText, 18 * scaleFactor, mh + footerH / 2);

    if (entries.length > 0) {
      const summary = entries
        .slice(0, 6)
        .map((e) => `${e.label}: ${e.value}`)
        .join('   ·   ');
      octx.font = `600 ${Math.round(12 * scaleFactor)}px system-ui, -apple-system, sans-serif`;
      octx.fillStyle = '#5eead4';
      octx.textAlign = 'right';
      octx.fillText(summary, mw - 18 * scaleFactor, mh + footerH / 2, mw * 0.65);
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
      empty.textContent = 'Guardá momentos clave (o fotos anotadas) para compararlos o descargarlos.';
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

  function resetAnnotationState() {
    st.annotations = [];
    st.pendingAnglePts = [];
    st.dragStart = null;
    st.dragCurrent = null;
    st.poseLandmarks = null;
    st.poseAngles = [];
    st.trimIn = null;
    st.trimOut = null;
  }

  function loadMediaFile(file) {
    if (!file) return;
    const isImg = isImageFile(file);
    const isVid = !isImg && isVideoFile(file);
    if (!isImg && !isVid) {
      setStatus('Formato no compatible. Subí un video (MP4, MOV, WebM) o una imagen (JPG, PNG, WebP).', true);
      return;
    }

    setStatus('', false);
    if (!videoEl.paused) {
      videoEl.pause();
    }
    if (st.mediaUrl) {
      URL.revokeObjectURL(st.mediaUrl);
    }
    st.mediaUrl = URL.createObjectURL(file);
    st.mediaFileName = file.name || (isImg ? 'imagen.png' : 'clip.mp4');
    st.mediaType = isImg ? 'image' : 'video';
    resetAnnotationState();

    if (isImg) {
      if (!imageEl) return;
      videoEl.classList.add('is-hidden');
      videoEl.removeAttribute('src');
      videoEl.load();
      st.duration = 0;
      imageEl.src = st.mediaUrl;
      return;
    }

    if (imageEl) {
      imageEl.classList.add('is-hidden');
      imageEl.removeAttribute('src');
    }
    videoEl.src = st.mediaUrl;
    videoEl.playbackRate = st.playbackRate;
    videoEl.load();
  }

  if (imageEl) {
    imageEl.addEventListener('load', () => {
      if (st.mediaType !== 'image' || !st.mediaUrl) return;
      st.hasMedia = true;
      st.duration = 0;
      dropPrompt.classList.add('is-hidden');
      videoEl.classList.add('is-hidden');
      imageEl.classList.remove('is-hidden');
      overlayCanvas.classList.remove('is-hidden');
      setControlsEnabled(true);
      syncOverlaySize();
      updateTimeUI();
      updateToolBanner();
      renderAnglesPanel();
      drawOverlay();
      setStatus(`Imagen cargada localmente: ${st.mediaFileName} (${imageEl.naturalWidth}×${imageEl.naturalHeight} px).`);
    });

    imageEl.addEventListener('error', () => {
      if (st.mediaType !== 'image') return;
      setStatus('No se pudo abrir esta imagen. Probá con JPG, PNG o WebP.', true);
    });
  }

  videoEl.addEventListener('loadedmetadata', () => {
    if (st.mediaType !== 'video') return;
    st.hasMedia = true;
    st.duration = videoEl.duration || 0;
    videoEl.playbackRate = st.playbackRate;
    dropPrompt.classList.add('is-hidden');
    if (imageEl) imageEl.classList.add('is-hidden');
    videoEl.classList.remove('is-hidden');
    overlayCanvas.classList.remove('is-hidden');
    setControlsEnabled(true);
    syncOverlaySize();
    updateTimeUI();
    updatePlayButton();
    updateToolBanner();
    renderAnglesPanel();
    drawOverlay();
    setStatus(`Video cargado localmente: ${st.mediaFileName} (${formatSec(st.duration)}).`);
  });

  videoEl.addEventListener('error', () => {
    if (st.mediaType !== 'video' || !st.mediaUrl) return;
    setStatus('No se pudo reproducir este archivo de video. Probá exportarlo en MP4 (H.264).', true);
  });

  videoEl.addEventListener('timeupdate', () => {
    if (!st.hasMedia || st.mediaType !== 'video') return;
    if (st.trimOut !== null && videoEl.currentTime >= st.trimOut) {
      videoEl.currentTime = st.trimIn ?? 0;
    }
    updateTimeUI();
  });

  videoEl.addEventListener('play', () => {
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
      if (file) loadMediaFile(file);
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
    if (file) loadMediaFile(file);
  });

  overlayCanvas.addEventListener('pointerdown', (e) => {
    if (!st.hasMedia) return;
    if (st.mediaType === 'video' && !videoEl.paused) videoEl.pause();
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
      (st.dragCurrent.x - st.dragStart.x) * st.mediaW,
      (st.dragCurrent.y - st.dragStart.y) * st.mediaH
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

  const stepFrame = (dir) => {
    if (!st.hasMedia || st.mediaType !== 'video') return;
    if (!videoEl.paused) videoEl.pause();
    const next = Math.max(0, Math.min(st.duration, videoEl.currentTime + dir * FRAME_STEP_SEC));
    videoEl.currentTime = next;
    updateTimeUI();
  };

  if (btnPrevFrame) btnPrevFrame.addEventListener('click', () => stepFrame(-1));
  if (btnNextFrame) btnNextFrame.addEventListener('click', () => stepFrame(1));

  if (btnPlayPause) {
    btnPlayPause.addEventListener('click', () => {
      if (!st.hasMedia || st.mediaType !== 'video') return;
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
      if (!st.hasMedia || st.mediaType !== 'video' || !st.duration) return;
      if (!videoEl.paused) videoEl.pause();
      videoEl.currentTime = (Number(seekBar.value) / 100) * st.duration;
      updateTimeUI();
    });
  }

  if (speedGroup) {
    speedGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-va-speed]');
      if (!btn || btn.disabled) return;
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
      if (!st.hasMedia || st.mediaType !== 'video') return;
      st.trimIn = videoEl.currentTime;
      if (st.trimOut !== null && st.trimOut <= st.trimIn) st.trimOut = null;
      updateTimeUI();
      showToast('Inicio A marcado en ' + formatSec(st.trimIn));
    });
  }
  if (btnSetTrimOut) {
    btnSetTrimOut.addEventListener('click', () => {
      if (!st.hasMedia || st.mediaType !== 'video') return;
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

  if (presetGroup) {
    presetGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-va-preset]');
      if (!btn) return;
      const key = btn.dataset.vaPreset;
      const list = SPORT_GESTURE_PRESETS[st.activeSport] || SPORT_GESTURE_PRESETS.rugby;
      const found = list.find((p) => p.id === key);
      if (!found) return;
      st.activePresetId = found.id;
      presetGroup.querySelectorAll('[data-va-preset]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });
      if (presetTip) {
        presetTip.textContent = found.tip;
      }
    });
  }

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
      const mediaEl = getActiveMediaEl();
      const { w: mw, h: mh } = getMediaNaturalSize();
      if (!st.hasMedia || !mediaEl || !mw || !mh || st.poseBusy) return;
      if (st.mediaType === 'video' && !videoEl.paused) videoEl.pause();
      st.poseBusy = true;
      btnDetectPose.disabled = true;
      try {
        const landmarker = await ensurePoseLandmarker();
        setStatus(
          st.mediaType === 'image'
            ? 'Analizando postura en la imagen…'
            : 'Analizando postura del cuadro actual…'
        );
        const tmp = document.createElement('canvas');
        tmp.width = mw;
        tmp.height = mh;
        tmp.getContext('2d').drawImage(mediaEl, 0, 0, tmp.width, tmp.height);
        const result = landmarker.detect(tmp);
        if (!result || !result.landmarks || !result.landmarks[0]) {
          st.poseLandmarks = null;
          st.poseAngles = [];
          setStatus(
            'No se distinguió una persona clara (en jugadas cerradas usá el modo manual «Ángulo (3 pts)»).',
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
        setStatus(`Pose detectada: ${computed.length} ángulos calculados.`);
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
        btnDetectPose.disabled = !st.hasMedia;
      }
    });
  }

  if (btnExportPng) {
    btnExportPng.addEventListener('click', () => {
      const url = renderCompositeSnapshotDataUrl();
      if (!url) return;
      const stamp = st.mediaType === 'image'
        ? `imagen-${st.activeSport}`
        : `video-${formatSec(videoEl.currentTime).replace('.', '-')}`;
      downloadDataUrl(url, `tactika-${stamp}.png`);
      showToast('Captura PNG anotada descargada');
    });
  }

  if (btnSaveSnapshot) {
    btnSaveSnapshot.addEventListener('click', () => {
      const url = renderCompositeSnapshotDataUrl();
      if (!url) return;
      if (st.mediaType === 'image') {
        st.imageSnapCounter += 1;
        st.snapshots.unshift({
          dataUrl: url,
          label: `Imagen ${st.imageSnapCounter}`,
          stamp: `img-${st.imageSnapCounter}`
        });
      } else {
        const stamp = formatSec(videoEl.currentTime);
        st.snapshots.unshift({
          dataUrl: url,
          label: `Frame ${stamp}`,
          stamp: stamp.replace('.', '-')
        });
      }
      if (st.snapshots.length > 8) st.snapshots.pop();
      renderSnapshotsList();
      showToast(st.mediaType === 'image' ? 'Captura guardada en la sesión' : 'Frame guardado en la sesión');
    });
  }

  window.addEventListener('resize', () => {
    if (st.activeView === 'video' && st.hasMedia) {
      syncOverlaySize();
      drawOverlay();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (st.activeView !== 'video' || !st.hasMedia) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Escape' && st.pendingAnglePts.length > 0) {
      st.pendingAnglePts = [];
      updateToolBanner();
      updateActionButtons();
      drawOverlay();
      return;
    }
    if (st.mediaType !== 'video') return;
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

  renderGesturePresetsForSport(getActiveSport());

  return {
    switchWorkspaceView,
    onSportChange: (sportId) => renderGesturePresetsForSport(sportId)
  };
}
