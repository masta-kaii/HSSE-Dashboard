/* ============================================================
   HSSE Dashboard — ADMIN DATA CONSOLE
   Admin-only. One validated table editor per dataset. Writes via
   platform.saveDataset(key, rows) → recompute → live charts.
   Loaded AFTER bundle.jsx & platform.jsx (uses React + cx + usePlatform).
   ============================================================ */
(function () {
  const { useState, useMemo, useEffect } = React;
  const H = window.HSSE;
  const uniq = (arr, f) => Array.from(new Set(arr.map(f).filter(Boolean))).sort();
  const cx = window.cx || ((...a) => a.filter(Boolean).join(' '));

  /* option lists derived from current data (stay consistent w/ seed) */
  const ZONE_NAMES = () => H.ZONES.map((z) => z.name);
  const INSP_TYPES = () => uniq(H.INSPECTIONS, (i) => i.type);
  const TRAIN_TYPES = () => uniq(H.TRAINING, (t) => t.training_type);
  const ROLES = () => uniq(H.TRAINING, (t) => t.role);
  const PTW_TYPES = () => H.PTW_TYPES || uniq(H.PERMITS, (p) => p.type);
  const COMPANIES = () => uniq(H.INDUCTION || [], (r) => r.company);

  const addMonths = (str, n) => { const d = new Date(str); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 10); };
  const isDate = (s) => /^\d{4}-\d{2}-\d{2}/.test(s || '') && !isNaN(new Date(s).getTime());
  const todayStr = () => new Date(H.TODAY).toISOString().slice(0, 10);
  function nextId(prefix, rows, field, start) {
    let max = start - 1;
    rows.forEach((r) => { const m = new RegExp(prefix.replace(/[-]/g, '\\-') + '(\\d+)').exec(r[field] || ''); if (m) max = Math.max(max, +m[1]); });
    return prefix + (max + 1);
  }

  /* ============================================================
     SCHEMAS  — field: {key,label,type,options,required,half,help,auto,readonly}
     types: text textarea number date datetime select boolean series
     ============================================================ */
  function schemas() {
    return {
      UAUC: {
        label: 'UAUC Observations', icon: '⬡', idField: 'id',
        desc: 'Unsafe acts & conditions. Feeds the trend, breakdowns, heatmap and risk graph.',
        columns: ['id', 'date', 'type', 'category', 'zone_id', 'severity', 'status'],
        fields: [
          { key: 'type', label: 'Type', type: 'select', options: ['Act', 'Condition'], required: true, half: true },
          { key: 'date', label: 'Date observed', type: 'date', required: true, half: true },
          { key: 'category', label: 'Category', type: 'select', options: () => H.CATEGORIES, required: true, half: true },
          { key: 'zone_id', label: 'Zone', type: 'select', options: () => H.ZONES.map((z) => ({ value: z.id, label: z.name })), required: true, half: true },
          { key: 'severity', label: 'Severity', type: 'select', options: ['Low', 'Medium', 'High'], required: true, half: true },
          { key: 'status', label: 'Status', type: 'select', options: ['Open', 'Closed'], required: true, half: true },
          { key: 'root_cause_id', label: 'Root cause', type: 'select', options: () => [{ value: '', label: '— none —' }, ...H.ROOT_CAUSES.map((r) => ({ value: r.id, label: r.label }))], half: true },
          { key: 'reported_by', label: 'Reported by', type: 'text', half: true },
          { key: 'note', label: 'Description', type: 'textarea' },
        ],
        newRow: () => ({ type: 'Act', date: todayStr(), category: H.CATEGORIES[0], zone_id: H.ZONES[0].id, severity: 'Medium', status: 'Open', root_cause_id: '', reported_by: '', note: '' }),
        normalize: (r, rows) => ({ ...r, id: r.id || nextId('OBS-', rows, 'id', 5001), monthKey: r.date.slice(0, 7), root_cause_id: r.root_cause_id || null, closed_date: r.status === 'Closed' ? (r.closed_date || r.date) : null, corrective_action_id: r.corrective_action_id || null }),
        display: (r) => ({ ...r, zone_id: (H.ZONES.find((z) => z.id === r.zone_id) || {}).name || r.zone_id }),
      },

      CAPA: {
        label: 'Corrective Actions (CAPA)', icon: '✔', idField: 'action_id',
        desc: 'Corrective & preventive actions. Drives closure-rate KPI and zone risk.',
        columns: ['action_id', 'description', 'owner', 'due_date', 'priority', 'status'],
        fields: [
          { key: 'description', label: 'Action description', type: 'text', required: true },
          { key: 'owner', label: 'Owner', type: 'text', required: true, half: true },
          { key: 'source', label: 'Source', type: 'select', options: ['UAUC', 'Incident', 'Audit'], required: true, half: true },
          { key: 'due_date', label: 'Due date', type: 'date', required: true, half: true },
          { key: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'], required: true, half: true },
          { key: 'status', label: 'Status', type: 'select', options: ['Open', 'In-progress', 'Overdue', 'Closed'], required: true, half: true },
          { key: 'zone_id', label: 'Zone', type: 'select', options: () => H.ZONES.map((z) => ({ value: z.id, label: z.name })), required: true, half: true },
          { key: 'root_cause_id', label: 'Root cause', type: 'select', options: () => H.ROOT_CAUSES.map((r) => ({ value: r.id, label: r.label })), required: true },
        ],
        newRow: () => ({ description: '', owner: '', source: 'UAUC', due_date: todayStr(), priority: 'Medium', status: 'Open', zone_id: H.ZONES[0].id, root_cause_id: H.ROOT_CAUSES[0].id }),
        normalize: (r, rows) => {
          const due = new Date(r.due_date), now = new Date(H.TODAY);
          const overdue = r.status === 'Overdue' ? Math.max(0, Math.round((now - due) / 86400000)) : 0;
          return { ...r, action_id: r.action_id || nextId('CA-', rows, 'action_id', 1001), days_overdue: overdue, age_days: r.age_days || Math.max(0, Math.round((now - due) / 86400000)) };
        },
      },

      INSPECTIONS: {
        label: 'Inspections & Audits', icon: '◳', idField: 'inspection_id',
        desc: 'Scheduled / completed inspections. Drives completion & on-time stats.',
        columns: ['inspection_id', 'type', 'area', 'scheduled_date', 'status', 'inspector'],
        fields: [
          { key: 'type', label: 'Inspection type', type: 'select', options: INSP_TYPES, required: true, half: true },
          { key: 'area', label: 'Area', type: 'select', options: ZONE_NAMES, required: true, half: true },
          { key: 'scheduled_date', label: 'Scheduled date', type: 'date', required: true, half: true },
          { key: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Completed', 'Overdue'], required: true, half: true },
          { key: 'completed_date', label: 'Completed date', type: 'date', help: 'Required when status = Completed', half: true },
          { key: 'inspector', label: 'Inspector', type: 'text', required: true, half: true },
          { key: 'findings_count', label: 'Findings', type: 'number', min: 0, half: true },
          { key: 'on_time', label: 'Completed on time', type: 'boolean', half: true },
        ],
        newRow: () => ({ type: INSP_TYPES()[0], area: ZONE_NAMES()[0], scheduled_date: todayStr(), status: 'Scheduled', completed_date: '', inspector: '', findings_count: 0, on_time: false }),
        normalize: (r, rows) => ({ ...r, inspection_id: r.inspection_id || nextId('INS-', rows, 'inspection_id', 301), findings_count: +r.findings_count || 0, completed_date: r.status === 'Completed' ? (r.completed_date || null) : null, on_time: r.status === 'Completed' ? !!r.on_time : null }),
        warn: (r) => r.status === 'Completed' && !r.completed_date ? 'Marked Completed but no completion date set.' : null,
      },

      PERMITS: {
        label: 'Permits to Work', icon: '▤', idField: 'permit_id',
        desc: 'Active work permits. Status & “expiring soon” are derived from validity window.',
        columns: ['permit_id', 'type', 'area', 'issued_to', 'valid_to', 'status'],
        fields: [
          { key: 'type', label: 'Permit type', type: 'select', options: PTW_TYPES, required: true, half: true },
          { key: 'area', label: 'Area', type: 'select', options: ZONE_NAMES, required: true, half: true },
          { key: 'issued_to', label: 'Issued to', type: 'text', required: true, half: true },
          { key: 'risk_level', label: 'Risk level', type: 'select', options: ['Medium', 'High', 'Critical'], required: true, half: true },
          { key: 'valid_from', label: 'Valid from', type: 'datetime', required: true, half: true },
          { key: 'valid_to', label: 'Valid to', type: 'datetime', required: true, half: true },
          { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Closed', 'Expired'], required: true, help: 'Active/Expired auto-update from validity; choose Closed to retire early.', half: true },
        ],
        newRow: () => { const f = todayStr() + ' 08:00'; const t = todayStr() + ' 18:00'; return ({ type: PTW_TYPES()[0], area: ZONE_NAMES()[0], issued_to: '', risk_level: 'High', valid_from: f, valid_to: t, status: 'Active' }); },
        normalize: (r, rows) => ({ ...r, permit_id: r.permit_id || nextId('PTW-', rows, 'permit_id', 70) }),
        warn: (r) => isDate(r.valid_to.slice(0, 10)) && isDate(r.valid_from.slice(0, 10)) && new Date(r.valid_to.replace(' ', 'T')) <= new Date(r.valid_from.replace(' ', 'T')) ? '“Valid to” is not after “valid from”.' : null,
      },

      TRAINING: {
        label: 'Training & Competency', icon: '◎', idField: 'employee_id',
        desc: 'Worker competency certificates. Expiry status & certified-% derive from dates.',
        columns: ['employee_id', 'name', 'role', 'training_type', 'expiry_date', 'status'],
        fields: [
          { key: 'name', label: 'Name', type: 'text', required: true, half: true },
          { key: 'role', label: 'Role', type: 'select', options: ROLES, required: true, half: true },
          { key: 'training_type', label: 'Training type', type: 'select', options: TRAIN_TYPES, required: true, half: true },
          { key: 'cert_date', label: 'Certified date', type: 'date', required: true, half: true },
          { key: 'expiry_date', label: 'Expiry date', type: 'date', required: true, half: true },
        ],
        newRow: () => ({ name: '', role: ROLES()[0], training_type: TRAIN_TYPES()[0], cert_date: todayStr(), expiry_date: addMonths(todayStr(), 24) }),
        normalize: (r, rows) => ({ ...r, employee_id: r.employee_id || nextId('EMP-', rows, 'employee_id', 2200) }),
        warn: (r) => isDate(r.expiry_date) && isDate(r.cert_date) && new Date(r.expiry_date) <= new Date(r.cert_date) ? 'Expiry is on/before the certified date.' : null,
      },

      INDUCTION: {
        label: 'Induction & PTW Training', icon: '☑', idField: 'record_id',
        desc: 'People records for site safety induction (6-month validity) & PTW training.',
        columns: ['record_id', 'person', 'person_type', 'company', 'induction_expiry', 'induction_status'],
        fields: [
          { key: 'person', label: 'Person name', type: 'text', required: true, half: true },
          { key: 'person_type', label: 'Type', type: 'select', options: ['Employee', 'Contractor'], required: true, half: true },
          { key: 'company', label: 'Company', type: 'text', required: true, half: true, help: 'e.g. Kai Asset Forge, or contractor firm' },
          { key: 'area', label: 'Assigned area', type: 'select', options: ZONE_NAMES, required: true, half: true },
          { key: 'induction_date', label: 'Induction date', type: 'date', required: true, half: true },
          { key: 'induction_expiry', label: 'Induction expiry', type: 'date', auto: true, help: 'Auto = induction date + 6 months', half: true },
          { key: 'ptw_trained', label: 'PTW trained', type: 'boolean', half: true },
          { key: 'ptw_training_type', label: 'PTW training type', type: 'select', options: () => [{ value: '', label: '— none —' }, ...PTW_TYPES().map((t) => ({ value: t, label: t }))], half: true, showIf: (r) => r.ptw_trained },
          { key: 'ptw_training_date', label: 'PTW training date', type: 'date', half: true, showIf: (r) => r.ptw_trained },
        ],
        newRow: () => ({ person: '', person_type: 'Employee', company: 'Kai Asset Forge', area: ZONE_NAMES()[0], induction_date: todayStr(), induction_expiry: addMonths(todayStr(), 6), ptw_trained: false, ptw_training_type: '', ptw_training_date: '' }),
        normalize: (r, rows) => {
          const induction_expiry = isDate(r.induction_date) ? addMonths(r.induction_date, 6) : r.induction_expiry;
          const trained = !!r.ptw_trained && !!r.ptw_training_type;
          return { ...r, record_id: r.record_id || nextId('IND-', rows, 'record_id', 101), induction_expiry,
            ptw_trained: trained, ptw_training_type: trained ? r.ptw_training_type : null,
            ptw_training_date: trained ? (r.ptw_training_date || null) : null,
            ptw_training_expiry: trained && isDate(r.ptw_training_date) ? addMonths(r.ptw_training_date, 24) : null };
        },
        warn: (r) => r.ptw_trained && (!r.ptw_training_type || !r.ptw_training_date) ? 'PTW trained is on but training type/date is missing.' : null,
      },

      ENVIRONMENTAL: {
        label: 'Environmental Metrics', icon: '❋', idField: 'metric',
        desc: 'The “E” in HSSE. Current value = last month in the series; breach if past target.',
        columns: ['metric', 'unit', 'target', 'value', 'better'],
        fields: [
          { key: 'metric', label: 'Metric name', type: 'text', required: true, half: true },
          { key: 'unit', label: 'Unit', type: 'text', required: true, half: true },
          { key: 'target', label: 'Target', type: 'number', required: true, half: true },
          { key: 'better', label: 'Better when', type: 'select', options: ['lower', 'higher'], required: true, half: true },
          { key: 'series', label: '12-month series', type: 'series', required: true, help: 'Comma-separated, oldest→newest. Last value = current.' },
        ],
        newRow: () => ({ metric: '', unit: '', target: 0, better: 'lower', series: Array(12).fill(0) }),
        normalize: (r) => { const series = Array.isArray(r.series) ? r.series : String(r.series).split(',').map((n) => +n.trim()).filter((n) => !isNaN(n)); const value = series.length ? series[series.length - 1] : 0; return { ...r, target: +r.target, series, value, breach: r.better === 'lower' ? value > +r.target : value < +r.target }; },
      },

      ZONES: {
        label: 'Plant Zones', icon: '▦', idField: 'id', noAdd: true, noDelete: true,
        desc: 'Rename zones and set baseline incident counts. Geometry is fixed to the floor map.',
        columns: ['id', 'name', 'observation_count', 'incident_count', 'risk_score'],
        fields: [
          { key: 'id', label: 'Zone ID', type: 'text', readonly: true, half: true },
          { key: 'name', label: 'Zone name', type: 'text', required: true, half: true },
          { key: 'incident_count', label: 'Recorded incidents', type: 'number', min: 0, half: true, help: 'Baseline incidents feeding the risk score.' },
        ],
        normalize: (r) => ({ ...r, incident_count: +r.incident_count || 0 }),
      },
    };
  }

  /* ============================================================
     Field control
     ============================================================ */
  function resolveOptions(opts) {
    const list = typeof opts === 'function' ? opts() : opts;
    return (list || []).map((o) => typeof o === 'object' ? o : { value: o, label: o });
  }

  function Field({ f, value, onChange, error }) {
    const common = { id: 'fld-' + f.key };
    if (f.type === 'textarea')
      return <textarea {...common} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
    if (f.type === 'boolean')
      return (
        <div className="seg-pills">
          <button type="button" className={value ? 'on' : ''} data-tone="safe" onClick={() => onChange(true)}>Yes</button>
          <button type="button" className={!value ? 'on' : ''} onClick={() => onChange(false)}>No</button>
        </div>);
    if (f.type === 'select')
      return (
        <select {...common} value={value == null ? '' : value} onChange={(e) => onChange(e.target.value)}>
          {resolveOptions(f.options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>);
    if (f.type === 'series') {
      const str = Array.isArray(value) ? value.join(', ') : (value || '');
      return <input {...common} type="text" value={str} onChange={(e) => onChange(e.target.value.split(',').map((n) => n.trim()).filter((x) => x !== '').map(Number))} placeholder="e.g. 14, 12, 13, 11, …" />;
    }
    const type = f.type === 'datetime' ? 'text' : f.type === 'number' ? 'number' : f.type;
    return <input {...common} type={type} value={value == null ? '' : value} readOnly={f.readonly || f.auto}
      min={f.min} placeholder={f.type === 'datetime' ? 'YYYY-MM-DD HH:MM' : ''}
      onChange={(e) => onChange(f.type === 'number' ? e.target.value : e.target.value)} />;
  }

  /* ============================================================
     Record editor modal
     ============================================================ */
  function RecordEditor({ schema, schemaKey, row, rows, onSave, onClose }) {
    const [f, setF] = useState(row);
    const set = (k, v) => setF((s) => ({ ...s, [k]: v }));
    const isNew = !row[schema.idField];

    // keep auto fields live (e.g. induction expiry follows induction date)
    useEffect(() => {
      if (schemaKey === 'INDUCTION' && isDate(f.induction_date)) {
        const exp = addMonths(f.induction_date, 6);
        if (exp !== f.induction_expiry) set('induction_expiry', exp);
      }
    }, [f.induction_date]);

    const errors = useMemo(() => {
      const e = {};
      schema.fields.forEach((fl) => {
        if (fl.showIf && !fl.showIf(f)) return;
        const v = f[fl.key];
        if (fl.required && (v == null || v === '' || (Array.isArray(v) && v.length === 0))) e[fl.key] = 'Required';
        else if (v !== '' && v != null) {
          if (fl.type === 'number' && isNaN(+v)) e[fl.key] = 'Must be a number';
          if (fl.type === 'date' && !isDate(v)) e[fl.key] = 'Use YYYY-MM-DD';
          if (fl.type === 'datetime' && !isDate(String(v).slice(0, 10))) e[fl.key] = 'Use YYYY-MM-DD HH:MM';
        }
      });
      return e;
    }, [f]);
    const hardErrors = Object.keys(errors).length;
    const warning = schema.warn ? schema.warn(f) : null;

    const submit = (ev) => {
      ev.preventDefault();
      if (hardErrors) return;
      const normalized = schema.normalize ? schema.normalize(f, rows.filter((x) => x !== row)) : f;
      onSave(normalized);
    };

    return (
      <div className="ov-scrim open" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <form className="modal" onSubmit={submit} style={{ width: 600 }}>
          <div className="modal-head">
            <div>
              <h3>{isNew ? 'Add' : 'Edit'} · {schema.label}</h3>
              <p>{schema.desc}</p>
            </div>
            <button type="button" className="panel-close" onClick={onClose} aria-label="Close">×</button>
          </div>
          <div className="modal-body">
            {hardErrors > 0 &&
              <div className="adm-banner err"><b>⚠ {hardErrors} field{hardErrors > 1 ? 's' : ''} need attention</b> — complete the highlighted field{hardErrors > 1 ? 's' : ''} before saving.</div>}
            {warning && hardErrors === 0 &&
              <div className="adm-banner warn"><b>⚠ Heads up</b> — {warning} You can still save.</div>}
            <div className="fgrid">
              {schema.fields.map((fl) => {
                if (fl.showIf && !fl.showIf(f)) return null;
                return (
                  <div className={cx('field', !fl.half && 'col-2')} key={fl.key}>
                    <label htmlFor={'fld-' + fl.key}>{fl.label}{fl.required && <span style={{ color: 'var(--danger)' }}> *</span>}{fl.auto && <span style={{ color: 'var(--text-3)', fontWeight: 400 }}> · auto</span>}</label>
                    <Field f={fl} value={f[fl.key]} onChange={(v) => set(fl.key, v)} error={errors[fl.key]} />
                    {errors[fl.key] && <div className="field-err">{errors[fl.key]}</div>}
                    {fl.help && !errors[fl.key] && <div className="hint">{fl.help}</div>}
                  </div>);
              })}
            </div>
          </div>
          <div className="modal-foot">
            <span className="h-eyebrow">{isNew ? 'New record' : schema.idField + ': ' + (row[schema.idField] || '')}</span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-amber" disabled={hardErrors > 0}>{isNew ? 'Add record' : 'Save changes'}</button>
            </div>
          </div>
        </form>
      </div>);
  }

  /* ============================================================
     Console
     ============================================================ */
  const ORDER = ['UAUC', 'CAPA', 'INSPECTIONS', 'PERMITS', 'TRAINING', 'INDUCTION', 'ENVIRONMENTAL', 'ZONES'];
  const SOURCE_META = { label: 'Data Source', icon: '⇄', desc: 'Where the dashboard reads UAUC observations from — demo storage, a Google Sheet, or Firebase.' };

  function AdminConsole({ open, onClose }) {
    const platform = window.useHSSEData();
    const [active, setActive] = useState('INDUCTION');
    const [query, setQuery] = useState('');
    const [editing, setEditing] = useState(null); // row being edited (or {} for new)
    const SCHEMAS = useMemo(schemas, [platform.dataVersion, open]);
    const isSource = active === '__SOURCE';
    const schema = SCHEMAS[active];

    useEffect(() => { const onKey = (e) => { if (e.key === 'Escape' && open && !editing) onClose(); }; window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey); }, [open, editing, onClose]);
    if (!open) return null;

    const rows = (schema && H[active]) || [];
    const filtered = query ? rows.filter((r) => JSON.stringify(r).toLowerCase().includes(query.toLowerCase())) : rows;

    const incomplete = (r) => schema.fields.some((fl) => fl.required && (!fl.showIf || fl.showIf(r)) && (r[fl.key] == null || r[fl.key] === ''));

    const saveRow = (norm) => {
      let next;
      const idf = schema.idField;
      const exists = rows.some((x) => x === editing) && editing[idf];
      if (exists) next = rows.map((x) => (x === editing ? norm : x));
      else next = [norm, ...rows];
      platform.saveDataset(active, next);
      platform.toast((editing && editing[idf] ? 'Updated ' : 'Added ') + (norm[idf] || 'record'), 'safe');
      setEditing(null);
    };
    const delRow = (r) => {
      if (!window.confirm('Delete ' + (r[schema.idField] || 'this record') + '? This cannot be undone.')) return;
      platform.saveDataset(active, rows.filter((x) => x !== r));
      platform.toast('Deleted ' + (r[schema.idField] || 'record'), 'danger');
    };

    const cell = (r, key) => {
      const disp = schema.display ? schema.display(r) : r;
      let v = disp[key];
      if (Array.isArray(v)) v = v.join(', ');
      if (typeof v === 'boolean') v = v ? 'Yes' : 'No';
      if (v == null || v === '') v = '—';
      const statusish = /status$/i.test(key) || key === 'severity' || key === 'priority' || key === 'risk_level';
      if (statusish) {
        const tone = /high|overdue|expired|critical/i.test(v) ? 'danger' : /medium|open|expiring|scheduled|active/i.test(v) ? 'caution' : /low|closed|valid|completed/i.test(v) ? 'safe' : 'neutral';
        return <span className={cx('chip', 'chip-' + tone)}>{v}</span>;
      }
      return String(v);
    };

    return (
      <div className="adm-stage">
        <div className="adm-head">
          <div className="adm-title">
            <span className="avatar" style={{ background: '#1A1D21' }}>✎</span>
            <div>
              <div className="t">Manage data</div>
              <div className="s">Admin console · changes update the live dashboard instantly</div>
            </div>
          </div>
          <button className="btn" onClick={onClose}>Done ✕</button>
        </div>
        <div className="adm-body">
          <nav className="adm-nav">
            <button className={cx('adm-navItem', isSource && 'on')} onClick={() => { setActive('__SOURCE'); setQuery(''); }}>
              <span className="ic">{SOURCE_META.icon}</span>
              <span className="lb">{SOURCE_META.label}</span>
              <span className="ct">{platform.source === 'firebase' ? 'FB' : platform.source === 'sheet' ? 'CSV' : 'demo'}</span>
            </button>
            <div style={{ height: 1, background: 'var(--border)', margin: '7px 4px' }} />
            {ORDER.map((k) => {
              const s = SCHEMAS[k];
              const n = (H[k] || []).length;
              return (
                <button key={k} className={cx('adm-navItem', active === k && 'on')} onClick={() => { setActive(k); setQuery(''); }}>
                  <span className="ic">{s.icon}</span>
                  <span className="lb">{s.label}</span>
                  <span className="ct">{n}</span>
                </button>);
            })}
          </nav>
          {isSource ?
            <section className="adm-main">
              <div className="adm-toolbar">
                <div>
                  <h3>{SOURCE_META.label}</h3>
                  <p>{SOURCE_META.desc}</p>
                </div>
              </div>
              <div className="adm-tablewrap" style={{ paddingTop: 18 }}>
                {window.DataSourcePanel ? <window.DataSourcePanel /> : null}
              </div>
            </section>
            :
          <section className="adm-main">
            <div className="adm-toolbar">
              <div>
                <h3>{schema.label}</h3>
                <p>{schema.desc}</p>
              </div>
              <div className="adm-tools">
                <input className="adm-search" placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} />
                {!schema.noAdd && <button className="btn btn-amber" onClick={() => setEditing(schema.newRow())}>＋ Add</button>}
              </div>
            </div>
            <div className="adm-tablewrap">
              <table className="adm-table">
                <thead>
                  <tr>{schema.columns.map((c) => <th key={c}>{c.replace(/_/g, ' ')}</th>)}<th style={{ textAlign: 'right' }}>Edit</th></tr>
                </thead>
                <tbody>
                  {filtered.map((r, i) => (
                    <tr key={(r[schema.idField] || i) + '-' + i} className={incomplete(r) ? 'row-warn' : ''}>
                      {schema.columns.map((c) => <td key={c}>{cell(r, c)}</td>)}
                      <td className="adm-rowact">
                        {incomplete(r) && <span className="warn-dot" title="Incomplete record">!</span>}
                        <button className="lnk" onClick={() => setEditing(r)}>Edit</button>
                        {!schema.noDelete && <button className="lnk del" onClick={() => delRow(r)}>Delete</button>}
                      </td>
                    </tr>))}
                  {filtered.length === 0 && <tr><td colSpan={schema.columns.length + 1} style={{ textAlign: 'center', color: 'var(--text-3)', padding: 30 }}>No records{query ? ' match your search' : ''}.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="adm-foot">
              <span className="mono">{filtered.length} of {rows.length} records</span>
              <span className="mono" style={{ color: 'var(--text-3)' }}>Saved to {platform.source === 'firebase' ? 'Firestore' : 'your browser'}</span>
            </div>
          </section>}
        </div>
        {editing && <RecordEditor schema={schema} schemaKey={active} row={editing} rows={rows} onSave={saveRow} onClose={() => setEditing(null)} />}
      </div>);
  }

  window.AdminConsole = AdminConsole;
})();
