# SkillSathi — Build Progress

Last updated: 2026-12-19

Legend: **done** = implemented and verified, **partial** = implemented with known gaps, **missing** = not started.

| Phase | Scope | Status | Notes |
| --- | --- | --- | --- |
| 1 | Foundation: auth, roles, permissions, app shell, shared UI kit | done | Existing RBAC with `PERMISSIONS` on backend/frontend. New permissions added for AI tutor + community. |
| 2 | Skill marketplace: skills, search, guru profiles, bookings | done | Existing. `/skills`, `/booking/:skillId`, `/gurus/:guruId`. |
| 3 | Payments, wallet and append-only points ledger | done | Wallet extended with `balancePoints` (purchasable) and `bonusPoints` (non-withdrawable). `PointTransaction` supports `bucket` and `qa_reward`. |
| 4 | Realtime chat, notifications, calls, workshops | done | Existing socket/chat/workshop stack. |
| 5 | AI Tutor Engine (eligibility gates, metering, refunds, injection guard, guru copilot) | partial | Text tutor turn (5 pts), idempotency, refund on upstream failure, prompt-injection → 422 `PROMPT_INJECTION_DETECTED`, session summary and guru-copilot draft are implemented and tested. Voice hold-and-settle (100 pts/min) is **not implemented**. |
| 6 | Customer Attraction Engine: free classes + Tech Q&A | done | `/explore/free` (Guru-hosted free classes, join flow) and `/qa` (valid submissions earn +3 bonus points with duplicate check, daily cap and minimum length). |
| 7 | Challenges & Project Showcase | done | `/challenges` and `/showcase` with likes and comments. |
| 8 | Student Friend Graph + Guru-Admin Group Chatrooms + 3D admin graph | done | `/community`: friend requests are Shishya-only (403 otherwise); every group room requires a Guru admin; moderation restricted to that Guru or platform Admin. `/admin` overview renders a Three.js 3D activity graph. |

## Verification

- Backend: `cd backend && npm test` (`node --test test/*.test.js`) → 11/11 pass. The earlier module-resolution issue was fixed by correcting `require('../models/*')` to `require('../../models/*')` in `services/ai/{engine,policy,context}.js`.
- Frontend: `cd frontend && npm run lint` → pass; `npm run build` → pass.

## Known Gaps

- AI voice billing (hold-and-settle 100 pts/min) is missing.
- Group chat message streaming/realtime delivery is not wired; rooms currently cover membership and moderation only.
- `.env.example` exists at the repo root only; confirm the deploy target reads env from there.
