/* ============================================================
   Module B — UAUC Tracking & Trend  (HERO)
   ============================================================ */
const CAT_COLOR = COLORS.info, ACT_COLOR = '#2563EB', COND_COLOR = '#0E7490';

function UaucTrend({ monthly }) {
  const ref = useChart(() => ({
    type: 'line',
    data: {
      labels: monthly.map(m => m.label),
      datasets: [
        { label: 'Unsafe Acts', data: monthly.map(m => m.acts), borderColor: ACT_COLOR,
          backgroundColor: 'rgba(37,99,235,0.10)', fill: true, tension: 0.35, borderWidth: 2,
          pointRadius: 2.5, pointBackgroundColor: ACT_COLOR },
        { label: 'Unsafe Conditions', data: monthly.map(m => m.conditions), borderColor: COND_COLOR,
          backgroundColor: 'rgba(14,116,144,0.08)', fill: true, tension: 0.35, borderWidth: 2,
          pointRadius: 2.5, pointBackgroundColor: COND_COLOR },
      ],
    },
    options: {
      plugins: { legend: { position: 'top', align: 'end' } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, grid: { color: '#EFF1F4' }, ticks: { precision: 0 } },
      },
      interaction: { mode: 'index', intersect: false },
    },
  }), [monthly]);
  return <div style={{ height: 230 }}><canvas ref={ref} /></div>;
}

function UaucStacked({ monthly }) {
  const ref = useChart(() => ({
    type: 'bar',
    data: {
      labels: monthly.map(m => m.label),
      datasets: [
        { label: 'Closed', data: monthly.map(m => m.closed), backgroundColor: COLORS.safe, stack: 's', borderRadius: 2, barPercentage: 0.7 },
        { label: 'Still open', data: monthly.map(m => Math.max(0, m.reported - m.closed)), backgroundColor: COLORS.caution, stack: 's', borderRadius: 2, barPercentage: 0.7 },
      ],
    },
    options: {
      plugins: { legend: { position: 'top', align: 'end' } },
      scales: {
        x: { grid: { display: false }, stacked: true },
        y: { beginAtZero: true, stacked: true, grid: { color: '#EFF1F4' }, ticks: { precision: 0 } },
      },
    },
  }), [monthly]);
  return <div style={{ height: 230 }}><canvas ref={ref} /></div>;
}

function CategoryBars({ data, onDrill, maxTotal }) {
  return (
    <div>
      {data.map(c => {
        const w = maxTotal ? (c.total / maxTotal) * 100 : 0;
        const actW = c.total ? (c.acts / c.total) * 100 : 0;
        return (
          <div className="hbar-row" key={c.category} onClick={() => onDrill(c.category)}
            onMouseMove={(e) => showTip(e, c.category, `${c.acts} acts · ${c.conditions} conditions · ${c.open} open`)} onMouseLeave={hideTip}>
            <div className="hbar-label">{c.category}</div>
            <div className="hbar-track" style={{ width: w + '%', minWidth: c.total ? 8 : 0 }}>
              <div className="hbar-fill" style={{ width: actW + '%', background: ACT_COLOR }} />
              <div className="hbar-fill" style={{ width: (100 - actW) + '%', background: COND_COLOR }} />
            </div>
            <div className="hbar-num">{c.total}</div>
          </div>
        );
      })}
      <div className="legend-flat-row">
        <span className="lf"><span className="legend-swatch" style={{ background: ACT_COLOR, borderRadius: 2 }} />Unsafe Acts</span>
        <span className="lf"><span className="legend-swatch" style={{ background: COND_COLOR, borderRadius: 2 }} />Unsafe Conditions</span>
        <span className="lf" style={{ marginLeft: 'auto', color: COLORS.text3 }}>click a bar to drill in →</span>
      </div>
    </div>
  );
}

