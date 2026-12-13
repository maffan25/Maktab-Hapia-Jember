import {TEMPLATES,GROUPS,inCols,letter,esc,fmtDate,fmtDay,rupiah} from './templates.js';
import {db,state,onChange,cfg,connect,login,register,logout,joinLink,readJoinLink,optimistic,queue,flush,start,setRole,delUser,removeLocal,upload,fileUrl} from './sync.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ROLE={kadep:'Kepala Departemen',sekretaris:'Sekretaris',ketua:'Ketua Umum',bendahara:'Bendahara',pembina:'Pembina',pdd:'PDD'};
const TYPE={surat:'Surat',anggaran:'Anggaran dana',media:'Media publikasi',proker:'Proker / acara'};
const DESC={surat:'Pilih jenis surat, isi data, surat langsung jadi.',anggaran:'Rincian biaya dan bukti PDF, diperiksa Bendahara.',media:'Flyer, poster, atau media lain. Masuk antrean PDD.',proker:'Rincian acara dan anggaran, melewati Pembina.'};
// Alur: [peran, label tombol]. Ketua Umum yang menyetujui; tanda tangan otomatis kecuali media.
const FLOWS={
 surat:[['sekretaris','Teruskan ke Ketua Umum'],['ketua','Setujui dan tanda tangani'],['sekretaris','Kembalikan ke Kepala Departemen']],
 proker:[['sekretaris','Teruskan ke Pembina'],['pembina','Teruskan ke Ketua Umum'],['ketua','Setujui dan tanda tangani'],['sekretaris','Kembalikan ke Kepala Departemen']],
 anggaran:[['bendahara','Teruskan ke Ketua Umum'],['ketua','Setujui dan tanda tangani'],['bendahara','Kembalikan ke Kepala Departemen']],
 media:[['pdd','Tandai selesai, kirim ke Ketua Umum'],['ketua','Setujui dan serahkan ke Kepala Departemen']]};
const FORMS={
 anggaran:{t:'Pengajuan anggaran dana',items:1,files:'Bukti pendukung (PDF)',title:d=>d.kegiatan,F:[
  {k:'kegiatan',l:'Nama kegiatan'},{k:'tgl',l:'Tanggal kegiatan',t:'date'},{k:'sumber',l:'Sumber dana',t:'select',o:['Kas organisasi','Iuran peserta','Donatur','Lainnya']},{k:'ket',l:'Keterangan',t:'textarea',r:false}]},
 proker:{t:'Pengajuan proker / acara',items:1,files:'Proposal / lampiran (PDF)',title:d=>d.nama,F:[
  {k:'nama',l:'Nama proker / acara'},{k:'tujuan',l:'Tujuan',t:'textarea'},{k:'sasaran',l:'Sasaran peserta'},{k:'tgl',l:'Tanggal pelaksanaan',t:'date'},{k:'lokasi',l:'Lokasi'},{k:'pj',l:'Penanggung jawab / ketua pelaksana'},{k:'rincian',l:'Rincian acara',t:'textarea'}]},
 media:{t:'Permintaan media publikasi',files:'Bahan / referensi (gambar atau PDF)',title:d=>d.judul,F:[
  {k:'judul',l:'Judul / nama kegiatan'},{k:'jenis',l:'Jenis media',t:'select',o:['Flyer pengumuman','Poster','Story / feed Instagram','Video pendek','Lainnya']},{k:'deadline',l:'Dibutuhkan paling lambat',t:'date'},{k:'isi',l:'Teks yang dicantumkan',t:'textarea'},{k:'acuan',l:'Ukuran / platform / acuan desain',r:false},{k:'ket',l:'Catatan tambahan',t:'textarea',r:false}]}};

let me,reqs=[],names={ketua:'Ketua Umum',bendahara:'Bendahara',sekretaris:'Sekretaris'},fresh=null,filter='semua';
let toastT=0;const toast=m=>{const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),Math.min(8000,2400+String(m).length*45))};
const holder=r=>r.status==='proses'?FLOWS[r.type][r.step][0]:null;
const chip=r=>r._p?'<span class="chip">Menunggu sinkron</span>':r.status==='revisi'?`<span class="chip revisi">Revisi: ${r.rev.to==='pdd'?'PDD':'pengaju'}</span>`:`<span class="chip ${r.status}">${r.status==='proses'?'Di meja '+ROLE[holder(r)]:r.status==='selesai'?'Selesai':'Ditolak'}</span>`;
const canAct=r=>r.status==='proses'?holder(r)===me.role&&me.role!=='kadep':r.status==='revisi'?(r.rev.to==='kadep'?r.created_by===me.id:me.role==='pdd'):false;
const ctx=()=>({ketua:names.ketua,bendahara:names.bendahara,sekretaris:names.sekretaris});
addEventListener('online',()=>document.body.classList.remove('offline'));
addEventListener('offline',()=>document.body.classList.add('offline'));

const VER=4;   // versi Code.gs yang dibutuhkan aplikasi ini
let selMode=false;const sel=new Set();

/* ---------- efek ketik ---------- */
const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mkTW=()=>({key:'',i:0,done:false,timer:0}),HOME_TW=mkTW(),AUTH_TW=mkTW();
function typeInto(el,text,st,lag=420){   // mengetik satu kali per sesi; render ulang (sinkron) melanjutkan, tidak mengulang
 if(!el)return;clearTimeout(st.timer);
 if(st.key!==text){st.key=text;st.i=0;st.done=false}
 if(REDUCED)st.done=true;if(st.done)st.i=text.length;
 el.innerHTML=`<span class="sr">${esc(text)}</span><span class="tw-g" aria-hidden="true">${esc(text)}</span><span class="tw-o" aria-hidden="true"><span class="tw-t"></span><i class="tw-c"></i></span>`;
 const t=$('.tw-t',el),c=$('.tw-c',el),paint=()=>{t.textContent=text.slice(0,st.i)};paint();
 if(st.done){c.classList.add('off');return}
 const step=()=>{if(!t.isConnected)return;
  if(st.i>=text.length){st.done=true;setTimeout(()=>c.classList.add('off'),1800);return}
  const ch=text[st.i++];paint();st.timer=setTimeout(step,ch===','?280:ch===' '?80:34+Math.random()*46)};
 st.timer=setTimeout(step,st.i?0:lag);
}

