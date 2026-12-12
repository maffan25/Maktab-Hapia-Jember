import {SUPABASE_URL,SUPABASE_KEY} from './config.js';
import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import {TEMPLATES,GROUPS,inCols,letter,esc,fmtDate,fmtDay,rupiah,nomor} from './templates.js';

const sb=createClient(SUPABASE_URL,SUPABASE_KEY);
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
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),2600)};
const holder=r=>r.status==='proses'?FLOWS[r.type][r.step][0]:null;
const chip=r=>`<span class="chip ${r.status}">${r.status==='proses'?'Di meja '+ROLE[holder(r)]:r.status==='selesai'?'Selesai':'Ditolak'}</span>`;
const ctx=()=>({ketua:names.ketua,bendahara:names.bendahara,sekretaris:names.sekretaris});
addEventListener('online',()=>{document.body.classList.remove('offline');loadAll().then(route)});
addEventListener('offline',()=>document.body.classList.add('offline'));

/* ---------- data ---------- */
async function loadAll(){
 const [a,b]=await Promise.all([sb.from('requests').select('*').order('created_at',{ascending:false}),sb.from('profiles').select('name,role').in('role',['ketua','bendahara','sekretaris'])]);
 if(a.data)reqs=a.data;(b.data||[]).forEach(p=>names[p.role]=p.name);
}
function subscribe(){sb.channel('rq').on('postgres_changes',{event:'*',schema:'public',table:'requests'},async()=>{await loadAll();if(!$('textarea:focus,input:focus'))route()}).subscribe()}

/* ---------- auth & shell ---------- */
function authView(msg=''){
 document.body.innerHTML=`<div class="auth"><img src="logo.png" alt=""><h1>HAPIA Office</h1><p class="lead" style="text-align:center">Administrasi HAPIA Cabang Jember</p>
 <form id="af"><label class="f" id="nm" hidden><span>Nama lengkap</span><input name="name"></label><label class="f" id="dp" hidden><span>Departemen / jabatan</span><input name="dept" placeholder="mis. Departemen Dakwah"></label>
 <label class="f"><span>Email</span><input name="email" type="email" required autocomplete="email"></label><label class="f"><span>Kata sandi</span><input name="pw" type="password" minlength="6" required autocomplete="current-password"></label>
 <button class="btn" id="go">Masuk</button><button class="btn ghost" type="button" id="sw">Belum punya akun? Daftar</button><p id="am" class="lead">${msg}</p></form></div><div id="toast"></div>`;
 let reg=false;$('#sw').onclick=()=>{reg=!reg;$('#nm').hidden=$('#dp').hidden=!reg;$('#go').textContent=reg?'Daftar':'Masuk';$('#sw').textContent=reg?'Sudah punya akun? Masuk':'Belum punya akun? Daftar'};
 $('#af').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
  const {error}=reg?await sb.auth.signUp({email:f.email,password:f.pw,options:{data:{name:f.name,dept:f.dept}}}):await sb.auth.signInWithPassword({email:f.email,password:f.pw});
  if(error)return $('#am').textContent=error.message;reg?$('#am').textContent='Akun dibuat. Jika diminta, cek email untuk konfirmasi, lalu masuk.':boot()};
}
async function boot(){
 const {data:{session}}=await sb.auth.getSession();if(!session)return authView();
 const {data}=await sb.from('profiles').select('*').eq('id',session.user.id).single();me=data;if(!me)return authView('Profil tidak ditemukan.');
 await loadAll();
 document.body.innerHTML=`<header class="top"><img src="logo.png" alt=""><b>HAPIA Office<small>${esc(me.name)}, ${ROLE[me.role]}</small></b><button id="out">Keluar</button></header><div class="off">Anda sedang offline. Perubahan akan tersinkron saat online.</div><main id="v"></main><nav class="tabs"><a href="#/" data-t="home">Beranda</a><a href="#/baru" data-t="baru">Ajukan</a></nav><div id="toast"></div>`;
 $('#out').onclick=async()=>{await sb.auth.signOut();location.reload()};
 if(!navigator.onLine)document.body.classList.add('offline');
 subscribe();addEventListener('hashchange',route);route();
}

/* ---------- router ---------- */
function route(){
 const [,a,b,c]=location.hash.slice(1).split('/');const v=$('#v');if(!v)return;
 $$('.tabs a').forEach(x=>x.classList.toggle('on',x.dataset.t===(a==='baru'?'baru':!a||a==='r'?'home':'')));scrollTo(0,0);
 if(a==='baru'&&!b)return pick(v);
 if(a==='baru'&&b==='surat'&&!c)return pickLetter(v);
 if(a==='baru')return form(v,b,c);
 if(a==='r')return detail(v,b);
 home(v);
}

