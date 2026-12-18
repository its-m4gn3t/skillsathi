# Skillsathi — Security Audit Summary Report & Attack Surface Map

**Date:** 18 Dec 2026
**Scope:** backend (~5k LOC), frontend SPA, env/config, auth/RBAC, payments/wallet, bookings/reviews/certificates, chat/calls, uploads, search.
**Method:** read-only static review + dynamic verification on the local backend (`:5000`) running the same code with production-like env (`NODE_ENV=production`, `ALLOW_MOCK_PAYMENTS=true`) against the local `skillsathi` MongoDB test database.

> The public site `https://magnetis.online` returned **Cloudflare 530** during the audit, so live verification was performed against the local instance. Findings verified there are marked **✅**, code-only findings **📄**, and deployment-dependent ones **⚠**.

---

## 1. Executive summary

**26 findings: 4 Critical, 3 High, 10 Medium, 9 Low.**

The application has a solid structural base — explicit CORS allowlist, owner checks on most CRUD endpoints, bcrypt password storage, socket room isolation, no committed secrets, and no XSS sinks in app code. The critical risk comes from **configuration and a few unguarded endpoints**, which together produce four practical attack chains:

| Chain | Path | Impact |
|---|---|---|
| **A — Identity takeover** | Placeholder JWT secret (S-01) → forge Admin token → all `admin:*` permissions | Full user/permission/wallet/settings control, impersonation, socket auth |
| **B — Free money** | Mock payments enabled (S-02) or conditional webhook fail-open (S-07) → mark a payment paid with `mock_signature` / unsigned event | Unlimited wallet points, paid plans, confirmed bookings |
| **C — Fake proof of service** | `verify-payment/:id` (S-03) + certificate forgery (S-04) | Bookings marked Paid without payment; unlimited certificates for any user/skill |
| **D — Amplification** | X-Forwarded-For rate-limit bypass (S-05) → unlimited login attempts and unbounded uploads/search | Credential stuffing, DoS, abuse of all other endpoints |

**Immediate actions:** rotate the JWT secret, disable mock fulfillment in production, delete the `verify-payment/:id` route, fail closed on webhook signature, and fix proxy/rate-limit configuration. Details in `SECURITY_REMEDIATION_PLAN.md`.

---

## 2. Attack surface map

```mermaid
flowchart LR
  subgraph Public["Unauthenticated entry points"]
    A1["GET /api/skills, /skills/nearby"]
    A2["GET /api/users/:id"]
    A3["POST /api/auth/login, /register"]
    A4["POST /api/payments/webhook"]
  end

  subgraph Auth["Authenticated entry points (JWT)"]
    B1["POST /api/payments/order, /verify"]
    B2["POST /api/bookings/verify-payment/:id"]
    B3["POST /api/certificates/issue"]
    B4["Socket.IO events"]
    B5["POST /api/skills (multipart upload)"]
    B6["GET/PATCH /api/admin/*"]
    B7["GET /api/wallet, /billing/me, /messages/*"]
  end

  subgraph Assets["Protected assets"]
    C1["Admin permissions<br/>settings, user edits"]
    C2["Wallet points<br/>plans, booking revenue"]
    C3["User identity<br/>exact GPS, email, role"]
    C4["Private conversations<br/>and call sessions"]
    C5["DB, filesystem,<br/>process availability"]
  end

  A3 -->|"S-01, S-05, S-09"| C1
  A4 -->|"S-07 (conditional)"| C2
  A2 -->|"S-08"| C3
  A1 -->|"S-13, S-22"| C5
  B1 -->|"S-02, S-15, S-16"| C2
  B2 -->|"S-03"| C2
  B3 -->|"S-04"| C4
  B4 -->|"S-11, S-12, S-18, S-20, S-21, S-19"| C4
  B5 -->|"S-06, S-26"| C5
  B6 -->|"S-10 (post-demotion)"| C1
  B7 -->|"S-08, S-19, S-23"| C3
```

### Trust-boundary view

