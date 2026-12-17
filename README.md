# Scheme Finder (`திட்ட தேடல்`)

Bilingual (English / Tamil) Tamil Nadu and Central government welfare scheme finder, household eligibility planner, document procurement guide, editable layered SVG/PNG poster studio, and admin dashboard.

---

## Run in VS Code (Windows / macOS / Linux)

### Prerequisites
- **Node.js 20 or newer** (Node 22+ recommended for `npm start`) — download from [nodejs.org](https://nodejs.org/).
- **Visual Studio Code** — install the recommended extensions when prompted (Tailwind CSS IntelliSense, ESLint, Prettier).

### 3-Step Quick Start
1. **Open the folder in VS Code** (`File → Open Folder...` and select this project).
2. **Open the VS Code terminal** (`Ctrl + \``) and install packages once:
   ```bash
   npm install
   ```
3. **Start the app**:
   ```bash
   npm run dev
   ```
   Or press **`F5`** (Chrome / Edge) or **`Ctrl + Shift + B`** inside VS Code.

   When you see `Scheme Finder running at http://localhost:3000`, `Ctrl + Click` the link to open the app in your browser.

### Optional Environment Variables (`.env`)
Everything works locally **without** creating a `.env` file (all 17 sample schemes, eligibility finder, compare, family planner, document guide, read-aloud, printing, and all 4 built-in poster templates + SVG/PNG export).

To enable **AI layered SVG poster generation (Nano Banana 3)** in Poster Studio:
1. Copy `.env.example` to `.env`.
2. Add your billing-enabled `GEMINI_API_KEY`.
3. Restart `npm run dev`.

### Available Scripts
| Command | Purpose |
| --- | --- |
| `npm run dev` | Run full-stack app (Express API + Vite frontend) on `http://localhost:3000` |
| `npm run dev:client` | Run Vite frontend only on port 3000 (no `/api` routes) |
| `npm run build` | Build production bundle into `dist/` |
| `npm start` | Serve built app using Node 22+ (`node server.ts`) |
| `npm run start:tsx` | Serve built app on Node 20 using `tsx` |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run lint:rules` | Validate `firestore.rules` with ESLint |
| `npm run clean` | Cross-platform delete of `dist/` |

### Firebase Auth & Firestore Locally
- `firebase-applet-config.json` is already configured.
- `localhost` is authorized by default in Firebase Auth so Google Sign-In works locally when online. If you run on a different port/domain, add it in Firebase Console → Authentication → Settings → Authorized domains.
- If you are offline, the 17 built-in schemes, Family Planner, Document Guide, Compare modal, Poster Studio, and print/copy exports continue to work locally.

---

## Key Features
- **Bilingual Scheme Finder (`/`)**: Check eligibility across 17 Tamil Nadu and Central schemes with exact exclusion reasons, **Almost Eligible (1 rule away)** highlights, sort options, card grid / list toggle, side-by-side **Compare (up to 3 schemes)**, interactive Have/Missing document checklists, keyboard shortcut **`/`** to search, **Print report**, and **Copy summary** for WhatsApp.
- **Scheme Detail Drawer**: Full eligibility rules, interactive checklist with readiness bar, numbered application steps, **Read aloud** (English & Tamil via browser speech synthesis), and **Copy details**.
- **Toolkit — Family Planner & Document Guide (`/toolkit`)**:
  - **Family Planner**: Add up to 6 household members (or load a sample 4-member Tamil Nadu family) to see all unique schemes your household unlocks, who qualifies for each, and print a family summary.
  - **Document Guide**: Step-by-step where to obtain each of the 10 documents in Tamil Nadu / India (TN e-Sevai, UIDAI, TNPDS, official portals, typical processing times), ranked by how many missing schemes each document unlocks.
  - **Official Helplines**: Quick copy directory for TN & Central toll-free numbers (`1100`, `1800-425-6000`, `104`, `14555`, `155261`, `181`, `14567`, etc.).
- **Poster Studio (`/studio`)**: 4 ready-made editable layered SVG designs (Heritage Arch, Classic Notice, Editorial Split, Bold Camp Flyer), 6 civic color palettes, live `<g>` layer toggle/reorder, live `<text>` editing, `.svg` import, **Export `.svg`**, **Export `.png` (2× high-res)**, cloud-saved drafts, and optional Nano Banana 3 layered SVG generation.
- **Saved Workspace (`/saved`)**: Synced eligibility profile, bookmarked scheme tracker (`Bookmarked → Preparing → Applied → Approved`), personal notes, and saved poster drafts.
- **Admin Dashboard (`/admin`, `/admin/login`)**: Invite-only Google Sign-In console to publish the 17 sample schemes to Firestore, add/edit/delete bilingual schemes, and manage admin access.

---

## தமிழில் விரைவு வழிகாட்டி (VS Code-இல் இயக்குவது எப்படி)
1. **Node.js (20 அல்லது அதற்கு மேல்)** மற்றும் **VS Code** நிறுவவும்.
2. VS Code-இல் இந்தக் கோப்புறையைத் திறக்கவும் (`File → Open Folder...`).
3. டெர்மினலைத் திறந்து (`Ctrl + \``) கீழ்க்கண்ட கட்டளைகளை இயக்கவும்:
   ```bash
   npm install
   npm run dev
   ```
4. உலாவியில் **`http://localhost:3000`** என்பதைத் திறக்கவும் (அல்லது VS Code-இல் `F5` அழுத்தவும்).