/* ---------- beranda ---------- */
function home(v){
 const todo=reqs.filter(r=>holder(r)===me.role&&me.role!=='kadep').sort((x,y)=>new Date(x.created_at)-new Date(y.created_at));
 const list=reqs.filter(r=>filter==='semua'||r.status===filter);
 const row=r=>`<a class="row" href="#/r/${r.id}"><b>${esc(r.title)}</b>${chip(r)}<span class="m">${TYPE[r.type]}, ${esc(r.by_name)} (${esc(r.dept||'-')}), ${fmtDate(r.created_at)}</span></a>`;
 v.innerHTML=`<h1>Assalamu’alaikum, ${esc(me.name.split(' ')[0])}</h1><p class="lead">${me.role==='kadep'?'Ajukan surat, anggaran, media, atau proker dan pantau posisinya.':'Berikut pengajuan yang menunggu Anda.'}</p>
 ${me.role==='kadep'?'':`<div class="sec"><h2>${me.role==='pdd'?'Antrean PDD':'Menunggu tindakan Anda'}</h2><span>${todo.length}</span></div><div class="list">${todo.map(row).join('')||'<div class="empty">Tidak ada yang menunggu. Semua sudah ditangani.</div>'}</div>`}
 <div class="sec"><h2>Semua pengajuan</h2><a class="btn" href="#/baru">Ajukan baru</a></div>
 <div class="filters">${['semua','proses','selesai','ditolak'].map(f=>`<button data-f="${f}" class="${f===filter?'on':''}">${f[0].toUpperCase()+f.slice(1)}</button>`).join('')}</div>
 <div class="list">${list.map(row).join('')||'<div class="empty">Belum ada pengajuan. Mulai dengan tombol Ajukan baru.</div>'}</div>`;
 $$('.filters button').forEach(b=>b.onclick=()=>{filter=b.dataset.f;home(v)});
}
const pick=v=>v.innerHTML=`<h1>Mau mengajukan apa?</h1><p class="lead">Pilih jenis pengajuan.</p><div class="tiles">${Object.keys(TYPE).map(k=>`<a class="tile" href="#/baru/${k}"><h2>${TYPE[k]}</h2><p>${DESC[k]}</p></a>`).join('')}</div>`;
const pickLetter=v=>v.innerHTML=`<h1>Jenis surat</h1><p class="lead">24 template resmi HAPIA Jember.</p>${Object.entries(GROUPS).map(([g,ks])=>`<div class="sec"><h2>${g}</h2></div><div class="list">${ks.map(k=>`<a class="row" href="#/baru/surat/${k}"><b>${TEMPLATES[k].n}</b></a>`).join('')}</div>`).join('')}`;

