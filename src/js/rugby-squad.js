import { getLang } from './i18n.js';
import { loadCustomDivisionsMap, saveCustomDivisionsMap } from './squad-roster-module.js';

const STORAGE_SQUADS_KEY = 'tactika_rugby_squads_v1';
const STORAGE_SPORT_SQUADS_KEY = 'tactika_sport_squads_v1';
const STORAGE_SHOW_ON_BOARD_KEY = 'tactika_show_squad_board_v1';
const STORAGE_RIVALS_KEY = 'tactika_squad_rivals_v1';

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

const FOOTBALL_VARIANTS = {
  '11v11': {
    id: '11v11',
    size: 11,
    formationId: 'f11_433',
    label: 'Fútbol 11',
    starterSlots: [1, 2, 4, 6, 3, 5, 8, 10, 7, 9, 11],
    coords: {
      1: { x: 0.5, y: 0.905 },
      3: { x: 0.14, y: 0.72 },
      6: { x: 0.37, y: 0.75 },
      4: { x: 0.63, y: 0.75 },
      2: { x: 0.86, y: 0.72 },
      5: { x: 0.5, y: 0.54 },
      8: { x: 0.27, y: 0.44 },
      10: { x: 0.73, y: 0.44 },
      11: { x: 0.16, y: 0.21 },
      9: { x: 0.5, y: 0.165 },
      7: { x: 0.84, y: 0.21 }
    }
  },
  '9v9': {
    id: '9v9',
    size: 9,
    formationId: 'f9_332',
    label: 'Fútbol 9',
    starterSlots: [1, 3, 4, 2, 8, 5, 10, 11, 9],
    coords: {
      1: { x: 0.5, y: 0.905 },
      3: { x: 0.2, y: 0.73 },
      4: { x: 0.5, y: 0.76 },
      2: { x: 0.8, y: 0.73 },
      8: { x: 0.22, y: 0.48 },
      5: { x: 0.5, y: 0.52 },
      10: { x: 0.78, y: 0.48 },
      11: { x: 0.33, y: 0.2 },
      9: { x: 0.67, y: 0.2 }
    }
  },
  '7v7': {
    id: '7v7',
    size: 7,
    formationId: 'f7_231',
    label: 'Fútbol 7',
    starterSlots: [1, 2, 3, 8, 5, 10, 9],
    coords: {
      1: { x: 0.5, y: 0.905 },
      2: { x: 0.3, y: 0.73 },
      3: { x: 0.7, y: 0.73 },
      8: { x: 0.18, y: 0.46 },
      5: { x: 0.5, y: 0.51 },
      10: { x: 0.82, y: 0.46 },
      9: { x: 0.5, y: 0.19 }
    }
  },
  '5v5': {
    id: '5v5',
    size: 5,
    formationId: 'f5_121',
    label: 'Fútbol 5',
    starterSlots: [1, 2, 7, 10, 9],
    coords: {
      1: { x: 0.5, y: 0.9 },
      2: { x: 0.5, y: 0.68 },
      7: { x: 0.22, y: 0.44 },
      10: { x: 0.78, y: 0.44 },
      9: { x: 0.5, y: 0.2 }
    }
  }
};

export const SPORT_SQUAD_CONFIGS = {
  rugby: {
    id: 'rugby',
    name: 'Rugby XV',
    panelTitle: 'Plantel Superior · Día de Partido',
    posterHeadline: 'DÍA DE PARTIDO · RUGBY XV',
    footerLabel: 'Plantel Superior Rugby',
    boardMode: 'team',
    boardFormationId: 'xv_1331',
    starterCount: 15,
    totalSlots: 23,
    divisions: RUGBY_DIVISIONS,
    slots: DEFAULT_RUGBY_SLOTS,
    coords: {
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
    }
  },
  football: {
    id: 'football',
    name: 'Fútbol',
    panelTitle: 'Plantel · Fútbol',
    posterHeadline: 'DÍA DE PARTIDO · FÚTBOL',
    footerLabel: 'Plantel Fútbol',
    boardMode: 'full',
    boardFormationId: 'f11_433',
    starterCount: 11,
    totalSlots: 18,
    divisions: [
      { id: 'primera', label: 'Primera', badge: 'PRIMERA DIVISIÓN' },
      { id: 'reserva', label: 'Reserva', badge: 'RESERVA' },
      { id: 'juveniles', label: 'Juveniles', badge: 'JUVENILES' }
    ],
    slots: [
      { slot: 1, dorsal: '1', position: 'Arquero' },
      { slot: 2, dorsal: '2', position: 'Lateral Der. / Cierre' },
      { slot: 3, dorsal: '3', position: 'Lateral Izq.' },
      { slot: 4, dorsal: '4', position: 'Marcador Central' },
      { slot: 5, dorsal: '5', position: 'Volante Central' },
      { slot: 6, dorsal: '6', position: 'Marcador Central' },
      { slot: 7, dorsal: '7', position: 'Extremo Der.' },
      { slot: 8, dorsal: '8', position: 'Volante Mixto' },
      { slot: 9, dorsal: '9', position: 'Centrodelantero' },
      { slot: 10, dorsal: '10', position: 'Enganche / Volante' },
      { slot: 11, dorsal: '11', position: 'Extremo Izq.' },
      { slot: 12, dorsal: '12', position: 'Suplente ARQ' },
      { slot: 13, dorsal: '13', position: 'Suplente DEF' },
      { slot: 14, dorsal: '14', position: 'Suplente DEF' },
      { slot: 15, dorsal: '15', position: 'Suplente MED' },
      { slot: 16, dorsal: '16', position: 'Suplente MED' },
      { slot: 17, dorsal: '17', position: 'Suplente DEL' },
      { slot: 18, dorsal: '18', position: 'Suplente DEL' }
    ],
    coords: FOOTBALL_VARIANTS['11v11'].coords
  },
  futsal: {
    id: 'futsal',
    name: 'Futsal 5v5',
    panelTitle: 'Plantel · Futsal',
    posterHeadline: 'DÍA DE PARTIDO · FUTSAL 5V5',
    footerLabel: 'Plantel Futsal',
    boardMode: 'full',
    boardFormationId: 'fs_31',
    starterCount: 5,
    totalSlots: 12,
    divisions: [
      { id: 'primera', label: 'Primera / AFA', badge: 'PRIMERA FUTSAL' },
      { id: 'reserva', label: 'Reserva', badge: 'RESERVA FUTSAL' },
      { id: 'femenino', label: 'Femenino', badge: 'FUTSAL FEMENINO' }
    ],
    slots: [
      { slot: 1, dorsal: '1', position: 'Arquero' },
      { slot: 2, dorsal: '4', position: 'Cierre / Último' },
      { slot: 3, dorsal: '7', position: 'Ala Izquierda' },
      { slot: 4, dorsal: '8', position: 'Ala Derecha' },
      { slot: 5, dorsal: '10', position: 'Pívot' },
      { slot: 6, dorsal: '12', position: 'Suplente ARQ' },
      { slot: 7, dorsal: '2', position: 'Suplente Cierre' },
      { slot: 8, dorsal: '3', position: 'Suplente Ala' },
      { slot: 9, dorsal: '5', position: 'Suplente Universal' },
      { slot: 10, dorsal: '6', position: 'Suplente Ala' },
      { slot: 11, dorsal: '9', position: 'Suplente Pívot' },
      { slot: 12, dorsal: '11', position: 'Suplente Ala' }
    ],
    coords: {
      1: { x: 0.5, y: 0.89 },
      2: { x: 0.5, y: 0.67 },
      3: { x: 0.2, y: 0.44 },
      4: { x: 0.8, y: 0.44 },
      5: { x: 0.5, y: 0.19 }
    }
  },
  basketball: {
    id: 'basketball',
    name: 'Básquet 5v5',
    panelTitle: 'Plantel · Básquet',
    posterHeadline: 'DÍA DE PARTIDO · BÁSQUET 5V5',
    footerLabel: 'Plantel Básquet',
    boardMode: 'half',
    boardFormationId: 'b_5out',
    starterCount: 5,
    totalSlots: 12,
    divisions: [
      { id: 'primera', label: 'Primera', badge: 'PRIMERA BÁSQUET' },
      { id: 'liga', label: 'U21 / Liga', badge: 'U21 / LIGA' },
      { id: 'formativas', label: 'Formativas', badge: 'FORMATIVAS' }
    ],
    slots: [
      { slot: 1, dorsal: '1', position: 'Base (PG)' },
      { slot: 2, dorsal: '2', position: 'Escolta (SG)' },
      { slot: 3, dorsal: '3', position: 'Alero (SF)' },
      { slot: 4, dorsal: '4', position: 'Ala-Pívot (PF)' },
      { slot: 5, dorsal: '5', position: 'Pívot (C)' },
      { slot: 6, dorsal: '6', position: 'Suplente Base' },
      { slot: 7, dorsal: '7', position: 'Suplente Perímetro' },
      { slot: 8, dorsal: '8', position: 'Suplente Alero' },
      { slot: 9, dorsal: '9', position: 'Suplente Ala-Pívot' },
      { slot: 10, dorsal: '10', position: 'Suplente Interno' },
      { slot: 11, dorsal: '11', position: 'Suplente Rotación' },
      { slot: 12, dorsal: '12', position: 'Suplente Rotación' }
    ],
    coords: {
      1: { x: 0.5, y: 0.79 },
      2: { x: 0.21, y: 0.57 },
      3: { x: 0.79, y: 0.57 },
      4: { x: 0.2, y: 0.25 },
      5: { x: 0.8, y: 0.25 }
    }
  },
  volleyball: {
    id: 'volleyball',
    name: 'Vóley 6v6',
    panelTitle: 'Plantel · Vóley',
    posterHeadline: 'DÍA DE PARTIDO · VÓLEY 6 + LÍBERO',
    footerLabel: 'Plantel Vóley',
    boardMode: 'half',
    boardFormationId: 'v_base',
    starterCount: 7,
    totalSlots: 14,
    divisions: [
      { id: 'primera', label: 'Div. Honor / 1ra', badge: 'PRIMERA VÓLEY' },
      { id: 'sub21', label: 'Sub-21', badge: 'SUB-21 VÓLEY' },
      { id: 'femenino', label: 'Femenino', badge: 'VÓLEY FEMENINO' }
    ],
    slots: [
      { slot: 1, dorsal: 'Z1', position: 'Z1 · Armador / Saque' },
      { slot: 2, dorsal: 'Z2', position: 'Z2 · Opuesto' },
      { slot: 3, dorsal: 'Z3', position: 'Z3 · Central' },
      { slot: 4, dorsal: 'Z4', position: 'Z4 · Punta Receptor' },
      { slot: 5, dorsal: 'Z5', position: 'Z5 · Punta / Defensa' },
      { slot: 6, dorsal: 'Z6', position: 'Z6 · Central Zaguero' },
      { slot: 7, dorsal: 'L', position: 'Líbero Especialista' },
      { slot: 8, dorsal: '8', position: 'Suplente Armador' },
      { slot: 9, dorsal: '9', position: 'Suplente Punta' },
      { slot: 10, dorsal: '10', position: 'Suplente Opuesto' },
      { slot: 11, dorsal: '11', position: 'Suplente Central' },
      { slot: 12, dorsal: '12', position: 'Suplente Central' },
      { slot: 13, dorsal: '13', position: 'Suplente Recepción' },
      { slot: 14, dorsal: '14', position: 'Suplente Líbero' }
    ],
    coords: {
      4: { x: 0.22, y: 0.25 },
      3: { x: 0.5, y: 0.25 },
      2: { x: 0.78, y: 0.25 },
      5: { x: 0.22, y: 0.58 },
      6: { x: 0.5, y: 0.58 },
      1: { x: 0.78, y: 0.58 },
      7: { x: 0.5, y: 0.84 }
    }
  },
  hockey: {
    id: 'hockey',
    name: 'Hockey Césped',
    panelTitle: 'Plantel · Hockey',
    posterHeadline: 'DÍA DE PARTIDO · HOCKEY 11V11',
    footerLabel: 'Plantel Hockey Césped',
    boardMode: 'full',
    boardFormationId: 'h_433',
    starterCount: 11,
    totalSlots: 16,
    divisions: [
      { id: 'primera', label: 'Primera', badge: 'PRIMERA HOCKEY' },
      { id: 'intermedia', label: 'Intermedia', badge: 'INTERMEDIA' },
      { id: 'sexta', label: 'Sexta / Cab.', badge: 'SEXTA / CABALLEROS' }
    ],
    slots: [
      { slot: 1, dorsal: '1', position: 'Arquera / GK' },
      { slot: 2, dorsal: '2', position: 'Lateral Izq.' },
      { slot: 3, dorsal: '3', position: 'Lateral Der.' },
      { slot: 4, dorsal: '4', position: 'Central' },
      { slot: 5, dorsal: '5', position: 'Central' },
      { slot: 6, dorsal: '6', position: 'Volante Central (5)' },
      { slot: 7, dorsal: '7', position: 'Delantero Der.' },
      { slot: 8, dorsal: '8', position: 'Volante Izq.' },
      { slot: 9, dorsal: '9', position: 'Centrodelantero' },
      { slot: 10, dorsal: '10', position: 'Volante Der.' },
      { slot: 11, dorsal: '11', position: 'Delantero Izq.' },
      { slot: 12, dorsal: '12', position: 'Suplente DEF' },
      { slot: 13, dorsal: '13', position: 'Suplente VOL' },
      { slot: 14, dorsal: '14', position: 'Suplente VOL' },
      { slot: 15, dorsal: '15', position: 'Suplente DEL' },
      { slot: 16, dorsal: '16', position: 'Suplente DEL' }
    ],
    coords: {
      1: { x: 0.5, y: 0.905 },
      2: { x: 0.16, y: 0.72 },
      4: { x: 0.38, y: 0.75 },
      5: { x: 0.62, y: 0.75 },
      3: { x: 0.84, y: 0.72 },
      8: { x: 0.24, y: 0.47 },
      6: { x: 0.5, y: 0.53 },
      10: { x: 0.76, y: 0.47 },
      11: { x: 0.18, y: 0.22 },
      9: { x: 0.5, y: 0.165 },
      7: { x: 0.82, y: 0.22 }
    }
  },
  handball: {
    id: 'handball',
    name: 'Handball 7v7',
    panelTitle: 'Plantel · Handball',
    posterHeadline: 'DÍA DE PARTIDO · HANDBALL 7V7',
    footerLabel: 'Plantel Handball',
    boardMode: 'half',
    boardFormationId: 'hb_33',
    starterCount: 7,
    totalSlots: 14,
    divisions: [
      { id: 'primera', label: 'Liga / Primera', badge: 'PRIMERA HANDBALL' },
      { id: 'juniors', label: 'Juniors', badge: 'JUNIORS' },
      { id: 'inferiores', label: 'Inferiores', badge: 'INFERIORES' }
    ],
    slots: [
      { slot: 1, dorsal: '1', position: 'Arquero' },
      { slot: 2, dorsal: '2', position: 'Extremo Izq.' },
      { slot: 3, dorsal: '3', position: 'Lateral Izq.' },
      { slot: 4, dorsal: '4', position: 'Central / Armador' },
      { slot: 5, dorsal: '5', position: 'Lateral Der.' },
      { slot: 6, dorsal: '6', position: 'Extremo Der.' },
      { slot: 7, dorsal: '7', position: 'Pivote (6m)' },
      { slot: 8, dorsal: '12', position: 'Suplente ARQ' },
      { slot: 9, dorsal: '8', position: 'Suplente Extremo' },
      { slot: 10, dorsal: '9', position: 'Suplente Lateral' },
      { slot: 11, dorsal: '10', position: 'Suplente Central' },
      { slot: 12, dorsal: '11', position: 'Suplente Lateral' },
      { slot: 13, dorsal: '13', position: 'Suplente Pivote' },
      { slot: 14, dorsal: '14', position: 'Suplente Extremo' }
    ],
    coords: {
      1: { x: 0.5, y: 0.895 },
      2: { x: 0.14, y: 0.23 },
      6: { x: 0.86, y: 0.23 },
      7: { x: 0.5, y: 0.34 },
      3: { x: 0.25, y: 0.58 },
      4: { x: 0.5, y: 0.65 },
      5: { x: 0.75, y: 0.58 }
    }
  }
};

