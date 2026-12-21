# SkillSathi — Security Scope

## In scope (authorized testing on staging only)
- Authentication and session management.
- RBAC and permission enforcement.
- IDOR/BOLA on all endpoints.
- NoSQL injection.
- XSS and CSRF.
- Payment webhook validation.
- Wallet manipulation and race conditions.
- Socket.IO authorization.
- WebRTC signaling security.
- File upload security.
- Rate limiting.
- Secrets exposure.
- Security headers.
- PWA caching.
- Dependency vulnerabilities.
- Admin console security.
- Audit log integrity.

## Out of scope
- Production user data extraction.
- Denial-of-service testing.
- Third-party services beyond SkillSathi.
- Social engineering.
- Physical security.

## Restrictions
- Staging only.
- Synthetic accounts.
- No destructive testing.
- No malware.
- No persistence.
