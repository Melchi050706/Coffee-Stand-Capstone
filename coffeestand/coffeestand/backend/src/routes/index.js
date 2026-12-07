import express,{Router} from 'express';import Joi from 'joi';import bcrypt from 'bcryptjs';import jwt from 'jsonwebtoken';
import pool from '../config/db.js';import {auth,validate} from '../middleware/auth.js';import {explain} from '../services/explain.js';
const MC='id,category_id,name,slug,description,price,image_url,is_available,taste_profile,caffeine_level,temperature_type,attrs_validated,display_order';const MCM=MC.split(',').map(c=>'m.'+c).join(',');const IMG="(m.image_data IS NOT NULL) AS has_image,EXTRACT(EPOCH FROM m.updated_at)::bigint AS image_version";
const r=Router();const ALL=['owner','barista','kasir'];const EDIT=['owner','barista'];const wrap=f=>(q,s,n)=>f(q,s,n).catch(n);
r.post('/auth/login',validate(Joi.object({email:Joi.string().email().required(),password:Joi.string().required()})),wrap(async(q,s)=>{
  const u=(await pool.query('SELECT * FROM users WHERE email=$1',[q.body.email])).rows[0];
  if(!u||!await bcrypt.compare(q.body.password,u.password_hash))return s.status(401).json({message:'Email atau kata sandi salah.'});
  s.json({token:jwt.sign({id:u.id,role:u.role,name:u.name},process.env.JWT_SECRET,{expiresIn:'12h'}),user:{name:u.name,role:u.role}});}));
