/* ============================================================
   Module I — Environmental Metrics (the "E" in HSSE)
   ============================================================ */
function Spark({ series, target, color, better }) {
  const w = 200, h = 40, pad = 3;
  const max = Math.max(target, ...series), min = Math.min(0, ...series);
  const xs = i => pad + (i / (series.length - 1)) * (w - 2 * pad);
  const ys = v => h - pad - ((v - min) / (max - min || 1)) * (h - 2 * pad);
  const pts = series.map((v, i) => `${xs(i)},${ys(v)}`).join(' ');
  const area = `${xs(0)},${h - pad} ` + pts + ` ${xs(series.length - 1)},${h - pad}`;
  const ty = ys(target);
  return (
    <svg className="env-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <polygon points={area} fill={color} opacity="0.10" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <line x1={pad} y1={ty} x2={w - pad} y2={ty} stroke={COLORS.text3} strokeWidth="1" strokeDasharray="3 3" />
      <circle cx={xs(series.length - 1)} cy={ys(series[series.length - 1])} r="2.6" fill={color} />
    </svg>
  );
}

function EnvironmentalModule() {
  return (
    <Card id="mod-env" className="full" title="Environmental Metrics" tag="lag"
      desc="The “E” in HSSE — spills, hazardous waste, emissions and water against target. Dashed line = target.">
      <div className="env-grid">
        {HSSE.ENVIRONMENTAL.map(m => {
          const color = m.breach ? COLORS.danger : COLORS.safe;
          const delta = m.series[m.series.length - 1] - m.series[m.series.length - 2];
          return (
            <div className="env-card" key={m.metric}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 12, color: COLORS.text2, minHeight: 30, lineHeight: 1.2 }}>{m.metric}</div>
                  <div className="env-val">{nf(m.value, m.unit === 'count' ? 0 : 1)}<span style={{ fontSize: 12, color: COLORS.text3, marginLeft: 3 }}>{m.unit !== 'count' ? m.unit : ''}</span></div>
                </div>
                {m.breach
                  ? <Chip status="danger" icon="▲">over</Chip>
                  : <Chip status="safe" icon="✓">on target</Chip>}
              </div>
              <Spark series={m.series} target={m.target} color={color} better={m.better} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: COLORS.text3, marginTop: 4 }} className="mono">
                <span>target {nf(m.target, m.unit === 'count' ? 0 : 0)}{m.unit !== 'count' ? ' ' + m.unit : ''}</span>
                <span style={{ color: (delta <= 0) === (m.better === 'lower') ? COLORS.safe : COLORS.danger }}>
                  {delta > 0 ? '▲' : delta < 0 ? '▼' : '–'} {nf(Math.abs(delta), 1)} MoM
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
window.EnvironmentalModule = EnvironmentalModule;
