# HSSE Dashboard — Design Brief
### Manufacturing Plant · Safety Officer
*Design-ready plan for building in Claude Design*

---

## 1. Overview

**Product:** A Health, Safety, Security & Environment (HSSE) dashboard for a plant Safety Officer.

**Primary jobs it must do:**
1. **Personal daily tool** — open it every morning and instantly see "is anything off track today, and where?"
2. **Reporting** — pull clean, presentable numbers for management/weekly/monthly safety reports.

**Platforms:** Fully responsive. Desktop-first layout that collapses cleanly to a single mobile column. Must read well on a phone *and* print/export clean for reports (this is why we go light theme, not dark control-room).

---

## 2. Guiding Principle — Leading vs Lagging

The dashboard is organized around one question: **"Are we catching problems early enough to stop the big one?"**

- **Lagging indicators** = things that already went wrong (incidents, LTI, lost days, TRIR). Reactive.
- **Leading indicators** = proactive signals that predict and prevent (UAUC, inspections, training, near-misses, PTW compliance). Predictive.

UAUC is the strongest leading indicator, which is why it's the hero of the dashboard. Every module should make the leading-vs-lagging relationship visible.

---

## 3. Design System ("Plant Floor")

Clean and report-ready, with industrial precision and strict safety color semantics.

### Color palette

**Structural (neutrals)**
- Background: `#F4F5F7` (steel paper)
- Card surface: `#FFFFFF`
- Hairline border: `#E2E5EA`
- Primary text: `#1A1D21` (charcoal)
- Secondary text: `#6B7280` (slate grey)

**Signature accent**
- Hi-vis amber: `#FFB400` — branding, active filters, highlights. Use sparingly.
- Hazard-stripe motif: diagonal `#FFB400` / `#1A1D21` stripes as a thin decorative band on the header and as section accents. Very sparing — it's seasoning, not the meal.

**Semantic safety colors (functional — keep consistent everywhere)**
- Safe / good / on-track: green `#16A34A`
- Caution / warning / due soon: amber `#F59E0B`
- Danger / critical / overdue: red `#DC2626`
- Info / neutral metric: steel blue `#2563EB`

### Typography
- **Headers / titles:** `Saira` (semi-condensed, technical, industrial character)
- **Data, KPI numbers, tables:** `IBM Plex Mono` (instrument/gauge precision)
- **Body, labels, descriptions:** `IBM Plex Sans` (clean, legible, mobile-friendly)

### Component style
- Flat cards, hairline borders, subtle shadows
- Square-ish corners (4–6px) — industrial precision over soft pills
- Generous data density; numbers always in mono
- Every status uses the semantic color + a shape/icon (not color alone — accessibility & print)

---

## 4. Module Specs

Each module lists its **purpose**, **key visual**, **data it needs**, and **interactions**. This is what populates the canvas.

### A. KPI Vital-Signs Strip *(top of page)*
- **Purpose:** At-a-glance health check in 2 seconds.
- **Visual:** Row of 5–6 stat cards, big mono numbers, color-coded trend arrow vs last period.
- **Data:** Days Since Last LTI · TRIR (or LTIFR) · Open UAUC findings · Near-misses (this month) · CAPA closure rate % · Safety observation participation %.
- **Interaction:** Click a card → jump to its detail module.

### B. UAUC Tracking & Trend *(HERO module)*
- **Purpose:** The core feature — track Unsafe Acts vs Unsafe Conditions and spot trends early.
- **Visuals:**
  - Trend line/area: Unsafe Acts vs Unsafe Conditions over 12 months (two series).
  - Stacked bar: Reported vs Closed per month.
  - Horizontal bar: breakdown by **category** (PPE, housekeeping, work-at-height, machine guarding, electrical, ergonomics, chemical handling, etc.).
  - Mini-table: top contributing areas.