/* ---------- efek tekan ---------- */
const PRESS='.btn,.tile,.row,.tabs a,.filters button,.top button,.ra button,.pill,.tl2';
const lift=()=>$$('.pressing').forEach(x=>x.classList.remove('pressing'));
document.addEventListener('pointerdown',e=>{const t=e.target.closest?.(PRESS);if(!t||t.disabled)return;
 const r=t.getBoundingClientRect();t.style.setProperty('--px',(e.clientX-r.left)+'px');t.style.setProperty('--py',(e.clientY-r.top)+'px');
 t.classList.add('pressing');setTimeout(lift,1600);
 if(t.classList.contains('btn')&&navigator.vibrate)try{navigator.vibrate(6)}catch{}},{passive:true});
['pointerup','pointercancel','dragend','scroll'].forEach(ev=>addEventListener(ev,lift,{passive:true,capture:true}));
document.addEventListener('touchstart',()=>{},{passive:true});   // mengaktifkan :active di iOS Safari

/* ---------- dialog konfirmasi ---------- */
function ask({title,msg,ok='Ya',cancel='Batal',danger=false}){
 return new Promise(res=>{
  const o=document.createElement('div');o.className='overlay';
  o.innerHTML=`<div class="modal ask" role="alertdialog" aria-modal="true" aria-labelledby="ak-t" aria-describedby="ak-m"><h3 id="ak-t">${esc(title)}</h3><p id="ak-m" class="lead">${esc(msg)}</p><div class="btns"><button type="button" class="btn ghost" data-v="0">${esc(cancel)}</button><button type="button" class="btn ${danger?'danger':''}" data-v="1">${esc(ok)}</button></div></div>`;
  const key=e=>{if(e.key==='Escape')done(false)},done=v=>{removeEventListener('keydown',key);o.classList.add('bye');setTimeout(()=>o.remove(),170);res(v)};
  o.onclick=e=>{if(e.target===o)return done(false);const b=e.target.closest('[data-v]');if(b)done(b.dataset.v==='1')};
  document.body.append(o);addEventListener('keydown',key);$('[data-v="0"]',o).focus();
 });
}

/* ---------- hapus pengajuan (Ketua Umum) ---------- */
async function removeReqs(ids,label,opts={}){
 const n=ids.length;if(!n)return false;
 const ok=await ask({title:n===1?'Hapus pengajuan ini?':`Hapus ${n} pengajuan?`,
  msg:(n===1?`“${label||'Pengajuan'}” akan dihapus permanen`:`${n} pengajuan akan dihapus permanen`)+' beserta berkasnya di Drive. Tindakan ini tidak bisa dibatalkan.',ok:'Hapus permanen',danger:true});
 if(!ok)return false;
 if(opts.leave)location.hash='#/';
 removeLocal(ids);sel.clear();
 for(let i=0;i<ids.length;i+=40)queue({t:'hapus',cid:crypto.randomUUID(),ids:ids.slice(i,i+40)});
 toast(navigator.onLine?'Menghapus…':'Dihapus di perangkat ini, dikirim saat online');
 return true;
}

/* ---------- data dan sinkronisasi ---------- */
const SYT={off:'Offline',wait:'Menunggu',busy:'Sinkron…',ok:'Tersinkron',err:'Gagal',kode:'Kode salah',akun:'Akun ditolak'};
function refresh(){const D=db();me=D.me?{id:D.me.id,name:D.me.nama,dept:D.me.dept,role:D.me.role}:null;
 reqs=D.reqs.slice().sort((x,y)=>new Date(y.created_at)-new Date(x.created_at));D.users.forEach(u=>{if(names[u.role])names[u.role]=u.nama})}
const pill=()=>{const b=$('#sync');if(b){b.dataset.st=state.st;$('.sy-t',b).textContent=SYT[state.st]+(db().out.length?` (${db().out.length})`:'')}
 const vb=$('#vb');if(vb){const old=me?.role==='ketua'&&db().ver&&db().ver<VER;vb.hidden=!old;if(old)vb.innerHTML='Skrip server belum versi terbaru, jadi menghapus pengajuan bisa gagal. Tempel <b>Code.gs</b> terbaru di Apps Script, lalu buat <b>Deployment baru</b>.'}};
let lastSig='';
onChange(()=>{refresh();pill();const D=db(),sig=JSON.stringify([D.ts,D.out.length,D.users.length,D.reqs.map(r=>r.id+r.step+r.status+(r._p?1:0))]);
 if(sig===lastSig)return;lastSig=sig;if($('#v')&&!location.hash.startsWith('#/baru')&&!$('textarea:focus,input:focus,select:focus'))route(true)});
addEventListener('hapia:err',e=>toast(e.detail));addEventListener('hapia:msg',e=>toast(e.detail));

