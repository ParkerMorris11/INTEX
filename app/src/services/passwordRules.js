'use strict';

/**
 * One rule for passwords staff choose or admins type: 12+ characters, and at
 * most 72 bytes because bcrypt silently ignores anything after that.
 */
const MIN_LENGTH = 12;
const MAX_BYTES = 72;

/** A sentence explaining why the password is refused, or null if it is fine. */
function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < MIN_LENGTH) {
    return `The new password needs at least ${MIN_LENGTH} characters.`;
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_BYTES) {
    return `The new password can be at most ${MAX_BYTES} characters (fewer with accents or emoji).`;
  }
  return null;
}

module.exports = { passwordProblem, MIN_LENGTH, MAX_BYTES };
