import { db, ensureSchema } from './_db.js';

export default async function handler(req,res){
  try{
    const sql=db();
    await ensureSchema(sql);
    const id=req.query?.id;
    if(!id) return res.status(400).send('id is required');

    const [row]=await sql`
      SELECT licence_name,file_name,file_type,file_data
      FROM licences
      WHERE id=${id}
      LIMIT 1
    `;

    if(!row || !row.file_data) return res.status(404).send('No file stored for this licence');

    const buffer=Buffer.from(row.file_data,'base64');
    const safeName=String(row.file_name||row.licence_name||'licence').replace(/[\r\n"]/g,'_');

    res.setHeader('Content-Type',row.file_type||'application/octet-stream');
    res.setHeader('Content-Disposition',`inline; filename="${safeName}"`);
    res.setHeader('Cache-Control','private, max-age=0, no-store');
    return res.status(200).send(buffer);
  }catch(e){
    console.error(e);
    return res.status(500).send(e.message||'server error');
  }
}
