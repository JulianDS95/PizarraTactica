const STORAGE_SQUADS_KEY = 'tactika_rugby_squads_v1';
const STORAGE_SHOW_ON_BOARD_KEY = 'tactika_show_squad_board_v1';

export const RUGBY_DIVISIONS = [
  { id: 'primera', label: 'Primera', badge: 'PRIMERA DIVISIÓN' },
  { id: 'intermedia', label: 'Intermedia', badge: 'INTERMEDIA' },
  { id: 'pre', label: 'Pre-Intermedia', badge: 'PRE-INTERMEDIA' }
];

const DEFAULT_RUGBY_SLOTS = [
  { slot: 1, dorsal: '1', position: 'Pilar Izq.' },
  { slot: 2, dorsal: '2', position: 'Hooker' },
  { slot: 3, dorsal: '3', position: 'Pilar Der.' },
  { slot: 4, dorsal: '4', position: '2da Línea' },
  { slot: 5, dorsal: '5', position: '2da Línea' },
  { slot: 6, dorsal: '6', position: 'Ala Ciego' },
  { slot: 7, dorsal: '7', position: 'Ala Abierto' },
  { slot: 8, dorsal: '8', position: 'Octavo' },
  { slot: 9, dorsal: '9', position: 'Medio Scrum' },
  { slot: 10, dorsal: '10', position: 'Apertura' },
  { slot: 11, dorsal: '11', position: 'Wing Izq.' },
  { slot: 12, dorsal: '12', position: '1er Centro' },
  { slot: 13, dorsal: '13', position: '2do Centro' },
  { slot: 14, dorsal: '14', position: 'Wing Der.' },
  { slot: 15, dorsal: '15', position: 'Fullback' },
  { slot: 16, dorsal: '16', position: 'Suplente FW' },
  { slot: 17, dorsal: '17', position: 'Suplente FW' },
  { slot: 18, dorsal: '18', position: 'Suplente FW' },
  { slot: 19, dorsal: '19', position: 'Suplente FW' },
  { slot: 20, dorsal: '20', position: 'Suplente FW' },
  { slot: 21, dorsal: '21', position: 'Suplente BK' },
  { slot: 22, dorsal: '22', position: 'Suplente BK' },
  { slot: 23, dorsal: '23', position: 'Suplente BK' }
];

function buildDefaultDivisionSquad(divisionId) {
  const divMeta = RUGBY_DIVISIONS.find((d) => d.id === divisionId) || RUGBY_DIVISIONS[0];
  return {
    division: divMeta.id,
    title: divMeta.label,
    players: DEFAULT_RUGBY_SLOTS.map((s) => ({
      slot: s.slot,
      dorsal: s.dorsal,
      position: s.position,
      name: '',
      photoData: ''
    }))
  };
}

function normalizeDivisionSquad(divisionId, raw) {
  const base = buildDefaultDivisionSquad(divisionId);
  if (!raw || typeof raw !== 'object') return base;
  const rawPlayers = Array.isArray(raw.players) ? raw.players : [];
  const merged = base.players.map((defItem) => {
    const found = rawPlayers.find((p) => p && Number(p.slot) === defItem.slot);
    if (!found) return defItem;
    const cleanDorsal = String(found.dorsal || defItem.dorsal).trim().slice(0, 4) || defItem.dorsal;
    const cleanPos = String(found.position || defItem.position).trim().slice(0, 32) || defItem.position;
    const cleanName = String(found.name || '').trim().slice(0, 40);
    const cleanPhoto =
      typeof found.photoData === 'string' &&
      found.photoData.startsWith('data:image/') &&
      found.photoData.length <= 12000
        ? found.photoData
        : '';
    return {
      slot: defItem.slot,
      dorsal: cleanDorsal,
      position: cleanPos,
      name: cleanName,
      photoData: cleanPhoto
    };
  });

  return {
    division: base.division,
    title: String(raw.title || base.title).trim().slice(0, 60) || base.title,
    players: merged
  };
}

function loadSquadsFromStorage() {
  const defaults = {
    primera: buildDefaultDivisionSquad('primera'),
    intermedia: buildDefaultDivisionSquad('intermedia'),
    pre: buildDefaultDivisionSquad('pre')
  };
  try {
    const raw = localStorage.getItem(STORAGE_SQUADS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      primera: normalizeDivisionSquad('primera', parsed && parsed.primera),
      intermedia: normalizeDivisionSquad('intermedia', parsed && parsed.intermedia),
      pre: normalizeDivisionSquad('pre', parsed && parsed.pre)
    };
  } catch {
    return defaults;
  }
}

function saveSquadsToStorage(squads) {
  try {
    localStorage.setItem(STORAGE_SQUADS_KEY, JSON.stringify(squads));
  } catch {
    // ignore storage quota errors
  }
}

function loadShowOnBoardFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_SHOW_ON_BOARD_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

function saveShowOnBoardToStorage(val) {
  try {
    localStorage.setItem(STORAGE_SHOW_ON_BOARD_KEY, val ? '1' : '0');
  } catch {
    // ignore
  }
}

function compressAvatarImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (evt) => {
      const src = String((evt.target && evt.target.result) || '');
      if (!src) {
        reject(new Error('Archivo vacío'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const size = 96;
        const off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        const g = off.getContext('2d');
        g.fillStyle = '#0F172A';
        g.fillRect(0, 0, size, size);

        // Center-crop square
        const iw = img.width || size;
        const ih = img.height || size;
        const minSide = Math.min(iw, ih);
        const sx = Math.max(0, Math.round((iw - minSide) / 2));
        const sy = Math.max(0, Math.round((ih - minSide) / 2));
        g.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const qualities = [0.8, 0.65, 0.5, 0.35, 0.25];
        let best = '';
        for (let i = 0; i < qualities.length; i++) {
          const candidate = off.toDataURL('image/jpeg', qualities[i]);
          best = candidate;
          if (candidate.length <= 11500) {
            resolve(candidate);
            return;
          }
        }
        if (best.length <= 12000) {
          resolve(best);
        } else {
          reject(new Error('La imagen es demasiado pesada'));
        }
      };
      img.onerror = () => reject(new Error('No se pudo leer la imagen'));
      img.src = src;
    };
    reader.onerror = () => reject(new Error('No se pudo abrir el archivo'));
    reader.readAsDataURL(file);
  });
}

function loadImageAsync(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

const XV_PITCH_POSITIONS = {
  1: { x: 0.21, y: 0.145, shortPos: 'Pilar Izq.' },
  2: { x: 0.36, y: 0.145, shortPos: 'Hooker' },
  3: { x: 0.51, y: 0.145, shortPos: 'Pilar Der.' },
  4: { x: 0.285, y: 0.24, shortPos: '2da Línea' },
  5: { x: 0.435, y: 0.24, shortPos: '2da Línea' },
  6: { x: 0.155, y: 0.295, shortPos: 'Ala Ciego' },
  7: { x: 0.565, y: 0.295, shortPos: 'Ala Abierto' },
  8: { x: 0.36, y: 0.365, shortPos: 'Octavo' },
  9: { x: 0.47, y: 0.445, shortPos: 'Medio' },
  10: { x: 0.57, y: 0.525, shortPos: 'Apertura' },
  12: { x: 0.67, y: 0.61, shortPos: '1er Centro' },
  13: { x: 0.77, y: 0.695, shortPos: '2do Centro' },
  14: { x: 0.87, y: 0.785, shortPos: 'Wing Der.' },
  11: { x: 0.14, y: 0.775, shortPos: 'Wing Izq.' },
  15: { x: 0.5, y: 0.87, shortPos: 'Fullback' }
};

function drawGoalPostsH(g, cx, lineY, direction, scale) {
  const halfSpan = Math.round(18 * scale);
  const crossY = lineY + direction * Math.round(12 * scale);
  const tipY = lineY + direction * Math.round(28 * scale);

  // Subtle turf shadow angled down-right
  g.save();
  g.strokeStyle = 'rgba(0, 0, 0, 0.24)';
  g.lineWidth = Math.max(2, 2.5 * scale);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - halfSpan, lineY);
  g.lineTo(cx - halfSpan + 18 * scale, lineY + 14 * scale);
  g.moveTo(cx + halfSpan, lineY);
  g.lineTo(cx + halfSpan + 18 * scale, lineY + 14 * scale);
  g.stroke();

  // Base pads
  g.fillStyle = '#1E3A8A';
  g.fillRect(cx - halfSpan - 2.5 * scale, lineY - 3 * scale, 5 * scale, 6 * scale);
  g.fillRect(cx + halfSpan - 2.5 * scale, lineY - 3 * scale, 5 * scale, 6 * scale);

  // Upright & crossbar
  g.strokeStyle = '#F8FAFC';
  g.lineWidth = Math.max(2, 2.6 * scale);
  g.beginPath();
  g.moveTo(cx - halfSpan, lineY);
  g.lineTo(cx - halfSpan, tipY);
  g.moveTo(cx + halfSpan, lineY);
  g.lineTo(cx + halfSpan, tipY);
  g.moveTo(cx - halfSpan, crossY);
  g.lineTo(cx + halfSpan, crossY);
  g.stroke();
  g.restore();
}

function fitCanvasText(g, text, maxWidth) {
  let str = String(text || '');
  if (g.measureText(str).width <= maxWidth) return str;
  while (str.length > 1 && g.measureText(str + '…').width > maxWidth) {
    str = str.slice(0, -1);
  }
  return str + '…';
}

