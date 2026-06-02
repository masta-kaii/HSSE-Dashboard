/* ============================================================
   Seed Firestore with the bundled sample dataset.
   ------------------------------------------------------------
   - UAUC observations            → <firestoreCollection> (default uauc_observations)
   - CAPA, INSPECTIONS, PERMITS,  → datasets/{KEY}  (shape: { rows, updatedAt })
     TRAINING, ENVIRONMENTAL,        — matches saveDataset() in hsse/platform.jsx
     INDUCTION, ZONES
   - adminEmails                  → admins/{lowercased-email}  (bootstraps the
                                     allowlist; Admin SDK bypasses security rules)

   Idempotent: deterministic doc ids + set(). Re-running overwrites cleanly.

   Usage:
     GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json npm run seed
     DRY_RUN=1 npm run seed     # extract + report counts, write nothing
   ============================================================ */
import admin from 'firebase-admin';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HSSE = join(ROOT, 'hsse');
const DRY = !!process.env.DRY_RUN;
const DATASET_KEYS = ['CAPA', 'INSPECTIONS', 'PERMITS', 'TRAINING', 'ENVIRONMENTAL', 'INDUCTION', 'ZONES'];

/* ---- run the browser data IIFEs in a window stub to extract HSSE ---- */
function loadHSSE() {
  globalThis.window = {};
  const run = (f) => vm.runInThisContext(readFileSync(join(HSSE, f), 'utf8'), { filename: f });
  run('data.js');
  run('derive.js');
  const cfgFile = existsSync(join(HSSE, 'platform-config.js')) ? 'platform-config.js' : 'platform-config.example.js';
  run(cfgFile);
  return { HSSE: globalThis.window.HSSE, CFG: globalThis.window.HSSE_PLATFORM_CONFIG || {} };
}

/* ---- chunked batch commit (Firestore caps a batch at 500 ops) ---- */
async function commitAll(db, ops) {
  for (let i = 0; i < ops.length; i += 450) {
    const batch = db.batch();
    for (const { ref, data } of ops.slice(i, i + 450)) batch.set(ref, data);
    await batch.commit();
  }
}

async function main() {
  const { HSSE, CFG } = loadHSSE();
  if (!HSSE || !Array.isArray(HSSE.UAUC)) throw new Error('Could not extract window.HSSE from hsse/data.js');

  const collName = CFG.firestoreCollection || 'uauc_observations';
  const adminEmails = (CFG.adminEmails || []).map((e) => String(e).trim().toLowerCase()).filter(Boolean);

  console.log('HSSE Dashboard — Firestore seed' + (DRY ? '  (DRY RUN)' : ''));
  console.log(`  observations → ${collName}: ${HSSE.UAUC.length}`);
  DATASET_KEYS.forEach((k) => console.log(`  datasets/${k}: ${(HSSE[k] || []).length} rows`));
  console.log(`  admins: ${adminEmails.length ? adminEmails.join(', ') : '(none in config)'}`);

  if (DRY) { console.log('\nDRY_RUN set — nothing written.'); return; }

  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || join(ROOT, 'serviceAccountKey.json');
  if (!existsSync(keyPath)) {
    console.error(`\n✗ Service account key not found at ${keyPath}.`);
    console.error('  Firebase console → Project settings → Service accounts → Generate new private key,');
    console.error('  save it (gitignored) and set GOOGLE_APPLICATION_CREDENTIALS, then re-run.');
    process.exit(1);
  }
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(readFileSync(keyPath, 'utf8'))) });
  const db = admin.firestore();
  const now = Date.now();

  const ops = [];
  for (const r of HSSE.UAUC) {
    ops.push({ ref: db.collection(collName).doc(String(r.id)), data: { ...r, createdAt: now } });
  }
  for (const key of DATASET_KEYS) {
    if (Array.isArray(HSSE[key])) ops.push({ ref: db.collection('datasets').doc(key), data: { rows: HSSE[key], updatedAt: now } });
  }
  for (const email of adminEmails) {
    ops.push({ ref: db.collection('admins').doc(email), data: { email, role: 'admin', addedAt: now } });
  }

  await commitAll(db, ops);
  console.log(`\n✓ seeded ${ops.length} documents.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
