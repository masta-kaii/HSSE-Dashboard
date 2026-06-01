/* ============================================================
   Module D — Corrective Action Tracking (CAPA)
   ============================================================ */
const CAPA_STATUS = {
  'Open':        { color: COLORS.info,    chip: 'info' },
  'In-progress': { color: COLORS.caution, chip: 'caution' },
  'Closed':      { color: COLORS.safe,    chip: 'safe' },
  'Overdue':     { color: COLORS.danger,  chip: 'danger' },
};

function CapaDonut({ counts, total }) {
  const order = ['Open', 'In-progress', 'Closed', 'Overdue'];
  const ref = useChart(() => ({
    type: 'doughnut',
    data: {
      labels: order,
      datasets: [{
        data: order.map(s => counts[s] || 0),
        backgroundColor: order.map(s => CAPA_STATUS[s].color),
        borderColor: '#fff', borderWidth: 2, hoverOffset: 6,
      }],
    },
    options: { cutout: '66%', plugins: { legend: { display: false } } },
  }), [counts]);
  return (
    <div style={{ position: 'relative', width: 168, height: 168, margin: '0 auto' }}>
      <canvas ref={ref} />
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="mono" style={{ fontSize: 30, fontWeight: 600, lineHeight: 1 }}>{total}</div>
          <div style={{ fontSize: 10.5, color: COLORS.text2 }}>actions</div>
        </div>
      </div>
    </div>
  );
}

function CapaModule({ onDrillZone }) {
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState('All');
  const [owner, setOwner] = useState('All');

  const owners = useMemo(() => ['All', ...Array.from(new Set(HSSE.CAPA.map(c => c.owner))).sort()], []);
  const counts = useMemo(() => {
    const c = {}; HSSE.CAPA.forEach(a => { c[a.status] = (c[a.status] || 0) + 1; }); return c;
  }, []);

  const rows = useMemo(() => {
    return HSSE.CAPA
      .filter(c => (status === 'All' || c.status === status)
        && (priority === 'All' || c.priority === priority)
        && (owner === 'All' || c.owner === owner))
      // overdue pinned on top, then by days overdue / age desc
      .sort((a, b) => {
        const ao = a.status === 'Overdue' ? 1 : 0, bo = b.status === 'Overdue' ? 1 : 0;
        if (ao !== bo) return bo - ao;
        if (ao) return b.days_overdue - a.days_overdue;
        return b.age_days - a.age_days;
      });
  }, [status, priority, owner]);

  const sel = (val, set, opts) => (
    <select value={val} onChange={e => set(e.target.value)}
      style={{ border: '1px solid var(--border)', borderRadius: 4, padding: '5px 8px', fontSize: 12, fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--text)', background: 'var(--surface)' }}>
      {opts.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );

  const PriBadge = ({ p }) => {
    const map = { High: 'danger', Medium: 'caution', Low: 'neutral' };
    return <Chip status={map[p]} icon={p === 'High' ? '▲' : p === 'Medium' ? '◆' : '–'}>{p}</Chip>;
  };

  return (
    <Card id="mod-capa" className="full" title="Corrective Action Tracking — CAPA" tag="mix"
      desc="Nothing falls through the cracks. Overdue actions are pinned to the top and flagged red."
      action={
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
          {sel(status, setStatus, ['All', 'Open', 'In-progress', 'Closed', 'Overdue'])}
          {sel(priority, setPriority, ['All', 'High', 'Medium', 'Low'])}
          {sel(owner, setOwner, owners)}
        </div>
      }>
      <div className="grid" style={{ gridTemplateColumns: '230px 1fr', gap: 22, alignItems: 'start' }}>
        <div>
          <CapaDonut counts={counts} total={HSSE.CAPA.length} />
          <div style={{ display: 'grid', gap: 7, marginTop: 16 }}>
            {['Overdue', 'Open', 'In-progress', 'Closed'].map(s => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
                onClick={() => setStatus(status === s ? 'All' : s)}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: status === s ? 700 : 500 }}>
                  <span className="legend-swatch" style={{ background: CAPA_STATUS[s].color }} />{s}
                </span>
                <span className="mono" style={{ fontWeight: 600 }}>{counts[s] || 0}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 14, padding: '10px 12px', background: 'var(--danger-bg)', borderRadius: 5, fontSize: 11.5, color: '#991B1B' }}>
            <strong className="mono">{counts['Overdue'] || 0}</strong> actions overdue — earliest is{' '}
            <strong>{Math.max(0, ...HSSE.CAPA.filter(c => c.status === 'Overdue').map(c => c.days_overdue))}</strong> days past due.
          </div>
        </div>
        <div className="tbl-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
          <table className="tbl">
            <thead><tr>
              <th>Action</th><th>Source</th><th>Owner</th><th>Due</th><th>Priority</th><th>Status</th><th style={{ textAlign: 'right' }}>Age / Overdue</th>
            </tr></thead>
            <tbody>
              {rows.map(c => (
                <tr key={c.action_id} className={c.status === 'Overdue' ? 'flagged' : ''}
                  onClick={() => onDrillZone(c.zone_id)} style={{ cursor: 'pointer' }}>
                  <td><span className="td-mono" style={{ color: COLORS.text3 }}>{c.action_id}</span><div style={{ fontSize: 12 }}>{c.description}</div></td>
                  <td><span className="chip chip-neutral">{c.source}</span></td>
                  <td>{c.owner}</td>
                  <td className="td-mono">{c.due_date}</td>
                  <td><PriBadge p={c.priority} /></td>
                  <td><Chip status={CAPA_STATUS[c.status].chip} icon={c.status === 'Overdue' ? '×' : c.status === 'Closed' ? '✓' : c.status === 'In-progress' ? '▸' : '○'}>{c.status}</Chip></td>
                  <td className="td-num">{c.status === 'Overdue'
                    ? <span style={{ color: COLORS.danger, fontWeight: 700 }}>+{c.days_overdue}d</span>
                    : <span style={{ color: COLORS.text2 }}>{c.age_days}d</span>}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7}><div className="empty-hint">No actions match these filters.</div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}
window.CapaModule = CapaModule;
