import {
  renderPlaySheetWithTemplate,
  loadTemplateAssets,
  getTemplateFontStacks,
  applyTemplateBackdropToPdfPage,
  drawTemplateSponsorsOnPdfFooter
} from './club-template.js';
import { getLang } from './i18n.js';

export function createExporters(deps) {
  const {
    W,
    H,
    getState,
    stopPlayback,
    normalizePlayContext,
    drawPitchScene,
    roundRect,
    computeInterpolatedState,
    showToast,
    getSportMeta,
    getSportModes,
    getActivePlaybookPlays,
    getPlaySport,
    getPlayMode,
    getPlayPhase,
    serializeCurrentPlay,
    loadImageElement,
    getTokenDisplayLabel,
    getClubTemplate
  } = deps;

  // Fast Self-Contained Pure-JS GIF89a Encoder
  let cachedPalette = null;
  let cachedLut = null;

  function buildGifPaletteAndLut() {
    if (cachedPalette && cachedLut) {
      return { palette: cachedPalette, lut: cachedLut };
    }
    const exactHex = [
      '#0F172A', '#131D2F', '#1E293B', '#334155', '#475569', '#64748B', '#94A3B8', '#CBD5E1', '#F8FAFC', '#FFFFFF',
      '#164927', '#1B522B', '#216334', '#246B38', '#29763F', '#2E8046',
      '#1D4ED8', '#2563EB', '#EFF6FF', '#DC2626', '#FEE2E2',
      '#FEF3C7', '#92400E', '#B45309', '#FACC15', '#FBBF24', '#F59E0B',
      '#38BDF8', '#7DD3FC', '#10B981', '#8B5CF6', '#06B6D4', '#0E7490', '#0D9488', '#14B8A6', '#F43F5E',
      '#D1FAE5', '#DBEAFE', '#EDE9FE', '#CFFAFE', '#FFE4E6', '#000000', '#0C1320'
    ];

    const colors = [];
    const seen = new Set();

    exactHex.forEach(function (hex) {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      const key = r + ',' + g + ',' + b;
      if (!seen.has(key)) {
        seen.add(key);
        colors.push([r, g, b]);
      }
    });

    // Fill up to 256 with 6x6x6 RGB cube
    const levels = [0, 51, 102, 153, 204, 255];
    for (let ri = 0; ri < 6; ri++) {
      for (let gi = 0; gi < 6; gi++) {
        for (let bi = 0; bi < 6; bi++) {
          if (colors.length >= 256) break;
          const r = levels[ri];
          const g = levels[gi];
          const b = levels[bi];
          const key = r + ',' + g + ',' + b;
          if (!seen.has(key)) {
            seen.add(key);
            colors.push([r, g, b]);
          }
        }
      }
    }
    while (colors.length < 256) {
      colors.push([0, 0, 0]);
    }

    const lut = new Uint8Array(32768);
    for (let r5 = 0; r5 < 32; r5++) {
      const r = (r5 << 3) | (r5 >> 2);
      for (let g5 = 0; g5 < 32; g5++) {
        const g = (g5 << 3) | (g5 >> 2);
        for (let b5 = 0; b5 < 32; b5++) {
          const b = (b5 << 3) | (b5 >> 2);
          let bestIdx = 0;
          let bestDist = 1e9;
          for (let k = 0; k < 256; k++) {
            const dr = r - colors[k][0];
            const dg = g - colors[k][1];
            const db = b - colors[k][2];
            const dist = dr * dr + dg * dg + db * db;
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = k;
              if (dist === 0) break;
            }
          }
          lut[(r5 << 10) | (g5 << 5) | b5] = bestIdx;
        }
      }
    }

    cachedPalette = colors;
    cachedLut = lut;
    return { palette: colors, lut: lut };
  }

  function encodeGifFrames(frames, width, height) {
    const info = buildGifPaletteAndLut();
    const palette = info.palette;
    const out = [];

    function pushStr(str) {
      for (let i = 0; i < str.length; i++) {
        out.push(str.charCodeAt(i));
      }
    }
    function pushU16(v) {
      out.push(v & 0xff, (v >> 8) & 0xff);
    }

    // Header + LSD + 256-color Global Palette
    pushStr('GIF89a');
    pushU16(width);
    pushU16(height);
    out.push(0xf7, 0x00, 0x00);
    for (let i = 0; i < 256; i++) {
      out.push(palette[i][0], palette[i][1], palette[i][2]);
    }

    // Netscape loop block
    out.push(0x21, 0xff, 0x0b);
    pushStr('NETSCAPE2.0');
    out.push(0x03, 0x01, 0x00, 0x00, 0x00);

    const HSIZE = 5003;
    const htab = new Int32Array(HSIZE);
    const codetab = new Uint16Array(HSIZE);

    frames.forEach(function (frame) {
      // GCE
      out.push(0x21, 0xf9, 0x04, 0x00);
      pushU16(frame.delayCs);
      out.push(0x00, 0x00);

      // Image Descriptor
      out.push(0x2c);
      pushU16(0);
      pushU16(0);
      pushU16(width);
      pushU16(height);
      out.push(0x00);

      // LZW minimum code size = 8
      out.push(8);

      const pixels = frame.pixels;
      const subBuf = [];
      let bitAcc = 0;
      let bitCount = 0;

      function flushSubBlock() {
        if (subBuf.length > 0) {
          out.push(subBuf.length);
          for (let j = 0; j < subBuf.length; j++) out.push(subBuf[j]);
          subBuf.length = 0;
        }
      }

      function emitBits(code, bits) {
        bitAcc |= code << bitCount;
        bitCount += bits;
        while (bitCount >= 8) {
          subBuf.push(bitAcc & 0xff);
          if (subBuf.length === 255) flushSubBlock();
          bitAcc >>= 8;
          bitCount -= 8;
        }
      }

      const CLEAR_CODE = 256;
      const EOI_CODE = 257;
      let freeEnt = 258;
      let codeSize = 9;
      let maxCode = 511;
      htab.fill(-1);

      emitBits(CLEAR_CODE, codeSize);
      let ent = pixels[0];

      for (let i = 1; i < pixels.length; i++) {
        const c = pixels[i];
        const fcode = (ent << 8) | c;
        let h = ((c << 4) ^ ent) % HSIZE;
        let found = false;

        if (htab[h] === fcode) {
          ent = codetab[h];
          found = true;
        } else if (htab[h] >= 0) {
          const disp = h === 0 ? 1 : HSIZE - h;
          while (true) {
            h -= disp;
            if (h < 0) h += HSIZE;
            if (htab[h] === fcode) {
              ent = codetab[h];
              found = true;
              break;
            }
            if (htab[h] < 0) break;
          }
        }

        if (!found) {
          emitBits(ent, codeSize);
          ent = c;
          if (freeEnt > maxCode && codeSize < 12) {
            codeSize++;
            maxCode = (1 << codeSize) - 1;
          }
          if (freeEnt < 4096) {
            codetab[h] = freeEnt++;
            htab[h] = fcode;
          } else {
            emitBits(CLEAR_CODE, codeSize);
            htab.fill(-1);
            freeEnt = 258;
            codeSize = 9;
            maxCode = 511;
          }
        }
      }

      emitBits(ent, codeSize);
      if (freeEnt > maxCode && codeSize < 12) {
        codeSize++;
      }
      emitBits(EOI_CODE, codeSize);
      if (bitCount > 0) {
        subBuf.push(bitAcc & 0xff);
      }
      flushSubBlock();
      out.push(0x00); // block terminator
    });

    out.push(0x3b); // GIF trailer
    return new Uint8Array(out);
  }

  function slugifyName(name) {
    return (
      String(name || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'jugada-rugby'
    );
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 3000);
  }

  function fitTextEllipsis(c, text, maxWidth) {
    const str = String(text || '');
    if (c.measureText(str).width <= maxWidth) return str;
    let trimmed = str;
    while (trimmed.length > 0 && c.measureText(trimmed + '…').width > maxWidth) {
      trimmed = trimmed.slice(0, -1);
    }
    return trimmed + '…';
  }

  function exportPlaySequenceAsPng(playData) {
    stopPlayback(true);
    const pctx = normalizePlayContext(playData);
    const activeTpl = typeof getClubTemplate === 'function' ? getClubTemplate() : null;
    if (activeTpl && activeTpl.enabled) {
      const state = getState();
      const outTpl = document.createElement('canvas');
      showToast('Aplicando plantilla del club...');
      renderPlaySheetWithTemplate(
        outTpl,
        playData,
        { clubName: state.clubName || '', clubLogo: state.clubLogo || '' },
        activeTpl,
        { W, H, normalizePlayContext, drawPitchScene, roundRect, loadImageElement }
      )
        .then(function () {
          const filename = slugifyName(pctx.name) + '-secuencia.png';
          outTpl.toBlob(function (blob) {
            if (!blob) {
              showToast('No se pudo generar el archivo PNG');
              return;
            }
            downloadBlob(blob, filename);
            showToast('PNG descargado con plantilla del club');
          }, 'image/png');
        })
        .catch(function () {
          showToast('No se pudo aplicar la plantilla al PNG');
        });
      return;
    }
    const steps = pctx.steps;
    const outW = 1600;
    const pad = 32;
    const headerH = 74;
    const cols = steps.length === 1 ? 1 : 2;
    const gap = 24;
    const panelW = cols === 1 ? outW - pad * 2 : Math.floor((outW - pad * 2 - gap) / 2);
    const pitchScale = panelW / W;
    const pitchH = Math.round(H * pitchScale);
    const panelH = pitchH;
    const rows = Math.ceil(steps.length / cols);
    const topPad = 24;
    const outH = headerH + topPad + rows * panelH + (rows - 1) * gap + topPad;

    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const octx = out.getContext('2d');

    // Background
    octx.fillStyle = '#0C1320';
    octx.fillRect(0, 0, outW, outH);

    // Top Header Bar (only Play Name)
    octx.fillStyle = '#131D2F';
    octx.fillRect(0, 0, outW, headerH);
    octx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    octx.lineWidth = 1;
    octx.beginPath();
    octx.moveTo(0, headerH);
    octx.lineTo(outW, headerH);
    octx.stroke();

    octx.fillStyle = '#F8FAFC';
    octx.font = '700 32px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
    octx.textAlign = 'left';
    octx.textBaseline = 'middle';
    octx.fillText(fitTextEllipsis(octx, pctx.name, outW - pad * 2), pad, headerH / 2);

    // Sequence Grid (only Pitches)
    steps.forEach(function (step, idx) {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const px = pad + col * (panelW + gap);
      const py = headerH + topPad + row * (panelH + gap);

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

      octx.save();
      roundRect(octx, px, py, panelW, panelH, 10);
      octx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
      octx.lineWidth = 1.5;
      octx.stroke();
      octx.restore();
    });

    const filename = slugifyName(pctx.name) + '-secuencia.png';
    out.toBlob(function (blob) {
      if (!blob) {
        showToast('No se pudo generar el archivo PNG');
        return;
      }
      downloadBlob(blob, filename);
      showToast('PNG descargado');
    }, 'image/png');
  }

  function exportPlaySequenceAsGif(playData, triggerBtn) {
    const pctx = normalizePlayContext(playData);
    if (pctx.steps.length < 2) {
      showToast('Necesitás al menos 2 pasos en la secuencia para exportar GIF');
      return;
    }
    stopPlayback(true);
    const originalLabel = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = 'Generando...';
    }
    showToast('Generando GIF animado...');

    setTimeout(function () {
      try {
        const scale = 0.76;
        const headerH = 44;
        const gifW = Math.round(W * scale);
        const gifH = headerH + Math.round(H * scale);
        const off = document.createElement('canvas');
        off.width = gifW;
        off.height = gifH;
        const octx = off.getContext('2d', { willReadFrequently: true });
        const lut = buildGifPaletteAndLut().lut;
        const titleText = pctx.name;

        function captureFrame(players, reds, ball, stepIdx, frac, delayCs) {
          octx.fillStyle = '#0F172A';
          octx.fillRect(0, 0, gifW, headerH);

          octx.fillStyle = '#F8FAFC';
          octx.font = '700 20px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
          octx.textAlign = 'left';
          octx.textBaseline = 'middle';
          octx.fillText(fitTextEllipsis(octx, titleText, gifW - 32), 16, headerH / 2);

          drawPitchScene(octx, {
            exportMode: true,
            playContext: pctx,
            offsetX: 0,
            offsetY: headerH,
            scale: scale,
            overridePlayers: players,
            overrideReds: reds,
            overrideBall: ball,
            overrideStrokes: (pctx.steps[stepIdx] && pctx.steps[stepIdx].strokes) || [],
            overrideStepIndex: stepIdx,
            overrideFrac: frac
          });

          const imgData = octx.getImageData(0, 0, gifW, gifH).data;
          const pixels = new Uint8Array(gifW * gifH);
          for (let p = 0, q = 0; p < pixels.length; p++, q += 4) {
            const idx = ((imgData[q] >> 3) << 10) | ((imgData[q + 1] >> 3) << 5) | (imgData[q + 2] >> 3);
            pixels[p] = lut[idx];
          }
          return { pixels: pixels, delayCs: delayCs };
        }

        const frames = [];
        frames.push(captureFrame(pctx.steps[0].bluePlayers, pctx.steps[0].redPlayers || pctx.redPlayers, pctx.steps[0].ball, 0, 1, 65));

        const subSteps = 10;
        for (let s = 1; s < pctx.steps.length; s++) {
          const fromStep = pctx.steps[s - 1];
          const toStep = pctx.steps[s];
          for (let f = 1; f <= subSteps; f++) {
            const frac = f / subSteps;
            const interp = computeInterpolatedState(fromStep, toStep, frac, pctx.redPlayers);
            const isLastOfStep = f === subSteps;
            const delay = isLastOfStep ? (s === pctx.steps.length - 1 ? 110 : 50) : 8;
            frames.push(captureFrame(interp.players, interp.redPlayers, interp.ball, s, frac, delay));
          }
        }

        const bytes = encodeGifFrames(frames, gifW, gifH);
        const blob = new Blob([bytes], { type: 'image/gif' });
        downloadBlob(blob, slugifyName(titleText) + '-secuencia.gif');
        showToast('GIF animado descargado (' + Math.round(bytes.length / 1024) + ' KB)');
      } catch (err) {
        showToast('No se pudo generar el GIF');
      } finally {
        if (triggerBtn) {
          triggerBtn.disabled = false;
          triggerBtn.textContent = originalLabel;
        }
      }
    }, 40);
  }

  // Full Playbook PDF Exporter (Self-Contained Binary PDF 1.4)
  function wrapTextLines(c, text, maxWidth) {
    const raw = String(text || '').replace(/\r/g, '');
    if (!raw.trim()) return [];
    const paragraphs = raw.split('\n');
    const lines = [];
    paragraphs.forEach(function (para) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push('');
        return;
      }
      let current = '';
      words.forEach(function (word) {
        const test = current ? current + ' ' + word : word;
        if (c.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          if (current) lines.push(current);
          if (c.measureText(word).width <= maxWidth) {
            current = word;
          } else {
            let slice = '';
            for (let i = 0; i < word.length; i++) {
              const nextSlice = slice + word[i];
              if (c.measureText(nextSlice).width > maxWidth && slice) {
                lines.push(slice);
                slice = word[i];
              } else {
                slice = nextSlice;
              }
            }
            current = slice;
          }
        }
      });
      if (current) lines.push(current);
    });
    return lines;
  }

  function dataUrlToUint8Array(dataUrl) {
    const idx = dataUrl.indexOf(',');
    const b64 = dataUrl.slice(idx + 1);
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  function buildPdfFromJpegPages(jpegPages, imgWidth, imgHeight) {
    const encoder = new TextEncoder();
    const chunks = [];
    let byteOffset = 0;

    function pushBytes(arr) {
      chunks.push(arr);
      byteOffset += arr.length;
    }
    function pushText(str) {
      pushBytes(encoder.encode(str));
    }

    // PDF 1.4 Header + binary marker
    pushText('%PDF-1.4\n');
    pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const totalPages = jpegPages.length;
    const totalObjects = 2 + totalPages * 3;
    const offsets = new Array(totalObjects + 1).fill(0);
    const pageIds = [];

    for (let i = 0; i < totalPages; i++) {
      pageIds.push(3 + i * 3 + 2);
    }

    // Object 1: Catalog
    offsets[1] = byteOffset;
    pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // Object 2: Pages
    offsets[2] = byteOffset;
    pushText(
      '2 0 obj\n<< /Type /Pages /Kids [' +
        pageIds
          .map(function (id) {
            return id + ' 0 R';
          })
          .join(' ') +
        '] /Count ' +
        totalPages +
        ' >>\nendobj\n'
    );

    const ptW = 595.28;
    const ptH = 841.89;

    for (let i = 0; i < totalPages; i++) {
      const imgId = 3 + i * 3;
      const contentId = imgId + 1;
      const pageId = imgId + 2;
      const jpeg = jpegPages[i];

      // Image XObject
      offsets[imgId] = byteOffset;
      pushText(
        imgId +
          ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' +
          imgWidth +
          ' /Height ' +
          imgHeight +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
          jpeg.length +
          ' >>\nstream\n'
      );
      pushBytes(jpeg);
      pushText('\nendstream\nendobj\n');

      // Content Stream
      const streamText = 'q\n' + ptW.toFixed(2) + ' 0 0 ' + ptH.toFixed(2) + ' 0 0 cm\n/Im1 Do\nQ\n';
      const streamBytes = encoder.encode(streamText);
      offsets[contentId] = byteOffset;
      pushText(contentId + ' 0 obj\n<< /Length ' + streamBytes.length + ' >>\nstream\n');
      pushBytes(streamBytes);
      pushText('\nendstream\nendobj\n');

      // Page Object
      offsets[pageId] = byteOffset;
      pushText(
        pageId +
          ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
          ptW.toFixed(2) +
          ' ' +
          ptH.toFixed(2) +
          '] /Resources << /XObject << /Im1 ' +
          imgId +
          ' 0 R >> >> /Contents ' +
          contentId +
          ' 0 R >>\nendobj\n'
      );
    }

    const xrefOffset = byteOffset;
    pushText('xref\n0 ' + (totalObjects + 1) + '\n0000000000 65535 f \n');
    for (let id = 1; id <= totalObjects; id++) {
      const offStr = String(offsets[id]).padStart(10, '0');
      pushText(offStr + ' 00000 n \n');
    }

    pushText(
      'trailer\n<< /Size ' +
        (totalObjects + 1) +
        ' /Root 1 0 R >>\nstartxref\n' +
        xrefOffset +
        '\n%%EOF\n'
    );

    return new Blob(chunks, { type: 'application/pdf' });
  }

  function resolvePlaybookExportSections() {
    const state = getState();
    const sportId = state.sport || 'rugby';
    const sportMeta = getSportMeta(sportId);
    const modes = getSportModes(sportId);
    const m0 = modes[0] || { id: 'full', label: 'Cancha completa' };
    const m1 = modes[1] || { id: 'half', label: 'Media cancha' };
    const savedPlays = getActivePlaybookPlays().filter(function (p) {
      return getPlaySport(p) === sportId;
    });
    const phaseFilter = state.exportPhaseFilter || 'all';
    const matchesPhase = function (p) {
      return phaseFilter === 'all' || getPlayPhase(p) === phaseFilter;
    };
    const m0Saved = savedPlays.filter(function (p) {
      return getPlayMode(p) === m0.id && matchesPhase(p);
    });
    const m1Saved = savedPlays.filter(function (p) {
      return getPlayMode(p) === m1.id && matchesPhase(p);
    });

    const phaseEmptyTag =
      phaseFilter === 'attack' ? ' de Ataque' : phaseFilter === 'defense' ? ' de Defensa' : '';
    const scope = state.pdfScope || state.playbookTab || m0.id;
    const sections = [];
    const m0Accent = sportId === 'rugby' ? '#10B981' : sportMeta.accent || '#10B981';
    const m1Accent = '#0284C7';

    if (scope === m0.id) {
      const curMatch = state.mode === m0.id && (phaseFilter === 'all' || state.phase === phaseFilter);
      const list = m0Saved.length > 0 ? m0Saved : curMatch ? [serializeCurrentPlay(false)] : [];
      if (list.length === 0) {
        showToast('No hay jugadas de ' + m0.label + phaseEmptyTag + ' para exportar');
        return null;
      }
      sections.push({
        key: m0.id,
        title: 'SECCIÓN · ' + m0.label.toUpperCase(),
        subtitle: sportMeta.name + ' · ' + m0.label + ' y variantes tácticas',
        badge: m0.label.toUpperCase().slice(0, 18),
        accent: m0Accent,
        plays: list
      });
    } else if (scope === m1.id) {
      const curMatch = state.mode === m1.id && (phaseFilter === 'all' || state.phase === phaseFilter);
      const list = m1Saved.length > 0 ? m1Saved : curMatch ? [serializeCurrentPlay(false)] : [];
      if (list.length === 0) {
        showToast('No hay jugadas de ' + m1.label + phaseEmptyTag + ' para exportar');
        return null;
      }
      sections.push({
        key: m1.id,
        title: 'SECCIÓN · ' + m1.label.toUpperCase(),
        subtitle: sportMeta.name + ' · ' + m1.label + ' y cobertura',
        badge: m1.label.toUpperCase().slice(0, 18),
        accent: m1Accent,
        plays: list
      });
    } else {
      if (m0Saved.length > 0) {
        sections.push({
          key: m0.id,
          title: 'SECCIÓN 01 · ' + m0.label.toUpperCase(),
          subtitle: sportMeta.name + ' · ' + m0.label + ' y variantes tácticas',
          badge: m0.label.toUpperCase().slice(0, 18),
          accent: m0Accent,
          plays: m0Saved
        });
      }
      if (m1Saved.length > 0) {
        sections.push({
          key: m1.id,
          title: (m0Saved.length > 0 ? 'SECCIÓN 02' : 'SECCIÓN 01') + ' · ' + m1.label.toUpperCase(),
          subtitle: sportMeta.name + ' · ' + m1.label + ' y cobertura',
          badge: m1.label.toUpperCase().slice(0, 18),
          accent: m1Accent,
          plays: m1Saved
        });
      }
      if (sections.length === 0) {
        const cur = serializeCurrentPlay(false);
        if (phaseFilter !== 'all' && getPlayPhase(cur) !== phaseFilter) {
          showToast('No hay jugadas' + phaseEmptyTag + ' guardadas para exportar');
          return null;
        }
        const curMode = getPlayMode(cur);
        const curLabel = curMode === m1.id ? m1.label : m0.label;
        sections.push({
          key: curMode,
          title: 'SECCIÓN · ' + curLabel.toUpperCase(),
          subtitle: 'Jugada actual de pizarra · ' + sportMeta.name,
          badge: curLabel.toUpperCase().slice(0, 18),
          accent: curMode === m1.id ? m1Accent : m0Accent,
          plays: [cur]
        });
      }
    }

    return { sportId: sportId, scope: scope, phaseFilter: phaseFilter, sections: sections };
  }

  function exportPlaybookAsGif(triggerBtn) {
    const state = getState();
    const resolved = resolvePlaybookExportSections();
    if (!resolved) return;

    const allPlays = [];
    resolved.sections.forEach(function (sec) {
      sec.plays.forEach(function (play) {
        allPlays.push(play);
      });
    });
    if (allPlays.length === 0) {
      showToast('No hay jugadas para generar el GIF');
      return;
    }

    stopPlayback(true);
    const labelEl = triggerBtn ? triggerBtn.querySelector('span') || triggerBtn : null;
    const originalLabel = labelEl ? labelEl.textContent : '';
    if (triggerBtn) {
      triggerBtn.disabled = true;
    }
    if (labelEl) {
      labelEl.textContent = 'Generando...';
    }
    showToast('Generando GIF con ' + allPlays.length + (allPlays.length === 1 ? ' jugada...' : ' jugadas...'));

    setTimeout(function () {
      try {
        const scale = allPlays.length > 6 ? 0.68 : 0.74;
        const subSteps = allPlays.length > 6 ? 6 : 8;
        const headerH = 44;
        const gifW = Math.round(W * scale);
        const gifH = headerH + Math.round(H * scale);
        const off = document.createElement('canvas');
        off.width = gifW;
        off.height = gifH;
        const octx = off.getContext('2d', { willReadFrequently: true });
        const lut = buildGifPaletteAndLut().lut;

        function capturePlayFrame(pctx, players, reds, ball, stepIdx, frac, delayCs) {
          octx.fillStyle = '#0F172A';
          octx.fillRect(0, 0, gifW, headerH);

          octx.fillStyle = '#F8FAFC';
          octx.font = '700 20px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
          octx.textAlign = 'left';
          octx.textBaseline = 'middle';
          octx.fillText(fitTextEllipsis(octx, pctx.name, gifW - 32), 16, headerH / 2);

          drawPitchScene(octx, {
            exportMode: true,
            playContext: pctx,
            offsetX: 0,
            offsetY: headerH,
            scale: scale,
            overridePlayers: players,
            overrideReds: reds,
            overrideBall: ball,
            overrideStepIndex: stepIdx,
            overrideFrac: frac
          });

          const imgData = octx.getImageData(0, 0, gifW, gifH).data;
          const pixels = new Uint8Array(gifW * gifH);
          for (let p = 0, q = 0; p < pixels.length; p++, q += 4) {
            const idx = ((imgData[q] >> 3) << 10) | ((imgData[q + 1] >> 3) << 5) | (imgData[q + 2] >> 3);
            pixels[p] = lut[idx];
          }
          return { pixels: pixels, delayCs: delayCs };
        }

        const frames = [];
        allPlays.forEach(function (rawPlay) {
          const pctx = normalizePlayContext(rawPlay);
          if (pctx.steps.length <= 1) {
            const onlyStep = pctx.steps[0];
            frames.push(capturePlayFrame(pctx, onlyStep.bluePlayers, onlyStep.redPlayers || pctx.redPlayers, onlyStep.ball, 0, 1, 140));
            return;
          }

          frames.push(capturePlayFrame(pctx, pctx.steps[0].bluePlayers, pctx.steps[0].redPlayers || pctx.redPlayers, pctx.steps[0].ball, 0, 1, 60));
          for (let s = 1; s < pctx.steps.length; s++) {
            const fromStep = pctx.steps[s - 1];
            const toStep = pctx.steps[s];
            for (let f = 1; f <= subSteps; f++) {
              const frac = f / subSteps;
              const interp = computeInterpolatedState(fromStep, toStep, frac, pctx.redPlayers);
              const isLastOfStep = f === subSteps;
              const isLastStep = s === pctx.steps.length - 1;
              const delay = isLastOfStep ? (isLastStep ? 115 : 50) : 8;
              frames.push(capturePlayFrame(pctx, interp.players, interp.redPlayers, interp.ball, s, frac, delay));
            }
          }
        });

        const bytes = encodeGifFrames(frames, gifW, gifH);
        const blob = new Blob([bytes], { type: 'image/gif' });
        const sportSlug = slugifyName(getSportMeta(resolved.sportId).name);
        const clubPrefix = (state.clubName || '').trim() || 'playbook-' + sportSlug;
        const scopeSuffix = resolved.scope === 'both' ? 'unificado' : resolved.scope;
        downloadBlob(blob, slugifyName(clubPrefix) + '-' + scopeSuffix + '-todas-jugadas.gif');
        showToast(
          'GIF de todas las jugadas descargado (' + Math.round(bytes.length / 1024) + ' KB)'
        );
      } catch (err) {
        showToast('No se pudo generar el GIF de las jugadas');
      } finally {
        if (triggerBtn) {
          triggerBtn.disabled = false;
        }
        if (labelEl) {
          labelEl.textContent = originalLabel;
        }
      }
    }, 40);
  }

  function exportPlaybookAsPdf(triggerBtn) {
    const state = getState();
    const resolved = resolvePlaybookExportSections();
    if (!resolved) return;

    const sportId = resolved.sportId || 'rugby';
    const sportMeta = getSportMeta(sportId);
    const sportModes = getSportModes(sportId);
    const m0 = sportModes[0] || { id: 'full', label: 'Cancha completa' };
    const m1 = sportModes[1] || { id: 'half', label: 'Media cancha' };
    const scope = resolved.scope;
    const sections = resolved.sections;

    const totalPlaysCount = sections.reduce(function (acc, s) {
      return acc + s.plays.length;
    }, 0);

    const clubName = (state.clubName || '').trim();
    const labelEl = triggerBtn ? triggerBtn.querySelector('span') || triggerBtn : null;
    const originalLabel = labelEl ? labelEl.textContent : '';

    if (triggerBtn) {
      triggerBtn.disabled = true;
    }
    if (labelEl) {
      labelEl.textContent = 'Generando PDF...';
    }
    showToast('Generando Playbook PDF...');

    const activeTpl = typeof getClubTemplate === 'function' ? getClubTemplate() : null;
    const tplPromise =
      activeTpl && activeTpl.enabled
        ? loadTemplateAssets(activeTpl, state.clubLogo, loadImageElement)
        : loadImageElement(state.clubLogo).then(function (img) {
            return { logoImg: img, uploadedBgImg: null, customBgImg: null, sponsorImgs: [], activeFont: '' };
          });

    tplPromise.then(function (tplAssets) {
      const logoImg = tplAssets && tplAssets.logoImg ? tplAssets.logoImg : null;
      const tplFonts =
        activeTpl && activeTpl.enabled
          ? getTemplateFontStacks(activeTpl, tplAssets.activeFont)
          : { displayFont: '"Barlow Condensed", "Plus Jakarta Sans", sans-serif', bodyFont: '"Plus Jakarta Sans", sans-serif' };
      setTimeout(function () {
        try {
          const PAGE_W = 1488;
          const PAGE_H = 2104;
          const MARGIN = 64;
          const CONTENT_W = PAGE_W - MARGIN * 2;
          const FOOTER_H = 62;
          const MAX_Y = PAGE_H - FOOTER_H - 18;

          const dateLabel = new Date().toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          });
          const yearLabel = String(new Date().getFullYear());

          const isEn = getLang() === 'en';
          const phaseTag =
            resolved.phaseFilter === 'attack'
              ? isEn
                ? ' · ATTACK'
                : ' · ATAQUE'
              : resolved.phaseFilter === 'defense'
                ? isEn
                  ? ' · DEFENSE'
                  : ' · DEFENSA'
                : '';
          const scopeLabel =
            (scope === 'both'
              ? (isEn ? 'UNIFIED PLAYBOOK · ' : 'PLAYBOOK UNIFICADO · ') + sportMeta.name.toUpperCase()
              : (scope === m1.id ? m1.label : m0.label).toUpperCase()) + phaseTag;

          function drawContainedImage(g, img, x, y, boxW, boxH) {
            if (!img || !img.width || !img.height) return;
            const scale = Math.min(boxW / img.width, boxH / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            const dx = x + (boxW - dw) / 2;
            const dy = y + (boxH - dh) / 2;
            g.drawImage(img, dx, dy, dw, dh);
          }

          function drawPill(g, x, y, text, bg, fg, font, padX, height) {
            g.save();
            g.font = font;
            const tw = g.measureText(text).width;
            const w = Math.ceil(tw + padX * 2);
            roundRect(g, x, y, w, height, height / 2);
            g.fillStyle = bg;
            g.fill();
            g.fillStyle = fg;
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText(text, x + w / 2, y + height / 2 + 0.5);
            g.restore();
            return w;
          }

          const contentCanvases = [];
          const tocEntries = [];
          let pctx2d = null;
          let curY = 0;
          let currentRunningSection = sections[0];
          let globalPlayCounter = 0;

          function startContentPage(sectionMeta) {
            const sec = sectionMeta || currentRunningSection || sections[0];
            const c = document.createElement('canvas');
            c.width = PAGE_W;
            c.height = PAGE_H;
            const g = c.getContext('2d');

            if (activeTpl && activeTpl.enabled) {
              applyTemplateBackdropToPdfPage(g, PAGE_W, PAGE_H, activeTpl, tplAssets);
            } else {
              g.fillStyle = '#FFFFFF';
              g.fillRect(0, 0, PAGE_W, PAGE_H);
            }

            const headH = 88;
            if (activeTpl && activeTpl.enabled && activeTpl.mode === 'custom') {
              g.fillStyle = activeTpl.primaryColor;
              g.fillRect(0, 0, PAGE_W, headH);
              g.fillStyle = activeTpl.accentColor;
              g.fillRect(0, headH - 4, PAGE_W, 4);
            } else if (!(activeTpl && activeTpl.enabled && activeTpl.mode === 'upload' && tplAssets.uploadedBgImg)) {
              const grad = g.createLinearGradient(0, 0, PAGE_W, 0);
              grad.addColorStop(0, '#0B1220');
              grad.addColorStop(1, '#16243D');
              g.fillStyle = grad;
              g.fillRect(0, 0, PAGE_W, headH);

              // Bottom color stripe on running header
              g.fillStyle = sec.accent;
              g.fillRect(0, headH - 4, PAGE_W, 4);
            }

            let textStartX = MARGIN;
            const showHeaderLogo = logoImg && (!(activeTpl && activeTpl.enabled) || activeTpl.showLogo !== false);
            if (showHeaderLogo) {
              const boxSize = 54;
              const boxY = Math.round((headH - 4 - boxSize) / 2);
              g.save();
              roundRect(g, MARGIN, boxY, boxSize, boxSize, 10);
              g.fillStyle = '#FFFFFF';
              g.fill();
              g.restore();
              drawContainedImage(g, logoImg, MARGIN + 5, boxY + 5, boxSize - 10, boxSize - 10);
              textStartX = MARGIN + boxSize + 16;
            }

            g.fillStyle =
              activeTpl && activeTpl.enabled && activeTpl.mode === 'custom'
                ? activeTpl.textColor
                : '#F8FAFC';
            g.font = '700 26px ' + tplFonts.displayFont;
            g.textAlign = 'left';
            g.textBaseline = 'middle';
            const customTitle =
              activeTpl && activeTpl.enabled && activeTpl.headerTitle
                ? activeTpl.headerTitle.toUpperCase()
                : (clubName ? clubName.toUpperCase() + ' · ' : '') +
                  (isEn ? 'TACTICAL PLAYBOOK' : 'PLAYBOOK TÁCTICO');
            g.fillText(fitTextEllipsis(g, customTitle, CONTENT_W - 320), textStartX, 34);

            g.fillStyle =
              activeTpl && activeTpl.enabled && activeTpl.mode === 'custom'
                ? activeTpl.mutedTextColor
                : '#94A3B8';
            g.font = '500 14px ' + tplFonts.bodyFont;
            g.fillText(scopeLabel + ' · ' + dateLabel, textStartX, 60);

            // Section badge right
            g.font = '700 13px "JetBrains Mono", monospace';
            const badgeW = Math.ceil(g.measureText(sec.badge).width + 28);
            const badgeBg = sec.key === 'team' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(16, 185, 129, 0.18)';
            const badgeFg = sec.key === 'team' ? '#7DD3FC' : '#6EE7B7';
            drawPill(g, PAGE_W - MARGIN - badgeW, 28, sec.badge, badgeBg, badgeFg, '700 13px "JetBrains Mono", monospace', 14, 28);

            contentCanvases.push(c);
            pctx2d = g;
            curY = headH + 34;
          }

          sections.forEach(function (sec) {
            currentRunningSection = sec;
            startContentPage(sec);

            // Section Banner on first page of each section
            const secBannerH = 74;
            pctx2d.save();
            roundRect(pctx2d, MARGIN, curY, CONTENT_W, secBannerH, 12);
            pctx2d.fillStyle = '#0F172A';
            pctx2d.fill();
            pctx2d.clip();
            pctx2d.fillStyle = sec.accent;
            pctx2d.fillRect(MARGIN, curY, 8, secBannerH);
            pctx2d.restore();

            pctx2d.fillStyle = '#F8FAFC';
            pctx2d.font = '700 28px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
            pctx2d.textAlign = 'left';
            pctx2d.textBaseline = 'top';
            pctx2d.fillText(sec.title, MARGIN + 24, curY + 14);

            pctx2d.fillStyle = '#94A3B8';
            pctx2d.font = '500 14px "Plus Jakarta Sans", sans-serif';
            pctx2d.fillText(sec.subtitle, MARGIN + 24, curY + 46);

            const secCountTxt = sec.plays.length + (sec.plays.length === 1 ? ' JUGADA' : ' JUGADAS');
            pctx2d.font = '700 14px "JetBrains Mono", monospace';
            const secPillW = Math.ceil(pctx2d.measureText(secCountTxt).width + 28);
            drawPill(
              pctx2d,
              PAGE_W - MARGIN - 18 - secPillW,
              curY + 22,
              secCountTxt,
              'rgba(255, 255, 255, 0.1)',
              '#E2E8F0',
              '700 14px "JetBrains Mono", monospace',
              14,
              30
            );

            curY += secBannerH + 26;

            sec.plays.forEach(function (rawPlay, localIdx) {
              if (localIdx > 0) {
                startContentPage(sec);
              }
              globalPlayCounter++;
              const pctx = normalizePlayContext(rawPlay);
              const steps = pctx.steps;
              const cols = steps.length === 1 ? 1 : 2;
              const colGap = 28;
              const cardW = cols === 1 ? Math.round(CONTENT_W * 0.78) : Math.floor((CONTENT_W - colGap) / 2);
              const pitchScale = cardW / W;
              const pitchH = Math.round(H * pitchScale);

              // Measure notes
              pctx2d.font = '400 18px "Plus Jakarta Sans", sans-serif';
              const noteLines = pctx.notes ? wrapTextLines(pctx2d, pctx.notes, CONTENT_W - 44) : [];
              const noteBoxH = noteLines.length > 0 ? 48 + noteLines.length * 25 + 14 : 0;

              // Pre-layout Celulas pills
              const celulaRows = [];
              if (pctx.mode === 'team' && Array.isArray(pctx.celulas) && pctx.celulas.length > 0) {
                let curRow = [];
                let rowX = 0;
                pctx2d.font = '600 14px "Plus Jakarta Sans", sans-serif';
                pctx.celulas.forEach(function (cel) {
                  const nums = (cel.playerIds || []).map(function (id) {
                    return '#' + id;
                  });
                  const label = cel.name + (nums.length ? ' · ' + nums.join(' ') : ' (vacía)');
                  const pillW = Math.ceil(pctx2d.measureText(label).width + 40);
                  if (curRow.length > 0 && rowX + pillW > CONTENT_W) {
                    celulaRows.push(curRow);
                    curRow = [];
                    rowX = 0;
                  }
                  curRow.push({ label: label, color: cel.color || '#2563EB', width: pillW });
                  rowX += pillW + 8;
                });
                if (curRow.length > 0) {
                  celulaRows.push(curRow);
                }
              }
              const celulasH = celulaRows.length > 0 ? celulaRows.length * 36 + 10 : 0;
              const playHeadH = 74 + noteBoxH + celulasH;

              // Pre-measure step rows
              const rowsData = [];
              for (let r = 0; r < steps.length; r += cols) {
                const rowSteps = steps.slice(r, r + cols);
                let maxLines = 1;
                const measured = rowSteps.map(function (st, colLocalIdx) {
                  pctx2d.font = '500 16px "Plus Jakarta Sans", sans-serif';
                  const lines = wrapTextLines(pctx2d, st.text || 'Paso ' + (r + colLocalIdx + 1), cardW - 34);
                  const clamped = lines.slice(0, 3);
                  if (lines.length > 3 && clamped[2]) {
                    clamped[2] = fitTextEllipsis(pctx2d, clamped[2] + '…', cardW - 34);
                  }
                  if (clamped.length > maxLines) maxLines = clamped.length;
                  return { step: st, stepIndex: r + colLocalIdx, lines: clamped };
                });
                const capH = 48 + maxLines * 22 + 12;
                rowsData.push({
                  items: measured,
                  capH: capH,
                  totalH: capH + pitchH
                });
              }

              const firstRowH = rowsData.length > 0 ? rowsData[0].totalH : 0;
              if (localIdx === 0 && curY + playHeadH + firstRowH > MAX_Y) {
                startContentPage(sec);
              }

              // Record Table of Contents entry (+1 because cover page is page 1)
              tocEntries.push({
                num: globalPlayCounter,
                sectionKey: sec.key,
                sectionTitle: sec.title,
                name: pctx.name,
                mode: pctx.mode,
                phase: pctx.phase,
                lineCount: pctx.lineCount,
                stepsCount: steps.length,
                pageNumber: contentCanvases.length + 1
              });

              // Play Number Badge + Title
              const numStr = String(globalPlayCounter).padStart(2, '0');
              pctx2d.save();
              roundRect(pctx2d, MARGIN, curY, 44, 44, 10);
              pctx2d.fillStyle = sec.key === 'team' ? '#0284C7' : '#1D4ED8';
              pctx2d.fill();
              pctx2d.fillStyle = '#FFFFFF';
              pctx2d.font = '700 19px "JetBrains Mono", monospace';
              pctx2d.textAlign = 'center';
              pctx2d.textBaseline = 'middle';
              pctx2d.fillText(numStr, MARGIN + 22, curY + 23);
              pctx2d.restore();

              pctx2d.fillStyle = '#0F172A';
              pctx2d.font = '700 28px "Plus Jakarta Sans", sans-serif';
              pctx2d.textAlign = 'left';
              pctx2d.textBaseline = 'top';
              pctx2d.fillText(
                fitTextEllipsis(pctx2d, pctx.name, CONTENT_W - 60),
                MARGIN + 58,
                curY + 2
              );

              // Metadata chips
              let chipX = MARGIN + 58;
              const chipY = curY + 38;
              const phaseChipLabel = pctx.phase === 'defense' ? 'DEFENSA' : 'ATAQUE';
              const wPhase = drawPill(
                pctx2d,
                chipX,
                chipY,
                phaseChipLabel,
                pctx.phase === 'defense' ? '#FFE4E6' : '#D1FAE5',
                pctx.phase === 'defense' ? '#BE123C' : '#065F46',
                '700 13px "JetBrains Mono", monospace',
                10,
                24
              );
              chipX += wPhase + 8;
              const modeChipText =
                pctx.sport === 'rugby'
                  ? pctx.mode === 'team'
                    ? 'Equipo · Células'
                    : 'Line-Out · ' + pctx.lineCount + ' jug.'
                  : (pctx.mode === m1.id ? m1.label : m0.label) +
                    ' · ' +
                    (pctx.bluePlayers ? pctx.bluePlayers.length : pctx.lineCount) +
                    ' jug.';
              const w1 = drawPill(
                pctx2d,
                chipX,
                chipY,
                modeChipText,
                sec.key === 'team' ? '#E0F2FE' : '#DCFCE7',
                sec.key === 'team' ? '#0369A1' : '#047857',
                '700 13px "Plus Jakarta Sans", sans-serif',
                10,
                24
              );
              chipX += w1 + 8;
              const stepsChipText = steps.length === 1 ? '1 paso' : steps.length + ' pasos';
              const w2 = drawPill(
                pctx2d,
                chipX,
                chipY,
                stepsChipText,
                '#F1F5F9',
                '#334155',
                '600 13px "Plus Jakarta Sans", sans-serif',
                10,
                24
              );
              chipX += w2 + 8;
              drawPill(
                pctx2d,
                chipX,
                chipY,
                pctx.showRival ? 'Con rival' : 'Sin rival',
                '#F1F5F9',
                '#475569',
                '600 13px "Plus Jakarta Sans", sans-serif',
                10,
                24
              );

              curY += 74;

              // Notes callout with left accent bar
              if (noteLines.length > 0) {
                const boxH = noteBoxH - 12;
                pctx2d.save();
                roundRect(pctx2d, MARGIN, curY, CONTENT_W, boxH, 10);
                pctx2d.fillStyle = '#F8FAFC';
                pctx2d.fill();
                pctx2d.strokeStyle = '#E2E8F0';
                pctx2d.lineWidth = 1.2;
                pctx2d.stroke();
                pctx2d.clip();
                pctx2d.fillStyle = sec.accent;
                pctx2d.fillRect(MARGIN, curY, 5, boxH);
                pctx2d.restore();

                pctx2d.fillStyle = '#475569';
                pctx2d.font = '700 13px "JetBrains Mono", monospace';
                pctx2d.textAlign = 'left';
                pctx2d.textBaseline = 'top';
                pctx2d.fillText('ACLARACIONES Y NOTAS TÁCTICAS', MARGIN + 20, curY + 13);

                pctx2d.fillStyle = '#0F172A';
                pctx2d.font = '400 18px "Plus Jakarta Sans", sans-serif';
                noteLines.forEach(function (line, li) {
                  pctx2d.fillText(line, MARGIN + 20, curY + 37 + li * 25);
                });
                curY += noteBoxH;
              }

              // Colored Celulas Pills
              if (celulaRows.length > 0) {
                celulaRows.forEach(function (row) {
                  let px = MARGIN;
                  row.forEach(function (celPill) {
                    pctx2d.save();
                    roundRect(pctx2d, px, curY, celPill.width, 28, 7);
                    pctx2d.fillStyle = '#F8FAFC';
                    pctx2d.fill();
                    pctx2d.strokeStyle = '#CBD5E1';
                    pctx2d.lineWidth = 1;
                    pctx2d.stroke();

                    pctx2d.beginPath();
                    pctx2d.arc(px + 14, curY + 14, 5.5, 0, Math.PI * 2);
                    pctx2d.fillStyle = celPill.color;
                    pctx2d.fill();

                    pctx2d.fillStyle = '#1E293B';
                    pctx2d.font = '600 14px "Plus Jakarta Sans", sans-serif';
                    pctx2d.textAlign = 'left';
                    pctx2d.textBaseline = 'middle';
                    pctx2d.fillText(celPill.label, px + 26, curY + 14.5);
                    pctx2d.restore();
                    px += celPill.width + 8;
                  });
                  curY += 36;
                });
                curY += 10;
              }

              // Step Cards
              rowsData.forEach(function (rowObj) {
                if (curY + rowObj.totalH > MAX_Y) {
                  startContentPage(sec);
                  pctx2d.fillStyle = '#475569';
                  pctx2d.font = '700 17px "Plus Jakarta Sans", sans-serif';
                  pctx2d.textAlign = 'left';
                  pctx2d.textBaseline = 'top';
                  pctx2d.fillText(
                    fitTextEllipsis(pctx2d, numStr + ' · ' + pctx.name + ' (continuación)', CONTENT_W),
                    MARGIN,
                    curY
                  );
                  curY += 32;
                }

                rowObj.items.forEach(function (item, colIdx) {
                  const cardX =
                    cols === 1 ? MARGIN + Math.round((CONTENT_W - cardW) / 2) : MARGIN + colIdx * (cardW + colGap);
                  const cardY = curY;

                  // Subtle drop shadow
                  pctx2d.save();
                  roundRect(pctx2d, cardX + 2, cardY + 3, cardW, rowObj.totalH, 12);
                  pctx2d.fillStyle = 'rgba(15, 23, 42, 0.06)';
                  pctx2d.fill();
                  pctx2d.restore();

                  pctx2d.save();
                  roundRect(pctx2d, cardX, cardY, cardW, rowObj.totalH, 12);
                  pctx2d.fillStyle = '#FFFFFF';
                  pctx2d.fill();
                  pctx2d.clip();

                  // Caption bar
                  pctx2d.fillStyle = '#F8FAFC';
                  pctx2d.fillRect(cardX, cardY, cardW, rowObj.capH);
                  pctx2d.strokeStyle = '#E2E8F0';
                  pctx2d.lineWidth = 1;
                  pctx2d.beginPath();
                  pctx2d.moveTo(cardX, cardY + rowObj.capH);
                  pctx2d.lineTo(cardX + cardW, cardY + rowObj.capH);
                  pctx2d.stroke();

                  drawPill(
                    pctx2d,
                    cardX + 14,
                    cardY + 12,
                    'PASO ' + (item.stepIndex + 1),
                    sec.key === 'team' ? '#0284C7' : '#1D4ED8',
                    '#FFFFFF',
                    '700 13px "JetBrains Mono", monospace',
                    10,
                    24
                  );

                  const carrierTxt =
                    item.step.ball && item.step.ball.mode === 'player' && item.step.ball.playerId
                      ? 'Pelota: #' + item.step.ball.playerId
                      : 'Pelota libre';
                  pctx2d.font = '600 13px "JetBrains Mono", monospace';
                  const cw = Math.ceil(pctx2d.measureText(carrierTxt).width + 20);
                  drawPill(
                    pctx2d,
                    cardX + cardW - 14 - cw,
                    cardY + 12,
                    carrierTxt,
                    '#FEF3C7',
                    '#92400E',
                    '600 13px "JetBrains Mono", monospace',
                    10,
                    24
                  );

                  pctx2d.fillStyle = '#0F172A';
                  pctx2d.font = '500 16px "Plus Jakarta Sans", sans-serif';
                  pctx2d.textAlign = 'left';
                  pctx2d.textBaseline = 'top';
                  item.lines.forEach(function (line, li) {
                    pctx2d.fillText(line, cardX + 16, cardY + 45 + li * 22);
                  });

                  drawPitchScene(pctx2d, {
                    exportMode: true,
                    playContext: pctx,
                    offsetX: cardX,
                    offsetY: cardY + rowObj.capH,
                    scale: pitchScale,
                    overridePlayers: item.step.bluePlayers,
                    overrideReds: item.step.redPlayers || pctx.redPlayers,
                    overrideBall: item.step.ball,
                    overrideStrokes: item.step.strokes || [],
                    overrideStepIndex: item.stepIndex,
                    overrideFrac: 1
                  });
                  pctx2d.restore();

                  pctx2d.save();
                  roundRect(pctx2d, cardX, cardY, cardW, rowObj.totalH, 12);
                  pctx2d.strokeStyle = '#CBD5E1';
                  pctx2d.lineWidth = 1.5;
                  pctx2d.stroke();
                  pctx2d.restore();
                });

                curY += rowObj.totalH + 22;
              });
            });
          });

          // Build Cover & Index Page (Page 1) with exact page numbers
          const coverCanvas = document.createElement('canvas');
          coverCanvas.width = PAGE_W;
          coverCanvas.height = PAGE_H;
          const cg = coverCanvas.getContext('2d');
          const totalPagesCount = contentCanvases.length + 1;

          cg.fillStyle = '#F8FAFC';
          cg.fillRect(0, 0, PAGE_W, PAGE_H);

          // Hero Masthead Banner
          const HERO_H = 548;
          const heroGrad = cg.createLinearGradient(0, 0, PAGE_W, HERO_H);
          heroGrad.addColorStop(0, '#09111E');
          heroGrad.addColorStop(0.6, '#0F1C32');
          heroGrad.addColorStop(1, '#142942');
          cg.fillStyle = heroGrad;
          cg.fillRect(0, 0, PAGE_W, HERO_H);

          // Subtle rugby pitch watermark lines inside hero
          cg.save();
          cg.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          cg.lineWidth = 2;
          [1080, 1210, 1340].forEach(function (lx) {
            cg.beginPath();
            cg.moveTo(lx, 0);
            cg.lineTo(lx, HERO_H);
            cg.stroke();
          });
          cg.setLineDash([12, 10]);
          cg.beginPath();
          cg.moveTo(960, 0);
          cg.lineTo(960, HERO_H);
          cg.stroke();
          cg.setLineDash([]);
          cg.beginPath();
          cg.arc(1275, 240, 145, 0, Math.PI * 2);
          cg.stroke();
          cg.restore();

          // Dual-tone bottom stripe on Hero
          cg.fillStyle = '#10B981';
          cg.fillRect(0, HERO_H - 8, PAGE_W / 2, 8);
          cg.fillStyle = '#0284C7';
          cg.fillRect(PAGE_W / 2, HERO_H - 8, PAGE_W / 2, 8);

          // Club Logo Shield + Title Block
          const heroTopY = 78;
          let titleX = MARGIN;
          if (logoImg) {
            const logoBox = 184;
            cg.save();
            roundRect(cg, MARGIN, heroTopY, logoBox, logoBox, 24);
            cg.fillStyle = '#FFFFFF';
            cg.fill();
            cg.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            cg.lineWidth = 2;
            cg.stroke();
            cg.restore();
            drawContainedImage(cg, logoImg, MARGIN + 16, heroTopY + 16, logoBox - 32, logoBox - 32);
            titleX = MARGIN + logoBox + 34;
          }

          const titleMaxW = PAGE_W - MARGIN - titleX;
          drawPill(
            cg,
            titleX,
            heroTopY + 6,
            scopeLabel + (isEn ? ' · SEASON ' : ' · TEMPORADA ') + yearLabel,
            'rgba(56, 189, 248, 0.18)',
            '#7DD3FC',
            '700 15px "JetBrains Mono", monospace',
            14,
            32
          );

          const heroClubTitle = (
            clubName || (isEn ? 'TACTICAL PLAYBOOK · ' : 'PLAYBOOK TÁCTICO DE ') + sportMeta.name
          ).toUpperCase();
          cg.fillStyle = '#FFFFFF';
          cg.font = '700 58px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
          cg.textAlign = 'left';
          cg.textBaseline = 'top';
          const heroLines = wrapTextLines(cg, heroClubTitle, titleMaxW).slice(0, 2);
          heroLines.forEach(function (line, li) {
            cg.fillText(fitTextEllipsis(cg, line, titleMaxW), titleX, heroTopY + 56 + li * 62);
          });

          const subY = heroTopY + 56 + heroLines.length * 62 + 12;
          cg.fillStyle = '#CBD5E1';
          cg.font = '500 20px "Plus Jakarta Sans", sans-serif';
          cg.fillText(
            clubName
              ? isEn
                ? 'Official ' + sportMeta.name + ' manual, sequences & variations · ' + dateLabel
                : 'Manual oficial de ' + sportMeta.name + ', secuencias y variantes · ' + dateLabel
              : isEn
                ? sportMeta.name + ' playbook manual · ' + dateLabel
                : 'Manual de jugadas de ' + sportMeta.name + ' · ' + dateLabel,
            titleX,
            subY
          );

          // 3 Stat Cards inside lower Hero
          const statY = 386;
          const statGap = 20;
          const statW = Math.floor((CONTENT_W - statGap * 2) / 3);
          const statH = 112;
          const m0CountInPdf = tocEntries.filter(function (e) {
            return e.sectionKey === m0.id;
          }).length;
          const m1CountInPdf = tocEntries.filter(function (e) {
            return e.sectionKey === m1.id;
          }).length;

          const stats = [
            { label: 'JUGADAS INCLUIDAS', value: String(totalPlaysCount), sub: totalPagesCount + ' páginas totales', accent: '#38BDF8' },
            { label: m0.label.toUpperCase().slice(0, 20), value: String(m0CountInPdf), sub: 'Formaciones y variantes', accent: sportMeta.accent || '#10B981' },
            { label: m1.label.toUpperCase().slice(0, 20), value: String(m1CountInPdf), sub: 'Sistemas y coberturas', accent: '#60A5FA' }
          ];

          stats.forEach(function (st, i) {
            const sx = MARGIN + i * (statW + statGap);
            cg.save();
            roundRect(cg, sx, statY, statW, statH, 12);
            cg.fillStyle = 'rgba(255, 255, 255, 0.06)';
            cg.fill();
            cg.strokeStyle = 'rgba(255, 255, 255, 0.14)';
            cg.lineWidth = 1.5;
            cg.stroke();
            cg.clip();
            cg.fillStyle = st.accent;
            cg.fillRect(sx, statY, statW, 4);
            cg.restore();

            cg.fillStyle = '#94A3B8';
            cg.font = '700 13px "JetBrains Mono", monospace';
            cg.textAlign = 'left';
            cg.textBaseline = 'top';
            cg.fillText(st.label, sx + 20, statY + 18);

            cg.fillStyle = '#FFFFFF';
            cg.font = '700 38px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
            cg.fillText(st.value, sx + 20, statY + 42);

            cg.fillStyle = '#CBD5E1';
            cg.font = '500 14px "Plus Jakarta Sans", sans-serif';
            cg.fillText(st.sub, sx + 88, statY + 56);
          });

          // Tactical Legend Strip
          const legY = HERO_H + 34;
          const legH = 62;
          cg.save();
          roundRect(cg, MARGIN, legY, CONTENT_W, legH, 10);
          cg.fillStyle = '#FFFFFF';
          cg.fill();
          cg.strokeStyle = '#E2E8F0';
          cg.lineWidth = 1.2;
          cg.stroke();
          cg.restore();

          cg.fillStyle = '#475569';
          cg.font = '700 13px "JetBrains Mono", monospace';
          cg.textAlign = 'left';
          cg.textBaseline = 'middle';
          cg.fillText('REFERENCIAS:', MARGIN + 22, legY + legH / 2);

          // Yellow run arrow legend
          cg.strokeStyle = '#EAB308';
          cg.lineWidth = 3.5;
          cg.beginPath();
          cg.moveTo(MARGIN + 150, legY + legH / 2);
          cg.lineTo(MARGIN + 195, legY + legH / 2);
          cg.stroke();
          cg.fillStyle = '#1E293B';
          cg.font = '600 15px "Plus Jakarta Sans", sans-serif';
          cg.fillText('Carrera de jugador', MARGIN + 208, legY + legH / 2);

          // Sky dashed ball arrow legend
          cg.save();
          cg.strokeStyle = '#0284C7';
          cg.lineWidth = 3.5;
          cg.setLineDash([7, 5]);
          cg.beginPath();
          cg.moveTo(MARGIN + 410, legY + legH / 2);
          cg.lineTo(MARGIN + 455, legY + legH / 2);
          cg.stroke();
          cg.restore();
          cg.fillStyle = '#1E293B';
          cg.fillText(isEn ? 'Cumulative ball path' : 'Recorrido acumulado de pelota', MARGIN + 468, legY + legH / 2);

          // Blue vs Red token legend
          cg.beginPath();
          cg.arc(MARGIN + 770, legY + legH / 2, 10, 0, Math.PI * 2);
          cg.fillStyle = '#2563EB';
          cg.fill();
          cg.fillStyle = '#1E293B';
          cg.fillText(isEn ? 'Own team' : 'Equipo propio', MARGIN + 790, legY + legH / 2);

          cg.beginPath();
          cg.arc(MARGIN + 960, legY + legH / 2, 10, 0, Math.PI * 2);
          cg.fillStyle = '#DC2626';
          cg.fill();
          cg.fillStyle = '#1E293B';
          cg.fillText(isEn ? 'Opponent' : 'Rival', MARGIN + 980, legY + legH / 2);

          // Table of Contents
          let tocY = legY + legH + 42;
          cg.fillStyle = '#0F172A';
          cg.font = '700 28px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
          cg.textAlign = 'left';
          cg.textBaseline = 'top';
          cg.fillText(isEn ? 'TABLE OF PLAYS' : 'ÍNDICE DE JUGADAS', MARGIN, tocY);

          cg.fillStyle = '#64748B';
          cg.font = '600 15px "JetBrains Mono", monospace';
          cg.textAlign = 'right';
          cg.fillText(
            totalPlaysCount +
              (isEn ? (totalPlaysCount === 1 ? ' PLAY' : ' PLAYS') : totalPlaysCount === 1 ? ' JUGADA' : ' JUGADAS'),
            PAGE_W - MARGIN,
            tocY + 6
          );
          tocY += 44;

          const twoColToc = tocEntries.length > 14;
          const tocColGap = 24;
          const tocItemW = twoColToc ? Math.floor((CONTENT_W - tocColGap) / 2) : CONTENT_W;
          const rowH = twoColToc ? 58 : 66;
          const availTocH = MAX_Y - tocY;
          const maxPerCol = Math.max(1, Math.floor(availTocH / (rowH + 10)));
          const maxTocShown = twoColToc ? maxPerCol * 2 : maxPerCol;

          tocEntries.slice(0, maxTocShown).forEach(function (entry, i) {
            const col = twoColToc ? Math.floor(i / maxPerCol) : 0;
            const row = twoColToc ? i % maxPerCol : i;
            const rx = MARGIN + col * (tocItemW + tocColGap);
            const ry = tocY + row * (rowH + 10);

            cg.save();
            roundRect(cg, rx, ry, tocItemW, rowH, 10);
            cg.fillStyle = '#FFFFFF';
            cg.fill();
            cg.strokeStyle = '#E2E8F0';
            cg.lineWidth = 1.2;
            cg.stroke();
            cg.restore();

            const numBadge = String(entry.num).padStart(2, '0');
            cg.save();
            roundRect(cg, rx + 12, ry + Math.round((rowH - 36) / 2), 36, 36, 8);
            cg.fillStyle = entry.sectionKey === 'team' ? '#0284C7' : '#1D4ED8';
            cg.fill();
            cg.fillStyle = '#FFFFFF';
            cg.font = '700 15px "JetBrains Mono", monospace';
            cg.textAlign = 'center';
            cg.textBaseline = 'middle';
            cg.fillText(numBadge, rx + 30, ry + rowH / 2 + 0.5);
            cg.restore();

            const pageTag = 'Pág. ' + entry.pageNumber;
            cg.fillStyle = '#0F172A';
            cg.font = '700 17px "Plus Jakarta Sans", sans-serif';
            cg.textAlign = 'left';
            cg.textBaseline = 'top';
            cg.fillText(fitTextEllipsis(cg, entry.name, tocItemW - 175), rx + 62, ry + (twoColToc ? 9 : 12));

            const modeShort =
              sportId === 'rugby'
                ? entry.mode === 'team'
                  ? 'Equipo · Células'
                  : 'Line-Out (' + entry.lineCount + ')'
                : entry.mode === m1.id
                  ? m1.label
                  : m0.label;
            const metaSub =
              (entry.phase === 'defense' ? 'Defensa' : 'Ataque') +
              ' · ' +
              modeShort +
              ' · ' +
              entry.stepsCount +
              (entry.stepsCount === 1 ? ' paso' : ' pasos');
            cg.fillStyle = '#64748B';
            cg.font = '500 13.5px "Plus Jakarta Sans", sans-serif';
            cg.fillText(metaSub, rx + 62, ry + (twoColToc ? 33 : 38));

            drawPill(
              cg,
              rx + tocItemW - 92,
              ry + Math.round((rowH - 28) / 2),
              pageTag,
              '#F1F5F9',
              '#1E293B',
              '700 13px "JetBrains Mono", monospace',
              12,
              28
            );
          });

          if (tocEntries.length > maxTocShown) {
            const extraCount = tocEntries.length - maxTocShown;
            cg.fillStyle = '#64748B';
            cg.font = '600 14px "Plus Jakarta Sans", sans-serif';
            cg.textAlign = 'center';
            cg.textBaseline = 'top';
            cg.fillText('… y ' + extraCount + ' jugadas más en las páginas siguientes', PAGE_W / 2, MAX_Y - 22);
          }

          // Assemble full page list + draw footers + JPEG encode
          const allPages = [coverCanvas].concat(contentCanvases);
          const jpegPages = allPages.map(function (c, i) {
            const g = c.getContext('2d');
            g.strokeStyle = activeTpl && activeTpl.enabled && activeTpl.mode === 'custom' ? 'rgba(226, 232, 240, 0.25)' : '#E2E8F0';
            g.lineWidth = 1.2;
            g.beginPath();
            g.moveTo(MARGIN, PAGE_H - FOOTER_H);
            g.lineTo(PAGE_W - MARGIN, PAGE_H - FOOTER_H);
            g.stroke();

            g.fillStyle = activeTpl && activeTpl.enabled && activeTpl.mode === 'custom' ? activeTpl.mutedTextColor : '#64748B';
            g.font = '500 15px ' + tplFonts.bodyFont;
            g.textAlign = 'left';
            g.textBaseline = 'middle';
            const footerTxt =
              activeTpl && activeTpl.enabled && activeTpl.footerText
                ? activeTpl.footerText
                : (clubName ? clubName + ' · ' : '') + 'Táctika · Playbook de ' + sportMeta.name;
            g.fillText(footerTxt, MARGIN, PAGE_H - FOOTER_H / 2);

            if (activeTpl && activeTpl.enabled) {
              drawTemplateSponsorsOnPdfFooter(g, PAGE_W, PAGE_H, FOOTER_H, MARGIN, tplAssets);
            }

            g.textAlign = 'right';
            g.font = '600 15px "JetBrains Mono", monospace';
            g.fillText('Página ' + (i + 1) + ' de ' + allPages.length, PAGE_W - MARGIN, PAGE_H - FOOTER_H / 2);

            return dataUrlToUint8Array(c.toDataURL('image/jpeg', 0.89));
          });

          const pdfBlob = buildPdfFromJpegPages(jpegPages, PAGE_W, PAGE_H);
          const scopeSuffix = scope === 'both' ? 'unificado' : scope;
          const pdfFilename =
            slugifyName(clubName || 'playbook-' + sportMeta.name) + '-' + scopeSuffix + '-playbook.pdf';
          downloadBlob(pdfBlob, pdfFilename);
          showToast(
            'Playbook PDF descargado (' +
              allPages.length +
              (allPages.length === 1 ? ' página)' : ' páginas)')
          );
        } catch (err) {
          showToast('No se pudo generar el Playbook PDF');
        } finally {
          if (triggerBtn) {
            triggerBtn.disabled = false;
          }
          if (labelEl) {
            labelEl.textContent = originalLabel;
          }
        }
      }, 40);
    });
  }

  function formatPlayerForSpeech(player, sport) {
    if (!player) return 'un jugador';
    const rawNum = String(player.num || player.id || '').trim();
    const customLabel =
      typeof getTokenDisplayLabel === 'function' ? getTokenDisplayLabel(player, sport) : '';
    if (customLabel && rawNum && customLabel.toLowerCase() !== rawNum.toLowerCase()) {
      return 'el ' + rawNum + ' (' + customLabel + ')';
    }
    if (rawNum) {
      return /^\d+$/.test(rawNum) ? 'el ' + rawNum : 'el jugador ' + rawNum;
    }
    return customLabel || 'un jugador';
  }

  function describeMoveDirection(dx, dy, sport, isEn) {
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const isVerticalPitch = sport === 'rugby' || sport === 'volleyball';
    if (isEn) {
      if (isVerticalPitch) {
        if (absY >= absX * 1.35) return dy < 0 ? 'forward in attack' : 'backward';
        if (absX >= absY * 1.35) return dx > 0 ? 'to the right' : 'to the left';
        return dy < 0
          ? dx > 0
            ? 'diagonally forward right'
            : 'diagonally forward left'
          : dx > 0
            ? 'diagonally back right'
            : 'diagonally back left';
      }
      if (absX >= absY * 1.35) return dx > 0 ? 'toward the opponent goal' : 'backward';
      if (absY >= absX * 1.35) return dy > 0 ? 'toward the lower sideline' : 'toward the upper sideline';
      return dx > 0
        ? dy > 0
          ? 'diagonally forward down'
          : 'diagonally forward up'
        : 'diagonally backward';
    }
    if (isVerticalPitch) {
      if (absY >= absX * 1.35) {
        return dy < 0 ? 'hacia arriba en ataque' : 'hacia atrás';
      }
      if (absX >= absY * 1.35) {
        return dx > 0 ? 'hacia la derecha' : 'hacia la izquierda';
      }
      return dy < 0
        ? dx > 0
          ? 'en diagonal arriba hacia la derecha'
          : 'en diagonal arriba hacia la izquierda'
        : dx > 0
          ? 'en diagonal atrás hacia la derecha'
          : 'en diagonal atrás hacia la izquierda';
    }
    if (absX >= absY * 1.35) {
      return dx > 0 ? 'hacia el arco rival' : 'hacia atrás';
    }
    if (absY >= absX * 1.35) {
      return dy > 0 ? 'hacia la banda inferior' : 'hacia la banda superior';
    }
    return dx > 0
      ? dy > 0
        ? 'en diagonal adelante abajo'
        : 'en diagonal adelante arriba'
      : 'en diagonal hacia atrás';
  }

  function buildPlayAudioScript(pctx, lang) {
    const isEn = lang === 'en';
    const sportMeta = getSportMeta(pctx.sport);
    const modes = getSportModes(pctx.sport);
    const modeObj = modes.find(function (m) {
      return m.id === pctx.mode;
    });
    const modeLabel =
      pctx.sport === 'rugby'
        ? pctx.mode === 'team'
          ? isEn
            ? 'Full team'
            : 'Equipo completo'
          : isEn
            ? 'Line-Out of ' + (pctx.lineCount || 5)
            : 'Line-Out de ' + (pctx.lineCount || 5)
        : modeObj
          ? modeObj.label.split('·')[0].trim()
          : '';
    const phaseText = isEn
      ? pctx.phase === 'defense'
        ? 'defense'
        : 'attack'
      : pctx.phase === 'defense'
        ? 'defensa'
        : 'ataque';

    const parts = [];
    let intro = isEn
      ? sportMeta.name + ' play in ' + phaseText + ' phase: ' + pctx.name + '.'
      : 'Jugada de ' + sportMeta.name + ' en fase de ' + phaseText + ': ' + pctx.name + '.';
    if (modeLabel) {
      intro += (isEn ? ' Mode: ' : ' Modalidad: ') + modeLabel + '.';
    }
    parts.push(intro);

    const notes = String(pctx.notes || '').trim();
    if (notes) {
      parts.push((isEn ? 'Tactical notes: ' : 'Indicaciones tácticas: ') + notes + '.');
    }

    const steps = Array.isArray(pctx.steps) ? pctx.steps : [];
    steps.forEach(function (step, idx) {
      const stepLines = [];
      const rawText = String(step && step.text ? step.text : '').trim();
      const isGenericLabel = /^(paso|step)\s*\d+$/i.test(rawText);
      const stepWord = isEn ? 'Step ' : 'Paso ';
      const stepHeader =
        isGenericLabel || !rawText ? stepWord + (idx + 1) + '.' : stepWord + (idx + 1) + ': ' + rawText + '.';
      stepLines.push(stepHeader);

      const curBlues = Array.isArray(step.bluePlayers) ? step.bluePlayers : [];
      const curReds = Array.isArray(step.redPlayers) ? step.redPlayers : pctx.redPlayers || [];
      const allCur = curBlues.concat(curReds);
      const curBall = step && step.ball ? step.ball : null;
      const curCarrier =
        curBall && curBall.mode === 'player' && curBall.playerId
          ? allCur.find(function (p) {
              return p.id === curBall.playerId;
            })
          : null;

      if (idx === 0) {
        if (curCarrier) {
          stepLines.push(
            (isEn ? 'Starts with the ball on ' : 'Arranca con la pelota ') +
              formatPlayerForSpeech(curCarrier, pctx.sport) +
              '.'
          );
        }
      } else {
        const prevStep = steps[idx - 1];
        const prevBlues = Array.isArray(prevStep.bluePlayers) ? prevStep.bluePlayers : [];
        const prevReds = Array.isArray(prevStep.redPlayers) ? prevStep.redPlayers : pctx.redPlayers || [];
        const allPrev = prevBlues.concat(prevReds);
        const prevBall = prevStep && prevStep.ball ? prevStep.ball : null;
        const prevCarrier =
          prevBall && prevBall.mode === 'player' && prevBall.playerId
            ? allPrev.find(function (p) {
                return p.id === prevBall.playerId;
              })
            : null;

        if (curCarrier && (!prevCarrier || prevCarrier.id !== curCarrier.id)) {
          if (prevCarrier) {
            stepLines.push(
              (isEn ? 'Pass from ' : 'Pase de ') +
                formatPlayerForSpeech(prevCarrier, pctx.sport) +
                (isEn ? ' to ' : ' hacia ') +
                formatPlayerForSpeech(curCarrier, pctx.sport) +
                '.'
            );
          } else {
            stepLines.push(
              (isEn ? 'Ball goes to ' : 'Toma la pelota ') + formatPlayerForSpeech(curCarrier, pctx.sport) + '.'
            );
          }
        } else if (!curCarrier && prevCarrier) {
          stepLines.push(
            isEn
              ? 'The ball leaves ' + formatPlayerForSpeech(prevCarrier, pctx.sport) + ' into open play.'
              : 'La pelota sale de ' + formatPlayerForSpeech(prevCarrier, pctx.sport) + ' y queda en juego abierto.'
          );
        }

        const movers = [];
        curBlues.forEach(function (cp) {
          const pp = prevBlues.find(function (x) {
            return x.id === cp.id;
          });
          if (!pp) return;
          const dx = cp.x - pp.x;
          const dy = cp.y - pp.y;
          const dist = Math.hypot(dx, dy);
          if (dist >= 38) {
            movers.push({ player: cp, dx: dx, dy: dy, dist: dist });
          }
        });
        movers.sort(function (a, b) {
          return b.dist - a.dist;
        });
        const topMovers = movers.slice(0, 3);
        if (topMovers.length > 0) {
          const moveDesc = topMovers
            .map(function (m) {
              return (
                formatPlayerForSpeech(m.player, pctx.sport) +
                (isEn ? ' moves ' : ' se mueve ') +
                describeMoveDirection(m.dx, m.dy, pctx.sport, isEn)
              );
            })
            .join('; ');
          stepLines.push(moveDesc + '.');
        }
      }

      if ((isGenericLabel || !rawText) && stepLines.length === 1) {
        const strokeCount = Array.isArray(step.strokes) ? step.strokes.length : 0;
        if (strokeCount > 0) {
          stepLines.push(
            isEn
              ? 'Follow the arrows and paths drawn on the board.'
              : 'Revisar las flechas y trayectorias marcadas en la pizarra.'
          );
        } else {
          stepLines.push(isEn ? 'Hold the current formation.' : 'Mantener la formación actual.');
        }
      }

      parts.push(stepLines.join(' '));
    });

    return parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 2750);
  }

  async function exportPlayAsAudio(playData, triggerBtn) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Necesitás conexión a internet para generar el audio de la jugada');
      return;
    }

    const lang = getLang();
    const isEn = lang === 'en';
    stopPlayback(true);
    const pctx = normalizePlayContext(playData);
    const script = buildPlayAudioScript(pctx, lang);
    if (!script) {
      showToast(
        isEn
          ? 'This play does not have enough content to narrate'
          : 'La jugada no tiene contenido suficiente para narrar'
      );
      return;
    }

    const originalLabel = triggerBtn ? triggerBtn.textContent : '';
    const wasDisabled = triggerBtn ? triggerBtn.disabled : false;
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = isEn ? 'Generating...' : 'Generando...';
    }
    showToast(isEn ? 'Generating voice narration...' : 'Generando narración en audio...');

    try {
      const resp = await fetch('/api/plays/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pctx.name,
          script: script,
          lang: lang
        })
      });

      if (!resp.ok) {
        let errMsg = 'No se pudo generar el audio de la jugada';
        try {
          const errData = await resp.json();
          if (errData && typeof errData.error === 'string' && errData.error.trim()) {
            errMsg = errData.error.trim();
          }
        } catch {
          // keep default message
        }
        showToast(errMsg);
        return;
      }

      const blob = await resp.blob();
      if (!blob || blob.size === 0) {
        showToast('El servidor devolvió un archivo de audio vacío');
        return;
      }

      const filename = slugifyName(pctx.name) + '-audio.mp4';
      downloadBlob(blob, filename);
      showToast('Audio MP4 descargado (' + Math.max(1, Math.round(blob.size / 1024)) + ' KB)');
    } catch {
      showToast('No se pudo conectar para generar el audio');
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = wasDisabled;
        triggerBtn.textContent = originalLabel;
      }
    }
  }

  async function exportPlayAsVideo(playData, triggerBtn) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Necesitás conexión a internet para generar el video MP4');
      return;
    }

    const pctx = normalizePlayContext(playData);
    if (!Array.isArray(pctx.steps) || pctx.steps.length < 2) {
      showToast('Necesitás al menos 2 pasos en la secuencia para exportar Video MP4');
      return;
    }

    stopPlayback(true);
    const originalLabel = triggerBtn ? triggerBtn.textContent : '';
    const wasDisabled = triggerBtn ? triggerBtn.disabled : false;
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = 'Generando...';
    }
    showToast('Preparando video MP4 con narración...');

    try {
      const vidW = 960;
      const headerH = 52;
      const scale = vidW / W;
      const pitchH = Math.round(H * scale);
      const vidH = Math.ceil((headerH + pitchH) / 2) * 2;
      const off = document.createElement('canvas');
      off.width = vidW;
      off.height = vidH;
      const octx = off.getContext('2d');

      const lang = getLang();
      const isEn = lang === 'en';
      const sportMeta = getSportMeta(pctx.sport);
      const phaseLabel = isEn
        ? pctx.phase === 'defense'
          ? 'DEFENSE'
          : 'ATTACK'
        : pctx.phase === 'defense'
          ? 'DEFENSA'
          : 'ATAQUE';

      function captureVideoFrame(players, reds, ball, stepIdx, frac, durationSec) {
        octx.fillStyle = '#0C1320';
        octx.fillRect(0, 0, vidW, vidH);

        octx.fillStyle = '#131D2F';
        octx.fillRect(0, 0, vidW, headerH);
        octx.fillStyle = pctx.phase === 'defense' ? '#F43F5E' : '#10B981';
        octx.fillRect(0, headerH - 3, vidW, 3);

        octx.fillStyle = '#F8FAFC';
        octx.font = '700 22px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
        octx.textAlign = 'left';
        octx.textBaseline = 'middle';
        octx.fillText(fitTextEllipsis(octx, pctx.name, vidW - 220), 18, headerH / 2 - 1);

        octx.fillStyle = '#94A3B8';
        octx.font = '600 13px "JetBrains Mono", monospace';
        octx.textAlign = 'right';
        octx.fillText(
          sportMeta.name.toUpperCase() + ' · ' + phaseLabel + ' · ' + (stepIdx + 1) + '/' + pctx.steps.length,
          vidW - 18,
          headerH / 2 - 1
        );

        drawPitchScene(octx, {
          exportMode: true,
          playContext: pctx,
          offsetX: 0,
          offsetY: headerH,
          scale: scale,
          overridePlayers: players,
          overrideReds: reds,
          overrideBall: ball,
          overrideStrokes: (pctx.steps[stepIdx] && pctx.steps[stepIdx].strokes) || [],
          overrideStepIndex: stepIdx,
          overrideFrac: frac
        });

        const stepObj = pctx.steps[stepIdx];
        const caption = stepObj && stepObj.text ? String(stepObj.text).trim() : '';
        if (caption) {
          octx.fillStyle = 'rgba(11, 13, 17, 0.78)';
          octx.fillRect(0, vidH - 34, vidW, 34);
          octx.fillStyle = '#F8FAFC';
          octx.font = '600 14px "Plus Jakarta Sans", sans-serif';
          octx.textAlign = 'center';
          octx.textBaseline = 'middle';
          octx.fillText(
            fitTextEllipsis(octx, (isEn ? 'Step ' : 'Paso ') + (stepIdx + 1) + ': ' + caption, vidW - 40),
            vidW / 2,
            vidH - 17
          );
        }

        return {
          dataUrl: off.toDataURL('image/jpeg', 0.8),
          durationSec: durationSec
        };
      }

      const frames = [];
      const transitions = pctx.steps.length - 1;
      const subSteps = transitions > 6 ? 4 : transitions > 3 ? 5 : 6;

      frames.push(
        captureVideoFrame(
          pctx.steps[0].bluePlayers,
          pctx.steps[0].redPlayers || pctx.redPlayers,
          pctx.steps[0].ball,
          0,
          1,
          1.3
        )
      );

      for (let s = 1; s < pctx.steps.length; s++) {
        const fromStep = pctx.steps[s - 1];
        const toStep = pctx.steps[s];
        for (let f = 1; f <= subSteps; f++) {
          if (frames.length >= 120) break;
          const frac = f / subSteps;
          const interp = computeInterpolatedState(fromStep, toStep, frac, pctx.redPlayers);
          const isLastOfStep = f === subSteps;
          const isLastStep = s === pctx.steps.length - 1;
          const durationSec = isLastOfStep ? (isLastStep ? 1.8 : 1.05) : 0.14;
          frames.push(captureVideoFrame(interp.players, interp.redPlayers, interp.ball, s, frac, durationSec));
        }
      }

      const script = buildPlayAudioScript(pctx, lang);
      const resp = await fetch('/api/plays/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pctx.name,
          script: script,
          lang: lang,
          includeAudio: true,
          frames: frames
        })
      });

      if (!resp.ok) {
        let errMsg = 'No se pudo generar el video MP4 de la jugada';
        try {
          const errData = await resp.json();
          if (errData && typeof errData.error === 'string' && errData.error.trim()) {
            errMsg = errData.error.trim();
          }
        } catch {
          // keep default
        }
        showToast(errMsg);
        return;
      }

      const hasAudio = resp.headers.get('X-Video-Has-Audio') === '1';
      const blob = await resp.blob();
      if (!blob || blob.size === 0) {
        showToast('El servidor devolvió un archivo de video vacío');
        return;
      }

      downloadBlob(blob, slugifyName(pctx.name) + '-video.mp4');
      showToast(
        'Video MP4 descargado' +
          (hasAudio ? ' con voz' : '') +
          ' (' +
          Math.max(1, Math.round(blob.size / 1024)) +
          ' KB)'
      );
    } catch {
      showToast('No se pudo conectar para generar el video MP4');
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = wasDisabled;
        triggerBtn.textContent = originalLabel;
      }
    }
  }

  function exportTrainingSessionPdf(selectedPlays, sessionMeta, triggerBtn) {
    if (!Array.isArray(selectedPlays) || selectedPlays.length === 0) {
      showToast('Seleccioná al menos 1 jugada en el Playbook para armar la hoja');
      return;
    }

    const state = getState();
    const sportMeta = getSportMeta(state.sport || 'rugby');
    const clubName = (state.clubName || '').trim();
    const title = String((sessionMeta && sessionMeta.title) || 'Hoja de Entrenamiento').trim() || 'Hoja de Entrenamiento';
    const focus = String((sessionMeta && sessionMeta.focus) || '').trim();
    const minutesPerDrill = Math.max(2, Math.min(90, Math.round(Number(sessionMeta && sessionMeta.minutesPerDrill) || 12)));
    const totalMinutes = selectedPlays.length * minutesPerDrill;

    const labelEl = triggerBtn ? triggerBtn.querySelector('span') || triggerBtn : null;
    const originalLabel = labelEl ? labelEl.textContent : '';
    if (triggerBtn) triggerBtn.disabled = true;
    if (labelEl) labelEl.textContent = 'Generando...';
    showToast('Generando Hoja de Entrenamiento PDF...');

    loadImageElement(state.clubLogo).then(function (logoImg) {
      setTimeout(function () {
        try {
          const PAGE_W = 1488;
          const PAGE_H = 2104;
          const MARGIN = 64;
          const CONTENT_W = PAGE_W - MARGIN * 2;
          const FOOTER_H = 58;
          const MAX_Y = PAGE_H - FOOTER_H - 18;
          const dateLabel = new Date().toLocaleDateString('es-AR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          });

          const pages = [];
          let g = null;
          let curY = 0;

          function startPage(isFirst) {
            const c = document.createElement('canvas');
            c.width = PAGE_W;
            c.height = PAGE_H;
            g = c.getContext('2d');
            g.fillStyle = '#FFFFFF';
            g.fillRect(0, 0, PAGE_W, PAGE_H);

            const headH = isFirst ? 156 : 86;
            const grad = g.createLinearGradient(0, 0, PAGE_W, 0);
            grad.addColorStop(0, '#0B1220');
            grad.addColorStop(1, '#16243D');
            g.fillStyle = grad;
            g.fillRect(0, 0, PAGE_W, headH);
            g.fillStyle = '#38BDF8';
            g.fillRect(0, headH - 4, PAGE_W, 4);

            let textX = MARGIN;
            if (logoImg) {
              const boxSize = isFirst ? 76 : 48;
              const boxY = Math.round((headH - 4 - boxSize) / 2);
              g.save();
              roundRect(g, MARGIN, boxY, boxSize, boxSize, 10);
              g.fillStyle = '#FFFFFF';
              g.fill();
              g.restore();
              const sc = Math.min((boxSize - 8) / logoImg.width, (boxSize - 8) / logoImg.height);
              const dw = logoImg.width * sc;
              const dh = logoImg.height * sc;
              g.drawImage(logoImg, MARGIN + (boxSize - dw) / 2, boxY + (boxSize - dh) / 2, dw, dh);
              textX = MARGIN + boxSize + 18;
            }

            if (isFirst) {
              g.fillStyle = '#7DD3FC';
              g.font = '700 15px "JetBrains Mono", monospace';
              g.textAlign = 'left';
              g.textBaseline = 'top';
              g.fillText(
                (clubName ? clubName.toUpperCase() + ' · ' : '') + sportMeta.name.toUpperCase() + ' · ' + dateLabel,
                textX,
                30
              );
              g.fillStyle = '#F8FAFC';
              g.font = '700 42px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
              g.fillText(fitTextEllipsis(g, title, CONTENT_W - 280), textX, 56);

              g.fillStyle = '#CBD5E1';
              g.font = '500 18px "Plus Jakarta Sans", sans-serif';
              g.fillText(
                fitTextEllipsis(
                  g,
                  focus ? 'Foco: ' + focus : 'Secuencia planificada de bloques tácticos',
                  CONTENT_W - 280
                ),
                textX,
                110
              );

              // Right total duration badge
              const badgeW = 200;
              g.save();
              roundRect(g, PAGE_W - MARGIN - badgeW, 38, badgeW, 76, 12);
              g.fillStyle = 'rgba(56, 189, 248, 0.14)';
              g.fill();
              g.strokeStyle = 'rgba(125, 211, 252, 0.45)';
              g.lineWidth = 1.5;
              g.stroke();
              g.fillStyle = '#BAE6FD';
              g.font = '600 13px "JetBrains Mono", monospace';
              g.textAlign = 'center';
              g.fillText('DURACIÓN TOTAL', PAGE_W - MARGIN - badgeW / 2, 54);
              g.fillStyle = '#F8FAFC';
              g.font = '700 32px "Barlow Condensed", sans-serif';
              g.fillText(totalMinutes + ' min · ' + selectedPlays.length + ' bloq.', PAGE_W - MARGIN - badgeW / 2, 76);
              g.restore();
            } else {
              g.fillStyle = '#F8FAFC';
              g.font = '700 24px "Barlow Condensed", sans-serif';
              g.textAlign = 'left';
              g.textBaseline = 'middle';
              g.fillText(fitTextEllipsis(g, title + ' (continuación)', CONTENT_W - 180), textX, 34);
              g.fillStyle = '#94A3B8';
              g.font = '500 14px "Plus Jakarta Sans", sans-serif';
              g.fillText((clubName ? clubName + ' · ' : '') + sportMeta.name + ' · ' + dateLabel, textX, 60);
            }

            pages.push(c);
            curY = headH + 28;
          }

          startPage(true);

          // Compact agenda summary table on page 1
          g.fillStyle = '#0F172A';
          g.font = '700 18px "Plus Jakarta Sans", sans-serif';
          g.textAlign = 'left';
          g.textBaseline = 'top';
          g.fillText('RESUMEN DE LA SESIÓN', MARGIN, curY);
          curY += 30;

          const rowH = 34;
          selectedPlays.forEach(function (rawPlay, idx) {
            const pctx = normalizePlayContext(rawPlay);
            g.save();
            g.fillStyle = idx % 2 === 0 ? '#F8FAFC' : '#FFFFFF';
            g.fillRect(MARGIN, curY, CONTENT_W, rowH);
            g.strokeStyle = '#E2E8F0';
            g.lineWidth = 1;
            g.strokeRect(MARGIN, curY, CONTENT_W, rowH);
            g.fillStyle = '#0F172A';
            g.font = '700 14px "JetBrains Mono", monospace';
            g.textBaseline = 'middle';
            g.fillText(String(idx + 1).padStart(2, '0'), MARGIN + 12, curY + rowH / 2);

            g.font = '600 15px "Plus Jakarta Sans", sans-serif';
            g.fillText(fitTextEllipsis(g, pctx.name, CONTENT_W - 360), MARGIN + 52, curY + rowH / 2);

            const folderTxt = rawPlay && rawPlay.folder ? String(rawPlay.folder).trim() : '';
            const metaTxt =
              (folderTxt ? folderTxt + ' · ' : '') +
              (pctx.phase === 'defense' ? 'Defensa' : 'Ataque') +
              ' · ' +
              pctx.steps.length +
              (pctx.steps.length === 1 ? ' paso' : ' pasos');
            g.fillStyle = '#64748B';
            g.font = '500 13.5px "Plus Jakarta Sans", sans-serif';
            g.textAlign = 'right';
            g.fillText(fitTextEllipsis(g, metaTxt, 230), PAGE_W - MARGIN - 88, curY + rowH / 2);

            g.fillStyle = '#0369A1';
            g.font = '700 14px "JetBrains Mono", monospace';
            g.fillText(minutesPerDrill + ' min', PAGE_W - MARGIN - 12, curY + rowH / 2);
            g.restore();
            curY += rowH;
          });

          curY += 28;

          // Drill cards with compact pitch diagram(s)
          selectedPlays.forEach(function (rawPlay, idx) {
            const pctx = normalizePlayContext(rawPlay);
            const steps = pctx.steps;
            const showTwo = steps.length >= 2;
            const pad = 18;
            const innerW = CONTENT_W - pad * 2;
            const diagramGap = 20;
            const diagW = showTwo ? Math.floor((innerW - diagramGap) / 2) : Math.round(innerW * 0.54);
            const diagScale = diagW / W;
            const diagH = Math.round(H * diagScale);

            g.font = '400 16px "Plus Jakarta Sans", sans-serif';
            const noteLines = pctx.notes ? wrapTextLines(g, pctx.notes, innerW).slice(0, 3) : [];
            const notesH = noteLines.length > 0 ? noteLines.length * 22 + 10 : 0;
            const cardH = 66 + diagH + 34 + notesH;

            if (curY + cardH > MAX_Y) {
              startPage(false);
            }

            g.save();
            roundRect(g, MARGIN, curY, CONTENT_W, cardH, 12);
            g.fillStyle = '#FFFFFF';
            g.fill();
            g.strokeStyle = '#CBD5E1';
            g.lineWidth = 1.4;
            g.stroke();

            // Left accent stripe
            g.beginPath();
            g.rect(MARGIN, curY, 6, cardH);
            g.fillStyle = pctx.phase === 'defense' ? '#E11D48' : '#0284C7';
            g.fill();
            g.restore();

            // Card header
            g.fillStyle = '#0F172A';
            g.font = '700 22px "Plus Jakarta Sans", sans-serif';
            g.textAlign = 'left';
            g.textBaseline = 'top';
            g.fillText(
              fitTextEllipsis(g, idx + 1 + '. ' + pctx.name, CONTENT_W - 220),
              MARGIN + pad + 4,
              curY + 14
            );

            const isEnPdf = getLang() === 'en';
            const tagsArr = Array.isArray(rawPlay && rawPlay.tags) ? rawPlay.tags.filter(Boolean) : [];
            const metaLine =
              (rawPlay && rawPlay.folder ? (isEnPdf ? 'Folder: ' : 'Carpeta: ') + rawPlay.folder + ' · ' : '') +
              (isEnPdf
                ? pctx.phase === 'defense'
                  ? 'Defense'
                  : 'Attack'
                : pctx.phase === 'defense'
                  ? 'Defensa'
                  : 'Ataque') +
              ' · ' +
              steps.length +
              (isEnPdf ? (steps.length === 1 ? ' step' : ' steps') : steps.length === 1 ? ' paso' : ' pasos') +
              (tagsArr.length > 0 ? ' · #' + tagsArr.slice(0, 4).join(' #') : '');
            g.fillStyle = '#64748B';
            g.font = '500 13.5px "Plus Jakarta Sans", sans-serif';
            g.fillText(fitTextEllipsis(g, metaLine, CONTENT_W - 220), MARGIN + pad + 4, curY + 42);

            g.fillStyle = '#0369A1';
            g.font = '700 16px "JetBrains Mono", monospace';
            g.textAlign = 'right';
            g.fillText(minutesPerDrill + ' min', PAGE_W - MARGIN - pad, curY + 20);

            const dy = curY + 68;
            const diagIndices = showTwo ? [0, steps.length - 1] : [0];
            diagIndices.forEach(function (stIdx, col) {
              const dx = showTwo
                ? MARGIN + pad + col * (diagW + diagramGap)
                : MARGIN + Math.round((CONTENT_W - diagW) / 2);
              const st = steps[stIdx];
              g.save();
              roundRect(g, dx, dy, diagW, diagH, 8);
              g.clip();
              drawPitchScene(g, {
                exportMode: true,
                playContext: pctx,
                offsetX: dx,
                offsetY: dy,
                scale: diagScale,
                overridePlayers: st.bluePlayers,
                overrideReds: st.redPlayers || pctx.redPlayers,
                overrideBall: st.ball,
                overrideStrokes: st.strokes || [],
                overrideStepIndex: stIdx,
                overrideFrac: 1
              });
              g.restore();

              g.save();
              roundRect(g, dx, dy, diagW, diagH, 8);
              g.strokeStyle = '#CBD5E1';
              g.lineWidth = 1;
              g.stroke();
              g.restore();

              g.fillStyle = '#475569';
              g.font = '600 12.5px "Plus Jakarta Sans", sans-serif';
              g.textAlign = 'center';
              g.textBaseline = 'top';
              const stepCap =
                (showTwo
                  ? col === 0
                    ? isEnPdf
                      ? 'Start: '
                      : 'Inicio: '
                    : isEnPdf
                      ? 'Finish (Step ' + (stIdx + 1) + '): '
                      : 'Final (Paso ' + (stIdx + 1) + '): '
                  : isEnPdf
                    ? 'Diagram: '
                    : 'Esquema: ') + (st.text || (isEnPdf ? 'Step ' : 'Paso ') + (stIdx + 1));
              g.fillText(fitTextEllipsis(g, stepCap, diagW), dx + diagW / 2, dy + diagH + 6);
            });

            if (noteLines.length > 0) {
              let ny = dy + diagH + 28;
              g.fillStyle = '#334155';
              g.font = '400 15.5px "Plus Jakarta Sans", sans-serif';
              g.textAlign = 'left';
              g.textBaseline = 'top';
              noteLines.forEach(function (line) {
                g.fillText(line, MARGIN + pad + 4, ny);
                ny += 21;
              });
            }

            curY += cardH + 20;
          });

          const isEnSession = getLang() === 'en';
          const jpegPages = pages.map(function (c, i) {
            const pg = c.getContext('2d');
            pg.strokeStyle = '#E2E8F0';
            pg.lineWidth = 1.2;
            pg.beginPath();
            pg.moveTo(MARGIN, PAGE_H - FOOTER_H);
            pg.lineTo(PAGE_W - MARGIN, PAGE_H - FOOTER_H);
            pg.stroke();
            pg.fillStyle = '#64748B';
            pg.font = '500 14px "Plus Jakarta Sans", sans-serif';
            pg.textAlign = 'left';
            pg.textBaseline = 'middle';
            pg.fillText(
              (clubName ? clubName + ' · ' : '') +
                (isEnSession ? 'Táctika · Training Session Sheet' : 'Táctika · Hoja de Entrenamiento'),
              MARGIN,
              PAGE_H - FOOTER_H / 2
            );
            pg.textAlign = 'right';
            pg.font = '600 14px "JetBrains Mono", monospace';
            pg.fillText(
              isEnSession
                ? 'Page ' + (i + 1) + ' of ' + pages.length
                : 'Página ' + (i + 1) + ' de ' + pages.length,
              PAGE_W - MARGIN,
              PAGE_H - FOOTER_H / 2
            );
            return dataUrlToUint8Array(c.toDataURL('image/jpeg', 0.89));
          });

          const pdfBlob = buildPdfFromJpegPages(jpegPages, PAGE_W, PAGE_H);
          downloadBlob(pdfBlob, slugifyName(title) + (isEnSession ? '-session.pdf' : '-sesion.pdf'));
          showToast(
            isEnSession
              ? 'Training sheet downloaded (' + pages.length + (pages.length === 1 ? ' page)' : ' pages)')
              : 'Hoja de entrenamiento descargada (' + pages.length + (pages.length === 1 ? ' página)' : ' páginas)')
          );
        } catch {
          showToast('No se pudo generar la hoja de entrenamiento PDF');
        } finally {
          if (triggerBtn) triggerBtn.disabled = false;
          if (labelEl) labelEl.textContent = originalLabel;
        }
      }, 40);
    });
  }

  return {
    slugifyName,
    exportPlaySequenceAsPng,
    exportPlaySequenceAsGif,
    exportPlaybookAsGif,
    exportPlaybookAsPdf,
    exportPlayAsAudio,
    exportPlayAsVideo,
    exportTrainingSessionPdf
  };
}
