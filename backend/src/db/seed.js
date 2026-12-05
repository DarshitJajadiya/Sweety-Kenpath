// Creates a demo user with readings from the 1st of last month up to today,
// so the daily, month-to-date and monthly reports all have data.
// Safe to run again: the demo user is deleted and recreated each time.
// Usage: npm run seed
require('dotenv').config({ quiet: true });

const bcrypt = require('bcrypt');
const { pool } = require('./index');
const { SLOTS } = require('../constants/slots');
const { todayString, getReportRanges } = require('../utils/date');

const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.com',
  password: 'demo123',
};

// Typical value range (mg/dl) for each slot
const SLOT_RANGES = {
  morning_fasting: [80, 140],
  after_breakfast: [120, 200],
  after_lunch: [110, 190],
  after_dinner: [120, 220],
};

// Small seeded random generator, so every run creates the same data
function createRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// Every 'YYYY-MM-DD' date from `from` to `to`, inclusive
function datesBetween(from, to) {
  const dates = [];
  const current = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (current <= end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
}

function buildReadings() {
  const random = createRandom(42);
  const today = todayString();
  const { from } = getReportRanges(today).monthly; // 1st of last month

  const readings = [];
  for (const date of datesBetween(from, today)) {
    for (const slot of Object.keys(SLOTS)) {
      // Skip about 1 in 6 slots so some days have fewer than 4 readings
      if (random() < 0.17) continue;

      const [min, max] = SLOT_RANGES[slot];
      readings.push({ date, slot, value: Math.round(min + random() * (max - min)) });
    }
  }
  return readings;
}

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Removing the user also removes their readings (ON DELETE CASCADE)
    await client.query('DELETE FROM users WHERE email = $1', [DEMO_USER.email]);

    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    const { rows } = await client.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );
    const userId = rows[0].id;

    const readings = buildReadings();
    await client.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       SELECT $1, * FROM UNNEST($2::date[], $3::text[], $4::int[])`,
      [
        userId,
        readings.map((r) => r.date),
        readings.map((r) => r.slot),
        readings.map((r) => r.value),
      ]
    );

    await client.query('COMMIT');

    console.log(`Seeded ${readings.length} readings for the demo user.`);
    console.log(`Log in with: ${DEMO_USER.email} / ${DEMO_USER.password}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
