const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE_PATTERN = /\+?[6-9]\d{9,14}/g;
const SECRET_PATTERN = /(sk|rk|ghp|gho|ghu|xox[baprs])[-_][A-Za-z0-9_-]{10,}/g;
const SECRET_ASSIGNMENT_PATTERN = /(api[_-]?key|secret|token)\s*[:=]\s*['"`][^'"`]{6,}['"`]/gi;

const redactString = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(EMAIL_PATTERN, '[redacted-email]')
    .replace(PHONE_PATTERN, '[redacted-phone]')
    .replace(SECRET_PATTERN, '[redacted-secret]')
    .replace(SECRET_ASSIGNMENT_PATTERN, '[redacted-secret]');
};

const redactValue = (value) => {
  if (typeof value === 'string') return redactString(value);
  if (Array.isArray(value)) return value.map(redactValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, redactValue(item)]));
  }
  return value;
};

const redact = (payload) => redactValue(payload);

module.exports = { redact };
