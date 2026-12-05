// The 4 daily time slots. Keys are stored in the database; labels are shown
// to the user and used in error messages.
const SLOTS = {
  morning_fasting: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

const MAX_READINGS_PER_DAY = 4;

module.exports = { SLOTS, MAX_READINGS_PER_DAY };
