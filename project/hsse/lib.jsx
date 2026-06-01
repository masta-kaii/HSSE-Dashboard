/* ============================================================
   HSSE — shared helpers, primitives, chart hook, tooltip
   Exports to window for cross-file use.
   ============================================================ */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

const COLORS = {
  safe: '#16A34A', caution: '#F59E0B', danger: '#DC2626', info: '#2563EB',
  amber: '#FFB400', text: '#1A1D21', text2: '#6B7280', text3: '#9AA1AC',
  border: '#E2E5EA', surface: '#FFFFFF',
};
const STATUS = {
  safe:    { color: COLORS.safe,    bg: '#E7F6ED', ico: '✓', label: 'On track' },
  caution: { color: COLORS.caution, bg: '#FEF3E2', ico: '!', label: 'Caution' },
  danger:  { color: COLORS.danger,  bg: '#FCEAEA', ico: '×', label: 'Critical' },
  info:    { color: COLORS.info,    bg: '#E8F0FE', ico: 'i', label: 'Info' },
  neutral: { color: COLORS.text2,   bg: '#EEF0F3', ico: '–', label: '' },
};
const cx = (...a) => a.filter(Boolean).join(' ');
const nf = (n, d = 0) => Number(n).toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });

/* shift derived deterministically from a record id (A/B/C) */
function shiftOf(id) {
  let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return ['A', 'B', 'C'][h % 3];
}

/* ---------- tooltip singleton ---------- */
function ensureTip() {
  let el = document.getElementById('__gtip');
  if (!el) { el = document.createElement('div'); el.id = '__gtip'; el.className = 'gtip'; el.style.display = 'none'; document.body.appendChild(el); }
  return el;
}
function showTip(e, title, sub) {
  const el = ensureTip();
  el.innerHTML = `<div class="gtip-t">${title}</div>` + (sub ? `<div class="gtip-s">${sub}</div>` : '');
  el.style.display = 'block';
  const x = (e.clientX || 0) + 14, y = (e.clientY || 0) + 14;
  const w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = Math.min(x, window.innerWidth - w - 8) + 'px';
  el.style.top = Math.min(y, window.innerHeight - h - 8) + 'px';
}
function hideTip() { const el = document.getElementById('__gtip'); if (el) el.style.display = 'none'; }

/* ---------- primitives ---------- */
function Chip({ status = 'neutral', children, icon }) {
  const s = STATUS[status] || STATUS.neutral;
  return (
    <span className={'chip chip-' + status}>
      <span className="ico">{icon || s.ico}</span>{children}
    </span>
  );
}
function StatusDot({ status }) { return <span className={'statusdot dot-' + status} />; }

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
      {(title || action) && (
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
      )}
      <div className="card-body">{children}</div>
    </section>
  );
}

/* radial gauge */
function Gauge({ value, max = 100, color = COLORS.info, label, sub, size = 130 }) {
  const r = size / 2 - 11, c = 2 * Math.PI * r;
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
    </div>
  );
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
    return () => { if (chartRef.current) chartRef.current.destroy(); };
  }, deps);
  return ref;
}

Object.assign(window, {
  useState, useEffect, useRef, useMemo, useCallback,
  COLORS, STATUS, cx, nf, shiftOf,
  showTip, hideTip,
  Chip, StatusDot, CardTag, SectionLabel, Card, Gauge, useChart,
});
