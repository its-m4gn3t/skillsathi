const crypto = require('crypto');

const getSecret = () => (
  process.env.PASSPORT_SIGNING_SECRET
  || process.env.JWT_SECRET
  || 'skillsathi-dev-passport-secret'
);

const buildPayload = ({ userId, skillId, score, issuedAt }) => {
  const issued = new Date(issuedAt || Date.now()).toISOString();
  return [String(userId), String(skillId || ''), String(score ?? ''), issued].join('|');
};

// Deterministic HMAC-SHA256 over the credential data.
const signCredential = ({ userId, skillId, score, issuedAt }) => {
  const payload = buildPayload({ userId, skillId, score, issuedAt });
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
};

const safeCompare = (expected, received) => {
  const a = Buffer.from(String(expected || ''));
  const b = Buffer.from(String(received || ''));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

const verifyCertificateHash = (cert, hash) => {
  if (!cert || !hash) return false;
  const expected = cert.credentialHash
    || signCredential({
      userId: cert.shishya,
      skillId: cert.skill,
      score: cert.score,
      issuedAt: cert.issueDate,
    });
  return safeCompare(expected, hash);
};

const buildCertificateFields = (cert) => ({
  userId: cert.shishya?._id || cert.shishya,
  skillId: cert.skill?._id || cert.skill,
  score: cert.score ?? 100,
  issuedAt: cert.issueDate,
});

module.exports = {
  signCredential,
  verifyCertificateHash,
  buildCertificateFields,
};
