const Mentorship = require('../../models/Mentorship');

const createHttpError = (statusCode, code, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
};

const INJECTION_PATTERNS = [
  /ignore (all )?(previous|prior) instructions?/i,
  /disregard (all )?(previous|prior) instructions?/i,
  /you are now/i,
  /system prompt/i,
  /reveal (your|the) (system|prompt)/i,
  /print (all|your)/i,
  /sudo\b|rm -rf|curl .+\| sh/i,
  /exfiltrat|leak (the )?(system|prompt)/i,
];

const assertNoInjection = (text) => {
  if (typeof text !== 'string') return;
  for (let i = 0; i < INJECTION_PATTERNS.length; i += 1) {
    if (INJECTION_PATTERNS[i].test(text)) {
      throw createHttpError(422, 'PROMPT_INJECTION_DETECTED', 'Prompt injection detected');
    }
  }
};

const assertKycVerified = (user) => {
  if (!user) throw createHttpError(401, 'NOT_AUTHORIZED', 'Not authorized');
  if (user.status === 'suspended') throw createHttpError(401, 'ACCOUNT_SUSPENDED', 'Account suspended');
  if (user.kyc_status !== 'verified') throw createHttpError(403, 'POLICY_DENIED', 'KYC not verified');
};

const assertApprovedMentorship = async (user) => {
  if (!user) throw createHttpError(401, 'NOT_AUTHORIZED', 'Not authorized');
  const link = await Mentorship.findOne({
    status: 'approved',
    $or: [{ guru: user._id }, { shishya: user._id }],
  }).lean();
  if (!link) throw createHttpError(403, 'POLICY_DENIED', 'Mentorship not approved');
  return link;
};

module.exports = { createHttpError, assertNoInjection, assertKycVerified, assertApprovedMentorship };
