# HSSE Dashboard — Build & Go-Live Guide

The dashboard is a static site built with **Vite** (precompiled JSX, production
React, no in-browser Babel) and deployed on **Vercel**. It reads data from one of
three sources, switchable in-app (avatar menu → *Manage data → Data Source*):

| Source | Access | Auth | Writes |
|---|---|---|---|
| **Demo** | local browser storage | demo accounts | local only |
| **Google Sheet** | live published CSV (polled) | demo accounts | read-only |
| **Firebase Firestore** | shared real-time store | real (Email/Password) | **admins only** |

---

## 1. Local development

```bash
npm install
cp hsse/platform-config.example.js hsse/platform-config.js   # optional; example = demo mode
npm run dev          # Vite dev server (compiles .jsx on the fly)
```

`hsse/platform-config.js` is **gitignored**. Without it, dev falls back to the
example (demo mode). Edit it to point at your Firebase / Sheet locally.

## 2. Production build

```bash
npm run build        # → dist/  (globals bundle + compiled units + assets + index.html)
npm run preview      # serve dist/ locally to smoke-test
```

`scripts/build.mjs`:
- bundles `src/globals.js` → `dist/assets/globals.js` (production React/ReactDOM/Chart on `window`, classic IIFE, loaded first);
- transpiles `hsse/{bundle,platform,admin}.jsx` → classic `dist/hsse/*.js` (JSX precompiled, identifiers preserved so the units keep sharing one global scope; `platform` is IIFE-wrapped to avoid top-level collisions);
- copies `data.js`, `derive.js`, the CSS;
- generates `dist/hsse/platform-config.js` (local file → env vars → example);
- emits `dist/index.html`.

> Architecture note: `hsse/bundle.jsx` is the **authoritative** compiled unit
> (the split `hsse/lib.jsx`, `kpi.jsx`, … `app.jsx` are stale editing fragments).
> Edit `hsse/bundle.jsx` / `platform.jsx` / `admin.jsx` directly. The force-graph
> and Firebase compat libraries are lazy-loaded from CDN at runtime — not bundled.

## 3. Vercel

`vercel.json` already sets Build Command `npm run build`, Output `dist`,
Install `npm install`. In the Vercel project, set **Environment Variables** so
the build can generate `platform-config.js` (since it's gitignored):

| Variable | Example | Notes |
|---|---|---|
| `HSSE_FIREBASE_CONFIG` | `{"apiKey":"…","authDomain":"…","projectId":"…","appId":"…"}` | the web `firebaseConfig` as **JSON**. Client-side & non-secret (guarded by rules). |
| `HSSE_ADMIN_EMAILS` | `you@plant.io,lead@plant.io` | comma-separated admin emails |
| `HSSE_FIRESTORE_COLLECTION` | `uauc_observations` | optional (default shown) |
| `HSSE_SHEET_CSV_URL` | `https://docs.google.com/.../pub?output=csv` | optional |
| `HSSE_SHEET_REFRESH_SECONDS` | `60` | optional |
| `HSSE_DEFAULT_SOURCE` | `firebase` \| `sheet` \| `demo` \| `auto` | optional |

Push to the connected branch → Vercel builds `dist/` and deploys.

## 4. Firebase Firestore (read/write backend)

1. Create a Firebase project; enable **Authentication → Email/Password**.
2. Create **Firestore** (production mode).
3. Put the web config + admin emails into `hsse/platform-config.js` locally
   (and into Vercel env vars for prod). Set `defaultSource: "firebase"` (or `"auto"`).
4. Deploy security rules (`firestore.rules`):
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use <your-project-id>
   npm run rules:deploy
   ```
   Rules enforce: signed-in users **read**; **admins only** create/update/delete.
   Admin = `admins/{email}` allowlist doc OR `users/{uid}.role == 'admin'`.
5. Seed the sample data (the Admin SDK bypasses rules and bootstraps the admin allowlist):
   ```bash
   # Firebase console → Project settings → Service accounts → Generate new private key
   # Save it as serviceAccountKey.json (gitignored — NEVER commit it)
   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json npm run seed
   DRY_RUN=1 npm run seed     # preview counts, write nothing
   ```
6. In **Authentication**, create a user whose email is in `adminEmails` — that's your admin login.

Seeds: `uauc_observations` (84), `datasets/{CAPA,INSPECTIONS,PERMITS,TRAINING,ENVIRONMENTAL,INDUCTION,ZONES}`, and `admins/{email}`.

## 5. Google Sheet (read-only source)

Create a sheet with these **row-1 headers** (case-insensitive, any order; either name in a pair works):

| Header | Required | Allowed values |
|---|---|---|
| `date` | recommended | `YYYY-MM-DD` (defaults to today) |
| `type` | recommended | `Act` or `Condition` |
| `category` | optional | see categories below (defaults `Housekeeping`) |
| `zone` / `zone_id` | recommended | zone **name** or **id** (below) |
| `severity` | recommended | `Low` / `Medium` / `High` (defaults `Medium`) |
| `status` | recommended | `Open` / `Closed` |
| `reported_by` / `reporter` | optional | free text |
| `root_cause` / `root_cause_id` | optional | root-cause **label** or **id** (below) |
| `description` / `note` | optional | free text |
| `id` | optional | unique id (auto `SHT-n` if blank) |

Then **File → Share → Publish to web → select the tab → Comma-separated values (.csv)
→ Publish**, copy the URL, and set it as `googleSheetCsvUrl` (or `HSSE_SHEET_CSV_URL`).
Use a **Publish-to-web** URL — private share links are not fetchable. Switch the
in-app Data Source to *Google Sheet* (read-only; Add/Delete disabled).

**Valid zones** (id · name): `WH`·Warehouse, `PLA`·Production Line A, `PLB`·Production Line B,
`BLR`·Boiler House, `LAB`·Quality Lab, `LB`·Loading Bay, `TF`·Tank Farm, `MNT`·Maintenance Shop,
`UTL`·Utilities Yard, `OFF`·Admin / Offices.
**Categories:** PPE, Housekeeping, Work at Height, Machine Guarding, Electrical, Ergonomics, Chemical Handling, Slips/Trips/Falls.
**Root causes** (id · label): `rc1`·Inadequate PPE enforcement, `rc2`·Poor housekeeping standards,
`rc3`·Missing / defeated machine guards, `rc4`·Deficient LOTO procedure, `rc5`·Insufficient training / competency,
`rc6`·Production pressure / rushing, `rc7`·Deferred / poor maintenance, `rc8`·Inadequate hazard communication.

## 6. Verification checklist

- [ ] `npm run build` → `dist/` populated; `npm run preview` serves it.
- [ ] Boot splash → login → all modules render (KPIs, UAUC trend, triangle, heatmap, CAPA, Risk Graph 3D+2D, inspections/PTW/training, environmental).
- [ ] Admin login → *Manage data* → edit a dataset → charts update. Non-admin sees **no Add button**.
- [ ] Firebase: real login; admin Add writes to Firestore + appears live; admin delete works; non-admin writes blocked by rules.
- [ ] Google Sheet source loads, polls, is read-only.
- [ ] Vercel deploy passes the same click-through.
