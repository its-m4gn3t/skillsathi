const AuditLog = require('../models/AuditLog');

const logAudit = async ({ req, actor, action, targetType, targetId, meta } = {}) => {
  try {
    let actorId = actor;
    if (actorId && typeof actorId === 'object') {
      actorId = actorId._id || actorId.id;
    }
    if (!actorId && req && req.user) {
      actorId = req.user._id || req.user.id;
    }

    let ip;
    if (req) {
      if (req.ip) {
        ip = req.ip;
      } else if (req.headers && typeof req.headers['x-forwarded-for'] === 'string') {
        ip = req.headers['x-forwarded-for'].split(',')[0].trim();
      }
    }

    return await AuditLog.create({
      actor: actorId,
      action,
      targetType,
      targetId,
      meta,
      ip,
    });
  } catch (error) {
    console.error(`Audit log failed: ${error.message}`);
    return null;
  }
};

module.exports = { logAudit };
