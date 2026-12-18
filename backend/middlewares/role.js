const { hasPermission } = require('../utils/access');

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: `User role '${req.user.role}' is not authorized to access this route` });
    }

    return next();
  };
};

const requirePermission = (...perms) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const allowed = perms.some((perm) => hasPermission(req.user, perm));
    if (!allowed) {
      return res.status(403).json({ message: 'You do not have permission to access this route' });
    }

    return next();
  };
};

// Stricter than requirePermission: point management must be tied to the Admin
// role itself, not to overridable permission grants.
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized' });
  }

  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Only administrators can manage points' });
  }

  return next();
};

module.exports = { authorize, requirePermission, requireAdmin };
