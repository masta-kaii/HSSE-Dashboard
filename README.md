# Meridian Plant 4 — HSSE Dashboard

A single-page **Health · Safety · Security · Environment** dashboard for an
industrial plant: leading-indicator UAUC analytics (unsafe acts & conditions),
a safety triangle, zone risk heatmap, CAPA tracking, a 3D risk-relationship
graph, operational compliance (inspections / permits / training) and
environmental metrics — with global filters, drill-down panels, and login.

Built with React 18 + Chart.js, compiled by **Vite**, deployed on **Vercel**.

## Quick start

```bash
npm install
npm run dev        # Vite dev server
npm run build      # production build → dist/
npm run preview    # serve the built dist/
```

## Data sources

Switchable in-app (avatar menu → *Manage data → Data Source*):

- **Demo** — sample data in local storage (zero setup; demo logins).
- **Google Sheet** — live read-only feed from a published CSV.
- **Firebase Firestore** — shared real-time store with real auth; **admin-only** writes.

Configure via `hsse/platform-config.js` (gitignored — copy `hsse/platform-config.example.js`)
or, on Vercel, via environment variables.

## Going live

See **[DEPLOY.md](DEPLOY.md)** for the full guide: Vercel env vars, Firebase
setup + security rules (`firestore.rules`) + seeding (`npm run seed`), and the
Google Sheet template.

## Project layout

| Path | What |
|---|---|
| `index.html` | dev entry (classic scripts; Vite compiles `.jsx` on the fly) |
| `hsse/bundle.jsx` | the dashboard UI — **authoritative** compiled unit |
| `hsse/platform.jsx` | auth, data sources, login, add/delete |
| `hsse/admin.jsx` | admin data console |
| `hsse/data.js` · `derive.js` | sample dataset + computed rollups (`window.HSSE`) |
| `hsse/platform-config.example.js` | config template |
| `src/globals.js` | exposes React/ReactDOM/Chart on `window` (loaded first) |
| `scripts/build.mjs` | production build orchestrator |
| `scripts/seed.mjs` | Firestore seeder |
| `firestore.rules` | Firestore security rules (admins-only writes) |

> The split `hsse/lib.jsx`, `kpi.jsx`, `uauc.jsx`, … `app.jsx` are historical
> editing fragments and are **stale** relative to `hsse/bundle.jsx`. Edit
> `bundle.jsx` / `platform.jsx` / `admin.jsx` directly.

---

_Originally designed in Claude Design and handed off as an HTML/CSS/JS prototype;
the chat transcripts are preserved in `chats/`._
