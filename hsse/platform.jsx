/* ============================================================
   HSSE Dashboard — PLATFORM LAYER
   Auth (Firebase or demo) · live data (Firestore / Google Sheet /
   local demo) · login page · add + delete · connection switcher.
   Loaded AFTER bundle.jsx; wraps window.App with providers.
   ============================================================ */
const { useState, useEffect, useRef, useMemo, useCallback, useContext, createContext } = React;

const CFG = window.HSSE_PLATFORM_CONFIG || {};
const HAS_FB = !!(CFG.firebase && CFG.firebase.apiKey);
const HAS_SHEET = !!(CFG.googleSheetCsvUrl && CFG.googleSheetCsvUrl.trim());
const FB_COLL = CFG.firestoreCollection || 'uauc_observations';
const ADMIN_EMAILS = (CFG.adminEmails || []).map((e) => e.toLowerCase());
const LS = { user: 'hsse_demo_user', data: 'hsse_demo_uauc', source: 'hsse_source' };

/* immutable seed copy of the bundled sample (used by demo source) */
const SAMPLE = (window.HSSE && window.HSSE.UAUC ? window.HSSE.UAUC : []).map((r) => ({ ...r }));

/* ---------------- small helpers ---------------- */
const monthKeyOf = (dateStr) => {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
function nextObsId(records) {
  let max = 5000;
  records.forEach((r) => {
    const m = /OBS-(\d+)/.exec(r.id || '');
    if (m) max = Math.max(max, +m[1]);
  });
  return 'OBS-' + (max + 1);
}
function zoneIdFrom(val) {
  if (!val) return (window.HSSE.ZONES[0] || {}).id;
  const v = String(val).trim();
  const byId = window.HSSE.ZONES.find((z) => z.id.toLowerCase() === v.toLowerCase());
  if (byId) return byId.id;
  const byName = window.HSSE.ZONES.find((z) => z.name.toLowerCase() === v.toLowerCase());
  return byName ? byName.id : v;
}
function rootCauseIdFrom(val) {
  if (!val) return null;
  const v = String(val).trim();
  const byId = window.HSSE.ROOT_CAUSES.find((r) => r.id.toLowerCase() === v.toLowerCase());
  if (byId) return byId.id;
  const byLabel = window.HSSE.ROOT_CAUSES.find((r) => r.label.toLowerCase() === v.toLowerCase());
  return byLabel ? byLabel.id : null;
}
const titleCase = (s) => String(s || '').trim().replace(/\w\S*/g, (t) => t[0].toUpperCase() + t.slice(1).toLowerCase());
function normType(v) { return /cond/i.test(v) ? 'Condition' : 'Act'; }
function normSev(v) { const t = titleCase(v); return ['Low', 'Medium', 'High'].includes(t) ? t : 'Medium'; }
function normStatus(v) { return /clos/i.test(v) ? 'Closed' : 'Open'; }

/* tiny CSV parser (handles quoted fields, commas, newlines) */
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c === '\r') { /* skip */ }
    else cur += c;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
function sheetToRecords(csv) {
  const rows = parseCSV(csv);
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name) => head.indexOf(name);
  const ci = {
    date: col('date'), type: col('type'), category: col('category'),
    zone: col('zone') >= 0 ? col('zone') : col('zone_id'),
    severity: col('severity'), status: col('status'),
    reporter: col('reported_by') >= 0 ? col('reported_by') : col('reporter'),
    rc: col('root_cause') >= 0 ? col('root_cause') : col('root_cause_id'),
    desc: col('description') >= 0 ? col('description') : col('note'),
    id: col('id'),
  };
  return rows.slice(1).map((r, i) => {
    const get = (k) => (ci[k] >= 0 ? (r[ci[k]] || '').trim() : '');
    const date = get('date') || new Date().toISOString().slice(0, 10);
    return {
      id: get('id') || 'SHT-' + (i + 1),
      date, monthKey: monthKeyOf(date),
      type: normType(get('type')), category: get('category') || 'Housekeeping',
      zone_id: zoneIdFrom(get('zone')), severity: normSev(get('severity')),
      status: normStatus(get('status')), reported_by: get('reporter') || '—',
      root_cause_id: rootCauseIdFrom(get('rc')), corrective_action_id: null,
      note: get('desc') || '', closed_date: null,
    };
  });
}

