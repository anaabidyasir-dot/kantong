# Pengujian struk Kantong

## Project Supabase pengujian

1. Buat project pengujian terpisah.
2. Jalankan `supabase-schema.sql`, `supabase-migrations/20261203_receipts.sql`, lalu `supabase-migrations/20261231_storage_receipts.sql`.
3. Pada Storage → Buckets, pastikan `receipts` berstatus **Private**, maksimum 4 MB, dan menerima JPEG/PNG/PDF saja.
4. Isi Project URL dan Publishable Key pada `supabase-config.js` lokal. Jangan gunakan service-role key pada browser.
5. Daftarkan URL aplikasi pengujian pada Authentication → URL Configuration dan masuk menggunakan akun uji.

## Uji alur lampiran

1. Buka Transaksi → Catat.
2. Pilih Tambah struk, lalu pilih file JPG/PNG/PDF yang memang milikmu atau file sintetis untuk pengujian.
3. Periksa nominal hasil OCR sebelum menyimpan. OCR dapat salah baca.
4. Simpan transaksi, muat ulang halaman, buka ikon struk, lalu unduh file.
5. Coba ganti struk. Pastikan file terbaru terbuka dan file lama dibersihkan setelah transaksi berhasil disimpan.
6. Hapus transaksi dengan lampiran dan pastikan object lama dihapus setelah sinkronisasi.
7. Login dengan akun pengujian kedua. Pastikan akun kedua tidak dapat membaca, mengunduh, mengganti, atau menghapus object milik akun pertama.

Struk baru diunggah ke private Storage. Aplikasi tidak membuat public URL. Transaksi menyimpan ID lampiran dan MIME. Selama periode migrasi, transaksi lama tanpa metadata MIME masih dibaca dari tabel bytea.

## Memindahkan lampiran produksi

Jangan gunakan project pengujian untuk menebak-nebak data produksi. Ikuti urutan backup, dry-run, apply, tes, lalu penghapusan terpisah pada [setup-supabase.md](setup-supabase.md#migrasi-lampiran-lama-bytea-ke-private-storage).

Jangan menghapus tabel bytea lama sebelum semua lampiran terverifikasi dan backup tersedia.

## Lisensi vendor

Pembaca PDF/OCR menggunakan library di `vendor/receipt`. Pertahankan file lisensi yang menyertainya dan baca syarat library sebelum mendistribusikan ulang.
