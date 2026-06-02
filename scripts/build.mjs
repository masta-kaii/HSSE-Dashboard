/* ============================================================
   Production build → dist/
   ------------------------------------------------------------
   The app relies on a shared GLOBAL lexical scope across classic
   <script> tags, so we deliberately do NOT bundle the app units
   into ES modules. Instead:
     1. src/globals.js  → bundled to a classic IIFE (production
        React/ReactDOM/Chart exposed on window) — loaded FIRST.
     2. bundle.jsx / platform.jsx / admin.jsx → JSX transpiled to
        CLASSIC scripts (no bundling, identifiers NOT renamed) so
        cross-script globals (cx, COLORS, App, …) keep resolving.
     3. data.js / derive.js / *.css copied verbatim.
     4. platform-config.js generated (local file → env → example).
     5. dist/index.html emitted with plain classic <script> tags.
   ============================================================ */
import esbuild from 'esbuild';
import { rm, mkdir, cp, readFile, writeFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HSSE = join(ROOT, 'hsse');
const DIST = join(ROOT, 'dist');
const exists = (p) => access(p).then(() => true, () => false);

/* classic JSX transform settings — NOT the automatic runtime
   (automatic injects imports → module scope → breaks the globals). */
const JSX = {
  loader: 'jsx',
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
};
/* compress syntax + whitespace but keep identifier names so that
   symbols shared across the three script units survive minify. */
const MIN = { minifyWhitespace: true, minifySyntax: true, minifyIdentifiers: false };

const UNITS = ['bundle', 'platform', 'admin'];

/* As separate classic <script> tags the units share ONE global lexical
   environment, so a top-level `const {useState}=React` repeated in two
   units throws "already declared". bundle.js stays unwrapped (it provides
   the bare global `cx` that platform reads); platform.js is wrapped in an
   IIFE so its top-level decls leave the shared scope. admin.js is already
   IIFE-wrapped in source and talks to the others only via window.*. */
const WRAP = new Set(['platform']);
const wrapIIFE = (code) => `(function(){\n${code}\n})();`;

async function clean() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(join(DIST, 'hsse'), { recursive: true });
  await mkdir(join(DIST, 'assets'), { recursive: true });
}

async function buildGlobals() {
  await esbuild.build({
    entryPoints: [join(ROOT, 'src', 'globals.js')],
    bundle: true,
    format: 'iife',
    minify: true,
    target: ['es2018'],
    define: { 'process.env.NODE_ENV': '"production"' },
    outfile: join(DIST, 'assets', 'globals.js'),
    logLevel: 'info',
  });
}

async function buildUnits() {
  for (const name of UNITS) {
    let src = await readFile(join(HSSE, `${name}.jsx`), 'utf8');
    if (WRAP.has(name)) src = wrapIIFE(src);
    const out = await esbuild.transform(src, { ...JSX, ...MIN, target: 'es2018' });
    await writeFile(join(DIST, 'hsse', `${name}.js`), out.code);
  }
}

async function copyStatic() {
  for (const f of ['styles.css', 'platform.css', 'admin.css', 'data.js', 'derive.js']) {
    await cp(join(HSSE, f), join(DIST, 'hsse', f));
  }
}

/* platform-config.js is gitignored. Source of truth, in order:
   1. local hsse/platform-config.js (developer machine)
   2. Vercel env vars (HSSE_FIREBASE_CONFIG, HSSE_ADMIN_EMAILS, …)
   3. hsse/platform-config.example.js (demo-mode fallback). */