/* inject a classic <script>; resolve when loaded */
const _scriptCache = {};
function loadScript(src) {
  if (_scriptCache[src]) return _scriptCache[src];
  _scriptCache[src] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => reject(new Error('failed to load ' + src));
    document.head.appendChild(s);
  });
  return _scriptCache[src];
}
const FB_VER = '10.12.2';
async function loadFirebase() {
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
  await loadScript(base + 'firebase-app-compat.js');
  await Promise.all([
    loadScript(base + 'firebase-auth-compat.js'),
    loadScript(base + 'firebase-firestore-compat.js'),
  ]);
  return window.firebase;
}
const FB_ERR = {
  'auth/invalid-email': 'That email address looks invalid.',
  'auth/user-not-found': 'No account found for that email.',
  'auth/wrong-password': 'Incorrect password — try again.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/too-many-requests': 'Too many attempts. Wait a moment and retry.',
  'auth/network-request-failed': 'Network error reaching Firebase.',
};

/* ============================================================
   Context
   ============================================================ */
const PlatformCtx = createContext(null);
const usePlatform = () => useContext(PlatformCtx);
window.useHSSEData = usePlatform;
window.useAuth = usePlatform;

function resolveDefaultSource() {
  const saved = localStorage.getItem(LS.source);
  if (saved && (saved === 'demo' || (saved === 'sheet' && HAS_SHEET) || (saved === 'firebase' && HAS_FB))) return saved;
  const d = CFG.defaultSource || 'auto';
  if (d === 'firebase' && HAS_FB) return 'firebase';
  if (d === 'sheet' && HAS_SHEET) return 'sheet';
  if (d === 'demo') return 'demo';
  // auto
  if (HAS_FB) return 'firebase';
  if (HAS_SHEET) return 'sheet';
  return 'demo';
}

