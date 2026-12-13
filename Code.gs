/**
 * HAPIA Office | backend sinkronisasi di Google Sheet + Google Drive milik organisasi.
 * Cara pakai: Google Sheet BARU > Ekstensi > Apps Script > tempel seluruh kode ini > Simpan.
 * (Boleh juga dari script.google.com sebagai proyek baru; Sheet data dibuat otomatis.)
 * Terapkan > Deployment baru > Aplikasi web > Jalankan sebagai: Saya, Akses: Siapa saja. Salin URL /exec.
 */
var CHUNK = 45000;   // batas aman karakter per sel Sheet
var FLOWS = {        // [peran yang memegang, label tindakan]. Harus sama dengan FLOWS di app.js
  surat:    [['sekretaris','Teruskan ke Ketua Umum'],['ketua','Setujui dan tanda tangani'],['sekretaris','Kembalikan ke Kepala Departemen']],
  proker:   [['sekretaris','Teruskan ke Pembina'],['pembina','Teruskan ke Ketua Umum'],['ketua','Setujui dan tanda tangani'],['sekretaris','Kembalikan ke Kepala Departemen']],
  anggaran: [['bendahara','Teruskan ke Ketua Umum'],['ketua','Setujui dan tanda tangani'],['bendahara','Kembalikan ke Kepala Departemen']],
  media:    [['pdd','Tandai selesai, kirim ke Ketua Umum'],['ketua','Setujui dan serahkan ke Kepala Departemen']]
};
var VER = 4;         // naikkan bila perilaku server berubah; aplikasi memperingatkan Ketua Umum jika skrip yang terpasang lebih lama
var ROLES = ['kadep','sekretaris','ketua','bendahara','pembina','pdd'];
var ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];

function setup() {   // jalankan sekali untuk memberi izin; hasil tiap langkah tampil di Log eksekusi
  try { Logger.log('Sheet OK: ' + ss_().getUrl()); } catch (e) { Logger.log('Sheet GAGAL: ' + e.message); }
  try { Logger.log('Drive OK: ' + folder_().getUrl()); } catch (e) { Logger.log('Drive GAGAL: ' + e.message); }
}
function P_() { return PropertiesService.getScriptProperties(); }
function kode_() { return P_().getProperty('kode') || ''; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function ss_() {   // memakai Sheet tempat skrip ditempel; bila skrip berdiri sendiri, membuat Sheet baru otomatis
  var s = SpreadsheetApp.getActiveSpreadsheet(); if (s) return s;
  var id = P_().getProperty('sid');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) {} }
  s = SpreadsheetApp.create('HAPIA Office Data'); P_().setProperty('sid', s.getId()); return s;
}
function sheet_(n, head) { var s = ss_().getSheetByName(n); if (!s) { s = ss_().insertSheet(n); if (head) s.appendRow(head); } return s; }
function folder_() { var id = P_().getProperty('folder'); if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} } var f = DriveApp.createFolder('HAPIA Office Berkas'); P_().setProperty('folder', f.getId()); return f; }
function eq_(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function hash_(pin, salt) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pin)); }
function safe_(s) { return String(s || '').replace(/[^\w-]/g, '').slice(0, 64); }

function doGet() { return out_({ ok: true, ver: VER, kode: kode_() ? 'sudah diatur' : 'belum' }); }

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var cache = CacheService.getScriptCache(), fails = Number(cache.get('gagal') || 0);
    if (fails >= 10) return out_({ ok: false, error: 'tunggu' });           // ditahan 10 menit setelah 10 kali salah
    var K = kode_(), k = String(d.kode || '');
    if (d.aksi === 'claim' && !K) {                                         // pertama kali: kode organisasi dibuat dari aplikasi
      if (k.length < 6 || k.length > 60) return out_({ ok: false, error: 'pendek' });
      P_().setProperty('kode', k); return out_({ ok: true, baru: true });
    }
    if (K.length < 6) return out_({ ok: false, error: 'belumkode' });
    if (!eq_(k, K)) { cache.put('gagal', String(fails + 1), 600); return out_({ ok: false, error: 'kode' }); }
    if (d.aksi === 'claim' || d.aksi === 'ping') return out_({ ok: true, ver: VER });
    var lock = LockService.getScriptLock(); lock.waitLock(25000);
    try {
      if (d.aksi === 'daftar') return out_(daftar_(d));
      var u = auth_(d);
      if (!u) { cache.put('gagal', String(fails + 1), 600); return out_({ ok: false, error: 'akun' }); }
      switch (d.aksi) {
        case 'pull': return out_(pull_(u, d));
        case 'ops': return out_(ops_(u, d));
        case 'setrole': return out_(setrole_(u, d));
        case 'hapususer': return out_(hapususer_(u, d));
        case 'pdfput': return out_(pdfput_(d));
        case 'pdfget': return out_(pdfget_(d));
        default: return out_({ ok: false, error: 'aksi' });
      }
    } finally { lock.releaseLock(); }
  } catch (err) { console.error(err); return out_({ ok: false, error: 'server' }); }
}

