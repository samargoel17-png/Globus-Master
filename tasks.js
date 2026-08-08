import { db, ensureSchema } from './_db.js';

export default async function handler(req, res) {
  try {
    const sql = db();
    await ensureSchema(sql);

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, task, person, phone, due_date, reminder_time, status, created_at, reminder_sent_at
        FROM tasks
        ORDER BY created_at DESC
      `;
      return res.status(200).json({ tasks: rows });
    }

    if (req.method === 'POST') {
      const { task, person, phone = '', due, time = '09:00' } = req.body || {};
      if (!task || !person || !due) return res.status(400).json({ error: 'task, person and due are required' });

      const [row] = await sql`
        INSERT INTO tasks (task, person, phone, due_date, reminder_time)
        VALUES (${task}, ${person}, ${phone}, ${due}, ${time})
        RETURNING *
      `;
      return res.status(201).json({ task: row });
    }

    const id = req.query?.id;
    if (!id) return res.status(400).json({ error: 'id is required' });

    if (req.method === 'PATCH') {
      const { status } = req.body || {};
      if (!['pending','done'].includes(status)) return res.status(400).json({ error: 'invalid status' });
      const [row] = await sql`
        UPDATE tasks SET status = ${status}
        WHERE id = ${id}
        RETURNING *
      `;
      return res.status(200).json({ task: row });
    }

    if (req.method === 'DELETE') {
      await sql`DELETE FROM tasks WHERE id = ${id}`;
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message || 'server error' });
  }
}