async function emitConfig() {
  const local = join(HSSE, 'platform-config.js');
  if (await exists(local)) {
    await cp(local, join(DIST, 'hsse', 'platform-config.js'));
    console.log('• platform-config.js: using local file');
    return;
  }
  const env = process.env;
  if (env.HSSE_FIREBASE_CONFIG || env.HSSE_ADMIN_EMAILS || env.HSSE_SHEET_CSV_URL) {
    let firebase = null;
    if (env.HSSE_FIREBASE_CONFIG) {
      try { firebase = JSON.parse(env.HSSE_FIREBASE_CONFIG); }
      catch (e) { throw new Error('HSSE_FIREBASE_CONFIG is not valid JSON: ' + e.message); }
    }
    const cfg = {
      firebase,
      firestoreCollection: env.HSSE_FIRESTORE_COLLECTION || 'uauc_observations',
      adminEmails: (env.HSSE_ADMIN_EMAILS || '').split(',').map((s) => s.trim()).filter(Boolean),
      googleSheetCsvUrl: env.HSSE_SHEET_CSV_URL || '',
      googleSheetRefreshSeconds: +(env.HSSE_SHEET_REFRESH_SECONDS || 60),
      demoAccounts: [],
      defaultSource: env.HSSE_DEFAULT_SOURCE || 'auto',
    };
    const body = `/* GENERATED at build time from environment variables. Do not edit. */\nwindow.HSSE_PLATFORM_CONFIG = ${JSON.stringify(cfg, null, 2)};\n`;
    await writeFile(join(DIST, 'hsse', 'platform-config.js'), body);
    console.log('• platform-config.js: generated from environment variables');
    return;
  }
  await cp(join(HSSE, 'platform-config.example.js'), join(DIST, 'hsse', 'platform-config.js'));
  console.log('• platform-config.js: falling back to example (DEMO mode)');
}

function indexHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Meridian Plant 4 — HSSE Dashboard</title>
  <link rel="stylesheet" href="hsse/styles.css" />
  <link rel="stylesheet" href="hsse/platform.css" />
  <link rel="stylesheet" href="hsse/admin.css" />
  <style>
    #boot { position: fixed; inset: 0; display: grid; place-items: center; background: #F4F5F7; z-index: 999; transition: opacity .3s; }
    #boot.hide { opacity: 0; pointer-events: none; }
    #boot .b { text-align: center; font-family: 'Saira', sans-serif; color: #6B7280; }
    #boot .bar { width: 120px; height: 4px; background: repeating-linear-gradient(-45deg,#FFB400 0 8px,#1A1D21 8px 16px); border-radius: 2px; margin: 12px auto 0; animation: slide 1s linear infinite; background-size: 200% 100%; }
    @keyframes slide { to { background-position: 32px 0; } }
  </style>
</head>
<body style="background-color: rgb(252, 252, 252)">
  <div id="boot"><div class="b">Loading HSSE Dashboard<div class="bar"></div></div></div>
  <div id="root"></div>

  <!-- React + ReactDOM + Chart.js (bundled, production) on window — loaded FIRST -->
  <script src="assets/globals.js"></script>

  <!-- Charts (force-graph libs are lazy-loaded by the Risk Graph module from CDN) -->

  <!-- Data (plain JS) -->
  <script src="hsse/data.js"></script>
  <script src="hsse/derive.js"></script>

  <!-- Platform config (generated at build time) -->
  <script src="hsse/platform-config.js"></script>
  <script>window.__HSSE_DEFER_MOUNT = true;</script>

  <!-- Components — precompiled classic scripts (shared global scope) -->
  <script src="hsse/bundle.js"></script>
  <script src="hsse/platform.js"></script>
  <script src="hsse/admin.js"></script>

  <script>
    // hide boot splash once React has mounted
    (function () {
      let tries = 0;
      const t = setInterval(function () {
        tries++;
        if (document.querySelector('#root .topbar') || document.querySelector('#root .login-stage') || tries > 60) {
          var b = document.getElementById('boot'); if (b) b.classList.add('hide');
          clearInterval(t);
        }
      }, 100);
    })();
  </script>
</body>
</html>
`;
}

async function run() {
  console.log('Building HSSE Dashboard → dist/');
  await clean();
  await buildGlobals();
  await buildUnits();
  await copyStatic();
  await emitConfig();
  await writeFile(join(DIST, 'index.html'), indexHtml());
  console.log('✓ build complete → dist/');
}

run().catch((e) => { console.error(e); process.exit(1); });
