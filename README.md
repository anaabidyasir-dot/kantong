# Kantong

Aplikasi pencatat keuangan mahasiswa berbasis HTML, CSS, JavaScript, dan Supabase. Tidak memerlukan framework atau proses build.

## Fitur

- Masuk: Google OAuth, dengan sesi yang dipertahankan di browser.
- Beranda: saldo, jatah harian, grafik pengeluaran, dan notifikasi.
- Transaksi: pencatatan, pencarian, pengubahan, dan penghapusan pemasukan/pengeluaran.
- Anggaran: kategori bawaan dan kustom, batas bulanan, kartu yang dapat dihapus dan ditambahkan kembali.
- Tabungan: target dan setoran yang mengurangi saldo tersedia.
- Utang: pencatatan utang/piutang dan kalkulator patungan.
- Setting: nama, email, tanggal kiriman, serta cadangan data.

## Struktur proyek

```text
index.html                Halaman sambutan, masuk, dan aplikasi
auth-confirm.html         Halaman konfirmasi perubahan email
supabase-config.js        Konfigurasi publik Supabase
supabase-schema.sql       Skema keuangan dan RLS untuk instalasi baru
_headers                  Header keamanan Netlify
assets/                   Logo dan ikon
src/                      Model, tampilan, autentikasi, sinkronisasi, navigasi
styles/                   CSS dasar, autentikasi, dan komponen
tests/                    Pengujian regresi tanpa dependensi
docs/                     Panduan pengguna, setup, dan arsip
supabase-migrations/      Riwayat migrasi database lama
```

## Menjalankan

1. Unduh atau clone repo, lalu buka folder di VS Code.
2. Jalankan `index.html` melalui Live Server (bukan file://).
3. Untuk instalasi baru, ikuti [setup Supabase](docs/setup-supabase.md). Jangan jalankan ulang SQL jika database lama sudah berfungsi hanya untuk menguji perubahan antarmuka.

Konfigurasi hosting statis tetap: publish directory adalah root repo, tanpa build command. Gunakan akun dan data uji ketika mencoba branch review.

## Pengujian

Dengan Node.js 22 atau lebih baru:

```sh
node --test tests/regression.test.cjs
```

Tes tidak membutuhkan paket npm, kredensial, atau internet. Tes mencakup struktur file, sintaks, model keuangan, redirect email, dan render DOM tiruan. Login, pengiriman email, RLS aktual, sinkronisasi lintas perangkat dan tampilan browser tetap perlu diuji manual.

## Dokumentasi

- [Panduan penggunaan](docs/panduan.md)
- [Setup dan deployment](docs/setup-supabase.md)
- [Catatan arsitektur](docs/architecture.md)
- [Arsip MySpace](docs/legacy/README.md)

Jangan memasukkan service-role key, kata sandi, atau file cadangan ke repository. Data keuangan bersifat privat. Supabase harus menerapkan RLS dan redirect URL yang tepat.
