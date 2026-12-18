import { pool } from './pool.js';

try {
  const res = await pool.query('SELECT current_database() AS db, current_user AS usr');
  console.log('DB check:', res.rows[0]);
} catch (e) {
  console.error(e);
  process.exit(1);
} finally {
  await pool.end();
}
