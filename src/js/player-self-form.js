// Standalone mobile-first player self-service intake view (?ficha=<token>)
// Allows players to upload their 4x4 photo, fill basic info, log gym PRs, and report injuries/discomforts without login.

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

const PHYSICAL_STATUS_OPTIONS = [
  { id: 'fit', label: 'Apto / Disponible' },
  { id: 'modified', label: 'Con molestia / Diferenciado' },
  { id: 'injured', label: 'Lesionado' },
  { id: 'unavailable', label: 'Baja temporal' }
];

const CORE_GYM_LIFTS = [
  { key: 'squat', label: 'Sentadilla' },
  { key: 'bench', label: 'Press Banca' },
  { key: 'deadlift', label: 'Peso Muerto' },
  { key: 'clean', label: 'Cargada / Power Clean' },
  { key: 'pullup', label: 'Dominadas (+lastre)' }
];

function todayIso() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function uid(prefix) {
  return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8) + '_' + Date.now().toString(36);
}

function compressPhoto4x4(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minSide) / 2);
        const sy = Math.max(0, (img.height - minSide) * 0.22);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        let url = c.toDataURL('image/jpeg', 0.78);
        if (url.length > 52000) url = c.toDataURL('image/jpeg', 0.58);
        if (url.length > 56000) url = c.toDataURL('image/jpeg', 0.42);
        resolve(url);
      };
      img.onerror = () => reject(new Error('No se pudo leer la imagen.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('No se pudo cargar la foto.'));
    reader.readAsDataURL(file);
  });
}

function getFichaTokenFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search || '');
    const t = String(params.get('ficha') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    return t.length >= 16 && t.length <= 64 ? t : '';
  } catch {
    return '';
  }
}