/* ---------- masuk dan kerangka ---------- */
function authView(note=''){
 const c=cfg(),conn=!c.ep||!c.kode;let reg=false;
 document.body.innerHTML=`<div class="auth"><img src="logo.png" alt=""><h1>HAPIA Office</h1><p class="salam" id="salam"></p><p class="lead" style="text-align:center">${conn?'Sambungkan ke data organisasi':'Masuk ke akun Anda'}</p>
 <form id="af">${conn?`${c.ep?'':'<label class="f"><span>URL Apps Script (berakhiran /exec)</span><input name="ep" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" required></label>'}
  <label class="f"><span>Kode organisasi</span><input name="kode" type="password" minlength="6" autocomplete="off" required></label>
  <p class="lead">Pertama kali? Kode yang Anda buat di sini menjadi kode organisasi. Pengurus lain cukup membuka tautan sambung atau memindai QR dari menu sinkronisasi.</p><button class="btn" id="go">Sambungkan</button>`
 :`<label class="f" id="nm"><span>Nama</span><input name="nama" required autocomplete="username"></label><label class="f" id="dp" hidden><span>Departemen / jabatan</span><input name="dept" placeholder="mis. Departemen Dakwah"></label>
  <label class="f"><span>PIN (minimal 4 karakter)</span><input name="pin" type="password" minlength="4" required autocomplete="current-password"></label>
  <button class="btn" id="go">Masuk</button><button class="btn ghost" type="button" id="sw">Belum punya akun? Daftar</button><button class="btn ghost" type="button" id="re">Ganti koneksi</button>`}
 <p id="am" class="lead">${note}</p></form></div><div id="toast"></div>`;
 typeInto($('#salam'),'Assalamu’alaikum warahmatullahi wabarakatuh',AUTH_TW,350);
 if(!conn){$('#sw').onclick=()=>{reg=!reg;$('#dp').hidden=!reg;$('#go').textContent=reg?'Daftar':'Masuk';$('#sw').textContent=reg?'Sudah punya akun? Masuk':'Belum punya akun? Daftar'};
  $('#re').onclick=()=>{localStorage.removeItem('hapia.sync');authView()}}
 $('#af').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),b=$('#go');b.disabled=true;$('#am').textContent='Menghubungkan…';
  const m=conn?await connect(f.ep||c.ep,f.kode):reg?await register(f.nama,f.dept||'',f.pin):await login(f.nama,f.pin);
  if(m){b.disabled=false;return $('#am').textContent=m}conn?authView():boot()};
}
function boot(){
 const jl=readJoinLink();if(!cfg().ep||!cfg().kode||!db().cred||!db().me)return authView(jl?'Perangkat tersambung. Silakan masuk.':'');
 refresh();
 document.body.innerHTML=`<header class="top"><img src="logo.png" alt=""><b>HAPIA Office<small>${esc(me.name)}, ${ROLE[me.role]}</small></b>${me.role==='ketua'?'<a class="tl2" href="#/pengguna">Pengguna</a>':''}<button class="pill" id="sync" data-st="off" aria-label="Sinkronisasi"><i class="dot"></i><span class="sy-t">Offline</span></button><button id="out">Keluar</button></header><div class="off">Anda sedang offline. Perubahan disimpan dan dikirim saat online.</div><div class="vbar" id="vb" hidden></div><main id="v"></main><nav class="tabs"><a href="#/" data-t="home">Beranda</a><a href="#/baru" data-t="baru">Ajukan</a></nav><div id="toast"></div>`;
 $('#out').onclick=async()=>{if(db().out.length&&!await ask({title:'Keluar sekarang?',msg:'Ada perubahan yang belum terkirim dan akan hilang bila Anda keluar.',ok:'Tetap keluar',danger:true}))return;logout();location.reload()};
 $('#sync').onclick=syModal;if(!navigator.onLine)document.body.classList.add('offline');
 addEventListener('hashchange',()=>route());route();pill();start();
 if(jl)toast('Perangkat tersambung');
}
function syModal(){
 let qr='';try{qr=QR.svg(QR.make(joinLink()),{border:2,dark:'#33301F',light:'#ffffff'})}catch{}
 const o=document.createElement('div');o.className='overlay';
 o.innerHTML=`<div class="modal" role="dialog" aria-modal="true"><h3>Sinkronisasi</h3><p>Status: <b>${SYT[state.st]}</b>. Perubahan menunggu kirim: ${db().out.length}.</p><div class="qrbox">${qr}</div>
 <p class="lead">Pindai QR atau buka tautan di perangkat lain untuk tersambung ke data organisasi yang sama. Setiap orang tetap masuk dengan nama dan PIN sendiri. Jangan bagikan ke pihak di luar pengurus.</p>
 <div class="btns"><button class="btn" id="m-l">Salin tautan sambung</button><button class="btn ghost" id="m-n">Sinkronkan sekarang</button><button class="btn ghost" id="m-x">Tutup</button></div></div>`;
 document.body.append(o);const x=()=>o.remove();o.onclick=e=>{if(e.target===o)x()};$('#m-x',o).onclick=x;
 $('#m-n',o).onclick=()=>{x();flush();toast('Menyinkronkan…')};
 $('#m-l',o).onclick=async()=>{try{await navigator.clipboard.writeText(joinLink());toast('Tautan sambung disalin')}catch{prompt('Salin tautan ini:',joinLink())}};
}
function users(v){
 if(me.role!=='ketua')return home(v);
 v.innerHTML=`<a href="#/">← Beranda</a><h1 style="margin-top:8px">Pengguna</h1><p class="lead">Atur peran setiap akun. Pendaftar baru otomatis menjadi Kepala Departemen.</p><div class="list">${db().users.map(u=>`<div class="row"><b>${esc(u.nama)}</b>${u.id===me.id?'<span class="chip">Anda</span>':`<span class="ra" style="gap:6px"><select data-id="${u.id}" aria-label="Peran ${esc(u.nama)}">${Object.entries(ROLE).map(([k,l])=>`<option value="${k}" ${k===u.role?'selected':''}>${l}</option>`).join('')}</select><button type="button" class="rdel" data-del="${u.id}" data-n="${esc(u.nama)}" aria-label="Hapus akun ${esc(u.nama)}" style="width:auto;padding:0 10px">Hapus</button></span>`}<span class="m">${esc(u.dept||'-')}</span></div>`).join('')}</div>`;
 $$('[data-del]',v).forEach(b=>b.onclick=async()=>{if(!await ask({title:`Hapus akun ${b.dataset.n}?`,msg:'Pengajuan yang pernah dibuatnya tetap ada.',ok:'Hapus akun',danger:true}))return;toast(await delUser(b.dataset.del)||'Akun dihapus')});
 $$('select[data-id]',v).forEach(s=>s.onchange=async()=>toast(await setRole(s.dataset.id,s.value)||'Peran diperbarui'));
}