function getSportConfig(sportId) {
  return SPORT_SQUAD_CONFIGS[sportId] || SPORT_SQUAD_CONFIGS.rugby;
}

function getFootballVariantMeta(variantId) {
  return FOOTBALL_VARIANTS[variantId] || FOOTBALL_VARIANTS['11v11'];
}

let customDivisionsMap = loadCustomDivisionsMap();

function slugifyDivisionId(label) {
  return (
    String(label || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 22) || 'grupo'
  );
}

function getSportDivisions(sportId) {
  const cfg = getSportConfig(sportId);
  const custom = Array.isArray(customDivisionsMap[cfg.id]) ? customDivisionsMap[cfg.id] : [];
  const merged = cfg.divisions.map((d) => ({ ...d, custom: false }));
  custom.forEach((cd) => {
    if (cd && cd.id && cd.label && !merged.some((m) => m.id === cd.id)) {
      merged.push({
        id: String(cd.id).slice(0, 24),
        label: String(cd.label).slice(0, 28),
        badge: String(cd.badge || cd.label).toUpperCase().slice(0, 28),
        custom: true
      });
    }
  });
  return merged;
}

function buildDefaultSquad(sportId, divisionId) {
  const cfg = getSportConfig(sportId);
  const divs = getSportDivisions(cfg.id);
  const divMeta = divs.find((d) => d.id === divisionId) || divs[0];
  return {
    sport: cfg.id,
    division: divMeta.id,
    variant: cfg.id === 'football' ? '11v11' : '',
    title: divMeta.label,
    players: cfg.slots.map((s) => ({
      slot: s.slot,
      dorsal: s.dorsal,
      position: s.position,
      name: '',
      photoData: '',
      rosterId: ''
    }))
  };
}

function normalizeSquadData(sportId, divisionId, raw) {
  const cfg = getSportConfig(sportId);
  const base = buildDefaultSquad(cfg.id, divisionId);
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
    const cleanRosterId = String(found.rosterId || '').trim().slice(0, 64);
    return {
      slot: defItem.slot,
      dorsal: cleanDorsal,
      position: cleanPos,
      name: cleanName,
      photoData: cleanPhoto,
      rosterId: cleanRosterId
    };
  });

  const cleanVariant =
    cfg.id === 'football' && FOOTBALL_VARIANTS[raw.variant] ? raw.variant : base.variant;

  return {
    sport: cfg.id,
    division: base.division,
    variant: cleanVariant,
    title: String(raw.title || base.title).trim().slice(0, 60) || base.title,
    players: merged
  };
}

function loadRugbySquadsFromStorage() {
  const defaults = {};
  getSportDivisions('rugby').forEach((d) => {
    defaults[d.id] = buildDefaultSquad('rugby', d.id);
  });
  try {
    const raw = localStorage.getItem(STORAGE_SQUADS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      Object.keys(parsed).forEach((divId) => {
        if (parsed[divId] && typeof parsed[divId] === 'object') {
          defaults[divId] = normalizeSquadData('rugby', divId, parsed[divId]);
        }
      });
    }
    return defaults;
  } catch {
    return defaults;
  }
}

function loadMultiSportSquadsFromStorage() {
  const map = {};
  Object.keys(SPORT_SQUAD_CONFIGS).forEach((spId) => {
    if (spId === 'rugby') return;
    getSportDivisions(spId).forEach((d) => {
      const key = spId + '_' + d.id;
      map[key] = buildDefaultSquad(spId, d.id);
    });
  });
  try {
    const raw = localStorage.getItem(STORAGE_SPORT_SQUADS_KEY);
    if (!raw) return map;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      Object.keys(parsed).forEach((key) => {
        if (parsed[key] && typeof parsed[key] === 'object') {
          const spId = key.split('_')[0];
          const divId = key.slice(spId.length + 1);
          if (SPORT_SQUAD_CONFIGS[spId] && divId) {
            map[key] = normalizeSquadData(spId, divId, parsed[key]);
          }
        }
      });
    }
  } catch {
    // ignore corrupted local storage
  }
  return map;
}

function saveRugbySquadsToStorage(rugbyMap) {
  try {
    localStorage.setItem(STORAGE_SQUADS_KEY, JSON.stringify(rugbyMap));
  } catch {
    // ignore storage quota errors
  }
}

