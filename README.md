# LUMEN — Lifestyle & Precision Electronics Storefront

Full-stack e-commerce storefront and admin console built with **React 19 + TypeScript + Vite**, **Tailwind CSS**, **Express**, **Drizzle ORM (PostgreSQL)**, **Firebase Authentication (Google Sign-In)**, and **Gemini AI (`@google/genai`)**.

---

## 1. Local Setup in VS Code

### Prerequisites
- **Node.js** 20+ and **npm**
- A **PostgreSQL** database (Cloud SQL, Neon, Supabase, or local Postgres)
- A **Gemini API key** from Google AI Studio

### Install & Configure
1. Open this folder in **VS Code**.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the project root by copying `.env.example`:
   ```bash
   cp .env.example .env
   ```
4. Fill in your environment variables in `.env`:
   - `GEMINI_API_KEY` — Your server-side Gemini API key (**kept on the server**; never prefix with `VITE_`).
   - `ADMIN_EMAIL` — Google account email granted administrator access to `/admin`.
   - `SQL_HOST`, `SQL_PORT`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_SSL` — PostgreSQL connection details.
   - `APP_URL` — `http://localhost:3000` locally (or your production domain).
   - `ALLOWED_ORIGINS` — Optional comma-separated list of additional allowed CORS origins.
5. Push the Drizzle database schema (first-time setup):
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```
6. Start the local full-stack development server (Express API + Vite frontend on port `3000`):
   ```bash
   npm run dev
   ```
   Open **http://localhost:3000** in your browser.

### Available Scripts
- `npm run dev` — Starts Express + Vite middleware on port `3000`
- `npm run build` — Builds the Vite production bundle into `dist/`
- `npm run preview` — Previews the static `dist/` Vite build locally
- `npm run start` — Starts the production Express server (`tsx server.ts`)
- `npm run lint` — Runs TypeScript type checking (`tsc --noEmit`)

---

## 2. Deploying to Vercel

1. Push your repository to GitHub/GitLab/Bitbucket (confirm `.env` is ignored and only `.env.example` is committed).
2. Import the project in the **Vercel Dashboard** with these settings (preconfigured in `vercel.json`):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add the following **Environment Variables** in **Vercel → Project Settings → Environment Variables**:
   - `GEMINI_API_KEY` *(required for live Lumen Assistant chat & AI copy generation)*
   - `ADMIN_EMAIL` *(email address allowed to access `/admin`)*
   - `SQL_HOST`, `SQL_PORT`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_SSL` (`true` for hosted TLS Postgres)
   - `APP_URL` *(your Vercel deployment URL, e.g. `https://your-app.vercel.app`)*
   - `ALLOWED_ORIGINS` *(optional extra origins, comma-separated)*
4. Deploy. `vercel.json` routes `/api/*` requests to `/api/index.ts` (Express serverless handler) and rewrites all other paths to `/index.html` for React Router.

> **Security Note on `GEMINI_API_KEY`:** The Gemini key is intentionally read only on the server (`process.env.GEMINI_API_KEY` inside `/server.ts`) rather than `VITE_GEMINI_API_KEY` so the secret key is never bundled into public browser JavaScript. If `GEMINI_API_KEY` is missing, the UI displays a clear configuration alert while keeping catalog-grounded fallback active.