/* ---------- router ---------- */
function route(soft){
 const [,a,b,c]=location.hash.slice(1).split('/');const v=$('#v');if(!v)return;
 if(a){selMode=false;sel.clear()}
 $$('.tabs a').forEach(x=>x.classList.toggle('on',x.dataset.t===(a==='baru'?'baru':!a||a==='r'?'home':'')));if(!soft)scrollTo(0,0);
 if(a==='baru'&&!b)return pick(v);
 if(a==='baru'&&b==='surat'&&!c)return pickLetter(v);
 if(a==='baru')return form(v,b,c);
 if(a==='pengguna')return users(v);
 if(a==='ubah'){const r=reqs.find(x=>x.id===b);return r&&r.status==='revisi'&&r.rev.to==='kadep'&&r.created_by===me.id?form(v,r.type,r.template,r):(location.hash='#/')}
 if(a==='r')return detail(v,b);
 home(v);
}

/* ---------- beranda ---------- */
function home(v){
 const todo=reqs.filter(canAct).sort((x,y)=>new Date(x.created_at)-new Date(y.created_at));
 const list=reqs.filter(r=>filter==='semua'||r.status===filter);
 const canDel=me.role==='ketua',pickMode=canDel&&selMode;
 [...sel].forEach(id=>{if(!reqs.some(r=>r.id===id))sel.delete(id)});
 const inner=r=>`<b>${esc(r.title)}</b>${chip(r)}<span class="m">${TYPE[r.type]}, ${esc(r.by_name)} (${esc(r.dept||'-')}), ${fmtDate(r.created_at)}</span>`;
 const row=r=>`<a class="row" href="#/r/${r.id}">${inner(r)}</a>`;
 const prow=r=>`<label class="row pick"><input type="checkbox" class="ck" data-id="${r.id}" ${sel.has(r.id)?'checked':''} aria-label="Pilih ${esc(r.title)}">${inner(r)}</label>`;
 v.classList.toggle('selmode',pickMode);
 v.innerHTML=`<h1 class="greet" id="greet"></h1><p class="lead">${me.role==='kadep'?'Ajukan surat, anggaran, media, atau proker dan pantau posisinya.':'Berikut pengajuan yang menunggu Anda.'}</p>
 ${me.role==='kadep'&&!todo.length?'':`<div class="sec"><h2>${me.role==='pdd'?'Antrean PDD':me.role==='kadep'?'Perlu revisi Anda':'Menunggu tindakan Anda'}</h2><span>${todo.length}</span></div><div class="list">${todo.map(row).join('')||'<div class="empty">Tidak ada yang menunggu. Semua sudah ditangani.</div>'}</div>`}
 <div class="sec"><h2>Semua pengajuan</h2><span class="secb">${canDel&&list.length?`<button class="btn ghost sm" id="selt" type="button">${pickMode?'Selesai':'Pilih'}</button>`:''}<a class="btn sm" href="#/baru">Ajukan baru</a></span></div>
 <div class="filters">${['semua','proses','revisi','selesai','ditolak'].map(f=>`<button data-f="${f}" class="${f===filter?'on':''}">${f[0].toUpperCase()+f.slice(1)}</button>`).join('')}</div>
 <div class="list">${list.map(pickMode?prow:row).join('')||'<div class="empty">Belum ada pengajuan. Mulai dengan tombol Ajukan baru.</div>'}</div>`;
 typeInto($('#greet'),`Assalamu’alaikum, ${me.name.split(' ')[0]}`,HOME_TW);
 $$('.filters button').forEach(b=>b.onclick=()=>{filter=b.dataset.f;home(v)});
 const st=$('#selt');if(st)st.onclick=()=>{selMode=!selMode;sel.clear();home(v)};
 if(pickMode){
  const bar=document.createElement('div');bar.className='selbar';
  bar.innerHTML=`<label><input type="checkbox" class="ck" id="selall" aria-label="Pilih semua"><span>Semua</span></label><em id="selc"></em><button class="btn danger sm" id="seldel" type="button">Hapus</button>`;v.append(bar);
  const upd=()=>{const n=sel.size;$('#selc').textContent=n?`${n} dipilih`:'Pilih pengajuan';$('#seldel').disabled=!n;$('#selall').checked=n>0&&list.every(r=>sel.has(r.id))};
  $$('.ck[data-id]',v).forEach(c=>c.onchange=()=>{c.checked?sel.add(c.dataset.id):sel.delete(c.dataset.id);upd()});
  $('#selall').onchange=e=>{list.forEach(r=>e.target.checked?sel.add(r.id):sel.delete(r.id));$$('.ck[data-id]',v).forEach(c=>c.checked=e.target.checked);upd()};
  $('#seldel').onclick=()=>removeReqs([...sel]);
  upd();
 }
 const old=reqs.filter(r=>r.status==='selesai'||r.status==='ditolak');
 if(canDel&&!pickMode&&old.length){const b=document.createElement('button');b.className='btn bad';b.type='button';b.style.marginTop='16px';b.textContent=`Bersihkan riwayat (${old.length} selesai / ditolak)`;b.onclick=()=>removeReqs(old.map(r=>r.id));v.append(b)}
}
const pick=v=>v.innerHTML=`<h1>Mau mengajukan apa?</h1><p class="lead">Pilih jenis pengajuan.</p><div class="tiles">${Object.keys(TYPE).map(k=>`<a class="tile" href="#/baru/${k}"><h2>${TYPE[k]}</h2><p>${DESC[k]}</p></a>`).join('')}</div>`;
const pickLetter=v=>v.innerHTML=`<h1>Jenis surat</h1><p class="lead">24 template resmi HAPIA Jember.</p>${Object.entries(GROUPS).map(([g,ks])=>`<div class="sec"><h2>${g}</h2></div><div class="list">${ks.map(k=>`<a class="row" href="#/baru/surat/${k}"><b>${TEMPLATES[k].n}</b></a>`).join('')}</div>`).join('')}`;

