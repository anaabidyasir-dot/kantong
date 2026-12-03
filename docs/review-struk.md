# Mencoba struk di Kantong

1. Buka branch `fitur/struk-kalkulator` di GitHub. Di folder `supabase-migrations`, buka `20261203_receipts.sql` dan klik **Copy raw file**.
2. Buka proyek Supabase yang dipakai Kantong. Di **SQL Editor → New query**, tempel isi file dan klik **Run**. Migrasi ini memerlukan tabel `public.user_data` dari instalasi Kantong. Di proyek uji yang baru, jalankan `supabase-schema.sql` terlebih dahulu. Jika memakai proyek uji terpisah, sesuaikan URL dan publishable key di `supabase-config.js` pada salinan lokal.
3. Buka **Deploy Preview** dari pull request jika Netlify menampilkannya. Untuk mencoba di VS Code, unduh ZIP branch dari GitHub, ekstrak, buka folder berisi `index.html`, lalu jalankan **Open with Live Server**. Situs ini tidak memerlukan proses build.
4. Untuk login Google, URL pengembalian harus terdaftar di **Authentication → URL Configuration → Redirect URLs** di Supabase. Tambahkan alamat preview atau alamat lokal yang persis kamu gunakan, termasuk path jika membuka `/index.html`.
5. Login dengan akun uji. Di **Transaksi → Catat**, pilih **Tambah struk → Kamera** atau **Pilih file**. Periksa nominal sebelum menyimpan. PDF pindai dibaca pada halaman terakhir dan halaman pertama. Untuk hasil buram atau total yang ambigu, nominal bisa diisi manual.
6. Buka **Kalkulator**, hitung `25.000 − 5.000` dengan tombol angka, lalu pilih **Pakai nominal**. Simpan, muat ulang halaman, lalu buka ikon struk di baris transaksi. Periksa juga pemasukan, ubah struk di transaksi yang sama, lalu hapus transaksi uji.
7. Coba kamera dari HP menggunakan alamat HTTPS. Izinkan akses saat browser meminta. Di komputer tanpa webcam gunakan **Pilih file**.

File asli tersimpan di tabel privat `receipts` (maksimal 4 MB per file). Daftar transaksi menyimpan ID struk. Mengganti atau menghapus transaksi akan menghapus struk lama setelah perubahan tersimpan di server. Unduh file yang ingin disimpan sebelum menghapus transaksi. Cadangan JSON hanya menyertakan catatan dan referensi. Mengembalikan JSON setelah penghapusan tidak mengembalikan file struk.

Pembaca struk dimuat saat digunakan, dari folder `vendor/receipt`. Versi yang disertakan adalah Tesseract.js dan Tesseract.js Core 7.0.0 serta PDF.js 5.6.205. Lisensi perangkat lunak dan data bahasa ada di folder tersebut.
