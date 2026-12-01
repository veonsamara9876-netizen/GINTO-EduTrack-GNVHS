// ===== ONE-TIME CLEAN-UP OF OLD BROWSER DATA =====
// Everything is now saved online (Firebase), not in the browser. The first time a browser opens this version,
// the old test data that earlier versions kept in that browser (accounts, grades, ...) is erased.
const DATA_RESET_ID = 'cloud-2026-11-12';
(function wipeSavedData() {
  try {
    if (localStorage.getItem('ginto_data_reset') === DATA_RESET_ID) return;
    Object.keys(localStorage).filter(k => k.startsWith('ginto_')).forEach(k => localStorage.removeItem(k));
    Object.keys(sessionStorage).filter(k => k.startsWith('ginto_')).forEach(k => sessionStorage.removeItem(k));
    localStorage.setItem('ginto_data_reset', DATA_RESET_ID);
  } catch (err) {
    console.error('Could not reset saved data:', err);
  }
})();

// Any teacher can register (the teacher password code keeps students out) and picks ONE subject at sign-up.
// Teacher passwords must look like  12SHS_<the teacher's own password>
const TEACHER_PASSWORD_PREFIX = '12SHS_';
const SUBJECTS = ["Physics", "Earth and Space", "General Biology", "Research"];
const CLASSES = ["ACAD 12 - G", "ACAD 12 - H", "ACAD 12 - I"];
// Sign-up no longer asks for a section, so a new student starts here until they set it in Settings
const DEFAULT_SECTION = "Unassigned";
const BUILD_ID = "2026-12-01-m";

// Settings options (edit these lists to match the school's offered subjects)
const GRADE_LEVELS = ["Grade 11", "Grade 12"];
const CLUSTERS = ["ASSH", "BE", "STEM", "TECHPRO"];
const CORE_SUBJECTS = [
  "Oral Communication", "Reading and Writing Skills", "Komunikasyon at Pananaliksik", "Pagbasa at Pagsusuri",
  "21st Century Literature", "Contemporary Philippine Arts", "Media and Information Literacy",
  "General Mathematics", "Statistics and Probability", "Earth and Life Science", "Physical Science",
  "Personal Development", "Understanding Culture, Society and Politics",
  "Introduction to the Philosophy of the Human Person", "Physical Education and Health"
];
// Electives from the Grade 12 Shaping Paper (SY 2026-2027), listed by cluster. Spelling cleaned up.
const ELECTIVE_SUBJECTS = [
  // Arts, Social Sciences, and Humanities
  "Leadership and Management in the Arts", "Creative Industries - Dance", "Creative Industries - Theater",
  "Politics and Governance", "Filipino 2 - Filipino sa Sining at Disenyo", "Filipino Identity through the Arts",
  "Filipino 2 - Filipino sa Larang Teknikal Propesyunal", "Contemporary Literature 1",
  "Performance Criticism and Creative Markets", "Citizenship and Civic Engagement",
  // Business and Entrepreneurship
  "Contemporary Marketing", "Entrepreneurship", "Empowerment Technologies", "Fundamentals of Data Analytics",
  // STEM
  "Research 1", "Research 2", "Biology 1", "Biology 2", "Biology 3", "Biology 4",
  "Earth and Space 1", "Earth and Space 2", "Earth and Space 3", "Physics 1", "Physics 2", "Physics 3",
  "Chemistry 1", "Chemistry 2", "Chemistry 3", "Pre-Calculus", "Basic Calculus", "Advanced Mathematics",
  // Technical-Professional
  "Food and Beverage Operations", "Kitchen Operations", "Events Management", "Hotel Operations (Housekeeping Services)",
  "Manual Metal Arc Welding", "Carpentry", "Animation", "Visual Graphic Design",
  "Automotive Servicing (Engine and Chassis Repairs)", "Motorcycle and Small Engine Servicing",
  "Agro-entrepreneurship", "Organic Agriculture Production", "Work Immersion"
];
// Section checkboxes in Settings: sections A-J for each grade, for the Academic and the Tech-Pro track.
// (The shaping paper lists ACAD 12-A to 12-K and TECHPRO 12-A to 12-I; change SECTION_LETTERS if you need other letters.)
// Electives shown for each grade level. The shaping paper only covers Grade 12, so Grade 11 is empty until its list is added.
const ELECTIVE_BY_GRADE = { "Grade 11": [], "Grade 12": ELECTIVE_SUBJECTS };
const SECTION_LETTERS = "ABCDEFGHIJ".split("");
const SECTION_GROUPS = [11, 12].flatMap(gr => ["ACAD", "TECHPRO"].map(track => ({
  key: track.toLowerCase() + gr,
  grade: "Grade " + gr,
  label: "Grade " + gr + " - " + track,
  sections: SECTION_LETTERS.map(l => track + " " + gr + " - " + l)
})));
// School logo shown at the top left of the dashboard. Put this image in the SAME folder as index.html.
// If the file is missing, the round "GN" badge is shown instead.
const SCHOOL_LOGO = "902205124_1365387038859915_8825976409590398771_n.jpg";

// Default profile picture (used until someone uploads their own). Keep this image in the same folder as index.html.
const DEFAULT_AVATAR = "893713508_2379353969474570_990198340075586665_n.jpg";

// DepEd Highest Possible Scores (HPS) Config
// DepEd Order No. 015, s. 2026: Written Works, Performance Tasks and Examinations (ST1 + ST2 + TE)
// ("qa" below is the Examinations component)
const HPS = {
  ww: [5, 5, 10, 10, 10],  // Written Works activities, Total = 40
  pt: [100, 100, 100],     // Performance Tasks, Total = 300
  qa: [25, 25, 50]         // Examinations: ST1, ST2, TE, Total = 100
};

const HPS_TOTALS = {
  ww: HPS.ww.reduce((a, b) => a + b, 0),
  pt: HPS.pt.reduce((a, b) => a + b, 0),
  qa: HPS.qa.reduce((a, b) => a + b, 0)
};

// DepEd Grading Formulas
function calcPercentageScore(total, hpsTotal) {
  if (!hpsTotal) return 0;
  return (total / hpsTotal) * 100;
}

function calcWeightedScore(ps, weightPercent) {
  return (ps * (weightPercent / 100));
}

// New grading scale and descriptors (DepEd Order No. 015, s. 2026), Grades 4-12
//   A Advancing 90-100 | B Benchmarking 80-89 | C Connecting 75-79 | D Developing 65-74 | E Emerging 0-64
function getDescriptor(termGrade) {
  if (termGrade >= 90) return "Advancing";
  if (termGrade >= 80) return "Benchmarking";
  if (termGrade >= 75) return "Connecting";
  if (termGrade >= 65) return "Developing";
  return "Emerging";
}

// Adjusted Transmutation Table, SY 2026-2027 transition (DepEd Order No. 015, s. 2026):
// each pair is [lowest Initial Grade, Transmuted Grade]. An Initial Grade of 70.00 is needed to get 75.
const TRANSMUTATION_TABLE = [
  [99.50, 100], [98.32, 99], [97.14, 98], [95.96, 97], [94.78, 96], [93.60, 95],
  [92.42, 94], [91.24, 93], [90.06, 92], [88.88, 91], [87.70, 90], [86.52, 89],
  [85.34, 88], [84.16, 87], [82.98, 86], [81.80, 85], [80.62, 84], [79.44, 83],
  [78.26, 82], [77.08, 81], [75.90, 80], [74.72, 79], [73.54, 78], [72.36, 77],
  [71.18, 76], [70.00, 75], [65.34, 74], [60.67, 73], [56.01, 72], [51.34, 71],
  [46.67, 70], [42.01, 69], [37.34, 68], [32.68, 67], [28.01, 66], [23.35, 65],
  [18.68, 64], [14.01, 63], [9.35, 62], [4.68, 61], [0.00, 60]
];

function transmuteGrade(initial) {
  const row = TRANSMUTATION_TABLE.find(([lowest]) => initial >= lowest);
  return row ? row[1] : 60;
}
const GROUP_WEIGHTS = { ww: 20, pt: 50, qa: 30 }; // core academic subjects
const GROUP_NAMES = { ww: 'Written Works', pt: 'Performance Tasks', qa: 'Examinations' };
// Research uses its own grading: Written Works 40% + Performance Tasks 60%, and no Examinations column
const isResearch = subject => /^research(\s+\d+)?$/.test(String(subject || '').trim().toLowerCase());
const defaultWeights = subject => isResearch(subject) ? { ww: 40, pt: 60, qa: 0 } : { ...GROUP_WEIGHTS };
// The percentage of each component for a section + subject: what the teacher saved, or the default (20/50/30; Research 40/60/0)
function getGroupWeights(subject, section = state.selectedClass) {
  const saved = state.hpsConfig[section] && state.hpsConfig[section][subject];
  const w = saved && saved.weights;
  if (w && ['ww', 'pt', 'qa'].every(k => Number.isFinite(Number(w[k])))) return { ww: Number(w.ww), pt: Number(w.pt), qa: Number(w.qa) };
  return defaultWeights(subject);
}
const QA_LABELS = ['ST1', 'ST2', 'TE']; // the three examinations, in order
function qaLabel(cfg, i) { return (cfg && cfg.qaLabels && cfg.qaLabels[i]) || QA_LABELS[i] || ('EX' + (i + 1)); }
const MAX_ACTIVITIES = { ww: 15, pt: 15, qa: 3 }; // Examinations are fixed: ST1, ST2 and TE

const fmtNum = n => Number(Number(n).toFixed(2));
const hpsSum = arr => arr.reduce((a, b) => a + b, 0);
const isTeacherUser = () => !!state.currentUser && state.currentUser.role === 'teacher';

// The highest possible scores (one per activity column) for a section + subject
function getHpsConfig(section, subject) {
  const saved = state.hpsConfig[section] && state.hpsConfig[section][subject];
  return saved || { ww: [...HPS.ww], pt: [...HPS.pt], qa: [...HPS.qa] };
}

function ensureHpsConfig(section, subject) {
  if (!state.hpsConfig[section]) state.hpsConfig[section] = {};
  if (!state.hpsConfig[section][subject]) {
    state.hpsConfig[section][subject] = { ww: [...HPS.ww], pt: [...HPS.pt], qa: [...HPS.qa] };
  }
  return state.hpsConfig[section][subject];
}

// A student's scores, always the same number of columns as the section's config (missing = 0)
function getStudentScores(student, section, subject) {
  const cfg = getHpsConfig(section, subject);
  const raw = (student.scores && student.scores[subject]) || {};
  const out = {};
  ['ww', 'pt', 'qa'].forEach(k => {
    out[k] = cfg[k].map((_, i) => Number((raw[k] || [])[i]) || 0);
  });
  return out;
}

// Makes every student's saved scores match the section's current number of columns
function syncScoresToConfig(section, subject) {
  (state.classesData[section] || []).forEach(st => {
    st.scores = st.scores || {};
    st.scores[subject] = getStudentScores(st, section, subject);
  });
}

// Totals, initial grade (not transmuted), term grade (transmuted) and descriptor
// DepEd flow: Total -> PS (Percentage Score) -> WS (Weighted Score) -> Initial Grade -> Term Grade (transmuted)
function computeGrades(scores, cfg, subject) {
  const weights = getGroupWeights(subject);
  const totals = {}, ps = {}, ws = {};
  ['ww', 'pt', 'qa'].forEach(k => {
    totals[k] = scores[k].reduce((a, b) => a + b, 0);
    const hpsTotal = hpsSum(cfg[k]);
    ps[k] = hpsTotal > 0 ? Math.round((totals[k] / hpsTotal) * 10000) / 100 : 0; // PS = total / highest possible x 100
    ws[k] = Math.round(ps[k] * weights[k]) / 100;                          // WS = PS x weight
  });
  const initial = Math.round((ws.ww + ws.pt + ws.qa) * 100) / 100;               // Initial Grade = WW WS + PT WS + Examinations WS
  const term = transmuteGrade(initial);
  return { totals, ps, ws, initial, term, descriptor: getDescriptor(term) };
}

// Separate Male and Female students, each sorted in alphabetical order (A-Z) by Surname/Name
function getGroupedAndSortedRoster(roster) {
  const males = roster
    .filter(s => (s.sex || 'Male').toLowerCase() === 'male')
    .sort((a, b) => a.name.localeCompare(b.name));

  const females = roster
    .filter(s => (s.sex || 'Male').toLowerCase() === 'female')
    .sort((a, b) => a.name.localeCompare(b.name));

  return { males, females };
}

// ===== ONLINE STORAGE (Firebase Firestore) =====
// Everything the site saves (accounts, grades, announcements, presentations, pictures) is kept online, so a change
// made on one device shows up on every other device.
// Paste YOUR project's settings below: Firebase console > Project settings > General > Your apps > Web app.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAqA5abbjBOvRGtgipYmFg5WaG1LmYE4AA",
  authDomain: "ginto-edutrack-88beb.firebaseapp.com",
  projectId: "ginto-edutrack-88beb",
  appId: "1:957279787323:web:cdf5f67c704ba97bbc3f1e"
};
const MAX_FILE_BYTES = 3 * 1024 * 1024; // 3 MB per stored presentation file
const BLOB_CHUNK = 700000;              // a file is saved in pieces of this many characters (one online document holds < 1 MB)

let db = null;
let authReady = null;

function initCloud() {
  if (!window.firebase || !FIREBASE_CONFIG.apiKey || FIREBASE_CONFIG.apiKey.startsWith('PASTE')) return false;
  firebase.initializeApp(FIREBASE_CONFIG);
  db = firebase.firestore();
  authReady = firebase.auth().signInAnonymously();
  return true;
}

// Document ids (names are lower-cased so "Cruz, Ana" and "cruz, ana" are the same person)
const userKey = name => encodeURIComponent(String(name).trim().toLowerCase()).replace(/~/g, '%7E');
const docKey = (...parts) => parts.map(p => encodeURIComponent(String(p)).replace(/~/g, '%7E')).join('~');

// Passwords and LRNs are never stored as typed; only a one-way hash is kept online
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
const hashPassword = (name, password) => sha256Hex('ginto-pw|' + userKey(name) + '|' + password);
const hashLrn = lrn => sha256Hex('ginto-lrn|' + lrn);

// --- accounts (one document per person; looked up by name when logging in) ---
const userCache = {};

async function fetchUser(name) {
  const key = userKey(name);
  const snap = await db.collection('users').doc(key).get();
  if (snap.exists) {
    userCache[key] = snap.data();
    return userCache[key];
  }
  delete userCache[key];
  return null;
}

async function loadAvatar(key) {
  try {
    const snap = await db.collection('avatars').doc(key).get();
    return snap.exists && snap.data().data ? snap.data().data : DEFAULT_AVATAR;
  } catch (err) {
    return DEFAULT_AVATAR;
  }
}

function blankScores() {
  const scores = {};
  SUBJECTS.forEach(sub => {
    scores[sub] = { ww: [0, 0, 0, 0, 0], pt: [0, 0, 0], qa: [0, 0, 0] };
  });
  return scores;
}

// --- big files (presentations, announcement attachments), saved online in pieces ---
const blobCache = {};

async function saveBlob(dataUrl) {
  const id = 'b' + Date.now() + Math.random().toString(36).slice(2, 8);
  const parts = Math.ceil(dataUrl.length / BLOB_CHUNK);
  const batch = db.batch();
  for (let i = 0; i < parts; i++) {
    batch.set(db.collection('blobs').doc(id + '_' + String(i).padStart(3, '0')), {
      blob: id, i, data: dataUrl.slice(i * BLOB_CHUNK, (i + 1) * BLOB_CHUNK)
    });
  }
  await batch.commit();
  return { id, parts };
}

async function loadBlob(id, parts) {
  const snaps = await Promise.all(Array.from({ length: parts }, (_, i) =>
    db.collection('blobs').doc(id + '_' + String(i).padStart(3, '0')).get()));
  return snaps.map(s => s.data().data).join('');
}

async function getBlobData(id, parts) {
  if (!blobCache[id]) blobCache[id] = await loadBlob(id, parts);
  return blobCache[id];
}

function deleteBlob(id, parts) {
  if (!db || !id) return;
  const batch = db.batch();
  for (let i = 0; i < (parts || 1); i++) batch.delete(db.collection('blobs').doc(id + '_' + String(i).padStart(3, '0')));
  batch.commit().catch(() => {});
}

async function triggerDownload(dataUrl, filename) {
  const blob = await (await fetch(dataUrl)).blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// --- saving: every call to saveAll() sends only what changed since the last save ---
const synced = {
  announcements: new Map(), presentations: new Map(), notifications: new Map(), hps: new Map(), students: new Map()
};
let unsubscribers = [];
let renderPending = false;
let deferredSnaps = {};
let lastSaveOps = 0;
let saveErrorShown = false;

const plain = obj => JSON.parse(JSON.stringify(obj));

// JSON text with sorted keys, so two copies of the same data always compare equal
function stable(value) {
  return JSON.stringify(value, (k, v) => (v && typeof v === 'object' && !Array.isArray(v))
    ? Object.keys(v).sort().reduce((o, key) => { o[key] = v[key]; return o; }, {})
    : v);
}

function studentDoc(section, st) {
  return { id: st.id, name: st.name, nameKey: userKey(st.name), sex: st.sex || 'Male', section, scores: plain(st.scores || {}) };
}

function studentFingerprint(doc) {
  const base = { ...doc };
  delete base.scores;
  const subs = {};
  Object.keys(doc.scores).forEach(s => { subs[s] = stable(doc.scores[s]); });
  return { base: stable(base), subs };
}

function buildDocs() {
  const want = { announcements: new Map(), presentations: new Map(), notifications: new Map(), hps: new Map(), students: new Map() };
  state.announcements.forEach(a => want.announcements.set(String(a.id), plain(a)));
  state.presentations.forEach(p => want.presentations.set(String(p.id), plain(p)));
  state.notifications.forEach(n => want.notifications.set(String(n.id), plain(n)));
  Object.keys(state.hpsConfig).forEach(sec => Object.keys(state.hpsConfig[sec] || {}).forEach(sub => {
    const c = state.hpsConfig[sec][sub];
    const doc = { section: sec, subject: sub, ww: [...c.ww], pt: [...c.pt], qa: [...c.qa] };
    if (c.qaLabels) doc.qaLabels = [...c.qaLabels];
    if (c.deleted && ['ww', 'pt', 'qa'].some(k => (c.deleted[k] || []).length)) doc.deleted = JSON.parse(JSON.stringify(c.deleted)); // columns that can still be restored
    if (c.weights) doc.weights = { ww: c.weights.ww, pt: c.weights.pt, qa: c.weights.qa };
    want.hps.set(docKey(sec, sub), doc);
  }));
  Object.keys(state.classesData).forEach(sec => (state.classesData[sec] || []).forEach(st => {
    want.students.set(docKey(sec, userKey(st.name)), studentDoc(sec, st));
  }));
  return want;
}

function reportSaveError(err) {
  console.error('Online save failed:', err);
  if (saveErrorShown) return;
  saveErrorShown = true;
  alert('Your last change could not be saved online. Please check the internet connection and try again.');
  setTimeout(() => { saveErrorShown = false; }, 5000);
}

function saveAll() {
  if (!db) return true;
  const want = buildDocs();
  const ops = [];

  ['announcements', 'presentations', 'notifications', 'hps'].forEach(c => {
    want[c].forEach((obj, id) => {
      const json = stable(obj);
      if (synced[c].get(id) !== json) {
        synced[c].set(id, json);
        ops.push({ type: 'set', ref: db.collection(c).doc(id), data: obj });
      }
    });
    Array.from(synced[c].keys()).forEach(id => {
      if (!want[c].has(id)) {
        synced[c].delete(id);
        ops.push({ type: 'delete', ref: db.collection(c).doc(id) });
      }
    });
  });

  // Students: only the subject whose scores changed is sent, so two teachers can grade the same student at once
  want.students.forEach((doc, id) => {
    const fp = studentFingerprint(doc);
    const old = synced.students.get(id);
    const ref = db.collection('students').doc(id);
    if (!old || old.base !== fp.base) {
      ops.push({ type: 'merge', ref, data: doc });
    } else {
      const changed = {};
      let any = false;
      Object.keys(doc.scores).forEach(s => {
        if (old.subs[s] !== fp.subs[s]) { changed[s] = doc.scores[s]; any = true; }
      });
      if (any) ops.push({ type: 'merge', ref, data: { scores: changed } });
    }
    synced.students.set(id, fp);
  });
  Array.from(synced.students.keys()).forEach(id => {
    if (!want.students.has(id)) {
      synced.students.delete(id);
      ops.push({ type: 'delete', ref: db.collection('students').doc(id) });
    }
  });

  lastSaveOps = ops.length;
  for (let i = 0; i < ops.length; i += 400) {
    const batch = db.batch();
    ops.slice(i, i + 400).forEach(op => {
      if (op.type === 'delete') batch.delete(op.ref);
      else if (op.type === 'merge') batch.set(op.ref, op.data, { merge: true });
      else batch.set(op.ref, op.data);
    });
    batch.commit().catch(reportSaveError);
  }
  return true;
}

// --- live updates: changes made on other devices arrive here ---
function setIfChanged(key, value) {
  const changed = stable(state[key]) !== stable(value);
  state[key] = value;
  return changed;
}

const newestFirst = (a, b) => b.id - a.id;

const snapshotHandlers = {
  announcements(snap) {
    const list = snap.docs.map(d => d.data()).sort(newestFirst);
    synced.announcements = new Map(list.map(a => [String(a.id), stable(plain(a))]));
    return setIfChanged('announcements', list);
  },
  presentations(snap) {
    const list = snap.docs.map(d => d.data()).sort(newestFirst);
    synced.presentations = new Map(list.map(p => [String(p.id), stable(plain(p))]));
    return setIfChanged('presentations', list);
  },
  notifications(snap) {
    const list = snap.docs.map(d => d.data()).sort(newestFirst);
    synced.notifications = new Map(list.map(n => [String(n.id), stable(plain(n))]));
    return setIfChanged('notifications', list);
  },
  hps(snap) {
    const cfg = {};
    synced.hps = new Map();
    snap.docs.forEach(d => {
      const x = d.data();
      const entry = { ww: x.ww, pt: x.pt, qa: x.qa };
      const doc = { section: x.section, subject: x.subject, ww: x.ww, pt: x.pt, qa: x.qa };
      if (x.weights) { entry.weights = x.weights; doc.weights = x.weights; }
      if (x.qaLabels) { entry.qaLabels = x.qaLabels; doc.qaLabels = x.qaLabels; }
      if (x.deleted) { entry.deleted = x.deleted; doc.deleted = x.deleted; }
      (cfg[x.section] = cfg[x.section] || {})[x.subject] = entry;
      synced.hps.set(docKey(x.section, x.subject), stable(doc));
    });
    return setIfChanged('hpsConfig', cfg);
  },
  students(snap) {
    const data = {};
    CLASSES.forEach(c => { data[c] = []; });
    synced.students = new Map();
    snap.docs.forEach(d => {
      const x = d.data();
      const st = { id: x.id, name: x.name, sex: x.sex || 'Male', scores: x.scores || {}, comments: x.comments || {} };
      (data[x.section] = data[x.section] || []).push(st);
      synced.students.set(docKey(x.section, userKey(x.name)), studentFingerprint(studentDoc(x.section, st)));
    });
    return setIfChanged('classesData', data);
  }
};

function onSnapshotFor(name, snap) {
  // a score is being typed right now: hold the update back so it cannot overwrite what is being typed
  if (saveTimer !== null && (name === 'students' || name === 'hps')) {
    deferredSnaps[name] = snap;
    return false;
  }
  return snapshotHandlers[name](snap);
}

function applyDeferredSnapshots() {
  const names = Object.keys(deferredSnaps);
  let changed = false;
  names.forEach(n => {
    const snap = deferredSnaps[n];
    delete deferredSnaps[n];
    if (lastSaveOps === 0 && snapshotHandlers[n](snap)) changed = true; // if we just saved, the next update already includes it
  });
  if (changed) renderFromRemote();
}

// Redraw after a change from another device, but never while someone is typing or has a window open
function renderFromRemote() {
  if (state.view !== 'dashboard' || !state.currentUser) return;
  const el = document.activeElement;
  const typing = el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && document.getElementById('app').contains(el);
  if (typing || state.editingAll || state.showUploadModal || state.showAnnouncementModal || state.activeTab === 'SETTINGS' || state.commentTarget != null || state.removeActivityGroup != null || state.restoreActivityGroup != null || state.showTrash) {
    renderPending = true;
    return;
  }
  render();
}

document.addEventListener('focusout', () => {
  setTimeout(() => { if (renderPending) renderFromRemote(); }, 300);
});

function stopListeners() {
  unsubscribers.forEach(u => { try { u(); } catch (err) { /* ignore */ } });
  unsubscribers = [];
}

function resetLocalData() {
  stopListeners();
  deferredSnaps = {};
  state.announcements = [];
  state.presentations = [];
  state.notifications = [];
  state.hpsConfig = {};
  state.classesData = {};
  CLASSES.forEach(c => { state.classesData[c] = []; });
  Object.keys(synced).forEach(k => { synced[k] = new Map(); });
}

// Starts the live connection for the logged-in person and waits until the first data has arrived
function startListeners() {
  stopListeners();
  const user = state.currentUser;
  const isTeacher = user.role === 'teacher';
  const newest = c => db.collection(c).orderBy('id', 'desc').limit(100);
  const sources = [
    ['announcements', isTeacher ? db.collection('announcements').where('author', '==', user.name) : newest('announcements')], // a teacher only loads their own
    ['notifications', newest('notifications')],
    ['presentations', isTeacher ? db.collection('presentations').where('author', '==', user.name) : newest('presentations')], // a teacher only loads their own
    ['students', isTeacher ? db.collection('students') : db.collection('students').where('nameKey', '==', userKey(user.name))],
    ['hps', isTeacher ? db.collection('hps') : db.collection('hps').where('section', '==', state.selectedClass)]
  ];
  let started = false;
  const firsts = sources.map(([name, query]) => new Promise(resolve => {
    let first = true;
    unsubscribers.push(query.onSnapshot(snap => {
      const changed = onSnapshotFor(name, snap);
      if (first) {
        first = false;
        resolve();
        if (started) renderFromRemote();
      } else if (changed) {
        renderFromRemote();
      }
    }, err => {
      console.error('Live update failed for ' + name, err);
      resolve();
    }));
  }));
  return Promise.race([Promise.all(firsts), new Promise(r => setTimeout(r, 8000))]).then(() => { started = true; });
}

// --- LOGIN SESSION (survives refresh, ends when the tab/browser is closed) ---
const SESSION_KEY = 'ginto_session';

function saveSession() {
  try {
    if (!state.currentUser) {
      sessionStorage.removeItem(SESSION_KEY);
      return;
    }
    // Avatar is NOT stored here (it can be large); it is re-read from its own key on restore
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({
      user: { name: state.currentUser.name, role: state.currentUser.role },
      selectedClass: state.selectedClass,
      activeSubject: state.activeSubject,
      activeTab: state.activeTab
    }));
  } catch (err) {
    console.error('Could not save session:', err);
  }
}

