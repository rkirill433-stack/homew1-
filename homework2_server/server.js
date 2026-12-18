import express from 'express';
import { randomUUID } from 'node:crypto';
import { pool } from './src/db/pool.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('.'));

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET /api/v1/tasks
app.get('/api/v1/tasks', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT id, title, completed, student_id AS "studentId"
      FROM tasks
      ORDER BY id
    `);
    res.status(200).json(result.rows);
  } catch (e) { next(e); }
});

// POST /api/v1/tasks
app.post('/api/v1/tasks', async (req, res, next) => {
  try {
    const { title, completed, studentId } = req.body ?? {};
    if (typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'title is required' });
    }
    if (typeof studentId !== 'string' || studentId.trim() === '') {
      return res.status(400).json({ error: 'studentId is required' });
    }
    const result = await pool.query(
      `INSERT INTO tasks (id, title, completed, student_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, completed, student_id AS "studentId"`,
      [randomUUID(), title.trim(), Boolean(completed), studentId.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (e) { next(e); }
});

// PATCH /api/v1/tasks/:id
app.patch('/api/v1/tasks/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({ error: 'invalid id' });
    }
    const { completed } = req.body ?? {};
    if (typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'completed must be boolean' });
    }
    const result = await pool.query(
      `UPDATE tasks SET completed = $2
       WHERE id = $1
       RETURNING id, title, completed, student_id AS "studentId"`,
      [id, completed]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'not found' });
    }
    res.status(200).json(result.rows[0]);
  } catch (e) { next(e); }
});

// DELETE /api/v1/tasks/:id
app.delete('/api/v1/tasks/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!UUID_RE.test(id)) {
      return res.status(400).json({ error: 'invalid id' });
    }
    const result = await pool.query(
      `DELETE FROM tasks WHERE id = $1 RETURNING id`,
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'not found' });
    }
    res.status(204).end();
  } catch (e) { next(e); }
});

// обработчик ошибок
app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === '22P02') {
    return res.status(400).json({ error: 'invalid input syntax' });
  }
  res.status(500).json({ error: 'internal error' });
});

app.listen(PORT, () => {
  console.log(`API on http://localhost:${PORT}`);
});