// Harga: menu fisik (angka x1000 = Rupiah). null = belum tercantum, JANGAN diisi tebakan.
// Atribut rasa/kafein/suhu = DRAFT, belum divalidasi owner/barista (attrs_validated=false).
import 'dotenv/config';import fs from 'fs';import bcrypt from 'bcryptjs';import pool from '../src/config/db.js';
import {C,M} from './menu-data.js';
const sl=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-');
await pool.query(fs.readFileSync(new URL('../migrations/001_init.sql',import.meta.url),'utf8'));
for(const [i,[n,s,g]] of C.entries()) await pool.query('INSERT INTO categories(name,slug,group_slug,display_order) VALUES($1,$2,$3,$4) ON CONFLICT(slug) DO NOTHING',[n,s,g,i]);
const cats=Object.fromEntries((await pool.query('SELECT id,slug FROM categories')).rows.map(r=>[r.slug,r.id]));
for(const [i,[c,n,p,t,k,tp]] of M.entries()) await pool.query('INSERT INTO menu_items(category_id,name,slug,price,taste_profile,caffeine_level,temperature_type,is_available,display_order) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(slug) DO NOTHING',[cats[C[c][1]],n,sl(C[c][1]+'-'+n),p===null?null:p*1000,t,k,tp,p!==null,i]);
const U=[['Owner',process.env.OWNER_EMAIL,process.env.OWNER_PASSWORD,'owner'],['Barista',process.env.BARISTA_EMAIL,process.env.BARISTA_PASSWORD,'barista'],['Kasir',process.env.KASIR_EMAIL,process.env.KASIR_PASSWORD,'kasir']];
for(const [n,e,pw,role] of U){if(!e||!pw)continue;await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING',[n,e,await bcrypt.hash(pw,10),role]);}
console.log('Seed selesai');process.exit(0);
