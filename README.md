# Kantong

Kantong adalah pencatat keuangan pribadi untuk membantu memahami arus uang, merencanakan pengeluaran, dan membangun kebiasaan menabung.

## Fitur

- Pantau saldo dan ringkasan pemasukan/pengeluaran.
- Catat, cari, ubah, dan hapus transaksi.
- Kelola anggaran per kategori dan target tabungan.
- Lihat riwayat setoran tabungan.
- Kelola utang dan piutang serta hitung pembagian tagihan.
- Lampirkan struk JPG, PNG, atau PDF pada transaksi.
- Login Google untuk menyimpan data di Supabase dan menyinkronkannya antarperangkat.
- Ekspor dan pulihkan snapshot data keuangan dalam format JSON.

## Teknologi

Kantong menggunakan HTML, CSS, dan Vanilla JavaScript tanpa framework atau build step. Backend menggunakan Supabase Auth, PostgreSQL, Row Level Security, Realtime, dan private Storage. Hosting statis dapat dilakukan melalui Netlify.

## Menjalankan secara lokal

Kantong tidak membutuhkan proses build. Jalankan folder repository melalui static local server, lalu buka alamat lokalnya di browser. Isi `supabase-config.js` dengan Project URL dan Publishable Key dari project Supabase pengujian.

Jangan menggunakan kredensial produksi untuk pengujian yang mengubah data. Jangan pernah meletakkan service-role key, secret key, password database, atau Google OAuth Client Secret di frontend.

## Data, privasi, dan backup

Data transaksi disimpan pada Supabase dan dibatasi dengan Row Level Security berdasarkan akun. Lampiran struk baru disimpan di bucket Storage **private**, dengan policy yang membatasi akses pada folder UUID pemilik.

File JSON yang diunduh dari aplikasi berisi snapshot transaksi dan ID referensi lampiran, bukan isi file struk. Karena itu JSON bukan backup lengkap. Untuk pemulihan penuh, database dan bucket Storage harus dicadangkan secara terpisah. Lihat [panduan backup dan pemulihan](docs/backup-and-recovery.md).

Salinan lokal pada browser membantu aplikasi ketika koneksi terputus, tetapi bukan pengganti backup. Hindari menggunakan Kantong dari perangkat publik dan jangan membagikan file cadangan karena dapat memuat catatan keuangan yang dapat dibaca.

## Setup dan migrasi

Untuk project Supabase baru atau project Kantong yang sudah digunakan, ikuti [panduan setup Supabase](docs/setup-supabase.md).

Lampiran dari versi lama dapat dipindahkan dari PostgreSQL bytea ke Supabase Storage melalui skrip migrasi. Skrip menyediakan dry-run, proses salin/verifikasi, dan penghapusan sumber sebagai langkah terpisah. Jangan jalankan penghapusan sebelum backup dan verifikasi selesai.

## Pengujian

Gunakan Node.js 22 atau lebih baru:

```bash
node --test tests/*.test.cjs
```

Pemeriksaan sintaks juga dijalankan oleh GitHub Actions pada setiap push dan pull request.

## Kontribusi

Baca [CONTRIBUTING.md](CONTRIBUTING.md) sebelum mengirim pull request. Untuk laporan kerentanan, ikuti [SECURITY.md](SECURITY.md). Jangan sertakan file struk pengguna, ekspor transaksi, token, atau secret dalam issue dan pull request.

## Lisensi

Kode utama Kantong menggunakan MIT License. Library dan aset vendor di folder `vendor/` tetap tunduk pada lisensi masing-masing yang disertakan bersama file terkait.