- **Data fields:** id · date · type (Act/Condition) · category · area/zone · severity · reported_by · status (open/closed) · closed_date · corrective_action_id.
- **Interaction:** Filter by type, category, area, severity, date. Click a bar to drill into that category.

### C. Safety Triangle (Heinrich / Bird Pyramid)
- **Purpose:** Visually link the leading base (UAUC, near-misses) to the lagging tip (recordables, LTI). Tells the prevention story instantly.
- **Visual:** Stacked pyramid — Fatality → LTI → Recordable → First Aid → Near-miss → UAUC, each tier showing its count.
- **Data:** count per tier for the selected period.
- **Interaction:** Hover tier → count + period-over-period change.

### D. Corrective Action Tracking (CAPA)
- **Purpose:** Make sure nothing falls through the cracks.
- **Visual:** Status donut (Open / In-progress / Closed / Overdue) + an aging table (sorted by days overdue, red flags on top).
- **Data:** action_id · source (UAUC/incident/audit) · description · owner · due_date · status · priority · age_days.
- **Interaction:** Filter by status/owner/priority; overdue items pinned and red.

### E. Plant Zone Heatmap
- **Purpose:** Spot *where* the risk clusters geographically.
- **Visual:** Schematic floor map of plant zones (e.g. Warehouse, Production Line A/B, Boiler, Loading Bay, Lab, Tank Farm) color-coded by incident/observation density (green→amber→red).
- **Data:** zone_id · zone_name · observation_count · incident_count · risk_score.
- **Interaction:** Click a zone → side panel with that zone's UAUC, incidents, open actions.

### F. Inspection & Audit Compliance
- **Purpose:** Track that planned checks actually happen on time.
- **Visual:** Progress bars / gauge — scheduled vs completed, % on-time. Upcoming/overdue list.
- **Data:** inspection_id · type · area · scheduled_date · completed_date · status · findings_count · inspector.
- **Interaction:** Filter by type/area; flag overdue.

### G. Permit to Work (PTW) Status
- **Purpose:** See active high-risk work right now.
- **Visual:** Live count cards by permit type (Hot Work, Confined Space, Working at Height, Electrical, Excavation) + active permits table.
- **Data:** permit_id · type · area · issued_to · valid_from · valid_to · status (active/expired/closed) · risk_level.
- **Interaction:** Highlight expiring-soon permits in amber, expired in red.

### H. Training & Competency
- **Purpose:** Ensure the workforce is certified and certs aren't lapsing.
- **Visual:** % workforce certified gauge + expiring-certs list (sorted by expiry date).
- **Data:** employee_id · name · role · training_type · cert_date · expiry_date · status.
- **Interaction:** Filter by training type/department; flag expiring within 30/60 days.

### I. Environmental Metrics
- **Purpose:** The "E" in HSSE — track spills, waste, emissions.
- **Visual:** Small multiples / trend cards — spills count, hazardous waste (kg/tonnes), emissions vs target, water usage.
- **Data:** metric_type · period · value · target · unit.
- **Interaction:** Trend vs target with red breach indicators.