function PlatformProvider({ children }) {
  const authMode = HAS_FB ? 'firebase' : 'demo';
  const [user, setUser] = useState(null);
  const [role, setRole] = useState('viewer');
  const [authReady, setAuthReady] = useState(!HAS_FB);
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [source, setSourceState] = useState(resolveDefaultSource());
  const [records, setRecords] = useState(SAMPLE);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle|loading|live|error
  const [lastUpdated, setLastUpdated] = useState(window.HSSE.lastUpdated || '');
  const [toasts, setToasts] = useState([]);
  const [dataVersion, setDataVersion] = useState(0);
  const [adminOpen, setAdminOpen] = useState(false);
  const bumpVersion = useCallback(() => setDataVersion((v) => v + 1), []);

  const fbRef = useRef(null);        // { app, auth, db }
  const unsubData = useRef(null);
  const pollTimer = useRef(null);

  /* ---- mirror records into window.HSSE.UAUC + refresh UAUC-derived ---- */
  useEffect(() => {
    window.HSSE.UAUC = records;
    if (window.HSSE_DERIVE) window.HSSE_DERIVE.recomputeFor('UAUC');
  }, [records]);

  /* ---- hydrate admin-editable datasets from localStorage once ---- */
  const DS_KEYS = ['CAPA', 'INSPECTIONS', 'PERMITS', 'TRAINING', 'ENVIRONMENTAL', 'INDUCTION', 'ZONES'];
  useEffect(() => {
    let restored = false;
    DS_KEYS.forEach((k) => {
      const raw = localStorage.getItem('hsse_ds_' + k);
      if (raw) { try { const rows = JSON.parse(raw); if (Array.isArray(rows) && rows.length) { window.HSSE[k] = rows; restored = true; } } catch (e) {} }
    });
    if (window.HSSE_DERIVE) window.HSSE_DERIVE.recomputeAll();
    if (restored) bumpVersion();
  }, []);

  /* ---- toast helper ---- */
  const toast = useCallback((msg, tone = 'safe', undo = null) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, msg, tone, undo }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), undo ? 6000 : 3200);
  }, []);
  const dismissToast = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  /* ---- init firebase + auth listener ---- */
  useEffect(() => {
    if (!HAS_FB) {
      const saved = localStorage.getItem(LS.user);
      if (saved) { try { const u = JSON.parse(saved); setUser(u); setRole(u.role || 'viewer'); } catch (e) {} }
      setAuthReady(true);
      return;
    }
    let alive = true;
    loadFirebase().then((firebase) => {
      if (!alive) return;
      const app = firebase.initializeApp(CFG.firebase);
      const auth = firebase.auth();
      const db = firebase.firestore();
      fbRef.current = { firebase, app, auth, db };
      auth.onAuthStateChanged(async (fu) => {
        if (!alive) return;
        if (fu) {
          let r = ADMIN_EMAILS.includes((fu.email || '').toLowerCase()) ? 'admin' : 'viewer';
          try {
            const snap = await db.collection('users').doc(fu.uid).get();
            if (snap.exists && snap.data().role) r = snap.data().role;
          } catch (e) { /* users doc optional */ }
          setUser({ email: fu.email, name: fu.displayName || (fu.email || '').split('@')[0], role: r, uid: fu.uid });
          setRole(r);
        } else { setUser(null); setRole('viewer'); }
        setAuthReady(true);
      });
    }).catch((e) => {
      console.warn('Firebase load failed, falling back to demo auth', e);
      setAuthReady(true);
      toast('Could not reach Firebase — using demo mode', 'danger');
    });
    return () => { alive = false; };
  }, []);

  /* remove boot splash once auth state is known */
  useEffect(() => { if (authReady) { const b = document.getElementById('boot'); if (b) b.remove(); } }, [authReady]);

  /* ---------------- AUTH actions ---------------- */
  const signIn = useCallback(async (email, password) => {
    setAuthError(''); setAuthBusy(true);
    try {
      if (HAS_FB && fbRef.current) {
        await fbRef.current.auth.signInWithEmailAndPassword(email.trim(), password);
        // onAuthStateChanged handles the rest
      } else {
        await new Promise((r) => setTimeout(r, 350)); // feel
        const acct = (CFG.demoAccounts || []).find(
          (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password);
        if (!acct) throw { code: 'demo/bad' };
        const u = { email: acct.email, name: acct.name, role: acct.role, title: acct.title };
        localStorage.setItem(LS.user, JSON.stringify(u));
        setUser(u); setRole(u.role);
      }
    } catch (e) {
      setAuthError(e.code === 'demo/bad' ? 'Email or password is incorrect.' : (FB_ERR[e.code] || e.message || 'Sign-in failed.'));
    } finally { setAuthBusy(false); }
  }, []);

  const signOut = useCallback(async () => {
    if (HAS_FB && fbRef.current) { try { await fbRef.current.auth.signOut(); } catch (e) {} }
    localStorage.removeItem(LS.user);
    setUser(null); setRole('viewer');
  }, []);

  /* ---------------- DATA source wiring ---------------- */
  const stamp = () => setLastUpdated(new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' ·'));

  const teardownData = () => {
    if (unsubData.current) { unsubData.current(); unsubData.current = null; }
    if (pollTimer.current) { clearInterval(pollTimer.current); pollTimer.current = null; }
  };

  const fetchSheet = useCallback(async (announce) => {
    setSyncStatus('loading');
    try {
      const res = await fetch(CFG.googleSheetCsvUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const recs = sheetToRecords(await res.text());
      setRecords(recs); setSyncStatus('live'); stamp();
      if (announce) toast(`Loaded ${recs.length} rows from Google Sheet`, 'safe');
    } catch (e) {
      setSyncStatus('error');
      toast('Could not read the published Sheet (check the link is CSV & public)', 'danger');
    }
  }, [toast]);

  useEffect(() => {
    teardownData();
    localStorage.setItem(LS.source, source);

    if (source === 'demo') {
      const saved = localStorage.getItem(LS.data);
      let recs = SAMPLE;
      if (saved) { try { recs = JSON.parse(saved); } catch (e) {} }
      setRecords(recs); setSyncStatus('idle'); setLastUpdated(window.HSSE.lastUpdated || '');
    } else if (source === 'sheet') {
      fetchSheet(true);
      const sec = Math.max(15, CFG.googleSheetRefreshSeconds || 60);
      pollTimer.current = setInterval(() => fetchSheet(false), sec * 1000);
    } else if (source === 'firebase') {
      if (!fbRef.current) { setSyncStatus('error'); return; }
      setSyncStatus('loading');
      const db = fbRef.current.db;
      unsubData.current = db.collection(FB_COLL).onSnapshot(
        (snap) => {
          const recs = snap.docs.map((d) => {
            const data = d.data();
            const date = data.date || new Date().toISOString().slice(0, 10);
            return { ...data, _docId: d.id, id: data.id || d.id, date, monthKey: data.monthKey || monthKeyOf(date) };
          });
          setRecords(recs); setSyncStatus('live'); stamp();
        },
        (err) => { console.warn(err); setSyncStatus('error'); toast('Firestore read failed — check rules', 'danger'); });
    }
    return teardownData;
  }, [source]);

  const setSource = useCallback((src) => { if (src !== source) setSourceState(src); }, [source]);

  const persistDemo = (recs) => localStorage.setItem(LS.data, JSON.stringify(recs));
  const canWrite = source === 'demo' || source === 'firebase';

  const addObservation = useCallback(async (form) => {
    const rec = {
      id: nextObsId(records),
      date: form.date, monthKey: monthKeyOf(form.date),
      type: form.type, category: form.category, zone_id: form.zone_id,
      severity: form.severity, status: form.status,
      reported_by: form.reported_by || (user && user.name) || '—',
      root_cause_id: form.root_cause_id || null, corrective_action_id: null,
      note: form.note || '', closed_date: form.status === 'Closed' ? form.date : null,
    };
    if (source === 'firebase' && fbRef.current) {
      const { id, ...payload } = rec;
      await fbRef.current.db.collection(FB_COLL).add({ ...payload, createdAt: Date.now() });
      // onSnapshot will refresh records
    } else {
      const next = [rec, ...records];
      setRecords(next); persistDemo(next);
    }
    toast('Observation ' + rec.id + ' added', 'safe');
    return rec;
  }, [records, source, user, toast]);

  const removeObservation = useCallback(async (id) => {
    const target = records.find((r) => r.id === id || r._docId === id);
    if (!target) return;
    if (source === 'firebase' && fbRef.current && target._docId) {
      await fbRef.current.db.collection(FB_COLL).doc(target._docId).delete();
      toast('Observation ' + (target.id) + ' deleted', 'danger');
    } else {
      const next = records.filter((r) => r !== target);
      setRecords(next); persistDemo(next);
      toast('Observation ' + target.id + ' deleted', 'danger', () => {
        const restored = [target, ...JSON.parse(localStorage.getItem(LS.data) || '[]')];
        setRecords(restored); persistDemo(restored);
        toast('Restored ' + target.id, 'safe');
      });
    }
  }, [records, source, toast]);

  /* ---------------- generic admin dataset save ---------------- */
  /* key is a window.HSSE array name: CAPA, INSPECTIONS, PERMITS, TRAINING,
     ENVIRONMENTAL, INDUCTION, ZONES, or UAUC. Recomputes + persists + re-renders. */
  const saveDataset = useCallback(async (key, rows) => {
    if (key === 'UAUC') {
      const norm = rows.map((r) => ({ ...r, monthKey: monthKeyOf(r.date) }));
      setRecords(norm); persistDemo(norm);   // records effect recomputes UAUC-derived
    } else {
      window.HSSE[key] = rows;
      if (window.HSSE_DERIVE) window.HSSE_DERIVE.recomputeFor(key);
    }
    try { localStorage.setItem('hsse_ds_' + key, JSON.stringify(rows)); } catch (e) {}
    if (source === 'firebase' && fbRef.current && key !== 'UAUC') {
      try { await fbRef.current.db.collection('datasets').doc(key).set({ rows, updatedAt: Date.now() }); } catch (e) { console.warn('Firestore dataset write failed', e); }
    }
    bumpVersion();
  }, [source, bumpVersion]);

  const value = {
    // auth
    user, role, authReady, authError, authBusy, authMode, signIn, signOut,
    isAdmin: role === 'admin',
    // data
    records, source, setSource, syncStatus, lastUpdated, canWrite,
    addObservation, removeObservation, saveDataset, dataVersion,
    adminOpen, openAdmin: () => setAdminOpen(true), closeAdmin: () => setAdminOpen(false),
    hasFirebase: HAS_FB, hasSheet: HAS_SHEET,
    // ui
    toast, dismissToast, toasts,
  };

  return (
    <PlatformCtx.Provider value={value}>
      {children}
      {window.AdminConsole && role === 'admin' && <window.AdminConsole open={adminOpen} onClose={() => setAdminOpen(false)} />}
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </PlatformCtx.Provider>);
}
window.PlatformProvider = PlatformProvider;

