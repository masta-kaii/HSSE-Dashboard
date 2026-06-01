/* ============================================================
   Module A — KPI Vital-Signs Strip
   ============================================================ */
function KpiCard({ kpi, onClick }) {
  const s = STATUS[kpi.status] || STATUS.info;
  // a trend is "good" if its direction matches the kpi's preferred direction
  const isGood = (kpi.dir === kpi.good);
  const trendCls = kpi.id === 'nearmiss' ? 'trend-neutral' : (isGood ? 'trend-good' : 'trend-bad');
  const arrow = kpi.dir === 'up' ? '▲' : '▼';
  const trendVal = Math.abs(kpi.trend);
  return (
    <div className="kpi-card" onClick={() => onClick(kpi.module)}
      onMouseMove={(e) => showTip(e, kpi.label, kpi.note)} onMouseLeave={hideTip}
      role="button" tabIndex={0} aria-label={kpi.label + ': ' + kpi.value + ' ' + kpi.unit}>
      <span className="accent" style={{ background: s.color }} />
      <div className="kpi-label">{kpi.label}</div>
      <div className="kpi-value" style={{ color: kpi.status === 'danger' ? COLORS.danger : COLORS.text }}>
        {kpi.id === 'trir' ? kpi.value.toFixed(2) : nf(kpi.value)}
        {kpi.unit === '%' && <span style={{ fontSize: 18 }}>%</span>}
      </div>
      <div className="kpi-unit">{kpi.unit !== '%' ? kpi.unit : ''}</div>
      <div className="kpi-foot">
        <span className={cx('kpi-trend', trendCls)}>
          {arrow} {kpi.id === 'trir' ? trendVal.toFixed(2) : nf(trendVal)}
          <span style={{ color: COLORS.text3, fontWeight: 400, marginLeft: 2 }}>vs last</span>
        </span>
        {kpi.target
          ? <span className="kpi-target">{kpi.target}</span>
          : <StatusDot status={kpi.status} />}
      </div>
    </div>
  );
}

function KpiStrip({ onJump }) {
  return (
    <div className="kpi-strip full">
      {HSSE.KPIS.map(k => <KpiCard key={k.id} kpi={k} onClick={onJump} />)}
    </div>
  );
}
window.KpiStrip = KpiStrip;
