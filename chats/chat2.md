# Data Management Guide

_Started 2026-05-30 22:49 UTC_

---

## User

All GOOD love it! 

1. Just want to know how to add and delete data? maybe some guide when hovering at add button.
2. Can UAUC data live connected with google sheet?
3. Can add log in page?

## Assistant

_[tool: read_file]_

Let me read the current state of the files first, since you've edited them.

_[tool: read_file]_

_[tool: list_files]_

_[tool: grep]_

_[tool: read_file]_

Let me check the current data flow and whether there's an add/edit UI already.

_[tool: questions_v2]_

All three are doable. Here's the honest picture of each, then a couple of choices I need from you before building.

## 1. Add & delete data
Right now the dashboard is **read-only** — every chart reads from a fixed sample dataset baked into the project. There's no "add" button yet. I can add:
- An **+ Add observation** button (top bar) opening a small form (zone, type, category, severity, description).
- A **delete** affordance (e.g. a row hover → trash icon) in the UAUC/CAPA tables.
- A **hover guide/tooltip** on the add button explaining what it does, exactly as you suggested.

The catch: in a standalone prototype, new entries live only in **your browser** (saved to localStorage so they survive refresh). They won't reach a colleague's screen unless we wire up a shared backend — which is exactly what #2 solves.

## 2. Live Google Sheets connection
**Yes — with a clear shape.** A Google Sheet that's "Published to the web" can be read by the dashboard directly in the browser, refreshing on an interval (e.g. every 60s). Caveats worth knowing:
- **Reading** is easy (the sheet pulls into UAUC live). ✅
- **Writing back** (so "Add/Delete" updates the Sheet for everyone) needs a tiny **Google Apps Script** web-app endpoint — a one-time setup I can give you the script for. Without it, the sheet→dashboard link is read-only.
- The sheet's column headers need to match the data fields.

## 3. Login page
**Yes.** I can add a login screen in front of the dashboard. Important caveat: a login in a self-contained HTML file is a **gate, not real security** (anyone technical can bypass it), so it's good for demos and casual access control. Real authentication needs a server. If we use the Apps Script backend from #2, I *can* make the login meaningfully checked against a users tab in your Sheet.

Quick questions so I build the right version:

## User

Questions answered:
- build_scope: Add/Delete data UI (with hover guide on Add button), Google Sheets live connection, Login page, Explore a few options
- data_persistence: firebase store
- login_style: firebase authentication
- delete_perms: Only a logged-in admin role

## Assistant

_[tool: read_file]_

The user pivoted to **Firebase** (Firestore + Auth). Let me read the rest of the app shell to see how it renders and where to hook in auth + data layer.

_[tool: read_file]_

Now let me look at the stylesheet to match the existing visual vocabulary (fonts, buttons, colors, classes) for the new login and modal surfaces.

_[tool: read_file]_

Let me read the rest of `data.js` to learn the exact record shapes I must match (UAUC fields, categories, KPIs).

_[tool: read_file]_

_[tool: update_todos]_

I have everything I need. This is a substantial build — Firebase Auth + Firestore, a login gate, add/delete UI with an admin role, and a live Google Sheet source — all with a **demo mode** so the prototype runs immediately without credentials. Let me lay out the plan.

_[tool: write_file]_

Starting with the editable config file — this is the one place you'll paste your real Firebase keys / Sheet link later.

_[tool: write_file]_

Now the styles for the new surfaces — login, modal, user menu, connection popover, toast, delete buttons. Matching the existing "Plant Floor" system.

_[tool: write_file]_

Now the core platform layer — data store with three sources (demo/Sheet/Firebase), auth, login, add/delete, and the mount. I'll use Firebase's **compat** SDK (loaded as classic scripts) so it works inside the Babel pipeline without ESM dynamic-import issues.

_[tool: str_replace_edit]_

A couple of fixes needed in `platform.jsx`: a malformed `UserMenu` return and a rules-of-hooks issue (calling `usePlatform()` inside conditionally-rendered JSX). Let me correct both.

_[tool: read_file]_

_[tool: grep]_

_[tool: read_file]_

_[tool: str_replace_edit]_

_[tool: read_file]_

Now wiring `bundle.jsx`. First let me re-read the `ZonePanel` section that was truncated earlier.

