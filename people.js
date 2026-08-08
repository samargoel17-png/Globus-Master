import { db, ensureSchema } from './_db.js';

export default async function handler(req, res) {
  try {
    const sql = db();
    await ensureSchema(sql);

    if (req.method === 'GET') {
      const rows = await sql`SELECT person, phone FROM people ORDER BY person`;
      return res.status(200).json({ people: rows });
    }

    if (req.method === 'POST') {
      const { person, phone } = req.body || {};
      if (!person || !phone) return res.status(400).json({ error: 'person and phone are required' });
      const [row] = await sql`
        INSERT INTO people (person, phone)
        VALUES (${person}, ${phone})
        ON CONFLICT (person)
        DO UPDATE SET phone = EXCLUDED.phone, updated_at = NOW()
        RETURNING person, phone
      `;
      return res.status(200).json({ person: row });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message || 'server error' });
  }
}
