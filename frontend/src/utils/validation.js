import { MAX_VALUE, MIN_VALUE } from '../constants/slots';
import { todayString } from './date';

// Client-side checks. They mirror the API's rules and messages so the user
// gets instant feedback; the API still validates everything again.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 6;

// Each function returns the first error message, or null if the input is valid.

export function validateRegister({ name, email, password, confirmPassword }) {
  if (!name.trim()) return 'Please enter your name.';
  if (name.trim().length > 100) return 'Name must be 100 characters or fewer.';
  if (!email.trim()) return 'Please enter your email.';
  if (!EMAIL_PATTERN.test(email.trim())) return 'Please enter a valid email address.';
  if (!password) return 'Please enter a password.';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password !== confirmPassword) return 'Passwords do not match.';
  return null;
}

export function validateLogin({ email, password }) {
  if (!email.trim()) return 'Please enter your email.';
  if (!password) return 'Please enter your password.';
  return null;
}

// Checks a reading before it is sent. Rules that need the user's other
// readings (one per slot, max 4 per day) are checked by the API.
export function validateReading({ date, slot, value }) {
  if (!date) return 'Please select a date.';
  if (date > todayString()) return 'Date cannot be in the future.';
  if (!slot) return 'Please select a time slot.';
  if (String(value).trim() === '') return 'Please enter a glucose value.';

  const number = Number(value);
  if (!Number.isInteger(number) || number < MIN_VALUE || number > MAX_VALUE) {
    return `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }
  return null;
}
