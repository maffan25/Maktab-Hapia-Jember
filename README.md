# HAPIA Office
PWA administrasi HAPIA Jember: surat (24 template), anggaran, media publikasi (PDD), proker.
Statis tanpa build. Data disimpan di Google Sheet dan Google Drive milik organisasi lewat Apps Script (`Code.gs`).

## Pasang (sekali, sekitar 5 menit)
1. Buka sheets.new, beri nama bebas. Menu Ekstensi > Apps Script, hapus isinya, tempel seluruh `Code.gs`, Simpan.
2. Jalankan fungsi `setup` sekali dan izinkan akses Sheet dan Drive.
3. Terapkan > Deployment baru > Aplikasi web. Jalankan sebagai: Saya. Akses: Siapa saja. Salin URL berakhiran `/exec`.
   Setiap kali `Code.gs` diubah, buat Deployment baru versi terbaru.
4. Unggah folder ini ke GitHub, impor ke Vercel (Framework: Other, tanpa build command).
5. Buka aplikasi: tempel URL `/exec` dan buat kode organisasi (min. 6 karakter). Lalu Daftar. **Akun pertama otomatis menjadi Ketua Umum.**
6. Pengurus lain: buka tautan sambung atau pindai QR dari ikon status sinkronisasi di header, lalu daftar dengan nama dan PIN sendiri.
   Ketua Umum mengatur peran (Sekretaris, Bendahara, Pembina, PDD) di menu Pengguna.
`ENDPOINT` di `config.js` sudah berisi URL skrip. Bila URL itu diganti, perangkat yang masih tersambung ke skrip lama otomatis keluar dan diminta tersambung ulang.

## Cara kerja sinkronisasi
- Lokal dulu: semua perubahan tersimpan di perangkat dan masuk antrean. Antrean dikirim otomatis saat online (cek tiap 20 detik, saat aplikasi dibuka kembali, dan saat koneksi pulih).
- Server (Apps Script) memvalidasi giliran peran, memberi nomor surat berurutan, dan menyimpan ke sheet `Reqs`, `Users`, dan folder Drive "HAPIA Office Berkas".
- Kepala Departemen hanya menerima pengajuannya sendiri; peran lain menerima semua.
- Jika `FLOWS` di `Code.gs` diubah, ubah juga `FLOWS` di `app.js`.

## Revisi, hapus, dan cetak
- Pemegang pengajuan (Sekretaris, Bendahara, Pembina, Ketua Umum) bisa **Minta revisi** dengan catatan. Pengajuan kembali ke pengaju untuk diperbaiki dan diajukan ulang dari awal. Khusus desain PDD yang diminta revisi oleh Ketua Umum, desain kembali ke PDD, dibuat ulang, lalu langsung ke Ketua Umum lagi.
- Ketua Umum bisa menghapus pengajuan: tombol **Hapus** di halaman detail, tombol **Pilih** di Beranda untuk menghapus beberapa sekaligus, atau **Bersihkan riwayat**. Akun pengurus dihapus di menu Pengguna.
- Hapus butuh `Code.gs` versi 4 atau lebih baru. Jika skrip yang terpasang lebih lama, Ketua Umum melihat peringatan di bagian atas aplikasi.
- Berkas Drive yang gagal dihapus tidak lagi menahan penghapusan pengajuan.
- Tombol PDF otomatis mengecilkan dokumen (minimal 72%) agar muat satu halaman A4; bila tetap tidak muat, dicetak dua halaman.
- Setelah mengganti `Code.gs`, buat Deployment baru versi terbaru.