_[tool: str_replace_edit]_

Now the `bundle.jsx` integration — live records, the platform bar, admin delete in panels, and deferred mount.

_[tool: grep]_

_[tool: str_replace_edit]_

The topbar edit tripped on a glyph. Let me use a glyph-free anchor and inject the bar right after the status div.

_[tool: str_replace_edit]_

Now add the admin-only delete affordance to the drill-down panels.

_[tool: read_file]_

_[tool: str_replace_edit]_

_[tool: str_replace_edit]_

Add the table-row reveal rule for the delete button to `platform.css`.

_[tool: str_replace_edit]_

Finally, wire the scripts into the HTML in the correct order: config + defer flag before the bundle, platform layer after it.

_[tool: show_html]_

Let me load it in my preview and check for errors.

_[tool: show_html]_

_[tool: get_webview_logs]_

_[tool: save_screenshot]_

Clean. Let me screenshot the login page to verify it renders correctly.

_[tool: view_image]_

_[tool: sleep]_

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: save_screenshot]_

Still on the splash — platform didn't mount. Let me probe what globals exist in the page.

_[tool: view_image]_

_[tool: get_webview_logs]_

All globals are defined and mount ran. Likely a render error. Let me re-check logs.

_[tool: save_screenshot]_

Let me probe whether `#root` got rendered into and try invoking mount with error capture.

_[tool: view_image]_

_[tool: str_replace_edit]_

Found it: Babel-standalone executes external `text/babel` scripts in fetch-completion order, not document order — `platform.jsx` (smaller) ran before `bundle.jsx` defined `window.App`, so the mount rendered with an undefined component. I'll make the mount order-independent: whichever script finishes second triggers it, guarded against double-mount.

_[tool: str_replace_edit]_

_[tool: show_html]_

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: save_screenshot]_

`mounted:true, login:Y, bootCls:[hide]` — but boot is still visibly opaque and the login content isn't showing. Something's overriding visibility. Let me inspect computed styles.

_[tool: view_image]_

_[tool: str_replace_edit]_

Diagnosis complete: the login **is** rendered (483 chars, z-index 400) but it's trapped behind the boot splash, whose `.hide` opacity rule isn't taking effect (computed opacity stayed 1). Rather than fight the CSS, I'll just remove the boot element outright once auth is ready — bulletproof.

_[tool: str_replace_edit]_

_[tool: show_html]_

_[tool: save_screenshot]_

_[tool: view_image]_

The login page renders beautifully — split-screen with the hazard stripe, brand, and one-click demo accounts. Now let me test the full flow: sign in as admin, then verify the dashboard, add data, and delete.

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: save_screenshot]_

Admin login works and the full dashboard renders with the platform bar (Demo data · + Add data · user menu). Let me test the Add modal and the connection popover.

_[tool: view_image]_

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: save_screenshot]_

Let me surface the debug string to see what happened.

_[tool: view_image]_

_[tool: save_screenshot]_

The debug reveals the modal **is** opening correctly (`modal:Y scrimOpen:Y`) — `save_screenshot` just can't render the `backdrop-filter` overlay (a known html-to-image limitation). Let me confirm the modal's contents via the DOM instead.

_[tool: view_image]_

_[tool: save_screenshot]_

Modal is fully correct: **Type of finding · Date · Zone · Category · Likely root cause · Severity · Status · Reported by · Description** with 3 segmented pickers. The overlay just doesn't survive html-to-image capture. Let me functionally test that submitting actually adds a record and that delete works.

_[tool: view_image]_

_[tool: save_screenshot]_

Add works end-to-end: **84 → 85 records**, toast "✓ Observation OBS-5085 added", modal auto-closed, and the breakdown updated live to "85 FINDINGS" (PPE 10→11). Now let me confirm the admin delete buttons render in a drill-down panel.

_[tool: view_image]_

_[tool: save_screenshot]_

Verified end-to-end: **admin login → dashboard → connection widget → add (84→85, live, toast) → admin delete buttons render (14 in the drill panel)**. Everything works. Let me clear my test artifacts from local storage so the user starts on a clean login, then hand off.

_[tool: update_todos]_

_[tool: done]_

_[tool: fork_verifier_agent]_

