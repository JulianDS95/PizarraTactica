import { getLang } from './i18n.js';

const STORAGE_ROSTER_KEY = 'tactika_master_roster_v1';
const STORAGE_CUSTOM_DIVISIONS_KEY = 'tactika_custom_divisions_v1';
const STORAGE_GYM_ROUTINES_KEY = 'tactika_gym_routines_v1';
const STORAGE_MATCHES_KEY = 'tactika_team_matches_v1';
const STORAGE_STAT_SCHEMAS_KEY = 'tactika_stat_schemas_v1';

export const SPORT_STATS_SCHEMA = {
  rugby: [
    { key: 'minutes', label: 'Minutos' },
    { key: 'tries', label: 'Tries' },
    { key: 'tackles', label: 'Tackles' },
    { key: 'meters', label: 'Metros' },
    { key: 'conversions', label: 'Conv./Pen.' },
    { key: 'turnovers', label: 'Recuperos' },
    { key: 'penalties', label: 'Penales' },
    { key: 'cards', label: 'Tarjetas' }
  ],
  football: [
    { key: 'minutes', label: 'Minutos' },
    { key: 'goals', label: 'Goles' },
    { key: 'assists', label: 'Asistencias' },
    { key: 'shots', label: 'Remates' },
    { key: 'tackles', label: 'Recuperos' },
    { key: 'yellows', label: 'Amarillas' },
    { key: 'reds', label: 'Rojas' }
  ],
  futsal: [
    { key: 'minutes', label: 'Minutos' },
    { key: 'goals', label: 'Goles' },
    { key: 'assists', label: 'Asistencias' },
    { key: 'shots', label: 'Remates' },
    { key: 'steals', label: 'Robos' },
    { key: 'fouls', label: 'Faltas' }
  ],
  basketball: [
    { key: 'minutes', label: 'Minutos' },
    { key: 'points', label: 'Puntos' },
    { key: 'rebounds', label: 'Rebotes' },
    { key: 'assists', label: 'Asistencias' },
    { key: 'steals', label: 'Robos' },
    { key: 'blocks', label: 'Tapones' },
    { key: 'turnovers', label: 'Pérdidas' }
  ],
  volleyball: [
    { key: 'sets', label: 'Sets' },
    { key: 'points', label: 'Puntos' },
    { key: 'aces', label: 'Aces' },
    { key: 'blocks', label: 'Bloqueos' },
    { key: 'digs', label: 'Defensas' },
    { key: 'errors', label: 'Errores' }
  ],
  hockey: [
    { key: 'minutes', label: 'Minutos' },
    { key: 'goals', label: 'Goles' },
    { key: 'assists', label: 'Asistencias' },
    { key: 'corners', label: 'Córners' },
    { key: 'tackles', label: 'Quites' },
    { key: 'cards', label: 'Tarjetas' }
  ],
  handball: [
    { key: 'minutes', label: 'Minutos' },
    { key: 'goals', label: 'Goles' },
    { key: 'assists', label: 'Asistencias' },
    { key: 'steals', label: 'Recuperos' },
    { key: 'saves', label: 'Atajadas' },
    { key: 'exclusions', label: '2 min' }
  ]
};

export const DEFAULT_GYM_LIFTS = [
  { key: 'squat', label: 'Sentadilla', unit: 'kg' },
  { key: 'bench', label: 'Press Banca', unit: 'kg' },
  { key: 'deadlift', label: 'Peso Muerto', unit: 'kg' },
  { key: 'clean', label: 'Cargada / Power Clean', unit: 'kg' },
  { key: 'hip_thrust', label: 'Hip Thrust', unit: 'kg' },
  { key: 'row', label: 'Remo con barra', unit: 'kg' },
  { key: 'ohp', label: 'Press Militar', unit: 'kg' },
  { key: 'pullup', label: 'Dominadas (+lastre)', unit: 'kg' }
];

const BODY_ZONES = [
  'Isquiotibial',
  'Cuádriceps',
  'Gemelo / Sóleo',
  'Tobillo',
  'Rodilla',
  'Cadera / Aductor',
  'Espalda / Lumbar',
  'Hombro',
  'Cuello / Cervical',
  'Codo / Brazo',
  'Mano / Muñeca',
  'Cabeza / Golpe',
  'Otra zona'
];

const MEDICAL_STATUS_OPTIONS = [
  { id: 'fit', label: 'Apto / Disponible', cls: 'is-fit' },
  { id: 'modified', label: 'Con molestia / Diferenciado', cls: 'is-modified' },
  { id: 'injured', label: 'Lesionado', cls: 'is-injured' },
  { id: 'unavailable', label: 'Baja temporal', cls: 'is-unavailable' }
];

const CSV_HEADERS = ['Nombre', 'Apellido'];

function splitPlayerName(fullName) {
  const clean = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!clean) return ['', ''];
  const parts = clean.split(' ');
  if (parts.length === 1) return [parts[0], ''];
  const last = parts.pop();
  return [parts.join(' '), last];
}

function uid(prefix) {
  return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8) + '_' + Date.now().toString(36);
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
  if (!m) return String(iso);
  return m[3] + '/' + m[2] + '/' + m[1];
}

function calcAge(birthIso) {
  if (!birthIso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthIso));
  if (!m) return '';
  const now = new Date();
  const by = Number(m[1]);
  const bm = Number(m[2]) - 1;
  const bd = Number(m[3]);
  let age = now.getFullYear() - by;
  if (now.getMonth() < bm || (now.getMonth() === bm && now.getDate() < bd)) {
    age -= 1;
  }
  return age >= 0 && age <= 100 ? age + ' años' : '';
}

function medicalClearanceState(expiryIso) {
  if (!expiryIso) return { status: 'missing', label: 'Sin cargar' };
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(expiryIso));
  if (!m) return { status: 'ok', label: String(expiryIso) };
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const diffDays = Math.ceil((target.getTime() - Date.now()) / 86400000);
  if (diffDays < 0) return { status: 'expired', label: 'Vencido (' + formatDateShort(expiryIso) + ')' };
  if (diffDays <= 30) return { status: 'soon', label: 'Por vencer (' + diffDays + ' d)' };
  return { status: 'ok', label: 'Vigente (' + formatDateShort(expiryIso) + ')' };
}

function sanitizePhoneForWa(raw) {
  let digits = String(raw || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('54') && digits.length === 12 && digits[2] !== '9') {
    digits = '549' + digits.slice(2);
  }
  return digits.length >= 8 ? digits : '';
}

function buildWhatsAppUrl(phoneRaw, text) {
  const phone = sanitizePhoneForWa(phoneRaw);
  let safeText = String(text || '');
  if (safeText.length > 3600) {
    safeText = safeText.slice(0, 3560) + '\n…(mensaje acortado)';
  }
  const params = [];
  if (phone) params.push('phone=' + encodeURIComponent(phone));
  if (safeText) params.push('text=' + encodeURIComponent(safeText));
  return 'https://api.whatsapp.com/send' + (params.length ? '?' + params.join('&') : '');
}

