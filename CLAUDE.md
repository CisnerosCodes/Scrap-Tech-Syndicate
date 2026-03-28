# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project: ScrapTech Syndicate (STS)

A cyberpunk-themed, peer-to-peer web app for scanning old PC hardware/electronics to assess salvage value, environmental impact, and revival potential. Hackathon MVP.

## Commands

- `npm run dev` — Start dev server (localhost:3000)
- `npm run build` — Production build
- `npm run start` — Serve production build
- `npm run lint` — Run ESLint

## Tech Stack

- **Framework:** Next.js 16 (App Router) with TypeScript
- **Styling:** Tailwind CSS v4 (uses `@theme inline` in globals.css, NOT `tailwind.config.ts`)
- **AI:** Google Gemini Vision API via `@google/generative-ai`
- **Mapping:** `react-leaflet` + `leaflet` with CartoDB Dark Matter dark tiles

## Architecture

```
src/app/page.tsx           — Scanner page (home). Camera capture → /api/scan → results display
src/app/map/page.tsx       — Map page. Dynamic-imported MapView (SSR disabled for Leaflet)
src/app/api/scan/route.ts  — POST endpoint. Accepts base64 image, calls Gemini Vision, returns JSON
src/app/api/places/route.ts — GET endpoint. Proxies Google Places API (New) searchText. Params: lat, lng, type
src/components/MapView.tsx  — Leaflet map with geolocation + live Places data (imported dynamically, never SSR)
src/components/Navbar.tsx   — Top nav with [SCAN] and [MAP] links
src/components/CRTOverlay.tsx — Fullscreen CSS scanline overlay
src/components/GlitchText.tsx — Animated terminal text for loading states
```

## Critical Implementation Details

### Gemini API
- API key is `GEMINI_API_KEY` in `.env.local` — server-side only, NO `NEXT_PUBLIC_` prefix
- The API route uses `responseMimeType: "application/json"` in `generationConfig` to force pure JSON output (no markdown wrapping)
- Strict response schema: `{ deviceName, condition, verdict, salvageableParts, carbonSavedKg, actionPlan }`
- `verdict` must be exactly `"REVIVE"`, `"SALVAGE"`, or `"RECYCLE"`

### Google Places API
- API key is `MAPS_API_KEY` in `.env.local` — server-side only, proxied via `/api/places`
- Uses Places API (New) `searchText` endpoint with `X-Goog-FieldMask` for lean responses
- Search types: `?type=repair` (computer/electronics repair) or `?type=recycling` (e-waste, donation centers, university clubs like IEEE)
- Scanner page links to map with appropriate type based on verdict: REVIVE→repair, SALVAGE/RECYCLE→recycling

### Leaflet / Map
- Must `import 'leaflet/dist/leaflet.css'` or tiles render broken
- Must use `dynamic(() => import(...), { ssr: false })` — Leaflet needs `window`
- Default marker icons are broken in Next.js — uses custom `L.DivIcon` (green=places, pink=user location)
- Uses `navigator.geolocation` for user's real position; falls back to San Antonio (29.4241, -98.4936)

### Camera / Scanner
- Uses `facingMode: { ideal: "environment" }` to prefer rear camera with fallback
- Video element requires `playsInline` attribute for iOS Safari inline playback
- Captures via canvas `toDataURL("image/jpeg", 0.8)` then sends base64 to API route

### Theme (Cyberpunk)
- Strictly dark mode. Colors defined in `globals.css` via `@theme inline`: neon-green (#39FF14), hot-pink (#FF69B4), charcoal (#1a1a2e), deep-black (#0a0a0f)
- Monospace font throughout (Fira Code / Courier)
- CRT scanline overlay is always visible (`.crt-overlay` in globals.css)
- Verdict color coding: REVIVE=neon-green, SALVAGE=amber, RECYCLE=hot-pink

## Next.js 16 Note

Read `node_modules/next/dist/docs/` before using unfamiliar Next.js APIs — this version has breaking changes from training data.
