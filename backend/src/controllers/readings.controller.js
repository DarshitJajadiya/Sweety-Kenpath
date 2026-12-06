const db = require('../db');
const httpError = require('../utils/httpError');
const { SLOTS, MAX_READINGS_PER_DAY } = require('../constants/slots');
const { isValidDateString } = require('../utils/date');
const { validateReading } = require('../validators/reading.validator');
const { parsePagination } = require('../validators/pagination.validator');

const UNIQUE_VIOLATION = '23505'; // PostgreSQL error code

const READING_COLUMNS = 'id, reading_date AS date, slot, value';

// Sorts readings in the order of the day instead of alphabetically
const SLOT_ORDER = `array_position(ARRAY['${Object.keys(SLOTS).join("','")}'], slot)`;

function duplicateSlotMessage(slot) {
  const label = SLOTS[slot];
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
  return `You already have ${article} ${label} reading for this date.`;
}

// Reads the :id route parameter; anything that is not a positive whole
// number cannot match a reading, so it is treated as "not found".
function parseId(param) {
  const id = Number(param);
  if (!Number.isInteger(id) || id <= 0) {
    throw httpError(404, 'Reading not found.');
  }
  return id;
}

// Enforces "max 4 per day" and "one reading per slot per day".
// `excludeId` skips the reading being edited, so it does not clash with itself.
async function checkDayRules(userId, date, slot, excludeId = null) {
  const { rows: others } = await db.query(
    `SELECT slot FROM readings
     WHERE user_id = $1 AND reading_date = $2 AND ($3::int IS NULL OR id <> $3)`,
    [userId, date, excludeId]
  );

  if (others.length >= MAX_READINGS_PER_DAY) {
    throw httpError(400, 'You can add only 4 readings per day.');
  }
  if (others.some((reading) => reading.slot === slot)) {
    throw httpError(409, duplicateSlotMessage(slot));
  }
}

// Runs an insert/update; if two requests race for the same slot, the
// database constraint stops the second one and we return the friendly message.
async function saveReading(sql, params, slot) {
  try {
    const { rows } = await db.query(sql, params);
    return rows[0];
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) {
      throw httpError(409, duplicateSlotMessage(slot));
    }
    throw err;
  }
}

// GET /api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&limit=10
// All parameters are optional. Returns one page of readings (newest first)
// and the page details, so the client can show "page 2 of 5".
async function listReadings(req, res) {
  const { from, to } = req.query;

  for (const date of [from, to]) {
    if (date !== undefined && !isValidDateString(date)) {
      throw httpError(400, 'Please enter a valid date (YYYY-MM-DD).');
    }
  }

  const { error, page, limit, offset } = parsePagination(req.query);
  if (error) {
    throw httpError(400, error);
  }

  const filter = `WHERE user_id = $1
       AND ($2::date IS NULL OR reading_date >= $2)
       AND ($3::date IS NULL OR reading_date <= $3)`;
  const filterParams = [req.userId, from || null, to || null];

  const [countResult, pageResult] = await Promise.all([
    db.query(`SELECT COUNT(*)::int AS total FROM readings ${filter}`, filterParams),
    db.query(
      `SELECT ${READING_COLUMNS} FROM readings ${filter}
       ORDER BY reading_date DESC, ${SLOT_ORDER}
       LIMIT $4 OFFSET $5`,
      [...filterParams, limit, offset]
    ),
  ]);

  const { total } = countResult.rows[0];

  res.json({
    readings: pageResult.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// POST /api/readings
async function createReading(req, res) {
  const error = validateReading(req.body);
  if (error) {
    throw httpError(400, error);
  }

  const { date, slot } = req.body;
  const value = Number(req.body.value);

  await checkDayRules(req.userId, date, slot);

  const reading = await saveReading(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING ${READING_COLUMNS}`,
    [req.userId, date, slot, value],
    slot
  );

  res.status(201).json({ reading });
}

// PUT /api/readings/:id
async function updateReading(req, res) {
  const id = parseId(req.params.id);

  const error = validateReading(req.body);
  if (error) {
    throw httpError(400, error);
  }

  const { date, slot } = req.body;
  const value = Number(req.body.value);

  // Only the owner's readings can be found, so another user's id gives 404
  const { rowCount } = await db.query(
    'SELECT 1 FROM readings WHERE id = $1 AND user_id = $2',
    [id, req.userId]
  );
  if (rowCount === 0) {
    throw httpError(404, 'Reading not found.');
  }

  await checkDayRules(req.userId, date, slot, id);

  const reading = await saveReading(
    `UPDATE readings
     SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
     WHERE id = $4 AND user_id = $5
     RETURNING ${READING_COLUMNS}`,
    [date, slot, value, id, req.userId],
    slot
  );

  res.json({ reading });
}

// DELETE /api/readings/:id
async function deleteReading(req, res) {
  const id = parseId(req.params.id);

  const { rowCount } = await db.query(
    'DELETE FROM readings WHERE id = $1 AND user_id = $2',
    [id, req.userId]
  );
  if (rowCount === 0) {
    throw httpError(404, 'Reading not found.');
  }

  res.status(204).end();
}

module.exports = { listReadings, createReading, updateReading, deleteReading };
