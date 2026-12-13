// Sinkronisasi lokal-dulu: data tersimpan di perangkat, antrean perubahan dikirim ke Google Apps Script (Sheet + Drive).
import {ENDPOINT} from './config.js';
const KEY='hapia.db',SK='hapia.sync',EPK='hapia.ep',EMPTY=()=>({ts:0,reqs:[],users:[],me:null,cred:null,out:[],hid:[],ver:0});
// Bila URL skrip di config.js berganti, data lokal dan koneksi lama dibuang agar tidak tersambung ke skrip yang salah.
(()=>{if(!ENDPOINT)return;try{const last=localStorage.getItem(EPK);let st={};try{st=JSON.parse(localStorage.getItem(SK))||{}}catch{}
 const same=last===ENDPOINT||(last==null&&String(st.ep||'').replace(/\s/g,'')===ENDPOINT);
 if(!same){localStorage.removeItem(SK);localStorage.removeItem(KEY)}
 localStorage.setItem(EPK,ENDPOINT)}catch{}})();
let DB;try{DB={...EMPTY(),...JSON.parse(localStorage.getItem(KEY))}}catch{DB=EMPTY()}
const listeners=[];let timer=0,busy=false,started=false;
export const state={st:'off'};
export const db=()=>DB;
export const onChange=f=>listeners.push(f);
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(DB))}catch{}};
const emit=()=>listeners.forEach(f=>f());
export const cfg=()=>{let o={};try{o=JSON.parse(localStorage.getItem(SK))||{}}catch{}return{ep:String(ENDPOINT||o.ep||'').replace(/[\s"'\u201C\u201D\u2018\u2019]/g,''),kode:o.kode||''}};
export const setCfg=o=>localStorage.setItem(SK,JSON.stringify(o));
export const setSt=s=>{state.st=s;emit()};

async function api(body,ms=30000){
 const c=cfg(),cr=DB.cred||{},ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),ms);
 try{const r=await fetch(c.ep,{method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'follow',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({kode:c.kode,user:cr.user,pin:cr.pin,...body}),signal:ctl.signal});return await r.json()}
 finally{clearTimeout(t)}
}
const errTxt={kode:'Kode organisasi tidak cocok.',tunggu:'Terlalu banyak percobaan salah. Tunggu 10 menit.',akun:'Nama atau PIN salah.',ada:'Nama itu sudah terdaftar. Masuk saja, atau pakai nama lain.',data:'Data tidak valid (nama 2 karakter atau lebih, PIN 4 karakter atau lebih).',pendek:'Kode minimal 6 karakter.'};
const fail=r=>r.error==='belumkode'?'Skrip ini belum punya kode organisasi. Pilih Ganti koneksi, lalu buat kode baru.':errTxt[r.error]||'Skrip menolak permintaan. Buat Deployment baru lalu salin URL terbarunya.';
const opErr=e=>/tidak dikenal/i.test(String(e))?'Skrip server belum mendukung hapus. Tempel Code.gs terbaru di Apps Script, lalu buat Deployment baru.':String(e||'Gagal diproses server');

/* ---------- penyambungan ---------- */
export async function connect(ep,kode){
 if(!/^https:\/\/script\.google\.com\/macros\/s\/[^\/\s]+\/exec$/.test(ep)&&!ENDPOINT)return 'URL harus berawalan https://script.google.com/macros/s/ dan berakhiran /exec';
 if(kode.length<6)return 'Kode organisasi minimal 6 karakter';
 setCfg({ep,kode});
 try{let r=await api({aksi:'ping'});if(r.error==='belumkode'){r=await api({aksi:'claim'});if(r.ok)r=await api({aksi:'ping'})}
  if(!r.ok){localStorage.removeItem(SK);return fail(r)}}
 catch{localStorage.removeItem(SK);return 'Tidak bisa menghubungi skrip. Pastikan URL benar dan Akses diatur "Siapa saja".'}
 return '';
}
export async function login(user,pin){
 DB.cred={user:user.trim(),pin};
 try{const r=await api({aksi:'pull',since:0});if(!r.ok){DB.cred=null;return fail(r)}DB.reqs=[];merge(r);return ''}
 catch{DB.cred=null;return 'Tidak bisa menghubungi server. Periksa koneksi.'}
}
export async function register(nama,dept,pin){
 try{const r=await api({aksi:'daftar',nama,dept,pin,user:nama});if(!r.ok)return fail(r)}catch{return 'Tidak bisa menghubungi server.'}
 return login(nama,pin);
}
export function logout(){DB=EMPTY();persist()}
export const joinLink=()=>{const c=cfg();return location.origin+location.pathname+'#sambung='+encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(c)))))};
export function readJoinLink(){
 const m=location.hash.match(/#sambung=([^&]+)/);if(!m)return false;
 try{const o=JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1])))));if(o.kode){setCfg({ep:o.ep||cfg().ep,kode:o.kode});history.replaceState(null,'',location.pathname+location.search);return true}}catch{}return false;
}

