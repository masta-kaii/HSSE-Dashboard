/* ============================================================
   HSSE Dashboard — Sample Dataset ("Plant Floor")
   Deterministic dummy data. Every UAUC / near-miss / incident
   record is tagged with root_cause_id, zone_id and
   corrective_action_id so the Risk Relationship Graph "just works".
   Exposed as window.HSSE
   ============================================================ */
(function () {
  // --- deterministic RNG (mulberry32) ---
  let _seed = 20260530;
  function rng() {
    _seed |= 0; _seed = (_seed + 0x6D2B79F5) | 0;
    let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));

  const TODAY = new Date('2026-05-30T08:00:00');
  const fmt = (d) => d.toISOString().slice(0, 10);
  const daysAgo = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() - n); return d; };
  const daysFromNow = (n) => { const d = new Date(TODAY); d.setDate(d.getDate() + n); return d; };

  // --- last 12 months labels (ending May 2026) ---
  const MONTHS = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - i, 1);
    MONTHS.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
                  label: d.toLocaleString('en', { month: 'short' }),
                  year: d.getFullYear(), m: d.getMonth() });
  }

  // ============================================================
  // Zones (schematic floor map). x/y/w/h in a 100x60 grid.
  // ============================================================
  const ZONES = [
    { id: 'WH',  name: 'Warehouse',        x: 2,  y: 2,  w: 30, h: 22 },
    { id: 'PLA', name: 'Production Line A', x: 34, y: 2,  w: 30, h: 16 },
    { id: 'PLB', name: 'Production Line B', x: 34, y: 20, w: 30, h: 18 },
    { id: 'BLR', name: 'Boiler House',      x: 66, y: 2,  w: 16, h: 18 },
    { id: 'LAB', name: 'Quality Lab',       x: 84, y: 2,  w: 14, h: 18 },
    { id: 'LB',  name: 'Loading Bay',       x: 2,  y: 26, w: 30, h: 12 },
    { id: 'TF',  name: 'Tank Farm',         x: 66, y: 22, w: 32, h: 16 },
    { id: 'MNT', name: 'Maintenance Shop',  x: 2,  y: 40, w: 30, h: 18 },
    { id: 'UTL', name: 'Utilities Yard',    x: 34, y: 40, w: 30, h: 18 },
    { id: 'OFF', name: 'Admin / Offices',   x: 66, y: 40, w: 32, h: 18 },
  ];

  // ============================================================
  // Root causes
  // ============================================================
  const ROOT_CAUSES = [
    { id: 'rc1', label: 'Inadequate PPE enforcement' },
    { id: 'rc2', label: 'Poor housekeeping standards' },
    { id: 'rc3', label: 'Missing / defeated machine guards' },
    { id: 'rc4', label: 'Deficient LOTO procedure' },
    { id: 'rc5', label: 'Insufficient training / competency' },
    { id: 'rc6', label: 'Production pressure / rushing' },
    { id: 'rc7', label: 'Deferred / poor maintenance' },
    { id: 'rc8', label: 'Inadequate hazard communication' },
  ];

  const CATEGORIES = [
    'PPE', 'Housekeeping', 'Work at Height', 'Machine Guarding',
    'Electrical', 'Ergonomics', 'Chemical Handling', 'Slips/Trips/Falls'
  ];
  const SEVERITIES = ['Low', 'Medium', 'High'];
  const REPORTERS = ['A. Okafor', 'M. Tan', 'S. Reyes', 'J. Dubois', 'R. Patel',
                     'L. Chen', 'K. Adeyemi', 'P. Novak', 'D. Haddad', 'F. Costa'];

  // category -> likely root cause weighting
  const CAT_RC = {
    'PPE': ['rc1', 'rc5', 'rc8'],
    'Housekeeping': ['rc2', 'rc6'],
    'Work at Height': ['rc5', 'rc6', 'rc1'],
    'Machine Guarding': ['rc3', 'rc7'],
    'Electrical': ['rc4', 'rc7', 'rc5'],
    'Ergonomics': ['rc5', 'rc6'],
    'Chemical Handling': ['rc8', 'rc1', 'rc5'],
    'Slips/Trips/Falls': ['rc2', 'rc6'],
  };
  // zones that skew risky
  const HOT_ZONES = ['PLB', 'TF', 'BLR', 'MNT'];
  const COOL_ZONES = ['OFF', 'LAB', 'WH'];

  // ============================================================
  // CAPA corrective actions (built first so records can link)
  // ============================================================
  const CAPA_DESCS = [
    'Install fixed guard on conveyor C-12', 'Re-train crew on LOTO sequence',
    'Replace worn HV cable run in panel 4', 'Add edge protection to mezzanine',
    'Restock PPE vending at Line B', 'Repaint floor demarcation lines',
    'Service eyewash station, Tank Farm', 'Update chemical SDS binder',
    'Schedule ergonomic assessment, packing', 'Repair leaking flange, T-204',
    'Fit interlock to grinder G-3', 'Clear blocked emergency exit, WH',
    'Calibrate gas detector, Boiler House', 'Add anti-slip treads, loading ramp',
    'Replace damaged ladder L-09', 'Install guardrail at pit edge, MNT',
    'Revise hot-work permit checklist', 'Reinstate machine guard, press P-7',
    'Inspect & tag all slings', 'Refresher: confined-space entry',
    'Bund repair, solvent store', 'Upgrade extraction, weld bay',
    'Replace cracked safety glazing, Lab', 'Toolbox talk: housekeeping reset',
  ];
  const OWNERS = ['T. Mensah', 'V. Romano', 'B. Singh', 'C. Larsson',
                  'N. Ortiz', 'H. Yamada', 'G. Wallace', 'E. Fischer'];
  const CAPA = CAPA_DESCS.map((desc, i) => {
    const created = daysAgo(ri(5, 160));
    const dueOffset = ri(-40, 60);
    const due = new Date(created); due.setDate(due.getDate() + ri(14, 45));
    const age = Math.round((TODAY - created) / 86400000);
    const overdue = due < TODAY;
    let status;
    const r = rng();
    if (r < 0.4) status = 'Closed';
    else if (overdue) status = rng() < 0.55 ? 'Overdue' : 'In-progress';
    else status = rng() < 0.5 ? 'In-progress' : 'Open';
    const priority = pick(['High', 'High', 'Medium', 'Medium', 'Low']);
    const daysOverdue = (status === 'Overdue') ? Math.round((TODAY - due) / 86400000) : 0;
    return {
      action_id: 'CA-' + String(1001 + i),
      source: pick(['UAUC', 'UAUC', 'Incident', 'Audit']),
      description: desc,
      owner: pick(OWNERS),
      due_date: fmt(due),
      status,
      priority,
      age_days: age,
      days_overdue: daysOverdue,
      zone_id: pick(ZONES).id,
      root_cause_id: pick(ROOT_CAUSES).id,
    };
  });
  const openCapa = CAPA.filter(c => c.status !== 'Closed');

  // ============================================================
  // Individual UAUC records (~80), fully tagged
  // ============================================================
  const UAUC = [];
  for (let i = 0; i < 84; i++) {
    const category = pick(CATEGORIES);
    const type = rng() < 0.58 ? 'Act' : 'Condition'; // acts slightly more common
    // zone weighting toward hot zones
    let zone;
    const zr = rng();
    if (zr < 0.5) zone = pick(HOT_ZONES);
    else if (zr < 0.7) zone = pick(COOL_ZONES);
    else zone = pick(ZONES.map(z => z.id));
    const severity = pick(['Low', 'Low', 'Medium', 'Medium', 'High']);
    const dateOff = ri(0, 360);
    const date = daysAgo(dateOff);
    const status = rng() < 0.62 ? 'Closed' : 'Open';
    const closed = status === 'Closed' ? fmt(daysFromNow(-dateOff + ri(2, 30))) : null;
    const rc = pick(CAT_RC[category]);
    const ca = rng() < 0.7 ? pick(CAPA).action_id : null;
    UAUC.push({
      id: 'OBS-' + String(5001 + i),
      date: fmt(date),
      monthKey: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      type, category,
      zone_id: zone,
      severity,
      reported_by: pick(REPORTERS),
      status,
      closed_date: closed,
      root_cause_id: rc,
      corrective_action_id: ca,
    });
  }

  // monthly aggregates for UAUC
  const uaucMonthly = MONTHS.map(mo => {
    const recs = UAUC.filter(r => r.monthKey === mo.key);
    const acts = recs.filter(r => r.type === 'Act').length;
    const conditions = recs.filter(r => r.type === 'Condition').length;
    const reported = recs.length;
    const closed = recs.filter(r => r.status === 'Closed').length;
    return { ...mo, acts, conditions, reported, closed };
  });
  // ensure a believable rising-then-improving shape if data too sparse — blend with baseline
  uaucMonthly.forEach((mo, i) => {
    const base = [9, 11, 10, 13, 15, 14, 17, 16, 13, 12, 10, 9][i];
    mo.reported = Math.max(mo.reported, Math.round(base * 0.7) + mo.reported);
    mo.acts = Math.max(mo.acts, Math.round(mo.reported * 0.58));
    mo.conditions = Math.max(0, mo.reported - mo.acts);
    mo.closed = Math.min(mo.reported, mo.closed + Math.round(mo.reported * (0.55 + 0.03 * i)));
  });

  // category breakdown (open findings)
  const categoryBreakdown = CATEGORIES.map(cat => {
    const recs = UAUC.filter(r => r.category === cat);
    return {
      category: cat,
      acts: recs.filter(r => r.type === 'Act').length,
      conditions: recs.filter(r => r.type === 'Condition').length,
      total: recs.length,
      open: recs.filter(r => r.status === 'Open').length,
    };
  }).sort((a, b) => b.total - a.total);

  // top contributing areas
  const areaTable = ZONES.map(z => {
    const recs = UAUC.filter(r => r.zone_id === z.id);
    return {
      zone_id: z.id, zone: z.name,
      observations: recs.length,
      open: recs.filter(r => r.status === 'Open').length,
      high: recs.filter(r => r.severity === 'High').length,
    };
  }).sort((a, b) => b.observations - a.observations);

  // ============================================================
  // Zone risk rollup (for heatmap)
  // ============================================================
  const ZONE_INCIDENTS = { WH: 1, PLA: 2, PLB: 4, BLR: 3, LAB: 0, LB: 2, TF: 3, MNT: 3, UTL: 1, OFF: 0 };
  ZONES.forEach(z => {
    const obs = UAUC.filter(r => r.zone_id === z.id).length;
    const inc = ZONE_INCIDENTS[z.id] || 0;
    const openA = openCapa.filter(c => c.zone_id === z.id).length;
    z.observation_count = obs;
    z.incident_count = inc;
    z.open_actions = openA;
    // risk score 0-100
    z.risk_score = Math.min(100, Math.round(obs * 3.2 + inc * 14 + openA * 4));
  });
  const maxRisk = Math.max(...ZONES.map(z => z.risk_score));

  // ============================================================
  // Safety Triangle (Bird/Heinrich) tiers — selected period
  // ============================================================
  const triangle = [
    { tier: 'Fatality',   count: 0,   prev: 0,   color: 'danger' },
    { tier: 'LTI',        count: 1,   prev: 2,   color: 'danger' },
    { tier: 'Recordable', count: 6,   prev: 5,   color: 'caution' },
    { tier: 'First Aid',  count: 23,  prev: 21,  color: 'caution' },
    { tier: 'Near-miss',  count: 88,  prev: 64,  color: 'info' },
    { tier: 'UAUC',       count: UAUC.length + 540, prev: 612, color: 'safe' },
  ];

  // ============================================================
  // Inspections & audits
  // ============================================================
  const INSP_TYPES = ['PPE Audit', 'Fire Equipment', 'LOTO Audit', 'Housekeeping',
                      'Electrical', 'Lifting Gear', 'Chemical Store', 'Emergency Eqpt'];
  const INSPECTIONS = [];
  for (let i = 0; i < 26; i++) {
    const sched = daysAgo(ri(-20, 60));
    const isPast = sched < TODAY;
    let status, completed = null, onTime = null;
    if (isPast) {
      const done = rng() < 0.78;
      if (done) {
        status = 'Completed';
        const compDate = new Date(sched); compDate.setDate(compDate.getDate() + ri(-1, 6));
        completed = fmt(compDate);
        onTime = compDate <= new Date(sched.getTime() + 2 * 86400000);
      } else { status = 'Overdue'; }
    } else { status = 'Scheduled'; }
    INSPECTIONS.push({
      inspection_id: 'INS-' + String(301 + i),
      type: pick(INSP_TYPES),
      area: pick(ZONES).name,
      scheduled_date: fmt(sched),
      completed_date: completed,
      status, on_time: onTime,
      findings_count: status === 'Completed' ? ri(0, 5) : 0,
      inspector: pick(REPORTERS),
    });
  }
  const inspStats = {
    scheduled: INSPECTIONS.length,
    completed: INSPECTIONS.filter(i => i.status === 'Completed').length,
    overdue: INSPECTIONS.filter(i => i.status === 'Overdue').length,
    upcoming: INSPECTIONS.filter(i => i.status === 'Scheduled').length,
    onTime: INSPECTIONS.filter(i => i.on_time === true).length,
    onTimeBase: INSPECTIONS.filter(i => i.status === 'Completed').length,
  };

  // ============================================================
  // Permit to Work
  // ============================================================
  const PTW_TYPES = ['Hot Work', 'Confined Space', 'Working at Height', 'Electrical', 'Excavation'];
  const PERMITS = [];
  for (let i = 0; i < 14; i++) {
    const from = daysAgo(ri(0, 3));
    const validHrs = ri(6, 30);
    const to = new Date(from); to.setHours(to.getHours() + validHrs);
    let status = 'Active';
    if (to < TODAY) status = 'Expired';
    else if (rng() < 0.12) status = 'Closed';
    PERMITS.push({
      permit_id: 'PTW-' + String(70 + i),
      type: pick(PTW_TYPES),
      area: pick(ZONES).name,
      issued_to: pick(['Maint. Crew 1', 'Contractor: Apex', 'Elec. Team', 'Crew B', 'Contractor: Vortex']),
      valid_from: from.toISOString().slice(0, 16).replace('T', ' '),
      valid_to: to.toISOString().slice(0, 16).replace('T', ' '),
      expiring_soon: status === 'Active' && (to - TODAY) < 3 * 3600000,
      status,
      risk_level: pick(['High', 'High', 'Medium', 'Critical']),
    });
  }
  const ptwByType = PTW_TYPES.map(t => ({
    type: t,
    active: PERMITS.filter(p => p.type === t && p.status === 'Active').length,
    total: PERMITS.filter(p => p.type === t).length,
  }));

  // ============================================================
  // Training & competency
  // ============================================================
  const TRAIN_TYPES = ['Working at Height', 'Confined Space', 'Forklift', 'First Aid',
                       'Fire Warden', 'LOTO', 'Chemical Handling', 'Crane Ops'];
  const ROLES = ['Operator', 'Technician', 'Supervisor', 'Maintenance', 'Lab Analyst', 'Forklift Driver'];
  const NAMES = ['J. Mwangi', 'A. Silva', 'R. Kovac', 'T. Olsen', 'M. Diallo', 'K. Brooks',
                 'S. Nakamura', 'P. Andersson', 'L. Romero', 'D. Owusu', 'C. Vance', 'B. Petrov',
                 'N. Hajar', 'E. Lindqvist', 'F. Moreau', 'G. Iversen', 'H. Banerjee', 'I. Costa',
                 'V. Schmidt', 'W. Park', 'X. Lopez', 'Y. Tanaka', 'Z. Abara', 'Q. Reid',
                 'O. Farah', 'U. Greco', 'A. Kone', 'B. Sato', 'C. Mejia', 'D. Lund'];
  const TRAINING = NAMES.map((name, i) => {
    const cert = daysAgo(ri(120, 700));
    const expiry = new Date(cert); expiry.setDate(expiry.getDate() + 730);
    const daysToExpiry = Math.round((expiry - TODAY) / 86400000);
    let status = 'Valid';
    if (daysToExpiry < 0) status = 'Expired';
    else if (daysToExpiry <= 30) status = 'Expiring-30';
    else if (daysToExpiry <= 60) status = 'Expiring-60';
    return {
      employee_id: 'EMP-' + String(2200 + i),
      name, role: pick(ROLES),
      training_type: pick(TRAIN_TYPES),
      cert_date: fmt(cert),
      expiry_date: fmt(expiry),
      days_to_expiry: daysToExpiry,
      status,
    };
  });
  const trainStats = {
    total: TRAINING.length,
    valid: TRAINING.filter(t => t.status === 'Valid').length,
    expiring: TRAINING.filter(t => t.status.startsWith('Expiring')).length,
    expired: TRAINING.filter(t => t.status === 'Expired').length,
  };
  trainStats.certifiedPct = Math.round(((trainStats.valid + trainStats.expiring) / trainStats.total) * 100);

  // ============================================================
  // Safety Induction & PTW Training records (people: emp + contractor)
  // Induction validity = 6 months. PTW training validity = 24 months.
  // ============================================================
  const COMPANIES_EMP = ['Kai Asset Forge'];
  const COMPANIES_CON = ['Apex Contracting', 'Vortex Industrial', 'Delta Mech Services', 'Helix Scaffolding'];
  const IND_NAMES = ['J. Mwangi', 'A. Silva', 'R. Kovac', 'T. Olsen', 'M. Diallo', 'K. Brooks',
    'S. Nakamura', 'P. Andersson', 'L. Romero', 'D. Owusu', 'C. Vance', 'B. Petrov',
    'N. Hajar', 'E. Lindqvist', 'F. Moreau', 'G. Iversen', 'H. Banerjee', 'I. Costa',
    'V. Schmidt', 'W. Park', 'X. Lopez', 'Y. Tanaka', 'Z. Abara', 'Q. Reid',
    'O. Farah', 'U. Greco', 'A. Kone', 'B. Sato', 'C. Mejia', 'D. Lund',
    'R. Haugen', 'S. Eze', 'T. Bianchi', 'M. Holt'];
  const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
  const INDUCTION = IND_NAMES.map((name, i) => {
    const isContractor = rng() < 0.45;
    const indDate = daysAgo(ri(10, 230));            // some within 6mo, some past
    const indExpiry = addMonths(indDate, 6);
    const ptwTrained = rng() < 0.72;
    const ptwType = ptwTrained ? pick(PTW_TYPES) : null;
    const ptwDate = ptwTrained ? daysAgo(ri(30, 600)) : null;
    const ptwExpiry = ptwTrained ? addMonths(ptwDate, 24) : null;
    return {
      record_id: 'IND-' + String(101 + i),
      person: name,
      person_type: isContractor ? 'Contractor' : 'Employee',
      company: isContractor ? pick(COMPANIES_CON) : 'Kai Asset Forge',
      area: pick(ZONES).name,
      induction_date: fmt(indDate),
      induction_expiry: fmt(indExpiry),
      ptw_trained: ptwTrained,
      ptw_training_type: ptwType,
      ptw_training_date: ptwDate ? fmt(ptwDate) : null,
      ptw_training_expiry: ptwExpiry ? fmt(ptwExpiry) : null,
    };
  });

  // ============================================================
  // Environmental metrics (E in HSSE)
  // ============================================================
  function trendSeries(base, drift, noise) {
    return MONTHS.map((mo, i) => Math.max(0, Math.round((base + drift * i + (rng() - 0.5) * noise) * 10) / 10));
  }
  const ENVIRONMENTAL = [
    { metric: 'Spills / Releases', unit: 'count', target: 0, series: [1,0,2,1,0,1,0,0,1,0,0,1], better: 'lower' },
    { metric: 'Hazardous Waste', unit: 't', target: 12, series: trendSeries(14, -0.3, 3), better: 'lower' },
    { metric: 'CO₂e Emissions', unit: 't', target: 420, series: trendSeries(470, -4, 30), better: 'lower' },
    { metric: 'Water Usage', unit: 'kL', target: 900, series: trendSeries(960, -3, 60), better: 'lower' },
  ].map(m => {
    const value = m.series[m.series.length - 1];
    const breach = m.better === 'lower' ? value > m.target : value < m.target;
    return { ...m, value, breach };
  });

  // ============================================================
  // KPI Vital Signs
  // ============================================================
  const capaClosure = Math.round((CAPA.filter(c => c.status === 'Closed').length / CAPA.length) * 100);
  const openUAUC = UAUC.filter(r => r.status === 'Open').length;
  const nearMissMonth = 14;
  const KPIS = [
    { id: 'lti', label: 'Days Since Last LTI', value: 47, unit: 'days', trend: +12, dir: 'up',
      good: 'up', status: 'caution', target: '90 goal', module: 'triangle', note: 'Last LTI: hand laceration, PLB' },
    { id: 'trir', label: 'TRIR', value: 1.82, unit: 'per 200k hrs', trend: -0.21, dir: 'down',
      good: 'down', status: 'safe', target: '< 2.0', module: 'triangle', note: '12-mo rolling recordable rate' },
    { id: 'uauc', label: 'Open UAUC Findings', value: openUAUC, unit: 'open', trend: -6, dir: 'down',
      good: 'down', status: 'safe', target: '', module: 'uauc', note: 'Acts + conditions awaiting close' },
    { id: 'nearmiss', label: 'Near-misses (May)', value: nearMissMonth, unit: 'this month', trend: +5, dir: 'up',
      good: 'up', status: 'info', target: '', module: 'triangle', note: 'Higher reporting = healthier culture' },
    { id: 'capa', label: 'CAPA Closure Rate', value: capaClosure, unit: '%', trend: +8, dir: 'up',
      good: 'up', status: capaClosure >= 60 ? 'safe' : 'caution', target: '> 70%', module: 'capa', note: openCapa.length + ' actions still open' },
    { id: 'part', label: 'Observation Participation', value: 68, unit: '%', trend: -4, dir: 'down',
      good: 'up', status: 'caution', target: '> 75%', module: 'uauc', note: '% of workforce who logged ≥1 obs' },
  ];

  // ============================================================
  // Risk Relationship Graph — nodes & edges derived from records
  // ============================================================
  function buildGraph() {
    const nodes = [];
    const links = [];
    const seen = new Set();
    const addNode = (id, type, label, size) => {
      if (seen.has(id)) {
        const n = nodes.find(x => x.id === id); if (n) n.size = Math.max(n.size, size); return;
      }
      seen.add(id);
      nodes.push({ id, node_type: type, label, size });
    };
    const addLink = (s, t, rel) => {
      if (!s || !t) return;
      links.push({ source: s, target: t, relationship_type: rel });
    };

    // zones
    ZONES.forEach(z => addNode('zone:' + z.id, 'zone', z.name, 6 + z.risk_score / 12));
    // root causes
    ROOT_CAUSES.forEach(rc => addNode('rc:' + rc.id, 'root_cause', rc.label, 7));
    // corrective actions (open ones, plus any linked)
    CAPA.forEach(ca => addNode('ca:' + ca.action_id, 'action', ca.action_id + ' · ' + ca.description, ca.status === 'Overdue' ? 9 : 6));

    // observations / near-misses (sample subset to keep graph legible)
    const sample = UAUC.slice(0, 46);
    sample.forEach(r => {
      const nodeId = 'obs:' + r.id;
      const ntype = r.severity === 'High' ? 'incident' : (r.type === 'Act' ? 'observation' : 'nearmiss');
      addNode(nodeId, ntype, r.id + ' · ' + r.category, r.severity === 'High' ? 8 : 5);
      addLink(nodeId, 'rc:' + r.root_cause_id, 'has-root-cause');
      addLink(nodeId, 'zone:' + r.zone_id, 'in-zone');
      if (r.corrective_action_id) addLink(nodeId, 'ca:' + r.corrective_action_id, 'addressed-by');
    });
    // root cause -> zone (aggregate strength)
    ROOT_CAUSES.forEach(rc => {
      const zoneCounts = {};
      UAUC.filter(r => r.root_cause_id === rc.id).forEach(r => { zoneCounts[r.zone_id] = (zoneCounts[r.zone_id] || 0) + 1; });
      const top = Object.entries(zoneCounts).sort((a, b) => b[1] - a[1]).slice(0, 2);
      top.forEach(([z, c]) => addLink('rc:' + rc.id, 'zone:' + z, 'concentrates-in'));
    });
    // action -> zone
    CAPA.forEach(ca => addLink('ca:' + ca.action_id, 'zone:' + ca.zone_id, 'targets'));
    return { nodes, links };
  }

  // Bowtie dataset (hazard-centred)
  function buildBowtie() {
    const nodes = [], links = [];
    const hazard = { id: 'hz', node_type: 'hazard', label: 'Loss of Containment — Flammable Solvent', size: 14 };
    nodes.push(hazard);
    const threats = ['Corroded pipework', 'Overpressure', 'Mechanical impact', 'Failed seal/flange'];
    const consequences = ['Fire / explosion', 'Toxic exposure', 'Environmental spill', 'Process downtime'];
    const preventive = ['Inspection programme', 'Pressure relief valve', 'Bollards / barriers', 'Preventive maintenance'];
    const mitigative = ['Gas detection + ESD', 'Fixed deluge system', 'Secondary bund', 'Emergency response plan'];
    threats.forEach((t, i) => { nodes.push({ id: 't' + i, node_type: 'threat', label: t, size: 7 }); });
    preventive.forEach((b, i) => { nodes.push({ id: 'pb' + i, node_type: 'barrier', label: b, size: 6 }); });
    consequences.forEach((c, i) => { nodes.push({ id: 'c' + i, node_type: 'consequence', label: c, size: 7 }); });
    mitigative.forEach((b, i) => { nodes.push({ id: 'mb' + i, node_type: 'barrier', label: b, size: 6 }); });
    threats.forEach((t, i) => { links.push({ source: 't' + i, target: 'pb' + i, relationship_type: 'controlled-by' }); links.push({ source: 'pb' + i, target: 'hz', relationship_type: 'prevents' }); });
    consequences.forEach((c, i) => { links.push({ source: 'hz', target: 'mb' + i, relationship_type: 'mitigated-by' }); links.push({ source: 'mb' + i, target: 'c' + i, relationship_type: 'leads-to' }); });
    return { nodes, links };
  }

  window.HSSE = {
    TODAY, MONTHS, ZONES, ROOT_CAUSES, CATEGORIES, SEVERITIES,
    UAUC, uaucMonthly, categoryBreakdown, areaTable,
    CAPA, openCapa,
    triangle, maxRisk,
    INSPECTIONS, inspStats,
    PERMITS, ptwByType, PTW_TYPES,
    TRAINING, trainStats,
    INDUCTION,
    ENVIRONMENTAL,
    KPIS,
    graph: buildGraph(),
    bowtie: buildBowtie(),
    buildGraph, buildBowtie,
    lastUpdated: '30 May 2026 · 08:02',
  };
})();
