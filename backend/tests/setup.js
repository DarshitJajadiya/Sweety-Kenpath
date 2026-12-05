// Runs before every test file (see "jest.setupFiles" in package.json).
// Points the app at the test database so real data is never touched.
require('dotenv').config({ quiet: true });

process.env.DB_NAME = process.env.TEST_DB_NAME || 'sweety_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