/* ============================================================
   Toasts
   ============================================================ */
function ToastHost({ toasts, onDismiss }) {
  return (
    <div className="toast-wrap">
      {toasts.map((t) =>
        <div key={t.id} className={cx('toast', 't-' + t.tone)}>
          <span className="t-ico">{t.tone === 'danger' ? '✕' : '✓'}</span>
          <span>{t.msg}</span>
          {t.undo && <button className="undo" onClick={() => { t.undo(); onDismiss(t.id); }}>Undo</button>}
        </div>)}
    </div>);
}

/* ============================================================
   Login page
   ============================================================ */
function LoginPage() {
  const { signIn, authError, authBusy, authMode } = usePlatform();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const demoAccounts = CFG.demoAccounts || [];

  const submit = (e) => { e.preventDefault(); signIn(email, pw); };
  const quick = (a) => { setEmail(a.email); setPw(a.password); signIn(a.email, a.password); };

  return (
    <div className="login-stage">
      <aside className="login-aside">
        <div className="hazard-stripe" />
        <div className="login-brand">
          <div className="brand-mark"><span>H</span></div>
          <div>
            <div className="lt">Meridian Plant 4</div>
            <div className="ls">HSSE Operations Platform</div>
          </div>
        </div>
        <div className="login-hero">
          <h1>Everyone goes home safe.</h1>
          <p>Live leading-indicator intelligence — unsafe acts &amp; conditions, corrective actions, and the risk relationships that connect them. Sign in to view the floor.</p>
        </div>
        <div className="login-foot">
          <div><b>0</b> fatalities YTD</div>
          <div><b>47</b> days since LTI</div>
          <div><b>1.82</b> TRIR</div>
        </div>
      </aside>

      <main className="login-main">
        <form className="login-card" onSubmit={submit}>
          <div className="eyebrow">Secure access</div>
          <h2>Sign in</h2>
          <p className="sub">{authMode === 'firebase' ? 'Use your Meridian HSSE credentials.' : 'Demo environment — pick an account below or type one in.'}</p>

          {authError && <div className="login-err"><span className="t-ico" style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>!</span>{authError}</div>}

          <div className="field">
            <label>Email</label>
            <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@meridian.io" required />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" required />
          </div>
          <button type="submit" className="btn btn-amber btn-block" disabled={authBusy}>
            {authBusy ? 'Signing in…' : 'Sign in →'}
          </button>

          {authMode === 'demo' && demoAccounts.length > 0 &&
            <div className="login-demo">
              <div className="h-eyebrow">Demo accounts · one click</div>
              {demoAccounts.map((a) =>
                <button type="button" key={a.email} className="demo-chip" onClick={() => quick(a)}>
                  <span><span className="e">{a.title}</span><div style={{ color: 'var(--text-3)', fontSize: 11 }}>{a.email}</div></span>
                  <span className={cx('role-badge', a.role === 'admin' ? 'role-admin' : 'role-viewer')}>{a.role}</span>
                </button>)}
            </div>}
        </form>
      </main>
    </div>);
}
window.LoginPage = LoginPage;

