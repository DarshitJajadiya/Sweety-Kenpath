const request = require('supertest');
const { app, resetDatabase, closeDatabase, loginAs, addReading } = require('./helpers');
const { getReportRanges } = require('../src/utils/date');

describe('getReportRanges', () => {
  it('matches the example from the assignment (15 Oct 2026)', () => {
    expect(getReportRanges('2026-10-15')).toEqual({
      daily: { from: '2026-10-15', to: '2026-10-15' },
      monthToDate: { from: '2026-10-01', to: '2026-10-15' },
      monthly: { from: '2026-09-01', to: '2026-09-30' },
    });
  });

  it('uses December of the previous year for a January date', () => {
    expect(getReportRanges('2026-01-10').monthly).toEqual({
      from: '2025-12-01',
      to: '2025-12-31',
    });
  });

  it('handles February in leap and non-leap years', () => {
    expect(getReportRanges('2024-03-05').monthly.to).toBe('2024-02-29');
    expect(getReportRanges('2026-03-05').monthly.to).toBe('2026-02-28');
  });
});

describe('GET /api/reports', () => {
  let auth;

  beforeEach(async () => {
    await resetDatabase();
    auth = await loginAs();
  });
  afterAll(closeDatabase);

  it('returns highest, lowest, rounded average and count for each report', async () => {
    // October (should not appear in any report below)
    await addReading(auth, { date: '2026-10-31', slot: 'after_dinner', value: 300 });
    // November = previous month: average of 100, 150, 181 = 143.666…
    await addReading(auth, { date: '2026-11-01', slot: 'morning_fasting', value: 100 });
    await addReading(auth, { date: '2026-11-15', slot: 'after_lunch', value: 150 });
    await addReading(auth, { date: '2026-11-30', slot: 'after_dinner', value: 181 });
    // December 1–3 = month to date
    await addReading(auth, { date: '2026-12-01', slot: 'after_breakfast', value: 140 });
    await addReading(auth, { date: '2026-12-03', slot: 'after_dinner', value: 115 });
    await addReading(auth, { date: '2026-12-03', slot: 'morning_fasting', value: 110 });

    const res = await request(app).get('/api/reports?date=2026-12-03').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.daily).toMatchObject({ count: 2, highest: 115, lowest: 110, average: 112.5 });
    expect(res.body.daily.readings.map((r) => r.slotLabel)).toEqual([
      'Morning (fasting)',
      'After dinner',
    ]);
    expect(res.body.monthToDate).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-03',
      count: 3,
      highest: 140,
      lowest: 110,
      average: 121.7,
    });
    expect(res.body.monthly).toMatchObject({
      from: '2026-11-01',
      to: '2026-11-30',
      count: 3,
      highest: 181,
      lowest: 100,
      average: 143.7,
    });
  });

  it('returns an empty report when there are no readings', async () => {
    const res = await request(app).get('/api/reports?date=2026-10-05').set(auth);

    expect(res.status).toBe(200);
    expect(res.body.daily).toMatchObject({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    });
    expect(res.body.monthToDate.count).toBe(0);
    expect(res.body.monthly.count).toBe(0);
  });

  it('rejects an invalid date', async () => {
    const res = await request(app).get('/api/reports?date=2026-13-01').set(auth);

    expect(res.status).toBe(400);
  });
});