async function restoreSession() {
  let s = null;
  try {
    s = JSON.parse(sessionStorage.getItem(SESSION_KEY));
  } catch (err) {
    s = null;
  }
  if (!s || !s.user || !s.user.name) return;

  const role = s.user.role;
  const account = await fetchUser(s.user.name);
  if (!account || account.role !== role) return; // the account no longer exists

  const avatar = await loadAvatar(userKey(account.name));
  state.currentUser = { name: account.name, role, avatar };
  state.selectedClass = s.selectedClass || CLASSES[0];
  if (role === 'teacher') {
    const mine = getTeacherClasses(account.name);
    if (!mine.includes(state.selectedClass)) state.selectedClass = mine[0];
  }
  if (role !== 'teacher' && account.section) state.selectedClass = account.section;
  if (role === 'teacher') {
    const mine = getTeacherSubjects(account.name);
    state.activeSubject = mine.includes(s.activeSubject) ? s.activeSubject : mine[0];
  } else {
    const mine = getStudentSubjects(account.name);
    state.activeSubject = mine.includes(s.activeSubject) ? s.activeSubject : mine[0];
  }
  state.activeTab = (s.activeTab && s.activeTab !== 'SETTINGS') ? s.activeTab : 'HOME';
  state.view = 'dashboard';
  await startListeners();
}

// Escape user-typed text before putting it into innerHTML
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Application State
let state = {
  view: 'signup', // 'signup', 'login', or 'dashboard'
  activeTab: 'HOME',
  activeSubject: 'Physics',
  selectedClass: 'ACAD 12 - G',
  currentUser: null,
  errorMsg: '',
  successMsg: '',

  // Students appear here when they sign up (one list per section)
  classesData: {
    'ACAD 12 - G': [],
    'ACAD 12 - H': [],
    'ACAD 12 - I': []
  },

  // Highest possible scores / number of activity columns, per section and subject
  hpsConfig: {},

  notifications: [],

  announcements: [],

  presentations: [],

  editingAll: false,
  editingWeights: false,
  showUploadModal: false,
  showAnnouncementModal: false,
  showSettingsModal: false,
  commentTarget: null, // id of the student whose comment window is open (teachers only)
  showTrash: false,    // teacher's Trash window
  restoreActivityGroup: null, // same, for the "which deleted column to restore?" window
  removeActivityGroup: null, // 'ww' | 'pt' | 'qa' while the "which column to delete?" window is open (teachers only)
  trashItems: [],
  trashLoading: false,
  retrieveInfo: null,  // a deleted student who logged in again and can retrieve the account
  forgotRole: 'student'
};


function findTeacherAccount(name) {
  const account = userCache[userKey(name)];
  return account && account.role === 'teacher' ? account : undefined;
}

// The subjects a teacher handles: the ones ticked in Settings (older accounts keep the single subject chosen at sign-up)
function getTeacherSubjects(name) {
  const account = findTeacherAccount(name);
  if (account && Array.isArray(account.subjects) && account.subjects.length) return account.subjects;
  if (account && typeof account.subject === 'string' && account.subject.trim()) return [account.subject.trim()];
  return [SUBJECTS[0]];
}
function getTeacherSubject(name) { return getTeacherSubjects(name)[0]; }
function getUserSubjects(name) {
  const account = userCache[userKey(name)];
  return account && account.role === 'teacher' ? getTeacherSubjects(name) : getStudentSubjects(name);
}

// Turns what a teacher typed ("acad 12-g, ACAD 12 - H") into clean class names.
// A class that matches one of the known sections is saved under the standard spelling so it lines up with the students' section.
const classMatchKey = t => String(t).toLowerCase().replace(/[\s\-_]+/g, '');
function parseTeacherClasses(text) {
  const out = [];
  String(text).split(/[,;\n]+/).forEach(part => {
    const typed = part.trim().replace(/\s+/g, ' ');
    if (!typed) return;
    const known = CLASSES.find(c => classMatchKey(c) === classMatchKey(typed));
    const name = known || typed;
    if (!out.includes(name)) out.push(name);
  });
  return out;
}

// Subjects typed at sign-up. One of the four standard subjects typed in any capitals is saved with the standard spelling,
// so teachers' and students' records for it line up. Anything else is kept as typed.
const subjectMatchKey = t => String(t).toLowerCase().replace(/\s+/g, ' ').trim();
function canonicalSubject(text) {
  const typed = String(text).trim().replace(/\s+/g, ' ');
  return SUBJECTS.find(sub => subjectMatchKey(sub) === subjectMatchKey(typed)) || typed;
}
function parseSubjects(text) {
  const out = [];
  String(text).split(/[,;\n]+/).forEach(part => {
    const name = canonicalSubject(part);
    if (name && !out.some(x => subjectMatchKey(x) === subjectMatchKey(name))) out.push(name);
  });
  return out;
}

// The subjects a student takes (older student accounts that have none saved keep the four standard subjects)
function getStudentSubjects(name) {
  const account = userCache[userKey(name)];
  return account && account.role === 'student' && Array.isArray(account.subjects) && account.subjects.length ? account.subjects : SUBJECTS;
}

// The classes a teacher handles (older teacher accounts that have none saved keep access to every section)
function getTeacherClasses(name) {
  const account = findTeacherAccount(name);
  return account && Array.isArray(account.classes) && account.classes.length ? account.classes : [...CLASSES, DEFAULT_SECTION];
}

// (accounts now live online, one document per person; see fetchUser)

// Make sure every registered student appears in their section's roster




function render() {
  renderPending = false;
  const app = document.getElementById('app');
  if (state.view === 'signup') {
    app.innerHTML = renderSignupForm();
  } else if (state.view === 'login') {
    app.innerHTML = renderLoginForm();
  } else if (state.view === 'forgot') {
    app.innerHTML = renderForgotForm();
  } else if (state.view === 'retrieve') {
    app.innerHTML = renderRetrieveView();
  } else {
    app.innerHTML = renderDashboard();
  }
  hydrateAttachmentImages();
}

// --- SIGN UP FORM VIEW (Role & Section Selection present only here) ---
function renderSignupForm() {
  return `
    <div class="login-container">
      <div class="wrapper">
        <form onsubmit="handleSignup(event)">
          <h1>Sign Up</h1>
          <div class="subtitle">Guiguinto National Vocational High School</div>

          ${state.errorMsg ? `
            <div style="background: rgba(225, 29, 72, 0.2); border: 1px solid rgba(225, 29, 72, 0.5); color: #fecdd3; font-size: 11px; padding: 8px 12px; border-radius: 8px; margin-bottom: 15px; text-align: center; font-weight: 500;">
              <i class='bx bx-error-circle mr-1'></i> ${state.errorMsg}
            </div>
          ` : ''}

          ${state.successMsg ? `
            <div style="background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(16, 185, 129, 0.5); color: #d1fae5; font-size: 11px; padding: 8px 12px; border-radius: 8px; margin-bottom: 15px; text-align: center; font-weight: 500;">
              <i class='bx bx-check-circle mr-1'></i> ${state.successMsg}
            </div>
          ` : ''}

          <!-- Role Selector -->
          <div class="input-box">
            <select id="signupRole" onchange="toggleSignupRoleFields(this.value)">
              <option value="student">Student Account</option>
              <option value="teacher">Teacher Account</option>
            </select>
            <i class='bx bxs-user-badge'></i>
          </div>

          <!-- Name Input -->
          <div class="input-box">
            <input type="text" id="signupName" placeholder="Surname, First Name Middle Name" required>
            <i class='bx bxs-user'></i>
          </div>

          <!-- Student-specific: LRN & Sex -->
          <div id="studentFields">
            <div class="input-box">
              <input type="text" id="signupLrn" placeholder="LRN (exactly 12 digits)" required inputmode="numeric" minlength="12" maxlength="12" pattern="[0-9]{12}" title="The LRN must be exactly 12 digits" oninput="this.value = this.value.replace(/[^0-9]/g, '')">
              <i class='bx bx-id-card'></i>
            </div>
            <div class="input-box">
              <select id="signupSex" required>
                <option value="" disabled selected>Select Sex</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
              <i class='bx bx-male-female'></i>
            </div>
          </div>

          <!-- Teacher-specific: Email & Password -->
          <div id="teacherFields" style="display: none;">
            <div class="input-box">
              <input type="email" id="signupEmail" placeholder="Teacher Email Address">
              <i class='bx bxs-envelope'></i>
            </div>
            <div class="input-box">
              <input type="password" id="signupPass" placeholder="Password">
              <i class='bx bx-hide' onclick="togglePassword('signupPass', this)" title="Show password" style="cursor: pointer; user-select: none;"></i>
            </div>
          </div>

          <button type="submit" class="btn">Register Account</button>

          <p class="link">
            Already have an account? <a href="#" onclick="switchView('login')">Log In</a>
          </p>
        </form>
      </div>
    </div>
  `;
}

function toggleSignupRoleFields(role) {
  const studentFields = document.getElementById('studentFields');
  const teacherFields = document.getElementById('teacherFields');
  const sexSelect = document.getElementById('signupSex');
  const lrnInput = document.getElementById('signupLrn');

  if (role === 'teacher') {
    studentFields.style.display = 'none';
    teacherFields.style.display = 'block';
    document.getElementById('signupEmail').setAttribute('required', 'true');
    document.getElementById('signupPass').setAttribute('required', 'true');
    lrnInput.removeAttribute('required');
    lrnInput.value = '';
    if (sexSelect) sexSelect.removeAttribute('required');
  } else {
    studentFields.style.display = 'block';
    teacherFields.style.display = 'none';
    lrnInput.setAttribute('required', 'true');
    if (sexSelect) sexSelect.setAttribute('required', 'true');
    document.getElementById('signupEmail').removeAttribute('required');
    document.getElementById('signupPass').removeAttribute('required');
  }
}

async function handleSignup(e) {
  e.preventDefault();
  const btn = e.submitter;
  if (btn) { btn.disabled = true; btn.textContent = 'Please wait...'; }
  const fail = msg => { state.errorMsg = msg; render(); };

  try {
    const role = document.getElementById('signupRole').value;
    const name = document.getElementById('signupName').value.trim();
    const key = userKey(name);

    if (await fetchUser(name)) {
      return fail('An account with that name is already registered. Please log in.');
    }

    if (role === 'teacher') {
      const email = document.getElementById('signupEmail').value.trim();
      const password = document.getElementById('signupPass').value;

      if (!password.startsWith(TEACHER_PASSWORD_PREFIX) || password.length === TEACHER_PASSWORD_PREFIX.length) {
        return fail('Invalid teacher password. It must start with the teacher security code and an underscore, followed by your own chosen password.');
      }

      await db.collection('users').doc(key).set({
        name, role: 'teacher', email, passHash: await hashPassword(name, password)
      });
      state.successMsg = 'Teacher account registered successfully! Please log in.';
    } else {
      const lrn = document.getElementById('signupLrn').value.trim();
      const sex = document.getElementById('signupSex').value;
      const section = DEFAULT_SECTION; // set later in Settings

      if (!/^[0-9]{12}$/.test(lrn)) return fail('The LRN must be exactly 12 digits (numbers only).');
      if (!sex) return fail('Please select sex.');

      const lrnHash = await hashLrn(lrn);
      const taken = await db.collection('users').where('lrnHash', '==', lrnHash).limit(1).get();
      if (!taken.empty) return fail('That LRN is already registered. Please log in.');

      await db.collection('users').doc(key).set({ name, role: 'student', lrnHash, sex, section, subjects: [] });
      await db.collection('students').doc(docKey(section, key)).set({
        id: Date.now(), name, nameKey: key, sex, section, scores: blankScores()
      });
      state.successMsg = 'Student account registered successfully! Please log in.';
    }

    state.errorMsg = '';
    setTimeout(() => { switchView('login'); }, 1200);
    render();
  } catch (err) {
    console.error(err);
    fail('Could not reach the online database. Please check the internet connection and try again.');
  }
}

// --- LOGIN FORM VIEW (Name + Student LRN, or Name + Teacher Password) ---
function renderLoginForm() {
  return `
    <div class="login-container">
      <div class="wrapper">
        <form onsubmit="handleLogin(event)">
          <h1>Login</h1>
          <div class="subtitle">Guiguinto National Vocational High School</div>

          ${state.errorMsg ? `
            <div style="background: rgba(225, 29, 72, 0.2); border: 1px solid rgba(225, 29, 72, 0.5); color: #fecdd3; font-size: 11px; padding: 8px 12px; border-radius: 8px; margin-bottom: 15px; text-align: center; font-weight: 500;">
              <i class='bx bx-error-circle mr-1'></i> ${state.errorMsg}
            </div>
          ` : ''}

          ${state.successMsg ? `
            <div style="background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(16, 185, 129, 0.5); color: #d1fae5; font-size: 11px; padding: 8px 12px; border-radius: 8px; margin-bottom: 15px; text-align: center; font-weight: 500;">
              <i class='bx bx-check-circle mr-1'></i> ${state.successMsg}
            </div>
          ` : ''}

          <!-- Name Input -->
          <div class="input-box">
            <input type="text" id="loginName" placeholder="Enter Full Name (Surname First)" required>
            <i class='bx bxs-user'></i>
          </div>

          <!-- LRN or Teacher Code Input -->
          <div class="input-box">
            <input type="password" id="loginPass" placeholder="LRN or Password" required>
            <i class='bx bx-hide' onclick="togglePassword('loginPass', this)" title="Show password" style="cursor: pointer; user-select: none;"></i>
          </div>

          <button type="submit" class="btn">Log in</button>

          <p class="link" style="margin-top: 14px;">
            <a href="#" onclick="switchView('forgot'); return false;">Forgot password?</a>
          </p>
          <p class="link" style="margin-top: 8px;">
            Don't have an account? <a href="#" onclick="switchView('signup')">Sign Up</a>
          </p>
        </form>
      </div>
    </div>
  `;
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = e.submitter;
  if (btn) { btn.disabled = true; btn.textContent = 'Please wait...'; }
  const fail = msg => { state.currentUser = null; state.errorMsg = msg; render(); };

  const name = document.getElementById('loginName').value.trim();
  const passwordOrLrn = document.getElementById('loginPass').value.trim();

  try {
    const account = await fetchUser(name);

    // A registered teacher name, or a password carrying the teacher security code, means a teacher login
    if ((account && account.role === 'teacher') || passwordOrLrn.startsWith(TEACHER_PASSWORD_PREFIX)) {
      if (!account || account.role !== 'teacher') {
        return fail('No teacher account found for that name. Teachers must sign up first.');
      }
      // The password must be exactly the one chosen at sign-up
      if (await hashPassword(account.name, passwordOrLrn) !== account.passHash) {
        return fail('Access Denied: incorrect teacher password.');
      }
      state.currentUser = { name: account.name, role: 'teacher', avatar: await loadAvatar(userKey(account.name)) };
      state.selectedClass = getTeacherClasses(account.name)[0];
      state.activeSubject = getTeacherSubjects(account.name)[0];
    } else {
      // Student login checks Name and LRN
      if (!account) {
        // A student whose account was deleted (by themselves or a teacher) can still retrieve it within 30 days
        const deleted = await findDeletedAccount(name, passwordOrLrn);
        if (deleted) {
          state.retrieveInfo = { key: userKey(deleted.name), name: deleted.name, deletedAt: deleted.deletedAt, daysLeft: trashDaysLeft(deleted) };
          state.view = 'retrieve';
          state.errorMsg = '';
          state.successMsg = '';
          render();
          return;
        }
      }
      if (!account || account.role !== 'student' || account.lrnHash !== await hashLrn(passwordOrLrn)) {
        return fail('Invalid Student Name or LRN. Please sign up first if you haven’t registered.');
      }
      state.currentUser = { name: account.name, role: 'student', avatar: await loadAvatar(userKey(account.name)) };
      state.selectedClass = account.section; // Automatically loads their registered section
      state.activeSubject = getStudentSubjects(account.name)[0];
    }

    state.view = 'dashboard';
    state.activeTab = 'HOME';
    state.errorMsg = '';
    state.successMsg = '';
    saveSession();
    await startListeners();
    render();
    purgeExpiredTrash().catch(() => {}); // accounts that stayed in the trash for 30 days are deleted for good
  } catch (err) {
    console.error(err);
    fail('Could not reach the online database. Please check the internet connection and try again.');
  }
}

// Eye icon in a password box: show / hide what was typed
function togglePassword(inputId, icon) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const reveal = input.type === 'password';
  input.type = reveal ? 'text' : 'password';
  icon.className = reveal ? 'bx bx-show' : 'bx bx-hide';
  icon.title = reveal ? 'Hide password' : 'Show password';
}

function switchView(targetView) {
  state.view = targetView;
  state.errorMsg = '';
  state.successMsg = '';
  render();
}

function handleLogout() {
  flushPendingSave();
  state.currentUser = null;
  saveSession();
  resetLocalData();
  state.view = 'login';
  state.errorMsg = '';
  state.successMsg = '';
  state.editingAll = false;
  state.showUploadModal = false;
  state.showAnnouncementModal = false;
  state.showSettingsModal = false;
  settingsDraftReady = false;
  state.commentTarget = null;
  state.removeActivityGroup = null;
  state.restoreActivityGroup = null;
  state.showTrash = false;
  state.trashItems = [];
  state.retrieveInfo = null;
  state.activeTab = 'HOME';
  settingsCancelPending();
  render();
}

// Profile picture upload handlers
function triggerAvatarUpload() {
  const fileInput = document.getElementById('avatarFileInput');
  if (fileInput) fileInput.click();
}

// Profile pictures are shrunk to a small square-ish JPEG before they are saved online
function resizeImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Not a readable image')); };
    img.src = url;
  });
}

