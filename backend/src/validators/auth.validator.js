const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

// Returns the first validation error message, or null if the input is valid.
function validateRegister({ name, email, password } = {}) {
  if (typeof name !== 'string' || name.trim() === '') {
    return 'Please enter your name.';
  }
  if (name.trim().length > 100) {
    return 'Name must be 100 characters or fewer.';
  }
  if (typeof email !== 'string' || email.trim() === '') {
    return 'Please enter your email.';
  }
  if (!EMAIL_PATTERN.test(email.trim())) {
    return 'Please enter a valid email address.';
  }
  if (typeof password !== 'string' || password === '') {
    return 'Please enter a password.';
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  return null;
}

function validateLogin({ email, password } = {}) {
  if (typeof email !== 'string' || email.trim() === '') {
    return 'Please enter your email.';
  }
  if (typeof password !== 'string' || password === '') {
    return 'Please enter your password.';
  }
  return null;
}

module.exports = { validateRegister, validateLogin };
