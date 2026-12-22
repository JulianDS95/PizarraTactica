// Multi-Sport Tactical Board Engine (7 Sports)
// Logical canvas size: 1000 x 620

export const BOARD_W = 1000;
export const BOARD_H = 620;

export const SPORTS_ORDER = ['rugby', 'football', 'futsal', 'basketball', 'volleyball', 'hockey', 'handball'];

export const SPORTS_CATALOG = {
  rugby: {
    id: 'rugby',
    name: 'Rugby',
    shortLabel: 'Rugby XV',
    headline: 'Line-Out 3–7, XV completo y células',
    accent: '#10B981',
    ballName: 'Pelota ovalada',
    tokenRadius: 17,
    categories: ['Plantel Superior', 'Intermedia', 'Pre-Intermedia', 'M19 / Juveniles', 'M17', 'M15', 'Femenino'],
    modes: [
      { id: 'lineout', label: 'Line-Out' },
      { id: 'team', label: 'Equipo completo · Células' }
    ],
    defaultMode: 'lineout',
    formations: [
      { id: 'lo_5', label: 'Line-Out (5 en hilera)', mode: 'lineout' },
      { id: 'xv_1331', label: 'XV Estructura 1-3-3-1', mode: 'team' }
    ]
  },
  football: {
    id: 'football',
    name: 'Fútbol',
    shortLabel: 'Fútbol 11 / 9 / 7 / 5',
    headline: 'Variantes 11v11, 9v9, 7v7, 5v5 y pelota parada',
    accent: '#22C55E',
    ballName: 'Pelota',
    tokenRadius: 17,
    categories: ['Primera División', 'Reserva', 'Sub-20 / Cuarta', 'Juveniles', 'Fútbol 9', 'Fútbol 7', 'Fútbol 5', 'Femenino'],
    modes: [
      { id: 'full', label: 'Cancha completa' },
      { id: 'half', label: 'Media cancha · Pelota parada' }
    ],
    defaultMode: 'full',
    formations: [
      { id: 'f11_433', label: '11v11 · 4-3-3', mode: 'full', teamSize: 11 },
      { id: 'f11_442', label: '11v11 · 4-4-2', mode: 'full', teamSize: 11 },
      { id: 'f11_352', label: '11v11 · 3-5-2', mode: 'full', teamSize: 11 },
      { id: 'f9_332', label: '9v9 · 3-3-2', mode: 'full', teamSize: 9 },
      { id: 'f9_341', label: '9v9 · 3-4-1', mode: 'full', teamSize: 9 },
      { id: 'f7_231', label: '7v7 · 2-3-1', mode: 'full', teamSize: 7 },
      { id: 'f7_321', label: '7v7 · 3-2-1', mode: 'full', teamSize: 7 },
      { id: 'f5_121', label: '5v5 · 1-2-1 (Rombo)', mode: 'full', teamSize: 5 },
      { id: 'f5_22', label: '5v5 · 2-2 (Cuadrado)', mode: 'full', teamSize: 5 },
      { id: 'f_corner', label: '11v11 · Tiro de esquina / Área', mode: 'half', teamSize: 11 },
      { id: 'f_freekick', label: '11v11 · Tiro libre frontal', mode: 'half', teamSize: 11 },
      { id: 'f9_corner', label: '9v9 · Tiro de esquina / Área', mode: 'half', teamSize: 9 },
      { id: 'f7_corner', label: '7v7 · Tiro de esquina / Área', mode: 'half', teamSize: 7 },
      { id: 'f5_corner', label: '5v5 · Pelota parada / Córner', mode: 'half', teamSize: 5 }
    ]
  },
  futsal: {
    id: 'futsal',
    name: 'Futsal',
    shortLabel: 'Futsal 5v5',
    headline: 'Rotaciones 4-0, 3-1 pívot, arquero-jugador y 10m',
    accent: '#14B8A6',
    ballName: 'Pelota de futsal',
    tokenRadius: 20,
    categories: ['Primera / AFA', 'Reserva', 'Inferiores', 'Sub-20', 'Femenino', 'Amateur'],
    modes: [
      { id: 'full', label: 'Cancha completa (5v5)' },
      { id: 'half', label: 'Media cancha · Pelota parada' }
    ],
    defaultMode: 'full',
    formations: [
      { id: 'fs_31', label: '3-1 con Pívot', mode: 'full' },
      { id: 'fs_40', label: '4-0 Rotación en línea', mode: 'full' },
      { id: 'fs_121', label: 'Rombo 1-2-1', mode: 'full' },
      { id: 'fs_fly5', label: 'Arquero-jugador (5v4)', mode: 'half' },
      { id: 'fs_corner', label: 'Córner / Lateral ofensivo', mode: 'half' },
      { id: 'fs_freekick', label: 'Tiro libre / Doble penal (10m)', mode: 'half' }
    ]
  },
  basketball: {
    id: 'basketball',
    name: 'Básquet',
    shortLabel: 'Básquet 5v5',
    headline: 'Pick & Roll, Horns, 5-Out y defensa zonal',
    accent: '#F59E0B',
    ballName: 'Pelota naranja',
    tokenRadius: 19,
    categories: ['Primera', 'Liga / Federal', 'U19', 'U17', 'U15', 'U13 / Formativas', 'Femenino'],
    modes: [
      { id: 'half', label: 'Media cancha ofensiva' },
      { id: 'full', label: 'Cancha completa (transición)' }
    ],
    defaultMode: 'half',
    formations: [
      { id: 'b_5out', label: '5-Out Motion', mode: 'half' },
      { id: 'b_horns', label: 'Horns (Cuernos)', mode: 'half' },
      { id: 'b_23zone', label: 'Defensa Zona 2-3', mode: 'half' },
      { id: 'b_full_press', label: 'Salida de presión 5v5', mode: 'full' }
    ]
  },
  volleyball: {
    id: 'volleyball',
    name: 'Vóley',
    shortLabel: 'Vóley 6v6',
    headline: 'Rotaciones Z1–Z6, recepción K1 y cobertura',
    accent: '#38BDF8',
    ballName: 'Pelota de vóley',
    tokenRadius: 20,
    categories: ['División de Honor / Primera', 'Sub-21', 'Sub-18', 'Sub-16', 'Sub-14', 'Maxivóley'],
    modes: [
      { id: 'half', label: 'Campo propio (Z1–Z6)' },
      { id: 'full', label: 'Cancha completa con red' }
    ],
    defaultMode: 'half',
    formations: [
      { id: 'v_base', label: 'Rotación Z1–Z6 Base', mode: 'half' },
      { id: 'v_receive_w', label: 'Recepción K1 en W', mode: 'half' },
      { id: 'v_3pass', label: 'Recepción de 3 pasadores', mode: 'half' },
      { id: 'v_full_block', label: '6v6 Doble bloqueo en red', mode: 'full' }
    ]
  },
  hockey: {
    id: 'hockey',
    name: 'Hockey',
    shortLabel: 'Hockey Césped',
    headline: 'Área D, salidas de 23m y Córner Corto',
    accent: '#06B6D4',
    ballName: 'Bocha',
    tokenRadius: 17,
    categories: ['Primera A / B', 'Intermedia', 'Quinta', 'Sexta', 'Séptima', 'Caballeros'],
    modes: [
      { id: 'full', label: 'Cancha completa (11v11)' },
      { id: 'half', label: 'Área D · Córner Corto' }
    ],
    defaultMode: 'full',
    formations: [
      { id: 'h_433', label: '11v11 · 4-3-3', mode: 'full' },
      { id: 'h_343', label: '11v11 · 3-4-3 Salida', mode: 'full' },
      { id: 'h_pc_attack', label: 'Córner Corto · Ataque', mode: 'half' },
      { id: 'h_pc_defense', label: 'Córner Corto · Defensa', mode: 'half' }
    ]
  },
  handball: {
    id: 'handball',
    name: 'Handball',
    shortLabel: 'Handball 7v7',
    headline: 'Cruces en 9m, pivote en 6m y defensa 6:0 / 5:1',
    accent: '#EC4899',
    ballName: 'Pelota de handball',
    tokenRadius: 19,
    categories: ['Liga de Honor / Primera', 'Juniors', 'Juveniles', 'Cadetes', 'Menores', 'Femenino'],
    modes: [
      { id: 'half', label: 'Posicional 6m / 9m' },
      { id: 'full', label: 'Cancha completa (7v7)' }
    ],
    defaultMode: 'half',
    formations: [
      { id: 'hb_33', label: 'Ataque 3-3 (1 pivote)', mode: 'half' },
      { id: 'hb_24', label: 'Ataque 2-4 (doble pivote)', mode: 'half' },
      { id: 'hb_def60', label: 'Defensa 6:0 compacta', mode: 'half' },
      { id: 'hb_full_fast', label: 'Contraataque 7v7', mode: 'full' }
    ]
  }
};

export function getSportMeta(sportId) {
  return SPORTS_CATALOG[sportId] || SPORTS_CATALOG.rugby;
}

export function getSportModes(sportId) {
  return getSportMeta(sportId).modes;
}

export function getSportFormations(sportId, mode) {
  const meta = getSportMeta(sportId);
  if (!mode) return meta.formations;
  const filtered = meta.formations.filter((f) => f.mode === mode);
  return filtered.length > 0 ? filtered : meta.formations;
}

function makeUid() {
  return 'id_' + Math.random().toString(36).slice(2, 9) + '_' + Date.now().toString(36);
}

// ---------- FORMATION BUILDERS FOR NON-RUGBY SPORTS ----------