/* ---------- penggabungan data ---------- */
function merge(r){
 if(r.same)return;
 const prev=DB.me?.role;DB.me=r.me;DB.users=r.users;DB.ver=r.ver||1;
 const queued=new Set(DB.out.map(o=>o.cid||o.id)),hid=new Set(DB.hid||[]),m=new Map(DB.reqs.map(x=>[x.id,x]));
 r.reqs.forEach(x=>{if(x.deleted)m.delete(x.id);else if(!queued.has(x.id)&&!hid.has(x.id))m.set(x.id,x)});      // server menang, kecuali perubahan lokal masih antre
 DB.reqs=[...m.values()];DB.ts=r.ts;persist();emit();
 if(prev&&prev!==r.me.role)pull(true);
}
export function optimistic(rec){const i=DB.reqs.findIndex(x=>x.id===rec.id);rec._p=1;i<0?DB.reqs.push(rec):DB.reqs[i]=rec;persist();emit()}
export function removeLocal(ids){DB.reqs=DB.reqs.filter(x=>!ids.includes(x.id));DB.hid=[...new Set([...(DB.hid||[]),...ids])];persist();emit()}   // id disembunyikan sampai server memastikan
export async function delUser(id){const r=await api({aksi:'hapususer',id});if(!r.ok)return r.error==='izin'?'Hanya Ketua Umum yang boleh menghapus akun.':'Gagal menghapus akun.';await pull();return ''}
export function queue(op){DB.out.push(op);persist();setSt('wait');clearTimeout(timer);timer=setTimeout(flush,800)}

/* ---------- kirim dan ambil ---------- */
const kicked=()=>{DB=EMPTY();persist();alert('Akun Anda sudah dihapus atau PIN berubah. Silakan masuk kembali.');location.reload()};
export async function flush(){
 if(busy||!DB.cred)return;if(!DB.out.length)return pull();
 if(!navigator.onLine)return setSt('off');
 busy=true;setSt('busy');
 try{const sent=DB.out.slice(),r=await api({aksi:'ops',ops:sent});
  if(!r.ok){if(r.error==='akun')return kicked();setSt(r.error==='kode'?'kode':'err');busy=false;return}
  DB.out=DB.out.filter(o=>!sent.includes(o));
  const rm=new Map(r.res.map(x=>[x.cid,x])),hap=sent.filter(o=>o.t==='hapus');
  if(hap.length){DB.hid=(DB.hid||[]).filter(i=>!hap.some(o=>(o.ids||[]).includes(i)));
   const n=hap.filter(o=>rm.get(o.cid)?.ok).reduce((a,o)=>a+(o.ids||[]).length,0);
   if(n)window.dispatchEvent(new CustomEvent('hapia:msg',{detail:n+' pengajuan terhapus dari server'}))}
  const bad=r.res.filter(x=>!x.ok);bad.forEach(x=>{DB.reqs=DB.reqs.filter(q=>!(q.id===x.cid&&q._p&&q.history.length===1))});
  persist();busy=false;
  if(bad.length){window.dispatchEvent(new CustomEvent('hapia:err',{detail:opErr(bad[0].error)}));await pull(true)}else await pull();
  if(DB.out.length)flush();
 }catch{setSt('err');busy=false}
}
export async function pull(full=false){
 if(!DB.cred||busy&&!full)return;
 try{const r=await api({aksi:'pull',since:full?0:DB.ts});
  if(!r.ok){if(r.error==='akun')return kicked();setSt(r.error==='kode'?'kode':'err');return}
  if(full){const keep=new Set(DB.out.map(o=>o.cid||o.id));DB.reqs=DB.reqs.filter(x=>keep.has(x.id))}
  merge(r);setSt('ok');
 }catch{setSt(navigator.onLine?'err':'off')}
}
export function start(){
 if(started)return;started=true;
 setInterval(()=>{if(!document.hidden)flush()},20000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush()});
 addEventListener('online',()=>flush());
 flush();
}
export async function setRole(id,role){const r=await api({aksi:'setrole',id,role});if(!r.ok)return r.error==='izin'?'Hanya Ketua Umum yang boleh mengubah peran.':'Gagal mengubah peran.';await pull();return ''}

/* ---------- berkas di Drive ---------- */
const CH=1200000,b64=blob=>new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(String(fr.result).split(',')[1]||'');fr.readAsDataURL(blob)});
export async function upload(file){
 if(!navigator.onLine)throw Error('Unggah berkas butuh koneksi internet.');
 if(file.size>CH*30)throw Error('Berkas terlalu besar (maksimal sekitar 35 MB).');
 const fid=crypto.randomUUID().replace(/-/g,''),n=Math.max(1,Math.ceil(file.size/CH));
 for(let i=0;i<n;i++){const r=await api({aksi:'pdfput',id:fid,i,n,data:await b64(file.slice(i*CH,(i+1)*CH))},60000);if(!r.ok)throw Error('Gagal mengunggah berkas.')}
 return{fid,name:file.name,n,type:file.type};
}
const cache=new Map();
export async function fileUrl(f){
 if(cache.has(f.fid))return cache.get(f.fid);
 const parts=[];for(let i=0;i<f.n;i++){const r=await api({aksi:'pdfget',id:f.fid,i},60000);if(!r.ok)throw Error('Berkas tidak ditemukan di Drive.');parts.push(Uint8Array.from(atob(r.data),c=>c.charCodeAt(0)))}
 const u=URL.createObjectURL(new Blob(parts,{type:f.type||'application/pdf'}));cache.set(f.fid,u);return u;
}