/* ============================================================
   Add Observation modal
   ============================================================ */
function AddObservationModal({ open, onClose }) {
  const { addObservation, source } = usePlatform();
  const today = new Date().toISOString().slice(0, 10);
  const blank = () => ({
    date: today, type: 'Act', category: window.HSSE.CATEGORIES[0],
    zone_id: window.HSSE.ZONES[0].id, severity: 'Medium', status: 'Open',
    root_cause_id: '', reported_by: '', note: '',
  });
  const [f, setF] = useState(blank());
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

  useEffect(() => { if (open) setF(blank()); }, [open]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && open) onClose(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try { await addObservation(f); onClose(); }
    catch (err) { setBusy(false); }
  };

  const Seg = ({ field, opts }) =>
    <div className="seg-pills">
      {opts.map((o) => {
        const tone = o === 'High' ? 'danger' : o === 'Medium' ? 'caution' : o === 'Low' ? 'safe'
          : o === 'Open' ? 'caution' : o === 'Closed' ? 'safe' : null;
        return <button type="button" key={o} data-tone={tone} className={f[field] === o ? 'on' : ''} onClick={() => set(field, o)}>{o}</button>;
      })}
    </div>;

  return (
    <div className={cx('ov-scrim', open && 'open')} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      {open &&
        <form className="modal" onSubmit={submit}>
          <div className="modal-head">
            <div>
              <h3>Log a new observation</h3>
              <p>Record an unsafe act or condition. It joins the trend, breakdowns &amp; risk graph instantly.</p>
            </div>
            <button type="button" className="panel-close" onClick={onClose} aria-label="Close">×</button>
          </div>
          <div className="modal-body">
            <div className="fgrid">
              <div className="field col-2">
                <label>Type of finding</label>
                <Seg field="type" opts={['Act', 'Condition']} />
              </div>
              <div className="field">
                <label>Date observed</label>
                <input type="date" value={f.date} max={today} onChange={(e) => set('date', e.target.value)} required />
              </div>
              <div className="field">
                <label>Zone / area</label>
                <select value={f.zone_id} onChange={(e) => set('zone_id', e.target.value)}>
                  {window.HSSE.ZONES.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Category</label>
                <select value={f.category} onChange={(e) => set('category', e.target.value)}>
                  {window.HSSE.CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Likely root cause</label>
                <select value={f.root_cause_id} onChange={(e) => set('root_cause_id', e.target.value)}>
                  <option value="">— optional —</option>
                  {window.HSSE.ROOT_CAUSES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Severity</label>
                <Seg field="severity" opts={['Low', 'Medium', 'High']} />
              </div>
              <div className="field">
                <label>Status</label>
                <Seg field="status" opts={['Open', 'Closed']} />
              </div>
              <div className="field col-2">
                <label>Reported by</label>
                <input type="text" value={f.reported_by} onChange={(e) => set('reported_by', e.target.value)} placeholder="Defaults to you" />
              </div>
              <div className="field col-2">
                <label>Description / note</label>
                <textarea value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="What did you observe? Where exactly? Any immediate action taken?" />
              </div>
            </div>
          </div>
          <div className="modal-foot">
            <span className="h-eyebrow">Saved to {source === 'firebase' ? 'Firestore' : source === 'sheet' ? 'this session' : 'your browser'}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-amber" disabled={busy}>{busy ? 'Saving…' : '＋ Add observation'}</button>
            </div>
          </div>
        </form>}
    </div>);
}
window.AddObservationModal = AddObservationModal;

/* ============================================================
   Top-bar cluster: connection · add · user
   ============================================================ */
function useClickOutside(ref, onOut) {
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onOut(); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, [onOut]);
}

function ConnectionWidget() {
  const p = usePlatform();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  const dotCls = p.syncStatus === 'live' ? 'src-live' : 'src-' + p.source;
  const label = p.source === 'firebase' ? 'Firestore' : p.source === 'sheet' ? 'Google Sheet' : 'Demo data';

  const Opt = ({ id, title, desc, tag, disabled, note }) =>
    <button className={cx('src-opt', p.source === id && 'on')} disabled={disabled}
      onClick={() => { if (!disabled) { p.setSource(id); setOpen(false); } }}>
      <span className={cx('source-dot', 'src-' + id)} style={{ marginTop: 5 }} />
      <span style={{ flex: 1 }}>
        <span className="t">{title} {tag && <span className="tag-mini">{tag}</span>}</span>
        <span className="d">{disabled ? note : desc}</span>
      </span>
    </button>;

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="btn source-btn" onClick={() => setOpen((o) => !o)} title="Data source & connections">
        <span className={cx('source-dot', dotCls)} />
        {label}
        {p.syncStatus === 'loading' && <span className="mono" style={{ fontSize: 10, color: 'var(--text-3)' }}>syncing…</span>}
      </button>
      {open &&
        <div className="conn-pop">
          <h4>Data source</h4>
          <p className="desc">Where this dashboard reads UAUC observations from.</p>
          <Opt id="demo" title="Demo data" tag="local" desc="Sample records stored in your browser. Add & delete work and persist locally." />
          <Opt id="sheet" title="Google Sheet" tag="live · read-only"
            desc={`Live-reads a published CSV every ${CFG.googleSheetRefreshSeconds || 60}s. Add/Delete disabled.`}
            disabled={!p.hasSheet} note="Add a published CSV link in platform-config.js to enable." />
          <Opt id="firebase" title="Firebase Firestore" tag="live · read/write"
            desc="Shared real-time store. Add writes to Firestore; admins can delete."
            disabled={!p.hasFirebase} note="Add your firebaseConfig in platform-config.js to enable." />
          <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4, lineHeight: 1.45 }}>
            {p.syncStatus === 'error' ? <span style={{ color: 'var(--danger)' }}>⚠ Connection problem — see console.</span>
              : <>Status: <b style={{ color: 'var(--text-2)' }}>{p.syncStatus}</b> · {p.records.length} records</>}
          </div>
        </div>}
    </div>);
}

