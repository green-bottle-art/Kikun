'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronDown, ChevronUp, HelpCircle, Shield, GraduationCap, BookOpen, FileCheck } from 'lucide-react';

type FaqItem = {
  q: string;
  a: string;
};

type FaqSection = {
  category: string;
  icon: React.ReactNode;
  items: FaqItem[];
};

const FAQ_DATA: FaqSection[] = [
  {
    category: 'Umum & One-Click',
    icon: <HelpCircle className="w-5 h-5" />,
    items: [
      { q: 'Apa itu Kikun AMIKOM?', a: 'Kikun (Kick-and-Go Universitas) adalah sistem peminjaman ruangan kampus berbasis web yang memungkinkan Mahasiswa, Dosen, dan Karyawan AMIKOM Yogyakarta mengajukan penggunaan ruangan secara digital — tanpa perlu mengisi formulir kertas atau antre di kantor administrasi.' },
      { q: 'Apakah bisa diakses dari luar kampus?', a: 'Ya. Kikun dapat diakses dari perangkat apa pun melalui browser selama Anda memiliki kredensial kampus (email & password SSO AMIKOM). Koneksi internet diperlukan.' },
      { q: 'Berapa lama proses persetujuan?', a: 'Proses verifikasi dilakukan oleh unit berwenang (DAAK, UPT Lab, atau Rektorat) secara online dan umumnya diselesaikan dalam 1×24 jam kerja. Setelah disetujui, Surat Izin PDF ber-QR Code langsung dapat diunduh.' },
      { q: 'Bagaimana jika pengajuan saya ditolak?', a: 'Anda akan mendapat notifikasi beserta catatan alasan dari verifikator. Anda dapat mengajukan ulang dengan mengubah tanggal, jam, atau melengkapi dokumen yang diminta.' },
    ],
  },
  {
    category: 'Aturan Mahasiswa',
    icon: <GraduationCap className="w-5 h-5" />,
    items: [
      { q: 'Ruangan apa saja yang bisa dipesan oleh Mahasiswa?', a: 'Mahasiswa dapat memesan Ruang Kelas (52 ruang, persetujuan DAAK), Laboratorium & Studio (29 ruang, persetujuan UPT Lab), serta Fasilitas Umum seperti Cinema, Citra 1 & 2, dan Basement (persetujuan Rektorat). Ruang Meeting (4 ruang) HANYA untuk Dosen & Karyawan.' },
      { q: 'Dokumen apa yang wajib diunggah saat memesan Ruang Kelas?', a: 'Mahasiswa wajib mengunggah Rundown Acara atau Proposal Kegiatan (format .pdf, .docx, atau .pptx) dan memilih kategori acara resmi organisasi kemahasiswaan sebelum pengajuan dapat dikirim.' },
      { q: 'Apakah ada batasan kapasitas peserta?', a: 'Ya. Jumlah peserta tidak boleh melebihi kapasitas ruangan yang tercantum di halaman detail ruangan. Pastikan memilih ruangan yang sesuai dengan jumlah peserta kegiatan Anda.' },
    ],
  },
  {
    category: 'Kelas Pengganti Dosen',
    icon: <BookOpen className="w-5 h-5" />,
    items: [
      { q: 'Bagaimana cara memesan ruang untuk Kelas Pengganti?', a: 'Login sebagai Dosen, buka Katalog Ruangan, pilih Ruang Kelas yang tersedia, lalu di halaman form pilih Template 2 SKS (100 Menit), pilih Mata Kuliah & Kelas, unggah file materi perkuliahan, dan klik Ajukan Pemesanan.' },
      { q: 'Apakah template 2 SKS bisa disesuaikan?', a: 'Template 2 SKS (100 menit) bersifat baku sesuai jadwal akademik kampus (5 slot: 07:00–08:40, 08:50–10:30, 10:40–12:20, 13:00–14:40, 15:30–17:10). Untuk kebutuhan waktu non-standar, gunakan pilihan durasi kustom di ruangan non-kelas.' },
      { q: 'File materi apa yang harus diunggah?', a: 'Dosen wajib mengunggah file materi perkuliahan dalam format .pdf, .pptx, atau .docx sebagai bukti keperluan akademik. File ini akan diverifikasi oleh DAAK.' },
    ],
  },
  {
    category: 'Surat Izin & QR Code',
    icon: <FileCheck className="w-5 h-5" />,
    items: [
      { q: 'Kapan Surat Izin bisa diunduh?', a: 'Surat Izin PDF baru tersedia setelah pengajuan mendapat status "Disetujui" dari unit verifikator. Tombol Unduh Surat Izin akan muncul di halaman Riwayat dan Detail Pengajuan Anda.' },
      { q: 'Apa itu QR Code di Surat Izin?', a: 'Setiap Surat Izin memuat QR Code unik yang terhubung ke halaman verifikasi publik (verify/[kode]). Petugas keamanan atau penjaga ruangan dapat memindai QR Code untuk memvalidasi keaslian surat secara real-time tanpa memerlukan akun.' },
      { q: 'Bagaimana format nomor surat?', a: 'Nomor surat mengikuti format resmi kampus: [Nomor Urut]/KIKUN-AMK/[Bulan Romawi]/[Tahun]. Contoh: 089/KIKUN-AMK/XI/2026.' },
    ],
  },
  {
    category: 'SOP Unit Verifikator',
    icon: <Shield className="w-5 h-5" />,
    items: [
      { q: 'Apa wewenang masing-masing unit?', a: 'DAAK memverifikasi 52 Ruang Kelas Reguler (Unit III–VII). UPT Lab memverifikasi 29 Laboratorium & Studio. Rektorat memverifikasi 10 Fasilitas Umum (Cinema, Citra, Basement, Meeting).' },
      { q: 'Bagaimana admin unit memproses pengajuan?', a: 'Admin login ke Portal Verifikator, pilih pengajuan dari antrean, review detail pemohon dan jadwal, tambahkan catatan (opsional untuk setuju, wajib untuk tolak), lalu klik Setujui & Terbitkan Surat atau Tolak. Sistem otomatis membuat Surat Izin ber-QR Code.' },
      { q: 'Bagaimana cara export data ke Excel?', a: 'Di tab Arsip Portal Verifikator, klik tombol Export Excel. File .xlsx akan otomatis terunduh berisi seluruh riwayat pengajuan yang telah diproses oleh unit Anda, lengkap dengan nomor surat dan catatan.' },
    ],
  },
];

