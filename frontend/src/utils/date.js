// Dates are handled as 'YYYY-MM-DD' strings (the format the API uses).
// Comparing two such strings alphabetically gives the same result as
// comparing the dates.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad(number) {
  return String(number).padStart(2, '0');
}

// Today's date in the user's local time zone
export function todayString() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// '2026-10-15' -> '15 Oct 2026'
export function formatDate(date) {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

// '2026-10' -> 'October 2026'
export function formatMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  const name = new Date(year, monthNumber - 1, 1).toLocaleString('en', { month: 'long' });
  return `${name} ${year}`;
}

// First and last day of a 'YYYY-MM' month
export function monthRange(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  // Day 0 of the next month is the last day of this month
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return { from: `${month}-01`, to: `${month}-${pad(lastDay)}` };
}

// '2026-10-01', '2026-10-15' -> '1 Oct – 15 Oct 2026'
// A single day is shown once: '15 Oct 2026'
export function formatRange(from, to) {
  if (from === to) return formatDate(from);
  const [fromYear] = from.split('-');
  const [toYear] = to.split('-');
  const start = fromYear === toYear ? formatDate(from).slice(0, -5) : formatDate(from);
  return `${start} – ${formatDate(to)}`;
}
