const request = require('supertest');
const {
  app,
  resetDatabase,
  closeDatabase,
  loginAs,
  addReading,
  tomorrowString,
} = require('./helpers');

const DATE = '2026-11-10';
const reading = { date: DATE, slot: 'after_lunch', value: 120 };

let auth;

beforeEach(async () => {
  await resetDatabase();
  auth = await loginAs();
});
afterAll(closeDatabase);

// Fills all 4 slots on DATE
async function fillDay() {
  for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    await addReading(auth, { date: DATE, slot, value: 100 });
  }
}

describe('POST /api/readings – validation rules', () => {
  it('creates a valid reading', async () => {
    const res = await addReading(auth, reading);

    expect(res.status).toBe(201);
    expect(res.body.reading).toEqual({ id: 1, ...reading });
  });

  it.each([undefined, null, ''])('requires a value (value = %p)', async (value) => {
    const res = await addReading(auth, { ...reading, value });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please enter a glucose value.');
  });

  it.each([39, 601, 120.5, 'abc'])('rejects value %p', async (value) => {
    const res = await addReading(auth, { ...reading, value });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it.each([40, 600])('accepts the boundary value %p', async (value) => {
    const res = await addReading(auth, { ...reading, value });

    expect(res.status).toBe(201);
  });

  it('allows only one reading per slot per day', async () => {
    await addReading(auth, reading);
    const res = await addReading(auth, { ...reading, value: 130 });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('You already have an After lunch reading for this date.');
  });

  it('allows at most 4 readings per day', async () => {
    await fillDay();
    const res = await addReading(auth, reading);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('You can add only 4 readings per day.');
  });

  it('rejects a future date', async () => {
    const res = await addReading(auth, { ...reading, date: tomorrowString() });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  it('rejects an unknown slot', async () => {
    const res = await addReading(auth, { ...reading, slot: 'snack' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please select a valid time slot.');
  });
});

describe('GET /api/readings', () => {
  it('lists readings newest first, in slot order within a day', async () => {
    await addReading(auth, { date: '2026-11-01', slot: 'after_dinner', value: 150 });
    await addReading(auth, { date: DATE, slot: 'after_dinner', value: 140 });
    await addReading(auth, { date: DATE, slot: 'morning_fasting', value: 90 });

    const res = await request(app).get('/api/readings').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.readings.map((r) => [r.date, r.slot])).toEqual([
      [DATE, 'morning_fasting'],
      [DATE, 'after_dinner'],
      ['2026-11-01', 'after_dinner'],
    ]);
  });

  it('filters by date range', async () => {
    await addReading(auth, { date: '2026-10-31', slot: 'after_lunch', value: 150 });
    await addReading(auth, reading);

    const res = await request(app)
      .get('/api/readings?from=2026-11-01&to=2026-11-30')
      .set(auth);

    expect(res.body.readings).toHaveLength(1);
    expect(res.body.readings[0].date).toBe(DATE);
  });
});

describe('PUT /api/readings/:id', () => {
  it('updates a reading without clashing with its own slot', async () => {
    await addReading(auth, reading);
    const res = await request(app).put('/api/readings/1').set(auth).send({ ...reading, value: 135 });

    expect(res.status).toBe(200);
    expect(res.body.reading.value).toBe(135);
  });

  it('applies the same validation rules as create', async () => {
    await addReading(auth, reading);
    const res = await request(app).put('/api/readings/1').set(auth).send({ ...reading, value: 700 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  it('rejects moving a reading into a slot that is already taken', async () => {
    await addReading(auth, reading);
    await addReading(auth, { ...reading, slot: 'after_dinner' });

    const res = await request(app)
      .put('/api/readings/2')
      .set(auth)
      .send({ ...reading, slot: 'after_lunch' });

    expect(res.status).toBe(409);
  });

  it('rejects moving a reading to a day that already has 4', async () => {
    await fillDay();
    await addReading(auth, { ...reading, date: '2026-11-11' });

    const res = await request(app).put('/api/readings/5').set(auth).send(reading);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('You can add only 4 readings per day.');
  });
});

describe('DELETE /api/readings/:id', () => {
  it('deletes a reading', async () => {
    await addReading(auth, reading);

    const res = await request(app).delete('/api/readings/1').set(auth);
    const list = await request(app).get('/api/readings').set(auth);

    expect(res.status).toBe(204);
    expect(list.body.readings).toHaveLength(0);
  });
});

describe('each user only sees their own readings', () => {
  let otherAuth;

  beforeEach(async () => {
    await addReading(auth, reading); // reading id 1 belongs to the first user
    otherAuth = await loginAs('other@example.com');
  });

  it('does not list another user’s readings', async () => {
    const res = await request(app).get('/api/readings').set(otherAuth);

    expect(res.body.readings).toEqual([]);
  });

  it('cannot edit or delete another user’s reading', async () => {
    const edit = await request(app).put('/api/readings/1').set(otherAuth).send(reading);
    const remove = await request(app).delete('/api/readings/1').set(otherAuth);

    expect(edit.status).toBe(404);
    expect(remove.status).toBe(404);
  });

  it('lets another user use the same slot on the same date', async () => {
    const res = await addReading(otherAuth, reading);

    expect(res.status).toBe(201);
  });
});
