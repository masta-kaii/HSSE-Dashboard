/* AUTO-GENERATED BUNDLE — edit hsse/*.jsx then regenerate */

/* ===== lib.jsx ===== */
/* ============================================================
   HSSE — shared helpers, primitives, chart hook, tooltip
   Exports to window for cross-file use.
   ============================================================ */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

const COLORS = {
  safe: '#16A34A', caution: '#F59E0B', danger: '#DC2626', info: '#2563EB',
  amber: '#FFB400', text: '#1A1D21', text2: '#6B7280', text3: '#9AA1AC',
  border: '#E2E5EA', surface: '#FFFFFF'
};
const STATUS = {
  safe: { color: COLORS.safe, bg: '#E7F6ED', ico: '✓', label: 'On track' },
  caution: { color: COLORS.caution, bg: '#FEF3E2', ico: '!', label: 'Caution' },
  danger: { color: COLORS.danger, bg: '#FCEAEA', ico: '×', label: 'Critical' },
  info: { color: COLORS.info, bg: '#E8F0FE', ico: 'i', label: 'Info' },
  neutral: { color: COLORS.text2, bg: '#EEF0F3', ico: '–', label: '' }
};
const cx = (...a) => a.filter(Boolean).join(' ');
const nf = (n, d = 0) => Number(n).toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });

/* shift derived deterministically from a record id (A/B/C) */
function shiftOf(id) {
  let h = 0;for (let i = 0; i < id.length; i++) h = h * 31 + id.charCodeAt(i) >>> 0;
  return ['A', 'B', 'C'][h % 3];
}

/* ---------- tooltip singleton ---------- */
function ensureTip() {
  let el = document.getElementById('__gtip');
  if (!el) {el = document.createElement('div');el.id = '__gtip';el.className = 'gtip';el.style.display = 'none';document.body.appendChild(el);}
  return el;
}
function showTip(e, title, sub) {
  const el = ensureTip();
  el.innerHTML = `<div class="gtip-t">${title}</div>` + (sub ? `<div class="gtip-s">${sub}</div>` : '');
  el.style.display = 'block';
  const x = (e.clientX || 0) + 14,y = (e.clientY || 0) + 14;
  const w = el.offsetWidth,h = el.offsetHeight;
  el.style.left = Math.min(x, window.innerWidth - w - 8) + 'px';
  el.style.top = Math.min(y, window.innerHeight - h - 8) + 'px';
}
function hideTip() {const el = document.getElementById('__gtip');if (el) el.style.display = 'none';}

/* ---------- primitives ---------- */
function Chip({ status = 'neutral', children, icon }) {
  const s = STATUS[status] || STATUS.neutral;
  return (
    <span className={'chip chip-' + status}>
      <span className="ico">{icon || s.ico}</span>{children}
    </span>);

}
function StatusDot({ status }) {return <span className={'statusdot dot-' + status} />;}

function CardTag({ kind }) {
  const map = { lead: ['tag-lead', 'LEADING'], lag: ['tag-lag', 'LAGGING'], mix: ['tag-mix', 'LEAD + LAG'] };
  const [cls, label] = map[kind] || map.mix;
  return <span className={'card-tag ' + cls}>{label}</span>;
}

function SectionLabel({ children }) {
  return <div className="section-label full"><span className="bar" /><h2>{children}</h2></div>;
}

function Card({ id, title, desc, tag, action, children, className, style }) {
  return (
    <section id={id} className={cx('card', className)} style={style} data-screen-label={title}>
      {(title || action) &&
      <div className="card-head">
          <div className="titles">
            <h3 className="card-title">{title}</h3>
            {desc && <p className="card-desc">{desc}</p>}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
            {tag && <CardTag kind={tag} />}
            {action}
          </div>
        </div>
      }
      <div className="card-body">{children}</div>
    </section>);

}

/* radial gauge */
function Gauge({ value, max = 100, color = COLORS.info, label, sub, size = 130 }) {
  const r = size / 2 - 11,c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <div className="gauge" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EEF0F3" strokeWidth="11" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="11"
        strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
        style={{ transition: 'stroke-dashoffset .7s cubic-bezier(.4,0,.2,1)' }} />
      </svg>
      <div className="gauge-val">
        <div className="gauge-num" style={{ color }}>{label}</div>
        {sub && <div className="gauge-cap">{sub}</div>}
      </div>
    </div>);

}

/* ---------- Chart.js hook ---------- */
if (window.Chart) {
  Chart.defaults.font.family = "'IBM Plex Sans', sans-serif";
  Chart.defaults.font.size = 11.5;
  Chart.defaults.color = '#6B7280';
  Chart.defaults.plugins.legend.labels.boxWidth = 10;
  Chart.defaults.plugins.legend.labels.boxHeight = 10;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.padding = 14;
  Chart.defaults.plugins.tooltip.backgroundColor = '#1A1D21';
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 5;
  Chart.defaults.plugins.tooltip.titleFont = { family: "'Saira', sans-serif", weight: '600', size: 13 };
  Chart.defaults.plugins.tooltip.bodyFont = { family: "'IBM Plex Mono', monospace", size: 11.5 };
  Chart.defaults.maintainAspectRatio = false;
}
function useChart(makeConfig, deps) {
  const ref = useRef(null);
  const chartRef = useRef(null);
  useEffect(() => {
    if (!ref.current || !window.Chart) return;
    const cfg = makeConfig();
    chartRef.current = new Chart(ref.current.getContext('2d'), cfg);
    return () => {if (chartRef.current) chartRef.current.destroy();};
  }, deps);
  return ref;
}

Object.assign(window, {
  useState, useEffect, useRef, useMemo, useCallback,
  COLORS, STATUS, cx, nf, shiftOf,
  showTip, hideTip,
  Chip, StatusDot, CardTag, SectionLabel, Card, Gauge, useChart
});


/* ===== kpi.jsx ===== */
/* ============================================================
   Module A — KPI Vital-Signs Strip
   ============================================================ */
function KpiCard({ kpi, onClick }) {
  const s = STATUS[kpi.status] || STATUS.info;
  // a trend is "good" if its direction matches the kpi's preferred direction
  const isGood = kpi.dir === kpi.good;
  const trendCls = kpi.id === 'nearmiss' ? 'trend-neutral' : isGood ? 'trend-good' : 'trend-bad';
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
        {kpi.target ?
        <span className="kpi-target">{kpi.target}</span> :
        <StatusDot status={kpi.status} />}
      </div>
    </div>);

}

function KpiStrip({ onJump }) {
  return (
    <div className="kpi-strip full">
      {HSSE.KPIS.map((k) => <KpiCard key={k.id} kpi={k} onClick={onJump} />)}
    </div>);

}
window.KpiStrip = KpiStrip;


/* ===== uauc.jsx ===== */
/* ============================================================
   Module B — UAUC Tracking & Trend  (HERO)
   ============================================================ */
const CAT_COLOR = COLORS.info,ACT_COLOR = '#2563EB',COND_COLOR = '#0E7490';

