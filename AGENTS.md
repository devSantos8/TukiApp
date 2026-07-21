# AGENTS.md

## Dev Commands

```bash
npm run dev    # Start dev server at localhost:3000
npm run build  # Production build
npm run lint   # ESLint check
```

## Firebase Required

Create `.env.local` with Firebase credentials before running:
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

## Architecture

- **Entry:** `app/page.tsx` → auth component (`app/components/sign-up.tsx`)
- **Dashboard:** `app/(dashboard)/` — protected routes with layout
- **Layout:** `app/(dashboard)/layout.tsx` includes sidebar
- **Settings:** `app/contexts/SettingsContext.tsx` — global settings state
- **No src/ directory** — all app code directly under `app/`

## Design System

See `DESIGN.md` for full tokens. Key values:
- Accent: `#5433eb` (Shop Violet)
- Primary text: `#000000`
- Background: `#ffffff`
- Border: `#ebebeb`
- Font substitute: Inter

## Stack

Next.js 16 (App Router), React 19, Tailwind v4, HeroUI, Framer Motion, Firebase, html-to-image

## Graphify Context

- Check `graphify-out/GRAPH_REPORT.md` at the start of tasks to understand project architecture, graph clusters, and cross-community relationships.