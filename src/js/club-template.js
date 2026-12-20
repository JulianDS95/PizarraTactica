const IDB_NAME = 'tactika_club_templates_v1';
const IDB_STORE = 'templates';
const FALLBACK_LS_PREFIX = 'tactika_club_tpl_meta_';
const CUSTOM_FONT_FAMILY_ALIAS = 'TactikaClubCustomFont';

export const BUILTIN_TEMPLATE_FONTS = [
  'Barlow Condensed',
  'Plus Jakarta Sans',
  'JetBrains Mono',
  'Georgia',
  'Arial'
];

export function createDefaultClubTemplate() {
  return {
    enabled: false,
    mode: 'upload', // 'upload' | 'custom'
    uploadedBgDataUrl: '',
    uploadedBgName: '',
    uploadShowHeader: true,
    uploadPadTopPct: 14,
    uploadPadBottomPct: 8,
    uploadPadSidePct: 5,
    bgColor: '#0C1320',
    primaryColor: '#1E3A8A',
    accentColor: '#38BDF8',
    textColor: '#F8FAFC',
    mutedTextColor: '#CBD5E1',
    bgImageDataUrl: '',
    bgImageName: '',
    bgImageOpacity: 0.22,
    fontFamily: 'Barlow Condensed',
    customFontName: '',
    customFontDataUrl: '',
    customFontFileName: '',
    headerTitle: '',
    footerText: '',
    showLogo: true,
    showFooter: true,
    showStepNotes: true,
    frameStyle: 'rounded', // 'rounded' | 'sharp' | 'none'
    sponsors: [] // max 4: [{ name, dataUrl }]
  };
}

export function normalizeClubTemplate(raw) {
  const base = createDefaultClubTemplate();
  if (!raw || typeof raw !== 'object') return base;
  const clamp = (val, min, max, fallback) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };
  const cleanHex = (val, fallback) => {
    const s = String(val || '').trim();
    return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
  };
  const sponsors = Array.isArray(raw.sponsors)
    ? raw.sponsors
        .filter((s) => s && typeof s.dataUrl === 'string' && s.dataUrl.startsWith('data:image/'))
        .slice(0, 4)
        .map((s) => ({
          name: String(s.name || 'Sponsor').slice(0, 48),
          dataUrl: s.dataUrl
        }))
    : [];

  return {
    enabled: Boolean(raw.enabled),
    mode: raw.mode === 'custom' ? 'custom' : 'upload',
    uploadedBgDataUrl:
      typeof raw.uploadedBgDataUrl === 'string' && raw.uploadedBgDataUrl.startsWith('data:image/')
        ? raw.uploadedBgDataUrl
        : '',
    uploadedBgName: String(raw.uploadedBgName || '').slice(0, 80),
    uploadShowHeader: raw.uploadShowHeader !== false,
    uploadPadTopPct: clamp(raw.uploadPadTopPct, 2, 35, base.uploadPadTopPct),
    uploadPadBottomPct: clamp(raw.uploadPadBottomPct, 2, 30, base.uploadPadBottomPct),
    uploadPadSidePct: clamp(raw.uploadPadSidePct, 2, 20, base.uploadPadSidePct),
    bgColor: cleanHex(raw.bgColor, base.bgColor),
    primaryColor: cleanHex(raw.primaryColor, base.primaryColor),
    accentColor: cleanHex(raw.accentColor, base.accentColor),
    textColor: cleanHex(raw.textColor, base.textColor),
    mutedTextColor: cleanHex(raw.mutedTextColor, base.mutedTextColor),
    bgImageDataUrl:
      typeof raw.bgImageDataUrl === 'string' && raw.bgImageDataUrl.startsWith('data:image/')
        ? raw.bgImageDataUrl
        : '',
    bgImageName: String(raw.bgImageName || '').slice(0, 80),
    bgImageOpacity: clamp(raw.bgImageOpacity, 0, 1, base.bgImageOpacity),
    fontFamily: BUILTIN_TEMPLATE_FONTS.includes(raw.fontFamily) ? raw.fontFamily : base.fontFamily,
    customFontName: String(raw.customFontName || '').slice(0, 60),
    customFontDataUrl:
      typeof raw.customFontDataUrl === 'string' && raw.customFontDataUrl.startsWith('data:')
        ? raw.customFontDataUrl
        : '',
    customFontFileName: String(raw.customFontFileName || '').slice(0, 80),
    headerTitle: String(raw.headerTitle || '').slice(0, 80),
    footerText: String(raw.footerText || '').slice(0, 100),
    showLogo: raw.showLogo !== false,
    showFooter: raw.showFooter !== false,
    showStepNotes: raw.showStepNotes !== false,
    frameStyle:
      raw.frameStyle === 'sharp' || raw.frameStyle === 'none' ? raw.frameStyle : 'rounded',
    sponsors
  };
}

function openTemplateDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

function storageKeyForClub(clubId) {
  return clubId ? 'club:' + String(clubId) : 'default';
}

export async function loadClubTemplateFromStorage(clubId) {
  const key = storageKeyForClub(clubId);
  try {
    const db = await openTemplateDb();
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (result) return normalizeClubTemplate(result);
    if (clubId) {
      const fallbackDefault = await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get('default');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      if (fallbackDefault) return normalizeClubTemplate(fallbackDefault);
    }
  } catch {
    // fallback to localStorage metadata
  }
  try {
    const raw = localStorage.getItem(FALLBACK_LS_PREFIX + key);
    if (raw) return normalizeClubTemplate(JSON.parse(raw));
  } catch {
    // ignore
  }
  return createDefaultClubTemplate();
}

export async function saveClubTemplateToStorage(clubId, tpl) {
  const normalized = normalizeClubTemplate(tpl);
  const key = storageKeyForClub(clubId);
  try {
    const db = await openTemplateDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(normalized, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return normalized;
  } catch {
    try {
      const slim = {
        ...normalized,
        uploadedBgDataUrl: '',
        bgImageDataUrl: '',
        customFontDataUrl: '',
        sponsors: []
      };
      localStorage.setItem(FALLBACK_LS_PREFIX + key, JSON.stringify(slim));
    } catch {
      // ignore quota errors
    }
    return normalized;
  }
}

export async function clearClubTemplateStorage(clubId) {
  const key = storageKeyForClub(clubId);
  try {
    const db = await openTemplateDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
  try {
    localStorage.removeItem(FALLBACK_LS_PREFIX + key);
  } catch {
    // ignore
  }
  return createDefaultClubTemplate();
}

let loadedFontSignature = '';

function dataUrlToArrayBuffer(dataUrl) {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binStr = atob(b64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function ensureTemplateCustomFontLoaded(tpl) {
  if (!tpl || !tpl.customFontDataUrl || typeof FontFace === 'undefined') {
    return tpl && tpl.fontFamily ? tpl.fontFamily : 'Barlow Condensed';
  }
  const sig = tpl.customFontFileName + ':' + tpl.customFontDataUrl.length;
  if (loadedFontSignature === sig) {
    return CUSTOM_FONT_FAMILY_ALIAS;
  }
  try {
    const buffer = dataUrlToArrayBuffer(tpl.customFontDataUrl);
    const face = new FontFace(CUSTOM_FONT_FAMILY_ALIAS, buffer);
    const loaded = await face.load();
    document.fonts.add(loaded);
    loadedFontSignature = sig;
    return CUSTOM_FONT_FAMILY_ALIAS;
  } catch {
    return tpl.fontFamily || 'Barlow Condensed';
  }
}

export function getTemplateFontStacks(tpl, activeCustomFamily) {
  const chosen =
    tpl && tpl.customFontDataUrl && activeCustomFamily === CUSTOM_FONT_FAMILY_ALIAS
      ? `"${CUSTOM_FONT_FAMILY_ALIAS}"`
      : `"${(tpl && tpl.fontFamily) || 'Barlow Condensed'}"`;
  return {
    displayFont: `${chosen}, "Barlow Condensed", "Plus Jakarta Sans", sans-serif`,
    bodyFont: `${chosen === `"${CUSTOM_FONT_FAMILY_ALIAS}"` ? `"${CUSTOM_FONT_FAMILY_ALIAS}", ` : ''}"Plus Jakarta Sans", system-ui, sans-serif`
  };
}

function drawCoverImage(ctx, img, x, y, w, h) {
  if (!img || !img.width || !img.height) return;
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawContainedImage(ctx, img, x, y, w, h) {
  if (!img || !img.width || !img.height) return;
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function fitEllipsis(ctx, text, maxW) {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxW) return str;
  let trimmed = str;
  while (trimmed.length > 1 && ctx.measureText(trimmed + '…').width > maxW) {
    trimmed = trimmed.slice(0, -1);
  }
  return trimmed + '…';
}

export async function loadTemplateAssets(tpl, clubLogoDataUrl, loadImageElement) {
  const activeFont = await ensureTemplateCustomFontLoaded(tpl);
  const [uploadedBgImg, customBgImg, logoImg, sponsorImgs] = await Promise.all([
    tpl && tpl.uploadedBgDataUrl ? loadImageElement(tpl.uploadedBgDataUrl) : Promise.resolve(null),
    tpl && tpl.bgImageDataUrl ? loadImageElement(tpl.bgImageDataUrl) : Promise.resolve(null),
    clubLogoDataUrl ? loadImageElement(clubLogoDataUrl) : Promise.resolve(null),
    tpl && Array.isArray(tpl.sponsors) && tpl.sponsors.length > 0
      ? Promise.all(tpl.sponsors.map((s) => loadImageElement(s.dataUrl)))
      : Promise.resolve([])
  ]);
  return {
    activeFont,
    uploadedBgImg,
    customBgImg,
    logoImg,
    sponsorImgs: sponsorImgs.filter(Boolean)
  };
}

export async function renderPlaySheetWithTemplate(outCanvas, playData, clubCtx, tplRaw, deps) {
  const tpl = normalizeClubTemplate(tplRaw);
  const { W, H, normalizePlayContext, drawPitchScene, roundRect, loadImageElement } = deps;
  const pctx = normalizePlayContext(playData);
  const steps = pctx.steps && pctx.steps.length ? pctx.steps : [];
  const assets = await loadTemplateAssets(tpl, clubCtx && clubCtx.clubLogo, loadImageElement);
  const fonts = getTemplateFontStacks(tpl, assets.activeFont);

  const outW = 1600;
  const cols = steps.length <= 1 ? 1 : 2;
  const rows = Math.max(1, Math.ceil(steps.length / cols));
  const clubName = String((clubCtx && clubCtx.clubName) || '').trim();
  const titleText = tpl.mode === 'custom' && tpl.headerTitle ? tpl.headerTitle : pctx.name || 'Jugada';
  const subtitleText =
    tpl.mode === 'custom' && tpl.headerTitle
      ? pctx.name || ''
      : clubName;

  if (tpl.mode === 'upload' && assets.uploadedBgImg) {
    const outH = Math.round(outW * (assets.uploadedBgImg.height / assets.uploadedBgImg.width));
    const safeH = Math.max(900, Math.min(2600, outH));
    outCanvas.width = outW;
    outCanvas.height = safeH;
    const octx = outCanvas.getContext('2d');
    octx.clearRect(0, 0, outW, safeH);
    drawCoverImage(octx, assets.uploadedBgImg, 0, 0, outW, safeH);

    const padSide = Math.round(outW * (tpl.uploadPadSidePct / 100));
    const padTop = Math.round(safeH * (tpl.uploadPadTopPct / 100));
    const padBottom = Math.round(safeH * (tpl.uploadPadBottomPct / 100));
    let curY = padTop;

    if (tpl.uploadShowHeader) {
      const headerBandH = 54;
      octx.save();
      octx.fillStyle = 'rgba(11, 13, 17, 0.72)';
      roundRect(octx, padSide, curY, outW - padSide * 2, headerBandH, 10);
      octx.fill();
      octx.fillStyle = '#F8FAFC';
      octx.font = `700 30px ${fonts.displayFont}`;
      octx.textAlign = 'left';
      octx.textBaseline = 'middle';
      octx.fillText(
        fitEllipsis(octx, pctx.name || 'Jugada', outW - padSide * 2 - 36),
        padSide + 18,
        curY + headerBandH / 2
      );
      octx.restore();
      curY += headerBandH + 18;
    }

    const availW = outW - padSide * 2;
    const availH = Math.max(220, safeH - padBottom - curY);
    const gap = 20;
    const captionH = tpl.showStepNotes ? 34 : 0;
    const maxCellW = Math.floor((availW - gap * (cols - 1)) / cols);
    const maxCellH = Math.floor((availH - gap * (rows - 1)) / rows) - captionH;
    const pitchScale = Math.min(maxCellW / W, Math.max(80, maxCellH) / H);
    const panelW = Math.round(W * pitchScale);
    const panelH = Math.round(H * pitchScale);
    const totalGridW = cols * panelW + (cols - 1) * gap;
    const totalGridH = rows * (panelH + captionH) + (rows - 1) * gap;
    const startX = padSide + Math.round((availW - totalGridW) / 2);
    const startY = curY + Math.round((availH - totalGridH) / 2);

    steps.forEach((step, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = startX + col * (panelW + gap);
      const py = startY + row * (panelH + captionH + gap);
      octx.save();
      roundRect(octx, px, py, panelW, panelH, 10);
      octx.clip();
      drawPitchScene(octx, {
        exportMode: true,
        playContext: pctx,
        offsetX: px,
        offsetY: py,
        scale: pitchScale,
        overridePlayers: step.bluePlayers,
        overrideReds: step.redPlayers || pctx.redPlayers,
        overrideBall: step.ball,
        overrideStrokes: step.strokes || [],
        overrideStepIndex: idx,
        overrideFrac: 1
      });
      octx.restore();

      if (tpl.showStepNotes && step.text) {
        octx.save();
        octx.fillStyle = 'rgba(11, 13, 17, 0.72)';
        roundRect(octx, px, py + panelH + 4, panelW, 28, 6);
        octx.fill();
        octx.fillStyle = '#F8FAFC';
        octx.font = `600 15px ${fonts.bodyFont}`;
        octx.textAlign = 'left';
        octx.textBaseline = 'middle';
        octx.fillText(
          fitEllipsis(octx, `${idx + 1}. ${step.text}`, panelW - 18),
          px + 10,
          py + panelH + 18
        );
        octx.restore();
      }
    });
    return;
  }

  // Custom template mode
  const pad = 40;
  const headerH = 104;
  const footerH = tpl.showFooter ? (assets.sponsorImgs.length > 0 ? 78 : 54) : 20;
  const gap = 24;
  const captionH = tpl.showStepNotes ? 34 : 0;
  const panelW = cols === 1 ? outW - pad * 2 : Math.floor((outW - pad * 2 - gap) / 2);
  const pitchScale = panelW / W;
  const panelH = Math.round(H * pitchScale);
  const outH = headerH + pad + rows * (panelH + captionH) + (rows - 1) * gap + pad + footerH;

  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d');

  octx.fillStyle = tpl.bgColor;
  octx.fillRect(0, 0, outW, outH);

  if (assets.customBgImg && tpl.bgImageOpacity > 0) {
    octx.save();
    octx.globalAlpha = tpl.bgImageOpacity;
    drawCoverImage(octx, assets.customBgImg, 0, 0, outW, outH);
    octx.restore();
  }

  // Header bar
  octx.fillStyle = tpl.primaryColor;
  octx.fillRect(0, 0, outW, headerH);
  octx.fillStyle = tpl.accentColor;
  octx.fillRect(0, headerH - 5, outW, 5);

  let textX = pad;
  if (tpl.showLogo && assets.logoImg) {
    const box = 68;
    const boxY = Math.round((headerH - 5 - box) / 2);
    octx.save();
    roundRect(octx, pad, boxY, box, box, 12);
    octx.fillStyle = '#FFFFFF';
    octx.fill();
    octx.restore();
    drawContainedImage(octx, assets.logoImg, pad + 6, boxY + 6, box - 12, box - 12);
    textX = pad + box + 18;
  }

  octx.fillStyle = tpl.textColor;
  octx.font = `700 40px ${fonts.displayFont}`;
  octx.textAlign = 'left';
  octx.textBaseline = 'middle';
  octx.fillText(
    fitEllipsis(octx, titleText, outW - textX - pad),
    textX,
    subtitleText ? 39 : headerH / 2 - 2
  );

  if (subtitleText) {
    octx.fillStyle = tpl.mutedTextColor;
    octx.font = `600 18px ${fonts.bodyFont}`;
    octx.fillText(fitEllipsis(octx, subtitleText, outW - textX - pad), textX, 74);
  }

  // Steps grid
  steps.forEach((step, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const px = pad + col * (panelW + gap);
    const py = headerH + pad + row * (panelH + captionH + gap);
    const radius = tpl.frameStyle === 'rounded' ? 12 : 0;

    octx.save();
    if (radius > 0) {
      roundRect(octx, px, py, panelW, panelH, radius);
      octx.clip();
    } else {
      octx.beginPath();
      octx.rect(px, py, panelW, panelH);
      octx.clip();
    }
    drawPitchScene(octx, {
      exportMode: true,
      playContext: pctx,
      offsetX: px,
      offsetY: py,
      scale: pitchScale,
      overridePlayers: step.bluePlayers,
      overrideReds: step.redPlayers || pctx.redPlayers,
      overrideBall: step.ball,
      overrideStrokes: step.strokes || [],
      overrideStepIndex: idx,
      overrideFrac: 1
    });
    octx.restore();

    if (tpl.frameStyle !== 'none') {
      octx.save();
      if (radius > 0) {
        roundRect(octx, px, py, panelW, panelH, radius);
      } else {
        octx.beginPath();
        octx.rect(px, py, panelW, panelH);
      }
      octx.strokeStyle = tpl.accentColor;
      octx.globalAlpha = 0.55;
      octx.lineWidth = 2;
      octx.stroke();
      octx.restore();
    }

    if (tpl.showStepNotes) {
      octx.fillStyle = tpl.textColor;
      octx.font = `600 16px ${fonts.bodyFont}`;
      octx.textAlign = 'left';
      octx.textBaseline = 'middle';
      const label = step.text ? `${idx + 1}. ${step.text}` : `Paso ${idx + 1}`;
      octx.fillText(fitEllipsis(octx, label, panelW - 8), px + 2, py + panelH + 20);
    }
  });

  // Footer
  if (tpl.showFooter) {
    const footY = outH - footerH;
    octx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
    octx.lineWidth = 1.5;
    octx.beginPath();
    octx.moveTo(pad, footY);
    octx.lineTo(outW - pad, footY);
    octx.stroke();

    const footerLabel = tpl.footerText || clubName || 'Táctika';
    octx.fillStyle = tpl.mutedTextColor;
    octx.font = `600 17px ${fonts.bodyFont}`;
    octx.textAlign = 'left';
    octx.textBaseline = 'middle';
    octx.fillText(fitEllipsis(octx, footerLabel, outW * 0.5), pad, footY + footerH / 2);

    if (assets.sponsorImgs.length > 0) {
      const boxH = Math.min(48, footerH - 18);
      const boxW = 92;
      let sx = outW - pad - assets.sponsorImgs.length * (boxW + 12) + 12;
      assets.sponsorImgs.forEach((sImg) => {
        drawContainedImage(octx, sImg, sx, footY + Math.round((footerH - boxH) / 2), boxW, boxH);
        sx += boxW + 12;
      });
    }
  }
}

export function applyTemplateBackdropToPdfPage(ctx, pageW, pageH, tpl, assets) {
  if (!tpl || !tpl.enabled) return false;
  if (tpl.mode === 'upload' && assets.uploadedBgImg) {
    drawCoverImage(ctx, assets.uploadedBgImg, 0, 0, pageW, pageH);
    return true;
  }
  ctx.fillStyle = tpl.bgColor || '#FFFFFF';
  ctx.fillRect(0, 0, pageW, pageH);
  if (assets.customBgImg && tpl.bgImageOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = tpl.bgImageOpacity;
    drawCoverImage(ctx, assets.customBgImg, 0, 0, pageW, pageH);
    ctx.restore();
  }
  return true;
}

export function drawTemplateSponsorsOnPdfFooter(ctx, pageW, pageH, footerH, margin, assets) {
  if (!assets || !assets.sponsorImgs || assets.sponsorImgs.length === 0) return;
  const boxH = Math.min(34, footerH - 16);
  const boxW = 68;
  const totalW = assets.sponsorImgs.length * (boxW + 8) - 8;
  let sx = Math.round((pageW - totalW) / 2);
  assets.sponsorImgs.forEach((img) => {
    drawContainedImage(ctx, img, sx, pageH - footerH + Math.round((footerH - boxH) / 2), boxW, boxH);
    sx += boxW + 8;
  });
}