function UaucTrend({ monthly }) {
  const ref = useChart(() => ({
    type: 'line',
    data: {
      labels: monthly.map((m) => m.label),
      datasets: [
      { label: 'Unsafe Acts', data: monthly.map((m) => m.acts), borderColor: ACT_COLOR,
        backgroundColor: 'rgba(37,99,235,0.10)', fill: true, tension: 0.35, borderWidth: 2,
        pointRadius: 2.5, pointBackgroundColor: ACT_COLOR },
      { label: 'Unsafe Conditions', data: monthly.map((m) => m.conditions), borderColor: COND_COLOR,
        backgroundColor: 'rgba(14,116,144,0.08)', fill: true, tension: 0.35, borderWidth: 2,
        pointRadius: 2.5, pointBackgroundColor: COND_COLOR }]

    },
    options: {
      plugins: { legend: { position: 'top', align: 'end' } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, grid: { color: '#EFF1F4' }, ticks: { precision: 0 } }
      },
      interaction: { mode: 'index', intersect: false }
    }
  }), [monthly]);
  return <div style={{ height: 230 }}><canvas ref={ref} /></div>;
}

function UaucStacked({ monthly }) {
  const ref = useChart(() => ({
    type: 'bar',
    data: {
      labels: monthly.map((m) => m.label),
      datasets: [
      { label: 'Closed', data: monthly.map((m) => m.closed), backgroundColor: COLORS.safe, stack: 's', borderRadius: 2, barPercentage: 0.7 },
      { label: 'Still open', data: monthly.map((m) => Math.max(0, m.reported - m.closed)), backgroundColor: COLORS.caution, stack: 's', borderRadius: 2, barPercentage: 0.7 }]

    },
    options: {
      plugins: { legend: { position: 'top', align: 'end' } },
      scales: {
        x: { grid: { display: false }, stacked: true },
        y: { beginAtZero: true, stacked: true, grid: { color: '#EFF1F4' }, ticks: { precision: 0 } }
      }
    }
  }), [monthly]);
  return <div style={{ height: 230 }}><canvas ref={ref} /></div>;
}

function CategoryBars({ data, onDrill, maxTotal }) {
  return (
    <div>
      {data.map((c) => {
        const w = maxTotal ? c.total / maxTotal * 100 : 0;
        const actW = c.total ? c.acts / c.total * 100 : 0;
        return (
          <div className="hbar-row" key={c.category} onClick={() => onDrill(c.category)}
          onMouseMove={(e) => showTip(e, c.category, `${c.acts} acts · ${c.conditions} conditions · ${c.open} open`)} onMouseLeave={hideTip}>
            <div className="hbar-label">{c.category}</div>
            <div className="hbar-track" style={{ width: w + '%', minWidth: c.total ? 8 : 0 }}>
              <div className="hbar-fill" style={{ width: actW + '%', background: ACT_COLOR }} />
              <div className="hbar-fill" style={{ width: 100 - actW + '%', background: COND_COLOR }} />
            </div>
            <div className="hbar-num">{c.total}</div>
          </div>);

      })}
      <div className="legend-flat-row">
        <span className="lf"><span className="legend-swatch" style={{ background: ACT_COLOR, borderRadius: 2 }} />Unsafe Acts</span>
        <span className="lf"><span className="legend-swatch" style={{ background: COND_COLOR, borderRadius: 2 }} />Unsafe Conditions</span>
        <span className="lf" style={{ marginLeft: 'auto', color: COLORS.text3 }}>click a bar to drill in →</span>
      </div>
    </div>);

}

function UaucModule({ records, monthly, onDrillCategory, onDrillZone }) {
  const [type, setType] = useState('All');
  const [sev, setSev] = useState('All');

  const filtered = useMemo(() => records.filter((r) =>
  (type === 'All' || r.type === type) && (sev === 'All' || r.severity === sev)
  ), [records, type, sev]);

  const catData = useMemo(() => {
    return HSSE.CATEGORIES.map((cat) => {
      const rs = filtered.filter((r) => r.category === cat);
      return { category: cat, acts: rs.filter((r) => r.type === 'Act').length,
        conditions: rs.filter((r) => r.type === 'Condition').length,
        total: rs.length, open: rs.filter((r) => r.status === 'Open').length };
    }).filter((c) => c.total > 0).sort((a, b) => b.total - a.total);
  }, [filtered]);
  const maxTotal = Math.max(1, ...catData.map((c) => c.total));

  const areaData = useMemo(() => {
    return HSSE.ZONES.map((z) => {
      const rs = filtered.filter((r) => r.zone_id === z.id);
      return { zone_id: z.id, zone: z.name, observations: rs.length,
        open: rs.filter((r) => r.status === 'Open').length, high: rs.filter((r) => r.severity === 'High').length };
    }).filter((z) => z.observations > 0).sort((a, b) => b.observations - a.observations).slice(0, 6);
  }, [filtered]);

  const TypePill = ({ v }) =>
  <button className={cx('seg-btn')} onClick={() => setType(v)}
  style={pillStyle(type === v)}>{v}</button>;

  const SevPill = ({ v }) =>
  <button onClick={() => setSev(v)} style={pillStyle(sev === v)}>{v}</button>;


  return (
    <Card id="mod-uauc" className="full" title="UAUC Tracking & Trend" tag="lead"
    desc="Unsafe Acts vs Unsafe Conditions — the strongest leading signal. Catch the drift before it becomes an incident."
    action={
    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 4 }}><span className="filt-cap">Type</span>{['All', 'Act', 'Condition'].map((v) => <TypePill key={v} v={v} />)}</div>
          <div style={{ display: 'flex', gap: 4 }}><span className="filt-cap">Severity</span>{['All', 'Low', 'Medium', 'High'].map((v) => <SevPill key={v} v={v} />)}</div>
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
          {catData.length ? <CategoryBars data={catData} maxTotal={maxTotal} onDrill={onDrillCategory} /> :
          <div className="empty-hint">No findings match the current filters.</div>}
        </div>
        <div>
          <div className="h-eyebrow" style={{ marginBottom: 10 }}>Top contributing areas</div>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Zone</th><th style={{ textAlign: 'right' }}>Obs.</th><th style={{ textAlign: 'right' }}>Open</th><th style={{ textAlign: 'right' }}>High sev.</th><th></th></tr></thead>
              <tbody>
                {areaData.map((z) =>
                <tr key={z.zone_id} onClick={() => onDrillZone(z.zone_id)} style={{ cursor: 'pointer' }}>
                    <td style={{ fontWeight: 600 }}>{z.zone}</td>
                    <td className="td-num">{z.observations}</td>
                    <td className="td-num">{z.open}</td>
                    <td className="td-num">{z.high > 0 ? <span style={{ color: COLORS.danger, fontWeight: 600 }}>{z.high}</span> : '0'}</td>
                    <td style={{ textAlign: 'right', color: COLORS.text3 }}>→</td>
                  </tr>
                )}
                {!areaData.length && <tr><td colSpan={5}><div className="empty-hint">No data.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Card>);

}

function pillStyle(active) {
  return {
    border: '1px solid ' + (active ? '#1A1D21' : 'var(--border)'),
    background: active ? '#1A1D21' : 'var(--surface)',
    color: active ? '#fff' : 'var(--text-2)',
    borderRadius: 4, padding: '4px 9px', fontSize: 11.5, fontWeight: 600, fontFamily: 'var(--font-body)'
  };
}
window.UaucModule = UaucModule;


/* ===== triangle_heatmap.jsx ===== */
/* ============================================================
   Module C — Safety Triangle  &  Module E — Zone Heatmap
   ============================================================ */

