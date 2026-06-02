/* ============================================================
   HSSE Dashboard — PLATFORM CONFIG  (the only file you edit)
   ------------------------------------------------------------
   Everything below is optional. Leave it as-is and the dashboard
   runs in DEMO MODE: local browser storage + demo logins, so you
   can try Add / Delete / Login with zero setup.

   To go live, fill in the sections marked  ←★ EDIT.
   ============================================================ */
window.HSSE_PLATFORM_CONFIG = {

  /* ----------------------------------------------------------
     1) FIREBASE  ←★ EDIT to enable real login + shared storage
     ----------------------------------------------------------
     Firebase console → Project settings → "Your apps" → Web app
     → copy the firebaseConfig object and paste it here.
     While this stays null, the app uses demo auth + local storage.
  */
  firebase: null,
  /*  Example (delete the line above, uncomment & fill this in):
  firebase: {
    apiKey: "AIza…",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:abc123",
  },
  */

  // Firestore collection that stores UAUC observations.
  firestoreCollection: "uauc_observations",

  /* Who is an admin (can DELETE records)? Two ways, checked in order:
     1. A Firestore doc  users/{uid}  with field  role: "admin"
     2. The signed-in email appears in this list.                 */
  adminEmails: ["admin@kaiassetforge.io"],

  /* ----------------------------------------------------------
     2) GOOGLE SHEET  ←★ EDIT to live-read UAUC from a Sheet
     ----------------------------------------------------------
     In Google Sheets:  File → Share → Publish to web →
     choose the sheet/tab →  "Comma-separated values (.csv)".
     Paste that published CSV link here.  (Read-only source.)

     Expected column headers (row 1), any order, case-insensitive:
       date · type · category · zone · severity · status ·
       reported_by · root_cause · description
       - type      = Act | Condition
       - severity  = Low | Medium | High
       - status    = Open | Closed
       - zone      = a zone name (e.g. "Tank Farm") or id (e.g. "TF")
  */
  googleSheetCsvUrl: "",
  googleSheetRefreshSeconds: 60,

  /* ----------------------------------------------------------
     3) DEMO ACCOUNTS  (used only when firebase is null)
     ----------------------------------------------------------
     For trying the login + admin-only delete without Firebase.
  */
  demoAccounts: [
    { email: "admin@kaiassetforge.io",  password: "safety123", name: "Dana Okafor",  role: "admin",  title: "HSSE Manager" },
    { email: "viewer@kaiassetforge.io", password: "safety123", name: "Sam Reyes",    role: "viewer", title: "Line Supervisor" },
  ],

  /* Default data source on first load: "demo" | "sheet" | "firebase".
     If left "auto", the app picks firebase → sheet → demo by what's configured. */
  defaultSource: "auto",
};