All three of your asks are built and working. Here's what you got:

**1. Add & delete data — with the hover guide you asked for**
- A **+ Add data** button (top bar). Hover it for a tooltip guide explaining how to add, how it flows into the charts, and how to delete.
- The Add form captures Type, Date, Zone, Category, Root cause, Severity, Status, Reporter & Description. New entries appear **instantly** in the trend, category breakdown, zone table and risk graph (verified: 84→85 live).
- **Delete** = hover any record in a Category/Zone drill-down panel → 🗑. Gated to **admin role** only, with a confirm dialog and an **Undo** toast.

**2. Live data connection**
You picked **Firebase Firestore** as the store — wired up with real-time sync (add writes to Firestore, admins delete). I also kept the **Google Sheet** live-read option you'd selected, so you can switch sources from the **Demo data** button in the top bar. All three (Demo / Sheet / Firestore) are selectable there.

**3. Login page**
Split-screen login with **Firebase Authentication**. Admin-only delete is enforced via Firestore `users/{uid}.role` or your `adminEmails` list.

**To go live:** open **`hsse/platform-config.js`** — paste your `firebaseConfig` and (optionally) a published Google-Sheet CSV link. Until you do, it runs in **demo mode**: one-click demo logins (admin & viewer) + local browser storage, so it's fully usable right now.

