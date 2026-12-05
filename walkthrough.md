# LUMEN Security & Deployment Walkthrough

# Security Summary

**Reviewed Files**: 36  
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Missing Rate Limiting | `server.ts` | 114–166 | API endpoints accepted unlimited requests per IP, exposing AI chat, coupon checks, and checkout endpoints to automated abuse or cost spikes. | High | Fixed | Added memory-bounded sliding-window rate limiters (`120/min` general `/api/*`, `25/min` strict on AI, coupons, orders, payments, users) returning `429` and `Retry-After`. |
| Permissive / Unconfigured CORS | `server.ts` | 26–111 | Cross-origin requests lacked an explicit origin allowlist and `Cache-Control: no-store` headers on sensitive endpoints. | Medium | Fixed | Added strict origin validation (`APP_URL`, `VERCEL_URL`, `ALLOWED_ORIGINS`, same-host), blocked disallowed cross-origin requests with `403`, handled `OPTIONS`, and marked sensitive routes `no-store`. |
| Security Headers & Debug Logging | `server.ts`, `src/middleware/auth.ts`, `src/db/index.ts` | 63–72, 52, 24 | Missing `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `X-DNS-Prefetch-Control`, and HSTS headers; raw exception objects were logged on auth/API errors. | Medium | Fixed | Enforced production mode (`app.set('env', ...)`), added HTTP security headers compatible with embedded previews and Google Sign-In popups, tightened JSON limit to `256kb`, and sanitized error logs to message-only strings. |
| Protocol-Relative Link Handling | `src/components/ai/LumenAssistant.tsx` | 40 | Assistant markdown link parser matched any `/...` path, which could match protocol-relative `//domain` URLs if generated. | Medium | Fixed | Tightened regex to `/\[([^\]]+)\]\((\/(?!\/)[^\s)]+)\)/g` so only single-slash internal app routes render as `<Link>` elements. |
| Silent Missing API Key Fallback | `src/services/aiService.ts`, `src/components/ai/LumenAssistant.tsx`, `src/pages/AdminPage.tsx` | 68–86, 145–152, 284 | When `GEMINI_API_KEY` was missing on the server, the UI silently switched to templates without informing the user or admin. | Low | Fixed | Surfaced `GEMINI_KEY_UNCONFIGURED` (`503`) explicitly in the Lumen Assistant alert banner and Admin toast while preserving catalog fallback. |
| Authentication & Session Trust | `src/middleware/auth.ts`, `src/db/users.ts`, `src/pages/AuthPages.tsx` | 24–65 | Client-side password/session mocks were replaced across the store with verified authentication. | High | Fixed | Enforced Firebase Google Sign-In (`verifyIdToken`) on the server, removed password fields from schemas/seed data, and verified roles (`customer`/`admin`) and blocked status exclusively from PostgreSQL. |
| Server-Side Totals & Stock | `src/db/storeRepo.ts`, `server.ts` | 851–1177 | Order pricing, GST, coupons, and inventory required transactional backend verification. | High | Fixed | Computed variant prices, 18% GST, shipping fees, coupon eligibility, and atomic stock updates inside PostgreSQL transactions. |
| Image URL & Query Sanitization | `server.ts`, `src/lib/format.ts`, `src/pages/ShopPage.tsx`, `src/pages/AdminPage.tsx` | 228–234, 169–182, 22–45 | Malformed query parameters (`NaN` page/price) and unsafe image schemes (`javascript:` / traversal) needed strict guards. | Medium | Fixed | Enforced `isSafeImageUrl()` in Zod schemas, `ProductImage`, and `AdminPage`, and clamped numeric URL params safely. |
| Outdated Dependencies | `package.json` | 15–47 | `vite`, `tsx`, and direct `esbuild` were slightly behind latest patches (`bun audit` also noted transitive advisories in `firebase`/`drizzle-kit`). | Low | Fixed | Upgraded `vite`, `tsx`, and `esbuild` to latest releases (`8.4.1`, `4.23.15`, `0.28.2`). |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Environment Variables | `server.ts`, `.env.example`, `.gitignore` | `GEMINI_API_KEY` and PostgreSQL credentials (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`) remain strictly server-side in `process.env` (never `VITE_*`); `.env` and `.env.*` are gitignored while `.env.example` documents required keys. |
| Database Security & Queries | `src/db/index.ts`, `src/db/storeRepo.ts` | Uses parameterized Drizzle ORM queries, 15s statement timeouts, connection pool limits, and optional `SQL_SSL=true` TLS verification for hosted Postgres/Vercel deployments. |
| Password & Auth Hygiene | `src/lib/firebase.ts`, `src/middleware/auth.ts` | Uses Firebase Google Sign-In with in-memory ID tokens (`getIdToken()`); zero plaintext passwords or weak hashes are stored in PostgreSQL or `localStorage`. |
| Form Validation & XSS Defense | `server.ts`, `src/lib/format.ts`, `src/components/ai/LumenAssistant.tsx` | All forms and API mutations validate inputs with Zod, sanitize text via `sanitizeText`, and render user/AI content using safe React bindings without `dangerouslySetInnerHTML`. |
| Vercel & VS Code Readiness | `vercel.json`, `api/index.ts`, `README.md`, `package.json` | Provides `dev`, `build`, `preview`, `start`, and `lint` scripts plus SPA + `/api/*` serverless routing via `vercel.json` and `/api/index.ts`. |

---

## PoC Verification

### 1. Disallowed Cross-Origin CORS Rejection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Origin Access Control |
| Impact | Medium |
| Affected File | `server.ts:76–111` |
| Test Scenario | `curl -i -X POST -H "Origin: https://untrusted.example" http://localhost:3000/api/coupons/validate` |

#### How It Was Fixed
Added an origin allowlist check on `/api/*` validating against `APP_URL`, `VERCEL_URL`, `ALLOWED_ORIGINS`, and the request `Host` header without wildcard `*`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `Origin: https://untrusted.example` hits `/api` middleware (`server.ts:77`) | Origin parsed |
| 2 | `isOriginAllowed(origin, host)` (`server.ts:52–61`) returns `false` | Blocked before route execution |
| 3 | Server responds immediately (`server.ts:82`) | **HTTP 403 `Origin not allowed by CORS policy.`** |

#### Conclusion
**Fix Verified** — Disallowed third-party origins cannot make cross-origin API calls or read authenticated responses.

---

### 2. Rate Limiting on Sensitive API Endpoints
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing API Rate Limiting |
| Impact | High |
| Affected File | `server.ts:114–166` |
| Test Scenario | Sending >25 consecutive requests within 60s to `/api/coupons/validate` or `/api/ai/chat` |

#### How It Was Fixed
Added memory-bounded sliding-window rate limiters (`120/min` on `/api/*`, `25/min` on AI, coupon, order, payment, and user endpoints) with automatic bucket cleanup.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Requests 1–25 increment IP bucket (`server.ts:137`) | Allowed with `X-RateLimit-Remaining` header |
| 2 | Request 26 exceeds `max: 25` (`server.ts:141`) | Limit exceeded |
| 3 | Middleware emits `Retry-After` and terminates request (`server.ts:142–144`) | **HTTP 429 `Too many requests.`** |

#### Conclusion
**Fix Verified** — Automated bursts against AI, checkout, and coupon routes are throttled before reaching backend handlers or external APIs.

---

### 3. Protected Admin & Customer Routes Enforcement
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing / Bypassable Auth & Role Checks |
| Impact | High |
| Affected File | `src/middleware/auth.ts:24–65` |
| Test Scenario | Unauthenticated requests to `/api/users/me`, `/api/users`, `/api/orders`, `/api/coupons`, `/api/admin/logs`, `/api/ai/generate-description` |

#### How It Was Fixed
Every private and admin endpoint executes `requireAuth` (verifying Firebase ID tokens via `adminAuth.verifyIdToken`) and admin routes chain `requireAdmin` (verifying `role === 'admin'` in PostgreSQL).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request reaches `requireAuth` (`src/middleware/auth.ts:24`) without `Bearer <token>` | Missing header detected |
| 2 | Middleware aborts request at `src/middleware/auth.ts:27` | **HTTP 401 `Unauthorized: Missing authentication token.`** |

#### Conclusion
**Fix Verified** — Unauthenticated callers cannot access customer records, orders, or admin mutations.

---

### 4. SQL Parameterization, Input Sanitization & Safe Link Rendering
#### Summary
| Field | Value |
|---|---|
| Issue Type | Injection / Cross-Site Scripting Resilience |
| Impact | High |
| Affected File | `server.ts:551–626`, `src/db/storeRepo.ts`, `src/components/ai/LumenAssistant.tsx:40` |
| Test Scenario | `GET /api/products/query?search=%27%20OR%20%271%27%3D%271&page=abc&maxPrice=xyz` and `//evil.example` markdown link check |

#### How It Was Fixed
Database operations use parameterized Drizzle ORM queries, numeric query params are clamped, text inputs pass through `sanitizeText`, and Assistant markdown links strictly require single-slash internal paths (`/(?!\/)...`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malformed query arrives at `/api/products/query` (`server.ts:546`) | Parameters normalized |
| 2 | `rawPage` / `maxPrice` fail finite checks (`server.ts:615`), defaulting safely to page `1` | Safe bounds applied |
| 3 | Response returns cleanly (`server.ts:620`) | **HTTP 200 `{ total: 0, page: 1 }`, zero DB errors** |

#### Conclusion
**Fix Verified** — Injection strings, malformed JSON/query params, and unsafe URL schemes are rejected or neutralized cleanly.
