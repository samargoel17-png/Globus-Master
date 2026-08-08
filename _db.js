import { neon } from '@neondatabase/serverless';

export function db() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');
  return neon(process.env.DATABASE_URL);
}

export async function ensureSchema(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS people (
      person TEXT PRIMARY KEY,
      phone TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS tasks (
      id BIGSERIAL PRIMARY KEY,
      task TEXT NOT NULL,
      person TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      due_date DATE NOT NULL,
      reminder_time TIME NOT NULL DEFAULT '09:00',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      reminder_sent_at TIMESTAMPTZ
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS outstanding_entries (
      id BIGSERIAL PRIMARY KEY,
      entry_type TEXT NOT NULL,
      entry_date DATE,
      bill_number TEXT NOT NULL DEFAULT '',
      party_name TEXT NOT NULL,
      amount NUMERIC(16,2) NOT NULL DEFAULT 0,
      due_date DATE,
      source_sheet TEXT NOT NULL DEFAULT '',
      group_balance NUMERIC(16,2),
      source_report_date DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE outstanding_entries ALTER COLUMN entry_date DROP NOT NULL`;
  await sql`ALTER TABLE outstanding_entries ALTER COLUMN bill_number SET DEFAULT ''`;
  await sql`ALTER TABLE outstanding_entries ADD COLUMN IF NOT EXISTS due_date DATE`;
  await sql`ALTER TABLE outstanding_entries ADD COLUMN IF NOT EXISTS source_sheet TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE outstanding_entries ADD COLUMN IF NOT EXISTS group_balance NUMERIC(16,2)`;
  await sql`ALTER TABLE outstanding_entries ADD COLUMN IF NOT EXISTS source_report_date DATE`;

  await sql`
    CREATE TABLE IF NOT EXISTS licences (
      id BIGSERIAL PRIMARY KEY,
      licence_name TEXT NOT NULL,
      expiry_date DATE NOT NULL,
      file_name TEXT NOT NULL DEFAULT '',
      file_type TEXT NOT NULL DEFAULT '',
      file_data TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS compliance_events (
      id BIGSERIAL PRIMARY KEY,
      event_task TEXT NOT NULL,
      compliance_area TEXT NOT NULL DEFAULT 'Other',
      due_date DATE NOT NULL,
      priority TEXT NOT NULL DEFAULT 'Medium',
      status TEXT NOT NULL DEFAULT 'Pending',
      remarks TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Backwards-compatible cleanup for databases created by earlier test versions.
  await sql`ALTER TABLE compliance_events ADD COLUMN IF NOT EXISTS compliance_area TEXT NOT NULL DEFAULT 'Other'`;
  await sql`ALTER TABLE compliance_events ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'Medium'`;
  await sql`ALTER TABLE compliance_events ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Pending'`;
  await sql`ALTER TABLE compliance_events ADD COLUMN IF NOT EXISTS remarks TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE compliance_events ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`;
}