```mermaid
flowchart TB
  Client["Browser SPA (Vite)"] -->|"Bearer token from localStorage (S-09)"| API
  Client -->|"WebSocket auth.token"| Socket
  Other["Any HTTP client"] -->|"XFF spoof (S-05)"| API
  PSP["Razorpay (not configured)"] -.->|"webhook (S-07)"| API
  API["Express API :5000"] --> Mongo[("MongoDB skillsathi")]
  API --> Uploads[("Local temp files (S-06)")]
  API --> Secrets[("Env: JWT secret (S-01),<br/>mock flag (S-02), TURN (S-19)")]
  Socket --> Mongo
  Admin["Forged Admin JWT"] -->|"S-01"| API
```

---

## 3. Findings → code map

| ID | Severity | Component | Entry point | File:line | Status | Wave |
|---|---|---|---|---|---|---|
| S-01 | 🔴 Critical | Auth / JWT | `Authorization` header, socket handshake | `authController.js:5-9`, `middlewares/auth.js:23`, `utils/socket.js:167`, `.env:2` | ✅ | 0 |
| S-02 | 🔴 Critical | Payments | `/api/payments/points/order`, `/verify` | `utils/payments.js:10-12,81-85`, `.env.production:7` | ✅ | 0 |
| S-03 | 🔴 Critical | Bookings | `/api/bookings/verify-payment/:id` | `routes/bookingRoutes.js:19`, `bookingController.js:240-253` | 📄 | 0 |
| S-04 | 🔴 Critical | Certificates | `/api/certificates/issue` | `certificateController.js:5-21` | 📄 | 0 |
| S-05 | 🟠 High | Rate limiting | all HTTP routes | `app.js:25,40`, `middlewares/rateLimiter.js:3-9` | ✅ | 0 |
| S-06 | 🟠 High | Uploads | `/api/skills` multipart | `config/cloudinary.js:12-18`, `skillController.js:259` | 📄 | 1 |
| S-07 | 🟠 High | Payments | `/api/payments/webhook` | `utils/payments.js:97-101`, `paymentController.js:424-451` | ⚠ | 0 |
| S-08 | 🟡 Medium | Profile privacy | `/api/users/:id` | `userRoutes.js:15`, `userController.js:131-133` | ✅ | 1 |
| S-09 | 🟡 Medium | Session | login response, client storage | `authController.js:56-60,91-95`, `authStore.js:56`, `api.js:17` | 📄 | 1 |
| S-10 | 🟡 Medium | RBAC | admin user update | `adminController.js:378-397`, `utils/access.js:7-15` | 📄 | 1 |
| S-11 | 🟡 Medium | Realtime | `send_message`, `call:start`, `typing` | `utils/socket.js:187-232` | 📄 | 2 |
| S-12 | 🟡 Medium | Calls | `call:offer/answer/ice` | `utils/socket.js:364-381`, `callStore.js:81-123` | 📄 | 2 |
| S-13 | 🟡 Medium | Search | `/api/skills`, `/skills/nearby` | `skillController.js:77-138` | 📄 | 2 |
| S-14 | 🟡 Medium | Bookings/workshops | `POST /bookings`, `/workshops/:id/join` | `bookingController.js:96-128`, `workshopController.js:147-156` | 📄 | 2 |
| S-15 | 🟡 Medium | Plans | `/api/payments/subscription/order` | `paymentController.js:162,255` | 📄 | 2 |
| S-16 | 🟡 Medium | Subscriptions | verify + webhook fulfillment | `paymentController.js:263-276` | 📄 | 2 |
| S-17 | 🟡 Medium | Reviews | `/api/bookings/:id/status`, `/reviews` | `bookingController.js:207-228`, `reviewController.js:70-82` | 📄 | 2 |
| S-18 | 🟢 Low | Messaging | `mark_read` REST + socket | `messageController.js:145-152`, `socket.js:219-227` | 📄 | 2 |
| S-19 | 🟢 Low | Calls | `/api/calls/ice-servers` | `callController.js:4-14` | 📄 | 3 |
| S-20 | 🟢 Low | Realtime | malformed socket payloads | `utils/socket.js:189,219,240,366` | 📄 | 2 |
| S-21 | 🟢 Low | Realtime | WS upgrade origin | `utils/socket.js:152-159` | ⚠ | 2 |
| S-22 | 🟢 Low | Search | geo/radius query params | `skillController.js:10-18,71-75` | 📄 | 2 |
| S-23 | 🟢 Low | Errors | any thrown error | `middlewares/errorHandler.js:8` | 📄 | 3 |
| S-24 | 🟢 Low | Session | JWT vs cookie lifetime | `authController.js:7,11-18` | 📄 | 3 |
| S-25 | 🟢 Low | Payments | duplicate webhook route | `app.js:42` vs `paymentRoutes.js:18` | 📄 | 3 |
| S-26 | 🟢 Low | Uploads | JSON `media` field | `skillController.js:259` | 📄 | 1 |

