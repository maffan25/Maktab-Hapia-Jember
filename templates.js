// Mesin template surat HAPIA Jember. Tambah jenis surat baru = tambah satu objek di TEMPLATES.
export const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const BL=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const HR=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const dt=s=>new Date((s||'').slice(0,10)+'T00:00:00');
export const fmtDate=s=>{if(!s)return'';const d=dt(s);return `${d.getDate()} ${BL[d.getMonth()]} ${d.getFullYear()}`};
export const fmtHari=s=>HR[dt(s).getDay()];
export const fmtDay=s=>s?`${HR[dt(s).getDay()]}, ${fmtDate(s)}`:'';
export const rupiah=n=>'Rp '+Number(n||0).toLocaleString('id-ID');
export const roman=m=>['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][m-1];
export const nomor=(seq,date)=>{const d=new Date(date);return `${String(seq).padStart(3,'0')}/HAPIA-JBR/${roman(d.getMonth()+1)}/${d.getFullYear()}`};

const PUJI='Puji syukur kita panjatkan ke hadirat Allah ﷻ atas segala nikmat dan karunia-Nya. Shalawat serta salam semoga senantiasa tercurah kepada Nabi Muhammad ﷺ, keluarga, sahabat, dan para pengikutnya hingga akhir zaman.';
const T=(k,l,p,r)=>({k,l,p,r}), D=(k,l)=>({k,l,t:'date'}), A=(k,l,p,r)=>({k,l,p,r,t:'textarea'});

export const TEMPLATES={
 peminjaman:{n:'Peminjaman ruangan / barang',lamp:'-',per:'Permohonan Peminjaman {{objek}}',
  to:['{{tujuan}}','{{instansi}}','di Tempat'],
  F:[T('tujuan','Ditujukan kepada','Bapak Sudarmadi, S.Si.'),T('instansi','Jabatan / instansi','Bagian Inventaris STDI Imam Syafi\'i Jember'),T('objek','Yang dipinjam (jenis)','Ruangan'),T('kegiatan','Nama kegiatan','Rapat Pengurus'),D('tgl','Tanggal kegiatan'),T('waktu','Waktu','Pukul 19.15 s.d. selesai WIB'),T('barang','Nama ruangan / barang','Ruangan RB. 03'),T('pj','Penanggung jawab & HP','Affan (08xxxxxxxxxx)')],
  isi:['Sehubungan dengan akan dilaksanakannya kegiatan {{kegiatan}} oleh Himpunan Alumni Pesantren Islam Al Irsyad (HAPIA) Cabang Jember, dengan hormat kami mengajukan permohonan peminjaman {{objek}} dengan rincian sebagai berikut:'],
  rows:[['Nama kegiatan','{{kegiatan}}'],['Hari / tanggal','{{tgl}}'],['Waktu','{{waktu}}'],['{{objek}} yang dipinjam','{{barang}}'],['Penanggung jawab','{{pj}}']],
  pen:['Kami berkomitmen untuk menjaga dan merawat {{objek}} tersebut dalam keadaan baik dan bersih. Apabila terjadi kerusakan atau kehilangan selama masa peminjaman, kami bersedia bertanggung jawab sepenuhnya.','Demikian surat permohonan ini kami sampaikan. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.']},
 rapat:{n:'Pemberitahuan rapat / kegiatan',lamp:'-',per:'Pemberitahuan {{jenis}}',to:['Kepada Yth.','{{sasaran}} HAPIA Jember','di Tempat'],
  F:[T('sasaran','Pihak yang dituju','Seluruh Pengurus'),{k:'jenis',l:'Jenis',t:'select',o:['Rapat','Kegiatan']},T('tujuan','Tujuan / dalam rangka','Evaluasi program kerja bulanan'),D('tgl','Tanggal'),T('waktu','Waktu','19.15'),T('tempat','Tempat / tautan daring','Ruang RB. 03'),T('agenda','Agenda utama'),T('pakaian','Pakaian / dress code','Bebas rapi',false),T('cp','Konfirmasi kepada (nama & HP)','Sekretaris (08xxxxxxxxxx)'),T('batas','Batas konfirmasi','H-1 pukul 20.00')],
  isi:['Dalam rangka {{tujuan}}, dengan hormat kami memberitahukan sekaligus mengundang Bapak/Ibu/Saudara untuk menghadiri {{jenis}} yang akan dilaksanakan pada:'],
  rows:[['Hari / tanggal','{{tgl}}'],['Waktu','Pukul {{waktu}} WIB s.d. selesai'],['Tempat','{{tempat}}'],['Agenda','{{agenda}}'],['Pakaian','{{pakaian}}']],
  pen:['Mengingat pentingnya acara tersebut, kami mengharapkan kehadiran Bapak/Ibu/Saudara tepat waktu. Apabila berhalangan hadir, mohon menyampaikan konfirmasi kepada {{cp}} paling lambat {{batas}}.','Demikian surat pemberitahuan ini kami sampaikan. Atas perhatian dan kehadirannya, kami ucapkan terima kasih.'],tembusan:['Dewan Penasihat HAPIA Jember','Arsip']},
 undangan:{n:'Undangan resmi',lamp:'-',per:'Undangan {{acara}}',to:['Kepada Yth.','{{tamu}}','di Tempat'],
  F:[T('tamu','Nama / jabatan tamu undangan'),T('acara','Nama acara'),A('maksud','Maksud dan tujuan acara'),D('tgl','Tanggal'),T('waktu','Waktu','08.00'),T('tempat','Tempat'),A('susunan','Susunan acara singkat','',false),T('pakaian','Pakaian','Bebas rapi',false),T('cp','Narahubung (nama & HP)')],
  isi:['Dengan hormat, dalam rangka {{maksud}}, kami mengundang Bapak/Ibu/Saudara untuk hadir pada acara {{acara}} yang akan dilaksanakan pada:'],
  rows:[['Hari / tanggal','{{tgl}}'],['Waktu','Pukul {{waktu}} WIB s.d. selesai'],['Tempat','{{tempat}}'],['Pakaian','{{pakaian}}'],['Susunan acara','{{susunan}}']],
  pen:['Informasi lebih lanjut dapat menghubungi {{cp}}.','Demikian undangan ini kami sampaikan. Atas kehadiran Bapak/Ibu/Saudara, kami ucapkan terima kasih.']},
 dana:{n:'Permohonan bantuan dana',lamp:'Proposal kegiatan dan RAB',per:'Permohonan Bantuan Dana Kegiatan',to:['Kepada Yth.','{{tujuan}}','di {{tempat}}'],sig:[{lab:'Hormat kami,',role:'Ketua Umum HAPIA Jember,',name:'{{@ketua}}',stamp:1},{role:'Bendahara,',name:'{{@bendahara}}'}],
  F:[T('tujuan','Nama pimpinan / donatur / instansi'),T('tempat','Tempat','Jember'),T('kegiatan','Nama kegiatan'),D('tgl','Tanggal kegiatan'),T('lokasi','Lokasi kegiatan'),T('total','Total kebutuhan dana (Rp)','5000000'),T('bank','Bank'),T('norek','No. rekening'),T('an','Atas nama')],
  isi:['Sehubungan dengan akan diselenggarakannya kegiatan {{kegiatan}} oleh HAPIA Cabang Jember pada {{tgl}} di {{lokasi}}, dengan hormat kami memohon kesediaan Bapak/Ibu memberikan bantuan dana untuk menunjang kegiatan tersebut dengan total kebutuhan {{rp:total}}. Rincian terdapat pada proposal dan Rencana Anggaran Biaya (RAB) terlampir. Bantuan dapat disalurkan melalui rekening berikut:'],
  rows:[['Bank','{{bank}}'],['No. Rekening','{{norek}}'],['Atas nama','{{an}}']],
  pen:['Kami berkomitmen mengelola dana secara amanah dan menyampaikan laporan pertanggungjawaban. Demikian surat ini kami sampaikan. Atas perhatian dan kebaikan Bapak/Ibu, kami ucapkan terima kasih.']},
 izin:{n:'Permohonan izin kegiatan',lamp:'{{proposal}}',per:'Permohonan Izin Kegiatan',to:['Kepada Yth.','{{pejabat}}','{{instansi}}','di {{tempat}}'],
  F:[T('pejabat','Nama pejabat / pimpinan'),T('instansi','Instansi / lembaga'),T('tempat','Tempat','Jember'),T('kegiatan','Nama kegiatan'),D('tgl','Tanggal'),T('waktu','Waktu','08.00'),T('lokasi','Lokasi'),T('peserta','Jumlah & unsur peserta','50 orang alumni'),T('cp','Narahubung (nama & HP)'),T('proposal','Lampiran','Proposal kegiatan')],
  isi:['Dengan hormat, kami bermaksud menyelenggarakan kegiatan {{kegiatan}} dan memohon izin Bapak/Ibu untuk pelaksanaan kegiatan tersebut dengan rincian:'],
  rows:[['Hari / tanggal','{{tgl}}'],['Waktu','Pukul {{waktu}} WIB'],['Lokasi','{{lokasi}}'],['Peserta','{{peserta}}'],['Narahubung','{{cp}}']],
  pen:['Kami berkomitmen menjaga ketertiban dan kebersihan selama kegiatan berlangsung. Demikian surat ini kami sampaikan, atas perhatian dan izin Bapak/Ibu kami ucapkan terima kasih.']},
 mandat:{n:'Surat mandat',lamp:'-',per:'Surat Mandat',to:['Kepada Yth.','{{pihak}}','di {{lokasi}}'],
  F:[T('penerima','Nama penerima mandat'),T('jabatan','Jabatan di HAPIA Jember'),A('keperluan','Keperluan mandat'),T('pihak','Pihak penyelenggara / tujuan'),T('lokasi','Lokasi','Jember'),D('tgl','Tanggal pelaksanaan'),A('wewenang','Wewenang / tugas (satu per baris)')],
  isi:['Yang bertanda tangan di bawah ini, Ketua Umum HAPIA Cabang Jember, memberikan mandat kepada {{penerima}} selaku {{jabatan}} untuk {{keperluan}} yang diselenggarakan oleh {{pihak}} pada {{tgl}}, dengan wewenang sebagai berikut:','{{*wewenang}}'],
  rows:[],pen:['Mandat ini berlaku sampai dengan selesainya kegiatan tersebut. Demikian surat mandat ini dibuat untuk dipergunakan sebagaimana mestinya.']},
 kerjasama:{n:'Pengajuan kerja sama',lamp:'{{proposal}}',per:'Pengajuan Kerja Sama {{bidang}}',to:['Kepada Yth.','{{pimpinan}}','{{instansi}}','di {{tempat}}'],
  F:[T('pimpinan','Nama pimpinan mitra'),T('instansi','Nama instansi mitra'),T('tempat','Kota / alamat'),T('bidang','Bidang kerja sama'),A('lingkup','Ruang lingkup (satu per baris)'),T('proposal','Lampiran','Proposal kerja sama')],
  isi:['Sehubungan dengan upaya memperluas manfaat dakwah dan pengabdian alumni, dengan hormat kami mengajukan kerja sama di bidang {{bidang}} dengan {{instansi}}, dengan ruang lingkup:','{{*lingkup}}'],
  rows:[],pen:['Kami berharap Bapak/Ibu berkenan menindaklanjuti pengajuan ini. Demikian surat ini kami sampaikan, atas perhatiannya kami ucapkan terima kasih.']},
 pemberitahuan:{n:'Pemberitahuan kegiatan',lamp:'-',per:'Pemberitahuan Kegiatan {{kegiatan}}',to:['Kepada Yth.','{{tujuan}}','di {{tempat}}'],
  F:[T('tujuan','Pihak yang dituju','Alumni HAPIA Jember'),T('tempat','Tempat','Tempat'),T('kegiatan','Nama kegiatan'),A('ringkasan','Ringkasan kegiatan'),D('tgl','Tanggal'),T('waktu','Waktu','08.00'),T('lokasi','Lokasi'),T('sasaran','Sasaran peserta'),T('cp','Narahubung (nama & HP)')],
  isi:['Dengan hormat, kami memberitahukan bahwa HAPIA Cabang Jember akan menyelenggarakan kegiatan {{kegiatan}}. {{ringkasan}}'],
  rows:[['Hari / tanggal','{{tgl}}'],['Waktu','Pukul {{waktu}} WIB'],['Lokasi','{{lokasi}}'],['Sasaran','{{sasaran}}'],['Narahubung','{{cp}}']],
  pen:['Demikian pemberitahuan ini kami sampaikan. Atas dukungan dan perhatiannya, kami ucapkan terima kasih.']},
 terimakasih:{n:'Ucapan terima kasih',lamp:'-',per:'Ucapan Terima Kasih',to:['Kepada Yth.','{{pihak}}','di {{tempat}}'],
  F:[T('pihak','Nama pihak / instansi'),T('tempat','Tempat','Jember'),T('kegiatan','Nama kegiatan'),D('tgl','Tanggal kegiatan'),T('lokasi','Lokasi'),T('dukungan','Bentuk dukungan','bantuan dana / kehadiran / tempat')],
  isi:['Dengan penuh rasa syukur, kami mengucapkan terima kasih atas {{dukungan}} yang telah diberikan pada kegiatan {{kegiatan}} yang dilaksanakan pada {{tgl}} di {{lokasi}}.'],
  rows:[],pen:['Semoga kebaikan Bapak/Ibu dibalas oleh Allah ﷻ dengan balasan yang berlipat. Demikian surat ini kami sampaikan.']}
};

const SALAM='Assalamu’alaikum Warahmatullahi Wabarakatuh',WASSALAM='Wassalamu’alaikum Warahmatullahi Wabarakatuh';
const KT=l=>({lab:l,role:'Ketua Umum HAPIA Jember,',name:'{{@ketua}}',stamp:1}),MK={lab:'Mengetahui,',role:'Ketua Umum HAPIA Jember',name:'{{@ketua}}',stamp:1};
const TB=(k,l,pre,r)=>({k,l,t:'table',pre,r}),SEL=(k,l,o)=>({k,l,t:'select',o}),N=(k,l,p,r)=>({k,l,p,r,t:'number'});
const MD=[['Nomor','{{@nomor}}']];
const PROKER=[{h:'Program kerja'},{h:'Tujuan'},{h:'Waktu'},{h:'Anggaran (Rp)',m:1,s:1},{h:'PJ'}];
export const GROUPS={'Surat keluar':['peminjaman','rapat','undangan','izin','kerjasama','pemberitahuan','balasan','terimakasih','mandat','dana','kesediaan','pengunduran','peringatan','mou'],
 'Program kerja dan laporan':['prokerSurat','laporanProker','laporanKegiatan','notulensi','kalender'],'Keuangan':['rab','rekap'],'Surat keputusan':['skPengangkatan','skPanitia','skProker']};

Object.assign(TEMPLATES,{
 mou:{n:'Naskah MOU (nota kesepahaman)',F:[D('tglMou','Tanggal penandatanganan'),T('lokasi','Lokasi penandatanganan'),T('mitra','Nama instansi / lembaga mitra'),T('nomorMitra','Nomor mitra','',false),T('pimpinan','Nama pimpinan mitra'),T('jabatan','Jabatan pimpinan mitra'),T('alamat','Alamat mitra'),T('bidang','Bidang kerja sama'),T('tujuan','Tujuan kerja sama'),A('lingkup','Ruang lingkup (satu per baris)'),T('hakP','Hak dan kewajiban Pihak Pertama'),T('hakK','Hak dan kewajiban Pihak Kedua'),T('durasi','Jangka waktu (tahun)','2'),T('biaya','Pembiayaan','ditentukan kemudian')],
  body:[{c:'NOTA KESEPAHAMAN (MEMORANDUM OF UNDERSTANDING)'},{cn:'antara'},{c:'HIMPUNAN ALUMNI PESANTREN ISLAM AL IRSYAD (HAPIA) CABANG JEMBER'},{cn:'dengan'},{c:'{{mitra}}'},{cn:'Nomor: {{@nomor}} | Nomor Mitra: {{nomorMitra}}'},
  'Pada hari ini {{tglMou_h}}, tanggal {{tglMou_t}}, bertempat di {{lokasi}}, yang bertanda tangan di bawah ini:',
  '1. {{@ketua}}, selaku Ketua Umum Himpunan Alumni Pesantren Islam Al Irsyad (HAPIA) Cabang Jember, berkedudukan di Jember, Jawa Timur, dalam hal ini bertindak untuk dan atas nama organisasinya, selanjutnya disebut PIHAK PERTAMA.',
  '2. {{pimpinan}}, selaku {{jabatan}} {{mitra}}, berkedudukan di {{alamat}}, dalam hal ini bertindak untuk dan atas nama instansinya, selanjutnya disebut PIHAK KEDUA.',
  'PIHAK PERTAMA dan PIHAK KEDUA secara bersama-sama disebut PARA PIHAK. PARA PIHAK sepakat membuat Nota Kesepahaman dengan ketentuan sebagai berikut:',
  {pasal:1,t:'Maksud dan Tujuan',p:['Nota Kesepahaman ini dimaksudkan sebagai dasar kerja sama PARA PIHAK dalam bidang {{bidang}} untuk mencapai {{tujuan}}.']},
  {pasal:2,t:'Ruang Lingkup',p:['{{*lingkup}}']},
  {pasal:3,t:'Hak dan Kewajiban',p:['1. PIHAK PERTAMA berhak dan berkewajiban untuk {{hakP}}.','2. PIHAK KEDUA berhak dan berkewajiban untuk {{hakK}}.']},
  {pasal:4,t:'Jangka Waktu',p:['Nota Kesepahaman ini berlaku selama {{durasi}} tahun terhitung sejak tanggal ditandatangani dan dapat diperpanjang atas kesepakatan tertulis PARA PIHAK.']},
  {pasal:5,t:'Pembiayaan',p:['Segala biaya yang timbul dari pelaksanaan Nota Kesepahaman ini {{biaya}} berdasarkan kesepakatan PARA PIHAK.']},
  {pasal:6,t:'Penyelesaian Perselisihan',p:['Apabila terjadi perselisihan, PARA PIHAK akan menyelesaikannya secara musyawarah untuk mufakat.']},
  {pasal:7,t:'Penutup',p:['Nota Kesepahaman ini dibuat rangkap 2 (dua) bermeterai cukup, masing-masing mempunyai kekuatan hukum yang sama, dan berlaku sejak ditandatangani.']},
  {sig:[{lab:'PIHAK PERTAMA',role:'Ketua Umum HAPIA Jember',name:'{{@ketua}}',stamp:1},{lab:'PIHAK KEDUA',role:'{{jabatan}}, {{mitra}}',name:'{{pimpinan}}'}]}]},
 kesediaan:{n:'Permohonan kesediaan menjadi pengurus',F:[T('target','Ditujukan kepada (nama alumni)'),T('jabatan','Jabatan secara umum','Pengurus'),T('periode','Periode','2026/2027'),TB('usulan','Jabatan yang diusulkan')],
  body:[{date:1},{meta:[...MD,['Lampiran','-'],['Perihal','*Pemberitahuan dan Permohonan Kesediaan Menjadi {{jabatan}} HAPIA Jember']]},{to:['Kepada Yth.','{{target}}','di Tempat']},{i:SALAM},PUJI,
  'Dalam rangka menyusun dan menjalankan roda organisasi Himpunan Alumni Pesantren Islam Al Irsyad (HAPIA) Jember, kami telah melakukan pertimbangan dan penjajakan terhadap para alumni yang dinilai memiliki kapasitas, komitmen, serta semangat pengabdian. Berdasarkan hal tersebut, dengan hormat kami memberitahukan bahwa saudara yang tercantum di bawah ini kami usulkan untuk menempati jabatan dalam struktur kepengurusan HAPIA Jember periode {{periode}} sebagai berikut:',
  {tb:'usulan',cols:[{h:'Jabatan yang diusulkan'},{h:'Nama'}]},'Melalui surat ini, kami memohon kesediaan saudara untuk bergabung dan mengemban amanah tersebut. Adapun tindak lanjut yang kami harapkan adalah sebagai berikut:','1. Menyampaikan jawaban kesediaan (bersedia / tidak bersedia) kepada ketua umum.',
  'Demikian surat pemberitahuan dan permohonan ini kami sampaikan. Besar harapan kami agar saudara berkenan menerima amanah ini, sehingga bersama-sama kita dapat memajukan HAPIA Jember dan memberikan manfaat bagi sesama alumni, almamater, serta masyarakat. Atas perhatiannya, kami ucapkan terima kasih.',{i:WASSALAM},{sig:[KT('Hormat kami,')]}]},
 pengunduran:{n:'Pengunduran diri',F:[T('nama','Nama lengkap'),T('jabatan','Jabatan di HAPIA Jember'),T('angkatan','Angkatan alumni'),T('alamat','Alamat'),T('hp','No. HP'),T('periode','Periode kepengurusan','2026/2027'),D('tglEfektif','Tanggal efektif'),A('alasan','Alasan pengunduran diri')],
  body:[{date:1},{meta:[['Perihal','*Pengunduran Diri']]},{to:['Kepada Yth.','Ketua Umum HAPIA Cabang Jember','di Tempat']},{i:SALAM},'Yang bertanda tangan di bawah ini:',{rows:[['Nama','{{nama}}'],['Jabatan','{{jabatan}}'],['Angkatan','{{angkatan}}'],['Alamat','{{alamat}}'],['No. HP','{{hp}}']]},
  'Dengan ini mengajukan pengunduran diri dari jabatan {{jabatan}} dalam kepengurusan HAPIA Cabang Jember periode {{periode}}, terhitung mulai tanggal {{tglEfektif_t}}, dengan alasan {{alasan}}.',
  'Saya menyampaikan terima kasih atas kepercayaan, kebersamaan, dan pengalaman berharga yang telah saya peroleh selama menjalankan amanah. Saya juga memohon maaf apabila selama kepengurusan terdapat kekhilafan. Sebagai bentuk tanggung jawab, saya bersedia melakukan serah terima tugas, dokumen, dan inventaris yang berada dalam tanggung jawab saya.',
  'Demikian surat pengunduran diri ini saya sampaikan. Atas perhatian dan pengertiannya, saya ucapkan terima kasih.',{i:WASSALAM},{sig:[MK,{lab:'Hormat saya,',role:'',name:'{{nama}}'}]}]},
 peringatan:{n:'Surat peringatan',F:[T('nama','Nama lengkap penerima'),T('jabatan','Jabatan di HAPIA Jember'),SEL('tingkat','Tingkat peringatan',['I','II','III']),TB('langgar','Pelanggaran / kelalaian'),SEL('dasar','Dasar ketentuan',['Anggaran Dasar','Anggaran Rumah Tangga','hasil kesepakatan rapat']),T('batas','Batas waktu perbaikan','7 hari sejak surat diterima'),T('tindak','Tindak lanjut bila tidak ada perbaikan','peringatan lanjutan'),T('kontak','Klarifikasi kepada (nama pengurus)'),T('sekretaris','Nama Sekretaris Umum','',false)],
  body:[{date:1},{meta:[...MD,['Lampiran','-'],['Perihal','*Surat Peringatan {{tingkat}}']]},{to:['Kepada Yth.','Saudara/i {{nama}}','{{jabatan}}','di Tempat']},{i:SALAM},
  'Dengan hormat, berdasarkan evaluasi dan pemantauan pengurus terhadap pelaksanaan tugas dan tanggung jawab, kami menyampaikan bahwa Saudara/i telah melakukan hal-hal berikut:',{tb:'langgar',cols:[{h:'Pelanggaran / kelalaian'},{h:'Tanggal'},{h:'Keterangan'}]},
  'Hal tersebut tidak sesuai dengan {{dasar}}. Oleh karena itu, kami memberikan Surat Peringatan {{tingkat}} dan meminta Saudara/i untuk memperbaiki serta melaksanakan kewajiban dengan baik paling lambat {{batas}}.',
  'Apabila hingga batas waktu tersebut tidak ada perbaikan, pengurus akan mengambil langkah selanjutnya sesuai ketentuan organisasi, yaitu {{tindak}}. Kami berharap Saudara/i dapat bersikap kooperatif dan menyampaikan klarifikasi kepada {{kontak}} bila diperlukan.',
  'Demikian surat peringatan ini kami sampaikan untuk diperhatikan dan dilaksanakan sebagaimana mestinya.',{i:WASSALAM},{sig:[KT('Hormat kami,'),{role:'Sekretaris Umum,',name:'{{sekretaris}}{{@sekretaris}}'}]}]},
 balasan:{n:'Surat balasan resmi',F:[T('pimpinan','Nama pimpinan pengirim'),T('instansi','Instansi pengirim'),T('tempat','Tempat','Jember'),SEL('jenis','Jenis surat yang dibalas',['Permohonan','Undangan','Kerja Sama']),T('noSurat','Nomor surat yang dibalas'),D('tglSurat','Tanggal surat yang dibalas'),T('perihalSurat','Perihal surat yang dibalas'),T('forum','Dibahas dalam','rapat pengurus tanggal …'),SEL('putusan','Keputusan',['Menerima / menyetujui','Menunda','Menolak']),T('bentuk','Yang disetujui (bila menerima)','bersedia hadir',false),T('catatan','Catatan (bila menerima)','',false),T('hal','Yang belum dapat dipenuhi (bila menunda / menolak)','memenuhi permohonan',false),T('waktu','Usulan waktu baru (bila menunda)','',false),T('alasan','Alasan singkat (bila menolak)','',false),T('kontak','Nama kontak'),T('hp','Nomor HP kontak')],
  body:[{date:1},{meta:[...MD,['Lampiran','-'],['Perihal','*Balasan atas Surat {{jenis}}']]},{to:['Kepada Yth.','{{pimpinan}}','{{instansi}}','di {{tempat}}']},{i:SALAM},PUJI,
  'Menanggapi surat Bapak/Ibu Nomor {{noSurat}} tanggal {{tglSurat_t}} perihal {{perihalSurat}}, dengan hormat kami menyampaikan terima kasih atas kepercayaan yang diberikan kepada HAPIA Cabang Jember.','Setelah mempelajari dan membahasnya dalam {{forum}}, kami menyampaikan bahwa:',
  {when:['putusan','Menerima / menyetujui'],p:'Kami {{bentuk}} sebagaimana yang diajukan, dengan catatan {{catatan}}.'},{when:['putusan','Menunda'],p:'Kami belum dapat {{hal}} pada waktu yang diminta dan mengusulkan penjadwalan ulang pada {{waktu}}.'},{when:['putusan','Menolak'],p:'Dengan berat hati kami belum dapat {{hal}} karena {{alasan}}.'},
  'Untuk tindak lanjut, Bapak/Ibu dapat menghubungi {{kontak}} ({{hp}}). Demikian surat balasan ini kami sampaikan. Atas perhatian dan pengertiannya, kami ucapkan terima kasih.',{i:WASSALAM},{sig:[KT('Hormat kami,')]}]},
 prokerSurat:{n:'Surat pengajuan program kerja',F:[T('periode','Periode','2026/2027'),T('divisi','Divisi / bidang'),T('lampiran','Lampiran','Dokumen rencana program kerja',false),TB('proker','Daftar program kerja'),T('ketuaDiv','Nama ketua divisi / bidang')],
  body:[{date:1},{meta:[...MD,['Lampiran','{{lampiran}}'],['Perihal','*Pengajuan Program Kerja {{divisi}}']]},{to:['Kepada Yth.','Ketua Umum HAPIA Jember','di Tempat']},{i:SALAM},PUJI,
  'Dalam rangka menjalankan amanah kepengurusan HAPIA Cabang Jember periode {{periode}}, dengan hormat kami mengajukan rencana program kerja {{divisi}} sebagai berikut:',{tb:'proker',cols:PROKER},
  'Rincian lengkap setiap program kerja kami lampirkan pada dokumen yang menyertai surat ini. Kami memohon arahan, masukan, serta persetujuan Bapak/Ibu agar program kerja tersebut dapat dilaksanakan sebagaimana mestinya.','Demikian pengajuan ini kami sampaikan. Atas perhatian dan persetujuannya, kami ucapkan terima kasih.',{i:WASSALAM},
  {sig:[{lab:'Menyetujui,',role:'Ketua Umum HAPIA Jember',name:'{{@ketua}}',stamp:1},{lab:'Hormat kami,',role:'Ketua {{divisi}}',name:'{{ketuaDiv}}'}]}]},
 laporanProker:{n:'Laporan program kerja',F:[T('divisi','Divisi / bidang'),T('lampiran','Lampiran','',false),A('ringkasan','Ringkasan pelaksanaan'),TB('capaian','Capaian program kerja'),TB('realisasi','Realisasi anggaran'),A('kendala','Kendala dan rekomendasi (satu per baris)'),T('ketuaDiv','Nama ketua divisi / bidang')],
  body:[{c:'LAPORAN PROGRAM KERJA'},{meta:[...MD,['Lampiran','{{lampiran}}'],['Perihal','*Laporan Pelaksanaan Program Kerja']]},{h:'A. Ringkasan'},'{{ringkasan}}',{h:'B. Capaian Program Kerja'},{tb:'capaian',cols:[{h:'Program kerja'},{h:'Waktu'},{h:'Status (Terlaksana / Sebagian / Belum)'},{h:'Capaian / keterangan'}]},
  {h:'C. Realisasi Anggaran'},{tb:'realisasi',cols:[{h:'Program kerja'},{h:'Anggaran (Rp)',m:1,s:1},{h:'Realisasi (Rp)',m:1,s:1}]},{h:'D. Kendala dan Rekomendasi'},'{{*kendala}}',{h:'E. Penutup'},
  'Demikian laporan program kerja ini kami sampaikan sebagai bentuk pertanggungjawaban. Atas perhatian dan arahan Bapak/Ibu, kami ucapkan terima kasih.',{date:1},{sig:[MK,{lab:'Hormat kami,',role:'Ketua {{divisi}}',name:'{{ketuaDiv}}'}]}]},
 laporanKegiatan:{n:'Laporan hasil kegiatan',F:[T('kegiatan','Nama kegiatan'),T('lampiran','Lampiran','Dokumentasi / daftar hadir',false),A('latar','Latar belakang singkat'),A('tujuan','Tujuan (satu per baris)'),D('tgl','Tanggal kegiatan'),T('waktu','Waktu','08.00 s.d. selesai'),T('tempat','Tempat'),T('peserta','Jumlah dan unsur peserta'),A('susunan','Ringkasan susunan acara'),A('hasil','Hasil yang dicapai (satu per baris)'),TB('anggaran','Rincian anggaran'),A('kendala','Kendala dan saran (satu per baris)'),T('ketuaPel','Nama ketua pelaksana')],
  body:[{c:'LAPORAN HASIL KEGIATAN'},{meta:[...MD,['Lampiran','{{lampiran}}'],['Perihal','*Laporan Pelaksanaan {{kegiatan}}']]},{h:'A. Pendahuluan'},'{{latar}}',{h:'B. Tujuan Kegiatan'},'{{*tujuan}}',{h:'C. Pelaksanaan Kegiatan'},
  {rows:[['Hari / tanggal','{{tgl}}'],['Waktu','{{waktu}} WIB'],['Tempat','{{tempat}}'],['Peserta','{{peserta}}'],['Susunan acara','{{susunan}}']]},{h:'D. Hasil yang Dicapai'},'{{*hasil}}',{h:'E. Rincian Anggaran'},
  {tb:'anggaran',cols:[{h:'Uraian'},{h:'Anggaran (Rp)',m:1,s:1},{h:'Realisasi (Rp)',m:1,s:1}]},{h:'F. Kendala dan Evaluasi'},'{{*kendala}}',{h:'G. Penutup'},
  'Demikian laporan hasil kegiatan ini kami susun sebagai bentuk pertanggungjawaban. Atas perhatian dan dukungan semua pihak, kami ucapkan terima kasih.',{date:1},{sig:[MK,{lab:'Ketua Pelaksana,',role:'',name:'{{ketuaPel}}'}]}]},
 notulensi:{n:'Notulensi rapat',F:[T('judul','Judul / agenda rapat'),D('tgl','Tanggal rapat'),T('waktu','Waktu','19.15 s.d. selesai'),T('tempat','Tempat / tautan daring'),T('pimpinan','Pimpinan rapat'),T('notulis','Notulis'),N('hadir','Jumlah peserta hadir'),A('agenda','Agenda (satu per baris)'),TB('bahas','Pembahasan'),TB('putus','Keputusan dan tindak lanjut'),T('tutup','Rapat ditutup pukul','21.30'),D('next','Rapat selanjutnya (tanggal)'),T('nextTempat','Tempat rapat selanjutnya')],
  body:[{c:'NOTULENSI RAPAT'},{c:'{{judul}}'},{rows:[['Hari / tanggal','{{tgl}}'],['Waktu','{{waktu}} WIB'],['Tempat','{{tempat}}'],['Pimpinan rapat','{{pimpinan}}'],['Notulis','{{notulis}}'],['Peserta hadir','{{hadir}} orang (daftar hadir terlampir)']]},{h:'A. Agenda Rapat'},'{{*agenda}}',{h:'B. Pembahasan'},
  {tb:'bahas',cols:[{h:'Pokok bahasan'},{h:'Uraian / tanggapan'}]},{h:'C. Keputusan dan Tindak Lanjut'},{tb:'putus',cols:[{h:'Keputusan / tindak lanjut'},{h:'Penanggung jawab'},{h:'Tenggat'}]},{h:'D. Penutup'},
  'Rapat ditutup pada pukul {{tutup}} WIB dengan doa bersama. Rapat selanjutnya direncanakan pada {{next}} di {{nextTempat}}.',{date:1},{sig:[{lab:'Mengetahui,',role:'Pimpinan Rapat',name:'{{pimpinan}}'},{lab:'Notulis,',role:'',name:'{{notulis}}'}]}]},
 kalender:{n:'Kalender kegiatan organisasi',F:[T('periode','Periode','2026/2027'),D('tglSK','Tanggal ditetapkan'),T('ganjil','Rentang semester ganjil','Juli – Desember 2026'),TB('gj','Kegiatan semester ganjil'),T('genap','Rentang semester genap','Januari – Juni 2027'),TB('gn','Kegiatan semester genap'),A('catatan','Catatan (satu per baris)','',false),T('sekretaris','Nama Sekretaris Umum','',false)],
  body:[{c:'KALENDER KEGIATAN ORGANISASI'},{c:'HAPIA CABANG JEMBER — PERIODE {{periode}}'},{meta:[...MD,['Ditetapkan','{{tglSK_t}}']]},{h:'A. Semester Ganjil ({{ganjil}})'},{tb:'gj',cols:[{h:'Waktu'},{h:'Kegiatan'},{h:'Tempat'},{h:'Penanggung jawab'}]},
  {h:'B. Semester Genap ({{genap}})'},{tb:'gn',cont:'gj',cols:[{h:'Waktu'},{h:'Kegiatan'},{h:'Tempat'},{h:'Penanggung jawab'}]},{h:'C. Catatan'},'{{*catatan}}','Jadwal dapat berubah sesuai hasil rapat pengurus dan akan diinformasikan kepada anggota.',{date:1},{sig:[MK,{lab:'Disusun oleh,',role:'Sekretaris Umum',name:'{{sekretaris}}{{@sekretaris}}'}]}]},
 rab:{n:'Rencana anggaran biaya (RAB)',F:[T('kegiatan','Nama kegiatan'),D('tgl','Tanggal kegiatan'),T('tempat','Lokasi kegiatan'),T('pj','Penanggung jawab (ketua pelaksana)'),TB('masuk','Rencana pemasukan'),TB('keluar','Rencana pengeluaran')],
  body:[{c:'RENCANA ANGGARAN BIAYA (RAB)'},{c:'{{kegiatan}}'},{rows:[['Nomor','{{@nomor}}'],['Hari / tanggal','{{tgl}}'],['Tempat','{{tempat}}'],['Penanggung jawab','{{pj}}']]},{h:'A. Rencana Pemasukan'},
  {tb:'masuk',cols:[{h:'Sumber dana'},{h:'Vol',n:1},{h:'Satuan'},{h:'Harga (Rp)',m:1},{h:'Jumlah (Rp)',calc:[1,3]}]},{h:'B. Rencana Pengeluaran'},{tb:'keluar',cols:[{h:'Kelompok'},{h:'Uraian'},{h:'Vol',n:1},{h:'Satuan'},{h:'Harga satuan (Rp)',m:1},{h:'Jumlah (Rp)',calc:[2,4]}]},
  {h:'C. Ringkasan'},{sum:[['Total pemasukan','masuk'],['Total pengeluaran','keluar'],['Selisih / sisa dana','masuk','-','keluar']]},{date:1},{sig:[{lab:'Menyetujui,',role:'Ketua Umum HAPIA Jember',name:'{{@ketua}}',stamp:1},{lab:'Disusun oleh,',role:'Bendahara',name:'{{@bendahara}}'}]}]},
 rekap:{n:'Rekapitulasi keuangan',F:[T('periode','Nama periode','Semester Ganjil 2026'),D('awal','Tanggal awal'),D('akhir','Tanggal akhir'),N('saldoAwal','Saldo awal (Rp)','0'),TB('trx','Rincian transaksi'),A('catatan','Catatan (satu per baris)','',false)],
  body:[{c:'REKAPITULASI KEUANGAN'},{c:'HAPIA CABANG JEMBER — PERIODE {{periode}}'},{rows:[['Nomor','{{@nomor}}'],['Periode','{{awal_t}} s.d. {{akhir_t}}'],['Saldo awal','{{rp:saldoAwal}}']]},{h:'A. Rincian Transaksi'},
  {tb:'trx',cols:[{h:'Tanggal'},{h:'Uraian'},{h:'Masuk (Rp)',m:1,s:1},{h:'Keluar (Rp)',m:1,s:1},{h:'Saldo (Rp)',run:[2,3]}]},{h:'B. Ringkasan'},{fin:'trx'},{h:'C. Catatan'},'{{*catatan}}','Bukti transaksi terlampir dan disimpan oleh bendahara.',{date:1},{sig:[MK,{lab:'Dibuat oleh,',role:'Bendahara',name:'{{@bendahara}}'}]}]},
 skPengangkatan:{n:'SK pengangkatan anggota / pengurus',F:[T('periode','Periode','2026/2027'),T('jabatan','Diangkat sebagai','Pengurus'),SEL('forum','Dasar keputusan',['musyawarah cabang','rapat pengurus']),D('tglForum','Tanggal musyawarah / rapat'),D('tglSK','Tanggal penetapan'),TB('anggota','Daftar yang diangkat')],
  body:[{c:'SURAT KEPUTUSAN KETUA UMUM HAPIA CABANG JEMBER'},{c:'Nomor: {{@nomor}}'},{cn:'tentang'},{c:'PENGANGKATAN {{jabatan}} HAPIA CABANG JEMBER PERIODE {{periode}}'},{cn:'Dengan Rahmat Allah SWT, Ketua Umum HAPIA Cabang Jember'},
  {lab:'Menimbang:',items:['a. bahwa untuk kelancaran roda organisasi, perlu mengangkat anggota/pengurus HAPIA Cabang Jember periode {{periode}};','b. bahwa nama-nama yang tercantum dalam keputusan ini dinilai memiliki kapasitas, komitmen, dan semangat pengabdian untuk mengemban amanah tersebut;']},
  {lab:'Mengingat:',items:['1. Anggaran Dasar dan Anggaran Rumah Tangga HAPIA;','2. Hasil {{forum}} tanggal {{tglForum_t}}.']},{c:'MEMUTUSKAN'},{kep:[['Menetapkan:','Mengangkat nama-nama yang tercantum di bawah ini sebagai {{jabatan}} HAPIA Cabang Jember periode {{periode}}:']]},
  {tb:'anggota',cols:[{h:'Nama'},{h:'Jabatan'},{h:'Keterangan'}]},'Keputusan ini berlaku sejak tanggal ditetapkan. Apabila di kemudian hari terdapat kekeliruan, akan dilakukan perbaikan sebagaimana mestinya.',{dit:'{{tglSK_t}}'},{sig:[KT('')]},{tem:['Dewan Penasihat HAPIA Jember','Yang bersangkutan','Arsip']}]},
 skPanitia:{n:'SK pembentukan panitia',F:[T('kegiatan','Nama kegiatan'),T('periode','Periode kepengurusan','2026/2027'),D('tglRapat','Tanggal rapat pengurus'),D('tglKeg','Tanggal kegiatan'),T('lokasi','Lokasi kegiatan'),N('hari','Batas laporan (hari setelah kegiatan)','14'),D('tglSK','Tanggal penetapan'),TB('panitia','Susunan panitia',[['Pembina',''],['Penasihat',''],['Ketua Pelaksana',''],['Sekretaris',''],['Bendahara',''],['Koordinator Acara',''],['Koordinator Konsumsi',''],['Koordinator Perlengkapan',''],['Koordinator Dokumentasi dan Publikasi','']])],
  body:[{c:'SURAT KEPUTUSAN KETUA UMUM HAPIA CABANG JEMBER'},{c:'Nomor: {{@nomor}}'},{cn:'tentang'},{c:'SUSUNAN PANITIA {{kegiatan}} HAPIA CABANG JEMBER'},{cn:'Dengan Rahmat Allah SWT, Ketua Umum HAPIA Cabang Jember'},
  {lab:'Menimbang:',items:['a. bahwa untuk kelancaran pelaksanaan kegiatan {{kegiatan}}, perlu dibentuk panitia pelaksana;','b. bahwa nama-nama yang tercantum dalam lampiran keputusan ini dipandang mampu menjalankan tugas kepanitiaan.']},
  {lab:'Mengingat:',items:['1. Anggaran Dasar dan Anggaran Rumah Tangga HAPIA;','2. Program kerja HAPIA Cabang Jember periode {{periode}};','3. Hasil rapat pengurus tanggal {{tglRapat_t}}.']},{c:'MEMUTUSKAN'},{cn:'Menetapkan'},
  {kep:[['KESATU','Membentuk Panitia {{kegiatan}} HAPIA Cabang Jember dengan susunan sebagaimana tercantum dalam Lampiran keputusan ini.'],['KEDUA','Panitia bertugas merencanakan, melaksanakan, dan melaporkan kegiatan {{kegiatan}} yang akan dilaksanakan pada {{tglKeg}} di {{lokasi}}.'],['KETIGA','Panitia bertanggung jawab kepada Ketua Umum HAPIA Cabang Jember dan wajib menyampaikan laporan kegiatan paling lambat {{hari}} hari setelah kegiatan selesai.'],['KEEMPAT','Segala biaya yang timbul dibebankan pada anggaran kegiatan sesuai RAB yang telah disetujui.'],['KELIMA','Keputusan ini berlaku sejak tanggal ditetapkan dan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.']]},
  {dit:'{{tglSK_t}}'},{sig:[KT('')]},{pg:1},{c:'LAMPIRAN SURAT KEPUTUSAN'},{c:'Nomor: {{@nomor}}'},{c:'SUSUNAN PANITIA {{kegiatan}}'},{tb:'panitia',cols:[{h:'Jabatan'},{h:'Nama'}]}]},
 skProker:{n:'SK penetapan program kerja',F:[T('periode','Periode','2026/2027'),SEL('forum','Dibahas dalam',['rapat kerja','rapat pengurus']),D('tglForum','Tanggal rapat'),T('dana','Sumber pendanaan','kas organisasi'),D('tglSK','Tanggal penetapan'),TB('proker','Daftar program kerja')],
  body:[{c:'SURAT KEPUTUSAN KETUA UMUM HAPIA CABANG JEMBER'},{c:'Nomor: {{@nomor}}'},{cn:'tentang'},{c:'PROGRAM KERJA HAPIA CABANG JEMBER PERIODE {{periode}}'},{cn:'Dengan Rahmat Allah SWT, Ketua Umum HAPIA Cabang Jember'},
  {lab:'Menimbang:',items:['a. bahwa untuk mengarahkan kegiatan organisasi selama periode {{periode}}, perlu ditetapkan program kerja;','b. bahwa rancangan program kerja telah dibahas dan disepakati dalam {{forum}}.']},
  {lab:'Mengingat:',items:['1. Anggaran Dasar dan Anggaran Rumah Tangga HAPIA;','2. Hasil {{forum}} tanggal {{tglForum_t}}.']},{c:'MEMUTUSKAN'},{cn:'Menetapkan'},
  {kep:[['PERTAMA','Program kerja HAPIA Cabang Jember periode {{periode}} sebagaimana tercantum dalam Lampiran keputusan ini.'],['KEDUA','Seluruh pengurus wajib melaksanakan program kerja sesuai bidang masing-masing dan melaporkan pelaksanaannya secara berkala.'],['KETIGA','Pendanaan program kerja bersumber dari {{dana}}.'],['KEEMPAT','Keputusan ini berlaku sejak tanggal ditetapkan dan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.']]},
  {dit:'{{tglSK_t}}'},{sig:[KT('')]},{pg:1},{c:'LAMPIRAN SURAT KEPUTUSAN'},{c:'Nomor: {{@nomor}}'},{c:'PROGRAM KERJA HAPIA CABANG JEMBER'},{tb:'proker',cols:PROKER}]}
});

/* ---------- mesin render berbasis blok ---------- */
const tcols=b=>{let n=0;return b.cols.map(c=>({...c,i:c.calc||c.run?-1:n++}))};
export const inCols=b=>tcols(b).filter(c=>c.i>=0);
const cell=(c,r,i,rows,d)=>c.calc?c.calc.reduce((p,j)=>p*(+r[j]||0),1):c.run?(+d.saldoAwal||0)+rows.slice(0,i+1).reduce((s,x)=>s+(+x[c.run[0]]||0)-(+x[c.run[1]]||0),0):(r[c.i]??'');
const colsum=(c,rows,d)=>rows.reduce((s,r,i)=>s+(+cell(c,r,i,rows,d)||0),0);
const num=n=>Number(n||0).toLocaleString('id-ID');

export function letter(t,r,ctx,sigFn){
 const d=r.data,v={...d};
 t.F.forEach(f=>{if(f.t==='date'&&d[f.k]){v[f.k]=fmtDay(d[f.k]);v[f.k+'_t']=fmtDate(d[f.k]);v[f.k+'_h']=fmtHari(d[f.k])}});
 Object.assign(v,{'@nomor':r.nomor,'@ketua':ctx.ketua,'@bendahara':ctx.bendahara,'@sekretaris':ctx.sekretaris,'@tgl':fmtDate(r.created_at)});
 const sub=s=>String(s).replace(/\{\{(\*|rp:)?([\w@]+)\}\}/g,(_,m,k)=>m==='*'?`<ol>${String(d[k]||'').split('\n').filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:esc(m?rupiah(v[k]):v[k]));
 const kv=a=>`<table class="rows">${a.map(([l,x])=>`<tr><td>${sub(l)}</td><td>:</td><td>${sub(x)||'-'}</td></tr>`).join('')}</table>`;
 const body=t.body||[{date:1},{meta:[['Nomor','{{@nomor}}'],['Lampiran',t.lamp],['Perihal','*'+t.per]]},{to:t.to},{i:SALAM},PUJI,...t.isi,...(t.rows.length?[{rows:t.rows}]:[]),...t.pen,{i:WASSALAM},{sig:t.sig||[KT('Hormat kami,')]},...(t.tembusan?[{tem:t.tembusan}]:[])];
 const tb=k=>t.body?.find(x=>x.tb===k);
 const total=k=>{const b=tb(k);if(!b)return 0;const c=tcols(b).find(c=>c.calc||c.s);return c?colsum(c,d[k]||[],d):0};
 const B=b=>{
  if(typeof b==='string')return b.startsWith('{{*')?sub(b):`<p>${sub(b)}</p>`;
  if(b.date)return `<p class="right">Jember, ${fmtDate(r.created_at)}</p>`;
  if(b.meta)return `<table class="meta">${b.meta.map(([l,x])=>`<tr><td>${l}</td><td>:</td><td>${x[0]==='*'?`<b>${sub(x.slice(1))}</b>`:sub(x)||'-'}</td></tr>`).join('')}</table>`;
  if(b.to)return b.to.map((x,i)=>`<p class="to">${i===0&&!x.startsWith('Kepada')?'Kepada Yth. ':''}${sub(x)}</p>`).join('');
  if(b.i)return `<p><i>${b.i}</i></p>`;
  if(b.c)return `<p class="c"><b>${sub(b.c)}</b></p>`;
  if(b.cn)return `<p class="c">${sub(b.cn)}</p>`;
  if(b.h)return `<p class="h"><b>${sub(b.h)}</b></p>`;
  if(b.rows)return kv(b.rows);
  if(b.lab)return `<p class="h"><b>${b.lab}</b></p>${b.items.map(x=>`<p class="hang">${sub(x)}</p>`).join('')}`;
  if(b.kep)return `<table class="rows kep">${b.kep.map(([l,x])=>`<tr><td><b>${l}</b></td><td>${sub(x)}</td></tr>`).join('')}</table>`;
  if(b.pasal)return `<p class="c"><b>Pasal ${b.pasal}<br>${b.t}</b></p>${b.p.map(B).join('')}`;
  if(b.dit)return `<table class="meta"><tr><td>Ditetapkan di</td><td>:</td><td>Jember</td></tr><tr><td>Pada tanggal</td><td>:</td><td>${sub(b.dit)}</td></tr></table>`;
  if(b.pg)return '<div class="pgb"></div>';
  if(b.when)return v[b.when[0]]===b.when[1]?`<p class="hang"><b>${esc(b.when[1])}:</b> ${sub(b.p)}</p>`:'';
  if(b.tem)return `<p class="tem">Tembusan:</p><ol>${b.tem.map(x=>`<li>${sub(x)}</li>`).join('')}</ol>`;
  if(b.sum)return `<table class="rows">${b.sum.map(([l,a,op,c])=>`<tr><td style="width:200px">${l}</td><td>:</td><td>${rupiah(op?total(a)-total(c):total(a))}</td></tr>`).join('')}</table>`;
  if(b.fin){const rc=tb(b.fin).cols.find(c=>c.run),rows=d[b.fin]||[],m=rows.reduce((s,x)=>s+(+x[rc.run[0]]||0),0),k=rows.reduce((s,x)=>s+(+x[rc.run[1]]||0),0),a=+d.saldoAwal||0;
   return kv([['Saldo awal',rupiah(a)],['Total pemasukan',rupiah(m)],['Total pengeluaran',rupiah(k)],['Saldo akhir',rupiah(a+m-k)]])}
  if(b.sig)return sigFn(b.sig.map(c=>({stamp:c.stamp,lab:sub(c.lab||''),role:sub(c.role||''),name:sub(c.name||'')})));
  if(b.tb){const cs=tcols(b),rows=d[b.tb]||[],st=b.cont?(d[b.cont]||[]).length:0;if(!rows.length)return '';
   const fm=(c,x)=>c.m||c.calc||c.run?num(x):c.n?num(x):esc(x),R=c=>c.m||c.n||c.calc||c.run?' class="n"':'';
   const tot=cs.some(c=>c.s||c.calc)?`<tr><th colspan="${1+cs.findIndex(c=>c.s||c.calc)}">Jumlah</th>${cs.map((c,j)=>j<cs.findIndex(c=>c.s||c.calc)?'':c.s||c.calc?`<th class="n">${num(colsum(c,rows,d))}</th>`:c.run?`<th class="n">${num(cell(c,rows[rows.length-1],rows.length-1,rows,d))}</th>`:'<th></th>').join('')}</tr>`:'';
   return `<table class="grid"><tr><th>No</th>${cs.map(c=>`<th>${esc(c.h)}</th>`).join('')}</tr>${rows.map((x,i)=>`<tr><td>${st+i+1}.</td>${cs.map(c=>`<td${R(c)}>${fm(c,cell(c,x,i,rows,d))}</td>`).join('')}</tr>`).join('')}${tot}</table>`}
  return '';
 };
 const kop=`<div class="kop"><img src="logo.png" alt=""><div><b>HIMPUNAN ALUMNI PESANTREN ISLAM AL IRSYAD</b><b>(HAPIA) CABANG JEMBER</b><span>Jember, Jawa Timur</span></div></div>`;
 return kop+body.map(B).join('');
}
