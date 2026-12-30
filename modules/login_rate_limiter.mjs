const attempts = new Map();

const max_attempts = 5;
const wait_time_ms = 10 /* <-minutes */ * 60 * 1000;

export function checkLoginRateLimit(login_key) {
  const now = Date.now();
  const entry = attempts.get(login_key);

  if (!entry) return true;

  if (now - entry.first_attempt > wait_time_ms) {
    attempts.delete(login_key);
    return true;
  }

  return entry.count < max_attempts;
}

export function registerFailedAttempt(login_key) {
  const now = Date.now();
  const entry = attempts.get(login_key);

  if (!entry) {
    attempts.set(login_key, { count: 1, first_attempt: now });
  } else {
    entry.count++;
  }
}

export function resetAttempts(login_key) {
  attempts.delete(login_key);
}