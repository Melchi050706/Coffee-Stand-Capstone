// Membuat migrations/setup_lengkap.sql (tabel + kategori + 36 menu) untuk ditempel di Neon SQL Editor.
import fs from 'fs';import {C,M} from './menu-data.js';
const sl=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-'),q=s=>"'"+s.replace(/'/g,"''")+"'";
let o=fs.readFileSync(new URL('../migrations/001_init.sql',import.meta.url),'utf8')+'\n-- KATEGORI\n';
C.forEach(([n,s,g],i)=>o+=`INSERT INTO categories(name,slug,group_slug,display_order) VALUES(${q(n)},${q(s)},${q(g)},${i}) ON CONFLICT(slug) DO NOTHING;\n`);
o+='\n-- MENU (harga NULL = belum tercantum di menu fisik; isi lewat halaman Kelola)\n';
M.forEach(([c,n,p,t,k,tp],i)=>o+=`INSERT INTO menu_items(category_id,name,slug,price,taste_profile,caffeine_level,temperature_type,is_available,display_order) VALUES((SELECT id FROM categories WHERE slug=${q(C[c][1])}),${q(n)},${q(sl(C[c][1]+'-'+n))},${p===null?'NULL':p*1000},${q(t)},${k},${q(tp)},${p!==null},${i}) ON CONFLICT(slug) DO NOTHING;\n`);
fs.writeFileSync(new URL('../migrations/setup_lengkap.sql',import.meta.url),o);console.log('OK');
