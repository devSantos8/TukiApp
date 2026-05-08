# Copilot Instructions

## Build, test, and lint commands

- Install dependencies: `npm install`
- Dev server: `npm run dev`
- Production build: `npm run build`
- Lint: `npm run lint`
- Start production server: `npm start`

### Tests

- There is currently no test runner configured in `package.json` (no `test` script), so there is no command for full-suite or single-test execution yet.

## High-level architecture

- **App shell and routing:** Next.js App Router code lives directly under `app/` (no `src/`). `app/layout.tsx` defines global metadata/fonts and `app/globals.css` theme tokens.
- **Auth entry flow:** `app/page.tsx` renders `AuthComponent` from `app/components/sign-up.tsx`. The login form posts to `POST /api/login` (`app/api/login/route.ts`) and navigates to `/dashboard` on success.
- **Protected/dashboard area:** `app/(dashboard)/layout.tsx` wraps all dashboard routes in `SettingsProvider` and renders shared navigation (`Sidebar` + mobile nav). Child pages are:
  - `app/(dashboard)/dashboard/page.tsx` (overview/metrics)
  - `app/(dashboard)/horario/page.tsx` (calendar + shift planning)
  - `app/(dashboard)/perfil/page.tsx` (profile + rate settings)
- **Shared state model:** `app/contexts/SettingsContext.tsx` is the central state source for user profile, hourly rate, theme, and shift data. Pages consume this context instead of owning separate stores.
- **Utility layer:** `lib/utils.ts` exports `cn(...)` for class merging (`clsx` + `tailwind-merge`), and it is the standard className composition helper across UI components.

## Key conventions in this repository

- **State persistence contract:** Settings and shift data are persisted with specific localStorage keys (`shiftly_hourly_rate`, `shiftly_user_name`, `shiftly_user_role`, `shiftly_shifts_data_v2`, `shiftly_theme`). Keep those keys stable unless doing a deliberate migration.
- **Theme contract:** Theme mode values are Spanish (`"blanco"` / `"negro"`), not `"light"` / `"dark"`. `SettingsContext` synchronizes both `data-theme` and the `dark` class on `<html>`.
- **Date keying convention:** Shift records are keyed by ISO date strings (`YYYY-MM-DD`) and stored in a `Record<string, ShiftData>`. Cross-page logic (dashboard summaries, schedule editor, profile totals) depends on this shape.
- **Time/earnings logic:** Shift duration calculations handle overnight shifts by adding 24h when `end < start`; this pattern appears across dashboard and schedule views and should remain consistent.
- **Localization pattern:** Product copy and calendar labels are Spanish (`MESES_ES`, `DIES_ES`, `DIES_CORTOS`) across route UIs; new user-facing text should follow that localization.
- **Styling pattern:** Tailwind v4 tokens are defined in `app/globals.css` via CSS variables and `@theme inline`. Components consistently use `cn(...)` and motion-heavy UI patterns (Framer Motion) rather than isolated CSS modules.
- **Path alias convention:** Imports use `@/*` (configured in `tsconfig.json`) for app/lib modules.

## Existing project guidance incorporated

- Dev commands, Firebase environment requirements, and architectural entry points are aligned with `README.md` and `AGENTS.md`.
- Even though Firebase is listed in project docs/dependencies, current app runtime flow is primarily client-side context + localStorage, with a mock login route in `app/api/login/route.ts`.