function SafetyTriangle() {
  const tiers = HSSE.triangle;
  const minW = 30,maxW = 100;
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
            `${delta === 0 ? 'No change' : delta > 0 ? '▲ +' + delta : '▼ ' + delta} vs last period` + (
            ratio ? ` · 1 ${t.tier} per ${ratio} below` : ''))}
            onMouseLeave={hideTip}>
              <div className="tier-inner">
                <span className="tier-name">{t.tier}</span>
                <span className="tier-count">{nf(t.count)}</span>
                {delta !== 0 &&
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, opacity: 0.85 }}>
                    {delta > 0 ? '▲' : '▼'}{Math.abs(delta)}
                  </span>
                }
              </div>
            </div>);

        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: 11, color: COLORS.text2 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><StatusDot status="danger" /> Lagging — already happened</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><StatusDot status="safe" /> Leading — prevention signals</span>
      </div>
    </Card>);

}

/* green -> amber -> red by normalized risk */
function heatColor(t) {
  // t in 0..1
  const stops = [
  [0.0, [22, 163, 74]], // green
  [0.5, [245, 158, 11]], // amber
  [1.0, [220, 38, 38]] // red
  ];
  let a = stops[0],b = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i][0] && t <= stops[i + 1][0]) {a = stops[i];b = stops[i + 1];break;}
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
        {HSSE.ZONES.map((z) => {
          const t = z.risk_score / max;
          const col = heatColor(t);
          const dark = t > 0.45;
          return (
            <div key={z.id} className={cx('zone', selectedZone === z.id && 'selected')}
            style={{ left: z.x + '%', top: z.y / 60 * 100 + '%', width: z.w + '%', height: z.h / 60 * 100 + '%', background: col }}
            onClick={() => onSelectZone(z.id)}
            onMouseMove={(e) => showTip(e, z.name, `Risk ${z.risk_score}/100 · ${z.observation_count} obs · ${z.incident_count} incidents · ${z.open_actions} open actions`)}
            onMouseLeave={hideTip}>
              <div className="zone-name" style={{ color: dark ? '#fff' : '#1A1D21' }}>{z.name}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', color: dark ? 'rgba(255,255,255,0.95)' : '#1A1D21' }}>
                <span className="zone-risk-tag">{z.incident_count > 0 ? '⚠ ' + z.incident_count : ''}</span>
                <span className="zone-metric">{z.risk_score}</span>
              </div>
            </div>);

        })}
      </div>
      <div className="heat-legend">
        <span className="lbl">Lower risk</span>
        <span className="scale" />
        <span className="lbl">Higher risk</span>
      </div>
    </Card>);

}
window.SafetyTriangle = SafetyTriangle;
window.ZoneHeatmap = ZoneHeatmap;


/* ===== capa.jsx ===== */
/* ============================================================
   Module D — Corrective Action Tracking (CAPA)
   ============================================================ */
const CAPA_STATUS = {
  'Open': { color: COLORS.info, chip: 'info' },
  'In-progress': { color: COLORS.caution, chip: 'caution' },
  'Closed': { color: COLORS.safe, chip: 'safe' },
  'Overdue': { color: COLORS.danger, chip: 'danger' }
};

