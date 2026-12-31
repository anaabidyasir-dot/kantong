# Setup Supabase dan deployment

Kantong adalah aplikasi statis Vanilla JavaScript tanpa build step. **Jangan pernah menaruh service-role key, secret key, database password, atau Google OAuth Client Secret di frontend, GitHub, atau file yang disajikan publik.**

## Project Supabase baru

Gunakan urutan berikut pada Supabase Dashboard → SQL Editor:

1. Jalankan `supabase-schema.sql` untuk membuat tabel keuangan `public.user_data` dan RLS.
2. Jalankan `supabase-migrations/20261203_receipts.sql` untuk membuat tabel bytea legacy. Ini mempertahankan kompatibilitas bila data contoh/backup lama berisi referensi struk.
3. Jalankan `supabase-migrations/20261231_storage_receipts.sql` untuk membuat bucket private `receipts`, policy pemilik, dan RPC baru.

Pada Storage → Buckets, pastikan bucket `receipts` bersifat **Private**, batas ukuran 4 MB, dan MIME yang diizinkan hanya JPEG, PNG, dan PDF. Jangan jalankan skema arsip MySpace pada instalasi baru.

## Project yang sudah digunakan Kantong

Jangan reset database atau membuat project baru untuk menggantikan project produksi.

1. Pastikan migrasi lama `20261203_receipts.sql` sudah berhasil diterapkan.
2. Cadangkan database dan lampiran lama terlebih dahulu.
3. Jalankan hanya migrasi baru `20261231_storage_receipts.sql` pada SQL Editor.
4. Deploy versi kode baru pada Deploy Preview atau branch pengujian terlebih dahulu.
5. Ikuti bagian migrasi bytea di bawah untuk memindahkan lampiran lama.

Migrasi baru tidak menghapus tabel `public.receipts` atau fungsi lama. Tabel lama sengaja dibiarkan sebagai sumber pemulihan dan fallback baca sampai semua lampiran berhasil dipindahkan.

## Konfigurasi browser

Isi Project URL dan **Publishable Key** pada `supabase-config.js`. Publishable Key memang dirancang untuk browser. Jangan memasukkan `service_role`, `sb_secret_*`, database password, atau OAuth Client Secret ke frontend.

Aktifkan Google Provider. Simpan Google Client ID dan Client Secret pada konfigurasi Supabase, bukan di GitHub. Atur Authentication → URL Configuration dengan Site URL domain produksi dan Redirect URLs yang benar-benar digunakan: domain produksi, halaman `auth-confirm.html`, URL preview yang diperlukan, serta localhost saat pengembangan. Hindari wildcard redirect yang terlalu luas.

## Migrasi lampiran lama: bytea ke private Storage

Versi lama menyimpan isi file pada `public.receipts.body` sebagai PostgreSQL `bytea`. Versi baru mengunggah file ke private bucket Storage. Tabel lama dipertahankan sampai file sudah disalin, diverifikasi, dan diuji.

Migrasi memerlukan Node.js 22 atau lebih baru dan tidak memerlukan package tambahan.

1. Buat backup database dan file terlebih dahulu. Pastikan backup dapat dibuka atau dipulihkan pada project uji.
2. Unduh repository ke komputer sendiri. Salin `.env.example` menjadi `.env`.
3. Isi `SUPABASE_URL` dan `SUPABASE_SECRET_KEY` di file lokal menggunakan Secret Key baru (`sb_secret_...`). Skrip juga menerima `SUPABASE_SERVICE_ROLE_KEY` sebagai fallback untuk project yang masih memakai key legacy. Keduanya memiliki hak istimewa tinggi: gunakan hanya untuk skrip migrasi lokal, jangan commit, dan jangan kirim melalui chat.
4. Pastikan `.env` diabaikan Git:

   ```powershell
   git check-ignore .env
   ```

5. Tutup tab Kantong versi lama pada semua perangkat yang sedang digunakan agar versi lama tidak menambahkan lampiran baru ke tabel bytea.
6. Jalankan simulasi. Mode ini membaca dan memvalidasi data, tetapi tidak mengunggah, mengubah, atau menghapus:

   ```powershell
   node --env-file=.env scripts/migrate-receipts-to-storage.mjs
   ```

7. Tinjau jumlah file dan pesan gagal. Setelah backup dan hasil simulasi dipastikan benar, salin file dan metadata tanpa menghapus sumber:

   ```powershell
   node --env-file=.env scripts/migrate-receipts-to-storage.mjs --apply
   ```

8. Deploy versi baru pada preview atau lingkungan uji. Uji beberapa struk lama dan baru: buka, unduh, dan pastikan akun lain tidak dapat mengakses lampiran tersebut.
9. Setelah semua pengujian dan backup berhasil, penghapusan sumber lama dapat dilakukan sebagai langkah terpisah:

   ```powershell
   node --env-file=.env scripts/migrate-receipts-to-storage.mjs --apply --delete-legacy
   ```

Skrip hanya menghapus baris bytea yang berhasil diunggah, diunduh kembali, checksum SHA-256-nya cocok, serta transaksi pemilik berhasil diberi metadata MIME. Baris yang gagal atau tidak lagi dirujuk transaksi tetap dipertahankan. Penghapusan dilakukan setelah semua halaman sumber dibaca. Perintah dapat dijalankan kembali untuk mencoba ulang file yang belum berhasil.

Jangan menghapus tabel atau RPC lama dalam migrasi yang sama. Hapus keduanya hanya setelah semua pengguna memakai versi baru, lampiran telah diverifikasi, backup telah dibuat, dan perubahan schema terpisah sudah ditinjau.

## Netlify dan pengujian

Netlify: publish directory root (`.`), tanpa build command, production branch `main`. Deploy Preview tidak otomatis memakai project Supabase terpisah. Gunakan project dan akun uji untuk pengujian yang mengubah data.

Sebelum merge:
- Jalankan `node --test tests/*.test.cjs`.
- Uji login Google, logout, reload, dan konfirmasi email.
- Uji dua akun berbeda untuk transaksi dan file struk.
- Uji upload, view, download, replace, delete, dan lampiran legacy.
- Periksa Security Advisor, RLS, Storage policies, serta status private bucket.
- Uji tampilan 320, 390, 768, dan 1280 piksel.
- Ingat bahwa backup JSON di aplikasi belum mencakup isi file struk dan sinkronisasi snapshot masih dapat mengalami konflik saat dua perangkat menyimpan bersamaan.

Lihat [arsitektur](architecture.md), [panduan struk](review-struk.md), dan [backup/pemulihan](backup-and-recovery.md).
