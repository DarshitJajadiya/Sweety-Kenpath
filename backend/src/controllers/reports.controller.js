const db = require('../db');
const httpError = require('../utils/httpError');
const { SLOTS } = require('../constants/slots');
const { todayString, isValidDateString, getReportRanges } = require('../utils/date');

const SLOT_ORDER = `array_position(ARRAY['${Object.keys(SLOTS).join("','")}'], slot)`;

// Highest, lowest, average (1 decimal) and count for a date range.
// With no readings, count is 0 and the other values are null.
async function getStats(userId, { from, to }) {
  const { rows } = await db.query(
    `SELECT COUNT(*)::int          AS count,
            MAX(value)             AS highest,
            MIN(value)             AS lowest,
            ROUND(AVG(value), 1)   AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  const stats = rows[0];

  return {
    from,
    to,
    count: stats.count,
    highest: stats.highest,
    lowest: stats.lowest,
    // ROUND returns a NUMERIC, which pg gives as a string; send a number
    average: stats.average === null ? null : Number(stats.average),
  };
}

async function getDailyReadings(userId, date) {
  const { rows } = await db.query(
    `SELECT id, slot, value FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER}`,
    [userId, date]
  );
  return rows.map((reading) => ({ ...reading, slotLabel: SLOTS[reading.slot] }));
}

// GET /api/reports?date=YYYY-MM-DD (defaults to today)
async function getReports(req, res) {
  const date = req.query.date || todayString();

  if (!isValidDateString(date)) {
    throw httpError(400, 'Please enter a valid date (YYYY-MM-DD).');
  }
  if (date > todayString()) {
    throw httpError(400, 'Date cannot be in the future.');
  }

  const ranges = getReportRanges(date);

  const [daily, readings, monthToDate, monthly] = await Promise.all([
    getStats(req.userId, ranges.daily),
    getDailyReadings(req.userId, date),
    getStats(req.userId, ranges.monthToDate),
    getStats(req.userId, ranges.monthly),
  ]);

  res.json({
    date,
    daily: { ...daily, readings },
    monthToDate,
    monthly,
  });
}

module.exports = { getReports };