function CapaDonut({ counts, total }) {
  const order = ['Open', 'In-progress', 'Closed', 'Overdue'];
  const ref = useChart(() => ({
    type: 'doughnut',
    data: {
      labels: order,
      datasets: [{
        data: order.map((s) => counts[s] || 0),
        backgroundColor: order.map((s) => CAPA_STATUS[s].color),
        borderColor: '#fff', borderWidth: 2, hoverOffset: 6
      }]
    },
    options: { cutout: '66%', plugins: { legend: { display: false } } }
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
    </div>);

}

function CapaModule({ onDrillZone }) {
  const { dataVersion } = window.useHSSEData();
  const [status, setStatus] = useState('All');
  const [priority, setPriority] = useState('All');
  const [owner, setOwner] = useState('All');

  const owners = useMemo(() => ['All', ...Array.from(new Set(HSSE.CAPA.map((c) => c.owner))).sort()], [dataVersion]);
  const counts = useMemo(() => {
    const c = {};HSSE.CAPA.forEach((a) => {c[a.status] = (c[a.status] || 0) + 1;});return c;
  }, [dataVersion]);

  const rows = useMemo(() => {
    return HSSE.CAPA.
    filter((c) => (status === 'All' || c.status === status) && (
    priority === 'All' || c.priority === priority) && (
    owner === 'All' || c.owner === owner))    // overdue pinned on top, then by days overdue / age desc
    .sort((a, b) => {
      const ao = a.status === 'Overdue' ? 1 : 0,bo = b.status === 'Overdue' ? 1 : 0;
      if (ao !== bo) return bo - ao;
      if (ao) return b.days_overdue - a.days_overdue;
      return b.age_days - a.age_days;
    });
  }, [status, priority, owner, dataVersion]);

  const sel = (val, set, opts) =>
  <select value={val} onChange={(e) => set(e.target.value)}
  style={{ border: '1px solid var(--border)', borderRadius: 4, padding: '5px 8px', fontSize: 12, fontFamily: 'var(--font-body)', fontWeight: 600, color: 'var(--text)', background: 'var(--surface)' }}>
      {opts.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>;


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
            {['Overdue', 'Open', 'In-progress', 'Closed'].map((s) =>
            <div key={s} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
            onClick={() => setStatus(status === s ? 'All' : s)}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: status === s ? 700 : 500 }}>
                  <span className="legend-swatch" style={{ background: CAPA_STATUS[s].color }} />{s}
                </span>
                <span className="mono" style={{ fontWeight: 600 }}>{counts[s] || 0}</span>
              </div>
            )}
          </div>
          <div style={{ marginTop: 14, padding: '10px 12px', background: 'var(--danger-bg)', borderRadius: 5, fontSize: 11.5, color: '#991B1B' }}>
            <strong className="mono">{counts['Overdue'] || 0}</strong> actions overdue — earliest is{' '}
            <strong>{Math.max(0, ...HSSE.CAPA.filter((c) => c.status === 'Overdue').map((c) => c.days_overdue))}</strong> days past due.
          </div>
        </div>
        <div className="tbl-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
          <table className="tbl">
            <thead><tr>
              <th>Action</th><th>Source</th><th>Owner</th><th>Due</th><th>Priority</th><th>Status</th><th style={{ textAlign: 'right' }}>Age / Overdue</th>
            </tr></thead>
            <tbody>
              {rows.map((c) =>
              <tr key={c.action_id} className={c.status === 'Overdue' ? 'flagged' : ''}
              onClick={() => onDrillZone(c.zone_id)} style={{ cursor: 'pointer' }}>
                  <td><span className="td-mono" style={{ color: COLORS.text3 }}>{c.action_id}</span><div style={{ fontSize: 12 }}>{c.description}</div></td>
                  <td><span className="chip chip-neutral">{c.source}</span></td>
                  <td>{c.owner}</td>
                  <td className="td-mono">{c.due_date}</td>
                  <td><PriBadge p={c.priority} /></td>
                  <td><Chip status={CAPA_STATUS[c.status].chip} icon={c.status === 'Overdue' ? '×' : c.status === 'Closed' ? '✓' : c.status === 'In-progress' ? '▸' : '○'}>{c.status}</Chip></td>
                  <td className="td-num">{c.status === 'Overdue' ?
                  <span style={{ color: COLORS.danger, fontWeight: 700 }}>+{c.days_overdue}d</span> :
                  <span style={{ color: COLORS.text2 }}>{c.age_days}d</span>}</td>
                </tr>
              )}
              {!rows.length && <tr><td colSpan={7}><div className="empty-hint">No actions match these filters.</div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </Card>);

}
window.CapaModule = CapaModule;


/* ===== graph.jsx ===== */
/* ============================================================
   Module J — Risk Relationship Graph (3D + 2D, Causation/Bowtie)
   Uses window.ForceGraph3D (three.js) and window.ForceGraph (2D canvas).
   ============================================================ */
const NODE_COLORS = {
  observation: '#2563EB', nearmiss: '#0E7490', incident: '#DC2626',
  root_cause: '#FFB400', zone: '#64748B', action: '#16A34A',
  hazard: '#FFB400', threat: '#DC2626', consequence: '#EA580C', barrier: '#2563EB'
};
const NODE_LABELS = {
  observation: 'Observation (act)', nearmiss: 'Near-miss / condition', incident: 'Incident (high sev.)',
  root_cause: 'Root cause', zone: 'Zone / area', action: 'Corrective action',
  hazard: 'Hazard (top event)', threat: 'Threat', consequence: 'Consequence', barrier: 'Barrier / control'
};
const CAUSATION_TYPES = ['observation', 'nearmiss', 'incident', 'root_cause', 'zone', 'action'];
const BOWTIE_TYPES = ['threat', 'barrier', 'hazard', 'consequence'];

function clone(data) {
  return { nodes: data.nodes.map((n) => ({ ...n })), links: data.links.map((l) => ({ ...l })) };
}

/* lazy-load the heavy graph libraries off the critical path */
const LIB_URLS = {
  '2d': 'https://unpkg.com/force-graph@1.43.5/dist/force-graph.min.js',
  '3d': 'https://unpkg.com/3d-force-graph@1.73.4/dist/3d-force-graph.min.js'
};
const _libPromises = {};
function ensureGraphLib(view) {
  const key = view === '3d' ? 'ForceGraph3D' : 'ForceGraph';
  if (window[key]) return Promise.resolve(true);
  if (_libPromises[view]) return _libPromises[view];
  _libPromises[view] = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = LIB_URLS[view];s.async = true;
    s.onload = () => resolve(!!window[key]);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
  return _libPromises[view];
}

function RiskGraph({ onNodeClick, isMobile }) {
  const [dataMode, setDataMode] = useState('causation'); // causation | bowtie
  const [view, setView] = useState(isMobile ? '2d' : '3d'); // 3d | 2d
  const [hidden, setHidden] = useState(new Set());
  const hostRef = useRef(null);
  const graphRef = useRef(null);
  const highlightRef = useRef(new Set());
  const selectedIdRef = useRef(null);

  // auto-switch to 2D on mobile
  useEffect(() => {if (isMobile && view === '3d') setView('2d');}, [isMobile]);

  const baseData = dataMode === 'causation' ? HSSE.graph : HSSE.bowtie;
  const types = dataMode === 'causation' ? CAUSATION_TYPES : BOWTIE_TYPES;

  const data = useMemo(() => {
    const d = clone(baseData);
    const keep = new Set(d.nodes.filter((n) => !hidden.has(n.node_type)).map((n) => n.id));
    return {
      nodes: d.nodes.filter((n) => keep.has(n.id)),
      links: d.links.filter((l) => keep.has(typeof l.source === 'object' ? l.source.id : l.source) &&
      keep.has(typeof l.target === 'object' ? l.target.id : l.target))
    };
  }, [baseData, hidden]);

  const [loading, setLoading] = useState(true);

  // (re)build graph instance when view/data changes
  useEffect(() => {
    if (!hostRef.current) return;
    let cancelled = false;
    const host = hostRef.current;
    host.innerHTML = '';
    highlightRef.current = new Set();
    selectedIdRef.current = null;
    setLoading(true);
    const nodeColor = (n) => NODE_COLORS[n.node_type] || '#888';
    const nodeLabel = (n) => `<div style="font-family:Saira;font-weight:600;font-size:13px">${n.label}</div>` +
    `<div style="font-family:'IBM Plex Mono';font-size:11px;color:#cfd4db">${NODE_LABELS[n.node_type] || n.node_type}</div>`;

    let G, onResize;
    const idOf = (x) => (x && typeof x === 'object') ? x.id : x;
    let _clickT = 0, _clickId = null;
    function refreshLinks() {
      if (!G) return;
      G.linkColor(G.linkColor()).linkWidth(G.linkWidth())
        .linkDirectionalParticles(G.linkDirectionalParticles())
        .linkDirectionalParticleWidth(G.linkDirectionalParticleWidth())
        .linkDirectionalParticleColor(G.linkDirectionalParticleColor());
    }
    function selectNode(n) {
      if (!G) return;
      const links = G.graphData().links;
      if (!n) { highlightRef.current = new Set(); selectedIdRef.current = null; }
      else {
        selectedIdRef.current = n.id;
        highlightRef.current = new Set(links.filter((l) => idOf(l.source) === n.id || idOf(l.target) === n.id));
      }
      refreshLinks();
    }
    function nodeClicked(n) {
      const now = Date.now();
      const dbl = (_clickId === n.id && now - _clickT < 330);
      _clickT = now; _clickId = n.id;
      selectNode(n);                       // 1st click: glow connected links
      if (dbl) {                           // 2nd click: open detail panel
        if (view === '3d') focusNode3D(G, n);
        onNodeClick(buildNeighbors(baseData, n));
      }
    }
    ensureGraphLib(view).then((ok) => {
      if (cancelled || !hostRef.current) return;
      const w = host.clientWidth,h = host.clientHeight;
      build(w, h);
      setLoading(false);
    });

    function build(w, h) {
      try {
        if (view === '3d' && window.ForceGraph3D) {
          G = ForceGraph3D()(host).
          width(w).height(h).
          backgroundColor('#0E1116').
          graphData(data).
          nodeId('id').nodeVal('size').
          nodeColor(nodeColor).
          nodeOpacity(0.95).
          nodeResolution(12).
          nodeLabel(nodeLabel).
          linkColor((l) => highlightRef.current.has(l) ? '#FF00FF' : 'rgba(180,190,205,0.22)').
          linkWidth((l) => highlightRef.current.has(l) ? 2.4 : (l.relationship_type === 'concentrates-in' ? 1.2 : 0.5)).
          linkDirectionalParticles((l) => highlightRef.current.has(l) ? 4 : (dataMode === 'bowtie' ? 2 : 1)).
          linkDirectionalParticleWidth((l) => highlightRef.current.has(l) ? 2.6 : 1.5).
          linkDirectionalParticleColor((l) => highlightRef.current.has(l) ? '#FF00FF' : 'rgba(160,170,185,0.6)').
          onNodeClick(nodeClicked).
          onBackgroundClick(() => selectNode(null));
          G.d3Force('charge').strength(-90);
        } else if (window.ForceGraph) {
          G = ForceGraph()(host).
          width(w).height(h).
          backgroundColor('#FAFBFC').
          graphData(data).
          nodeId('id').nodeVal('size').
          nodeColor(nodeColor).
          nodeRelSize(4).
          linkColor((l) => highlightRef.current.has(l) ? '#FF00FF' : '#CBD2DC').
          linkWidth((l) => highlightRef.current.has(l) ? 2.6 : (l.relationship_type === 'concentrates-in' ? 1.6 : 0.8)).
          linkDirectionalParticles((l) => highlightRef.current.has(l) ? 4 : (dataMode === 'bowtie' ? 2 : 1)).
          linkDirectionalParticleWidth((l) => highlightRef.current.has(l) ? 2.6 : 1.6).
          linkDirectionalParticleColor((l) => highlightRef.current.has(l) ? '#FF00FF' : 'rgba(120,130,145,0.55)').
          nodeCanvasObject((node, ctx, scale) => {
            const r = Math.sqrt(node.size || 4) * 1.7;
            ctx.beginPath();ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
            ctx.fillStyle = nodeColor(node);ctx.fill();
            ctx.lineWidth = 1.2 / scale;ctx.strokeStyle = '#fff';ctx.stroke();
            if (scale > 1.15) {
              const lbl = (node.label || '').split(' · ').pop().slice(0, 22);
              ctx.font = `${11 / scale}px 'IBM Plex Sans'`;
              ctx.fillStyle = '#1A1D21';ctx.textAlign = 'center';ctx.textBaseline = 'top';
              ctx.fillText(lbl, node.x, node.y + r + 1.5 / scale);
            }
          }).
          nodePointerAreaPaint((node, color, ctx) => {
            const r = Math.sqrt(node.size || 4) * 1.7 + 2;
            ctx.beginPath();ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);ctx.fillStyle = color;ctx.fill();
          }).
          onNodeClick(nodeClicked).
          onBackgroundClick(() => selectNode(null)).
          onNodeHover((n) => {host.style.cursor = n ? 'pointer' : 'grab';});
          if (dataMode === 'bowtie') G.dagMode('lr').dagLevelDistance(70);
        }
      } catch (err) {
        console.warn('graph init failed, falling back', err);
        if (view === '3d') {setView('2d');return;}
      }
      graphRef.current = G;
      onResize = () => {if (G) {G.width(host.clientWidth).height(host.clientHeight);}};
      window.addEventListener('resize', onResize);
    } // end build()

    return () => {
      cancelled = true;
      if (onResize) window.removeEventListener('resize', onResize);
      if (G && G._destructor) G._destructor();
      if (host) host.innerHTML = '';
    };
  }, [view, dataMode, data]);

  function focusNode3D(G, node) {
    if (!G || !node || node.x == null) return;
    const dist = 90;
    const ratio = 1 + dist / Math.hypot(node.x, node.y, node.z || 1);
    G.cameraPosition({ x: node.x * ratio, y: node.y * ratio, z: (node.z || 1) * ratio }, node, 900);
  }

  const resetView = () => {
    const G = graphRef.current;if (!G) return;
    if (view === '3d' && G.zoomToFit) G.zoomToFit(700, 40);else
    if (G.zoomToFit) G.zoomToFit(500, 30);
  };

  const toggleType = (t) => setHidden((prev) => {const n = new Set(prev);n.has(t) ? n.delete(t) : n.add(t);return n;});

  return (
    <Card id="mod-graph" className="full" title="Risk Relationship Graph" tag="mix"
    desc="What is connected to what — the question charts can't answer. Surface the root cause driving the most events, the zone that keeps recurring, and the single action that closes multiple problems."
    action={
    <div className="graph-toolbar">
          <div className="seg" role="tablist" aria-label="Analysis mode">
            <button className={dataMode === 'causation' ? 'active' : ''} onClick={() => setDataMode('causation')}>Causation</button>
            <button className={dataMode === 'bowtie' ? 'active' : ''} onClick={() => setDataMode('bowtie')}>Bowtie</button>
          </div>
          <div className="seg" role="tablist" aria-label="View">
            <button className={view === '3d' ? 'active' : ''} onClick={() => setView('3d')} disabled={isMobile}>3D</button>
            <button className={view === '2d' ? 'active' : ''} onClick={() => setView('2d')}>2D</button>
          </div>
          <button className="btn" onClick={resetView}>Reset view</button>
        </div>
    }>
      <div className={cx('graph-stage', view === '2d' && 'flat')}>
        <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />
        {loading &&
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', zIndex: 6,
          color: view === '2d' ? '#6B7280' : 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
            initialising {view.toUpperCase()} graph engine…
          </div>
        }
        <div className="graph-hint">
          {dataMode === 'causation' ? 'Events → root causes → zones → actions' : 'Threats → barriers → hazard → barriers → consequences'}<br />
          {view === '3d' ? 'drag to rotate · scroll to zoom · ' : 'drag to pan · scroll to zoom · '}<b style={{ color: '#C026D3' }}>click</b> a node to trace its links · <b>double-click</b> for details
        </div>
        <div className={cx('graph-legend', view === '2d' && 'flat')}>
          {types.map((t) =>
          <div key={t} className="legend-item" style={{ cursor: 'pointer', opacity: hidden.has(t) ? 0.4 : 1 }}
          onClick={() => toggleType(t)} title="Click to toggle">
              <span className="legend-swatch" style={{ background: NODE_COLORS[t] }} />{NODE_LABELS[t]}
              {hidden.has(t) && <span style={{ fontSize: 9, marginLeft: 2 }}>(hidden)</span>}
            </div>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 11.5, color: COLORS.text2, flexWrap: 'wrap', gap: 8 }}>
        <span>Node size = frequency / severity · edges = a real, tagged relationship between records.</span>
        <span style={{ color: COLORS.text3 }}>Exports & mobile use the 2D layout. Edges come from <code className="mono">root_cause_id</code>, <code className="mono">zone_id</code> & <code className="mono">corrective_action_id</code> tags.</span>
      </div>
    </Card>);

}

