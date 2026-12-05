// Dates are handled as 'YYYY-MM-DD' strings. Comparing two such strings
// alphabetically gives the same result as comparing the dates.

// Today's date in the server's local time zone.
function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// True for a real calendar date in 'YYYY-MM-DD' format (rejects 2026-02-30).
function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function formatDate(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function daysInMonth(year, month) {
  // Day 0 of the next month is the last day of this month
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Date ranges for the three reports, based on the selected 'YYYY-MM-DD' date.
// Example for 2026-10-15:
//   daily:       2026-10-15 to 2026-10-15
//   monthToDate: 2026-10-01 to 2026-10-15
//   monthly:     2026-09-01 to 2026-09-30 (the whole previous month)
function getReportRanges(date) {
  const [year, month] = date.split('-').map(Number);

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  return {
    daily: { from: date, to: date },
    monthToDate: { from: formatDate(year, month, 1), to: date },
    monthly: {
      from: formatDate(prevYear, prevMonth, 1),
      to: formatDate(prevYear, prevMonth, daysInMonth(prevYear, prevMonth)),
    },
  };
}

module.exports = { todayString, isValidDateString, getReportRanges };
