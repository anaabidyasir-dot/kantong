# Setup Supabase dan deployment

Untuk pengguna yang sudah memiliki Kantong aktif, V4 tidak membutuhkan migrasi database. Gunakan konfigurasi lama dan akun uji.

## Instalasi baru

1. Buat proyek Supabase.
2. Salin Project URL dan publishable key (atau anon key publik yang sesuai) ke `supabase-config.js`. Jangan pernah memasukkan service-role key atau secret key ke frontend.
3. Buka SQL Editor, jalankan `supabase-schema.sql` dari root repo. Skema membuat tabel `user_data`, kebijakan RLS per pengguna, dan konfigurasi Realtime. Jangan jalankan skema arsip MySpace.
4. Di Authentication, aktifkan email/password dan konfirmasi email sesuai kebutuhan. Untuk Google, aktifkan provider Google dan masukkan Client ID serta Client Secret dari Google Cloud Console di Supabase, bukan GitHub. Gunakan callback URL persis yang ditampilkan Supabase.
5. Pada Authentication → URL Configuration, atur Site URL ke domain produksi serta Redirect URLs untuk localhost dan domain preview yang benar. Jangan menambahkan wildcard yang terlalu luas.

## Hosting Netlify

Hubungkan repository. Untuk aplikasi statis ini, tidak ada build command, publish directory `.`, dan production branch `main`. File `_headers` berada di root untuk menetapkan CSP dan header keamanan. Deploy preview atau Live Server dapat dipakai untuk review tanpa merge.

## Pemeriksaan manual

- Uji daftar, login, logout, Google OAuth dan pemulihan email pada akun uji.
- Uji perubahan email dan akses data dari dua akun berbeda. RLS harus mencegah akses antar akun.
- Buat transaksi, anggaran, target tabungan dan cek hasil setelah refresh.
- Uji dua perangkat dengan akun sama, termasuk offline lalu online. Simpan cadangan; penyimpanan snapshot JSON saat ini tidak menjamin penggabungan perubahan serentak.
- Periksa tampilan 320, 390, 768 dan 1280 piksel serta navigasi keyboard.

MySpace tidak digunakan lagi. Tabel, bucket dan file lama tidak dihapus otomatis. Lihat [arsip](legacy/README.md) jika membutuhkan data lama.

## Konfirmasi perubahan email dari HP

1. Jalankan V5 pada Netlify Deploy Preview melalui HTTPS. Jika perlu meminta tautan dari Live Server, isi publicAppUrl di supabase-config.js dengan URL preview atau produksi HTTPS yang benar, bukan localhost.
2. Pada Supabase Authentication → URL Configuration, set Site URL ke domain produksi sebenarnya; tambahkan URL preview persis (termasuk trailing slash/path) dan URL lokal bila perlu untuk Google OAuth. Jangan jadikan localhost Site URL produksi.
3. Jika menggunakan template email khusus, gunakan variabel ConfirmationURL bawaan untuk tautan konfirmasi. Jangan ubah token atau hardcode localhost. Pertahankan Secure email change.
4. Kirim permintaan perubahan email baru dari V5. Jika Secure email change aktif, konfirmasi di email lama dan baru. Tautan lama yang dibuat sebelum perbaikan tidak dapat ditulis ulang oleh kode ini.
5. Buka Kantong, masuk dengan akun yang sama dan tekan Periksa status email di Setting. Jika masih gagal, cek status pengguna di Authentication → Users, allowlist redirect, log Auth, dan batas pengiriman email. Jangan bagikan tautan konfirmasi atau token.
