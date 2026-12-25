// Input validation, sanitization, lightweight client-side rate limiting,
// and error monitoring ring buffer (mirrors server-side Supabase safeguards).

const ERROR_LOG_KEY = 'dkr_error_logs_v1';
const rateBuckets = new Map();

export function sanitizeText(value, maxLength = 200) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[<>{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function validateUsername(username) {
  const clean = String(username || '').trim();
  if (clean.length < 3 || clean.length > 24) {
    return { valid: false, error: 'Username must be 3–24 characters.' };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
    return { valid: false, error: 'Only letters, numbers, and underscores allowed.' };
  }
  return { valid: true, value: clean };
}

export function validateEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  return { valid: true, value: clean };
}

export function getPasswordStrength(password) {
  const pwd = String(password || '');
  let score = 0;
  if (pwd.length >= 8) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^a-zA-Z0-9]/.test(pwd)) score++;
  const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Royal Strong'];
  return { score, label: labels[score], isAcceptable: pwd.length >= 6 };
}

export function checkClientRateLimit(actionKey, maxCount = 8, windowMs = 10000) {
  const now = Date.now();
  const bucket = rateBuckets.get(actionKey);
  if (!bucket || now - bucket.start > windowMs) {
    rateBuckets.set(actionKey, { start: now, count: 1 });
    return true;
  }
  if (bucket.count >= maxCount) return false;
  bucket.count += 1;
  return true;
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(6);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < 6; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(buf, (b) => chars[b % chars.length]).join('');
}

export function logClientError({ source = 'app', severity = 'error', message, stack, metadata = {} }) {
  try {
    const existing = JSON.parse(localStorage.getItem(ERROR_LOG_KEY) || '[]');
    const entry = {
      id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      severity,
      source: sanitizeText(source, 60),
      message: sanitizeText(String(message || 'Unknown error'), 300),
      stack: stack ? String(stack).slice(0, 600) : null,
      metadata,
      created_at: new Date().toISOString(),
    };
    const next = [entry, ...existing].slice(0, 100);
    localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(next));
    return entry;
  } catch {
    return null;
  }
}

export function getClientErrorLogs() {
  try {
    return JSON.parse(localStorage.getItem(ERROR_LOG_KEY) || '[]');
  } catch {
    return [];
  }
}

export function clearClientErrorLogs() {
  localStorage.removeItem(ERROR_LOG_KEY);
}
