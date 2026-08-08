import { db, ensureSchema } from './_db.js';
import { outstandingSeed } from './_seed_outstanding.js';

function cleanRow(r={}) {
  const amount = Number(r.amount);
  const balance = r.group_balance === null || r.group_balance === undefined || r.group_balance === ''
    ? null : Number(r.group_balance);

  return {
    entry_type: String(r.entry_type || '').toLowerCase(),
    entry_date: r.entry_date ? String(r.entry_date).slice(0,10) : null,
    bill_number: String(r.bill_number || '').trim(),
    party_name: String(r.party_name || '').trim(),
    amount,
    due_date: r.due_date ? String(r.due_date).slice(0,10) : null,
    source_sheet: String(r.source_sheet || ''),
    group_balance: Number.isFinite(balance) ? balance : null,
    source_report_date: r.source_report_date ? String(r.source_report_date).slice(0,10) : null
  };
}

async function insertRows(sql, rows){
  const added=[];
  for(const raw of rows){
    const r=cleanRow(raw);
    if(!['debtor','creditor'].includes(r.entry_type)) continue;
    if(!r.party_name || !Number.isFinite(r.amount)) continue;

    const [row]=await sql`
      INSERT INTO outstanding_entries
      (entry_type,entry_date,bill_number,party_name,amount,due_date,source_sheet,group_balance,source_report_date)
      VALUES
      (${r.entry_type},${r.entry_date},${r.bill_number},${r.party_name},${r.amount},${r.due_date},
       ${r.source_sheet},${r.group_balance},${r.source_report_date})
      RETURNING id,entry_type,entry_date,bill_number,party_name,amount,due_date,source_sheet,group_balance,source_report_date,created_at
    `;
    added.push(row);
  }
  return added;
}

async function seedIfEmpty(sql){
  const [countRow]=await sql`SELECT COUNT(*)::int AS count FROM outstanding_entries`;
  if(Number(countRow?.count||0)===0){
    await insertRows(sql,outstandingSeed);
  }
}

export default async function handler(req,res){
  try{
    const sql=db();
    await ensureSchema(sql);

    if(req.method==='GET'){
      await seedIfEmpty(sql);
      const rows=await sql`
        SELECT id,entry_type,entry_date,bill_number,party_name,amount,due_date,source_sheet,group_balance,source_report_date,created_at
        FROM outstanding_entries
        ORDER BY COALESCE(due_date,'9999-12-31'::date), entry_date DESC NULLS LAST, created_at DESC
      `;
      return res.status(200).json({rows});
    }

    if(req.method==='POST'){
      const body=req.body||{};
      const incoming=Array.isArray(body.rows)?body.rows:[body];

      if(body.replace===true){
        await sql`DELETE FROM outstanding_entries`;
      }

      const added=await insertRows(sql,incoming);
      if(!added.length) return res.status(400).json({error:'No valid outstanding rows supplied'});
      return res.status(201).json({rows:added});
    }

    const id=req.query?.id;
    if(req.method==='DELETE'){
      if(!id) return res.status(400).json({error:'id is required'});
      await sql`DELETE FROM outstanding_entries WHERE id=${id}`;
      return res.status(200).json({ok:true});
    }

    res.setHeader('Allow','GET, POST, DELETE');
    return res.status(405).json({error:'method not allowed'});
  }catch(e){
    console.error(e);
    return res.status(500).json({error:e.message||'server error'});
  }
}
