const bcrypt = require('bcrypt');
const db = require('../db');
const httpError = require('../utils/httpError');
const { signToken } = require('../utils/token');
const { validateRegister, validateLogin } = require('../validators/auth.validator');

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

async function login(req, res) {
  const error = validateLogin(req.body);
  if (error) {
    throw httpError(400, error);
  }

  const email = req.body.email.trim().toLowerCase();
  const { rows } = await db.query(
    'SELECT id, name, email, password_hash FROM users WHERE email = $1',
    [email]
  );
  const user = rows[0];

  // Same message for unknown email and wrong password, so the API does not
  // reveal which emails are registered.
  const passwordMatches = user && (await bcrypt.compare(req.body.password, user.password_hash));
  if (!passwordMatches) {
    throw httpError(401, 'Invalid email or password.');
  }

  res.json({
    token: signToken(user.id),
    user: { id: user.id, name: user.name, email: user.email },
  });
}

// Returns the logged-in user (used by the frontend to restore a session).
async function me(req, res) {
  const { rows } = await db.query('SELECT id, name, email FROM users WHERE id = $1', [req.userId]);
  if (!rows[0]) {
    throw httpError(404, 'User not found.');
  }
  res.json({ user: rows[0] });
}

module.exports = { register, login, me };
