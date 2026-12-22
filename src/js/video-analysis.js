// Client-side Video & Image Analysis / Biomechanics Module (100% local in browser)
// Supports videos (frame-by-frame playback, slow-motion, A-B trim loop) and static
// images (PNG, JPG, WebP), manual 3-point goniometer angles, line/axis inclination,
// draggable full-frame horizontal/vertical limit lines ("topes"), arrows, circles,
// sport-adapted gesture presets, interactive on-demand MediaPipe Pose Landmarker
// detection with direct joint dragging & angle adjustment, session snapshots, and PNG export.

const FRAME_STEP_SEC = 1 / 30;
const GUIDE_COLORS = ['#facc15', '#38bdf8', '#34d399', '#f87171'];
const SCENES_STORAGE_KEY = 'tactika_va_scenes_v1';
const MAX_SAVED_SCENES = 12;

const SPORT_GESTURE_PRESETS = {
  rugby: [
    { id: 'scrum', label: 'Scrum', tip: 'Entrada al scrum: buscá espalda recta (0°–15° vs piso), rodillas ~100°–125° y cadera alineada con los hombros en el impacto.' },
    { id: 'kick', label: 'Patada', tip: 'Patada a palos / juego: revisá la inclinación del tronco al apoyar, rodilla de apoyo (~140°–165°) y extensión de la pierna ejecutora.' },
    { id: 'tackle', label: 'Tackle', tip: 'Postura de tackle: chequeá rodillas flexionadas (~105°–130°), espalda plana con cabeza afuera y cadera baja para empujar.' }
  ],
  football: [
    { id: 'shot', label: 'Remate', tip: 'Remate / pase largo: observá inclinación lateral del tronco, distancia del pie de apoyo y flexión de rodilla de apoyo (~135°–160°).' },
    { id: 'header', label: 'Cabeceo', tip: 'Salto y cabeceo: medí la flexión de rodillas en la carga previa (~110°–135°), arqueo del tronco y extensión completa al impactar.' },
    { id: 'sprint', label: 'Sprint', tip: 'Aceleración y carrera: revisá el ángulo del tronco en salida (~35°–50° vs piso), extensión de cadera y codos cerca de 90°.' }
  ],
  futsal: [
    { id: 'puntazo', label: 'Remate rápido', tip: 'Remate en espacio reducido: verificá centro de gravedad bajo, rodilla de apoyo firme y recorrido corto del tobillo al impacto.' },
    { id: 'pivot', label: 'Frenada / giro', tip: 'Frenada y cambio de dirección: controlá rodilla sin colapso hacia adentro, flexión de cadera y base de pies ancha.' },
    { id: 'pass', label: 'Pase tenso', tip: 'Control y pase con suela/interior: analizá inclinación del tronco sobre la pelota y alineación cadera–rodilla–tobillo.' }
  ],
  basketball: [
    { id: 'jumpshot', label: 'Tiro', tip: 'Tiro en suspensión: buscá codo de tiro alineado (~85°–95° antes de soltar), muñeca cargada y rodillas en ~120°–140°.' },
    { id: 'layup', label: 'Bandeja', tip: 'Impulso y bandeja: observá la flexión de la pierna de batida, elevación de rodilla libre y extensión del brazo en el punto alto.' },
    { id: 'defense', label: 'Defensa', tip: 'Postura defensiva: chequeá cadera baja, rodillas ~100°–125° y tronco erguido (60°–75° vs piso) con peso equilibrado.' }
  ],
  volleyball: [
    { id: 'spike', label: 'Remate', tip: 'Ataque / remate: revisá la carga de rodillas en batida (~105°–130°), apertura de hombro y codo del brazo ejecutor alto al contacto.' },
    { id: 'receive', label: 'Recepción', tip: 'Mancheta / recepción: controlá rodillas flexionadas (~110°–135°), inclinación estable del tronco y plataforma de brazos plana.' },
    { id: 'block', label: 'Bloqueo', tip: 'Salto de bloqueo: medí la flexión previa simétrica de ambas rodillas, tronco vertical y extensión total de brazos sobre la red.' }
  ],
  hockey: [
    { id: 'dragflick', label: 'Arrastrada', tip: 'Córner corto / arrastrada: analizá profundidad de la zancada, rodilla delantera flexionada (~95°–120°) y eje bajo de hombros.' },
    { id: 'hit', label: 'Pegada', tip: 'Pegada / barrida: revisá separación de pies, inclinación del tronco hacia la bocha y rotación de cadera en el golpe.' },
    { id: 'stance', label: 'Postura def.', tip: 'Postura defensiva baja: verificá cadera descendida, espalda firme sin encorvarse y alineación rodilla–tobillo en el desplazamiento.' }
  ],
  handball: [
    { id: 'jumpshot', label: 'Salto y tiro', tip: 'Lanzamiento en salto: controlá carga de batida, armado del codo (~90° o más abierto) y rotación del tronco respecto a la cadera.' },
    { id: 'feint', label: 'Finta', tip: 'Finta y cambio de dirección: observá flexión de rodilla en el apoyo de freno, inclinación del cuerpo y estabilidad de tobillo.' },
    { id: 'defense', label: 'Defensa', tip: 'Desplazamiento y contacto defensivo: buscá base ancha, centro de gravedad bajo y brazos activos cerca de la altura del hombro.' }
  ]
};

const SPORT_LABELS = {
  rugby: 'Rugby', football: 'Fútbol', futsal: 'Futsal',
  basketball: 'Básquet', volleyball: 'Vóley', hockey: 'Hockey', handball: 'Handball'
};

const POSE_GROUP_LABELS = { legs: 'Piernas', trunk: 'Tronco', arms: 'Brazos' };

const LANDMARK_LABELS = {
  11: 'Hombro izq.', 12: 'Hombro der.',
  13: 'Codo izq.', 14: 'Codo der.',
  15: 'Muñeca izq.', 16: 'Muñeca der.',
  23: 'Cadera izq.', 24: 'Cadera der.',
  25: 'Rodilla izq.', 26: 'Rodilla der.',
  27: 'Tobillo izq.', 28: 'Tobillo der.',
  29: 'Talón izq.', 30: 'Talón der.',
  31: 'Punta pie izq.', 32: 'Punta pie der.'
};

const POSE_ANGLE_DEFS = [
  { id: 'knee_l', label: 'Rodilla izq.', short: 'Rod. I', group: 'legs', type: 'angle', pts: [23, 25, 27] },
  { id: 'knee_r', label: 'Rodilla der.', short: 'Rod. D', group: 'legs', type: 'angle', pts: [24, 26, 28] },
  { id: 'hip_l', label: 'Cadera izq.', short: 'Cad. I', group: 'legs', type: 'angle', pts: [11, 23, 25] },
  { id: 'hip_r', label: 'Cadera der.', short: 'Cad. D', group: 'legs', type: 'angle', pts: [12, 24, 26] },
  { id: 'ankle_l', label: 'Tobillo izq.', short: 'Tob. I', group: 'legs', type: 'angle', pts: [25, 27, 31] },
  { id: 'ankle_r', label: 'Tobillo der.', short: 'Tob. D', group: 'legs', type: 'angle', pts: [26, 28, 32] },
  { id: 'trunk', label: 'Tronco vs piso', short: 'Tronco', group: 'trunk', type: 'line', pts: [11, 23] },
  { id: 'shoulder_l', label: 'Hombro izq.', short: 'Hom. I', group: 'arms', type: 'angle', pts: [13, 11, 23] },
  { id: 'shoulder_r', label: 'Hombro der.', short: 'Hom. D', group: 'arms', type: 'angle', pts: [14, 12, 24] },
  { id: 'elbow_l', label: 'Codo izq.', short: 'Codo I', group: 'arms', type: 'angle', pts: [11, 13, 15] },
  { id: 'elbow_r', label: 'Codo der.', short: 'Codo D', group: 'arms', type: 'angle', pts: [12, 14, 16] }
];

const POSE_CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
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
  return Math.max(0, Number(sec) || 0).toFixed(2) + 's';
}

function isImageFile(file) {
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  return type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(name);
}

function isVideoFile(file) {
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  return type.startsWith('video/') || /\.(mp4|mov|webm|m4v|ogv)$/i.test(name);
}

function cloneLandmarks(lm) {
  return Array.isArray(lm) ? lm.map((p) => ({ x: p.x, y: p.y, z: p.z, visibility: p.visibility })) : null;
}