/* given a clicked node, gather its directly connected records for the side panel */
function buildNeighbors(data, node) {
  const links = data.links;
  const neigh = [];
  links.forEach((l) => {
    const s = typeof l.source === 'object' ? l.source.id : l.source;
    const t = typeof l.target === 'object' ? l.target.id : l.target;
    if (s === node.id) neigh.push({ id: t, rel: l.relationship_type, dir: '→' });else
    if (t === node.id) neigh.push({ id: s, rel: l.relationship_type, dir: '←' });
  });
  const byId = {};data.nodes.forEach((n) => {byId[n.id] = n;});
  return {
    kind: 'node',
    node,
    neighbors: neigh.map((x) => ({ ...x, node: byId[x.id] })).filter((x) => x.node)
  };
}
window.RiskGraph = RiskGraph;


/* ===== ops.jsx ===== */
/* ============================================================
   Module F — Inspections   G — PTW   H — Training
   ============================================================ */

function InspectionsModule() {
  const { dataVersion } = window.useHSSEData();
  const s = HSSE.inspStats;
  const pctComplete = Math.round(s.completed / s.scheduled * 100);
  const pctOnTime = s.onTimeBase ? Math.round(s.onTime / s.onTimeBase * 100) : 0;
  const list = useMemo(() => HSSE.INSPECTIONS.
  filter((i) => i.status !== 'Completed').
  sort((a, b) => (a.status === 'Overdue' ? -1 : 1) - (b.status === 'Overdue' ? -1 : 1) || a.scheduled_date.localeCompare(b.scheduled_date)).
  slice(0, 6), [dataVersion]);

  const Bar = ({ label, val, base, color, pct }) =>
  <div style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
        <span style={{ color: COLORS.text2 }}>{label}</span>
        <span className="mono" style={{ fontWeight: 600 }}>{val}{base ? <span style={{ color: COLORS.text3 }}>/{base}</span> : ''} · {pct}%</span>
      </div>
      <div className="progress-track"><div className="progress-fill" style={{ width: pct + '%', background: color }} /></div>
    </div>;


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
            {list.map((i) =>
            <tr key={i.inspection_id} className={i.status === 'Overdue' ? 'flagged' : ''}>
                <td style={{ fontWeight: 600 }}>{i.type}</td>
                <td style={{ color: COLORS.text2 }}>{i.area}</td>
                <td className="td-mono" style={{ color: COLORS.text2 }}>{i.scheduled_date}</td>
                <td style={{ textAlign: 'right' }}>
                  {i.status === 'Overdue' ?
                <Chip status="danger" icon="×">Overdue</Chip> :
                <Chip status="info" icon="○">Scheduled</Chip>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>);

}

function PtwModule() {
  const active = HSSE.PERMITS.filter((p) => p.status === 'Active');
  const expiringSoon = HSSE.PERMITS.filter((p) => p.expiring_soon).length;
  return (
    <Card id="mod-ptw" title="Permit to Work" tag="lead"
    desc="High-risk work live on the floor right now."
    action={expiringSoon > 0 ? <span className="chip chip-caution"><span className="ico">!</span>{expiringSoon} expiring</span> : null}>
      <div className="ptw-grid">
        {HSSE.ptwByType.map((p) =>
        <div className="ptw-card" key={p.type}>
            <div className="n" style={{ color: p.active > 0 ? COLORS.text : COLORS.text3 }}>{p.active}</div>
            <div className="t">{p.type}</div>
          </div>
        )}
      </div>
      <div className="h-eyebrow" style={{ marginBottom: 8 }}>Active & recent permits</div>
      <div className="tbl-wrap" style={{ maxHeight: 210, overflowY: 'auto' }}>
        <table className="tbl">
          <thead><tr><th>Permit</th><th>Type</th><th>Area</th><th>Valid to</th><th style={{ textAlign: 'right' }}>Status</th></tr></thead>
          <tbody>
            {HSSE.PERMITS.map((p) =>
            <tr key={p.permit_id} className={p.status === 'Expired' ? 'flagged' : ''}>
                <td className="td-mono">{p.permit_id}</td>
                <td style={{ fontWeight: 600 }}>{p.type}{p.risk_level === 'Critical' && <span style={{ color: COLORS.danger, marginLeft: 4 }}>●</span>}</td>
                <td style={{ color: COLORS.text2 }}>{p.area}</td>
                <td className="td-mono" style={{ color: COLORS.text2 }}>{p.valid_to.slice(5)}</td>
                <td style={{ textAlign: 'right' }}>
                  {p.status === 'Expired' ? <Chip status="danger" icon="×">Expired</Chip> :
                p.expiring_soon ? <Chip status="caution" icon="!">Expiring</Chip> :
                p.status === 'Closed' ? <Chip status="neutral" icon="✓">Closed</Chip> :
                <Chip status="safe" icon="●">Active</Chip>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>);

}

function TrainingModule() {
  const { dataVersion } = window.useHSSEData();
  const s = HSSE.trainStats;
  const expiring = useMemo(() => HSSE.TRAINING.
  filter((t) => t.status !== 'Valid').
  sort((a, b) => a.days_to_expiry - b.days_to_expiry).
  slice(0, 7), [dataVersion]);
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
            {expiring.map((t) =>
            <tr key={t.employee_id} className={t.status === 'Expired' ? 'flagged' : ''}>
                <td style={{ fontWeight: 600 }}>{t.name}<div style={{ fontSize: 11, color: COLORS.text3, fontWeight: 400 }}>{t.role}</div></td>
                <td style={{ color: COLORS.text2 }}>{t.training_type}</td>
                <td className="td-mono" style={{ color: COLORS.text2 }}>{t.expiry_date}</td>
                <td style={{ textAlign: 'right' }}>
                  {t.status === 'Expired' ? <Chip status="danger" icon="×">Expired</Chip> :
                t.status === 'Expiring-30' ? <Chip status="danger" icon="!">{t.days_to_expiry}d</Chip> :
                <Chip status="caution" icon="!">{t.days_to_expiry}d</Chip>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>);

}
window.InspectionsModule = InspectionsModule;
window.PtwModule = PtwModule;
window.TrainingModule = TrainingModule;

/* ============================================================
   Module — Safety Induction & PTW Training (people tracking)
   Induction validity = 6 months. Tracks employees + contractors.
   ============================================================ */
function InductionModule() {
  const { dataVersion } = window.useHSSEData();
  const s = HSSE.inductionStats || { total: 0, valid: 0, expiring: 0, expired: 0, employees: 0, contractors: 0, compliantPct: 0, ptwTrained: 0, ptwValid: 0, ptwExpired: 0 };
  const attention = useMemo(() => (HSSE.INDUCTION || [])
    .filter((r) => r.induction_status !== 'Valid' || r.ptw_status === 'Expired')
    .sort((a, b) => (a.induction_days ?? 999) - (b.induction_days ?? 999))
    .slice(0, 8), [dataVersion]);
  const color = s.compliantPct >= 90 ? COLORS.safe : s.compliantPct >= 75 ? COLORS.caution : COLORS.danger;
  const indChip = (r) => r.induction_status === 'Expired'
    ? <Chip status="danger" icon="×">Expired</Chip>
    : r.induction_status === 'Expiring'
      ? <Chip status="caution" icon="!">{r.induction_days}d left</Chip>
      : <Chip status="safe" icon="✓">Valid</Chip>;
  return (
    <Card id="mod-induction" className="full" title="Safety Induction & PTW Training" tag="lead"
      desc="Site-entry induction (valid 6 months) and permit-to-work training for every employee &amp; contractor.">
      <div className="grid" style={{ gridTemplateColumns: '260px 1fr', gap: 22, alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 14 }}>
            <Gauge value={s.compliantPct} color={color} label={s.compliantPct + '%'} sub="inducted" size={118} />
            <div style={{ display: 'grid', gap: 9, flex: 1 }}>
              <div className="mini-stat"><span className="v">{s.valid}</span><span className="k">induction valid</span></div>
              <div className="mini-stat"><span className="v" style={{ color: COLORS.caution }}>{s.expiring}</span><span className="k">expiring ≤ 30 days</span></div>
              <div className="mini-stat"><span className="v" style={{ color: COLORS.danger }}>{s.expired}</span><span className="k">expired — deny entry</span></div>
            </div>
          </div>
          <div className="ptw-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="ptw-card"><div className="n">{s.employees}</div><div className="t">Employees</div></div>
            <div className="ptw-card"><div className="n">{s.contractors}</div><div className="t">Contractors</div></div>
            <div className="ptw-card"><div className="n" style={{ color: COLORS.safe }}>{s.ptwValid}</div><div className="t">PTW trained</div></div>
            <div className="ptw-card"><div className="n" style={{ color: s.ptwExpired ? COLORS.danger : COLORS.text3 }}>{s.ptwExpired}</div><div className="t">PTW lapsed</div></div>
          </div>
        </div>
        <div>
          <div className="h-eyebrow" style={{ marginBottom: 8 }}>Needs attention — induction expiring/expired or PTW lapsed</div>
          <div className="tbl-wrap" style={{ maxHeight: 250, overflowY: 'auto' }}>
            <table className="tbl">
              <thead><tr><th>Person</th><th>Company</th><th>Induction expiry</th><th>Induction</th><th style={{ textAlign: 'right' }}>PTW</th></tr></thead>
              <tbody>
                {attention.map((r) =>
                <tr key={r.record_id} className={r.induction_status === 'Expired' ? 'flagged' : ''}>
                    <td style={{ fontWeight: 600 }}>{r.person}<div style={{ fontSize: 11, color: COLORS.text3, fontWeight: 400 }}>{r.person_type} · {r.area}</div></td>
                    <td style={{ color: COLORS.text2 }}>{r.company}</td>
                    <td className="td-mono" style={{ color: COLORS.text2 }}>{r.induction_expiry}</td>
                    <td>{indChip(r)}</td>
                    <td style={{ textAlign: 'right' }}>
                      {!r.ptw_trained ? <span style={{ color: COLORS.text3, fontSize: 11.5 }}>—</span>
                        : r.ptw_status === 'Expired' ? <Chip status="danger" icon="×">Lapsed</Chip>
                        : r.ptw_status === 'Expiring' ? <Chip status="caution" icon="!">{r.ptw_days}d</Chip>
                        : <Chip status="safe" icon="✓">{r.ptw_training_type}</Chip>}
                    </td>
                  </tr>
                )}
                {attention.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: COLORS.text3, padding: 22 }}>Everyone’s induction is current — nice.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Card>);
}
window.InductionModule = InductionModule;


/* ===== environmental.jsx ===== */
/* ============================================================
   Module I — Environmental Metrics (the "E" in HSSE)
   ============================================================ */
function Spark({ series, target, color, better }) {
  const w = 200,h = 40,pad = 3;
  const max = Math.max(target, ...series),min = Math.min(0, ...series);
  const xs = (i) => pad + i / (series.length - 1) * (w - 2 * pad);
  const ys = (v) => h - pad - (v - min) / (max - min || 1) * (h - 2 * pad);
  const pts = series.map((v, i) => `${xs(i)},${ys(v)}`).join(' ');
  const area = `${xs(0)},${h - pad} ` + pts + ` ${xs(series.length - 1)},${h - pad}`;
  const ty = ys(target);
  return (
    <svg className="env-spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <polygon points={area} fill={color} opacity="0.10" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <line x1={pad} y1={ty} x2={w - pad} y2={ty} stroke={COLORS.text3} strokeWidth="1" strokeDasharray="3 3" />
      <circle cx={xs(series.length - 1)} cy={ys(series[series.length - 1])} r="2.6" fill={color} />
    </svg>);

}

function EnvironmentalModule() {
  return (
    <Card id="mod-env" className="full" title="Environmental Metrics" tag="lag"
    desc="The “E” in HSSE — spills, hazardous waste, emissions and water against target. Dashed line = target.">
      <div className="env-grid">
        {HSSE.ENVIRONMENTAL.map((m) => {
          const color = m.breach ? COLORS.danger : COLORS.safe;
          const delta = m.series[m.series.length - 1] - m.series[m.series.length - 2];
          return (
            <div className="env-card" key={m.metric}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: 12, color: COLORS.text2, minHeight: 30, lineHeight: 1.2 }}>{m.metric}</div>
                  <div className="env-val">{nf(m.value, m.unit === 'count' ? 0 : 1)}<span style={{ fontSize: 12, color: COLORS.text3, marginLeft: 3 }}>{m.unit !== 'count' ? m.unit : ''}</span></div>
                </div>
                {m.breach ?
                <Chip status="danger" icon="▲">over</Chip> :
                <Chip status="safe" icon="✓">on target</Chip>}
              </div>
              <Spark series={m.series} target={m.target} color={color} better={m.better} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: COLORS.text3, marginTop: 4 }} className="mono">
                <span>target {nf(m.target, m.unit === 'count' ? 0 : 0)}{m.unit !== 'count' ? ' ' + m.unit : ''}</span>
                <span style={{ color: delta <= 0 === (m.better === 'lower') ? COLORS.safe : COLORS.danger }}>
                  {delta > 0 ? '▲' : delta < 0 ? '▼' : '–'} {nf(Math.abs(delta), 1)} MoM
                </span>
              </div>
            </div>);

        })}
      </div>
    </Card>);

}
window.EnvironmentalModule = EnvironmentalModule;


/* ===== app.jsx ===== */
/* ============================================================
   App shell — top bar, global filters, layout, drill-down panel
   ============================================================ */
const RANGES = { 3: 'Last 3 months', 6: 'Last 6 months', 12: 'Last 12 months' };

function withinRange(dateStr, months) {
  const d = new Date(dateStr);
  const cut = new Date(HSSE.TODAY);cut.setMonth(cut.getMonth() - months);
  return d >= cut;
}

function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - 78;
  window.scrollTo({ top, behavior: 'smooth' });
  el.style.transition = 'box-shadow .3s';
  el.style.boxShadow = '0 0 0 3px var(--amber-soft), 0 0 0 4px var(--amber)';
  setTimeout(() => {el.style.boxShadow = '';}, 1400);
}

/* ---------------- Side panel renderers ---------------- */
function ZonePanel({ zoneId }) {
  const z = HSSE.ZONES.find((x) => x.id === zoneId);
  const { removeObservation, isAdmin } = window.useHSSEData();
  const recs = HSSE.UAUC.filter((r) => r.zone_id === zoneId);
  const actions = HSSE.CAPA.filter((c) => c.zone_id === zoneId && c.status !== 'Closed');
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
      {actions.length ? actions.map((a) =>
      <div key={a.action_id} style={{ padding: '8px 0', borderBottom: '1px solid #EFF1F4', fontSize: 12.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontWeight: 600 }}>{a.description}</span>
            {a.status === 'Overdue' ? <Chip status="danger" icon="×">+{a.days_overdue}d</Chip> : <Chip status="caution" icon="▸">{a.status}</Chip>}
          </div>
          <span className="mono" style={{ color: COLORS.text3, fontSize: 11 }}>{a.action_id} · {a.owner} · due {a.due_date}</span>
        </div>
      ) : <div className="empty-hint">No open actions.</div>}
      <div className="h-eyebrow" style={{ margin: '16px 0 8px' }}>Recent observations ({recs.length})</div>
      {recs.slice(0, 10).map((r) =>
      <div key={r.id} className="rec-row" style={{ padding: '7px 0', borderBottom: '1px solid #EFF1F4', fontSize: 12.5 }}>
          <span style={{ flex: 1 }}><span className="mono" style={{ color: COLORS.text3 }}>{r.id}</span> · {r.category} <span style={{ color: COLORS.text3 }}>({r.type})</span></span>
          <Chip status={r.severity === 'High' ? 'danger' : r.severity === 'Medium' ? 'caution' : 'neutral'}>{r.severity}</Chip>
          {isAdmin && <button className="rec-del" title="Delete observation" onClick={() => {if (window.confirm('Delete ' + r.id + '? This cannot be undone.')) removeObservation(r._docId || r.id);}}>🗑</button>}
        </div>
      )}
    </div>);

}