/* Standalone source switcher used inside the Admin Console (no popover) */
function DataSourcePanel() {
  const p = usePlatform();
  const Opt = ({ id, title, desc, tag, disabled, note }) =>
    <button className={cx('src-opt', p.source === id && 'on')} disabled={disabled} style={{ marginBottom: 10, padding: '13px 14px' }}
      onClick={() => { if (!disabled) p.setSource(id); }}>
      <span className={cx('source-dot', 'src-' + id)} style={{ marginTop: 6 }} />
      <span style={{ flex: 1 }}>
        <span className="t" style={{ fontSize: 13.5 }}>{title} {tag && <span className="tag-mini">{tag}</span>}{p.source === id && <span className="tag-mini" style={{ background: 'var(--amber-soft)', color: '#92600A', marginLeft: 6 }}>active</span>}</span>
        <span className="d" style={{ fontSize: 12 }}>{disabled ? note : desc}</span>
      </span>
    </button>;
  return (
    <div style={{ maxWidth: 560 }}>
      <Opt id="demo" title="Demo data" tag="local"
        desc="Sample records stored in your browser. Add, edit & delete all work and persist locally." />
      <Opt id="sheet" title="Google Sheet" tag="live · read-only"
        desc={`Live-reads a published CSV every ${CFG.googleSheetRefreshSeconds || 60}s. Editing is disabled on this source.`}
        disabled={!p.hasSheet} note="Add a published CSV link in platform-config.js to enable." />
      <Opt id="firebase" title="Firebase Firestore" tag="live · read/write"
        desc="Shared real-time store. Adds write to Firestore; admins can delete & manage all datasets."
        disabled={!p.hasFirebase} note="Add your firebaseConfig in platform-config.js to enable." />
      <div className="adm-banner" style={{ background: 'var(--surface-2)', color: 'var(--text-2)' }}>
        {p.syncStatus === 'error'
          ? <span style={{ color: 'var(--danger)' }}>⚠ Connection problem — check the console / config.</span>
          : <>Current status: <b style={{ color: 'var(--text)' }}>{p.syncStatus}</b> · <b style={{ color: 'var(--text)' }}>{p.records.length}</b> UAUC records loaded · last updated {p.lastUpdated}</>}
      </div>
    </div>);
}
window.DataSourcePanel = DataSourcePanel;

