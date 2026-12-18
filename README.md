# Kikun AMIKOM — Smart Scheduling

Sistem informasi peminjaman ruangan dan fasilitas kampus berbasis web untuk **Universitas AMIKOM Yogyakarta**. Aplikasi ini dirancang dengan alur *one-click booking* untuk mempercepat proses pengajuan ruangan, validasi bentrok jadwal perkuliahan, serta penerbitan surat izin resmi ber-QR Code.

---

## Fitur Utama

* **Auto-Fill Kredensial Kampus:** Identitas pemohon (Nama, NIM/NIK, Fakultas/Prodi) terisi otomatis saat masuk sehingga pengguna tidak perlu mengetik ulang biodata.
* **Katalog 91 Ruangan & Filter Bertingkat:** Mendukung pencarian dan penyaringan berdasarkan tanggal, rentang jam manual, ketersediaan, fasilitas inventaris, kategori unit, gedung (`Unit II–VII` & `BSC`), hingga lantai secara dinamis.
* **Aturan Pemesanan Berbasis Peran (RBAC):**
  * **Dosen:** Pengajuan kelas pengganti pada ruang kelas maupun laboratorium/studio menggunakan slot baku **Template 2 SKS (100 Menit)**, pilihan berjenjang **Prodi → Mata Kuliah → Kelas Paralel**, serta wajib unggah file materi perkuliahan.
  * **Mahasiswa:** Peminjaman fasilitas umum (*Cinema*, *Citra*, *Basement*) dan ruang kelas (khusus acara resmi organisasi) dengan pengaturan durasi fleksibel (`+30 Menit` / `+1 Jam`) dan lampiran proposal/rundown.
* **Deteksi Anti-Bentrok Otomatis:** Memvalidasi setiap pengajuan terhadap jadwal kuliah simulasi kampus dan pemesanan aktif sebelum menerbitkan kode booking unik (`KKN-YYMMDD-XXXX`).
* **Portal Verifikator Unit Terpisah:** Setiap unit verifikator (**DAAK**, **UPT Lab**, dan **Rektorat**) memiliki akun mandiri untuk menyetujui/menolak pengajuan di bawah wewenangnya serta mengekspor rekap jadwal ke format **Excel (`.xlsx`)**.
* **Surat Izin PDF & Verifikasi QR:** Penerbitan surat izin resmi otomatis yang dilengkapi **QR Code** yang terhubung ke halaman validasi publik (`/verify/[bookingCode]`) untuk pengecekan di Loket Sarpras.

---

## Inventaris Ruangan & Jalur Persetujuan

Seluruh data kapasitas, luas ruangan, dan rincian fasilitas bersumber dari dokumen inventaris resmi kampus (`Data Ruang dan Alat.xlsx`):

| Unit Verifikator | Kategori Fasilitas | Jumlah | Cakupan Ruangan |
| :--- | :--- | :---: | :--- |
| **DAAK** | Ruang Kelas Reguler | **52** | Gedung Unit III (5), Unit IV (12), Unit V (24), Unit VI (4), Unit VII (7) |
| **UPT Lab** | Laboratorium & Studio | **29** | 19 Lab PC (`L.2.2.1`–`L.7.6.2`), 6 Studio, Lab AI, Lab FES, Studio PJJ, Lab Sleman Pintar |
| **Rektorat** | Fasilitas Umum & Meeting | **10** | Ruang Cinema, Citra 1 & 2, Basement Unit II/V/VII, serta 4 Ruang Meeting *(khusus Dosen/Karyawan)* |

---

## Teknologi yang Digunakan

* **Framework & Bahasa:** Next.js 15 (App Router), TypeScript, React
* **Antarmuka & Animasi:** Tailwind CSS, shadcn/ui, Lucide Icons, Framer Motion
* **Database & ORM:** Prisma ORM dengan PostgreSQL
* **Dokumen & Utilitas:** `pdf-lib` (generator surat izin PDF), `qrcode` (QR verifikasi), `xlsx` (parsing data inventaris & ekspor laporan Excel)


## Install
* npm install
* salin `.env.example` menjadi `.env`
* isi `DATABASE_URL` dengan koneksi PostgreSQL
* npx prisma generate
* npx prisma db push
* npx tsx prisma/seed.ts

## Deploy ke Vercel
1. Import repository GitHub `green-bottle-art/Kikun` ke Vercel.
2. Tambahkan database PostgreSQL (contoh: Neon/Vercel Postgres) dan set `DATABASE_URL`.
3. Tambahkan Vercel Blob Store dan set `BLOB_READ_WRITE_TOKEN` untuk lampiran.
4. Untuk seed database pertama kali, set sementara `SEED_DATABASE=true`; setelah berhasil, ubah menjadi `false`.
5. Deploy. Build menggunakan `npm run vercel-build` dan membuat skema dengan `prisma db push`.
