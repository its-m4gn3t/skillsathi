const { ROLE_PERMISSIONS, ALL_PERMISSIONS } = require('../config/permissions');

const effectivePermissions = (user) => {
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

const hasPermission = (user, permission) => {
  if (!user || !permission) return false;

  const permissions = effectivePermissions(user);
  return permissions.includes('*') || permissions.includes(permission);
};

module.exports = { effectivePermissions, hasPermission };
