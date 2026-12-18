export const PERMISSIONS = {
  SKILL_READ: 'skill:read',
  SKILL_CREATE: 'skill:create',
  SKILL_UPDATE_OWN: 'skill:update_own',
  SKILL_DELETE_OWN: 'skill:delete_own',
  BOOKING_CREATE: 'booking:create',
  BOOKING_READ_OWN: 'booking:read_own',
  BOOKING_READ_GURU: 'booking:read_guru',
  BOOKING_CANCEL_OWN: 'booking:cancel_own',
  BOOKING_MANAGE_GURU: 'booking:manage_guru',
  WORKSHOP_READ: 'workshop:read',
  WORKSHOP_CREATE: 'workshop:create',
  WORKSHOP_MANAGE_OWN: 'workshop:manage_own',
  WORKSHOP_JOIN: 'workshop:join',
  REVIEW_CREATE: 'review:create',
  REVIEW_READ: 'review:read',
  CERTIFICATE_READ: 'certificate:read',
  CERTIFICATE_ISSUE: 'certificate:issue',
  MESSAGE_SEND: 'message:send',
  CALL_START: 'call:start',
  PAYMENT_CREATE: 'payment:create',
  WALLET_READ_OWN: 'wallet:read_own',
  ADMIN_STATS_READ: 'admin:stats.read',
  ADMIN_USERS_READ: 'admin:users.read',
  ADMIN_USERS_UPDATE: 'admin:users.update',
  ADMIN_SKILLS_READ: 'admin:skills.read',
  ADMIN_SKILLS_UPDATE: 'admin:skills.update',
  ADMIN_BOOKINGS_READ: 'admin:bookings.read',
  ADMIN_PAYMENTS_READ: 'admin:payments.read',
  ADMIN_PAYMENTS_ADJUST: 'admin:payments.adjust',
  ADMIN_PLANS_READ: 'admin:plans.read',
  ADMIN_PLANS_UPDATE: 'admin:plans.update',
  ADMIN_AUDIT_READ: 'admin:audit.read',
  AI_GURU_COPILOT: 'ai:guru_copilot',
};

const SHISHYA_PERMISSIONS = [
  PERMISSIONS.SKILL_READ,
  PERMISSIONS.BOOKING_CREATE,
  PERMISSIONS.BOOKING_READ_OWN,
  PERMISSIONS.BOOKING_CANCEL_OWN,
  PERMISSIONS.WORKSHOP_READ,
  PERMISSIONS.WORKSHOP_JOIN,
  PERMISSIONS.REVIEW_CREATE,
  PERMISSIONS.REVIEW_READ,
  PERMISSIONS.CERTIFICATE_READ,
  PERMISSIONS.MESSAGE_SEND,
  PERMISSIONS.CALL_START,
  PERMISSIONS.PAYMENT_CREATE,
  PERMISSIONS.WALLET_READ_OWN,
];

const GURU_PERMISSIONS = [
  ...SHISHYA_PERMISSIONS,
  PERMISSIONS.AI_GURU_COPILOT,
  PERMISSIONS.SKILL_CREATE,
  PERMISSIONS.SKILL_UPDATE_OWN,
  PERMISSIONS.SKILL_DELETE_OWN,
  PERMISSIONS.BOOKING_READ_GURU,
  PERMISSIONS.BOOKING_MANAGE_GURU,
  PERMISSIONS.WORKSHOP_CREATE,
  PERMISSIONS.WORKSHOP_MANAGE_OWN,
  PERMISSIONS.CERTIFICATE_ISSUE,
];

export const ROLE_PERMISSIONS = {
  Shishya: SHISHYA_PERMISSIONS,
  Guru: GURU_PERMISSIONS,
  Admin: ['*'],
};

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const effectivePermissions = (user) => {
  if (!user) return [];

  const basePermissions = ROLE_PERMISSIONS[user.role] || [];
  const overrides = Array.isArray(user.permissions)
    ? user.permissions.filter((permission) => typeof permission === 'string' && permission)
    : [];

  if (basePermissions.includes('*') || overrides.includes('*')) {
    return [...ALL_PERMISSIONS];
  }

  return Array.from(new Set([...basePermissions, ...overrides]));
};

export const hasPermission = (user, permission) => {
  if (!user || !permission) return false;
  if (user.role === 'Admin') return true;

  const overrides = Array.isArray(user.permissions)
    ? user.permissions.filter((item) => typeof item === 'string' && item)
    : [];
  if (overrides.includes('*') || overrides.includes(permission)) return true;

  return effectivePermissions(user).includes(permission);
};

export default hasPermission;
