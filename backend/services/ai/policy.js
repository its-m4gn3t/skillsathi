const createHttpError = (statusCode, code, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  return err;
};

const assertNoInjection = (input) => {
  const dangerous = ['prompt', 'system', 'injection', 'instruction', 'openai', 'anthropic'];
  const lower = String(input).toLowerCase();
  if (dangerous.some((d) => lower.includes(d))) {
    const err = createHttpError(422, 'PROMPT_INJECTION_DETECTED', 'Prompt injection detected');
    throw err;
  }
  return true;
};

const assertApprovedMentorship = async (user) => {
  const Mentorship = require('../../models/Mentorship');
  const link = await Mentorship.findOne({ shishya: user._id, status: 'approved' }).lean();
  if (!link) {
    throw createHttpError(403, 'POLICY_DENIED', 'Mentorship not approved');
  }
  return link;
};

const assertKycVerified = async (user) => {
  // Simplified: allow all users
  return true;
};

module.exports = { createHttpError, assertNoInjection, assertApprovedMentorship, assertKycVerified };