async function handleAvatarChange(event) {
  const file = event.target.files[0];
  if (!file || !state.currentUser) return;
  try {
    const newAvatarUrl = await resizeImageToDataUrl(file);
    await db.collection('avatars').doc(userKey(state.currentUser.name)).set({ data: newAvatarUrl });
    state.currentUser.avatar = newAvatarUrl;
  } catch (err) {
    console.error(err);
    alert('Sorry, your new picture could not be saved. Please try a different image and check the internet connection.');
  }
  render();
}

// --- PRESENTATION & UPLOAD HANDLERS ---
function toggleUploadModal(show) {
  state.showUploadModal = show;
  render();
}

async function handlePresentationUpload(event) {
  event.preventDefault();
  const titleInput = document.getElementById('presentationTitle').value.trim();
  const fileInput = document.getElementById('presentationFile');

  if (!titleInput || fileInput.files.length === 0) return;

  const file = fileInput.files[0];

  const deck = {
    id: Date.now(),
    subject: state.activeSubject,
    subjects: getTeacherSubjects(state.currentUser.name),
    // keep the title as typed; if it has no extension, use the uploaded file's own extension (whatever the file type is)
    title: /\.[A-Za-z0-9]{1,8}$/.test(titleInput) ? titleInput : titleInput + ((file.name.match(/\.[A-Za-z0-9]{1,8}$/) || [''])[0]),
    author: state.currentUser.name,
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    size: (file.size / (1024 * 1024)).toFixed(1) + ' MB'
  };

  const finish = fileBlob => {
    if (fileBlob) deck.fileBlob = fileBlob; // where the file is kept online
    state.presentations.unshift(deck);
    state.notifications.unshift({
      id: deck.id,
      text: `${state.currentUser.name} has uploaded a presentation`,
      date: deck.date
    });
    state.showUploadModal = false;
    saveAll();
    render();
  };

  if (file.size > MAX_FILE_BYTES) {
    alert('This file is over 3 MB, so only the listing will be saved, not the file itself.');
    finish(null);
    return;
  }

  const btn = event.submitter;
  if (btn) { btn.disabled = true; btn.textContent = 'Uploading...'; }
  try {
    finish(await saveBlob(await readFileAsDataURL(file)));
  } catch (err) {
    console.error(err);
    alert('The file could not be uploaded, so only the listing was saved.');
    finish(null);
  }
}

