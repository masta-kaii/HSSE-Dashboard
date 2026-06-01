/* ============================================================
   Module J — Risk Relationship Graph (3D + 2D, Causation/Bowtie)
   Uses window.ForceGraph3D (three.js) and window.ForceGraph (2D canvas).
   ============================================================ */
const NODE_COLORS = {
  observation: '#2563EB', nearmiss: '#0E7490', incident: '#DC2626',
  root_cause: '#FFB400', zone: '#64748B', action: '#16A34A',
  hazard: '#FFB400', threat: '#DC2626', consequence: '#EA580C', barrier: '#2563EB',
};
const NODE_LABELS = {
  observation: 'Observation (act)', nearmiss: 'Near-miss / condition', incident: 'Incident (high sev.)',
  root_cause: 'Root cause', zone: 'Zone / area', action: 'Corrective action',
  hazard: 'Hazard (top event)', threat: 'Threat', consequence: 'Consequence', barrier: 'Barrier / control',
};
const CAUSATION_TYPES = ['observation', 'nearmiss', 'incident', 'root_cause', 'zone', 'action'];
const BOWTIE_TYPES = ['threat', 'barrier', 'hazard', 'consequence'];

function clone(data) {
  return { nodes: data.nodes.map(n => ({ ...n })), links: data.links.map(l => ({ ...l })) };
}

