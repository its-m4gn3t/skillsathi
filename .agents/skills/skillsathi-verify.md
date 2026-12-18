# SkillSathi Verify — Phase Gate Checklist

Run this checklist after every phase. Do not mark a phase done until every item passes.

## 1. Typecheck / Syntax
```bash
cd backend && node --check <changed-file>
```

## 2. RBAC `403` Checks
- `Guru`-only routes reject `Shishya` and `Admin`-less callers with `403`.
- `Shishya`-only routes (friend requests) reject `Guru` and `Admin` with `403`.
- Group moderation rejects anyone except `admin_guru_id` or platform `Admin` with `403`.
- Unapproved mentorship / unverified KYC returns `403` on tutor and call paths.

## 3. Idempotency & Ledger Checks
- `POST /api/ai/tutor/turn` with the same `Idempotency-Key` debits once.
- Q&A reward (+3 pts) credits once per unique content; duplicate hash does not double-credit.
- Daily cap blocks excess farming but still allows posting.
- Failed upstream AI call refunds and records `ai_refund`.
- `Wallet.balancePoints + bonusPoints` matches the sum of non-duplicate ledger deltas.

## 4. Tests
```bash
cd backend && NODE_OPTIONS="--require /tmp/shim_preload.js" node --test test/*.test.js
```
All tests must pass. Fix failures; never weaken assertions.

## 5. Lint & Build
```bash
cd frontend && npx eslint src/pages/<file>.jsx src/App.jsx
cd frontend && npm run build
```
Zero new errors or warnings in touched files.

## 6. Documentation
- Update `docs/PROGRESS.md` (done | partial | missing).
- Do not leave stubbed TODOs in security, RBAC, or billing paths.
