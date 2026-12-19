# SkillSathi — Agent Workspace Guide

This repository is the **SkillSathi – 2027** platform (Node/Express + MongoDB backend, React/Vite/Tailwind frontend).

## Team Roles
- **Architect** — owns `docs/V2_CONTRACTS.md`, `docs/PROGRESS.md`, cross-cutting design.
- **Backend & Ledger** — owns `backend/models`, `backend/controllers`, `backend/routes`, `backend/utils/wallet.js`, `backend/services`.
- **AI & Offline-Sync** — owns `backend/services/ai/*`, `frontend/src/service-worker.js`, offline outbox.
- **Frontend & UX** — owns `frontend/src/pages`, `frontend/src/components`, `frontend/src/services`.
- **QA & Security Reviewer** — owns `backend/test/*`, runs verification after each phase.

## Architecture Invariants
- **Pricing & Economy:** `100 points = NPR 100`. Store money internally as integer paisa.
  - `Freemium`: free signup & browse.
  - `Basic`: 100 bonus points (non-withdrawable).
  - Chat: 5 pts / message (atomic check + debit).
  - Live calls: 100 pts / minute (hold-and-settle escrow, disconnect reconciliation).
  - Valid Tech Q&A: +3 pts into non-withdrawable `bonus_points` (content-hash dedup + min length + daily cap).
- **Append-Only Ledger:** Never mutate balances blindly. `Wallet` tracks `balancePoints` (purchased) and `bonusPoints` (non-withdrawable). Every movement is a `PointTransaction` with a unique sparse `idempotencyKey`. `qa_reward` credits use bucket `bonus_points`.
- **Trust, RBAC & Approval Gates:**
  - Deny-by-default RBAC (`Guru`, `Shishya`, `Admin`); unauthorized access returns `403`.
  - `Mentorship.status === 'approved'` is required before Guru–Shishya AI tutor turns.
  - `kyc_status === 'verified'` is required for paid calls and Guru payouts.
  - Friend requests (`POST /api/community/friends/request`) are **`Shishya`-only** (`403` otherwise).
  - Every group chatroom **must** have a `Guru` (`admin_guru_id`) as admin with exclusive moderation rights.
- **Security & Payment Hygiene:** Never trust browser redirect URLs as proof of payment. Never log raw KYC IDs, tokens, or secrets. Treat all Tutor AI user/doc inputs as untrusted data.
- **Online + Offline Integrity:** Server is the sole authority for wallet balances, KYC, and approvals. Offline writes queue with client-generated UUID `idempotency_key` values.

## Execution Order
1. Workspace setup & audit
2. Landing, Auth, RBAC & capability flags
3. Database core, ledger & payment verification
4. KYC engine, approval gate & tutor profile UI
5. Metered chat & live calls
6. Customer attraction, challenges & community engine
7. Tutor AI engine & Guru Copilot
8. Offline-first hybrid mode
9. Interactive `/guide`, feature flags, observability & prod hardening

## Conventions
- Backend is CommonJS (`"type": "commonjs"`); frontend is ESM/Vite.
- 2-space indent, semicolons, no unused imports/variables.
- Verify: `node --check <file>` for backend; `npx eslint <files>` and `npm run build` for frontend.
- Do not commit secrets. Use `.env.example` placeholders only.
