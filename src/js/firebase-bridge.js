import { initializeApp, deleteApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  signOut,
  onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  doc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  Timestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

const VALID_SPORTS = new Set(['rugby', 'football', 'futsal', 'basketball', 'volleyball', 'hockey', 'handball']);
const VALID_MODES = new Set(['lineout', 'team', 'full', 'half', 'setpiece']);
const VALID_RUGBY_DIVISIONS = new Set(['primera', 'intermedia', 'pre']);
const MAX_CLUB_COACHES = 8;
const ADMIN_BOOTSTRAP_EMAIL = 'juliandossantos95@gmail.com';

let app = null;
let auth = null;
let db = null;
let firebaseConfigCache = null;

let stateBridge = {
  configChecked: false,
  available: false,
  authReady: false,
  authError: '',
  user: null,
  profile: null,
  billing: null,
  isAdmin: false,
  isBootstrapAdmin: false,
  adminRecord: null,
  linkedAdmins: [],
  activeClubId: '',
  activeClub: null,
  activeClubRole: '',
  joinedClubs: [],
  members: [],
  clubSubUsers: [],
  mySubUserAssignment: null,
  cloudPlays: null,
  liveSession: null,
  presenceList: [],
  activePlayAcks: { playId: '', list: [] },
  rugbySquads: { primera: null, intermedia: null, pre: null },
  sportSquads: {}
};

let unsubProfile = null;
let unsubBilling = null;
let unsubAppAdmins = null;
let unsubPlays = null;
let unsubClub = null;
let unsubMembers = null;
let unsubClubSubUsers = null;
let unsubSession = null;
let unsubPresence = null;
let unsubPlayAcks = null;
let unsubRugbySquads = null;
let unsubSportSquads = null;
let currentAckSubKey = '';

function emitToUI() {
  if (window.__PizarraCloudHook && typeof window.__PizarraCloudHook.onCloudSnapshot === 'function') {
    window.__PizarraCloudHook.onCloudSnapshot({
      configChecked: stateBridge.configChecked,
      available: stateBridge.available,
      authReady: stateBridge.authReady,
      authError: stateBridge.authError,
      user: stateBridge.user,
      profile: stateBridge.profile,
      billing: stateBridge.billing,
      isAdmin: stateBridge.isAdmin,
      isBootstrapAdmin: stateBridge.isBootstrapAdmin,
      adminRecord: stateBridge.adminRecord,
      linkedAdmins: stateBridge.linkedAdmins,
      activeClubId: stateBridge.activeClubId,
      activeClub: stateBridge.activeClub,
      activeClubRole: stateBridge.activeClubRole,
      joinedClubs: stateBridge.joinedClubs,
      members: stateBridge.members,
      clubSubUsers: stateBridge.clubSubUsers,
      mySubUserAssignment: stateBridge.mySubUserAssignment,
      cloudPlays: stateBridge.cloudPlays,
      liveSession: stateBridge.liveSession,
      presenceList: stateBridge.presenceList,
      activePlayAcks: stateBridge.activePlayAcks,
      rugbySquads: stateBridge.rugbySquads,
      sportSquads: stateBridge.sportSquads
    });
  }
}

function handleFirestoreError(error, operationType, path) {
  const user = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user ? user.uid : null,
      email: user ? user.email : null,
      emailVerified: user ? user.emailVerified : null,
      isAnonymous: user ? user.isAnonymous : null,
      tenantId: user ? user.tenantId : null,
      providerInfo:
        user && Array.isArray(user.providerData)
          ? user.providerData.map((p) => ({
              providerId: p.providerId,
              email: p.email
            }))
          : []
    },
    operationType: operationType,
    path: path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function sanitizeId(raw, fallbackPrefix) {
  const clean = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  if (clean.length >= 1) return clean;
  return (fallbackPrefix || 'id_') + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
}

function sanitizeSport(raw) {
  const s = String(raw || 'rugby').toLowerCase().trim();
  return VALID_SPORTS.has(s) ? s : 'rugby';
}

function sanitizeMode(raw, sport) {
  const m = String(raw || '').toLowerCase().trim();
  if (VALID_MODES.has(m)) return m;
  return sport === 'rugby' ? 'lineout' : 'full';
}

function sanitizeHexColor(raw, fallback) {
  const s = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
  return fallback;
}

function sanitizeStepList(rawSteps, fallbackPlayers, fallbackRedPlayers, fallbackBall) {
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
    return [
      {
        id: 'step_1',
        text: 'Formación inicial',
        bluePlayers: fallbackPlayers,
        redPlayers: fallbackRedPlayers,
        ball: fallbackBall,
        strokes: []
      }
    ];
  }
  return rawSteps.slice(0, 40).map((st, idx) => ({
    id: String((st && st.id) || ('step_' + (idx + 1))).slice(0, 64),
    text: String((st && st.text) || '').slice(0, 240),
    bluePlayers: Array.isArray(st && st.bluePlayers) ? st.bluePlayers.slice(0, 24) : fallbackPlayers,
    redPlayers: Array.isArray(st && st.redPlayers) ? st.redPlayers.slice(0, 24) : fallbackRedPlayers,
    ball: (st && st.ball && typeof st.ball === 'object') ? st.ball : fallbackBall,
    strokes: sanitizeLiveStrokes(st && st.strokes).slice(0, 60)
  }));
}

function sanitizePlayMutableFields(rawPlay, fallbackOrder) {
  const sport = sanitizeSport(rawPlay && rawPlay.sport);
  const mode = sanitizeMode(rawPlay && rawPlay.mode, sport);
  const formationId = String((rawPlay && rawPlay.formationId) || '').trim().slice(0, 64);
  const phase = rawPlay && rawPlay.phase === 'defense' ? 'defense' : 'attack';
  const lineCount = Math.round(Math.min(22, Math.max(1, Number(rawPlay && rawPlay.lineCount) || 5)));
  const rawName = String((rawPlay && rawPlay.name) || '').trim();
  const name = (rawName || 'Jugada táctica').slice(0, 120);
  const notes = String((rawPlay && rawPlay.notes) || '').slice(0, 2000);
  const showRival = !rawPlay || rawPlay.showRival !== false;
  const onlyCelulas = Boolean(rawPlay && rawPlay.onlyCelulas);
  const teamColor = sanitizeHexColor(rawPlay && rawPlay.teamColor, '#1D4ED8');
  const rivalColor = sanitizeHexColor(rawPlay && rawPlay.rivalColor, '#DC2626');
  const folder = String((rawPlay && rawPlay.folder) || '').trim().slice(0, 60);
  const rawTags = Array.isArray(rawPlay && rawPlay.tags) ? rawPlay.tags : [];
  const tags = [];
  for (let i = 0; i < rawTags.length && tags.length < 10; i++) {
    const t = String(rawTags[i] || '').trim().slice(0, 28);
    if (t && !tags.includes(t)) tags.push(t);
  }
  const order = Number.isFinite(Number(rawPlay && rawPlay.order))
    ? Number(rawPlay.order)
    : Number.isFinite(Number(fallbackOrder))
      ? Number(fallbackOrder)
      : 0;
  const celulas =
    sport === 'rugby' && mode === 'team' && Array.isArray(rawPlay && rawPlay.celulas)
      ? rawPlay.celulas.slice(0, 20)
      : [];
  const redPlayers = Array.isArray(rawPlay && rawPlay.redPlayers)
    ? rawPlay.redPlayers.slice(0, 24)
    : [];
  const fallbackBlues = Array.isArray(rawPlay && rawPlay.bluePlayers) ? rawPlay.bluePlayers.slice(0, 24) : [];
  const fallbackBall = (rawPlay && rawPlay.ball) || { mode: 'free', playerId: null, x: 500, y: 310 };
  const rawSteps = sanitizeStepList(rawPlay && rawPlay.steps, fallbackBlues, redPlayers, fallbackBall);

  return {
    sport,
    formationId,
    mode,
    phase,
    name,
    notes,
    lineCount,
    showRival,
    onlyCelulas,
    teamColor,
    rivalColor,
    order,
    folder,
    tags,
    celulas,
    redPlayers,
    steps: rawSteps
  };
}

function sanitizeLivePlay(rawPlay) {
  const sport = sanitizeSport(rawPlay && rawPlay.sport);
  const mode = sanitizeMode(rawPlay && rawPlay.mode, sport);
  const formationId = String((rawPlay && rawPlay.formationId) || '').trim().slice(0, 64);
  const phase = rawPlay && rawPlay.phase === 'defense' ? 'defense' : 'attack';
  const lineCount = Math.round(Math.min(22, Math.max(1, Number(rawPlay && rawPlay.lineCount) || 5)));
  const activePlayId =
    rawPlay && typeof rawPlay.activePlayId === 'string' && rawPlay.activePlayId.trim()
      ? rawPlay.activePlayId.trim().slice(0, 128)
      : null;
  const name = String((rawPlay && rawPlay.name) || '').slice(0, 120);
  const notes = String((rawPlay && rawPlay.notes) || '').slice(0, 2000);
  const showRival = !rawPlay || rawPlay.showRival !== false;
  const onlyCelulas = Boolean(rawPlay && rawPlay.onlyCelulas);
  const teamColor = sanitizeHexColor(rawPlay && rawPlay.teamColor, '#1D4ED8');
  const rivalColor = sanitizeHexColor(rawPlay && rawPlay.rivalColor, '#DC2626');
  const celulas =
    sport === 'rugby' && mode === 'team' && Array.isArray(rawPlay && rawPlay.celulas)
      ? rawPlay.celulas.slice(0, 20)
      : [];
  const bluePlayers = Array.isArray(rawPlay && rawPlay.bluePlayers)
    ? rawPlay.bluePlayers.slice(0, 24)
    : [];
  const redPlayers = Array.isArray(rawPlay && rawPlay.redPlayers)
    ? rawPlay.redPlayers.slice(0, 24)
    : [];
  const ball =
    rawPlay && rawPlay.ball && typeof rawPlay.ball === 'object'
      ? rawPlay.ball
      : { mode: 'free', playerId: null, x: 500, y: 310 };
  const steps = sanitizeStepList(rawPlay && rawPlay.steps, bluePlayers, redPlayers, ball);
  const activeStepIndex = Math.max(
    0,
    Math.min(39, Math.min(steps.length - 1, Math.round(Number(rawPlay && rawPlay.activeStepIndex) || 0)))
  );

  return {
    activePlayId,
    sport,
    formationId,
    mode,
    phase,
    name,
    notes,
    lineCount,
    showRival,
    onlyCelulas,
    teamColor,
    rivalColor,
    celulas,
    bluePlayers,
    redPlayers,
    ball,
    steps,
    activeStepIndex
  };
}