function drawMatchdayRugbyPitch(g, rect, starters, resolveAvatarImg, opts) {
  const { x, y, w, h } = rect;
  const compact = Boolean(opts && opts.compact);
  const teamColor = (opts && opts.teamColor) || '#1D4ED8';
  const radius = opts && opts.nodeRadius ? opts.nodeRadius : compact ? 18 : 25;

  g.save();
  roundRectPath(g, x, y, w, h, compact ? 10 : 14);
  g.clip();

  // Base turf & horizontal mowed stripes
  const stripeCount = 12;
  const stripeH = h / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    g.fillStyle = i % 2 === 0 ? '#1B522B' : '#216134';
    g.fillRect(x, y + i * stripeH, w, Math.ceil(stripeH) + 1);
  }

  const inGoalH = Math.round(h * 0.088);
  const fieldTop = y + inGoalH;
  const fieldBottom = y + h - inGoalH;
  const fieldH = fieldBottom - fieldTop;
  const padX = Math.round(w * 0.055);
  const fieldLeft = x + padX;
  const fieldRight = x + w - padX;
  const fieldW = fieldRight - fieldLeft;

  // In-goal shading
  g.fillStyle = 'rgba(0, 0, 0, 0.14)';
  g.fillRect(fieldLeft, y, fieldW, inGoalH);
  g.fillRect(fieldLeft, fieldBottom, fieldW, inGoalH);

  // Outer pitch touchlines & try lines
  g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  g.lineWidth = compact ? 1.8 : 2.4;
  g.strokeRect(fieldLeft, fieldTop, fieldW, fieldH);

  // 22m & halfway solid lines
  const y22Top = fieldTop + fieldH * 0.22;
  const y50 = fieldTop + fieldH * 0.5;
  const y22Bot = fieldTop + fieldH * 0.78;
  g.lineWidth = compact ? 1.3 : 1.8;
  g.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  [y22Top, y50, y22Bot].forEach((ly) => {
    g.beginPath();
    g.moveTo(fieldLeft, ly);
    g.lineTo(fieldRight, ly);
    g.stroke();
  });

  // 10m dashed lines + 5m/15m vertical channel dashes
  const y10Top = fieldTop + fieldH * 0.4;
  const y10Bot = fieldTop + fieldH * 0.6;
  g.save();
  g.setLineDash(compact ? [5, 5] : [8, 7]);
  g.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  g.lineWidth = compact ? 1.1 : 1.5;
  [y10Top, y10Bot].forEach((ly) => {
    g.beginPath();
    g.moveTo(fieldLeft, ly);
    g.lineTo(fieldRight, ly);
    g.stroke();
  });
  g.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  [0.07, 0.22, 0.78, 0.93].forEach((rx) => {
    const vx = fieldLeft + fieldW * rx;
    g.beginPath();
    g.moveTo(vx, fieldTop + 6);
    g.lineTo(vx, fieldBottom - 6);
    g.stroke();
  });
  g.restore();

  // Top and bottom H goalposts
  const postScale = compact ? 0.85 : 1.15;
  drawGoalPostsH(g, fieldLeft + fieldW / 2, fieldTop, -1, postScale);
  drawGoalPostsH(g, fieldLeft + fieldW / 2, fieldBottom, 1, postScale);

  // Subtle connecting tactical silhouette guides (forwards pack & backline)
  g.save();
  g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  g.lineWidth = compact ? 1 : 1.5;
  g.setLineDash([4, 4]);
  const pt = (slot) => {
    const coord = XV_PITCH_POSITIONS[slot];
    return {
      cx: fieldLeft + coord.x * fieldW,
      cy: fieldTop + coord.y * fieldH
    };
  };
  g.beginPath();
  [9, 10, 12, 13, 14].forEach((slot, idx) => {
    const c = pt(slot);
    if (idx === 0) g.moveTo(c.cx, c.cy);
    else g.lineTo(c.cx, c.cy);
  });
  g.stroke();
  g.restore();

  // Draw the 15 starter nodes
  for (let i = 0; i < 15; i++) {
    const p = starters[i];
    if (!p) continue;
    const coord = XV_PITCH_POSITIONS[p.slot] || XV_PITCH_POSITIONS[i + 1];
    if (!coord) continue;
    const cx = fieldLeft + coord.x * fieldW;
    const cy = fieldTop + coord.y * fieldH;
    const img = resolveAvatarImg ? resolveAvatarImg(p, i) : null;
    const hasName = Boolean(p.name && p.name.trim());

    // Node drop shadow
    g.save();
    g.beginPath();
    g.arc(cx, cy + 2, radius, 0, Math.PI * 2);
    g.fillStyle = 'rgba(0, 0, 0, 0.42)';
    g.fill();
    g.restore();

    // Node circle (photo or team jersey circle)
    g.save();
    g.beginPath();
    g.arc(cx, cy, radius, 0, Math.PI * 2);
    g.fillStyle = teamColor;
    g.fill();
    g.clip();
    if (img) {
      g.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
    } else {
      g.fillStyle = '#F8FAFC';
      g.font = `700 ${Math.round(radius * 0.84)}px "JetBrains Mono", monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(p.dorsal), cx, cy + 1);
    }
    g.restore();

    // Crisp outer ring
    g.beginPath();
    g.arc(cx, cy, radius, 0, Math.PI * 2);
    g.strokeStyle = hasName ? '#38BDF8' : 'rgba(248, 250, 252, 0.9)';
    g.lineWidth = compact ? 2 : 2.5;
    g.stroke();

    // Small dorsal badge on top-right when photo is loaded
    if (img) {
      const br = compact ? 8.5 : 10.5;
      const bx = cx + radius * 0.72;
      const by = cy - radius * 0.72;
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.fillStyle = '#0B0D11';
      g.fill();
      g.strokeStyle = '#38BDF8';
      g.lineWidth = 1.4;
      g.stroke();
      g.fillStyle = '#F8FAFC';
      g.font = `700 ${compact ? 9 : 11}px "JetBrains Mono", monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(p.dorsal), bx, by + 0.5);
    }

    // Compact dark slate label pill underneath node
    const rawName = (p.name || '').trim();
    const labelText = rawName
      ? rawName.split(/\s+/)[0]
      : '#' + p.dorsal;
    const fontSize = compact ? 10 : 12.5;
    g.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const maxPillW = compact ? 74 : 96;
    const fitted = fitCanvasText(g, labelText, maxPillW - 10);
    const pillW = Math.min(maxPillW, Math.ceil(g.measureText(fitted).width) + 10);
    const pillH = compact ? 15 : 19;
    const pillX = Math.max(fieldLeft + 2, Math.min(fieldRight - pillW - 2, cx - pillW / 2));
    const pillY = cy + radius + (compact ? 3 : 4);

    g.save();
    roundRectPath(g, pillX, pillY, pillW, pillH, 4);
    g.fillStyle = 'rgba(11, 13, 17, 0.88)';
    g.fill();
    g.strokeStyle = hasName ? 'rgba(56, 189, 248, 0.55)' : 'rgba(148, 163, 184, 0.32)';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = hasName ? '#F8FAFC' : '#CBD5E1';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(fitted, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
    g.restore();
  }

  g.restore();

  // Crisp outer border around pitch frame
  g.save();
  roundRectPath(g, x, y, w, h, compact ? 10 : 14);
  g.strokeStyle = 'rgba(226, 232, 240, 0.22)';
  g.lineWidth = compact ? 1.5 : 2;
  g.stroke();
  g.restore();
}