export function buildSportBlueFormation(sportId, mode, phase, formationId, options) {
  const isDef = phase === 'defense';
  const fId = formationId || '';
  const isRivalHalfDef = isDef && options && options.defenseZone === 'rival';

  if (sportId === 'football') {
    if (mode === 'half') {
      if (isDef) {
        if (isRivalHalfDef) {
          // High press defending in opponent's half: no own goalkeeper shown
          if (fId.startsWith('f5_')) {
            return [
              { id: '2', num: '2', role: 'Cierre', x: 500, y: 425 },
              { id: '7', num: '7', role: 'Presión Izq', x: 355, y: 245 },
              { id: '10', num: '10', role: 'Presión Der', x: 645, y: 245 },
              { id: '9', num: '9', role: 'Presión', x: 500, y: 155 }
            ];
          }
          if (fId.startsWith('f7_')) {
            return [
              { id: '2', num: '2', role: 'Cierre Izq', x: 390, y: 465 },
              { id: '3', num: '3', role: 'Cierre Der', x: 610, y: 465 },
              { id: '6', num: '6', role: 'Cobertura', x: 500, y: 345 },
              { id: '7', num: '7', role: 'Presión Izq', x: 315, y: 235 },
              { id: '11', num: '11', role: 'Presión Der', x: 685, y: 235 },
              { id: '9', num: '9', role: 'Presión', x: 500, y: 155 }
            ];
          }
          if (fId.startsWith('f9_')) {
            return [
              { id: '3', num: '3', role: 'Def Izq', x: 315, y: 485 },
              { id: '4', num: '4', role: 'Central', x: 500, y: 495 },
              { id: '2', num: '2', role: 'Def Der', x: 685, y: 485 },
              { id: '8', num: '8', role: 'Vol Izq', x: 335, y: 340 },
              { id: '5', num: '5', role: 'Pivote', x: 500, y: 365 },
              { id: '10', num: '10', role: 'Vol Der', x: 665, y: 340 },
              { id: '11', num: '11', role: 'Presión Izq', x: 370, y: 190 },
              { id: '9', num: '9', role: 'Presión Der', x: 630, y: 190 }
            ];
          }
          // 11v11 high press in rival half (10 outfield players, no GK)
          return [
            { id: '3', num: '3', role: 'Lat Izq', x: 225, y: 470 },
            { id: '6', num: '6', role: 'Central', x: 405, y: 500 },
            { id: '4', num: '4', role: 'Central', x: 595, y: 500 },
            { id: '2', num: '2', role: 'Lat Der', x: 775, y: 470 },
            { id: '5', num: '5', role: 'Pivote', x: 500, y: 375 },
            { id: '8', num: '8', role: 'Int Izq', x: 345, y: 300 },
            { id: '10', num: '10', role: 'Int Der', x: 655, y: 300 },
            { id: '11', num: '11', role: 'Presión Izq', x: 295, y: 190 },
            { id: '9', num: '9', role: 'Presión', x: 500, y: 152 },
            { id: '7', num: '7', role: 'Presión Der', x: 705, y: 190 }
          ];
        }

        // Default defense in own half: own goalkeeper (#1 Arq) sits in the visible goal at the top
        if (fId.startsWith('f5_')) {
          return [
            { id: '1', num: '1', role: 'Arq', x: 500, y: 74 },
            { id: '2', num: '2', role: 'Marca', x: 430, y: 170 },
            { id: '3', num: '3', role: 'Marca', x: 570, y: 170 },
            { id: '7', num: '7', role: 'Cierre', x: 500, y: 245 },
            { id: '9', num: '9', role: 'Rebote', x: 635, y: 215 }
          ];
        }
        if (fId.startsWith('f7_')) {
          return [
            { id: '1', num: '1', role: 'Arq', x: 500, y: 74 },
            { id: '2', num: '2', role: 'Marca', x: 395, y: 152 },
            { id: '4', num: '4', role: 'Marca', x: 485, y: 142 },
            { id: '3', num: '3', role: 'Marca', x: 575, y: 152 },
            { id: '6', num: '6', role: '1er palo', x: 648, y: 168 },
            { id: '8', num: '8', role: 'Rebote', x: 445, y: 248 },
            { id: '9', num: '9', role: 'Contra', x: 585, y: 270 }
          ];
        }
        if (fId.startsWith('f9_')) {
          return [
            { id: '1', num: '1', role: 'Arq', x: 500, y: 74 },
            { id: '3', num: '3', role: '1er palo', x: 440, y: 108 },
            { id: '4', num: '4', role: 'Marca', x: 390, y: 165 },
            { id: '6', num: '6', role: 'Marca', x: 475, y: 150 },
            { id: '2', num: '2', role: 'Marca', x: 560, y: 152 },
            { id: '5', num: '5', role: '2do palo', x: 635, y: 168 },
            { id: '8', num: '8', role: 'Borde área', x: 425, y: 248 },
            { id: '10', num: '10', role: 'Rebote', x: 560, y: 248 },
            { id: '9', num: '9', role: 'Contra', x: 500, y: 365 }
          ];
        }
        if (fId === 'f_freekick') {
          return [
            { id: '1', num: '1', role: 'Arq', x: 500, y: 74 },
            { id: '2', num: '2', role: 'Marca', x: 350, y: 165 },
            { id: '4', num: '4', role: 'Marca', x: 435, y: 158 },
            { id: '6', num: '6', role: 'Marca', x: 525, y: 158 },
            { id: '3', num: '3', role: 'Marca', x: 615, y: 168 },
            { id: '5', num: '5', role: 'Barrera', x: 455, y: 245 },
            { id: '8', num: '8', role: 'Barrera', x: 486, y: 245 },
            { id: '10', num: '10', role: 'Barrera', x: 517, y: 245 },
            { id: '7', num: '7', role: 'Barrera', x: 548, y: 245 },
            { id: '11', num: '11', role: 'Rebote', x: 355, y: 275 },
            { id: '9', num: '9', role: 'Contra', x: 500, y: 395 }
          ];
        }
        // 11v11 corner / own-box defense
        return [
          { id: '1', num: '1', role: 'Arq', x: 500, y: 74 },
          { id: '3', num: '3', role: '1er palo', x: 440, y: 102 },
          { id: '2', num: '2', role: '2do palo', x: 560, y: 102 },
          { id: '4', num: '4', role: 'Zona', x: 395, y: 155 },
          { id: '6', num: '6', role: 'Zona', x: 470, y: 145 },
          { id: '5', num: '5', role: 'Zona', x: 538, y: 145 },
          { id: '8', num: '8', role: 'Zona', x: 612, y: 158 },
          { id: '10', num: '10', role: 'Corto', x: 755, y: 148 },
          { id: '7', num: '7', role: 'Borde área', x: 430, y: 245 },
          { id: '11', num: '11', role: 'Rebote', x: 565, y: 245 },
          { id: '9', num: '9', role: 'Contra', x: 500, y: 385 }
        ];
      }

      if (fId === 'f5_corner') {
        return [
          { id: '1', num: '1', role: 'Arq', x: 500, y: 565 },
          { id: '2', num: '2', role: 'Cierre', x: 500, y: 375 },
          { id: '7', num: '7', role: 'Ejecutante', x: 882, y: 74 },
          { id: '10', num: '10', role: 'Apoyo corto', x: 715, y: 155 },
          { id: '9', num: '9', role: 'Área', x: 485, y: 165 }
        ];
      }
      if (fId === 'f7_corner') {
        return [
          { id: '1', num: '1', role: 'Arq', x: 500, y: 568 },
          { id: '2', num: '2', role: 'Cierre', x: 390, y: 410 },
          { id: '3', num: '3', role: 'Cierre', x: 610, y: 410 },
          { id: '8', num: '8', role: 'Rebote', x: 495, y: 275 },
          { id: '7', num: '7', role: 'Ejecutante', x: 885, y: 68 },
          { id: '10', num: '10', role: '1er palo', x: 445, y: 155 },
          { id: '9', num: '9', role: '2do palo', x: 565, y: 150 }
        ];
      }
      if (fId === 'f9_corner') {
        return [
          { id: '1', num: '1', role: 'Arq', x: 500, y: 572 },
          { id: '2', num: '2', role: 'Cierre', x: 375, y: 420 },
          { id: '6', num: '6', role: 'Cierre', x: 625, y: 420 },
          { id: '5', num: '5', role: 'Rebote', x: 500, y: 295 },
          { id: '8', num: '8', role: 'Borde área', x: 390, y: 265 },
          { id: '7', num: '7', role: 'Ejecutante', x: 888, y: 66 },
          { id: '4', num: '4', role: '1er palo', x: 445, y: 162 },
          { id: '9', num: '9', role: 'Centro área', x: 515, y: 145 },
          { id: '11', num: '11', role: '2do palo', x: 585, y: 155 }
        ];
      }
      if (fId === 'f_freekick') {
        return [
          { id: '1', num: '1', role: 'Arq', x: 500, y: 570 },
          { id: '4', num: '4', role: 'Cierre', x: 350, y: 450 },
          { id: '5', num: '5', role: 'Cierre', x: 650, y: 450 },
          { id: '8', num: '8', role: 'Barrera/Rebote', x: 380, y: 310 },
          { id: '10', num: '10', role: 'Pateador', x: 470, y: 335 },
          { id: '11', num: '11', role: 'Finta', x: 525, y: 335 },
          { id: '9', num: '9', role: 'Área', x: 465, y: 175 },
          { id: '7', num: '7', role: '2do palo', x: 615, y: 185 },
          { id: '6', num: '6', role: '1er palo', x: 385, y: 195 },
          { id: '2', num: '2', role: 'Arrastre', x: 260, y: 230 },
          { id: '3', num: '3', role: 'Arrastre', x: 740, y: 230 }
        ];
      }
      // Corner / box play (11v11)
      return [
        { id: '1', num: '1', role: 'Arq', x: 500, y: 575 },
        { id: '2', num: '2', role: 'Cierre', x: 370, y: 430 },
        { id: '6', num: '6', role: 'Cierre', x: 630, y: 430 },
        { id: '5', num: '5', role: 'Rebote', x: 500, y: 300 },
        { id: '8', num: '8', role: 'Borde área', x: 390, y: 270 },
        { id: '10', num: '10', role: 'Córner corto', x: 765, y: 145 },
        { id: '7', num: '7', role: 'Ejecutante', x: 890, y: 66 },
        { id: '4', num: '4', role: '1er palo', x: 445, y: 165 },
        { id: '9', num: '9', role: 'Centro área', x: 510, y: 145 },
        { id: '3', num: '3', role: '2do palo', x: 580, y: 155 },
        { id: '11', num: '11', role: 'Arrastre', x: 390, y: 150 }
      ];
    }

    const finalizeFootballFull = function (players) {
      if (!isRivalHalfDef) return players;
      // High press in opponent's half: omit own goalkeeper and push block into rival half
      return players
        .filter(function (p) { return p.id !== '1'; })
        .map(function (p) {
          return Object.assign({}, p, { x: Math.min(845, Math.max(415, p.x + 150)) });
        });
    };

    if (fId === 'f5_121') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -40) : 0;
      return finalizeFootballFull([
        { id: '1', num: '1', role: 'Arq', x: 108, y: 310 },
        { id: '2', num: '2', role: 'Cierre', x: 265 + shiftX, y: 310 },
        { id: '7', num: '7', role: 'Ala Izq', x: 445 + shiftX, y: 155 },
        { id: '10', num: '10', role: 'Ala Der', x: 445 + shiftX, y: 465 },
        { id: '9', num: '9', role: 'Pívot', x: 640 + shiftX, y: 310 }
      ]);
    }

    if (fId === 'f5_22') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -40) : 0;
      return finalizeFootballFull([
        { id: '1', num: '1', role: 'Arq', x: 108, y: 310 },
        { id: '2', num: '2', role: 'Base Izq', x: 280 + shiftX, y: 200 },
        { id: '3', num: '3', role: 'Base Der', x: 280 + shiftX, y: 420 },
        { id: '10', num: '10', role: 'Punta Izq', x: 545 + shiftX, y: 185 },
        { id: '9', num: '9', role: 'Punta Der', x: 545 + shiftX, y: 435 }
      ]);
    }

    if (fId === 'f7_321') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -42) : 0;
      return finalizeFootballFull([
        { id: '1', num: '1', role: 'Arq', x: 105, y: 310 },
        { id: '3', num: '3', role: 'Lat Izq', x: 265 + shiftX, y: 145 },
        { id: '4', num: '4', role: 'Central', x: 245 + shiftX, y: 310 },
        { id: '2', num: '2', role: 'Lat Der', x: 265 + shiftX, y: 475 },
        { id: '8', num: '8', role: 'Int Izq', x: 460 + shiftX, y: 220 },
        { id: '10', num: '10', role: 'Int Der', x: 460 + shiftX, y: 400 },
        { id: '9', num: '9', role: 'Punta', x: 665 + shiftX, y: 310 }
      ]);
    }

    if (fId === 'f7_231') {
      return finalizeFootballFull(
        isDef && !isRivalHalfDef
          ? [
              { id: '1', num: '1', role: 'Arq', x: 110, y: 310 },
              { id: '2', num: '2', role: 'Def Izq', x: 260, y: 215 },
              { id: '3', num: '3', role: 'Def Der', x: 260, y: 405 },
              { id: '6', num: '6', role: 'Volante', x: 410, y: 310 },
              { id: '8', num: '8', role: 'Int Izq', x: 445, y: 175 },
              { id: '10', num: '10', role: 'Int Der', x: 445, y: 445 },
              { id: '9', num: '9', role: 'Delantero', x: 585, y: 310 }
            ]
          : [
              { id: '1', num: '1', role: 'Arq', x: 105, y: 310 },
              { id: '2', num: '2', role: 'Def Izq', x: 270, y: 195 },
              { id: '3', num: '3', role: 'Def Der', x: 270, y: 425 },
              { id: '6', num: '6', role: 'Central', x: 445, y: 310 },
              { id: '7', num: '7', role: 'Ext Izq', x: 495, y: 135 },
              { id: '11', num: '11', role: 'Ext Der', x: 495, y: 485 },
              { id: '9', num: '9', role: 'Punta', x: 675, y: 310 }
            ]
      );
    }

    if (fId === 'f9_332') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -44) : 0;
      return finalizeFootballFull([
        { id: '1', num: '1', role: 'Arq', x: 98, y: 310 },
        { id: '3', num: '3', role: 'Def Izq', x: 255 + shiftX, y: 145 },
        { id: '4', num: '4', role: 'Central', x: 235 + shiftX, y: 310 },
        { id: '2', num: '2', role: 'Def Der', x: 255 + shiftX, y: 475 },
        { id: '8', num: '8', role: 'Vol Izq', x: 455 + shiftX, y: 165 },
        { id: '5', num: '5', role: 'Medio', x: 425 + shiftX, y: 310 },
        { id: '10', num: '10', role: 'Vol Der', x: 455 + shiftX, y: 455 },
        { id: '11', num: '11', role: 'Punta Izq', x: 660 + shiftX, y: 225 },
        { id: '9', num: '9', role: 'Punta Der', x: 660 + shiftX, y: 395 }
      ]);
    }

    if (fId === 'f9_341') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -44) : 0;
      return finalizeFootballFull([
        { id: '1', num: '1', role: 'Arq', x: 98, y: 310 },
        { id: '3', num: '3', role: 'Stopper Izq', x: 250 + shiftX, y: 155 },
        { id: '4', num: '4', role: 'Líbero', x: 230 + shiftX, y: 310 },
        { id: '2', num: '2', role: 'Stopper Der', x: 250 + shiftX, y: 465 },
        { id: '11', num: '11', role: 'Carril Izq', x: 450 + shiftX, y: 112 },
        { id: '5', num: '5', role: 'Pivote', x: 415 + shiftX, y: 248 },
        { id: '8', num: '8', role: 'Interior', x: 415 + shiftX, y: 372 },
        { id: '7', num: '7', role: 'Carril Der', x: 450 + shiftX, y: 508 },
        { id: '9', num: '9', role: 'Punta', x: 685 + shiftX, y: 310 }
      ]);
    }

    if (fId === 'f11_442') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -46) : 0;
      return finalizeFootballFull([
        { id: '1', num: '1', role: 'Arq', x: 96, y: 310 },
        { id: '2', num: '2', role: 'Lat Der', x: 250 + shiftX, y: 500 },
        { id: '4', num: '4', role: 'Central', x: 235 + shiftX, y: 375 },
        { id: '6', num: '6', role: 'Central', x: 235 + shiftX, y: 245 },
        { id: '3', num: '3', role: 'Lat Izq', x: 250 + shiftX, y: 120 },
        { id: '7', num: '7', role: 'Vol Der', x: 440 + shiftX, y: 505 },
        { id: '5', num: '5', role: 'Medio', x: 420 + shiftX, y: 365 },
        { id: '8', num: '8', role: 'Medio', x: 420 + shiftX, y: 255 },
        { id: '11', num: '11', role: 'Vol Izq', x: 440 + shiftX, y: 115 },
        { id: '10', num: '10', role: 'Enganche', x: 635 + shiftX, y: 370 },
        { id: '9', num: '9', role: 'Punta', x: 660 + shiftX, y: 240 }
      ]);
    }

    if (fId === 'f11_352') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -46) : 0;
      return finalizeFootballFull([
        { id: '1', num: '1', role: 'Arq', x: 96, y: 310 },
        { id: '2', num: '2', role: 'Stopper Der', x: 240 + shiftX, y: 430 },
        { id: '4', num: '4', role: 'Líbero', x: 225 + shiftX, y: 310 },
        { id: '6', num: '6', role: 'Stopper Izq', x: 240 + shiftX, y: 190 },
        { id: '7', num: '7', role: 'Carril Der', x: 435 + shiftX, y: 525 },
        { id: '5', num: '5', role: 'Pivote', x: 390 + shiftX, y: 310 },
        { id: '8', num: '8', role: 'Interior', x: 460 + shiftX, y: 400 },
        { id: '10', num: '10', role: 'Interior', x: 460 + shiftX, y: 220 },
        { id: '3', num: '3', role: 'Carril Izq', x: 435 + shiftX, y: 95 },
        { id: '9', num: '9', role: 'Punta', x: 670 + shiftX, y: 245 },
        { id: '11', num: '11', role: 'Punta', x: 670 + shiftX, y: 375 }
      ]);
    }

    // Default 4-3-3
    const shiftX = isDef ? (isRivalHalfDef ? 0 : -48) : 0;
    return finalizeFootballFull([
      { id: '1', num: '1', role: 'Arq', x: 96, y: 310 },
      { id: '3', num: '3', role: 'Lat Izq', x: 265 + shiftX, y: 112 },
      { id: '6', num: '6', role: 'Central', x: 240 + shiftX, y: 242 },
      { id: '4', num: '4', role: 'Central', x: 240 + shiftX, y: 378 },
      { id: '2', num: '2', role: 'Lat Der', x: 265 + shiftX, y: 508 },
      { id: '5', num: '5', role: 'Pivote', x: 405 + shiftX, y: 310 },
      { id: '8', num: '8', role: 'Int Izq', x: 465 + shiftX, y: 195 },
      { id: '10', num: '10', role: 'Int Der', x: 465 + shiftX, y: 425 },
      { id: '11', num: '11', role: 'Ext Izq', x: 645 + shiftX, y: 120 },
      { id: '9', num: '9', role: '9', x: 695 + shiftX, y: 310 },
      { id: '7', num: '7', role: 'Ext Der', x: 645 + shiftX, y: 500 }
    ]);
  }

  if (sportId === 'futsal') {
    if (mode === 'half') {
      if (isDef) {
        if (isRivalHalfDef) {
          // High press in opponent's half: 4 outfield players, no own goalkeeper
          return [
            { id: '4', num: '4', role: 'Cierre', x: 500, y: 455 },
            { id: '7', num: '7', role: 'Presión Izq', x: 325, y: 275 },
            { id: '8', num: '8', role: 'Presión Der', x: 675, y: 275 },
            { id: '10', num: '10', role: 'Presión', x: 500, y: 170 }
          ];
        }
        // Defending own goal: own goalkeeper (#1 Arq) sits in the top goal
        if (fId === 'fs_freekick') {
          return [
            { id: '1', num: '1', role: 'Arq', x: 500, y: 78 },
            { id: '4', num: '4', role: 'Barrera', x: 472, y: 255 },
            { id: '7', num: '7', role: 'Barrera', x: 506, y: 255 },
            { id: '8', num: '8', role: '2do Palo', x: 380, y: 185 },
            { id: '10', num: '10', role: 'Rebote', x: 615, y: 210 }
          ];
        }
        return [
          { id: '1', num: '1', role: 'Arq', x: 500, y: 78 },
          { id: '4', num: '4', role: '1er Palo', x: 605, y: 148 },
          { id: '7', num: '7', role: 'Zona', x: 500, y: 185 },
          { id: '8', num: '8', role: '2do Palo', x: 395, y: 162 },
          { id: '10', num: '10', role: 'Rebote', x: 555, y: 278 }
        ];
      }
      if (fId === 'fs_fly5') {
        return [
          { id: '5', num: 'AJ', role: 'Arq-Jugador', x: 500, y: 455 },
          { id: '7', num: '7', role: 'Ala Izq', x: 235, y: 335 },
          { id: '8', num: '8', role: 'Ala Der', x: 765, y: 335 },
          { id: '4', num: '4', role: '2do Palo', x: 290, y: 155 },
          { id: '10', num: '10', role: 'Pívot / Línea', x: 695, y: 165 }
        ];
      }
      if (fId === 'fs_freekick') {
        return [
          { id: '1', num: '1', role: 'Arq', x: 500, y: 558 },
          { id: '10', num: '10', role: 'Pateador', x: 485, y: 375 },
          { id: '7', num: '7', role: 'Finta', x: 545, y: 375 },
          { id: '8', num: '8', role: '2do Palo', x: 660, y: 195 },
          { id: '4', num: '4', role: 'Rebote', x: 345, y: 245 }
        ];
      }
      // Corner / kick-in attack
      return [
        { id: '1', num: '1', role: 'Arq', x: 500, y: 558 },
        { id: '7', num: '7', role: 'Ejecutante', x: 878, y: 74 },
        { id: '4', num: '4', role: 'Cierre', x: 495, y: 385 },
        { id: '8', num: '8', role: 'Bloqueo', x: 415, y: 235 },
        { id: '10', num: '10', role: '2do Palo', x: 365, y: 165 }
      ];
    }

    const finalizeFutsalFull = function (players) {
      if (!isRivalHalfDef) return players;
      return players
        .filter(function (p) { return p.id !== '1'; })
        .map(function (p) {
          return Object.assign({}, p, { x: Math.min(840, Math.max(415, p.x + 165)) });
        });
    };

    if (fId === 'fs_40') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -45) : 0;
      return finalizeFutsalFull([
        { id: '1', num: '1', role: 'Arq', x: 102, y: 310 },
        { id: '4', num: '4', role: 'Cierre Izq', x: 335 + shiftX, y: 230 },
        { id: '5', num: '5', role: 'Cierre Der', x: 335 + shiftX, y: 390 },
        { id: '7', num: '7', role: 'Ala Izq', x: 485 + shiftX, y: 135 },
        { id: '10', num: '10', role: 'Ala Der', x: 485 + shiftX, y: 485 }
      ]);
    }

    if (fId === 'fs_121') {
      const shiftX = isDef ? (isRivalHalfDef ? 0 : -45) : 0;
      return finalizeFutsalFull([
        { id: '1', num: '1', role: 'Arq', x: 102, y: 310 },
        { id: '4', num: '4', role: 'Cierre', x: 280 + shiftX, y: 310 },
        { id: '7', num: '7', role: 'Ala Izq', x: 455 + shiftX, y: 155 },
        { id: '8', num: '8', role: 'Ala Der', x: 455 + shiftX, y: 465 },
        { id: '9', num: '9', role: 'Pívot', x: 645 + shiftX, y: 310 }
      ]);
    }

    // Default Futsal 3-1 con Pívot
    const shiftX = isDef ? (isRivalHalfDef ? 0 : -45) : 0;
    return finalizeFutsalFull([
      { id: '1', num: '1', role: 'Arq', x: 102, y: 310 },
      { id: '4', num: '4', role: 'Cierre', x: 260 + shiftX, y: 310 },
      { id: '7', num: '7', role: 'Ala Izq', x: 420 + shiftX, y: 140 },
      { id: '8', num: '8', role: 'Ala Der', x: 420 + shiftX, y: 480 },
      { id: '10', num: '10', role: 'Pívot', x: 650 + shiftX, y: 295 }
    ]);
  }

  if (sportId === 'basketball') {
    if (mode === 'full') {
      return [
        { id: '1', num: '1', role: 'Base', x: 235, y: 310 },
        { id: '2', num: '2', role: 'Escolta', x: 355, y: 145 },
        { id: '3', num: '3', role: 'Alero', x: 385, y: 475 },
        { id: '4', num: '4', role: 'Ala-Pívot', x: 280, y: 225 },
        { id: '5', num: '5', role: 'Pívot', x: 165, y: 310 }
      ];
    }
    if (fId === 'b_horns') {
      return [
        { id: '1', num: '1', role: 'Base', x: 500, y: 475 },
        { id: '2', num: '2', role: 'Esquina Izq', x: 145, y: 175 },
        { id: '3', num: '3', role: 'Esquina Der', x: 855, y: 175 },
        { id: '4', num: '4', role: 'Codo Izq', x: 385, y: 335 },
        { id: '5', num: '5', role: 'Codo Der', x: 615, y: 335 }
      ];
    }
    if (fId === 'b_23zone' || isDef) {
      return [
        { id: '1', num: '1', role: 'Cabecera Izq', x: 425, y: 325 },
        { id: '2', num: '2', role: 'Cabecera Der', x: 575, y: 325 },
        { id: '3', num: '3', role: 'Fondo Izq', x: 345, y: 175 },
        { id: '4', num: '4', role: 'Fondo Der', x: 655, y: 175 },
        { id: '5', num: '5', role: 'Aro', x: 500, y: 165 }
      ];
    }
    // 5-Out default
    return [
      { id: '1', num: '1', role: 'Base', x: 500, y: 495 },
      { id: '2', num: '2', role: 'Ala Izq', x: 235, y: 375 },
      { id: '3', num: '3', role: 'Ala Der', x: 765, y: 375 },
      { id: '4', num: '4', role: 'Esquina Izq', x: 135, y: 165 },
      { id: '5', num: '5', role: 'Esquina Der', x: 865, y: 165 }
    ];
  }

  if (sportId === 'volleyball') {
    if (mode === 'full') {
      return [
        { id: '4', num: 'Z4', role: 'Punta Red', x: 390, y: 165 },
        { id: '3', num: 'Z3', role: 'Central', x: 390, y: 310 },
        { id: '2', num: 'Z2', role: 'Opuesto', x: 390, y: 455 },
        { id: '5', num: 'Z5', role: 'Defensa Izq', x: 205, y: 165 },
        { id: '6', num: 'Z6', role: 'Líbero', x: 205, y: 310 },
        { id: '1', num: 'Z1', role: 'Armador/Saque', x: 205, y: 455 }
      ];
    }
    if (fId === 'v_receive_w') {
      return [
        { id: '2', num: 'A', role: 'Armador', x: 645, y: 135 },
        { id: '3', num: 'C1', role: 'Central', x: 375, y: 195 },
        { id: '4', num: 'P1', role: 'Receptor Izq', x: 280, y: 365 },
        { id: '6', num: 'L', role: 'Líbero', x: 500, y: 435 },
        { id: '1', num: 'P2', role: 'Receptor Der', x: 720, y: 365 },
        { id: '5', num: 'Op', role: 'Opuesto', x: 500, y: 265 }
      ];
    }
    if (fId === 'v_3pass') {
      return [
        { id: '2', num: 'A', role: 'Armador', x: 660, y: 130 },
        { id: '3', num: 'C', role: 'Central', x: 475, y: 165 },
        { id: '4', num: 'P1', role: 'Punta', x: 270, y: 405 },
        { id: '6', num: 'L', role: 'Líbero', x: 500, y: 435 },
        { id: '1', num: 'P2', role: 'Punta', x: 730, y: 405 },
        { id: '5', num: 'Op', role: 'Opuesto', x: 790, y: 235 }
      ];
    }
    // Base Z1-Z6 own court (net at top y = 90)
    return [
      { id: '4', num: 'Z4', role: 'Delantero Izq', x: 275, y: 185 },
      { id: '3', num: 'Z3', role: 'Centro', x: 500, y: 185 },
      { id: '2', num: 'Z2', role: 'Delantero Der', x: 725, y: 185 },
      { id: '5', num: 'Z5', role: 'Zaguero Izq', x: 275, y: 425 },
      { id: '6', num: 'Z6', role: 'Zaguero Centro', x: 500, y: 425 },
      { id: '1', num: 'Z1', role: 'Zaguero Der', x: 725, y: 425 }
    ];
  }

  if (sportId === 'hockey') {
    if (mode === 'half') {
      if (isDef && isRivalHalfDef) {
        // High press in opponent's half / 23m area: no own goalkeeper shown
        return [
          { id: '2', num: '2', role: 'Cierre Izq', x: 325, y: 465 },
          { id: '4', num: '4', role: 'Central', x: 500, y: 485 },
          { id: '3', num: '3', role: 'Cierre Der', x: 675, y: 465 },
          { id: '6', num: '6', role: 'Volante 5', x: 500, y: 365 },
          { id: '8', num: '8', role: 'Vol Izq', x: 345, y: 295 },
          { id: '10', num: '10', role: 'Vol Der', x: 655, y: 295 },
          { id: '11', num: '11', role: 'Presión Izq', x: 310, y: 185 },
          { id: '9', num: '9', role: 'Presión', x: 500, y: 155 },
          { id: '7', num: '7', role: 'Presión Der', x: 690, y: 185 }
        ];
      }
      if (fId === 'h_pc_defense' || isDef) {
        return [
          { id: '1', num: 'GK', role: 'Arquero', x: 500, y: 98 },
          { id: '2', num: '1', role: 'Salidor 1', x: 435, y: 105 },
          { id: '3', num: '2', role: 'Salidor 2', x: 565, y: 105 },
          { id: '4', num: '3', role: 'Poste', x: 380, y: 105 },
          { id: '5', num: '4', role: 'Poste', x: 620, y: 105 }
        ];
      }
      // Penalty Corner Attack (shooting D at top, goal at y = 78)
      return [
        { id: '2', num: '2', role: 'Servidora', x: 255, y: 78 },
        { id: '5', num: '5', role: 'Paradora 1', x: 470, y: 365 },
        { id: '9', num: '9', role: 'Arrastradora 1', x: 515, y: 365 },
        { id: '4', num: '4', role: 'Paradora 2', x: 645, y: 345 },
        { id: '10', num: '10', role: 'Opción 2', x: 685, y: 345 },
        { id: '7', num: '7', role: 'Desvío Izq', x: 355, y: 205 },
        { id: '11', num: '11', role: 'Rebote', x: 445, y: 175 },
        { id: '8', num: '8', role: 'Desvío Der', x: 615, y: 200 }
      ];
    }

    const finalizeHockeyFull = function (players) {
      if (!isRivalHalfDef) return players;
      return players
        .filter(function (p) { return p.id !== '1'; })
        .map(function (p) {
          return Object.assign({}, p, { x: Math.min(845, Math.max(415, p.x + 150)) });
        });
    };

    const shiftX = isDef ? (isRivalHalfDef ? 0 : -46) : 0;
    if (fId === 'h_343') {
      return finalizeHockeyFull([
        { id: '1', num: '1', role: 'GK', x: 92, y: 310 },
        { id: '2', num: '2', role: 'Def', x: 230 + shiftX, y: 155 },
        { id: '4', num: '4', role: 'Líbero', x: 210 + shiftX, y: 310 },
        { id: '3', num: '3', role: 'Def', x: 230 + shiftX, y: 465 },
        { id: '5', num: '5', role: 'Volante Central', x: 385 + shiftX, y: 250 },
        { id: '6', num: '6', role: 'Volante Central', x: 385 + shiftX, y: 370 },
        { id: '7', num: '7', role: 'Carril Izq', x: 440 + shiftX, y: 110 },
        { id: '8', num: '8', role: 'Carril Der', x: 440 + shiftX, y: 510 },
        { id: '11', num: '11', role: 'Del Izq', x: 655 + shiftX, y: 155 },
        { id: '9', num: '9', role: 'Centro', x: 695 + shiftX, y: 310 },
        { id: '10', num: '10', role: 'Del Der', x: 655 + shiftX, y: 465 }
      ]);
    }

    // Default Hockey 4-3-3
    return finalizeHockeyFull([
      { id: '1', num: '1', role: 'GK', x: 92, y: 310 },
      { id: '2', num: '2', role: 'Lat Izq', x: 255 + shiftX, y: 118 },
      { id: '4', num: '4', role: 'Central', x: 235 + shiftX, y: 245 },
      { id: '5', num: '5', role: 'Central', x: 235 + shiftX, y: 375 },
      { id: '3', num: '3', role: 'Lat Der', x: 255 + shiftX, y: 502 },
      { id: '6', num: '6', role: '5', x: 410 + shiftX, y: 310 },
      { id: '8', num: '8', role: 'Vol Izq', x: 460 + shiftX, y: 195 },
      { id: '10', num: '10', role: 'Vol Der', x: 460 + shiftX, y: 425 },
      { id: '11', num: '11', role: 'Del Izq', x: 650 + shiftX, y: 125 },
      { id: '9', num: '9', role: 'Del Centro', x: 695 + shiftX, y: 310 },
      { id: '7', num: '7', role: 'Del Der', x: 650 + shiftX, y: 495 }
    ]);
  }

  if (sportId === 'handball') {
    if (mode === 'full') {
      return [
        { id: '1', num: '1', role: 'Arq', x: 100, y: 310 },
        { id: '2', num: '2', role: 'Ext Izq', x: 350, y: 95 },
        { id: '3', num: '3', role: 'Lat Izq', x: 430, y: 205 },
        { id: '4', num: '4', role: 'Central', x: 465, y: 310 },
        { id: '5', num: '5', role: 'Lat Der', x: 430, y: 415 },
        { id: '6', num: '6', role: 'Ext Der', x: 350, y: 525 },
        { id: '7', num: '7', role: 'Pivote', x: 615, y: 310 }
      ];
    }
    if (fId === 'hb_def60' || isDef) {
      return [
        { id: '1', num: '1', role: 'Arq', x: 500, y: 74 },
        { id: '2', num: '2', role: 'Ext Izq', x: 255, y: 135 },
        { id: '3', num: '3', role: 'Lat Izq', x: 350, y: 215 },
        { id: '4', num: '4', role: 'Central', x: 450, y: 245 },
        { id: '5', num: '5', role: 'Central', x: 550, y: 245 },
        { id: '6', num: '6', role: 'Lat Der', x: 650, y: 215 },
        { id: '7', num: '7', role: 'Ext Der', x: 745, y: 135 }
      ];
    }
    if (fId === 'hb_24') {
      return [
        { id: '2', num: 'EI', role: 'Ext Izq', x: 175, y: 155 },
        { id: '7', num: 'P1', role: 'Pivote Izq', x: 365, y: 268 },
        { id: '8', num: 'P2', role: 'Pivote Der', x: 635, y: 268 },
        { id: '6', num: 'ED', role: 'Ext Der', x: 825, y: 155 },
        { id: '3', num: 'LI', role: 'Lat Izq', x: 345, y: 445 },
        { id: '5', num: 'LD', role: 'Lat Der', x: 655, y: 445 }
      ];
    }
    // Attack 3-3 default (goal at top, 6m line ~245, 9m dashed ~355)
    return [
      { id: '2', num: 'EI', role: 'Ext Izq', x: 175, y: 150 },
      { id: '7', num: 'PI', role: 'Pivote', x: 500, y: 265 },
      { id: '6', num: 'ED', role: 'Ext Der', x: 825, y: 150 },
      { id: '3', num: 'LI', role: 'Lat Izq', x: 290, y: 415 },
      { id: '4', num: 'CE', role: 'Central', x: 500, y: 455 },
      { id: '5', num: 'LD', role: 'Lat Der', x: 710, y: 415 }
    ];
  }

  return [];
}

