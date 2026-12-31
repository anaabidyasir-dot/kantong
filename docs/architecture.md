# Arsitektur Kantong

Kantong adalah aplikasi statis Vanilla JavaScript, HTML, dan CSS tanpa bundler atau framework. Script klasik dengan atribut `defer` dimuat sesuai urutan di `index.html`; jangan menambahkan `type="module"` ke script lama tanpa mengubah kontrak scope bersama.

## Modul utama

- `src/finance.js`: normalisasi JSON, validasi data, perhitungan saldo, kategori, anggaran, dan cache lokal.
- `src/views.js`: komponen DOM, formulir, halaman, transaksi, dan pengaturan akun.
- `src/app.js`: routing hash, lifecycle autentikasi, dan subscription Realtime.
- `src/auth.js`: login Google dan tampilan autentikasi.
- `src/supabase-client.js`: akses database pengguna, antrean sinkronisasi, dan operasi Storage.
- `src/receipt-storage.js`: validasi ID/MIME serta pembentukan path lampiran.
- `src/receipt-tools.js`: validasi signature file, kamera, pembaca struk, dan pratinjau.
- `src/receipt-reader.mjs`: pembacaan PDF dan OCR.

## Data keuangan

Data keuangan disimpan sebagai satu snapshot JSON per `user_id` dalam `public.user_data`. Row Level Security membatasi akses berdasarkan `auth.uid()`. Cache lokal membantu ketika koneksi terputus, tetapi bukan sumber kebenaran server.

Snapshot utuh membuat model sederhana untuk MVP, tetapi dua perangkat yang mengubah akun sama secara bersamaan berpotensi saling menimpa. Hindari pengeditan simultan. Untuk pemakaian yang lebih besar, transaksi perlu dipisah menjadi baris terstruktur dan memakai mekanisme versi atau optimistic concurrency.

## Lampiran struk

Lampiran baru berada di bucket Storage **private** bernama `receipts`. Path berbentuk `<auth.uid()>/<receipt-uuid>.<ext>`; ekstensi hanya `jpg`, `png`, atau `pdf`. Policy `storage.objects` membatasi INSERT, SELECT, UPDATE, dan DELETE pada folder UUID milik pengguna. Bucket membatasi file ke 4 MB dan tipe JPEG, PNG, PDF.

Tabel lama `public.receipts` menyimpan bytea dan dipertahankan sementara untuk membaca struk yang belum dimigrasikan. `save_receipt_entry_v2` hanya memperbarui snapshot transaksi setelah object Storage tersedia. Isi file tidak lagi dikirim sebagai base64 ke PostgreSQL.

Skrip migrasi membaca bytea lama, memvalidasi signature dan ukuran, mengunggah object, mengunduhnya kembali, lalu mencocokkan SHA-256. Baris lama baru boleh dihapus melalui opsi eksplisit setelah transaksi pemilik berhasil diberi metadata MIME. Baris yang gagal dipertahankan.

Penghapusan atau penggantian lampiran baru dimasukkan ke antrean lokal. Setelah snapshot transaksi berhasil tersimpan, aplikasi mencoba menghapus object yang tak lagi dirujuk. Kegagalan jaringan meninggalkan antrean untuk dicoba kembali. Pengelola tetap perlu mengaudit object yatim secara berkala.

## Keamanan dan backup

`supabase-config.js` hanya berisi Project URL dan Publishable Key. Service-role key hanya digunakan oleh skrip migrasi lokal, tidak pernah oleh browser.

Backup JSON aplikasi berisi snapshot transaksi dan ID lampiran, bukan isi file. Pemulihan penuh memerlukan backup database dan bucket Storage secara terpisah. Lihat [backup-and-recovery.md](backup-and-recovery.md).
