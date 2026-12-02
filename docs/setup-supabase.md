# Setup Supabase dan deployment

Kantong adalah aplikasi statis. Perubahan passwordless tidak memerlukan migrasi tabel keuangan.

## Instalasi baru

1. Buat proyek Supabase. Isi Project URL dan publishable key di supabase-config.js. Jangan memasukkan service-role key atau secret key.
2. Untuk instalasi baru saja, jalankan supabase-schema.sql di SQL Editor. Skema mengaktifkan RLS per pengguna. Jangan jalankan skema arsip MySpace.
3. Aktifkan provider Email, Confirm email, dan pendaftaran pengguna baru. Aktifkan Google jika diperlukan; masukkan Client ID dan Secret di Supabase, bukan GitHub. Gunakan callback URL yang ditampilkan Supabase.
4. Pada Authentication → URL Configuration, gunakan domain produksi sebagai Site URL dan masukkan alamat preview HTTPS serta alamat localhost yang benar sebagai Redirect URLs.

## Kode masuk

Pada Authentication → Email Templates, ubah Magic Link dan Confirm signup agar memuat kode:

```html
<h2>Kode masuk Kantong</h2>
<p>Masukkan kode ini di Kantong:</p>
<p>{{ .Token }}</p>
<p>Abaikan email ini jika kamu tidak meminta kode.</p>
```

Atur panjang email OTP enam digit jika tersedia pada pengaturan Email provider. Pastikan kode benar-benar enam digit dalam email. Jangan gunakan ConfirmationURL pada kedua template bila ingin kode saja. Gunakan proyek Supabase uji terpisah sebelum mengganti template produksi: perubahan template memengaruhi seluruh aplikasi yang terhubung. SMTP bawaan hanya untuk pengujian terbatas (alamat anggota organisasi dan batas pengiriman rendah); gunakan custom SMTP untuk pengguna umum. Cooldown 60 detik pada UI bukan pengganti rate limit server.

## Perubahan email

Pertahankan Confirm email. Pada Email provider, Secure email change mengharuskan konfirmasi alamat lama dan baru. Jika pemilik proyek memilih konfirmasi alamat baru saja, nonaktifkan opsi tersebut setelah mempertimbangkan risiko pengambilalihan akun dari sesi yang dicuri. Jangan matikan RLS atau konfirmasi email. Aktifkan notifikasi keamanan perubahan email bila tersedia.

Gunakan template Change Email Address dengan tautan bawaan:

```html
<h2>Konfirmasi email baru</h2>
<p><a href="{{ .ConfirmationURL }}">Konfirmasi email baru</a></p>
<p>Abaikan jika kamu tidak meminta perubahan ini.</p>
```

Minta tautan baru melalui preview HTTPS. Redirect harus masuk allowlist, termasuk path dan trailing slash. Jika meminta dari Live Server, publicAppUrl harus menunjuk ke alamat HTTPS yang benar. Tautan lama atau yang telah dipakai tidak dapat diperbaiki dari frontend. Nonaktifkan link tracking SMTP jika mengubah tautan autentikasi. Buka kembali Kantong setelah konfirmasi; status akun diperbarui ketika tab aktif kembali atau ketika masuk ulang. Periksa Authentication → Users dan Logs bila masih gagal. Jangan membagikan token atau tautan konfirmasi.

## Netlify dan review

Gunakan publish directory root (.), tanpa build command, production branch main. Buka Deploy Preview dari pull request. Jika preview gagal, periksa Deploys dan URL allowlist. Gunakan akun dan proyek uji; branch terpisah tidak otomatis membuat database terpisah.

## Pemeriksaan sebelum merge

- Jalankan node --test tests/regression.test.cjs.
- Uji Google, email baru/lama, OTP salah, expired, resend, logout dan reload.
- Uji pengubahan nama dan email, termasuk membuka tautan di perangkat lain.
- Uji pemisahan data dua akun, transaksi, anggaran, tabungan, utang, cadangan dan sinkronisasi.
- Periksa tampilan 320, 390, 768 dan 1280 piksel, navigasi keyboard dan reduced motion.
- Perhatikan bahwa snapshot JSON belum mendukung penggabungan perubahan simultan.

Tabel dan arsip MySpace tidak dihapus. Lihat [arsip](legacy/README.md) bila perlu.