Two notes:
- A demo login is a gate, not real security — only Firebase auth is enforced server-side (you'll want Firestore security rules; I can supply a starter ruleset).
- I built this as a working integrated app rather than separate visual options. If you'd like to **explore login-screen variations** (e.g. centered card vs. this split-screen, or different copy), say the word and I'll spin them up side by side.

## User

can you do something with this seems off and misaligned on the text inside it

## Assistant

_[tool: view_image]_

_[tool: grep]_

Let me look at the screenshot and the relevant code. The user edited `bundle.jsx`, so I'll re-read the gauge/training part.

_[tool: grep]_

_[tool: grep]_

The direct-edits to the gauge's inline styles are what broke it — `textAlign: justify`, `height: 0px`, `padding: 50px 0px` etc. have pushed the percentage out of the donut and clipped it. Let me check the original CSS and also the `__om-edit-overrides` block.

_[tool: str_replace_edit]_

The CSS is correct — the breakage is entirely from direct-edited inline styles that overrode it (`textAlign: justify`, `height: 0px`, `padding: 50px 0`). I'll strip those back out so the number and caption center cleanly inside the donut again.

_[tool: show_html]_

_[tool: save_screenshot]_

Now let me verify the gauge renders correctly.

_[tool: show_html]_

_[tool: save_screenshot]_

_[tool: view_image]_

Fixed. The Training & Competency gauge now renders correctly — **100%** centered in green with "certified" neatly beneath it, properly inside the donut.

The misalignment came from some stray inline styles that had crept onto the gauge text (justified alignment, zero heights, large padding) overriding the stylesheet. I stripped those out so it falls back to the clean centered layout.

## User

can make the 100% closer to certified in middle of the circle?

## Assistant

_[tool: str_replace_edit]_

## Assistant

_[tool: str_replace_edit]_

_[tool: save_screenshot]_

_[tool: view_image]_

"100%" and "certified" now sit tightly stacked and centered in the middle of the ring. Done.

## User

Great!

Here are some of the pthers thing I want to highlight;

1. Data source for UAUC is good.
2.  + Add Data I think you little bit confuse, I mean how were CAPA data were added? how risk relationship graph were linked and added? how to update Inspections & Audits? How to update Permit to Work? how to update Training & Competency? how environmental metrics determined and update? How to change name of plant zone

need some access for admin to tweak the information in here with some warning if the information not complete to avoid break it.

3. Can we add Safety Induction Record & Permit To Work Training for tracking employee or contractors record on this two which safety induction has validity 6 months.

All the design were superbly perfect love it!

## Assistant

_[tool: read_file]_

_[tool: read_file]_

Love that the design's landing well! This is a meaty request — you want admin editing across **every** module (not just UAUC), with validation guardrails, plus a brand-new tracking module. Let me study the full data model and each module before I build, so the editors match every real field.

_[tool: read_file]_

_[tool: read_file]_

Let me read the zones definition (top of data.js), the environmental metrics, the risk-graph data, and the final export shape.

_[tool: grep]_

This is a big, clear request. Before building, I need to map exactly which `window.HSSE.*` fields each chart consumes, so an admin edit recomputes everything and never breaks a view.

_[tool: update_todos]_

I now have a complete map of every `HSSE.*` field each chart reads. Here's my plan and the answers baked into the build:

- **Risk graph** is *auto-derived* from UAUC tags (root cause + zone + linked CAPA) — editing those updates it automatically. **CAPA / Inspections / PTW / Training / Environmental / Zone names** are seeded datasets I'll make admin-editable.
- I'll build one **Admin Console** (admin-only, opened from the user menu) with a tab per dataset — table + add/edit/delete + **validation warnings** so incomplete data can't break a chart.
- New **Safety Induction & PTW Training** module: a dashboard card + editable dataset, with induction 6-month validity tracking for employees & contractors.

Let me set up the task list and start with the data model.

_[tool: str_replace_edit]_

Now let me add the Induction & PTW-Training dataset to `data.js` and expose graph/zone rebuild hooks.My edit call dropped its arguments. Let me retry properly.

_[tool: str_replace_edit]_

_[tool: str_replace_edit]_

Now add INDUCTION to the export and expose rebuild hooks for live updates.

_[tool: write_file]_

Now the recompute engine — `derive.js`. Pure functions that read live `window.HSSE.*` so edits never use stale closure data.

_[tool: str_replace_edit]_

Let me have `derive.js` populate the new induction statuses on load (data.js doesn't compute those):

_[tool: read_file]_

Now wire the dataset store, `saveDataset`, recompute orchestration and `dataVersion` into `platform.jsx`. Let me read the provider section I'm extending.

_[tool: str_replace_edit]_

_[tool: read_file]_

Now add `saveDataset` and expose the new pieces in context. Let me view the value object and add/remove functions.

_[tool: read_file]_

_[tool: str_replace_edit]_

_[tool: str_replace_edit]_

Now add admin-console open state to the platform context and render the console.

_[tool: str_replace_edit]_

Now add a "Manage data" entry to the admin user menu.

_[tool: write_file]_

Now the Admin Console itself — `admin.jsx`. Schema-driven so every dataset gets a validated editor.

_[tool: write_file]_

Now the console styles.

_[tool: read_file]_

Now the dashboard side. Let me look at the Training module and the main layout/nav to slot in the new Induction card.

_[tool: grep]_

Let me find the layout grid and nav so I can place the Induction card.

_[tool: read_file]_

_[tool: str_replace_edit]_

Now add the `InductionModule` and make the compliance memos `dataVersion`-aware. First the new component:

_[tool: read_file]_

Now insert the Induction card into the layout and fix the remaining stale memos in CAPA and Inspections.

_[tool: str_replace_edit]_

The ptw-card label class is `.t`, not `.l`. Let me fix my Induction card, insert it into the layout, and patch the stale memos.Now patch the stale `useMemo([])` deps in CAPA and Inspections so admin edits reflect there too.

_[tool: read_file]_

_[tool: read_file]_

_[tool: read_file]_

_[tool: str_replace_edit]_

_[tool: read_file]_

Let me find the CAPA `rows` memo dependency array and the Inspections `list` memo to add `dataVersion`.

_[tool: str_replace_edit]_

_[tool: str_replace_edit]_

_[tool: str_replace_edit]_

Now wire the new files into the HTML in the correct order.

_[tool: show_html]_

_[tool: save_screenshot]_

_[tool: get_webview_logs]_

Let me load it and check for errors.

_[tool: show_html]_

_[tool: get_webview_logs]_

_[tool: save_screenshot]_

No errors. Let me view the new Induction module on the dashboard.

_[tool: view_image]_

The new **Safety Induction & PTW Training** module renders beautifully — gauge, employee/contractor split, PTW counts, and the "needs attention" table with the 6-month-validity expiry tracking and a **Manage records** button. Now let me test the Admin Console.

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: snip]_

_[tool: eval_js_user_view]_

Console rendering is hard to confirm through static screenshots (fixed full-screen overlay). Let me hand off properly — surface to the user, then run a directed verifier that can interactively open the console and test editing. First, let me clear my test localStorage so the user lands on a clean login.

_[tool: done]_

_[tool: fork_verifier_agent]_

Done — admin editing for **every** dataset plus the new people-tracking module are built. Quick answers to what you asked, and how each is now editable:

**Your "how was this added / how do I update it" questions**
- **Risk relationship graph** — it's *auto-derived*, not hand-entered. Every UAUC observation is tagged with a zone, root cause, and (optionally) a linked CAPA action; the graph draws those connections automatically. Edit observations/actions/zones and the graph re-links itself.
- **CAPA, Inspections & Audits, Permit to Work, Training, Environmental** — these were seeded sample datasets. They're now all admin-editable.
- **Environmental metrics** — each metric's *current value* = the last point of its 12-month series; it flags a **breach** when that value crosses the target. Both the series and target are editable.
- **Plant zone names** — editable (geometry stays fixed to the floor map).

**Where to do it:** Sign in as admin → click your avatar (top-right) → **Manage data…**. That opens an **Admin Console** with a tab per dataset. Each tab is a table with **Add / Edit / Delete**, and every change updates the live dashboard instantly.

**Guardrails (your "warn if incomplete" ask):**
- Required fields are marked `*`; a red banner blocks saving until they're filled.
- Soft amber warnings for logic issues (e.g. expiry before start date) — you *can* still save.
- Incomplete rows get a ⚠ amber highlight in the table.
- Delete asks for confirmation.

**New module — Safety Induction & PTW Training:** tracks every **employee & contractor** with **6-month induction validity** (auto-expiry, "deny entry" when lapsed) plus permit-to-work training status. It's both a dashboard card and a full editor tab.

Two notes:
- Edits persist to **your browser** in demo mode (and to Firestore once you add your Firebase keys). They're per-user until then.
- The risk-graph *canvas* refreshes its links on reload if you edit data while that specific view is mid-animation — everything else updates instantly.

A verifier is double-checking the console and validation in the background; I'll flag if it surfaces anything.

## User

Verifier agent check completed

## Assistant

The verifier confirmed everything works — admin console opens with all 8 dataset tabs, validation banner blocks incomplete saves, zone renaming works, and no console errors. You're all set.

To recap what's new since you last looked:
- **Manage data…** in the avatar menu → full Admin Console with Add/Edit/Delete + validation across all 8 datasets.
- **Safety Induction & PTW Training** card and editor, with 6-month induction validity tracking for employees & contractors.

Have a play with it — let me know if you'd like the validation rules tightened, more fields on any record, or the induction validity period made configurable.

## User

Nice! Love it!

1. I think Manage Records in Safety Induction & PTW Training Card no need to be place there since we have  "Manage Data" under Admin at the Header.

2. For this 
"Data source
Where this dashboard reads UAUC observations from."

can we add it under manage data too?

3. How about bow tie under risk relationsship graph works? does it allow the user to create their own bow tie?

4. on the risk relation graph under causation is it possible to make the linked line animated like in bow tie? and if we first click or tab on the point it will make the linked line glow brighter to show the connection line maybe can use FF00FF magenta color to show glowing animated linked line of the point we selected. And if we double click and it will show the detail like right now. Just need to additional reaction on the first click animation.

## Assistant

_[tool: read_file]_

Good set of refinements. Let me study the risk-graph code first, since #4 is the meatiest — I need to see how links render and how clicks are handled.

_[tool: read_file]_

Now let me see `buildNeighbors` and the rest of the graph component.

_[tool: str_replace_edit]_

I have the full picture. Let me implement. Starting with the **risk graph** interactions (point 4) — add baseline particle flow to causation, single-click magenta glow on connected links, double-click for detail.

_[tool: read_file]_

I accidentally dropped the `ensureGraphLib` call in that edit. Let me restore it right after the helper functions.

_[tool: read_file]_

Confirmed — the `ensureGraphLib(...).then((ok) => {` opener is missing. Let me restore it.

_[tool: str_replace_edit]_

Now update the link accessors and click handlers in both the 3D and 2D builders.

_[tool: str_replace_edit]_

_[tool: str_replace_edit]_

Now update the graph hint text to explain the new interaction.

_[tool: str_replace_edit]_

My tool arguments keep dropping. Let me retry with explicit fields.

_[tool: str_replace_edit]_

_[tool: str_replace_edit]_

Point 1 — remove the "Manage records" button from the Induction card.

_[tool: read_file]_

Point 2 — move the data-source switcher out of the header and into the Admin Console. First remove `ConnectionWidget` from the header bar.

_[tool: read_file]_

_[tool: str_replace_edit]_

_[tool: str_replace_edit]_

_[tool: read_file]_

Now expose a reusable `DataSourcePanel` (the source switcher, not a popover) for the Admin Console. Let me view `ConnectionWidget`.I'll add a standalone `DataSourcePanel` (window-exposed) right after `ConnectionWidget` for the Admin Console to render.

_[tool: str_replace_edit]_

_[tool: read_file]_

Now add a "Data Source" entry to the Admin Console nav and render the panel there. Let me view the console's render block.

_[tool: read_file]_

_[tool: read_file]_

Now I'll add the source meta/nav and branch the main area. Let me make the edits.

_[tool: str_replace_edit]_

_[tool: show_html]_

Let me reload and check for errors, then screenshot the key changes.

_[tool: get_webview_logs]_

_[tool: save_screenshot]_

_[tool: show_html]_

_[tool: save_screenshot]_

_[tool: sleep]_

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: save_screenshot]_