function UaucModule({ records, monthly, onDrillCategory, onDrillZone }) {
  const [type, setType] = useState('All');
  const [sev, setSev] = useState('All');

  const filtered = useMemo(() => records.filter(r =>
    (type === 'All' || r.type === type) && (sev === 'All' || r.severity === sev)
  ), [records, type, sev]);

  const catData = useMemo(() => {
    return HSSE.CATEGORIES.map(cat => {
      const rs = filtered.filter(r => r.category === cat);
      return { category: cat, acts: rs.filter(r => r.type === 'Act').length,
        conditions: rs.filter(r => r.type === 'Condition').length,
        total: rs.length, open: rs.filter(r => r.status === 'Open').length };
    }).filter(c => c.total > 0).sort((a, b) => b.total - a.total);
  }, [filtered]);
  const maxTotal = Math.max(1, ...catData.map(c => c.total));

  const areaData = useMemo(() => {
    return HSSE.ZONES.map(z => {
      const rs = filtered.filter(r => r.zone_id === z.id);
      return { zone_id: z.id, zone: z.name, observations: rs.length,
        open: rs.filter(r => r.status === 'Open').length, high: rs.filter(r => r.severity === 'High').length };
    }).filter(z => z.observations > 0).sort((a, b) => b.observations - a.observations).slice(0, 6);
  }, [filtered]);

  const TypePill = ({ v }) => (
    <button className={cx('seg-btn')} onClick={() => setType(v)}
      style={pillStyle(type === v)}>{v}</button>
  );
  const SevPill = ({ v }) => (
    <button onClick={() => setSev(v)} style={pillStyle(sev === v)}>{v}</button>
  );

  return (
    <Card id="mod-uauc" className="full" title="UAUC Tracking & Trend" tag="lead"
      desc="Unsafe Acts vs Unsafe Conditions — the strongest leading signal. Catch the drift before it becomes an incident."
      action={
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 4 }}><span className="filt-cap">Type</span>{['All', 'Act', 'Condition'].map(v => <TypePill key={v} v={v} />)}</div>
          <div style={{ display: 'flex', gap: 4 }}><span className="filt-cap">Severity</span>{['All', 'Low', 'Medium', 'High'].map(v => <SevPill key={v} v={v} />)}</div>
        </div>
      }>
      <div className="grid row-2" style={{ marginBottom: 18 }}>
        <div>
          <div className="h-eyebrow" style={{ marginBottom: 6 }}>Acts vs Conditions · trend</div>
          <UaucTrend monthly={monthly} />
        </div>
        <div>
          <div className="h-eyebrow" style={{ marginBottom: 6 }}>Reported vs Closed · per month</div>
          <UaucStacked monthly={monthly} />
        </div>
      </div>
      <div className="grid row-2">
        <div>
          <div className="h-eyebrow" style={{ marginBottom: 10 }}>Breakdown by category · {filtered.length} findings</div>
          {catData.length ? <CategoryBars data={catData} maxTotal={maxTotal} onDrill={onDrillCategory} />
            : <div className="empty-hint">No findings match the current filters.</div>}
        </div>
        <div>
          <div className="h-eyebrow" style={{ marginBottom: 10 }}>Top contributing areas</div>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Zone</th><th style={{ textAlign: 'right' }}>Obs.</th><th style={{ textAlign: 'right' }}>Open</th><th style={{ textAlign: 'right' }}>High sev.</th><th></th></tr></thead>
              <tbody>
                {areaData.map(z => (
                  <tr key={z.zone_id} onClick={() => onDrillZone(z.zone_id)} style={{ cursor: 'pointer' }}>
                    <td style={{ fontWeight: 600 }}>{z.zone}</td>
                    <td className="td-num">{z.observations}</td>
                    <td className="td-num">{z.open}</td>
                    <td className="td-num">{z.high > 0 ? <span style={{ color: COLORS.danger, fontWeight: 600 }}>{z.high}</span> : '0'}</td>
                    <td style={{ textAlign: 'right', color: COLORS.text3 }}>→</td>
                  </tr>
                ))}
                {!areaData.length && <tr><td colSpan={5}><div className="empty-hint">No data.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Card>
  );
}

function pillStyle(active) {
  return {
    border: '1px solid ' + (active ? '#1A1D21' : 'var(--border)'),
    background: active ? '#1A1D21' : 'var(--surface)',
    color: active ? '#fff' : 'var(--text-2)',
    borderRadius: 4, padding: '4px 9px', fontSize: 11.5, fontWeight: 600, fontFamily: 'var(--font-body)',
  };
}
window.UaucModule = UaucModule;
