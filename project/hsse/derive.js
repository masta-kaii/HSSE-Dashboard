/* ============================================================
   HSSE Dashboard — DERIVE / RECOMPUTE ENGINE
   Pure helpers that recompute derived stats & relationships from
   the CURRENT window.HSSE arrays, so admin edits stay consistent
   and never break a chart. Exposed as window.HSSE_DERIVE.
   Loaded AFTER data.js.
   ============================================================ */
(function () {
  const H = () => window.HSSE;
  const today = () => new Date(H().TODAY);
  const parse = (s) => new Date(s);
  const dayDiff = (a, b) => Math.round((a - b) / 86400000);
  const round = (n) => Math.round(n);

  /* generic expiry status */
  function expiryStatus(expiryStr, warn = 30) {
    if (!expiryStr) return { status: 'None', days: null };
    const days = dayDiff(parse(expiryStr), today());
    let status = 'Valid';
    if (days < 0) status = 'Expired';
    else if (days <= warn) status = 'Expiring';
    return { status, days };
  }

  /* ---------- Training & competency ---------- */
  function recomputeTraining() {
    const rows = H().TRAINING;
    rows.forEach((t) => {
      const days = dayDiff(parse(t.expiry_date), today());
      t.days_to_expiry = days;
      if (days < 0) t.status = 'Expired';
      else if (days <= 30) t.status = 'Expiring-30';
      else if (days <= 60) t.status = 'Expiring-60';
      else t.status = 'Valid';
    });
    const total = rows.length || 1;
    const valid = rows.filter((t) => t.status === 'Valid').length;
    const expiring = rows.filter((t) => String(t.status).startsWith('Expiring')).length;
    const expired = rows.filter((t) => t.status === 'Expired').length;
    H().trainStats = { total: rows.length, valid, expiring, expired,
      certifiedPct: round(((valid + expiring) / total) * 100) };
  }

  /* ---------- Permits to Work ---------- */
  function recomputePermits() {
    const rows = H().PERMITS;
    const now = today();
    rows.forEach((p) => {
      const to = parse((p.valid_to || '').replace(' ', 'T'));
      if (p.status !== 'Closed') p.status = to < now ? 'Expired' : 'Active';
      p.expiring_soon = p.status === 'Active' && (to - now) < 3 * 3600000 && (to - now) > 0;
    });
    const TYPES = H().PTW_TYPES || Array.from(new Set(rows.map((p) => p.type)));
    H().ptwByType = TYPES.map((t) => ({
      type: t,
      active: rows.filter((p) => p.type === t && p.status === 'Active').length,
      total: rows.filter((p) => p.type === t).length,
    }));
  }

  /* ---------- Inspections & audits ---------- */
  function recomputeInspections() {
    const rows = H().INSPECTIONS;
    H().inspStats = {
      scheduled: rows.length,
      completed: rows.filter((i) => i.status === 'Completed').length,
      overdue: rows.filter((i) => i.status === 'Overdue').length,
      upcoming: rows.filter((i) => i.status === 'Scheduled').length,
      onTime: rows.filter((i) => i.on_time === true).length,
      onTimeBase: rows.filter((i) => i.status === 'Completed').length,
    };
  }

  /* ---------- Environmental ---------- */
  function recomputeEnv() {
    H().ENVIRONMENTAL.forEach((m) => {
      const series = Array.isArray(m.series) ? m.series : [];
      const value = series.length ? series[series.length - 1] : 0;
      m.value = value;
      m.breach = m.better === 'lower' ? value > m.target : value < m.target;
    });
  }

  /* ---------- Induction & PTW training (people) ---------- */
  function recomputeInduction() {
    const rows = H().INDUCTION || [];
    rows.forEach((r) => {
      const ind = expiryStatus(r.induction_expiry, 30);
      r.induction_status = ind.status;          // Valid | Expiring | Expired
      r.induction_days = ind.days;
      if (r.ptw_trained && r.ptw_training_expiry) {
        const p = expiryStatus(r.ptw_training_expiry, 30);
        r.ptw_status = p.status;
        r.ptw_days = p.days;
      } else { r.ptw_status = 'None'; r.ptw_days = null; }
    });
    const total = rows.length || 1;
    const valid = rows.filter((r) => r.induction_status === 'Valid').length;
    const expiring = rows.filter((r) => r.induction_status === 'Expiring').length;
    const expired = rows.filter((r) => r.induction_status === 'Expired').length;
    H().inductionStats = {
      total: rows.length,
      employees: rows.filter((r) => r.person_type === 'Employee').length,
      contractors: rows.filter((r) => r.person_type === 'Contractor').length,
      valid, expiring, expired,
      compliantPct: round(((valid) / total) * 100),
      ptwTrained: rows.filter((r) => r.ptw_trained).length,
      ptwValid: rows.filter((r) => r.ptw_status === 'Valid').length,
      ptwExpired: rows.filter((r) => r.ptw_status === 'Expired').length,
    };
  }

  /* ---------- Zones risk rollup (+ maxRisk) ---------- */
  function recomputeZones() {
    const UAUC = H().UAUC, CAPA = H().CAPA;
    H().ZONES.forEach((z) => {
      const obs = UAUC.filter((r) => r.zone_id === z.id).length;
      const inc = z.incident_count || 0;
      const openA = CAPA.filter((c) => c.zone_id === z.id && c.status !== 'Closed').length;
      z.observation_count = obs;
      z.open_actions = openA;
      z.risk_score = Math.min(100, round(obs * 3.2 + inc * 14 + openA * 4));
    });
    H().maxRisk = Math.max(1, ...H().ZONES.map((z) => z.risk_score));
  }

  /* ---------- UAUC aggregates ---------- */
  function recomputeUAUC() {
    const UAUC = H().UAUC;
    H().categoryBreakdown = (H().CATEGORIES || []).map((cat) => {
      const recs = UAUC.filter((r) => r.category === cat);
      return { category: cat, acts: recs.filter((r) => r.type === 'Act').length,
        conditions: recs.filter((r) => r.type === 'Condition').length,
        total: recs.length, open: recs.filter((r) => r.status === 'Open').length };
    }).sort((a, b) => b.total - a.total);
    H().areaTable = H().ZONES.map((z) => {
      const recs = UAUC.filter((r) => r.zone_id === z.id);
      return { zone_id: z.id, zone: z.name, observations: recs.length,
        open: recs.filter((r) => r.status === 'Open').length,
        high: recs.filter((r) => r.severity === 'High').length };
    }).sort((a, b) => b.observations - a.observations);
  }

  /* ---------- CAPA + KPI touch-ups ---------- */
  function recomputeCapa() {
    const CAPA = H().CAPA;
    H().openCapa = CAPA.filter((c) => c.status !== 'Closed');
    const kpis = H().KPIS || [];
    const closure = CAPA.length ? round((CAPA.filter((c) => c.status === 'Closed').length / CAPA.length) * 100) : 0;
    const openUAUC = H().UAUC.filter((r) => r.status === 'Open').length;
    kpis.forEach((k) => {
      if (k.id === 'capa') { k.value = closure; k.status = closure >= 60 ? 'safe' : 'caution'; k.note = H().openCapa.length + ' actions still open'; }
      if (k.id === 'uauc') { k.value = openUAUC; }
    });
  }

  /* ---------- Risk Relationship Graph (reads live arrays) ---------- */
  function rebuildGraph() {
    const { ZONES, ROOT_CAUSES, CAPA, UAUC } = H();
    const nodes = [], links = [], seen = new Set();
    const addNode = (id, type, label, size) => {
      if (seen.has(id)) { const n = nodes.find((x) => x.id === id); if (n) n.size = Math.max(n.size, size); return; }
      seen.add(id); nodes.push({ id, node_type: type, label, size });
    };
    const addLink = (s, t, rel) => { if (s && t) links.push({ source: s, target: t, relationship_type: rel }); };
    ZONES.forEach((z) => addNode('zone:' + z.id, 'zone', z.name, 6 + (z.risk_score || 0) / 12));
    ROOT_CAUSES.forEach((rc) => addNode('rc:' + rc.id, 'root_cause', rc.label, 7));
    CAPA.forEach((ca) => addNode('ca:' + ca.action_id, 'action', ca.action_id + ' · ' + ca.description, ca.status === 'Overdue' ? 9 : 6));
    UAUC.slice(0, 46).forEach((r) => {
      const nodeId = 'obs:' + r.id;
      const ntype = r.severity === 'High' ? 'incident' : (r.type === 'Act' ? 'observation' : 'nearmiss');
      addNode(nodeId, ntype, r.id + ' · ' + r.category, r.severity === 'High' ? 8 : 5);
      addLink(nodeId, 'rc:' + r.root_cause_id, 'has-root-cause');
      addLink(nodeId, 'zone:' + r.zone_id, 'in-zone');
      if (r.corrective_action_id) addLink(nodeId, 'ca:' + r.corrective_action_id, 'addressed-by');
    });
    ROOT_CAUSES.forEach((rc) => {
      const zc = {};
      UAUC.filter((r) => r.root_cause_id === rc.id).forEach((r) => { zc[r.zone_id] = (zc[r.zone_id] || 0) + 1; });
      Object.entries(zc).sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([z]) => addLink('rc:' + rc.id, 'zone:' + z, 'concentrates-in'));
    });
    CAPA.forEach((ca) => addLink('ca:' + ca.action_id, 'zone:' + ca.zone_id, 'targets'));
    H().graph = { nodes, links };
  }

  /* ---------- orchestrator: recompute everything affected by `key` ---------- */
  function recomputeFor(key) {
    switch (key) {
      case 'TRAINING': recomputeTraining(); break;
      case 'PERMITS': recomputePermits(); break;
      case 'INSPECTIONS': recomputeInspections(); break;
      case 'ENVIRONMENTAL': recomputeEnv(); break;
      case 'INDUCTION': recomputeInduction(); break;
      case 'CAPA': recomputeCapa(); recomputeZones(); recomputeUAUC(); rebuildGraph(); break;
      case 'ZONES': recomputeZones(); recomputeUAUC(); rebuildGraph(); break;
      case 'UAUC': recomputeUAUC(); recomputeCapa(); recomputeZones(); rebuildGraph(); break;
      default: break;
    }
  }

  function recomputeAll() {
    ['TRAINING', 'PERMITS', 'INSPECTIONS', 'ENVIRONMENTAL', 'INDUCTION', 'CAPA', 'UAUC', 'ZONES'].forEach(recomputeFor);
  }

  window.HSSE_DERIVE = {
    expiryStatus, recomputeTraining, recomputePermits, recomputeInspections,
    recomputeEnv, recomputeInduction, recomputeZones, recomputeUAUC, recomputeCapa,
    rebuildGraph, recomputeFor, recomputeAll,
  };

  /* initial pass for the new induction dataset (data.js doesn't derive these) */
  if (window.HSSE && window.HSSE.INDUCTION) recomputeInduction();
})();