export function buildSportRedFormation(sportId, mode, phase, formationId, options) {
  const isDef = phase === 'defense';
  const fId = String(formationId || '');
  const isRivalHalfDef = isDef && options && options.defenseZone === 'rival';

  if (sportId === 'football') {
    if (mode === 'half') {
      if (isDef && !isRivalHalfDef) {
        // Defending own goal: rival red team attacks without a rival goalkeeper in our goal
        if (fId.startsWith('f5_')) {
          return [
            { id: 'r2', num: '2', role: 'Cierre', x: 500, y: 365 },
            { id: 'r7', num: '7', role: 'Ejecutante', x: 878, y: 74 },
            { id: 'r10', num: '10', role: 'Apoyo', x: 705, y: 165 },
            { id: 'r9', num: '9', role: 'Área', x: 485, y: 192 }
          ];
        }
        if (fId.startsWith('f7_')) {
          return [
            { id: 'r2', num: '2', role: 'Cierre', x: 385, y: 390 },
            { id: 'r3', num: '3', role: 'Cierre', x: 615, y: 390 },
            { id: 'r8', num: '8', role: 'Rebote', x: 500, y: 270 },
            { id: 'r7', num: '7', role: 'Ejecutante', x: 882, y: 70 },
            { id: 'r10', num: '10', role: '1er palo', x: 430, y: 185 },
            { id: 'r9', num: '9', role: '2do palo', x: 575, y: 180 }
          ];
        }
        if (fId.startsWith('f9_')) {
          return [
            { id: 'r2', num: '2', role: 'Cierre', x: 380, y: 410 },
            { id: 'r6', num: '6', role: 'Cierre', x: 620, y: 410 },
            { id: 'r5', num: '5', role: 'Rebote', x: 500, y: 295 },
            { id: 'r8', num: '8', role: 'Borde', x: 390, y: 270 },
            { id: 'r7', num: '7', role: 'Ejecutante', x: 886, y: 68 },
            { id: 'r4', num: '4', role: '1er palo', x: 430, y: 182 },
            { id: 'r9', num: '9', role: 'Área', x: 510, y: 175 },
            { id: 'r11', num: '11', role: '2do palo', x: 590, y: 185 }
          ];
        }
        if (fId === 'f_freekick') {
          return [
            { id: 'r4', num: '4', role: 'Cierre', x: 345, y: 455 },
            { id: 'r5', num: '5', role: 'Cierre', x: 655, y: 455 },
            { id: 'r8', num: '8', role: 'Rebote', x: 385, y: 335 },
            { id: 'r10', num: '10', role: 'Pateador', x: 485, y: 330 },
            { id: 'r11', num: '11', role: 'Finta', x: 530, y: 330 },
            { id: 'r9', num: '9', role: 'Área', x: 480, y: 188 },
            { id: 'r7', num: '7', role: '2do palo', x: 625, y: 192 },
            { id: 'r6', num: '6', role: '1er palo', x: 375, y: 195 },
            { id: 'r2', num: '2', role: 'Arrastre', x: 265, y: 245 },
            { id: 'r3', num: '3', role: 'Arrastre', x: 735, y: 245 }
          ];
        }
        return [
          { id: 'r2', num: '2', role: 'Cierre', x: 370, y: 430 },
          { id: 'r6', num: '6', role: 'Cierre', x: 630, y: 430 },
          { id: 'r5', num: '5', role: 'Rebote', x: 500, y: 300 },
          { id: 'r8', num: '8', role: 'Borde área', x: 390, y: 270 },
          { id: 'r10', num: '10', role: 'Córner corto', x: 785, y: 148 },
          { id: 'r7', num: '7', role: 'Ejecutante', x: 888, y: 68 },
          { id: 'r4', num: '4', role: '1er palo', x: 435, y: 182 },
          { id: 'r9', num: '9', role: 'Centro área', x: 505, y: 175 },
          { id: 'r3', num: '3', role: '2do palo', x: 580, y: 182 },
          { id: 'r11', num: '11', role: 'Arrastre', x: 365, y: 195 }
        ];
      }

      if (isDef && isRivalHalfDef) {
        // Rival building out from their own goal while blue presses high
        if (fId.startsWith('f5_')) {
          return [
            { id: 'r1', num: '1', role: 'Arq', x: 500, y: 74 },
            { id: 'r2', num: '2', role: 'Cierre', x: 500, y: 215 },
            { id: 'r4', num: '4', role: 'Ala Izq', x: 295, y: 275 },
            { id: 'r5', num: '5', role: 'Ala Der', x: 705, y: 275 },
            { id: 'r9', num: '9', role: 'Pívot', x: 500, y: 390 }
          ];
        }
        if (fId.startsWith('f7_')) {
          return [
            { id: 'r1', num: '1', role: 'Arq', x: 500, y: 74 },
            { id: 'r2', num: '2', role: 'Def Izq', x: 345, y: 185 },
            { id: 'r3', num: '3', role: 'Def Der', x: 655, y: 185 },
            { id: 'r6', num: '6', role: 'Pivote', x: 500, y: 265 },
            { id: 'r7', num: '7', role: 'Vol Izq', x: 270, y: 325 },
            { id: 'r11', num: '11', role: 'Vol Der', x: 730, y: 325 },
            { id: 'r9', num: '9', role: 'Punta', x: 500, y: 425 }
          ];
        }
        if (fId.startsWith('f9_')) {
          return [
            { id: 'r1', num: '1', role: 'Arq', x: 500, y: 74 },
            { id: 'r2', num: '2', role: 'Def Izq', x: 280, y: 195 },
            { id: 'r4', num: '4', role: 'Central', x: 500, y: 175 },
            { id: 'r3', num: '3', role: 'Def Der', x: 720, y: 195 },
            { id: 'r6', num: '6', role: 'Vol Izq', x: 340, y: 295 },
            { id: 'r5', num: '5', role: 'Medio', x: 500, y: 285 },
            { id: 'r8', num: '8', role: 'Vol Der', x: 660, y: 295 },
            { id: 'r10', num: '10', role: 'Punta', x: 405, y: 445 },
            { id: 'r9', num: '9', role: 'Punta', x: 595, y: 445 }
          ];
        }
        return [
          { id: 'r1', num: '1', role: 'Arq', x: 500, y: 74 },
          { id: 'r3', num: '3', role: 'Lat Izq', x: 215, y: 215 },
          { id: 'r6', num: '6', role: 'Central', x: 395, y: 168 },
          { id: 'r4', num: '4', role: 'Central', x: 605, y: 168 },
          { id: 'r2', num: '2', role: 'Lat Der', x: 785, y: 215 },
          { id: 'r5', num: '5', role: 'Pivote', x: 500, y: 270 },
          { id: 'r8', num: '8', role: 'Int Izq', x: 335, y: 340 },
          { id: 'r10', num: '10', role: 'Int Der', x: 665, y: 340 },
          { id: 'r11', num: '11', role: 'Ext Izq', x: 250, y: 430 },
          { id: 'r9', num: '9', role: 'Punta', x: 500, y: 455 },
          { id: 'r7', num: '7', role: 'Ext Der', x: 750, y: 430 }
        ];
      }

      if (fId.startsWith('f5_')) {
        return [
          { id: 'r1', num: '1', role: 'Arq', x: 500, y: 76 },
          { id: 'r2', num: '2', role: 'Marca', x: 435, y: 165 },
          { id: 'r4', num: '4', role: 'Marca', x: 555, y: 165 },
          { id: 'r3', num: '3', role: 'Cierre', x: 495, y: 235 },
          { id: 'r5', num: '5', role: 'Rebote', x: 645, y: 195 }
        ];
      }
      if (fId.startsWith('f7_')) {
        return [
          { id: 'r1', num: '1', role: 'Arq', x: 500, y: 74 },
          { id: 'r2', num: '2', role: 'Marca', x: 405, y: 150 },
          { id: 'r4', num: '4', role: 'Marca', x: 495, y: 140 },
          { id: 'r5', num: '5', role: 'Marca', x: 585, y: 150 },
          { id: 'r3', num: '3', role: 'Primer palo', x: 660, y: 165 },
          { id: 'r6', num: '6', role: 'Barrera', x: 515, y: 245 },
          { id: 'r8', num: '8', role: 'Rebote', x: 420, y: 255 }
        ];
      }
      return [
        { id: 'r1', num: '1', role: 'Arq', x: 500, y: 74 },
        { id: 'r2', num: '2', role: 'Marca', x: 395, y: 145 },
        { id: 'r4', num: '4', role: 'Marca', x: 475, y: 135 },
        { id: 'r5', num: '5', role: 'Marca', x: 550, y: 145 },
        { id: 'r3', num: '3', role: 'Marca', x: 630, y: 155 },
        { id: 'r6', num: '6', role: 'Barrera/Rebote', x: 470, y: 255 },
        { id: 'r8', num: '8', role: 'Barrera', x: 515, y: 255 }
      ];
    }
    if (fId.startsWith('f5_')) {
      return [
        { id: 'r1', num: '1', role: 'Arq', x: 896, y: 310 },
        { id: 'r2', num: '2', role: 'Cierre', x: 745, y: 310 },
        { id: 'r4', num: '4', role: 'Ala', x: 615, y: 175 },
        { id: 'r5', num: '5', role: 'Ala', x: 615, y: 445 },
        { id: 'r9', num: '9', role: 'Pívot', x: 475, y: 310 }
      ];
    }
    if (fId.startsWith('f7_')) {
      return [
        { id: 'r1', num: '1', role: 'Arq', x: 898, y: 310 },
        { id: 'r2', num: '2', role: 'Def Izq', x: 755, y: 195 },
        { id: 'r3', num: '3', role: 'Def Der', x: 755, y: 425 },
        { id: 'r6', num: '6', role: 'Central', x: 615, y: 310 },
        { id: 'r7', num: '7', role: 'Vol Izq', x: 560, y: 145 },
        { id: 'r11', num: '11', role: 'Vol Der', x: 560, y: 475 },
        { id: 'r9', num: '9', role: 'Punta', x: 435, y: 310 }
      ];
    }
    if (fId.startsWith('f9_')) {
      return [
        { id: 'r1', num: '1', role: 'Arq', x: 902, y: 310 },
        { id: 'r2', num: '2', role: 'Def Izq', x: 765, y: 155 },
        { id: 'r4', num: '4', role: 'Central', x: 780, y: 310 },
        { id: 'r3', num: '3', role: 'Def Der', x: 765, y: 465 },
        { id: 'r6', num: '6', role: 'Vol Izq', x: 615, y: 185 },
        { id: 'r5', num: '5', role: 'Medio', x: 630, y: 310 },
        { id: 'r8', num: '8', role: 'Vol Der', x: 615, y: 435 },
        { id: 'r10', num: '10', role: 'Punta', x: 465, y: 235 },
        { id: 'r9', num: '9', role: 'Punta', x: 465, y: 385 }
      ];
    }
    // 11v11 rival
    return [
      { id: 'r1', num: '1', role: 'Arq', x: 904, y: 310 },
      { id: 'r2', num: '2', role: 'Lat', x: 755, y: 120 },
      { id: 'r4', num: '4', role: 'Cent', x: 770, y: 245 },
      { id: 'r5', num: '5', role: 'Cent', x: 770, y: 375 },
      { id: 'r3', num: '3', role: 'Lat', x: 755, y: 500 },
      { id: 'r6', num: '6', role: 'Medio', x: 615, y: 230 },
      { id: 'r8', num: '8', role: 'Medio', x: 615, y: 390 },
      { id: 'r10', num: '10', role: 'Enganche', x: 540, y: 310 },
      { id: 'r7', num: '7', role: 'Ext', x: 470, y: 155 },
      { id: 'r9', num: '9', role: 'Punta', x: 430, y: 310 },
      { id: 'r11', num: '11', role: 'Ext', x: 470, y: 465 }
    ];
  }

  if (sportId === 'futsal') {
    if (mode === 'half') {
      if (isDef && !isRivalHalfDef) {
        // Defending own goal: rival attacks without a goalkeeper in our goal
        if (fId === 'fs_freekick') {
          return [
            { id: 'r10', num: '10', role: 'Pateador', x: 490, y: 375 },
            { id: 'r7', num: '7', role: 'Finta', x: 545, y: 375 },
            { id: 'r8', num: '8', role: '2do Palo', x: 665, y: 195 },
            { id: 'r4', num: '4', role: 'Rebote', x: 345, y: 245 }
          ];
        }
        return [
          { id: 'r7', num: '7', role: 'Ejecutante', x: 878, y: 74 },
          { id: 'r4', num: '4', role: 'Cierre', x: 495, y: 385 },
          { id: 'r8', num: '8', role: 'Bloqueo', x: 410, y: 235 },
          { id: 'r10', num: '10', role: '2do Palo', x: 355, y: 185 }
        ];
      }
      if (isDef && isRivalHalfDef) {
        // Rival builds out from own goal under blue high press
        return [
          { id: 'r1', num: '1', role: 'Arq', x: 500, y: 78 },
          { id: 'r2', num: '2', role: 'Cierre', x: 500, y: 225 },
          { id: 'r3', num: '3', role: 'Ala Izq', x: 270, y: 300 },
          { id: 'r4', num: '4', role: 'Ala Der', x: 730, y: 300 },
          { id: 'r5', num: '5', role: 'Pívot', x: 500, y: 425 }
        ];
      }
      if (fId === 'fs_fly5') {
        // 4 defenders in tight diamond/box against 5v4 overload
        return [
          { id: 'r1', num: '1', role: 'Arq', x: 500, y: 80 },
          { id: 'r2', num: '2', role: 'Cierre Izq', x: 385, y: 190 },
          { id: 'r3', num: '3', role: 'Cierre Der', x: 615, y: 190 },
          { id: 'r4', num: '4', role: 'Punta Izq', x: 420, y: 295 },
          { id: 'r5', num: '5', role: 'Punta Der', x: 580, y: 295 }
        ];
      }
      return [
        { id: 'r1', num: '1', role: 'Arq', x: 500, y: 78 },
        { id: 'r2', num: '2', role: '1er Palo', x: 615, y: 145 },
        { id: 'r3', num: '3', role: 'Zona', x: 495, y: 185 },
        { id: 'r4', num: '4', role: '2do Palo', x: 390, y: 165 },
        { id: 'r5', num: '5', role: 'Rebote', x: 555, y: 270 }
      ];
    }
    if (isDef) {
      return [
        { id: 'r1', num: '1', role: 'Arq', x: 896, y: 310 },
        { id: 'r2', num: '2', role: 'Cierre', x: 715, y: 310 },
        { id: 'r3', num: '3', role: 'Ala Izq', x: 560, y: 175 },
        { id: 'r4', num: '4', role: 'Ala Der', x: 560, y: 445 },
        { id: 'r5', num: '5', role: 'Pívot', x: 405, y: 310 }
      ];
    }
    return [
      { id: 'r1', num: '1', role: 'Arq', x: 896, y: 310 },
      { id: 'r2', num: '2', role: 'Cierre', x: 735, y: 310 },
      { id: 'r3', num: '3', role: 'Ala', x: 605, y: 180 },
      { id: 'r4', num: '4', role: 'Ala', x: 605, y: 440 },
      { id: 'r5', num: '5', role: 'Punta', x: 465, y: 310 }
    ];
  }

  if (sportId === 'basketball') {
    if (mode === 'full') {
      return [
        { id: 'r1', num: '1', role: 'Def', x: 300, y: 310 },
        { id: 'r2', num: '2', role: 'Def', x: 410, y: 170 },
        { id: 'r3', num: '3', role: 'Def', x: 425, y: 450 },
        { id: 'r4', num: '4', role: 'Def', x: 560, y: 260 },
        { id: 'r5', num: '5', role: 'Def', x: 790, y: 310 }
      ];
    }
    if (isDef) {
      return [
        { id: 'r1', num: '1', role: 'Base', x: 500, y: 485 },
        { id: 'r2', num: '2', role: 'Ala', x: 245, y: 365 },
        { id: 'r3', num: '3', role: 'Ala', x: 755, y: 365 },
        { id: 'r4', num: '4', role: 'Poste', x: 360, y: 215 },
        { id: 'r5', num: '5', role: 'Poste', x: 640, y: 215 }
      ];
    }
    return [
      { id: 'r1', num: '1', role: 'Marca 1', x: 500, y: 415 },
      { id: 'r2', num: '2', role: 'Marca 2', x: 315, y: 325 },
      { id: 'r3', num: '3', role: 'Marca 3', x: 685, y: 325 },
      { id: 'r4', num: '4', role: 'Ayuda', x: 280, y: 185 },
      { id: 'r5', num: '5', role: 'Aro', x: 720, y: 185 }
    ];
  }

  if (sportId === 'volleyball') {
    if (mode === 'full') {
      return [
        { id: 'r4', num: 'Z4', role: 'Red', x: 610, y: 165 },
        { id: 'r3', num: 'Z3', role: 'Bloqueo', x: 610, y: 310 },
        { id: 'r2', num: 'Z2', role: 'Red', x: 610, y: 455 },
        { id: 'r5', num: 'Z5', role: 'Def', x: 795, y: 165 },
        { id: 'r6', num: 'Z6', role: 'Def', x: 795, y: 310 },
        { id: 'r1', num: 'Z1', role: 'Saque', x: 795, y: 455 }
      ];
    }
    return [
      { id: 'r1', num: 'B1', role: 'Bloqueo', x: 295, y: 62 },
      { id: 'r2', num: 'B2', role: 'Bloqueo', x: 500, y: 62 },
      { id: 'r3', num: 'B3', role: 'Bloqueo', x: 705, y: 62 }
    ];
  }

  if (sportId === 'hockey') {
    if (mode === 'half') {
      if (isDef && !isRivalHalfDef) {
        // Defending own D / goal: rival executes penalty corner without a rival GK in our goal
        return [
          { id: 'r2', num: '2', role: 'Servidora', x: 255, y: 78 },
          { id: 'r5', num: '5', role: 'Paradora 1', x: 470, y: 365 },
          { id: 'r9', num: '9', role: 'Arrastradora 1', x: 515, y: 365 },
          { id: 'r4', num: '4', role: 'Paradora 2', x: 645, y: 345 },
          { id: 'r10', num: '10', role: 'Opción 2', x: 685, y: 345 },
          { id: 'r7', num: '7', role: 'Desvío Izq', x: 355, y: 205 },
          { id: 'r11', num: '11', role: 'Rebote', x: 445, y: 180 },
          { id: 'r8', num: '8', role: 'Desvío Der', x: 615, y: 200 }
        ];
      }
      if (isDef && isRivalHalfDef) {
        // Rival builds out from their own goal/D under blue high press
        return [
          { id: 'r1', num: 'GK', role: 'Arquero', x: 500, y: 88 },
          { id: 'r2', num: '2', role: 'Def Izq', x: 275, y: 205 },
          { id: 'r4', num: '4', role: 'Central', x: 500, y: 185 },
          { id: 'r3', num: '3', role: 'Def Der', x: 725, y: 205 },
          { id: 'r6', num: '6', role: 'Volante 5', x: 500, y: 295 },
          { id: 'r8', num: '8', role: 'Vol Izq', x: 315, y: 365 },
          { id: 'r10', num: '10', role: 'Vol Der', x: 685, y: 365 }
        ];
      }
      return [
        { id: 'r1', num: 'GK', role: 'GK', x: 500, y: 92 },
        { id: 'r2', num: '1', role: 'Salidor 1', x: 465, y: 108 },
        { id: 'r3', num: '2', role: 'Salidor 2', x: 535, y: 108 },
        { id: 'r4', num: '3', role: 'Poste', x: 410, y: 108 },
        { id: 'r5', num: '4', role: 'Poste', x: 590, y: 108 }
      ];
    }
    return [
      { id: 'r1', num: '1', role: 'GK', x: 908, y: 310 },
      { id: 'r2', num: '2', role: 'Def', x: 765, y: 145 },
      { id: 'r4', num: '4', role: 'Def', x: 780, y: 310 },
      { id: 'r3', num: '3', role: 'Def', x: 765, y: 475 },
      { id: 'r6', num: '6', role: 'Medio', x: 615, y: 230 },
      { id: 'r8', num: '8', role: 'Medio', x: 615, y: 390 },
      { id: 'r9', num: '9', role: 'Del', x: 455, y: 310 }
    ];
  }

  if (sportId === 'handball') {
    if (mode === 'full') {
      return [
        { id: 'r1', num: '1', role: 'Arq', x: 900, y: 310 },
        { id: 'r2', num: '2', role: 'Def', x: 745, y: 155 },
        { id: 'r3', num: '3', role: 'Def', x: 725, y: 255 },
        { id: 'r4', num: '4', role: 'Def', x: 725, y: 365 },
        { id: 'r5', num: '5', role: 'Def', x: 745, y: 465 }
      ];
    }
    if (isDef) {
      return [
        { id: 'r1', num: 'EI', role: 'Rival', x: 175, y: 155 },
        { id: 'r2', num: 'LI', role: 'Rival', x: 295, y: 425 },
        { id: 'r3', num: 'CE', role: 'Rival', x: 500, y: 465 },
        { id: 'r4', num: 'LD', role: 'Rival', x: 705, y: 425 },
        { id: 'r5', num: 'ED', role: 'Rival', x: 825, y: 155 },
        { id: 'r6', num: 'PI', role: 'Pivote', x: 500, y: 270 }
      ];
    }
    return [
      { id: 'r1', num: '1', role: 'Arq', x: 500, y: 74 },
      { id: 'r2', num: '2', role: 'Ext', x: 265, y: 145 },
      { id: 'r3', num: '3', role: 'Lat', x: 355, y: 225 },
      { id: 'r4', num: '4', role: 'Cent', x: 455, y: 255 },
      { id: 'r5', num: '5', role: 'Cent', x: 545, y: 255 },
      { id: 'r6', num: '6', role: 'Lat', x: 645, y: 225 },
      { id: 'r7', num: '7', role: 'Ext', x: 735, y: 145 }
    ];
  }

  return [];
}