export function initPlayerSelfForm() {
  const token = getFichaTokenFromUrl();
  if (!token) return false;

  const landing = document.getElementById('landingView');
  const appShell = document.getElementById('appShell');
  const view = document.getElementById('playerSelfFormView');
  if (!view) return false;

  if (landing) landing.classList.add('is-hidden');
  if (appShell) appShell.classList.add('is-hidden');
  view.classList.remove('is-hidden');

  const statusEl = document.getElementById('selfFormStatus');
  const loadingEl = document.getElementById('selfFormLoading');
  const formEl = document.getElementById('selfFormBody');
  const doneEl = document.getElementById('selfFormDone');
  const clubBadgeEl = document.getElementById('selfFormClubBadge');
  const titleEl = document.getElementById('selfFormTitle');
  const subtitleEl = document.getElementById('selfFormSubtitle');

  const photoPreview = document.getElementById('selfPhotoPreview');
  const photoFallback = document.getElementById('selfPhotoFallback');
  const photoInput = document.getElementById('selfPhotoInput');
  const btnPickPhoto = document.getElementById('btnSelfPickPhoto');

  const inpName = document.getElementById('selfInpName');
  const inpNick = document.getElementById('selfInpNick');
  const inpBirth = document.getElementById('selfInpBirth');
  const inpPos = document.getElementById('selfInpPos');
  const inpDorsal = document.getElementById('selfInpDorsal');
  const inpHeight = document.getElementById('selfInpHeight');
  const inpWeight = document.getElementById('selfInpWeight');
  const inpSide = document.getElementById('selfInpSide');
  const inpPhone = document.getElementById('selfInpPhone');
  const inpEmail = document.getElementById('selfInpEmail');
  const inpEmerg = document.getElementById('selfInpEmerg');

  const selPhysStatus = document.getElementById('selfPhysStatus');
  const discZone = document.getElementById('selfDiscZone');
  const discKind = document.getElementById('selfDiscKind');
  const discPain = document.getElementById('selfDiscPain');
  const discDate = document.getElementById('selfDiscDate');
  const discDesc = document.getElementById('selfDiscDesc');
  const btnAddDisc = document.getElementById('btnSelfAddDisc');
  const discList = document.getElementById('selfDiscList');

  const gymGrid = document.getElementById('selfGymGrid');
  const btnSubmit = document.getElementById('btnSelfSubmit');
  const btnEditAgain = document.getElementById('btnSelfEditAgain');

  let photoData = '';
  let discomforts = [];
  let gymMap = {};

  function setStatus(msg, kind) {
    if (!statusEl) return;
    if (!msg) {
      statusEl.classList.add('is-hidden');
      statusEl.classList.remove('is-ok', 'is-warn', 'is-err');
      statusEl.textContent = '';
      return;
    }
    statusEl.classList.remove('is-hidden', 'is-ok', 'is-warn', 'is-err');
    if (kind) statusEl.classList.add('is-' + kind);
    statusEl.textContent = msg;
  }

  function renderPhoto() {
    if (!photoPreview || !photoFallback) return;
    if (photoData) {
      photoPreview.src = photoData;
      photoPreview.classList.remove('is-hidden');
      photoFallback.classList.add('is-hidden');
    } else {
      photoPreview.classList.add('is-hidden');
      photoFallback.classList.remove('is-hidden');
    }
  }

  function renderDiscomforts() {
    if (!discList) return;
    discList.innerHTML = '';
    const active = discomforts.filter((d) => !d.cleared);
    if (discomforts.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'roster-empty-state';
      empty.textContent = 'Sin molestias ni lesiones cargadas.';
      discList.appendChild(empty);
      return;
    }
    discomforts.forEach((d, idx) => {
      const row = document.createElement('div');
      row.className = 'profile-log-row';
      const txt = document.createElement('span');
      const kindLbl = d.kind === 'injury' ? 'Lesión' : 'Molestia';
      txt.textContent =
        [d.zone, kindLbl, d.pain ? 'Dolor ' + d.pain + '/10' : '', d.date].filter(Boolean).join(' · ') +
        (d.description ? ' — ' + d.description : '') +
        (d.cleared ? ' (Recuperada)' : '');
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'icon-btn';
      del.style.width = '26px';
      del.style.height = '26px';
      del.textContent = '×';
      del.addEventListener('click', () => {
        discomforts.splice(idx, 1);
        renderDiscomforts();
      });
      row.appendChild(txt);
      row.appendChild(del);
      discList.appendChild(row);
    });
    if (active.length > 0 && selPhysStatus && selPhysStatus.value === 'fit') {
      selPhysStatus.value = active.some((x) => x.kind === 'injury') ? 'injured' : 'modified';
    }
  }

  function renderGymInputs() {
    if (!gymGrid) return;
    gymGrid.innerHTML = '';
    CORE_GYM_LIFTS.forEach((lift) => {
      const wrap = document.createElement('label');
      wrap.className = 'profile-field';
      const lbl = document.createElement('span');
      lbl.className = 'field-label';
      lbl.textContent = lift.label + ' (kg)';
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.min = '0';
      inp.max = '600';
      inp.step = '0.5';
      inp.className = 'input';
      inp.placeholder = 'Ej: 100';
      inp.value = gymMap[lift.key] ? String(gymMap[lift.key]) : '';
      inp.addEventListener('input', () => {
        gymMap[lift.key] = inp.value;
      });
      wrap.appendChild(lbl);
      wrap.appendChild(inp);
      gymGrid.appendChild(wrap);
    });
  }

  if (discZone) {
    discZone.innerHTML = '';
    BODY_ZONES.forEach((z) => {
      const opt = document.createElement('option');
      opt.value = z;
      opt.textContent = z;
      discZone.appendChild(opt);
    });
  }
  if (selPhysStatus) {
    selPhysStatus.innerHTML = '';
    PHYSICAL_STATUS_OPTIONS.forEach((o) => {
      const opt = document.createElement('option');
      opt.value = o.id;
      opt.textContent = o.label;
      selPhysStatus.appendChild(opt);
    });
  }
  if (discDate) discDate.value = todayIso();

  if (btnPickPhoto && photoInput) {
    btnPickPhoto.addEventListener('click', () => {
      photoInput.value = '';
      photoInput.click();
    });
    photoInput.addEventListener('change', () => {
      const file = photoInput.files && photoInput.files[0];
      if (!file) return;
      compressPhoto4x4(file)
        .then((url) => {
          photoData = url;
          renderPhoto();
          setStatus('Foto 4×4 lista para guardar.', 'ok');
        })
        .catch((err) => setStatus((err && err.message) || 'No se pudo procesar la foto.', 'err'));
    });
  }

  if (btnAddDisc) {
    btnAddDisc.addEventListener('click', () => {
      const zone = (discZone && discZone.value) || 'Otra zona';
      const kind = discKind && discKind.value === 'injury' ? 'injury' : 'discomfort';
      const pain = Math.max(0, Math.min(10, Math.round(Number(discPain && discPain.value) || 0)));
      const date = (discDate && discDate.value) || todayIso();
      const desc = ((discDesc && discDesc.value) || '').trim().slice(0, 120);
      discomforts.unshift({
        id: uid('inj'),
        date,
        zone,
        kind,
        pain,
        description: desc,
        recovery: '',
        cleared: false
      });
      if (discDesc) discDesc.value = '';
      if (discPain) discPain.value = '';
      renderDiscomforts();
    });
  }

  if (btnEditAgain) {
    btnEditAgain.addEventListener('click', () => {
      if (doneEl) doneEl.classList.add('is-hidden');
      if (formEl) formEl.classList.remove('is-hidden');
      setStatus('', '');
    });
  }

  if (formEl) {
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!window.PizarraCloud || !window.PizarraCloud.submitPlayerFormByToken) {
        setStatus('Todavía se está conectando con el servidor. Intentá en unos segundos.', 'warn');
        return;
      }
      const nameVal = ((inpName && inpName.value) || '').trim();
      if (!nameVal) {
        setStatus('Completá tu nombre y apellido.', 'err');
        return;
      }
      if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Enviando...';
      }
      setStatus('', '');
      try {
        const gymMaxes = CORE_GYM_LIFTS.filter((l) => {
          const n = parseFloat(String(gymMap[l.key] || '').replace(',', '.'));
          return Number.isFinite(n) && n > 0;
        }).map((l) => ({
          id: uid('pr'),
          liftKey: l.key,
          label: l.label,
          weight: Math.round(parseFloat(String(gymMap[l.key]).replace(',', '.')) * 10) / 10,
          unit: 'kg',
          date: todayIso()
        }));

        await window.PizarraCloud.submitPlayerFormByToken(token, {
          playerName: nameVal,
          nickname: (inpNick && inpNick.value) || '',
          birthDate: (inpBirth && inpBirth.value) || '',
          position: (inpPos && inpPos.value) || '',
          dorsal: (inpDorsal && inpDorsal.value) || '',
          heightCm: (inpHeight && inpHeight.value) || '',
          weightKg: (inpWeight && inpWeight.value) || '',
          dominantSide: (inpSide && inpSide.value) || '',
          phone: (inpPhone && inpPhone.value) || '',
          email: (inpEmail && inpEmail.value) || '',
          emergencyContact: (inpEmerg && inpEmerg.value) || '',
          photoData,
          physicalStatus: (selPhysStatus && selPhysStatus.value) || 'fit',
          discomforts,
          gymMaxes
        });

        formEl.classList.add('is-hidden');
        if (doneEl) doneEl.classList.remove('is-hidden');
        setStatus('¡Datos enviados al cuerpo técnico!', 'ok');
      } catch (err) {
        setStatus((err && err.message) || 'No se pudieron guardar tus datos. Probá nuevamente.', 'err');
      } finally {
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.textContent = 'Enviar mis datos';
        }
      }
    });
  }

  async function loadForm(retries) {
    if (!window.PizarraCloud || !window.PizarraCloud.getPlayerFormByToken) {
      if (retries > 0) {
        setTimeout(() => loadForm(retries - 1), 250);
      } else {
        if (loadingEl) loadingEl.classList.add('is-hidden');
        setStatus('No se pudo conectar con Firebase para abrir tu ficha.', 'err');
      }
      return;
    }
    try {
      const data = await window.PizarraCloud.getPlayerFormByToken(token);
      if (loadingEl) loadingEl.classList.add('is-hidden');
      if (!data) {
        setStatus('Este enlace no existe o ya fue desactivado por el entrenador.', 'err');
        return;
      }
      if (clubBadgeEl) clubBadgeEl.textContent = [data.clubName || 'Taktika', data.divisionLabel || ''].filter(Boolean).join(' · ');
      if (titleEl) titleEl.textContent = 'Hola, ' + (data.playerName || 'jugador');
      if (subtitleEl) subtitleEl.textContent = 'Completá tu foto 4×4, datos básicos, gimnasio y avisá si tenés alguna molestia o lesión física.';
      if (inpName) inpName.value = data.playerName || '';
      if (inpNick) inpNick.value = data.nickname || '';
      if (inpBirth) inpBirth.value = data.birthDate || '';
      if (inpPos) inpPos.value = data.position || '';
      if (inpDorsal) inpDorsal.value = data.dorsal || '';
      if (inpHeight) inpHeight.value = data.heightCm || '';
      if (inpWeight) inpWeight.value = data.weightKg || '';
      if (inpSide) inpSide.value = data.dominantSide || '';
      if (inpPhone) inpPhone.value = data.phone || '';
      if (inpEmail) inpEmail.value = data.email || '';
      if (inpEmerg) inpEmerg.value = data.emergencyContact || '';
      photoData = data.photoData || '';
      discomforts = Array.isArray(data.discomforts) ? data.discomforts.slice() : [];
      gymMap = {};
      (Array.isArray(data.gymMaxes) ? data.gymMaxes : []).forEach((g) => {
        if (g && g.liftKey && Number(g.weight) > 0) {
          gymMap[g.liftKey] = Math.max(Number(gymMap[g.liftKey] || 0), Number(g.weight));
        }
      });
      if (selPhysStatus) selPhysStatus.value = data.physicalStatus || 'fit';
      renderPhoto();
      renderDiscomforts();
      renderGymInputs();
      if (formEl) formEl.classList.remove('is-hidden');
    } catch (err) {
      if (loadingEl) loadingEl.classList.add('is-hidden');
      setStatus((err && err.message) || 'No se pudo cargar la ficha.', 'err');
    }
  }

  loadForm(24);
  return true;
}
