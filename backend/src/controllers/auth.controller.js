const bcrypt = require('bcrypt');
const db = require('../db');
const httpError = require('../utils/httpError');
const { validateRegister } = require('../validators/auth.validator');

const SALT_ROUNDS = 10;
const UNIQUE_VIOLATION = '23505'; // PostgreSQL error code

async function register(req, res) {
  const error = validateRegister(req.body);
  if (error) {
    throw httpError(400, error);
  }

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(req.body.password, SALT_ROUNDS);

  try {
    const { rows } = await db.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name, email, passwordHash]
    );
    res.status(201).json({ user: rows[0] });
  } catch (err) {
    if (err.code === UNIQUE_VIOLATION) {
      throw httpError(409, 'An account with this email already exists.');
    }
    throw err;
  }
}

module.exports = { register };