/* ---------- formulir ---------- */
const tbBlock=(tpl,k)=>tpl.body.find(b=>b.tb===k);
let EDIT=null;
const ctl='<span class="ra"><button type="button" class="rup" aria-label="Naikkan baris">↑</button><button type="button" class="rdn" aria-label="Turunkan baris">↓</button><button type="button" class="rdel" aria-label="Hapus baris">✕</button></span>';
const tblRow=(cs,pre=[])=>`<div class="ir">${cs.map((c,i)=>`<input type="${c.m||c.n?'number':'text'}" ${c.m||c.n?'min="0" step="any"':''} placeholder="${esc(c.h)}" aria-label="${esc(c.h)}" value="${esc(pre[i]||'')}">`).join('')}${ctl}</div>`;
const tblField=(f,tpl)=>{const cs=inCols(tbBlock(tpl,f.k)),rows=EDIT?.data?.[f.k]?.length?EDIT.data[f.k]:f.pre||[[],[],[]];return `<div class="f"><span>${f.l}</span><div class="tblw"><div class="tbl" data-k="${f.k}" style="--n:${cs.length}">${rows.map(p=>tblRow(cs,p)).join('')}</div></div><button type="button" class="btn ghost addrow" data-k="${f.k}">Tambah baris</button></div>`};
const fld=f=>f.t==='table'?tblField(f,TEMPLATES[EDIT?EDIT.template:location.hash.split('/')[3]]):`<label class="f"><span>${f.l}</span>${f.t==='textarea'?`<textarea name="${f.k}" rows="3" ${f.r===false?'':'required'}></textarea>`:f.t==='select'?`<select name="${f.k}">${f.o.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input name="${f.k}" type="${f.t||'text'}" ${f.t==='number'?'step="any"':''} placeholder="${esc(f.p||'')}" ${f.r===false?'':'required'}>`}</label>`;
function revNote(r){const h=[...r.history].reverse().find(x=>x.act==='Meminta revisi');return h?`<b>${esc(h.by)} (${ROLE[h.role]}):</b> ${esc(h.note||'-')}`:'-'}
function form(v,type,tid,edit){
 EDIT=edit||null;const tpl=type==='surat'?TEMPLATES[tid]:null,def=FORMS[type];if(!tpl&&!def)return pick(v);
 const F=tpl?tpl.F:def.F;
 v.innerHTML=`<h1>${edit?'Perbaiki pengajuan':tpl?tpl.n:def.t}</h1>${edit?`<div class="note" style="margin:10px 0">${revNote(edit)}</div>`:''}<p class="lead">${edit?'Perbaiki isian di bawah, lalu ajukan ulang.':'Isi data berikut'+(tpl?'. Surat langsung dibuat setelah dikirim.':'.')}</p><form id="f">${F.map(fld).join('')}
 ${def?.items?`<div class="f"><span>Rincian biaya</span><div class="items" id="it"></div><button type="button" class="btn ghost" id="add">Tambah baris</button><p class="tot">Total <b id="tot">Rp 0</b></p></div>`:''}
 ${def?.files?`${edit?.files?.length?`<p class="lead" style="margin:0">Berkas terlampir tetap dipakai: ${edit.files.map(f=>esc(f.name)).join(', ')}</p>`:''}<label class="f"><span>${def.files}${edit?' (tambahan)':''}</span><input type="file" name="files" multiple accept="${type==='media'?'image/*,':''}application/pdf"></label>`:''}
 ${edit?'<label class="f"><span>Catatan perbaikan (opsional)</span><textarea name="revnote" rows="2"></textarea></label>':''}
 <button class="btn" id="send">${edit?'Ajukan ulang':'Kirim pengajuan'}</button></form>`;
 if(edit)F.filter(f=>f.t!=='table').forEach(f=>{const el=$(`[name="${f.k}"]`);if(el)el.value=edit.data[f.k]??''});
 if(def?.items){const sum=()=>$('#tot').textContent=rupiah(items().reduce((s,i)=>s+i.q*i.h,0)),
   add=(p={})=>{const d=document.createElement('div');d.className='ir';d.innerHTML=`<input placeholder="Uraian" value="${esc(p.u||'')}"><input type="number" min="0" placeholder="Qty" value="${p.q??''}"><input placeholder="Satuan" value="${esc(p.s||'')}"><input type="number" min="0" placeholder="Harga (Rp)" value="${p.h??''}">${ctl}`;$('#it').append(d)};
  $('#it').oninput=sum;const rs=edit?.data?.items?.length?edit.data.items:[{},{}];rs.forEach(add);sum();$('#add').onclick=()=>add()}
 $('#f').onclick=e=>{
  const rb=e.target.closest('.ra button');
  if(rb){const row=rb.closest('.ir'),w=row.parentElement;
   if(rb.classList.contains('rup')&&row.previousElementSibling)w.insertBefore(row,row.previousElementSibling);
   else if(rb.classList.contains('rdn')&&row.nextElementSibling)w.insertBefore(row.nextElementSibling,row);
   else if(rb.classList.contains('rdel')){if(w.children.length>1)row.remove();else $$('input',row).forEach(i=>i.value='')}
   w.dispatchEvent(new Event('input',{bubbles:true}));return}
  const b=e.target.closest('.addrow');if(!b)return;const w=$(`.tbl[data-k="${b.dataset.k}"]`),n=w.lastElementChild.cloneNode(true);$$('input',n).forEach(i=>i.value='');w.append(n)};
 $('#f').onsubmit=async e=>{e.preventDefault();const b=$('#send');b.disabled=true;b.textContent='Mengirim…';
  try{const fd=new FormData(e.target),data={};F.forEach(f=>data[f.k]=fd.get(f.k));
   F.filter(f=>f.t==='table').forEach(f=>{data[f.k]=$$(`.tbl[data-k="${f.k}"] .ir`).map(r=>$$('input',r).map(i=>i.value.trim())).filter(r=>r.some(Boolean));if(f.r!==false&&!data[f.k].length)throw Error('Isi minimal satu baris pada: '+f.l)});
   if(def?.items){data.items=items();if(!data.items.length)throw Error('Isi minimal satu baris rincian biaya.')}
   const files=[];for(const f of fd.getAll('files'))if(f.size)files.push(await upload(f));
   const title=tpl?`${tpl.n}: ${data.kegiatan||data.acara||data.judul||data.nama||data.divisi||data.periode||data.pihak||data.target||data.penerima||data.instansi||data.mitra||''}`:def.title(data);
   const now=new Date().toISOString();
   if(edit){const note=fd.get('revnote')||'',allF=[...(edit.files||[]),...files];
    optimistic({...edit,title,data,files:allF,step:edit.rev.back,status:'proses',rev:null,signed:false,updated_at:now,history:[...edit.history,{at:now,by:me.name,role:me.role,act:'Mengajukan ulang setelah revisi',note}]});
    queue({t:'resubmit',id:edit.id,note,req:{title,data,files:allF}});toast(navigator.onLine?'Diajukan ulang':'Tersimpan, dikirim saat online');location.hash='#/r/'+edit.id;return}
   const cid=crypto.randomUUID();
   optimistic({id:cid,type,template:tid||null,title,data,files,nomor:type==='surat'?'(menunggu sinkron)':null,created_by:me.id,by_name:me.name,dept:me.dept,step:0,status:'proses',signed:false,history:[{at:now,by:me.name,role:me.role,act:'Mengajukan'}],created_at:now,updated_at:now});
   queue({t:'submit',cid,req:{type,template:tid||null,title,data,files}});
   toast(navigator.onLine?'Pengajuan dikirim':'Tersimpan, dikirim saat online');location.hash='#/r/'+cid}
  catch(err){toast(err.message);b.disabled=false;b.textContent=edit?'Ajukan ulang':'Kirim pengajuan'}};
}
const items=()=>$$('#it .ir').map(r=>{const i=$$('input',r);return{u:i[0].value,q:+i[1].value||0,s:i[2].value,h:+i[3].value||0}}).filter(i=>i.u);

/* ---------- dokumen ---------- */
function sig(r,cols){
 const media=r.type==='media',isNew=fresh===r.id,cs=cols.length===1?[null,...cols]:cols,w=Math.floor(100/cs.length);   // satu penanda tangan ditaruh di kolom kanan
 const mark=c=>!c.stamp?'':r.signed?`<img class="stamp ${isNew?'drop':''}" src="stempel.png" alt="Tanda tangan dan stempel">`:media&&r.status==='selesai'?'<b>DISETUJUI</b>':'<em class="np">menunggu persetujuan</em>';
 const row=(f,st='')=>`<tr>${cs.map(c=>`<td width="${w}%" style="${st}">${c?f(c):''}</td>`).join('')}</tr>`;
 return `<table class="sig">${row(c=>[c.lab,c.role].filter(Boolean).join('<br>'))}${row(mark,'height:124px;vertical-align:middle')}${row(c=>`<u>${c.name}</u>`)}</table>`;
}
const KT=lab=>({lab,role:'Ketua Umum HAPIA Jember,',name:esc(names.ketua),stamp:1});
const kop=`<div class="kop"><img src="logo.png" alt=""><div><b>HIMPUNAN ALUMNI PESANTREN ISLAM AL IRSYAD</b><b>(HAPIA) CABANG JEMBER</b><span>Jember, Jawa Timur</span></div></div>`;
const kv=a=>`<table class="rows">${a.filter(x=>x[1]).map(([l,x])=>`<tr><td>${l}</td><td>:</td><td>${esc(x)}</td></tr>`).join('')}</table>`;
function docHtml(r){
 const d=r.data;
 if(r.type==='surat'){const t=TEMPLATES[r.template];return letter(t,r,ctx(),cols=>sig(r,cols))}
 const head=`${kop}<h4>${{anggaran:'PENGAJUAN ANGGARAN DANA',proker:'PENGAJUAN PROGRAM KERJA / ACARA',media:'PERMINTAAN MEDIA PUBLIKASI'}[r.type]}</h4>`;
 const base=kv([['Diajukan oleh',`${r.by_name} (${r.dept||'-'})`],['Tanggal pengajuan',fmtDate(r.created_at)]]);
 let body='';
 if(r.type==='anggaran')body=kv([['Kegiatan',d.kegiatan],['Tanggal kegiatan',fmtDay(d.tgl)],['Sumber dana',d.sumber],['Keterangan',d.ket]]);
 if(r.type==='proker')body=kv([['Nama proker',d.nama],['Tujuan',d.tujuan],['Sasaran',d.sasaran],['Waktu',fmtDay(d.tgl)],['Lokasi',d.lokasi],['Penanggung jawab',d.pj],['Rincian acara',d.rincian]]);
 if(r.type==='media')body=kv([['Judul',d.judul],['Jenis media',d.jenis],['Deadline',fmtDay(d.deadline)],['Teks konten',d.isi],['Ukuran / acuan',d.acuan],['Catatan',d.ket]]);
 const it=d.items?.length?`<table class="grid"><tr><th>No</th><th>Uraian</th><th>Qty</th><th>Satuan</th><th>Harga</th><th>Jumlah</th></tr>${d.items.map((i,n)=>`<tr><td>${n+1}</td><td>${esc(i.u)}</td><td class="n">${i.q}</td><td>${esc(i.s)}</td><td class="n">${rupiah(i.h)}</td><td class="n">${rupiah(i.q*i.h)}</td></tr>`).join('')}<tr><th colspan="5">Total</th><th class="n">${rupiah(d.items.reduce((s,i)=>s+i.q*i.h,0))}</th></tr></table>`:'';
 const fl=r.files?.length?`<p>Lampiran: ${r.files.map(f=>esc(f.name)).join(', ')}</p>`:'';
 return head+base+body+it+fl+sig(r,r.type==='anggaran'?[{role:'Bendahara,',name:esc(ctx().bendahara)},KT('Menyetujui,')]:[KT(r.type==='media'?'Disetujui,':'Menyetujui,')]);
}

/* ---------- detail & aksi ---------- */
function detail(v,id){
 const r=reqs.find(x=>x.id===id);if(!r)return v.innerHTML='<div class="empty">Pengajuan tidak ditemukan.</div>';
 const flow=FLOWS[r.type],mine=r.status==='proses'&&canAct(r);
 const steps=['Diajukan',...flow.map(f=>ROLE[f[0]]),'Selesai'].map((s,i)=>`<i class="${r.status==='selesai'||i<=r.step?'d':''} ${r.status==='proses'&&i===r.step+1?'c':''}">${s}</i>`).join('');
 v.innerHTML=`<a href="#/" class="noprint">← Beranda</a><div class="sec noprint"><h1>${esc(r.title)}</h1>${chip(r)}</div><div class="steps noprint">${steps}</div>
 <div class="cols"><div><div class="dl noprint"><button class="btn" id="pdf">Unduh PDF</button><button class="btn ghost" id="doc">Word</button><button class="btn ghost" id="xls">Excel</button><button class="btn ghost" id="json">JSON</button>${me.role==='ketua'?'<button class="btn bad" id="del">Hapus</button>':''}</div>
 <div class="paperwrap"><article class="paper" id="paper">${docHtml(r)}</article></div></div>
<aside class="noprint">${mine?`<div class="card act"><h3>Tindakan Anda</h3>${r.type==='media'&&holder(r)==='pdd'?'<label class="f"><span>Unggah hasil desain</span><input type="file" id="hasil" accept="image/*,application/pdf"></label>':''}<textarea id="note" rows="3" placeholder="Catatan (wajib bila meminta revisi atau menolak)"></textarea><div class="btns"><button class="btn" id="ok">${flow[r.step][1]}</button><button class="btn warn" id="rev">Minta revisi</button><button class="btn bad" id="no">Tolak</button></div></div>`
 :r.status==='revisi'&&canAct(r)?(r.rev.to==='kadep'?`<div class="card act"><h3>Perlu revisi dari Anda</h3><div class="note">${revNote(r)}</div><div class="btns"><a class="btn" href="#/ubah/${r.id}">Perbaiki dan ajukan ulang</a></div></div>`
  :`<div class="card act"><h3>Buat ulang desain</h3><div class="note">${revNote(r)}</div><label class="f"><span>Unggah desain baru</span><input type="file" id="hasil" accept="image/*,application/pdf"></label><textarea id="note" rows="2" placeholder="Catatan untuk Ketua Umum (opsional)"></textarea><div class="btns"><button class="btn" id="redo">Kirim ulang ke Ketua Umum</button></div></div>`):''}
 ${r.files?.length?`<div class="card" style="margin-bottom:12px"><h3>Berkas</h3>${r.files.map((f,i)=>`<p style="margin:6px 0"><a href="#" data-fi="${i}">${esc(f.name)}</a>${f.hasil?' (hasil desain)':''}</p>`).join('')}</div>`:''}
 <div class="card"><h3 style="margin-bottom:10px">Riwayat</h3><ul class="tl">${r.history.map(h=>`<li><b>${esc(h.act)}</b> oleh ${esc(h.by)}<small>${ROLE[h.role]}, ${new Date(h.at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}</small>${h.note?`<div>${esc(h.note)}</div>`:''}</li>`).join('')}</ul></div></aside></div>`;
 $('#pdf').onclick=printFit;$('#doc').onclick=()=>exportDoc(r);$('#xls').onclick=()=>exportXls(r);$('#json').onclick=()=>save(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}),fname(r,'json'));
 if(mine){$('#ok').onclick=()=>act(r,'ok');$('#no').onclick=()=>act(r,'no');$('#rev').onclick=()=>act(r,'rev')}
 if($('#redo'))$('#redo').onclick=()=>act(r,'redo');
 if($('#del'))$('#del').onclick=()=>removeReqs([r.id],r.title,{leave:true});
 $$('[data-fi]').forEach(l=>l.onclick=async e=>{e.preventDefault();const f=r.files[l.dataset.fi];try{toast('Mengunduh dari Drive…');const u=await fileUrl(f);Object.assign(document.createElement('a'),{href:u,download:f.name}).click()}catch(err){toast(err.message)}});
}
function transition(r,kind,note,hasil){
 const flow=FLOWS[r.type],now=new Date().toISOString(),n={...r,files:[...(r.files||[])],history:[...r.history]};let act;
 if(kind==='redo'){if(hasil)n.files.push({...hasil,hasil:true});n.step=r.rev.back;n.status='proses';n.rev=null;act='Mengirim ulang hasil revisi'}
 else if(kind==='rev'){const toPdd=r.type==='media'&&flow[r.step][0]==='ketua';n.status='revisi';n.rev={to:toPdd?'pdd':'kadep',from:me.role,back:toPdd?r.step:0};act='Meminta revisi'}
 else if(kind==='no'){n.status='ditolak';act='Menolak'}
 else{act=flow[r.step][1];if(hasil)n.files.push({...hasil,hasil:true});if(flow[r.step][0]==='ketua'&&r.type!=='media'){n.signed=true;n.signed_at=now}n.step++;if(n.step>=flow.length)n.status='selesai'}
 n.history.push({at:now,by:me.name,role:me.role,act,note});n.updated_at=now;return n;
}
async function act(r,kind){
 const note=($('#note')?.value||'').trim();if((kind==='no'||kind==='rev')&&!note)return toast(kind==='rev'?'Tulis apa yang perlu direvisi di kolom catatan.':'Tulis alasan penolakan di kolom catatan.');
 $$('.act button').forEach(b=>b.disabled=true);
 try{let hasil=null;const h=$('#hasil');if((kind==='ok'||kind==='redo')&&h?.files[0])hasil=await upload(h.files[0]);
  const n=transition(r,kind,note,hasil);if(n.signed&&!r.signed)fresh=r.id;
  optimistic(n);queue({t:'act',id:r.id,step:r.step,kind,note,files:hasil?[hasil]:undefined});
  toast({no:'Pengajuan ditolak',rev:'Permintaan revisi dikirim',redo:'Desain dikirim ulang'}[kind]||(navigator.onLine?'Berhasil diproses':'Tersimpan, dikirim saat online'));detail($('#v'),r.id)}
 catch(e){toast(e.message);$$('.act button').forEach(b=>b.disabled=false)}
}

