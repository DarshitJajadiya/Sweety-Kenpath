const request = require('supertest');
const { app, resetDatabase, closeDatabase } = require('./helpers');
const { pool } = require('../src/db');

const user = { name: 'Asha', email: 'asha@example.com', password: 'secret123' };

beforeEach(resetDatabase);
afterAll(closeDatabase);

describe('POST /api/auth/register', () => {
  it('creates a user and stores a bcrypt hash, not the plain password', async () => {
    const res = await request(app).post('/api/auth/register').send(user);

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({ id: 1, name: 'Asha', email: 'asha@example.com' });
    expect(res.body.user.password_hash).toBeUndefined();

    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = 1');
    expect(rows[0].password_hash).not.toBe(user.password);
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
  });

  it('rejects a duplicate email, ignoring letter case', async () => {
    await request(app).post('/api/auth/register').send(user);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...user, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('An account with this email already exists.');
  });

  it.each([
    [{ ...user, name: '' }, 'Please enter your name.'],
    [{ ...user, email: 'not-an-email' }, 'Please enter a valid email address.'],
    [{ ...user, password: '123' }, 'Password must be at least 6 characters.'],
  ])('rejects invalid input %#', async (body, message) => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe(message);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => request(app).post('/api/auth/register').send(user));

  it('returns a token for correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe(user.email);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: user.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error).toBe('Invalid email or password.');
    expect(unknownEmail.body.error).toBe('Invalid email or password.');
  });
});

describe('protected routes', () => {
  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/readings');

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Please log in to continue.');
  });

  it('rejects an invalid token', async () => {
    const res = await request(app).get('/api/readings').set('Authorization', 'Bearer fake.token');

    expect(res.status).toBe(401);
  });
});