function sanitizeLiveStrokes(rawStrokes) {
  if (!Array.isArray(rawStrokes)) return [];
  return rawStrokes
    .filter((s) => s && typeof s === 'object')
    .slice(0, 120)
    .map((st) => {
      const color = String(st.color || '#FACC15').slice(0, 24);
      if (st.type === 'arrow' && st.from && st.to) {
        return {
          type: 'arrow',
          color,
          from: { x: Math.round(Number(st.from.x) || 0), y: Math.round(Number(st.from.y) || 0) },
          to: { x: Math.round(Number(st.to.x) || 0), y: Math.round(Number(st.to.y) || 0) }
        };
      }
      const pts = Array.isArray(st.points) ? st.points : [];
      const stride = pts.length > 140 ? Math.ceil(pts.length / 140) : 1;
      const cleanPts = [];
      for (let i = 0; i < pts.length; i += stride) {
        if (pts[i]) {
          cleanPts.push({ x: Math.round(Number(pts[i].x) || 0), y: Math.round(Number(pts[i].y) || 0) });
        }
      }
      return {
        type: 'pen',
        color,
        points: cleanPts.length > 0 ? cleanPts : [{ x: 0, y: 0 }]
      };
    });
}

function clearAckListener() {
  currentAckSubKey = '';
  if (unsubPlayAcks) {
    unsubPlayAcks();
    unsubPlayAcks = null;
  }
  stateBridge.activePlayAcks = { playId: '', list: [] };
}

function clearWorkspaceListeners() {
  clearAckListener();
  if (unsubPlays) {
    unsubPlays();
    unsubPlays = null;
  }
  if (unsubClub) {
    unsubClub();
    unsubClub = null;
  }
  if (unsubMembers) {
    unsubMembers();
    unsubMembers = null;
  }
  if (unsubClubSubUsers) {
    unsubClubSubUsers();
    unsubClubSubUsers = null;
  }
  if (unsubSession) {
    unsubSession();
    unsubSession = null;
  }
  if (unsubPresence) {
    unsubPresence();
    unsubPresence = null;
  }
  if (unsubRugbySquads) {
    unsubRugbySquads();
    unsubRugbySquads = null;
  }
  if (unsubSportSquads) {
    unsubSportSquads();
    unsubSportSquads = null;
  }
}

function clearAllListeners() {
  clearWorkspaceListeners();
  if (unsubProfile) {
    unsubProfile();
    unsubProfile = null;
  }
  if (unsubBilling) {
    unsubBilling();
    unsubBilling = null;
  }
  if (unsubAppAdmins) {
    unsubAppAdmins();
    unsubAppAdmins = null;
  }
}

function generateInviteCode(clubName) {
  const base = String(clubName || 'CLUB')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'CLUB';
  const suffix = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4).padEnd(4, '7');
  return (base + '-' + suffix).slice(0, 24);
}

async function loadJoinedClubsList(clubIds) {
  if (!db || !auth || !auth.currentUser) return [];
  const ids = Array.isArray(clubIds) ? clubIds.filter((id) => typeof id === 'string' && id.length > 0).slice(0, 10) : [];
  const results = [];
  for (const cid of ids) {
    try {
      const snap = await getDoc(doc(db, 'clubs', cid));
      if (snap.exists()) {
        results.push(snap.data());
      }
    } catch (err) {
      // Skip clubs where membership was revoked
    }
  }
  return results;
}

function subscribeToWorkspace(uid, clubId) {
  clearWorkspaceListeners();
  if (!db || !uid) return;

  stateBridge.activeClubId = clubId || '';
  stateBridge.activeClub = null;
  stateBridge.activeClubRole = '';
  stateBridge.members = [];
  stateBridge.clubSubUsers = [];
  stateBridge.liveSession = null;
  stateBridge.presenceList = [];
  stateBridge.rugbySquads = { primera: null, intermedia: null, pre: null };
  stateBridge.sportSquads = {};

  const playsPath = clubId ? `clubs/${clubId}/plays` : `users/${uid}/plays`;
  const playsQuery = query(collection(db, playsPath), orderBy('order', 'asc'), limit(100));

  unsubPlays = onSnapshot(
    playsQuery,
    (snapshot) => {
      const list = [];
      snapshot.forEach((d) => {
        const data = d.data();
        const updatedIso =
          data.updatedAt && typeof data.updatedAt.toDate === 'function'
            ? data.updatedAt.toDate().toISOString()
            : new Date().toISOString();
        list.push({
          ...data,
          sport: sanitizeSport(data.sport),
          id: d.id,
          updatedAt: updatedIso
        });
      });
      stateBridge.cloudPlays = list;
      emitToUI();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, playsPath);
    }
  );


  const squadsPath = clubId ? `clubs/${clubId}/rugbySquads` : `users/${uid}/rugbySquads`;
  unsubRugbySquads = onSnapshot(
    query(collection(db, squadsPath), limit(10)),
    (snapshot) => {
      const nextSquads = { primera: null, intermedia: null, pre: null };
      snapshot.forEach((d) => {
        if (VALID_RUGBY_DIVISIONS.has(d.id)) {
          nextSquads[d.id] = d.data();
        }
      });
      stateBridge.rugbySquads = nextSquads;
      emitToUI();
    },
    () => {
      stateBridge.rugbySquads = { primera: null, intermedia: null, pre: null };
      emitToUI();
    }
  );

  const sportSquadsPath = clubId ? `clubs/${clubId}/sportSquads` : `users/${uid}/sportSquads`;
  unsubSportSquads = onSnapshot(
    query(collection(db, sportSquadsPath), limit(30)),
    (snapshot) => {
      const nextMulti = {};
      snapshot.forEach((d) => {
        nextMulti[d.id] = d.data();
      });
      stateBridge.sportSquads = nextMulti;
      emitToUI();
    },
    () => {
      stateBridge.sportSquads = {};
      emitToUI();
    }
  );

  if (clubId) {
    const clubPath = `clubs/${clubId}`;
    unsubClub = onSnapshot(
      doc(db, 'clubs', clubId),
      (snap) => {
        const clubData = snap.exists() ? snap.data() : null;
        stateBridge.activeClub = clubData;
        const isClubOwnerNow = Boolean(clubData && clubData.ownerId === uid);
        if (isClubOwnerNow) {
          stateBridge.activeClubRole = 'coach';
        }
        if (clubData && (isClubOwnerNow || stateBridge.isAdmin)) {
          if (!unsubClubSubUsers) {
            unsubClubSubUsers = onSnapshot(
              query(collection(db, 'clubs', clubId, 'subUsers'), limit(100)),
              (subSnap) => {
                const subList = [];
                subSnap.forEach((d) => {
                  subList.push(d.data());
                });
                stateBridge.clubSubUsers = subList;
                emitToUI();
              },
              () => {
                stateBridge.clubSubUsers = [];
                emitToUI();
              }
            );
          }
        } else {
          if (unsubClubSubUsers) {
            unsubClubSubUsers();
            unsubClubSubUsers = null;
          }
          stateBridge.clubSubUsers = [];
        }
        emitToUI();
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, clubPath);
      }
    );

    const membersPath = `clubs/${clubId}/members`;
    const membersQuery = query(collection(db, membersPath), limit(100));
    unsubMembers = onSnapshot(
      membersQuery,
      (snap) => {
        const list = [];
        let myRole = '';
        snap.forEach((d) => {
          const m = d.data();
          list.push(m);
          if (m.uid === uid) myRole = m.role;
        });
        stateBridge.members = list;
        if (stateBridge.activeClub && stateBridge.activeClub.ownerId === uid) {
          stateBridge.activeClubRole = 'coach';
        } else if (myRole) {
          stateBridge.activeClubRole = myRole;
        }
        emitToUI();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, membersPath);
      }
    );

    const sessionPath = `clubs/${clubId}/sessions/active`;
    unsubSession = onSnapshot(
      doc(db, 'clubs', clubId, 'sessions', 'active'),
      (snap) => {
        stateBridge.liveSession = snap.exists() ? snap.data() : null;
        emitToUI();
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, sessionPath);
      }
    );

    const presencePath = `clubs/${clubId}/presence`;
    const presenceQuery = query(collection(db, presencePath), limit(30));
    unsubPresence = onSnapshot(
      presenceQuery,
      (snap) => {
        const list = [];
        snap.forEach((d) => {
          const p = d.data();
          const lastMs =
            p.lastActiveAt && typeof p.lastActiveAt.toMillis === 'function'
              ? p.lastActiveAt.toMillis()
              : 0;
          list.push({
            ...p,
            lastActiveMs: lastMs
          });
        });
        stateBridge.presenceList = list;
        emitToUI();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, presencePath);
      }
    );
  } else {
    emitToUI();
  }
}

async function ensureUserProfile(user) {
  const profilePath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  let snap = null;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, profilePath);
  }
  if (!snap.exists()) {
    const localBrand =
      window.__PizarraCloudHook && window.__PizarraCloudHook.getLocalBrand
        ? window.__PizarraCloudHook.getLocalBrand()
        : { clubName: '', clubLogo: '', sport: 'rugby' };
    const localLogoStr = String(localBrand.clubLogo || '');
    const payload = {
      uid: user.uid,
      displayName: String(user.displayName || 'Entrenador').slice(0, 80),
      clubName: String(localBrand.clubName || '').slice(0, 80),
      clubLogo: localLogoStr.length <= 60000 ? localLogoStr : '',
      primarySport: sanitizeSport(localBrand.sport || 'rugby'),
      defaultCategory: 'Primera',
      onboardingCompleted: false,
      activeClubId: '',
      joinedClubIds: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    try {
      await setDoc(ref, payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, profilePath);
    }
  }
}