// MANAJEMEN PENGGUNA (owner saja): peran owner | barista | kasir
const userSchema=Joi.object({name:Joi.string().trim().min(2).required(),email:Joi.string().email().required(),password:Joi.string().min(8).required().messages({'string.min':'Kata sandi minimal 8 karakter.'}),role:Joi.valid('owner','barista','kasir').required()});
r.get('/users',auth(['owner']),wrap(async(q,s)=>s.json((await pool.query('SELECT id,name,email,role,created_at FROM users ORDER BY id')).rows)));
r.post('/users',auth(['owner']),validate(userSchema),wrap(async(q,s)=>{const b=q.body;
  try{s.status(201).json((await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role',[b.name,b.email,await bcrypt.hash(b.password,10),b.role])).rows[0]);}
  catch(e){if(e.code==='23505')return s.status(409).json({message:'Email sudah terdaftar.'});throw e;}}));
r.delete('/users/:id',auth(['owner']),wrap(async(q,s)=>{if(+q.params.id===q.user.id)return s.status(400).json({message:'Tidak bisa menghapus akun sendiri.'});
  try{await pool.query('DELETE FROM users WHERE id=$1',[q.params.id]);s.status(204).end();}catch{s.status(409).json({message:'Pengguna sudah punya transaksi dan tidak bisa dihapus.'});}}));
r.get('/categories',wrap(async(q,s)=>s.json((await pool.query('SELECT * FROM categories ORDER BY display_order')).rows)));
r.get('/menu',wrap(async(q,s)=>s.json((await pool.query('SELECT '+MCM+','+IMG+',c.name category,c.slug category_slug,c.group_slug FROM menu_items m JOIN categories c ON c.id=m.category_id ORDER BY m.display_order')).rows)));
// FOTO MENU: disimpan di database (tidak hilang saat server restart). Semua peran login boleh unggah.
const TYPES=['image/jpeg','image/png','image/webp'];
r.get('/menu/:id/image',wrap(async(q,s)=>{const x=(await pool.query('SELECT image_data,image_mime FROM menu_items WHERE id=$1',[q.params.id])).rows[0];
  if(!x?.image_data)return s.status(404).json({message:'Foto belum ada.'});s.set('Content-Type',x.image_mime);s.set('Cache-Control','public,max-age=86400');s.send(x.image_data);}));
r.put('/menu/:id/image',auth(ALL),express.raw({type:TYPES,limit:'2mb'}),wrap(async(q,s)=>{
  if(!Buffer.isBuffer(q.body)||!q.body.length)return s.status(400).json({message:'Foto harus berformat JPG, PNG, atau WebP.'});
  const x=await pool.query('UPDATE menu_items SET image_data=$1,image_mime=$2,updated_at=now() WHERE id=$3 RETURNING EXTRACT(EPOCH FROM updated_at)::bigint AS v',[q.body,q.headers['content-type'],q.params.id]);
  x.rows[0]?s.json({message:'Foto tersimpan.',image_version:x.rows[0].v}):s.status(404).json({message:'Menu tidak ditemukan.'});}));
r.delete('/menu/:id/image',auth(ALL),wrap(async(q,s)=>{await pool.query('UPDATE menu_items SET image_data=NULL,image_mime=NULL,updated_at=now() WHERE id=$1',[q.params.id]);s.json({message:'Foto dihapus.'});}));
const menuSchema=Joi.object({category_id:Joi.number().integer().required(),name:Joi.string().trim().min(2).required().messages({'string.empty':'Nama menu wajib diisi.','any.required':'Nama menu wajib diisi.'}),description:Joi.string().allow(''),price:Joi.number().integer().min(0).allow(null).messages({'number.min':'Harga tidak boleh negatif.'}),image_url:Joi.string().allow('',null),is_available:Joi.boolean(),taste_profile:Joi.valid('sweet','balanced','bitter','sour').allow(null),caffeine_level:Joi.number().integer().min(1).max(3).allow(null),temperature_type:Joi.valid('hot','iced','both').allow(null)});
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+Date.now().toString(36);
const P=b=>[b.category_id,b.name,b.description||'',b.price??null,b.image_url||null,b.is_available??true,b.taste_profile||null,b.caffeine_level||null,b.temperature_type||null];
r.post('/menu',auth(EDIT),validate(menuSchema),wrap(async(q,s)=>{const p=P(q.body);
  s.status(201).json((await pool.query('INSERT INTO menu_items(category_id,name,description,price,image_url,is_available,taste_profile,caffeine_level,temperature_type,slug) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING '+MC,[...p,slug(q.body.name)])).rows[0]);}));
r.put('/menu/:id',auth(EDIT),validate(menuSchema),wrap(async(q,s)=>{
  const x=await pool.query('UPDATE menu_items SET category_id=$1,name=$2,description=$3,price=$4,image_url=$5,is_available=$6,taste_profile=$7,caffeine_level=$8,temperature_type=$9,updated_at=now() WHERE id=$10 RETURNING '+MC,[...P(q.body),q.params.id]);
  x.rows[0]?s.json(x.rows[0]):s.status(404).json({message:'Menu tidak ditemukan.'});}));
r.delete('/menu/:id',auth(['owner']),wrap(async(q,s)=>{try{await pool.query('DELETE FROM menu_items WHERE id=$1',[q.params.id]);s.status(204).end();}
  catch{await pool.query('UPDATE menu_items SET is_available=false WHERE id=$1',[q.params.id]);s.json({message:'Menu sudah dipakai transaksi, jadi dinonaktifkan.'});}}));
// Harga selalu diambil dari DB, bukan dari klien.
r.post('/transactions',auth(ALL),validate(Joi.object({payment_method:Joi.valid('cash','qris','transfer').default('cash'),items:Joi.array().min(1).items(Joi.object({menu_item_id:Joi.number().integer().required(),quantity:Joi.number().integer().min(1).required()})).required().messages({'array.min':'Keranjang kosong.'})})),wrap(async(q,s)=>{
  const c=await pool.connect();try{await c.query('BEGIN');let sub=0;const rows=[];
    for(const it of q.body.items){const m=(await c.query('SELECT id,name,price,is_available FROM menu_items WHERE id=$1',[it.menu_item_id])).rows[0];
      if(!m||!m.is_available||m.price==null){await c.query('ROLLBACK');return s.status(400).json({message:`${m?.name||'Menu'} tidak tersedia atau belum ada harga.`});}
      sub+=m.price*it.quantity;rows.push([m.id,it.quantity,m.price,m.price*it.quantity]);}
    const no='TRX-'+new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Makassar'}).replace(/-/g,'')+'-'+Math.random().toString(36).slice(2,7).toUpperCase();
    const t=(await c.query('INSERT INTO transactions(transaction_number,cashier_id,subtotal,total,payment_method) VALUES($1,$2,$3,$3,$4) RETURNING *',[no,q.user.id,sub,q.body.payment_method])).rows[0];
    for(const x of rows)await c.query('INSERT INTO transaction_items(transaction_id,menu_item_id,quantity,unit_price,subtotal) VALUES($1,$2,$3,$4,$5)',[t.id,...x]);
    await c.query('COMMIT');s.status(201).json(t);}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}));
r.get('/transactions',auth(ALL),wrap(async(q,s)=>s.json((await pool.query(`SELECT t.*,u.name cashier,(SELECT json_agg(json_build_object('name',m.name,'quantity',i.quantity,'unit_price',i.unit_price)) FROM transaction_items i JOIN menu_items m ON m.id=i.menu_item_id WHERE i.transaction_id=t.id) items FROM transactions t LEFT JOIN users u ON u.id=t.cashier_id ORDER BY t.created_at DESC LIMIT 100`)).rows)));
r.get('/reports/summary',auth(ALL),wrap(async(q,s)=>{const d=q.query.date||new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Makassar'});const tz="AT TIME ZONE 'Asia/Makassar'";
  const sum=(await pool.query(`SELECT COUNT(*)::int count,COALESCE(SUM(total),0)::int total FROM transactions WHERE (created_at ${tz})::date=$1`,[d])).rows[0];
  const top=(await pool.query(`SELECT m.name,SUM(i.quantity)::int qty FROM transaction_items i JOIN transactions t ON t.id=i.transaction_id JOIN menu_items m ON m.id=i.menu_item_id WHERE (t.created_at ${tz})::date=$1 GROUP BY m.name ORDER BY qty DESC LIMIT 5`,[d])).rows;
  const hours=(await pool.query(`SELECT EXTRACT(HOUR FROM created_at ${tz})::int AS hour,COUNT(*)::int AS count FROM transactions WHERE (created_at ${tz})::date=$1 GROUP BY 1 ORDER BY 1`,[d])).rows;
  s.json({date:d,...sum,top_products:top,busy_hours:hours});}));
// Frontend -> Express -> FastAPI -> penjelasan generatif
r.post('/recommendations',validate(Joi.object({taste:Joi.valid('sweet','balanced','bitter','sour').required(),caffeine:Joi.valid('low','medium','high').required(),temperature:Joi.valid('hot','cold','iced').required()})),wrap(async(q,s)=>{
  let pred;try{const x=await fetch(process.env.MODEL_SERVICE_URL+'/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q.body),signal:AbortSignal.timeout(20000)});if(!x.ok)throw new Error(x.status);pred=await x.json();}
  catch{return s.status(503).json({message:'Layanan rekomendasi sedang tidak tersedia. Menu dan kasir tetap bisa dipakai.'});}
  const menus=(await pool.query('SELECT '+MC+' FROM menu_items WHERE id=ANY($1)',[pred.recommendations.map(x=>x.menu_id)])).rows;
  const rec=(await pool.query('INSERT INTO ai_recommendations(preference_taste,preference_caffeine,preference_temperature,model_version) VALUES($1,$2,$3,$4) RETURNING id',[q.body.taste,q.body.caffeine,q.body.temperature,pred.model_version])).rows[0];
  const out=[];for(const [i,p] of pred.recommendations.entries()){const m=menus.find(x=>x.id===p.menu_id);if(!m)continue;
    const e=await explain(m,q.body);
    await pool.query('INSERT INTO ai_recommendation_items(recommendation_id,menu_item_id,score,rank) VALUES($1,$2,$3,$4)',[rec.id,m.id,p.score,i+1]);
    await pool.query('INSERT INTO ai_explanations(recommendation_id,menu_item_id,explanation,provider,model) VALUES($1,$2,$3,$4,$5)',[rec.id,m.id,e.text,e.provider,e.model]);
    out.push({...m,score:p.score,match_percent:Math.round(p.score*100),explanation:e.text});}
  s.json({model_version:pred.model_version,results:out});}));
export default r;