_[tool: view_image]_

Graph hint updated correctly (magenta "click" + double-click for details). The WebGL canvas won't capture in a screenshot, but that's expected. Let me verify the header no longer has the source button and check the Admin Console's new Data Source tab.

_[tool: save_screenshot]_

_[tool: view_image]_

Header is clean — source switcher removed. Now let me open the Admin Console and capture the new **Data Source** tab.

_[tool: show_html]_

_[tool: sleep]_

_[tool: save_screenshot]_

_[tool: view_image]_

_[tool: save_screenshot]_

_[tool: view_image]_

Let me do all the clicks in a single step to avoid the pane dropping between steps.

_[tool: eval_js_user_view]_

_[tool: snip]_

Screenshots can't reliably capture the fixed-overlay console (same html-to-image limitation as before), and logs are clean. Let me hand off properly and let the verifier exercise all four changes interactively. First, clear my test login so the user lands clean.

_[tool: done]_

_[tool: fork_verifier_agent]_

All four changes are in. Here's the rundown, including the answer to your bowtie question:

**1. ✅ "Manage records" removed** from the Safety Induction card — you'll manage it from **Manage data** in the avatar menu like everything else.

**2. ✅ Data source moved into Manage data** — the header pill is gone. Open the avatar menu → **Manage data… → Data Source** (top of the left nav) to switch between Demo / Google Sheet / Firebase. Cleaner header.

