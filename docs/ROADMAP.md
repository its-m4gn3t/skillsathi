# Skillsathi - Implementation Roadmap (Current Stack)

The pasted 12-week plan was written for Next.js 15, TypeScript, Prisma, PostgreSQL, Redis,
Cloudflare R2 and Stripe. This repo is different and works well as it is:

- Frontend: React 19 + Vite + Tailwind (`frontend/`)
- Backend: Express 5 + Mongoose + MongoDB (`backend/`)
- Money: integer points, `100 points = NPR 100`, append-only wallet ledger with idempotency keys
- Payments: Razorpay, plus eSewa and Khalti for Nepal
- Deploy: `npm run build` in `frontend`, then restart `skillsathi-api` and `skillsathi-web`

Do not rewrite the stack. Build the plan in slices on the current code.

## What exists

| Area | Status |
| --- | --- |
| RBAC (`Shishya`, `Guru`, `Admin`) and deny-by-default routes | Done |
| Wallet ledger, idempotent credits, point top-up via admin chat | Done |
| KYC field and approval gates | Done |
| AI tutor, Q&A, challenges, community, showcase | Done |
| Free classes and 10 security roadmaps | Done |
| Skillsathi Passport v1 (signed certificate hash, public verify page) | Done - this drop |
| eSewa ePay v2 and Khalti ePayment v2 adapters | Done - backend + wallet UI (needs live keys) |
| Jobs board with Passport-ranked applicants | Done - this drop |

## Slice 1 - Passport v1

- `Certificate.credentialHash` = HMAC-SHA256 of learner, skill, score and issue date.
  Secret: `PASSPORT_SIGNING_SECRET` (falls back to `JWT_SECRET`).
- `GET /api/certificates/verify/:hash` - public check.
- `GET /api/certificates/mine` - learner's list.
- Public page: `/verify/:hash`. Profile shows "My certificates".
- Old certificates get a hash the first time they are checked.

## Slice 2 - eSewa and Khalti

Backend (`backend/utils/nepalPayments.js`, `backend/controllers/nepalPaymentController.js`):

- eSewa: unique `transaction_uuid` per order, HMAC-SHA256 signature over
  `total_amount,transaction_uuid,product_code`, form fields stored in the order.
  Callback never trusts the redirect. It calls the status API and credits only on `COMPLETE`.
- Khalti: server-side initiate with `Authorization: key <secret>` and amount in paisa.
  Callback calls the lookup API and credits only on `Completed`, not refunded, same amount.
- Both reuse the wallet idempotency key `payment:<Payment._id>`, so a repeated callback
  never credits twice.
- Routes: `GET /api/payments/providers`, `POST /api/payments/esewa/initiate`,
  `GET /api/payments/esewa/callback`, `POST /api/payments/khalti/initiate`,
  `GET /api/payments/khalti/callback`.
- Wallet top-up sheet has a "Pay online" block when keys are configured.
  Admin chat top-up stays as it is.

Env vars to set before live payments:

```env
ESEWA_PRODUCT_CODE=
ESEWA_SECRET_KEY=
ESEWA_BASE_URL=https://rc-epay.esewa.com.np   # prod: https://epay.esewa.com.np
KHALTI_SECRET_KEY=
KHALTI_BASE_URL=https://dev.khalti.com/api/v2 # prod: https://khalti.com/api/v2
PASSPORT_SIGNING_SECRET=
```

Without keys the wallet shows "Online payment is not set up yet" and the admin chat still works.

## Slice 3 - Jobs board and Passport ranking

- Models: `Job`, `JobApplication` (one application per learner per job).
- `GET /api/jobs` (search + skill filter), `GET /api/jobs/:id`.
- `POST /api/jobs` and `PATCH /api/jobs/:id/close` - Guru or Admin.
- `POST /api/jobs/:id/apply` - Shishya.
- `GET /api/jobs/:id/applicants` - poster or Admin. Ranked by Passport score:
  matched job skills (from certificate skill titles) plus average certificate score.
- Pages: `/jobs` (list, search, post form for Guru/Admin, my applications for Shishya),
  `/jobs/:id` (details, apply form, ranked applicants for the poster).
- "Jobs" link added to the public and app navbars.

## Next slices (not built yet)

1. **Store money in paisa** - the ledger currently uses whole-point integers; add a paisa
   field for provider reconciliation if refunds are needed.
2. **Marketplace escrow** - add `Order` states and a pending balance bucket on `Wallet`.
   Reuse `PointTransaction` and idempotency keys.
3. **Creator studio** - upload syllabus to draft course modules. Use Cloudinary for media.
4. **AI cost guardrails** - per-user token quota in MongoDB (no Redis in this stack).
5. **Account recovery and public passport page** - user profile link that lists certificates.
6. **Streaming and live cohorts** - keep external meeting links; no transcoding pipeline yet.