function CategoryPanel({ category, records }) {
  const recs = records.filter((r) => r.category === category);
  const open = recs.filter((r) => r.status === 'Open');
  const { removeObservation, isAdmin } = window.useHSSEData();
  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
        <div className="mini-stat"><span className="v">{recs.length}</span><span className="k">findings</span></div>
        <div className="mini-stat"><span className="v" style={{ color: COLORS.caution }}>{open.length}</span><span className="k">still open</span></div>
        <div className="mini-stat"><span className="v" style={{ color: COLORS.danger }}>{recs.filter((r) => r.severity === 'High').length}</span><span className="k">high severity</span></div>
      </div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>ID</th><th>Type</th><th>Zone</th><th>Severity</th><th>Status</th>{isAdmin && <th></th>}</tr></thead>
          <tbody>
            {recs.slice(0, 24).map((r) =>
            <tr key={r.id}>
                <td className="td-mono" style={{ color: COLORS.text3 }}>{r.id}</td>
                <td>{r.type}</td>
                <td>{HSSE.ZONES.find((z) => z.id === r.zone_id)?.name || r.zone_id}</td>
                <td><Chip status={r.severity === 'High' ? 'danger' : r.severity === 'Medium' ? 'caution' : 'neutral'}>{r.severity}</Chip></td>
                <td><Chip status={r.status === 'Open' ? 'caution' : 'safe'} icon={r.status === 'Open' ? '○' : '✓'}>{r.status}</Chip></td>
                {isAdmin && <td style={{ textAlign: 'right' }}><button className="rec-del" title="Delete observation" onClick={() => {if (window.confirm('Delete ' + r.id + '? This cannot be undone.')) removeObservation(r._docId || r.id);}}>🗑</button></td>}
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>);

}

function NodePanel({ data }) {
  const { node, neighbors } = data;
  const groups = {};
  neighbors.forEach((n) => {(groups[n.node.node_type] = groups[n.node.node_type] || []).push(n);});
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <span className="legend-swatch" style={{ background: NODE_COLORS[node.node_type], width: 14, height: 14 }} />
        <span className="h-eyebrow" style={{ margin: 0 }}>{NODE_LABELS[node.node_type]}</span>
      </div>
      <div style={{ fontSize: 12, color: COLORS.text2, marginBottom: 16 }}>
        {neighbors.length} connected {neighbors.length === 1 ? 'record' : 'records'}. These edges come straight from the data tags — follow them to the root cause or the action that resolves it.
      </div>
      {Object.entries(groups).map(([type, items]) =>
      <div key={type} style={{ marginBottom: 14 }}>
          <div className="h-eyebrow" style={{ marginBottom: 6 }}>{NODE_LABELS[type]} · {items.length}</div>
          {items.map((it, i) =>
        <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid #EFF1F4', fontSize: 12.5, display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="legend-swatch" style={{ background: NODE_COLORS[type] }} />
              <span style={{ flex: 1 }}>{it.node.label}</span>
              <span className="mono" style={{ color: COLORS.text3, fontSize: 10.5 }}>{it.rel}</span>
            </div>
        )}
        </div>
      )}
    </div>);

}

