const { SLOTS } = require('../constants/slots');
const { todayString, isValidDateString } = require('../utils/date');

const MIN_VALUE = 40;
const MAX_VALUE = 600;

// Checks the fields of a reading. Rules that need the database (one per
// slot, max 4 per day) are checked in the controller.
// Returns the first error message, or null if the input is valid.
function validateReading({ date, slot, value } = {}) {
  if (!date) {
    return 'Please select a date.';
  }
  if (!isValidDateString(date)) {
    return 'Please enter a valid date (YYYY-MM-DD).';
  }
  if (date > todayString()) {
    return 'Date cannot be in the future.';
  }
  if (!slot) {
    return 'Please select a time slot.';
  }
  if (!Object.hasOwn(SLOTS, slot)) {
    return 'Please select a valid time slot.';
  }
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'Please enter a glucose value.';
  }
  const number = Number(value);
  if (!Number.isInteger(number) || number < MIN_VALUE || number > MAX_VALUE) {
    return `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }
  return null;
}

module.exports = { validateReading };
