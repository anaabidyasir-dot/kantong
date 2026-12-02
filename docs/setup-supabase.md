# Setup Supabase dan deployment

Kantong adalah aplikasi statis. Perubahan antarmuka Google OAuth dan konfirmasi email tidak memerlukan migrasi tabel keuangan.

## Instalasi baru

1. Buat proyek Supabase. Isi Project URL dan publishable key di supabase-config.js. Jangan memasukkan service-role key atau secret key.
2. Untuk instalasi baru saja, jalankan supabase-schema.sql di SQL Editor. Skema mengaktifkan RLS per pengguna. Jangan jalankan skema arsip MySpace.
3. Aktifkan Google dan pendaftaran pengguna baru. Masukkan Google Client ID dan Secret di Supabase, bukan GitHub. Gunakan callback URL yang ditampilkan Supabase di Google Cloud. Pertahankan pengaturan verifikasi email untuk fitur perubahan email.
4. Pada Authentication → URL Configuration, gunakan domain produksi sebagai Site URL dan masukkan alamat preview HTTPS serta alamat localhost yang benar sebagai Redirect URLs.

## Masuk dan perubahan email

Antarmuka hanya menawarkan Google. Sebelum menghapus akses OTP lama, pastikan akun Google pemilik data terhubung ke user_id Supabase yang sama. Uji akun lama terlebih dahulu; jangan menghapus atau membuat ulang pengguna untuk memindahkan data. Pembatasan metode login di server perlu direncanakan terpisah karena pengaturan provider berlaku ke seluruh proyek dan fitur perubahan email masih membutuhkan verifikasi.

Pada Authentication → URL Configuration, tambahkan URL aplikasi dan URL halaman konfirmasi yang tepat, termasuk untuk Deploy Preview. Contoh (ganti domain):

- https://nama-situs.netlify.app/
- https://nama-situs.netlify.app/auth-confirm.html
- https://deploy-preview-123--nama-situs.netlify.app/
- https://deploy-preview-123--nama-situs.netlify.app/auth-confirm.html

Pertahankan Confirm email dan Secure email change. Bila fitur kedua aktif, konfirmasi kedua alamat diperlukan. Di Authentication → Email Templates → Change Email Address, gunakan template berikut setelah versi baru tersedia pada proyek uji:

```html
<h2>Konfirmasi perubahan email Kantong</h2>
<p><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=email_change">Buka konfirmasi email</a></p>
<p>Abaikan pesan ini jika kamu tidak meminta perubahan email.</p>
```

Template ini mengarahkan pengguna ke halaman Kantong yang meminta klik konfirmasi, sehingga kunjungan otomatis pemindai email tidak langsung memverifikasi token. Template berlaku untuk seluruh proyek Supabase: jangan mengaktifkannya pada proyek produksi selama versi lama masih meminta redirect yang berbeda. Gunakan proyek uji atau koordinasikan perubahan template dengan deployment. Template bawaan ConfirmationURL juga masih dapat memproses tautan pada Supabase, tetapi tampilan hasil pertama dari dua konfirmasi dapat berada di Supabase.

SMTP bawaan memiliki batas pengiriman dan penerima. Bila pengiriman gagal, periksa Authentication Logs, custom SMTP dan batas pengiriman. Matikan link tracking penyedia SMTP untuk tautan autentikasi. Jangan membagikan token konfirmasi. Minta tautan baru setelah konfigurasi benar. Email akun Kantong tidak mengganti identitas Google; tetap gunakan Google yang terhubung. Periksa user_id sebelum dan sesudah perubahan.

## Netlify dan review

Gunakan publish directory root (.), tanpa build command, production branch main. Buka Deploy Preview dari pull request. Jika preview gagal, periksa Deploys dan URL allowlist. Gunakan akun dan proyek uji; branch terpisah tidak otomatis membuat database terpisah.

## Pemeriksaan sebelum merge

- Jalankan node --test tests/regression.test.cjs.
- Uji Google, akun lama, logout, reload, dan tautan konfirmasi email yang kedaluwarsa.
- Uji pengubahan nama dan email, termasuk membuka tautan di perangkat lain.
- Uji pemisahan data dua akun, transaksi, anggaran, tabungan, utang, cadangan dan sinkronisasi.
- Periksa tampilan 320, 390, 768 dan 1280 piksel, navigasi keyboard dan reduced motion.
- Perhatikan bahwa snapshot JSON belum mendukung penggabungan perubahan simultan.

Tabel dan arsip MySpace tidak dihapus. Lihat [arsip](legacy/README.md) bila perlu.