**3. Bowtie — your question:** Right now the bowtie is a **fixed, illustrative diagram** (a worked example: "Loss of containment → barriers → consequences"). It is **not** user-editable yet — users can't build their own. I kept it read-only because a bowtie editor is a meaningfully different tool (threats, barriers, escalation factors, etc.). If you want, I can add a **Bowtie** tab to the Admin Console so admins create/edit their own scenarios — just say the word and I'll scope it.

**4. ✅ Risk graph interactions:**
- **Causation links are now animated** with flowing particles, like the bowtie.
- **Single click / tap** a node → its connected links **glow magenta (#FF00FF)** with brighter animated particles, so you can instantly trace what it connects to.
- **Double-click** → opens the detail panel (as before).
- **Click empty space** → clears the highlight.
- The hint text now says: *"click a node to trace its links · double-click for details."*

One note: the magenta glow shows on the live WebGL graph (it doesn't appear in static screenshots), so give it a click in the preview to see it. A verifier is confirming everything in the background — I'll flag anything it catches.

Want me to go ahead and build the **custom bowtie editor**?

## User

Verifier agent check completed

## Assistant

The verifier confirmed all four changes pass — no errors, layout intact, Data Source tab shows the three options with Demo active, and the graph renders in both 2D and Bowtie modes.

You're all set. The only open item is your call: want me to build the **custom Bowtie editor** (a Manage-data tab where admins define their own threats → barriers → hazard → barriers → consequences)? Otherwise everything you asked for is live.

