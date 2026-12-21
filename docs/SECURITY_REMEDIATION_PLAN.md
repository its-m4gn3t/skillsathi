# Skillsathi — Security Remediation Plan

Companion to `SECURITY_AUDIT_SUMMARY.md`. This is a file-by-file implementation guide, ordered so hotfixes ship first. No code changes are included in this documentation commit.

---

## Wave 0 — Hotfixes (ship immediately)

### 0.1 Rotate the JWT secret and add a startup guard
**Files:** `backend/.env`, `backend/.env.production`, `backend/server.js`, `backend/controllers/authController.js:5-18`, `backend/middlewares/auth.js:22-38`, `backend/utils/socket.js:161-176`

1. Generate a new secret: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`.
2. Remove `JWT_SECRET` from both env files; inject it only through the deployment secret store/CI env. Never keep the placeholder value in a deploy config.
3. Add `backend/config/jwt.js`:
   - `getSecret()` throws at startup if the value is missing, `<32` bytes, or matches a known placeholder list.
   - Export shared sign/verify options: `{ algorithm:'HS256', issuer:'skillsathi', audience:'skillsathi-web', expiresIn: process.env.JWT_EXPIRES_IN || '1d' }`.
4. Call `getSecret()` in `server.js` before `listen()` so bad config fails fast.
5. Use the shared options in `generateToken()` (`authController.js:5-9`), `protect()` (`auth.js:23`), and the Socket.IO middleware (`socket.js:167`) — `jwt.verify(token, secret, { algorithms:['HS256'], issuer, audience })`.
6. Derive `setTokenCookie`'s `maxAge` from the same configured expiry (currently 24h cookie vs 7d token — `authController.js:7,16`).

**Data impact:** rotation invalidates every existing token; users must log in again. Coordinate as a single deploy.

**Verify:** forging a token with the old placeholder secret → `GET /api/auth/me` returns 401; server refuses to start with a placeholder secret.

---

### 0.2 Close mock payments and webhook forgery
**Files:** `backend/utils/payments.js:10-12,76-113`, `backend/.env.production:7`, `backend/controllers/paymentController.js:356-466`, `backend/routes/paymentRoutes.js:18`, `backend/app.js:42`

1. Delete `ALLOW_MOCK_PAYMENTS=true` from `.env.production`.
2. Change `isMockPaymentsAllowed()` to require an explicit non-production mode:
   `process.env.NODE_ENV === 'test' || (process.env.NODE_ENV === 'development' && process.env.ALLOW_MOCK_PAYMENTS === 'true')`.
3. In `verifyRazorpaySignature()`, return `false` for `mock_order_*` whenever `NODE_ENV === 'production'`, independent of the flag.
4. In `verifyWebhookSignature()`, replace the fail-open branch with `if (!secret) return false;`.
5. Make the status transition atomic: `Payment.findOneAndUpdate({ _id:payment._id, status:'created' }, { $set:{ status:'paid', providerPaymentId, signatureVerified:true } }, { new:true })` in **both** `verifyPayment()` and `webhookHandler()`; only call `fulfillPayment()` if that update returned a document.
6. Persist `signatureVerified:true` only when an HMAC actually verified; mark mock payments with a distinct `mock:true` flag instead.
7. Remove the duplicate webhook registration from `paymentRoutes.js:18`; keep the app-level raw-body handler at `app.js:42`. Fail startup if Razorpay keys/webhook secret are absent in production.

**Verify:** `POST /api/payments/points/order` in production mode → 503; unsigned `POST /api/payments/webhook` → 400; concurrent double verify credits points once.

---

### 0.3 Remove the booking payment-bypass route
**Files:** `backend/routes/bookingRoutes.js:9,19`, `backend/controllers/bookingController.js:240-257`

Delete `router.post('/verify-payment/:id', ...)` and `verifyPaymentAndUpdateBooking()`. The frontend already uses `/api/payments/verify` (`frontend/src/services/bookings.js:38-40`, `Dashboard.jsx:142`, `Booking.jsx:130`), so no client change is needed. Only `confirmBookingPayment()`—reached after signature/webhook verification—may set `paymentStatus:'Paid'`.

**Verify:** `POST /api/bookings/verify-payment/<id>` → 404.

---

### 0.4 Bind certificates to completed bookings
**Files:** `backend/controllers/certificateController.js:5-21`, `backend/models/Certificate.js`, `backend/routes/certificateRoutes.js:7`

1. Accept `bookingId` instead of free-form `shishya`/`skill`/`workshop`.
2. Load the booking; require `booking.guru === req.user._id`, `booking.status === 'Completed'`, and valid `shishya`/`skill`. Derive all fields from the booking.
3. Add a unique index on `booking` (or `shishya + skill`); return 409 on duplicates.
4. Generate a real PDF instead of the hardcoded demo URL; add `GET /api/certificates/verify/:code`.
5. Audit existing certificates — treat ones without a matching completed booking as invalid.

**Verify:** Guru posting arbitrary IDs → 400; issuing for another Guru's booking → 403.

---

### 0.5 Fix rate limiting and proxy trust
**Files:** `backend/app.js:25,40`, `backend/middlewares/rateLimiter.js`, new `backend/middlewares/authLimiter.js`

1. Replace `app.set('trust proxy', 1)` with the exact trusted hop count or CIDR for your deployment. If behind Cloudflare, ensure it overwrites `X-Forwarded-For` and only trust Cloudflare IPs.
2. Keep the global limiter; add dedicated limiters for `/api/auth/login` and `/register`: ~10 per 15 min per IP **plus** a per-email key, with progressive backoff/lockout and failure audit logging.
3. Raise the password policy from 6 to ≥12 characters (`authController.js:28`).

**Verify:** 10 login attempts with rotating `X-Forwarded-For` headers → `RateLimit-Remaining` decreases and eventually 429; repeated failures on one account lock out.

---

## Wave 1 — High/Medium hardening

### 1.1 Upload pipeline
**Files:** `backend/config/cloudinary.js:12-18`, `backend/routes/skillRoutes.js:22,27`, `backend/controllers/skillController.js:259,335-337`

- Replace `multer.diskStorage` with `multer-storage-cloudinary` (installed) or stream via `cloudinary.uploader.upload_stream` with `resource_type:'image'`, `allowedFormats:['jpg','jpeg','png','webp']`, `limits:{ fileSize:5*1024*1024, files:5 }`.
- Verify magic bytes, not just extensions.
- Persist only `secure_url`, never `file.path`; reject `req.body.media` entirely in JSON requests.
- Delete temp files on error; clean up existing stray uploads.

### 1.2 Profile location privacy
**Files:** `backend/routes/userRoutes.js:15`, `backend/controllers/userController.js:123-150`

- Add `protect` to `GET /api/users/:id`, or keep public but strip `location`/`address`.
- Return exact location only to the owner or a user with an active/completed booking; round coordinates and omit free-text address otherwise.
- Consider removing exact coordinates from public skill payloads and returning distance buckets instead.

### 1.3 Session lifecycle
**Files:** `backend/routes/authRoutes.js`, `backend/controllers/authController.js`, `frontend/src/store/authStore.js:56,88`, `frontend/src/utils/api.js:17`, `frontend/src/hooks/useSocket.js:37`

- Stop returning the raw JWT in login/register JSON bodies; rely on the httpOnly cookie. If native clients need a bearer token, use a separate scoped flow.
- Move the frontend token to memory only; let the cookie authenticate HTTP and socket requests.
- Add `POST /api/auth/logout` that clears the cookie and increments `tokenVersion` (or stores a `jti` denylist in Redis); check it in `protect()` and socket middleware.
- Add `POST /api/auth/change-password` (verify current password, reuse bcrypt pre-save hook) and a single-use, time-limited reset flow.

### 1.4 Permission hygiene
**Files:** `backend/controllers/adminController.js:378-397`, `backend/utils/access.js:3-15`, `backend/config/permissions.js:64-68`

- When `role` changes, clear `permissions` unless a new list is provided in the same request.
- Reject `'*'` in per-user overrides unless the target's role is `Admin`.
- In `requirePermission()`, deny `admin:*` when `req.user.role !== 'Admin'` even if overrides say otherwise.
- Run a one-off script clearing `permissions:['*']` on all non-admin users.

---

## Wave 2 — Realtime, business logic, performance

| Area | Files | Change |
|---|---|---|
| Socket flood control | `backend/utils/socket.js:187-232` | Per-socket/per-user token buckets for `send_message`, `typing`, `mark_read`, `call:start`; cap concurrent ringing calls. Require shared booking in `typing`/`mark_read`; emit `messages_read` only when `modifiedCount > 0`. |
| Call signaling | `backend/utils/socket.js:364-381`, `frontend/src/store/callStore.js:81-123` | Require `call.status === 'active'` for offer/answer/ICE; validate `ObjectId`. Client: drop all signaling events whose `callId !== activeCall.callId` (`call:answer`/`call:ice` currently ignore it). |
| Socket hygiene | `backend/utils/socket.js:152-176`, `187-232` | Add `allowRequest` origin allowlist; validate all IDs; return generic ack errors, log details server-side. |
| Search DoS | `backend/controllers/skillController.js:77-138,184-196` | Move filtering/sorting/pagination into MongoDB aggregation; use `$geoNear` with the existing `2dsphere` index; cap `radiusKm` to 1–100. |
| Geo/price validation | `skillController.js:10-18,71-75,257,326`, `workshopController.js:23-26`, models | Enforce lat/lng/radius ranges; add `min:0` + finite validators for rates/prices/seats. |
| Booking/workshop races | `bookingController.js:96-128`, `workshopController.js:147-156`, models | Conditional atomic updates (`$addToSet` + `$inc` with seat guard); unique/partial indexes; transaction for booking creation. |
| Review integrity | `bookingController.js:207-228`, `reviewController.js:70-82`, `models/Review.js` | Require `Date.now() >= endTime` for `Completed`; unique index on `(shishya, skill)`; await rating recomputation. |
| Plan audience | `paymentController.js:162,255` | Filter plans by `$or:[{audience:'all'},{audience:req.user.role}]` in order creation and fulfillment. |
| Subscription races | `paymentController.js:254-297`, `models/Subscription.js` | Unique index on `paymentId`; check existing before create; rely on Wave 0.2 atomic transition. |
| TURN credentials | `callController.js:4-14` | Short-lived per-call TURN credentials (TURN REST API with HMAC + expiry). |

---

## Wave 3 — Low-severity cleanup

- `backend/middlewares/errorHandler.js:8`: generic production messages; details in logs only.
- `backend/utils/wallet.js`: insert idempotency record first inside a transaction; scope rollback to the exact transaction.
- `backend/controllers/adminController.js:305-318`: validate `role`/`status` query filters as strings.
- `frontend/src/store/authStore.js`: stop persisting `role` in `localStorage`.
- Remove dead code: duplicate webhook route and unused `backend/middlewares/cors.js`.

---

## Verification checklist

```bash
# Old secret no longer works
curl -H "Authorization: Bearer <forged-with-old-secret>" localhost:5000/api/auth/me        # 401

