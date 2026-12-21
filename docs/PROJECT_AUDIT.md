# SkillSathi — Project Audit

Date: 2026-12-22

## 1. Repository overview
- Backend: Node.js + Express + MongoDB (CommonJS).
- Frontend: React + Vite + Tailwind (ESM).
- Realtime: Socket.IO (chat, calls).
- Payments: Razorpay, eSewa, Khalti.
- PWA: service worker, manifest, offline page.

## 2. Existing features (verified by tests/build)
- Auth, RBAC, permissions: working.
- Skill marketplace, search, guru profiles: working.
- Bookings, reviews, workshops: working.
- Points wallet with append-only ledger: working.
- Chat and WebRTC calls: working.
- AI tutor with metering/refund: partial (text done; voice billing missing).
- Free classes, Tech Q&A (+3 bonus points): working.
- Challenges, showcase: working.
- Community: friend requests (Shishya-only), group chatrooms (Guru admin): working.
- Admin console: users, skills, sessions, payments, plans, settings, audit, top-up by UID, mint, notifications: working.
- Attendance calendar and learning streak: working.
- PWA: working.

## 3. Known gaps
- AI voice billing (hold-and-settle 100 pts/min) missing.
- Group chat realtime delivery not wired.
- `.env.example` at repo root only; deploy target env unclear.
- Some frontend bundles large (>500 kB).

## 4. Test status
- Backend: `npm test` → 19/19 pass.
- Frontend: `npm run lint` → clean; `npm run build` → success.

## 5. Security notes
- RBAC deny-by-default; admin-only points via requireAdmin.
- Payment verification server-side.
- No raw secrets in code (env-based).
- VAPT not yet performed (staging required).

## 6. Deployment
- VPS steps documented in README.md.
- Backend: `node server.js` or PM2.
- Frontend: `npm run build`, serve `dist`.
- DB seed: `node scripts/seedV2.js`.