/* ===== Pengguna ===== */
function users_() {
  var s = sheet_('Users', ['id','nama','key','dept','role','salt','hash']), n = s.getLastRow();
  if (n < 2) return [];
  return s.getRange(2, 1, n - 1, 7).getValues().map(function (r, i) { return { row: i + 2, id: r[0], nama: r[1], key: r[2], dept: r[3], role: r[4], salt: r[5], hash: r[6] }; });
}
function pub_(u) { return { id: u.id, nama: u.nama, dept: u.dept, role: u.role }; }
function auth_(d) {
  var key = String(d.user || '').trim().toLowerCase(), list = users_();
  for (var i = 0; i < list.length; i++) if (list[i].key === key) return eq_(hash_(String(d.pin || ''), list[i].salt), list[i].hash) ? list[i] : null;
  return null;
}
function daftar_(d) {
  var nama = String(d.nama || '').trim(), pin = String(d.pin || ''), list = users_();
  if (nama.length < 2 || nama.length > 40 || pin.length < 4 || pin.length > 30) return { ok: false, error: 'data' };
  var key = nama.toLowerCase();
  for (var i = 0; i < list.length; i++) if (list[i].key === key) return { ok: false, error: 'ada' };
  var salt = Utilities.getUuid(), role = list.length ? 'kadep' : 'ketua';   // akun pertama menjadi Ketua Umum (admin)
  sheet_('Users').appendRow([Utilities.getUuid(), nama, key, String(d.dept || '').slice(0, 60), role, salt, hash_(pin, salt)]);
  bump_(); return { ok: true, role: role };
}
function setrole_(u, d) {
  if (u.role !== 'ketua') return { ok: false, error: 'izin' };
  var list = users_(), t = list.filter(function (x) { return x.id === d.id; })[0];
  if (!t || ROLES.indexOf(d.role) < 0 || t.id === u.id) return { ok: false, error: 'data' };
  sheet_('Users').getRange(t.row, 5).setValue(d.role); bump_(); return { ok: true };
}

function hapususer_(u, d) {
  if (u.role !== 'ketua') return { ok: false, error: 'izin' };
  var t = users_().filter(function (x) { return x.id === d.id; })[0];
  if (!t || t.id === u.id) return { ok: false, error: 'data' };
  sheet_('Users').deleteRow(t.row); bump_(); return { ok: true };
}

