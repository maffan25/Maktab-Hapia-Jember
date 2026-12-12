# HAPIA Office
PWA administrasi HAPIA Jember: surat, anggaran, media publikasi (PDD), proker. Statis, tanpa build; backend Supabase.
1. Buat proyek di supabase.com, jalankan `supabase.sql` di SQL Editor. Authentication → Providers → Email: matikan "Confirm email" agar pendaftaran langsung aktif.
2. Isi `config.js` dengan Project URL dan anon key.
3. Push ke GitHub, impor ke Vercel (Framework: Other, tanpa build command).
4. Semua orang mendaftar sebagai Kepala Departemen. Ubah peran di Table Editor → profiles → kolom `role` (ketua, sekretaris, bendahara, pembina, pdd). Mulai dari akun Ketua Umum.