function saveMultiSportSquadsToStorage(sportMap) {
  try {
    localStorage.setItem(STORAGE_SPORT_SQUADS_KEY, JSON.stringify(sportMap));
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

        const iw = img.width || size;
        const ih = img.height || size;
        const minSide = Math.min(iw, ih);
        const sx = Math.max(0, Math.round((iw - minSide) / 2));
        const sy = Math.max(0, Math.round((ih - minSide) * 0.22));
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

function fitCanvasText(g, text, maxWidth) {
  let str = String(text || '');
  if (g.measureText(str).width <= maxWidth) return str;
  while (str.length > 1 && g.measureText(str + '…').width > maxWidth) {
    str = str.slice(0, -1);
  }
  return str + '…';
}

function drawGoalPostsH(g, cx, lineY, direction, scale) {
  const halfSpan = Math.round(18 * scale);
  const crossY = lineY + direction * Math.round(12 * scale);
  const tipY = lineY + direction * Math.round(28 * scale);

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

  g.fillStyle = '#1E3A8A';
  g.fillRect(cx - halfSpan - 2.5 * scale, lineY - 3 * scale, 5 * scale, 6 * scale);
  g.fillRect(cx + halfSpan - 2.5 * scale, lineY - 3 * scale, 5 * scale, 6 * scale);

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

function drawMatchdaySurface(g, sportId, rect, compact) {
  const { x, y, w, h } = rect;
  if (sportId === 'rugby') {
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

    g.fillStyle = 'rgba(0, 0, 0, 0.14)';
    g.fillRect(fieldLeft, y, fieldW, inGoalH);
    g.fillRect(fieldLeft, fieldBottom, fieldW, inGoalH);

    g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    g.lineWidth = compact ? 1.8 : 2.4;
    g.strokeRect(fieldLeft, fieldTop, fieldW, fieldH);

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

    const postScale = compact ? 0.85 : 1.15;
    drawGoalPostsH(g, fieldLeft + fieldW / 2, fieldTop, -1, postScale);
    drawGoalPostsH(g, fieldLeft + fieldW / 2, fieldBottom, 1, postScale);
    return { fieldLeft, fieldTop, fieldW, fieldH };
  }

  if (sportId === 'football') {
    const stripeCount = 12;
    const stripeH = h / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      g.fillStyle = i % 2 === 0 ? '#185C33' : '#1D6B3B';
      g.fillRect(x, y + i * stripeH, w, Math.ceil(stripeH) + 1);
    }
    const padX = Math.round(w * 0.055);
    const padY = Math.round(h * 0.045);
    const fieldLeft = x + padX;
    const fieldTop = y + padY;
    const fieldW = w - padX * 2;
    const fieldH = h - padY * 2;
    const fieldRight = fieldLeft + fieldW;
    const fieldBottom = fieldTop + fieldH;
    const cx = fieldLeft + fieldW / 2;
    const cy = fieldTop + fieldH / 2;

    g.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    g.lineWidth = compact ? 1.8 : 2.4;
    g.strokeRect(fieldLeft, fieldTop, fieldW, fieldH);

    // Halfway & center circle
    g.beginPath();
    g.moveTo(fieldLeft, cy);
    g.lineTo(fieldRight, cy);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, fieldW * 0.145, 0, Math.PI * 2);
    g.stroke();

    // Penalty boxes & 6-yard boxes top and bottom
    const boxW = fieldW * 0.56;
    const boxH = fieldH * 0.16;
    const sixW = fieldW * 0.26;
    const sixH = fieldH * 0.06;
    const goalW = fieldW * 0.14;
    g.strokeRect(cx - boxW / 2, fieldTop, boxW, boxH);
    g.strokeRect(cx - sixW / 2, fieldTop, sixW, sixH);
    g.strokeRect(cx - goalW / 2, fieldTop - (compact ? 6 : 8), goalW, compact ? 6 : 8);

    g.strokeRect(cx - boxW / 2, fieldBottom - boxH, boxW, boxH);
    g.strokeRect(cx - sixW / 2, fieldBottom - sixH, sixW, sixH);
    g.strokeRect(cx - goalW / 2, fieldBottom, goalW, compact ? 6 : 8);

    // Penalty arcs
    g.beginPath();
    g.arc(cx, fieldTop + fieldH * 0.11, fieldW * 0.12, 0.22 * Math.PI, 0.78 * Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(cx, fieldBottom - fieldH * 0.11, fieldW * 0.12, 1.22 * Math.PI, 1.78 * Math.PI);
    g.stroke();

    return { fieldLeft, fieldTop, fieldW, fieldH };
  }

  if (sportId === 'futsal') {
    g.fillStyle = '#0F4C5C';
    g.fillRect(x, y, w, h);
    const padX = Math.round(w * 0.06);
    const padY = Math.round(h * 0.05);
    const fieldLeft = x + padX;
    const fieldTop = y + padY;
    const fieldW = w - padX * 2;
    const fieldH = h - padY * 2;
    const cx = fieldLeft + fieldW / 2;
    const cy = fieldTop + fieldH / 2;

    g.fillStyle = '#115E6F';
    g.fillRect(fieldLeft, fieldTop, fieldW, fieldH);

    g.strokeStyle = 'rgba(248, 250, 252, 0.9)';
    g.lineWidth = compact ? 1.8 : 2.5;
    g.strokeRect(fieldLeft, fieldTop, fieldW, fieldH);

    g.beginPath();
    g.moveTo(fieldLeft, cy);
    g.lineTo(fieldLeft + fieldW, cy);
    g.stroke();
    g.beginPath();
    g.arc(cx, cy, fieldW * 0.15, 0, Math.PI * 2);
    g.stroke();

    // 6m semi-circle penalty D top & bottom
    const dRad = fieldW * 0.26;
    g.beginPath();
    g.arc(cx, fieldTop, dRad, 0, Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(cx, fieldTop + fieldH, dRad, Math.PI, Math.PI * 2);
    g.stroke();

    // 10m & 6m spots
    g.fillStyle = '#F8FAFC';
    [fieldTop + fieldH * 0.16, fieldTop + fieldH * 0.26, fieldTop + fieldH * 0.74, fieldTop + fieldH * 0.84].forEach((sy) => {
      g.beginPath();
      g.arc(cx, sy, compact ? 2.2 : 3, 0, Math.PI * 2);
      g.fill();
    });
    return { fieldLeft, fieldTop, fieldW, fieldH };
  }

  if (sportId === 'basketball') {
    g.fillStyle = '#A86E38';
    g.fillRect(x, y, w, h);
    const padX = Math.round(w * 0.06);
    const padY = Math.round(h * 0.055);
    const fieldLeft = x + padX;
    const fieldTop = y + padY;
    const fieldW = w - padX * 2;
    const fieldH = h - padY * 2;
    const cx = fieldLeft + fieldW / 2;

    // Hardwood court with subtle plank stripes
    g.fillStyle = '#C98A4B';
    g.fillRect(fieldLeft, fieldTop, fieldW, fieldH);
    const plankCount = 10;
    const plankW = fieldW / plankCount;
    for (let i = 0; i < plankCount; i++) {
      if (i % 2 === 1) {
        g.fillStyle = 'rgba(0, 0, 0, 0.045)';
        g.fillRect(fieldLeft + i * plankW, fieldTop, plankW, fieldH);
      }
    }

    // Painted key (top offensive half)
    const keyW = fieldW * 0.36;
    const keyH = fieldH * 0.37;
    g.fillStyle = '#1E3A8A';
    g.fillRect(cx - keyW / 2, fieldTop, keyW, keyH);

    g.strokeStyle = 'rgba(248, 250, 252, 0.9)';
    g.lineWidth = compact ? 1.8 : 2.5;
    g.strokeRect(fieldLeft, fieldTop, fieldW, fieldH);
    g.strokeRect(cx - keyW / 2, fieldTop, keyW, keyH);

    // Free-throw circle
    g.beginPath();
    g.arc(cx, fieldTop + keyH, keyW / 2, 0, Math.PI * 2);
    g.stroke();

    // 3-point arc + corners
    const arcR = fieldW * 0.42;
    const hoopY = fieldTop + fieldH * 0.085;
    g.beginPath();
    g.moveTo(cx - arcR, fieldTop);
    g.lineTo(cx - arcR, hoopY + arcR * 0.25);
    g.arc(cx, hoopY, arcR, Math.PI - 0.25, 0.25, true);
    g.lineTo(cx + arcR, fieldTop);
    g.stroke();

    // Half-court top arc at bottom edge
    g.beginPath();
    g.arc(cx, fieldTop + fieldH, fieldW * 0.16, Math.PI, Math.PI * 2);
    g.stroke();

    // Backboard & rim
    g.lineWidth = compact ? 2.4 : 3.2;
    g.beginPath();
    g.moveTo(cx - fieldW * 0.08, fieldTop + fieldH * 0.055);
    g.lineTo(cx + fieldW * 0.08, fieldTop + fieldH * 0.055);
    g.stroke();
    g.strokeStyle = '#F97316';
    g.beginPath();
    g.arc(cx, hoopY, compact ? 6 : 8, 0, Math.PI * 2);
    g.stroke();

    return { fieldLeft, fieldTop, fieldW, fieldH };
  }

  if (sportId === 'volleyball') {
    g.fillStyle = '#0F4C5C';
    g.fillRect(x, y, w, h);
    const padX = Math.round(w * 0.08);
    const padY = Math.round(h * 0.07);
    const fieldLeft = x + padX;
    const fieldTop = y + padY;
    const fieldW = w - padX * 2;
    const fieldH = h - padY * 2;

    // Terracotta indoor court
    g.fillStyle = '#D97736';
    g.fillRect(fieldLeft, fieldTop, fieldW, fieldH);

    // Front attack zone slightly brighter
    g.fillStyle = '#E0874B';
    g.fillRect(fieldLeft, fieldTop, fieldW, fieldH * 0.34);

    // Net bar at top edge
    g.fillStyle = '#E2E8F0';
    g.fillRect(fieldLeft - 10, fieldTop - 3, fieldW + 20, 6);

    g.strokeStyle = 'rgba(248, 250, 252, 0.92)';
    g.lineWidth = compact ? 1.8 : 2.5;
    g.strokeRect(fieldLeft, fieldTop, fieldW, fieldH);

    // 3m attack line
    const y3m = fieldTop + fieldH * 0.34;
    g.beginPath();
    g.moveTo(fieldLeft, y3m);
    g.lineTo(fieldLeft + fieldW, y3m);
    g.stroke();

    // Subtle zone grid guides + libero line at bottom
    g.save();
    g.setLineDash([5, 5]);
    g.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    g.lineWidth = 1.2;
    [0.333, 0.666].forEach((rx) => {
      g.beginPath();
      g.moveTo(fieldLeft + fieldW * rx, fieldTop);
      g.lineTo(fieldLeft + fieldW * rx, fieldTop + fieldH * 0.72);
      g.stroke();
    });
    g.beginPath();
    g.moveTo(fieldLeft, fieldTop + fieldH * 0.72);
    g.lineTo(fieldLeft + fieldW, fieldTop + fieldH * 0.72);
    g.stroke();
    g.restore();

    return { fieldLeft, fieldTop, fieldW, fieldH };
  }

  if (sportId === 'hockey') {
    g.fillStyle = '#0B5345';
    g.fillRect(x, y, w, h);
    const padX = Math.round(w * 0.055);
    const padY = Math.round(h * 0.045);
    const fieldLeft = x + padX;
    const fieldTop = y + padY;
    const fieldW = w - padX * 2;
    const fieldH = h - padY * 2;
    const cx = fieldLeft + fieldW / 2;

    g.fillStyle = '#0369A1';
    g.fillRect(fieldLeft, fieldTop, fieldW, fieldH);

    g.strokeStyle = 'rgba(248, 250, 252, 0.9)';
    g.lineWidth = compact ? 1.8 : 2.4;
    g.strokeRect(fieldLeft, fieldTop, fieldW, fieldH);

    // 23m & Halfway lines
    [0.25, 0.5, 0.75].forEach((ry) => {
      g.beginPath();
      g.moveTo(fieldLeft, fieldTop + fieldH * ry);
      g.lineTo(fieldLeft + fieldW, fieldTop + fieldH * ry);
      g.stroke();
    });

    // Shooting circles (D) top & bottom
    const dRad = fieldW * 0.28;
    g.beginPath();
    g.arc(cx, fieldTop, dRad, 0, Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(cx, fieldTop + fieldH, dRad, Math.PI, Math.PI * 2);
    g.stroke();

    // Dashed outer 5m circle
    g.save();
    g.setLineDash([5, 5]);
    g.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(cx, fieldTop, dRad + fieldW * 0.07, 0, Math.PI);
    g.stroke();
    g.beginPath();
    g.arc(cx, fieldTop + fieldH, dRad + fieldW * 0.07, Math.PI, Math.PI * 2);
    g.stroke();
    g.restore();

    return { fieldLeft, fieldTop, fieldW, fieldH };
  }

  // Handball
  g.fillStyle = '#1E3A8A';
  g.fillRect(x, y, w, h);
  const padX = Math.round(w * 0.06);
  const padY = Math.round(h * 0.055);
  const fieldLeft = x + padX;
  const fieldTop = y + padY;
  const fieldW = w - padX * 2;
  const fieldH = h - padY * 2;
  const cx = fieldLeft + fieldW / 2;

  g.fillStyle = '#1D4ED8';
  g.fillRect(fieldLeft, fieldTop, fieldW, fieldH);

  // 6m terracotta goal crease top & bottom
  const creaseR = fieldW * 0.28;
  g.save();
  g.fillStyle = '#C2410C';
  g.beginPath();
  g.arc(cx, fieldTop, creaseR, 0, Math.PI);
  g.fill();
  g.beginPath();
  g.arc(cx, fieldTop + fieldH, creaseR * 0.72, Math.PI, Math.PI * 2);
  g.fill();
  g.restore();

  g.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  g.lineWidth = compact ? 1.8 : 2.4;
  g.strokeRect(fieldLeft, fieldTop, fieldW, fieldH);

  g.beginPath();
  g.arc(cx, fieldTop, creaseR, 0, Math.PI);
  g.stroke();
  g.beginPath();
  g.arc(cx, fieldTop + fieldH, creaseR * 0.72, Math.PI, Math.PI * 2);
  g.stroke();

  // 9m dashed arc at top attack end
  g.save();
  g.setLineDash([7, 6]);
  g.strokeStyle = 'rgba(248, 250, 252, 0.75)';
  g.beginPath();
  g.arc(cx, fieldTop, creaseR * 1.45, 0.08 * Math.PI, 0.92 * Math.PI);
  g.stroke();
  g.restore();

  // Goal posts top
  g.fillStyle = '#F8FAFC';
  g.fillRect(cx - fieldW * 0.08, fieldTop - 4, fieldW * 0.16, 4);

  return { fieldLeft, fieldTop, fieldW, fieldH };
}

function drawMatchdaySportPitch(g, sportId, rect, starters, coordsMap, resolveAvatarImg, opts) {
  const { x, y, w, h } = rect;
  const compact = Boolean(opts && opts.compact);
  const teamColor = (opts && opts.teamColor) || '#1D4ED8';
  const radius = opts && opts.nodeRadius ? opts.nodeRadius : compact ? 18 : 25;

  g.save();
  roundRectPath(g, x, y, w, h, compact ? 10 : 14);
  g.clip();

  const bounds = drawMatchdaySurface(g, sportId, rect, compact);
  const { fieldLeft, fieldTop, fieldW, fieldH } = bounds;

  // Subtle tactical backline guide for Rugby XV
  if (sportId === 'rugby' && coordsMap) {
    g.save();
    g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    g.lineWidth = compact ? 1 : 1.5;
    g.setLineDash([4, 4]);
    g.beginPath();
    [9, 10, 12, 13, 14].forEach((slot, idx) => {
      const c = coordsMap[slot];
      if (!c) return;
      const cx = fieldLeft + c.x * fieldW;
      const cy = fieldTop + c.y * fieldH;
      if (idx === 0) g.moveTo(cx, cy);
      else g.lineTo(cx, cy);
    });
    g.stroke();
    g.restore();
  }

  for (let i = 0; i < starters.length; i++) {
    const p = starters[i];
    if (!p) continue;
    const coord = (coordsMap && coordsMap[p.slot]) || null;
    if (!coord) continue;
    const cx = fieldLeft + coord.x * fieldW;
    const cy = fieldTop + coord.y * fieldH;
    const img = resolveAvatarImg ? resolveAvatarImg(p, i) : null;
    const hasName = Boolean(p.name && p.name.trim());

    g.save();
    g.beginPath();
    g.arc(cx, cy + 2, radius, 0, Math.PI * 2);
    g.fillStyle = 'rgba(0, 0, 0, 0.42)';
    g.fill();
    g.restore();

    g.save();
    g.beginPath();
    g.arc(cx, cy, radius, 0, Math.PI * 2);
    g.fillStyle = p.dorsal === 'L' ? '#EA580C' : teamColor;
    g.fill();
    g.clip();
    if (img) {
      g.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
    } else {
      g.fillStyle = '#F8FAFC';
      g.font = `700 ${Math.round(radius * 0.78)}px "JetBrains Mono", monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(p.dorsal), cx, cy + 1);
    }
    g.restore();

    g.beginPath();
    g.arc(cx, cy, radius, 0, Math.PI * 2);
    g.strokeStyle = hasName ? '#38BDF8' : 'rgba(248, 250, 252, 0.9)';
    g.lineWidth = compact ? 2 : 2.5;
    g.stroke();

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

    const rawName = (p.name || '').trim();
    const labelText = rawName ? rawName.split(/\s+/)[0] : '#' + p.dorsal;
    const fontSize = compact ? 10 : 12.5;
    g.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const maxPillW = compact ? 78 : 100;
    const fitted = fitCanvasText(g, labelText, maxPillW - 10);
    const pillW = Math.min(maxPillW, Math.ceil(g.measureText(fitted).width) + 10);
    const pillH = compact ? 15 : 19;
    const pillX = Math.max(fieldLeft + 2, Math.min(fieldLeft + fieldW - pillW - 2, cx - pillW / 2));
    const pillY = Math.min(y + h - pillH - 2, cy + radius + (compact ? 3 : 4));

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

  g.save();
  roundRectPath(g, x, y, w, h, compact ? 10 : 14);
  g.strokeStyle = 'rgba(226, 232, 240, 0.22)';
  g.lineWidth = compact ? 1.5 : 2;
  g.stroke();
  g.restore();
}

export function createRugbySquadManager(deps) {
  let activeSport = 'rugby';
  let activeDivision = 'primera';
  let activeFootballVariant = '11v11';
  let rugbySquads = loadRugbySquadsFromStorage();
  let sportSquads = loadMultiSportSquadsFromStorage();
  let showOnBoard = loadShowOnBoardFromStorage();
  const photoImageCache = new Map();
  const syncTimers = new Map();
  let activeUploadSlot = null;

  const panelTitleEl = document.getElementById('squadPanelTitle');
  const subtabsWrap = document.getElementById('squadDivisionTabs');
  const variantRowEl = document.getElementById('squadVariantRow');
  const variantTabsEl = document.getElementById('squadVariantTabs');
  const toggleShowOnBoard = document.getElementById('squadShowOnBoardToggle');
  const btnApplyDorsals = document.getElementById('btnApplySquadDorsals');
  const btnLoadFormation = document.getElementById('btnLoadSquadFormation');
  const btnExportPoster = document.getElementById('btnExportSquadPoster');
  const rivalInputEl = document.getElementById('squadRivalInput');
  const pitchTitleEl = document.getElementById('squadPitchTitle');
  const pitchCanvasEl = document.getElementById('squadPitchCanvas');
  const startersLabelEl = document.getElementById('squadStartersLabel');
  const startersListEl = document.getElementById('squadStartersList');
  const subsLabelEl = document.getElementById('squadSubsLabel');
  const subsListEl = document.getElementById('squadSubsList');
  const startersCountEl = document.getElementById('squadStartersCount');
  const subsCountEl = document.getElementById('squadSubsCount');
  const photoInputEl = document.getElementById('squadPhotoInput');
  const btnAddDivision = document.getElementById('btnAddSquadDivision');
  const newDivisionRow = document.getElementById('squadNewDivisionRow');
  const newDivisionInput = document.getElementById('squadNewDivisionInput');
  const btnSaveNewDivision = document.getElementById('btnSaveNewDivision');
  const btnCancelNewDivision = document.getElementById('btnCancelNewDivision');
  const btnOpenRoster = document.getElementById('btnOpenMasterRoster');
  const btnOpenGym = document.getElementById('btnOpenGymRoutines');
  const btnQuickExportCsv = document.getElementById('btnSquadQuickExportCsv');

  function loadRivalsMap() {
    try {
      const raw = localStorage.getItem(STORAGE_RIVALS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveRivalsMap(map) {
    try {
      localStorage.setItem(STORAGE_RIVALS_KEY, JSON.stringify(map || {}));
    } catch {
      // ignore storage quota errors
    }
  }

  const rivalsByKey = loadRivalsMap();
  function getCurrentRivalKey() {
    return activeSport + '_' + activeDivision;
  }
  function getCurrentRivalName() {
    return String(rivalsByKey[getCurrentRivalKey()] || '').trim();
  }
  function setCurrentRivalName(val) {
    const clean = String(val || '').trim().slice(0, 48);
    if (clean) {
      rivalsByKey[getCurrentRivalKey()] = clean;
    } else {
      delete rivalsByKey[getCurrentRivalKey()];
    }
    saveRivalsMap(rivalsByKey);
  }
  function slugifyFilePart(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32);
  }

  function getDivData(sportIdOpt, divisionIdOpt) {
    const sp = sportIdOpt || activeSport;
    const divs = getSportDivisions(sp);
    const divId = divisionIdOpt || activeDivision;
    const validDiv = divs.some((d) => d.id === divId) ? divId : divs[0].id;
    if (sp === 'rugby') {
      if (!rugbySquads[validDiv]) {
        rugbySquads[validDiv] = buildDefaultSquad('rugby', validDiv);
      }
      return rugbySquads[validDiv];
    }
    const key = sp + '_' + validDiv;
    if (!sportSquads[key]) {
      sportSquads[key] = buildDefaultSquad(sp, validDiv);
    }
    return sportSquads[key];
  }

  function ensureDivision(sportId, rawLabel) {
    const sp = SPORT_SQUAD_CONFIGS[sportId] ? sportId : activeSport;
    const label = String(rawLabel || '').trim().slice(0, 28);
    if (!label) return null;
    const existing = getSportDivisions(sp).find(
      (d) => d.label.toLowerCase() === label.toLowerCase() || d.id === slugifyDivisionId(label)
    );
    if (existing) return existing;
    let id = slugifyDivisionId(label);
    const allIds = new Set(getSportDivisions(sp).map((d) => d.id));
    let n = 2;
    while (allIds.has(id)) {
      id = slugifyDivisionId(label).slice(0, 18) + '_' + n;
      n += 1;
    }
    const entry = { id, label, badge: label.toUpperCase().slice(0, 28), custom: true };
    if (!Array.isArray(customDivisionsMap[sp])) customDivisionsMap[sp] = [];
    customDivisionsMap[sp].push(entry);
    saveCustomDivisionsMap(customDivisionsMap);
    if (sp === 'rugby') {
      rugbySquads[id] = buildDefaultSquad('rugby', id);
    } else {
      sportSquads[sp + '_' + id] = buildDefaultSquad(sp, id);
    }
    persistLocalAll();
    return entry;
  }

  function removeCustomDivision(sportId, divId) {
    const sp = SPORT_SQUAD_CONFIGS[sportId] ? sportId : activeSport;
    const list = Array.isArray(customDivisionsMap[sp]) ? customDivisionsMap[sp] : [];
    const next = list.filter((d) => d && d.id !== divId);
    if (next.length === list.length) return false;
    customDivisionsMap[sp] = next;
    saveCustomDivisionsMap(customDivisionsMap);
    if (sp === 'rugby') {
      delete rugbySquads[divId];
    } else {
      delete sportSquads[sp + '_' + divId];
    }
    if (activeSport === sp && activeDivision === divId) {
      activeDivision = getSportDivisions(sp)[0].id;
    }
    persistLocalAll();
    render();
    if (deps && typeof deps.onSquadChanged === 'function') deps.onSquadChanged();
    return true;
  }

  function syncPlayerFromRoster(rosterPlayer) {
    if (!rosterPlayer || !rosterPlayer.id) return;
    const applyToMap = (mapObj) => {
      let touched = false;
      Object.values(mapObj).forEach((sq) => {
        if (!sq || !Array.isArray(sq.players)) return;
        sq.players.forEach((slotP) => {
          if (
            slotP.rosterId === rosterPlayer.id ||
            (rosterPlayer.name && slotP.name && slotP.name.trim().toLowerCase() === rosterPlayer.name.trim().toLowerCase())
          ) {
            slotP.rosterId = rosterPlayer.id;
            if (rosterPlayer.name) slotP.name = rosterPlayer.name.slice(0, 40);
            if (rosterPlayer.photoData !== undefined) slotP.photoData = rosterPlayer.photoData || '';
            if (rosterPlayer.dorsal) slotP.dorsal = rosterPlayer.dorsal.slice(0, 4);
            touched = true;
          }
        });
        if (touched) warmPhotoCacheForSquad(sq);
      });
      return touched;
    };
    const rTouched = applyToMap(rugbySquads);
    const sTouched = applyToMap(sportSquads);
    if (rTouched || sTouched) {
      persistLocalAll();
      render();
      if (deps && typeof deps.onSquadChanged === 'function') deps.onSquadChanged();
    }
  }

  function getEffectiveMeta(sportIdOpt, divDataOpt) {
    const sp = sportIdOpt || activeSport;
    const cfg = getSportConfig(sp);
    if (sp === 'football') {
      const vKey =
        (divDataOpt && FOOTBALL_VARIANTS[divDataOpt.variant] && divDataOpt.variant) ||
        activeFootballVariant ||
        '11v11';
      const vm = getFootballVariantMeta(vKey);
      return {
        starterCount: vm.size,
        starterSlots: vm.starterSlots,
        coords: vm.coords,
        boardMode: cfg.boardMode,
        boardFormationId: vm.formationId,
        variant: vm.id
      };
    }
    return {
      starterCount: cfg.starterCount,
      starterSlots: null,
      coords: cfg.coords,
      boardMode: cfg.boardMode,
      boardFormationId: cfg.boardFormationId,
      variant: ''
    };
  }

  function splitPlayers(divData, meta) {
    if (!divData || !Array.isArray(divData.players)) {
      return { starters: [], subs: [] };
    }
    if (Array.isArray(meta.starterSlots)) {
      const starterSet = new Set(meta.starterSlots);
      const starters = meta.starterSlots
        .map((slotId) => divData.players.find((p) => p.slot === slotId))
        .filter(Boolean);
      const subs = divData.players.filter((p) => !starterSet.has(p.slot)).slice(0, 7);
      return { starters, subs };
    }
    return {
      starters: divData.players.slice(0, meta.starterCount),
      subs: divData.players.slice(meta.starterCount)
    };
  }

  function warmPhotoCacheForSquad(divData) {
    if (!divData || !Array.isArray(divData.players)) return;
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

  Object.values(rugbySquads).forEach(warmPhotoCacheForSquad);
  Object.values(sportSquads).forEach(warmPhotoCacheForSquad);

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
    const divData = getDivData(activeSport, activeDivision);
    const meta = getEffectiveMeta(activeSport, divData);
    const { starters } = splitPlayers(divData, meta);
    const teamColor = deps && typeof deps.getTeamColor === 'function' ? deps.getTeamColor() : '#1D4ED8';
    const cw = pitchCanvasEl.width;
    const ch = pitchCanvasEl.height;

    const nodeRadius = meta.starterCount <= 7 ? 20 : meta.starterCount <= 11 ? 18 : 17;
    g.clearRect(0, 0, cw, ch);
    drawMatchdaySportPitch(
      g,
      activeSport,
      { x: 2, y: 2, w: cw - 4, h: ch - 4 },
      starters,
      meta.coords,
      (player) => (player.photoData ? getCachedPhotoImage(player.photoData) : null),
      { compact: true, nodeRadius, teamColor }
    );
  }

  function persistLocalAll() {
    saveRugbySquadsToStorage(rugbySquads);
    saveMultiSportSquadsToStorage(sportSquads);
  }

  function scheduleCloudSync(sportIdOpt, divisionIdOpt) {
    const sp = sportIdOpt || activeSport;
    const cfg = getSportConfig(sp);
    const divs = getSportDivisions(sp);
    const divId = divisionIdOpt && divs.some((d) => d.id === divisionIdOpt)
      ? divisionIdOpt
      : activeDivision;
    persistLocalAll();
    if (!deps.isCloudVerified || !deps.isCloudVerified()) return;
    if (deps.canEditPlaybook && !deps.canEditPlaybook()) return;
    // Only sync built-in divisions to Firestore (custom divisions stay local until rules include them)
    if (sp === 'rugby' && !cfg.divisions.some((d) => d.id === divId)) return;

    const timerKey = sp + '_' + divId;
    if (syncTimers.has(timerKey)) {
      clearTimeout(syncTimers.get(timerKey));
    }
    const timer = setTimeout(() => {
      syncTimers.delete(timerKey);
      const divData = getDivData(sp, divId);
      const meta = getEffectiveMeta(sp, divData);
      if (!divData || !window.PizarraCloud) return;
      if (sp === 'rugby' && typeof window.PizarraCloud.saveRugbySquad === 'function') {
        window.PizarraCloud
          .saveRugbySquad(divId, {
            division: divId,
            title: divData.title,
            showOnBoard: Boolean(showOnBoard),
            players: divData.players
          })
          .catch(() => {});
      } else if (sp !== 'rugby' && typeof window.PizarraCloud.saveSportSquad === 'function') {
        window.PizarraCloud
          .saveSportSquad(sp, divId, {
            division: divId,
            variant: meta.variant || '',
            title: divData.title,
            showOnBoard: Boolean(showOnBoard),
            starterCount: meta.starterCount,
            players: divData.players
          })
          .catch(() => {});
      }
    }, 650);
    syncTimers.set(timerKey, timer);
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
      avatarBtn.textContent = p.dorsal === 'L' || p.dorsal.startsWith('Z') ? p.dorsal : '#' + p.dorsal;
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
        avatarBtn.textContent = p.dorsal === 'L' || p.dorsal.startsWith('Z') ? p.dorsal : '#' + p.dorsal;
      }
      renderPitchPreview();
      scheduleCloudSync(activeSport, activeDivision);
      if (deps && typeof deps.onSquadChanged === 'function') {
        deps.onSquadChanged();
      }
    });

    const meta = document.createElement('div');
    meta.className = 'squad-player-meta squad-autocomplete-wrap';

    const posTag = document.createElement('span');
    posTag.className = 'squad-pos-tag';
    posTag.textContent = p.position;

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'input squad-name-input';
    nameInput.maxLength = 40;
    nameInput.placeholder = 'Escribí nombre (autocompleta plantel)...';
    nameInput.value = p.name || '';
    nameInput.disabled = !editable;
    nameInput.autocomplete = 'off';

    const acMenu = document.createElement('div');
    acMenu.className = 'squad-ac-menu is-hidden';

    const dupHint = document.createElement('span');
    dupHint.className = 'squad-dup-hint is-hidden';

    let lastValidName = p.name || '';
    let lastValidRosterId = p.rosterId || '';
    let lastValidPhotoData = p.photoData || '';

    function normalizePlayerKey(raw) {
      return String(raw || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
    }

    function findDuplicateSlotInDivision(rosterId, rawName) {
      const divData = getDivData(activeSport, activeDivision);
      if (!divData || !Array.isArray(divData.players)) return null;
      const targetId = String(rosterId || '').trim();
      const targetKey = normalizePlayerKey(rawName);
      if (!targetId && !targetKey) return null;
      for (let i = 0; i < divData.players.length; i++) {
        const other = divData.players[i];
        if (!other || other.slot === p.slot) continue;
        if (targetId && other.rosterId && other.rosterId === targetId) return other;
        if (targetKey && normalizePlayerKey(other.name) === targetKey) return other;
      }
      return null;
    }

    function clearDupHint() {
      row.classList.remove('is-duplicate');
      dupHint.classList.add('is-hidden');
      dupHint.textContent = '';
    }

    function showDupHint(other) {
      const where = other
        ? (other.dorsal ? '#' + other.dorsal + ' ' : '') + (other.position || 'otro puesto')
        : 'otro puesto';
      row.classList.add('is-duplicate');
      dupHint.textContent = 'Ya está en este equipo (' + where + ').';
      dupHint.classList.remove('is-hidden');
    }

    function applyRosterMatch(rp) {
      if (!rp) return;
      const dup = findDuplicateSlotInDivision(rp.id || '', rp.name || '');
      if (dup) {
        const where = (dup.dorsal ? '#' + dup.dorsal + ' ' : '') + (dup.position || 'otro puesto');
        showDupHint(dup);
        acMenu.classList.add('is-hidden');
        if (deps && typeof deps.showToast === 'function') {
          deps.showToast(
            (rp.name || 'Ese jugador') +
              ' ya está en este equipo (' +
              where +
              '). No puede repetirse en la misma plantilla.'
          );
        }
        return;
      }
      clearDupHint();
      p.rosterId = rp.id || '';
      p.name = String(rp.name || '').slice(0, 40);
      nameInput.value = p.name;
      if (rp.photoData) {
        p.photoData = rp.photoData;
        warmPhotoCacheForSquad(getDivData(activeSport, activeDivision));
      }
      if (rp.dorsal && (!p.dorsal || p.dorsal === String(p.slot))) {
        p.dorsal = String(rp.dorsal).slice(0, 4);
      }
      acMenu.classList.add('is-hidden');
      render();
      scheduleCloudSync(activeSport, activeDivision);
      if (deps && typeof deps.onSquadChanged === 'function') {
        deps.onSquadChanged();
      }
    }

    function updateAutocompleteMenu(queryStr) {
      if (!editable || !deps || typeof deps.searchRosterPlayers !== 'function') {
        acMenu.classList.add('is-hidden');
        return;
      }
      const matches = deps.searchRosterPlayers(queryStr, activeSport, activeDivision);
      if (!matches || matches.length === 0) {
        acMenu.classList.add('is-hidden');
        return;
      }
      acMenu.innerHTML = '';
      matches.forEach((rp) => {
        const dup = findDuplicateSlotInDivision(rp.id || '', rp.name || '');
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'squad-ac-item' + (dup ? ' is-assigned' : '');
        item.disabled = Boolean(dup);
        if (rp.photoData) {
          const im = document.createElement('img');
          im.src = rp.photoData;
          im.alt = '';
          im.className = 'squad-ac-thumb';
          item.appendChild(im);
        } else {
          const ph = document.createElement('span');
          ph.className = 'squad-ac-thumb squad-ac-thumb-ph';
          ph.textContent = rp.dorsal ? '#' + rp.dorsal : (rp.name || '?').slice(0, 2).toUpperCase();
          item.appendChild(ph);
        }
        const tx = document.createElement('span');
        tx.className = 'squad-ac-text';
        const nm = document.createElement('strong');
        nm.textContent = rp.name;
        const sb = document.createElement('small');
        if (dup) {
          const where = (dup.dorsal ? '#' + dup.dorsal + ' ' : '') + (dup.position || 'otro puesto');
          sb.textContent = 'Ya en este equipo (' + where + ')';
        } else {
          sb.textContent = [rp.dorsal ? '#' + rp.dorsal : '', rp.position || ''].filter(Boolean).join(' · ');
        }
        tx.appendChild(nm);
        tx.appendChild(sb);
        item.appendChild(tx);
        if (!dup) {
          item.addEventListener('mousedown', (ev) => {
            ev.preventDefault();
            applyRosterMatch(rp);
          });
        }
        acMenu.appendChild(item);
      });
      acMenu.classList.remove('is-hidden');
    }

    nameInput.addEventListener('focus', () => {
      lastValidName = p.name || '';
      lastValidRosterId = p.rosterId || '';
      lastValidPhotoData = p.photoData || '';
      if (editable) updateAutocompleteMenu(nameInput.value);
    });
    nameInput.addEventListener('input', () => {
      const typed = nameInput.value.slice(0, 40);
      p.name = typed;
      p.rosterId = '';
      const exact =
        deps && typeof deps.findRosterPlayerByName === 'function'
          ? deps.findRosterPlayerByName(typed, activeSport)
          : null;
      const dup = findDuplicateSlotInDivision(exact ? exact.id : '', typed);
      if (dup) {
        showDupHint(dup);
        updateAutocompleteMenu(nameInput.value);
        return;
      }
      clearDupHint();
      // Instant exact-match auto-link (photo + dorsal) while typing full name
      if (exact) {
        p.rosterId = exact.id || '';
        if (exact.photoData) {
          p.photoData = exact.photoData;
          warmPhotoCacheForSquad(getDivData(activeSport, activeDivision));
          avatarBtn.innerHTML = '';
          const img = document.createElement('img');
          img.src = p.photoData;
          img.alt = p.name;
          avatarBtn.appendChild(img);
        }
      }
      lastValidName = p.name;
      lastValidRosterId = p.rosterId;
      lastValidPhotoData = p.photoData || '';
      updateAutocompleteMenu(nameInput.value);
      renderPitchPreview();
      scheduleCloudSync(activeSport, activeDivision);
      if (deps && typeof deps.onSquadChanged === 'function') {
        deps.onSquadChanged();
      }
    });
    nameInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' && !acMenu.classList.contains('is-hidden')) {
        const first = acMenu.querySelector('.squad-ac-item:not(:disabled)');
        if (first) {
          ev.preventDefault();
          first.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        }
      } else if (ev.key === 'Escape') {
        acMenu.classList.add('is-hidden');
      }
    });
    nameInput.addEventListener('blur', () => {
      setTimeout(() => {
        acMenu.classList.add('is-hidden');
        const exact =
          deps && typeof deps.findRosterPlayerByName === 'function'
            ? deps.findRosterPlayerByName(p.name, activeSport)
            : null;
        const dup = findDuplicateSlotInDivision(exact ? exact.id : p.rosterId, p.name);
        if (dup) {
          const dupLabel = p.name;
          const where = (dup.dorsal ? '#' + dup.dorsal + ' ' : '') + (dup.position || 'otro puesto');
          p.name = lastValidName;
          p.rosterId = lastValidRosterId;
          p.photoData = lastValidPhotoData;
          nameInput.value = p.name;
          clearDupHint();
          renderPitchPreview();
          scheduleCloudSync(activeSport, activeDivision);
          if (deps && typeof deps.onSquadChanged === 'function') {
            deps.onSquadChanged();
          }
          if (deps && typeof deps.showToast === 'function') {
            deps.showToast(
              (dupLabel || 'Ese jugador') +
                ' ya está en este equipo (' +
                where +
                '). No puede repetirse en la misma plantilla.'
            );
          }
        }
      }, 140);
    });

    meta.appendChild(posTag);
    meta.appendChild(nameInput);
    meta.appendChild(dupHint);
    meta.appendChild(acMenu);

    const actions = document.createElement('div');
    actions.className = 'squad-row-actions';

    if (deps && typeof deps.onOpenPlayerProfile === 'function') {
      const profBtn = document.createElement('button');
      profBtn.type = 'button';
      profBtn.className = 'btn btn-ghost btn-sm';
      profBtn.style.height = '28px';
      profBtn.style.padding = '0 7px';
      profBtn.textContent = 'Perfil';
      profBtn.title = 'Abrir ficha completa del jugador (4x4, asistencia, médico, gym, stats)';
      profBtn.addEventListener('click', () => {
        deps.onOpenPlayerProfile(p, activeSport, activeDivision);
      });
      actions.appendChild(profBtn);
    }

    if (editable) {
      const uploadBtn = document.createElement('button');
      uploadBtn.type = 'button';
      uploadBtn.className = 'btn btn-ghost btn-sm';
      uploadBtn.style.height = '28px';
      uploadBtn.style.padding = '0 8px';
      uploadBtn.textContent = p.photoData ? 'Foto' : '+ Foto';
      uploadBtn.title = 'Subir foto 4×4 del jugador';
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
          scheduleCloudSync(activeSport, activeDivision);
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

  let pendingDeleteDivId = null;
  function renderDivisionTabs() {
    if (!subtabsWrap) return;
    subtabsWrap.innerHTML = '';
    getSportDivisions(activeSport).forEach((d) => {
      const wrap = document.createElement('div');
      wrap.className = 'squad-subtab-wrap';
      const btn = document.createElement('button');
      btn.type = 'button';
      const isAct = d.id === activeDivision;
      btn.className = 'squad-subtab' + (isAct ? ' active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isAct));
      btn.dataset.division = d.id;
      btn.textContent = d.label;
      wrap.appendChild(btn);

      if (d.custom) {
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'squad-subtab-del';
        del.title = pendingDeleteDivId === d.id ? 'Confirmar eliminación' : 'Quitar grupo personalizado';
        del.textContent = pendingDeleteDivId === d.id ? '?' : '×';
        del.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (pendingDeleteDivId !== d.id) {
            pendingDeleteDivId = d.id;
            renderDivisionTabs();
            return;
          }
          pendingDeleteDivId = null;
          removeCustomDivision(activeSport, d.id);
          deps.showToast('Grupo eliminado');
        });
        wrap.appendChild(del);
      }
      subtabsWrap.appendChild(wrap);
    });
  }

  function render() {
    const editable = deps.canEditPlaybook ? deps.canEditPlaybook() : true;
    const cfg = getSportConfig(activeSport);
    const divs = getSportDivisions(activeSport);
    if (!divs.some((d) => d.id === activeDivision)) {
      activeDivision = divs[0].id;
    }
    const divData = getDivData(activeSport, activeDivision);
    const meta = getEffectiveMeta(activeSport, divData);
    const { starters, subs } = splitPlayers(divData, meta);

    if (rivalInputEl && document.activeElement !== rivalInputEl) {
      rivalInputEl.value = getCurrentRivalName();
    }

    if (panelTitleEl) {
      panelTitleEl.textContent = cfg.panelTitle;
    }

    renderDivisionTabs(cfg);

    if (variantRowEl) {
      const isFootball = activeSport === 'football';
      variantRowEl.classList.toggle('is-hidden', !isFootball);
      if (isFootball && variantTabsEl) {
        const activeVar = meta.variant || '11v11';
        variantTabsEl.querySelectorAll('.squad-variant-btn').forEach((btn) => {
          btn.classList.toggle('active', btn.dataset.squadVariant === activeVar);
        });
      }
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

    if (pitchTitleEl) {
      pitchTitleEl.textContent =
        activeSport === 'volleyball'
          ? 'Formación en cancha · 6 + Líbero'
          : 'Formación en cancha · ' + meta.starterCount + ' titulares';
    }

    renderPitchPreview();

    if (!startersListEl || !subsListEl) return;
    startersListEl.innerHTML = '';
    subsListEl.innerHTML = '';

    const namedStarters = starters.filter((p) => p.name.trim().length > 0).length;
    const namedSubs = subs.filter((p) => p.name.trim().length > 0).length;

    if (startersLabelEl) {
      startersLabelEl.textContent =
        activeSport === 'volleyball'
          ? 'Titulares (Z1–Z6 + Líbero)'
          : 'Titulares (' + starters.length + ')';
    }
    if (subsLabelEl) {
      subsLabelEl.textContent = 'Suplentes / Banco (' + subs.length + ')';
    }
    if (startersCountEl) {
      startersCountEl.textContent = namedStarters + ' / ' + starters.length + ' con nombre';
    }
    if (subsCountEl) {
      subsCountEl.textContent = namedSubs + ' / ' + subs.length + ' con nombre';
    }

    starters.forEach((p) => renderPlayerRow(p, startersListEl, editable));
    subs.forEach((p) => renderPlayerRow(p, subsListEl, editable));
  }

  function setActiveSport(nextSportId, footballSizeOpt) {
    const target = SPORT_SQUAD_CONFIGS[nextSportId] ? nextSportId : 'rugby';
    const cfg = getSportConfig(target);
    let dirty = false;
    if (target !== activeSport) {
      activeSport = target;
      activeDivision = cfg.divisions[0].id;
      dirty = true;
    }
    if (target === 'football' && footballSizeOpt) {
      const vKey = footballSizeOpt + 'v' + footballSizeOpt;
      if (FOOTBALL_VARIANTS[vKey] && vKey !== activeFootballVariant) {
        activeFootballVariant = vKey;
        const divData = getDivData('football', activeDivision);
        if (divData) divData.variant = vKey;
        dirty = true;
      }
    }
    if (dirty) {
      render();
    }
  }

  function setFootballVariant(sizeOrKey) {
    const vKey =
      typeof sizeOrKey === 'number' || /^\d+$/.test(String(sizeOrKey))
        ? String(sizeOrKey) + 'v' + String(sizeOrKey)
        : String(sizeOrKey || '11v11');
    if (!FOOTBALL_VARIANTS[vKey]) return;
    activeFootballVariant = vKey;
    const divData = getDivData('football', activeDivision);
    if (divData) {
      divData.variant = vKey;
    }
    render();
    if (activeSport === 'football') {
      scheduleCloudSync('football', activeDivision);
    }
    if (deps && typeof deps.onSquadChanged === 'function') {
      deps.onSquadChanged();
    }
  }

  function applyDorsalsToBoard() {
    const editable = deps.canEditPlaybook ? deps.canEditPlaybook() : true;
    if (!editable) {
      deps.showToast('Tenés acceso solo lectura en este club');
      return;
    }
    const divData = getDivData(activeSport, activeDivision);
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
    const divData = getDivData(activeSport, activeDivision);
    const meta = getEffectiveMeta(activeSport, divData);
    const { starters } = splitPlayers(divData, meta);
    if (deps && typeof deps.applySquadFormationToBoard === 'function') {
      deps.applySquadFormationToBoard(
        Object.assign({}, divData, { players: starters }),
        meta.coords,
        {
          sport: activeSport,
          mode: meta.boardMode,
          formationId: meta.boardFormationId,
          starterCount: starters.length
        }
      );
      deps.showToast(
        'Los ' + starters.length + ' de ' + divData.title + ' cargados en la pizarra'
      );
    }
  }

  function getTokenSquadInfo(numOrId, fallbackId) {
    if (!showOnBoard) return null;
    const divData = getDivData(activeSport, activeDivision);
    if (!divData) return null;

    const candidates = [];
    const k1 = String(numOrId || '').trim();
    const k2 = String(fallbackId || '').trim();
    if (k1) candidates.push(k1);
    if (k2 && k2 !== k1) candidates.push(k2);
    if (candidates.length === 0) return null;

    let found = null;
    for (let i = 0; i < candidates.length; i++) {
      const k = candidates[i];
      found =
        divData.players.find((p) => p.dorsal.toUpperCase() === k.toUpperCase()) ||
        divData.players.find((p) => String(p.slot) === k);
      if (found) break;
      const zMatch = /^Z([1-6])$/i.exec(k);
      if (zMatch) {
        found = divData.players.find((p) => String(p.slot) === zMatch[1]);
        if (found) break;
      }
      if (activeSport === 'handball') {
        const hbAlias = { EI: '2', LI: '3', CE: '4', LD: '5', ED: '6', PI: '7', P1: '7', P2: '8' };
        const mappedSlot = hbAlias[k.toUpperCase()];
        if (mappedSlot) {
          found = divData.players.find((p) => String(p.slot) === mappedSlot);
          if (found) break;
        }
      }
    }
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
    const cfg = getSportConfig(activeSport);
    const divData = getDivData(activeSport, activeDivision);
    const divMeta = getSportDivisions(activeSport).find((d) => d.id === activeDivision) || getSportDivisions(activeSport)[0];
    const meta = getEffectiveMeta(activeSport, divData);
    const { starters, subs } = splitPlayers(divData, meta);
    const orderedAll = starters.concat(subs);

    const clubInfo = deps.getClubBrand ? deps.getClubBrand() : { clubName: '', clubLogo: '' };
    const clubName = (clubInfo.clubName || '').trim() || cfg.panelTitle;
    const teamColor = deps && typeof deps.getTeamColor === 'function' ? deps.getTeamColor() : '#1D4ED8';
    const dateLabel = new Date().toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

    const isEn = getLang() === 'en';
    deps.showToast(isEn ? 'Generating Matchday card...' : 'Generando placa Día de Partido...');

    const logoImg = await loadImageAsync(clubInfo.clubLogo);
    const avatarImages = await Promise.all(
      orderedAll.map((p) => loadImageAsync(p.photoData))
    );

    const W = 1200;
    const H = 1600;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');

    const bgGrad = g.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#0B0D11');
    bgGrad.addColorStop(1, '#111827');
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W, H);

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

    const headlineSuffix =
      activeSport === 'football' ? ' (' + String(meta.variant || '11v11').toUpperCase() + ')' : '';
    const rivalName = (rivalInputEl ? rivalInputEl.value : getCurrentRivalName()).trim();

    const posterHeadline = isEn
      ? String(cfg.posterHeadline || '').replace('DÍA DE PARTIDO', 'MATCHDAY').replace('FÚTBOL', 'FOOTBALL').replace('BÁSQUET', 'BASKETBALL').replace('VÓLEY', 'VOLLEYBALL').replace('LÍBERO', 'LIBERO')
      : cfg.posterHeadline;
    g.fillStyle = '#38BDF8';
    g.font = '700 17px "JetBrains Mono", monospace';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText(posterHeadline + headlineSuffix + ' · ' + dateLabel, titleX, rivalName ? 28 : 42);

    g.fillStyle = '#F8FAFC';
    g.font = rivalName
      ? '700 46px "Barlow Condensed", "Plus Jakarta Sans", sans-serif'
      : '700 52px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
    g.fillText(fitCanvasText(g, clubName.toUpperCase(), 640), titleX, rivalName ? 56 : 72);

    if (rivalName) {
      const vsText = 'VS ' + rivalName.toUpperCase();
      g.font = '700 22px "Barlow Condensed", "Plus Jakarta Sans", sans-serif';
      const vsLabel = fitCanvasText(g, vsText, 610);
      const vsPillW = Math.ceil(g.measureText(vsLabel).width + 24);
      const vsY = 114;
      g.save();
      roundRectPath(g, titleX, vsY, vsPillW, 34, 7);
      g.fillStyle = 'rgba(56, 189, 248, 0.16)';
      g.fill();
      g.strokeStyle = 'rgba(56, 189, 248, 0.5)';
      g.lineWidth = 1.4;
      g.stroke();
      g.fillStyle = '#7DD3FC';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(vsLabel, titleX + 12, vsY + 17);
      g.restore();
    }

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

    const pitchRect = { x: 48, y: 214, w: 660, h: 1010 };
    const posterNodeRadius = starters.length <= 7 ? 32 : starters.length <= 11 ? 29 : 27;
    drawMatchdaySportPitch(
      g,
      activeSport,
      pitchRect,
      starters,
      meta.coords,
      (_p, idx) => avatarImages[idx],
      { compact: false, nodeRadius: posterNodeRadius, teamColor }
    );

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
    g.fillText(
      activeSport === 'volleyball'
        ? 'TITULARES · Z1–Z6 + LÍBERO'
        : 'TITULARES · ' + starters.length + ' JUGADORES',
      listX + 22,
      listY + 32
    );

    g.strokeStyle = 'rgba(226, 232, 240, 0.1)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(listX + 20, listY + 58);
    g.lineTo(listX + listW - 20, listY + 58);
    g.stroke();

    const rowStartY = listY + 68;
    const rowH = Math.min(92, Math.floor((listH - 80) / Math.max(5, starters.length)));
    const avR = rowH >= 74 ? 23 : 19;

    for (let i = 0; i < starters.length; i++) {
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

      const avX = listX + 38;
      const avY = ry + rowH / 2;
      g.save();
      g.beginPath();
      g.arc(avX, avY, avR, 0, Math.PI * 2);
      g.fillStyle = p.dorsal === 'L' ? '#EA580C' : teamColor;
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

      g.fillStyle = '#38BDF8';
      g.font = '700 16px "JetBrains Mono", monospace';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      const dLabel = p.dorsal === 'L' || p.dorsal.startsWith('Z') ? p.dorsal : '#' + p.dorsal;
      g.fillText(dLabel, listX + 68, avY);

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
        g.fillText(fitCanvasText(g, p.position, 92), listX + listW - 20, avY);
      }
    }

    const subsShown = subs.slice(0, 8);
    const subsTopY = 1248;
    g.fillStyle = '#94A3B8';
    g.font = '700 16px "JetBrains Mono", monospace';
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.fillText((isEn ? 'SUBS / BENCH (' : 'SUPLENTES / BANCO (') + subsShown.length + ')', 48, subsTopY);

    const subCols = 4;
    const subGapX = 16;
    const subGapY = 14;
    const subW = Math.floor((W - 48 * 2 - subGapX * (subCols - 1)) / subCols);
    const subH = 104;
    const subStartY = subsTopY + 30;

    for (let j = 0; j < subsShown.length; j++) {
      const idx = starters.length + j;
      const p = subsShown[j];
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
      const savR = 24;
      g.save();
      g.beginPath();
      g.arc(avX, avY, savR, 0, Math.PI * 2);
      g.fillStyle = '#334155';
      g.fill();
      g.clip();
      if (img) {
        g.drawImage(img, avX - savR, avY - savR, savR * 2, savR * 2);
      } else {
        g.fillStyle = '#E2E8F0';
        g.font = '700 16px "JetBrains Mono", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('#' + p.dorsal, avX, avY + 1);
      }
      g.restore();

      g.beginPath();
      g.arc(avX, avY, savR, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(203, 213, 225, 0.55)';
      g.lineWidth = 2;
      g.stroke();

      const tx = sx + 74;
      g.fillStyle = '#94A3B8';
      g.font = '700 13px "JetBrains Mono", monospace';
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.fillText(fitCanvasText(g, '#' + p.dorsal + ' · ' + p.position, subW - 86), tx, sy + 24);

      const displayName = (p.name || '').trim() || (isEn ? 'TBD' : 'Por asignar');
      g.fillStyle = p.name && p.name.trim() ? '#F8FAFC' : '#64748B';
      g.font = '700 19px "Plus Jakarta Sans", sans-serif';
      g.fillText(fitCanvasText(g, displayName, subW - 86), tx, sy + 50);
    }

    g.fillStyle = '#64748B';
    g.font = '600 15px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const footerTxt = isEn
      ? String(cfg.footerLabel || '').replace('Plantel Superior', 'First Team').replace('Plantel', 'Squad').replace('Fútbol', 'Football').replace('Básquet', 'Basketball').replace('Vóley', 'Volleyball').replace('Césped', 'Field')
      : cfg.footerLabel;
    g.fillText('Táctika · ' + footerTxt + ' · ' + divMeta.label, W / 2, H - 36);

    c.toBlob((blob) => {
      if (!blob) {
        deps.showToast(isEn ? 'Could not generate PNG card' : 'No se pudo generar la placa PNG');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const rivalSlug = slugifyFilePart(rivalName);
      link.href = url;
      link.download =
        (isEn ? 'squad-' : 'plantel-') +
        activeSport +
        '-' +
        activeDivision +
        (rivalSlug ? '-vs-' + rivalSlug : '') +
        (isEn ? '-matchday.png' : '-dia-de-partido.png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      deps.showToast(isEn ? 'Matchday card downloaded' : 'Placa Día de Partido descargada');
    }, 'image/png');
  }

  function syncFromCloud(remoteRugbyMap, remoteSportMap) {
    let changed = false;

    if (remoteRugbyMap && typeof remoteRugbyMap === 'object') {
      RUGBY_DIVISIONS.forEach((d) => {
        const rem = remoteRugbyMap[d.id];
        if (rem && typeof rem === 'object') {
          rugbySquads[d.id] = normalizeSquadData('rugby', d.id, rem);
          if (activeSport === 'rugby' && d.id === activeDivision && typeof rem.showOnBoard === 'boolean') {
            showOnBoard = rem.showOnBoard;
            saveShowOnBoardToStorage(showOnBoard);
          }
          warmPhotoCacheForSquad(rugbySquads[d.id]);
          changed = true;
        }
      });
    }

    if (remoteSportMap && typeof remoteSportMap === 'object') {
      Object.keys(remoteSportMap).forEach((docKey) => {
        const rem = remoteSportMap[docKey];
        if (!rem || typeof rem !== 'object' || !rem.sport || !rem.division) return;
        const cfg = getSportConfig(rem.sport);
        if (cfg.id === 'rugby') return;
        const storeKey = cfg.id + '_' + rem.division;
        sportSquads[storeKey] = normalizeSquadData(cfg.id, rem.division, rem);
        if (
          activeSport === cfg.id &&
          rem.division === activeDivision &&
          typeof rem.showOnBoard === 'boolean'
        ) {
          showOnBoard = rem.showOnBoard;
          saveShowOnBoardToStorage(showOnBoard);
        }
        if (cfg.id === 'football' && rem.variant && FOOTBALL_VARIANTS[rem.variant] && rem.division === activeDivision) {
          activeFootballVariant = rem.variant;
        }
        warmPhotoCacheForSquad(sportSquads[storeKey]);
        changed = true;
      });
    }

    if (changed) {
      persistLocalAll();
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

  if (variantTabsEl) {
    variantTabsEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.squad-variant-btn');
      if (!btn || !btn.dataset.squadVariant) return;
      setFootballVariant(btn.dataset.squadVariant);
      deps.showToast('Plantel ajustado a fútbol ' + btn.dataset.squadVariant);
    });
  }

  if (toggleShowOnBoard) {
    toggleShowOnBoard.addEventListener('change', () => {
      showOnBoard = Boolean(toggleShowOnBoard.checked);
      saveShowOnBoardToStorage(showOnBoard);
      scheduleCloudSync(activeSport, activeDivision);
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

  if (rivalInputEl) {
    rivalInputEl.addEventListener('input', () => {
      setCurrentRivalName(rivalInputEl.value);
    });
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
      const divData = getDivData(activeSport, activeDivision);
      const target = divData && divData.players.find((p) => p.slot === slot);
      if (!target) return;
      compressAvatarImage(file)
        .then((dataUrl) => {
          target.photoData = dataUrl;
          warmPhotoCacheForSquad(divData);
          render();
          scheduleCloudSync(activeSport, activeDivision);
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

  if (btnAddDivision && newDivisionRow) {
    btnAddDivision.addEventListener('click', () => {
      newDivisionRow.classList.toggle('is-hidden');
      if (!newDivisionRow.classList.contains('is-hidden') && newDivisionInput) {
        newDivisionInput.value = '';
        newDivisionInput.focus();
      }
    });
  }
  if (btnCancelNewDivision && newDivisionRow) {
    btnCancelNewDivision.addEventListener('click', () => {
      newDivisionRow.classList.add('is-hidden');
    });
  }
  if (btnSaveNewDivision && newDivisionInput) {
    const commitDiv = () => {
      const label = newDivisionInput.value.trim();
      if (!label) {
        deps.showToast('Ingresá un nombre para el grupo o división');
        return;
      }
      const created = ensureDivision(activeSport, label);
      if (created) {
        activeDivision = created.id;
        if (newDivisionRow) newDivisionRow.classList.add('is-hidden');
        newDivisionInput.value = '';
        render();
        if (deps && typeof deps.onSquadChanged === 'function') deps.onSquadChanged();
        deps.showToast('Grupo "' + created.label + '" listo');
      }
    };
    btnSaveNewDivision.addEventListener('click', commitDiv);
    newDivisionInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        commitDiv();
      } else if (ev.key === 'Escape' && newDivisionRow) {
        newDivisionRow.classList.add('is-hidden');
      }
    });
  }
  if (btnOpenRoster) {
    btnOpenRoster.addEventListener('click', () => {
      if (deps && typeof deps.onOpenMasterRoster === 'function') deps.onOpenMasterRoster('roster');
    });
  }
  if (btnOpenGym) {
    btnOpenGym.addEventListener('click', () => {
      if (deps && typeof deps.onOpenMasterRoster === 'function') deps.onOpenMasterRoster('gym');
    });
  }
  if (btnQuickExportCsv) {
    btnQuickExportCsv.addEventListener('click', () => {
      if (deps && typeof deps.onQuickExportCsv === 'function') deps.onQuickExportCsv();
    });
  }

  return {
    render,
    renderPitchPreview,
    syncFromCloud,
    setActiveSport,
    setFootballVariant,
    getTokenSquadInfo,
    getSportDivisions,
    ensureDivision,
    syncPlayerFromRoster,
    isShowOnBoard: () => Boolean(showOnBoard),
    getActiveDivision: () => activeDivision
  };
}