async function syncAdminPrivileges(user) {
  stateBridge.isAdmin = false;
  stateBridge.isBootstrapAdmin = false;
  stateBridge.adminRecord = null;
  stateBridge.linkedAdmins = [];

  if (!user || !user.emailVerified || !user.email) {
    return false;
  }

  const emailLower = String(user.email || '').trim().toLowerCase();
  if (!emailLower) return false;
  const isBootstrap = emailLower === ADMIN_BOOTSTRAP_EMAIL;
  let isAuthorized = isBootstrap;
  let adminDocSnap = null;
  const adminRef = doc(db, 'appAdmins', emailLower);

  try {
    adminDocSnap = await getDoc(adminRef);
    if (adminDocSnap.exists()) {
      isAuthorized = true;
      stateBridge.adminRecord = adminDocSnap.data();
    }
  } catch (err) {
    if (!isBootstrap) {
      return false;
    }
  }

  if (!isAuthorized) {
    return false;
  }

  stateBridge.isAdmin = true;
  stateBridge.isBootstrapAdmin = isBootstrap;

  try {
    if (!adminDocSnap || !adminDocSnap.exists()) {
      if (isBootstrap) {
        await setDoc(adminRef, {
          email: emailLower,
          linkedUid: user.uid,
          linkedByUid: user.uid,
          role: 'admin',
          unlimitedAccess: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    } else if (adminDocSnap.data().linkedUid !== user.uid) {
      await updateDoc(adminRef, {
        linkedUid: user.uid,
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    console.warn('No se pudo vincular el registro appAdmins:', err && err.message ? err.message : err);
  }

  try {
    const billingRef = doc(db, 'users', user.uid, 'billing', 'subscription');
    const bSnap = await getDoc(billingRef);
    if (!bSnap.exists()) {
      await setDoc(billingRef, {
        uid: user.uid,
        plan: 'admin',
        status: 'active',
        adminEmail: emailLower,
        updatedAt: serverTimestamp()
      });
    } else {
      const bData = bSnap.data();
      if (bData.plan !== 'admin' || bData.status !== 'active' || bData.adminEmail !== emailLower) {
        await updateDoc(billingRef, {
          plan: 'admin',
          status: 'active',
          adminEmail: emailLower,
          updatedAt: serverTimestamp()
        });
      }
    }
  } catch (err) {
    console.warn('No se pudo sincronizar plan admin:', err && err.message ? err.message : err);
  }

  if (isBootstrap) {
    if (unsubAppAdmins) {
      unsubAppAdmins();
      unsubAppAdmins = null;
    }
    unsubAppAdmins = onSnapshot(
      query(collection(db, 'appAdmins'), limit(50)),
      (snap) => {
        const list = [];
        snap.forEach((d) => {
          list.push(d.data());
        });
        stateBridge.linkedAdmins = list;
        emitToUI();
      },
      () => {
        stateBridge.linkedAdmins = [];
        emitToUI();
      }
    );
  }

  emitToUI();
  return true;
}

async function syncSubUserAssignment(user) {
  stateBridge.mySubUserAssignment = null;
  if (!user || !user.emailVerified || !user.email) return null;

  const emailLower = String(user.email || '').trim().toLowerCase();
  if (!emailLower) return null;

  const assignRef = doc(db, 'subUserAssignments', emailLower);
  let assignSnap = null;
  try {
    assignSnap = await getDoc(assignRef);
  } catch (err) {
    return null;
  }

  if (!assignSnap.exists()) {
    return null;
  }

  const assign = assignSnap.data();
  if (!assign || assign.active !== true || !assign.clubId || !VALID_SPORTS.has(assign.assignedSport)) {
    return null;
  }

  stateBridge.mySubUserAssignment = assign;

  try {
    const memberRef = doc(db, 'clubs', assign.clubId, 'members', user.uid);
    const memberSnap = await getDoc(memberRef);
    const targetRole = assign.role === 'coach' ? 'coach' : 'player';
    const displayName = String(assign.displayName || user.displayName || 'Miembro').slice(0, 100);
    if (!memberSnap.exists()) {
      await setDoc(memberRef, {
        uid: user.uid,
        clubId: assign.clubId,
        displayName: displayName,
        role: targetRole,
        assignedSport: assign.assignedSport,
        email: emailLower,
        inviteCode: 'SUBUSER',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      const mData = memberSnap.data();
      if (mData.role !== targetRole || mData.assignedSport !== assign.assignedSport || mData.email !== emailLower) {
        await updateDoc(memberRef, {
          role: targetRole,
          assignedSport: assign.assignedSport,
          displayName: displayName,
          email: emailLower,
          updatedAt: serverTimestamp()
        });
      }
    }

    const profileRef = doc(db, 'users', user.uid);
    const pSnap = await getDoc(profileRef);
    if (pSnap.exists()) {
      const pData = pSnap.data();
      const prevJoined = Array.isArray(pData.joinedClubIds) ? pData.joinedClubIds : [];
      const nextJoined = [assign.clubId].concat(prevJoined.filter((id) => id !== assign.clubId)).slice(0, 10);
      const needsProfileUpdate =
        pData.primarySport !== assign.assignedSport ||
        pData.activeClubId !== assign.clubId ||
        pData.onboardingCompleted !== true ||
        !prevJoined.includes(assign.clubId);
      if (needsProfileUpdate) {
        await updateDoc(profileRef, {
          primarySport: assign.assignedSport,
          activeClubId: assign.clubId,
          clubName: String(assign.clubName || pData.clubName || '').slice(0, 100),
          joinedClubIds: nextJoined,
          onboardingCompleted: true,
          updatedAt: serverTimestamp()
        });
      }
    }

    if (assign.uid !== user.uid) {
      try {
        await updateDoc(assignRef, {
          uid: user.uid,
          updatedAt: serverTimestamp()
        });
      } catch (err2) {
        // ignore if already synced
      }
      try {
        await updateDoc(doc(db, 'clubs', assign.clubId, 'subUsers', emailLower), {
          uid: user.uid,
          updatedAt: serverTimestamp()
        });
      } catch (err3) {
        // ignore if already synced
      }
    }
  } catch (err) {
    console.warn('No se pudo sincronizar asignación de sub-usuario:', err && err.message ? err.message : err);
  }

  return assign;
}

async function startUserSessionSubscriptions(user) {
  clearAllListeners();
  if (!user) return;

  // Subscribe to billing record (readable even before verification; writable once verified)
  unsubBilling = onSnapshot(
    doc(db, 'users', user.uid, 'billing', 'subscription'),
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        stateBridge.billing = {
          ...d,
          trialEndsMs: d.trialEndsAt && typeof d.trialEndsAt.toMillis === 'function' ? d.trialEndsAt.toMillis() : 0,
          currentPeriodEndMs:
            d.currentPeriodEnd && typeof d.currentPeriodEnd.toMillis === 'function'
              ? d.currentPeriodEnd.toMillis()
              : 0
        };
      } else {
        stateBridge.billing = null;
      }
      emitToUI();
    },
    () => {
      stateBridge.billing = null;
      emitToUI();
    }
  );

  if (user.emailVerified) {
    try {
      await ensureUserProfile(user);
      await syncAdminPrivileges(user);
      await syncSubUserAssignment(user);
    } catch (err) {
      console.error('ensureUserProfile error:', err);
      stateBridge.authError = 'Sesión iniciada, pero no se pudo acceder al perfil en Firestore.';
      emitToUI();
      return;
    }
  }

  const profilePath = `users/${user.uid}`;
  let currentWorkspaceKey = null;
  unsubProfile = onSnapshot(
    doc(db, 'users', user.uid),
    async (snap) => {
      const pdata = snap.exists() ? snap.data() : null;
      stateBridge.profile = pdata;
      const targetClubId = (pdata && pdata.activeClubId) || '';
      stateBridge.joinedClubs = await loadJoinedClubsList((pdata && pdata.joinedClubIds) || []);
      if (currentWorkspaceKey !== targetClubId) {
        currentWorkspaceKey = targetClubId;
        subscribeToWorkspace(user.uid, targetClubId);
      } else {
        emitToUI();
      }
    },
    (error) => {
      if (user.emailVerified) {
        handleFirestoreError(error, OperationType.GET, profilePath);
      }
    }
  );
}

export async function bootFirebaseBridge() {
  let cfg = null;
  const configUrls = ['./firebase-applet-config.json', '/firebase-applet-config.json'];
  for (const cfgUrl of configUrls) {
    try {
      const resp = await fetch(cfgUrl, { cache: 'no-store' });
      if (resp.ok) {
        cfg = await resp.json();
        if (cfg && cfg.apiKey) break;
      }
    } catch (err) {
      // try next path
    }
  }

  if (!cfg || !cfg.apiKey || !cfg.projectId || !cfg.firestoreDatabaseId) {
    stateBridge.configChecked = true;
    stateBridge.available = false;
    stateBridge.authReady = true;
    emitToUI();
    return;
  }

  try {
    firebaseConfigCache = cfg;
    app = initializeApp(cfg);
    try {
      auth = initializeAuth(app, {
        persistence: [
          indexedDBLocalPersistence,
          browserLocalPersistence,
          browserSessionPersistence,
          inMemoryPersistence
        ],
        popupRedirectResolver: browserPopupRedirectResolver
      });
    } catch (authInitErr) {
      auth = getAuth(app);
    }
    db = getFirestore(app, cfg.firestoreDatabaseId);
    stateBridge.configChecked = true;
    stateBridge.available = true;
  } catch (err) {
    console.error('Firebase init error:', err);
    stateBridge.configChecked = true;
    stateBridge.available = false;
    stateBridge.authReady = true;
    stateBridge.authError = 'No se pudo inicializar Firebase (' + (err && err.message ? err.message : 'configuración') + ')';
    emitToUI();
    return;
  }

  getRedirectResult(auth).catch((err) => {
    if (err && err.code && err.code !== 'auth/no-auth-event') {
      console.error('Redirect auth error:', err);
      stateBridge.authError = 'Error al completar el inicio de sesión con Google (' + err.code + ').';
      emitToUI();
    }
  });

  (async function testConnection() {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
    }
  })();

  onAuthStateChanged(auth, async (user) => {
    clearAllListeners();
    if (!user) {
      stateBridge.authReady = true;
      stateBridge.user = null;
      stateBridge.profile = null;
      stateBridge.billing = null;
      stateBridge.isAdmin = false;
      stateBridge.isBootstrapAdmin = false;
      stateBridge.adminRecord = null;
      stateBridge.linkedAdmins = [];
      stateBridge.activeClubId = '';
      stateBridge.activeClub = null;
      stateBridge.activeClubRole = '';
      stateBridge.joinedClubs = [];
      stateBridge.members = [];
      stateBridge.clubSubUsers = [];
      stateBridge.mySubUserAssignment = null;
      stateBridge.cloudPlays = null;
      stateBridge.liveSession = null;
      stateBridge.presenceList = [];
      stateBridge.rugbySquads = { primera: null, intermedia: null, pre: null };
      stateBridge.sportSquads = {};
      emitToUI();
      return;
    }

    stateBridge.user = {
      uid: user.uid,
      displayName: user.displayName || 'Entrenador',
      email: user.email || '',
      emailVerified: Boolean(user.emailVerified)
    };
    stateBridge.authReady = true;
    stateBridge.authError = '';
    emitToUI();

    await startUserSessionSubscriptions(user);
  });

  async function runGoogleSignIn(emailHint) {
    const provider = new GoogleAuthProvider();
    const params = { prompt: 'select_account' };
    if (emailHint) {
      params.login_hint = String(emailHint).trim();
    }
    provider.setCustomParameters(params);
    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch (err) {
      inIframe = true;
    }
    try {
      return await signInWithPopup(auth, provider);
    } catch (err) {
      const code = err && err.code;
      if (
        !inIframe &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          code === 'auth/web-storage-unsupported')
      ) {
        await signInWithRedirect(auth, provider);
        return null;
      }
      throw err;
    }
  }

  window.PizarraCloud = {
    signIn: async () => runGoogleSignIn(''),
    signInWithHint: async (emailHint) => runGoogleSignIn(emailHint),
    linkAdminEmail: async (emailRaw) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) {
        throw new Error('Verificá tu correo electrónico primero');
      }
      const actorEmail = String(auth.currentUser.email || '').trim().toLowerCase();
      if (actorEmail !== ADMIN_BOOTSTRAP_EMAIL) {
        throw new Error('Solo el administrador principal puede vincular nuevos correos');
      }
      const cleanEmail = String(emailRaw || '').trim().toLowerCase();
      if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(cleanEmail) || cleanEmail.length > 128) {
        throw new Error('Ingresá un correo electrónico válido');
      }
      const ref = doc(db, 'appAdmins', cleanEmail);
      const existing = await getDoc(ref);
      if (existing.exists()) {
        return cleanEmail;
      }
      await setDoc(ref, {
        email: cleanEmail,
        linkedUid: cleanEmail === actorEmail ? auth.currentUser.uid : '',
        linkedByUid: auth.currentUser.uid,
        role: 'admin',
        unlimitedAccess: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return cleanEmail;
    },
    unlinkAdminEmail: async (emailRaw) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) return;
      const actorEmail = String(auth.currentUser.email || '').trim().toLowerCase();
      const targetEmail = String(emailRaw || '').trim().toLowerCase();
      if (actorEmail !== ADMIN_BOOTSTRAP_EMAIL || !targetEmail || targetEmail === ADMIN_BOOTSTRAP_EMAIL) {
        return;
      }
      await deleteDoc(doc(db, 'appAdmins', targetEmail));
    },
    signInWithEmail: async (email, password) => {
      const cred = await signInWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''));
      return cred;
    },
    registerWithEmail: async (displayName, email, password) => {
      const cred = await createUserWithEmailAndPassword(auth, String(email || '').trim(), String(password || ''));
      const cleanName = String(displayName || '').trim().slice(0, 80);
      if (cleanName && cred.user) {
        try {
          await updateProfile(cred.user, { displayName: cleanName });
        } catch (err) {
          // ignore
        }
      }
      if (cred.user && !cred.user.emailVerified) {
        try {
          await sendEmailVerification(cred.user);
        } catch (err) {
          // ignore verification email rate limit
        }
      }
      if (cred.user) {
        stateBridge.user = {
          uid: cred.user.uid,
          displayName: cleanName || cred.user.displayName || 'Entrenador',
          email: cred.user.email || '',
          emailVerified: Boolean(cred.user.emailVerified)
        };
        emitToUI();
      }
      return cred;
    },
    resetPassword: async (email) => {
      await sendPasswordResetEmail(auth, String(email || '').trim());
    },
    resendVerificationEmail: async () => {
      if (!auth.currentUser) throw new Error('Sin usuario autenticado');
      await sendEmailVerification(auth.currentUser);
    },
    reloadAuthUser: async () => {
      if (!auth.currentUser) return false;
      await auth.currentUser.reload();
      const user = auth.currentUser;
      stateBridge.user = {
        uid: user.uid,
        displayName: user.displayName || 'Entrenador',
        email: user.email || '',
        emailVerified: Boolean(user.emailVerified)
      };
      emitToUI();
      if (user.emailVerified) {
        await startUserSessionSubscriptions(user);
      }
      return Boolean(user.emailVerified);
    },
    getIdToken: async () => {
      if (!auth.currentUser) return '';
      return await auth.currentUser.getIdToken();
    },
    activateFreeTrial: async () => {
      if (!auth.currentUser) return { ok: false, reason: 'unauthenticated' };
      if (!auth.currentUser.emailVerified) return { ok: false, reason: 'unverified' };
      const uid = auth.currentUser.uid;
      const billingRef = doc(db, 'users', uid, 'billing', 'subscription');
      try {
        const existing = await getDoc(billingRef);
        if (existing.exists()) {
          return { ok: true, alreadyClaimed: true, data: existing.data() };
        }
        const endsAt = Timestamp.fromMillis(Date.now() + 14 * 86400 * 1000);
        const payload = {
          uid: uid,
          plan: 'trial',
          status: 'trialing',
          trialStartedAt: serverTimestamp(),
          trialEndsAt: endsAt,
          updatedAt: serverTimestamp()
        };
        await setDoc(billingRef, payload);
        return { ok: true, alreadyClaimed: false };
      } catch (err) {
        console.warn('Trial activation skipped or denied:', err && err.message ? err.message : err);
        return { ok: false, reason: 'denied' };
      }
    },
    saveOnboardingProfile: async ({ displayName, clubName, clubLogo, primarySport, defaultCategory, activateTrial }) => {
      if (!auth.currentUser) throw new Error('Iniciá sesión para guardar tu perfil');
      if (!auth.currentUser.emailVerified) {
        throw new Error('Primero confirmá tu correo electrónico desde tu bandeja de entrada');
      }
      const uid = auth.currentUser.uid;
      const cleanName = String(displayName || auth.currentUser.displayName || 'Entrenador').trim().slice(0, 80);
      const cleanClub = String(clubName || '').trim().slice(0, 80);
      const cleanLogo = String(clubLogo || '').slice(0, 60000);
      const sport = sanitizeSport(primarySport);
      const category = String(defaultCategory || 'Primera').trim().slice(0, 60);

      if (cleanName && auth.currentUser.displayName !== cleanName) {
        try {
          await updateProfile(auth.currentUser, { displayName: cleanName });
        } catch (err) {
          // ignore
        }
      }

      const profileRef = doc(db, 'users', uid);
      const existingSnap = await getDoc(profileRef);
      const emailLower = String(auth.currentUser.email || '').trim().toLowerCase();
      const isPrivileged =
        stateBridge.isAdmin ||
        emailLower === ADMIN_BOOTSTRAP_EMAIL ||
        Boolean(
          stateBridge.billing &&
            (stateBridge.billing.plan === 'admin' ||
              (stateBridge.billing.plan === 'club' &&
                (stateBridge.billing.status === 'active' || stateBridge.billing.status === 'trialing')))
        );

      let effectiveSport = sport;
      if (!existingSnap.exists()) {
        await setDoc(profileRef, {
          uid,
          displayName: cleanName,
          clubName: cleanClub,
          clubLogo: cleanLogo,
          primarySport: effectiveSport,
          defaultCategory: category,
          onboardingCompleted: true,
          activeClubId: '',
          joinedClubIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } else {
        const existingData = existingSnap.data();
        if (existingData.onboardingCompleted === true && !isPrivileged && existingData.primarySport) {
          effectiveSport = sanitizeSport(existingData.primarySport);
        }
        await updateDoc(profileRef, {
          displayName: cleanName,
          clubName: cleanClub,
          clubLogo: cleanLogo,
          primarySport: effectiveSport,
          defaultCategory: category,
          onboardingCompleted: true,
          updatedAt: serverTimestamp()
        });
      }

      if (activateTrial) {
        await window.PizarraCloud.activateFreeTrial();
      }

      stateBridge.user = {
        uid: auth.currentUser.uid,
        displayName: cleanName,
        email: auth.currentUser.email || '',
        emailVerified: Boolean(auth.currentUser.emailVerified)
      };
      emitToUI();
      return { ok: true, sport: effectiveSport, clubName: cleanClub, category };
    },
    signOut: async () => {
      if (auth && auth.currentUser && stateBridge.activeClubId) {
        try {
          await deleteDoc(doc(db, 'clubs', stateBridge.activeClubId, 'presence', auth.currentUser.uid));
        } catch (err) {
          // ignore best-effort presence cleanup
        }
      }
      return signOut(auth);
    },
    setWorkspace: async (clubId) => {
      if (!auth.currentUser) return;
      const prevClub = stateBridge.activeClubId;
      if (prevClub && prevClub !== (clubId || '')) {
        try {
          await deleteDoc(doc(db, 'clubs', prevClub, 'presence', auth.currentUser.uid));
        } catch (err) {
          // ignore best-effort cleanup
        }
      }
      const path = `users/${auth.currentUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          activeClubId: clubId ? sanitizeId(clubId) : '',
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    updateClubSettings: async (clubName, clubLogo, sportOpt, categoryOpt) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) return;
      const cleanName = String(clubName || '').slice(0, 100);
      const cleanLogo = String(clubLogo || '').slice(0, 65000);
      if (stateBridge.activeClubId && stateBridge.activeClub) {
        if (stateBridge.activeClub.ownerId === auth.currentUser.uid && cleanName.trim().length > 0) {
          const cpath = `clubs/${stateBridge.activeClubId}`;
          const patch = {
            name: cleanName.trim(),
            logoData: cleanLogo,
            updatedAt: serverTimestamp()
          };
          if (sportOpt) patch.sport = sanitizeSport(sportOpt);
          if (categoryOpt !== undefined) patch.category = String(categoryOpt || '').slice(0, 60);
          try {
            await updateDoc(doc(db, 'clubs', stateBridge.activeClubId), patch);
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, cpath);
          }
        }
        return;
      }
      const upath = `users/${auth.currentUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          clubName: cleanName,
          clubLogo: cleanLogo,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, upath);
      }
    },
    saveRugbySquad: async (divisionIdRaw, squadPayload) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) return null;
      const divisionId = String(divisionIdRaw || '').trim().toLowerCase();
      if (!VALID_RUGBY_DIVISIONS.has(divisionId)) {
        throw new Error('División de Rugby inválida');
      }
      const uid = auth.currentUser.uid;
      const clubId = stateBridge.activeClubId ? sanitizeId(stateBridge.activeClubId) : '';
      const colPath = clubId ? `clubs/${clubId}/rugbySquads` : `users/${uid}/rugbySquads`;
      const docPath = `${colPath}/${divisionId}`;
      const ref = doc(db, colPath, divisionId);

      const title = String((squadPayload && squadPayload.title) || divisionId).trim().slice(0, 60) || divisionId;
      const showOnBoard = Boolean(squadPayload && squadPayload.showOnBoard);
      const rawPlayers = Array.isArray(squadPayload && squadPayload.players) ? squadPayload.players.slice(0, 23) : [];
      const players = rawPlayers.map((p, idx) => ({
        slot: Math.round(Number(p && p.slot) || (idx + 1)),
        dorsal: String((p && p.dorsal) || (idx + 1)).trim().slice(0, 4) || String(idx + 1),
        position: String((p && p.position) || '').trim().slice(0, 32),
        name: String((p && p.name) || '').trim().slice(0, 40),
        photoData:
          typeof (p && p.photoData) === 'string' &&
          p.photoData.startsWith('data:image/') &&
          p.photoData.length <= 12000
            ? p.photoData
            : ''
      }));

      let exists = false;
      try {
        const snap = await getDoc(ref);
        exists = snap.exists();
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, docPath);
      }

      if (exists) {
        try {
          await updateDoc(ref, {
            title,
            showOnBoard,
            players,
            updatedByUid: uid,
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, docPath);
        }
      } else {
        try {
          await setDoc(ref, {
            division: divisionId,
            ownerId: uid,
            clubId: clubId,
            title,
            showOnBoard,
            players,
            updatedByUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, docPath);
        }
      }
      return { division: divisionId, ok: true };
    },
    saveSportSquad: async (sportIdRaw, divisionIdRaw, squadPayload) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) return null;
      const sport = sanitizeSport(sportIdRaw);
      const divisionId = String(divisionIdRaw || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .slice(0, 24);
      if (sport === 'rugby') {
        return window.PizarraCloud.saveRugbySquad(divisionId, squadPayload);
      }
      if (!divisionId || divisionId.length < 2) {
        throw new Error('División de plantel inválida');
      }
      const squadId = `${sport}_${divisionId}`;
      const uid = auth.currentUser.uid;
      const clubId = stateBridge.activeClubId ? sanitizeId(stateBridge.activeClubId) : '';
      const colPath = clubId ? `clubs/${clubId}/sportSquads` : `users/${uid}/sportSquads`;
      const docPath = `${colPath}/${squadId}`;
      const ref = doc(db, colPath, squadId);

      const title = String((squadPayload && squadPayload.title) || divisionId).trim().slice(0, 60) || divisionId;
      const variant = String((squadPayload && squadPayload.variant) || '').trim().slice(0, 16);
      const showOnBoard = Boolean(squadPayload && squadPayload.showOnBoard);
      const starterCount = Math.max(4, Math.min(16, Math.round(Number(squadPayload && squadPayload.starterCount) || 5)));
      const rawPlayers = Array.isArray(squadPayload && squadPayload.players) ? squadPayload.players.slice(0, 25) : [];
      const players = rawPlayers.map((p, idx) => ({
        slot: Math.round(Number(p && p.slot) || (idx + 1)),
        dorsal: String((p && p.dorsal) || (idx + 1)).trim().slice(0, 4) || String(idx + 1),
        position: String((p && p.position) || '').trim().slice(0, 32),
        name: String((p && p.name) || '').trim().slice(0, 40),
        photoData:
          typeof (p && p.photoData) === 'string' &&
          p.photoData.startsWith('data:image/') &&
          p.photoData.length <= 12000
            ? p.photoData
            : ''
      }));

      let exists = false;
      try {
        const snap = await getDoc(ref);
        exists = snap.exists();
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, docPath);
      }

      if (exists) {
        try {
          await updateDoc(ref, {
            title,
            variant,
            showOnBoard,
            starterCount,
            players,
            updatedByUid: uid,
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, docPath);
        }
      } else {
        try {
          await setDoc(ref, {
            sport,
            division: divisionId,
            variant,
            ownerId: uid,
            clubId: clubId,
            title,
            showOnBoard,
            starterCount,
            players,
            updatedByUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, docPath);
        }
      }
      return { sport, division: divisionId, ok: true };
    },
    savePlay: async (rawPlay) => {
      if (!auth.currentUser) return;
      if (!auth.currentUser.emailVerified) {
        throw new Error('Verificá tu correo electrónico para guardar en la nube');
      }
      const uid = auth.currentUser.uid;
      const playId = sanitizeId(rawPlay && rawPlay.id, 'play_');
      const colPath = stateBridge.activeClubId ? `clubs/${stateBridge.activeClubId}/plays` : `users/${uid}/plays`;
      const docPath = `${colPath}/${playId}`;
      const ref = doc(db, colPath, playId);
      const mutable = sanitizePlayMutableFields(rawPlay, 0);

      let exists = false;
      try {
        const snap = await getDoc(ref);
        exists = snap.exists();
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, docPath);
      }

      if (exists) {
        try {
          await updateDoc(ref, {
            ...mutable,
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, docPath);
        }
      } else {
        try {
          await setDoc(ref, {
            id: playId,
            ownerId: uid,
            ...mutable,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, docPath);
        }
      }
    },
    savePlayOrders: async (playsList) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified || !Array.isArray(playsList) || playsList.length === 0) return;
      const uid = auth.currentUser.uid;
      const colPath = stateBridge.activeClubId ? `clubs/${stateBridge.activeClubId}/plays` : `users/${uid}/plays`;
      const batch = writeBatch(db);
      playsList.forEach((p, idx) => {
        if (!p || !p.id) return;
        const playId = sanitizeId(p.id);
        batch.update(doc(db, colPath, playId), {
          order: idx,
          updatedAt: serverTimestamp()
        });
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, colPath);
      }
    },
    deletePlay: async (playIdRaw) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified || !playIdRaw) return;
      const uid = auth.currentUser.uid;
      const playId = sanitizeId(playIdRaw);
      const colPath = stateBridge.activeClubId ? `clubs/${stateBridge.activeClubId}/plays` : `users/${uid}/plays`;
      const docPath = `${colPath}/${playId}`;
      try {
        await deleteDoc(doc(db, colPath, playId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }
    },
    uploadLocalPlaysToCloud: async (localPlays) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified || !Array.isArray(localPlays) || localPlays.length === 0) return 0;
      const uid = auth.currentUser.uid;
      const colPath = stateBridge.activeClubId ? `clubs/${stateBridge.activeClubId}/plays` : `users/${uid}/plays`;
      const existingSet = new Set((stateBridge.cloudPlays || []).map((p) => p.id));
      const batch = writeBatch(db);
      let count = 0;
      localPlays.slice(0, 60).forEach((rawPlay, idx) => {
        if (!rawPlay || typeof rawPlay !== 'object') return;
        let playId = sanitizeId(rawPlay.id, 'play_');
        if (existingSet.has(playId)) {
          playId = sanitizeId('imp_' + idx + '_' + Date.now().toString(36), 'play_');
        }
        existingSet.add(playId);
        const mutable = sanitizePlayMutableFields(rawPlay, idx);
        batch.set(doc(db, colPath, playId), {
          id: playId,
          ownerId: uid,
          ...mutable,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        count++;
      });
      if (count === 0) return 0;
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, colPath);
      }
      return count;
    },
    createClub: async (clubNameRaw, logoDataRaw, sportRaw, categoryRaw) => {
      if (!auth.currentUser) return null;
      if (!auth.currentUser.emailVerified) {
        throw new Error('Verificá tu correo electrónico para crear un club');
      }
      const uid = auth.currentUser.uid;
      const clubName = String(clubNameRaw || '').trim().slice(0, 100);
      if (!clubName) return null;
      const clubId = sanitizeId('club_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
      const inviteCode = generateInviteCode(clubName);
      let staffInviteCode = generateInviteCode('STF' + clubName);
      if (staffInviteCode === inviteCode) {
        staffInviteCode = (staffInviteCode.slice(0, 20) + '-S').slice(0, 24);
      }
      const cleanLogo = String(logoDataRaw || '').slice(0, 65000);
      const sport = sanitizeSport(sportRaw || (stateBridge.profile && stateBridge.profile.primarySport) || 'rugby');
      const category = String(categoryRaw || (stateBridge.profile && stateBridge.profile.defaultCategory) || 'Primera').slice(0, 60);

      const prevJoined = Array.isArray(stateBridge.profile && stateBridge.profile.joinedClubIds)
        ? stateBridge.profile.joinedClubIds
        : [];
      const nextJoined = [clubId].concat(prevJoined.filter((id) => id !== clubId)).slice(0, 10);

      const batch = writeBatch(db);
      batch.set(doc(db, 'clubs', clubId), {
        id: clubId,
        ownerId: uid,
        name: clubName,
        sport: sport,
        category: category,
        logoData: cleanLogo,
        inviteCode: inviteCode,
        staffInviteCode: staffInviteCode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.set(doc(db, 'clubs', clubId, 'members', uid), {
        uid: uid,
        clubId: clubId,
        displayName: String(auth.currentUser.displayName || 'Entrenador').slice(0, 100),
        role: 'coach',
        inviteCode: staffInviteCode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.set(doc(db, 'clubInvites', inviteCode), {
        code: inviteCode,
        clubId: clubId,
        clubName: clubName,
        defaultRole: 'player',
        createdBy: uid,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.set(doc(db, 'clubInvites', staffInviteCode), {
        code: staffInviteCode,
        clubId: clubId,
        clubName: clubName,
        defaultRole: 'coach',
        createdBy: uid,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.set(
        doc(db, 'users', uid),
        {
          uid: uid,
          displayName: String(auth.currentUser.displayName || 'Entrenador').slice(0, 80),
          clubName: clubName,
          clubLogo: cleanLogo,
          activeClubId: clubId,
          joinedClubIds: nextJoined,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );

      try {
        await batch.commit();
        stateBridge.activeClubId = clubId;
        stateBridge.activeClub = {
          id: clubId,
          ownerId: uid,
          name: clubName,
          sport: sport,
          category: category,
          logoData: cleanLogo,
          inviteCode: inviteCode,
          staffInviteCode: staffInviteCode
        };
        return { clubId, inviteCode, staffInviteCode };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `clubs/${clubId}`);
      }
    },
    ensureStaffInviteCode: async (clubIdRaw, clubNameRaw) => {
      if (!auth.currentUser || !clubIdRaw || !auth.currentUser.emailVerified) return '';
      const uid = auth.currentUser.uid;
      const clubId = sanitizeId(clubIdRaw);
      const clubName = String(clubNameRaw || (stateBridge.activeClub && stateBridge.activeClub.name) || 'Club').slice(0, 100);
      const staffInviteCode = generateInviteCode('STF' + clubName);
      const batch = writeBatch(db);
      batch.set(doc(db, 'clubInvites', staffInviteCode), {
        code: staffInviteCode,
        clubId: clubId,
        clubName: clubName,
        defaultRole: 'coach',
        createdBy: uid,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.update(doc(db, 'clubs', clubId), {
        staffInviteCode: staffInviteCode,
        updatedAt: serverTimestamp()
      });
      try {
        await batch.commit();
        return staffInviteCode;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `clubs/${clubId}`);
      }
    },
    joinClubByCode: async (codeRaw) => {
      if (!auth.currentUser) return null;
      if (!auth.currentUser.emailVerified) {
        throw new Error('Verificá tu correo electrónico para unirte a un club');
      }
      const uid = auth.currentUser.uid;
      const code = String(codeRaw || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 32);
      if (code.length < 4) {
        throw new Error('Ingresá un código de al menos 4 caracteres');
      }
      const invitePath = `clubInvites/${code}`;
      let inviteSnap = null;
      try {
        inviteSnap = await getDoc(doc(db, 'clubInvites', code));
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, invitePath);
      }
      if (!inviteSnap.exists() || !inviteSnap.data().active) {
        throw new Error('Código de invitación inválido o inactivo');
      }
      const inv = inviteSnap.data();
      const clubId = inv.clubId;
      const targetRole = inv.defaultRole === 'coach' ? 'coach' : 'player';
      const memberPath = `clubs/${clubId}/members/${uid}`;
      const memberRef = doc(db, 'clubs', clubId, 'members', uid);
      let mSnap = null;
      try {
        mSnap = await getDoc(memberRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, memberPath);
      }

      const prevJoined = Array.isArray(stateBridge.profile && stateBridge.profile.joinedClubIds)
        ? stateBridge.profile.joinedClubIds
        : [];
      const nextJoined = [clubId].concat(prevJoined.filter((id) => id !== clubId)).slice(0, 10);

      let finalRole = targetRole;
      if (targetRole === 'coach' && !stateBridge.isAdmin) {
        const alreadyCoach = Boolean(mSnap.exists() && mSnap.data().role === 'coach');
        if (!alreadyCoach) {
          try {
            const membersSnap = await getDocs(query(collection(db, 'clubs', clubId, 'members'), limit(40)));
            let coachCount = 0;
            membersSnap.forEach((d) => {
              const md = d.data();
              if (md && md.role === 'coach' && d.id !== uid) {
                coachCount += 1;
              }
            });
            if (coachCount >= MAX_CLUB_COACHES) {
              throw new Error(
                `El club alcanzó el tope de ${MAX_CLUB_COACHES} entrenadores del Plan Club. Podés sumarte como Jugador o pedirle al dueño que libere un cupo.`
              );
            }
          } catch (quotaErr) {
            if (quotaErr && quotaErr.message && quotaErr.message.includes('tope de')) {
              throw quotaErr;
            }
          }
        }
      }

      const batch = writeBatch(db);
      if (!mSnap.exists()) {
        batch.set(memberRef, {
          uid: uid,
          clubId: clubId,
          displayName: String(auth.currentUser.displayName || 'Miembro').slice(0, 100),
          role: targetRole,
          inviteCode: code,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } else {
        const existingMember = mSnap.data();
        finalRole = existingMember.role === 'coach' ? 'coach' : targetRole;
        if (existingMember.role !== 'coach' && targetRole === 'coach') {
          batch.update(memberRef, {
            role: 'coach',
            inviteCode: code,
            displayName: String(auth.currentUser.displayName || existingMember.displayName || 'Entrenador').slice(0, 100),
            updatedAt: serverTimestamp()
          });
        }
      }
      batch.update(doc(db, 'users', uid), {
        activeClubId: clubId,
        joinedClubIds: nextJoined,
        onboardingCompleted: true,
        updatedAt: serverTimestamp()
      });

      try {
        await batch.commit();
        return { clubId, clubName: inv.clubName, role: finalRole };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, memberPath);
      }
    },
    setMemberRole: async (clubId, memberUid, role) => {
      if (!auth.currentUser || !clubId || !memberUid) return;
      const nextRole = role === 'coach' ? 'coach' : 'player';
      if (nextRole === 'coach' && !stateBridge.isAdmin) {
        const coachKeys = new Set();
        (stateBridge.members || []).forEach((m) => {
          if (m && m.role === 'coach' && m.uid !== memberUid) {
            coachKeys.add('uid:' + m.uid);
          }
        });
        (stateBridge.clubSubUsers || []).forEach((su) => {
          if (su && su.role === 'coach' && su.active !== false && su.uid !== memberUid) {
            if (!su.uid || !coachKeys.has('uid:' + su.uid)) {
              coachKeys.add('mail:' + String(su.email || '').toLowerCase());
            }
          }
        });
        if (coachKeys.size >= MAX_CLUB_COACHES) {
          throw new Error(
            `Tope de ${MAX_CLUB_COACHES} entrenadores alcanzado. Pasá otro entrenador a Jugador antes de promover a este miembro.`
          );
        }
      }
      const path = `clubs/${clubId}/members/${memberUid}`;
      try {
        await updateDoc(doc(db, 'clubs', clubId, 'members', memberUid), {
          role: nextRole,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    setMemberAssignedSport: async (clubIdRaw, memberUid, assignedSportRaw, memberEmailOpt) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified || !clubIdRaw || !memberUid) return;
      const clubId = sanitizeId(clubIdRaw);
      const sport = sanitizeSport(assignedSportRaw);
      const batch = writeBatch(db);
      const memberRef = doc(db, 'clubs', clubId, 'members', memberUid);
      batch.update(memberRef, {
        assignedSport: sport,
        updatedAt: serverTimestamp()
      });

      const emailLower = String(memberEmailOpt || '').trim().toLowerCase();
      if (emailLower && /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(emailLower)) {
        const subRef = doc(db, 'clubs', clubId, 'subUsers', emailLower);
        const assignRef = doc(db, 'subUserAssignments', emailLower);
        try {
          const [subSnap, assignSnap] = await Promise.all([getDoc(subRef), getDoc(assignRef)]);
          if (subSnap.exists()) {
            batch.update(subRef, { assignedSport: sport, updatedAt: serverTimestamp() });
          }
          if (assignSnap.exists() && assignSnap.data().clubId === clubId) {
            batch.update(assignRef, { assignedSport: sport, updatedAt: serverTimestamp() });
          }
        } catch (err) {
          // ignore optional subUser lookup failure
        }
      }

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `clubs/${clubId}/members/${memberUid}`);
      }
    },
    createClubSubUser: async ({ clubId: clubIdRaw, displayName: nameRaw, email: emailRaw, password: passwordRaw, role: roleRaw, assignedSport: sportRaw }) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) {
        throw new Error('Verificá tu correo electrónico primero');
      }
      const clubId = sanitizeId(clubIdRaw || stateBridge.activeClubId);
      if (!clubId) {
        throw new Error('Seleccioná o creá un club para vincular el usuario');
      }
      let targetClub =
        stateBridge.activeClub && stateBridge.activeClub.id === clubId ? stateBridge.activeClub : null;
      if (!targetClub) {
        const clubSnap = await getDoc(doc(db, 'clubs', clubId));
        targetClub = clubSnap.exists() ? clubSnap.data() : null;
      }
      if (!targetClub || targetClub.ownerId !== auth.currentUser.uid) {
        throw new Error('Solo el dueño del club puede crear y asignar sub-usuarios');
      }
      const emailLower = String(emailRaw || '').trim().toLowerCase();
      if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(emailLower) || emailLower.length > 128) {
        throw new Error('Ingresá un correo electrónico válido para el sub-usuario');
      }
      const cleanName = String(nameRaw || '').trim().slice(0, 100);
      if (!cleanName) {
        throw new Error('Ingresá el nombre del sub-usuario');
      }
      const password = String(passwordRaw || '');
      if (password && password.length < 6) {
        throw new Error('La contraseña inicial debe tener al menos 6 caracteres (o dejala vacía)');
      }
      const role = roleRaw === 'coach' ? 'coach' : 'player';
      const assignedSport = sanitizeSport(sportRaw);
      const clubName = String(targetClub.name || 'Club').slice(0, 100);

      if (role === 'coach' && !stateBridge.isAdmin && stateBridge.activeClubId === clubId) {
        const coachKeys = new Set();
        (stateBridge.members || []).forEach((m) => {
          if (m && m.role === 'coach' && String(m.email || '').toLowerCase() !== emailLower) {
            coachKeys.add('uid:' + m.uid);
          }
        });
        (stateBridge.clubSubUsers || []).forEach((su) => {
          const suMail = String((su && su.email) || '').toLowerCase();
          if (su && su.role === 'coach' && su.active !== false && suMail !== emailLower) {
            if (!su.uid || !coachKeys.has('uid:' + su.uid)) {
              coachKeys.add('mail:' + suMail);
            }
          }
        });
        if (coachKeys.size >= MAX_CLUB_COACHES) {
          throw new Error(
            `El Plan Club admite hasta ${MAX_CLUB_COACHES} entrenadores en el staff. Podés crearlo como Jugador o liberar un cupo de Entrenador.`
          );
        }
      }

      let createdUid = '';
      let passwordWarning = '';
      if (password) {
        if (!firebaseConfigCache) {
          passwordWarning = 'Configuración de Firebase no disponible para contraseña; el usuario quedó habilitado para ingresar con Google.';
        } else {
          const subAppName = 'subUserCreator_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
          let subApp = null;
          try {
            subApp = initializeApp(firebaseConfigCache, subAppName);
            const subAuth = initializeAuth(subApp, { persistence: inMemoryPersistence });
            const cred = await createUserWithEmailAndPassword(subAuth, emailLower, password);
            if (cred && cred.user) {
              createdUid = cred.user.uid;
              try {
                await updateProfile(cred.user, { displayName: cleanName });
              } catch (e1) {
                // ignore
              }
              try {
                await sendEmailVerification(cred.user);
              } catch (e2) {
                // ignore rate limit
              }
            }
            try {
              await signOut(subAuth);
            } catch (e3) {
              // ignore
            }
          } catch (err) {
            const code = err && err.code;
            if (code === 'auth/operation-not-allowed') {
              passwordWarning =
                'Usuario habilitado con su deporte para entrar con Google. Para crear contraseñas directas, activá "Correo electrónico/contraseña" en Firebase Console → Authentication → Sign-in method.';
            } else if (code === 'auth/email-already-in-use') {
              passwordWarning =
                'Ese correo ya tenía una cuenta en Firebase: se le asignó el deporte y permiso sin cambiar su contraseña.';
            } else if (code === 'auth/weak-password') {
              throw new Error('La contraseña inicial es muy débil. Usá al menos 6 caracteres.');
            } else if (code === 'auth/invalid-email') {
              throw new Error('El correo electrónico no tiene un formato válido.');
            } else if (code === 'auth/too-many-requests') {
              throw new Error('Demasiados intentos seguidos. Esperá un momento y probá de nuevo.');
            } else {
              throw err;
            }
          } finally {
            if (subApp) {
              try {
                await deleteApp(subApp);
              } catch (e4) {
                // ignore
              }
            }
          }
        }
      }

      const subRef = doc(db, 'clubs', clubId, 'subUsers', emailLower);
      const assignRef = doc(db, 'subUserAssignments', emailLower);
      const [subSnap, assignSnap] = await Promise.all([
        getDoc(subRef).catch(() => null),
        getDoc(assignRef).catch(() => null)
      ]);

      const existingUid =
        createdUid ||
        (subSnap && subSnap.exists() && subSnap.data().uid) ||
        (assignSnap && assignSnap.exists() && assignSnap.data().uid) ||
        '';

      const batch = writeBatch(db);
      if (subSnap && subSnap.exists()) {
        batch.update(subRef, {
          displayName: cleanName,
          clubName: clubName,
          role: role,
          assignedSport: assignedSport,
          active: true,
          uid: existingUid,
          updatedAt: serverTimestamp()
        });
      } else {
        batch.set(subRef, {
          email: emailLower,
          uid: existingUid,
          clubId: clubId,
          clubName: clubName,
          displayName: cleanName,
          role: role,
          assignedSport: assignedSport,
          createdBy: auth.currentUser.uid,
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      if (assignSnap && assignSnap.exists()) {
        if (assignSnap.data().clubId !== clubId) {
          throw new Error('Ese correo ya está asignado como sub-usuario en otro club.');
        }
        batch.update(assignRef, {
          displayName: cleanName,
          clubName: clubName,
          role: role,
          assignedSport: assignedSport,
          active: true,
          uid: existingUid,
          updatedAt: serverTimestamp()
        });
      } else {
        batch.set(assignRef, {
          email: emailLower,
          uid: existingUid,
          clubId: clubId,
          clubName: clubName,
          displayName: cleanName,
          role: role,
          assignedSport: assignedSport,
          createdBy: auth.currentUser.uid,
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      if (existingUid) {
        const memberRef = doc(db, 'clubs', clubId, 'members', existingUid);
        const mSnap = await getDoc(memberRef).catch(() => null);
        if (mSnap && mSnap.exists()) {
          batch.update(memberRef, {
            displayName: cleanName,
            role: role,
            assignedSport: assignedSport,
            email: emailLower,
            updatedAt: serverTimestamp()
          });
        } else {
          batch.set(memberRef, {
            uid: existingUid,
            clubId: clubId,
            displayName: cleanName,
            role: role,
            assignedSport: assignedSport,
            email: emailLower,
            inviteCode: 'SUBUSER',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }
      }

      try {
        await batch.commit();
        return {
          ok: true,
          email: emailLower,
          uid: existingUid,
          assignedSport: assignedSport,
          role: role,
          passwordCreated: Boolean(createdUid),
          warning: passwordWarning
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `clubs/${clubId}/subUsers/${emailLower}`);
      }
    },
    updateClubSubUser: async ({ clubId: clubIdRaw, email: emailRaw, displayName: displayNameOpt, role: roleRaw, assignedSport: sportRaw, active: activeOpt, uid: uidOpt }) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified || !clubIdRaw || !emailRaw) return;
      const clubId = sanitizeId(clubIdRaw);
      const emailLower = String(emailRaw || '').trim().toLowerCase();
      const role = roleRaw === 'coach' ? 'coach' : 'player';
      const assignedSport = sanitizeSport(sportRaw);
      const hasNameUpdate = typeof displayNameOpt === 'string';
      const cleanName = hasNameUpdate ? displayNameOpt.trim().slice(0, 100) : '';
      const hasActiveUpdate = typeof activeOpt === 'boolean';

      if (role === 'coach' && activeOpt !== false && !stateBridge.isAdmin) {
        const coachKeys = new Set();
        (stateBridge.members || []).forEach((m) => {
          if (
            m &&
            m.role === 'coach' &&
            m.uid !== uidOpt &&
            String(m.email || '').toLowerCase() !== emailLower
          ) {
            coachKeys.add('uid:' + m.uid);
          }
        });
        (stateBridge.clubSubUsers || []).forEach((su) => {
          const suMail = String((su && su.email) || '').toLowerCase();
          if (su && su.role === 'coach' && su.active !== false && suMail !== emailLower && (!uidOpt || su.uid !== uidOpt)) {
            if (!su.uid || !coachKeys.has('uid:' + su.uid)) {
              coachKeys.add('mail:' + suMail);
            }
          }
        });
        if (coachKeys.size >= MAX_CLUB_COACHES) {
          throw new Error(
            `El Plan Club admite hasta ${MAX_CLUB_COACHES} entrenadores en el staff.`
          );
        }
      }

      const subRef = doc(db, 'clubs', clubId, 'subUsers', emailLower);
      const assignRef = doc(db, 'subUserAssignments', emailLower);
      const [subSnap, assignSnap] = await Promise.all([
        getDoc(subRef).catch(() => null),
        getDoc(assignRef).catch(() => null)
      ]);

      const patch = {
        role: role,
        assignedSport: assignedSport,
        updatedAt: serverTimestamp()
      };
      if (hasNameUpdate && cleanName) patch.displayName = cleanName;
      if (hasActiveUpdate) patch.active = activeOpt;

      const batch = writeBatch(db);
      if (subSnap && subSnap.exists()) {
        batch.update(subRef, patch);
      }
      if (assignSnap && assignSnap.exists() && assignSnap.data().clubId === clubId) {
        batch.update(assignRef, patch);
      }
      const targetUid =
        uidOpt ||
        (subSnap && subSnap.exists() && subSnap.data().uid) ||
        (assignSnap && assignSnap.exists() && assignSnap.data().uid) ||
        '';
      if (targetUid) {
        const memberRef = doc(db, 'clubs', clubId, 'members', targetUid);
        const mSnap = await getDoc(memberRef).catch(() => null);
        if (mSnap && mSnap.exists()) {
          if (hasActiveUpdate && activeOpt === false && targetUid !== auth.currentUser.uid) {
            batch.delete(memberRef);
          } else {
            const mPatch = {
              role: role,
              assignedSport: assignedSport,
              updatedAt: serverTimestamp()
            };
            if (hasNameUpdate && cleanName) mPatch.displayName = cleanName;
            batch.update(memberRef, mPatch);
          }
        }
      }

      try {
        await batch.commit();
        if (hasActiveUpdate && activeOpt === false && targetUid && targetUid !== auth.currentUser.uid) {
          try {
            await deleteDoc(doc(db, 'clubs', clubId, 'presence', targetUid));
          } catch (e2) {
            // ignore best-effort presence cleanup
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `clubs/${clubId}/subUsers/${emailLower}`);
      }
    },
    removeClubSubUser: async ({ clubId: clubIdRaw, email: emailRaw, uid: uidOpt }) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified || !clubIdRaw || !emailRaw) return;
      const clubId = sanitizeId(clubIdRaw);
      const emailLower = String(emailRaw || '').trim().toLowerCase();
      const subRef = doc(db, 'clubs', clubId, 'subUsers', emailLower);
      const assignRef = doc(db, 'subUserAssignments', emailLower);
      const [subSnap, assignSnap] = await Promise.all([
        getDoc(subRef).catch(() => null),
        getDoc(assignRef).catch(() => null)
      ]);

      const batch = writeBatch(db);
      if (subSnap && subSnap.exists()) {
        batch.delete(subRef);
      }
      if (assignSnap && assignSnap.exists() && assignSnap.data().clubId === clubId) {
        batch.delete(assignRef);
      }
      const targetUid =
        uidOpt ||
        (subSnap && subSnap.exists() && subSnap.data().uid) ||
        (assignSnap && assignSnap.exists() && assignSnap.data().uid) ||
        '';
      if (targetUid && targetUid !== auth.currentUser.uid) {
        batch.delete(doc(db, 'clubs', clubId, 'members', targetUid));
      }

      try {
        await batch.commit();
        if (targetUid && targetUid !== auth.currentUser.uid) {
          try {
            await deleteDoc(doc(db, 'clubs', clubId, 'presence', targetUid));
          } catch (e2) {
            // ignore
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `clubs/${clubId}/subUsers/${emailLower}`);
      }
    },
    removeMember: async (clubId, memberUid, memberEmailOpt) => {
      if (!auth.currentUser || !clubId || !memberUid) return;
      const path = `clubs/${clubId}/members/${memberUid}`;
      try {
        await deleteDoc(doc(db, 'clubs', clubId, 'members', memberUid));
        if (memberEmailOpt) {
          const emailLower = String(memberEmailOpt).trim().toLowerCase();
          try {
            await deleteDoc(doc(db, 'clubs', clubId, 'subUsers', emailLower));
          } catch (e1) {
            // ignore
          }
          try {
            await deleteDoc(doc(db, 'subUserAssignments', emailLower));
          } catch (e2) {
            // ignore
          }
        }
        try {
          await deleteDoc(doc(db, 'clubs', clubId, 'presence', memberUid));
        } catch (err2) {
          // ignore if presence doc absent
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    subscribePlayAcks: (clubIdRaw, playIdRaw) => {
      const clubId = clubIdRaw ? sanitizeId(clubIdRaw) : '';
      const playId = playIdRaw ? sanitizeId(playIdRaw) : '';
      const nextKey = clubId && playId ? `${clubId}/${playId}` : '';
      if (nextKey === currentAckSubKey) return;
      clearAckListener();
      if (!db || !clubId || !playId) {
        emitToUI();
        return;
      }
      currentAckSubKey = nextKey;
      const ackCol = collection(db, 'clubs', clubId, 'plays', playId, 'acks');
      unsubPlayAcks = onSnapshot(
        query(ackCol, limit(100)),
        (snap) => {
          const list = [];
          snap.forEach((d) => {
            list.push(d.data());
          });
          stateBridge.activePlayAcks = { playId, list };
          emitToUI();
        },
        () => {
          stateBridge.activePlayAcks = { playId, list: [] };
          emitToUI();
        }
      );
    },
    acknowledgeClubPlay: async (clubIdRaw, playIdRaw) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified || !clubIdRaw || !playIdRaw) return false;
      const uid = auth.currentUser.uid;
      const clubId = sanitizeId(clubIdRaw);
      const playId = sanitizeId(playIdRaw);
      const ackRef = doc(db, 'clubs', clubId, 'plays', playId, 'acks', uid);
      await setDoc(ackRef, {
        uid: uid,
        displayName: String(auth.currentUser.displayName || 'Miembro').slice(0, 100),
        seenAt: serverTimestamp()
      });
      return true;
    },
    startLiveSession: async (clubIdRaw, playData, strokesData, allowCoEdit) => {
      if (!auth.currentUser || !clubIdRaw) return null;
      const uid = auth.currentUser.uid;
      const clubId = sanitizeId(clubIdRaw);
      const displayName = String(auth.currentUser.displayName || 'Entrenador').slice(0, 100);
      const sessionPath = `clubs/${clubId}/sessions/active`;
      const ref = doc(db, 'clubs', clubId, 'sessions', 'active');

      let snap = null;
      try {
        snap = await getDoc(ref);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, sessionPath);
      }

      if (snap.exists()) {
        const existing = snap.data();
        const isOwner = Boolean(stateBridge.activeClub && stateBridge.activeClub.ownerId === uid);
        if (existing.active && existing.hostUid !== uid && !isOwner) {
          return existing;
        }
        const nextRev = (Number(existing.rev) || 0) + 1;
        const payload = {
          active: true,
          allowCoEdit: allowCoEdit !== false,
          hostUid: uid,
          hostName: displayName,
          updatedByUid: uid,
          updatedByName: displayName,
          rev: nextRev,
          play: sanitizeLivePlay(playData),
          strokes: sanitizeLiveStrokes(strokesData),
          updatedAt: serverTimestamp()
        };
        try {
          await updateDoc(ref, payload);
          return payload;
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, sessionPath);
        }
      } else {
        const payload = {
          id: 'active',
          clubId: clubId,
          active: true,
          allowCoEdit: allowCoEdit !== false,
          hostUid: uid,
          hostName: displayName,
          updatedByUid: uid,
          updatedByName: displayName,
          rev: 1,
          play: sanitizeLivePlay(playData),
          strokes: sanitizeLiveStrokes(strokesData),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };
        try {
          await setDoc(ref, payload);
          return payload;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, sessionPath);
        }
      }
    },
    pushLiveSessionState: async (clubIdRaw, playData, strokesData, nextRev) => {
      if (!auth.currentUser || !clubIdRaw) return;
      const uid = auth.currentUser.uid;
      const clubId = sanitizeId(clubIdRaw);
      const displayName = String(auth.currentUser.displayName || 'Entrenador').slice(0, 100);
      const sessionPath = `clubs/${clubId}/sessions/active`;
      try {
        await updateDoc(doc(db, 'clubs', clubId, 'sessions', 'active'), {
          updatedByUid: uid,
          updatedByName: displayName,
          rev: Math.max(1, Math.round(Number(nextRev) || 1)),
          play: sanitizeLivePlay(playData),
          strokes: sanitizeLiveStrokes(strokesData),
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, sessionPath);
      }
    },
    setLiveSessionCoEdit: async (clubIdRaw, allowCoEdit) => {
      if (!auth.currentUser || !clubIdRaw) return;
      const uid = auth.currentUser.uid;
      const clubId = sanitizeId(clubIdRaw);
      const displayName = String(auth.currentUser.displayName || 'Entrenador').slice(0, 100);
      const sessionPath = `clubs/${clubId}/sessions/active`;
      try {
        await updateDoc(doc(db, 'clubs', clubId, 'sessions', 'active'), {
          allowCoEdit: Boolean(allowCoEdit),
          updatedByUid: uid,
          updatedByName: displayName,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, sessionPath);
      }
    },
    endLiveSession: async (clubIdRaw) => {
      if (!auth.currentUser || !clubIdRaw) return;
      const uid = auth.currentUser.uid;
      const clubId = sanitizeId(clubIdRaw);
      const displayName = String(auth.currentUser.displayName || 'Entrenador').slice(0, 100);
      const sessionPath = `clubs/${clubId}/sessions/active`;
      try {
        await updateDoc(doc(db, 'clubs', clubId, 'sessions', 'active'), {
          active: false,
          updatedByUid: uid,
          updatedByName: displayName,
          updatedAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, sessionPath);
      }
    },
    heartbeatPresence: async (clubIdRaw, roleRaw, editingLive) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified || !clubIdRaw) return;
      const uid = auth.currentUser.uid;
      const clubId = sanitizeId(clubIdRaw);
      const role = roleRaw === 'coach' ? 'coach' : 'player';
      const displayName = String(auth.currentUser.displayName || 'Miembro').slice(0, 100);
      const presencePath = `clubs/${clubId}/presence/${uid}`;
      try {
        await setDoc(doc(db, 'clubs', clubId, 'presence', uid), {
          uid: uid,
          clubId: clubId,
          displayName: displayName,
          role: role,
          editingLive: Boolean(editingLive),
          lastActiveAt: serverTimestamp()
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, presencePath);
      }
    },
    clearPresence: async (clubIdRaw) => {
      if (!auth.currentUser || !clubIdRaw) return;
      const uid = auth.currentUser.uid;
      const clubId = sanitizeId(clubIdRaw);
      try {
        await deleteDoc(doc(db, 'clubs', clubId, 'presence', uid));
      } catch (err) {
        // ignore best-effort presence delete
      }
    },
    createOrUpdatePlayerForm: async (payloadRaw) => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) {
        throw new Error('Iniciá sesión con tu correo verificado para generar links de auto-carga.');
      }
      const p = payloadRaw || {};
      const tokenRaw = String(p.token || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const token =
        tokenRaw.length >= 16 && tokenRaw.length <= 64
          ? tokenRaw
          : 'pf_' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
      const ownerUid = auth.currentUser.uid;
      const playerId = sanitizeId(p.playerId || ('pl_' + Date.now().toString(36)));
      const sport = sanitizeSport(p.sport);
      const cleanStr = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
      const validPhys = new Set(['fit', 'modified', 'injured', 'unavailable']);
      const cleanDiscomforts = Array.isArray(p.discomforts)
        ? p.discomforts.slice(0, 20).map((d) => ({
            id: cleanStr(d && d.id, 40) || ('inj_' + Math.random().toString(36).slice(2, 8)),
            date: cleanStr(d && d.date, 16),
            zone: cleanStr(d && d.zone, 40),
            kind: d && d.kind === 'injury' ? 'injury' : 'discomfort',
            pain: Math.max(0, Math.min(10, Math.round(Number(d && d.pain) || 0))),
            description: cleanStr(d && d.description, 120),
            recovery: cleanStr(d && d.recovery, 40),
            cleared: Boolean(d && d.cleared)
          }))
        : [];
      const cleanGym = Array.isArray(p.gymMaxes)
        ? p.gymMaxes.slice(0, 20).map((g) => ({
            id: cleanStr(g && g.id, 40) || ('pr_' + Math.random().toString(36).slice(2, 8)),
            liftKey: cleanStr(g && g.liftKey, 24),
            label: cleanStr(g && g.label, 48),
            weight: Math.max(0, Math.round((Number(g && g.weight) || 0) * 10) / 10),
            unit: cleanStr(g && g.unit, 8) || 'kg',
            date: cleanStr(g && g.date, 16)
          }))
        : [];
      const photo = cleanStr(p.photoData, 60000);
      const ref = doc(db, 'playerForms', token);
      const existingSnap = await getDoc(ref).catch(() => null);
      const base = {
        token,
        ownerUid,
        playerId,
        sport,
        clubName: cleanStr(p.clubName, 80),
        divisionLabel: cleanStr(p.divisionLabel, 80),
        playerName: cleanStr(p.playerName, 80) || 'Jugador',
        nickname: cleanStr(p.nickname, 40),
        birthDate: cleanStr(p.birthDate, 16),
        dorsal: cleanStr(p.dorsal, 8),
        position: cleanStr(p.position, 48),
        heightCm: cleanStr(p.heightCm, 10),
        weightKg: cleanStr(p.weightKg, 10),
        dominantSide: cleanStr(p.dominantSide, 24),
        phone: cleanStr(p.phone, 32),
        email: cleanStr(p.email, 100),
        emergencyContact: cleanStr(p.emergencyContact, 100),
        photoData: photo,
        physicalStatus: validPhys.has(p.physicalStatus) ? p.physicalStatus : 'fit',
        discomforts: cleanDiscomforts,
        gymMaxes: cleanGym,
        status: existingSnap && existingSnap.exists() && existingSnap.data().status === 'submitted' ? 'submitted' : 'open',
        allowUpdates: true,
        updatedAt: serverTimestamp()
      };
      if (!existingSnap || !existingSnap.exists()) {
        base.createdAt = serverTimestamp();
        try {
          await setDoc(ref, base);
          return { token, status: base.status };
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `playerForms/${token}`);
        }
      } else {
        try {
          await updateDoc(ref, base);
          return { token, status: base.status };
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `playerForms/${token}`);
        }
      }
    },
    getPlayerFormByToken: async (tokenRaw) => {
      const token = String(tokenRaw || '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (token.length < 16 || token.length > 64) {
        throw new Error('El enlace no es válido.');
      }
      const ref = doc(db, 'playerForms', token);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists()) return null;
        return snap.data();
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `playerForms/${token}`);
      }
    },
    submitPlayerFormByToken: async (tokenRaw, updatesRaw) => {
      const token = String(tokenRaw || '').replace(/[^a-zA-Z0-9_-]/g, '');
      if (token.length < 16 || token.length > 64) {
        throw new Error('El enlace no es válido.');
      }
      const u = updatesRaw || {};
      const cleanStr = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
      const validPhys = new Set(['fit', 'modified', 'injured', 'unavailable']);
      const cleanDiscomforts = Array.isArray(u.discomforts)
        ? u.discomforts.slice(0, 20).map((d) => ({
            id: cleanStr(d && d.id, 40) || ('inj_' + Math.random().toString(36).slice(2, 8)),
            date: cleanStr(d && d.date, 16),
            zone: cleanStr(d && d.zone, 40),
            kind: d && d.kind === 'injury' ? 'injury' : 'discomfort',
            pain: Math.max(0, Math.min(10, Math.round(Number(d && d.pain) || 0))),
            description: cleanStr(d && d.description, 120),
            recovery: cleanStr(d && d.recovery, 40),
            cleared: Boolean(d && d.cleared)
          }))
        : [];
      const cleanGym = Array.isArray(u.gymMaxes)
        ? u.gymMaxes.slice(0, 20).map((g) => ({
            id: cleanStr(g && g.id, 40) || ('pr_' + Math.random().toString(36).slice(2, 8)),
            liftKey: cleanStr(g && g.liftKey, 24),
            label: cleanStr(g && g.label, 48),
            weight: Math.max(0, Math.round((Number(g && g.weight) || 0) * 10) / 10),
            unit: cleanStr(g && g.unit, 8) || 'kg',
            date: cleanStr(g && g.date, 16)
          }))
        : [];
      const payload = {
        playerName: cleanStr(u.playerName, 80) || 'Jugador',
        nickname: cleanStr(u.nickname, 40),
        birthDate: cleanStr(u.birthDate, 16),
        dorsal: cleanStr(u.dorsal, 8),
        position: cleanStr(u.position, 48),
        heightCm: cleanStr(u.heightCm, 10),
        weightKg: cleanStr(u.weightKg, 10),
        dominantSide: cleanStr(u.dominantSide, 24),
        phone: cleanStr(u.phone, 32),
        email: cleanStr(u.email, 100),
        emergencyContact: cleanStr(u.emergencyContact, 100),
        photoData: cleanStr(u.photoData, 60000),
        physicalStatus: validPhys.has(u.physicalStatus) ? u.physicalStatus : 'fit',
        discomforts: cleanDiscomforts,
        gymMaxes: cleanGym,
        status: 'submitted',
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const ref = doc(db, 'playerForms', token);
      try {
        await updateDoc(ref, payload);
        return { ok: true };
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `playerForms/${token}`);
      }
    },
    listMyPlayerForms: async () => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) return [];
      const uid = auth.currentUser.uid;
      try {
        const q = query(collection(db, 'playerForms'), where('ownerUid', '==', uid), limit(150));
        const snap = await getDocs(q);
        return snap.docs.map((d) => d.data());
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'playerForms');
      }
    }
  };

  emitToUI();
}