/* ---------- formulir ---------- */
const tbBlock=(tpl,k)=>tpl.body.find(b=>b.tb===k);
const tblRow=(cs,pre=[])=>`<div class="ir">${cs.map((c,i)=>`<input type="${c.m||c.n?'number':'text'}" ${c.m||c.n?'min="0" step="any"':''} placeholder="${esc(c.h)}" aria-label="${esc(c.h)}" value="${esc(pre[i]||'')}">`).join('')}</div>`;
const tblField=(f,tpl)=>{const cs=inCols(tbBlock(tpl,f.k));return `<div class="f"><span>${f.l}</span><div class="tblw"><div class="tbl" data-k="${f.k}" style="--n:${cs.length}">${(f.pre||[[],[],[]]).map(p=>tblRow(cs,p)).join('')}</div></div><button type="button" class="btn ghost addrow" data-k="${f.k}">Tambah baris</button></div>`};
const fld=f=>f.t==='table'?tblField(f,TEMPLATES[location.hash.split('/')[3]]):`<label class="f"><span>${f.l}</span>${f.t==='textarea'?`<textarea name="${f.k}" rows="3" ${f.r===false?'':'required'}></textarea>`:f.t==='select'?`<select name="${f.k}">${f.o.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input name="${f.k}" type="${f.t||'text'}" placeholder="${esc(f.p||'')}" ${f.r===false?'':'required'}>`}</label>`;
function form(v,type,tid){
 const tpl=type==='surat'?TEMPLATES[tid]:null,def=FORMS[type];if(!tpl&&!def)return pick(v);
 const F=tpl?tpl.F:def.F;
 v.innerHTML=`<h1>${tpl?tpl.n:def.t}</h1><p class="lead">Isi data berikut${tpl?'. Surat langsung dibuat setelah dikirim.':'.'}</p><form id="f">${F.map(fld).join('')}
 ${def?.items?`<div class="f"><span>Rincian biaya</span><div class="items" id="it"></div><button type="button" class="btn ghost" id="add">Tambah baris</button><p class="tot">Total <b id="tot">Rp 0</b></p></div>`:''}
 ${def?.files?`<label class="f"><span>${def.files}</span><input type="file" name="files" multiple accept="${type==='media'?'image/*,':''}application/pdf"></label>`:''}
 <button class="btn" id="send">Kirim pengajuan</button></form>`;
 if(def?.items){const add=()=>{const d=document.createElement('div');d.className='ir';d.innerHTML='<input placeholder="Uraian"><input type="number" min="0" placeholder="Qty"><input placeholder="Satuan"><input type="number" min="0" placeholder="Harga (Rp)">';d.oninput=sum;$('#it').append(d)};
  const sum=()=>$('#tot').textContent=rupiah(items().reduce((s,i)=>s+i.q*i.h,0));add();add();$('#add').onclick=add}
 $('#f').onclick=e=>{const b=e.target.closest('.addrow');if(!b)return;const w=$(`.tbl[data-k="${b.dataset.k}"]`),n=w.lastElementChild.cloneNode(true);$$('input',n).forEach(i=>i.value='');w.append(n)};
 $('#f').onsubmit=async e=>{e.preventDefault();const b=$('#send');b.disabled=true;b.textContent='Mengirim…';
  try{const fd=new FormData(e.target),data={};F.forEach(f=>data[f.k]=fd.get(f.k));F.filter(f=>f.t==='table').forEach(f=>{data[f.k]=$$(`.tbl[data-k="${f.k}"] .ir`).map(r=>$$('input',r).map(i=>i.value.trim())).filter(r=>r.some(Boolean));if(f.r!==false&&!data[f.k].length)throw Error('Isi minimal satu baris pada: '+f.l)});if(def?.items){data.items=items();if(!data.items.length)throw Error('Isi minimal satu baris rincian biaya.')}
   const files=[];for(const f of fd.getAll('files'))if(f.size)files.push(await upload(f));
   const year=new Date().getFullYear(),seq=reqs.filter(r=>r.type==='surat'&&new Date(r.created_at).getFullYear()===year).length+1,now=new Date().toISOString();
   const title=tpl?`${tpl.n}: ${data.kegiatan||data.acara||data.judul||data.nama||data.divisi||data.periode||data.pihak||data.target||data.penerima||data.instansi||data.mitra||''}`:def.title(data);
   const {data:row,error}=await sb.from('requests').insert({type,template:tid||null,title,data,files,nomor:type==='surat'?nomor(seq,now):null,created_by:me.id,by_name:me.name,dept:me.dept,step:0,status:'proses',history:[{at:now,by:me.name,role:me.role,act:'Mengajukan'}]}).select().single();
   if(error)throw error;reqs.unshift(row);toast('Pengajuan terkirim');location.hash='#/r/'+row.id}
  catch(err){toast(err.message);b.disabled=false;b.textContent='Kirim pengajuan'}};
}
const items=()=>$$('#it .ir').map(r=>{const i=$$('input',r);return{u:i[0].value,q:+i[1].value||0,s:i[2].value,h:+i[3].value||0}}).filter(i=>i.u);
async function upload(f){const p=`${me.id}/${Date.now()}_${f.name.replace(/[^\w.-]/g,'_')}`;const {error}=await sb.storage.from('bukti').upload(p,f);if(error)throw error;return{name:f.name,url:sb.storage.from('bukti').getPublicUrl(p).data.publicUrl}}

/* ---------- dokumen ---------- */
function sig(r,cols){
 const media=r.type==='media',isNew=fresh===r.id;
 const mark=c=>!c.stamp?'':r.signed?`<img class="stamp ${isNew?'drop':''}" src="stempel.png" alt="Tanda tangan dan stempel">`:media&&r.status==='selesai'?'<b>DISETUJUI</b>':'<em class="np">menunggu persetujuan</em>';
 return `<div class="sig" style="--c:${cols.length}">${cols.map(c=>`<div><p>${[c.lab,c.role].filter(Boolean).join('<br>')}</p><span class="sp">${mark(c)}</span><u>${c.name}</u></div>`).join('')}</div>`;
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
 const flow=FLOWS[r.type],mine=holder(r)===me.role&&me.role!=='kadep';
 const steps=['Diajukan',...flow.map(f=>ROLE[f[0]]),'Selesai'].map((s,i)=>`<i class="${r.status==='selesai'||i<=r.step?'d':''} ${r.status==='proses'&&i===r.step+1?'c':''}">${s}</i>`).join('');
 v.innerHTML=`<a href="#/" class="noprint">← Beranda</a><div class="sec noprint"><h1>${esc(r.title)}</h1>${chip(r)}</div><div class="steps noprint">${steps}</div>
 <div class="cols"><div><div class="dl noprint"><button class="btn" id="pdf">Unduh PDF</button><button class="btn ghost" id="doc">Word</button><button class="btn ghost" id="xls">Excel</button><button class="btn ghost" id="json">JSON</button></div>
 <div class="paperwrap"><article class="paper" id="paper">${docHtml(r)}</article></div></div>
 <aside class="noprint">${mine?`<div class="card act"><h3>Tindakan Anda</h3>${r.type==='media'&&holder(r)==='pdd'?'<label class="f"><span>Unggah hasil desain</span><input type="file" id="hasil" accept="image/*,application/pdf"></label>':''}<textarea id="note" rows="3" placeholder="Catatan (wajib bila menolak)"></textarea><div class="btns"><button class="btn" id="ok">${flow[r.step][1]}</button><button class="btn bad" id="no">Tolak</button></div></div>`:''}
 ${r.files?.length?`<div class="card" style="margin-bottom:12px"><h3>Berkas</h3>${r.files.map(f=>`<p style="margin:6px 0"><a href="${f.url}" target="_blank" rel="noopener">${esc(f.name)}</a>${f.hasil?' (hasil desain)':''}</p>`).join('')}</div>`:''}
 <div class="card"><h3 style="margin-bottom:10px">Riwayat</h3><ul class="tl">${r.history.map(h=>`<li><b>${esc(h.act)}</b> oleh ${esc(h.by)}<small>${ROLE[h.role]}, ${new Date(h.at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})}</small>${h.note?`<div>${esc(h.note)}</div>`:''}</li>`).join('')}</ul></div></aside></div>`;
 $('#pdf').onclick=()=>print();$('#doc').onclick=()=>exportDoc(r);$('#xls').onclick=()=>exportXls(r);$('#json').onclick=()=>save(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}),fname(r,'json'));
 if(mine){$('#ok').onclick=()=>act(r,'ok');$('#no').onclick=()=>act(r,'no')}
}
async function act(r,kind){
 const note=$('#note').value.trim();if(kind==='no'&&!note)return toast('Tulis alasan penolakan di kolom catatan.');
 $$('.act button').forEach(b=>b.disabled=true);
 try{const flow=FLOWS[r.type],now=new Date().toISOString();let {step,status,signed,signed_at,files}=r;files=[...(r.files||[])];
  const hist=[...r.history,{at:now,by:me.name,role:me.role,act:kind==='no'?'Menolak':flow[r.step][1],note}];
  if(kind==='no')status='ditolak';else{
   const h=$('#hasil');if(h?.files[0])files.push({...await upload(h.files[0]),hasil:true});
   if(flow[r.step][0]==='ketua'&&r.type!=='media'){signed=true;signed_at=now;fresh=r.id}
   step++;if(step>=flow.length)status='selesai'}
  const {data,error}=await sb.from('requests').update({step,status,signed,signed_at,files,history:hist,updated_at:now}).eq('id',r.id).select().single();
  if(error)throw error;reqs=reqs.map(x=>x.id===r.id?data:x);toast(kind==='no'?'Pengajuan ditolak':'Berhasil diproses');detail($('#v'),r.id)}
 catch(e){toast(e.message);$$('.act button').forEach(b=>b.disabled=false)}
}

/* ---------- ekspor ---------- */
const fname=(r,ext)=>`${r.type}_${(r.title||'dokumen').replace(/[^\w]+/g,'-').slice(0,40)}.${ext}`;
const save=(blob,n)=>{const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(blob),download:n});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
const b64=async u=>{const b=await (await fetch(u)).blob();return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})};
async function exportDoc(r){
 let h=$('#paper').innerHTML;for(const u of ['logo.png','stempel.png'])h=h.split(`src="${u}"`).join(`src="${await b64(u)}"`);
 h=h.replace(/class="stamp[^"]*"/,'width="150"').replace(/class="kop"/,'style="border-bottom:3px double #000"');
 save(new Blob([`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>@page{size:21cm 29.7cm;margin:2cm}body{font:12pt "Times New Roman"}table{border-collapse:collapse}.grid td,.grid th{border:1px solid #000}.kop div{text-align:center}</style></head><body>${h}</body></html>`],{type:'application/msword'}),fname(r,'doc'));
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
