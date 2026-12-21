# SkillSathi — Architecture

## Stack
- Backend: Node.js + Express (CommonJS), MongoDB (Mongoose).
- Frontend: React + Vite + Tailwind (ESM).
- Realtime: Socket.IO (chat, calls, WebRTC signaling).
- Payments: Razorpay, eSewa, Khalti.

## Key modules
- `backend/models`: User, Skill, Booking, Wallet, PointTransaction, Payment, Plan, Subscription, PlatformSetting, AuditLog, Message, CallSession, Mentorship, AITutorSession, Community models, Notification, Attendance.
- `backend/controllers`: auth, user, skill, booking, message, call, admin, support, qa, community, payment, ai, notification, attendance, topup, transfer.
- `backend/routes`: mounted in app.js under /api/*.
- `backend/utils`: wallet, payments, settings, socket, access.
- `frontend/src/pages`: all route pages.
- `frontend/src/components`: UI kit, common shell, feature components.
- `frontend/src/services`: API clients.
- `frontend/src/store`: Zustand stores (auth, message, call).

## Data flow
- Client → REST/Socket → Express → Mongoose → MongoDB.
- Wallet: every movement is a PointTransaction with idempotencyKey.
- Calls: hold-and-settle escrow via CallSession.

## Security
- JWT auth, RBAC, permission middleware, audit logs.
- Payment verification server-side with signature checks.