function SidePanel({ panel, records, onClose }) {
  const titles = { zone: 'Zone detail', category: 'Category drill-down', node: 'Connected records' };
  const subtitle = panel ?
  panel.type === 'zone' ? HSSE.ZONES.find((z) => z.id === panel.zoneId)?.name :
  panel.type === 'category' ? panel.category :
  panel.data.node.label :
  '';
  return (
    <React.Fragment>
      <div className={cx('panel-scrim', panel && 'open')} onClick={onClose} />
      <aside className={cx('side-panel', panel && 'open')} aria-hidden={!panel}>
        {panel &&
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
        }
      </aside>
    </React.Fragment>);

}

/* ---------------- Top bar ---------------- */
function FilterControls({ dateRange, setDateRange, shift, setShift, zone, setZone }) {
  return (
    <React.Fragment>
      <div className={cx('filter', dateRange !== 12 && 'active')}>
        <label>Period</label>
        <select value={String(dateRange)} onChange={(e) => setDateRange(+e.target.value)}>
          {Object.entries(RANGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className={cx('filter', shift !== 'All' && 'active')}>
        <label>Shift</label>
        <select value={shift} onChange={(e) => setShift(e.target.value)}>
          {['All', 'A', 'B', 'C'].map((s) => <option key={s} value={s}>{s === 'All' ? 'All shifts' : 'Shift ' + s}</option>)}
        </select>
      </div>
      <div className={cx('filter', zone !== 'all' && 'active')}>
        <label>Area</label>
        <select value={zone} onChange={(e) => setZone(e.target.value)}>
          <option value="all">All zones</option>
          {HSSE.ZONES.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </div>
    </React.Fragment>);

}

function App() {
  const [dateRange, setDateRange] = useState(12);
  const [shift, setShift] = useState('All');
  const [zone, setZone] = useState('all');
  const [panel, setPanel] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 980);
  const platform = window.useHSSEData();
  const allRecords = platform.records;
  const PlatformBar = window.PlatformBar;

  useEffect(() => {
    const b = document.getElementById('boot');if (b) b.remove();
  }, []);
  useEffect(() => {
    const onR = () => setIsMobile(window.innerWidth <= 980);
    window.addEventListener('resize', onR);return () => window.removeEventListener('resize', onR);
  }, []);
  useEffect(() => {
    const onKey = (e) => {if (e.key === 'Escape') {setPanel(null);setDrawer(false);}};
    window.addEventListener('keydown', onKey);return () => window.removeEventListener('keydown', onKey);
  }, []);

  const filteredRecords = useMemo(() => allRecords.filter((r) =>
  (zone === 'all' || r.zone_id === zone) && (
  shift === 'All' || shiftOf(r.id) === shift) &&
  withinRange(r.date, dateRange)
  ), [allRecords, zone, shift, dateRange]);

  const monthly = useMemo(() => {
    const recent = HSSE.MONTHS.slice(-dateRange);
    const live = platform.source !== 'demo';
    if (!live && zone === 'all' && shift === 'All') return HSSE.uaucMonthly.slice(-dateRange);
    const base = zone === 'all' && shift === 'All' ? allRecords : filteredRecords;
    return recent.map((mo) => {
      const recs = base.filter((r) => r.monthKey === mo.key);
      const acts = recs.filter((r) => r.type === 'Act').length;
      return { ...mo, acts, conditions: recs.length - acts, reported: recs.length, closed: recs.filter((r) => r.status === 'Closed').length };
    });
  }, [filteredRecords, allRecords, dateRange, zone, shift, platform.source]);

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
            {filtersActive && <button className="btn" onClick={() => {setDateRange(12);setShift('All');setZone('all');}}>Clear</button>}
          </div>
          <div className="last-updated" title="Data freshness">
            <span className="live-dot" style={{ background: platform.syncStatus === 'error' ? 'var(--danger)' : platform.syncStatus === 'loading' ? 'var(--caution)' : 'var(--safe)' }} /> {platform.lastUpdated}
          </div>
          <PlatformBar />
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

        <SectionLabel>People — induction &amp; permit-to-work training</SectionLabel>
        <InductionModule />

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
        <button className="btn" onClick={() => {setDateRange(12);setShift('All');setZone('all');}}>Clear all</button>
      </div>
    </React.Fragment>);

}

window.App = App;
if (!window.__HSSE_DEFER_MOUNT) {
  ReactDOM.createRoot(document.getElementById('root')).render(<App />);
} else if (window.mountHSSEApp) {
  // platform.jsx already loaded (scripts can run out of order) — mount now
  window.mountHSSEApp();
}