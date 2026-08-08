import { db, ensureSchema } from './_db.js';

export default async function handler(req,res){
  try{
    const sql=db();
    await ensureSchema(sql);

    if(req.method==='GET'){
      const rows=await sql`
        SELECT id, licence_name, expiry_date, file_name, file_type, created_at
        FROM licences
        ORDER BY expiry_date ASC, licence_name ASC
      `;
      return res.status(200).json({licences:rows});
    }

    if(req.method==='POST'){
      const {
        licence_name,
        expiry_date,
        file_name='',
        file_type='',
        file_data=''
      }=req.body||{};

      if(!licence_name || !expiry_date){
        return res.status(400).json({error:'licence name and expiry date are required'});
      }

      // Base64 expands file size by ~33%; keep this safely below the serverless request limit.
      if(String(file_data).length > 4_200_000){
        return res.status(413).json({error:'licence file is too large; keep it under 3 MB'});
      }

      const [row]=await sql`
        INSERT INTO licences (licence_name,expiry_date,file_name,file_type,file_data)
        VALUES (${String(licence_name)},${String(expiry_date).slice(0,10)},${String(file_name)},
                ${String(file_type)},${String(file_data)})
        RETURNING id,licence_name,expiry_date,file_name,file_type,created_at
      `;
      return res.status(201).json({licence:row});
    }

    const id=req.query?.id;
    if(req.method==='DELETE'){
      if(!id) return res.status(400).json({error:'id is required'});
      await sql`DELETE FROM licences WHERE id=${id}`;
      return res.status(200).json({ok:true});
    }

    res.setHeader('Allow','GET, POST, DELETE');
    return res.status(405).json({error:'method not allowed'});
  }catch(e){
    console.error(e);
    return res.status(500).json({error:e.message||'server error'});
  }
}
