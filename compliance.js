import { db, ensureSchema } from './_db.js';

function cleanEvent(e={}) {
  return {
    event_task: String(e.event_task || '').trim(),
    compliance_area: String(e.compliance_area || 'Other'),
    due_date: String(e.due_date || '').slice(0,10),
    priority: String(e.priority || 'Medium'),
    status: String(e.status || 'Pending'),
    remarks: String(e.remarks || '')
  };
}

export default async function handler(req,res){
  try{
    const sql=db();
    await ensureSchema(sql);

    if(req.method==='GET'){
      const rows=await sql`
        SELECT id,event_task,compliance_area,due_date,priority,status,remarks,created_at,updated_at
        FROM compliance_events
        ORDER BY due_date ASC, created_at DESC
      `;
      return res.status(200).json({events:rows});
    }

    if(req.method==='POST'){
      const body=req.body||{};

      if(body.action==='delete'){
        const id=String(body.id||'').trim();
        if(!id) return res.status(400).json({error:'id is required'});
        const deleted=await sql`DELETE FROM compliance_events WHERE id=${id} RETURNING id`;
        if(!deleted.length) return res.status(404).json({error:'compliance event not found'});
        return res.status(200).json({ok:true,id:deleted[0].id});
      }

      const events=Array.isArray(body.events)?body.events:[body];
      const added=[];

      for(const raw of events){
        const e=cleanEvent(raw);
        if(!e.event_task||!e.due_date) continue;

        const [row]=await sql`
          INSERT INTO compliance_events
          (event_task,compliance_area,due_date,priority,status,remarks)
          VALUES
          (${e.event_task},${e.compliance_area},${e.due_date},
           ${e.priority},${e.status},${e.remarks})
          RETURNING *
        `;
        added.push(row);
      }

      if(!added.length) return res.status(400).json({error:'No valid compliance events supplied'});
      return res.status(201).json({events:added});
    }

    const id=req.query?.id;
    if(!id) return res.status(400).json({error:'id is required'});

    if(req.method==='PATCH'){
      const {status}=req.body||{};
      if(!['Pending','In Progress','Completed'].includes(status)){
        return res.status(400).json({error:'invalid status'});
      }

      const [row]=await sql`
        UPDATE compliance_events
        SET status=${status},updated_at=NOW()
        WHERE id=${id}
        RETURNING *
      `;
      return res.status(200).json({event:row});
    }

    if(req.method==='DELETE'){
      await sql`DELETE FROM compliance_events WHERE id=${id}`;
      return res.status(200).json({ok:true});
    }

    res.setHeader('Allow','GET, POST, PATCH, DELETE');
    return res.status(405).json({error:'method not allowed'});
  }catch(e){
    console.error(e);
    return res.status(500).json({error:e.message||'server error'});
  }
}
