import axios from 'axios';
const api=axios.create({baseURL:import.meta.env.VITE_API_URL||'http://localhost:4000/api/v1'});
api.interceptors.request.use(c=>{const t=localStorage.getItem('cs_token');if(t)c.headers.Authorization='Bearer '+t;return c;});
export const rupiah=n=>n==null?'—':'Rp'+n.toLocaleString('id-ID');
export const errMsg=e=>e.response?.data?.message||'Tidak dapat terhubung ke server.';
const BASE=api.defaults.baseURL;
export const imgSrc=m=>m.has_image?`${BASE}/menu/${m.id}/image?v=${m.image_version}`:m.image_url;
// Kecilkan foto di browser (maks 900px, JPEG) agar ringan dan di bawah batas 2 MB.
const shrink=f=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,900/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?ok(b):no(new Error('x')),'image/jpeg',0.82);};im.onerror=()=>no(new Error('Berkas bukan gambar yang valid.'));im.src=URL.createObjectURL(f);});
export const uploadPhoto=async(id,file)=>api.put(`/menu/${id}/image`,await shrink(file),{headers:{'Content-Type':'image/jpeg'}});
export default api;
