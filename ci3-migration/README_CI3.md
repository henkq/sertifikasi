# Panduan Deploy Sertika (CodeIgniter 3 + MySQL)

Folder `ci3-migration/` berisi paket migrasi lengkap **Sertika** ke **CodeIgniter 3 (PHP 7.4 / 8.0 / 8.1) + MySQL 5.7+ / 8.0+ / MariaDB 10.3+** lengkap dengan skema database dan seed data asli dari 3 lampiran CSV.

> Catatan: Pratinjau langsung di AI Studio hanya menjalankan runtime Node.js/Vite (PHP & MySQL tidak tersedia di container pratinjau), sehingga aplikasi React tetap aktif di root proyek sementara seluruh berkas migrasi CI3 + MySQL tersimpan siap unduh di folder `ci3-migration/`.

## Struktur Folder `ci3-migration/`
- `database/schema.sql` — Skema 11 tabel relasional InnoDB (`utf8mb4_unicode_ci`) dengan Foreign Key & index.
- `database/seed_data.sql` — Data awal asli dari CSV:
  - **53** unit kerja
  - **1.777** karyawan unik + **14** jabatan rangkap
  - **20** skema sertifikasi (8 dari CSV + 12 default)
  - **140** sertifikasi unik (2 duplikat sudah dihapus otomatis)
  - **8** jenis SK Master Organ + **17** struktur jabatan
- `application/` — `config/`, `core/MY_Controller.php`, `helpers/compliance_helper.php`, `models/`, `controllers/`, `views/`.
- `uploads/.htaccess` — Proteksi agar berkas upload tidak dapat dieksekusi sebagai skrip PHP.
- `.htaccess` — Clean URL (`index.php` disembunyikan).
- `.env.example` — Daftar environment variable produksi.

## Langkah Instalasi di XAMPP / Laragon / LAMP / cPanel
1. **Pasang inti CodeIgniter 3**:
   Unduh CodeIgniter 3.1.13 resmi, lalu salin folder `system/` dan file `index.php` ke dalam folder webroot Anda (mis. `htdocs/sertika/`).
2. **Salin isi `ci3-migration/`** ke `htdocs/sertika/` (timpa folder `application/` bawaan CI3, sertakan `.htaccess`, `uploads/`, dan `database/`).
3. **Buat & impor database MySQL** via phpMyAdmin atau CLI:
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/seed_data.sql
   ```
4. **Atur kredensial database & environment** (Apache `SetEnv` / `php-fpm` / cPanel):
   - `APP_BASE_URL` (contoh: `http://localhost/sertika/`)
   - `DB_HOST`, `DB_PORT`, `DB_NAME=sertika_db`, `DB_USER`, `DB_PASS`
   - `CI3_ENCRYPTION_KEY` (32+ karakter acak)
   - Pastikan folder `uploads/documents/` dan `uploads/photos/` writable oleh web server (`750` / `755`).
5. **Jalankan & buat akun admin perdana**:
   Buka `http://localhost/sertika/` di browser. Saat tabel `users` masih kosong, aplikasi otomatis menampilkan halaman **`/setup`** untuk membuat akun admin pertama (password otomatis di-hash menggunakan `PASSWORD_BCRYPT`). Setelah akun pertama dibuat, `/setup` otomatis terkunci dan diarahkan ke `/login`.
6. **Perhatian kompatibilitas PHP 8.2+**:
   CodeIgniter 3.1.13 resmi mendukung PHP 7.4–8.1 dengan baik. Jika menggunakan PHP 8.2+, aktifkan `CI_ENV=production` atau tambahkan `#[\AllowDynamicProperties]` pada class inti CI3 (`system/core/`).

## Proteksi Keamanan Bawaan
- Seluruh query database menggunakan CodeIgniter Query Builder (parameterized).
- Seluruh output HTML di-escape dengan `html_escape()`.
- Proteksi CSRF aktif (`csrf_protection = TRUE`) pada seluruh formulir `POST`.
- Validasi ketat unggahan file (ekstensi allowlist, verifikasi MIME `finfo`, nama file diacak, proteksi `.htaccess`, dan download melalui controller dengan pengecekan `realpath`).
- Validasi server-side SK Organ: larangan lintas unit kerja dan batas 1 personel untuk jabatan non-multi.
- Password pengguna disimpan sebagai hash `bcrypt` dan session cookie menggunakan `HttpOnly`.