# Mock payments blocked in production mode
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"amountInr":100}' localhost:5000/api/payments/points/order                         # 503

# Unsigned webhook rejected
curl -X POST -H 'Content-Type: application/json' -d '{"event":"payment.captured"}' \
  localhost:5000/api/payments/webhook                                                     # 400

# Bypass route gone
curl -X POST localhost:5000/api/bookings/verify-payment/<id>                              # 404

# Rate limiter survives XFF rotation (expect 429 after threshold)
for i in $(seq 1 12); do curl -H "X-Forwarded-For: 203.0.113.$i" ... /api/auth/login; done

# Location no longer public
curl localhost:5000/api/users/<guru-id>                                                    # no location/address

# Oversized/malicious upload rejected
curl -F 'media=@big.bin' -H "Authorization: Bearer $GURU" localhost:5000/api/skills        # 413/415
```

Also build the frontend (`cd frontend && npm run build`) and re-run the auth/RBAC, payment, booking-lifecycle, chat/call, and race-condition checks listed in `SECURITY_AUDIT_SUMMARY.md`.

---

## Rollout notes

- Coordinate JWT rotation with a forced re-login; old tokens die instantly.
- Backfill: invalidate forged certificates, clear `permissions:['*']` on non-admins, audit payments flagged `signatureVerified` without a real Razorpay transaction.
- Never roll back to the placeholder secret — fix forward with a new rotation.
