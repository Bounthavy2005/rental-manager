# ລະບົບຈັດການຫ້ອງເຊົ່າ (Rental Manager)

Lao-language rental property management app for 4 buildings (A–D, 11 rooms
each): buildings, rooms, tenants, invoices with per-unit electricity billing,
payments, monthly reports, and settings — single admin, no login, ₭ (LAK)
currency.

Originally mocked up in [Claude Design](https://claude.ai/design) (see
`design/`) and implemented here as a real React app.

## Run it

```
cd app
npm install
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

## Build

```
cd app
npm run build
```

Outputs a static site in `app/dist/` — deployable to any static host
(Vercel, Netlify, GitHub Pages, etc.).

## Tech

- React + Vite, no backend
- All data (buildings, rooms, tenants, invoices, payments, settings, meter
  photos) persists in the browser's `localStorage`
- Dark/light theme toggle in Settings
- Backup/Restore as JSON, from Settings

## Structure

- `app/` — the React app (source of truth)
- `design/` — original Claude Design handoff bundle (HTML/CSS/JS mockup,
  chat transcript, screenshots) kept for provenance