/* ---------- ekspor ---------- */
const fname=(r,ext)=>`${r.type}_${(r.title||'dokumen').replace(/[^\w]+/g,'-').slice(0,40)}.${ext}`;
const save=(blob,n)=>{const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(blob),download:n});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
const b64=async u=>{const b=await (await fetch(u)).blob();return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})};
function fitScale(){   // skala terkecil (min. 72%) agar dokumen muat satu halaman A4; 1 bila tidak bisa atau memang berhalaman banyak
 const p=$('#paper');if(!p||p.querySelector('.pgb'))return 1;
 const w=document.createElement('div');w.style.cssText='position:fixed;left:-9999px;top:0;width:180mm';
 const c=p.cloneNode(true);c.removeAttribute('id');c.style.cssText='border:0;box-shadow:none;padding:0;max-width:none;margin:0';w.append(c);document.body.append(w);
 const avail=267/25.4*96-6;let res=1;
 for(let s=1;s>=0.72;s=+(s-0.02).toFixed(2)){c.style.zoom=s;if(c.getBoundingClientRect().height<=avail){res=s;break}}
 w.remove();return res;
}
window.hapiaFit=fitScale;
function printFit(){document.documentElement.style.setProperty('--z',fitScale());print()}
addEventListener('afterprint',()=>document.documentElement.style.removeProperty('--z'));
async function exportDoc(r){
 const sc=fitScale();let h=$('#paper').innerHTML;for(const u of ['logo.png','stempel.png'])h=h.split(`src="${u}"`).join(`src="${await b64(u)}"`);
 h=h.replace(/class="stamp[^"]*"/,'height="112"').replace(/class="kop"/,'style="border-bottom:3px double #000"');
 save(new Blob([`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>@page{size:21cm 29.7cm;margin:1.5cm}body{font:${(12*sc).toFixed(1)}pt "Times New Roman"}table.sig{width:100%}table{border-collapse:collapse}.grid td,.grid th{border:1px solid #000}.kop div{text-align:center}</style></head><body>${h}</body></html>`],{type:'application/msword'}),fname(r,'doc'));
}
async function exportXls(r){
 if(!window.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=ok;s.onerror=no;document.head.append(s)}).catch(()=>toast('Gagal memuat pustaka Excel. Periksa koneksi.'));
 if(!window.XLSX)return;const wb=XLSX.utils.book_new(),d=r.data;
 const info=[['Jenis',TYPE[r.type]],['Judul',r.title],['Nomor',r.nomor||''],['Pengaju',r.by_name],['Departemen',r.dept||''],['Status',r.status],...Object.entries(d).filter(([k,v])=>typeof v!=='object'&&v!=null).map(([k,v])=>[k,v])];
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(info),'Data');
 for(const [k,v] of Object.entries(d))if(Array.isArray(v)&&Array.isArray(v[0])){const b=TEMPLATES[r.template]?.body.find(x=>x.tb===k),h=b?inCols(b).map(c=>c.h):[];XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([h,...v]),k.slice(0,30))}
 if(d.items?.length)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(d.items.map(i=>({Uraian:i.u,Qty:i.q,Satuan:i.s,'Harga (Rp)':i.h,'Jumlah (Rp)':i.q*i.h}))),'Rincian');
 XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(r.history.map(h=>({Waktu:h.at,Oleh:h.by,Peran:ROLE[h.role],Aksi:h.act,Catatan:h.note||''}))),'Riwayat');
 XLSX.writeFile(wb,fname(r,'xlsx'));
}
boot();
