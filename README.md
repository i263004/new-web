# FAST GPA PRO

Premium GPA & CGPA calculator for FAST-NUCES undergraduates.
React + Vite + TypeScript + Tailwind CSS + React Three Fiber + Framer Motion + Lucide. Data is stored in `localStorage` only.

## Run locally

Requires Node 18+ (Node 20+ recommended).

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for all grading / CGPA maths
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## Deploy on Vercel

**Dashboard:** push this folder to a GitHub repo → vercel.com → *Add New… → Project* → import the repo.
Vercel auto-detects Vite (`vercel.json` already sets build command `npm run build` and output `dist`). Click *Deploy*.

**CLI:**

```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

Routing uses the URL hash (`/#/gpa`), so no rewrite rules are needed.

## Project structure

```
fast-gpa-pro/
├── index.html
├── package.json · vite.config.ts · tsconfig.json
├── tailwind.config.js · postcss.config.js · vercel.json
├── tests/logic.test.ts          # grading, SGPA, CGPA, validation, target / required-marks tests
└── src/
    ├── main.tsx · App.tsx · index.css
    ├── types.ts
    ├── lib/
    │   ├── grading.ts           # ALL calculation logic (pure functions)
    │   ├── storage.ts           # localStorage load/save with sanitising
    │   ├── report.ts            # PDF export (jsPDF, lazy-loaded) + print
    │   └── router.ts            # tiny hash router
    ├── store/AppContext.tsx     # app state, persistence, saved-semester actions
    ├── components/
    │   ├── ui.tsx               # Button, GlassCard, Input, Select, Alert, Tabs, ConfirmDialog, GradeBadge
    │   ├── Navbar.tsx · Counter.tsx
    │   ├── charts.tsx           # Gauge, GradeBars, LineChart, HBars (animated SVG)
    │   ├── Tools.tsx            # What-if, Target GPA, Required marks
    │   └── Background3D.tsx     # React Three Fiber scene (lazy-loaded)
    └── pages/  Home · Gpa · Cgpa · Dashboard · Scale · About
```

## How the maths works

- **SGPA** = Σ(credit hours × grade points) ÷ total credit hours (credit-weighted, never a plain average).
- **CGPA** = (prev CGPA × prev credits + current quality points) ÷ (prev credits + current credits). Saved semesters contribute their quality points; semester GPAs are never averaged.
- **Marks → grade**: percentage rounded to the nearest integer, then matched against the editable boundaries (Grade Scale page).
- Grade points: A+/A 4.00, A- 3.67, B+ 3.33, B 3.00, B- 2.67, C+ 2.33, C 2.00, C- 1.67, D+ 1.33, D 1.00, F 0.00.

> The default percentage boundaries are a starting point. FAST courses can use different grading schemes —
> verify against your course outline and edit them on the Grade Scale page.

## Performance notes

- The 3D scene mounts after first paint, is lazy-loaded, capped at 13 low-poly meshes (7 on small screens), uses `dpr ≤ 1.5`, pauses to a static frame with `prefers-reduced-motion`, and is skipped entirely when WebGL is unavailable.
- Pages, three.js, framer-motion and jsPDF are split into separate chunks.