export function createRugbySquadManager(deps) {
  let activeDivision = 'primera';
  let squads = loadSquadsFromStorage();
  let showOnBoard = loadShowOnBoardFromStorage();
  const photoImageCache = new Map();
  const syncTimers = new Map();
  let activeUploadSlot = null;

  const subtabsWrap = document.getElementById('squadDivisionTabs');
  const toggleShowOnBoard = document.getElementById('squadShowOnBoardToggle');
  const btnApplyDorsals = document.getElementById('btnApplySquadDorsals');
  const btnLoadFormation = document.getElementById('btnLoadSquadFormation');
  const btnExportPoster = document.getElementById('btnExportSquadPoster');
  const pitchCanvasEl = document.getElementById('squadPitchCanvas');
  const startersListEl = document.getElementById('squadStartersList');
  const subsListEl = document.getElementById('squadSubsList');
  const startersCountEl = document.getElementById('squadStartersCount');
  const subsCountEl = document.getElementById('squadSubsCount');
  const photoInputEl = document.getElementById('squadPhotoInput');

  function warmPhotoCacheForDivision(divId) {
    const divData = squads[divId];
    if (!divData) return;
    divData.players.forEach((p) => {
      if (!p.photoData) return;
      if (photoImageCache.has(p.photoData)) return;
      const img = new Image();
      photoImageCache.set(p.photoData, { loaded: false, img });
      img.onload = () => {
        photoImageCache.set(p.photoData, { loaded: true, img });
        renderPitchPreview();
        if (deps && typeof deps.onPhotoLoaded === 'function') {
          deps.onPhotoLoaded();
        }
      };
      img.onerror = () => {
        photoImageCache.delete(p.photoData);
      };
      img.src = p.photoData;
    });
  }

  Object.keys(squads).forEach(warmPhotoCacheForDivision);

  function getCachedPhotoImage(photoData) {
    if (!photoData) return null;
    const entry = photoImageCache.get(photoData);
    if (entry && entry.loaded) return entry.img;
    if (!entry) {
      const img = new Image();
      photoImageCache.set(photoData, { loaded: false, img });
      img.onload = () => {
        photoImageCache.set(photoData, { loaded: true, img });
        renderPitchPreview();
        if (deps && typeof deps.onPhotoLoaded === 'function') {
          deps.onPhotoLoaded();
        }
      };
      img.src = photoData;
    }
    return null;
  }

  function renderPitchPreview() {
    if (!pitchCanvasEl) return;
    const g = pitchCanvasEl.getContext('2d');
    if (!g) return;
    const divData = squads[activeDivision] || squads.primera;
    const starters = divData.players.slice(0, 15);
    const teamColor = deps && typeof deps.getTeamColor === 'function' ? deps.getTeamColor() : '#1D4ED8';
    const cw = pitchCanvasEl.width;
    const ch = pitchCanvasEl.height;

    g.clearRect(0, 0, cw, ch);
    drawMatchdayRugbyPitch(
      g,
      { x: 2, y: 2, w: cw - 4, h: ch - 4 },
      starters,
      (player) => (player.photoData ? getCachedPhotoImage(player.photoData) : null),
      { compact: true, nodeRadius: 17, teamColor }
    );
  }

  function scheduleCloudSync(divisionId) {
    saveSquadsToStorage(squads);
    if (!deps.isCloudVerified || !deps.isCloudVerified()) return;
    if (deps.canEditPlaybook && !deps.canEditPlaybook()) return;
    if (!window.PizarraCloud || typeof window.PizarraCloud.saveRugbySquad !== 'function') return;

    if (syncTimers.has(divisionId)) {
      clearTimeout(syncTimers.get(divisionId));
    }
    const timer = setTimeout(() => {
      syncTimers.delete(divisionId);
      const divData = squads[divisionId];
      if (!divData) return;
      window.PizarraCloud
        .saveRugbySquad(divisionId, {
          division: divisionId,
          title: divData.title,
          showOnBoard: Boolean(showOnBoard),
          players: divData.players
        })
        .catch(() => {
          // handled silently or on next sync
        });
    }, 650);
    syncTimers.set(divisionId, timer);
  }

  function renderPlayerRow(p, container, editable) {
    const row = document.createElement('div');
    row.className = 'squad-player-row';

    const avatarBtn = document.createElement('button');
    avatarBtn.type = 'button';
    avatarBtn.className = 'squad-avatar-btn';
    avatarBtn.title = editable ? 'Subir foto de jugador' : 'Foto del jugador';
    avatarBtn.disabled = !editable;
    if (p.photoData) {
      const img = document.createElement('img');
      img.src = p.photoData;
      img.alt = p.name || '#' + p.dorsal;
      avatarBtn.appendChild(img);
    } else {
      avatarBtn.textContent = '#' + p.dorsal;
    }
    avatarBtn.addEventListener('click', () => {
      if (!editable || !photoInputEl) return;
      activeUploadSlot = p.slot;
      photoInputEl.value = '';
      photoInputEl.click();
    });

    const dorsalInput = document.createElement('input');
    dorsalInput.type = 'text';
    dorsalInput.className = 'input squad-dorsal-input';
    dorsalInput.maxLength = 4;
    dorsalInput.value = p.dorsal;
    dorsalInput.disabled = !editable;
    dorsalInput.setAttribute('aria-label', 'Dorsal ' + p.position);
    dorsalInput.addEventListener('input', () => {
      const clean = dorsalInput.value.trim().slice(0, 4);
      p.dorsal = clean || String(p.slot);
      if (!p.photoData) {
        avatarBtn.textContent = '#' + p.dorsal;
      }
      renderPitchPreview();
      scheduleCloudSync(activeDivision);
      if (deps && typeof deps.onSquadChanged === 'function') {
        deps.onSquadChanged();
      }
    });

    const meta = document.createElement('div');
    meta.className = 'squad-player-meta';

    const posTag = document.createElement('span');
    posTag.className = 'squad-pos-tag';
    posTag.textContent = p.position;

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'input squad-name-input';
    nameInput.maxLength = 40;
    nameInput.placeholder = 'Nombre del jugador...';
    nameInput.value = p.name || '';
    nameInput.disabled = !editable;
    nameInput.addEventListener('input', () => {
      p.name = nameInput.value.slice(0, 40);
      renderPitchPreview();
      scheduleCloudSync(activeDivision);
      if (deps && typeof deps.onSquadChanged === 'function') {
        deps.onSquadChanged();
      }
    });

    meta.appendChild(posTag);
    meta.appendChild(nameInput);

    const actions = document.createElement('div');
    actions.className = 'squad-row-actions';

    if (editable) {
      const uploadBtn = document.createElement('button');
      uploadBtn.type = 'button';
      uploadBtn.className = 'btn btn-ghost btn-sm';
      uploadBtn.style.height = '28px';
      uploadBtn.style.padding = '0 8px';
      uploadBtn.textContent = p.photoData ? 'Foto' : '+ Foto';
      uploadBtn.title = 'Subir foto del jugador';
      uploadBtn.addEventListener('click', () => {
        if (!photoInputEl) return;
        activeUploadSlot = p.slot;
        photoInputEl.value = '';
        photoInputEl.click();
      });
      actions.appendChild(uploadBtn);

      if (p.photoData) {
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'icon-btn';
        clearBtn.style.width = '28px';
        clearBtn.style.height = '28px';
        clearBtn.title = 'Quitar foto';
        clearBtn.textContent = '×';
        clearBtn.addEventListener('click', () => {
          p.photoData = '';
          render();
          scheduleCloudSync(activeDivision);
          if (deps && typeof deps.onSquadChanged === 'function') {
            deps.onSquadChanged();
          }
        });
        actions.appendChild(clearBtn);
      }
    }

    row.appendChild(avatarBtn);
    row.appendChild(dorsalInput);
    row.appendChild(meta);
    row.appendChild(actions);
    container.appendChild(row);
  }

  function render() {
    const editable = deps.canEditPlaybook ? deps.canEditPlaybook() : true;
    const divData = squads[activeDivision] || squads.primera;

    if (subtabsWrap) {
      subtabsWrap.querySelectorAll('.squad-subtab').forEach((btn) => {
        const isAct = btn.dataset.division === activeDivision;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', String(isAct));
      });
    }

    if (toggleShowOnBoard) {
      toggleShowOnBoard.checked = Boolean(showOnBoard);
    }

    if (btnApplyDorsals) {
      btnApplyDorsals.disabled = !editable;
    }
    if (btnLoadFormation) {
      btnLoadFormation.disabled = !editable;
    }

    renderPitchPreview();

    if (!startersListEl || !subsListEl) return;
    startersListEl.innerHTML = '';
    subsListEl.innerHTML = '';

    const starters = divData.players.slice(0, 15);
    const subs = divData.players.slice(15, 23);

    const namedStarters = starters.filter((p) => p.name.trim().length > 0).length;
    const namedSubs = subs.filter((p) => p.name.trim().length > 0).length;

    if (startersCountEl) {
      startersCountEl.textContent = namedStarters + ' / 15 con nombre';
    }
    if (subsCountEl) {
      subsCountEl.textContent = namedSubs + ' / 8 con nombre';
    }

    starters.forEach((p) => renderPlayerRow(p, startersListEl, editable));
    subs.forEach((p) => renderPlayerRow(p, subsListEl, editable));
  }

  function applyDorsalsToBoard() {
    const editable = deps.canEditPlaybook ? deps.canEditPlaybook() : true;
    if (!editable) {
      deps.showToast('Tenés acceso solo lectura en este club');
      return;
    }
    const divData = squads[activeDivision] || squads.primera;
    if (!deps.applySquadToBoard) return;
    const updatedCount = deps.applySquadToBoard(divData);
    deps.showToast(
      updatedCount > 0
        ? 'Dorsales de ' + divData.title + ' aplicados a la pizarra'
        : 'Alineación actualizada con ' + divData.title
    );
  }

  function loadFormationToBoard() {
    const editable = deps.canEditPlaybook ? deps.canEditPlaybook() : true;
    if (!editable) {
      deps.showToast('Tenés acceso solo lectura en este club');
      return;
    }
    const divData = squads[activeDivision] || squads.primera;
    if (deps && typeof deps.applySquadFormationToBoard === 'function') {
      deps.applySquadFormationToBoard(divData, XV_PITCH_POSITIONS);
      deps.showToast('Los 15 de ' + divData.title + ' cargados en la pizarra');
    }
  }

  function getTokenSquadInfo(numOrId) {
    if (!showOnBoard) return null;
    const divData = squads[activeDivision] || squads.primera;
    if (!divData) return null;
    const key = String(numOrId || '').trim();
    if (!key) return null;
    const found =
      divData.players.find((p) => p.dorsal === key) ||
      divData.players.find((p) => String(p.slot) === key);
    if (!found) return null;
    const fullName = String(found.name || '').trim();
    const shortName = fullName ? fullName.split(/\s+/)[0].slice(0, 12) : '';
    return {
      name: shortName,
      fullName,
      dorsal: found.dorsal,
      photoImg: found.photoData ? getCachedPhotoImage(found.photoData) : null
    };
  }

  async function exportMatchdayPosterPng() {
    const divData = squads[activeDivision] || squads.primera;
    const divMeta = RUGBY_DIVISIONS.find((d) => d.id === activeDivision) || RUGBY_DIVISIONS[0];
    const clubInfo = deps.getClubBrand ? deps.getClubBrand() : { clubName: '', clubLogo: '' };
    const clubName = (clubInfo.clubName || '').trim() || 'Plantel Superior';
    const teamColor = deps && typeof deps.getTeamColor === 'function' ? deps.getTeamColor() : '#1D4ED8';
    const dateLabel = new Date().toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    deps.showToast('Generando placa Día de Partido...');

    const logoImg = await loadImageAsync(clubInfo.clubLogo);
    const avatarImages = await Promise.all(
      divData.players.map((p) => loadImageAsync(p.photoData))
    );

    const W = 1200;
    const H = 1600;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    // Dark Slate Tactical Background matching Táctika palette
    const bgGrad = g.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#0B0D11');
    bgGrad.addColorStop(1, '#111827');
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W, H);

    // Top Header Banner
    g.fillStyle = '#12151C';
    g.fillRect(0, 0, W, 190);
    g.fillStyle = '#38BDF8';
    g.fillRect(0, 186, W, 4);

    let titleX = 48;
    if (logoImg && logoImg.width && logoImg.height) {
      const box = 108;
      const by = 40;
      g.save();
      roundRectPath(g, 48, by, box, box, 14);
      g.fillStyle = '#FFFFFF';
      g.fill();
      g.restore();
      const s = Math.min((box - 16) / logoImg.width, (box - 16) / logoImg.height);
      const dw = logoImg.width * s;
      const dh = logoImg.height * s;
      g.drawImage(logoImg, 48 + (box - dw) / 2, by + (box - dh) / 2, dw, dh);
      titleX = 48 + box + 24;
    }

    g.fillStyle = '#38BDF8';
    g.font = '700 17px "JetBrains Mono", monospace';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText('DÍA DE PARTIDO · RUGBY XV · ' + dateLabel, titleX, 42);

    g.fillStyle = '#F8FAFC';
    g.font = '700 52px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
    g.fillText(fitCanvasText(g, clubName.toUpperCase(), 640), titleX, 72);

    // Division tag right
    g.font = '700 23px "Barlow Condensed", sans-serif';
    const divTxt = divMeta.badge;
    const tagW = Math.ceil(g.measureText(divTxt).width + 42);
    g.save();
    roundRectPath(g, W - 48 - tagW, 64, tagW, 46, 8);
    g.fillStyle = teamColor;
    g.fill();
    g.fillStyle = '#FFFFFF';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(divTxt, W - 48 - tagW / 2, 87);
    g.restore();

    // Left Column: Matchday Rugby XV Pitch Formation (same layout as reference image)
    const pitchRect = { x: 48, y: 214, w: 660, h: 1010 };
    const starters = divData.players.slice(0, 15);
    drawMatchdayRugbyPitch(
      g,
      pitchRect,
      starters,
      (_p, idx) => avatarImages[idx],
      { compact: false, nodeRadius: 27, teamColor }
    );

    // Right Column: Structured 1–15 Roster Card
    const listX = 732;
    const listY = 214;
    const listW = 420;
    const listH = 1010;

    g.save();
    roundRectPath(g, listX, listY, listW, listH, 14);
    g.fillStyle = '#12151C';
    g.fill();
    g.strokeStyle = 'rgba(226, 232, 240, 0.14)';
    g.lineWidth = 1.5;
    g.stroke();
    g.restore();

    g.fillStyle = '#38BDF8';
    g.font = '700 17px "JetBrains Mono", monospace';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText('TITULARES · 1 AL 15', listX + 22, listY + 32);

    g.strokeStyle = 'rgba(226, 232, 240, 0.1)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(listX + 20, listY + 58);
    g.lineTo(listX + listW - 20, listY + 58);
    g.stroke();

    const rowStartY = listY + 68;
    const rowH = 62;
    for (let i = 0; i < 15; i++) {
      const p = starters[i];
      const img = avatarImages[i];
      const ry = rowStartY + i * rowH;

      if (i % 2 === 1) {
        g.save();
        roundRectPath(g, listX + 12, ry + 2, listW - 24, rowH - 4, 8);
        g.fillStyle = 'rgba(255, 255, 255, 0.028)';
        g.fill();
        g.restore();
      }

      // Mini avatar or dorsal circle
      const avX = listX + 38;
      const avY = ry + rowH / 2;
      const avR = 19;
      g.save();
      g.beginPath();
      g.arc(avX, avY, avR, 0, Math.PI * 2);
      g.fillStyle = teamColor;
      g.fill();
      g.clip();
      if (img) {
        g.drawImage(img, avX - avR, avY - avR, avR * 2, avR * 2);
      } else {
        g.fillStyle = '#F8FAFC';
        g.font = '700 14px "JetBrains Mono", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(p.dorsal), avX, avY + 0.5);
      }
      g.restore();

      g.beginPath();
      g.arc(avX, avY, avR, 0, Math.PI * 2);
      g.strokeStyle = p.name && p.name.trim() ? '#38BDF8' : 'rgba(248, 250, 252, 0.45)';
      g.lineWidth = 1.6;
      g.stroke();

      // Dorsal column
      g.fillStyle = '#38BDF8';
      g.font = '700 16px "JetBrains Mono", monospace';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText('#' + p.dorsal, listX + 68, avY);

      // Player Name + Position subtitle
      const hasName = Boolean(p.name && p.name.trim());
      const displayName = hasName ? p.name.trim() : p.position;
      g.fillStyle = hasName ? '#F8FAFC' : '#94A3B8';
      g.font = hasName ? '700 19px "Plus Jakarta Sans", sans-serif' : '600 17px "Plus Jakarta Sans", sans-serif';
      const nameMaxW = hasName ? 205 : 290;
      g.fillText(fitCanvasText(g, displayName, nameMaxW), listX + 114, avY);

      if (hasName) {
        g.fillStyle = '#64748B';
        g.font = '600 12px "Plus Jakarta Sans", sans-serif';
        g.textAlign = 'right';
        g.fillText(p.position, listX + listW - 20, avY);
      }
    }

    // Suplentes Section (Bottom Strip #16-#23)
    const subsTopY = 1248;
    g.fillStyle = '#94A3B8';
    g.font = '700 16px "JetBrains Mono", monospace';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText('SUPLENTES (#16 AL #23)', 48, subsTopY);

    const subCols = 4;
    const subGapX = 16;
    const subGapY = 14;
    const subW = Math.floor((W - 48 * 2 - subGapX * (subCols - 1)) / subCols);
    const subH = 104;
    const subStartY = subsTopY + 30;

    for (let j = 0; j < 8; j++) {
      const idx = 15 + j;
      const p = divData.players[idx];
      const img = avatarImages[idx];
      const col = j % subCols;
      const row = Math.floor(j / subCols);
      const sx = 48 + col * (subW + subGapX);
      const sy = subStartY + row * (subH + subGapY);

      g.save();
      roundRectPath(g, sx, sy, subW, subH, 10);
      g.fillStyle = '#131822';
      g.fill();
      g.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      g.lineWidth = 1.2;
      g.stroke();
      g.restore();

      const avX = sx + 38;
      const avY = sy + subH / 2;
      const avR = 24;
      g.save();
      g.beginPath();
      g.arc(avX, avY, avR, 0, Math.PI * 2);
      g.fillStyle = '#334155';
      g.fill();
      g.clip();
      if (img) {
        g.drawImage(img, avX - avR, avY - avR, avR * 2, avR * 2);
      } else {
        g.fillStyle = '#E2E8F0';
        g.font = '700 16px "JetBrains Mono", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('#' + p.dorsal, avX, avY + 1);
      }
      g.restore();

      g.beginPath();
      g.arc(avX, avY, avR, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      g.lineWidth = 2;
      g.stroke();

      const tx = sx + 74;
      g.fillStyle = '#94A3B8';
      g.font = '700 13px "JetBrains Mono", monospace';
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.fillText('#' + p.dorsal + ' · ' + p.position, tx, sy + 24);

      const displayName = (p.name || '').trim() || 'Por asignar';
      g.fillStyle = p.name && p.name.trim() ? '#F8FAFC' : '#64748B';
      g.font = '700 19px "Plus Jakarta Sans", sans-serif';
      g.fillText(fitCanvasText(g, displayName, subW - 86), tx, sy + 50);
    }

    // Footer
    g.fillStyle = '#64748B';
    g.font = '600 15px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Táctika · Plantel Superior Rugby · ' + divMeta.label, W / 2, H - 36);

    c.toBlob((blob) => {
      if (!blob) {
        deps.showToast('No se pudo generar la placa PNG');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'plantel-' + activeDivision + '-dia-de-partido.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      deps.showToast('Placa Día de Partido descargada');
    }, 'image/png');
  }

  function syncFromCloud(remoteSquadsMap) {
    if (!remoteSquadsMap || typeof remoteSquadsMap !== 'object') return;
    let changed = false;
    RUGBY_DIVISIONS.forEach((d) => {
      const rem = remoteSquadsMap[d.id];
      if (rem && typeof rem === 'object') {
        squads[d.id] = normalizeDivisionSquad(d.id, rem);
        if (d.id === activeDivision && typeof rem.showOnBoard === 'boolean') {
          showOnBoard = rem.showOnBoard;
          saveShowOnBoardToStorage(showOnBoard);
        }
        warmPhotoCacheForDivision(d.id);
        changed = true;
      }
    });
    if (changed) {
      saveSquadsToStorage(squads);
      render();
      if (deps && typeof deps.onSquadChanged === 'function') {
        deps.onSquadChanged();
      }
    }
  }

  if (subtabsWrap) {
    subtabsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('.squad-subtab');
      if (!btn || !btn.dataset.division) return;
      activeDivision = btn.dataset.division;
      render();
      if (deps && typeof deps.onSquadChanged === 'function') {
        deps.onSquadChanged();
      }
    });
  }

  if (toggleShowOnBoard) {
    toggleShowOnBoard.addEventListener('change', () => {
      showOnBoard = Boolean(toggleShowOnBoard.checked);
      saveShowOnBoardToStorage(showOnBoard);
      scheduleCloudSync(activeDivision);
      if (deps && typeof deps.onSquadChanged === 'function') {
        deps.onSquadChanged();
      }
    });
  }

  if (btnApplyDorsals) {
    btnApplyDorsals.addEventListener('click', applyDorsalsToBoard);
  }

  if (btnLoadFormation) {
    btnLoadFormation.addEventListener('click', loadFormationToBoard);
  }

  if (btnExportPoster) {
    btnExportPoster.addEventListener('click', exportMatchdayPosterPng);
  }

  if (photoInputEl) {
    photoInputEl.addEventListener('change', () => {
      const file = photoInputEl.files && photoInputEl.files[0];
      const slot = activeUploadSlot;
      activeUploadSlot = null;
      if (!file || !slot) return;
      const divData = squads[activeDivision];
      const target = divData && divData.players.find((p) => p.slot === slot);
      if (!target) return;
      compressAvatarImage(file)
        .then((dataUrl) => {
          target.photoData = dataUrl;
          warmPhotoCacheForDivision(activeDivision);
          render();
          scheduleCloudSync(activeDivision);
          if (deps && typeof deps.onSquadChanged === 'function') {
            deps.onSquadChanged();
          }
          deps.showToast('Foto guardada para #' + target.dorsal);
        })
        .catch((err) => {
          deps.showToast((err && err.message) || 'No se pudo procesar la foto');
        });
    });
  }

  return {
    render,
    renderPitchPreview,
    syncFromCloud,
    getTokenSquadInfo,
    isShowOnBoard: () => Boolean(showOnBoard),
    getActiveDivision: () => activeDivision
  };
}
