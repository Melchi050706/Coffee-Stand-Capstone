// Integrasi: butuh DATABASE_URL (database kosong/uji). Jalankan: npm test
import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import http from 'http';
process.env.JWT_SECRET='test';process.env.OWNER_EMAIL='o@t.id';process.env.OWNER_PASSWORD='password1';process.env.KASIR_EMAIL='k@t.id';process.env.KASIR_PASSWORD='password1';process.env.BARISTA_EMAIL='b@t.id';process.env.BARISTA_PASSWORD='password1';process.env.GEMINI_API_KEY='';
let base,mock,srv,T={};
const call=async(m,p,b,t)=>{const r=await fetch(base+p,{method:m,headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:b?JSON.stringify(b):undefined});let d=null;try{d=await r.json();}catch{}return{s:r.status,d};};
before(async()=>{
  mock=http.createServer((q,s)=>{let b='';q.on('data',c=>b+=c);q.on('end',()=>{s.setHeader('Content-Type','application/json');s.end(JSON.stringify({model_version:'mock',recommendations:[{menu_id:1,score:.9},{menu_id:2,score:.8}]}));});}).listen(0);
  process.env.MODEL_SERVICE_URL=`http://localhost:${mock.address().port}`;
  const pool=(await import('../src/config/db.js')).default;
  await pool.query('DROP SCHEMA public CASCADE;CREATE SCHEMA public;');
  (await import('child_process')).execSync('node seeds/seed.js',{stdio:'ignore',env:process.env});
  const app=(await import('../src/app.js')).default;srv=app.listen(0);base=`http://localhost:${srv.address().port}/api/v1`;
  for(const [k,e] of [['owner','o@t.id'],['barista','b@t.id'],['kasir','k@t.id']])T[k]=(await call('POST','/auth/login',{email:e,password:'password1'})).d.token;
});
after(()=>{srv.close();mock.close();setTimeout(()=>process.exit(0),100);});
test('login salah ditolak',async()=>assert.equal((await call('POST','/auth/login',{email:'o@t.id',password:'x'})).s,401));
test('menu publik: 36 item, harga kosong = null',async()=>{const m=(await call('GET','/menu')).d;assert.equal(m.length,36);assert.equal(m.find(x=>x.name==='Americano').price,null);});
test('kasir tidak boleh ubah menu, barista boleh',async()=>{const b={category_id:1,name:'Es Uji',price:18000};
  assert.equal((await call('POST','/menu',b)).s,401);assert.equal((await call('POST','/menu',b,T.kasir)).s,403);assert.equal((await call('POST','/menu',b,T.barista)).s,201);});
test('kasir unggah foto menu; daftar menu tidak membawa data biner',async()=>{
  const m=(await call('GET','/menu')).d[0];const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
  const put=(t,type,body)=>fetch(base+'/menu/'+m.id+'/image',{method:'PUT',headers:{'Content-Type':type,...(t?{Authorization:'Bearer '+t}:{})},body});
  assert.equal((await put(null,'image/png',png)).status,401);
  assert.equal((await put(T.kasir,'text/plain','x')).status,400);
  assert.equal((await put(T.kasir,'image/png',png)).status,200);
  const g=await fetch(base+'/menu/'+m.id+'/image');assert.equal(g.status,200);assert.equal(g.headers.get('content-type'),'image/png');assert.equal(Buffer.from(await g.arrayBuffer()).length,png.length);
  const after=(await call('GET','/menu')).d.find(x=>x.id===m.id);assert.equal(after.has_image,true);assert.equal(after.image_data,undefined);
  assert.equal((await put(T.kasir,'image/png',Buffer.alloc(3*1024*1024,1))).status,413);});
test('input menu tidak valid ditolak',async()=>{assert.equal((await call('POST','/menu',{category_id:1,name:'',price:1},T.barista)).s,400);assert.equal((await call('POST','/menu',{category_id:1,name:'Abc',price:-5},T.barista)).s,400);});
test('transaksi: total benar, kosong/0/belum ada harga ditolak',async()=>{
  const m=(await call('GET','/menu')).d;const a=m.find(x=>x.price===15000),c=m.find(x=>x.price===25000);
  const t=await call('POST','/transactions',{items:[{menu_item_id:a.id,quantity:1},{menu_item_id:c.id,quantity:1}]},T.kasir);assert.equal(t.s,201);assert.equal(t.d.total,40000);
  assert.equal((await call('POST','/transactions',{items:[]},T.kasir)).s,400);
  assert.equal((await call('POST','/transactions',{items:[{menu_item_id:a.id,quantity:0}]},T.kasir)).s,400);
  assert.equal((await call('POST','/transactions',{items:[{menu_item_id:m.find(x=>x.price===null).id,quantity:1}]},T.kasir)).s,400);
  assert.equal((await call('POST','/transactions',{items:[{menu_item_id:a.id,quantity:1}]})).s,401);});
test('rekap harian sama dengan transaksi tersimpan',async()=>{const r=(await call('GET','/reports/summary',null,T.kasir)).d;assert.equal(r.count,1);assert.equal(r.total,40000);assert.equal(r.top_products.length,2);
  assert.equal((await call('GET','/reports/summary?date=2000-01-01',null,T.kasir)).d.count,0);});
test('hanya owner kelola pengguna',async()=>{const u={name:'Sari',email:'s@t.id',password:'password123',role:'kasir'};
  assert.equal((await call('POST','/users',u,T.kasir)).s,403);assert.equal((await call('POST','/users',u,T.owner)).s,201);assert.equal((await call('POST','/users',u,T.owner)).s,409);});
test('rekomendasi: hasil + penjelasan, input salah ditolak',async()=>{const r=await call('POST','/recommendations',{taste:'sweet',caffeine:'medium',temperature:'iced'});
  assert.equal(r.s,200);assert.equal(r.d.results.length,2);assert.ok(r.d.results[0].explanation.length>10);
  assert.equal((await call('POST','/recommendations',{taste:'x',caffeine:'medium',temperature:'iced'})).s,400);});
test('layanan model mati: 503 dengan pesan jelas, menu tetap jalan',async()=>{mock.close();await new Promise(r=>setTimeout(r,200));
  const r=await call('POST','/recommendations',{taste:'sweet',caffeine:'low',temperature:'hot'});assert.equal(r.s,503);assert.match(r.d.message,/tidak tersedia/);assert.equal((await call('GET','/menu')).s,200);});