function UserMenu() {
  const { user, role, signOut, openAdmin } = usePlatform();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useClickOutside(ref, () => setOpen(false));
  if (!user) return null;
  const initials = (user.name || user.email || '?').split(/[ @.]/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join('');
  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="btn user-btn" onClick={() => setOpen((o) => !o)}>
        <span className="avatar">{initials}</span>
        <span style={{ textAlign: 'left' }}>
          <div className="u-name">{user.name}</div>
          <div className="u-role">{role}</div>
        </span>
      </button>
      {open &&
        <div className="menu-pop">
          <div className="mp-head">
            <div className="n">{user.name}</div>
            <div className="e">{user.email}</div>
            <div style={{ marginTop: 7 }}>
              <span className={cx('role-badge', role === 'admin' ? 'role-admin' : 'role-viewer')}>{role}</span>
              {role === 'admin' && <span style={{ fontSize: 10.5, color: 'var(--text-3)', marginLeft: 7 }}>can add &amp; delete</span>}
            </div>
          </div>
          {role === 'admin' &&
            <button className="mp-row" onClick={() => { setOpen(false); openAdmin(); }}>
              <span className="mono" style={{ color: 'var(--amber)' }}>✎</span> Manage data…
            </button>}
          <button className="mp-row" onClick={signOut}>
            <span className="mono" style={{ color: 'var(--text-3)' }}>⎋</span> Sign out
          </button>
        </div>}
    </div>);
}