/* ===== Pengajuan ===== */
function bump_() { var m = sheet_('Meta'), cur = Number(m.getRange('A1').getValue() || 0), ts = Math.max(Date.now(), cur + 1); m.getRange('A1').setValue(ts); return ts; }
function ts_() { return Number(sheet_('Meta').getRange('A1').getValue() || 0); }
function reqs_() {
  var s = sheet_('Reqs', ['id','ut','owner','json']), n = s.getLastRow();
  if (n < 2) return [];
  return s.getRange(2, 1, n - 1, 4).getValues().map(function (r, i) { return { row: i + 2, id: r[0], ut: Number(r[1]), owner: r[2], rec: JSON.parse(r[3]) }; });
}
function save_(rec, row, ts) {
  var js = JSON.stringify(rec); if (js.length > CHUNK) throw new Error('Data pengajuan terlalu besar');
  var s = sheet_('Reqs'), v = [[rec.id, ts, rec.created_by, js]];
  if (row) { s.getRange(row, 1, 1, 4).setNumberFormat('@').setValues(v); return row; }
  s.appendRow(v[0]); return s.getLastRow();
}
function pull_(u, d) {
  var ts = ts_(), since = Number(d.since || 0);
  if (since && since === ts) return { ok: true, same: true, ts: ts };
  var rs = reqs_().filter(function (x) { return x.ut > since && (since || !x.rec.deleted) && (u.role !== 'kadep' || x.owner === u.id); }).map(function (x) { return x.rec; });
  return { ok: true, ver: VER, ts: ts, me: pub_(u), users: users_().map(pub_), reqs: rs };
}
function ops_(u, d) {
  var res = [], all = reqs_(), changed = false, ts = 0;
  (d.ops || []).forEach(function (op) {
    try {
      ts = bump_();
      var r = op.t === 'submit' ? submit_(u, op, all, ts) : op.t === 'act' ? act_(u, op, all, ts) : op.t === 'resubmit' ? resubmit_(u, op, all, ts) : op.t === 'hapus' ? hapus_(u, op, all, ts) : { ok: false, error: 'Operasi tidak dikenal' };
      res.push({ cid: op.cid || op.id, ok: r.ok, error: r.error });
    } catch (e) { res.push({ cid: op.cid || op.id, ok: false, error: String(e.message || e) }); }
  });
  return { ok: true, res: res };
}
function nomor_(iso) {
  var y = iso.slice(0, 4), key = 'seq' + y, n = Number(P_().getProperty(key) || 0) + 1; P_().setProperty(key, String(n));
  return ('00' + n).slice(-3) + '/HAPIA-JBR/' + ROMAN[Number(iso.slice(5, 7)) - 1] + '/' + y;
}
function submit_(u, op, all, ts) {
  var q = op.req || {}, id = String(op.cid || '');
  if (!id || !FLOWS[q.type]) return { ok: false, error: 'Jenis pengajuan tidak valid' };
  if (all.some(function (x) { return x.id === id; })) return { ok: true };   // sudah pernah masuk (kirim ulang)
  var now = new Date().toISOString();
  var rec = { id: id, type: q.type, template: q.template || null, title: String(q.title || '').slice(0, 200), data: q.data || {}, files: q.files || [],
    nomor: q.type === 'surat' ? nomor_(now) : null, created_by: u.id, by_name: u.nama, dept: u.dept, step: 0, status: 'proses', signed: false, signed_at: null,
    history: [{ at: now, by: u.nama, role: u.role, act: 'Mengajukan' }], created_at: now, updated_at: now, ut: ts };
  var row = save_(rec, 0, ts); all.push({ row: row, id: id, ut: ts, owner: u.id, rec: rec }); return { ok: true };
}
function act_(u, op, all, ts) {
  var x = all.filter(function (y) { return y.id === op.id; })[0];
  if (!x || x.rec.deleted) return { ok: false, error: 'Pengajuan tidak ditemukan' };
  var r = x.rec, flow = FLOWS[r.type], now = new Date().toISOString(), note = String(op.note || '').slice(0, 1000), act;
  function addFiles() { if (u.role === 'pdd' && op.files) r.files = (r.files || []).concat(op.files.map(function (f) { f.hasil = true; return f; })); }
  if (op.kind === 'redo') {                                   // PDD membuat ulang desain setelah diminta revisi
    if (r.status !== 'revisi' || !r.rev || r.rev.to !== 'pdd' || u.role !== 'pdd') return { ok: false, error: 'Bukan giliran Anda' };
    addFiles(); r.step = r.rev.back; r.status = 'proses'; r.rev = null; act = 'Mengirim ulang hasil revisi';
  } else {
    if (r.status !== 'proses') return { ok: false, error: 'Pengajuan sudah ' + r.status };
    if (r.step !== Number(op.step) || flow[r.step][0] !== u.role) return { ok: false, error: 'Bukan giliran Anda atau sudah diproses orang lain' };
    if (op.kind === 'rev') {
      if (!note) return { ok: false, error: 'Catatan revisi wajib diisi' };
      var toPdd = r.type === 'media' && flow[r.step][0] === 'ketua';   // desain dikembalikan ke PDD, lainnya ke pengaju
      r.status = 'revisi'; r.rev = { to: toPdd ? 'pdd' : 'kadep', from: u.role, back: toPdd ? r.step : 0 }; act = 'Meminta revisi';
    } else if (op.kind === 'no') {
      if (!note) return { ok: false, error: 'Alasan penolakan wajib diisi' }; r.status = 'ditolak'; act = 'Menolak';
    } else {
      addFiles(); act = flow[r.step][1];
      if (flow[r.step][0] === 'ketua' && r.type !== 'media') { r.signed = true; r.signed_at = now; }
      r.step++; if (r.step >= flow.length) r.status = 'selesai';
    }
  }
  r.history.push({ at: now, by: u.nama, role: u.role, act: act, note: note });
  r.updated_at = now; r.ut = ts; save_(r, x.row, ts); return { ok: true };
}
function resubmit_(u, op, all, ts) {                           // pengaju memperbaiki dan mengajukan ulang
  var x = all.filter(function (y) { return y.id === op.id; })[0], q = op.req || {};
  if (!x || x.rec.deleted) return { ok: false, error: 'Pengajuan tidak ditemukan' };
  var r = x.rec;
  if (r.status !== 'revisi' || !r.rev || r.rev.to !== 'kadep' || r.created_by !== u.id) return { ok: false, error: 'Pengajuan tidak sedang menunggu revisi Anda' };
  r.data = q.data || r.data; r.files = q.files || r.files; if (q.title) r.title = String(q.title).slice(0, 200);
  r.step = r.rev.back; r.status = 'proses'; r.rev = null; r.signed = false; r.signed_at = null;
  var now = new Date().toISOString(); r.history.push({ at: now, by: u.nama, role: u.role, act: 'Mengajukan ulang setelah revisi', note: String(op.note || '').slice(0, 1000) });
  r.updated_at = now; r.ut = ts; save_(r, x.row, ts); return { ok: true };
}
function hapus_(u, op, all, ts) {                              // hanya Ketua Umum; berkas Drive ikut dihapus
  if (u.role !== 'ketua') return { ok: false, error: 'Hanya Ketua Umum yang boleh menghapus' };
  var n = 0, gagalDrive = 0;
  (op.ids || []).slice(0, 100).forEach(function (id) {
    var x = all.filter(function (y) { return y.id === id; })[0];
    if (!x || x.rec.deleted) return;
    try {                                                      // gagal menghapus berkas Drive tidak boleh menahan penghapusan pengajuan
      (x.rec.files || []).forEach(function (f) { for (var i = 0; i < Number(f.n || 0) && i < 40; i++) { var it = folder_().getFilesByName(safe_(f.fid) + '.' + i); while (it.hasNext()) it.next().setTrashed(true); } });
    } catch (e) { gagalDrive++; console.error('Drive: ' + e); }
    var tomb = { id: id, deleted: true, created_by: x.rec.created_by, ut: ts }; save_(tomb, x.row, ts); x.rec = tomb; x.ut = ts; n++;
  });
  return { ok: true, n: n, gagalDrive: gagalDrive };
}

/* ===== Berkas di Google Drive (dipecah per bagian) ===== */
function pdfput_(d) {
  var id = safe_(d.id), i = Number(d.i), n = Number(d.n), data = String(d.data || '');
  if (!id || !(i >= 0) || !(n >= 1) || n > 40 || !data || data.length > 3000000) return { ok: false, error: 'data' };
  var f = folder_(), name = id + '.' + i, it = f.getFilesByName(name);
  while (it.hasNext()) it.next().setTrashed(true);
  f.createFile(Utilities.newBlob(Utilities.base64Decode(data), 'application/octet-stream', name));
  return { ok: true };
}
function pdfget_(d) {
  var it = folder_().getFilesByName(safe_(d.id) + '.' + Number(d.i));
  if (!it.hasNext()) return { ok: false, error: 'nofile' };
  return { ok: true, data: Utilities.base64Encode(it.next().getBlob().getBytes()) };
}