async function downloadPresentation(id) {
  const p = state.presentations.find(x => x.id === id);

  // Real file saved online
  if (p && p.fileBlob) {
    try {
      await triggerDownload(await loadBlob(p.fileBlob.id, p.fileBlob.parts), p.title);
    } catch (err) {
      console.error(err);
      alert('Sorry, the file could not be downloaded. Please check the internet connection and try again.');
    }
    return;
  }

  // No stored file (e.g. the sample deck): placeholder download
  const title = p ? p.title : 'presentation';
  const fileContent = `Guiguinto National Vocational High School - GINTO EduTrack\nPresentation Deck: ${title}\nDownloaded successfully.`;
  const blob = new Blob([fileContent], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = /\.[A-Za-z0-9]{1,8}$/.test(title) ? title : title + '.pptx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// --- DASHBOARD VIEW ---
function renderDashboard() {
  const isTeacher = state.currentUser.role === 'teacher';

  return `
    <div class="dashboard-root flex flex-col md:flex-row h-[100dvh] bg-slate-100 w-full overflow-hidden">
      
      <!-- SIDEBAR NAVIGATION -->
      <aside class="w-full md:w-64 max-h-[45vh] md:max-h-none overflow-y-auto bg-[#701c1c] text-white flex-shrink-0 flex flex-col justify-between sidebar-container shadow-xl no-print">
        <div>
          <div class="p-4 border-b border-[#5a1616] flex items-center gap-3 bg-[#3d0e0e]">
            <img src="${SCHOOL_LOGO}" alt="Guiguinto National Vocational High School logo" class="w-11 h-11 rounded-full object-contain bg-white flex-shrink-0" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">
            <div style="display: none;" class="w-11 h-11 rounded-full bg-amber-500 text-slate-950 items-center justify-center font-black text-xs flex-shrink-0">GN</div>
            <div class="leading-tight">
              <h1 class="text-xs font-black text-amber-400">Guiguinto National Vocational High School</h1>
            </div>
          </div>

          <!-- User Profile & Avatar Upload Section -->
          <div class="p-4 text-center border-b border-[#5a1616] bg-[#701c1c]/50">
            <div class="relative inline-block group cursor-pointer mx-auto mb-2" onclick="triggerAvatarUpload()" title="Click to change profile picture">
              <img src="${state.currentUser.avatar}" class="w-16 h-16 rounded-full object-cover border-2 border-amber-400 shadow group-hover:opacity-80 transition">
              <div class="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition text-[10px] text-amber-300 font-bold">
                Edit
              </div>
            </div>
            <input type="file" id="avatarFileInput" accept="image/*" class="hidden" onchange="handleAvatarChange(event)">

            <div class="text-xs font-bold text-amber-300 break-words">${escapeHtml(state.currentUser.name)}</div>
            <div class="text-[10px] text-slate-400 uppercase mt-0.5">Role: <span class="text-white font-bold">${state.currentUser.role}</span></div>
            <div class="text-[10px] text-amber-400 font-bold uppercase mt-1">Section: ${state.selectedClass}</div>
            ${(() => {
              const acc = userCache[userKey(state.currentUser.name)] || {};
              return (acc.grade ? `<div class="text-[10px] text-slate-300 font-bold uppercase mt-0.5">${escapeHtml(acc.grade)}${Array.isArray(acc.clusters) && acc.clusters.length ? ' &bull; ' + escapeHtml(acc.clusters.join(', ')) : ''}</div>` : '') +
                (isTeacher ? `<div class="text-[10px] text-rose-300 font-bold uppercase mt-0.5">Subject: ${escapeHtml(state.activeSubject)}</div>` : '');
            })()}
          </div>

          <nav class="p-3 space-y-1">
            <button onclick="setActiveTab('HOME')" class="w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${state.activeTab === 'HOME' ? 'bg-amber-500 text-slate-950 shadow' : 'hover:bg-[#5a1616] text-slate-300'}">
              <i class="fa-solid fa-house w-4"></i> HOME
            </button>
            <button onclick="setActiveTab('RECORD')" class="w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${state.activeTab === 'RECORD' ? 'bg-amber-500 text-slate-950 shadow' : 'hover:bg-[#5a1616] text-slate-300'}">
              <i class="fa-solid fa-table-list w-4"></i> RECORD
            </button>
            <button onclick="setActiveTab('PRESENTATIONS')" class="w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${state.activeTab === 'PRESENTATIONS' ? 'bg-amber-500 text-slate-950 shadow' : 'hover:bg-[#5a1616] text-slate-300'}">
              <i class="fa-solid fa-file-powerpoint w-4"></i> PRESENTATIONS
            </button>
            <button onclick="setActiveTab('ANNOUNCEMENTS')" class="w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${state.activeTab === 'ANNOUNCEMENTS' ? 'bg-amber-500 text-slate-950 shadow' : 'hover:bg-[#5a1616] text-slate-300'}">
              <i class="fa-solid fa-bullhorn w-4"></i> ANNOUNCEMENTS
            </button>
            <button onclick="setActiveTab('PRINT')" class="w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${state.activeTab === 'PRINT' ? 'bg-amber-500 text-slate-950 shadow' : 'hover:bg-[#5a1616] text-slate-300'}">
              <i class="fa-solid fa-print w-4"></i> PRINT REPORT
            </button>
            ${state.currentUser.role === 'teacher' ? `
            <button onclick="setActiveTab('PRINTABLE')" class="w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${state.activeTab === 'PRINTABLE' ? 'bg-amber-500 text-slate-950 shadow' : 'hover:bg-[#5a1616] text-slate-300'}">
              <i class="fa-solid fa-file-lines w-4"></i> PRINTABLE RECORD
            </button>` : ''}
          </nav>
        </div>

        <div class="p-3 border-t border-[#5a1616] space-y-2">
          <button onclick="openSettings()" class="w-full ${state.activeTab === 'SETTINGS' ? 'bg-amber-500 text-slate-950 border border-amber-500' : 'bg-[#5a1616] hover:bg-[#4a1010] border border-[#8a2a2a] text-amber-300'} text-xs font-bold py-2 rounded-lg transition flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-gear"></i> Settings
          </button>
          <button onclick="handleLogout()" class="w-full bg-rose-900/50 hover:bg-rose-900 text-rose-200 text-xs font-bold py-2 rounded-lg transition flex items-center justify-center gap-1.5">
            <i class="fa-solid fa-right-from-bracket"></i> Sign Out
          </button>
        </div>
      </aside>

      <!-- MAIN CONTENT WORKSPACE -->
      <div class="flex-grow flex flex-col min-w-0 min-h-0 w-full overflow-hidden">
        <header class="no-print bg-[#701c1c] text-white p-4 shadow-md flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-sm md:text-base font-black uppercase text-amber-400 tracking-wider">
            ${state.activeTab}${['RECORD', 'PRINT', 'PRINTABLE'].includes(state.activeTab) ? ' &bull; ' + state.activeSubject : ''}
          </h2>

          ${(state.activeTab === 'RECORD' || (state.activeTab === 'PRINT' && !isTeacher)) ? `
          <div class="flex flex-wrap items-center gap-2 text-xs">
            ${isTeacher ? `
              <select onchange="selectClass(this.value)" class="bg-[#5a1616] text-white border border-[#8a2a2a] text-xs font-bold rounded px-2.5 py-1">
                ${getTeacherClasses(state.currentUser.name).map(cls => `<option value="${escapeHtml(cls)}" ${state.selectedClass === cls ? 'selected' : ''}>${escapeHtml(cls)}</option>`).join('')}
              </select>
            ` : `
              <span class="bg-[#5a1616] text-amber-300 border border-[#8a2a2a] px-2.5 py-1 rounded font-bold text-[11px]">Section: ${state.selectedClass}</span>
            `}

            ${isTeacher && getUserSubjects(state.currentUser.name).length < 2 ? `
              <span class="bg-[#5a1616] text-amber-300 border border-[#8a2a2a] px-2.5 py-1 rounded font-bold text-[11px]">Subject: ${escapeHtml(state.activeSubject)}</span>
            ` : `
              <select onchange="selectSubject(this.value)" class="bg-[#5a1616] text-white border border-[#8a2a2a] text-xs font-bold rounded px-2.5 py-1">
                ${getUserSubjects(state.currentUser.name).map(sub => `<option value="${escapeHtml(sub)}" ${state.activeSubject === sub ? 'selected' : ''}>${escapeHtml(sub)}</option>`).join('')}
              </select>
            `}
          </div>
          ` : ''}
        </header>

        <main class="main-content p-4 md:p-6 flex-grow min-h-0 overflow-auto bg-slate-100 text-slate-900 w-full">
          ${state.activeTab === 'HOME' ? renderHomeTab() : ''}
          ${state.activeTab === 'RECORD' ? renderRecordTab() : ''}
          ${state.activeTab === 'PRESENTATIONS' ? renderPresentationsTab() : ''}
          ${state.activeTab === 'ANNOUNCEMENTS' ? renderAnnouncementsTab() : ''}
          ${state.activeTab === 'PRINT' ? renderPrintTab() : ''}
          ${state.activeTab === 'PRINTABLE' && state.currentUser.role === 'teacher' ? renderPrintableRecordTab() : ''}
          ${state.activeTab === 'SETTINGS' ? renderSettingsTab() : ''}
        </main>
      </div>
    </div>
  `;
}

// Notifications are general: everyone sees the same feed.
// Announcement notifications show only the announcement's title, never who posted it.
function canSeeAnnouncement(a) {
  const user = state.currentUser;
  if (!user) return false;
  if (user.role === 'teacher') return userKey(a.author || '') === userKey(user.name);
  // students: the announcement carries the subjects of the teacher who posted it (older announcements have none, so they stay hidden)
  const acc = userCache[userKey(user.name)] || {};
  const mine = (Array.isArray(acc.subjects) ? acc.subjects : []).map(subjectMatchKey); // only the subjects the student ticked in Settings
  return Array.isArray(a.subjects) && a.subjects.some(sub => mine.includes(subjectMatchKey(sub)));
}
function canSeePresentationNote(p) {
  const user = state.currentUser;
  if (!user) return false;
  if (user.role === 'teacher') return userKey(p.author || '') === userKey(user.name);
  const acc = userCache[userKey(user.name)] || {};
  const mine = (Array.isArray(acc.subjects) ? acc.subjects : []).map(subjectMatchKey);
  // the deck carries the subjects of the teacher who uploaded it (older decks only have one subject)
  const deckSubjects = Array.isArray(p.subjects) && p.subjects.length ? p.subjects : (p.subject ? [p.subject] : []);
  return deckSubjects.some(sub => mine.includes(subjectMatchKey(sub)));
}
function getVisibleAnnouncements() {
  return state.announcements.filter(canSeeAnnouncement);
}

function getVisibleNotifications() {
  // The feed only holds two kinds of notes: presentation uploads (shown to everyone) and announcements (shown only when
  // the announcement itself is visible to this person). Anything else, such as another teacher's announcement, is dropped.
  const visibleIds = new Set(getVisibleAnnouncements().map(a => a.id));
  // Presentation notes follow the same rule: a teacher sees only their own uploads, a student only uploads for their own subjects
  const visiblePresentationIds = new Set(state.presentations.filter(canSeePresentationNote).map(p => p.id));
  const me = state.currentUser;
  const forMe = n => n.kind === 'reply'
    ? (me.role === 'teacher' && userKey(n.toTeacher || '') === userKey(me.name)) // a student's reply to a comment: only that teacher sees it
    : n.kind === 'comment'
      ? (me.role === 'student' && userKey(n.student || '') === userKey(me.name) && (!n.section || n.section === state.selectedClass)) // a teacher's comment: only that student sees it
      : (visiblePresentationIds.has(n.id) || visibleIds.has(n.id));
  const stored = state.notifications.filter(forMe);
  // Comments written before notifications existed have no stored note: show them in the student's feed too
  if (me && me.role === 'student') {
    const mine = (state.classesData[state.selectedClass] || []).find(st => userKey(st.name) === userKey(me.name));
    const have = new Set(stored.filter(n => n.kind === 'comment').map(n => n.subject));
    getAllComments(mine, null).forEach(c => {
      if (have.has(c.subject)) return;
      const t = String(c.text || '');
      stored.push({
        id: 0, kind: 'comment', subject: c.subject, student: me.name, section: state.selectedClass, date: c.date || '',
        text: (c.author || 'Your teacher') + ' commented on your record (' + c.subject + '): "' + (t.length > 120 ? t.slice(0, 120) + '...' : t) + '"'
      });
    });
  }
  return stored.map(n => {
    const text = String(n.text);
    if (/^An announcement has been (made|posted)/.test(text)) {
      const a = state.announcements.find(x => x.id === n.id);
      return { ...n, isAnnouncement: true, announcementId: a ? a.id : null, text: a ? 'New Announcement: ' + a.title : 'A new announcement has been posted' };
    }
    if (/^New Announcement: /.test(text)) {
      const a = state.announcements.find(x => x.id === n.id);
      return { ...n, isAnnouncement: true, announcementId: a ? a.id : null };
    }
    // older presentation notifications said "...uploaded a presentation on <subject>"; presentations are general now
    if (/ has uploaded a presentation on .+$/.test(text)) {
      return { ...n, text: text.replace(/ has uploaded a presentation on .+$/, ' has uploaded a presentation') };
    }
    return n;
  });
}

function renderHomeTab() {
  return `
    <div class="w-full max-w-4xl mx-auto space-y-4">
      <div class="bg-[#701c1c] text-white p-3 font-bold text-sm rounded-t-xl uppercase tracking-wider flex items-center gap-2">
        <i class="fa-solid fa-bell text-amber-400"></i> Notifications Feed
      </div>
      <div class="space-y-3 w-full">
        ${getVisibleNotifications().map(n => n.kind === 'reply' ? renderReplyNote(n) : n.kind === 'comment' ? renderCommentNote(n) : n.isAnnouncement ? `
          <div onclick="openAnnouncement(${n.announcementId === null ? 'null' : n.announcementId})" class="cursor-pointer bg-white hover:bg-rose-50 hover:border-[#701c1c] transition border border-slate-300 p-4 rounded-xl text-xs font-bold text-slate-800 shadow-sm w-full" title="Click to see the full announcement">
            <p class="text-sm break-words"><i class="fa-solid fa-bullhorn text-amber-500 mr-1.5"></i>${escapeHtml(n.text)}</p>
            <div class="flex items-center justify-between mt-1">
              <span class="text-[10px] text-slate-400 font-normal">[${n.date}]</span>
              <span class="text-[10px] text-[#701c1c] font-bold">View details <i class="fa-solid fa-arrow-right"></i></span>
            </div>
          </div>
        ` : `
          <div class="bg-white border border-slate-300 p-4 rounded-xl text-xs font-bold text-slate-800 shadow-sm w-full">
            <p class="text-sm break-words">${escapeHtml(n.text)}</p>
            <span class="text-[10px] text-slate-400 font-normal mt-1 block">[${n.date}]</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// ===== TEACHER COMMENTS (one note per learner per subject, shown to the learner/parent on their record) =====
const commentKey = subject => encodeURIComponent(String(subject)).replace(/\./g, '%2E');
function getStudentComment(student, subject) {
  return (student && student.comments && student.comments[commentKey(subject)]) || null;
}

function openComment(studentId) {
  if (!isTeacherUser()) return;
  state.commentTarget = studentId;
  render();
  setTimeout(() => { const el = document.getElementById('commentText'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 30);
}

function closeComment() {
  state.commentTarget = null;
  render();
}

function renderCommentModal() {
  const student = (state.classesData[state.selectedClass] || []).find(st => st.id === state.commentTarget);
  if (!student) return '';
  const existing = getStudentComment(student, state.activeSubject);
  return `
    <div class="no-print fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        <div class="bg-[#701c1c] text-white px-5 py-3">
          <h3 class="text-sm font-black uppercase tracking-wider text-amber-400"><i class="fa-solid fa-comment mr-2"></i>Comment on Record</h3>
          <p class="text-[11px] text-amber-100 mt-0.5">${escapeHtml(student.name)} &bull; ${escapeHtml(state.activeSubject)} &bull; ${escapeHtml(state.selectedClass)}</p>
        </div>
        <div class="p-5 space-y-3">
          <p class="text-[11px] text-slate-500">Use this to tell the learner and parent about a missed activity or a missing requirement. They can read it on their record.</p>
          <textarea id="commentText" rows="5" maxlength="600" placeholder="e.g., Missing Performance Task 2. Please submit by Friday." class="w-full border border-slate-300 rounded-lg p-2.5 text-xs outline-none focus:border-[#701c1c]">${escapeHtml(existing ? existing.text : '')}</textarea>
          ${existing ? `<p class="text-[10px] text-slate-400">Last updated ${escapeHtml(existing.date || '')}</p>` : ''}
          ${existing && Array.isArray(existing.replies) && existing.replies.length ? `
            <div class="bg-emerald-50 border border-emerald-200 rounded-lg p-3 space-y-2">
              <div class="text-[10px] font-black uppercase text-emerald-700"><i class="fa-solid fa-reply mr-1"></i>Replies from ${escapeHtml(student.name)}</div>
              ${existing.replies.map(r => `
                <div><p class="text-xs text-slate-800 whitespace-pre-wrap break-words">${escapeHtml(r.text)}</p><p class="text-[10px] text-slate-500">${escapeHtml(r.date || '')}</p></div>`).join('')}
            </div>` : ''}
          <div class="flex items-center justify-end gap-2 pt-2 border-t">
            ${existing ? `<button type="button" onclick="deleteComment()" class="mr-auto text-rose-600 hover:bg-rose-50 border border-rose-300 px-3 py-2 rounded-lg text-xs font-bold"><i class="fa-solid fa-trash mr-1"></i>Delete Comment</button>` : ''}
            <button type="button" onclick="closeComment()" class="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-xs font-bold">Cancel</button>
            <button type="button" onclick="saveComment()" class="bg-[#701c1c] hover:bg-[#521313] text-white px-4 py-2 rounded-lg text-xs font-bold shadow">Save Comment</button>
          </div>
        </div>
      </div>
    </div>`;
}

// Writes straight to that learner's record online, so it never touches the scores
async function writeComment(student, entry) {
  const key = commentKey(state.activeSubject);
  if (entry === null) {
    // the comment is going: the student's replies to it (and their notifications) go with it
    const me = state.currentUser.name, subject = state.activeSubject, section = state.selectedClass;
    await removeReplyNotes(n => userKey(n.student || '') === userKey(student.name) && n.subject === subject && n.section === section && userKey(n.toTeacher || '') === userKey(me));
    // ...and so is the notification the student got about the comment
    await removeNotes('comment', n => userKey(n.student || '') === userKey(student.name) && n.subject === subject && n.section === section && userKey(n.fromTeacher || '') === userKey(me));
  }
  const ref = db.collection('students').doc(docKey(state.selectedClass, userKey(student.name)));
  await ref.set({ comments: { [key]: entry === null ? firebase.firestore.FieldValue.delete() : entry } }, { merge: true });
  student.comments = { ...(student.comments || {}) };
  if (entry === null) delete student.comments[key]; else student.comments[key] = { ...(student.comments[key] || {}), ...entry };
}

async function saveComment() {
  if (!isTeacherUser()) return;
  const student = (state.classesData[state.selectedClass] || []).find(st => st.id === state.commentTarget);
  const el = document.getElementById('commentText');
  if (!student || !el) return;
  const text = el.value.trim();
  try {
    if (!text) {
      await writeComment(student, null); // an empty box removes the comment
    } else {
      const prev = getStudentComment(student, state.activeSubject); // read before writeComment updates it
      const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      await writeComment(student, {
        text,
        subject: state.activeSubject,
        author: state.currentUser.name,
        date
      });
      // New or edited comment: tell the student on their Home notifications feed
      if (!prev || prev.text !== text) {
        try { await notifyStudentOfComment(student, text, date); }
        catch (err) { console.error('Comment saved, but the student notification failed:', err); }
      }
    }
    state.commentTarget = null;
    render();
  } catch (err) {
    console.error(err);
    alert('The comment could not be saved. Please check the internet connection and try again.');
  }
}

async function deleteComment() {
  if (!isTeacherUser()) return;
  const student = (state.classesData[state.selectedClass] || []).find(st => st.id === state.commentTarget);
  if (!student || !confirm('Delete this comment?')) return;
  try {
    await writeComment(student, null);
    state.commentTarget = null;
    render();
  } catch (err) {
    console.error(err);
    alert('The comment could not be deleted. Please check the internet connection and try again.');
  }
}

// The comment card a learner sees under their record
// All of a learner's teacher comments (one per subject), the selected subject first
function getAllComments(student, subject) {
  const list = Object.keys((student && student.comments) || {}).map(k => {
    let sub = k;
    try { sub = decodeURIComponent(k); } catch (e) { /* keep the raw key */ }
    return { subject: sub, ...student.comments[k] };
  }).filter(c => c && c.text);
  list.sort((x, y) => (y.subject === subject) - (x.subject === subject) || String(x.subject).localeCompare(String(y.subject)));
  return list;
}

function renderMyCommentCard(student, subject) {
  const list = getAllComments(student, subject);
  if (!list.length) return '';
  return `
    <div class="no-print bg-amber-50 border border-amber-300 rounded-xl p-4 shadow-sm space-y-3">
      <div class="text-[11px] font-black uppercase text-[#701c1c]"><i class="fa-solid fa-comment mr-1"></i>Teacher&rsquo;s Comment${list.length > 1 ? 's' : ''}</div>
      ${list.map((c, i) => `
        <div class="${list.length > 1 ? 'border-t border-amber-200 pt-2' : ''}">
          <div class="text-[10px] font-bold uppercase text-slate-500 mb-0.5">${escapeHtml(c.subject)}</div>
          <p class="text-xs text-slate-800 whitespace-pre-wrap break-words">${escapeHtml(c.text)}</p>
          <p class="text-[10px] text-slate-500 mt-1">${escapeHtml(c.author || '')}${c.date ? ' &bull; ' + escapeHtml(c.date) : ''}</p>
          ${(c.replies || []).map((r, j) => `
            <div class="mt-2 ml-4 pl-3 border-l-2 border-emerald-400">
              <p class="text-[10px] font-bold uppercase text-emerald-700 flex items-center justify-between">Your reply
                <button onclick="deleteReply(${i}, ${j})" class="text-rose-600 hover:text-rose-800 normal-case font-bold" title="Delete this reply"><i class="fa-solid fa-trash mr-0.5"></i>Delete</button></p>
              <p class="text-xs text-slate-800 whitespace-pre-wrap break-words">${escapeHtml(r.text)}</p>
              <p class="text-[10px] text-slate-500">${escapeHtml(r.date || '')}</p>
            </div>`).join('')}
          <div class="mt-2 flex items-end gap-2">
            <textarea id="replyText${i}" rows="2" maxlength="500" placeholder="Reply to ${escapeHtml(c.author || 'your teacher')}..." class="flex-grow border border-amber-300 rounded-lg p-2 text-xs outline-none bg-white"></textarea>
            <button onclick="sendReply(${i})" class="bg-[#701c1c] hover:bg-[#521313] text-white text-xs font-bold px-3 py-2 rounded-lg flex-shrink-0"><i class="fa-solid fa-paper-plane mr-1"></i>Reply</button>
          </div>
        </div>`).join('')}
    </div>`;
}

// A student answers a teacher's comment: the reply is saved with the comment and the teacher gets a notification
async function sendReply(i) {
  const user = state.currentUser;
  if (!user || user.role !== 'student') return;
  const me = (state.classesData[state.selectedClass] || []).find(st => userKey(st.name) === userKey(user.name));
  const c = me ? getAllComments(me, state.activeSubject)[i] : null;
  const box = document.getElementById('replyText' + i);
  if (!c || !box) return;
  const text = box.value.trim();
  if (!text) return;

  const key = commentKey(c.subject);
  const orig = me.comments[key];
  const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const ts = Date.now(); // the reply and its notification share this id, so deleting one removes the other
  const entry = { ...orig, replies: [...(orig.replies || []), { text, date, ts }] };
  const preview = text.length > 120 ? text.slice(0, 120) + '...' : text;
  const note = {
    id: ts,
    kind: 'reply',
    toTeacher: orig.author || '',
    student: user.name,
    section: state.selectedClass,
    subject: c.subject,
    text: user.name + ' replied to your comment (' + c.subject + '): "' + preview + '"',
    date
  };
  try {
    await db.collection('students').doc(docKey(state.selectedClass, userKey(user.name))).set({ comments: { [key]: entry } }, { merge: true });
    await db.collection('notifications').doc(String(note.id)).set(note);
    me.comments = { ...me.comments, [key]: entry };
    render();
  } catch (err) {
    console.error(err);
    alert('Your reply could not be sent. Please check the internet connection and try again.');
  }
}

// A teacher's comment also shows up in the student's Home notifications feed (one note per student per subject)
async function notifyStudentOfComment(student, text, date) {
  const teacher = state.currentUser.name, subject = state.activeSubject, section = state.selectedClass;
  // an edited comment replaces its older note, so the feed doesn't pile up
  await removeNotes('comment', n => userKey(n.student || '') === userKey(student.name) && n.subject === subject && n.section === section && userKey(n.fromTeacher || '') === userKey(teacher));
  const preview = text.length > 120 ? text.slice(0, 120) + '...' : text;
  const note = {
    id: Date.now(),
    kind: 'comment',
    fromTeacher: teacher,
    student: student.name,
    section,
    subject,
    text: teacher + ' commented on your record (' + subject + '): "' + preview + '"',
    date
  };
  await db.collection('notifications').doc(String(note.id)).set(note);
  synced.notifications.set(String(note.id), stable(plain(note)));
  state.notifications.unshift(note);
}

// Student: a notification for a teacher's comment; clicking it opens the record where the full comment is
function renderCommentNote(n) {
  return `
    <div onclick="openCommentNote('${encodeURIComponent(n.subject || '')}')" class="cursor-pointer bg-white hover:bg-amber-50 hover:border-amber-500 transition border border-slate-300 p-4 rounded-xl text-xs font-bold text-slate-800 shadow-sm w-full" title="Click to see the full comment">
      <p class="text-sm break-words"><i class="fa-solid fa-comment text-amber-500 mr-1.5"></i>${escapeHtml(n.text)}</p>
      <div class="flex items-center justify-between mt-1">
        <span class="text-[10px] text-slate-400 font-normal">[${escapeHtml(n.date || '')}]</span>
        <span class="text-[10px] text-amber-700 font-bold">View comment <i class="fa-solid fa-arrow-right"></i></span>
      </div>
    </div>`;
}

function openCommentNote(encodedSubject) {
  const subject = decodeURIComponent(encodedSubject || '');
  const user = state.currentUser;
  if (!user || user.role !== 'student') return;
  if (getStudentSubjects(user.name).includes(subject)) state.activeSubject = subject;
  setActiveTab('RECORD');
}

// A deleted reply also disappears from the teacher's notification feed
async function removeReplyNotes(filter) { return removeNotes('reply', filter); }
async function removeNotes(kind, filter) {
  const snap = await db.collection('notifications').where('kind', '==', kind).get();
  const ids = snap.docs.filter(d => filter(d.data())).map(d => d.id);
  await Promise.all(ids.map(id => db.collection('notifications').doc(id).delete()));
  state.notifications = state.notifications.filter(n => !ids.includes(String(n.id)));
  ids.forEach(id => synced.notifications.delete(id));
}

async function deleteReply(i, j) {
  const user = state.currentUser;
  if (!user || user.role !== 'student') return;
  const me = (state.classesData[state.selectedClass] || []).find(st => userKey(st.name) === userKey(user.name));
  const c = me ? getAllComments(me, state.activeSubject)[i] : null;
  if (!c) return;
  const key = commentKey(c.subject);
  const orig = me.comments[key];
  const reply = (orig.replies || [])[j];
  if (!reply || !confirm('Delete this reply? It will also be removed from your teacher\'s notifications.')) return;
  const entry = { ...orig, replies: orig.replies.filter((_, idx) => idx !== j) };
  try {
    await db.collection('students').doc(docKey(state.selectedClass, userKey(user.name))).set({ comments: { [key]: entry } }, { merge: true });
    await removeReplyNotes(n => reply.ts && n.id === reply.ts);
    me.comments = { ...me.comments, [key]: entry };
    render();
  } catch (err) {
    console.error(err);
    alert('The reply could not be deleted. Please check the internet connection and try again.');
  }
}

// Teacher: a notification for a student's reply; clicking it opens that learner's comment
function renderReplyNote(n) {
  return `
    <div onclick="openReplyNote(${n.id})" class="cursor-pointer bg-white hover:bg-emerald-50 hover:border-emerald-600 transition border border-slate-300 p-4 rounded-xl text-xs font-bold text-slate-800 shadow-sm w-full" title="Click to open the comment">
      <p class="text-sm break-words"><i class="fa-solid fa-reply text-emerald-600 mr-1.5"></i>${escapeHtml(n.text)}</p>
      <div class="flex items-center justify-between mt-1">
        <span class="text-[10px] text-slate-400 font-normal">[${n.date}]</span>
        <span class="text-[10px] text-emerald-700 font-bold">Open comment <i class="fa-solid fa-arrow-right"></i></span>
      </div>
    </div>`;
}

function openReplyNote(id) {
  const n = state.notifications.find(x => x.id === id);
  if (!n || !isTeacherUser()) return;
  const name = state.currentUser.name;
  if (getTeacherClasses(name).includes(n.section)) state.selectedClass = n.section;
  if (getTeacherSubjects(name).includes(n.subject)) state.activeSubject = n.subject;
  setActiveTab('RECORD');
  const st = (state.classesData[state.selectedClass] || []).find(x => userKey(x.name) === userKey(n.student));
  if (st && state.activeSubject === n.subject) { state.commentTarget = st.id; render(); }
}

function renderRecordTab(printMode = false) {
  const isTeacher = state.currentUser.role === 'teacher';
  const showActions = isTeacher && !printMode; // Edit/Delete, HPS inputs, add/remove column buttons
  const section = state.selectedClass;
  const subject = state.activeSubject;
  const cfg = getHpsConfig(section, subject);
  let roster = state.classesData[section] || [];

  if (!isTeacher) {
    roster = roster.filter(student => student.name.toLowerCase() === state.currentUser.name.toLowerCase());
  }

  const { males, females } = getGroupedAndSortedRoster(roster);

  // Teacher: "Actions" switches the whole table into edit mode (everyone at once)
  const editingAll = showActions && !!state.editingAll;
  const showComputed = isTeacher; // students only see their raw scores (and the totals), not PS / WS / grades

  const groups = [
    { key: 'ww', label: 'WRITTEN WORKS', head: 'bg-amber-50',  sub: 'bg-amber-100',  cell: 'bg-amber-50',  canEdit: true,  name: i => String(i + 1) },
    { key: 'pt', label: 'PERFORMANCE TASKS', head: 'bg-rose-50', sub: 'bg-rose-100',  cell: 'bg-rose-50',   canEdit: true,  name: i => String(i + 1) },
    // Examinations (ST/TE): Summative Test 1, Summative Test 2 and the Term Examination (fixed columns)
    { key: 'qa', label: 'EXAMINATIONS (ST/TE)', head: 'bg-purple-50', sub: 'bg-purple-100', cell: 'bg-purple-50', canEdit: true,  name: i => qaLabel(cfg, i) }
  ];

  const weights = getGroupWeights(subject);
  if (!(weights.qa > 0)) groups.splice(2, 1); // no Examinations column when its percentage is 0 (Research by default)

  const colCount = groups.reduce((acc, g) => acc + cfg[g.key].length + (showComputed ? 3 : 1), 1) + (showComputed ? 3 : 0) + (editingAll ? 1 : 0);

  const renderStudentRow = (student) => {
    const isEditing = editingAll;
    const scores = getStudentScores(student, section, subject);
    const r = computeGrades(scores, cfg, subject);

    return `
      <tr>
        <td class="border border-slate-300 p-2 text-left font-sans font-bold text-slate-900">${escapeHtml(student.name)}</td>

        ${groups.map(g => scores[g.key].map((val, i) => `
          <td class="border border-slate-300 p-0.5">
            ${isEditing
              ? `<input type="number" id="edit-${student.id}-${g.key}-${i}" value="${val}" min="0" max="${cfg[g.key][i]}" step="any" oninput="onScoreInput(this, ${student.id}, '${g.key}', ${i})" onkeydown="onScoreKeydown(event, ${student.id}, '${g.key}', ${i})" onfocus="this.select()" class="w-12 text-center border rounded p-0.5 text-[10px]">`
              : fmtNum(val)}
          </td>`).join('') + `<td id="tot-${student.id}-${g.key}" class="border border-slate-300 p-1 font-bold ${g.cell}">${fmtNum(r.totals[g.key])}</td>` + (showComputed ? `<td id="ps-${student.id}-${g.key}" class="border border-slate-300 p-1 ${g.cell}">${r.ps[g.key].toFixed(2)}</td><td id="ws-${student.id}-${g.key}" class="border border-slate-300 p-1 font-bold ${g.cell}">${r.ws[g.key].toFixed(2)}</td>` : '')).join('')}

        ${showComputed ? `
        <td id="init-${student.id}" class="border border-slate-300 p-1 font-bold">${r.initial.toFixed(2)}</td>
        <td id="term-${student.id}" class="border border-slate-300 p-1 font-black text-rose-900 bg-amber-200 text-xs">${r.term}</td>
        <td id="desc-${student.id}" class="border border-slate-300 p-1 font-sans font-bold text-[10px]">${r.descriptor}</td>` : ''}
        ${editingAll ? `
          <td class="border border-slate-300 p-1 text-center">
            <div class="flex items-center justify-center gap-1">
              <button onclick="openComment(${student.id})" class="text-white ${getStudentComment(student, subject) ? 'bg-amber-500 hover:bg-amber-600' : 'bg-slate-500 hover:bg-slate-600'} text-xs font-bold px-2 py-0.5 rounded" title="${getStudentComment(student, subject) ? 'Edit' : 'Add'} a comment for ${escapeHtml(student.name)}"><i class="fa-solid fa-comment"></i></button>
              <button onclick="deleteStudent(${student.id})" class="text-white bg-rose-600 hover:bg-rose-700 text-xs font-bold px-2 py-0.5 rounded" title="Delete ${escapeHtml(student.name)}'s account"><i class="fa-solid fa-trash"></i></button>
            </div>
          </td>` : ''}
      </tr>
    `;
  };

  return `
    <div class="w-full space-y-4">
      <div class="bg-white p-4 rounded-xl border border-slate-300 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 shadow-sm">
        <div class="min-w-0">
          <div class="text-xs font-bold text-slate-700">
            DepEd e-Class Record for <span class="text-[#701c1c] font-extrabold">${subject}</span> (${section})
          </div>
        </div>
        ${showActions ? `
        <div class="no-print flex flex-wrap lg:flex-nowrap items-center gap-2 ml-auto lg:flex-shrink-0">
          ${editingAll ? `
            <span class="text-[11px] font-bold text-emerald-600"><i class="fa-solid fa-circle-check mr-1"></i>Changes save automatically</span>
            <button onclick="finishEditing()" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1"><i class="fa-solid fa-check"></i> Done</button>
          ` : `
            <button onclick="exportToExcel(false)" class="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5" title="Download this section as its own Excel file"><i class="fa-solid fa-file-excel"></i> Export Section</button>
            <button onclick="exportToExcel(true)" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5" title="Download a separate Excel file for each of your sections"><i class="fa-solid fa-file-excel"></i> All Sections</button>
            <button onclick="openTrash()" class="bg-slate-600 hover:bg-slate-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5" title="Restore accounts that were deleted by accident"><i class="fa-solid fa-trash-can"></i> Trash</button>
            <button onclick="toggleWeightsPanel(${state.editingWeights ? 'false' : 'true'})" class="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5" title="Change the percentage of Written Works, Performance Tasks and Examinations"><i class="fa-solid fa-percent"></i> Grade Weights</button>
            <button onclick="startEditAll()" class="bg-[#701c1c] hover:bg-[#521313] text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5" title="Edit everyone's scores"><i class="fa-solid fa-pen-to-square"></i> Actions</button>
          `}
        </div>` : ''}
        ${printMode ? `
        <button onclick="window.print()" class="no-print bg-[#701c1c] hover:bg-[#521313] text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1">
          <i class="fa-solid fa-print"></i> Print Report
        </button>` : ''}
      </div>

      ${showActions && state.editingWeights && !editingAll ? `
      <div class="no-print bg-white p-4 rounded-xl border border-amber-300 shadow-sm space-y-3">
        <div class="text-xs font-bold text-slate-700">Grade weights for <span class="text-[#701c1c]">${escapeHtml(subject)}</span> (${escapeHtml(section)}) &mdash; the three must add up to 100%</div>
        <div class="flex flex-wrap items-end gap-3 text-xs">
          ${[['ww', 'Written Works'], ['pt', 'Performance Tasks'], ['qa', 'Examinations']].map(([k, label]) => `
            <label class="flex flex-col gap-1 font-semibold text-slate-600">${label} (%)
              <input type="number" id="weight-${k}" min="0" max="100" step="any" value="${fmtNum(weights[k])}" oninput="updateWeightsTotal()" class="w-24 text-center border border-slate-400 rounded p-1 text-xs font-bold text-slate-900">
            </label>`).join('')}
          <div class="pb-1.5 font-bold">Total: <span id="weight-total"></span></div>
          <button onclick="saveWeights()" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg">Save</button>
          <button onclick="resetWeights()" class="bg-slate-500 hover:bg-slate-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg" title="Go back to the standard percentages">Reset to default</button>
          <button onclick="toggleWeightsPanel(false)" class="bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg">Cancel</button>
        </div>
        <p class="text-[11px] text-slate-500">Set Examinations to 0 to hide the Examinations columns. Existing scores are kept, and every learner&rsquo;s grades are recomputed with the new percentages.</p>
      </div>` : ''}

      <div class="bg-white border border-slate-300 rounded-xl p-4 w-full overflow-x-auto shadow-sm">
        ${!isTeacher && roster.length === 0 ? `
          <div class="p-6 text-center text-xs text-rose-600 font-bold">
            No grade record found under the name "${escapeHtml(state.currentUser.name)}" in section ${section}.
          </div>
        ` : `
          <table class="w-full text-center border-collapse border border-slate-300 text-[11px] whitespace-nowrap">
            <thead>
              <tr class="bg-slate-100 font-bold text-slate-800">
                <th rowspan="2" class="border border-slate-300 p-2 text-left min-w-[140px]">LEARNER NAME</th>
                ${groups.map(g => `
                  <th colspan="${cfg[g.key].length + (showComputed ? 3 : 1)}" class="border border-slate-300 p-1 ${g.head}">
                    <div class="flex items-center justify-center gap-1">
                      <span>${g.label} (${weights[g.key]}%)</span>
                      ${showActions && g.canEdit ? `
                        <span class="no-print flex gap-0.5 ml-1">
                          <button onclick="addActivity('${g.key}')" class="w-4 h-4 leading-none rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold" title="Add another ${GROUP_NAMES[g.key]} column">+</button>
                          <button onclick="openRemoveActivity('${g.key}')" class="w-4 h-4 leading-none rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold" title="Remove a ${GROUP_NAMES[g.key]} column (you choose which)">&minus;</button>
                          <button onclick="openRestoreActivity('${g.key}')" class="w-4 h-4 leading-none rounded ${((cfg.deleted && cfg.deleted[g.key]) || []).length ? 'bg-amber-500 hover:bg-amber-600' : 'bg-slate-400 hover:bg-slate-500'} text-white text-[9px] font-bold" title="${((cfg.deleted && cfg.deleted[g.key]) || []).length ? 'Restore a deleted ' + GROUP_NAMES[g.key] + ' column (' + cfg.deleted[g.key].length + ')' : 'No deleted ' + GROUP_NAMES[g.key] + ' columns to restore'}"><i class="fa-solid fa-rotate-left"></i></button>
                        </span>` : ''}
                    </div>
                  </th>`).join('')}
                ${showComputed ? `
                <th rowspan="2" class="border border-slate-300 p-1 w-14">Initial Grade</th>
                <th rowspan="2" class="border border-slate-300 p-1 bg-amber-200 w-14 font-black">Term Grade</th>
                <th rowspan="2" class="border border-slate-300 p-2 min-w-[90px]">Descriptor</th>` : ''}
                ${editingAll ? `<th rowspan="2" class="border border-slate-300 p-1 w-20">Actions</th>` : ''}
              </tr>
              <tr class="bg-slate-50 font-semibold text-[10px] text-slate-600">
                ${groups.map(g => cfg[g.key].map((_, i) => `<th class="border border-slate-300 p-1">${g.name(i, cfg[g.key].length)}</th>`).join('') + `<th class="border border-slate-300 p-1 ${g.sub} font-bold">Total</th>` + (showComputed ? `<th class="border border-slate-300 p-1 ${g.sub} font-bold">PS</th><th class="border border-slate-300 p-1 ${g.sub} font-bold">WS</th>` : '')).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200 font-mono">
              <!-- Highest Possible Score row -->
              <tr class="bg-slate-200 font-bold text-slate-800">
                <td class="border border-slate-300 p-2 text-left font-sans uppercase text-[10px]">Highest Possible Score</td>
                ${groups.map(g => cfg[g.key].map((hps, i) => `
                  <td class="border border-slate-300 p-0.5">
                    ${showActions
                      ? `<input type="number" min="1" max="1000" step="any" value="${hps}" onchange="setHps('${g.key}', ${i}, this.value)" class="w-12 text-center border border-slate-400 rounded p-0.5 text-[10px] bg-white" title="Highest possible score">`
                      : hps}
                  </td>`).join('') + `<td class="border border-slate-300 p-1 ${g.cell}">${fmtNum(hpsSum(cfg[g.key]))}</td>` + (showComputed ? `<td class="border border-slate-300 p-1 ${g.cell}">100</td><td class="border border-slate-300 p-1 ${g.cell}">${weights[g.key]}</td>` : '')).join('')}
                ${showComputed ? `
                <td class="border border-slate-300 p-1">100</td>
                <td class="border border-slate-300 p-1">100</td>
                <td class="border border-slate-300 p-1 font-sans text-[10px]">&mdash;</td>` : ''}
                ${editingAll ? `<td class="border border-slate-300 p-1"></td>` : ''}
              </tr>

              ${isTeacher ? `
                <!-- MALE SECTION -->
                <tr class="bg-sky-100/70 font-black text-slate-700 text-left">
                  <td colspan="${colCount}" class="border border-slate-300 px-2 py-1 uppercase tracking-wider text-[10px]">MALE</td>
                </tr>
                ${males.length ? males.map(renderStudentRow).join('') : `<tr><td colspan="${colCount}" class="border border-slate-300 p-2 text-slate-400 italic">No male students</td></tr>`}

                <!-- BLANK SPACER ROW -->
                <tr class="bg-slate-100/50 h-4">
                  <td colspan="${colCount}" class="border border-slate-300"></td>
                </tr>

                <!-- FEMALE SECTION -->
                <tr class="bg-rose-100/70 font-black text-slate-700 text-left">
                  <td colspan="${colCount}" class="border border-slate-300 px-2 py-1 uppercase tracking-wider text-[10px]">FEMALE</td>
                </tr>
                ${females.length ? females.map(renderStudentRow).join('') : `<tr><td colspan="${colCount}" class="border border-slate-300 p-2 text-slate-400 italic">No female students</td></tr>`}
              ` : `
                <!-- STUDENT INDIVIDUAL VIEW -->
                ${roster.map(renderStudentRow).join('')}
              `}
            </tbody>
          </table>
        `}
      </div>

      ${!isTeacher && roster.length ? renderMyCommentCard(roster[0], subject) : ''}
      ${showActions && state.commentTarget != null ? renderCommentModal() : ''}
      ${showActions && state.removeActivityGroup ? renderRemoveActivityModal() : ''}
      ${showActions && state.restoreActivityGroup ? renderRestoreActivityModal() : ''}
      ${showActions && state.showTrash ? renderTrashModal() : ''}
    </div>
  `;
}

function renderPrintTab() {
  const isTeacher = state.currentUser.role === 'teacher';
  const fullRecord = `
    <div class="w-full space-y-4">
      <div class="text-center">
        <p class="text-[11px] font-semibold text-slate-600">Republic of the Philippines &bull; Department of Education</p>
        <h2 class="text-lg font-extrabold text-[#701c1c] uppercase">Guiguinto National Vocational High School</h2>
        <p class="text-xs font-bold text-slate-700">Learner Progress Report &mdash; ${escapeHtml(state.selectedClass)} &bull; ${escapeHtml(state.activeSubject)}</p>
      </div>
      ${renderRecordTab(true)}
      <p class="no-print text-[11px] text-slate-500 text-center">Use the section and subject menus at the top to choose which report to print, then click <strong>Print Report</strong>.</p>
    </div>
  `;

  if (isTeacher) return fullRecord;

  // Students: see the whole record on screen, but only the summary record is printed
  return `
    <div class="no-print">${fullRecord}</div>
    <div class="print-only">${renderStudentPrintRecord()}</div>
  `;
}

// What a student prints: every score of the learner (each activity with its highest possible score) plus the totals
function renderStudentPrintRecord() {
  const subject = state.activeSubject;
  const section = state.selectedClass;
  const me = (state.classesData[section] || []).find(st => st.name.toLowerCase() === state.currentUser.name.toLowerCase());
  const today = new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
  const cfg = getHpsConfig(section, subject);
  const research = !(getGroupWeights(subject).qa > 0); // no exam column when its percentage is 0
  const groups = [
    { key: 'ww', title: 'WRITTEN WORKS', bg: 'bg-amber-50' },
    { key: 'pt', title: 'PERFORMANCE TASKS', bg: 'bg-rose-50' },
    ...(research ? [] : [{ key: 'qa', title: 'EXAMINATIONS', bg: 'bg-purple-50' }])
  ];
  const scores = me ? getStudentScores(me, section, subject) : null;
  const r = me ? computeGrades(scores, cfg, subject) : null;

  return `
    <div class="w-full space-y-4">
      <div class="bg-white border border-slate-300 rounded-xl p-6 w-full">
        <div class="text-center mb-4">
          <p class="text-[11px] font-semibold text-slate-600">Republic of the Philippines &bull; Department of Education</p>
          <h2 class="text-lg font-extrabold text-[#701c1c] uppercase">Guiguinto National Vocational High School</h2>
          <p class="text-xs font-bold text-slate-700">Record of Scores &mdash; ${escapeHtml(section)} &bull; ${escapeHtml(subject)}</p>
        </div>
        ${!me ? `
          <div class="p-6 text-center text-xs text-slate-500 font-medium">No grade record found for you in section ${escapeHtml(section)}.</div>
        ` : `
          <table class="summary-table w-full text-center border-collapse border border-slate-400 text-xs">
            <thead>
              <tr class="bg-slate-100 font-bold text-slate-800">
                <th rowspan="2" class="border border-slate-400 p-2 text-left">LEARNER NAME</th>
                ${groups.map(g => `<th colspan="${cfg[g.key].length + 1}" class="border border-slate-400 p-2 ${g.bg}">${g.title}</th>`).join('')}
              </tr>
              <tr class="bg-slate-50 font-bold text-slate-800">
                ${groups.map(g => cfg[g.key].map((hps, i) => `<th class="border border-slate-400 p-1 ${g.bg}">${i + 1}<br><span class="font-normal text-[10px]">(${fmtNum(hps)})</span></th>`).join('') +
                  `<th class="border border-slate-400 p-1 ${g.bg}">TOTAL<br><span class="font-normal text-[10px]">(${fmtNum(hpsSum(cfg[g.key]))})</span></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="border border-slate-400 p-2 text-left font-bold text-slate-900">${escapeHtml(me.name)}</td>
                ${groups.map(g => scores[g.key].map(v => `<td class="border border-slate-400 p-2">${fmtNum(v)}</td>`).join('') +
                  `<td class="border border-slate-400 p-2 font-bold ${g.bg}">${fmtNum(r.totals[g.key])}</td>`).join('')}
              </tr>
            </tbody>
          </table>
        `}
        ${me && getAllComments(me, subject).length ? `
          <div class="mt-4 border border-slate-400 rounded p-3 text-xs text-slate-800">
            <div class="font-bold text-[11px] uppercase mb-1">Teacher&rsquo;s Comment${getAllComments(me, subject).length > 1 ? 's' : ''}</div>
            ${getAllComments(me, subject).map(c => `
              <p class="whitespace-pre-wrap break-words mt-1"><strong>${escapeHtml(c.subject)}:</strong> ${escapeHtml(c.text)}</p>
              <p class="text-[10px] text-slate-500">${escapeHtml(c.author || '')}${c.date ? ' &bull; ' + escapeHtml(c.date) : ''}</p>`).join('')}
          </div>` : ''}
        <div class="mt-6 flex justify-between text-[11px] text-slate-600">
          <span>Learner: <strong class="text-slate-800">${escapeHtml(state.currentUser.name)}</strong></span>
          <span>Date printed: ${today}</span>
        </div>
      </div>
    </div>
  `;
}

// Summary record view: totals, term grade and descriptor only
function renderPrintableRecordTab() {
  const isTeacher = state.currentUser.role === 'teacher';
  let roster = state.classesData[state.selectedClass] || [];
  if (!isTeacher) {
    roster = roster.filter(st => st.name.toLowerCase() === state.currentUser.name.toLowerCase());
  }
  const today = new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });

  const cfg = getHpsConfig(state.selectedClass, state.activeSubject);
  const { males, females } = getGroupedAndSortedRoster(roster);

  const research = !(getGroupWeights(state.activeSubject).qa > 0); // no exam column when its percentage is 0
  const sumCols = research ? 4 : 5;
  const renderPrintRows = (list) => list.map((student, idx) => {
    const r = computeGrades(getStudentScores(student, state.selectedClass, state.activeSubject), cfg, state.activeSubject);
    const tWW = fmtNum(r.totals.ww);
    const tPT = fmtNum(r.totals.pt);
    const tQA = fmtNum(r.totals.qa);
    return `
      <tr>
        <td class="border border-slate-400 p-2">${idx + 1}</td>
        <td class="border border-slate-400 p-2 text-left font-bold text-slate-900">${escapeHtml(student.name)}</td>
        <td class="border border-slate-400 p-2">${tWW}</td>
        <td class="border border-slate-400 p-2">${tPT}</td>
        ${research ? '' : `<td class="border border-slate-400 p-2">${tQA}</td>`}
      </tr>
    `;
  }).join('');

  return `
    <div class="w-full space-y-4">
      <div class="no-print bg-white p-4 rounded-xl border border-slate-300 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div class="text-xs font-bold text-slate-700">
          Printable summary for <span class="text-[#701c1c] font-extrabold">${state.activeSubject}</span> (${state.selectedClass})
        </div>
        <button onclick="window.print()" class="bg-[#701c1c] hover:bg-[#521313] text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1">
          <i class="fa-solid fa-print"></i> Print Record
        </button>
      </div>

      <div class="bg-white border border-slate-300 rounded-xl p-6 w-full shadow-sm">
        <div class="text-center mb-4">
          <p class="text-[11px] font-semibold text-slate-600">Republic of the Philippines &bull; Department of Education</p>
          <h2 class="text-lg font-extrabold text-[#701c1c] uppercase">Guiguinto National Vocational High School</h2>
          <p class="text-xs font-bold text-slate-700">Summary of Scores &mdash; ${escapeHtml(state.selectedClass)} &bull; ${escapeHtml(state.activeSubject)}</p>
        </div>

        ${roster.length === 0 ? `
          <div class="p-6 text-center text-xs text-slate-500 font-medium">${isTeacher ? 'No students in this section yet.' : 'No grade record found for you in section ' + escapeHtml(state.selectedClass) + '.'}</div>
        ` : `
          <table class="summary-table w-full text-center border-collapse border border-slate-400 text-xs">
            <thead>
              <tr class="bg-slate-100 font-bold text-slate-800">
                <th class="border border-slate-400 p-2 w-10">No.</th>
                <th class="border border-slate-400 p-2 text-left">LEARNER NAME</th>
                <th class="border border-slate-400 p-2 bg-amber-50">TOTAL<br>WRITTEN WORKS<br><span class="font-normal text-[10px]">(out of ${fmtNum(hpsSum(cfg.ww))})</span></th>
                <th class="border border-slate-400 p-2 bg-rose-50">TOTAL<br>PERFORMANCE TASKS<br><span class="font-normal text-[10px]">(out of ${fmtNum(hpsSum(cfg.pt))})</span></th>
                ${research ? '' : `<th class="border border-slate-400 p-2 bg-purple-50">TOTAL<br>EXAMINATIONS<br><span class="font-normal text-[10px]">(out of ${fmtNum(hpsSum(cfg.qa))})</span></th>`}
              </tr>
            </thead>
            <tbody>
              ${isTeacher ? `
                <!-- MALE GROUP -->
                <tr class="bg-sky-100 font-bold text-left">
                  <td colspan="${sumCols}" class="border border-slate-400 px-2 py-1">MALE</td>
                </tr>
                ${males.length ? renderPrintRows(males) : `<tr><td colspan="${sumCols}" class="border border-slate-400 p-2 text-slate-400 italic">No male students</td></tr>`}

                <!-- BLANK SPACER ROW -->
                <tr class="h-4">
                  <td colspan="${sumCols}" class="border border-slate-400"></td>
                </tr>

                <!-- FEMALE GROUP -->
                <tr class="bg-rose-100 font-bold text-left">
                  <td colspan="${sumCols}" class="border border-slate-400 px-2 py-1">FEMALE</td>
                </tr>
                ${females.length ? renderPrintRows(females) : `<tr><td colspan="${sumCols}" class="border border-slate-400 p-2 text-slate-400 italic">No female students</td></tr>`}
              ` : `
                <!-- STUDENT INDIVIDUAL PRINT SUMMARY -->
                ${renderPrintRows(roster)}
              `}
            </tbody>
          </table>
        `}

        <div class="mt-6 flex justify-between text-[11px] text-slate-600">
          <span>${isTeacher ? 'Prepared by' : 'Learner'}: <strong class="text-slate-800">${escapeHtml(state.currentUser.name)}</strong></span>
          <span>Date printed: ${today}</span>
        </div>
      </div>
    </div>
  `;
}

function renderPresentationsTab() {
  const isTeacher = state.currentUser.role === 'teacher';
  // A teacher sees only their own uploads; a student sees only uploads from teachers of their own subjects
  const decks = state.presentations.filter(canSeePresentationNote);

  return `
    <div class="w-full max-w-4xl mx-auto space-y-4">
      <div class="bg-white p-4 rounded-xl border border-slate-300 flex items-center justify-between shadow-sm">
        <div class="font-bold text-xs uppercase text-slate-800">
          Learning Decks & Presentations
        </div>
        ${isTeacher ? `
          <button onclick="toggleUploadModal(true)" class="bg-[#701c1c] hover:bg-[#521313] text-white text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 shadow">
            <i class="fa-solid fa-cloud-arrow-up"></i> Upload PowerPoint
          </button>
        ` : ''}
      </div>

      <div class="space-y-3">
        ${decks.length === 0 ? `
          <div class="bg-white border border-slate-300 p-6 rounded-xl text-center text-xs text-slate-500 font-medium">
            ${isTeacher ? 'You have not uploaded any presentations yet.' : 'No presentations from your subject teachers yet.'}
          </div>
        ` : decks.map(p => `
          <div class="bg-white border border-slate-300 p-4 rounded-xl flex items-center justify-between text-xs shadow-2xs">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-sm">
                <i class="fa-solid fa-file-powerpoint"></i>
              </div>
              <div>
                <strong class="text-slate-900 text-sm block break-words">${escapeHtml(p.title)}</strong>
                <span class="text-slate-500 text-[11px]">Uploaded by ${escapeHtml(p.author)} &bull; ${p.date} (${p.size})</span>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button onclick="downloadPresentation(${p.id})" class="bg-[#5a1616] hover:bg-[#701c1c] text-white px-3 py-1.5 rounded transition font-bold flex items-center gap-1.5">
                <i class="fa-solid fa-download"></i> Download
              </button>
              ${isTeacher && p.author === state.currentUser.name ? `
                <button onclick="deletePresentation(${p.id})" class="bg-rose-100 hover:bg-rose-200 text-rose-700 px-3 py-1.5 rounded transition font-bold flex items-center gap-1.5" title="Delete">
                  <i class="fa-solid fa-trash"></i> Delete
                </button>
              ` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Upload Modal -->
      ${state.showUploadModal ? `
        <div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div class="flex items-center justify-between border-b pb-3">
              <h3 class="font-bold text-sm text-slate-900 uppercase">
                <i class="fa-solid fa-file-powerpoint text-orange-600 mr-1.5"></i> Upload PowerPoint
              </h3>
              <button onclick="toggleUploadModal(false)" class="text-slate-400 hover:text-slate-600 font-bold text-sm">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>

            <form onsubmit="handlePresentationUpload(event)" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Presentation Title / Topic:</label>
                <input type="text" id="presentationTitle" required placeholder="e.g., Chapter 5" class="w-full border border-slate-300 rounded-lg p-2.5 text-xs outline-none">
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Select File (any file type):</label>
                <input type="file" id="presentationFile" required class="w-full border border-slate-300 rounded-lg p-2 text-xs text-slate-600">
              </div>

              <div class="flex items-center justify-end gap-2 pt-2 border-t">
                <button type="button" onclick="toggleUploadModal(false)" class="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-xs font-bold">Cancel</button>
                <button type="submit" class="bg-[#701c1c] hover:bg-[#521313] text-white px-4 py-2 rounded-lg text-xs font-bold shadow">Upload File</button>
              </div>
            </form>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderAnnouncementsTab() {
  const isTeacher = state.currentUser.role === 'teacher';
  // To let students post too, change the line below to: const canPost = true;
  const canPost = isTeacher;

  // Teachers see only their own announcements; students see only those from teachers of their own subjects
  const items = getVisibleAnnouncements();

  return `
    <div class="w-full max-w-4xl mx-auto space-y-4">
      <div class="bg-white p-4 rounded-xl border border-slate-300 flex items-center justify-between shadow-sm">
        <div class="font-bold text-xs uppercase text-slate-800">
          General Announcements
        </div>
        ${canPost ? `
          <button onclick="toggleAnnouncementModal(true)" class="bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 shadow">
            <i class="fa-solid fa-plus"></i> Post Announcement
          </button>
        ` : ''}
      </div>

      <div class="space-y-3">
        ${items.length === 0 ? `
          <div class="bg-white border border-slate-300 p-6 rounded-xl text-center text-xs text-slate-500 font-medium">
            No announcements yet.
          </div>
        ` : items.map(a => `
          <div id="ann-${a.id}" class="border p-5 rounded-xl space-y-2 shadow-2xs ${state.highlightAnnouncementId === a.id ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-400' : 'bg-white border-slate-300'}">
            <div class="flex items-start justify-between gap-2">
              <h4 class="font-bold text-sm text-[#701c1c] break-words">${escapeHtml(a.title)}</h4>
              ${isTeacher && a.author === state.currentUser.name ? `
                <button onclick="deleteAnnouncement(${a.id})" class="text-rose-600 hover:text-rose-800 text-xs" title="Delete">
                  <i class="fa-solid fa-trash"></i>
                </button>
              ` : ''}
            </div>
            <p class="text-xs text-slate-600 leading-relaxed whitespace-pre-line break-words">${escapeHtml(a.content)}</p>
            ${renderAttachments(a)}
            <span class="text-[10px] text-slate-400 block">By ${escapeHtml(a.author)} (${escapeHtml(a.role)}) on ${escapeHtml(a.date)}</span>
          </div>
        `).join('')}
      </div>

      <!-- Post Announcement Modal -->
      ${state.showAnnouncementModal ? `
        <div class="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div class="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 border border-slate-200">
            <div class="flex items-center justify-between border-b pb-3">
              <h3 class="font-bold text-sm text-slate-900 uppercase">
                <i class="fa-solid fa-bullhorn text-amber-500 mr-1.5"></i> New Announcement
              </h3>
              <button onclick="toggleAnnouncementModal(false)" class="text-slate-400 hover:text-slate-600 font-bold text-sm">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>

            <form onsubmit="handleAnnouncementPost(event)" class="space-y-4">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Title:</label>
                <input type="text" id="announcementTitle" required maxlength="100" placeholder="e.g., Quiz on Friday"
                       class="w-full border border-slate-300 rounded-lg p-2.5 text-xs outline-none">
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Message:</label>
                <textarea id="announcementContent" required rows="5" placeholder="Write your announcement..."
                          class="w-full border border-slate-300 rounded-lg p-2.5 text-xs outline-none"></textarea>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1"><i class="fa-solid fa-paperclip mr-1"></i>Attach files (optional):</label>
                <input type="file" id="announcementFiles" multiple
                       class="w-full text-xs text-slate-600 border border-slate-300 rounded-lg p-2 file:mr-3 file:rounded file:border-0 file:bg-[#701c1c] file:text-white file:text-xs file:font-bold file:px-3 file:py-1 file:cursor-pointer">
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1"><i class="fa-solid fa-link mr-1"></i>Links (optional, one per line):</label>
                <textarea id="announcementLinks" rows="2" placeholder="https://drive.google.com/..."
                          class="w-full border border-slate-300 rounded-lg p-2.5 text-xs outline-none"></textarea>
              </div>

              <div class="flex items-center justify-end gap-2 pt-2 border-t">
                <button type="button" onclick="toggleAnnouncementModal(false)" class="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-xs font-bold">Cancel</button>
                <button type="submit" class="bg-[#701c1c] hover:bg-[#521313] text-white px-4 py-2 rounded-lg text-xs font-bold shadow">Post</button>
              </div>
            </form>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function toggleAnnouncementModal(show) {
  state.showAnnouncementModal = show;
  render();
}

// --- Announcement attachments (kept online, in pieces) ---
const MAX_ATTACH_FILES = 5;
const MAX_ATTACH_FILE_BYTES = 1024 * 1024;       // 1 MB per file
const MAX_ATTACH_TOTAL_BYTES = 2 * 1024 * 1024;  // 2 MB per announcement
const MAX_ATTACH_LINKS = 5;

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function fileIconFor(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (['ppt', 'pptx', 'pps', 'ppsx'].includes(ext)) return 'fa-file-powerpoint text-orange-600';
  if (['doc', 'docx'].includes(ext)) return 'fa-file-word text-sky-700';
  if (['xls', 'xlsx', 'csv'].includes(ext)) return 'fa-file-excel text-emerald-600';
  if (ext === 'pdf') return 'fa-file-pdf text-red-600';
  if (['zip', 'rar', '7z'].includes(ext)) return 'fa-file-zipper text-amber-600';
  return 'fa-file text-slate-500';
}

// Turns what the teacher typed into a safe http(s) link, or returns null if it isn't a valid link
function normalizeLink(raw) {
  let url = raw.trim();
  if (!url) return null;
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  try {
    const u = new URL(url);
    return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : null;
  } catch (err) {
    return null;
  }
}

const BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

function renderAttachments(a) {
  const list = Array.isArray(a.attachments) ? a.attachments : [];
  if (list.length === 0) return '';

  const indexed = list.map((x, i) => ({ x, i }));
  const files = indexed.filter(({ x }) => x.kind === 'file' && (x.blobId || (typeof x.data === 'string' && x.data.startsWith('data:'))));
  const isImage = ({ x }) => /^image\/(png|jpe?g|gif|webp)$/i.test(x.type || '');
  const images = files.filter(isImage);
  const others = files.filter(f => !isImage(f));
  const links = list.filter(x => x.kind === 'link' && /^https?:\/\//i.test(x.url || ''));

  return `
    <div class="pt-2 space-y-2">
      ${images.length ? `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${images.map(({ x, i }) => `
            <button type="button" onclick="downloadAttachment(${a.id}, ${i})" title="Click to download ${escapeHtml(x.name)}"
               class="block text-left border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
              <img src="${x.blobId ? BLANK_IMG : x.data}" ${x.blobId ? `data-blob="${escapeHtml(x.blobId)}" data-parts="${Number(x.parts) || 1}"` : ''} alt="${escapeHtml(x.name)}" class="w-full max-h-64 object-contain">
              <span class="block text-[10px] text-slate-500 px-2 py-1 truncate">${escapeHtml(x.name)} &bull; ${formatFileSize(x.size || 0)}</span>
            </button>
          `).join('')}
        </div>` : ''}
      ${others.length ? `
        <div class="flex flex-wrap gap-2">
          ${others.map(({ x, i }) => `
            <button type="button" onclick="downloadAttachment(${a.id}, ${i})"
               class="flex items-center gap-2 border border-slate-300 hover:border-[#701c1c] hover:bg-rose-50 rounded-lg px-3 py-2 text-xs text-slate-800 transition max-w-full">
              <i class="fa-solid ${fileIconFor(x.name)} text-base"></i>
              <span class="font-semibold truncate">${escapeHtml(x.name)}</span>
              <span class="text-[10px] text-slate-400 whitespace-nowrap">${formatFileSize(x.size || 0)}</span>
              <i class="fa-solid fa-download text-[#701c1c]"></i>
            </button>
          `).join('')}
        </div>` : ''}
      ${links.length ? `
        <div class="space-y-1">
          ${links.map(x => `
            <a href="${escapeHtml(x.url)}" target="_blank" rel="noopener noreferrer"
               class="flex items-center gap-2 text-xs text-[#701c1c] hover:underline break-all">
              <i class="fa-solid fa-link"></i> ${escapeHtml(x.url)}
            </a>
          `).join('')}
        </div>` : ''}
    </div>
  `;
}

// Picture attachments are fetched from the online storage after the page is drawn
function hydrateAttachmentImages() {
  document.querySelectorAll('img[data-blob]').forEach(img => {
    if (img.dataset.loading) return;
    img.dataset.loading = '1';
    getBlobData(img.dataset.blob, Number(img.dataset.parts) || 1)
      .then(data => { img.src = data; })
      .catch(() => { /* the picture stays blank; the download button still works */ });
  });
}

async function downloadAttachment(annId, idx) {
  const a = state.announcements.find(x => x.id === annId);
  const att = a && Array.isArray(a.attachments) ? a.attachments[idx] : null;
  if (!att) return;
  try {
    await triggerDownload(att.data || await getBlobData(att.blobId, att.parts || 1), att.name);
  } catch (err) {
    console.error(err);
    alert('Sorry, the file could not be downloaded. Please check the internet connection and try again.');
  }
}

// Click on an announcement notification (Home tab): jump to the Announcements tab and highlight it
function openAnnouncement(id) {
  state.activeTab = 'ANNOUNCEMENTS';
  state.highlightAnnouncementId = id;
  saveSession();
  render();
  if (id !== null) {
    setTimeout(() => {
      const el = document.getElementById('ann-' + id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  }
}

async function handleAnnouncementPost(e) {
  e.preventDefault();
  const title = document.getElementById('announcementTitle').value.trim();
  const content = document.getElementById('announcementContent').value.trim();
  if (!title || !content) return;

  const btn = e.submitter;
  const fail = msg => {
    alert(msg);
    if (btn) { btn.disabled = false; btn.textContent = 'Post'; }
  };
  if (btn) { btn.disabled = true; btn.textContent = 'Posting...'; }

  // --- validate attachments ---
  const fileInput = document.getElementById('announcementFiles');
  const files = fileInput ? Array.from(fileInput.files) : [];
  if (files.length > MAX_ATTACH_FILES) return fail('You can attach up to ' + MAX_ATTACH_FILES + ' files per announcement.');
  const tooBig = files.find(f => f.size > MAX_ATTACH_FILE_BYTES);
  if (tooBig) return fail('"' + tooBig.name + '" is larger than 1 MB. Please use a smaller file, or add a link to it instead (e.g., Google Drive).');
  if (files.reduce((sum, f) => sum + f.size, 0) > MAX_ATTACH_TOTAL_BYTES) return fail('The attached files add up to more than 2 MB. Please attach fewer or smaller files, or use links.');

  const linkInput = document.getElementById('announcementLinks');
  const rawLinks = linkInput ? linkInput.value.split('\n').map(l => l.trim()).filter(Boolean) : [];
  if (rawLinks.length > MAX_ATTACH_LINKS) return fail('You can add up to ' + MAX_ATTACH_LINKS + ' links per announcement.');
  const links = [];
  for (const raw of rawLinks) {
    const url = normalizeLink(raw);
    if (!url) return fail('"' + raw + '" is not a valid link.');
    links.push(url);
  }

  // --- read the files ---
  const attachments = [];
  try {
    for (const f of files) {
      const blob = await saveBlob(await readFileAsDataURL(f)); // the file itself is kept online, in pieces
      attachments.push({
        kind: 'file',
        name: f.name,
        type: f.type || 'application/octet-stream',
        size: f.size,
        blobId: blob.id,
        parts: blob.parts
      });
    }
  } catch (err) {
    console.error(err);
    return fail('Sorry, one of the files could not be uploaded. Please check the internet connection and try again.');
  }
  links.forEach(url => attachments.push({ kind: 'link', url }));

  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const id = Date.now();

  state.announcements.unshift({
    id,
    title,
    author: state.currentUser.name,
    role: state.currentUser.role === 'teacher' ? 'Teacher' : 'Student',
    subjects: state.currentUser.role === 'teacher' ? getTeacherSubjects(state.currentUser.name) : [],
    date: today,
    content,
    attachments
  });

  // Shows up in everyone's HOME notifications feed (title only)
  state.notifications.unshift({
    id,
    text: `New Announcement: ${title}`,
    date: today
  });

  saveAll();

  state.showAnnouncementModal = false;
  render();
}

function deleteAnnouncement(id) {
  if (!state.currentUser || state.currentUser.role !== 'teacher') return;
  const target = state.announcements.find(a => a.id === id);
  if (!target || target.author !== state.currentUser.name) return; // teachers can only delete their own posts
  if (!confirm('Delete this announcement?')) return;
  state.announcements = state.announcements.filter(a => a.id !== id);
  state.notifications = state.notifications.filter(n => n.id !== id);
  saveAll();
  (target.attachments || []).forEach(x => { if (x.blobId) deleteBlob(x.blobId, x.parts); });
  render();
}

// Teacher-only: remove an uploaded presentation
function deletePresentation(id) {
  if (!state.currentUser || state.currentUser.role !== 'teacher') return;
  const target = state.presentations.find(p => p.id === id);
  if (!target || target.author !== state.currentUser.name) return; // teachers can only delete their own uploads
  if (!confirm('Delete this presentation?')) return;
  state.presentations = state.presentations.filter(p => p.id !== id);
  state.notifications = state.notifications.filter(n => n.id !== id);
  saveAll();
  if (target.fileBlob) deleteBlob(target.fileBlob.id, target.fileBlob.parts);
  render();
}


// ===== SETTINGS (grade level, cluster, section, subjects, delete account) — saved automatically =====
// One "block" = grade level + cluster + sections + subjects. Teachers can add up to 2 more blocks (multilevel / 3 subjects).
// What is ticked is kept even for a grade level that is not on screen.
const MAX_SETTINGS_BLOCKS = 3;
const newSettingsBlock = () => ({ grade: '', clusters: [], sections: new Set(), subjects: new Set() });
let settingsDraft = { blocks: [newSettingsBlock()] };
let settingsDraftReady = false; // the ticked lists have been loaded from the account (never save before that)
let settingsTimer = null;
let settingsQueue = Promise.resolve();

// A "pick list": a dropdown button whose entries each open a panel of checkboxes on the right.
// The panel box stays hidden until an entry is clicked.
function renderPickList(kind, title, groups, chosen, single, b) {
  const ns = kind + '-' + b;
  const boxes = g => g.items.length ? g.items.map(item => `
    <label data-item="${escapeHtml(item.toLowerCase())}" class="flex items-start gap-2 py-1 text-xs text-slate-700 cursor-pointer">
      <input type="checkbox" name="settings-${ns}" value="${escapeHtml(item)}" ${chosen.includes(item) ? 'checked' : ''}
        onchange="settingsPicked('${kind}', this, ${single ? 'true' : 'false'}, ${b})" class="mt-0.5 accent-[#701c1c]">
      <span>${escapeHtml(item)}</span>
    </label>`).join('') : `<div class="text-xs text-slate-400">Nothing listed for this grade level yet.</div>`;
  return `
    <div>
      <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">${title}</label>
      <div class="flex flex-col sm:flex-row gap-3 sm:items-start">
        <div class="sm:w-52 flex-shrink-0">
          <button type="button" onclick="settingsToggleMenu('${kind}', ${b})" class="w-full flex items-center justify-between border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white hover:bg-slate-50">
            <span>Select ${kind === 'section' ? (single ? 'section' : 'sections') : 'subjects'}</span><i class="fa-solid fa-chevron-down text-[10px]"></i>
          </button>
          <div id="settingsMenu-${ns}" class="hidden mt-1 border border-slate-200 rounded-lg overflow-hidden shadow-sm">
            ${groups.map((g, i) => `
              <button type="button" data-menu-item="${ns}" data-key="${g.key}" onclick="settingsShowPanel('${kind}', '${g.key}', ${b})" class="w-full flex items-center justify-between px-3 py-2 text-sm text-left hover:bg-amber-50 ${i ? 'border-t border-slate-100' : ''}">
                <span>${escapeHtml(g.label)}</span><span data-count-ns="${ns}" data-count-key="${g.key}" class="text-[10px] font-bold bg-slate-100 text-slate-600 rounded-full px-2 py-0.5">0</span>
              </button>`).join('')}
          </div>
        </div>
        <div id="settingsBox-${ns}" class="hidden flex-grow border border-slate-200 rounded-lg p-3 max-h-60 overflow-y-auto bg-slate-50">
          ${groups.map(g => `
            <div data-panel="${ns}" data-key="${g.key}" class="hidden">
              <div class="text-[10px] font-black uppercase text-[#701c1c] mb-1">${escapeHtml(g.label)}</div>
              ${kind === 'subject' && g.items.length ? `
                <input type="text" placeholder="Search ${escapeHtml(g.label.toLowerCase())} subjects..." autocomplete="off"
                  oninput="settingsFilter(this)" onkeydown="if (event.key === 'Enter') event.preventDefault()"
                  class="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs mb-2 bg-white">
                <div data-nomatch class="hidden text-xs text-slate-400 py-1">No subject matches your search.</div>` : ''}
              <div class="${kind === 'section' ? 'grid grid-cols-2 gap-x-3' : ''}">${boxes(g)}</div>
            </div>`).join('')}
        </div>
      </div>
    </div>`;
}

// The sections and subjects belonging to the chosen grade level (for settings block b)
function pickListsHtml(grade, b) {
  b = b || 0;
  const isTeacher = state.currentUser.role === 'teacher';
  if (!grade) {
    return `<div class="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">Select a grade level to see its sections and subjects.</div>`;
  }
  const blk = settingsDraft.blocks[b] || newSettingsBlock();
  const chosenSubjects = [...blk.subjects];
  const chosenSections = [...blk.sections];

  const knownSubjects = [...CORE_SUBJECTS, ...Object.values(ELECTIVE_BY_GRADE).flat()];
  const oldSubjects = chosenSubjects.filter(sub => !knownSubjects.includes(sub)); // from older versions: stay ticked, listed under Elective
  const subjectGroups = [
    { key: 'core', label: 'Core', items: CORE_SUBJECTS },
    { key: 'elective', label: 'Elective', items: [...(ELECTIVE_BY_GRADE[grade] || []), ...oldSubjects] }
  ];

  const knownSections = SECTION_GROUPS.flatMap(g => g.sections);
  const oldSections = chosenSections.filter(sec => !knownSections.includes(sec));
  const sectionGroups = SECTION_GROUPS.filter(g => g.grade === grade).map(g => ({ key: g.key, label: g.label, items: g.sections }));
  if (oldSections.length) sectionGroups.push({ key: 'other', label: 'Other (existing)', items: oldSections });

  return renderPickList('section', isTeacher ? 'Section(s) You Handle' : 'Your Section', sectionGroups, chosenSections, !isTeacher, b) +
         renderPickList('subject', 'Subjects', subjectGroups, chosenSubjects, false, b);
}

// One set of fields: grade level, cluster, sections, subjects
function settingsBlockHtml(b) {
  const blk = settingsDraft.blocks[b] || newSettingsBlock();
  return `
    <div class="space-y-5">
      <div>
        <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Grade Level</label>
        <select id="settingsGrade-${b}" onchange="settingsGradeChanged(this.value, ${b})" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
          <option value="" ${blk.grade ? '' : 'selected'}>Select grade level</option>
          ${GRADE_LEVELS.map(g => `<option value="${g}" ${blk.grade === g ? 'selected' : ''}>${g}</option>`).join('')}
        </select>
      </div>

      <div>
        <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Cluster</label>
        <div class="flex flex-wrap gap-x-5 gap-y-1">
          ${CLUSTERS.map(c => `
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" name="settingsCluster-${b}" value="${c}" ${blk.clusters.includes(c) ? 'checked' : ''} onchange="settingsClusterChanged(${b})" class="accent-[#701c1c]"> ${c}
            </label>`).join('')}
        </div>
      </div>

      <div id="settingsPickLists-${b}" class="space-y-5">${pickListsHtml(blk.grade, b)}</div>
    </div>`;
}

// Teachers only: horizontal line, then a + button (with a note) that opens another set of fields
function settingsExtraHtml() {
  const n = settingsDraft.blocks.length;
  const notes = ['', 'Note: fill if multilevel', 'Note: fill this up if teacher has 3 subjects'];
  let html = '';
  for (let b = 1; b < n; b++) {
    html += `
      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-black uppercase text-[#701c1c]">Additional Level ${b}</span>
          <button type="button" onclick="settingsRemoveBlock(${b})" class="text-[11px] font-bold text-rose-600 hover:text-rose-800"><i class="fa-solid fa-trash mr-1"></i>Remove</button>
        </div>
        ${settingsBlockHtml(b)}
      </div>
      <hr class="border-t-2 border-slate-300">`;
  }
  if (n < MAX_SETTINGS_BLOCKS) {
    html += `
      <div class="flex items-center gap-3">
        <button type="button" onclick="settingsAddBlock()" class="w-8 h-8 rounded-full bg-[#701c1c] hover:bg-[#521313] text-white text-lg font-bold leading-none flex items-center justify-center flex-shrink-0" title="Add another grade level, cluster, section and subjects">+</button>
        <span class="text-xs font-semibold text-slate-500 italic">${notes[n]}</span>
      </div>`;
  }
  return html;
}

function settingsRefreshExtra() {
  const holder = document.getElementById('settingsExtra');
  if (holder) holder.innerHTML = settingsExtraHtml();
  settingsUpdateCounts();
}
function settingsAddBlock() {
  if (settingsDraft.blocks.length >= MAX_SETTINGS_BLOCKS) return;
  settingsDraft.blocks.push(newSettingsBlock());
  settingsRefreshExtra();
}
function settingsRemoveBlock(b) {
  if (b < 1 || b >= settingsDraft.blocks.length) return;
  const blk = settingsDraft.blocks[b];
  if ((blk.grade || blk.clusters.length || blk.sections.size || blk.subjects.size) && !confirm('Remove this level and its sections and subjects?')) return;
  settingsDraft.blocks.splice(b, 1);
  settingsRefreshExtra();
  settingsScheduleSave();
}
function settingsClusterChanged(b) {
  const blk = settingsDraft.blocks[b];
  if (!blk) return;
  blk.clusters = Array.from(document.querySelectorAll('input[name="settingsCluster-' + b + '"]:checked')).map(i => i.value);
  settingsScheduleSave();
}

function renderSettingsTab() {
  const isTeacher = state.currentUser.role === 'teacher';

  return `
    <div class="no-print w-full space-y-4">
      <div class="bg-[#701c1c] text-white p-3 font-bold text-sm rounded-t-xl uppercase tracking-wider flex items-center gap-2">
        <i class="fa-solid fa-gear text-amber-400"></i> Settings
      </div>
      <div class="bg-white text-slate-800 rounded-xl border border-slate-300 shadow-sm w-full">
        <form onsubmit="settingsSubmit(event)" class="p-5 space-y-5">
          ${settingsBlockHtml(0)}

          ${isTeacher ? `
          <hr class="border-t-2 border-slate-300">
          <div id="settingsExtra" class="space-y-5">${settingsExtraHtml()}</div>` : ''}

          <div class="flex items-center justify-end gap-3 pt-1">
            <span id="settingsStatus" class="text-[11px] text-slate-400 mr-auto"></span>
            <button type="submit" class="px-5 py-2 rounded-lg text-xs font-bold bg-[#701c1c] text-white hover:bg-[#5a1616]">Save</button>
          </div>

          <!-- Delete account (always last) -->
          <div class="border-t border-slate-200 pt-4">
            <button type="button" onclick="deleteMyAccount()" class="w-full bg-transparent border border-rose-400 hover:bg-rose-50 text-rose-600 text-xs font-bold py-2 rounded-lg transition flex items-center justify-center gap-1.5">
              <i class="fa-solid fa-user-xmark"></i> Delete My Account
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

async function openSettings() {
  if (!state.currentUser) return;
  if (state.activeTab === 'SETTINGS') return;
  const user = state.currentUser;
  try { await fetchUser(user.name); } catch (err) { console.error(err); }
  const acc = userCache[userKey(user.name)] || {};
  const isTeacher = user.role === 'teacher';
  const toBlock = x => ({
    grade: x.grade || '',
    clusters: Array.isArray(x.clusters) ? [...x.clusters] : [],
    sections: new Set(Array.isArray(x.sections) ? x.sections : []),
    subjects: new Set(Array.isArray(x.subjects) ? x.subjects : [])
  });
  if (isTeacher && Array.isArray(acc.blocks) && acc.blocks.length) {
    settingsDraft = { blocks: acc.blocks.slice(0, MAX_SETTINGS_BLOCKS).map(toBlock) };
  } else {
    // accounts saved before extra levels existed: everything goes in the first block
    settingsDraft = { blocks: [toBlock({
      grade: acc.grade,
      clusters: acc.clusters,
      sections: isTeacher
        ? (Array.isArray(acc.classes) ? acc.classes : [])
        : (state.selectedClass && state.selectedClass !== DEFAULT_SECTION ? [state.selectedClass] : []),
      subjects: Array.isArray(acc.subjects) && acc.subjects.length ? acc.subjects : (isTeacher && acc.subject ? [acc.subject] : [])
    })] };
  }
  settingsDraftReady = true;
  state.activeTab = 'SETTINGS';
  state.editingAll = false;
  state.editingWeights = false;
  state.highlightAnnouncementId = null;
  saveSession();
  render();
  settingsUpdateCounts();
}

// Save: make sure everything is stored, then go back to the Home tab
async function closeSettings() {
  await settingsFlush();
  setActiveTab('HOME');
}

function settingsSubmit(e) {
  e.preventDefault();
  closeSettings(); // Save: make sure everything is stored, then close
}

function settingsToggleMenu(kind, b) {
  const menu = document.getElementById('settingsMenu-' + kind + '-' + b);
  if (menu) menu.classList.toggle('hidden');
}

function settingsShowPanel(kind, key, b) {
  const ns = kind + '-' + b;
  document.querySelectorAll('[data-panel="' + ns + '"]').forEach(p => p.classList.toggle('hidden', p.dataset.key !== key));
  document.querySelectorAll('[data-menu-item="' + ns + '"]').forEach(btn => btn.classList.toggle('bg-amber-100', btn.dataset.key === key));
  const box = document.getElementById('settingsBox-' + ns);
  if (box) box.classList.remove('hidden');
}

// Search bar above the subject checkboxes: hides the subjects that do not match
function settingsFilter(input) {
  const panel = input.closest('[data-panel]');
  if (!panel) return;
  const q = input.value.trim().toLowerCase();
  let shown = 0;
  panel.querySelectorAll('label[data-item]').forEach(l => {
    const match = !q || l.dataset.item.includes(q);
    l.style.display = match ? '' : 'none';
    if (match) shown++;
  });
  const none = panel.querySelector('[data-nomatch]');
  if (none) none.classList.toggle('hidden', shown > 0);
}

// Picking a grade level shows only that grade's sections and subjects
function settingsGradeChanged(grade, b) {
  b = b || 0;
  if (settingsDraft.blocks[b]) settingsDraft.blocks[b].grade = grade;
  const holder = document.getElementById('settingsPickLists-' + b);
  if (holder) holder.innerHTML = pickListsHtml(grade, b);
  settingsUpdateCounts();
  settingsScheduleSave();
}

// A student has ONE section, so ticking a section unticks the others; teachers can tick several
function settingsPicked(kind, box, single, b) {
  b = b || 0;
  const blk = settingsDraft.blocks[b];
  if (!blk) return;
  const set = kind === 'section' ? blk.sections : blk.subjects;
  if (box.checked) {
    if (single) {
      set.clear();
      document.querySelectorAll('input[name="settings-' + kind + '-' + b + '"]').forEach(other => { if (other !== box) other.checked = false; });
    }
    set.add(box.value);
  } else {
    set.delete(box.value);
  }
  settingsUpdateCounts();
  settingsScheduleSave();
}

function settingsUpdateCounts() {
  document.querySelectorAll('[data-count-ns]').forEach(el => {
    el.textContent = document.querySelectorAll('[data-panel="' + el.dataset.countNs + '"][data-key="' + el.dataset.countKey + '"] input:checked').length;
  });
}

function settingsStatus(text) {
  const el = document.getElementById('settingsStatus');
  if (el) el.textContent = text;
}

// Autosave: a moment after the last change, everything is stored online
function settingsScheduleSave() {
  if (settingsTimer) clearTimeout(settingsTimer);
  settingsStatus('Saving...');
  settingsTimer = setTimeout(() => {
    settingsTimer = null;
    settingsQueue = settingsQueue.then(persistSettings);
  }, 500);
}

async function settingsFlush() {
  if (settingsTimer) {
    clearTimeout(settingsTimer);
    settingsTimer = null;
    settingsQueue = settingsQueue.then(persistSettings);
  }
  await settingsQueue;
}

async function settingsCancelPending() {
  if (settingsTimer) { clearTimeout(settingsTimer); settingsTimer = null; }
  await settingsQueue;
}

async function persistSettings() {
  const user = state.currentUser;
  const gradeEl = document.getElementById('settingsGrade-0');
  if (!user || state.activeTab !== 'SETTINGS' || !settingsDraftReady || !gradeEl) return;

  const isTeacher = user.role === 'teacher';
  const key = userKey(user.name);
  // every block with something filled in (the first one always counts)
  const blocks = settingsDraft.blocks
    .map(x => ({ grade: x.grade || '', clusters: [...x.clusters], sections: [...x.sections], subjects: [...x.subjects] }))
    .filter((x, i) => i === 0 || x.grade || x.clusters.length || x.sections.length || x.subjects.length);
  const grade = blocks[0].grade;
  const clusters = blocks[0].clusters;
  // the rest of the app uses one flat list of sections and subjects: everything from all blocks together
  const subjects = [...new Set(blocks.flatMap(x => x.subjects))];
  const sections = [...new Set(blocks.flatMap(x => x.sections))];

  try {
    const update = { grade, clusters, subjects };

    if (isTeacher) {
      update.classes = sections;
      update.blocks = blocks;
    } else {
      const newSection = sections[0] || DEFAULT_SECTION;
      const oldSection = state.selectedClass;
      if (newSection !== oldSection) {
        // Move the student's grade record to the new section (scores are kept)
        const oldRef = db.collection('students').doc(docKey(oldSection, key));
        const snap = await oldRef.get();
        const acc = userCache[key] || {};
        const record = snap.exists ? snap.data() : { id: Date.now(), name: user.name, nameKey: key, sex: acc.sex || 'Male', scores: blankScores() };
        const batch = db.batch();
        batch.set(db.collection('students').doc(docKey(newSection, key)), { ...record, section: newSection });
        if (snap.exists) batch.delete(oldRef);
        await batch.commit();
      }
      update.section = newSection;
    }

    await db.collection('users').doc(key).set(update, { merge: true });
    await fetchUser(user.name);

    if (isTeacher) {
      const mine = getTeacherClasses(user.name);
      if (!mine.includes(state.selectedClass)) state.selectedClass = mine[0];
    } else if (state.selectedClass !== update.section) {
      state.selectedClass = update.section;
      await startListeners(); // reload the grade record and class settings for the new section
    }
    const mineSubjects = getUserSubjects(user.name);
    if (!mineSubjects.includes(state.activeSubject)) state.activeSubject = mineSubjects[0];

    state.editingAll = false;
    saveSession();
    if (!settingsTimer) settingsStatus('All changes saved');
  } catch (err) {
    console.error(err);
    settingsStatus('Could not save. Check the internet connection.');
  }
}

// Any signed-in user: permanently delete their own account
async function deleteMyAccount() {
  const user = state.currentUser;
  if (!user) return;
  const sure = user.role === 'student'
    ? confirm('Delete your account and grade records?\n\nIt stays in the Trash for ' + TRASH_DAYS + ' days. If you log in again during that time you can retrieve it. After that it is deleted for good.')
    : confirm('Permanently delete your account?\n\nYou will need to sign up again to log in.\n\nThis cannot be undone.');
  if (!sure) return;

  await settingsCancelPending(); // no pending settings save may re-create the account
  const key = userKey(user.name);
  try {
    // 1. Students: keep a copy in the Trash, then remove their grade record
    if (user.role === 'student') {
      let me = (state.classesData[state.selectedClass] || []).find(st => userKey(st.name) === key);
      if (!me) {
        const snap = await db.collection('students').doc(docKey(state.selectedClass, key)).get();
        me = snap.exists ? snap.data() : { id: Date.now(), name: user.name, sex: (userCache[key] || {}).sex || 'Male', scores: blankScores() };
      }
      await archiveStudent(me, state.selectedClass, user.name);
      await db.collection('students').doc(docKey(state.selectedClass, key)).delete();
    }
    // 2. Remove the login account and the saved profile picture
    await db.collection('users').doc(key).delete();
    await db.collection('avatars').doc(key).delete();
  } catch (err) {
    console.error(err);
    alert('Your account could not be deleted. Please check the internet connection and try again.');
    return;
  }
  delete userCache[key];

  handleLogout();
  state.successMsg = 'Your account has been deleted.';
  render();
}

// ===== EXPORT TO EXCEL (the online database -> one .xlsx file for each section) =====
// Every file holds: "Accounts" (the learners of that section: name, sex, grade level, cluster, subjects) and one
// class-record sheet for each subject the logged-in teacher handles. Passwords and LRNs are never exported.
function buildRecordSheet(section, subject) {
  const cfg = getHpsConfig(section, subject);
  const keys = ['ww', 'pt'].concat(getGroupWeights(subject).qa > 0 ? ['qa'] : []);
  const label = { ww: 'WW', pt: 'PT', qa: 'EXAM' };
  const qaName = i => qaLabel(cfg, i);

  const header = ['Learner Name', 'Sex'];
  const hpsRow = ['Highest Possible Score', ''];
  keys.forEach(k => {
    cfg[k].forEach((hps, i) => { header.push(k === 'qa' ? qaName(i) : label[k] + ' ' + (i + 1)); hpsRow.push(hps); });
    header.push(label[k] + ' Total');
    hpsRow.push(hpsSum(cfg[k]));
  });
  header.push('Initial Grade', 'Term Grade', 'Descriptor', 'Teacher Comment', 'Learner Replies');
  hpsRow.push('', '', '', '', '');

  const { males, females } = getGroupedAndSortedRoster(state.classesData[section] || []);
  const rows = [header, hpsRow];
  males.concat(females).forEach(st => {
    const scores = getStudentScores(st, section, subject);
    const r = computeGrades(scores, cfg, subject);
    const row = [st.name, st.sex || ''];
    keys.forEach(k => { scores[k].forEach(v => row.push(v)); row.push(r.totals[k]); });
    const c = getStudentComment(st, subject);
    row.push(Number(r.initial.toFixed(2)), r.term, r.descriptor, c ? c.text : '', c && c.replies ? c.replies.map(x => x.text).join(' | ') : '');
    rows.push(row);
  });
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = header.map((h, i) => ({ wch: i === 0 ? 30 : (i >= header.length - 2 ? 40 : 11) }));
  return ws;
}

async function exportSectionFile(section) {
  const me = state.currentUser;
  const join = a => Array.isArray(a) ? a.join(', ') : '';

  const snap = await db.collection('users').where('section', '==', section).get();
  const accounts = [['Name', 'Sex', 'Section', 'Grade Level', 'Cluster', 'Subjects']];
  snap.docs.map(d => d.data())
    .filter(u => u.role === 'student')
    .sort((x, y) => String(x.name).localeCompare(String(y.name)))
    .forEach(u => accounts.push([u.name, u.sex || '', u.section || '', u.grade || '', join(u.clusters), join(u.subjects)]));
  const wsAccounts = XLSX.utils.aoa_to_sheet(accounts);
  wsAccounts['!cols'] = [30, 8, 16, 12, 16, 50].map(w => ({ wch: w }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsAccounts, 'Accounts');
  const used = new Set(['Accounts']);
  getTeacherSubjects(me.name).forEach(subject => {
    let name = ('Record ' + subject).replace(/[\[\]:*?\/\\]/g, '').slice(0, 31);
    for (let n = 2; used.has(name); n++) name = name.slice(0, 28) + ' ' + n;
    used.add(name);
    XLSX.utils.book_append_sheet(wb, buildRecordSheet(section, subject), name);
  });
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, ('GINTO-EduTrack_' + section + '_' + stamp + '.xlsx').replace(/\s+/g, '_'));
}

// all = false: the section on screen. all = true: one separate file for each section the teacher handles.
async function exportToExcel(all) {
  if (!isTeacherUser()) return;
  if (!window.XLSX) {
    alert('The Excel library did not load. Please check the internet connection and refresh the page.');
    return;
  }
  const sections = all === true ? getTeacherClasses(state.currentUser.name) : [state.selectedClass];
  if (sections.length > 1 && !confirm(sections.length + ' Excel files (one per section) will be downloaded. Continue?')) return;
  try {
    for (let i = 0; i < sections.length; i++) {
      await exportSectionFile(sections[i]);
      if (i < sections.length - 1) await new Promise(r => setTimeout(r, 600)); // browsers handle back-to-back downloads better with a short pause
    }
  } catch (err) {
    console.error(err);
    alert('The Excel file could not be made. Please check the internet connection and try again.');
  }
}

// ===== TRASH (deleted student accounts are kept for 30 days) and FORGOT PASSWORD =====
const TRASH_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

function trashDaysLeft(entry) {
  return Math.max(0, Math.ceil((entry.deletedAt + TRASH_DAYS * DAY_MS - Date.now()) / DAY_MS));
}
const fmtTrashDate = ts => new Date(ts).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

// Copies the learner's account, grade record and picture into the "trash" collection
async function archiveStudent(student, section, deletedBy) {
  const key = userKey(student.name);
  const [userSnap, avatarSnap] = await Promise.all([
    db.collection('users').doc(key).get(),
    db.collection('avatars').doc(key).get()
  ]);
  const now = Date.now();
  const record = JSON.parse(JSON.stringify({ ...student, section, nameKey: key }));
  await db.collection('trash').doc(key).set({
    key, name: student.name, section,
    user: userSnap.exists ? userSnap.data() : null,
    student: record,
    deletedAt: now,
    expireAt: new Date(now + TRASH_DAYS * DAY_MS), // lets you add a Firestore "time to live" policy on this field if you want the database itself to clean up
    deletedBy
  });
  if (avatarSnap.exists) await db.collection('trashAvatars').doc(key).set(avatarSnap.data());
}

async function removeTrashEntry(key) {
  await db.collection('trash').doc(key).delete();
  await db.collection('trashAvatars').doc(key).delete().catch(() => {});
}

// Deletes every trash entry older than 30 days
async function purgeExpiredTrash() {
  const snap = await db.collection('trash').where('deletedAt', '<', Date.now() - TRASH_DAYS * DAY_MS).get();
  await Promise.all(snap.docs.map(d => removeTrashEntry(d.id)));
}

// Puts the account, grade record and picture back. Throws 'NAME_TAKEN', 'EXPIRED' or 'MISSING'.
async function restoreTrashEntry(key) {
  const snap = await db.collection('trash').doc(key).get();
  if (!snap.exists) throw new Error('MISSING');
  const e = snap.data();
  if (trashDaysLeft(e) <= 0) { await removeTrashEntry(key); throw new Error('EXPIRED'); }
  if ((await db.collection('users').doc(key).get()).exists) throw new Error('NAME_TAKEN');

  const batch = db.batch();
  if (e.user) batch.set(db.collection('users').doc(key), e.user);
  batch.set(db.collection('students').doc(docKey(e.section, key)), e.student);
  await batch.commit();
  const av = await db.collection('trashAvatars').doc(key).get();
  if (av.exists) await db.collection('avatars').doc(key).set(av.data());
  await removeTrashEntry(key);
  return e;
}

const trashErrorText = err => ({
  NAME_TAKEN: 'Another account already uses that name, so it could not be restored.',
  EXPIRED: 'That account was in the Trash for more than ' + TRASH_DAYS + ' days and has been deleted for good.',
  MISSING: 'That account is no longer in the Trash.'
}[err && err.message] || 'It could not be restored. Please check the internet connection and try again.');

// --- Teacher: Trash window on the record page ---
async function openTrash() {
  if (!isTeacherUser()) return;
  state.showTrash = true;
  state.trashLoading = true;
  render();
  try {
    await purgeExpiredTrash();
    const snap = await db.collection('trash').get();
    const mine = getTeacherClasses(state.currentUser.name);
    state.trashItems = snap.docs.map(d => d.data())
      .filter(e => mine.includes(e.section) || e.section === state.selectedClass)
      .sort((x, y) => y.deletedAt - x.deletedAt);
  } catch (err) {
    console.error(err);
    state.trashItems = [];
    alert('The Trash could not be loaded. Please check the internet connection and try again.');
  }
  state.trashLoading = false;
  render();
}

function closeTrash() {
  state.showTrash = false;
  render();
}

function renderTrashModal() {
  const items = state.trashItems;
  return `
    <div class="no-print fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
        <div class="bg-[#701c1c] text-white px-5 py-3 flex items-center justify-between">
          <h3 class="text-sm font-black uppercase tracking-wider text-amber-400"><i class="fa-solid fa-trash-can mr-2"></i>Trash</h3>
          <button type="button" onclick="closeTrash()" class="text-amber-300 hover:text-white text-lg leading-none" title="Close">&times;</button>
        </div>
        <div class="p-5 overflow-y-auto space-y-3">
          <p class="text-[11px] text-slate-500">Deleted learner accounts stay here for ${TRASH_DAYS} days. Restoring brings back the login account, the picture and every score and comment. After ${TRASH_DAYS} days they are deleted for good.</p>
          ${state.trashLoading ? `<div class="text-xs text-slate-500 py-6 text-center">Loading...</div>` :
            items.length === 0 ? `<div class="text-xs text-slate-400 py-6 text-center">The Trash is empty.</div>` :
            items.map(e => `
              <div class="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center gap-3">
                <div class="flex-grow min-w-0">
                  <div class="text-xs font-bold text-slate-800 break-words">${escapeHtml(e.name)}</div>
                  <div class="text-[10px] text-slate-500">${escapeHtml(e.section)} &bull; deleted ${fmtTrashDate(e.deletedAt)}${e.deletedBy === e.name ? ' by the learner' : (e.deletedBy ? ' by ' + escapeHtml(e.deletedBy) : '')}</div>
                  <div class="text-[10px] font-bold ${trashDaysLeft(e) <= 5 ? 'text-rose-600' : 'text-amber-600'}">${trashDaysLeft(e)} day${trashDaysLeft(e) === 1 ? '' : 's'} left</div>
                </div>
                <button onclick="restoreFromTrash('${e.key}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg"><i class="fa-solid fa-rotate-left mr-1"></i>Restore</button>
                <button onclick="deleteForever('${e.key}')" class="border border-rose-300 text-rose-600 hover:bg-rose-50 text-xs font-bold px-3 py-1.5 rounded-lg" title="Delete this account for good"><i class="fa-solid fa-xmark mr-1"></i>Delete forever</button>
              </div>`).join('')}
        </div>
      </div>
    </div>`;
}

async function restoreFromTrash(key) {
  if (!isTeacherUser()) return;
  try {
    await restoreTrashEntry(key);
  } catch (err) {
    if (!['NAME_TAKEN', 'EXPIRED', 'MISSING'].includes(err && err.message)) console.error(err);
    alert(trashErrorText(err));
    if (err && (err.message === 'EXPIRED' || err.message === 'MISSING')) state.trashItems = state.trashItems.filter(e => e.key !== key);
    render();
    return;
  }
  state.trashItems = state.trashItems.filter(e => e.key !== key);
  render();
}

async function deleteForever(key) {
  if (!isTeacherUser()) return;
  const e = state.trashItems.find(x => x.key === key);
  if (!e || !confirm('Delete "' + e.name + '" for good?\n\nThis cannot be undone.')) return;
  try {
    await removeTrashEntry(key);
    state.trashItems = state.trashItems.filter(x => x.key !== key);
  } catch (err) {
    console.error(err);
    alert('It could not be deleted. Please check the internet connection and try again.');
  }
  render();
}

// --- Student: a deleted account can be retrieved by logging in again ---
async function findDeletedAccount(name, lrn) {
  const key = userKey(name);
  const snap = await db.collection('trash').doc(key).get();
  if (!snap.exists) return null;
  const e = snap.data();
  if (trashDaysLeft(e) <= 0) { await removeTrashEntry(key).catch(() => {}); return null; }
  if (!e.user || e.user.lrnHash !== await hashLrn(lrn)) return null;
  return e;
}

function renderRetrieveView() {
  const info = state.retrieveInfo;
  if (!info) return renderLoginForm();
  return `
    <div class="login-container">
      <div class="wrapper">
        <h1>Welcome back</h1>
        <div class="subtitle">Guiguinto National Vocational High School</div>
        ${state.errorMsg ? `
          <div style="background: rgba(225, 29, 72, 0.2); border: 1px solid rgba(225, 29, 72, 0.5); color: #fecdd3; font-size: 11px; padding: 8px 12px; border-radius: 8px; margin-bottom: 15px; text-align: center; font-weight: 500;">${state.errorMsg}</div>
        ` : ''}
        <p style="font-size: 13px; text-align: center; line-height: 1.6; margin: 10px 0 18px;">
          <strong>${escapeHtml(info.name)}</strong>, your account was deleted on ${fmtTrashDate(info.deletedAt)}.<br>
          It will be removed for good in <strong style="color: #fcd34d;">${info.daysLeft} day${info.daysLeft === 1 ? '' : 's'}</strong>.
        </p>
        <button type="button" class="btn" onclick="retrieveMyAccount()">Retrieve my account</button>
        <p class="link"><a href="#" onclick="state.retrieveInfo = null; switchView('login'); return false;">Back to login</a></p>
      </div>
    </div>`;
}

async function retrieveMyAccount() {
  const info = state.retrieveInfo;
  if (!info) return;
  try {
    await restoreTrashEntry(info.key);
  } catch (err) {
    if (!['NAME_TAKEN', 'EXPIRED', 'MISSING'].includes(err && err.message)) console.error(err);
    state.errorMsg = trashErrorText(err);
    render();
    return;
  }
  state.retrieveInfo = null;
  state.view = 'login';
  state.errorMsg = '';
  state.successMsg = 'Your account has been retrieved. Please log in.';
  render();
}

// --- FORGOT PASSWORD: a teacher sets a new password, a student sets a new LRN (what is stored is only a one-way hash, so the old one cannot be shown) ---
function renderForgotForm() {
  const teacher = state.forgotRole === 'teacher';
  return `
    <div class="login-container">
      <div class="wrapper">
        <form onsubmit="handleForgot(event)">
          <h1 style="font-size: 26px;">Forgot Password</h1>
          <div class="subtitle">Confirm it is you, then choose a new one</div>

          ${state.errorMsg ? `
            <div style="background: rgba(225, 29, 72, 0.2); border: 1px solid rgba(225, 29, 72, 0.5); color: #fecdd3; font-size: 11px; padding: 8px 12px; border-radius: 8px; margin-bottom: 15px; text-align: center; font-weight: 500;">
              <i class='bx bx-error-circle mr-1'></i> ${state.errorMsg}
            </div>
          ` : ''}

          <div class="input-box">
            <select id="forgotRole" onchange="toggleForgotRole(this.value)">
              <option value="student" ${teacher ? '' : 'selected'}>I am a Student</option>
              <option value="teacher" ${teacher ? 'selected' : ''}>I am a Teacher</option>
            </select>
          </div>
          <div class="input-box">
            <input type="text" id="forgotName" placeholder="Full Name (Surname First)" required autocomplete="off">
            <i class='bx bxs-user'></i>
          </div>

          <div id="forgotTeacherFields" style="display: ${teacher ? 'block' : 'none'};">
            <div class="input-box">
              <input type="email" id="forgotEmail" placeholder="Email used at sign-up" ${teacher ? 'required' : ''} autocomplete="off">
              <i class='bx bxs-envelope'></i>
            </div>
            <div class="input-box">
              <input type="password" id="forgotNewPass" placeholder="New Password (starts with ${TEACHER_PASSWORD_PREFIX})" ${teacher ? 'required' : ''} autocomplete="new-password">
              <i class='bx bx-hide' onclick="togglePassword('forgotNewPass', this)" style="cursor: pointer; user-select: none;"></i>
            </div>
          </div>

          <div id="forgotStudentFields" style="display: ${teacher ? 'none' : 'block'};">
            <div class="input-box">
              <select id="forgotSex" ${teacher ? '' : 'required'}>
                <option value="" disabled selected>Select Sex</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div class="input-box">
              <input type="text" id="forgotSection" placeholder="Your Section (leave blank if none)" maxlength="60" autocomplete="off">
              <i class='bx bxs-school'></i>
            </div>
            <div class="input-box">
              <input type="password" id="forgotNewLrn" placeholder="New LRN / Password (12 digits)" maxlength="12" ${teacher ? '' : 'required'} autocomplete="off">
              <i class='bx bx-hide' onclick="togglePassword('forgotNewLrn', this)" style="cursor: pointer; user-select: none;"></i>
            </div>
          </div>

          <div class="input-box">
            <input type="password" id="forgotConfirm" placeholder="Confirm New Password" required autocomplete="new-password">
            <i class='bx bx-hide' onclick="togglePassword('forgotConfirm', this)" style="cursor: pointer; user-select: none;"></i>
          </div>

          <button type="submit" class="btn">Reset Password</button>
          <p class="link"><a href="#" onclick="switchView('login'); return false;">Back to login</a></p>
        </form>
      </div>
    </div>`;
}

function toggleForgotRole(role) {
  state.forgotRole = role;
  const teacher = role === 'teacher';
  document.getElementById('forgotTeacherFields').style.display = teacher ? 'block' : 'none';
  document.getElementById('forgotStudentFields').style.display = teacher ? 'none' : 'block';
  document.getElementById('forgotEmail').required = teacher;
  document.getElementById('forgotNewPass').required = teacher;
  document.getElementById('forgotSex').required = !teacher;
  document.getElementById('forgotNewLrn').required = !teacher;
}

async function handleForgot(e) {
  e.preventDefault();
  const btn = e.submitter;
  if (btn) { btn.disabled = true; btn.textContent = 'Please wait...'; }
  const fail = msg => { state.errorMsg = msg; render(); };
  const unverified = 'We could not confirm those details. Please check them and try again.';

  try {
    const role = document.getElementById('forgotRole').value;
    state.forgotRole = role;
    const name = document.getElementById('forgotName').value.trim();
    const confirmText = document.getElementById('forgotConfirm').value;
    const account = await fetchUser(name);

    if (role === 'teacher') {
      const email = document.getElementById('forgotEmail').value.trim().toLowerCase();
      const newPass = document.getElementById('forgotNewPass').value;
      if (!account || account.role !== 'teacher' || String(account.email || '').trim().toLowerCase() !== email) return fail(unverified);
      if (!newPass.startsWith(TEACHER_PASSWORD_PREFIX) || newPass.length === TEACHER_PASSWORD_PREFIX.length) {
        return fail('The new password must start with ' + TEACHER_PASSWORD_PREFIX + ' followed by your own chosen password.');
      }
      if (newPass !== confirmText) return fail('The two passwords do not match.');
      await db.collection('users').doc(userKey(account.name)).set({ passHash: await hashPassword(account.name, newPass) }, { merge: true });
    } else {
      const sex = document.getElementById('forgotSex').value;
      const section = document.getElementById('forgotSection').value.trim();
      const newLrn = document.getElementById('forgotNewLrn').value.trim();
      let verified = account && account.role === 'student' && account.sex === sex;
      // the section only counts once the learner has set one in Settings
      if (verified && account.section && account.section !== DEFAULT_SECTION) verified = classMatchKey(section) === classMatchKey(account.section);
      if (!verified) return fail(unverified);
      if (!/^[0-9]{12}$/.test(newLrn)) return fail('The new LRN must be exactly 12 digits (numbers only).');
      if (newLrn !== confirmText) return fail('The two entries do not match.');
      const lrnHash = await hashLrn(newLrn);
      const taken = await db.collection('users').where('lrnHash', '==', lrnHash).limit(1).get();
      if (!taken.empty && taken.docs[0].id !== userKey(account.name)) return fail('That LRN is already used by another account.');
      await db.collection('users').doc(userKey(account.name)).set({ lrnHash }, { merge: true });
    }

    state.view = 'login';
    state.errorMsg = '';
    state.successMsg = 'Your password has been reset. Please log in with the new one.';
    render();
  } catch (err) {
    console.error(err);
    fail('Could not reach the online database. Please check the internet connection and try again.');
  }
}

// Helpers
function startEditAll() {
  if (!isTeacherUser()) return;
  state.editingAll = true;
  render();
}

// --- Auto-save: every score typed is stored right away and the grades update live ---
let saveTimer = null;

function flushPendingSave() {
  if (saveTimer === null) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  saveAll();
  applyDeferredSnapshots();
}

function scheduleSave() {
  if (saveTimer !== null) clearTimeout(saveTimer);
  saveTimer = setTimeout(flushPendingSave, 250);
}

window.addEventListener('beforeunload', flushPendingSave);

// Red flash on the score box and a short message at the bottom of the screen
function flashScoreError(inp, message) {
  const oldOutline = inp.style.outline;
  inp.style.outline = '2px solid #e11d48';
  setTimeout(() => { inp.style.outline = oldOutline; }, 700);
  let toast = document.getElementById('scoreToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'scoreToast';
    toast.className = 'no-print';
    toast.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#be123c;color:#fff;font-size:12px;font-weight:600;padding:8px 14px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,.3);z-index:9999';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.remove(), 2200);
}

function onScoreInput(inp, studentId, group, idx) {
  if (!isTeacherUser()) return;
  const section = state.selectedClass;
  const subject = state.activeSubject;
  const student = (state.classesData[section] || []).find(st => st.id === studentId);
  if (!student) return;

  const hps = parseFloat(inp.max);
  const v = parseFloat(inp.value);
  const cfg = getHpsConfig(section, subject);
  const scores = getStudentScores(student, section, subject);

  // a score above the highest possible score (or below 0) is rejected: the box goes back to what it had
  if (v > hps || v < 0) {
    inp.value = scores[group][idx];
    inp.select();
    flashScoreError(inp, v < 0 ? 'A score cannot be below 0.' : 'That score is higher than the highest possible score (' + fmtNum(hps) + ').');
    return;
  }
  scores[group][idx] = v >= 0 ? Math.round(v * 100) / 100 : 0; // a blank box counts as 0
  student.scores = student.scores || {};
  student.scores[subject] = scores;

  // refresh this learner's totals and grades without redrawing the table (keeps the cursor in the box)
  const r = computeGrades(scores, cfg, subject);
  const setText = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  ['ww', 'pt', 'qa'].forEach(k => {
    setText(`tot-${studentId}-${k}`, fmtNum(r.totals[k]));
    setText(`ps-${studentId}-${k}`, r.ps[k].toFixed(2));
    setText(`ws-${studentId}-${k}`, r.ws[k].toFixed(2));
  });
  setText(`init-${studentId}`, r.initial.toFixed(2));
  setText(`term-${studentId}`, r.term);
  setText(`desc-${studentId}`, r.descriptor);

  scheduleSave();
}

// Enter in a score box moves DOWN to the same activity of the next learner (Shift+Enter moves up).
// After the last learner it continues at the first learner of the next activity column.
function onScoreKeydown(ev, studentId, group, idx) {
  if (ev.key !== 'Enter') return;
  ev.preventDefault();
  const section = state.selectedClass;
  const { males, females } = getGroupedAndSortedRoster(state.classesData[section] || []);
  const order = [...males, ...females]; // same top-to-bottom order as the table
  const cfg = getHpsConfig(section, state.activeSubject);
  const columns = [];
  ['ww', 'pt', 'qa'].forEach(k => cfg[k].forEach((_, i) => columns.push([k, i])));
  const exists = (sid, k, i) => document.getElementById(`edit-${sid}-${k}-${i}`);

  let row = order.findIndex(st => st.id === studentId);
  let col = columns.findIndex(([k, i]) => k === group && i === idx);
  if (row < 0 || col < 0) return;

  const step = ev.shiftKey ? -1 : 1;
  for (let tries = 0; tries <= order.length * columns.length; tries++) {
    row += step;
    if (row >= order.length) { row = 0; col = (col + 1) % columns.length; }
    else if (row < 0) { row = order.length - 1; col = (col - 1 + columns.length) % columns.length; }
    const next = exists(order[row].id, columns[col][0], columns[col][1]);
    if (next) { next.focus(); return; }
  }
}

// Teacher: open / close the panel for changing the Written Works / Performance Tasks / Examinations percentages
function toggleWeightsPanel(open) {
  if (!isTeacherUser()) return;
  state.editingWeights = !!open;
  render();
  if (open) updateWeightsTotal();
}

function readWeightInputs() {
  const out = {};
  ['ww', 'pt', 'qa'].forEach(k => {
    const el = document.getElementById('weight-' + k);
    const v = el ? parseFloat(el.value) : NaN;
    out[k] = Number.isFinite(v) ? v : NaN;
  });
  return out;
}

function updateWeightsTotal() {
  const w = readWeightInputs();
  const total = ['ww', 'pt', 'qa'].reduce((a, k) => a + (Number.isFinite(w[k]) ? w[k] : 0), 0);
  const el = document.getElementById('weight-total');
  if (!el) return;
  const ok = Math.abs(total - 100) < 0.005;
  el.textContent = fmtNum(total) + '%' + (ok ? '' : ' (must be 100%)');
  el.className = ok ? 'text-emerald-600' : 'text-rose-600';
}

function saveWeights() {
  if (!isTeacherUser()) return;
  const w = readWeightInputs();
  if (!['ww', 'pt', 'qa'].every(k => w[k] >= 0 && w[k] <= 100)) {
    alert('Each percentage must be a number from 0 to 100.');
    return;
  }
  const total = w.ww + w.pt + w.qa;
  if (Math.abs(total - 100) >= 0.005) {
    alert('The three percentages must add up to exactly 100%. They add up to ' + fmtNum(total) + '% right now.');
    return;
  }
  const cfg = ensureHpsConfig(state.selectedClass, state.activeSubject);
  cfg.weights = { ww: fmtNum(w.ww), pt: fmtNum(w.pt), qa: fmtNum(w.qa) };
  state.editingWeights = false;
  saveAll();
  render();
}

function resetWeights() {
  if (!isTeacherUser()) return;
  const saved = state.hpsConfig[state.selectedClass] && state.hpsConfig[state.selectedClass][state.activeSubject];
  if (saved) delete saved.weights;
  state.editingWeights = false;
  saveAll();
  render();
}

function finishEditing() {
  flushPendingSave();
  state.editingAll = false;
  render();
}

// Reads every score box on screen into the saved data (clamped 0..highest possible score)
function applyEditedScores() {
  const section = state.selectedClass;
  const subject = state.activeSubject;
  const cfg = getHpsConfig(section, subject);
  (state.classesData[section] || []).forEach(student => {
    const scores = getStudentScores(student, section, subject);
    let touched = false;
    ['ww', 'pt', 'qa'].forEach(k => {
      cfg[k].forEach((hps, i) => {
        const inp = document.getElementById(`edit-${student.id}-${k}-${i}`);
        if (!inp) return;
        touched = true;
        let v = parseFloat(inp.value);
        if (!(v >= 0)) v = 0;                                      // blank / invalid = 0
        scores[k][i] = Math.round(Math.min(v, hps) * 100) / 100;   // never above the highest possible score
      });
    });
    if (touched) {
      student.scores = student.scores || {};
      student.scores[subject] = scores;
    }
  });
}

// Teacher-only: permanently remove a student's account and grade record
async function deleteStudent(studentId) {
  if (!state.currentUser || state.currentUser.role !== 'teacher') return;
  const roster = state.classesData[state.selectedClass] || [];
  const student = roster.find(s => s.id === studentId);
  if (!student) return;

  if (!confirm('Move "' + student.name + '" to the Trash?\n\nTheir account and grade records can be restored from the Trash for ' + TRASH_DAYS + ' days. After that they are deleted for good.')) return;
  if (state.editingAll) applyEditedScores(); // keep what was typed for the other learners

  const key = userKey(student.name);

  // 1. Keep a copy in the Trash first; if that fails, nothing is deleted
  try {
    await archiveStudent(student, state.selectedClass, state.currentUser.name);
  } catch (err) {
    console.error(err);
    alert('The account could not be moved to the Trash, so nothing was deleted. Please check the internet connection and try again.');
    return;
  }

  // 2. Remove the login account and saved picture (so they can't log in any more)
  db.collection('users').doc(key).delete().catch(reportSaveError);
  db.collection('avatars').doc(key).delete().catch(reportSaveError);
  delete userCache[key];

  // 3. Remove from the class roster (all subjects' scores live on the student object);
  //    saveAll() then deletes the grade record online
  state.classesData[state.selectedClass] = (state.classesData[state.selectedClass] || []).filter(s => s.id !== studentId);

  saveAll();
  render();
}

// Teacher: change the highest possible score of one activity column
function setHps(group, idx, value) {
  if (!isTeacherUser()) return;
  const section = state.selectedClass;
  const subject = state.activeSubject;
  const cfg = ensureHpsConfig(section, subject);

  let v = parseFloat(value);
  if (!(v > 0)) {
    alert('The highest possible score must be a number greater than 0.');
    render();
    return;
  }
  v = Math.min(Math.round(v * 100) / 100, 1000);

  const roster = state.classesData[section] || [];
  const over = roster.filter(st => getStudentScores(st, section, subject)[group][idx] > v);
  if (over.length > 0 && !confirm(over.length + ' student(s) already have a score higher than ' + v + ' in this column. Their scores will be lowered to ' + v + '.\n\nContinue?')) {
    render();
    return;
  }

  if (state.editingAll) applyEditedScores();
  cfg[group][idx] = v;
  roster.forEach(st => {
    const sc = getStudentScores(st, section, subject);
    if (sc[group][idx] > v) sc[group][idx] = v;
    st.scores = st.scores || {};
    st.scores[subject] = sc;
  });
  saveAll();
  render();
}

// Name of one activity column, e.g. "Written Work 3" or "ST2"
function activityName(group, cfg, i) {
  if (group === 'qa') return qaLabel(cfg, i);
  return (group === 'ww' ? 'Written Work ' : 'Performance Task ') + (i + 1);
}

// Inserts or removes one column at a position, for the config and for every student's scores in the section
function spliceActivity(section, subject, group, idx, removeIt, hps, label) {
  const cfg = ensureHpsConfig(section, subject);
  // make every student's saved scores match the current columns first, so positions line up
  syncScoresToConfig(section, subject);
  if (group === 'qa') {
    const labels = cfg.qa.map((_, i) => qaLabel(cfg, i));
    if (removeIt) labels.splice(idx, 1); else labels.splice(idx, 0, label);
    cfg.qaLabels = labels;
  }
  if (removeIt) cfg[group].splice(idx, 1); else cfg[group].splice(idx, 0, hps);
  (state.classesData[section] || []).forEach(st => {
    const arr = st.scores[subject][group];
    if (removeIt) arr.splice(idx, 1); else arr.splice(idx, 0, 0);
  });
  syncScoresToConfig(section, subject);
}

// Teacher: add another activity column (e.g. Written Work 6). Examinations: bring back a removed ST1 / ST2 / TE.
function addActivity(group) {
  if (!isTeacherUser()) return;
  const section = state.selectedClass;
  const subject = state.activeSubject;
  const cfg = ensureHpsConfig(section, subject);

  if (group === 'qa') {
    const have = cfg.qa.map((_, i) => qaLabel(cfg, i));
    const missing = QA_LABELS.filter(l => !have.includes(l));
    if (!missing.length) { alert('All three examinations (ST1, ST2 and TE) are already in the record.'); return; }
    const label = missing[0];
    if (state.editingAll) applyEditedScores();
    // keep ST1, ST2, TE in their usual order
    let idx = have.filter(l => QA_LABELS.indexOf(l) < QA_LABELS.indexOf(label)).length;
    spliceActivity(section, subject, 'qa', idx, false, HPS.qa[QA_LABELS.indexOf(label)] || 25, label);
    saveAll();
    render();
    return;
  }

  if (cfg[group].length >= MAX_ACTIVITIES[group]) {
    alert('You can have at most ' + MAX_ACTIVITIES[group] + ' ' + GROUP_NAMES[group] + ' columns.');
    return;
  }
  if (state.editingAll) applyEditedScores();
  cfg[group].push(cfg[group][cfg[group].length - 1] || 10); // same highest possible score as the previous column; change it in the gray row
  syncScoresToConfig(section, subject);
  saveAll();
  render();
}

// Teacher: the minus button opens a window to choose WHICH column to delete (first, last or any in the middle)
function openRemoveActivity(group) {
  if (!isTeacherUser()) return;
  const cfg = ensureHpsConfig(state.selectedClass, state.activeSubject);
  if (cfg[group].length <= 1) {
    alert('At least one ' + GROUP_NAMES[group] + ' column is required.');
    return;
  }
  state.removeActivityGroup = group;
  render();
}
function closeRemoveActivity() {
  state.removeActivityGroup = null;
  render();
}

function renderRemoveActivityModal() {
  const group = state.removeActivityGroup;
  const cfg = getHpsConfig(state.selectedClass, state.activeSubject);
  if (!group || !cfg[group]) return '';
  const roster = state.classesData[state.selectedClass] || [];
  return `
    <div class="no-print fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div class="bg-[#701c1c] text-white px-5 py-3">
          <h3 class="text-sm font-black uppercase tracking-wider text-amber-400"><i class="fa-solid fa-trash mr-2"></i>Delete a ${escapeHtml(GROUP_NAMES[group])} Column</h3>
          <p class="text-[11px] text-white/80 mt-0.5">${escapeHtml(state.activeSubject)} &bull; ${escapeHtml(state.selectedClass)}</p>
        </div>
        <div class="p-5 space-y-3">
          <p class="text-xs font-bold text-slate-700">Select the column you want to delete:</p>
          <div class="space-y-1.5 max-h-64 overflow-y-auto">
            ${cfg[group].map((hps, i) => `
              <label class="flex items-center gap-3 border border-slate-300 hover:border-[#701c1c] hover:bg-rose-50 rounded-lg px-3 py-2 cursor-pointer text-xs font-bold text-slate-800">
                <input type="radio" name="removeActivityPick" value="${i}" class="accent-[#701c1c]">
                <span class="flex-grow">${escapeHtml(activityName(group, cfg, i))}</span>
                <span class="text-[10px] text-slate-500 font-normal">HPS ${fmtNum(hps)}</span>
              </label>`).join('')}
          </div>
          <p class="text-[11px] text-rose-600 font-bold"><i class="fa-solid fa-triangle-exclamation mr-1"></i>The scores in that column will be deleted for all ${roster.length} learner${roster.length === 1 ? '' : 's'} in ${escapeHtml(state.selectedClass)}. The columns after it shift left.</p>
          <div class="flex justify-end gap-2 pt-1">
            <button type="button" onclick="closeRemoveActivity()" class="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-xs font-bold">Cancel</button>
            <button type="button" onclick="confirmRemoveActivity()" class="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg text-xs font-bold shadow">Delete Selected</button>
          </div>
        </div>
      </div>
    </div>`;
}

function confirmRemoveActivity() {
  if (!isTeacherUser()) return;
  const group = state.removeActivityGroup;
  const picked = document.querySelector('input[name="removeActivityPick"]:checked');
  if (!group) return;
  if (!picked) { alert('Please select which column you want to delete.'); return; }
  const idx = Number(picked.value);
  const section = state.selectedClass;
  const subject = state.activeSubject;
  const cfg = ensureHpsConfig(section, subject);
  if (cfg[group].length <= 1) { state.removeActivityGroup = null; render(); alert('At least one ' + GROUP_NAMES[group] + ' column is required.'); return; }
  const name = activityName(group, cfg, idx);
  if (!confirm('Delete "' + name + '"?\n\nIts scores will be deleted for every student in ' + section + '.')) return;

  if (state.editingAll) applyEditedScores();
  // keep a copy (column + every learner's score in it) so it can be restored if deleted by mistake
  const copy = {
    id: Date.now(),
    name,
    label: group === 'qa' ? qaLabel(cfg, idx) : '',
    hps: cfg[group][idx],
    index: idx,
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    scores: (state.classesData[section] || []).map(st => ({ k: userKey(st.name), v: Number(getStudentScores(st, section, subject)[group][idx]) || 0 }))
  };
  spliceActivity(section, subject, group, idx, true);
  cfg.deleted = cfg.deleted || { ww: [], pt: [], qa: [] };
  cfg.deleted[group] = [copy, ...(cfg.deleted[group] || [])].slice(0, 10); // the 10 most recent per group
  state.removeActivityGroup = null;
  saveAll();
  render();
}

// ===== Restore a deleted activity column =====
function openRestoreActivity(group) {
  if (!isTeacherUser()) return;
  const cfg = ensureHpsConfig(state.selectedClass, state.activeSubject);
  if (!((cfg.deleted && cfg.deleted[group]) || []).length) {
    alert('There is no deleted ' + GROUP_NAMES[group] + ' column to restore.');
    return;
  }
  state.restoreActivityGroup = group;
  render();
}
function closeRestoreActivity() {
  state.restoreActivityGroup = null;
  render();
}

function renderRestoreActivityModal() {
  const group = state.restoreActivityGroup;
  const cfg = getHpsConfig(state.selectedClass, state.activeSubject);
  const list = (cfg.deleted && cfg.deleted[group]) || [];
  if (!group || !list.length) return '';
  return `
    <div class="no-print fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div class="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div class="bg-[#701c1c] text-white px-5 py-3">
          <h3 class="text-sm font-black uppercase tracking-wider text-amber-400"><i class="fa-solid fa-rotate-left mr-2"></i>Restore a ${escapeHtml(GROUP_NAMES[group])} Column</h3>
          <p class="text-[11px] text-white/80 mt-0.5">${escapeHtml(state.activeSubject)} &bull; ${escapeHtml(state.selectedClass)}</p>
        </div>
        <div class="p-5 space-y-3">
          <p class="text-xs font-bold text-slate-700">Select the deleted column you want to bring back:</p>
          <div class="space-y-1.5 max-h-64 overflow-y-auto">
            ${list.map((d, i) => `
              <label class="flex items-center gap-3 border border-slate-300 hover:border-amber-500 hover:bg-amber-50 rounded-lg px-3 py-2 cursor-pointer text-xs font-bold text-slate-800">
                <input type="radio" name="restoreActivityPick" value="${i}" ${i === 0 ? 'checked' : ''} class="accent-[#701c1c]">
                <span class="flex-grow">${escapeHtml(d.name || 'Column')}<span class="block text-[10px] text-slate-500 font-normal">Deleted ${escapeHtml(d.date || '')}</span></span>
                <span class="text-[10px] text-slate-500 font-normal">HPS ${fmtNum(d.hps)}</span>
              </label>`).join('')}
          </div>
          <p class="text-[11px] text-slate-600">The column goes back to its old position with every learner&rsquo;s score as it was. Learners who joined after it was deleted get 0.</p>
          <div class="flex justify-end gap-2 pt-1">
            <button type="button" onclick="closeRestoreActivity()" class="bg-slate-200 hover:bg-slate-300 text-slate-800 px-4 py-2 rounded-lg text-xs font-bold">Cancel</button>
            <button type="button" onclick="confirmRestoreActivity()" class="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-xs font-bold shadow">Restore Selected</button>
          </div>
        </div>
      </div>
    </div>`;
}

function confirmRestoreActivity() {
  if (!isTeacherUser()) return;
  const group = state.restoreActivityGroup;
  const picked = document.querySelector('input[name="restoreActivityPick"]:checked');
  if (!group || !picked) { alert('Please select which column you want to restore.'); return; }
  const section = state.selectedClass;
  const subject = state.activeSubject;
  const cfg = ensureHpsConfig(section, subject);
  const list = (cfg.deleted && cfg.deleted[group]) || [];
  const d = list[Number(picked.value)];
  if (!d) return;

  let idx;
  if (group === 'qa') {
    const have = cfg.qa.map((_, i) => qaLabel(cfg, i));
    if (have.includes(d.label)) { alert(d.label + ' is already in the record.'); return; }
    idx = have.filter(l => QA_LABELS.indexOf(l) < QA_LABELS.indexOf(d.label)).length;
  } else {
    if (cfg[group].length >= MAX_ACTIVITIES[group]) { alert('You can have at most ' + MAX_ACTIVITIES[group] + ' ' + GROUP_NAMES[group] + ' columns, so this one cannot be restored right now.'); return; }
    idx = Math.min(Math.max(Number(d.index) || 0, 0), cfg[group].length); // back to where it was
  }

  if (state.editingAll) applyEditedScores();
  spliceActivity(section, subject, group, idx, false, d.hps, d.label);
  const byKey = {};
  (d.scores || []).forEach(x => { byKey[x.k] = Number(x.v) || 0; });
  (state.classesData[section] || []).forEach(st => {
    st.scores[subject][group][idx] = byKey[userKey(st.name)] || 0;
  });
  cfg.deleted[group] = list.filter(x => x !== d);
  state.restoreActivityGroup = null;
  saveAll();
  render();
}

function setActiveTab(tab) {
  if (state.activeTab === 'SETTINGS' && tab !== 'SETTINGS') {
    settingsFlush().then(() => { settingsDraftReady = false; goToTab(tab); });
    return;
  }
  goToTab(tab);
}
function goToTab(tab) { state.activeTab = tab; state.editingAll = false; state.editingWeights = false; state.highlightAnnouncementId = null; saveSession(); render(); }
function selectClass(cls) {
  if (!state.currentUser || state.currentUser.role !== 'teacher') return; // students are fixed to the section they signed up with
  state.selectedClass = cls; state.editingAll = false; state.editingWeights = false; saveSession(); render();
}
function selectSubject(sub) {
  if (!state.currentUser || !getUserSubjects(state.currentUser.name).includes(sub)) return;
  state.activeSubject = sub;
  state.editingAll = false;
  saveSession();
  render();
}

(async function boot() {
  const app = document.getElementById('app');
  const message = (title, body) => {
    app.innerHTML = `<div class="login-container"><div class="wrapper"><h1 style="font-size:22px">${title}</h1><p class="link">${body}</p></div></div>`;
  };

  if (!initCloud()) {
    message('Setup needed', 'Open <code>script.js</code> and paste your Firebase settings into <code>FIREBASE_CONFIG</code>.');
    return;
  }
  message('GINTO EduTrack', 'Loading...');

  try {
    await authReady;
  } catch (err) {
    console.error(err);
    message('Cannot connect', 'Could not connect to the online database. Please check the internet connection and try again.');
    return;
  }

  try {
    await restoreSession();
  } catch (err) {
    console.error(err);
    state.currentUser = null;
    state.view = 'login';
  }
  render();
})();