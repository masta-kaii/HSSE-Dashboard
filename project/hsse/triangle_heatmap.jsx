/* ============================================================
   Module C — Safety Triangle  &  Module E — Zone Heatmap
   ============================================================ */

function SafetyTriangle() {
  const tiers = HSSE.triangle;
  const minW = 30, maxW = 100;
  return (
    <Card id="mod-triangle" title="Safety Triangle" tag="mix"
      desc="Heinrich / Bird pyramid — a wide leading base of UAUC & near-misses keeps the lagging tip (LTI, recordables) small.">
      <div className="triangle-wrap">
        {tiers.map((t, i) => {
          const w = minW + (maxW - minW) * (i / (tiers.length - 1));
          const delta = t.count - t.prev;
          const s = STATUS[t.color];
          const ratio = i < tiers.length - 1 && t.count > 0 ? Math.round(tiers[i + 1].count / t.count) : null;
          return (
            <div key={t.tier} className="tri-tier" style={{ width: w + '%', background: s.color }}
              onMouseMove={(e) => showTip(e, t.tier + ': ' + nf(t.count),
                `${delta === 0 ? 'No change' : (delta > 0 ? '▲ +' + delta : '▼ ' + delta)} vs last period` +
                (ratio ? ` · 1 ${t.tier} per ${ratio} below` : ''))}
              onMouseLeave={hideTip}>
              <div className="tier-inner">
                <span className="tier-name">{t.tier}</span>
                <span className="tier-count">{nf(t.count)}</span>
                {delta !== 0 && (
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.85 }}>
                    {delta > 0 ? '▲' : '▼'}{Math.abs(delta)}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 11, color: COLORS.text2 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><StatusDot status="danger" /> Lagging — already happened</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><StatusDot status="safe" /> Leading — prevention signals</span>
      </div>
    </Card>
  );
}

/* green -> amber -> red by normalized risk */
function heatColor(t) {
  // t in 0..1
  const stops = [
    [0.0, [22, 163, 74]],   // green
    [0.5, [245, 158, 11]],  // amber
    [1.0, [220, 38, 38]],   // red
  ];
  let a = stops[0], b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i][0] && t <= stops[i + 1][0]) { a = stops[i]; b = stops[i + 1]; break; }
  }
  const f = (t - a[0]) / (b[0] - a[0] || 1);
  const c = a[1].map((v, i) => Math.round(v + (b[1][i] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function ZoneHeatmap({ selectedZone, onSelectZone }) {
  const max = HSSE.maxRisk;
  return (
    <Card id="mod-heatmap" title="Plant Zone Heatmap" tag="mix"
      desc="Where risk clusters geographically. Colour = combined observation + incident + open-action density.">
      <div className="zonemap">
        {HSSE.ZONES.map(z => {
          const t = z.risk_score / max;
          const col = heatColor(t);
          const dark = t > 0.45;
          return (
            <div key={z.id} className={cx('zone', selectedZone === z.id && 'selected')}
              style={{ left: z.x + '%', top: (z.y / 60 * 100) + '%', width: z.w + '%', height: (z.h / 60 * 100) + '%', background: col }}
              onClick={() => onSelectZone(z.id)}
              onMouseMove={(e) => showTip(e, z.name, `Risk ${z.risk_score}/100 · ${z.observation_count} obs · ${z.incident_count} incidents · ${z.open_actions} open actions`)}
              onMouseLeave={hideTip}>
              <div className="zone-name" style={{ color: dark ? '#fff' : '#1A1D21' }}>{z.name}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', color: dark ? 'rgba(255,255,255,0.95)' : '#1A1D21' }}>
                <span className="zone-risk-tag">{z.incident_count > 0 ? '⚠ ' + z.incident_count : ''}</span>
                <span className="zone-metric">{z.risk_score}</span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="heat-legend">
        <span className="lbl">Lower risk</span>
        <span className="scale" />
        <span className="lbl">Higher risk</span>
      </div>
    </Card>
  );
}
window.SafetyTriangle = SafetyTriangle;
window.ZoneHeatmap = ZoneHeatmap;