function setPos(arr, id, x, y) {
  const item = arr.find((p) => p.id === id);
  if (item) {
    item.x = x;
    item.y = y;
  }
}

export function buildSportStarterPlays(sportId) {
  if (sportId === 'football') {
    const f1s1 = buildSportBlueFormation('football', 'full', 'attack', 'f11_433');
    const f1s2 = JSON.parse(JSON.stringify(f1s1));
    setPos(f1s2, '8', 530, 170);
    setPos(f1s2, '11', 735, 110);
    setPos(f1s2, '3', 440, 105);
    const f1s3 = JSON.parse(JSON.stringify(f1s2));
    setPos(f1s3, '11', 820, 165);
    setPos(f1s3, '9', 810, 295);
    setPos(f1s3, '7', 790, 420);

    const f7s1 = buildSportBlueFormation('football', 'full', 'attack', 'f7_231');
    const f7s2 = JSON.parse(JSON.stringify(f7s1));
    setPos(f7s2, '6', 495, 295);
    setPos(f7s2, '7', 610, 130);
    setPos(f7s2, '9', 725, 340);
    const f7s3 = JSON.parse(JSON.stringify(f7s2));
    setPos(f7s3, '7', 765, 180);
    setPos(f7s3, '11', 750, 430);

    const c1s1 = buildSportBlueFormation('football', 'half', 'attack', 'f_corner');
    const c1s2 = JSON.parse(JSON.stringify(c1s1));
    setPos(c1s2, '4', 455, 125);
    setPos(c1s2, '9', 515, 118);
    setPos(c1s2, '10', 715, 125);

    return [
      {
        id: 'starter_fb_433_' + makeUid().slice(0, 6),
        sport: 'football',
        formationId: 'f11_433',
        mode: 'full',
        phase: 'attack',
        name: 'F11 · Salida 4-3-3 y ruptura por banda',
        notes: 'Atraer por dentro con #5 y #8 para liberar banda izquierda al #11 y llegada de #9 al área.',
        lineCount: 11,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('football', 'full', 'attack', 'f11_433'),
        steps: [
          {
            id: makeUid(),
            text: 'Inicio: posesión de #5 ante presión media rival',
            bluePlayers: f1s1,
            redPlayers: buildSportRedFormation('football', 'full', 'attack', 'f11_433'),
            ball: { mode: 'player', playerId: '5', x: 405, y: 310 }
          },
          {
            id: makeUid(),
            text: 'Descarga rápida al interior #8 y desmarque de #11 en banda',
            bluePlayers: f1s2,
            redPlayers: buildSportRedFormation('football', 'full', 'attack', 'f11_433'),
            ball: { mode: 'player', playerId: '8', x: 530, y: 170 }
          },
          {
            id: makeUid(),
            text: 'Pase al espacio para #11 y centro al área para #9 y #7',
            bluePlayers: f1s3,
            redPlayers: buildSportRedFormation('football', 'full', 'attack', 'f11_433'),
            ball: { mode: 'player', playerId: '11', x: 820, y: 165 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_fb_f7_' + makeUid().slice(0, 6),
        sport: 'football',
        formationId: 'f7_231',
        mode: 'full',
        phase: 'attack',
        name: 'F7 · Salida 2-3-1 y diagonal al espacio',
        notes: 'Central #6 fija por dentro y lanza en profundidad sobre #7 mientras #9 arrastra marca hacia el lado opuesto.',
        lineCount: 7,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('football', 'full', 'attack', 'f7_231'),
        steps: [
          {
            id: makeUid(),
            text: 'Inicio en 2-3-1 con posesión en el eje (#6)',
            bluePlayers: f7s1,
            redPlayers: buildSportRedFormation('football', 'full', 'attack', 'f7_231'),
            ball: { mode: 'player', playerId: '6', x: 445, y: 310 }
          },
          {
            id: makeUid(),
            text: 'Movimiento de #9 arrastrando marca y ruptura de #7',
            bluePlayers: f7s2,
            redPlayers: buildSportRedFormation('football', 'full', 'attack', 'f7_231'),
            ball: { mode: 'player', playerId: '6', x: 495, y: 295 }
          },
          {
            id: makeUid(),
            text: 'Definición o pase atrás a la llegada de #11',
            bluePlayers: f7s3,
            redPlayers: buildSportRedFormation('football', 'full', 'attack', 'f7_231'),
            ball: { mode: 'player', playerId: '7', x: 765, y: 180 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_fb_corner_' + makeUid().slice(0, 6),
        sport: 'football',
        formationId: 'f_corner',
        mode: 'half',
        phase: 'attack',
        name: 'BP · Córner al 1er palo y peinada',
        notes: '#4 ataca primer palo para peinar al corazón del área donde llega #9 libre.',
        lineCount: 11,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('football', 'half', 'attack', 'f_corner'),
        steps: [
          {
            id: makeUid(),
            text: 'Posición inicial de córner con #7 perfilado',
            bluePlayers: c1s1,
            redPlayers: buildSportRedFormation('football', 'half', 'attack', 'f_corner'),
            ball: { mode: 'player', playerId: '7', x: 890, y: 66 }
          },
          {
            id: makeUid(),
            text: 'Envío tenso al primer palo (#4) y ataque de #9 al segundo',
            bluePlayers: c1s2,
            redPlayers: buildSportRedFormation('football', 'half', 'attack', 'f_corner'),
            ball: { mode: 'player', playerId: '9', x: 515, y: 118 }
          }
        ],
        updatedAt: new Date().toISOString()
      }
    ];
  }

  if (sportId === 'futsal') {
    const fs1s1 = buildSportBlueFormation('futsal', 'full', 'attack', 'fs_31');
    const fs1s2 = JSON.parse(JSON.stringify(fs1s1));
    setPos(fs1s2, '4', 355, 195);
    setPos(fs1s2, '7', 540, 118);
    setPos(fs1s2, '10', 710, 210);
    const fs1s3 = JSON.parse(JSON.stringify(fs1s2));
    setPos(fs1s3, '7', 665, 155);
    setPos(fs1s3, '8', 685, 425);
    setPos(fs1s3, '10', 765, 290);

    const fs2s1 = buildSportBlueFormation('futsal', 'half', 'attack', 'fs_fly5');
    const fs2s2 = JSON.parse(JSON.stringify(fs2s1));
    setPos(fs2s2, '5', 435, 395);
    setPos(fs2s2, '7', 215, 255);
    setPos(fs2s2, '4', 325, 130);
    const fs2s3 = JSON.parse(JSON.stringify(fs2s2));
    setPos(fs2s3, '8', 755, 240);
    setPos(fs2s3, '10', 610, 145);

    return [
      {
        id: 'starter_fs_31_' + makeUid().slice(0, 6),
        sport: 'futsal',
        formationId: 'fs_31',
        mode: 'full',
        phase: 'attack',
        name: 'FS-01 · Salida 3-1 y paralela al Pívot',
        notes: 'Cierre (#4) juega con Ala (#7), pasa y corta por el eje mientras Pívot (#10) fija y descarga al 2do palo (#8).',
        lineCount: 5,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('futsal', 'full', 'attack', 'fs_31'),
        steps: [
          {
            id: makeUid(),
            text: 'Posesión de Cierre (#4) en sistema 3-1',
            bluePlayers: fs1s1,
            redPlayers: buildSportRedFormation('futsal', 'full', 'attack', 'fs_31'),
            ball: { mode: 'player', playerId: '4', x: 260, y: 310 }
          },
          {
            id: makeUid(),
            text: 'Pase a banda para #7 y paralela al Pívot (#10)',
            bluePlayers: fs1s2,
            redPlayers: buildSportRedFormation('futsal', 'full', 'attack', 'fs_31'),
            ball: { mode: 'player', playerId: '10', x: 710, y: 210 }
          },
          {
            id: makeUid(),
            text: 'Descarga de cara para #7 o cruce al 2do palo (#8)',
            bluePlayers: fs1s3,
            redPlayers: buildSportRedFormation('futsal', 'full', 'attack', 'fs_31'),
            ball: { mode: 'player', playerId: '8', x: 685, y: 425 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_fs_5v4_' + makeUid().slice(0, 6),
        sport: 'futsal',
        formationId: 'fs_fly5',
        mode: 'half',
        phase: 'attack',
        name: 'FS-02 · Arquero-Jugador 5v4 al 2do palo',
        notes: 'Circulación rápida por fuera para atraer al rombo defensivo y filtrar pase al 2do palo (#10).',
        lineCount: 5,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('futsal', 'half', 'attack', 'fs_fly5'),
        steps: [
          {
            id: makeUid(),
            text: 'Armado 3-2 con Arquero-Jugador (AJ) en cabecera',
            bluePlayers: fs2s1,
            redPlayers: buildSportRedFormation('futsal', 'half', 'attack', 'fs_fly5'),
            ball: { mode: 'player', playerId: '5', x: 500, y: 455 }
          },
          {
            id: makeUid(),
            text: 'Finta por izquierda con #7 para cerrar la defensa',
            bluePlayers: fs2s2,
            redPlayers: buildSportRedFormation('futsal', 'half', 'attack', 'fs_fly5'),
            ball: { mode: 'player', playerId: '7', x: 215, y: 255 }
          },
          {
            id: makeUid(),
            text: 'Cambio de frente sobre #8 y pase al 2do palo (#10)',
            bluePlayers: fs2s3,
            redPlayers: buildSportRedFormation('futsal', 'half', 'attack', 'fs_fly5'),
            ball: { mode: 'player', playerId: '10', x: 610, y: 145 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_fs_def_121_' + makeUid().slice(0, 6),
        sport: 'futsal',
        formationId: 'fs_121',
        mode: 'full',
        phase: 'defense',
        name: 'FS-D1 · Rombo 1-2-1 y presión en banda',
        notes: 'Pívot (#10) orienta la salida hacia una banda; alas cierran línea de pase interior y cierre cubre espalda.',
        lineCount: 5,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('futsal', 'full', 'defense', 'fs_121'),
        steps: [
          {
            id: makeUid(),
            text: 'Rombo plantado en mitad de cancha cerrando eje central',
            bluePlayers: buildSportBlueFormation('futsal', 'full', 'defense', 'fs_121'),
            redPlayers: buildSportRedFormation('futsal', 'full', 'defense', 'fs_121'),
            ball: { mode: 'free', playerId: null, x: 280, y: 310 }
          },
          {
            id: makeUid(),
            text: 'Salto a presión en banda lateral y cobertura del ala opuesto',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('futsal', 'full', 'defense', 'fs_121')));
              setPos(s, '10', 475, 195);
              setPos(s, '7', 375, 165);
              setPos(s, '8', 415, 315);
              return s;
            })(),
            redPlayers: buildSportRedFormation('futsal', 'full', 'defense', 'fs_121'),
            ball: { mode: 'free', playerId: null, x: 310, y: 135 }
          }
        ],
        updatedAt: new Date().toISOString()
      }
    ];
  }

  if (sportId === 'basketball') {
    const b1s1 = buildSportBlueFormation('basketball', 'half', 'attack', 'b_horns');
    const b1s2 = JSON.parse(JSON.stringify(b1s1));
    setPos(b1s2, '4', 455, 425);
    setPos(b1s2, '1', 340, 395);
    const b1s3 = JSON.parse(JSON.stringify(b1s2));
    setPos(b1s3, '4', 475, 225);
    setPos(b1s3, '1', 365, 295);
    setPos(b1s3, '2', 145, 165);

    const b2s1 = buildSportBlueFormation('basketball', 'half', 'defense', 'b_23zone');
    const b2s2 = JSON.parse(JSON.stringify(b2s1));
    setPos(b2s2, '1', 330, 325);
    setPos(b2s2, '2', 515, 315);
    setPos(b2s2, '3', 255, 190);
    setPos(b2s2, '5', 450, 170);

    return [
      {
        id: 'starter_bk_horns_' + makeUid().slice(0, 6),
        sport: 'basketball',
        formationId: 'b_horns',
        mode: 'half',
        phase: 'attack',
        name: 'Horns · Pick & Roll lateral y esquina',
        notes: '#4 sube a bloquear en cabecera. Si ayudan desde esquina izquierda, descarga rápida a #2.',
        lineCount: 5,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('basketball', 'half', 'attack'),
        steps: [
          {
            id: makeUid(),
            text: 'Formación Horns: internos en los codos (#4 y #5)',
            bluePlayers: b1s1,
            redPlayers: buildSportRedFormation('basketball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '1', x: 500, y: 475 }
          },
          {
            id: makeUid(),
            text: '#4 coloca cortina directa y #1 rompe hacia el ala izquierda',
            bluePlayers: b1s2,
            redPlayers: buildSportRedFormation('basketball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '1', x: 340, y: 395 }
          },
          {
            id: makeUid(),
            text: 'Roll profundo de #4 al aro con opción de triple para #2',
            bluePlayers: b1s3,
            redPlayers: buildSportRedFormation('basketball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '4', x: 475, y: 225 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_bk_zone_' + makeUid().slice(0, 6),
        sport: 'basketball',
        formationId: 'b_23zone',
        mode: 'half',
        phase: 'defense',
        name: 'Zona 2-3 · Ajuste al lado fuerte',
        notes: 'Ante pelota en ala izquierda, #1 presiona pelota, #3 sale al perímetro y #5 cierra pintura.',
        lineCount: 5,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('basketball', 'half', 'defense'),
        steps: [
          {
            id: makeUid(),
            text: 'Zona 2-3 inicial equilibrada en pintura',
            bluePlayers: b2s1,
            redPlayers: buildSportRedFormation('basketball', 'half', 'defense'),
            ball: { mode: 'free', playerId: null, x: 500, y: 485 }
          },
          {
            id: makeUid(),
            text: 'Desplazamiento al ala fuerte protegiendo línea de pase interior',
            bluePlayers: b2s2,
            redPlayers: buildSportRedFormation('basketball', 'half', 'defense'),
            ball: { mode: 'free', playerId: null, x: 245, y: 365 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_bk_5out_' + makeUid().slice(0, 6),
        sport: 'basketball',
        formationId: 'b_5out',
        mode: 'half',
        phase: 'attack',
        name: '5-Out · Pase y corte al aro',
        notes: 'Espaciado abierto con 5 jugadores en perímetro. Pase al ala y corte rápido buscando ventaja interior o inversión.',
        lineCount: 5,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('basketball', 'half', 'attack'),
        steps: [
          {
            id: makeUid(),
            text: '5 abiertos alrededor del perímetro generando espacio en pintura',
            bluePlayers: buildSportBlueFormation('basketball', 'half', 'attack', 'b_5out'),
            redPlayers: buildSportRedFormation('basketball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '1', x: 500, y: 470 }
          },
          {
            id: makeUid(),
            text: '#1 pasa al ala (#2) y corta directo hacia el aro',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('basketball', 'half', 'attack', 'b_5out')));
              setPos(s, '1', 465, 195);
              return s;
            })(),
            redPlayers: buildSportRedFormation('basketball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '2', x: 235, y: 350 }
          },
          {
            id: makeUid(),
            text: 'Inversión rápida al lado opuesto para tiro abierto de #3',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('basketball', 'half', 'attack', 'b_5out')));
              setPos(s, '1', 165, 175);
              setPos(s, '3', 775, 345);
              return s;
            })(),
            redPlayers: buildSportRedFormation('basketball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '3', x: 775, y: 345 }
          }
        ],
        updatedAt: new Date().toISOString()
      }
    ];
  }

  if (sportId === 'volleyball') {
    const v1s1 = buildSportBlueFormation('volleyball', 'half', 'attack', 'v_receive_w');
    const v1s2 = JSON.parse(JSON.stringify(v1s1));
    setPos(v1s2, '3', 485, 115);
    setPos(v1s2, '4', 240, 225);
    setPos(v1s2, '5', 745, 215);
    const v1s3 = JSON.parse(JSON.stringify(v1s2));
    setPos(v1s3, '4', 265, 108);

    return [
      {
        id: 'starter_vb_k1_' + makeUid().slice(0, 6),
        sport: 'volleyball',
        formationId: 'v_receive_w',
        mode: 'half',
        phase: 'attack',
        name: 'K1 · Recepción W y ataque por punta (Z4)',
        notes: 'Recepción hacia zona 2-3 para armado rápido. Central fija primer tiempo y Punta ataca Z4.',
        lineCount: 6,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('volleyball', 'half', 'attack'),
        steps: [
          {
            id: makeUid(),
            text: 'Recepción en W con Líbero y puntas cubriendo fondo',
            bluePlayers: v1s1,
            redPlayers: buildSportRedFormation('volleyball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '6', x: 500, y: 435 }
          },
          {
            id: makeUid(),
            text: 'Pase positivo al Armador (A) y carrera simultánea de atacantes',
            bluePlayers: v1s2,
            redPlayers: buildSportRedFormation('volleyball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '2', x: 645, y: 135 }
          },
          {
            id: makeUid(),
            text: 'Pelota alta a Punta (P1) atacando diagonal sobre bloqueo simple',
            bluePlayers: v1s3,
            redPlayers: buildSportRedFormation('volleyball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '4', x: 265, y: 108 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_vb_3pass_' + makeUid().slice(0, 6),
        sport: 'volleyball',
        formationId: 'v_3pass',
        mode: 'half',
        phase: 'attack',
        name: 'K1 · Recepción de 3 pasadores y pipe',
        notes: 'Línea de 3 receptores libera al central y habilita pipe rápido por zona 6 tras fijar el bloqueo rival.',
        lineCount: 6,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('volleyball', 'half', 'attack'),
        steps: [
          {
            id: makeUid(),
            text: 'Línea de 3 pasadores cubriendo el saque flotante rival',
            bluePlayers: buildSportBlueFormation('volleyball', 'half', 'attack', 'v_3pass'),
            redPlayers: buildSportRedFormation('volleyball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '5', x: 500, y: 425 }
          },
          {
            id: makeUid(),
            text: 'Central entra en primer tiempo fijando al bloqueador rival',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('volleyball', 'half', 'attack', 'v_3pass')));
              setPos(s, '3', 495, 118);
              setPos(s, '6', 500, 295);
              return s;
            })(),
            redPlayers: buildSportRedFormation('volleyball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '2', x: 645, y: 135 }
          },
          {
            id: makeUid(),
            text: 'Ataque de pipe por zaguero Z6 entrando detrás de la línea de 3m',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('volleyball', 'half', 'attack', 'v_3pass')));
              setPos(s, '3', 495, 118);
              setPos(s, '6', 515, 225);
              return s;
            })(),
            redPlayers: buildSportRedFormation('volleyball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '6', x: 515, y: 225 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_vb_block_' + makeUid().slice(0, 6),
        sport: 'volleyball',
        formationId: 'v_full_block',
        mode: 'full',
        phase: 'defense',
        name: 'K2 · Doble bloqueo en punta y cobertura',
        notes: 'Central cierra junto a punta para bloquear diagonal; zaguero defiende la línea y líbero cubre el toque corto.',
        lineCount: 6,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('volleyball', 'full', 'defense'),
        steps: [
          {
            id: makeUid(),
            text: 'Lectura de armado rival y ajuste de defensa en perímetro',
            bluePlayers: buildSportBlueFormation('volleyball', 'full', 'defense', 'v_full_block'),
            redPlayers: buildSportRedFormation('volleyball', 'full', 'defense'),
            ball: { mode: 'free', playerId: null, x: 500, y: 195 }
          },
          {
            id: makeUid(),
            text: 'Cierre de doble bloqueo sobre punta con líbero cubriendo diagonal',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('volleyball', 'full', 'defense', 'v_full_block')));
              setPos(s, '3', 315, 330);
              setPos(s, '4', 255, 330);
              return s;
            })(),
            redPlayers: buildSportRedFormation('volleyball', 'full', 'defense'),
            ball: { mode: 'free', playerId: null, x: 285, y: 280 }
          }
        ],
        updatedAt: new Date().toISOString()
      }
    ];
  }

  if (sportId === 'hockey') {
    const h1s1 = buildSportBlueFormation('hockey', 'half', 'attack', 'h_pc_attack');
    const h1s2 = JSON.parse(JSON.stringify(h1s1));
    setPos(h1s2, '9', 500, 295);
    setPos(h1s2, '7', 385, 155);
    setPos(h1s2, '8', 595, 155);
    const h1s3 = JSON.parse(JSON.stringify(h1s2));
    setPos(h1s3, '7', 425, 118);

    return [
      {
        id: 'starter_hk_pc_' + makeUid().slice(0, 6),
        sport: 'hockey',
        formationId: 'h_pc_attack',
        mode: 'half',
        phase: 'attack',
        name: 'CC-01 · Córner Corto con desvío al palo',
        notes: 'Servidora #2 juega a base #5. Arrastradora #9 amaga flick y busca desvío de #7 en primer palo.',
        lineCount: 8,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('hockey', 'half', 'attack'),
        steps: [
          {
            id: makeUid(),
            text: 'Servidora #2 en marca de fondo; doble batería en borde de D',
            bluePlayers: h1s1,
            redPlayers: buildSportRedFormation('hockey', 'half', 'attack'),
            ball: { mode: 'player', playerId: '2', x: 255, y: 78 }
          },
          {
            id: makeUid(),
            text: 'Parada limpia de #5 y amague de flick de #9',
            bluePlayers: h1s2,
            redPlayers: buildSportRedFormation('hockey', 'half', 'attack'),
            ball: { mode: 'player', playerId: '9', x: 500, y: 295 }
          },
          {
            id: makeUid(),
            text: 'Pase tenso cruzado para desvío de #7 dentro del área',
            bluePlayers: h1s3,
            redPlayers: buildSportRedFormation('hockey', 'half', 'attack'),
            ball: { mode: 'player', playerId: '7', x: 425, y: 118 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_hk_343_' + makeUid().slice(0, 6),
        sport: 'hockey',
        formationId: 'h_343',
        mode: 'full',
        phase: 'attack',
        name: 'SAL-01 · Salida 3-4-3 por banda derecha',
        notes: 'Circulación rápida desde los centrales para liberar al volante externo y atacar la espalda de la presión.',
        lineCount: 11,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('hockey', 'full', 'attack'),
        steps: [
          {
            id: makeUid(),
            text: 'Línea de 3 defensores abierta con volante central ofreciendo apoyo',
            bluePlayers: buildSportBlueFormation('hockey', 'full', 'attack', 'h_343'),
            redPlayers: buildSportRedFormation('hockey', 'full', 'attack'),
            ball: { mode: 'player', playerId: '4', x: 215, y: 310 }
          },
          {
            id: makeUid(),
            text: 'Pase progresivo hacia la banda derecha superando primera línea',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('hockey', 'full', 'attack', 'h_343')));
              setPos(s, '3', 310, 465);
              setPos(s, '10', 515, 480);
              setPos(s, '7', 715, 445);
              return s;
            })(),
            redPlayers: buildSportRedFormation('hockey', 'full', 'attack'),
            ball: { mode: 'player', playerId: '10', x: 515, y: 480 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_hk_pc_def_' + makeUid().slice(0, 6),
        sport: 'hockey',
        formationId: 'h_pc_defense',
        mode: 'half',
        phase: 'defense',
        name: 'CC-D1 · Defensa de Córner Corto 1-3',
        notes: 'Primera salidora cierra la arrastradora rival; postera y arquera protegen palos y segundos postes.',
        lineCount: 5,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('hockey', 'half', 'defense'),
        steps: [
          {
            id: makeUid(),
            text: 'Línea defensiva preparada sobre línea de fondo antes del servicio',
            bluePlayers: buildSportBlueFormation('hockey', 'half', 'defense', 'h_pc_defense'),
            redPlayers: buildSportRedFormation('hockey', 'half', 'defense'),
            ball: { mode: 'free', playerId: null, x: 255, y: 78 }
          },
          {
            id: makeUid(),
            text: 'Salida explosiva de punta de lanza bloqueando línea de tiro al centro',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('hockey', 'half', 'defense', 'h_pc_defense')));
              setPos(s, '9', 500, 225);
              return s;
            })(),
            redPlayers: buildSportRedFormation('hockey', 'half', 'defense'),
            ball: { mode: 'free', playerId: null, x: 500, y: 295 }
          }
        ],
        updatedAt: new Date().toISOString()
      }
    ];
  }

  if (sportId === 'handball') {
    const hb1s1 = buildSportBlueFormation('handball', 'half', 'attack', 'hb_33');
    const hb1s2 = JSON.parse(JSON.stringify(hb1s1));
    setPos(hb1s2, '4', 360, 385);
    setPos(hb1s2, '3', 485, 365);
    setPos(hb1s2, '7', 435, 255);
    const hb1s3 = JSON.parse(JSON.stringify(hb1s2));
    setPos(hb1s3, '3', 475, 295);
    setPos(hb1s3, '5', 655, 325);

    return [
      {
        id: 'starter_hb_cruce_' + makeUid().slice(0, 6),
        sport: 'handball',
        formationId: 'hb_33',
        mode: 'half',
        phase: 'attack',
        name: 'HB-01 · Cruce Central-Lateral y bloqueo de pivote',
        notes: 'Central cruza por delante de Lateral Izquierdo mientras Pivote bloquea al defensor 3 para tiro en 9m.',
        lineCount: 6,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('handball', 'half', 'attack'),
        steps: [
          {
            id: makeUid(),
            text: 'Ataque 3-3 abierto con pelota en el Central (CE)',
            bluePlayers: hb1s1,
            redPlayers: buildSportRedFormation('handball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '4', x: 500, y: 455 }
          },
          {
            id: makeUid(),
            text: 'Cruce CE–LI en 9m mientras Pivote (PI) fija bloque',
            bluePlayers: hb1s2,
            redPlayers: buildSportRedFormation('handball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '3', x: 485, y: 365 }
          },
          {
            id: makeUid(),
            text: 'Penetración al intervalo o descarga sobre LD entrando en carrera',
            bluePlayers: hb1s3,
            redPlayers: buildSportRedFormation('handball', 'half', 'attack'),
            ball: { mode: 'player', playerId: '5', x: 655, y: 325 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_hb_def60_' + makeUid().slice(0, 6),
        sport: 'handball',
        formationId: 'hb_def60',
        mode: 'half',
        phase: 'defense',
        name: 'HB-D1 · Defensa 6:0 compacta y ayudas',
        notes: 'Basculación en bloque sobre la línea de 6m; los centrales salen a disuadir el tiro de 9m sin perder al pivote.',
        lineCount: 6,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('handball', 'half', 'defense'),
        steps: [
          {
            id: makeUid(),
            text: 'Línea 6:0 cerrada protegiendo zona central',
            bluePlayers: buildSportBlueFormation('handball', 'half', 'defense', 'hb_def60'),
            redPlayers: buildSportRedFormation('handball', 'half', 'defense'),
            ball: { mode: 'free', playerId: null, x: 500, y: 445 }
          },
          {
            id: makeUid(),
            text: 'Desplazamiento en bloque hacia lado fuerte y cierre sobre el pivote',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('handball', 'half', 'defense', 'hb_def60')));
              setPos(s, '3', 385, 295);
              setPos(s, '4', 475, 265);
              return s;
            })(),
            redPlayers: buildSportRedFormation('handball', 'half', 'defense'),
            ball: { mode: 'free', playerId: null, x: 355, y: 385 }
          }
        ],
        updatedAt: new Date().toISOString()
      },
      {
        id: 'starter_hb_fast_' + makeUid().slice(0, 6),
        sport: 'handball',
        formationId: 'hb_full_fast',
        mode: 'full',
        phase: 'attack',
        name: 'HB-02 · Contraataque rápido por bandas',
        notes: 'Recuperación y salida directa con extremos abiertos en primera oleada y central conduciendo el carril medio.',
        lineCount: 7,
        showRival: true,
        onlyCelulas: false,
        celulas: [],
        redPlayers: buildSportRedFormation('handball', 'full', 'attack'),
        steps: [
          {
            id: makeUid(),
            text: 'Arquero inicia transición rápida tras recuperación en 6m',
            bluePlayers: buildSportBlueFormation('handball', 'full', 'attack', 'hb_full_fast'),
            redPlayers: buildSportRedFormation('handball', 'full', 'attack'),
            ball: { mode: 'player', playerId: '1', x: 95, y: 310 }
          },
          {
            id: makeUid(),
            text: 'Pase largo al extremo o apertura en velocidad por el eje',
            bluePlayers: (function () {
              const s = JSON.parse(JSON.stringify(buildSportBlueFormation('handball', 'full', 'attack', 'hb_full_fast')));
              setPos(s, '2', 685, 115);
              setPos(s, '4', 565, 310);
              setPos(s, '6', 695, 505);
              return s;
            })(),
            redPlayers: buildSportRedFormation('handball', 'full', 'attack'),
            ball: { mode: 'player', playerId: '4', x: 565, y: 310 }
          }
        ],
        updatedAt: new Date().toISOString()
      }
    ];
  }

  return [];
}

// ---------- COURT & PITCH BACKGROUND RENDERERS ----------

function drawPhaseArrow(c, ax, bottomY, phase, darkText, subLabel) {
  const isDef = phase === 'defense';
  const tint = isDef
    ? darkText ? 'rgba(225, 29, 72, 0.78)' : 'rgba(253, 164, 175, 0.8)'
    : darkText ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.65)';
  c.save();
  c.fillStyle = tint;
  c.strokeStyle = tint;
  c.lineWidth = 2;
  c.beginPath();
  if (isDef) {
    c.moveTo(ax, bottomY - 58);
    c.lineTo(ax, bottomY - 6);
    c.stroke();
    c.beginPath();
    c.moveTo(ax, bottomY);
    c.lineTo(ax - 6, bottomY - 12);
    c.lineTo(ax + 6, bottomY - 12);
  } else {
    c.moveTo(ax, bottomY);
    c.lineTo(ax, bottomY - 54);
    c.stroke();
    c.beginPath();
    c.moveTo(ax, bottomY - 60);
    c.lineTo(ax - 6, bottomY - 48);
    c.lineTo(ax + 6, bottomY - 48);
  }
  c.closePath();
  c.fill();
  c.font = '700 11px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  c.fillText(isDef ? 'DEFENSA' : 'ATAQUE', ax, bottomY + 14);
  if (subLabel) {
    c.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
    c.fillText(subLabel, ax, bottomY + 27);
  }
  c.restore();
}

export function drawNonRugbyPitchBackground(c, sportId, mode, phase, options) {
  const W = BOARD_W;
  const H = BOARD_H;
  const isRivalHalfDef = phase === 'defense' && options && options.defenseZone === 'rival';

  if (sportId === 'football') {
    c.fillStyle = '#1E6B3A';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) {
      if (i % 2 === 1) {
        c.fillStyle = 'rgba(255, 255, 255, 0.035)';
        c.fillRect(60 + i * 73.3, 36, 73.3, H - 72);
      }
    }
    c.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    c.lineWidth = 2.6;

    if (mode === 'half') {
      const left = 110;
      const right = W - 110;
      const top = 66;
      const bot = H - 30;
      c.strokeRect(left, top, right - left, bot - top);
      // Penalty box
      c.strokeRect(W / 2 - 220, top, 440, 185);
      // 6-yard box
      c.strokeRect(W / 2 - 105, top, 210, 68);
      // Goal
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.fillRect(W / 2 - 58, top - 16, 116, 16);
      c.strokeRect(W / 2 - 58, top - 16, 116, 16);
      // Penalty spot & arc
      c.beginPath();
      c.arc(W / 2, top + 128, 4, 0, Math.PI * 2);
      c.fillStyle = '#FFFFFF';
      c.fill();
      c.beginPath();
      c.arc(W / 2, top + 128, 86, 0.72, Math.PI - 0.72);
      c.stroke();
      // Halfway bottom arc
      c.beginPath();
      c.arc(W / 2, bot, 92, Math.PI, Math.PI * 2);
      c.stroke();
      // Corner arcs
      c.beginPath();
      c.arc(left, top, 20, 0, Math.PI / 2);
      c.stroke();
      c.beginPath();
      c.arc(right, top, 20, Math.PI / 2, Math.PI);
      c.stroke();
      drawPhaseArrow(
        c,
        right - 34,
        165,
        phase,
        false,
        phase === 'defense' ? (isRivalHalfDef ? 'CAMPO RIVAL' : 'ARCO PROPIO') : ''
      );
    } else {
      const left = 60;
      const right = W - 60;
      const top = 36;
      const bot = H - 36;
      c.strokeRect(left, top, right - left, bot - top);
      // Midline & center circle
      c.beginPath();
      c.moveTo(W / 2, top);
      c.lineTo(W / 2, bot);
      c.stroke();
      c.beginPath();
      c.arc(W / 2, H / 2, 74, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(W / 2, H / 2, 4, 0, Math.PI * 2);
      c.fillStyle = '#FFFFFF';
      c.fill();
      // Left & Right penalty boxes
      c.strokeRect(left, H / 2 - 155, 138, 310);
      c.strokeRect(left, H / 2 - 70, 52, 140);
      c.strokeRect(right - 138, H / 2 - 155, 138, 310);
      c.strokeRect(right - 52, H / 2 - 70, 52, 140);
      // Goals
      c.fillStyle = 'rgba(255,255,255,0.16)';
      c.fillRect(left - 14, H / 2 - 42, 14, 84);
      c.strokeRect(left - 14, H / 2 - 42, 14, 84);
      c.fillRect(right, H / 2 - 42, 14, 84);
      c.strokeRect(right, H / 2 - 42, 14, 84);
      // Penalty arcs
      c.beginPath();
      c.arc(left + 96, H / 2, 68, -0.92, 0.92);
      c.stroke();
      c.beginPath();
      c.arc(right - 96, H / 2, 68, Math.PI - 0.92, Math.PI + 0.92);
      c.stroke();
    }
    return;
  }

  if (sportId === 'futsal') {
    // 40m x 20m indoor futsal court (teal-blue hardwood/acrylic court inside slate perimeter)
    c.fillStyle = '#0F172A';
    c.fillRect(0, 0, W, H);
    const left = mode === 'half' ? 105 : 64;
    const right = W - left;
    const top = mode === 'half' ? 66 : 52;
    const bot = H - (mode === 'half' ? 32 : 52);
    const cw = right - left;
    const ch = bot - top;

    c.fillStyle = '#0E7490';
    c.fillRect(left, top, cw, ch);
    for (let s = 0; s < 10; s++) {
      if (s % 2 === 1) {
        c.fillStyle = 'rgba(255, 255, 255, 0.03)';
        c.fillRect(left + s * (cw / 10), top, cw / 10, ch);
      }
    }
    c.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    c.lineWidth = 2.6;
    c.strokeRect(left, top, cw, ch);

    if (mode === 'half') {
      // 6m D-shaped futsal penalty area at top goal
      const areaR = 165;
      const postHalf = 36;
      c.fillStyle = 'rgba(15, 23, 42, 0.24)';
      c.beginPath();
      c.arc(W / 2 - postHalf, top, areaR, Math.PI / 2, Math.PI, false);
      c.lineTo(W / 2 - postHalf, top);
      c.lineTo(W / 2 + postHalf, top);
      c.arc(W / 2 + postHalf, top, areaR, 0, Math.PI / 2, false);
      c.lineTo(W / 2 - postHalf, top + areaR);
      c.closePath();
      c.fill();

      c.beginPath();
      c.arc(W / 2 - postHalf, top, areaR, Math.PI / 2, Math.PI, false);
      c.stroke();
      c.beginPath();
      c.arc(W / 2 + postHalf, top, areaR, 0, Math.PI / 2, false);
      c.stroke();
      c.beginPath();
      c.moveTo(W / 2 - postHalf, top + areaR);
      c.lineTo(W / 2 + postHalf, top + areaR);
      c.stroke();

      // Goal (3m)
      c.fillStyle = 'rgba(255, 255, 255, 0.18)';
      c.fillRect(W / 2 - 46, top - 16, 92, 16);
      c.strokeRect(W / 2 - 46, top - 16, 92, 16);

      // 6m penalty mark & 10m double-penalty mark
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(W / 2, top + 165, 4.2, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(W / 2, top + 285, 4.6, 0, Math.PI * 2);
      c.fill();

      c.font = '700 11px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.fillStyle = 'rgba(255, 255, 255, 0.72)';
      c.fillText('6m', W / 2, top + 152);
      c.fillText('10m', W / 2, top + 306);

      // Corner arcs & bottom center half-circle
      c.beginPath();
      c.arc(left, top, 18, 0, Math.PI / 2);
      c.stroke();
      c.beginPath();
      c.arc(right, top, 18, Math.PI / 2, Math.PI);
      c.stroke();
      c.beginPath();
      c.arc(W / 2, bot, 72, Math.PI, Math.PI * 2);
      c.stroke();

      drawPhaseArrow(
        c,
        right - 34,
        bot - 42,
        phase,
        false,
        phase === 'defense' ? (isRivalHalfDef ? 'CAMPO RIVAL' : 'ARCO PROPIO') : ''
      );
    } else {
      // Midline & 3m center circle
      c.beginPath();
      c.moveTo(W / 2, top);
      c.lineTo(W / 2, bot);
      c.stroke();
      c.beginPath();
      c.arc(W / 2, H / 2, 68, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(W / 2, H / 2, 4, 0, Math.PI * 2);
      c.fillStyle = '#FFFFFF';
      c.fill();

      // Left & Right 6m D-shaped futsal penalty areas
      const areaR = 122;
      const postHalf = 26;

      // Left area
      c.fillStyle = 'rgba(15, 23, 42, 0.22)';
      c.beginPath();
      c.moveTo(left, H / 2 - postHalf - areaR);
      c.arc(left, H / 2 - postHalf, areaR, -Math.PI / 2, 0, false);
      c.lineTo(left + areaR, H / 2 + postHalf);
      c.arc(left, H / 2 + postHalf, areaR, 0, Math.PI / 2, false);
      c.closePath();
      c.fill();
      c.beginPath();
      c.arc(left, H / 2 - postHalf, areaR, -Math.PI / 2, 0, false);
      c.lineTo(left + areaR, H / 2 + postHalf);
      c.arc(left, H / 2 + postHalf, areaR, 0, Math.PI / 2, false);
      c.stroke();

      // Right area
      c.beginPath();
      c.moveTo(right, H / 2 - postHalf - areaR);
      c.arc(right, H / 2 - postHalf, areaR, -Math.PI / 2, Math.PI, true);
      c.lineTo(right - areaR, H / 2 + postHalf);
      c.arc(right, H / 2 + postHalf, areaR, Math.PI, Math.PI / 2, true);
      c.closePath();
      c.fill();
      c.beginPath();
      c.arc(right, H / 2 - postHalf, areaR, -Math.PI / 2, Math.PI, true);
      c.lineTo(right - areaR, H / 2 + postHalf);
      c.arc(right, H / 2 + postHalf, areaR, Math.PI, Math.PI / 2, true);
      c.stroke();

      // 6m & 10m marks (both halves)
      c.fillStyle = '#FFFFFF';
      [left + 122, left + 205, right - 122, right - 205].forEach(function (mx) {
        c.beginPath();
        c.arc(mx, H / 2, 3.8, 0, Math.PI * 2);
        c.fill();
      });

      // Goals (left & right)
      c.fillStyle = 'rgba(255, 255, 255, 0.18)';
      c.fillRect(left - 14, H / 2 - 36, 14, 72);
      c.strokeRect(left - 14, H / 2 - 36, 14, 72);
      c.fillRect(right, H / 2 - 36, 14, 72);
      c.strokeRect(right, H / 2 - 36, 14, 72);

      // Substitution zone ticks along top touchline
      c.beginPath();
      [W / 2 - 90, W / 2 - 190, W / 2 + 90, W / 2 + 190].forEach(function (tx) {
        c.moveTo(tx, top - 8);
        c.lineTo(tx, top + 8);
      });
      c.stroke();
    }
    return;
  }

  if (sportId === 'basketball') {
    // Warm engineered hardwood court inside obsidian outer border
    c.fillStyle = '#1E293B';
    c.fillRect(0, 0, W, H);
    const left = mode === 'half' ? 86 : 56;
    const right = W - left;
    const top = 36;
    const bot = H - 36;
    const cw = right - left;
    const ch = bot - top;

    c.fillStyle = '#C98A4B';
    c.fillRect(left, top, cw, ch);
    for (let p = 0; p < 14; p++) {
      if (p % 2 === 0) {
        c.fillStyle = 'rgba(120, 53, 15, 0.06)';
        c.fillRect(left, top + p * (ch / 14), cw, ch / 14);
      }
    }

    c.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    c.lineWidth = 2.6;
    c.strokeRect(left, top, cw, ch);

    if (mode === 'half') {
      const hoopY = top + 58;
      // Key / Paint
      c.fillStyle = 'rgba(30, 58, 138, 0.34)';
      c.fillRect(W / 2 - 96, top, 192, 230);
      c.strokeRect(W / 2 - 96, top, 192, 230);
      // Free throw circle
      c.beginPath();
      c.arc(W / 2, top + 230, 72, 0, Math.PI);
      c.stroke();
      c.save();
      c.setLineDash([7, 7]);
      c.beginPath();
      c.arc(W / 2, top + 230, 72, Math.PI, Math.PI * 2);
      c.stroke();
      c.restore();
      // Backboard & rim
      c.strokeStyle = '#F8FAFC';
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(W / 2 - 36, top + 34);
      c.lineTo(W / 2 + 36, top + 34);
      c.stroke();
      c.strokeStyle = '#EA580C';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(W / 2, hoopY, 14, 0, Math.PI * 2);
      c.stroke();
      // 3-pt line
      c.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      c.lineWidth = 2.6;
      const cornerXLeft = left + 56;
      const cornerXRight = right - 56;
      c.beginPath();
      c.moveTo(cornerXLeft, top);
      c.lineTo(cornerXLeft, top + 160);
      c.moveTo(cornerXRight, top);
      c.lineTo(cornerXRight, top + 160);
      c.stroke();
      c.beginPath();
      c.arc(W / 2, hoopY, 345, 0.29, Math.PI - 0.29);
      c.stroke();
      // Half court arc bottom
      c.beginPath();
      c.arc(W / 2, bot, 72, Math.PI, Math.PI * 2);
      c.stroke();
      drawPhaseArrow(c, right - 34, bot - 40, phase, true);
    } else {
      // Full court horizontal
      c.beginPath();
      c.moveTo(W / 2, top);
      c.lineTo(W / 2, bot);
      c.stroke();
      c.beginPath();
      c.arc(W / 2, H / 2, 66, 0, Math.PI * 2);
      c.stroke();
      // Left & right keys
      c.fillStyle = 'rgba(30, 58, 138, 0.34)';
      c.fillRect(left, H / 2 - 74, 155, 148);
      c.strokeRect(left, H / 2 - 74, 155, 148);
      c.fillRect(right - 155, H / 2 - 74, 155, 148);
      c.strokeRect(right - 155, H / 2 - 74, 155, 148);
      c.beginPath();
      c.arc(left + 155, H / 2, 54, -Math.PI / 2, Math.PI / 2);
      c.stroke();
      c.beginPath();
      c.arc(right - 155, H / 2, 54, Math.PI / 2, (Math.PI * 3) / 2);
      c.stroke();
      // 3pt arcs
      c.beginPath();
      c.arc(left + 44, H / 2, 200, -1.2, 1.2);
      c.stroke();
      c.beginPath();
      c.arc(right - 44, H / 2, 200, Math.PI - 1.2, Math.PI + 1.2);
      c.stroke();
    }
    return;
  }

  if (sportId === 'volleyball') {
    c.fillStyle = '#0F4C5C';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    c.lineWidth = 2.8;

    if (mode === 'full') {
      const left = 110;
      const right = W - 110;
      const top = 66;
      const bot = H - 66;
      c.fillStyle = '#D97736';
      c.fillRect(left, top, right - left, bot - top);
      c.strokeRect(left, top, right - left, bot - top);
      // Net at center X
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(W / 2, top - 16);
      c.lineTo(W / 2, bot + 16);
      c.stroke();
      // 3m attack lines
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(W / 2 - 130, top);
      c.lineTo(W / 2 - 130, bot);
      c.moveTo(W / 2 + 130, top);
      c.lineTo(W / 2 + 130, bot);
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.font = '700 12px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.fillText('3m', W / 2 - 130, top - 16);
      c.fillText('3m', W / 2 + 130, top - 16);
      c.fillText('RED', W / 2, top - 24);
    } else {
      const left = 165;
      const right = W - 165;
      const top = 92;
      const bot = H - 44;
      c.fillStyle = '#D97736';
      c.fillRect(left, top, right - left, bot - top);
      c.strokeRect(left, top, right - left, bot - top);
      // Net at top
      c.strokeStyle = '#F8FAFC';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(left - 24, top);
      c.lineTo(right + 24, top);
      c.stroke();
      // 3m attack line
      const line3m = top + Math.round((bot - top) * 0.34);
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(left, line3m);
      c.lineTo(right, line3m);
      c.stroke();
      // Subtle Z1-Z6 zone grid
      c.save();
      c.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      c.setLineDash([6, 8]);
      c.lineWidth = 1.4;
      const thirdW = (right - left) / 3;
      c.beginPath();
      c.moveTo(left + thirdW, top);
      c.lineTo(left + thirdW, bot);
      c.moveTo(left + thirdW * 2, top);
      c.lineTo(left + thirdW * 2, bot);
      c.stroke();
      c.restore();

      c.fillStyle = 'rgba(255, 255, 255, 0.55)';
      c.font = '700 12px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.fillText('RED', W / 2, top - 16);
      c.fillText('Z4', left + thirdW * 0.5, top + 28);
      c.fillText('Z3', left + thirdW * 1.5, top + 28);
      c.fillText('Z2', left + thirdW * 2.5, top + 28);
      c.fillText('Z5', left + thirdW * 0.5, bot - 20);
      c.fillText('Z6', left + thirdW * 1.5, bot - 20);
      c.fillText('Z1', left + thirdW * 2.5, bot - 20);
      c.fillText('3m', left - 26, line3m + 4);
    }
    return;
  }

  if (sportId === 'hockey') {
    // Classic Olympic blue water-based turf with emerald surround
    c.fillStyle = '#0B5345';
    c.fillRect(0, 0, W, H);
    const left = mode === 'half' ? 92 : 58;
    const right = W - left;
    const top = mode === 'half' ? 78 : 42;
    const bot = H - (mode === 'half' ? 28 : 42);
    c.fillStyle = '#0369A1';
    c.fillRect(left, top, right - left, bot - top);
    c.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    c.lineWidth = 2.6;
    c.strokeRect(left, top, right - left, bot - top);

    if (mode === 'half') {
      // Shooting D (circle) at top
      c.beginPath();
      c.arc(W / 2, top, 215, 0, Math.PI);
      c.stroke();
      // Dashed 5m outside D
      c.save();
      c.setLineDash([8, 8]);
      c.beginPath();
      c.arc(W / 2, top, 285, 0, Math.PI);
      c.stroke();
      c.restore();
      // 23m line
      c.beginPath();
      c.moveTo(left, top + 345);
      c.lineTo(right, top + 345);
      c.stroke();
      // Penalty spot & goal
      c.beginPath();
      c.arc(W / 2, top + 92, 4, 0, Math.PI * 2);
      c.fillStyle = '#FFFFFF';
      c.fill();
      c.strokeRect(W / 2 - 42, top - 16, 84, 16);
      c.font = '700 12px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.fillText('23m', left + 30, top + 332);
      drawPhaseArrow(
        c,
        right - 34,
        180,
        phase,
        false,
        phase === 'defense' ? (isRivalHalfDef ? 'CAMPO RIVAL' : 'ARCO PROPIO') : ''
      );
    } else {
      // Midline & 23m lines
      const cw = right - left;
      c.beginPath();
      c.moveTo(W / 2, top);
      c.lineTo(W / 2, bot);
      c.moveTo(left + cw * 0.25, top);
      c.lineTo(left + cw * 0.25, bot);
      c.moveTo(right - cw * 0.25, top);
      c.lineTo(right - cw * 0.25, bot);
      c.stroke();
      // Left & right D
      c.beginPath();
      c.arc(left, H / 2, 138, -Math.PI / 2, Math.PI / 2);
      c.stroke();
      c.beginPath();
      c.arc(right, H / 2, 138, Math.PI / 2, (Math.PI * 3) / 2);
      c.stroke();
      c.save();
      c.setLineDash([7, 7]);
      c.beginPath();
      c.arc(left, H / 2, 182, -Math.PI / 2, Math.PI / 2);
      c.stroke();
      c.beginPath();
      c.arc(right, H / 2, 182, Math.PI / 2, (Math.PI * 3) / 2);
      c.stroke();
      c.restore();
    }
    return;
  }

  if (sportId === 'handball') {
    c.fillStyle = '#1E293B';
    c.fillRect(0, 0, W, H);
    const left = mode === 'half' ? 88 : 58;
    const right = W - left;
    const top = mode === 'half' ? 66 : 46;
    const bot = H - (mode === 'half' ? 30 : 46);

    c.fillStyle = '#1D4ED8';
    c.fillRect(left, top, right - left, bot - top);
    c.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    c.lineWidth = 2.6;
    c.strokeRect(left, top, right - left, bot - top);

    if (mode === 'half') {
      // 6m goal area
      c.beginPath();
      c.arc(W / 2, top, 215, 0, Math.PI);
      c.fillStyle = '#C2410C';
      c.fill();
      c.stroke();
      // Dashed 9m free-throw line
      c.save();
      c.setLineDash([10, 8]);
      c.beginPath();
      c.arc(W / 2, top, 325, 0.08, Math.PI - 0.08);
      c.stroke();
      c.restore();
      // 7m penalty mark + Goal
      c.beginPath();
      c.moveTo(W / 2 - 18, top + 250);
      c.lineTo(W / 2 + 18, top + 250);
      c.stroke();
      c.fillStyle = '#FFFFFF';
      c.fillRect(W / 2 - 48, top - 16, 96, 16);
      c.font = '700 12px "JetBrains Mono", monospace';
      c.textAlign = 'center';
      c.fillText('6m', W / 2, top + 196);
      c.fillText('9m', W / 2, top + 345);
      drawPhaseArrow(c, right - 34, bot - 40, phase, false);
    } else {
      c.beginPath();
      c.moveTo(W / 2, top);
      c.lineTo(W / 2, bot);
      c.stroke();
      // 6m arcs
      c.beginPath();
      c.arc(left, H / 2, 138, -Math.PI / 2, Math.PI / 2);
      c.fillStyle = '#C2410C';
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(right, H / 2, 138, Math.PI / 2, (Math.PI * 3) / 2);
      c.fill();
      c.stroke();
      // 9m dashed arcs
      c.save();
      c.setLineDash([8, 8]);
      c.beginPath();
      c.arc(left, H / 2, 206, -Math.PI / 2, Math.PI / 2);
      c.stroke();
      c.beginPath();
      c.arc(right, H / 2, 206, Math.PI / 2, (Math.PI * 3) / 2);
      c.stroke();
      c.restore();
    }
  }
}

export function drawSportBall(c, sportId, x, y, scaleFactor) {
  if (sportId === 'rugby') {
    c.save();
    c.translate(x, y);
    c.rotate(-0.48);
    c.scale(scaleFactor, scaleFactor);
    c.shadowColor = 'rgba(0, 0, 0, 0.42)';
    c.shadowBlur = 5;
    c.shadowOffsetY = 2;
    c.beginPath();
    c.ellipse(0, 0, 12.5, 7.6, 0, 0, Math.PI * 2);
    c.fillStyle = '#FEF3C7';
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.8;
    c.strokeStyle = '#92400E';
    c.stroke();
    c.beginPath();
    c.moveTo(-7.5, 0);
    c.lineTo(7.5, 0);
    for (let lx = -4; lx <= 4; lx += 2.6) {
      c.moveTo(lx, -2.2);
      c.lineTo(lx, 2.2);
    }
    c.strokeStyle = '#B45309';
    c.lineWidth = 1.2;
    c.stroke();
    c.restore();
    return;
  }

  c.save();
  c.translate(x, y);
  c.scale(scaleFactor, scaleFactor);
  c.shadowColor = 'rgba(0, 0, 0, 0.4)';
  c.shadowBlur = 4;
  c.shadowOffsetY = 2;

  if (sportId === 'basketball') {
    c.beginPath();
    c.arc(0, 0, 9.8, 0, Math.PI * 2);
    c.fillStyle = '#F97316';
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.6;
    c.strokeStyle = '#431407';
    c.stroke();
    c.beginPath();
    c.moveTo(-9.5, 0);
    c.lineTo(9.5, 0);
    c.moveTo(0, -9.5);
    c.lineTo(0, 9.5);
    c.stroke();
  } else if (sportId === 'volleyball') {
    c.beginPath();
    c.arc(0, 0, 9.5, 0, Math.PI * 2);
    c.fillStyle = '#FACC15';
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.6;
    c.strokeStyle = '#1E3A8A';
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 9.2, -0.4, 1.4);
    c.strokeStyle = '#1D4ED8';
    c.lineWidth = 2.6;
    c.stroke();
  } else if (sportId === 'hockey') {
    c.beginPath();
    c.arc(0, 0, 6.6, 0, Math.PI * 2);
    c.fillStyle = '#F8FAFC';
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.6;
    c.strokeStyle = '#0F172A';
    c.stroke();
  } else if (sportId === 'handball') {
    c.beginPath();
    c.arc(0, 0, 8.6, 0, Math.PI * 2);
    c.fillStyle = '#FBBF24';
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.6;
    c.strokeStyle = '#7C2D12';
    c.stroke();
  } else if (sportId === 'futsal') {
    // Low-bounce futsal ball (compact, white with teal/obsidian panel)
    c.beginPath();
    c.arc(0, 0, 8.2, 0, Math.PI * 2);
    c.fillStyle = '#F8FAFC';
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.6;
    c.strokeStyle = '#0F172A';
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 3.1, 0, Math.PI * 2);
    c.fillStyle = '#0D9488';
    c.fill();
  } else {
    // Football
    c.beginPath();
    c.arc(0, 0, 9.2, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.6;
    c.strokeStyle = '#0F172A';
    c.stroke();
    c.beginPath();
    c.arc(0, 0, 3.2, 0, Math.PI * 2);
    c.fillStyle = '#0F172A';
    c.fill();
  }
  c.restore();
}