---

## 4. Risk matrix

| Impact \ Likelihood | Low | Medium | High |
|---|---|---|---|
| **Critical** | — | S-01, S-02 | S-03, S-04 |
| **High** | S-07 | S-05, S-06 | — |
| **Medium** | S-15, S-16, S-17 | S-08, S-09, S-10, S-12, S-13, S-14 | S-11 |
| **Low** | S-19, S-21, S-23, S-24, S-25 | S-18, S-20, S-22, S-26 | — |

---

## 5. Verification evidence (local instance)

| Test | Result |
|---|---|
| Forged Admin token using placeholder secret → `GET /api/admin/stats`, `/api/admin/users` | **200 OK** — 4 users, emails, roles, locations disclosed |
| Create ₹100 mock order → `POST /api/payments/verify` with `signature:"mock_signature"` | **200 OK**, `signatureVerified:true`, wallet **16 → 116 points** (reverted after test) |
| 8 login attempts with rotating `X-Forwarded-For` headers | Every response had `RateLimit-Remaining: 99` — limiter fully bypassed |
| `GET /api/users/<guru-id>` unauthenticated | Exact GPS `[80.9462, 26.8462]` + street address returned |
| Unsigned `POST /api/payments/webhook` with `NODE_ENV=production` | **400 Invalid webhook signature** — fail-open only applies when `NODE_ENV` is unset/development |
| `JWT alg:none`, NoSQL operator login, role self-registration, CORS evil origin | All rejected |
| `GET /api/admin/*` as Guru/Shishya, message/call IDOR, skill/workshop owner checks | All correctly rejected |

**Cleanup:** test payment and point-transaction records deleted; guru wallet restored to 16; no repository files modified by testing.

---

## 6. Remediation wave map

| Wave | Findings | Theme |
|---|---|---|
| **0 — Hotfix** | S-01…S-05, S-07 | Secret rotation + startup guard, mock/webhook fail-closed, delete bypass route, certificate binding, proxy/rate-limit fix |
| **1 — Hardening** | S-06, S-08, S-09, S-10, S-26 | Cloudinary uploads, location privacy, session lifecycle, permission hygiene |
| **2 — Logic & realtime** | S-11…S-18, S-20…S-22 | Socket throttling + call binding, DB-side pagination, atomic booking/subscription updates, review integrity, plan audience |
| **3 — Cleanup** | S-19, S-23…S-25 | TURN credentials, error messages, lifetime alignment, dead code |

Full file-by-file instructions: `SECURITY_REMEDIATION_PLAN.md`.

---

## 7. Positive controls confirmed

- All `/api/admin/*` routes gated by `protect` + `requirePermission`; Admin-only permissions granted only to Admin role.
- Owner checks on skill/workshop/booking edit/delete and review creation; review `booking` field unique.
- No mass assignment of `guru`, `role`, `permissions`, `rating`, or `totalAmount`; prices recomputed server-side.
- Socket auth verifies JWT, rejects suspended users, binds rooms to the authenticated `userId`; no client-callable room join.
- Message/call IDOR checks use shared-booking/participant validation.
- CORS uses an explicit allowlist; Helmet applied; bcrypt with `select:false`; password omitted from JSON.
- No `dangerouslySetInnerHTML`, `eval`, or token-in-URL in app code; service worker does not cache API/auth responses.
- Env files are gitignored; only `.env.example` is tracked; no secrets in frontend `VITE_*` values.
- Wallet credits use `idempotencyKey`; balances are debited with atomic conditional updates.

---

## 8. Next actions

1. Ship Wave 0 as a coordinated deploy; rotate secrets and force re-login.
2. Re-run the verification checklist from the remediation plan.
3. Backfill data: invalidate forged certificates, clear `permissions:['*']` on non-admins, audit payments flagged `signatureVerified` without a real Razorpay transaction.
4. Add automated regression tests for JWT verification, payment status transitions, rate limiting, and RBAC before starting Wave 1.