### J. Risk Relationship Graph *(signature analytical view)*
- **Purpose:** Answer "what is connected to what" — the question charts can't. Surface the root cause that drives the most events, the zone that keeps showing up, and the single corrective action that would close multiple problems. This is where patterns hidden across the other modules become obvious.
- **Visual:**
  - **3D force-directed graph as the headline view** (the Obsidian-style look) — rotatable, draggable, nodes float in space and cluster by relationship. Used for exploration and as the "wow" view on a presentation/wall screen.
  - **2D force-directed graph as the fallback** — auto-switches on mobile and in the printed/exported report (3D doesn't read or print well at small sizes). Same data, flat layout, fully legible.
  - **Node encoding:** color = category (observation / near-miss / incident / root cause / zone / asset / corrective action), size = frequency or severity, a status ring/icon for open vs closed.
  - **Edge encoding:** a line = a real relationship (e.g. observation → root cause, root cause → zone, incident → action). Line thickness optional = strength/count.
- **Modes (toggle):**
  - **Causation** — events → root causes → zones/assets → actions (the default; best for "where do I focus?").
  - **Bowtie** — hazard in the centre, threats left, consequences right, barriers/controls as the nodes between (standard process-safety analysis).
- **Data fields (per node):** node_id · node_type · label · size_metric (count/severity) · status · category.
- **Data fields (per edge):** from_node_id · to_node_id · relationship_type · weight (optional).
- **Crucial dependency — data tagging:** the graph is only as good as the links behind it. Every UAUC, near-miss, and incident record must be tagged with `root_cause_id`, `zone_id`, `asset_id` (optional), and `corrective_action_id`. Without these foreign keys there are no edges to draw. *(See §7 — this tagging is built in v1 even though the graph itself is a later phase.)*
- **Interaction:** rotate/zoom (3D) or pan/zoom (2D) · click a node → side panel with its connected records · filter by node type, zone, date · toggle Causation ↔ Bowtie · switch 3D ↔ 2D manually.
- **Tech note for Claude Design:** `3d-force-graph` (three.js) for the 3D view; `d3-force` or `cytoscape.js` for the 2D view. Same underlying nodes/edges dataset feeds both.

---

## 5. Layout

### Global controls (sticky top bar)
Logo/plant name + hazard-stripe accent · **filters:** date range, shift, area/zone · last-updated timestamp · export-report button.

### Desktop (top → bottom)
1. KPI Vital-Signs Strip — full width
2. **UAUC** — hero, full width (charts + breakdown)
3. Two-column row: Safety Triangle | Plant Zone Heatmap
4. CAPA Action Tracking — full width (donut + aging table)
5. **Risk Relationship Graph** — full width, tall (3D headline view + mode/2D toggles)
6. Three-column row: Inspection & Audit | PTW Status | Training & Competency
7. Environmental Metrics — full width strip

### Mobile (single column, this stacking order)
KPI strip (2-up cards) → UAUC → Safety Triangle → Zone Heatmap → CAPA → Relationship Graph (auto-2D) → Inspections → PTW → Training → Environmental.
Filters collapse into a drawer. Tables become horizontally scrollable or card lists. The relationship graph auto-switches to its 2D layout.

---

## 6. Build Order (phases for Claude Design)

1. **Phase 1 — Skeleton + design system:** layout grid, top bar, color/typography tokens, empty cards. Confirm the look on desktop + mobile.
2. **Phase 2 — Hero + vital signs:** KPI strip and UAUC module with sample data. This is the heart; get it right first. Build the sample records *already tagged* with root_cause_id / zone_id / corrective_action_id so the graph has links later.
3. **Phase 3 — Story modules:** Safety Triangle + Zone Heatmap + CAPA.
4. **Phase 4 — Operational modules:** Inspections, PTW, Training, Environmental.
5. **Phase 5 — Risk Relationship Graph:** build the 2D force graph first (legible, mobile/report-ready), then layer the 3D headline view on the same dataset, then the Causation ↔ Bowtie toggle.
6. **Phase 6 — Polish:** filters wired up, responsive pass, hazard-stripe accents, export/report view.

---

## 7. Notes & v2 Backlog

- **Sample data:** build with realistic dummy data first so the layout is testable; wire real data sources later.
- **Data tagging (enables the graph):** from day one, every UAUC / near-miss / incident record carries `root_cause_id`, `zone_id`, `corrective_action_id` (and optionally `asset_id`). These are the edges of the Risk Relationship Graph — bake them in during v1 so the graph "just works" when you build it in Phase 5.
- **v2 backlog:** Toolbox talk / safety meeting participation, PPE compliance rate, emergency drill tracking, incident investigation workflow, automated report PDF export, role-based logins.
- **Accessibility/print:** never rely on color alone — pair every status color with an icon or label so it survives greyscale printing and colorblind readers. The relationship graph always exports as its 2D view.
