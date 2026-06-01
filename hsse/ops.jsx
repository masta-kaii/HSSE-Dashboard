/* ============================================================
   Module F — Inspections   G — PTW   H — Training
   ============================================================ */

function InspectionsModule() {
  const s = HSSE.inspStats;
  const pctComplete = Math.round((s.completed / s.scheduled) * 100);
  const pctOnTime = s.onTimeBase ? Math.round((s.onTime / s.onTimeBase) * 100) : 0;
  const list = useMemo(() => HSSE.INSPECTIONS
    .filter(i => i.status !== 'Completed')
    .sort((a, b) => (a.status === 'Overdue' ? -1 : 1) - (b.status === 'Overdue' ? -1 : 1) || a.scheduled_date.localeCompare(b.scheduled_date))
    .slice(0, 6), []);

  const Bar = ({ label, val, base, color, pct }) => (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
        <span style={{ color: COLORS.text2 }}>{label}</span>
        <span className="mono" style={{ fontWeight: 600 }}>{val}{base ? <span style={{ color: COLORS.text3 }}>/{base}</span> : ''} · {pct}%</span>
      </div>
      <div className="progress-track"><div className="progress-fill" style={{ width: pct + '%', background: color }} /></div>
    </div>
  );

  return (
    <Card id="mod-insp" title="Inspections & Audits" tag="lead"
      desc="Are planned checks actually happening on time?">
      <Bar label="Completed vs scheduled" val={s.completed} base={s.scheduled} pct={pctComplete} color={COLORS.info} />
      <Bar label="On-time completion" val={s.onTime} base={s.onTimeBase} pct={pctOnTime} color={pctOnTime >= 80 ? COLORS.safe : COLORS.caution} />
      <div style={{ display: 'flex', gap: 8, margin: '4px 0 14px' }}>
        <span className="chip chip-danger"><span className="ico">×</span>{s.overdue} overdue</span>
        <span className="chip chip-info"><span className="ico">○</span>{s.upcoming} upcoming</span>
      </div>
      <div className="h-eyebrow" style={{ marginBottom: 8 }}>Needs attention</div>
      <div className="tbl-wrap">
        <table className="tbl">
          <tbody>
            {list.map(i => (
              <tr key={i.inspection_id} className={i.status === 'Overdue' ? 'flagged' : ''}>
                <td style={{ fontWeight: 600 }}>{i.type}</td>
                <td style={{ color: COLORS.text2 }}>{i.area}</td>
                <td className="td-mono" style={{ color: COLORS.text2 }}>{i.scheduled_date}</td>
                <td style={{ textAlign: 'right' }}>
                  {i.status === 'Overdue'
                    ? <Chip status="danger" icon="×">Overdue</Chip>
                    : <Chip status="info" icon="○">Scheduled</Chip>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function PtwModule() {
  const active = HSSE.PERMITS.filter(p => p.status === 'Active');
  const expiringSoon = HSSE.PERMITS.filter(p => p.expiring_soon).length;
  return (
    <Card id="mod-ptw" title="Permit to Work" tag="lead"
      desc="High-risk work live on the floor right now."
      action={expiringSoon > 0 ? <span className="chip chip-caution"><span className="ico">!</span>{expiringSoon} expiring</span> : null}>
      <div className="ptw-grid">
        {HSSE.ptwByType.map(p => (
          <div className="ptw-card" key={p.type}>
            <div className="n" style={{ color: p.active > 0 ? COLORS.text : COLORS.text3 }}>{p.active}</div>
            <div className="t">{p.type}</div>
          </div>
        ))}
      </div>
      <div className="h-eyebrow" style={{ marginBottom: 8 }}>Active & recent permits</div>
      <div className="tbl-wrap" style={{ maxHeight: 210, overflowY: 'auto' }}>
        <table className="tbl">
          <thead><tr><th>Permit</th><th>Type</th><th>Area</th><th>Valid to</th><th style={{ textAlign: 'right' }}>Status</th></tr></thead>
          <tbody>
            {HSSE.PERMITS.map(p => (
              <tr key={p.permit_id} className={p.status === 'Expired' ? 'flagged' : ''}>
                <td className="td-mono">{p.permit_id}</td>
                <td style={{ fontWeight: 600 }}>{p.type}{p.risk_level === 'Critical' && <span style={{ color: COLORS.danger, marginLeft: 4 }}>●</span>}</td>
                <td style={{ color: COLORS.text2 }}>{p.area}</td>
                <td className="td-mono" style={{ color: COLORS.text2 }}>{p.valid_to.slice(5)}</td>
                <td style={{ textAlign: 'right' }}>
                  {p.status === 'Expired' ? <Chip status="danger" icon="×">Expired</Chip>
                    : p.expiring_soon ? <Chip status="caution" icon="!">Expiring</Chip>
                    : p.status === 'Closed' ? <Chip status="neutral" icon="✓">Closed</Chip>
                    : <Chip status="safe" icon="●">Active</Chip>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function TrainingModule() {
  const s = HSSE.trainStats;
  const expiring = useMemo(() => HSSE.TRAINING
    .filter(t => t.status !== 'Valid')
    .sort((a, b) => a.days_to_expiry - b.days_to_expiry)
    .slice(0, 7), []);
  const color = s.certifiedPct >= 90 ? COLORS.safe : s.certifiedPct >= 75 ? COLORS.caution : COLORS.danger;
  return (
    <Card id="mod-train" title="Training & Competency" tag="lead"
      desc="Is the workforce certified — and are certs lapsing?">
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 14 }}>
        <Gauge value={s.certifiedPct} color={color} label={s.certifiedPct + '%'} sub="certified" size={118} />
        <div style={{ display: 'grid', gap: 10, flex: 1 }}>
          <div className="mini-stat"><span className="v">{s.valid}</span><span className="k">currently valid</span></div>
          <div className="mini-stat"><span className="v" style={{ color: COLORS.caution }}>{s.expiring}</span><span className="k">expiring ≤ 60 days</span></div>
          <div className="mini-stat"><span className="v" style={{ color: COLORS.danger }}>{s.expired}</span><span className="k">expired — non-compliant</span></div>
        </div>
      </div>
      <div className="h-eyebrow" style={{ marginBottom: 8 }}>Expiring & expired certs</div>
      <div className="tbl-wrap" style={{ maxHeight: 200, overflowY: 'auto' }}>
        <table className="tbl">
          <tbody>
            {expiring.map(t => (
              <tr key={t.employee_id} className={t.status === 'Expired' ? 'flagged' : ''}>
                <td style={{ fontWeight: 600 }}>{t.name}<div style={{ fontSize: 11, color: COLORS.text3, fontWeight: 400 }}>{t.role}</div></td>
                <td style={{ color: COLORS.text2 }}>{t.training_type}</td>
                <td className="td-mono" style={{ color: COLORS.text2 }}>{t.expiry_date}</td>
                <td style={{ textAlign: 'right' }}>
                  {t.status === 'Expired' ? <Chip status="danger" icon="×">Expired</Chip>
                    : t.status === 'Expiring-30' ? <Chip status="danger" icon="!">{t.days_to_expiry}d</Chip>
                    : <Chip status="caution" icon="!">{t.days_to_expiry}d</Chip>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
window.InspectionsModule = InspectionsModule;
window.PtwModule = PtwModule;
window.TrainingModule = TrainingModule;
