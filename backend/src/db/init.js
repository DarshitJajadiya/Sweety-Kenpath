// Creates the tables in the database named in .env (DB_NAME).
// Usage: npm run db:init
require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');
const { pool } = require('./index');

async function init() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
  console.log(`Database "${process.env.DB_NAME}" is ready.`);
}

init()
  .catch((err) => {
    console.error('Failed to set up the database:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
