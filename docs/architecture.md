# Arsitektur

Kantong adalah situs statis tanpa bundler. Script klasik dengan atribut defer dimuat sesuai urutan di index.html: Supabase SDK, konfigurasi, client cloud, autentikasi, model keuangan, tampilan, lalu bootstrap aplikasi. Model dan tampilan berbagi lexical scope global; jangan menambahkan type="module" tanpa menyesuaikan kontraknya.

- src/finance.js: normalisasi data JSON, validasi, perhitungan saldo, kategori, anggaran, penyimpanan lokal.
- src/views.js: helper DOM, formulir dialog, halaman, dan komponen akun.
- src/app.js: routing hash, lifecycle akun, subscription Realtime, dan event global.
- src/auth.js: autentikasi Supabase dan layar masuk.
- src/supabase-client.js: akses data keuangan milik pengguna, cache, dan antrean sinkronisasi.

CSS dimuat dalam urutan base, auth, components untuk menjaga cascade versi sebelumnya. Logo dan ikon berada di assets. Konfigurasi publik, skema, index dan header tetap berada di root agar deployment lama tidak berubah.

Data keuangan disimpan sebagai snapshot JSON per user_id. RLS adalah batas akses server, bukan validasi frontend. Field tasks lama tetap dipertahankan untuk kompatibilitas backup meskipun tidak ditampilkan. Status kartu anggaran yang dihapus disimpan terpisah dari kategori. Field funded pada tabungan membedakan setoran baru dari setoran lama.

MySpace tidak dimuat, tidak memiliki route, dan API frontend MySpace dihapus. Migrasi historis disimpan; tidak ada operasi destruktif di database lama. Penyimpanan snapshot masih berisiko konflik jika beberapa perangkat menulis bersamaan; perlu strategi konflik server sebelum menganggap sinkronisasi sepenuhnya andal.

Kantong menggunakan hiddenBudgets sebagai penanda arsip kartu anggaran dan pilihan kategori pengeluaran baru. Laporan historis tetap menggunakan semua kategori. Redirect email dipusatkan pada src/auth-redirect.js dan memerlukan tujuan HTTPS publik.


Antarmuka masuk menggunakan Google OAuth. Sesi Supabase dipertahankan. Halaman auth-confirm.html dan src/email-confirm.js memproses konfirmasi email melalui client terpisah tanpa menyimpan sesi verifikasi. Status email diambil ulang saat aplikasi dibuka atau tab kembali aktif. Template email dan pembatasan permintaan berada di Supabase.