/* lazy-load the heavy graph libraries off the critical path */
const LIB_URLS = {
  '2d': 'https://unpkg.com/force-graph@1.43.5/dist/force-graph.min.js',
  '3d': 'https://unpkg.com/3d-force-graph@1.73.4/dist/3d-force-graph.min.js',
};
const _libPromises = {};
function ensureGraphLib(view) {
  const key = view === '3d' ? 'ForceGraph3D' : 'ForceGraph';
  if (window[key]) return Promise.resolve(true);
  if (_libPromises[view]) return _libPromises[view];
  _libPromises[view] = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = LIB_URLS[view]; s.async = true;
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

  // auto-switch to 2D on mobile
  useEffect(() => { if (isMobile && view === '3d') setView('2d'); }, [isMobile]);

  const baseData = dataMode === 'causation' ? HSSE.graph : HSSE.bowtie;
  const types = dataMode === 'causation' ? CAUSATION_TYPES : BOWTIE_TYPES;

  const data = useMemo(() => {
    const d = clone(baseData);
    const keep = new Set(d.nodes.filter(n => !hidden.has(n.node_type)).map(n => n.id));
    return {
      nodes: d.nodes.filter(n => keep.has(n.id)),
      links: d.links.filter(l => keep.has(typeof l.source === 'object' ? l.source.id : l.source) &&
                                  keep.has(typeof l.target === 'object' ? l.target.id : l.target)),
    };
  }, [baseData, hidden]);

  const [loading, setLoading] = useState(true);

  // (re)build graph instance when view/data changes
  useEffect(() => {
    if (!hostRef.current) return;
    let cancelled = false;
    const host = hostRef.current;
    host.innerHTML = '';
    setLoading(true);
    const nodeColor = n => NODE_COLORS[n.node_type] || '#888';
    const nodeLabel = n => `<div style="font-family:Saira;font-weight:600;font-size:13px">${n.label}</div>` +
      `<div style="font-family:'IBM Plex Mono';font-size:11px;color:#cfd4db">${NODE_LABELS[n.node_type] || n.node_type}</div>`;

    let G, onResize;
    ensureGraphLib(view).then((ok) => {
      if (cancelled || !hostRef.current) return;
      const w = host.clientWidth, h = host.clientHeight;
      build(w, h);
      setLoading(false);
    });

    function build(w, h) {
    try {
      if (view === '3d' && window.ForceGraph3D) {
        G = ForceGraph3D()(host)
          .width(w).height(h)
          .backgroundColor('#0E1116')
          .graphData(data)
          .nodeId('id').nodeVal('size')
          .nodeColor(nodeColor)
          .nodeOpacity(0.95)
          .nodeResolution(12)
          .nodeLabel(nodeLabel)
          .linkColor(() => 'rgba(180,190,205,0.22)')
          .linkWidth(l => (l.relationship_type === 'concentrates-in' ? 1.2 : 0.5))
          .linkDirectionalParticles(dataMode === 'bowtie' ? 2 : 0)
          .linkDirectionalParticleWidth(1.6)
          .onNodeClick(n => { focusNode3D(G, n); onNodeClick(buildNeighbors(baseData, n)); });
        G.d3Force('charge').strength(-90);
      } else if (window.ForceGraph) {
        G = ForceGraph()(host)
          .width(w).height(h)
          .backgroundColor('#FAFBFC')
          .graphData(data)
          .nodeId('id').nodeVal('size')
          .nodeColor(nodeColor)
          .nodeRelSize(4)
          .linkColor(() => '#CBD2DC')
          .linkWidth(l => (l.relationship_type === 'concentrates-in' ? 1.6 : 0.8))
          .nodeCanvasObject((node, ctx, scale) => {
            const r = Math.sqrt(node.size || 4) * 1.7;
            ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, 2 * Math.PI);
            ctx.fillStyle = nodeColor(node); ctx.fill();
            ctx.lineWidth = 1.2 / scale; ctx.strokeStyle = '#fff'; ctx.stroke();
            if (scale > 1.15) {
              const lbl = (node.label || '').split(' · ').pop().slice(0, 22);
              ctx.font = `${11 / scale}px 'IBM Plex Sans'`;
              ctx.fillStyle = '#1A1D21'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
              ctx.fillText(lbl, node.x, node.y + r + 1.5 / scale);
            }
          })
          .nodePointerAreaPaint((node, color, ctx) => {
            const r = Math.sqrt(node.size || 4) * 1.7 + 2;
            ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
          })
          .onNodeClick(n => onNodeClick(buildNeighbors(baseData, n)))
          .onNodeHover(n => { host.style.cursor = n ? 'pointer' : 'grab'; });
        if (dataMode === 'bowtie') G.dagMode('lr').dagLevelDistance(70);
      }
    } catch (err) {
      console.warn('graph init failed, falling back', err);
      if (view === '3d') { setView('2d'); return; }
    }
    graphRef.current = G;
    onResize = () => { if (G) { G.width(host.clientWidth).height(host.clientHeight); } };
    window.addEventListener('resize', onResize);
    }  // end build()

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
    const G = graphRef.current; if (!G) return;
    if (view === '3d' && G.zoomToFit) G.zoomToFit(700, 40);
    else if (G.zoomToFit) G.zoomToFit(500, 30);
  };

  const toggleType = (t) => setHidden(prev => { const n = new Set(prev); n.has(t) ? n.delete(t) : n.add(t); return n; });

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
        {loading && (
          <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', zIndex: 6,
            color: view === '2d' ? '#6B7280' : 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
            initialising {view.toUpperCase()} graph engine…
          </div>
        )}
        <div className="graph-hint">
          {dataMode === 'causation' ? 'Events → root causes → zones → actions' : 'Threats → barriers → hazard → barriers → consequences'}<br />
          {view === '3d' ? 'drag to rotate · scroll to zoom · click a node' : 'drag to pan · scroll to zoom · click a node'}
        </div>
        <div className={cx('graph-legend', view === '2d' && 'flat')}>
          {types.map(t => (
            <div key={t} className="legend-item" style={{ cursor: 'pointer', opacity: hidden.has(t) ? 0.4 : 1 }}
              onClick={() => toggleType(t)} title="Click to toggle">
              <span className="legend-swatch" style={{ background: NODE_COLORS[t] }} />{NODE_LABELS[t]}
              {hidden.has(t) && <span style={{ fontSize: 9, marginLeft: 2 }}>(hidden)</span>}
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, fontSize: 11.5, color: COLORS.text2, flexWrap: 'wrap', gap: 8 }}>
        <span>Node size = frequency / severity · edges = a real, tagged relationship between records.</span>
        <span style={{ color: COLORS.text3 }}>Exports & mobile use the 2D layout. Edges come from <code className="mono">root_cause_id</code>, <code className="mono">zone_id</code> & <code className="mono">corrective_action_id</code> tags.</span>
      </div>
    </Card>
  );
}

/* given a clicked node, gather its directly connected records for the side panel */
function buildNeighbors(data, node) {
  const links = data.links;
  const neigh = [];
  links.forEach(l => {
    const s = typeof l.source === 'object' ? l.source.id : l.source;
    const t = typeof l.target === 'object' ? l.target.id : l.target;
    if (s === node.id) neigh.push({ id: t, rel: l.relationship_type, dir: '→' });
    else if (t === node.id) neigh.push({ id: s, rel: l.relationship_type, dir: '←' });
  });
  const byId = {}; data.nodes.forEach(n => { byId[n.id] = n; });
  return {
    kind: 'node',
    node,
    neighbors: neigh.map(x => ({ ...x, node: byId[x.id] })).filter(x => x.node),
  };
}
window.RiskGraph = RiskGraph;
