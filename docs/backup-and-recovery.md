# Backup dan pemulihan Kantong

## Data yang perlu dicadangkan

Kantong menyimpan dua kelompok data:
1. Snapshot keuangan di `public.user_data`.
2. File JPG, PNG, dan PDF di bucket Storage private `receipts`.

Tombol **Unduh cadangan** di aplikasi saat ini hanya menyimpan snapshot JSON. JSON memuat transaksi dan ID referensi lampiran, bukan isi file. Karena itu JSON bukan backup lengkap.

## Backup manual pada paket gratis

1. Buka Supabase Dashboard project Kantong.
2. Ekspor tabel `user_data` dari Database → Table Editor atau gunakan alat backup PostgreSQL yang sesuai.
3. Buka Storage → bucket `receipts` dan unduh semua object yang diperlukan. Pertahankan struktur folder UUID pengguna.
4. Simpan ekspor database dan folder file di lokasi privat yang terenkripsi. Jangan commit ke GitHub, mengirimkannya lewat issue, atau menaruhnya di folder publik.
5. Catat tanggal backup dan uji pemulihan ke project Supabase pengujian secara berkala.

Paket gratis tidak menggantikan backup yang dikelola sendiri. Buat jadwal manual yang realistis dan jangan menganggap file yang belum pernah diuji dapat dipulihkan.

## Pemulihan

Pulihkan database dan bucket Storage ke project tujuan. Pertahankan user ID dan object path agar referensi lampiran cocok. Pastikan RLS tabel dan Storage policy aktif sebelum frontend dihubungkan.

Jangan mengubah bucket menjadi public untuk mempermudah pemulihan. Jangan memasukkan service-role key ke frontend.

## Migrasi lampiran lama

Gunakan `scripts/migrate-receipts-to-storage.mjs`. Skrip menyediakan dry-run, salin/verifikasi, dan opsi penghapusan eksplisit. Ikuti [setup-supabase.md](setup-supabase.md).

Jika file gagal dimigrasikan, baris bytea lama dipertahankan. Jangan menghapus tabel legacy sampai seluruh file diverifikasi dan versi aplikasi lama tidak lagi digunakan.
