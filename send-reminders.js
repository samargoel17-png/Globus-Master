import { db, ensureSchema } from './_db.js';

function authorised(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return req.headers.authorization === `Bearer ${secret}`;
}

export default async function handler(req, res) {
  if (!authorised(req)) return res.status(401).json({ error: 'unauthorised' });

  try {
    const required = ['WHATSAPP_TOKEN','WHATSAPP_PHONE_NUMBER_ID','WHATSAPP_API_VERSION','WHATSAPP_TEMPLATE_NAME'];
    const missing = required.filter(k => !process.env[k]);
    if (missing.length) return res.status(503).json({ error: `Missing env: ${missing.join(', ')}` });

    const sql = db();
    await ensureSchema(sql);

    // Vercel cron runs in UTC. We compare in Asia/Kolkata inside Postgres.
    const due = await sql`
      SELECT *
      FROM tasks
      WHERE status = 'pending'
        AND phone <> ''
        AND reminder_sent_at IS NULL
        AND (due_date + reminder_time) <= (NOW() AT TIME ZONE 'Asia/Kolkata')
      ORDER BY due_date, reminder_time
      LIMIT 50
    `;

    let sent = 0;
    for (const t of due) {
      const phone = String(t.phone).replace(/\D/g,'');
      const url = `https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
      const body = {
        messaging_product: 'whatsapp',
        to: phone,
        type: 'template',
        template: {
          name: process.env.WHATSAPP_TEMPLATE_NAME,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US' },
          components: [{
            type: 'body',
            parameters: [
              { type: 'text', text: t.person },
              { type: 'text', text: t.task },
              { type: 'text', text: String(t.due_date).slice(0,10) }
            ]
          }]
        }
      };

      const r = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (r.ok) {
        await sql`UPDATE tasks SET reminder_sent_at = NOW() WHERE id = ${t.id}`;
        sent++;
      } else {
        console.error('WhatsApp error', await r.text());
      }
    }

    return res.status(200).json({ checked: due.length, sent });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: e.message || 'server error' });
  }
}
