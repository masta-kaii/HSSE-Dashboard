/* ============================================================
   App shell — top bar, global filters, layout, drill-down panel
   ============================================================ */
const RANGES = { 3: 'Last 3 months', 6: 'Last 6 months', 12: 'Last 12 months' };

function withinRange(dateStr, months) {
  const d = new Date(dateStr);
  const cut = new Date(HSSE.TODAY); cut.setMonth(cut.getMonth() - months);
  return d >= cut;
}

function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 78;
  window.scrollTo({ top, behavior: 'smooth' });
  el.style.transition = 'box-shadow .3s';
  el.style.boxShadow = '0 0 0 3px var(--amber-soft), 0 0 0 4px var(--amber)';
  setTimeout(() => { el.style.boxShadow = ''; }, 1400);
}

/* ---------------- Side panel renderers ---------------- */
function ZonePanel({ zoneId }) {
  const z = HSSE.ZONES.find(x => x.id === zoneId);
  const recs = HSSE.UAUC.filter(r => r.zone_id === zoneId);
  const actions = HSSE.CAPA.filter(c => c.zone_id === zoneId && c.status !== 'Closed');
  const status = z.risk_score > 60 ? 'danger' : z.risk_score > 30 ? 'caution' : 'safe';
  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <div className="mini-stat"><span className="v">{z.observation_count}</span><span className="k">observations</span></div>
        <div className="mini-stat"><span className="v" style={{ color: COLORS.danger }}>{z.incident_count}</span><span className="k">incidents</span></div>
        <div className="mini-stat"><span className="v" style={{ color: COLORS.caution }}>{actions.length}</span><span className="k">open actions</span></div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Chip status={status} icon={status === 'danger' ? '×' : status === 'caution' ? '!' : '✓'}>Risk {z.risk_score}/100</Chip>
      </div>
      <div className="h-eyebrow" style={{ marginBottom: 8 }}>Open corrective actions</div>
      {actions.length ? actions.map(a => (
        <div key={a.action_id} style={{ padding: '8px 0', borderBottom: '1px solid #EFF1F4', fontSize: 12.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontWeight: 600 }}>{a.description}</span>
            {a.status === 'Overdue' ? <Chip status="danger" icon="×">+{a.days_overdue}d</Chip> : <Chip status="caution" icon="▸">{a.status}</Chip>}
          </div>
          <span className="mono" style={{ color: COLORS.text3, fontSize: 11 }}>{a.action_id} · {a.owner} · due {a.due_date}</span>
        </div>
      )) : <div className="empty-hint">No open actions.</div>}
      <div className="h-eyebrow" style={{ margin: '16px 0 8px' }}>Recent observations ({recs.length})</div>
      {recs.slice(0, 10).map(r => (
        <div key={r.id} style={{ padding: '7px 0', borderBottom: '1px solid #EFF1F4', fontSize: 12.5, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <span><span className="mono" style={{ color: COLORS.text3 }}>{r.id}</span> · {r.category} <span style={{ color: COLORS.text3 }}>({r.type})</span></span>
          <Chip status={r.severity === 'High' ? 'danger' : r.severity === 'Medium' ? 'caution' : 'neutral'}>{r.severity}</Chip>
        </div>
      ))}
    </div>
  );
}

function CategoryPanel({ category, records }) {
  const recs = records.filter(r => r.category === category);
  const open = recs.filter(r => r.status === 'Open');
  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <div className="mini-stat"><span className="v">{recs.length}</span><span className="k">findings</span></div>
        <div className="mini-stat"><span className="v" style={{ color: COLORS.caution }}>{open.length}</span><span className="k">still open</span></div>
        <div className="mini-stat"><span className="v" style={{ color: COLORS.danger }}>{recs.filter(r => r.severity === 'High').length}</span><span className="k">high severity</span></div>
      </div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>ID</th><th>Type</th><th>Zone</th><th>Severity</th><th>Status</th></tr></thead>
          <tbody>
            {recs.slice(0, 24).map(r => (
              <tr key={r.id}>
                <td className="td-mono" style={{ color: COLORS.text3 }}>{r.id}</td>
                <td>{r.type}</td>
                <td>{HSSE.ZONES.find(z => z.id === r.zone_id)?.name || r.zone_id}</td>
                <td><Chip status={r.severity === 'High' ? 'danger' : r.severity === 'Medium' ? 'caution' : 'neutral'}>{r.severity}</Chip></td>
                <td><Chip status={r.status === 'Open' ? 'caution' : 'safe'} icon={r.status === 'Open' ? '○' : '✓'}>{r.status}</Chip></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NodePanel({ data }) {
  const { node, neighbors } = data;
  const groups = {};
  neighbors.forEach(n => { (groups[n.node.node_type] = groups[n.node.node_type] || []).push(n); });
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span className="legend-swatch" style={{ background: NODE_COLORS[node.node_type], width: 14, height: 14 }} />
        <span className="h-eyebrow" style={{ margin: 0 }}>{NODE_LABELS[node.node_type]}</span>
      </div>
      <div style={{ fontSize: 12, color: COLORS.text2, marginBottom: 16 }}>
        {neighbors.length} connected {neighbors.length === 1 ? 'record' : 'records'}. These edges come straight from the data tags — follow them to the root cause or the action that resolves it.
      </div>
      {Object.entries(groups).map(([type, items]) => (
        <div key={type} style={{ marginBottom: 14 }}>
          <div className="h-eyebrow" style={{ marginBottom: 6 }}>{NODE_LABELS[type]} · {items.length}</div>
          {items.map((it, i) => (
            <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #EFF1F4', fontSize: 12.5, display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="legend-swatch" style={{ background: NODE_COLORS[type] }} />
              <span style={{ flex: 1 }}>{it.node.label}</span>
              <span className="mono" style={{ color: COLORS.text3, fontSize: 10.5 }}>{it.rel}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function SidePanel({ panel, records, onClose }) {
  const titles = { zone: 'Zone detail', category: 'Category drill-down', node: 'Connected records' };
  const subtitle = panel
    ? (panel.type === 'zone' ? HSSE.ZONES.find(z => z.id === panel.zoneId)?.name
      : panel.type === 'category' ? panel.category
      : panel.data.node.label)
    : '';
  return (
    <React.Fragment>
      <div className={cx('panel-scrim', panel && 'open')} onClick={onClose} />
      <aside className={cx('side-panel', panel && 'open')} aria-hidden={!panel}>
        {panel && (
          <React.Fragment>
            <div className="panel-head">
              <div>
                <div className="h-eyebrow">{titles[panel.type]}</div>
                <div className="font-head" style={{ fontSize: 19, fontWeight: 600, marginTop: 2 }}>{subtitle}</div>
              </div>
              <button className="panel-close" onClick={onClose} aria-label="Close panel">×</button>
            </div>
            <div className="panel-body">
              {panel.type === 'zone' && <ZonePanel zoneId={panel.zoneId} />}
              {panel.type === 'category' && <CategoryPanel category={panel.category} records={records} />}
              {panel.type === 'node' && <NodePanel data={panel.data} />}
            </div>
          </React.Fragment>
        )}
      </aside>
    </React.Fragment>
  );
}

/* ---------------- Top bar ---------------- */
function FilterControls({ dateRange, setDateRange, shift, setShift, zone, setZone }) {
  return (
    <React.Fragment>
      <div className={cx('filter', dateRange !== 12 && 'active')}>
        <label>Period</label>
        <select value={String(dateRange)} onChange={e => setDateRange(+e.target.value)}>
          {Object.entries(RANGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className={cx('filter', shift !== 'All' && 'active')}>
        <label>Shift</label>
        <select value={shift} onChange={e => setShift(e.target.value)}>
          {['All', 'A', 'B', 'C'].map(s => <option key={s} value={s}>{s === 'All' ? 'All shifts' : 'Shift ' + s}</option>)}
        </select>
      </div>
      <div className={cx('filter', zone !== 'all' && 'active')}>
        <label>Area</label>
        <select value={zone} onChange={e => setZone(e.target.value)}>
          <option value="all">All zones</option>
          {HSSE.ZONES.map(z => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </div>
    </React.Fragment>
  );
}

function App() {
  const [dateRange, setDateRange] = useState(12);
  const [shift, setShift] = useState('All');
  const [zone, setZone] = useState('all');
  const [panel, setPanel] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 980);

  useEffect(() => {
    const b = document.getElementById('boot'); if (b) b.remove();
  }, []);
  useEffect(() => {
    const onR = () => setIsMobile(window.innerWidth <= 980);
    window.addEventListener('resize', onR); return () => window.removeEventListener('resize', onR);
  }, []);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { setPanel(null); setDrawer(false); } };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filteredRecords = useMemo(() => HSSE.UAUC.filter(r =>
    (zone === 'all' || r.zone_id === zone) &&
    (shift === 'All' || shiftOf(r.id) === shift) &&
    withinRange(r.date, dateRange)
  ), [zone, shift, dateRange]);

  const monthly = useMemo(() => {
    const recent = HSSE.MONTHS.slice(-dateRange);
    if (zone === 'all' && shift === 'All') return HSSE.uaucMonthly.slice(-dateRange);
    return recent.map(mo => {
      const recs = filteredRecords.filter(r => r.monthKey === mo.key);
      const acts = recs.filter(r => r.type === 'Act').length;
      return { ...mo, acts, conditions: recs.length - acts, reported: recs.length, closed: recs.filter(r => r.status === 'Closed').length };
    });
  }, [filteredRecords, dateRange, zone, shift]);

  const jump = (mod) => scrollToId('mod-' + (mod === 'triangle' ? 'triangle' : mod));
  const openZone = (zoneId) => setPanel({ type: 'zone', zoneId });
  const openCategory = (category) => setPanel({ type: 'category', category });
  const openNode = (data) => setPanel({ type: 'node', data });

  const filtersActive = dateRange !== 12 || shift !== 'All' || zone !== 'all';

  return (
    <React.Fragment>
      <header className="topbar">
        <div className="hazard-stripe" />
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark"><span>H</span></div>
            <div>
              <div className="brand-title">Meridian Plant 4 · HSSE</div>
              <div className="brand-sub">Health · Safety · Security · Environment</div>
            </div>
          </div>
          <div className="topbar-spacer" />
          <div className="filters">
            <FilterControls {...{ dateRange, setDateRange, shift, setShift, zone, setZone }} />
            {filtersActive && <button className="btn" onClick={() => { setDateRange(12); setShift('All'); setZone('all'); }}>Clear</button>}
          </div>
          <div className="last-updated" title="Live feed">
            <span className="live-dot" /> Updated {HSSE.lastUpdated}
          </div>
          <button className="btn drawer-toggle" onClick={() => setDrawer(true)} aria-label="Filters">☰ Filters</button>
          <button className="btn btn-amber" onClick={() => window.print()}>↧ Export report</button>
        </div>
      </header>

      <main className="page grid">
        <SectionLabel>Vital signs — daily health check</SectionLabel>
        <KpiStrip onJump={jump} />

        <SectionLabel>Leading indicator — the core feature</SectionLabel>
        <UaucModule records={filteredRecords} monthly={monthly} onDrillCategory={openCategory} onDrillZone={openZone} />

        <SectionLabel>The prevention story · where risk clusters</SectionLabel>
        <div className="grid row-2 full">
          <SafetyTriangle />
          <ZoneHeatmap selectedZone={panel?.type === 'zone' ? panel.zoneId : null} onSelectZone={openZone} />
        </div>

        <SectionLabel>Closing the loop</SectionLabel>
        <CapaModule onDrillZone={openZone} />

        <SectionLabel>Signature analytical view — what connects to what</SectionLabel>
        <RiskGraph onNodeClick={openNode} isMobile={isMobile} />

        <SectionLabel>Operational compliance — right now</SectionLabel>
        <div className="grid row-3 full">
          <InspectionsModule />
          <PtwModule />
          <TrainingModule />
        </div>

        <SectionLabel>Environment</SectionLabel>
        <EnvironmentalModule />

        <footer style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-3)', fontSize: 11.5, marginTop: 18, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
          <span className="mono">Meridian Plant 4 · HSSE Dashboard · sample data · {HSSE.UAUC.length} tagged UAUC records · {HSSE.CAPA.length} corrective actions</span>
        </footer>
      </main>

      <SidePanel panel={panel} records={filteredRecords} onClose={() => setPanel(null)} />

      {/* mobile filter drawer */}
      <div className={cx('drawer-scrim', drawer && 'open')} onClick={() => setDrawer(false)} />
      <div className={cx('drawer', drawer && 'open')}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="font-head" style={{ fontWeight: 600, fontSize: 16 }}>Filters</span>
          <button className="panel-close" onClick={() => setDrawer(false)}>×</button>
        </div>
        <FilterControls {...{ dateRange, setDateRange, shift, setShift, zone, setZone }} />
        <button className="btn" onClick={() => { setDateRange(12); setShift('All'); setZone('all'); }}>Clear all</button>
      </div>
    </React.Fragment>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
