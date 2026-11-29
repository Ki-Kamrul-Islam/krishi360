# Krishi360 — Phase 01 + 02

Smart Farming, Better Harvest, Higher Profit.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # money + unit-conversion tests
npm run build
```

Requires Node 18+.

## What Phase 01 contains
- Vite + React + Tailwind (colors come from CSS variables)
- Routing for every sidebar module; modules not built yet show a clear "Coming in Phase N" page
- Theme system: 6 presets, custom color pickers, light / dark / system, saved on the device
- Bangla / English (`src/i18n`), compact switch in the top bar, saved on the device
- Offline database (Dexie / IndexedDB), generic repository with audit log + sync outbox on every write
- Money as integer paisa (`utils/money.js`), configurable unit conversion (`utils/units.js`)
- Layout: collapsible grouped sidebar, topbar, breadcrumb, notification drawer, profile menu
- UI kit: Button, Input/Select/Textarea, Modal, Drawer, ConfirmDialog, Card, Tabs, EmptyState, Skeleton, Toast, DataTable
- Working pages: Dashboard (real sync status + audit trail only), Language, Theme, Farm Settings (editable unit factors), first-run farm setup

## Not in this phase (by design)
Server sync, login/roles, PWA/service worker, charts, and all farm modules. The dashboard shows no fake numbers.

## Folder map
`src/app` routing + nav config · `src/db` Dexie schema · `src/repositories` data access · `src/features/*` one folder per module · `src/components` shared UI/layout · `src/theme`, `src/i18n`, `src/utils`, `src/tests`

## Phase 02 (added)
- Land: add/edit/delete, GPS, soil, lease, unused area; detail page with Overview, Plots, Crop history
- Plots: sum of plots can never exceed the land's usable area
- Crop cycles: planned → active → completed (locked) / cancelled; reopen with audit; area rules per plot and season (intercropping only if ticked)
- 15-stage lifecycle with activity timeline (date, time, status, cost, notes), edit/delete kept in audit history
- Dashboard: real land/crop figures, utilization, upcoming activities
- Rules live in `src/services/allocation.js` (tested in `src/tests/allocation.test.js`)

Next: Phase 03 — Seeds, Fertilizers, Pesticides, Irrigation, Soil.
