const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../src/app');
const { pool } = require('../src/db');

// Creates the tables (if needed) and empties them before each test.
async function resetDatabase() {
  if (!process.env.DB_NAME.includes('test')) {
    throw new Error(`Refusing to wipe "${process.env.DB_NAME}": not a test database.`);
  }
  const schema = fs.readFileSync(path.join(__dirname, '../src/db/schema.sql'), 'utf8');
  await pool.query(schema);
  await pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');
}

async function closeDatabase() {
  await pool.end();
}

// Registers and logs in a user; returns a Bearer header for requests.
async function loginAs(email = 'patient@example.com', password = 'secret123') {
  await request(app).post('/api/auth/register').send({ name: 'Test Patient', email, password });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { Authorization: `Bearer ${res.body.token}` };
}

// Adds a reading for the user and returns the response.
function addReading(auth, reading) {
  return request(app).post('/api/readings').set(auth).send(reading);
}

// Tomorrow as 'YYYY-MM-DD' in local time, for future-date tests.
function tomorrowString() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

module.exports = { app, resetDatabase, closeDatabase, loginAs, addReading, tomorrowString };