export function initVideoAnalysis(options = {}) {
  const showToast = typeof options.showToast === 'function' ? options.showToast : () => {};
  const getClubName = typeof options.getClubName === 'function' ? options.getClubName : () => '';
  const getActiveSport = typeof options.getActiveSport === 'function'
    ? options.getActiveSport
    : () => (document.getElementById('sportSelect')?.value || 'rugby');

  const tabBoard = document.getElementById('tabWorkspaceBoard');
  const tabVideo = document.getElementById('tabWorkspaceVideo');
  const boardView = document.getElementById('boardWorkspaceView');
  const videoView = document.getElementById('videoAnalysisView');
  if (!tabBoard || !tabVideo || !boardView || !videoView) return null;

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
  const detectOverlay = document.getElementById('vaDetectOverlay');
  const detectOverlayText = document.getElementById('vaDetectOverlayText');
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

  const poseStateBadge = document.getElementById('vaPoseStateBadge');
  const poseThresholdGroup = document.getElementById('vaPoseThresholdGroup');
  const poseControlsRow = document.getElementById('vaPoseControlsRow');
  const toggleSkeleton = document.getElementById('vaToggleSkeleton');
  const btnResetPose = document.getElementById('btnVaResetPose');
  const btnRemovePose = document.getElementById('btnVaRemovePose');
  const poseSummary = document.getElementById('vaPoseSummary');
  const poseFilterBar = document.getElementById('vaPoseFilterBar');
  const poseFilterGroup = document.getElementById('vaPoseFilterGroup');
  const btnShowAllPose = document.getElementById('btnVaShowAllPose');
  const btnHideAllPose = document.getElementById('btnVaHideAllPose');

  const anglesCount = document.getElementById('vaAnglesCount');
  const anglesList = document.getElementById('vaAnglesList');
  const guidesCard = document.getElementById('vaGuidesCard');
  const guidesCount = document.getElementById('vaGuidesCount');
  const guidesList = document.getElementById('vaGuidesList');
  const btnSaveSnapshot = document.getElementById('btnVaSaveSnapshot');
  const snapshotsList = document.getElementById('vaSnapshotsList');
  const sportSelectEl = document.getElementById('sportSelect');

  const btnCompareToggle = document.getElementById('btnVaCompareToggle');
  const stagesGrid = document.getElementById('vaStagesGrid');
  const stageTagA = document.getElementById('vaStageTagA');
  const comparePane = document.getElementById('vaComparePane');
  const refInput = document.getElementById('vaRefInput');
  const btnRefUpload = document.getElementById('btnVaRefUpload');
  const btnRefUploadInner = document.getElementById('btnVaRefUploadInner');
  const btnRefCloneA = document.getElementById('btnVaRefCloneA');
  const btnRefClose = document.getElementById('btnVaRefClose');
  const compareSyncCheck = document.getElementById('vaCompareSync');
  const refEmpty = document.getElementById('vaRefEmpty');
  const refVideoEl = document.getElementById('vaRefVideoEl');
  const refImageEl = document.getElementById('vaRefImageEl');
  const refControls = document.getElementById('vaRefControls');
  const btnRefPrevFrame = document.getElementById('btnVaRefPrevFrame');
  const btnRefPlayPause = document.getElementById('btnVaRefPlayPause');
  const btnRefNextFrame = document.getElementById('btnVaRefNextFrame');
  const refSeekBar = document.getElementById('vaRefSeekBar');
  const refTimeLabel = document.getElementById('vaRefTimeLabel');

  const offlineNotice = document.getElementById('vaOfflineNotice');
  const scenesCount = document.getElementById('vaScenesCount');
  const sceneTitleInput = document.getElementById('vaSceneTitleInput');
  const sceneNotesInput = document.getElementById('vaSceneNotesInput');
  const btnSaveScene = document.getElementById('btnVaSaveScene');
  const scenesList = document.getElementById('vaScenesList');

  const ctx = overlayCanvas.getContext('2d');

  const st = {
    activeView: 'board',
    mediaUrl: '',
    mediaFileName: '',
    mediaType: 'video',
    hasMedia: false,
    mediaW: 1280,
    mediaH: 720,
    duration: 0,
    playbackRate: 0.5,
    trimIn: null,
    trimOut: null,
    tool: 'angle', // select | angle | line | hline | vline | arrow | circle
    color: '#facc15',
    annotations: [],
    guides: [], // [{ id, axis: 'h'|'v', pos: 0..1, label, color, visible }]
    pendingAnglePts: [],
    dragStart: null,
    dragCurrent: null,
    draggingPoint: null, // { annIndex, key: 'a'|'b'|'c' }
    draggingLandmarkIdx: null, // number | null
    hoveredLandmarkIdx: null, // number | null
    draggingGuideId: null, // number | null
    hoveredGuideId: null, // number | null
    poseLandmarks: null,
    poseLandmarksOriginal: null,
    editedJointIndices: new Set(),
    poseAngles: [],
    poseThreshold: 0.45,
    poseGroupFilter: 'all',
    showSkeleton: true,
    selectedKey: null, // 'pose:<id>' | 'manual:<idx>' | 'guide:<id>' | null
    hoveredKey: null,
    poseBusy: false,
    poseLandmarker: null,
    snapshots: [],
    angleCounter: 0,
    guideCounter: 0,
    imageSnapCounter: 0,
    activeSport: 'rugby',
    activePresetId: '',
    compareOpen: false,
    refUrl: '',
    refIsObjectUrl: false,
    refMediaType: '',
    refDuration: 0,
    savedScenes: [],
    poseLoadFailedOffline: false
  };

  function getActiveMediaEl() {
    return st.mediaType === 'image' && imageEl ? imageEl : videoEl;
  }

  function getMediaNaturalSize() {
    if (st.mediaType === 'image' && imageEl) {
      return { w: imageEl.naturalWidth || 0, h: imageEl.naturalHeight || 0 };
    }
    return { w: videoEl?.videoWidth || 0, h: videoEl?.videoHeight || 0 };
  }

  function setActiveTool(toolId) {
    st.tool = toolId;
    st.pendingAnglePts = [];
    st.dragStart = null;
    st.dragCurrent = null;
    st.draggingPoint = null;
    st.draggingLandmarkIdx = null;
    st.draggingGuideId = null;
    st.hoveredLandmarkIdx = null;
    st.hoveredGuideId = null;
    if (toolGroup) {
      toolGroup.querySelectorAll('[data-va-tool]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.vaTool === toolId);
      });
    }
    updateCanvasCursor();
    updateToolBanner();
    drawOverlay();
  }

  function updateCanvasCursor() {
    if (!overlayCanvas) return;
    if (st.tool === 'select') {
      overlayCanvas.style.cursor = st.draggingLandmarkIdx !== null || st.draggingPoint ? 'grabbing' : 'default';
    } else if (st.tool === 'hline') {
      overlayCanvas.style.cursor = 'row-resize';
    } else if (st.tool === 'vline') {
      overlayCanvas.style.cursor = 'col-resize';
    } else {
      overlayCanvas.style.cursor = 'crosshair';
    }
  }

  function renderGesturePresetsForSport(sportId) {
    const normalized = SPORT_GESTURE_PRESETS[sportId] ? sportId : 'rugby';
    st.activeSport = normalized;
    const list = SPORT_GESTURE_PRESETS[normalized];
    if (presetSportBadge) presetSportBadge.textContent = SPORT_LABELS[normalized] || 'Rugby';
    if (!presetGroup) return;

    const activeId = list.some((p) => p.id === st.activePresetId) ? st.activePresetId : list[0].id;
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
    if (presetTip && activePreset) presetTip.textContent = activePreset.tip;
  }

  function setDetectOverlay(visible, text = '') {
    if (!detectOverlay) return;
    if (detectOverlayText && text) detectOverlayText.textContent = text;
    detectOverlay.classList.toggle('is-hidden', !visible);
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
      toolBanner?.classList.add('is-hidden');
      return;
    }
    const messages = {
      select: st.poseAngles.length > 0
        ? 'Seleccionar: arrastrá cualquier articulación de IA, ángulo manual o línea de tope para ajustarla'
        : 'Seleccionar: arrastrá los puntos de un ángulo manual o las líneas de tope',
      angle: st.pendingAnglePts.length === 0
        ? 'Ángulo: tocá el primer punto (ej. cadera)'
        : st.pendingAnglePts.length === 1
          ? 'Ángulo: tocá el vértice / articulación (ej. rodilla)'
          : 'Ángulo: tocá el tercer punto (ej. tobillo)',
      line: 'Arrastrá para trazar un eje o línea con su inclinación',
      hline: 'Tocá donde quieras colocar la línea horizontal de tope (ej. altura de cadera u hombros)',
      vline: 'Tocá donde quieras colocar la plomada vertical de tope (ej. alineación de rodilla o pie)',
      arrow: 'Arrastrá para marcar una flecha de empuje o carrera',
      circle: 'Arrastrá para resaltar un punto de apoyo o contacto'
    };
    const msg = messages[st.tool] || '';
    toolBanner.textContent = msg;
    toolBanner.classList.toggle('is-hidden', !msg);
  }

  const tabTeam = document.getElementById('tabWorkspaceTeam');
  const teamView = document.getElementById('teamWorkspaceView');

  function switchWorkspaceView(view) {
    const target = view === 'video' ? 'video' : view === 'team' ? 'team' : 'board';
    st.activeView = target;
    tabBoard.classList.toggle('is-active', target === 'board');
    tabBoard.setAttribute('aria-selected', String(target === 'board'));
    tabVideo.classList.toggle('is-active', target === 'video');
    tabVideo.setAttribute('aria-selected', String(target === 'video'));
    if (tabTeam) {
      tabTeam.classList.toggle('is-active', target === 'team');
      tabTeam.setAttribute('aria-selected', String(target === 'team'));
    }
    boardView.classList.toggle('is-hidden', target !== 'board');
    videoView.classList.toggle('is-hidden', target !== 'video');
    if (teamView) teamView.classList.toggle('is-hidden', target !== 'team');

    if (target === 'video') {
      renderGesturePresetsForSport(getActiveSport());
      if (st.hasMedia) {
        syncOverlaySize();
        drawOverlay();
      }
    } else if (videoEl && !videoEl.paused) {
      videoEl.pause();
      updatePlayButton();
    }
    if (target === 'team' && typeof window.__tactikaOnTeamViewOpen === 'function') {
      window.__tactikaOnTeamViewOpen();
    }
  }

  window.__tactikaSwitchView = switchWorkspaceView;
  tabBoard.addEventListener('click', () => switchWorkspaceView('board'));
  tabVideo.addEventListener('click', () => switchWorkspaceView('video'));
  if (tabTeam) tabTeam.addEventListener('click', () => switchWorkspaceView('team'));
  sportSelectEl?.addEventListener('change', () => renderGesturePresetsForSport(sportSelectEl.value || getActiveSport()));

  function updatePoseUIState() {
    const hasPose = Boolean(st.poseLandmarks && st.poseAngles.length > 0);
    const enabledCount = st.poseAngles.filter((pa) => pa.enabled).length;
    const hasEdits = st.editedJointIndices.size > 0;

    if (btnDetectPose) btnDetectPose.textContent = hasPose ? 'Re-detectar (IA)' : 'Detectar pose (IA)';
    if (poseStateBadge) {
      if (st.poseBusy) {
        poseStateBadge.textContent = 'Analizando…';
        poseStateBadge.className = 'va-state-badge is-busy';
      } else if (hasPose) {
        poseStateBadge.textContent = `${enabledCount}/${st.poseAngles.length} activos`;
        poseStateBadge.className = 'va-state-badge is-ready';
      } else {
        poseStateBadge.textContent = st.hasMedia ? 'Lista' : 'Sin media';
        poseStateBadge.className = 'va-state-badge';
      }
    }
    poseControlsRow?.classList.toggle('is-hidden', !hasPose);
    btnResetPose?.classList.toggle('is-hidden', !hasPose || !hasEdits);
    poseFilterBar?.classList.toggle('is-hidden', !hasPose);
    if (poseSummary) {
      if (st.poseBusy) {
        poseSummary.textContent = 'Detectando articulaciones y calculando ángulos en tu navegador…';
      } else if (hasPose) {
        poseSummary.textContent = hasEdits
          ? 'Ajustaste articulaciones manualmente. Los ángulos se recalcularon al instante (podés restablecer si querés).'
          : 'Arrastrá cualquier articulación directamente en la imagen si la IA la tomó corrida. También podés tirar líneas de tope.';
      } else if (st.hasMedia) {
        poseSummary.textContent = 'Tocá «Detectar pose (IA)» para calcular hasta 11 ángulos clave, o usá «Tope horiz. / vert.» para referencias.';
      } else {
        poseSummary.textContent = 'Cargá un video o imagen y tocá «Detectar pose (IA)» para calcular y editar ángulos.';
      }
    }
  }

  function updateActionButtons() {
    const hasAny = st.annotations.length > 0 || st.guides.length > 0 || Boolean(st.poseLandmarks) || st.pendingAnglePts.length > 0;
    if (btnUndo) btnUndo.disabled = !st.hasMedia || (st.annotations.length === 0 && st.guides.length === 0 && st.pendingAnglePts.length === 0);
    if (btnClear) btnClear.disabled = !st.hasMedia || !hasAny;
  }

  function setControlsEnabled(enabled) {
    const isVideoMode = st.mediaType === 'video';
    const videoControlsOn = enabled && isVideoMode;
    controlsWrap.classList.toggle('is-disabled', !enabled);
    controlsWrap.classList.toggle('is-image-mode', enabled && !isVideoMode);
    [btnExportPng, btnDetectPose, btnSaveSnapshot, btnSaveScene, btnRefCloneA].forEach((el) => { if (el) el.disabled = !enabled; });
    [btnPrevFrame, btnPlayPause, btnNextFrame, seekBar, btnSetTrimIn, btnSetTrimOut].forEach((el) => { if (el) el.disabled = !videoControlsOn; });
    speedGroup?.querySelectorAll('button').forEach((btn) => { btn.disabled = !videoControlsOn; });
    if (btnSaveSnapshot) btnSaveSnapshot.textContent = isVideoMode ? '+ Guardar frame' : '+ Guardar captura';
    updateActionButtons();
    updatePoseUIState();
  }

  function updatePlayButton() {
    if (btnPlayPause) btnPlayPause.textContent = videoEl.paused ? '▶ Reproducir' : '❚❚ Pausar';
  }

  function updateTimeUI() {
    if (st.mediaType === 'image') {
      if (timeLabel) timeLabel.textContent = 'Imagen estática';
      if (seekBar) seekBar.value = '0';
      trimHighlight?.classList.remove('is-active');
      btnClearTrim?.classList.add('is-hidden');
      return;
    }
    const dur = st.duration || 0;
    const cur = Math.min(dur, Math.max(0, videoEl.currentTime || 0));
    const frameNum = Math.round(cur / FRAME_STEP_SEC);
    if (timeLabel) timeLabel.textContent = `${formatSec(cur)} / ${formatSec(dur)} · c.${frameNum}`;
    if (seekBar && dur > 0) seekBar.value = String((cur / dur) * 100);
    if (trimHighlight && dur > 0) {
      if (st.trimIn !== null || st.trimOut !== null) {
        const startPct = ((st.trimIn ?? 0) / dur) * 100;
        const endPct = ((st.trimOut ?? dur) / dur) * 100;
        trimHighlight.style.left = startPct + '%';
        trimHighlight.style.width = Math.max(0.5, endPct - startPct) + '%';
        trimHighlight.classList.add('is-active');
      } else {
        trimHighlight.classList.remove('is-active');
      }
    }
    btnClearTrim?.classList.toggle('is-hidden', st.trimIn === null && st.trimOut === null);
  }

  function syncOverlaySize() {
    if (!st.hasMedia || !overlayCanvas) return;
    const mediaEl = getActiveMediaEl();
    if (!mediaEl) return;
    const { w: nw, h: nh } = getMediaNaturalSize();
    st.mediaW = nw || 1280;
    st.mediaH = nh || 720;
    const rect = mediaEl.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const displayW = Math.max(1, Math.round(rect.width || stage.clientWidth || st.mediaW));
    const displayH = Math.max(1, Math.round(rect.height || (displayW * st.mediaH) / st.mediaW));
    overlayCanvas.width = Math.round(displayW * dpr);
    overlayCanvas.height = Math.round(displayH * dpr);
    overlayCanvas.style.width = displayW + 'px';
    overlayCanvas.style.height = displayH + 'px';
    overlayCanvas.style.left = mediaEl.offsetLeft + 'px';
    overlayCanvas.style.top = mediaEl.offsetTop + 'px';
  }

  function getNormPointFromEvent(e) {
    const rect = overlayCanvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
    };
  }

  function drawBadge(targetCtx, text, x, y, bgColor, textColor, scaleFactor = 1, borderColor = null) {
    targetCtx.save();
    const fontSize = Math.round(13 * scaleFactor);
    targetCtx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const padX = 8 * scaleFactor;
    const padY = 4.5 * scaleFactor;
    const w = targetCtx.measureText(text).width + padX * 2;
    const h = fontSize + padY * 2;
    const bx = Math.max(4, Math.min(targetCtx.canvas.width - w - 4, x - w / 2));
    const by = Math.max(4, Math.min(targetCtx.canvas.height - h - 4, y - h / 2));
    targetCtx.fillStyle = bgColor;
    targetCtx.beginPath();
    if (targetCtx.roundRect) targetCtx.roundRect(bx, by, w, h, 6 * scaleFactor);
    else targetCtx.rect(bx, by, w, h);
    targetCtx.fill();
    if (borderColor) {
      targetCtx.strokeStyle = borderColor;
      targetCtx.lineWidth = 1.6 * scaleFactor;
      targetCtx.stroke();
    }
    targetCtx.fillStyle = textColor;
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = 'center';
    targetCtx.fillText(text, bx + w / 2, by + h / 2);
    targetCtx.restore();
  }

  function drawAngleArc(targetCtx, ax, ay, bx, by, cx, cy, scaleFactor, strokeColor, lineWidth) {
    const ang1 = Math.atan2(ay - by, ax - bx);
    const ang2 = Math.atan2(cy - by, cx - bx);
    let diff = ang2 - ang1;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const arcR = Math.min(34 * scaleFactor, Math.min(Math.hypot(ax - bx, ay - by), Math.hypot(cx - bx, cy - by)) * 0.45);
    if (arcR > 4) {
      targetCtx.beginPath();
      targetCtx.arc(bx, by, arcR, ang1, ang1 + diff, diff < 0);
      targetCtx.strokeStyle = strokeColor;
      targetCtx.lineWidth = lineWidth;
      targetCtx.stroke();
    }
    return { ang1, diff, arcR };
  }

  function getActiveEditableLandmarkIndices() {
    const set = new Set();
    if (!st.poseLandmarks) return set;
    st.poseAngles.forEach((pa) => {
      if (!pa.enabled) return;
      const def = POSE_ANGLE_DEFS.find((d) => d.id === pa.id);
      if (def) def.pts.forEach((i) => set.add(i));
    });
    if (st.showSkeleton) {
      Object.keys(LANDMARK_LABELS).forEach((k) => {
        const idx = Number(k);
        if ((st.poseLandmarks[idx]?.visibility ?? 1) >= Math.min(0.35, st.poseThreshold)) set.add(idx);
      });
    }
    return set;
  }

  function drawAnnotationsOnContext(targetCtx, width, height, scaleFactor = 1, isExport = false) {
    const focusKey = isExport ? null : (st.hoveredKey || st.selectedKey);
    const hasFocus = Boolean(focusKey && (focusKey.startsWith('pose:') || focusKey.startsWith('manual:')));

    // 1. Full-frame horizontal / vertical limit lines ("topes")
    st.guides.forEach((g) => {
      if (!g.visible) return;
      const key = `guide:${g.id}`;
      const isActive = !isExport && (key === st.selectedKey || key === st.hoveredKey || g.id === st.draggingGuideId || g.id === st.hoveredGuideId);
      const color = g.color || '#facc15';
      targetCtx.save();
      targetCtx.strokeStyle = color;
      targetCtx.lineWidth = (isActive ? 3 : 2) * scaleFactor;
      targetCtx.setLineDash([9 * scaleFactor, 6 * scaleFactor]);
      targetCtx.beginPath();
      if (g.axis === 'h') {
        const y = g.pos * height;
        targetCtx.moveTo(0, y);
        targetCtx.lineTo(width, y);
      } else {
        const x = g.pos * width;
        targetCtx.moveTo(x, 0);
        targetCtx.lineTo(x, height);
      }
      targetCtx.stroke();
      targetCtx.setLineDash([]);

      const labelText = (g.label || (g.axis === 'h' ? 'Tope H' : 'Tope V')).trim();
      const pct = Math.round(g.pos * 100);
      if (g.axis === 'h') {
        const y = g.pos * height;
        drawBadge(
          targetCtx,
          `${labelText} · ${pct}%`,
          Math.max(70 * scaleFactor, Math.min(width - 70 * scaleFactor, 88 * scaleFactor)),
          y - 14 * scaleFactor,
          'rgba(15, 23, 42, 0.9)',
          color,
          scaleFactor * (isActive ? 0.98 : 0.85),
          isActive ? color : 'rgba(255,255,255,0.22)'
        );
      } else {
        const x = g.pos * width;
        drawBadge(
          targetCtx,
          `${labelText} · ${pct}%`,
          x,
          Math.max(20 * scaleFactor, 24 * scaleFactor),
          'rgba(15, 23, 42, 0.9)',
          color,
          scaleFactor * (isActive ? 0.98 : 0.85),
          isActive ? color : 'rgba(255,255,255,0.22)'
        );
      }
      targetCtx.restore();
    });

    // 2. AI Pose Skeleton
    if (st.poseLandmarks && st.poseLandmarks.length >= 33 && st.showSkeleton) {
      const lm = st.poseLandmarks;
      const inSelectMode = !isExport && st.tool === 'select';
      targetCtx.save();
      targetCtx.globalAlpha = hasFocus ? 0.35 : 0.88;
      targetCtx.strokeStyle = 'rgba(52, 211, 153, 0.92)';
      targetCtx.lineWidth = 2.6 * scaleFactor;
      targetCtx.lineCap = 'round';
      POSE_CONNECTIONS.forEach(([i, j]) => {
        const a = lm[i];
        const b = lm[j];
        if (!a || !b) return;
        const visMin = Math.min(0.35, st.poseThreshold);
        if (!st.editedJointIndices.has(i) && (a.visibility ?? 1) < visMin) return;
        if (!st.editedJointIndices.has(j) && (b.visibility ?? 1) < visMin) return;
        targetCtx.beginPath();
        targetCtx.moveTo(a.x * width, a.y * height);
        targetCtx.lineTo(b.x * width, b.y * height);
        targetCtx.stroke();
      });

      lm.forEach((p, idx) => {
        if (idx < 11) return;
        const isEdited = st.editedJointIndices.has(idx);
        const visMin = Math.min(0.35, st.poseThreshold);
        if (!isEdited && (p.visibility ?? 1) < visMin) return;
        const isHovered = !isExport && idx === st.hoveredLandmarkIdx;
        const isDragging = !isExport && idx === st.draggingLandmarkIdx;
        const baseR = inSelectMode ? 6.2 : 4;
        const r = (isDragging ? 8.5 : isHovered ? 7.8 : baseR) * scaleFactor;
        targetCtx.beginPath();
        targetCtx.arc(p.x * width, p.y * height, r, 0, Math.PI * 2);
        targetCtx.fillStyle = isDragging || isHovered ? '#fef08a' : isEdited ? '#facc15' : '#0b1120';
        targetCtx.fill();
        targetCtx.lineWidth = (isDragging || isHovered ? 2.6 : 1.9) * scaleFactor;
        targetCtx.strokeStyle = isEdited ? '#facc15' : '#34d399';
        targetCtx.stroke();
      });
      targetCtx.restore();
    }

    // 3. AI Pose Angles
    const poseToDraw = st.poseAngles.filter((pa) => isExport ? pa.enabled : pa.enabled || `pose:${pa.id}` === focusKey);
    const orderedPose = [...poseToDraw].sort((a, b) => (`pose:${a.id}` === focusKey ? 1 : 0) - (`pose:${b.id}` === focusKey ? 1 : 0));

    orderedPose.forEach((pa) => {
      const isFocused = `pose:${pa.id}` === focusKey;
      const strokeAccent = pa.edited ? '#facc15' : '#34d399';
      targetCtx.save();
      targetCtx.globalAlpha = hasFocus && !isFocused ? 0.36 : 1;

      if (pa.type === 'angle' && pa.a && pa.b && pa.c) {
        const ax = pa.a.x * width, ay = pa.a.y * height;
        const bx = pa.b.x * width, by = pa.b.y * height;
        const cx = pa.c.x * width, cy = pa.c.y * height;

        if (isFocused) {
          targetCtx.strokeStyle = strokeAccent;
          targetCtx.lineWidth = 4.6 * scaleFactor;
          targetCtx.lineCap = 'round';
          targetCtx.lineJoin = 'round';
          targetCtx.beginPath();
          targetCtx.moveTo(ax, ay);
          targetCtx.lineTo(bx, by);
          targetCtx.lineTo(cx, cy);
          targetCtx.stroke();
        }

        const { ang1, diff, arcR } = drawAngleArc(
          targetCtx, ax, ay, bx, by, cx, cy,
          scaleFactor * (isFocused ? 1.15 : 0.85),
          isFocused ? '#fef08a' : 'rgba(167, 243, 208, 0.82)',
          (isFocused ? 2.8 : 1.7) * scaleFactor
        );

        if (isFocused || (!isExport && st.tool === 'select')) {
          [
            { x: ax, y: ay },
            { x: bx, y: by },
            { x: cx, y: cy }
          ].forEach((pt, idx) => {
            targetCtx.beginPath();
            targetCtx.arc(pt.x, pt.y, (idx === 1 ? 6.5 : 5) * scaleFactor, 0, Math.PI * 2);
            targetCtx.fillStyle = idx === 1 ? '#fef08a' : strokeAccent;
            targetCtx.fill();
            targetCtx.strokeStyle = '#0f172a';
            targetCtx.lineWidth = 2 * scaleFactor;
            targetCtx.stroke();
          });
        }

        const midAng = ang1 + diff / 2;
        const dist = arcR + (isFocused ? 28 : 20) * scaleFactor;
        drawBadge(
          targetCtx,
          `${pa.short}: ${pa.deg.toFixed(isFocused ? 1 : 0)}°`,
          bx + Math.cos(midAng) * dist,
          by + Math.sin(midAng) * dist,
          pa.edited ? 'rgba(66, 32, 6, 0.94)' : isFocused ? 'rgba(6, 78, 59, 0.96)' : 'rgba(6, 78, 59, 0.88)',
          isFocused || pa.edited ? '#fef08a' : '#a7f3d0',
          scaleFactor * (isFocused ? 1.04 : 0.9),
          isFocused ? strokeAccent : null
        );
      } else if (pa.type === 'line' && pa.a && pa.b) {
        const x1 = pa.a.x * width, y1 = pa.a.y * height;
        const x2 = pa.b.x * width, y2 = pa.b.y * height;
        if (isFocused) {
          targetCtx.strokeStyle = strokeAccent;
          targetCtx.lineWidth = 4.6 * scaleFactor;
          targetCtx.lineCap = 'round';
          targetCtx.beginPath();
          targetCtx.moveTo(x1, y1);
          targetCtx.lineTo(x2, y2);
          targetCtx.stroke();

          const refLen = Math.min(width * 0.2, Math.hypot(x2 - x1, y2 - y1) * 0.9);
          targetCtx.save();
          targetCtx.setLineDash([6 * scaleFactor, 5 * scaleFactor]);
          targetCtx.strokeStyle = 'rgba(254, 240, 138, 0.82)';
          targetCtx.lineWidth = 1.8 * scaleFactor;
          targetCtx.beginPath();
          targetCtx.moveTo(x2 - refLen * 0.3, y2);
          targetCtx.lineTo(x2 + refLen * 0.8, y2);
          targetCtx.stroke();
          targetCtx.restore();
        }
        drawBadge(
          targetCtx,
          `${pa.short}: ${pa.deg.toFixed(isFocused ? 1 : 0)}°`,
          pa.vx * width,
          pa.vy * height - (isFocused ? 20 : 14) * scaleFactor,
          pa.edited ? 'rgba(66, 32, 6, 0.94)' : isFocused ? 'rgba(6, 78, 59, 0.96)' : 'rgba(6, 78, 59, 0.88)',
          isFocused || pa.edited ? '#fef08a' : '#a7f3d0',
          scaleFactor * (isFocused ? 1.04 : 0.9),
          isFocused ? strokeAccent : null
        );
      }
      targetCtx.restore();
    });

    // 4. Manual annotations
    const drawItem = (ann, idx = -1) => {
      const color = ann.color || '#facc15';
      const key = idx >= 0 ? `manual:${idx}` : null;
      const isFocused = Boolean(key && key === focusKey);
      targetCtx.save();
      if (hasFocus && key && !isFocused) targetCtx.globalAlpha = 0.55;
      targetCtx.strokeStyle = color;
      targetCtx.fillStyle = color;
      targetCtx.lineWidth = (isFocused ? 4.4 : 3) * scaleFactor;
      targetCtx.lineCap = 'round';
      targetCtx.lineJoin = 'round';

      if (ann.type === 'angle') {
        const ax = ann.a.x * width, ay = ann.a.y * height;
        const bx = ann.b.x * width, by = ann.b.y * height;
        const cx = ann.c.x * width, cy = ann.c.y * height;
        const deg = computeAngleDeg({ x: ax, y: ay }, { x: bx, y: by }, { x: cx, y: cy });
        targetCtx.beginPath();
        targetCtx.moveTo(ax, ay);
        targetCtx.lineTo(bx, by);
        targetCtx.lineTo(cx, cy);
        targetCtx.stroke();

        const { ang1, diff, arcR } = drawAngleArc(targetCtx, ax, ay, bx, by, cx, cy, scaleFactor, 'rgba(255,255,255,0.88)', 2 * scaleFactor);
        [{ x: ax, y: ay }, { x: bx, y: by }, { x: cx, y: cy }].forEach((pt, pIdx) => {
          const r = (pIdx === 1 ? 6.5 : 5) * scaleFactor * (st.tool === 'select' && !isExport ? 1.25 : 1);
          targetCtx.beginPath();
          targetCtx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          targetCtx.fillStyle = color;
          targetCtx.fill();
          targetCtx.strokeStyle = isFocused ? '#ffffff' : '#0f172a';
          targetCtx.lineWidth = (isFocused ? 2.4 : 1.8) * scaleFactor;
          targetCtx.stroke();
        });
        const midAng = ang1 + diff / 2;
        drawBadge(
          targetCtx, `${deg.toFixed(1)}°`,
          bx + Math.cos(midAng) * (arcR + 24 * scaleFactor),
          by + Math.sin(midAng) * (arcR + 24 * scaleFactor),
          'rgba(15, 23, 42, 0.92)', color, scaleFactor * (isFocused ? 1.06 : 1), isFocused ? color : null
        );
      } else if (ann.type === 'line') {
        const x1 = ann.a.x * width, y1 = ann.a.y * height;
        const x2 = ann.b.x * width, y2 = ann.b.y * height;
        targetCtx.beginPath();
        targetCtx.moveTo(x1, y1);
        targetCtx.lineTo(x2, y2);
        targetCtx.stroke();
        if (st.tool === 'select' && !isExport) {
          [{ x: x1, y: y1 }, { x: x2, y: y2 }].forEach((pt) => {
            targetCtx.beginPath();
            targetCtx.arc(pt.x, pt.y, 6 * scaleFactor, 0, Math.PI * 2);
            targetCtx.fillStyle = color;
            targetCtx.fill();
            targetCtx.strokeStyle = isFocused ? '#ffffff' : '#0f172a';
            targetCtx.lineWidth = 2 * scaleFactor;
            targetCtx.stroke();
          });
        }
        const inc = computeLineInclinationDeg({ x: x1, y: y1 }, { x: x2, y: y2 });
        if (Math.hypot(x2 - x1, y2 - y1) > 24 * scaleFactor) {
          drawBadge(targetCtx, `${inc.toFixed(1)}° horiz.`, (x1 + x2) / 2, (y1 + y2) / 2 - 16 * scaleFactor, 'rgba(15, 23, 42, 0.9)', color, scaleFactor * 0.92, isFocused ? color : null);
        }
      } else if (ann.type === 'arrow') {
        const x1 = ann.a.x * width, y1 = ann.a.y * height;
        const x2 = ann.b.x * width, y2 = ann.b.y * height;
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
        const cx = ann.a.x * width, cy = ann.a.y * height;
        const r = Math.max(8 * scaleFactor, Math.hypot(ann.b.x * width - cx, ann.b.y * height - cy));
        targetCtx.beginPath();
        targetCtx.arc(cx, cy, r, 0, Math.PI * 2);
        targetCtx.stroke();
      }
      targetCtx.restore();
    };

    st.annotations.forEach((ann, idx) => drawItem(ann, idx));

    // 5. Tooltip for hovered / dragged AI joint
    if (!isExport && st.tool === 'select' && st.poseLandmarks) {
      const tipIdx = st.draggingLandmarkIdx !== null ? st.draggingLandmarkIdx : st.hoveredLandmarkIdx;
      if (tipIdx !== null && st.poseLandmarks[tipIdx]) {
        const p = st.poseLandmarks[tipIdx];
        const jName = LANDMARK_LABELS[tipIdx] || `Punto ${tipIdx}`;
        drawBadge(
          targetCtx,
          st.draggingLandmarkIdx !== null ? `Moviendo ${jName}` : `Arrastrar ${jName}`,
          p.x * width,
          Math.max(18 * scaleFactor, p.y * height - 22 * scaleFactor),
          'rgba(15, 23, 42, 0.94)',
          '#fef08a',
          scaleFactor * 0.85,
          '#facc15'
        );
      }
    }

    if (!isExport && st.pendingAnglePts.length > 0) {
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

    if (!isExport && st.dragStart && st.dragCurrent && !['angle', 'select', 'hline', 'vline'].includes(st.tool)) {
      drawItem({ type: st.tool, a: st.dragStart, b: st.dragCurrent, color: st.color });
    }
  }

  function drawOverlay() {
    if (!overlayCanvas || !ctx) return;
    ctx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
    if (!st.hasMedia) return;
    drawAnnotationsOnContext(ctx, overlayCanvas.width, overlayCanvas.height, Math.min(2, window.devicePixelRatio || 1), false);
  }

  function computePoseAnglesFromLandmarks(lm, prevEnabledMap = null) {
    if (!lm || lm.length < 33) return [];
    const { w: mw, h: mh } = getMediaNaturalSize();
    const w = mw || st.mediaW || 1280;
    const h = mh || st.mediaH || 720;
    const toPx = (idx) => ({ x: lm[idx].x * w, y: lm[idx].y * h });
    const results = [];

    POSE_ANGLE_DEFS.forEach((def) => {
      const anyEdited = def.pts.some((i) => st.editedJointIndices.has(i));
      const minVis = Math.min(...def.pts.map((i) => lm[i]?.visibility ?? 1));
      if (!anyEdited && minVis < st.poseThreshold) return;
      const confidence = Math.round(minVis * 100);
      const enabled = prevEnabledMap && prevEnabledMap.has(def.id) ? prevEnabledMap.get(def.id) : true;

      if (def.type === 'angle') {
        const [ia, ib, ic] = def.pts;
        results.push({
          id: def.id, label: def.label, short: def.short, group: def.group, type: 'angle',
          deg: computeAngleDeg(toPx(ia), toPx(ib), toPx(ic)),
          confidence, enabled, edited: anyEdited,
          a: { x: lm[ia].x, y: lm[ia].y },
          b: { x: lm[ib].x, y: lm[ib].y },
          c: { x: lm[ic].x, y: lm[ic].y },
          vx: lm[ib].x, vy: lm[ib].y
        });
      } else {
        const [ia, ib] = def.pts;
        results.push({
          id: def.id, label: def.label, short: def.short, group: def.group, type: 'line',
          deg: computeLineInclinationDeg(toPx(ia), toPx(ib)),
          confidence, enabled, edited: anyEdited,
          a: { x: lm[ia].x, y: lm[ia].y },
          b: { x: lm[ib].x, y: lm[ib].y },
          c: null,
          vx: (lm[ia].x + lm[ib].x) / 2, vy: (lm[ia].y + lm[ib].y) / 2
        });
      }
    });
    return results;
  }

  function convertPoseAngleToManual(poseAngle) {
    if (!poseAngle) return;
    if (poseAngle.type === 'angle' && poseAngle.a && poseAngle.b && poseAngle.c) {
      st.annotations.push({ type: 'angle', a: { ...poseAngle.a }, b: { ...poseAngle.b }, c: { ...poseAngle.c }, color: '#facc15', label: poseAngle.label });
    } else if (poseAngle.type === 'line' && poseAngle.a && poseAngle.b) {
      st.annotations.push({ type: 'line', a: { ...poseAngle.a }, b: { ...poseAngle.b }, color: '#facc15', label: poseAngle.label });
    } else {
      return;
    }
    poseAngle.enabled = false;
    st.selectedKey = `manual:${st.annotations.length - 1}`;
    setActiveTool('select');
    renderAnglesPanel();
    updatePoseUIState();
    updateActionButtons();
    drawOverlay();
    showToast(`${poseAngle.label} copiado como ángulo manual`);
  }

  function getExportAngleEntries() {
    const entries = [];
    st.poseAngles.forEach((pa) => {
      if (pa.enabled) entries.push({ source: 'pose', label: pa.label, value: `${pa.deg.toFixed(1)}°`, color: pa.edited ? '#facc15' : '#34d399' });
    });
    st.annotations.forEach((ann) => {
      if (ann.type === 'angle') {
        const deg = computeAngleDeg(
          { x: ann.a.x * st.mediaW, y: ann.a.y * st.mediaH },
          { x: ann.b.x * st.mediaW, y: ann.b.y * st.mediaH },
          { x: ann.c.x * st.mediaW, y: ann.c.y * st.mediaH }
        );
        entries.push({ source: 'manual', label: ann.label || 'Ángulo', value: `${deg.toFixed(1)}°`, color: ann.color || '#facc15' });
      } else if (ann.type === 'line') {
        const inc = computeLineInclinationDeg(
          { x: ann.a.x * st.mediaW, y: ann.a.y * st.mediaH },
          { x: ann.b.x * st.mediaW, y: ann.b.y * st.mediaH }
        );
        entries.push({ source: 'manual', label: ann.label || 'Eje', value: `${inc.toFixed(1)}°`, color: ann.color || '#facc15' });
      }
    });
    return entries;
  }

  function renderGuidesPanel() {
    if (!guidesCard || !guidesList || !guidesCount) return;
    guidesCount.textContent = String(st.guides.length);
    guidesCard.classList.toggle('is-hidden', st.guides.length === 0);
    guidesList.innerHTML = '';

    st.guides.forEach((g, idx) => {
      const key = `guide:${g.id}`;
      const isSelected = st.selectedKey === key;
      const card = document.createElement('div');
      card.className = 'va-angle-card' + (isSelected ? ' is-selected' : '') + (!g.visible ? ' is-muted' : '');
      card.dataset.angleKey = key;

      const row = document.createElement('div');
      row.className = 'va-angle-row-main';

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'va-angle-check';
      chk.checked = g.visible;
      chk.setAttribute('aria-label', `Mostrar ${g.label}`);
      chk.addEventListener('click', (e) => e.stopPropagation());
      chk.addEventListener('change', () => {
        g.visible = chk.checked;
        card.classList.toggle('is-muted', !g.visible);
        drawOverlay();
      });
      row.appendChild(chk);

      const colorBtn = document.createElement('button');
      colorBtn.type = 'button';
      colorBtn.className = 'va-guide-color-btn';
      colorBtn.style.backgroundColor = g.color;
      colorBtn.title = 'Cambiar color de la línea';
      colorBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cur = GUIDE_COLORS.indexOf(g.color);
        g.color = GUIDE_COLORS[(cur + 1) % GUIDE_COLORS.length];
        colorBtn.style.backgroundColor = g.color;
        drawOverlay();
      });
      row.appendChild(colorBtn);

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'va-angle-label-input';
      input.value = g.label;
      input.maxLength = 28;
      input.setAttribute('aria-label', 'Nombre de la línea de tope');
      input.addEventListener('click', (e) => e.stopPropagation());
      input.addEventListener('input', () => {
        g.label = input.value;
        drawOverlay();
      });
      row.appendChild(input);

      const val = document.createElement('strong');
      val.className = 'va-angle-value is-manual';
      val.textContent = `${g.axis === 'h' ? 'Y' : 'X'} ${Math.round(g.pos * 100)}%`;
      row.appendChild(val);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'va-angle-del';
      del.textContent = '×';
      del.title = 'Eliminar línea de tope';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        st.guides.splice(idx, 1);
        if (st.selectedKey === key) st.selectedKey = null;
        renderGuidesPanel();
        updateActionButtons();
        drawOverlay();
      });
      row.appendChild(del);

      card.appendChild(row);
      card.addEventListener('click', () => {
        st.selectedKey = st.selectedKey === key ? null : key;
        renderGuidesPanel();
        renderAnglesPanel();
        drawOverlay();
      });
      card.addEventListener('mouseenter', () => {
        st.hoveredGuideId = g.id;
        drawOverlay();
      });
      card.addEventListener('mouseleave', () => {
        if (st.hoveredGuideId === g.id) {
          st.hoveredGuideId = null;
          drawOverlay();
        }
      });
      guidesList.appendChild(card);
    });
  }

  function renderAnglesPanel() {
    if (!anglesList || !anglesCount) return;

    const visiblePose = st.poseAngles.filter((pa) => st.poseGroupFilter === 'all' || pa.group === st.poseGroupFilter);
    const manualEntries = [];
    st.annotations.forEach((ann, idx) => {
      if (ann.type === 'angle') {
        const deg = computeAngleDeg(
          { x: ann.a.x * st.mediaW, y: ann.a.y * st.mediaH },
          { x: ann.b.x * st.mediaW, y: ann.b.y * st.mediaH },
          { x: ann.c.x * st.mediaW, y: ann.c.y * st.mediaH }
        );
        manualEntries.push({ ann, idx, value: `${deg.toFixed(1)}°`, label: ann.label || 'Ángulo' });
      } else if (ann.type === 'line') {
        const inc = computeLineInclinationDeg(
          { x: ann.a.x * st.mediaW, y: ann.a.y * st.mediaH },
          { x: ann.b.x * st.mediaW, y: ann.b.y * st.mediaH }
        );
        manualEntries.push({ ann, idx, value: `${inc.toFixed(1)}°`, label: ann.label || 'Eje' });
      }
    });

    anglesCount.textContent = String(st.poseAngles.filter((pa) => pa.enabled).length + manualEntries.length);
    anglesList.innerHTML = '';

    if (st.poseAngles.length === 0 && manualEntries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'va-empty-note';
      empty.textContent = 'Elegí «Ángulo (3 pts)», tirá una «Línea de tope» o usá «Detectar pose (IA)».';
      anglesList.appendChild(empty);
      return;
    }

    manualEntries.forEach((item) => {
      const key = `manual:${item.idx}`;
      const isSelected = st.selectedKey === key;
      const card = document.createElement('div');
      card.className = 'va-angle-card' + (isSelected ? ' is-selected' : '');
      card.dataset.angleKey = key;

      const row = document.createElement('div');
      row.className = 'va-angle-row-main';

      const dot = document.createElement('span');
      dot.className = 'va-angle-dot';
      dot.style.backgroundColor = item.ann.color || '#facc15';
      row.appendChild(dot);

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'va-angle-label-input';
      input.value = item.label;
      input.maxLength = 32;
      input.addEventListener('click', (e) => e.stopPropagation());
      input.addEventListener('input', () => {
        if (st.annotations[item.idx]) st.annotations[item.idx].label = input.value;
      });
      row.appendChild(input);

      const val = document.createElement('strong');
      val.className = 'va-angle-value is-manual';
      val.textContent = item.value;
      row.appendChild(val);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'va-angle-del';
      del.textContent = '×';
      del.title = 'Eliminar medición';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        st.annotations.splice(item.idx, 1);
        if (st.selectedKey === key) st.selectedKey = null;
        drawOverlay();
        renderAnglesPanel();
        updateActionButtons();
      });
      row.appendChild(del);

      card.appendChild(row);
      if (isSelected) {
        const detail = document.createElement('div');
        detail.className = 'va-angle-detail';
        const info = document.createElement('span');
        info.textContent = 'Manual · Arrastrá sus puntos con «Seleccionar»';
        detail.appendChild(info);
        card.appendChild(detail);
      }
      card.addEventListener('click', () => {
        st.selectedKey = st.selectedKey === key ? null : key;
        drawOverlay();
        renderAnglesPanel();
      });
      card.addEventListener('mouseenter', () => { st.hoveredKey = key; drawOverlay(); });
      card.addEventListener('mouseleave', () => { if (st.hoveredKey === key) { st.hoveredKey = null; drawOverlay(); } });
      anglesList.appendChild(card);
    });

    visiblePose.forEach((pa) => {
      const key = `pose:${pa.id}`;
      const isSelected = st.selectedKey === key;
      const card = document.createElement('div');
      card.className = 'va-angle-card' + (isSelected ? ' is-selected' : '') + (!pa.enabled ? ' is-muted' : '');
      card.dataset.angleKey = key;

      const row = document.createElement('div');
      row.className = 'va-angle-row-main';

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'va-angle-check';
      chk.checked = pa.enabled;
      chk.setAttribute('aria-label', `Mostrar ${pa.label}`);
      chk.addEventListener('click', (e) => e.stopPropagation());
      chk.addEventListener('change', () => {
        pa.enabled = chk.checked;
        card.classList.toggle('is-muted', !pa.enabled);
        updatePoseUIState();
        anglesCount.textContent = String(st.poseAngles.filter((p) => p.enabled).length + manualEntries.length);
        drawOverlay();
      });
      row.appendChild(chk);

      const nameWrap = document.createElement('div');
      nameWrap.className = 'va-angle-name-wrap';
      const lbl = document.createElement('span');
      lbl.className = 'va-angle-label-text';
      lbl.textContent = pa.label;
      nameWrap.appendChild(lbl);

      const sub = document.createElement('span');
      sub.className = 'va-angle-meta';
      sub.textContent = `${POSE_GROUP_LABELS[pa.group] || 'IA'} · ${pa.confidence}%`;
      if (pa.edited) {
        const pill = document.createElement('span');
        pill.className = 'va-edited-pill';
        pill.textContent = 'Editado';
        sub.appendChild(pill);
      }
      nameWrap.appendChild(sub);
      row.appendChild(nameWrap);

      const val = document.createElement('strong');
      val.className = 'va-angle-value' + (pa.edited ? ' is-manual' : '');
      val.textContent = `${pa.deg.toFixed(1)}°`;
      row.appendChild(val);

      card.appendChild(row);
      if (isSelected) {
        const detail = document.createElement('div');
        detail.className = 'va-angle-detail';
        const info = document.createElement('span');
        info.textContent = 'Arrastrá sus puntos para corregirlo';
        detail.appendChild(info);

        const convertBtn = document.createElement('button');
        convertBtn.type = 'button';
        convertBtn.className = 'btn btn-secondary btn-xs';
        convertBtn.textContent = 'Copiar a manual';
        convertBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          convertPoseAngleToManual(pa);
        });
        detail.appendChild(convertBtn);
        card.appendChild(detail);
      }
      card.addEventListener('click', () => {
        st.selectedKey = st.selectedKey === key ? null : key;
        drawOverlay();
        renderAnglesPanel();
      });
      card.addEventListener('mouseenter', () => { st.hoveredKey = key; drawOverlay(); });
      card.addEventListener('mouseleave', () => { if (st.hoveredKey === key) { st.hoveredKey = null; drawOverlay(); } });
      anglesList.appendChild(card);
    });

    if (st.poseAngles.length > 0 && visiblePose.length === 0 && manualEntries.length === 0) {
      const none = document.createElement('div');
      none.className = 'va-empty-note';
      none.textContent = 'No hay ángulos detectados en esa zona del cuerpo. Probá «Todos» o bajá la confianza mínima.';
      anglesList.appendChild(none);
    }
  }

  function scrollSelectedAngleIntoView(key) {
    if (!key) return;
    const container = key.startsWith('guide:') ? guidesList : anglesList;
    const target = container?.querySelector(`[data-angle-key="${key}"]`);
    target?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }

  function findManualPointAt(normPt) {
    const rect = overlayCanvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    for (let i = st.annotations.length - 1; i >= 0; i--) {
      const ann = st.annotations[i];
      const keys = ann.type === 'angle' ? ['b', 'a', 'c'] : ann.type === 'line' ? ['a', 'b'] : [];
      for (const k of keys) {
        const pt = ann[k];
        if (!pt) continue;
        if (Math.hypot((pt.x - normPt.x) * w, (pt.y - normPt.y) * h) <= 16) {
          return { annIndex: i, key: k };
        }
      }
    }
    return null;
  }

  function findPoseLandmarkAt(normPt) {
    if (!st.poseLandmarks) return null;
    const rect = overlayCanvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const editable = getActiveEditableLandmarkIndices();
    let bestIdx = null;
    let bestDist = 17;
    editable.forEach((idx) => {
      const p = st.poseLandmarks[idx];
      if (!p) return;
      const d = Math.hypot((p.x - normPt.x) * w, (p.y - normPt.y) * h);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    return bestIdx;
  }

  function findGuideAt(normPt) {
    const rect = overlayCanvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    let best = null;
    let bestDist = 10;
    st.guides.forEach((g) => {
      if (!g.visible) return;
      const d = g.axis === 'h' ? Math.abs((g.pos - normPt.y) * h) : Math.abs((g.pos - normPt.x) * w);
      if (d < bestDist) {
        bestDist = d;
        best = g;
      }
    });
    return best;
  }

  function findSelectableAngleAt(normPt) {
    const rect = overlayCanvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    let best = null;
    let bestDist = 28;
    st.annotations.forEach((ann, idx) => {
      if (ann.type !== 'angle' && ann.type !== 'line') return;
      const vx = ann.type === 'angle' ? ann.b.x : (ann.a.x + ann.b.x) / 2;
      const vy = ann.type === 'angle' ? ann.b.y : (ann.a.y + ann.b.y) / 2;
      const d = Math.hypot((vx - normPt.x) * w, (vy - normPt.y) * h);
      if (d < bestDist) { bestDist = d; best = `manual:${idx}`; }
    });
    st.poseAngles.forEach((pa) => {
      if (!pa.enabled) return;
      const d = Math.hypot((pa.vx - normPt.x) * w, (pa.vy - normPt.y) * h);
      if (d < bestDist) { bestDist = d; best = `pose:${pa.id}`; }
    });
    return best;
  }

  function renderCompositeSnapshotDataUrl() {
    const mediaEl = getActiveMediaEl();
    const { w: mw, h: mh } = getMediaNaturalSize();
    if (!st.hasMedia || !mediaEl || !mw || !mh) return null;
    const entries = getExportAngleEntries();
    const footerH = entries.length > 0 ? Math.round(Math.max(54, mh * 0.095)) : 40;
    const scaleFactor = Math.max(1, mw / 820);
    const out = document.createElement('canvas');
    out.width = mw;
    out.height = mh + footerH;
    const octx = out.getContext('2d');
    octx.drawImage(mediaEl, 0, 0, mw, mh);
    drawAnnotationsOnContext(octx, mw, mh, scaleFactor, true);

    octx.fillStyle = '#0b1120';
    octx.fillRect(0, mh, mw, footerH);
    octx.fillStyle = 'rgba(96, 165, 250, 0.35)';
    octx.fillRect(0, mh, mw, 2);

    const club = (getClubName() || 'Táctika').trim();
    const sportLbl = SPORT_LABELS[st.activeSport] || '';
    const momentText = st.mediaType === 'image' ? 'Imagen' : `Frame ${formatSec(videoEl.currentTime)}`;
    const leftText = [club, sportLbl, momentText].filter(Boolean).join(' · ');
    octx.font = `700 ${Math.round(13 * scaleFactor)}px system-ui, -apple-system, sans-serif`;
    octx.fillStyle = '#e2e8f0';
    octx.textBaseline = 'middle';
    octx.textAlign = 'left';
    octx.fillText(leftText, 18 * scaleFactor, mh + footerH / 2);

    if (entries.length > 0) {
      const summary = entries.slice(0, 6).map((e) => `${e.label}: ${e.value}`).join('   ·   ');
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
      const cmpBtn = document.createElement('button');
      cmpBtn.type = 'button';
      cmpBtn.className = 'btn btn-ghost btn-xs';
      cmpBtn.title = 'Abrir en referencia B para comparar lado a lado';
      cmpBtn.textContent = 'B';
      cmpBtn.addEventListener('click', () => loadRefFromDataUrl(snap.dataUrl, snap.label));
      const dl = document.createElement('button');
      dl.type = 'button';
      dl.className = 'btn btn-ghost btn-xs';
      dl.textContent = 'PNG';
      dl.addEventListener('click', () => downloadDataUrl(snap.dataUrl, `analisis-${snap.stamp}.png`));
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'btn btn-ghost btn-xs';
      del.textContent = '×';
      del.addEventListener('click', () => { st.snapshots.splice(idx, 1); renderSnapshotsList(); });
      actions.appendChild(cmpBtn);
      actions.appendChild(dl);
      actions.appendChild(del);
      meta.appendChild(actions);
      card.appendChild(meta);
      snapshotsList.appendChild(card);
    });
  }

  function updateOfflineNotice() {
    if (!offlineNotice) return;
    const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
    const show = (isOffline || st.poseLoadFailedOffline) && !st.poseLandmarker;
    offlineNotice.classList.toggle('is-hidden', !show);
  }

  function setCompareOpen(open) {
    st.compareOpen = Boolean(open);
    btnCompareToggle?.classList.toggle('is-active', st.compareOpen);
    btnCompareToggle?.setAttribute('aria-pressed', String(st.compareOpen));
    stagesGrid?.classList.toggle('is-comparing', st.compareOpen);
    comparePane?.classList.toggle('is-hidden', !st.compareOpen);
    stageTagA?.classList.toggle('is-hidden', !st.compareOpen);
    if (!st.compareOpen && refVideoEl && !refVideoEl.paused) refVideoEl.pause();
    if (st.hasMedia) {
      requestAnimationFrame(() => { syncOverlaySize(); drawOverlay(); });
    }
  }

  function clearRefObjectUrl() {
    if (st.refIsObjectUrl && st.refUrl) {
      URL.revokeObjectURL(st.refUrl);
    }
    st.refUrl = '';
    st.refIsObjectUrl = false;
  }

  function updateRefTimeUI() {
    if (!refTimeLabel || !refVideoEl) return;
    if (st.refMediaType === 'image') {
      refTimeLabel.textContent = 'Imagen';
      return;
    }
    const dur = st.refDuration || 0;
    const cur = Math.min(dur, Math.max(0, refVideoEl.currentTime || 0));
    refTimeLabel.textContent = `${formatSec(cur)}`;
    if (refSeekBar && dur > 0) refSeekBar.value = String((cur / dur) * 100);
    if (btnRefPlayPause) btnRefPlayPause.textContent = refVideoEl.paused ? '▶' : '❚❚';
  }

  function loadRefFromDataUrl(dataUrl, label = 'Referencia') {
    if (!dataUrl || !refImageEl || !refVideoEl) return;
    setCompareOpen(true);
    if (!refVideoEl.paused) refVideoEl.pause();
    clearRefObjectUrl();
    st.refUrl = dataUrl;
    st.refIsObjectUrl = false;
    st.refMediaType = 'image';
    st.refDuration = 0;
    refVideoEl.classList.add('is-hidden');
    refVideoEl.removeAttribute('src');
    refVideoEl.load();
    refEmpty?.classList.add('is-hidden');
    refControls?.classList.add('is-hidden');
    refImageEl.src = dataUrl;
    refImageEl.classList.remove('is-hidden');
    showToast(`${label} cargada en B · Referencia`);
  }

  function loadRefFile(file) {
    if (!file || !refImageEl || !refVideoEl) return;
    const isImg = isImageFile(file);
    const isVid = !isImg && isVideoFile(file);
    if (!isImg && !isVid) {
      setStatus('Formato no compatible para referencia B. Subí MP4, MOV, WebM, JPG, PNG o WebP.', true);
      return;
    }
    setCompareOpen(true);
    if (!refVideoEl.paused) refVideoEl.pause();
    clearRefObjectUrl();
    st.refUrl = URL.createObjectURL(file);
    st.refIsObjectUrl = true;
    st.refMediaType = isImg ? 'image' : 'video';
    refEmpty?.classList.add('is-hidden');
    if (isImg) {
      refVideoEl.classList.add('is-hidden');
      refVideoEl.removeAttribute('src');
      refVideoEl.load();
      refControls?.classList.add('is-hidden');
      refImageEl.src = st.refUrl;
      refImageEl.classList.remove('is-hidden');
      showToast('Imagen de referencia B cargada');
    } else {
      refImageEl.classList.add('is-hidden');
      refImageEl.removeAttribute('src');
      refVideoEl.src = st.refUrl;
      refVideoEl.playbackRate = st.playbackRate;
      refVideoEl.classList.remove('is-hidden');
      refControls?.classList.remove('is-hidden');
      refVideoEl.load();
      showToast('Video de referencia B cargado');
    }
  }

  function readSavedScenes() {
    try {
      const raw = localStorage.getItem(SCENES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function persistSavedScenes() {
    try {
      localStorage.setItem(SCENES_STORAGE_KEY, JSON.stringify(st.savedScenes));
    } catch {
      if (st.savedScenes.length > 4) {
        st.savedScenes = st.savedScenes.slice(0, 4);
        try {
          localStorage.setItem(SCENES_STORAGE_KEY, JSON.stringify(st.savedScenes));
        } catch {
          showToast('Sin espacio local suficiente para guardar más escenas');
        }
      }
    }
  }

  function buildCompactBackgroundDataUrl() {
    const mediaEl = getActiveMediaEl();
    const { w: mw, h: mh } = getMediaNaturalSize();
    if (!st.hasMedia || !mediaEl || !mw || !mh) return '';
    const maxW = 560;
    const scale = Math.min(1, maxW / mw);
    const cw = Math.max(1, Math.round(mw * scale));
    const ch = Math.max(1, Math.round(mh * scale));
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    c.getContext('2d').drawImage(mediaEl, 0, 0, cw, ch);
    return c.toDataURL('image/jpeg', 0.72);
  }

  function renderScenesList() {
    if (scenesCount) scenesCount.textContent = String(st.savedScenes.length);
    if (!scenesList) return;
    scenesList.innerHTML = '';
    if (st.savedScenes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'va-empty-note';
      empty.textContent = 'Guardá ángulos editados, líneas de tope y notas para volver a abrirlos o compararlos después.';
      scenesList.appendChild(empty);
      return;
    }
    st.savedScenes.forEach((scene, idx) => {
      const card = document.createElement('div');
      card.className = 'va-scene-card';

      const top = document.createElement('div');
      top.className = 'va-scene-top';
      if (scene.thumbUrl) {
        const img = document.createElement('img');
        img.src = scene.thumbUrl;
        img.alt = scene.title || 'Escena';
        img.className = 'va-scene-thumb';
        top.appendChild(img);
      }
      const info = document.createElement('div');
      info.className = 'va-scene-info';
      const title = document.createElement('span');
      title.className = 'va-scene-title';
      title.textContent = scene.title || 'Escena guardada';
      const meta = document.createElement('span');
      meta.className = 'va-scene-meta';
      const sportLbl = SPORT_LABELS[scene.activeSport] || '';
      const angCount = (scene.annotations?.length || 0) + (scene.poseAngles?.filter((a) => a.enabled).length || 0);
      const moment = scene.mediaType === 'video' ? `Frame ${formatSec(scene.timeSec || 0)}` : 'Imagen';
      meta.textContent = [sportLbl, moment, `${angCount} med.`].filter(Boolean).join(' · ');
      info.appendChild(title);
      info.appendChild(meta);
      top.appendChild(info);
      card.appendChild(top);

      if (scene.notes) {
        const note = document.createElement('div');
        note.className = 'va-scene-note';
        note.textContent = scene.notes;
        card.appendChild(note);
      }

      const actions = document.createElement('div');
      actions.className = 'va-scene-actions';

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn btn-secondary btn-xs';
      openBtn.textContent = 'Abrir';
      openBtn.addEventListener('click', () => loadSavedScene(scene));

      const cmpBtn = document.createElement('button');
      cmpBtn.type = 'button';
      cmpBtn.className = 'btn btn-ghost btn-xs';
      cmpBtn.textContent = 'Ref. B';
      cmpBtn.addEventListener('click', () => {
        if (scene.thumbUrl) loadRefFromDataUrl(scene.thumbUrl, scene.title || 'Escena');
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-ghost btn-xs';
      delBtn.textContent = 'Borrar';
      delBtn.addEventListener('click', () => {
        st.savedScenes.splice(idx, 1);
        persistSavedScenes();
        renderScenesList();
        showToast('Escena eliminada');
      });

      actions.appendChild(openBtn);
      actions.appendChild(cmpBtn);
      actions.appendChild(delBtn);
      card.appendChild(actions);
      scenesList.appendChild(card);
    });
  }

  function applySceneOverlayState(scene) {
    st.annotations = Array.isArray(scene.annotations) ? JSON.parse(JSON.stringify(scene.annotations)) : [];
    st.guides = Array.isArray(scene.guides) ? JSON.parse(JSON.stringify(scene.guides)) : [];
    st.guideCounter = st.guides.reduce((m, g) => Math.max(m, Number(g.id) || 0), 0);
    st.angleCounter = st.annotations.length;
    st.poseThreshold = Number.isFinite(Number(scene.poseThreshold)) ? Number(scene.poseThreshold) : 0.45;
    poseThresholdGroup?.querySelectorAll('[data-va-thresh]').forEach((b) => {
      b.classList.toggle('is-active', Math.abs(Number(b.dataset.vaThresh) - st.poseThreshold) < 0.01);
    });
    st.poseLandmarks = cloneLandmarks(scene.poseLandmarks);
    st.poseLandmarksOriginal = cloneLandmarks(scene.poseLandmarksOriginal || scene.poseLandmarks);
    st.editedJointIndices = new Set(Array.isArray(scene.editedJointIndices) ? scene.editedJointIndices : []);
    if (st.poseLandmarks) {
      const enabledMap = new Map(
        Array.isArray(scene.poseAngles) ? scene.poseAngles.map((p) => [p.id, Boolean(p.enabled)]) : []
      );
      st.poseAngles = computePoseAnglesFromLandmarks(st.poseLandmarks, enabledMap);
    } else {
      st.poseAngles = [];
    }
    if (scene.activeSport && SPORT_GESTURE_PRESETS[scene.activeSport]) {
      st.activePresetId = scene.activePresetId || '';
      renderGesturePresetsForSport(scene.activeSport);
    }
    if (sceneNotesInput) sceneNotesInput.value = scene.notes || '';
    if (sceneTitleInput) sceneTitleInput.value = scene.title || '';
    st.selectedKey = null;
    updatePoseUIState();
    renderAnglesPanel();
    renderGuidesPanel();
    updateActionButtons();
    drawOverlay();
  }

  function loadSavedScene(scene) {
    if (!scene) return;
    const sameLoadedVideo =
      st.hasMedia &&
      st.mediaType === 'video' &&
      scene.mediaType === 'video' &&
      scene.mediaFileName &&
      st.mediaFileName === scene.mediaFileName;

    if (sameLoadedVideo) {
      if (!videoEl.paused) videoEl.pause();
      videoEl.currentTime = Math.max(0, Math.min(st.duration || 0, Number(scene.timeSec) || 0));
      applySceneOverlayState(scene);
      updateTimeUI();
      showToast(`Escena «${scene.title}» restaurada en el video actual`);
      return;
    }

    if (!scene.bgDataUrl && !scene.thumbUrl) {
      showToast('No hay imagen guardada para esta escena');
      return;
    }

    if (!videoEl.paused) videoEl.pause();
    if (st.mediaUrl && st.mediaUrl.startsWith('blob:')) URL.revokeObjectURL(st.mediaUrl);
    st.mediaUrl = scene.bgDataUrl || scene.thumbUrl;
    st.mediaFileName = scene.title || 'escena-guardada.jpg';
    st.mediaType = 'image';
    st.duration = 0;
    videoEl.classList.add('is-hidden');
    videoEl.removeAttribute('src');
    videoEl.load();
    imageEl.src = st.mediaUrl;
    const onRestoreLoad = () => {
      imageEl.removeEventListener('load', onRestoreLoad);
      applySceneOverlayState(scene);
      setStatus(`Escena restaurada: «${scene.title}». Podés seguir editando ángulos, topes o descargar el PNG.`);
    };
    imageEl.addEventListener('load', onRestoreLoad);
  }

  function clearPoseState() {
    st.poseLandmarks = null;
    st.poseLandmarksOriginal = null;
    st.editedJointIndices.clear();
    st.poseAngles = [];
    st.draggingLandmarkIdx = null;
    st.hoveredLandmarkIdx = null;
    if (st.selectedKey?.startsWith('pose:')) st.selectedKey = null;
    if (st.hoveredKey?.startsWith('pose:')) st.hoveredKey = null;
  }

  function resetAnnotationState() {
    st.annotations = [];
    st.guides = [];
    st.pendingAnglePts = [];
    st.dragStart = null;
    st.dragCurrent = null;
    st.draggingPoint = null;
    st.draggingGuideId = null;
    st.hoveredGuideId = null;
    clearPoseState();
    st.selectedKey = null;
    st.hoveredKey = null;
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
    if (!videoEl.paused) videoEl.pause();
    if (st.mediaUrl) URL.revokeObjectURL(st.mediaUrl);
    st.mediaUrl = URL.createObjectURL(file);
    st.mediaFileName = file.name || (isImg ? 'imagen.png' : 'clip.mp4');
    st.mediaType = isImg ? 'image' : 'video';
    resetAnnotationState();
    renderGuidesPanel();

    if (isImg) {
      if (!imageEl) return;
      videoEl.classList.add('is-hidden');
      videoEl.removeAttribute('src');
      videoEl.load();
      st.duration = 0;
      imageEl.src = st.mediaUrl;
      return;
    }
    imageEl?.classList.add('is-hidden');
    imageEl?.removeAttribute('src');
    videoEl.src = st.mediaUrl;
    videoEl.playbackRate = st.playbackRate;
    videoEl.load();
  }

  imageEl?.addEventListener('load', () => {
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
    updateCanvasCursor();
    updateToolBanner();
    renderAnglesPanel();
    renderGuidesPanel();
    drawOverlay();
    setStatus(`Imagen cargada localmente: ${st.mediaFileName} (${imageEl.naturalWidth}×${imageEl.naturalHeight} px).`);
  });

  imageEl?.addEventListener('error', () => {
    if (st.mediaType === 'image') setStatus('No se pudo abrir esta imagen. Probá con JPG, PNG o WebP.', true);
  });

  videoEl.addEventListener('loadedmetadata', () => {
    if (st.mediaType !== 'video') return;
    st.hasMedia = true;
    st.duration = videoEl.duration || 0;
    videoEl.playbackRate = st.playbackRate;
    dropPrompt.classList.add('is-hidden');
    imageEl?.classList.add('is-hidden');
    videoEl.classList.remove('is-hidden');
    overlayCanvas.classList.remove('is-hidden');
    setControlsEnabled(true);
    syncOverlaySize();
    updateTimeUI();
    updatePlayButton();
    updateCanvasCursor();
    updateToolBanner();
    renderAnglesPanel();
    renderGuidesPanel();
    drawOverlay();
    setStatus(`Video cargado localmente: ${st.mediaFileName} (${formatSec(st.duration)}).`);
  });

  videoEl.addEventListener('error', () => {
    if (st.mediaType === 'video' && st.mediaUrl) setStatus('No se pudo reproducir este archivo de video. Probá exportarlo en MP4 (H.264).', true);
  });

  videoEl.addEventListener('timeupdate', () => {
    if (!st.hasMedia || st.mediaType !== 'video') return;
    if (st.trimOut !== null && videoEl.currentTime >= st.trimOut) videoEl.currentTime = st.trimIn ?? 0;
    updateTimeUI();
  });

  videoEl.addEventListener('play', () => {
    if (st.poseLandmarks) {
      clearPoseState();
      updatePoseUIState();
      renderAnglesPanel();
      drawOverlay();
    }
    updatePlayButton();
  });

  videoEl.addEventListener('pause', () => { updatePlayButton(); updateTimeUI(); });

  const openPicker = () => { if (videoInput) { videoInput.value = ''; videoInput.click(); } };
  btnUpload?.addEventListener('click', openPicker);
  btnUploadInner?.addEventListener('click', (e) => { e.stopPropagation(); openPicker(); });
  dropPrompt?.addEventListener('click', openPicker);
  dropPrompt?.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPicker(); } });
  videoInput?.addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) loadMediaFile(f); });

  ['dragenter', 'dragover'].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); stage.classList.add('is-dragover'); }));
  ['dragleave', 'drop'].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); stage.classList.remove('is-dragover'); }));
  stage.addEventListener('drop', (e) => { const f = e.dataTransfer?.files?.[0]; if (f) loadMediaFile(f); });

  overlayCanvas.addEventListener('pointerdown', (e) => {
    if (!st.hasMedia) return;
    if (st.mediaType === 'video' && !videoEl.paused) videoEl.pause();
    const pt = getNormPointFromEvent(e);

    if (st.tool === 'hline' || st.tool === 'vline') {
      const axis = st.tool === 'hline' ? 'h' : 'v';
      st.guideCounter += 1;
      const guide = {
        id: st.guideCounter,
        axis,
        pos: axis === 'h' ? pt.y : pt.x,
        label: axis === 'h' ? `Tope H ${st.guideCounter}` : `Tope V ${st.guideCounter}`,
        color: st.color,
        visible: true
      };
      st.guides.push(guide);
      st.selectedKey = `guide:${guide.id}`;
      st.draggingGuideId = guide.id;
      overlayCanvas.setPointerCapture?.(e.pointerId);
      renderGuidesPanel();
      updateActionButtons();
      drawOverlay();
      return;
    }

    if (st.tool === 'select') {
      const handle = findManualPointAt(pt);
      if (handle) {
        st.draggingPoint = handle;
        st.selectedKey = `manual:${handle.annIndex}`;
        overlayCanvas.setPointerCapture?.(e.pointerId);
        updateCanvasCursor();
        renderAnglesPanel();
        drawOverlay();
        return;
      }
      const lmIdx = findPoseLandmarkAt(pt);
      if (lmIdx !== null) {
        st.draggingLandmarkIdx = lmIdx;
        overlayCanvas.setPointerCapture?.(e.pointerId);
        updateCanvasCursor();
        drawOverlay();
        return;
      }
      const guide = findGuideAt(pt);
      if (guide) {
        st.draggingGuideId = guide.id;
        st.selectedKey = `guide:${guide.id}`;
        overlayCanvas.setPointerCapture?.(e.pointerId);
        overlayCanvas.style.cursor = guide.axis === 'h' ? 'ns-resize' : 'ew-resize';
        renderGuidesPanel();
        renderAnglesPanel();
        scrollSelectedAngleIntoView(st.selectedKey);
        drawOverlay();
        return;
      }
      const picked = findSelectableAngleAt(pt);
      st.selectedKey = picked;
      renderAnglesPanel();
      renderGuidesPanel();
      if (picked) scrollSelectedAngleIntoView(picked);
      drawOverlay();
      return;
    }

    if (st.tool === 'angle') {
      st.pendingAnglePts.push(pt);
      if (st.pendingAnglePts.length === 3) {
        st.angleCounter += 1;
        st.annotations.push({
          type: 'angle',
          a: st.pendingAnglePts[0], b: st.pendingAnglePts[1], c: st.pendingAnglePts[2],
          color: st.color, label: `Ángulo ${st.angleCounter}`
        });
        st.selectedKey = `manual:${st.annotations.length - 1}`;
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
    if (!st.hasMedia) return;
    const pt = getNormPointFromEvent(e);

    if (st.draggingGuideId !== null) {
      const g = st.guides.find((item) => item.id === st.draggingGuideId);
      if (g) {
        g.pos = g.axis === 'h' ? pt.y : pt.x;
        overlayCanvas.style.cursor = g.axis === 'h' ? 'ns-resize' : 'ew-resize';
        renderGuidesPanel();
        drawOverlay();
      }
      return;
    }

    if (st.draggingLandmarkIdx !== null && st.poseLandmarks?.[st.draggingLandmarkIdx]) {
      st.poseLandmarks[st.draggingLandmarkIdx].x = pt.x;
      st.poseLandmarks[st.draggingLandmarkIdx].y = pt.y;
      st.editedJointIndices.add(st.draggingLandmarkIdx);
      const prevMap = new Map(st.poseAngles.map((p) => [p.id, p.enabled]));
      st.poseAngles = computePoseAnglesFromLandmarks(st.poseLandmarks, prevMap);
      updatePoseUIState();
      renderAnglesPanel();
      drawOverlay();
      return;
    }

    if (st.tool === 'select') {
      if (st.draggingPoint) {
        const ann = st.annotations[st.draggingPoint.annIndex];
        if (ann?.[st.draggingPoint.key]) {
          ann[st.draggingPoint.key] = pt;
          renderAnglesPanel();
          drawOverlay();
        }
        return;
      }
      const hoverHandle = findManualPointAt(pt);
      const hoverLm = hoverHandle ? null : findPoseLandmarkAt(pt);
      const hoverGuide = hoverHandle || hoverLm !== null ? null : findGuideAt(pt);
      const hoverAngle = hoverHandle ? `manual:${hoverHandle.annIndex}` : hoverLm !== null || hoverGuide ? null : findSelectableAngleAt(pt);

      if (hoverHandle || hoverLm !== null) overlayCanvas.style.cursor = 'grab';
      else if (hoverGuide) overlayCanvas.style.cursor = hoverGuide.axis === 'h' ? 'ns-resize' : 'ew-resize';
      else if (hoverAngle) overlayCanvas.style.cursor = 'pointer';
      else overlayCanvas.style.cursor = 'default';

      const prevHoverLm = st.hoveredLandmarkIdx;
      const prevHoverGuide = st.hoveredGuideId;
      const prevHoverKey = st.hoveredKey;
      st.hoveredLandmarkIdx = hoverLm;
      st.hoveredGuideId = hoverGuide ? hoverGuide.id : null;
      st.hoveredKey = hoverAngle;

      if (prevHoverLm !== st.hoveredLandmarkIdx || prevHoverGuide !== st.hoveredGuideId || prevHoverKey !== st.hoveredKey) {
        drawOverlay();
      }
      return;
    }

    if (!st.dragStart || ['angle', 'hline', 'vline'].includes(st.tool)) return;
    st.dragCurrent = pt;
    drawOverlay();
  });

  overlayCanvas.addEventListener('pointerup', () => {
    if (st.draggingGuideId !== null) {
      const wasPlacing = st.tool === 'hline' || st.tool === 'vline';
      st.draggingGuideId = null;
      if (wasPlacing) {
        setActiveTool('select');
        showToast('Línea de tope colocada (podés arrastrarla o renombrarla a la derecha)');
      } else {
        updateCanvasCursor();
      }
      drawOverlay();
      return;
    }
    if (st.draggingLandmarkIdx !== null) {
      st.draggingLandmarkIdx = null;
      updateCanvasCursor();
      drawOverlay();
      return;
    }
    if (st.draggingPoint) {
      st.draggingPoint = null;
      updateCanvasCursor();
      drawOverlay();
      return;
    }
    if (!st.dragStart || !st.dragCurrent || ['angle', 'select', 'hline', 'vline'].includes(st.tool)) return;
    const dist = Math.hypot((st.dragCurrent.x - st.dragStart.x) * st.mediaW, (st.dragCurrent.y - st.dragStart.y) * st.mediaH);
    if (dist > 8) {
      st.annotations.push({ type: st.tool, a: st.dragStart, b: st.dragCurrent, color: st.color, label: st.tool === 'line' ? 'Eje' : '' });
      if (st.tool === 'line') st.selectedKey = `manual:${st.annotations.length - 1}`;
      renderAnglesPanel();
      updateActionButtons();
    }
    st.dragStart = null;
    st.dragCurrent = null;
    drawOverlay();
  });

  overlayCanvas.addEventListener('pointerleave', () => {
    if (st.draggingLandmarkIdx === null && st.draggingGuideId === null && (st.hoveredKey || st.hoveredLandmarkIdx !== null || st.hoveredGuideId !== null)) {
      st.hoveredKey = null;
      st.hoveredLandmarkIdx = null;
      st.hoveredGuideId = null;
      drawOverlay();
    }
  });

  toolGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-va-tool]');
    if (btn) setActiveTool(btn.dataset.vaTool);
  });

  colorGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-va-color]');
    if (!btn) return;
    st.color = btn.dataset.vaColor;
    colorGroup.querySelectorAll('[data-va-color]').forEach((b) => b.classList.toggle('is-active', b === btn));
  });

  btnUndo?.addEventListener('click', () => {
    if (st.pendingAnglePts.length > 0) st.pendingAnglePts.pop();
    else if (st.annotations.length > 0) {
      st.annotations.pop();
      if (st.selectedKey?.startsWith('manual:')) st.selectedKey = null;
    } else if (st.guides.length > 0) {
      st.guides.pop();
      if (st.selectedKey?.startsWith('guide:')) st.selectedKey = null;
    }
    updateToolBanner();
    renderAnglesPanel();
    renderGuidesPanel();
    updateActionButtons();
    drawOverlay();
  });

  btnClear?.addEventListener('click', () => {
    st.annotations = [];
    st.guides = [];
    st.pendingAnglePts = [];
    clearPoseState();
    st.selectedKey = null;
    updateToolBanner();
    updatePoseUIState();
    renderAnglesPanel();
    renderGuidesPanel();
    updateActionButtons();
    drawOverlay();
  });

  poseThresholdGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-va-thresh]');
    if (!btn) return;
    const val = Number(btn.dataset.vaThresh);
    if (!Number.isFinite(val)) return;
    st.poseThreshold = val;
    poseThresholdGroup.querySelectorAll('[data-va-thresh]').forEach((b) => b.classList.toggle('is-active', b === btn));
    if (st.poseLandmarks) {
      const prevMap = new Map(st.poseAngles.map((p) => [p.id, p.enabled]));
      st.poseAngles = computePoseAnglesFromLandmarks(st.poseLandmarks, prevMap);
      if (st.selectedKey?.startsWith('pose:') && !st.poseAngles.some((p) => p.id === st.selectedKey.slice(5))) st.selectedKey = null;
      updatePoseUIState();
      renderAnglesPanel();
      drawOverlay();
    }
  });

  toggleSkeleton?.addEventListener('change', () => { st.showSkeleton = Boolean(toggleSkeleton.checked); drawOverlay(); });

  btnResetPose?.addEventListener('click', () => {
    if (!st.poseLandmarksOriginal) return;
    st.poseLandmarks = cloneLandmarks(st.poseLandmarksOriginal);
    st.editedJointIndices.clear();
    const prevMap = new Map(st.poseAngles.map((p) => [p.id, p.enabled]));
    st.poseAngles = computePoseAnglesFromLandmarks(st.poseLandmarks, prevMap);
    updatePoseUIState();
    renderAnglesPanel();
    drawOverlay();
    showToast('Articulaciones restablecidas a la detección original');
  });

  btnRemovePose?.addEventListener('click', () => {
    clearPoseState();
    updatePoseUIState();
    renderAnglesPanel();
    updateActionButtons();
    drawOverlay();
    showToast('Pose IA quitada (tus dibujos y topes se mantienen)');
  });

  poseFilterGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-va-filter]');
    if (!btn) return;
    st.poseGroupFilter = btn.dataset.vaFilter || 'all';
    poseFilterGroup.querySelectorAll('[data-va-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
    renderAnglesPanel();
  });

  btnShowAllPose?.addEventListener('click', () => {
    st.poseAngles.forEach((pa) => { if (st.poseGroupFilter === 'all' || pa.group === st.poseGroupFilter) pa.enabled = true; });
    updatePoseUIState();
    renderAnglesPanel();
    drawOverlay();
  });

  btnHideAllPose?.addEventListener('click', () => {
    st.poseAngles.forEach((pa) => { if (st.poseGroupFilter === 'all' || pa.group === st.poseGroupFilter) pa.enabled = false; });
    updatePoseUIState();
    renderAnglesPanel();
    drawOverlay();
  });

  const stepFrame = (dir) => {
    if (!st.hasMedia || st.mediaType !== 'video') return;
    if (!videoEl.paused) videoEl.pause();
    videoEl.currentTime = Math.max(0, Math.min(st.duration, videoEl.currentTime + dir * FRAME_STEP_SEC));
    updateTimeUI();
  };
  btnPrevFrame?.addEventListener('click', () => stepFrame(-1));
  btnNextFrame?.addEventListener('click', () => stepFrame(1));
  btnPlayPause?.addEventListener('click', () => {
    if (!st.hasMedia || st.mediaType !== 'video') return;
    if (videoEl.paused) {
      if (st.trimOut !== null && videoEl.currentTime >= st.trimOut) videoEl.currentTime = st.trimIn ?? 0;
      videoEl.play().catch(() => {});
      if (st.compareOpen && compareSyncCheck?.checked && st.refMediaType === 'video' && refVideoEl?.paused) {
        refVideoEl.play().catch(() => {});
      }
    } else {
      videoEl.pause();
      if (st.compareOpen && compareSyncCheck?.checked && st.refMediaType === 'video' && refVideoEl && !refVideoEl.paused) {
        refVideoEl.pause();
      }
    }
  });
  seekBar?.addEventListener('input', () => {
    if (!st.hasMedia || st.mediaType !== 'video' || !st.duration) return;
    if (!videoEl.paused) videoEl.pause();
    videoEl.currentTime = (Number(seekBar.value) / 100) * st.duration;
    updateTimeUI();
  });
  speedGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-va-speed]');
    if (!btn || btn.disabled) return;
    st.playbackRate = Number(btn.dataset.vaSpeed) || 0.5;
    videoEl.playbackRate = st.playbackRate;
    if (refVideoEl) refVideoEl.playbackRate = st.playbackRate;
    speedGroup.querySelectorAll('[data-va-speed]').forEach((b) => b.classList.toggle('is-active', b === btn));
  });

  const openRefPicker = () => { if (refInput) { refInput.value = ''; refInput.click(); } };
  btnCompareToggle?.addEventListener('click', () => setCompareOpen(!st.compareOpen));
  btnRefClose?.addEventListener('click', () => setCompareOpen(false));
  btnRefUpload?.addEventListener('click', openRefPicker);
  btnRefUploadInner?.addEventListener('click', openRefPicker);
  refInput?.addEventListener('change', (e) => { const f = e.target.files?.[0]; if (f) loadRefFile(f); });
  btnRefCloneA?.addEventListener('click', () => {
    const url = renderCompositeSnapshotDataUrl();
    if (url) loadRefFromDataUrl(url, 'Captura de A');
  });
  refVideoEl?.addEventListener('loadedmetadata', () => {
    st.refDuration = refVideoEl.duration || 0;
    refVideoEl.playbackRate = st.playbackRate;
    updateRefTimeUI();
  });
  refVideoEl?.addEventListener('timeupdate', updateRefTimeUI);
  refVideoEl?.addEventListener('play', updateRefTimeUI);
  refVideoEl?.addEventListener('pause', updateRefTimeUI);
  btnRefPlayPause?.addEventListener('click', () => {
    if (st.refMediaType !== 'video' || !refVideoEl) return;
    if (refVideoEl.paused) refVideoEl.play().catch(() => {});
    else refVideoEl.pause();
  });
  btnRefPrevFrame?.addEventListener('click', () => {
    if (st.refMediaType !== 'video' || !refVideoEl) return;
    if (!refVideoEl.paused) refVideoEl.pause();
    refVideoEl.currentTime = Math.max(0, refVideoEl.currentTime - FRAME_STEP_SEC);
    updateRefTimeUI();
  });
  btnRefNextFrame?.addEventListener('click', () => {
    if (st.refMediaType !== 'video' || !refVideoEl) return;
    if (!refVideoEl.paused) refVideoEl.pause();
    refVideoEl.currentTime = Math.min(st.refDuration || 0, refVideoEl.currentTime + FRAME_STEP_SEC);
    updateRefTimeUI();
  });
  refSeekBar?.addEventListener('input', () => {
    if (st.refMediaType !== 'video' || !refVideoEl || !st.refDuration) return;
    if (!refVideoEl.paused) refVideoEl.pause();
    refVideoEl.currentTime = (Number(refSeekBar.value) / 100) * st.refDuration;
    updateRefTimeUI();
  });

  btnSaveScene?.addEventListener('click', () => {
    if (!st.hasMedia) return;
    const rawTitle = (sceneTitleInput?.value || '').trim();
    const fallbackTitle = st.mediaType === 'video'
      ? `Frame ${formatSec(videoEl.currentTime)}`
      : `${SPORT_LABELS[st.activeSport] || 'Análisis'} · ${st.savedScenes.length + 1}`;
    const bgDataUrl = buildCompactBackgroundDataUrl();
    const scene = {
      id: `sc_${Date.now()}`,
      title: (rawTitle || fallbackTitle).slice(0, 60),
      notes: (sceneNotesInput?.value || '').trim().slice(0, 240),
      savedAt: Date.now(),
      mediaFileName: st.mediaFileName,
      mediaType: st.mediaType,
      timeSec: st.mediaType === 'video' ? videoEl.currentTime : 0,
      activeSport: st.activeSport,
      activePresetId: st.activePresetId,
      poseThreshold: st.poseThreshold,
      annotations: JSON.parse(JSON.stringify(st.annotations)),
      guides: JSON.parse(JSON.stringify(st.guides)),
      poseLandmarks: cloneLandmarks(st.poseLandmarks),
      poseLandmarksOriginal: cloneLandmarks(st.poseLandmarksOriginal),
      editedJointIndices: Array.from(st.editedJointIndices),
      poseAngles: st.poseAngles.map((p) => ({ id: p.id, enabled: p.enabled })),
      thumbUrl: bgDataUrl,
      bgDataUrl
    };
    st.savedScenes.unshift(scene);
    if (st.savedScenes.length > MAX_SAVED_SCENES) st.savedScenes.pop();
    persistSavedScenes();
    renderScenesList();
    if (sceneTitleInput) sceneTitleInput.value = '';
    if (sceneNotesInput) sceneNotesInput.value = '';
    showToast(`Escena «${scene.title}» guardada en este dispositivo`);
  });

  window.addEventListener('online', () => { st.poseLoadFailedOffline = false; updateOfflineNotice(); });
  window.addEventListener('offline', () => updateOfflineNotice());
  btnSetTrimIn?.addEventListener('click', () => {
    if (!st.hasMedia || st.mediaType !== 'video') return;
    st.trimIn = videoEl.currentTime;
    if (st.trimOut !== null && st.trimOut <= st.trimIn) st.trimOut = null;
    updateTimeUI();
    showToast('Inicio A marcado en ' + formatSec(st.trimIn));
  });
  btnSetTrimOut?.addEventListener('click', () => {
    if (!st.hasMedia || st.mediaType !== 'video') return;
    st.trimOut = videoEl.currentTime;
    if (st.trimIn !== null && st.trimOut <= st.trimIn) st.trimIn = 0;
    updateTimeUI();
    showToast('Fin B marcado en ' + formatSec(st.trimOut));
  });
  btnClearTrim?.addEventListener('click', () => { st.trimIn = null; st.trimOut = null; updateTimeUI(); });

  presetGroup?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-va-preset]');
    if (!btn) return;
    const found = (SPORT_GESTURE_PRESETS[st.activeSport] || SPORT_GESTURE_PRESETS.rugby).find((p) => p.id === btn.dataset.vaPreset);
    if (!found) return;
    st.activePresetId = found.id;
    presetGroup.querySelectorAll('[data-va-preset]').forEach((b) => b.classList.toggle('is-active', b === btn));
    if (presetTip) presetTip.textContent = found.tip;
  });

  async function ensurePoseLandmarker() {
    if (st.poseLandmarker) return st.poseLandmarker;
    setDetectOverlay(true, 'Cargando detector de pose en tu navegador (primera vez)…');
    const vision = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs');
    const fileset = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm');
    st.poseLandmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
        delegate: 'GPU'
      },
      runningMode: 'IMAGE',
      numPoses: 1
    });
    return st.poseLandmarker;
  }

  btnDetectPose?.addEventListener('click', async () => {
    const mediaEl = getActiveMediaEl();
    const { w: mw, h: mh } = getMediaNaturalSize();
    if (!st.hasMedia || !mediaEl || !mw || !mh || st.poseBusy) return;
    if (st.mediaType === 'video' && !videoEl.paused) videoEl.pause();
    st.poseBusy = true;
    btnDetectPose.disabled = true;
    updatePoseUIState();
    setDetectOverlay(true, st.mediaType === 'image' ? 'Analizando postura en la imagen…' : 'Analizando postura del cuadro actual…');
    try {
      const landmarker = await ensurePoseLandmarker();
      setDetectOverlay(true, 'Calculando ángulos articulares…');
      const tmp = document.createElement('canvas');
      tmp.width = mw;
      tmp.height = mh;
      tmp.getContext('2d').drawImage(mediaEl, 0, 0, tmp.width, tmp.height);
      const result = landmarker.detect(tmp);
      if (!result?.landmarks?.[0]) {
        clearPoseState();
        setStatus('No se distinguió una persona clara (probá confianza «Baja» o el modo manual «Ángulo (3 pts)»).', true);
        drawOverlay();
        renderAnglesPanel();
        return;
      }
      st.poseLandmarks = cloneLandmarks(result.landmarks[0]);
      st.poseLandmarksOriginal = cloneLandmarks(result.landmarks[0]);
      st.editedJointIndices.clear();
      st.poseAngles = computePoseAnglesFromLandmarks(st.poseLandmarks);
      st.poseLoadFailedOffline = false;
      st.selectedKey = null;
      if (st.poseAngles.length > 0) {
        setActiveTool('select');
        setStatus(`Pose detectada: ${st.poseAngles.length} ángulos. Arrastrá cualquier articulación para ajustarla o sumá líneas de tope.`);
      } else {
        setStatus('Se detectó una persona con poca visibilidad. Bajá la confianza mínima a «Baja» para ver más ángulos.', true);
      }
      renderAnglesPanel();
      updateActionButtons();
      drawOverlay();
    } catch {
      st.poseLoadFailedOffline = true;
      updateOfflineNotice();
      setStatus('No se pudo iniciar la detección automática de pose (sin conexión o bloqueada). El goniómetro manual y las líneas de tope funcionan sin conexión.', true);
    } finally {
      st.poseBusy = false;
      btnDetectPose.disabled = !st.hasMedia;
      setDetectOverlay(false);
      updatePoseUIState();
      updateOfflineNotice();
    }
  });

  btnExportPng?.addEventListener('click', () => {
    const url = renderCompositeSnapshotDataUrl();
    if (!url) return;
    const stamp = st.mediaType === 'image' ? `imagen-${st.activeSport}` : `video-${formatSec(videoEl.currentTime).replace('.', '-')}`;
    downloadDataUrl(url, `tactika-${stamp}.png`);
    showToast('Captura PNG anotada descargada');
  });

  btnSaveSnapshot?.addEventListener('click', () => {
    const url = renderCompositeSnapshotDataUrl();
    if (!url) return;
    if (st.mediaType === 'image') {
      st.imageSnapCounter += 1;
      st.snapshots.unshift({ dataUrl: url, label: `Imagen ${st.imageSnapCounter}`, stamp: `img-${st.imageSnapCounter}` });
    } else {
      const stamp = formatSec(videoEl.currentTime);
      st.snapshots.unshift({ dataUrl: url, label: `Frame ${stamp}`, stamp: stamp.replace('.', '-') });
    }
    if (st.snapshots.length > 8) st.snapshots.pop();
    renderSnapshotsList();
    showToast(st.mediaType === 'image' ? 'Captura guardada en la sesión' : 'Frame guardado en la sesión');
  });

  window.addEventListener('resize', () => { if (st.activeView === 'video' && st.hasMedia) { syncOverlaySize(); drawOverlay(); } });

  window.addEventListener('keydown', (e) => {
    if (st.activeView !== 'video' || !st.hasMedia) return;
    const tag = e.target?.tagName || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'Escape') {
      if (st.pendingAnglePts.length > 0) {
        st.pendingAnglePts = [];
        updateToolBanner();
        updateActionButtons();
        drawOverlay();
        return;
      }
      if (st.selectedKey) {
        st.selectedKey = null;
        renderAnglesPanel();
        renderGuidesPanel();
        drawOverlay();
        return;
      }
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && st.selectedKey) {
      if (st.selectedKey.startsWith('manual:')) {
        const idx = Number(st.selectedKey.slice(7));
        if (Number.isInteger(idx) && st.annotations[idx]) {
          e.preventDefault();
          st.annotations.splice(idx, 1);
          st.selectedKey = null;
          renderAnglesPanel();
          updateActionButtons();
          drawOverlay();
          return;
        }
      } else if (st.selectedKey.startsWith('guide:')) {
        const gid = Number(st.selectedKey.slice(6));
        const idx = st.guides.findIndex((g) => g.id === gid);
        if (idx >= 0) {
          e.preventDefault();
          st.guides.splice(idx, 1);
          st.selectedKey = null;
          renderGuidesPanel();
          updateActionButtons();
          drawOverlay();
          return;
        }
      }
    }
    if (st.mediaType !== 'video') return;
    if (e.code === 'ArrowLeft') { e.preventDefault(); stepFrame(-1); }
    else if (e.code === 'ArrowRight') { e.preventDefault(); stepFrame(1); }
    else if (e.code === 'Space') { e.preventDefault(); btnPlayPause?.click(); }
  });

  st.savedScenes = readSavedScenes();
  renderScenesList();
  updateOfflineNotice();
  renderGesturePresetsForSport(getActiveSport());
  updatePoseUIState();

  return {
    switchWorkspaceView,
    onSportChange: (sportId) => renderGesturePresetsForSport(sportId)
  };
}