function PlatformBar() {
  const p = usePlatform();
  const [addOpen, setAddOpen] = useState(false);
  return (
    <React.Fragment>
      {(p.canWrite && p.isAdmin) ?
        <div className="btn-add" style={{ position: 'relative' }}>
          <button className="btn btn-amber" onClick={() => setAddOpen(true)}>＋ Add data</button>
          <div className="guide-pop">
            <h5>Adding &amp; removing observations</h5>
            <ol>
              <li>Click <b>+ Add data</b> to log an unsafe act or condition.</li>
              <li>It appears instantly in the trend, category breakdown &amp; risk graph.</li>
              <li>To <b>delete</b>: open a Category or Zone panel, hover a record &amp; click <span className="kbd">🗑</span>.</li>
              <li>Adding &amp; deleting both need an <b>admin</b> account.</li>
            </ol>
          </div>
        </div>
        :
        <div className="btn-add" style={{ position: 'relative' }}>
          <button className="btn" disabled style={{ opacity: .55 }}>＋ Add data</button>
          <div className="guide-pop">
            {p.canWrite
              ? <React.Fragment><h5>Admin access required</h5>
                  <ol><li>Logging observations is restricted to <b>admin</b> accounts.</li><li>Sign in with an admin account to add or delete records.</li></ol></React.Fragment>
              : <React.Fragment><h5>Read-only source</h5>
                  <ol><li>The Google Sheet source is read-only.</li><li>Edit rows in the Sheet, or switch to Demo / Firebase to add here.</li></ol></React.Fragment>}
          </div>
        </div>}
      <div className="tb-divider" />
      <UserMenu />
      <AddObservationModal open={addOpen} onClose={() => setAddOpen(false)} />
    </React.Fragment>);
}
window.PlatformBar = PlatformBar;

/* ============================================================
   Gate + mount
   ============================================================ */
function Gate() {
  const { user, authReady } = usePlatform();
  if (!authReady) return null;            // boot splash still visible
  if (!user) return <LoginPage />;
  return React.createElement(window.App);
}

window.mountHSSEApp = function () {
  if (window.__HSSE_MOUNTED) return;
  if (!window.App) return; // bundle.jsx not ready yet; it will call us when it is
  window.__HSSE_MOUNTED = true;
  ReactDOM.createRoot(document.getElementById('root')).render(
    <PlatformProvider><Gate /></PlatformProvider>);
};

/* Scripts may execute out of fetch order — mount as soon as BOTH this file
   and bundle.jsx (window.App) are present. Whichever loads second wins. */
window.mountHSSEApp();