function escapeCsvCell(val) {
  const s = String(val === undefined || val === null ? '' : val);
  if (/[;"\n\r,]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function parseCsvRows(text) {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delim = semiCount > commaCount ? ';' : ',';

  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function normalizeHeader(h) {
  return String(h || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function compressPhoto4x4(file) {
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
        const size = 128;
        const off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        const g = off.getContext('2d');
        g.fillStyle = '#0F172A';
        g.fillRect(0, 0, size, size);

        const iw = img.width || size;
        const ih = img.height || size;
        const minSide = Math.min(iw, ih);
        const sx = Math.max(0, Math.round((iw - minSide) / 2));
        // Slight top bias for 4x4 portrait framing so faces aren't cut off
        const sy = Math.max(0, Math.round((ih - minSide) * 0.22));
        g.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const qualities = [0.76, 0.62, 0.5, 0.38, 0.26];
        for (let i = 0; i < qualities.length; i++) {
          const candidate = off.toDataURL('image/jpeg', qualities[i]);
          if (candidate.length <= 11500) {
            resolve(candidate);
            return;
          }
        }
        // Fallback smaller canvas so it always fits matchday & cloud limits
        const small = document.createElement('canvas');
        small.width = 96;
        small.height = 96;
        const sg = small.getContext('2d');
        sg.drawImage(off, 0, 0, 96, 96);
        resolve(small.toDataURL('image/jpeg', 0.52));
      };
      img.onerror = () => reject(new Error('No se pudo leer la imagen'));
      img.src = src;
    };
    reader.onerror = () => reject(new Error('No se pudo abrir el archivo'));
    reader.readAsDataURL(file);
  });
}

function buildEmptyPlayer(sport, divisionId, partial) {
  const p = partial || {};
  return {
    id: p.id || uid('plr'),
    sport: sport || 'rugby',
    divisionId: p.divisionId || divisionId || 'primera',
    name: String(p.name || '').trim().slice(0, 60),
    nickname: String(p.nickname || '').trim().slice(0, 30),
    dni: String(p.dni || '').trim().slice(0, 24),
    birthDate: String(p.birthDate || '').trim().slice(0, 12),
    position: String(p.position || '').trim().slice(0, 36),
    secondaryPosition: String(p.secondaryPosition || '').trim().slice(0, 36),
    dorsal: String(p.dorsal || '').trim().slice(0, 4),
    heightCm: p.heightCm !== undefined ? String(p.heightCm).trim().slice(0, 6) : '',
    weightKg: p.weightKg !== undefined ? String(p.weightKg).trim().slice(0, 6) : '',
    dominantSide: String(p.dominantSide || '').trim().slice(0, 24),
    email: String(p.email || '').trim().slice(0, 100),
    phone: String(p.phone || '').trim().slice(0, 32),
    emergencyContact: String(p.emergencyContact || '').trim().slice(0, 80),
    notes: String(p.notes || '').trim().slice(0, 400),
    photoData:
      typeof p.photoData === 'string' && p.photoData.startsWith('data:image/') && p.photoData.length <= 12000
        ? p.photoData
        : '',
    medical: {
      status: MEDICAL_STATUS_OPTIONS.some((o) => o.id === (p.medical && p.medical.status))
        ? p.medical.status
        : 'fit',
      clearanceExpiry: String((p.medical && p.medical.clearanceExpiry) || '').trim().slice(0, 12),
      bloodType: String((p.medical && p.medical.bloodType) || '').trim().slice(0, 8),
      insurance: String((p.medical && p.medical.insurance) || '').trim().slice(0, 64),
      allergies: String((p.medical && p.medical.allergies) || '').trim().slice(0, 160),
      injuries: Array.isArray(p.medical && p.medical.injuries) ? p.medical.injuries : []
    },
    attendance: Array.isArray(p.attendance) ? p.attendance : [],
    gymMaxes: Array.isArray(p.gymMaxes) ? p.gymMaxes : [],
    matchLogs: Array.isArray(p.matchLogs) ? p.matchLogs : [],
    customStatDefs: Array.isArray(p.customStatDefs)
      ? p.customStatDefs
          .filter((d) => d && d.key && d.label)
          .slice(0, 20)
          .map((d) => ({
            key: String(d.key).slice(0, 32),
            label: String(d.label).trim().slice(0, 36)
          }))
      : [],
    hiddenStatKeys: Array.isArray(p.hiddenStatKeys)
      ? [...new Set(p.hiddenStatKeys.filter((k) => typeof k === 'string' && k.trim()).map((k) => k.trim().slice(0, 32)))].slice(0, 20)
      : [],
    statLabelOverrides: (() => {
      const src = p.statLabelOverrides && typeof p.statLabelOverrides === 'object' ? p.statLabelOverrides : {};
      const out = {};
      Object.keys(src).slice(0, 30).forEach((k) => {
        const v = String(src[k] || '').trim().slice(0, 36);
        if (k && v) out[k.slice(0, 32)] = v;
      });
      return out;
    })(),
    customFields: (() => {
      const src = p.customFields && typeof p.customFields === 'object' ? p.customFields : {};
      const cleanList = (arr) =>
        Array.isArray(arr)
          ? arr
              .filter((x) => x && String(x.label || '').trim())
              .slice(0, 30)
              .map((x) => ({
                id: String(x.id || uid('cf')),
                label: String(x.label || '').trim().slice(0, 48),
                value: String(x.value || '').trim().slice(0, 200)
              }))
          : [];
      return {
        basic: cleanList(src.basic),
        attendance: cleanList(src.attendance),
        medical: cleanList(src.medical),
        gym: cleanList(src.gym),
        stats: cleanList(src.stats)
      };
    })(),
    updatedAt: p.updatedAt || new Date().toISOString()
  };
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Pure-JS Canvas -> PDF 1.4 builder (zero external deps, matches exporters.js)
function dataUrlToBytes(dataUrl) {
  const idx = dataUrl.indexOf(',');
  const b64 = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function buildPdfBlobFromJpegs(jpegPages, imgWidth, imgHeight) {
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

  pushText('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const totalPages = jpegPages.length;
  const totalObjects = 2 + totalPages * 3;
  const offsets = new Array(totalObjects + 1).fill(0);
  const pageIds = [];
  for (let i = 0; i < totalPages; i++) {
    pageIds.push(3 + i * 3 + 2);
  }

  offsets[1] = byteOffset;
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = byteOffset;
  pushText(
    '2 0 obj\n<< /Type /Pages /Kids [' +
      pageIds.map((id) => id + ' 0 R').join(' ') +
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

    const streamText = 'q\n' + ptW.toFixed(2) + ' 0 0 ' + ptH.toFixed(2) + ' 0 0 cm\n/Im1 Do\nQ\n';
    const streamBytes = encoder.encode(streamText);
    offsets[contentId] = byteOffset;
    pushText(contentId + ' 0 obj\n<< /Length ' + streamBytes.length + ' >>\nstream\n');
    pushBytes(streamBytes);
    pushText('\nendstream\nendobj\n');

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
    pushText(String(offsets[id]).padStart(10, '0') + ' 00000 n \n');
  }
  pushText(
    'trailer\n<< /Size ' + (totalObjects + 1) + ' /Root 1 0 R >>\nstartxref\n' + xrefOffset + '\n%%EOF\n'
  );

  return new Blob(chunks, { type: 'application/pdf' });
}

function wrapCanvasText(g, text, maxW) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (g.measureText(test).width > maxW && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

// ---------- Public Custom Divisions & Roster Helpers ----------

export function loadCustomDivisionsMap() {
  return loadJson(STORAGE_CUSTOM_DIVISIONS_KEY, {});
}

export function saveCustomDivisionsMap(map) {
  return saveJson(STORAGE_CUSTOM_DIVISIONS_KEY, map || {});
}

export function createSquadRosterModule(deps) {
  let rosterBySport = loadJson(STORAGE_ROSTER_KEY, {});
  let gymRoutines = loadJson(STORAGE_GYM_ROUTINES_KEY, []);
  if (!Array.isArray(gymRoutines)) gymRoutines = [];
  let teamMatches = loadJson(STORAGE_MATCHES_KEY, []);
  if (!Array.isArray(teamMatches)) teamMatches = [];
  let statSchemasBySport = loadJson(STORAGE_STAT_SCHEMAS_KEY, {});
  if (!statSchemasBySport || typeof statSchemasBySport !== 'object') statSchemasBySport = {};

  let currentModalTab = 'roster'; // 'roster' | 'attendance' | 'matches' | 'gym' | 'send'
  let filterDivision = 'all';
  let searchQuery = '';
  let activePlayerId = null;
  let activeProfileTab = 'basic'; // 'basic' | 'attendance' | 'medical' | 'gym' | 'stats'
  let activeRoutineId = null;
  let activeMatchId = null;
  let matchesFilterDiv = 'all';
  let editingMatchLogId = null;
  let statsVenueFilter = 'all';
  let statsSearchFilter = '';
  let pendingDeletePlayerId = null;
  let pendingDeleteRoutineId = null;
  let pendingDeleteMatchId = null;

  // Cache DOM refs lazily
  const teamWorkspaceView = document.getElementById('teamWorkspaceView');
  const rosterModalTitle = document.getElementById('squadRosterModalTitle');
  const rosterModalTabs = document.getElementById('squadRosterTabs');
  const rosterTabPaneRoster = document.getElementById('rosterTabPaneRoster');
  const rosterTabPaneAttendance = document.getElementById('rosterTabPaneAttendance');
  const rosterTabPaneGym = document.getElementById('rosterTabPaneGym');
  const btnTeamAddGroup = document.getElementById('btnTeamAddGroup');
  const teamNewGroupForm = document.getElementById('teamNewGroupForm');
  const teamNewGroupInput = document.getElementById('teamNewGroupInput');
  const btnTeamCancelGroup = document.getElementById('btnTeamCancelGroup');

  function isTeamViewOpen() {
    return Boolean(teamWorkspaceView && !teamWorkspaceView.classList.contains('is-hidden'));
  }

  // Roster pane refs
  const rosterSearchInput = document.getElementById('rosterSearchInput');
  const rosterDivisionFilter = document.getElementById('rosterDivisionFilter');
  const rosterCountBadge = document.getElementById('rosterCountBadge');
  const rosterTableBody = document.getElementById('rosterTableBody');
  const btnRosterAddPlayer = document.getElementById('btnRosterAddPlayer');
  const btnRosterExportCsv = document.getElementById('btnRosterExportCsv');
  const btnRosterImportCsv = document.getElementById('btnRosterImportCsv');
  const btnRosterSyncForms = document.getElementById('btnRosterSyncForms');
  const rosterCsvFileInput = document.getElementById('rosterCsvFileInput');

  // Bulk send pane refs
  const rosterTabPaneSend = document.getElementById('rosterTabPaneSend');
  const bulkSendTypeSelect = document.getElementById('bulkSendTypeSelect');
  const bulkSendDivSelect = document.getElementById('bulkSendDivSelect');
  const bulkSendRoutineWrap = document.getElementById('bulkSendRoutineWrap');
  const bulkSendRoutineSelect = document.getElementById('bulkSendRoutineSelect');
  const bulkSendNoteInput = document.getElementById('bulkSendNoteInput');
  const btnBulkPrepare = document.getElementById('btnBulkPrepare');
  const btnBulkSendEmail = document.getElementById('btnBulkSendEmail');
  const btnBulkCopyAll = document.getElementById('btnBulkCopyAll');
  const btnBulkWhatsAppGroup = document.getElementById('btnBulkWhatsAppGroup');
  const btnBulkDownloadPdf = document.getElementById('btnBulkDownloadPdf');
  const bulkSendStatus = document.getElementById('bulkSendStatus');
  const bulkSendPreview = document.getElementById('bulkSendPreview');
  const bulkSendCountBadge = document.getElementById('bulkSendCountBadge');
  const bulkSendQueueList = document.getElementById('bulkSendQueueList');

  // Matches pane refs
  const rosterTabPaneMatches = document.getElementById('rosterTabPaneMatches');
  const matchesDivFilter = document.getElementById('matchesDivFilter');
  const btnMatchNew = document.getElementById('btnMatchNew');
  const matchesCountBadge = document.getElementById('matchesCountBadge');
  const matchesSchemaHost = document.getElementById('matchesSchemaHost');
  const matchesList = document.getElementById('matchesList');
  const matchEditorHost = document.getElementById('matchEditorHost');

  // Attendance pane refs
  const attDateInput = document.getElementById('attDateInput');
  const attTypeSelect = document.getElementById('attTypeSelect');
  const attDivisionSelect = document.getElementById('attDivisionSelect');
  const attBulkList = document.getElementById('attBulkList');
  const btnAttSaveBulk = document.getElementById('btnAttSaveBulk');
  const btnAttMarkAllPresent = document.getElementById('btnAttMarkAllPresent');

  // Gym pane refs
  const gymRoutineList = document.getElementById('gymRoutineList');
  const btnGymNewRoutine = document.getElementById('btnGymNewRoutine');
  const gymRoutineEditor = document.getElementById('gymRoutineEditor');
  const gymRoutineTitleInput = document.getElementById('gymRoutineTitleInput');
  const gymRoutineDivSelect = document.getElementById('gymRoutineDivSelect');
  const gymRoutineFocusInput = document.getElementById('gymRoutineFocusInput');
  const gymRoutineDateInput = document.getElementById('gymRoutineDateInput');
  const gymRoutineNotesInput = document.getElementById('gymRoutineNotesInput');
  const gymExercisesBody = document.getElementById('gymExercisesBody');
  const btnGymAddExercise = document.getElementById('btnGymAddExercise');
  const gymAttachInput = document.getElementById('gymAttachInput');
  const gymAttachLabel = document.getElementById('gymAttachLabel');
  const btnGymAttachClear = document.getElementById('btnGymAttachClear');
  const btnGymSaveRoutine = document.getElementById('btnGymSaveRoutine');
  const btnGymDeleteRoutine = document.getElementById('btnGymDeleteRoutine');
  const btnGymDownloadPdf = document.getElementById('btnGymDownloadPdf');
  const btnGymSendEmail = document.getElementById('btnGymSendEmail');
  const btnGymSendWhatsApp = document.getElementById('btnGymSendWhatsApp');
  const btnGymCopyMsg = document.getElementById('btnGymCopyMsg');

  // Player Profile modal refs
  const profileModal = document.getElementById('playerProfileModal');
  const btnCloseProfileModal = document.getElementById('btnClosePlayerProfileModal');
  const profileAvatarImg = document.getElementById('profileAvatarImg');
  const profileAvatarFallback = document.getElementById('profileAvatarFallback');
  const btnProfileUploadPhoto = document.getElementById('btnProfileUploadPhoto');
  const btnProfileRemovePhoto = document.getElementById('btnProfileRemovePhoto');
  const profilePhotoFileInput = document.getElementById('profilePhotoFileInput');
  const profileHeaderName = document.getElementById('profileHeaderName');
  const profileHeaderMeta = document.getElementById('profileHeaderMeta');
  const profileStatusChip = document.getElementById('profileStatusChip');
  const profileTabs = document.getElementById('playerProfileTabs');
  const profilePaneBasic = document.getElementById('profilePaneBasic');
  const profilePaneAttendance = document.getElementById('profilePaneAttendance');
  const profilePaneMedical = document.getElementById('profilePaneMedical');
  const profilePaneGym = document.getElementById('profilePaneGym');
  const profilePaneStats = document.getElementById('profilePaneStats');
  const btnProfileSave = document.getElementById('btnProfileSave');
  const btnProfileDelete = document.getElementById('btnProfileDelete');
  const btnProfileCopySelfLink = document.getElementById('btnProfileCopySelfLink');
  const btnProfileSendSelfWa = document.getElementById('btnProfileSendSelfWa');

  let bulkStatusDraft = {};
  let hasAutoSyncedForms = false;

  function getSport() {
    return (deps && typeof deps.getActiveSport === 'function' ? deps.getActiveSport() : 'rugby') || 'rugby';
  }

  function getDivisions(sportId) {
    const sp = sportId || getSport();
    if (deps && typeof deps.getDivisions === 'function') {
      return deps.getDivisions(sp) || [];
    }
    return [{ id: 'primera', label: 'Primera', badge: 'PRIMERA' }];
  }

  function getDivisionLabel(sportId, divId) {
    const list = getDivisions(sportId);
    const found = list.find((d) => d.id === divId);
    return found ? found.label : divId || 'Primera';
  }

  function getPlayers(sportId) {
    const sp = sportId || getSport();
    if (!Array.isArray(rosterBySport[sp])) {
      rosterBySport[sp] = [];
    }
    return rosterBySport[sp];
  }

  function getPlayerById(id, sportId) {
    const list = getPlayers(sportId);
    return list.find((p) => p.id === id) || null;
  }

  function findPlayerByName(name, sportId) {
    const q = String(name || '').trim().toLowerCase();
    if (!q) return null;
    const list = getPlayers(sportId);
    return (
      list.find((p) => p.name.toLowerCase() === q) ||
      list.find((p) => (p.nickname || '').toLowerCase() === q) ||
      null
    );
  }

  function searchPlayers(queryStr, sportId, divisionOpt) {
    const q = String(queryStr || '').trim().toLowerCase();
    let list = getPlayers(sportId).slice();
    if (divisionOpt && divisionOpt !== 'all') {
      // Prioritize same division first while keeping all players searchable
      list.sort((a, b) => {
        const am = a.divisionId === divisionOpt ? 0 : 1;
        const bm = b.divisionId === divisionOpt ? 0 : 1;
        if (am !== bm) return am - bm;
        return a.name.localeCompare(b.name);
      });
    } else {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    if (!q) return list.slice(0, 12);
    return list
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.nickname || '').toLowerCase().includes(q) ||
          (p.dorsal || '').toLowerCase() === q ||
          (p.position || '').toLowerCase().includes(q)
      )
      .slice(0, 10);
  }

  function persistRoster() {
    saveJson(STORAGE_ROSTER_KEY, rosterBySport);
  }

  function persistRoutines() {
    saveJson(STORAGE_GYM_ROUTINES_KEY, gymRoutines);
  }

  function notifyToast(msg) {
    if (deps && typeof deps.showToast === 'function') deps.showToast(msg);
  }

  function getClubBrand() {
    return (deps && typeof deps.getClubBrand === 'function' ? deps.getClubBrand() : { clubName: '', clubLogo: '' }) || {};
  }

  function notifyRosterChanged(updatedPlayer) {
    persistRoster();
    if (deps && typeof deps.onRosterPlayerUpdated === 'function' && updatedPlayer) {
      deps.onRosterPlayerUpdated(updatedPlayer);
    }
    if (deps && typeof deps.onRosterChanged === 'function') {
      deps.onRosterChanged();
    }
  }

  // ---------- CSV Export & Import ----------
  function exportRosterCsv() {
    const sp = getSport();
    const players = getPlayers(sp);
    const lines = [CSV_HEADERS.map(escapeCsvCell).join(';')];

    if (players.length > 0) {
      players.forEach((p) => {
        const [firstName, lastName] = splitPlayerName(p.name);
        lines.push([firstName, lastName].map(escapeCsvCell).join(';'));
      });
    } else {
      lines.push(['Ejemplo: Juan', 'Pérez'].map(escapeCsvCell).join(';'));
    }

    // UTF-8 BOM so Excel opens accents & ñ perfectly
    const csvBlob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const filename = 'plantel-' + sp + '.csv';
    downloadBlob(csvBlob, filename);
    notifyToast(
      players.length > 0
        ? 'Plantilla exportada (' + players.length + ' jugadores: Nombre y Apellido)'
        : 'Plantilla vacía descargada — completá Nombre y Apellido e importala'
    );
  }

  function importRosterCsvFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = String((evt.target && evt.target.result) || '');
        const rows = parseCsvRows(text);
        if (rows.length < 2) {
          notifyToast('La plantilla está vacía o no tiene filas de jugadores');
          return;
        }
        const headers = rows[0].map(normalizeHeader);
        const colIdx = (aliases) => {
          for (let i = 0; i < aliases.length; i++) {
            const idx = headers.indexOf(normalizeHeader(aliases[i]));
            if (idx >= 0) return idx;
          }
          return -1;
        };

        const idxFirst = colIdx(['nombre', 'nombres', 'primer nombre', 'first name']);
        const idxLast = colIdx(['apellido', 'apellidos', 'last name', 'surname']);
        const idxFull = colIdx(['nombre completo', 'jugador', 'name', 'player']);
        if (idxFirst < 0 && idxFull < 0) {
          notifyToast('La plantilla debe tener las columnas "Nombre" y "Apellido"');
          return;
        }

        const idxNick = colIdx(['apodo', 'nickname']);
        const idxDni = colIdx(['dni/doc', 'dni', 'doc', 'documento']);
        const idxBirth = colIdx(['fecha de nacimiento', 'nacimiento', 'birth']);
        const idxDiv = colIdx(['division/grupo', 'division', 'grupo', 'categoria', 'category']);
        const idxPos = colIdx(['posicion principal', 'posicion', 'puesto', 'position']);
        const idxPos2 = colIdx(['posicion secundaria']);
        const idxDorsal = colIdx(['dorsal habitual', 'dorsal', 'numero', 'camiseta', '#']);
        const idxH = colIdx(['altura (cm)', 'altura', 'height']);
        const idxW = colIdx(['peso (kg)', 'peso', 'weight']);
        const idxSide = colIdx(['perfil habil', 'perfil', 'pie', 'mano']);
        const idxEmail = colIdx(['email', 'correo', 'mail']);
        const idxPhone = colIdx(['whatsapp/telefono', 'whatsapp', 'telefono', 'cel', 'phone']);
        const idxEmerg = colIdx(['contacto emergencia', 'emergencia']);
        const idxMedStatus = colIdx(['estado medico', 'estado']);
        const idxClearance = colIdx(['apto medico (venc.)', 'apto medico', 'vencimiento apto']);
        const idxBlood = colIdx(['grupo sanguineo', 'sangre']);
        const idxIns = colIdx(['obra social/seguro', 'obra social', 'seguro']);
        const idxAllergies = colIdx(['alergias/medicacion', 'alergias']);
        const idxNotes = colIdx(['notas', 'observaciones']);
        const liftCols = [
          { key: 'squat', label: 'Sentadilla', idx: colIdx(['sentadilla 1rm (kg)', 'sentadilla']) },
          { key: 'bench', label: 'Press Banca', idx: colIdx(['press banca 1rm (kg)', 'press banca']) },
          { key: 'deadlift', label: 'Peso Muerto', idx: colIdx(['peso muerto 1rm (kg)', 'peso muerto']) },
          { key: 'clean', label: 'Cargada / Power Clean', idx: colIdx(['cargada 1rm (kg)', 'cargada']) },
          { key: 'pullup', label: 'Dominadas (+lastre)', idx: colIdx(['dominadas (kg)', 'dominadas']) }
        ];

        const sp = getSport();
        const players = getPlayers(sp);
        let added = 0;
        let updated = 0;

        for (let r = 1; r < rows.length; r++) {
          const row = rows[r];
          const val = (i) => (i >= 0 && row[i] !== undefined ? String(row[i]).trim() : '');
          const firstPart = val(idxFirst);
          const lastPart = val(idxLast);
          const rawName =
            idxFirst >= 0 && idxLast >= 0
              ? [firstPart, lastPart].filter(Boolean).join(' ').trim()
              : val(idxFull >= 0 ? idxFull : idxFirst);
          const name = rawName.replace(/\s+/g, ' ').trim();
          if (!name || /^ejemplo\s*:/i.test(name)) continue;

          // Resolve or auto-create division
          let divId = getDivisions(sp)[0] ? getDivisions(sp)[0].id : 'primera';
          const rawDiv = val(idxDiv);
          if (rawDiv) {
            const existingDivs = getDivisions(sp);
            const matchedDiv = existingDivs.find(
              (d) =>
                d.id.toLowerCase() === rawDiv.toLowerCase() ||
                normalizeHeader(d.label) === normalizeHeader(rawDiv)
            );
            if (matchedDiv) {
              divId = matchedDiv.id;
            } else if (deps && typeof deps.ensureDivision === 'function') {
              const created = deps.ensureDivision(sp, rawDiv);
              if (created && created.id) divId = created.id;
            }
          }

          const existing = players.find((p) => p.name.toLowerCase() === name.toLowerCase());
          const rawStatus = normalizeHeader(val(idxMedStatus));
          let medStatus = 'fit';
          if (rawStatus.includes('lesion') || rawStatus === 'injured') medStatus = 'injured';
          else if (rawStatus.includes('diferenc') || rawStatus === 'modified') medStatus = 'modified';
          else if (rawStatus.includes('baja') || rawStatus === 'unavailable') medStatus = 'unavailable';

          const target = existing || buildEmptyPlayer(sp, divId, { name });
          target.name = name.slice(0, 60);
          target.divisionId = divId;
          if (val(idxNick)) target.nickname = val(idxNick).slice(0, 30);
          if (val(idxDni)) target.dni = val(idxDni).slice(0, 24);
          if (val(idxBirth)) target.birthDate = val(idxBirth).slice(0, 12);
          if (val(idxPos)) target.position = val(idxPos).slice(0, 36);
          if (val(idxPos2)) target.secondaryPosition = val(idxPos2).slice(0, 36);
          if (val(idxDorsal)) target.dorsal = val(idxDorsal).slice(0, 4);
          if (val(idxH)) target.heightCm = val(idxH).slice(0, 6);
          if (val(idxW)) target.weightKg = val(idxW).slice(0, 6);
          if (val(idxSide)) target.dominantSide = val(idxSide).slice(0, 24);
          if (val(idxEmail)) target.email = val(idxEmail).slice(0, 100);
          if (val(idxPhone)) target.phone = val(idxPhone).slice(0, 32);
          if (val(idxEmerg)) target.emergencyContact = val(idxEmerg).slice(0, 80);
          if (val(idxNotes)) target.notes = val(idxNotes).slice(0, 400);
          if (idxMedStatus >= 0 && val(idxMedStatus)) target.medical.status = medStatus;
          if (val(idxClearance)) target.medical.clearanceExpiry = val(idxClearance).slice(0, 12);
          if (val(idxBlood)) target.medical.bloodType = val(idxBlood).slice(0, 8);
          if (val(idxIns)) target.medical.insurance = val(idxIns).slice(0, 64);
          if (val(idxAllergies)) target.medical.allergies = val(idxAllergies).slice(0, 160);

          liftCols.forEach((lc) => {
            const rawWt = val(lc.idx).replace(',', '.');
            const numWt = parseFloat(rawWt);
            if (!Number.isFinite(numWt) || numWt <= 0) return;
            const already = target.gymMaxes.some(
              (g) => g.liftKey === lc.key && Number(g.weight) === numWt
            );
            if (!already) {
              target.gymMaxes.push({
                id: uid('pr'),
                liftKey: lc.key,
                label: lc.label,
                weight: numWt,
                unit: 'kg',
                date: todayIso()
              });
            }
          });

          target.updatedAt = new Date().toISOString();
          if (existing) {
            updated += 1;
          } else {
            players.push(target);
            added += 1;
          }
        }

        persistRoster();
        renderRosterModal();
        if (deps && typeof deps.onRosterChanged === 'function') deps.onRosterChanged();
        notifyToast(
          'Plantel importado: ' + added + ' nuevos, ' + updated + ' actualizados. Tocá "Cargar datos" en cada jugador.'
        );
      } catch {
        notifyToast('No se pudo leer el archivo de plantilla');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ---------- Attendance Helpers ----------
  function calcAttendanceSummary(player) {
    const records = Array.isArray(player.attendance) ? player.attendance : [];
    const byType = (type) => {
      const subset = records.filter((r) => r.type === type);
      const present = subset.filter((r) => r.status === 'present' || r.status === 'late').length;
      const pct = subset.length > 0 ? Math.round((present / subset.length) * 100) : null;
      return { total: subset.length, present, pct };
    };
    return {
      training: byType('training'),
      match: byType('match'),
      gym: byType('gym'),
      allTotal: records.length
    };
  }

  // ---------- Sport-Wide Metrics Schema & Stats Helpers ----------
  function persistMatches() {
    saveJson(STORAGE_MATCHES_KEY, teamMatches);
  }

  function persistStatSchemas() {
    saveJson(STORAGE_STAT_SCHEMAS_KEY, statSchemasBySport);
  }

  function getSportSchemaConfig(sp) {
    const sportId = sp || getSport();
    if (!statSchemasBySport[sportId] || typeof statSchemasBySport[sportId] !== 'object') {
      statSchemasBySport[sportId] = {
        hiddenDefaultKeys: [],
        labelOverrides: {},
        customDefs: [],
        order: []
      };
    }
    const cfg = statSchemasBySport[sportId];
    if (!Array.isArray(cfg.hiddenDefaultKeys)) cfg.hiddenDefaultKeys = [];
    if (!cfg.labelOverrides || typeof cfg.labelOverrides !== 'object') cfg.labelOverrides = {};
    if (!Array.isArray(cfg.customDefs)) cfg.customDefs = [];
    if (!Array.isArray(cfg.order)) cfg.order = [];
    return cfg;
  }

  function getSportEffectiveSchema(sp, extraPlayer) {
    const sportId = sp || getSport();
    const baseSchema = SPORT_STATS_SCHEMA[sportId] || SPORT_STATS_SCHEMA.rugby;
    const cfg = getSportSchemaConfig(sportId);
    const hidden = new Set(cfg.hiddenDefaultKeys);
    const byKey = new Map();

    // Base defaults with sport-wide hidden/overrides
    baseSchema.forEach((f) => {
      if (hidden.has(f.key)) return;
      if (extraPlayer && Array.isArray(extraPlayer.hiddenStatKeys) && extraPlayer.hiddenStatKeys.includes(f.key)) return;
      const pOv = extraPlayer && extraPlayer.statLabelOverrides && extraPlayer.statLabelOverrides[f.key];
      const label =
        (cfg.labelOverrides[f.key] && String(cfg.labelOverrides[f.key]).trim()) ||
        (pOv && String(pOv).trim()) ||
        f.label;
      byKey.set(f.key, {
        key: f.key,
        label,
        kind: f.kind === 'ratio' || f.kind === 'avg' ? f.kind : 'sum',
        isDefault: true
      });
    });

    // Sport-wide custom definitions
    cfg.customDefs.forEach((d) => {
      if (!d || !d.key || !d.label || byKey.has(d.key)) return;
      byKey.set(d.key, {
        key: d.key,
        label: String(d.label).trim().slice(0, 36),
        kind: d.kind === 'ratio' || d.kind === 'avg' ? d.kind : 'sum',
        isDefault: false
      });
    });

    // Preserve any legacy player-only custom definitions not yet promoted
    if (extraPlayer && Array.isArray(extraPlayer.customStatDefs)) {
      extraPlayer.customStatDefs.forEach((d) => {
        if (!d || !d.key || !d.label || byKey.has(d.key)) return;
        byKey.set(d.key, {
          key: d.key,
          label: String(d.label).trim().slice(0, 36),
          kind: d.kind === 'ratio' || d.kind === 'avg' ? d.kind : 'sum',
          isDefault: false
        });
      });
    }

    const ordered = [];
    cfg.order.forEach((k) => {
      if (byKey.has(k)) {
        ordered.push(byKey.get(k));
        byKey.delete(k);
      }
    });
    byKey.forEach((val) => ordered.push(val));
    return ordered;
  }

  function normalizeStatKeyName(raw) {
    return String(raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function formatStatEntryValue(f, raw) {
    if (raw === undefined || raw === null || raw === '') return '';
    if (f.kind === 'ratio') {
      if (typeof raw === 'object' && raw !== null) {
        const ok = Number(raw.ok) || 0;
        const att = Number(raw.att) || 0;
        if (ok <= 0 && att <= 0) return '';
        const pct = att > 0 ? ' (' + Math.round((ok / att) * 100) + '%)' : '';
        return ok + '/' + att + pct;
      }
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? String(n) : '';
    }
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? String(n) : '';
  }

  function calcPlayerStatsSummary(player, opts) {
    const sp = player.sport || getSport();
    const schema = getSportEffectiveSchema(sp, player);
    const allLogs = Array.isArray(player.matchLogs) ? player.matchLogs : [];
    const venueFilter = (opts && opts.venueFilter) || 'all';
    const q = ((opts && opts.query) || '').trim().toLowerCase();

    const logs = allLogs.filter((lg) => {
      if (!lg) return false;
      if (venueFilter !== 'all' && (lg.venue || 'home') !== venueFilter) return false;
      if (q) {
        const hay = [lg.rival || '', lg.tournament || '', lg.note || ''].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const totals = {};
    const ratioTotals = {};
    const nonZeroCounts = {};
    schema.forEach((f) => {
      totals[f.key] = 0;
      ratioTotals[f.key] = { ok: 0, att: 0 };
      nonZeroCounts[f.key] = 0;
    });
    let ratingSum = 0;
    let ratingCount = 0;
    let minutesSum = 0;
    logs.forEach((lg) => {
      const stats = lg.stats || {};
      minutesSum += Number(stats.minutes) || 0;
      schema.forEach((f) => {
        const raw = stats[f.key];
        if (f.kind === 'ratio') {
          if (typeof raw === 'object' && raw !== null) {
            const ok = Number(raw.ok) || 0;
            const att = Number(raw.att) || 0;
            ratioTotals[f.key].ok += ok;
            ratioTotals[f.key].att += att;
            totals[f.key] += ok;
            if (att > 0 || ok > 0) nonZeroCounts[f.key] += 1;
          } else {
            const n = Number(raw);
            if (Number.isFinite(n) && n > 0) {
              ratioTotals[f.key].ok += n;
              totals[f.key] += n;
              nonZeroCounts[f.key] += 1;
            }
          }
        } else {
          const v = Number(raw);
          if (Number.isFinite(v) && v !== 0) {
            totals[f.key] += v;
            nonZeroCounts[f.key] += 1;
          }
        }
      });
      const rt = Number(lg.rating);
      if (Number.isFinite(rt) && rt > 0) {
        ratingSum += rt;
        ratingCount += 1;
      }
    });
    return {
      schema,
      matches: logs.length,
      filteredLogs: logs,
      minutes: minutesSum,
      totals,
      ratioTotals,
      nonZeroCounts,
      avgRating: ratingCount > 0 ? (ratingSum / ratingCount).toFixed(1) : '—'
    };
  }

  function formatKpiDisplayForMetric(f, sum) {
    if (f.kind === 'ratio') {
      const r = sum.ratioTotals[f.key] || { ok: 0, att: 0 };
      const pct = r.att > 0 ? Math.round((r.ok / r.att) * 100) + '%' : '—';
      return { main: r.att > 0 ? pct : String(r.ok), sub: r.ok + ' / ' + r.att };
    }
    const tot = Number(sum.totals[f.key] || 0);
    if (f.kind === 'avg') {
      const denom = sum.nonZeroCounts[f.key] || 0;
      const avg = denom > 0 ? (tot / denom).toFixed(1) : '0';
      return { main: avg, sub: 'prom. (' + denom + ' pj)' };
    }
    const avg = sum.matches > 0 ? (tot / sum.matches).toFixed(1) : '0';
    return { main: String(tot), sub: sum.matches > 0 ? 'prom. ' + avg + '/pj' : '' };
  }

  function buildRatingSparklineSvg(logs) {
    const pts = logs
      .filter((l) => Number(l.rating) > 0)
      .slice(0, 10)
      .reverse();
    if (pts.length < 2) return null;
    const W = 320;
    const H = 76;
    const padX = 16;
    const padY = 12;
    const innerW = W - padX * 2;
    const innerH = H - padY * 2;
    const coords = pts.map((l, i) => {
      const x = padX + (innerW * i) / (pts.length - 1);
      const r = Math.max(1, Math.min(10, Number(l.rating)));
      const y = padY + innerH * (1 - (r - 1) / 9);
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), r, label: formatDateShort(l.date) + ' · ' + r };
    });
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'stats-spark-svg');
    const grid = document.createElementNS(svgNS, 'line');
    grid.setAttribute('x1', String(padX));
    grid.setAttribute('x2', String(W - padX));
    grid.setAttribute('y1', String(padY + innerH * 0.5));
    grid.setAttribute('y2', String(padY + innerH * 0.5));
    grid.setAttribute('stroke', 'rgba(148,163,184,0.22)');
    grid.setAttribute('stroke-dasharray', '3 3');
    svg.appendChild(grid);
    const poly = document.createElementNS(svgNS, 'polyline');
    poly.setAttribute('fill', 'none');
    poly.setAttribute('stroke', '#38bdf8');
    poly.setAttribute('stroke-width', '2.4');
    poly.setAttribute('stroke-linejoin', 'round');
    poly.setAttribute('stroke-linecap', 'round');
    poly.setAttribute('points', coords.map((c) => c.x + ',' + c.y).join(' '));
    svg.appendChild(poly);
    coords.forEach((c) => {
      const dot = document.createElementNS(svgNS, 'circle');
      dot.setAttribute('cx', String(c.x));
      dot.setAttribute('cy', String(c.y));
      dot.setAttribute('r', '3.5');
      dot.setAttribute('fill', '#e0f2fe');
      dot.setAttribute('stroke', '#0284c7');
      dot.setAttribute('stroke-width', '1.4');
      const title = document.createElementNS(svgNS, 'title');
      title.textContent = c.label;
      dot.appendChild(title);
      svg.appendChild(dot);
    });
    return svg;
  }

  function renderStatMetricsManager(container, sp, onRefresh) {
    const sportId = sp || getSport();
    const baseSchema = SPORT_STATS_SCHEMA[sportId] || SPORT_STATS_SCHEMA.rugby;
    const cfg = getSportSchemaConfig(sportId);
    const effective = getSportEffectiveSchema(sportId);
    const sportName = deps && typeof deps.getSportName === 'function' ? deps.getSportName(sportId) : sportId;

    const box = document.createElement('div');
    box.className = 'cloud-card-box custom-fields-box';

    const head = document.createElement('div');
    head.className = 'section-heading';
    head.style.margin = '0';
    head.style.gap = '8px';
    head.style.flexWrap = 'wrap';
    const lbl = document.createElement('span');
    lbl.className = 'field-label';
    lbl.style.margin = '0';
    lbl.textContent = 'Métricas del equipo · ' + sportName + ' (aplica a todo el plantel)';
    head.appendChild(lbl);

    const hasChanges =
      cfg.hiddenDefaultKeys.length > 0 ||
      Object.keys(cfg.labelOverrides).length > 0 ||
      cfg.order.length > 0;
    if (hasChanges) {
      const restoreBtn = document.createElement('button');
      restoreBtn.type = 'button';
      restoreBtn.className = 'btn btn-ghost btn-sm';
      restoreBtn.textContent = 'Restaurar predeterminadas';
      restoreBtn.addEventListener('click', () => {
        cfg.hiddenDefaultKeys = [];
        cfg.labelOverrides = {};
        cfg.order = [];
        persistStatSchemas();
        onRefresh();
      });
      head.appendChild(restoreBtn);
    }
    box.appendChild(head);

    if (effective.length > 0) {
      const list = document.createElement('div');
      list.className = 'custom-fields-list';
      effective.forEach((f, idx) => {
        const row = document.createElement('div');
        row.className = 'stats-metric-row';

        const nameInp = makeTextInput(f.label, 'text', 'Nombre métrica', 36, () => {});
        const commitRename = () => {
          const next = nameInp.value.trim();
          if (!next) {
            nameInp.value = f.label;
            return;
          }
          if (next === f.label) return;
          const dup = effective.some(
            (other) => other.key !== f.key && normalizeStatKeyName(other.label) === normalizeStatKeyName(next)
          );
          if (dup) {
            notifyToast('Ya existe una métrica con ese nombre');
            nameInp.value = f.label;
            return;
          }
          if (f.isDefault) {
            const orig = baseSchema.find((b) => b.key === f.key);
            if (orig && next === orig.label) delete cfg.labelOverrides[f.key];
            else cfg.labelOverrides[f.key] = next;
          } else {
            const def = cfg.customDefs.find((d) => d.key === f.key);
            if (def) def.label = next;
          }
          persistStatSchemas();
          onRefresh();
        };
        nameInp.addEventListener('blur', commitRename);
        nameInp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') { ev.preventDefault(); nameInp.blur(); }
          else if (ev.key === 'Escape') { nameInp.value = f.label; nameInp.blur(); }
        });

        const kindTag = document.createElement('select');
        kindTag.className = 'input';
        kindTag.style.height = '32px';
        kindTag.style.fontSize = '11.5px';
        kindTag.disabled = f.isDefault;
        [
          { v: 'sum', t: 'Suma total' },
          { v: 'ratio', t: 'Aciertos / Intentos (%)' },
          { v: 'avg', t: 'Promedio por partido' }
        ].forEach((o) => {
          const opt = document.createElement('option');
          opt.value = o.v;
          opt.textContent = o.t;
          kindTag.appendChild(opt);
        });
        kindTag.value = f.kind || 'sum';
        if (!f.isDefault) {
          kindTag.addEventListener('change', () => {
            const def = cfg.customDefs.find((d) => d.key === f.key);
            if (def) {
              def.kind = kindTag.value;
              persistStatSchemas();
              onRefresh();
            }
          });
        }

        const orderWrap = document.createElement('div');
        orderWrap.className = 'stats-order-btns';
        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'stats-order-btn';
        upBtn.textContent = '↑';
        upBtn.title = 'Subir orden';
        upBtn.disabled = idx === 0;
        const dnBtn = document.createElement('button');
        dnBtn.type = 'button';
        dnBtn.className = 'stats-order-btn';
        dnBtn.textContent = '↓';
        dnBtn.title = 'Bajar orden';
        dnBtn.disabled = idx === effective.length - 1;
        const move = (delta) => {
          const keys = effective.map((x) => x.key);
          const target = idx + delta;
          if (target < 0 || target >= keys.length) return;
          const tmp = keys[idx];
          keys[idx] = keys[target];
          keys[target] = tmp;
          cfg.order = keys;
          persistStatSchemas();
          onRefresh();
        };
        upBtn.addEventListener('click', () => move(-1));
        dnBtn.addEventListener('click', () => move(1));
        orderWrap.appendChild(upBtn);
        orderWrap.appendChild(dnBtn);

        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'icon-btn';
        rmBtn.style.width = '28px';
        rmBtn.style.height = '28px';
        rmBtn.title = 'Quitar métrica ' + f.label;
        rmBtn.textContent = '×';
        rmBtn.addEventListener('click', () => {
          if (f.isDefault) {
            if (!cfg.hiddenDefaultKeys.includes(f.key)) cfg.hiddenDefaultKeys.push(f.key);
          } else {
            cfg.customDefs = cfg.customDefs.filter((d) => d.key !== f.key);
          }
          cfg.order = cfg.order.filter((k) => k !== f.key);
          persistStatSchemas();
          onRefresh();
        });

        row.appendChild(nameInp);
        row.appendChild(kindTag);
        row.appendChild(orderWrap);
        row.appendChild(rmBtn);
        list.appendChild(row);
      });
      box.appendChild(list);
    }

    const addRow = document.createElement('div');
    addRow.className = 'stats-metric-add-row';
    const newName = makeTextInput('', 'text', 'Ej: Line-outs ganados, Penales, Km recorridos...', 36, () => {});
    const newKind = document.createElement('select');
    newKind.className = 'input';
    [
      { v: 'sum', t: 'Suma total' },
      { v: 'ratio', t: 'Aciertos / Intentos (%)' },
      { v: 'avg', t: 'Promedio por partido' }
    ].forEach((o) => {
      const opt = document.createElement('option');
      opt.value = o.v;
      opt.textContent = o.t;
      newKind.appendChild(opt);
    });
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-secondary btn-sm';
    addBtn.textContent = '+ Agregar métrica';
    const doAdd = () => {
      const label = newName.value.trim();
      if (!label) {
        notifyToast('Escribí el nombre de la estadística');
        newName.focus();
        return;
      }
      if (effective.some((e) => normalizeStatKeyName(e.label) === normalizeStatKeyName(label))) {
        notifyToast('Ya existe una métrica con ese nombre');
        return;
      }
      if (cfg.customDefs.length >= 24) {
        notifyToast('Máximo 24 métricas personalizadas');
        return;
      }
      let key = 'c_' + slugify(label).slice(0, 24);
      if (cfg.customDefs.some((d) => d.key === key) || baseSchema.some((b) => b.key === key)) {
        key = key + '_' + Math.random().toString(36).slice(2, 5);
      }
      cfg.customDefs.push({ key, label, kind: newKind.value });
      cfg.order = effective.map((e) => e.key).concat([key]);
      persistStatSchemas();
      onRefresh();
    };
    addBtn.addEventListener('click', doAdd);
    newName.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); doAdd(); }
    });
    addRow.appendChild(newName);
    addRow.appendChild(newKind);
    addRow.appendChild(addBtn);
    box.appendChild(addRow);

    container.appendChild(box);
  }

  function replicateMatchToPlayers(matchObj) {
    if (!matchObj || !matchObj.id) return;
    const sp = matchObj.sport || getSport();
    const players = getPlayers(sp);
    const entries = matchObj.playerStats && typeof matchObj.playerStats === 'object' ? matchObj.playerStats : {};

    players.forEach((p) => {
      if (!Array.isArray(p.matchLogs)) p.matchLogs = [];
      const entry = entries[p.id];
      const existingIdx = p.matchLogs.findIndex((lg) => lg && lg.matchId === matchObj.id);
      if (!entry || !entry.played) {
        if (existingIdx >= 0) p.matchLogs.splice(existingIdx, 1);
        return;
      }
      const syncedLog = {
        id: existingIdx >= 0 ? p.matchLogs[existingIdx].id : uid('ml'),
        matchId: matchObj.id,
        date: matchObj.date || todayIso(),
        rival: matchObj.rival || 'Partido',
        venue: matchObj.venue || 'home',
        tournament: matchObj.tournament || '',
        scoreFor: matchObj.scoreFor,
        scoreAgainst: matchObj.scoreAgainst,
        rating: Number(entry.rating) || 0,
        stats: JSON.parse(JSON.stringify(entry.stats || {})),
        note: String(entry.note || '').trim()
      };
      if (existingIdx >= 0) p.matchLogs[existingIdx] = syncedLog;
      else p.matchLogs.unshift(syncedLog);
      p.matchLogs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    });
    persistRoster();
  }

  function removeMatchFromPlayers(matchId, sp) {
    if (!matchId) return;
    const players = getPlayers(sp || getSport());
    let changed = false;
    players.forEach((p) => {
      if (!Array.isArray(p.matchLogs)) return;
      const before = p.matchLogs.length;
      p.matchLogs = p.matchLogs.filter((lg) => !lg || lg.matchId !== matchId);
      if (p.matchLogs.length !== before) changed = true;
    });
    if (changed) persistRoster();
  }

  function renderMatchesTab() {
    if (!rosterTabPaneMatches) return;
    const sp = getSport();
    populateDivisionSelect(matchesDivFilter, true, sp);
    if (matchesDivFilter) matchesDivFilter.value = matchesFilterDiv;

    if (matchesSchemaHost) {
      matchesSchemaHost.innerHTML = '';
      const fold = document.createElement('details');
      fold.className = 'advanced-fold';
      fold.style.marginBottom = '10px';
      const sumEl = document.createElement('summary');
      sumEl.textContent = 'Configurar métricas del equipo (editar, ordenar, agregar o quitar)';
      const body = document.createElement('div');
      body.style.marginTop = '8px';
      renderStatMetricsManager(body, sp, () => renderMatchesTab());
      fold.appendChild(sumEl);
      fold.appendChild(body);
      matchesSchemaHost.appendChild(fold);
    }

    const filtered = teamMatches
      .filter((m) => m && m.sport === sp && (matchesFilterDiv === 'all' || m.divisionId === matchesFilterDiv))
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    if (matchesCountBadge) {
      matchesCountBadge.textContent = filtered.length + (filtered.length === 1 ? ' partido' : ' partidos');
    }

    if (activeMatchId && !filtered.some((m) => m.id === activeMatchId)) {
      activeMatchId = filtered[0] ? filtered[0].id : null;
    } else if (!activeMatchId && filtered.length > 0) {
      activeMatchId = filtered[0].id;
    }

    if (matchesList) {
      matchesList.innerHTML = '';
      if (filtered.length === 0) {
        const emp = document.createElement('div');
        emp.className = 'roster-empty-state';
        emp.textContent = 'No hay partidos cargados todavía. Tocá "+ Nuevo partido" para cargar estadísticas grupales y replicarlas en cada jugador.';
        matchesList.appendChild(emp);
      } else {
        filtered.forEach((m) => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'match-list-card' + (m.id === activeMatchId ? ' is-active' : '');
          const head = document.createElement('div');
          head.className = 'match-list-card-head';
          const title = document.createElement('strong');
          title.textContent = 'vs ' + (m.rival || 'Rival');
          const sf = m.scoreFor !== '' && m.scoreFor !== undefined ? Number(m.scoreFor) : null;
          const sa = m.scoreAgainst !== '' && m.scoreAgainst !== undefined ? Number(m.scoreAgainst) : null;
          const pill = document.createElement('span');
          if (sf !== null && sa !== null && Number.isFinite(sf) && Number.isFinite(sa)) {
            pill.className =
              'match-result-pill ' + (sf > sa ? 'is-win' : sf < sa ? 'is-loss' : 'is-draw');
            pill.textContent = (sf > sa ? 'G ' : sf < sa ? 'P ' : 'E ') + sf + '-' + sa;
          } else {
            pill.className = 'match-result-pill is-draw';
            pill.textContent = 'S/R';
          }
          head.appendChild(title);
          head.appendChild(pill);
          const sub = document.createElement('span');
          sub.className = 'logo-uploader-sub';
          sub.style.margin = '0';
          const playedCount = Object.values(m.playerStats || {}).filter((x) => x && x.played).length;
          const venueLbl = m.venue === 'away' ? 'Visitante' : m.venue === 'neutral' ? 'Neutral' : 'Local';
          sub.textContent = [
            formatDateShort(m.date),
            getDivisionLabel(sp, m.divisionId),
            venueLbl,
            playedCount + ' jug.'
          ].join(' · ');
          card.appendChild(head);
          card.appendChild(sub);
          card.addEventListener('click', () => {
            activeMatchId = m.id;
            pendingDeleteMatchId = null;
            renderMatchesTab();
          });
          matchesList.appendChild(card);
        });
      }
    }

    if (!matchEditorHost) return;
    matchEditorHost.innerHTML = '';
    const match = teamMatches.find((m) => m && m.id === activeMatchId && m.sport === sp);
    if (!match) {
      const hint = document.createElement('div');
      hint.className = 'roster-empty-state';
      hint.textContent = 'Elegí un partido de la lista o creá uno nuevo para cargar puntajes y estadísticas de todo el equipo en una sola tabla.';
      matchEditorHost.appendChild(hint);
      return;
    }

    if (!match.playerStats || typeof match.playerStats !== 'object') match.playerStats = {};
    const schema = getSportEffectiveSchema(sp);

    const card = document.createElement('div');
    card.className = 'cloud-card-box';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.gap = '10px';

    const metaGrid = document.createElement('div');
    metaGrid.className = 'match-meta-grid';
    const dtInp = makeTextInput(match.date || todayIso(), 'date', '', 12, (v) => { match.date = v; });
    const rivalInp = makeTextInput(match.rival || '', 'text', 'Ej: Hindú', 48, (v) => { match.rival = v; });
    const divSel = document.createElement('select');
    divSel.className = 'input';
    populateDivisionSelect(divSel, false, sp);
    divSel.value = match.divisionId || (getDivisions(sp)[0] && getDivisions(sp)[0].id) || 'primera';
    divSel.addEventListener('change', () => {
      match.divisionId = divSel.value;
      renderMatchesTab();
    });
    const venueSel = document.createElement('select');
    venueSel.className = 'input';
    [
      { v: 'home', t: 'Local' },
      { v: 'away', t: 'Visitante' },
      { v: 'neutral', t: 'Neutral' }
    ].forEach((o) => {
      const opt = document.createElement('option');
      opt.value = o.v;
      opt.textContent = o.t;
      venueSel.appendChild(opt);
    });
    venueSel.value = match.venue || 'home';
    venueSel.addEventListener('change', () => { match.venue = venueSel.value; });

    const scoreWrap = document.createElement('div');
    scoreWrap.className = 'match-score-pair';
    const sfInp = makeTextInput(match.scoreFor !== undefined ? String(match.scoreFor) : '', 'number', 'Propios', 4, (v) => { match.scoreFor = v; });
    const dash = document.createElement('span');
    dash.textContent = '–';
    const saInp = makeTextInput(match.scoreAgainst !== undefined ? String(match.scoreAgainst) : '', 'number', 'Rival', 4, (v) => { match.scoreAgainst = v; });
    scoreWrap.appendChild(sfInp);
    scoreWrap.appendChild(dash);
    scoreWrap.appendChild(saInp);

    const tournInp = makeTextInput(match.tournament || '', 'text', 'Ej: Top 12 / Amistoso', 48, (v) => { match.tournament = v; });

    metaGrid.appendChild(fieldRow('Fecha', dtInp));
    metaGrid.appendChild(fieldRow('Rival', rivalInp));
    metaGrid.appendChild(fieldRow('División / Grupo', divSel));
    metaGrid.appendChild(fieldRow('Condición', venueSel));
    metaGrid.appendChild(fieldRow('Resultado', scoreWrap));
    metaGrid.appendChild(fieldRow('Torneo / Fecha', tournInp));
    card.appendChild(metaGrid);

    // Bulk players stats table
    const divPlayers = getPlayers(sp)
      .filter((p) => p.divisionId === match.divisionId)
      .sort((a, b) => a.name.localeCompare(b.name));

    const headBar = document.createElement('div');
    headBar.className = 'section-heading';
    headBar.style.margin = '2px 0 0';
    headBar.style.flexWrap = 'wrap';
    headBar.style.gap = '8px';
    const tblLbl = document.createElement('span');
    tblLbl.className = 'field-label';
    tblLbl.style.margin = '0';
    tblLbl.textContent = 'Carga grupal por jugador (' + divPlayers.length + ')';
    const markAllBtn = document.createElement('button');
    markAllBtn.type = 'button';
    markAllBtn.className = 'btn btn-ghost btn-sm';
    markAllBtn.textContent = 'Marcar todos "Jugó"';
    markAllBtn.addEventListener('click', () => {
      divPlayers.forEach((p) => {
        if (!match.playerStats[p.id]) match.playerStats[p.id] = { played: true, rating: '', stats: {}, note: '' };
        else match.playerStats[p.id].played = true;
      });
      renderMatchesTab();
    });
    headBar.appendChild(tblLbl);
    headBar.appendChild(markAllBtn);
    card.appendChild(headBar);

    const scroll = document.createElement('div');
    scroll.className = 'match-bulk-scroll';
    const table = document.createElement('table');
    table.className = 'match-bulk-table';
    const thead = document.createElement('thead');
    const hrow = document.createElement('tr');
    ['Jugó', 'Jugador', 'Punt.'].forEach((h) => {
      const th = document.createElement('th');
      th.textContent = h;
      hrow.appendChild(th);
    });
    schema.forEach((f) => {
      const th = document.createElement('th');
      th.textContent = f.label + (f.kind === 'ratio' ? ' (A/I)' : f.kind === 'avg' ? ' (p)' : '');
      hrow.appendChild(th);
    });
    thead.appendChild(hrow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    if (divPlayers.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 3 + schema.length;
      td.textContent = 'No hay jugadores en esta división todavía.';
      tr.appendChild(td);
      tbody.appendChild(tr);
    } else {
      divPlayers.forEach((p) => {
        if (!match.playerStats[p.id]) {
          match.playerStats[p.id] = { played: false, rating: '', stats: {}, note: '' };
        }
        const entry = match.playerStats[p.id];
        if (!entry.stats || typeof entry.stats !== 'object') entry.stats = {};

        const tr = document.createElement('tr');
        if (!entry.played) tr.classList.add('is-not-played');

        const tdChk = document.createElement('td');
        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.checked = Boolean(entry.played);
        chk.addEventListener('change', () => {
          entry.played = chk.checked;
          tr.classList.toggle('is-not-played', !entry.played);
        });
        tdChk.appendChild(chk);
        tr.appendChild(tdChk);

        const tdName = document.createElement('td');
        tdName.textContent = (p.dorsal ? '#' + p.dorsal + ' ' : '') + p.name;
        tr.appendChild(tdName);

        const tdRt = document.createElement('td');
        const rtInp = document.createElement('input');
        rtInp.type = 'number';
        rtInp.min = '1';
        rtInp.max = '10';
        rtInp.step = '0.5';
        rtInp.className = 'input match-bulk-num';
        rtInp.value = entry.rating !== undefined && entry.rating !== '' && Number(entry.rating) > 0 ? String(entry.rating) : '';
        rtInp.addEventListener('input', () => {
          entry.rating = rtInp.value;
          if (rtInp.value && !entry.played) {
            entry.played = true;
            chk.checked = true;
            tr.classList.remove('is-not-played');
          }
        });
        tdRt.appendChild(rtInp);
        tr.appendChild(tdRt);

        schema.forEach((f) => {
          const td = document.createElement('td');
          if (f.kind === 'ratio') {
            const cur = entry.stats[f.key] && typeof entry.stats[f.key] === 'object' ? entry.stats[f.key] : { ok: '', att: '' };
            const pair = document.createElement('div');
            pair.className = 'match-bulk-ratio';
            const okI = document.createElement('input');
            okI.type = 'number';
            okI.min = '0';
            okI.placeholder = 'A';
            okI.className = 'input match-bulk-num';
            okI.value = cur.ok !== '' && cur.ok !== undefined && Number(cur.ok) > 0 ? String(cur.ok) : '';
            const sl = document.createElement('span');
            sl.textContent = '/';
            const attI = document.createElement('input');
            attI.type = 'number';
            attI.min = '0';
            attI.placeholder = 'I';
            attI.className = 'input match-bulk-num';
            attI.value = cur.att !== '' && cur.att !== undefined && Number(cur.att) > 0 ? String(cur.att) : '';
            const syncRatio = () => {
              const okv = parseFloat(okI.value) || 0;
              const attv = parseFloat(attI.value) || 0;
              if (okv > 0 || attv > 0) {
                entry.stats[f.key] = { ok: okv, att: attv };
                if (!entry.played) { entry.played = true; chk.checked = true; tr.classList.remove('is-not-played'); }
              } else {
                delete entry.stats[f.key];
              }
            };
            okI.addEventListener('input', syncRatio);
            attI.addEventListener('input', syncRatio);
            pair.appendChild(okI);
            pair.appendChild(sl);
            pair.appendChild(attI);
            td.appendChild(pair);
          } else {
            const numI = document.createElement('input');
            numI.type = 'number';
            numI.min = '0';
            numI.step = f.kind === 'avg' ? '0.1' : '1';
            numI.className = 'input match-bulk-num';
            numI.value = entry.stats[f.key] !== undefined && Number(entry.stats[f.key]) > 0 ? String(entry.stats[f.key]) : '';
            numI.addEventListener('input', () => {
              const v = parseFloat(numI.value);
              if (Number.isFinite(v) && v > 0) {
                entry.stats[f.key] = v;
                if (!entry.played) { entry.played = true; chk.checked = true; tr.classList.remove('is-not-played'); }
              } else {
                delete entry.stats[f.key];
              }
            });
            td.appendChild(numI);
          }
          tr.appendChild(td);
        });

        tbody.appendChild(tr);
      });
    }
    table.appendChild(tbody);
    scroll.appendChild(table);
    card.appendChild(scroll);

    const actionsBar = document.createElement('div');
    actionsBar.className = 'gym-share-bar';
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn btn-primary btn-sm';
    saveBtn.textContent = 'Guardar partido y replicar a jugadores';
    saveBtn.addEventListener('click', () => {
      persistMatches();
      replicateMatchToPlayers(match);
      const count = Object.values(match.playerStats || {}).filter((x) => x && x.played).length;
      notifyToast('Partido guardado y replicado en ' + count + ' jugadores');
      renderMatchesTab();
    });

    const isConfirmDel = pendingDeleteMatchId === match.id;
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = isConfirmDel ? 'btn btn-danger-ghost btn-sm' : 'btn btn-ghost btn-sm';
    delBtn.textContent = isConfirmDel ? '¿Confirmar eliminar?' : 'Eliminar partido';
    delBtn.addEventListener('click', () => {
      if (pendingDeleteMatchId !== match.id) {
        pendingDeleteMatchId = match.id;
        renderMatchesTab();
        return;
      }
      pendingDeleteMatchId = null;
      teamMatches = teamMatches.filter((x) => x.id !== match.id);
      removeMatchFromPlayers(match.id, sp);
      persistMatches();
      activeMatchId = null;
      notifyToast('Partido eliminado (también de los perfiles)');
      renderMatchesTab();
    });

    actionsBar.appendChild(saveBtn);
    actionsBar.appendChild(delBtn);
    card.appendChild(actionsBar);
    matchEditorHost.appendChild(card);
  }

  // ---------- Gym Routine PDF & Share ----------
  function getActiveRoutine() {
    if (!activeRoutineId) return null;
    return gymRoutines.find((r) => r.id === activeRoutineId) || null;
  }

  function formatRoutinePlainText(routine) {
    const club = (getClubBrand().clubName || '').trim() || 'Táctika Club';
    const sp = routine.sport || getSport();
    const divTxt =
      routine.divisionId === 'all'
        ? 'Todo el plantel'
        : getDivisionLabel(sp, routine.divisionId);
    const lines = [
      '🏋️ *' + routine.title + '*',
      club + ' · ' + divTxt + (routine.focus ? ' · ' + routine.focus : ''),
      'Actualización: ' + formatDateShort(routine.date || todayIso()),
      ''
    ];
    const exs = Array.isArray(routine.exercises) ? routine.exercises : [];
    const byDay = new Map();
    exs.forEach((ex) => {
      const dayKey = (ex.day || 'Día 1').trim();
      if (!byDay.has(dayKey)) byDay.set(dayKey, []);
      byDay.get(dayKey).push(ex);
    });
    byDay.forEach((list, day) => {
      lines.push('▸ ' + day.toUpperCase());
      list.forEach((ex) => {
        const parts = [
          ex.name || 'Ejercicio',
          ex.sets && ex.reps ? ex.sets + 'x' + ex.reps : ex.sets || ex.reps || '',
          ex.load ? '(' + ex.load + ')' : '',
          ex.rest ? '· Pausa ' + ex.rest : ''
        ].filter(Boolean);
        lines.push('• ' + parts.join(' '));
        if (ex.notes) lines.push('  ' + ex.notes);
      });
      lines.push('');
    });
    if (routine.notes) {
      lines.push('Notas: ' + routine.notes);
    }
    if (routine.attachmentName) {
      lines.push('(Adjunto disponible en la app: ' + routine.attachmentName + ')');
    }
    lines.push('— Enviado desde Táctika');
    return lines.join('\n');
  }

  function buildRoutinePdfBlob(routine) {
    const PAGE_W = 1240;
    const PAGE_H = 1754;
    const MARGIN = 68;
    const CONTENT_W = PAGE_W - MARGIN * 2;
    const pages = [];
    const club = (getClubBrand().clubName || '').trim() || 'Táctika Club';
    const sp = routine.sport || getSport();
    const divTxt =
      routine.divisionId === 'all'
        ? 'Todo el plantel'
        : getDivisionLabel(sp, routine.divisionId);
    const isEn = getLang() === 'en';

    function makePage(pageNum) {
      const c = document.createElement('canvas');
      c.width = PAGE_W;
      c.height = PAGE_H;
      const g = c.getContext('2d');
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, PAGE_W, PAGE_H);

      // Header stripe
      g.fillStyle = '#0B1220';
      g.fillRect(0, 0, PAGE_W, pageNum === 1 ? 210 : 112);
      g.fillStyle = '#38BDF8';
      g.fillRect(0, pageNum === 1 ? 204 : 108, PAGE_W, 6);

      if (pageNum === 1) {
        g.fillStyle = '#38BDF8';
        g.font = '700 22px "JetBrains Mono", monospace';
        g.textAlign = 'left';
        g.textBaseline = 'top';
        g.fillText((isEn ? 'GYM ROUTINE · ' : 'RUTINA DE GIMNASIO · ') + club.toUpperCase(), MARGIN, 44);

        g.fillStyle = '#F8FAFC';
        g.font = '700 54px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
        g.fillText(String(routine.title || 'Rutina').slice(0, 56), MARGIN, 82);

        g.fillStyle = '#CBD5E1';
        g.font = '600 24px "Plus Jakarta Sans", sans-serif';
        const metaLine = [
          (isEn ? 'Group: ' : 'Grupo: ') + divTxt,
          routine.focus ? (isEn ? 'Focus: ' : 'Foco: ') + routine.focus : '',
          (isEn ? 'Date: ' : 'Fecha: ') + formatDateShort(routine.date || todayIso())
        ]
          .filter(Boolean)
          .join('   ·   ');
        g.fillText(metaLine, MARGIN, 152);
      } else {
        g.fillStyle = '#F8FAFC';
        g.font = '700 32px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
        g.textAlign = 'left';
        g.textBaseline = 'middle';
        g.fillText(String(routine.title || 'Rutina') + ' · ' + divTxt, MARGIN, 54);
      }

      return { c, g, y: pageNum === 1 ? 248 : 148 };
    }

    let cur = makePage(1);
    const finishPage = (pObj, num) => {
      pObj.g.fillStyle = '#64748B';
      pObj.g.font = '600 18px "Plus Jakarta Sans", sans-serif';
      pObj.g.textAlign = 'left';
      pObj.g.textBaseline = 'bottom';
      pObj.g.fillText('Táctika · ' + club, MARGIN, PAGE_H - 36);
      pObj.g.textAlign = 'right';
      pObj.g.fillText((isEn ? 'Page ' : 'Página ') + num, PAGE_W - MARGIN, PAGE_H - 36);
      pages.push(dataUrlToBytes(pObj.c.toDataURL('image/jpeg', 0.88)));
    };

    const exs = Array.isArray(routine.exercises) ? routine.exercises : [];
    const byDay = new Map();
    exs.forEach((ex) => {
      const k = (ex.day || 'Día 1').trim();
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k).push(ex);
    });

    const cols = [
      { label: isEn ? 'Exercise' : 'Ejercicio', w: 420 },
      { label: isEn ? 'Sets' : 'Series', w: 105 },
      { label: isEn ? 'Reps' : 'Reps', w: 120 },
      { label: isEn ? 'Load / %1RM' : 'Carga / %1RM', w: 190 },
      { label: isEn ? 'Rest / Notes' : 'Pausa / Notas', w: CONTENT_W - 835 }
    ];

    byDay.forEach((list, dayLabel) => {
      if (cur.y + 140 > PAGE_H - 96) {
        finishPage(cur, pages.length + 1);
        cur = makePage(pages.length + 1);
      }
      const g = cur.g;
      g.fillStyle = '#0F172A';
      g.fillRect(MARGIN, cur.y, CONTENT_W, 46);
      g.fillStyle = '#38BDF8';
      g.fillRect(MARGIN, cur.y, 8, 46);
      g.fillStyle = '#F8FAFC';
      g.font = '700 24px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(dayLabel.toUpperCase(), MARGIN + 22, cur.y + 23);
      cur.y += 46;

      // Column headers
      g.fillStyle = '#E2E8F0';
      g.fillRect(MARGIN, cur.y, CONTENT_W, 38);
      g.fillStyle = '#334155';
      g.font = '700 18px "Plus Jakarta Sans", sans-serif';
      let cx = MARGIN;
      cols.forEach((col) => {
        g.fillText(col.label, cx + 10, cur.y + 19);
        cx += col.w;
      });
      cur.y += 38;

      list.forEach((ex, idx) => {
        const noteTxt = [ex.rest ? 'Pausa ' + ex.rest : '', ex.notes || ''].filter(Boolean).join(' · ');
        g.font = '500 19px "Plus Jakarta Sans", sans-serif';
        const nameLines = wrapCanvasText(g, ex.name || '—', cols[0].w - 20);
        const noteLines = wrapCanvasText(g, noteTxt || '—', cols[4].w - 20);
        const rowLines = Math.max(1, nameLines.length, noteLines.length);
        const rowH = Math.max(50, rowLines * 26 + 22);

        if (cur.y + rowH > PAGE_H - 96) {
          finishPage(cur, pages.length + 1);
          cur = makePage(pages.length + 1);
        }

        cur.g.fillStyle = idx % 2 === 1 ? '#F8FAFC' : '#FFFFFF';
        cur.g.fillRect(MARGIN, cur.y, CONTENT_W, rowH);
        cur.g.strokeStyle = '#CBD5E1';
        cur.g.lineWidth = 1;
        cur.g.strokeRect(MARGIN, cur.y, CONTENT_W, rowH);

        let rx = MARGIN;
        cur.g.textAlign = 'left';
        cur.g.textBaseline = 'top';
        cur.g.fillStyle = '#0F172A';
        cur.g.font = '700 20px "Plus Jakarta Sans", sans-serif';
        nameLines.forEach((ln, li) => cur.g.fillText(ln, rx + 10, cur.y + 12 + li * 26));
        rx += cols[0].w;

        cur.g.font = '600 20px "JetBrains Mono", monospace';
        cur.g.fillStyle = '#1E293B';
        cur.g.fillText(ex.sets || '—', rx + 10, cur.y + 14);
        rx += cols[1].w;

        cur.g.fillText(ex.reps || '—', rx + 10, cur.y + 14);
        rx += cols[2].w;

        cur.g.fillStyle = '#0369A1';
        cur.g.fillText(ex.load || '—', rx + 10, cur.y + 14);
        rx += cols[3].w;

        cur.g.fillStyle = '#475569';
        cur.g.font = '500 18px "Plus Jakarta Sans", sans-serif';
        noteLines.forEach((ln, li) => cur.g.fillText(ln, rx + 10, cur.y + 12 + li * 24));

        cur.y += rowH;
      });
      cur.y += 28;
    });

    if (routine.notes) {
      cur.g.font = '500 21px "Plus Jakarta Sans", sans-serif';
      const noteLines = wrapCanvasText(cur.g, routine.notes, CONTENT_W - 44);
      const boxH = noteLines.length * 30 + 68;
      if (cur.y + boxH > PAGE_H - 96) {
        finishPage(cur, pages.length + 1);
        cur = makePage(pages.length + 1);
      }
      cur.g.fillStyle = '#F1F5F9';
      cur.g.fillRect(MARGIN, cur.y, CONTENT_W, boxH);
      cur.g.fillStyle = '#0284C7';
      cur.g.fillRect(MARGIN, cur.y, 6, boxH);
      cur.g.fillStyle = '#0F172A';
      cur.g.font = '700 22px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
      cur.g.textAlign = 'left';
      cur.g.textBaseline = 'top';
      cur.g.fillText(isEn ? 'COACH NOTES' : 'INDICACIONES DEL ENTRENADOR', MARGIN + 22, cur.y + 18);
      cur.g.fillStyle = '#334155';
      cur.g.font = '500 21px "Plus Jakarta Sans", sans-serif';
      noteLines.forEach((ln, li) => cur.g.fillText(ln, MARGIN + 22, cur.y + 50 + li * 30));
    }

    finishPage(cur, pages.length + 1);
    return buildPdfBlobFromJpegs(pages, PAGE_W, PAGE_H);
  }

  function downloadRoutinePdf(routine) {
    if (!routine) return;
    const blob = buildRoutinePdfBlob(routine);
    const filename = 'rutina-' + slugify(routine.title || 'gimnasio') + '.pdf';
    downloadBlob(blob, filename);
    notifyToast('Rutina descargada en formato PDF');
  }

  function sendRoutineEmail(routine, singlePlayer) {
    if (!routine) return;
    const sp = routine.sport || getSport();
    const recipients = singlePlayer
      ? singlePlayer.email
        ? [singlePlayer.email]
        : []
      : getPlayers(sp)
          .filter((p) => (routine.divisionId === 'all' || p.divisionId === routine.divisionId) && p.email)
          .map((p) => p.email);

    const subject = 'Nueva rutina de gimnasio: ' + (routine.title || 'Actualización');
    const body = formatRoutinePlainText(routine).replace(/\*/g, '');
    const mailto =
      recipients.length === 1
        ? 'mailto:' + encodeURIComponent(recipients[0]) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
        : 'mailto:?bcc=' + encodeURIComponent(recipients.join(',')) + '&subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);

    const a = document.createElement('a');
    a.href = mailto;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    notifyToast(
      recipients.length > 0
        ? 'Abriendo correo para ' + recipients.length + (recipients.length === 1 ? ' jugador' : ' jugadores') + ' (podés adjuntar el PDF)'
        : 'Abriendo correo con la rutina (cargá mails en el perfil para autocompletar)'
    );
  }

  function sendRoutineWhatsApp(routine, singlePlayer) {
    if (!routine) return;
    const text = formatRoutinePlainText(routine);
    const isMobileTouch =
      'ontouchstart' in window &&
      navigator.maxTouchPoints > 0 &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    if (isMobileTouch && !singlePlayer && navigator.share && navigator.canShare) {
      try {
        const pdfBlob = buildRoutinePdfBlob(routine);
        const file = new File([pdfBlob], 'rutina-' + slugify(routine.title || 'gimnasio') + '.pdf', {
          type: 'application/pdf'
        });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ title: routine.title, text, files: [file] }).catch(() => {
            openExternalLink(buildWhatsAppUrl('', text));
          });
          return;
        }
      } catch {
        // Fallback to direct WhatsApp URL below
      }
    }
    const phone = singlePlayer ? sanitizePhoneForWa(singlePlayer.phone) : '';
    const waUrl = buildWhatsAppUrl(phone, text);
    openExternalLink(waUrl);
    notifyToast(
      phone
        ? 'Abriendo WhatsApp de ' + singlePlayer.name
        : 'Abriendo WhatsApp con la rutina lista para enviar al grupo'
    );
  }

  function copyRoutineText(routine) {
    if (!routine) return;
    const text = formatRoutinePlainText(routine);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => notifyToast('Rutina copiada para pegar en WhatsApp o correo'),
        () => notifyToast('No se pudo copiar automáticamente')
      );
    }
  }

  // ---------- Render: Master Roster Modal ----------
  function populateDivisionSelect(selectEl, includeAll, sportId) {
    if (!selectEl) return;
    const prev = selectEl.value;
    selectEl.innerHTML = '';
    if (includeAll) {
      const optAll = document.createElement('option');
      optAll.value = 'all';
      optAll.textContent = 'Todas las divisiones';
      selectEl.appendChild(optAll);
    }
    getDivisions(sportId).forEach((d) => {
      const opt = document.createElement('option');
      opt.value = d.id;
      opt.textContent = d.label;
      selectEl.appendChild(opt);
    });
    if ([...selectEl.options].some((o) => o.value === prev)) {
      selectEl.value = prev;
    }
  }

  function renderRosterTable() {
    if (!rosterTableBody) return;
    const sp = getSport();
    populateDivisionSelect(rosterDivisionFilter, true, sp);
    if (rosterDivisionFilter) rosterDivisionFilter.value = filterDivision;

    const allPlayers = getPlayers(sp);
    const q = searchQuery.trim().toLowerCase();
    const filtered = allPlayers
      .filter((p) => {
        if (filterDivision !== 'all' && p.divisionId !== filterDivision) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          (p.nickname || '').toLowerCase().includes(q) ||
          (p.position || '').toLowerCase().includes(q) ||
          (p.dorsal || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    if (rosterCountBadge) {
      rosterCountBadge.textContent = filtered.length + ' / ' + allPlayers.length + ' jugadores';
    }

    rosterTableBody.innerHTML = '';
    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent =
        allPlayers.length === 0
          ? 'Todavía no cargaste jugadores. Tocá "+ Agregar jugador" o usá "Importar plantilla" con Nombre y Apellido.'
          : 'No hay jugadores que coincidan con el filtro actual.';
      rosterTableBody.appendChild(empty);
      return;
    }

    filtered.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'roster-player-card';

      const avatar = document.createElement('div');
      avatar.className = 'roster-avatar-4x4';
      if (p.photoData) {
        const img = document.createElement('img');
        img.src = p.photoData;
        img.alt = p.name;
        avatar.appendChild(img);
      } else {
        avatar.textContent = p.dorsal ? '#' + p.dorsal : (p.name || '?').slice(0, 2).toUpperCase();
      }

      const info = document.createElement('div');
      info.className = 'roster-player-info';
      const top = document.createElement('div');
      top.className = 'roster-player-top';
      const nm = document.createElement('strong');
      nm.textContent = p.name || 'Sin nombre';
      top.appendChild(nm);
      if (p.dorsal) {
        const dr = document.createElement('span');
        dr.className = 'roster-dorsal-badge';
        dr.textContent = '#' + p.dorsal;
        top.appendChild(dr);
      }

      const meta = document.createElement('div');
      meta.className = 'roster-player-meta';
      const medOpt = MEDICAL_STATUS_OPTIONS.find((m) => m.id === (p.medical && p.medical.status)) || MEDICAL_STATUS_OPTIONS[0];
      const att = calcAttendanceSummary(p);
      const stats = calcPlayerStatsSummary(p);
      meta.textContent =
        getDivisionLabel(sp, p.divisionId) +
        (p.position ? ' · ' + p.position : '') +
        (att.training.pct !== null ? ' · Asist ' + att.training.pct + '%' : '') +
        (stats.matches > 0 ? ' · ' + stats.matches + ' PJ' : '');

      const statusLine = document.createElement('div');
      statusLine.className = 'roster-status-line';
      const chip = document.createElement('span');
      chip.className = 'med-status-chip ' + medOpt.cls;
      chip.textContent = medOpt.label;
      statusLine.appendChild(chip);

      if (p.medical && p.medical.clearanceExpiry) {
        const clr = medicalClearanceState(p.medical.clearanceExpiry);
        if (clr.status === 'expired' || clr.status === 'soon') {
          const apt = document.createElement('span');
          apt.className = 'med-status-chip ' + (clr.status === 'expired' ? 'is-injured' : 'is-modified');
          apt.textContent = 'Apto: ' + clr.label;
          statusLine.appendChild(apt);
        }
      }

      const activeInjList = ((p.medical && p.medical.injuries) || []).filter((x) => !x.cleared);
      if (activeInjList.length > 0) {
        const injBadge = document.createElement('span');
        const hasInj = activeInjList.some((x) => x.kind === 'injury');
        injBadge.className = 'med-status-chip ' + (hasInj ? 'is-injured' : 'is-modified');
        injBadge.textContent =
          activeInjList.length + (activeInjList.length === 1 ? (hasInj ? ' lesión activa' : ' molestia') : ' reportes activos');
        statusLine.appendChild(injBadge);
      }

      const needsProfileData = !(
        p.photoData ||
        p.position ||
        p.dni ||
        p.phone ||
        p.email ||
        p.birthDate ||
        (p.gymMaxes && p.gymMaxes.length > 0)
      );
      if (needsProfileData) {
        const miss = document.createElement('span');
        miss.className = 'med-status-chip is-pending';
        miss.textContent = 'Faltan datos';
        statusLine.appendChild(miss);
      }

      info.appendChild(top);
      info.appendChild(meta);
      info.appendChild(statusLine);

      const act = document.createElement('div');
      act.className = 'roster-card-actions';
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = needsProfileData ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      openBtn.textContent = needsProfileData ? 'Cargar datos' : 'Editar perfil';
      openBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openPlayerProfile(p.id);
      });
      act.appendChild(openBtn);

      card.addEventListener('click', () => openPlayerProfile(p.id));
      card.appendChild(avatar);
      card.appendChild(info);
      card.appendChild(act);
      rosterTableBody.appendChild(card);
    });
  }

  function renderBulkAttendance() {
    if (!attBulkList) return;
    const sp = getSport();
    populateDivisionSelect(attDivisionSelect, true, sp);
    if (attDateInput && !attDateInput.value) attDateInput.value = todayIso();
    const selDiv = attDivisionSelect ? attDivisionSelect.value : 'all';
    const selDate = attDateInput ? attDateInput.value : todayIso();
    const selType = attTypeSelect ? attTypeSelect.value : 'training';

    const players = getPlayers(sp)
      .filter((p) => selDiv === 'all' || p.divisionId === selDiv)
      .sort((a, b) => a.name.localeCompare(b.name));

    attBulkList.innerHTML = '';
    if (players.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent = 'No hay jugadores en esta división. Agregalos primero en "Plantel total".';
      attBulkList.appendChild(empty);
      return;
    }

    players.forEach((p) => {
      const existing = (p.attendance || []).find((r) => r.date === selDate && r.type === selType);
      const curStatus = bulkStatusDraft[p.id] || (existing ? existing.status : 'present');
      bulkStatusDraft[p.id] = curStatus;

      const row = document.createElement('div');
      row.className = 'att-bulk-row';

      const nameWrap = document.createElement('div');
      nameWrap.className = 'att-bulk-name';
      nameWrap.textContent = p.name + (p.dorsal ? ' (#' + p.dorsal + ')' : '');

      const btnGroup = document.createElement('div');
      btnGroup.className = 'att-status-group';
      [
        { id: 'present', label: 'P' , title: 'Presente' },
        { id: 'late', label: 'T', title: 'Tarde' },
        { id: 'excused', label: 'J', title: 'Justificado' },
        { id: 'absent', label: 'A', title: 'Ausente' }
      ].forEach((opt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'att-pill-btn att-' + opt.id + (curStatus === opt.id ? ' active' : '');
        b.textContent = opt.label;
        b.title = opt.title;
        b.addEventListener('click', () => {
          bulkStatusDraft[p.id] = opt.id;
          btnGroup.querySelectorAll('.att-pill-btn').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
        });
        btnGroup.appendChild(b);
      });

      row.appendChild(nameWrap);
      row.appendChild(btnGroup);
      attBulkList.appendChild(row);
    });
  }

  function saveBulkAttendance() {
    const sp = getSport();
    const selDiv = attDivisionSelect ? attDivisionSelect.value : 'all';
    const selDate = (attDateInput && attDateInput.value) || todayIso();
    const selType = (attTypeSelect && attTypeSelect.value) || 'training';
    const players = getPlayers(sp).filter((p) => selDiv === 'all' || p.divisionId === selDiv);
    if (players.length === 0) return;

    players.forEach((p) => {
      const st = bulkStatusDraft[p.id] || 'present';
      if (!Array.isArray(p.attendance)) p.attendance = [];
      const idx = p.attendance.findIndex((r) => r.date === selDate && r.type === selType);
      if (idx >= 0) {
        p.attendance[idx].status = st;
      } else {
        p.attendance.unshift({ id: uid('att'), date: selDate, type: selType, status: st, note: '' });
      }
      p.attendance.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    });
    persistRoster();
    notifyToast('Asistencia guardada (' + players.length + ' jugadores · ' + formatDateShort(selDate) + ')');
  }

  // ---------- Render: Gym Routines Tab ----------
  function renderGymExercisesEditor(routine) {
    if (!gymExercisesBody) return;
    gymExercisesBody.innerHTML = '';
    const exs = Array.isArray(routine.exercises) ? routine.exercises : [];
    exs.forEach((ex, idx) => {
      const row = document.createElement('div');
      row.className = 'gym-ex-row';

      const makeInp = (val, placeholder, field, maxLen, extraCls) => {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'input gym-ex-input ' + (extraCls || '');
        inp.value = val || '';
        inp.placeholder = placeholder;
        inp.maxLength = maxLen || 60;
        inp.addEventListener('input', () => {
          ex[field] = inp.value;
        });
        return inp;
      };

      row.appendChild(makeInp(ex.day, 'Día 1', 'day', 20, 'gym-col-day'));
      row.appendChild(makeInp(ex.name, 'Ejercicio', 'name', 60, 'gym-col-name'));
      row.appendChild(makeInp(ex.sets, '4', 'sets', 10, 'gym-col-sm'));
      row.appendChild(makeInp(ex.reps, '6-8', 'reps', 16, 'gym-col-sm'));
      row.appendChild(makeInp(ex.load, '80% 1RM', 'load', 24, 'gym-col-md'));
      row.appendChild(makeInp(ex.rest, '90s', 'rest', 16, 'gym-col-sm'));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn';
      delBtn.style.width = '28px';
      delBtn.style.height = '28px';
      delBtn.textContent = '×';
      delBtn.title = 'Quitar ejercicio';
      delBtn.addEventListener('click', () => {
        routine.exercises.splice(idx, 1);
        renderGymExercisesEditor(routine);
      });
      row.appendChild(delBtn);
      gymExercisesBody.appendChild(row);
    });
  }

  function renderGymTab() {
    if (!gymRoutineList || !gymRoutineEditor) return;
    const sp = getSport();
    populateDivisionSelect(gymRoutineDivSelect, true, sp);

    const sportRoutines = gymRoutines
      .filter((r) => !r.sport || r.sport === sp)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    gymRoutineList.innerHTML = '';
    if (sportRoutines.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent = 'No hay rutinas cargadas todavía. Creá la primera y enviásela a los jugadores por WhatsApp, correo o PDF.';
      gymRoutineList.appendChild(empty);
    } else {
      sportRoutines.forEach((r) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'gym-routine-item' + (r.id === activeRoutineId ? ' active' : '');
        const t = document.createElement('strong');
        t.textContent = r.title || 'Rutina sin título';
        const sub = document.createElement('span');
        sub.textContent =
          (r.divisionId === 'all' ? 'Todo el plantel' : getDivisionLabel(sp, r.divisionId)) +
          ' · ' +
          formatDateShort(r.date) +
          ' · ' +
          (Array.isArray(r.exercises) ? r.exercises.length : 0) +
          ' ej.';
        card.appendChild(t);
        card.appendChild(sub);
        card.addEventListener('click', () => {
          activeRoutineId = r.id;
          pendingDeleteRoutineId = null;
          renderGymTab();
        });
        gymRoutineList.appendChild(card);
      });
    }

    const active = getActiveRoutine();
    gymRoutineEditor.classList.toggle('is-hidden', !active);
    if (!active) return;

    if (gymRoutineTitleInput) gymRoutineTitleInput.value = active.title || '';
    if (gymRoutineDivSelect) gymRoutineDivSelect.value = active.divisionId || 'all';
    if (gymRoutineFocusInput) gymRoutineFocusInput.value = active.focus || '';
    if (gymRoutineDateInput) gymRoutineDateInput.value = active.date || todayIso();
    if (gymRoutineNotesInput) gymRoutineNotesInput.value = active.notes || '';
    if (gymAttachLabel) {
      gymAttachLabel.textContent = active.attachmentName
        ? 'Adjunto: ' + active.attachmentName
        : 'Opcional: adjuntar archivo propio (PDF/Imagen)';
    }
    if (btnGymAttachClear) {
      btnGymAttachClear.classList.toggle('is-hidden', !active.attachmentName);
    }
    if (btnGymDeleteRoutine) {
      btnGymDeleteRoutine.textContent = pendingDeleteRoutineId === active.id ? '¿Eliminar?' : 'Eliminar';
    }
    renderGymExercisesEditor(active);
  }

  function createNewRoutine() {
    const sp = getSport();
    const divs = getDivisions(sp);
    const routine = {
      id: uid('gym'),
      sport: sp,
      divisionId: divs[0] ? divs[0].id : 'all',
      title: 'Fuerza · Semana ' + (gymRoutines.length + 1),
      focus: 'Fuerza Máxima / Potencia',
      date: todayIso(),
      notes: 'Respetar técnica, entrada en calor y registrar pesos máximos en la app.',
      attachmentName: '',
      attachmentData: '',
      exercises: [
        { day: 'Día 1', name: 'Sentadilla Trasera', sets: '4', reps: '5', load: '80% 1RM', rest: '2m30' },
        { day: 'Día 1', name: 'Press Banca', sets: '4', reps: '6', load: '75% 1RM', rest: '2m' },
        { day: 'Día 2', name: 'Peso Muerto Rumano', sets: '3', reps: '8', load: '70% 1RM', rest: '2m' },
        { day: 'Día 2', name: 'Dominadas', sets: '3', reps: '6-8', load: 'Lastradas', rest: '90s' }
      ],
      updatedAt: new Date().toISOString()
    };
    gymRoutines.unshift(routine);
    activeRoutineId = routine.id;
    pendingDeleteRoutineId = null;
    persistRoutines();
    renderGymTab();
  }

  function syncActiveRoutineFromInputs() {
    const active = getActiveRoutine();
    if (!active) return null;
    if (gymRoutineTitleInput) active.title = gymRoutineTitleInput.value.trim().slice(0, 80) || 'Rutina de gimnasio';
    if (gymRoutineDivSelect) active.divisionId = gymRoutineDivSelect.value || 'all';
    if (gymRoutineFocusInput) active.focus = gymRoutineFocusInput.value.trim().slice(0, 60);
    if (gymRoutineDateInput) active.date = gymRoutineDateInput.value || todayIso();
    if (gymRoutineNotesInput) active.notes = gymRoutineNotesInput.value.trim().slice(0, 600);
    active.updatedAt = new Date().toISOString();
    persistRoutines();
    return active;
  }

  function renderRosterModal() {
    const sp = getSport();
    if (rosterModalTitle) {
      const sportName = deps && typeof deps.getSportName === 'function' ? deps.getSportName(sp) : sp;
      rosterModalTitle.textContent = 'Equipo y plantel · ' + sportName;
    }
    if (rosterModalTabs) {
      rosterModalTabs.querySelectorAll('[data-roster-tab]').forEach((btn) => {
        const isAct = btn.dataset.rosterTab === currentModalTab;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', String(isAct));
      });
    }
    if (rosterTabPaneRoster) rosterTabPaneRoster.classList.toggle('is-hidden', currentModalTab !== 'roster');
    if (rosterTabPaneAttendance) rosterTabPaneAttendance.classList.toggle('is-hidden', currentModalTab !== 'attendance');
    if (rosterTabPaneMatches) rosterTabPaneMatches.classList.toggle('is-hidden', currentModalTab !== 'matches');
    if (rosterTabPaneGym) rosterTabPaneGym.classList.toggle('is-hidden', currentModalTab !== 'gym');
    if (rosterTabPaneSend) rosterTabPaneSend.classList.toggle('is-hidden', currentModalTab !== 'send');

    if (currentModalTab === 'roster') renderRosterTable();
    else if (currentModalTab === 'attendance') renderBulkAttendance();
    else if (currentModalTab === 'matches') renderMatchesTab();
    else if (currentModalTab === 'gym') renderGymTab();
    else if (currentModalTab === 'send') renderBulkSendTab();
  }

  function openRosterModal(tabOpt) {
    currentModalTab =
      tabOpt === 'attendance' || tabOpt === 'gym' || tabOpt === 'send' ? tabOpt : 'roster';
    if (typeof window.__tactikaSwitchView === 'function') {
      window.__tactikaSwitchView('team');
    } else if (teamWorkspaceView) {
      teamWorkspaceView.classList.remove('is-hidden');
    }
    renderRosterModal();
    if (!hasAutoSyncedForms) {
      hasAutoSyncedForms = true;
      syncPlayerFormsFromCloud(true);
    }
  }

  function closeRosterModal() {
    if (typeof window.__tactikaSwitchView === 'function') {
      window.__tactikaSwitchView('board');
    } else if (teamWorkspaceView) {
      teamWorkspaceView.classList.add('is-hidden');
    }
  }

  window.__tactikaOnTeamViewOpen = function () {
    renderRosterModal();
    if (!hasAutoSyncedForms) {
      hasAutoSyncedForms = true;
      syncPlayerFormsFromCloud(true);
    }
  };

  // ---------- Self-Load Forms & Bulk Send ----------
  function buildFichaUrl(token) {
    try {
      return window.location.origin + '/?ficha=' + encodeURIComponent(token);
    } catch {
      return '/?ficha=' + encodeURIComponent(token);
    }
  }

  function openMailLink(href) {
    const a = document.createElement('a');
    a.href = href;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 120);
  }

  function openExternalLink(href) {
    const a = document.createElement('a');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 2000);
  }

  function showBulkWhatsAppFallback(playerName, url) {
    if (!bulkSendStatus) return;
    bulkSendStatus.classList.remove('is-hidden', 'is-warn', 'is-err');
    bulkSendStatus.classList.add('is-ok');
    bulkSendStatus.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = 'Link listo para ' + playerName + '. ';
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.className = 'btn btn-emerald btn-sm';
    a.style.marginLeft = '8px';
    a.textContent = 'Abrir WhatsApp ↗';
    bulkSendStatus.appendChild(span);
    bulkSendStatus.appendChild(a);
  }

  function setBulkStatus(msg, kind) {
    if (!bulkSendStatus) return;
    if (!msg) {
      bulkSendStatus.classList.add('is-hidden');
      bulkSendStatus.classList.remove('is-ok', 'is-warn', 'is-err');
      bulkSendStatus.textContent = '';
      return;
    }
    bulkSendStatus.classList.remove('is-hidden', 'is-ok', 'is-warn', 'is-err');
    if (kind) bulkSendStatus.classList.add('is-' + kind);
    bulkSendStatus.textContent = msg;
  }

  async function ensurePlayerSelfFormLink(player) {
    if (!player) throw new Error('Seleccioná un jugador.');
    if (!window.PizarraCloud || !window.PizarraCloud.createOrUpdatePlayerForm) {
      throw new Error('Firebase no está disponible en este momento.');
    }
    const sp = player.sport || getSport();
    const res = await window.PizarraCloud.createOrUpdatePlayerForm({
      token: player.formToken || '',
      playerId: player.id,
      sport: sp,
      clubName: getClubName(),
      divisionLabel: getDivisionLabel(sp, player.divisionId),
      playerName: player.name,
      nickname: player.nickname || '',
      birthDate: player.birthDate || '',
      dorsal: player.dorsal || '',
      position: player.position || '',
      heightCm: player.heightCm || '',
      weightKg: player.weightKg || '',
      dominantSide: player.dominantSide || '',
      phone: player.phone || '',
      email: player.email || '',
      emergencyContact: player.emergencyContact || '',
      photoData: player.photoData || '',
      physicalStatus: (player.medical && player.medical.status) || 'fit',
      discomforts: (player.medical && player.medical.injuries) || [],
      gymMaxes: player.gymMaxes || []
    });
    player.formToken = res.token;
    player.formStatus = res.status || 'open';
    persistRoster();
    return buildFichaUrl(res.token);
  }

  async function syncPlayerFormsFromCloud(silent) {
    if (!window.PizarraCloud || !window.PizarraCloud.listMyPlayerForms) return 0;
    try {
      const forms = await window.PizarraCloud.listMyPlayerForms();
      if (!Array.isArray(forms) || forms.length === 0) {
        if (!silent) notifyToast('No hay fichas enviadas por jugadores todavía');
        return 0;
      }
      let updatedCount = 0;
      forms.forEach((f) => {
        if (!f || !f.playerId || f.status !== 'submitted') return;
        const sp = f.sport || getSport();
        const players = getPlayers(sp);
        let p = players.find((x) => x.id === f.playerId || (f.token && x.formToken === f.token));
        if (!p) {
          p = buildEmptyPlayer(sp, (getDivisions(sp)[0] && getDivisions(sp)[0].id) || 'primera', {
            id: f.playerId,
            name: f.playerName || 'Jugador'
          });
          players.push(p);
        }
        p.formToken = f.token || p.formToken;
        p.formStatus = 'submitted';
        if (f.playerName) p.name = f.playerName;
        if (f.nickname !== undefined) p.nickname = f.nickname;
        if (f.birthDate) p.birthDate = f.birthDate;
        if (f.dorsal) p.dorsal = f.dorsal;
        if (f.position) p.position = f.position;
        if (f.heightCm) p.heightCm = f.heightCm;
        if (f.weightKg) p.weightKg = f.weightKg;
        if (f.dominantSide) p.dominantSide = f.dominantSide;
        if (f.phone) p.phone = f.phone;
        if (f.email) p.email = f.email;
        if (f.emergencyContact) p.emergencyContact = f.emergencyContact;
        if (f.photoData) p.photoData = f.photoData;
        if (!p.medical) p.medical = { status: 'fit', clearanceExpiry: '', bloodType: '', insurance: '', allergies: '', injuries: [] };
        if (f.physicalStatus) p.medical.status = f.physicalStatus;
        if (Array.isArray(f.discomforts)) p.medical.injuries = f.discomforts;
        if (Array.isArray(f.gymMaxes) && f.gymMaxes.length > 0) p.gymMaxes = f.gymMaxes;
        p.updatedAt = new Date().toISOString();
        updatedCount += 1;
      });
      if (updatedCount > 0) {
        persistRoster();
        if (isTeamViewOpen()) renderRosterModal();
        if (deps && typeof deps.onRosterChanged === 'function') deps.onRosterChanged();
      }
      if (!silent) {
        notifyToast(
          updatedCount > 0
            ? 'Fichas sincronizadas: ' + updatedCount + ' jugadores actualizados'
            : 'Las fichas están al día (sin nuevos envíos)'
        );
      }
      return updatedCount;
    } catch (err) {
      if (!silent) notifyToast((err && err.message) || 'Iniciá sesión para sincronizar fichas');
      return 0;
    }
  }

  function formatPlayerStatsMessage(p, noteText) {
    const sp = p.sport || getSport();
    const att = calcAttendanceSummary(p);
    const st = calcPlayerStatsSummary(p);
    const medOpt = MEDICAL_STATUS_OPTIONS.find((m) => m.id === (p.medical && p.medical.status)) || MEDICAL_STATUS_OPTIONS[0];
    const activeInj = ((p.medical && p.medical.injuries) || []).filter((x) => !x.cleared);
    const lines = [
      'Resumen de ' + p.name + ' · ' + getClubName() + ' (' + getDivisionLabel(sp, p.divisionId) + ')',
      noteText ? noteText : '',
      '',
      'Partidos jugados: ' + st.matches + ' · Minutos: ' + st.minutes,
      att.training.pct !== null ? 'Asistencia entrenamientos: ' + att.training.pct + '%' : 'Asistencia entrenamientos: sin registros',
      att.match.pct !== null ? 'Asistencia partidos: ' + att.match.pct + '%' : '',
      st.avgRating ? 'Valoración promedio: ' + st.avgRating + '/10' : '',
      'Estado físico: ' + medOpt.label + (activeInj.length > 0 ? ' (' + activeInj.map((x) => (x.zone || x.description || 'Molestia')).join(', ') + ')' : '')
    ];
    if (Array.isArray(p.gymMaxes) && p.gymMaxes.length > 0) {
      const topByLift = new Map();
      p.gymMaxes.forEach((g) => {
        const key = g.label || g.liftKey;
        if (!key || !Number(g.weight)) return;
        topByLift.set(key, Math.max(topByLift.get(key) || 0, Number(g.weight)));
      });
      const prs = [...topByLift.entries()].map(([k, v]) => k + ': ' + v + 'kg');
      if (prs.length > 0) lines.push('Máximos gym: ' + prs.join(' · '));
    }
    if (Array.isArray(st.schema) && st.schema.length > 0) {
      const mStats = st.schema
        .map((f) => {
          if (f.kind === 'ratio') {
            const r = st.ratioTotals[f.key] || { ok: 0, att: 0 };
            if (r.ok <= 0 && r.att <= 0) return '';
            const pct = r.att > 0 ? ' (' + Math.round((r.ok / r.att) * 100) + '%)' : '';
            return f.label + ': ' + r.ok + '/' + r.att + pct;
          }
          const tot = Number(st.totals[f.key] || 0);
          if (tot <= 0) return '';
          if (f.kind === 'avg') {
            const d = st.nonZeroCounts[f.key] || 0;
            return f.label + ': ' + (d > 0 ? (tot / d).toFixed(1) : tot) + ' prom.';
          }
          return f.label + ': ' + tot;
        })
        .filter(Boolean);
      if (mStats.length > 0) lines.push('Estadísticas: ' + mStats.join(' · '));
    }
    const statFields = p.customFields && Array.isArray(p.customFields.stats) ? p.customFields.stats : [];
    if (statFields.length > 0) {
      statFields.forEach((cf) => {
        if (cf.label && cf.value) lines.push(cf.label + ': ' + cf.value);
      });
    }
    return lines.filter((x, i, arr) => x !== '' || (i > 0 && arr[i - 1] !== '')).join('\n');
  }

  function getBulkTargetPlayers() {
    const sp = getSport();
    const divId = bulkSendDivSelect ? bulkSendDivSelect.value : 'all';
    return getPlayers(sp)
      .filter((p) => divId === 'all' || p.divisionId === divId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  function getSelectedBulkRoutine() {
    const sp = getSport();
    const id = bulkSendRoutineSelect ? bulkSendRoutineSelect.value : '';
    return gymRoutines.find((r) => r.id === id && r.sport === sp) || gymRoutines.find((r) => r.sport === sp) || null;
  }

  function buildBulkMessageForPlayer(type, p, noteText, routine) {
    if (type === 'profile') {
      const link = p.formToken ? buildFichaUrl(p.formToken) : '(generá primero el link con "Preparar envío masivo")';
      return [
        'Hola ' + (p.nickname || p.name.split(' ')[0] || p.name) + ' 👋',
        'Completá tu foto 4×4, datos básicos, pesos máximos de gimnasio y avisá si tenés alguna molestia o lesión física desde este enlace:',
        link,
        noteText || ''
      ]
        .filter(Boolean)
        .join('\n\n');
    }
    if (type === 'routine') {
      if (!routine) return 'No hay ninguna rutina seleccionada.';
      return formatRoutinePlainText(routine).replace(/\*/g, '') + (noteText ? '\n\n' + noteText : '');
    }
    return formatPlayerStatsMessage(p, noteText);
  }

  function buildBulkGroupMessage(type, players, noteText, routine) {
    if (type === 'profile') {
      const lines = [
        'Auto-carga de fichas · ' + getClubName(),
        'Cada jugador abre SU link personal desde el celular (sin cuenta) para subir foto 4×4, datos, pesos de gym y molestias/lesiones:',
        noteText || '',
        ''
      ];
      players.forEach((p) => {
        const url = p.formToken ? buildFichaUrl(p.formToken) : 'pendiente generar';
        lines.push('• ' + p.name + ': ' + url);
      });
      return lines.filter((x, i, a) => x !== '' || (i > 0 && a[i - 1] !== '')).join('\n');
    }
    if (type === 'routine') {
      if (!routine) return 'Creá una rutina primero en la pestaña "Rutinas de gimnasio".';
      return formatRoutinePlainText(routine).replace(/\*/g, '') + (noteText ? '\n\n' + noteText : '');
    }
    const header = [
      'Resumen de rendimiento y asistencia · ' + getClubName(),
      noteText || '',
      ''
    ];
    players.forEach((p) => {
      const att = calcAttendanceSummary(p);
      const st = calcPlayerStatsSummary(p);
      const medOpt = MEDICAL_STATUS_OPTIONS.find((m) => m.id === (p.medical && p.medical.status)) || MEDICAL_STATUS_OPTIONS[0];
      header.push(
        '• ' +
          p.name +
          ': ' +
          st.matches +
          ' PJ' +
          (att.training.pct !== null ? ' · Asist ' + att.training.pct + '%' : '') +
          ' · ' +
          medOpt.label
      );
    });
    return header.filter((x, i, a) => x !== '' || (i > 0 && a[i - 1] !== '')).join('\n');
  }

  function renderBulkSendTab() {
    if (!rosterTabPaneSend) return;
    const sp = getSport();
    const type = bulkSendTypeSelect ? bulkSendTypeSelect.value : 'profile';
    populateDivisionSelect(bulkSendDivSelect, true, sp);

    const routinesForSport = gymRoutines.filter((r) => r.sport === sp);
    if (bulkSendRoutineWrap) bulkSendRoutineWrap.classList.toggle('is-hidden', type !== 'routine');
    if (btnBulkDownloadPdf) btnBulkDownloadPdf.classList.toggle('is-hidden', type !== 'routine');
    if (bulkSendRoutineSelect) {
      const prev = bulkSendRoutineSelect.value;
      bulkSendRoutineSelect.innerHTML = '';
      if (routinesForSport.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'No hay rutinas cargadas';
        bulkSendRoutineSelect.appendChild(opt);
      } else {
        routinesForSport.forEach((r) => {
          const opt = document.createElement('option');
          opt.value = r.id;
          opt.textContent = r.title + ' (' + (r.divisionId === 'all' ? 'Todos' : getDivisionLabel(sp, r.divisionId)) + ')';
          bulkSendRoutineSelect.appendChild(opt);
        });
        if ([...bulkSendRoutineSelect.options].some((o) => o.value === prev)) bulkSendRoutineSelect.value = prev;
      }
    }

    const players = getBulkTargetPlayers();
    const routine = getSelectedBulkRoutine();
    const noteText = ((bulkSendNoteInput && bulkSendNoteInput.value) || '').trim();
    if (bulkSendCountBadge) {
      bulkSendCountBadge.textContent = players.length + (players.length === 1 ? ' jugador' : ' jugadores');
    }
    const groupText = buildBulkGroupMessage(type, players, noteText, routine);
    if (bulkSendPreview) {
      bulkSendPreview.value = groupText;
    }
    if (btnBulkWhatsAppGroup && btnBulkWhatsAppGroup.tagName === 'A') {
      btnBulkWhatsAppGroup.href = buildWhatsAppUrl('', groupText);
    }
    if (!bulkSendQueueList) return;
    bulkSendQueueList.innerHTML = '';
    if (players.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent = 'No hay jugadores en este grupo todavía.';
      bulkSendQueueList.appendChild(empty);
      return;
    }

    players.forEach((p) => {
      const row = document.createElement('div');
      row.className = 'bulk-queue-row';
      const meta = document.createElement('div');
      meta.className = 'bulk-queue-meta';
      const nm = document.createElement('strong');
      nm.textContent = p.name;
      const sub = document.createElement('span');
      sub.className = 'logo-uploader-sub';
      sub.style.margin = '0';
      const bits = [getDivisionLabel(sp, p.divisionId)];
      if (p.phone) bits.push('WA ✓');
      if (p.email) bits.push('Mail ✓');
      if (type === 'profile') {
        bits.push(p.formStatus === 'submitted' ? 'Ficha enviada ✓' : p.formToken ? 'Link listo' : 'Sin link');
      }
      sub.textContent = bits.join(' · ');
      meta.appendChild(nm);
      meta.appendChild(sub);

      const actions = document.createElement('div');
      actions.className = 'bulk-queue-actions';

      if (type !== 'profile' || p.formToken) {
        const readyMsg = buildBulkMessageForPlayer(type, p, noteText, routine);
        const waLink = document.createElement('a');
        waLink.href = buildWhatsAppUrl(p.phone, readyMsg);
        waLink.target = '_blank';
        waLink.rel = 'noopener noreferrer';
        waLink.className = 'btn btn-emerald btn-sm';
        waLink.textContent = 'WhatsApp';
        actions.appendChild(waLink);
      } else {
        const waBtn = document.createElement('button');
        waBtn.type = 'button';
        waBtn.className = 'btn btn-emerald btn-sm';
        waBtn.textContent = 'WhatsApp';
        waBtn.addEventListener('click', async () => {
          waBtn.disabled = true;
          waBtn.textContent = 'Generando...';
          try {
            await ensurePlayerSelfFormLink(p);
            const msg = buildBulkMessageForPlayer(type, p, noteText, routine);
            const url = buildWhatsAppUrl(p.phone, msg);
            renderBulkSendTab();
            showBulkWhatsAppFallback(p.name, url);
            openExternalLink(url);
          } catch (err) {
            waBtn.disabled = false;
            waBtn.textContent = 'WhatsApp';
            setBulkStatus((err && err.message) || 'Iniciá sesión para generar links.', 'err');
          }
        });
        actions.appendChild(waBtn);
      }

      if (p.email) {
        const mailBtn = document.createElement('button');
        mailBtn.type = 'button';
        mailBtn.className = 'btn btn-secondary btn-sm';
        mailBtn.textContent = 'Mail';
        mailBtn.addEventListener('click', async () => {
          try {
            if (type === 'profile' && !p.formToken) {
              await ensurePlayerSelfFormLink(p);
            }
            const subj =
              type === 'profile'
                ? 'Completá tu ficha de jugador · ' + getClubName()
                : type === 'routine'
                  ? 'Rutina de gimnasio: ' + ((routine && routine.title) || 'Actualización')
                  : 'Tus estadísticas y resumen · ' + getClubName();
            const body = buildBulkMessageForPlayer(type, p, noteText, routine);
            openMailLink(
              'mailto:' +
                encodeURIComponent(p.email) +
                '?subject=' +
                encodeURIComponent(subj) +
                '&body=' +
                encodeURIComponent(body)
            );
            if (type === 'profile') renderBulkSendTab();
          } catch (err) {
            setBulkStatus((err && err.message) || 'Iniciá sesión para generar links.', 'err');
          }
        });
        actions.appendChild(mailBtn);
      }

      if (type === 'profile') {
        const cpBtn = document.createElement('button');
        cpBtn.type = 'button';
        cpBtn.className = 'btn btn-ghost btn-sm';
        cpBtn.textContent = p.formToken ? 'Copiar link' : 'Generar link';
        cpBtn.addEventListener('click', async () => {
          try {
            const url = await ensurePlayerSelfFormLink(p);
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(url);
            }
            setBulkStatus('Link de ' + p.name + ' copiado.', 'ok');
            renderBulkSendTab();
          } catch (err) {
            setBulkStatus((err && err.message) || 'Iniciá sesión para generar links.', 'err');
          }
        });
        actions.appendChild(cpBtn);
      }

      row.appendChild(meta);
      row.appendChild(actions);
      bulkSendQueueList.appendChild(row);
    });
  }

  // ---------- Render: Player Profile Modal ----------
  function renderProfileHeader(p) {
    const sp = p.sport || getSport();
    if (profileHeaderName) profileHeaderName.textContent = p.name || 'Nuevo jugador';
    const ageStr = calcAge(p.birthDate);
    if (profileHeaderMeta) {
      profileHeaderMeta.textContent = [
        getDivisionLabel(sp, p.divisionId),
        p.dorsal ? '#' + p.dorsal : '',
        p.position || '',
        ageStr
      ]
        .filter(Boolean)
        .join(' · ');
    }
    const medOpt = MEDICAL_STATUS_OPTIONS.find((m) => m.id === (p.medical && p.medical.status)) || MEDICAL_STATUS_OPTIONS[0];
    if (profileStatusChip) {
      profileStatusChip.className = 'med-status-chip ' + medOpt.cls;
      profileStatusChip.textContent = medOpt.label;
    }
    if (profileAvatarImg && profileAvatarFallback) {
      if (p.photoData) {
        profileAvatarImg.src = p.photoData;
        profileAvatarImg.classList.remove('is-hidden');
        profileAvatarFallback.classList.add('is-hidden');
      } else {
        profileAvatarImg.classList.add('is-hidden');
        profileAvatarFallback.classList.remove('is-hidden');
        profileAvatarFallback.textContent = p.dorsal ? '#' + p.dorsal : (p.name || '4×4').slice(0, 3).toUpperCase();
      }
    }
    if (btnProfileRemovePhoto) {
      btnProfileRemovePhoto.classList.toggle('is-hidden', !p.photoData);
    }
    if (btnProfileDelete) {
      btnProfileDelete.textContent = pendingDeletePlayerId === p.id ? '¿Eliminar?' : 'Eliminar jugador';
    }
  }

  function fieldRow(label, inputEl) {
    const wrap = document.createElement('label');
    wrap.className = 'profile-field';
    const sp = document.createElement('span');
    sp.className = 'field-label';
    sp.textContent = label;
    wrap.appendChild(sp);
    wrap.appendChild(inputEl);
    return wrap;
  }

  function makeTextInput(val, type, placeholder, maxLen, onInput) {
    const el = document.createElement('input');
    el.type = type || 'text';
    el.className = 'input';
    el.value = val || '';
    if (placeholder) el.placeholder = placeholder;
    if (maxLen) el.maxLength = maxLen;
    el.addEventListener('input', () => onInput(el.value));
    return el;
  }

  function ensurePlayerCustomFields(p) {
    if (!p.customFields || typeof p.customFields !== 'object') {
      p.customFields = { basic: [], attendance: [], medical: [], gym: [], stats: [] };
    }
    ['basic', 'attendance', 'medical', 'gym', 'stats'].forEach((k) => {
      if (!Array.isArray(p.customFields[k])) p.customFields[k] = [];
    });
    return p.customFields;
  }

  function renderCustomFieldsSection(container, p, sectionKey, heading, labelPh, valuePh) {
    const cf = ensurePlayerCustomFields(p);
    const items = cf[sectionKey];
    const box = document.createElement('div');
    box.className = 'cloud-card-box custom-fields-box';

    const head = document.createElement('div');
    head.className = 'section-heading';
    head.style.margin = '0';
    const lbl = document.createElement('span');
    lbl.className = 'field-label';
    lbl.style.margin = '0';
    lbl.textContent = heading;
    const cnt = document.createElement('span');
    cnt.className = 'roster-count-badge';
    cnt.textContent = items.length + (items.length === 1 ? ' dato' : ' datos');
    head.appendChild(lbl);
    head.appendChild(cnt);
    box.appendChild(head);

    if (items.length > 0) {
      const list = document.createElement('div');
      list.className = 'custom-fields-list';
      items.forEach((it, idx) => {
        const row = document.createElement('div');
        row.className = 'custom-field-row';
        const lInp = makeTextInput(it.label, 'text', labelPh, 48, (v) => {
          it.label = v;
        });
        lInp.addEventListener('blur', () => persistRoster());
        const vInp = makeTextInput(it.value, 'text', valuePh, 200, (v) => {
          it.value = v;
        });
        vInp.addEventListener('blur', () => persistRoster());
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'icon-btn';
        del.style.width = '28px';
        del.style.height = '28px';
        del.title = 'Quitar dato manual';
        del.textContent = '×';
        del.addEventListener('click', () => {
          items.splice(idx, 1);
          persistRoster();
          renderCustomFieldsSectionRefresh(container, p, sectionKey);
        });
        row.appendChild(lInp);
        row.appendChild(vInp);
        row.appendChild(del);
        list.appendChild(row);
      });
      box.appendChild(list);
    }

    const addRow = document.createElement('div');
    addRow.className = 'custom-field-add';
    const newLbl = makeTextInput('', 'text', labelPh, 48, () => {});
    const newVal = makeTextInput('', 'text', valuePh, 200, () => {});
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-secondary btn-sm';
    addBtn.textContent = '+ Agregar dato';
    const doAdd = () => {
      const l = newLbl.value.trim();
      const v = newVal.value.trim();
      if (!l) {
        notifyToast('Escribí el nombre del dato manual');
        newLbl.focus();
        return;
      }
      if (items.length >= 30) {
        notifyToast('Máximo 30 datos manuales por pestaña');
        return;
      }
      items.push({ id: uid('cf'), label: l, value: v });
      persistRoster();
      renderCustomFieldsSectionRefresh(container, p, sectionKey);
    };
    addBtn.addEventListener('click', doAdd);
    newVal.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        doAdd();
      }
    });
    addRow.appendChild(newLbl);
    addRow.appendChild(newVal);
    addRow.appendChild(addBtn);
    box.appendChild(addRow);

    container.appendChild(box);
  }

  function renderCustomFieldsSectionRefresh(container, p, sectionKey) {
    if (sectionKey === 'basic') renderProfileBasicPane(p);
    else if (sectionKey === 'attendance') renderProfileAttendancePane(p);
    else if (sectionKey === 'medical') renderProfileMedicalPane(p);
    else if (sectionKey === 'gym') renderProfileGymPane(p);
    else if (sectionKey === 'stats') renderProfileStatsPane(p);
  }

  function renderProfileBasicPane(p) {
    if (!profilePaneBasic) return;
    profilePaneBasic.innerHTML = '';
    const sp = p.sport || getSport();
    const grid = document.createElement('div');
    grid.className = 'profile-form-grid';

    grid.appendChild(fieldRow('Nombre completo', makeTextInput(p.name, 'text', 'Ej: Martín Gómez', 60, (v) => { p.name = v; renderProfileHeader(p); })));
    grid.appendChild(fieldRow('Apodo', makeTextInput(p.nickname, 'text', 'Ej: Tincho', 30, (v) => { p.nickname = v; })));

    const divSel = document.createElement('select');
    divSel.className = 'input';
    populateDivisionSelect(divSel, false, sp);
    divSel.value = p.divisionId;
    divSel.addEventListener('change', () => { p.divisionId = divSel.value; renderProfileHeader(p); });
    grid.appendChild(fieldRow('División / Grupo', divSel));

    grid.appendChild(fieldRow('Dorsal habitual', makeTextInput(p.dorsal, 'text', '10', 4, (v) => { p.dorsal = v.trim(); renderProfileHeader(p); })));
    grid.appendChild(fieldRow('Posición principal', makeTextInput(p.position, 'text', 'Ej: Apertura', 36, (v) => { p.position = v; renderProfileHeader(p); })));
    grid.appendChild(fieldRow('Posición secundaria', makeTextInput(p.secondaryPosition, 'text', 'Opcional', 36, (v) => { p.secondaryPosition = v; })));
    grid.appendChild(fieldRow('Fecha de nacimiento', makeTextInput(p.birthDate, 'date', '', 12, (v) => { p.birthDate = v; renderProfileHeader(p); })));
    grid.appendChild(fieldRow('DNI / Documento', makeTextInput(p.dni, 'text', '40.123.456', 24, (v) => { p.dni = v; })));
    grid.appendChild(fieldRow('Altura (cm)', makeTextInput(p.heightCm, 'number', '180', 6, (v) => { p.heightCm = v; })));
    grid.appendChild(fieldRow('Peso (kg)', makeTextInput(p.weightKg, 'number', '84', 6, (v) => { p.weightKg = v; })));
    grid.appendChild(fieldRow('Perfil / Pie / Mano', makeTextInput(p.dominantSide, 'text', 'Derecho / Zurdo', 24, (v) => { p.dominantSide = v; })));
    grid.appendChild(fieldRow('Email', makeTextInput(p.email, 'email', 'jugador@mail.com', 100, (v) => { p.email = v.trim(); })));
    grid.appendChild(fieldRow('WhatsApp / Teléfono', makeTextInput(p.phone, 'tel', '5491112345678', 32, (v) => { p.phone = v.trim(); })));
    grid.appendChild(fieldRow('Contacto emergencia', makeTextInput(p.emergencyContact, 'text', 'Nombre y teléfono', 80, (v) => { p.emergencyContact = v; })));

    profilePaneBasic.appendChild(grid);

    const notesEl = document.createElement('textarea');
    notesEl.className = 'input profile-textarea';
    notesEl.rows = 3;
    notesEl.maxLength = 400;
    notesEl.placeholder = 'Observaciones técnicas, disponibilidad horaria, objetivos...';
    notesEl.value = p.notes || '';
    notesEl.addEventListener('input', () => { p.notes = notesEl.value; });
    profilePaneBasic.appendChild(fieldRow('Notas generales', notesEl));

    // Active gym routine shortcut for this player
    const matchRoutine = gymRoutines.find(
      (r) => (!r.sport || r.sport === sp) && (r.divisionId === 'all' || r.divisionId === p.divisionId)
    );
    if (matchRoutine) {
      const box = document.createElement('div');
      box.className = 'profile-routine-card';
      const title = document.createElement('div');
      title.innerHTML = '';
      const st = document.createElement('strong');
      st.textContent = 'Rutina activa: ' + matchRoutine.title;
      const sm = document.createElement('span');
      sm.className = 'logo-uploader-sub';
      sm.textContent = formatDateShort(matchRoutine.date) + ' · ' + (matchRoutine.focus || 'Gimnasio');
      title.appendChild(st);
      title.appendChild(document.createElement('br'));
      title.appendChild(sm);
      const btns = document.createElement('div');
      btns.style.display = 'flex';
      btns.style.gap = '6px';
      btns.style.flexWrap = 'wrap';
      const pdfB = document.createElement('button');
      pdfB.type = 'button';
      pdfB.className = 'btn btn-secondary btn-sm';
      pdfB.textContent = 'PDF';
      pdfB.addEventListener('click', () => downloadRoutinePdf(matchRoutine));
      const waB = document.createElement('a');
      waB.href = buildWhatsAppUrl(p.phone, formatRoutinePlainText(matchRoutine));
      waB.target = '_blank';
      waB.rel = 'noopener noreferrer';
      waB.className = 'btn btn-emerald btn-sm';
      waB.textContent = 'WhatsApp';
      const mailB = document.createElement('button');
      mailB.type = 'button';
      mailB.className = 'btn btn-ghost btn-sm';
      mailB.textContent = 'Mail';
      mailB.addEventListener('click', () => sendRoutineEmail(matchRoutine, p));
      btns.appendChild(pdfB);
      btns.appendChild(waB);
      btns.appendChild(mailB);
      box.appendChild(title);
      box.appendChild(btns);
      profilePaneBasic.appendChild(box);
    }

    renderCustomFieldsSection(
      profilePaneBasic,
      p,
      'basic',
      'Datos manuales adicionales',
      'Ej: Talle camiseta / Botines',
      'Ej: XL / 43'
    );
  }

  function renderProfileAttendancePane(p) {
    if (!profilePaneAttendance) return;
    profilePaneAttendance.innerHTML = '';
    const sum = calcAttendanceSummary(p);

    const kpis = document.createElement('div');
    kpis.className = 'profile-kpi-grid';
    [
      { label: 'Entrenamientos', val: sum.training.pct !== null ? sum.training.pct + '%' : '—', sub: sum.training.present + '/' + sum.training.total },
      { label: 'Partidos', val: sum.match.pct !== null ? sum.match.pct + '%' : '—', sub: sum.match.present + '/' + sum.match.total },
      { label: 'Gimnasio', val: sum.gym.pct !== null ? sum.gym.pct + '%' : '—', sub: sum.gym.present + '/' + sum.gym.total }
    ].forEach((k) => {
      const box = document.createElement('div');
      box.className = 'profile-kpi-card';
      const v = document.createElement('div');
      v.className = 'profile-kpi-val';
      v.textContent = k.val;
      const l = document.createElement('div');
      l.className = 'profile-kpi-lbl';
      l.textContent = k.label + ' (' + k.sub + ')';
      box.appendChild(v);
      box.appendChild(l);
      kpis.appendChild(box);
    });
    profilePaneAttendance.appendChild(kpis);

    // Quick add form
    const addBox = document.createElement('div');
    addBox.className = 'profile-inline-add';
    const dInp = makeTextInput(todayIso(), 'date', '', 12, () => {});
    const tSel = document.createElement('select');
    tSel.className = 'input';
    [['training', 'Entrenamiento'], ['match', 'Partido'], ['gym', 'Gimnasio']].forEach(([val, lbl]) => {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = lbl;
      tSel.appendChild(o);
    });
    const sSel = document.createElement('select');
    sSel.className = 'input';
    [['present', 'Presente'], ['late', 'Tarde'], ['excused', 'Justificado'], ['absent', 'Ausente']].forEach(([val, lbl]) => {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = lbl;
      sSel.appendChild(o);
    });
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-primary btn-sm';
    addBtn.textContent = '+ Registrar';
    addBtn.addEventListener('click', () => {
      if (!Array.isArray(p.attendance)) p.attendance = [];
      p.attendance.unshift({
        id: uid('att'),
        date: dInp.value || todayIso(),
        type: tSel.value,
        status: sSel.value,
        note: ''
      });
      p.attendance.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      persistRoster();
      renderProfileAttendancePane(p);
    });
    addBox.appendChild(dInp);
    addBox.appendChild(tSel);
    addBox.appendChild(sSel);
    addBox.appendChild(addBtn);
    profilePaneAttendance.appendChild(addBox);

    const list = document.createElement('div');
    list.className = 'profile-log-list';
    const typeLabel = { training: 'Entrenamiento', match: 'Partido', gym: 'Gimnasio' };
    const statusLabel = { present: 'Presente', late: 'Tarde', excused: 'Justificado', absent: 'Ausente' };
    const records = Array.isArray(p.attendance) ? p.attendance : [];
    if (records.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent = 'Sin registros de asistencia todavía.';
      list.appendChild(empty);
    } else {
      records.slice(0, 60).forEach((rec, idx) => {
        const row = document.createElement('div');
        row.className = 'profile-log-row';
        const left = document.createElement('span');
        left.textContent = formatDateShort(rec.date) + ' · ' + (typeLabel[rec.type] || rec.type);
        const mid = document.createElement('span');
        mid.className = 'att-badge att-' + rec.status;
        mid.textContent = statusLabel[rec.status] || rec.status;
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'icon-btn';
        del.style.width = '24px';
        del.style.height = '24px';
        del.textContent = '×';
        del.addEventListener('click', () => {
          p.attendance.splice(idx, 1);
          persistRoster();
          renderProfileAttendancePane(p);
        });
        row.appendChild(left);
        row.appendChild(mid);
        row.appendChild(del);
        list.appendChild(row);
      });
    }
    profilePaneAttendance.appendChild(list);

    renderCustomFieldsSection(
      profilePaneAttendance,
      p,
      'attendance',
      'Registros / aclaraciones manuales',
      'Ej: Horario laboral / Extra',
      'Ej: Llega 20 min tarde los martes'
    );
  }

  function renderProfileMedicalPane(p) {
    if (!profilePaneMedical) return;
    profilePaneMedical.innerHTML = '';
    if (!p.medical) {
      p.medical = { status: 'fit', clearanceExpiry: '', bloodType: '', insurance: '', allergies: '', injuries: [] };
    }

    const stSel = document.createElement('select');
    stSel.className = 'input';
    MEDICAL_STATUS_OPTIONS.forEach((o) => {
      const opt = document.createElement('option');
      opt.value = o.id;
      opt.textContent = o.label;
      stSel.appendChild(opt);
    });
    stSel.value = p.medical.status || 'fit';
    stSel.addEventListener('change', () => {
      p.medical.status = stSel.value;
      renderProfileHeader(p);
    });
    profilePaneMedical.appendChild(fieldRow('Estado físico actual (entrenamientos y partidos)', stSel));

    // Injuries & physical discomforts log (primary focus)
    const head = document.createElement('div');
    head.className = 'section-heading';
    head.style.marginTop = '8px';
    const ht = document.createElement('span');
    ht.className = 'field-label';
    ht.style.margin = '0';
    ht.textContent = 'Lesiones y molestias físicas';
    head.appendChild(ht);
    profilePaneMedical.appendChild(head);

    const addBox = document.createElement('div');
    addBox.className = 'self-disc-add';
    const injZone = document.createElement('select');
    injZone.className = 'input';
    injZone.setAttribute('aria-label', 'Zona del cuerpo');
    BODY_ZONES.forEach((z) => {
      const o = document.createElement('option');
      o.value = z;
      o.textContent = z;
      injZone.appendChild(o);
    });
    const injKind = document.createElement('select');
    injKind.className = 'input';
    injKind.setAttribute('aria-label', 'Tipo');
    [
      ['discomfort', 'Molestia física'],
      ['injury', 'Lesión']
    ].forEach(([val, lbl]) => {
      const o = document.createElement('option');
      o.value = val;
      o.textContent = lbl;
      injKind.appendChild(o);
    });
    const injPain = makeTextInput('', 'number', 'Dolor (1-10)', 2, () => {});
    injPain.min = '1';
    injPain.max = '10';
    const injDate = makeTextInput(todayIso(), 'date', '', 12, () => {});
    const injName = makeTextInput('', 'text', 'Descripción (ej: sobrecarga o esguince leve)', 120, () => {});
    injName.style.gridColumn = '1 / -1';
    const injDays = makeTextInput('', 'text', 'Recuperación estimada (ej: 5 días / 2 sem.)', 40, () => {});
    const addInjBtn = document.createElement('button');
    addInjBtn.type = 'button';
    addInjBtn.className = 'btn btn-primary btn-sm';
    addInjBtn.textContent = '+ Registrar';
    addInjBtn.addEventListener('click', () => {
      if (!Array.isArray(p.medical.injuries)) p.medical.injuries = [];
      p.medical.injuries.unshift({
        id: uid('inj'),
        date: injDate.value || todayIso(),
        zone: injZone.value || 'Otra zona',
        kind: injKind.value === 'injury' ? 'injury' : 'discomfort',
        pain: Math.max(0, Math.min(10, Math.round(Number(injPain.value) || 0))),
        description: injName.value.trim(),
        recovery: injDays.value.trim(),
        cleared: false
      });
      if (p.medical.status === 'fit') {
        p.medical.status = injKind.value === 'injury' ? 'injured' : 'modified';
        stSel.value = p.medical.status;
        renderProfileHeader(p);
      }
      persistRoster();
      renderProfileMedicalPane(p);
    });
    addBox.appendChild(injZone);
    addBox.appendChild(injKind);
    addBox.appendChild(injPain);
    addBox.appendChild(injDate);
    addBox.appendChild(injName);
    addBox.appendChild(injDays);
    addBox.appendChild(addInjBtn);
    profilePaneMedical.appendChild(addBox);

    const list = document.createElement('div');
    list.className = 'profile-log-list';
    const injuries = Array.isArray(p.medical.injuries) ? p.medical.injuries : [];
    if (injuries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent = 'Sin lesiones ni molestias físicas registradas.';
      list.appendChild(empty);
    } else {
      injuries.forEach((inj, idx) => {
        const row = document.createElement('div');
        row.className = 'profile-log-row';
        const left = document.createElement('span');
        const kindTxt = inj.kind === 'injury' ? 'Lesión' : 'Molestia';
        left.textContent =
          [
            formatDateShort(inj.date),
            inj.zone || '',
            kindTxt,
            inj.pain ? 'Dolor ' + inj.pain + '/10' : ''
          ]
            .filter(Boolean)
            .join(' · ') +
          (inj.description ? ' — ' + inj.description : '') +
          (inj.recovery ? ' (' + inj.recovery + ')' : '');

        const actions = document.createElement('div');
        actions.style.display = 'flex';
        actions.style.gap = '6px';
        actions.style.alignItems = 'center';
        const clrBtn = document.createElement('button');
        clrBtn.type = 'button';
        clrBtn.className = 'btn btn-ghost btn-sm';
        clrBtn.textContent = inj.cleared ? 'Alta ✓' : 'Marcar alta';
        clrBtn.addEventListener('click', () => {
          inj.cleared = !inj.cleared;
          persistRoster();
          renderProfileMedicalPane(p);
        });
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'icon-btn';
        del.style.width = '24px';
        del.style.height = '24px';
        del.textContent = '×';
        del.addEventListener('click', () => {
          p.medical.injuries.splice(idx, 1);
          persistRoster();
          renderProfileMedicalPane(p);
        });
        actions.appendChild(clrBtn);
        actions.appendChild(del);
        row.appendChild(left);
        row.appendChild(actions);
        list.appendChild(row);
      });
    }
    profilePaneMedical.appendChild(list);

    // Optional administrative medical fields tucked neatly away
    const fold = document.createElement('details');
    fold.className = 'advanced-fold';
    fold.style.marginTop = '10px';
    const summary = document.createElement('summary');
    summary.className = 'advanced-fold-summary';
    summary.textContent = 'Datos médicos opcionales (apto, obra social, alergias)';
    const foldBody = document.createElement('div');
    foldBody.className = 'advanced-fold-body';
    const optGrid = document.createElement('div');
    optGrid.className = 'profile-form-grid';
    const clr = medicalClearanceState(p.medical.clearanceExpiry);
    const expInp = makeTextInput(p.medical.clearanceExpiry, 'date', '', 12, (v) => { p.medical.clearanceExpiry = v; });
    optGrid.appendChild(fieldRow('Vencimiento apto médico' + (clr.status !== 'missing' ? ' · ' + clr.label : ''), expInp));
    optGrid.appendChild(fieldRow('Grupo sanguíneo', makeTextInput(p.medical.bloodType, 'text', 'Ej: O+', 8, (v) => { p.medical.bloodType = v; })));
    optGrid.appendChild(fieldRow('Obra social / Seguro', makeTextInput(p.medical.insurance, 'text', 'Ej: OSDE / Swiss', 64, (v) => { p.medical.insurance = v; })));
    foldBody.appendChild(optGrid);
    foldBody.appendChild(
      fieldRow(
        'Alergias / Medicación',
        makeTextInput(p.medical.allergies, 'text', 'Ej: Ninguna / Ibuprofeno', 160, (v) => { p.medical.allergies = v; })
      )
    );
    fold.appendChild(summary);
    fold.appendChild(foldBody);
    profilePaneMedical.appendChild(fold);

    renderCustomFieldsSection(
      profilePaneMedical,
      p,
      'medical',
      'Otros datos físicos / controles manuales',
      'Ej: Kinesiólogo / Test CMJ',
      'Ej: Lic. Gómez · Salto 42 cm'
    );
  }

  function renderProfileGymPane(p) {
    if (!profilePaneGym) return;
    profilePaneGym.innerHTML = '';
    if (!Array.isArray(p.gymMaxes)) p.gymMaxes = [];

    // Summary PR cards
    const prMap = new Map();
    DEFAULT_GYM_LIFTS.forEach((l) => prMap.set(l.key, { label: l.label, best: 0, last: 0, prev: 0, date: '', unit: l.unit }));
    const sorted = p.gymMaxes.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    sorted.forEach((g) => {
      const k = g.liftKey || normalizeHeader(g.label);
      if (!prMap.has(k)) prMap.set(k, { label: g.label, best: 0, last: 0, prev: 0, date: '', unit: g.unit || 'kg' });
      const cur = prMap.get(k);
      cur.prev = cur.last;
      cur.last = Number(g.weight) || 0;
      cur.date = g.date || '';
      if (cur.last > cur.best) cur.best = cur.last;
    });

    const cards = document.createElement('div');
    cards.className = 'profile-pr-grid';
    prMap.forEach((entry) => {
      if (entry.best <= 0 && !DEFAULT_GYM_LIFTS.some((d) => d.label === entry.label)) return;
      const c = document.createElement('div');
      c.className = 'profile-kpi-card';
      const v = document.createElement('div');
      v.className = 'profile-kpi-val';
      v.textContent = entry.best > 0 ? entry.best + ' ' + entry.unit : '—';
      const delta = entry.prev > 0 && entry.last !== entry.prev ? entry.last - entry.prev : 0;
      const l = document.createElement('div');
      l.className = 'profile-kpi-lbl';
      l.textContent =
        entry.label +
        (delta !== 0 ? ' (' + (delta > 0 ? '+' : '') + delta + ' kg)' : '');
      c.appendChild(v);
      c.appendChild(l);
      cards.appendChild(c);
    });
    profilePaneGym.appendChild(cards);

    // Add PR form
    const addBox = document.createElement('div');
    addBox.className = 'profile-inline-add';
    const liftSel = document.createElement('select');
    liftSel.className = 'input';
    DEFAULT_GYM_LIFTS.forEach((l) => {
      const o = document.createElement('option');
      o.value = l.key;
      o.textContent = l.label;
      liftSel.appendChild(o);
    });
    const customOpt = document.createElement('option');
    customOpt.value = '__custom__';
    customOpt.textContent = 'Otro ejercicio...';
    liftSel.appendChild(customOpt);

    const customNameInp = makeTextInput('', 'text', 'Nombre ejercicio', 40, () => {});
    customNameInp.classList.add('is-hidden');
    liftSel.addEventListener('change', () => {
      customNameInp.classList.toggle('is-hidden', liftSel.value !== '__custom__');
    });

    const wtInp = makeTextInput('', 'number', 'kg', 8, () => {});
    wtInp.step = '0.5';
    const dtInp = makeTextInput(todayIso(), 'date', '', 12, () => {});
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn btn-primary btn-sm';
    addBtn.textContent = '+ Registrar PR';
    addBtn.addEventListener('click', () => {
      const wt = parseFloat(wtInp.value);
      if (!Number.isFinite(wt) || wt <= 0) {
        notifyToast('Ingresá un peso válido en kg');
        return;
      }
      const isCustom = liftSel.value === '__custom__';
      const label = isCustom
        ? customNameInp.value.trim() || 'Ejercicio'
        : (DEFAULT_GYM_LIFTS.find((l) => l.key === liftSel.value) || DEFAULT_GYM_LIFTS[0]).label;
      const liftKey = isCustom ? slugify(label) : liftSel.value;
      p.gymMaxes.unshift({
        id: uid('pr'),
        liftKey,
        label,
        weight: wt,
        unit: 'kg',
        date: dtInp.value || todayIso()
      });
      p.gymMaxes.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      persistRoster();
      renderProfileGymPane(p);
    });

    addBox.appendChild(liftSel);
    addBox.appendChild(customNameInp);
    addBox.appendChild(wtInp);
    addBox.appendChild(dtInp);
    addBox.appendChild(addBtn);
    profilePaneGym.appendChild(addBox);

    const list = document.createElement('div');
    list.className = 'profile-log-list';
    if (p.gymMaxes.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent = 'Todavía no registraste pesos máximos (1RM) para este jugador.';
      list.appendChild(empty);
    } else {
      p.gymMaxes.slice(0, 50).forEach((rec, idx) => {
        const row = document.createElement('div');
        row.className = 'profile-log-row';
        const left = document.createElement('span');
        left.textContent = formatDateShort(rec.date) + ' · ' + rec.label;
        const right = document.createElement('div');
        right.style.display = 'flex';
        right.style.alignItems = 'center';
        right.style.gap = '8px';
        const val = document.createElement('strong');
        val.style.fontFamily = 'var(--font-mono)';
        val.style.color = 'var(--accent-sky)';
        val.textContent = rec.weight + ' ' + (rec.unit || 'kg');
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'icon-btn';
        del.style.width = '24px';
        del.style.height = '24px';
        del.textContent = '×';
        del.addEventListener('click', () => {
          p.gymMaxes.splice(idx, 1);
          persistRoster();
          renderProfileGymPane(p);
        });
        right.appendChild(val);
        right.appendChild(del);
        row.appendChild(left);
        row.appendChild(right);
        list.appendChild(row);
      });
    }
    profilePaneGym.appendChild(list);

    renderCustomFieldsSection(
      profilePaneGym,
      p,
      'gym',
      'Datos / objetivos manuales de gimnasio',
      'Ej: Test Bronco / Frecuencia',
      'Ej: 4:52 · 3 veces/semana'
    );
  }

  function renderProfileStatsPane(p) {
    if (!profilePaneStats) return;
    profilePaneStats.innerHTML = '';
    if (!Array.isArray(p.matchLogs)) p.matchLogs = [];
    const sp = p.sport || getSport();
    const sum = calcPlayerStatsSummary(p, {
      venueFilter: statsVenueFilter,
      query: statsSearchFilter
    });

    // KPI Cards with totals + per-match averages / effectiveness %
    const kpis = document.createElement('div');
    kpis.className = 'profile-pr-grid';
    const baseCards = [
      { label: 'Partidos jugados', val: String(sum.matches), sub: sum.minutes > 0 ? sum.minutes + ' min' : '' },
      { label: 'Rendimiento prom.', val: sum.avgRating + (sum.avgRating !== '—' ? ' / 10' : ''), sub: '' }
    ];
    sum.schema.slice(0, 12).forEach((f) => {
      const disp = formatKpiDisplayForMetric(f, sum);
      baseCards.push({ label: f.label, val: disp.main, sub: disp.sub });
    });
    baseCards.forEach((c) => {
      const box = document.createElement('div');
      box.className = 'profile-kpi-card';
      const v = document.createElement('div');
      v.className = 'profile-kpi-val';
      v.textContent = c.val;
      const l = document.createElement('div');
      l.className = 'profile-kpi-lbl';
      l.textContent = c.label;
      box.appendChild(v);
      box.appendChild(l);
      if (c.sub) {
        const s = document.createElement('div');
        s.className = 'profile-kpi-sub';
        s.textContent = c.sub;
        box.appendChild(s);
      }
      kpis.appendChild(box);
    });
    profilePaneStats.appendChild(kpis);

    // Rating evolution sparkline chart
    const sparkSvg = buildRatingSparklineSvg(sum.filteredLogs);
    if (sparkSvg) {
      const spCard = document.createElement('div');
      spCard.className = 'stats-spark-card';
      const spHead = document.createElement('span');
      spHead.className = 'field-label';
      spHead.style.margin = '0';
      spHead.textContent = 'Evolución de valoración (últimos partidos)';
      spCard.appendChild(spHead);
      spCard.appendChild(sparkSvg);
      profilePaneStats.appendChild(spCard);
    }

    // Filters bar (venue + rival/tournament search)
    const fBar = document.createElement('div');
    fBar.className = 'stats-filter-bar';
    [
      { v: 'all', t: 'Todos' },
      { v: 'home', t: 'Local' },
      { v: 'away', t: 'Visitante' },
      { v: 'neutral', t: 'Neutral' }
    ].forEach((opt) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'stats-filter-pill' + (statsVenueFilter === opt.v ? ' active' : '');
      pill.textContent = opt.t;
      pill.addEventListener('click', () => {
        statsVenueFilter = opt.v;
        renderProfileStatsPane(p);
      });
      fBar.appendChild(pill);
    });
    const qInp = document.createElement('input');
    qInp.type = 'search';
    qInp.className = 'input';
    qInp.style.maxWidth = '200px';
    qInp.style.height = '30px';
    qInp.style.fontSize = '12px';
    qInp.placeholder = 'Filtrar rival o torneo...';
    qInp.value = statsSearchFilter;
    qInp.addEventListener('input', () => {
      statsSearchFilter = qInp.value;
      renderProfileStatsPane(p);
    });
    fBar.appendChild(qInp);
    profilePaneStats.appendChild(fBar);

    // Sport-wide metrics manager (collapsible so it stays tidy)
    const mFold = document.createElement('details');
    mFold.className = 'advanced-fold';
    mFold.style.marginTop = '8px';
    const mSum = document.createElement('summary');
    mSum.textContent = 'Editar / ordenar / agregar métricas del equipo';
    const mBody = document.createElement('div');
    mBody.style.marginTop = '6px';
    renderStatMetricsManager(mBody, sp, () => renderProfileStatsPane(p));
    mFold.appendChild(mSum);
    mFold.appendChild(mBody);
    profilePaneStats.appendChild(mFold);

    // Add individual match log form
    const formCard = document.createElement('div');
    formCard.className = 'cloud-card-box';
    formCard.style.marginTop = '8px';
    const topGrid = document.createElement('div');
    topGrid.className = 'profile-inline-add';
    const dtInp = makeTextInput(todayIso(), 'date', '', 12, () => {});
    const rivalInp = makeTextInput('', 'text', 'Rival', 48, () => {});
    const venueSel = document.createElement('select');
    venueSel.className = 'input';
    [
      { v: 'home', t: 'Local' },
      { v: 'away', t: 'Visitante' },
      { v: 'neutral', t: 'Neutral' }
    ].forEach((o) => {
      const opt = document.createElement('option');
      opt.value = o.v;
      opt.textContent = o.t;
      venueSel.appendChild(opt);
    });
    const ratingInp = makeTextInput('', 'number', 'Punt. 1-10', 4, () => {});
    ratingInp.min = '1';
    ratingInp.max = '10';
    ratingInp.step = '0.5';
    topGrid.appendChild(dtInp);
    topGrid.appendChild(rivalInp);
    topGrid.appendChild(venueSel);
    topGrid.appendChild(ratingInp);
    formCard.appendChild(topGrid);

    const statInputs = {};
    const statGrid = document.createElement('div');
    statGrid.className = 'profile-stats-input-grid';
    sum.schema.forEach((f) => {
      if (f.kind === 'ratio') {
        const pair = document.createElement('div');
        pair.className = 'ratio-input-pair';
        const okI = makeTextInput('', 'number', 'A', 5, () => {});
        okI.min = '0';
        const sl = document.createElement('span');
        sl.textContent = '/';
        const attI = makeTextInput('', 'number', 'I', 5, () => {});
        attI.min = '0';
        pair.appendChild(okI);
        pair.appendChild(sl);
        pair.appendChild(attI);
        statInputs[f.key] = { kind: 'ratio', okI, attI };
        statGrid.appendChild(fieldRow(f.label + ' (A/I)', pair));
      } else {
        const el = makeTextInput('', 'number', '0', 6, () => {});
        el.min = '0';
        el.step = f.kind === 'avg' ? '0.1' : '1';
        statInputs[f.key] = { kind: f.kind || 'sum', el };
        statGrid.appendChild(fieldRow(f.label, el));
      }
    });
    formCard.appendChild(statGrid);

    const noteInp = makeTextInput('', 'text', 'Evaluación / notas de rendimiento del partido...', 200, () => {});
    formCard.appendChild(noteInp);

    const saveMatchBtn = document.createElement('button');
    saveMatchBtn.type = 'button';
    saveMatchBtn.className = 'btn btn-primary btn-sm';
    saveMatchBtn.style.alignSelf = 'flex-start';
    saveMatchBtn.textContent = '+ Registrar partido';
    saveMatchBtn.addEventListener('click', () => {
      const statsObj = {};
      sum.schema.forEach((f) => {
        const ctrl = statInputs[f.key];
        if (!ctrl) return;
        if (ctrl.kind === 'ratio') {
          const ok = parseFloat(ctrl.okI.value) || 0;
          const att = parseFloat(ctrl.attI.value) || 0;
          if (ok > 0 || att > 0) statsObj[f.key] = { ok, att };
        } else {
          const val = parseFloat(ctrl.el.value);
          if (Number.isFinite(val) && val > 0) statsObj[f.key] = val;
        }
      });
      p.matchLogs.unshift({
        id: uid('ml'),
        date: dtInp.value || todayIso(),
        rival: rivalInp.value.trim() || 'Partido',
        venue: venueSel.value || 'home',
        rating: parseFloat(ratingInp.value) || 0,
        stats: statsObj,
        note: noteInp.value.trim()
      });
      p.matchLogs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      persistRoster();
      renderProfileStatsPane(p);
    });
    formCard.appendChild(saveMatchBtn);
    profilePaneStats.appendChild(formCard);

    // Match history with inline editing
    const list = document.createElement('div');
    list.className = 'profile-log-list';
    if (sum.filteredLogs.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent = p.matchLogs.length === 0
        ? 'Sin partidos cargados todavía.'
        : 'Ningún partido coincide con el filtro actual.';
      list.appendChild(empty);
    } else {
      sum.filteredLogs.forEach((ml) => {
        const origIdx = p.matchLogs.indexOf(ml);
        const isEditing = editingMatchLogId === ml.id;

        if (isEditing) {
          const eBox = document.createElement('div');
          eBox.className = 'match-log-edit-box';
          const eTop = document.createElement('div');
          eTop.className = 'profile-inline-add';
          const eDt = makeTextInput(ml.date || todayIso(), 'date', '', 12, () => {});
          const eRiv = makeTextInput(ml.rival || '', 'text', 'Rival', 48, () => {});
          const eVen = document.createElement('select');
          eVen.className = 'input';
          [
            { v: 'home', t: 'Local' },
            { v: 'away', t: 'Visitante' },
            { v: 'neutral', t: 'Neutral' }
          ].forEach((o) => {
            const opt = document.createElement('option');
            opt.value = o.v;
            opt.textContent = o.t;
            eVen.appendChild(opt);
          });
          eVen.value = ml.venue || 'home';
          const eRt = makeTextInput(ml.rating > 0 ? String(ml.rating) : '', 'number', 'Punt.', 4, () => {});
          eRt.min = '1';
          eRt.max = '10';
          eRt.step = '0.5';
          eTop.appendChild(eDt);
          eTop.appendChild(eRiv);
          eTop.appendChild(eVen);
          eTop.appendChild(eRt);
          eBox.appendChild(eTop);

          const eCtrls = {};
          const eGrid = document.createElement('div');
          eGrid.className = 'profile-stats-input-grid';
          sum.schema.forEach((f) => {
            const raw = ml.stats && ml.stats[f.key];
            if (f.kind === 'ratio') {
              const pair = document.createElement('div');
              pair.className = 'ratio-input-pair';
              const okI = makeTextInput(raw && typeof raw === 'object' ? String(raw.ok || '') : '', 'number', 'A', 5, () => {});
              const sl = document.createElement('span');
              sl.textContent = '/';
              const attI = makeTextInput(raw && typeof raw === 'object' ? String(raw.att || '') : '', 'number', 'I', 5, () => {});
              pair.appendChild(okI);
              pair.appendChild(sl);
              pair.appendChild(attI);
              eCtrls[f.key] = { kind: 'ratio', okI, attI };
              eGrid.appendChild(fieldRow(f.label + ' (A/I)', pair));
            } else {
              const el = makeTextInput(raw !== undefined && Number(raw) > 0 ? String(raw) : '', 'number', '0', 6, () => {});
              eCtrls[f.key] = { kind: f.kind || 'sum', el };
              eGrid.appendChild(fieldRow(f.label, el));
            }
          });
          eBox.appendChild(eGrid);
          const eNote = makeTextInput(ml.note || '', 'text', 'Nota del partido', 200, () => {});
          eBox.appendChild(eNote);

          const eBtns = document.createElement('div');
          eBtns.style.display = 'flex';
          eBtns.style.gap = '6px';
          const saveE = document.createElement('button');
          saveE.type = 'button';
          saveE.className = 'btn btn-primary btn-sm';
          saveE.textContent = 'Guardar cambios';
          saveE.addEventListener('click', () => {
            ml.date = eDt.value || todayIso();
            ml.rival = eRiv.value.trim() || 'Partido';
            ml.venue = eVen.value || 'home';
            ml.rating = parseFloat(eRt.value) || 0;
            ml.note = eNote.value.trim();
            const nextStats = Object.assign({}, ml.stats || {});
            sum.schema.forEach((f) => {
              const ctrl = eCtrls[f.key];
              if (!ctrl) return;
              if (ctrl.kind === 'ratio') {
                const ok = parseFloat(ctrl.okI.value) || 0;
                const att = parseFloat(ctrl.attI.value) || 0;
                if (ok > 0 || att > 0) nextStats[f.key] = { ok, att };
                else delete nextStats[f.key];
              } else {
                const val = parseFloat(ctrl.el.value);
                if (Number.isFinite(val) && val > 0) nextStats[f.key] = val;
                else delete nextStats[f.key];
              }
            });
            ml.stats = nextStats;
            // Keep linked team match updated if replicated
            if (ml.matchId) {
              const tm = teamMatches.find((m) => m && m.id === ml.matchId);
              if (tm && tm.playerStats) {
                tm.playerStats[p.id] = {
                  played: true,
                  rating: ml.rating,
                  stats: JSON.parse(JSON.stringify(ml.stats)),
                  note: ml.note
                };
                persistMatches();
              }
            }
            p.matchLogs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
            editingMatchLogId = null;
            persistRoster();
            renderProfileStatsPane(p);
          });
          const cancelE = document.createElement('button');
          cancelE.type = 'button';
          cancelE.className = 'btn btn-ghost btn-sm';
          cancelE.textContent = 'Cancelar';
          cancelE.addEventListener('click', () => {
            editingMatchLogId = null;
            renderProfileStatsPane(p);
          });
          eBtns.appendChild(saveE);
          eBtns.appendChild(cancelE);
          eBox.appendChild(eBtns);
          list.appendChild(eBox);
          return;
        }

        const row = document.createElement('div');
        row.className = 'profile-log-row profile-match-log';
        const left = document.createElement('div');
        const head = document.createElement('strong');
        const venueTxt = ml.venue === 'away' ? 'Visit.' : ml.venue === 'neutral' ? 'Neutr.' : 'Local';
        head.textContent =
          formatDateShort(ml.date) +
          ' vs ' +
          ml.rival +
          ' · ' +
          venueTxt +
          (ml.rating > 0 ? ' · ★ ' + ml.rating + '/10' : '') +
          (ml.matchId ? ' · Equipo' : '');
        const detail = document.createElement('div');
        detail.className = 'logo-uploader-sub';
        const sParts = sum.schema
          .map((f) => {
            const valStr = formatStatEntryValue(f, ml.stats && ml.stats[f.key]);
            return valStr ? f.label + ': ' + valStr : '';
          })
          .filter(Boolean);
        detail.textContent = sParts.concat(ml.note ? [ml.note] : []).join(' · ') || 'Sin estadísticas numéricas';
        left.appendChild(head);
        left.appendChild(detail);

        const acts = document.createElement('div');
        acts.className = 'match-log-actions';
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn btn-ghost btn-sm';
        editBtn.style.height = '24px';
        editBtn.style.padding = '0 7px';
        editBtn.textContent = 'Editar';
        editBtn.addEventListener('click', () => {
          editingMatchLogId = ml.id;
          renderProfileStatsPane(p);
        });
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'icon-btn';
        del.style.width = '24px';
        del.style.height = '24px';
        del.textContent = '×';
        del.addEventListener('click', () => {
          if (origIdx >= 0) p.matchLogs.splice(origIdx, 1);
          persistRoster();
          renderProfileStatsPane(p);
        });
        acts.appendChild(editBtn);
        acts.appendChild(del);
        row.appendChild(left);
        row.appendChild(acts);
        list.appendChild(row);
      });
    }
    profilePaneStats.appendChild(list);

    renderCustomFieldsSection(
      profilePaneStats,
      p,
      'stats',
      'Otros datos / observaciones puntuales',
      'Ej: Rol en pelota parada / Objetivo',
      'Ej: Pateador principal'
    );
  }

  function renderProfileModal() {
    const p = getPlayerById(activePlayerId);
    if (!p || !profileModal) return;
    renderProfileHeader(p);
    if (profileTabs) {
      profileTabs.querySelectorAll('[data-profile-tab]').forEach((btn) => {
        const isAct = btn.dataset.profileTab === activeProfileTab;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', String(isAct));
      });
    }
    if (profilePaneBasic) profilePaneBasic.classList.toggle('is-hidden', activeProfileTab !== 'basic');
    if (profilePaneAttendance) profilePaneAttendance.classList.toggle('is-hidden', activeProfileTab !== 'attendance');
    if (profilePaneMedical) profilePaneMedical.classList.toggle('is-hidden', activeProfileTab !== 'medical');
    if (profilePaneGym) profilePaneGym.classList.toggle('is-hidden', activeProfileTab !== 'gym');
    if (profilePaneStats) profilePaneStats.classList.toggle('is-hidden', activeProfileTab !== 'stats');

    if (activeProfileTab === 'basic') renderProfileBasicPane(p);
    else if (activeProfileTab === 'attendance') renderProfileAttendancePane(p);
    else if (activeProfileTab === 'medical') renderProfileMedicalPane(p);
    else if (activeProfileTab === 'gym') renderProfileGymPane(p);
    else if (activeProfileTab === 'stats') renderProfileStatsPane(p);
  }

  function openPlayerProfile(playerId, tabOpt) {
    const p = getPlayerById(playerId);
    if (!p || !profileModal) return;
    activePlayerId = p.id;
    activeProfileTab = tabOpt || 'basic';
    pendingDeletePlayerId = null;
    profileModal.classList.add('open');
    renderProfileModal();
  }

  function openOrCreatePlayerByName(name, divisionOpt, dorsalOpt, positionOpt, photoDataOpt) {
    const sp = getSport();
    const existing = findPlayerByName(name, sp);
    if (existing) {
      openPlayerProfile(existing.id);
      return existing;
    }
    const created = buildEmptyPlayer(sp, divisionOpt || (getDivisions(sp)[0] && getDivisions(sp)[0].id) || 'primera', {
      name: String(name || '').trim(),
      dorsal: dorsalOpt || '',
      position: positionOpt || '',
      photoData: photoDataOpt || ''
    });
    getPlayers(sp).push(created);
    persistRoster();
    openPlayerProfile(created.id);
    return created;
  }

  function closeProfileModal() {
    const p = getPlayerById(activePlayerId);
    if (p) {
      p.updatedAt = new Date().toISOString();
      notifyRosterChanged(p);
    }
    if (profileModal) profileModal.classList.remove('open');
    if (isTeamViewOpen()) {
      renderRosterModal();
    }
  }

  // ---------- Wire Events ----------
  if (btnTeamAddGroup && teamNewGroupForm && teamNewGroupInput) {
    btnTeamAddGroup.addEventListener('click', () => {
      btnTeamAddGroup.classList.add('is-hidden');
      teamNewGroupForm.classList.remove('is-hidden');
      teamNewGroupInput.value = '';
      teamNewGroupInput.focus();
    });
    if (btnTeamCancelGroup) {
      btnTeamCancelGroup.addEventListener('click', () => {
        teamNewGroupForm.classList.add('is-hidden');
        btnTeamAddGroup.classList.remove('is-hidden');
      });
    }
    teamNewGroupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const label = (teamNewGroupInput.value || '').trim().slice(0, 32);
      if (!label) {
        notifyToast('Escribí el nombre del grupo o división');
        return;
      }
      const sp = getSport();
      if (deps && typeof deps.ensureDivision === 'function') {
        const created = deps.ensureDivision(sp, label);
        if (created && created.id) {
          filterDivision = created.id;
        }
        notifyToast('Grupo creado: ' + label);
        teamNewGroupForm.classList.add('is-hidden');
        btnTeamAddGroup.classList.remove('is-hidden');
        renderRosterModal();
        if (deps && typeof deps.onRosterChanged === 'function') deps.onRosterChanged();
      } else {
        notifyToast('Creá grupos desde el panel de plantilla');
      }
    });
  }
  if (matchesDivFilter) {
    matchesDivFilter.addEventListener('change', () => {
      matchesFilterDiv = matchesDivFilter.value || 'all';
      renderMatchesTab();
    });
  }
  if (btnMatchNew) {
    btnMatchNew.addEventListener('click', () => {
      const sp = getSport();
      const targetDiv =
        matchesFilterDiv !== 'all'
          ? matchesFilterDiv
          : (deps && typeof deps.getActiveDivision === 'function' && deps.getActiveDivision()) ||
            (getDivisions(sp)[0] && getDivisions(sp)[0].id) ||
            'primera';
      const newMatch = {
        id: uid('mt'),
        sport: sp,
        divisionId: targetDiv,
        date: todayIso(),
        rival: '',
        venue: 'home',
        scoreFor: '',
        scoreAgainst: '',
        tournament: '',
        playerStats: {}
      };
      teamMatches.unshift(newMatch);
      persistMatches();
      activeMatchId = newMatch.id;
      pendingDeleteMatchId = null;
      renderMatchesTab();
    });
  }
  if (rosterModalTabs) {
    rosterModalTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-roster-tab]');
      if (!btn) return;
      currentModalTab = btn.dataset.rosterTab;
      renderRosterModal();
    });
  }
  if (rosterSearchInput) {
    rosterSearchInput.addEventListener('input', () => {
      searchQuery = rosterSearchInput.value;
      renderRosterTable();
    });
  }
  if (rosterDivisionFilter) {
    rosterDivisionFilter.addEventListener('change', () => {
      filterDivision = rosterDivisionFilter.value || 'all';
      renderRosterTable();
    });
  }
  if (btnRosterAddPlayer) {
    btnRosterAddPlayer.addEventListener('click', () => {
      const sp = getSport();
      const targetDiv =
        filterDivision !== 'all'
          ? filterDivision
          : (deps && typeof deps.getActiveDivision === 'function' && deps.getActiveDivision()) ||
            (getDivisions(sp)[0] && getDivisions(sp)[0].id) ||
            'primera';
      const created = buildEmptyPlayer(sp, targetDiv, { name: '' });
      getPlayers(sp).push(created);
      persistRoster();
      openPlayerProfile(created.id, 'basic');
    });
  }
  if (btnRosterExportCsv) btnRosterExportCsv.addEventListener('click', exportRosterCsv);
  if (btnRosterImportCsv && rosterCsvFileInput) {
    btnRosterImportCsv.addEventListener('click', () => {
      rosterCsvFileInput.value = '';
      rosterCsvFileInput.click();
    });
    rosterCsvFileInput.addEventListener('change', () => {
      const f = rosterCsvFileInput.files && rosterCsvFileInput.files[0];
      if (f) importRosterCsvFile(f);
    });
  }

  // Attendance bulk events
  if (attDateInput) attDateInput.addEventListener('change', () => { bulkStatusDraft = {}; renderBulkAttendance(); });
  if (attTypeSelect) attTypeSelect.addEventListener('change', () => { bulkStatusDraft = {}; renderBulkAttendance(); });
  if (attDivisionSelect) attDivisionSelect.addEventListener('change', renderBulkAttendance);
  if (btnAttMarkAllPresent) {
    btnAttMarkAllPresent.addEventListener('click', () => {
      const sp = getSport();
      const selDiv = attDivisionSelect ? attDivisionSelect.value : 'all';
      getPlayers(sp)
        .filter((p) => selDiv === 'all' || p.divisionId === selDiv)
        .forEach((p) => { bulkStatusDraft[p.id] = 'present'; });
      renderBulkAttendance();
    });
  }
  if (btnAttSaveBulk) btnAttSaveBulk.addEventListener('click', saveBulkAttendance);

  // Gym tab events
  if (btnGymNewRoutine) btnGymNewRoutine.addEventListener('click', createNewRoutine);
  if (btnGymAddExercise) {
    btnGymAddExercise.addEventListener('click', () => {
      const active = getActiveRoutine();
      if (!active) return;
      if (!Array.isArray(active.exercises)) active.exercises = [];
      const lastDay = active.exercises.length > 0 ? active.exercises[active.exercises.length - 1].day : 'Día 1';
      active.exercises.push({ day: lastDay, name: '', sets: '3', reps: '10', load: '', rest: '90s' });
      renderGymExercisesEditor(active);
    });
  }
  if (btnGymSaveRoutine) {
    btnGymSaveRoutine.addEventListener('click', () => {
      const active = syncActiveRoutineFromInputs();
      if (!active) return;
      renderGymTab();
      notifyToast('Rutina guardada correctamente');
    });
  }
  if (btnGymDeleteRoutine) {
    btnGymDeleteRoutine.addEventListener('click', () => {
      const active = getActiveRoutine();
      if (!active) return;
      if (pendingDeleteRoutineId !== active.id) {
        pendingDeleteRoutineId = active.id;
        btnGymDeleteRoutine.textContent = '¿Eliminar?';
        return;
      }
      gymRoutines = gymRoutines.filter((r) => r.id !== active.id);
      activeRoutineId = null;
      pendingDeleteRoutineId = null;
      persistRoutines();
      renderGymTab();
      notifyToast('Rutina eliminada');
    });
  }
  if (gymAttachInput) {
    gymAttachInput.addEventListener('change', () => {
      const active = getActiveRoutine();
      const file = gymAttachInput.files && gymAttachInput.files[0];
      if (!active || !file) return;
      if (file.size > 1500000) {
        notifyToast('El archivo adjunto debe pesar menos de 1.5 MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = (evt) => {
        active.attachmentName = file.name;
        active.attachmentData = String((evt.target && evt.target.result) || '');
        persistRoutines();
        renderGymTab();
        notifyToast('Archivo adjuntado: ' + file.name);
      };
      reader.readAsDataURL(file);
    });
  }
  if (btnGymAttachClear) {
    btnGymAttachClear.addEventListener('click', () => {
      const active = getActiveRoutine();
      if (!active) return;
      active.attachmentName = '';
      active.attachmentData = '';
      persistRoutines();
      renderGymTab();
    });
  }
  if (btnGymDownloadPdf) {
    btnGymDownloadPdf.addEventListener('click', () => {
      const r = syncActiveRoutineFromInputs();
      if (r) downloadRoutinePdf(r);
    });
  }
  if (btnGymSendEmail) {
    btnGymSendEmail.addEventListener('click', () => {
      const r = syncActiveRoutineFromInputs();
      if (r) sendRoutineEmail(r);
    });
  }
  if (btnGymSendWhatsApp) {
    btnGymSendWhatsApp.addEventListener('click', () => {
      const r = syncActiveRoutineFromInputs();
      if (r) sendRoutineWhatsApp(r);
    });
  }
  if (btnGymCopyMsg) {
    btnGymCopyMsg.addEventListener('click', () => {
      const r = syncActiveRoutineFromInputs();
      if (r) copyRoutineText(r);
    });
  }

  // Player Profile modal events
  if (btnCloseProfileModal) btnCloseProfileModal.addEventListener('click', closeProfileModal);
  if (profileModal) {
    profileModal.addEventListener('click', (e) => {
      if (e.target === profileModal) closeProfileModal();
    });
  }
  if (profileTabs) {
    profileTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-profile-tab]');
      if (!btn) return;
      activeProfileTab = btn.dataset.profileTab;
      renderProfileModal();
    });
  }
  if (btnProfileUploadPhoto && profilePhotoFileInput) {
    btnProfileUploadPhoto.addEventListener('click', () => {
      profilePhotoFileInput.value = '';
      profilePhotoFileInput.click();
    });
    profilePhotoFileInput.addEventListener('change', () => {
      const file = profilePhotoFileInput.files && profilePhotoFileInput.files[0];
      const p = getPlayerById(activePlayerId);
      if (!file || !p) return;
      compressPhoto4x4(file)
        .then((dataUrl) => {
          p.photoData = dataUrl;
          renderProfileHeader(p);
          notifyRosterChanged(p);
          notifyToast('Foto 4×4 actualizada y vinculada a la plantilla de partido');
        })
        .catch((err) => notifyToast((err && err.message) || 'No se pudo procesar la foto'));
    });
  }
  if (btnProfileRemovePhoto) {
    btnProfileRemovePhoto.addEventListener('click', () => {
      const p = getPlayerById(activePlayerId);
      if (!p) return;
      p.photoData = '';
      renderProfileHeader(p);
      notifyRosterChanged(p);
    });
  }
  if (btnProfileSave) {
    btnProfileSave.addEventListener('click', () => {
      const p = getPlayerById(activePlayerId);
      if (!p) return;
      if (!p.name.trim()) {
        notifyToast('Ingresá al menos el nombre del jugador');
        return;
      }
      p.updatedAt = new Date().toISOString();
      notifyRosterChanged(p);
      notifyToast('Perfil de ' + p.name + ' guardado');
      closeProfileModal();
    });
  }
  if (btnProfileDelete) {
    btnProfileDelete.addEventListener('click', () => {
      const p = getPlayerById(activePlayerId);
      if (!p) return;
      if (pendingDeletePlayerId !== p.id) {
        pendingDeletePlayerId = p.id;
        btnProfileDelete.textContent = '¿Eliminar?';
        return;
      }
      const sp = p.sport || getSport();
      rosterBySport[sp] = getPlayers(sp).filter((x) => x.id !== p.id);
      persistRoster();
      activePlayerId = null;
      pendingDeletePlayerId = null;
      if (profileModal) profileModal.classList.remove('open');
      if (isTeamViewOpen()) renderRosterModal();
      if (deps && typeof deps.onRosterChanged === 'function') deps.onRosterChanged();
      notifyToast('Jugador eliminado del plantel');
    });
  }

  // Sync player self-load forms button
  if (btnRosterSyncForms) {
    btnRosterSyncForms.addEventListener('click', () => {
      syncPlayerFormsFromCloud(false);
    });
  }

  // Single player self-load link buttons inside profile modal
  if (btnProfileCopySelfLink) {
    btnProfileCopySelfLink.addEventListener('click', async () => {
      const p = getPlayerById(activePlayerId);
      if (!p) return;
      try {
        const url = await ensurePlayerSelfFormLink(p);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url);
        }
        notifyToast('Link de auto-carga copiado para ' + p.name);
      } catch (err) {
        notifyToast((err && err.message) || 'Iniciá sesión para generar links de jugadores');
      }
    });
  }
  if (btnProfileSendSelfWa) {
    btnProfileSendSelfWa.addEventListener('click', async () => {
      const p = getPlayerById(activePlayerId);
      if (!p) return;
      const makeSelfMsg = (url) =>
        'Hola ' +
        (p.nickname || p.name.split(' ')[0] || p.name) +
        ' 👋\nCompletá tu foto 4×4, datos básicos, gimnasio y avisá si tenés alguna molestia o lesión física desde acá:\n' +
        url;
      // Fast synchronous path when link already exists (never blocked by popup blocker)
      if (p.formToken) {
        const waUrl = buildWhatsAppUrl(p.phone, makeSelfMsg(getSelfFormUrl(p.formToken)));
        openExternalLink(waUrl);
        notifyToast('Abriendo WhatsApp de ' + p.name);
        return;
      }
      const prevLabel = btnProfileSendSelfWa.textContent;
      btnProfileSendSelfWa.disabled = true;
      btnProfileSendSelfWa.textContent = 'Generando link...';
      try {
        const url = await ensurePlayerSelfFormLink(p);
        const waUrl = buildWhatsAppUrl(p.phone, makeSelfMsg(url));
        btnProfileSendSelfWa.textContent = 'Abrir WhatsApp ↗';
        btnProfileSendSelfWa.disabled = false;
        showBulkWhatsAppFallback(p.name, waUrl);
        openExternalLink(waUrl);
        notifyToast('Link listo: si no se abrió WhatsApp, hacé clic de nuevo en "Abrir WhatsApp ↗"');
      } catch (err) {
        btnProfileSendSelfWa.textContent = prevLabel;
        btnProfileSendSelfWa.disabled = false;
        notifyToast((err && err.message) || 'Iniciá sesión para generar links de jugadores');
      }
    });
  }

  // Bulk send tab events
  [bulkSendTypeSelect, bulkSendDivSelect, bulkSendRoutineSelect].forEach((el) => {
    if (el) el.addEventListener('change', () => { setBulkStatus('', ''); renderBulkSendTab(); });
  });
  if (bulkSendNoteInput) {
    bulkSendNoteInput.addEventListener('input', () => renderBulkSendTab());
  }
  if (btnBulkPrepare) {
    btnBulkPrepare.addEventListener('click', async () => {
      const type = bulkSendTypeSelect ? bulkSendTypeSelect.value : 'profile';
      const players = getBulkTargetPlayers();
      if (players.length === 0) {
        setBulkStatus('No hay jugadores cargados en el grupo seleccionado.', 'warn');
        return;
      }
      if (type !== 'profile') {
        renderBulkSendTab();
        setBulkStatus('Envío preparado para ' + players.length + ' jugadores.', 'ok');
        return;
      }
      btnBulkPrepare.disabled = true;
      btnBulkPrepare.textContent = 'Generando links...';
      setBulkStatus('Generando enlaces personales seguros...', 'warn');
      let okCount = 0;
      try {
        for (let i = 0; i < players.length; i++) {
          await ensurePlayerSelfFormLink(players[i]);
          okCount += 1;
        }
        renderBulkSendTab();
        setBulkStatus('Listos ' + okCount + ' links personales para enviar por WhatsApp, Mail o copiar al grupo.', 'ok');
      } catch (err) {
        renderBulkSendTab();
        setBulkStatus((err && err.message) || 'Iniciá sesión con tu correo verificado para generar los links.', 'err');
      } finally {
        btnBulkPrepare.disabled = false;
        btnBulkPrepare.textContent = 'Preparar envío masivo';
      }
    });
  }
  if (btnBulkSendEmail) {
    btnBulkSendEmail.addEventListener('click', () => {
      const type = bulkSendTypeSelect ? bulkSendTypeSelect.value : 'profile';
      const players = getBulkTargetPlayers();
      const emails = players.map((p) => (p.email || '').trim()).filter(Boolean);
      const routine = getSelectedBulkRoutine();
      const noteText = ((bulkSendNoteInput && bulkSendNoteInput.value) || '').trim();
      const subject =
        type === 'profile'
          ? 'Completá tu ficha de jugador · ' + getClubName()
          : type === 'routine'
            ? 'Nueva rutina de gimnasio: ' + ((routine && routine.title) || 'Actualización')
            : 'Resumen de estadísticas y rendimiento · ' + getClubName();
      const body = buildBulkGroupMessage(type, players, noteText, routine);
      const href =
        'mailto:?bcc=' +
        encodeURIComponent(emails.join(',')) +
        '&subject=' +
        encodeURIComponent(subject) +
        '&body=' +
        encodeURIComponent(body);
      openMailLink(href);
      setBulkStatus(
        emails.length > 0
          ? 'Mail preparado en CCO para ' + emails.length + ' jugadores.'
          : 'No hay correos cargados en este grupo (podés pegar los destinatarios en tu cliente de correo).',
        emails.length > 0 ? 'ok' : 'warn'
      );
    });
  }
  if (btnBulkCopyAll) {
    btnBulkCopyAll.addEventListener('click', async () => {
      const txt = (bulkSendPreview && bulkSendPreview.value) || '';
      if (!txt) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(txt);
        }
        setBulkStatus('Mensaje grupal copiado al portapapeles.', 'ok');
      } catch {
        setBulkStatus('Seleccioná el texto de la vista previa para copiarlo.', 'warn');
      }
    });
  }
  if (btnBulkWhatsAppGroup) {
    btnBulkWhatsAppGroup.addEventListener('click', (e) => {
      const txt = (bulkSendPreview && bulkSendPreview.value) || '';
      if (!txt) {
        e.preventDefault();
        setBulkStatus('No hay mensaje preparado para enviar.', 'warn');
        return;
      }
      if (btnBulkWhatsAppGroup.tagName === 'A') {
        btnBulkWhatsAppGroup.href = buildWhatsAppUrl('', txt);
      } else {
        openExternalLink(buildWhatsAppUrl('', txt));
      }
    });
  }
  if (btnBulkDownloadPdf) {
    btnBulkDownloadPdf.addEventListener('click', () => {
      const r = getSelectedBulkRoutine();
      if (r) downloadRoutinePdf(r);
      else setBulkStatus('Creá una rutina primero en "Rutinas de gimnasio".', 'warn');
    });
  }

  return {
    openRosterModal,
    openPlayerProfile,
    openOrCreatePlayerByName,
    searchPlayers,
    findPlayerByName,
    getPlayerById,
    getPlayers,
    exportRosterCsv,
    syncPlayerFormsFromCloud,
    refreshIfOpen: () => {
      if (isTeamViewOpen()) renderRosterModal();
    }
  };
}