const CATEGORIES = ['Semua', ...FAQ_DATA.map((f) => f.category)];

export default function BantuanClient() {
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [openIdx, setOpenIdx] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const visibleSections = FAQ_DATA.filter((s) =>
    activeCategory === 'Semua' || s.category === activeCategory
  );

  const filtered = visibleSections.map((sec) => ({
    ...sec,
    items: sec.items.filter(
      (item) =>
        !search ||
        item.q.toLowerCase().includes(search.toLowerCase()) ||
        item.a.toLowerCase().includes(search.toLowerCase())
    ),
  })).filter((sec) => sec.items.length > 0);

  return (
    <div>
      <label className="relative block max-w-xl mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Cari pertanyaan..."
          aria-label="Cari pertanyaan bantuan"
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm text-slate-800 shadow-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
        />
      </label>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${
              activeCategory === cat
                ? 'bg-violet-700 text-white border-violet-700'
                : 'bg-white text-slate-600 border-slate-200 hover:border-violet-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* FAQ Sections */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <HelpCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p className="text-sm">Tidak ada hasil untuk pencarian &ldquo;{search}&rdquo;</p>
        </div>
      ) : (
        filtered.map((section) => (
          <div key={section.category} className="mb-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">
              <span className="text-violet-500">{section.icon}</span>
              {section.category}
            </h2>
            <div className="space-y-2">
              {section.items.map((item, i) => {
                const key = `${section.category}-${i}`;
                const isOpen = openIdx === key;
                return (
                  <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <button
                      className="w-full flex items-center justify-between p-5 text-left hover:bg-slate-50 transition-colors"
                      onClick={() => setOpenIdx(isOpen ? null : key)}
                    >
                      <span className="text-sm font-semibold text-slate-800 pr-4">{item.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-violet-500 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      )}
                    </button>
                    <AnimatePresence>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
