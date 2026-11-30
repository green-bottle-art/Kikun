'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  MapPin,
  FileText,
  Table2,
  CheckCircle2,
  Clock,
  XCircle,
  Building2,
} from 'lucide-react';
import { NavUser } from './Navbar';

interface BookingSummary {
  id: string;
  bookingCode: string;
  letterNumber: string | null;
  date: string;
  startTime: string;
  endTime: string;
  purposeTitle: string;
  status: string;
  authority: string;
  roomName: string;
  roomBuilding: string;
  userName: string;
  attachmentName: string | null;
}

interface HomeDashboardClientProps {
  user: NavUser;
  counts: {
    kelas: number;
    lab: number;
    umum: number;
    total: number;
  };
  recentBookings: BookingSummary[];
  verifierPendingCount: number;
  verifierApprovedCount: number;
}

interface HeroSlide {
  line1: string;
  line2: string;
  lineNext: string;
  subtitle: string;
  roomLabel: string;
  statusPill: string;
  image?: string;
  tabTitle: string;
  tabSub: string;
  href: string;
}

const MAHASISWA_SLIDES: HeroSlide[] = [
  {
    line1: 'Pesan Ruangan',
    line2: 'Dalam Satu Klik',
    lineNext: 'Tanpa Ribet',
    subtitle:
      'Data profil Anda terisi otomatis dari kredensial kampus. Pilih ruangan dan ajukan langsung ke DAAK, UPT Lab, atau Rektorat.',
    roomLabel: 'Ruang Cinema • Gedung Unit VI',
    statusPill: 'Tersedia',
    image: '/images/ruang-cinema.jpg',
    tabTitle: '01. Ruang Kelas',
    tabSub: 'Persetujuan DAAK',
    href: '/ruangan?category=KELAS',
  },
  {
    line1: 'Praktikum & Riset',
    line2: 'Lab Komputer',
    lineNext: 'UPT Lab AMIKOM',
    subtitle:
      'Akses 19 Lab PC dan 6 Studio Broadcasting/Arsitektur dengan spesifikasi perangkat lengkap dan pengecekan jadwal otomatis.',
    roomLabel: 'Lab. L.2.4.1 • Gedung Lab Lt. 2',
    statusPill: '40 Workstation',
    image: '/images/lab-731-1-2048x1367.jpg' ,
    tabTitle: '02. Lab & Studio',
    tabSub: 'Persetujuan UPT Lab',
    href: '/ruangan?category=LAB_STUDIO',
  },
  {
    line1: 'Seminar & Acara',
    line2: 'Cinema & Aula',
    lineNext: 'Kapasitas Besar',
    subtitle:
      'Selenggarakan seminar nasional, screening film, atau diskusi mahasiswa di Ruang Cinema, Citra 1/2, dan Basement.',
    roomLabel: 'Ruang Citra 1 • Gedung Unit II',
    statusPill: 'Kapasitas 70–100 Orang',
    image: '/images/WhatsApp-Image-2024-07-30-at-190743-3843251385.webp' ,
    tabTitle: '03. Cinema & Aula',
    tabSub: 'Persetujuan Rektorat',
    href: '/ruangan?category=FASILITAS_UMUM',
  },
  {
    line1: 'Pantau Pengajuan',
    line2: 'Surat Izin QR',
    lineNext: 'Otomatis & Sah',
    subtitle:
      'Unduh Surat Izin Resmi ber-QR Code dalam format PDF seketika setelah pengajuan Anda disetujui oleh Admin Unit.',
    roomLabel: 'Portal Riwayat & Surat Izin',
    statusPill: 'Verifikasi QR Real-Time',
    image: '/images/qr.jpg',
    tabTitle: '04. Riwayat & PDF',
    tabSub: 'Unduh Surat Izin QR',
    href: '/riwayat',
  },
];

const DOSEN_SLIDES: HeroSlide[] = [
  {
    line1: 'Atur Kelas Pengganti',
    line2: 'Dalam Satu Klik',
    lineNext: 'Template 2 SKS',
    subtitle:
      'Data dan mata kuliah terisi otomatis. Pilih ruang kelas dengan durasi baku 2 SKS (100 Menit) atau pesan Ruang Meeting.',
    roomLabel: 'Ruang Kelas IV.3.2 • Gedung Unit IV',
    statusPill: 'Tersedia',
    image: '/images/ruang-kuliah-inter-300x225.png',
    tabTitle: '01. Kelas Pengganti',
    tabSub: 'Template 2 SKS • DAAK',
    href: '/ruangan?category=KELAS',
  },
  {
    line1: 'Rapat Koordinasi',
    line2: 'Ruang Meeting',
    lineNext: 'Khusus Dosen',
    subtitle:
      'Akses 4 Ruang Meeting (Meeting IV, Meeting BSC, Meeting III Dalam & Luar) dengan persetujuan cepat Rektorat.',
    roomLabel: 'Ruang Meeting BSC • Unit BSC',
    statusPill: 'Khusus Dosen & Karyawan',
    image: '/images/IMG-20261119-WA0114-scaled.jpg',
    tabTitle: '02. Ruang Meeting',
    tabSub: 'Khusus Dosen • Rektorat',
    href: '/ruangan?category=FASILITAS_UMUM',
  },
  {
    line1: 'Praktikum & Riset',
    line2: 'Lab & Studio',
    lineNext: 'UPT Lab Terpadu',
    subtitle:
      'Ajukan jadwal praktikum tambahan atau riset AI/FES di 29 Laboratorium dan Studio dengan durasi fleksibel.',
    roomLabel: 'Laboratorium AI • Gedung Unit II',
    statusPill: '30 GPU Workstation • Tersedia',
    image: '/images/labpraktikum-1.jpeg',
    tabTitle: '03. Lab & Studio',
    tabSub: 'Praktikum • UPT Lab',
    href: '/ruangan?category=LAB_STUDIO',
  },
  {
    line1: 'Agenda Akademik',
    line2: 'Cinema & Aula',
    lineNext: 'Persetujuan Rektorat',
    subtitle:
      'Ruang Cinema atau Ruang Citra dapat digunakan untuk kuliah umum, yudisium, dan seminar akademik tingkat fakultas.',
    roomLabel: 'Ruang Cinema • Gedung Unit VI',
    statusPill: '250 Kursi Auditorium',
    image: '/images/ruang-cinema.jpg',
    tabTitle: '04. Cinema & Aula',
    tabSub: 'Agenda Akademik • Rektorat',
    href: '/ruangan?category=FASILITAS_UMUM',
  },
];

export function HomeDashboardClient({
  user,
  counts,
  recentBookings,
  verifierPendingCount,
  verifierApprovedCount,
}: HomeDashboardClientProps) {
  const isDosen = user.role === 'DOSEN';
  const isVerifier =
    user.role === 'ADMIN_DAAK' ||
    user.role === 'ADMIN_UPT_LAB' ||
    user.role === 'ADMIN_REKTORAT';

  const slides = isDosen ? DOSEN_SLIDES : MAHASISWA_SLIDES;
  const [activeSlide, setActiveSlide] = useState(0);
  const [unitFilter, setUnitFilter] = useState<'ALL' | 'DAAK' | 'UPT_LAB' | 'REKTORAT'>('ALL');
  const [heroHovered, setHeroHovered] = useState(false);
  const [manualSlidePause, setManualSlidePause] = useState(false);

  useEffect(() => {
    if (heroHovered || manualSlidePause) return;
    const intervalId = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(intervalId);
  }, [heroHovered, manualSlidePause, slides.length]);

  useEffect(() => {
    if (!manualSlidePause) return;
    const timeoutId = window.setTimeout(() => setManualSlidePause(false), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [manualSlidePause, activeSlide]);

  function selectHeroSlide(index: number) {
    setActiveSlide(index);
    setManualSlidePause(true);
  }

  const currentSlide = slides[activeSlide];

  if (isVerifier) {
    const unitLabel =
      user.unit === 'DAAK'
        ? 'DAAK (52 Ruang Kelas)'
        : user.unit === 'UPT_LAB'
        ? 'UPT Lab (29 Lab & Studio)'
        : 'Rektorat (10 Cinema, Aula & Meeting)';

    return (
      <main className="flex-1 w-full">
        {/* Verifier Hero Section */}
          <section className="w-full max-w-300 mx-auto px-page-margin pt-8 pb-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="relative rounded-3xl border border-light-outline-variant bg-light-surface p-6 lg:p-8 shadow-sm overflow-hidden flex flex-col gap-6"
          >
            {/* Geometric Wave Backdrop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 720 360"
              fill="none"
              className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-80"
            >
              <path
                d="M160 360C250 245 365 210 495 224C595 234 660 155 720 45V360H160Z"
                fill="#EDE9FE"
                fillOpacity="0.55"
              />
              <path
                d="M90 360C205 225 340 170 485 186C595 198 665 122 720 12"
                stroke="#DDD6FE"
                strokeWidth="1.5"
              />
            </svg>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-light-outline-variant bg-white shadow-sm">
                <span className="w-2 h-2 rounded-full bg-mint-dot shrink-0" />
                <span className="font-label text-[12px] font-medium text-light-on-surface">
                  Dashboard Admin KIKUN AMIKOM • Jumlah ruangan yang dimiliki: {unitLabel}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-light-outline-variant">
                <span className="font-mono text-[12px] text-amikom-purple tabular-nums">
                  UNIT • {user.unit}
                </span>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[11fr_9fr] gap-6 items-center">
              <div className="flex flex-col items-start gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-[36px] lg:text-[44px] leading-tight tracking-tight font-extrabold text-light-on-surface">
                    <span className="block">Verifikasi Pengajuan</span>
                    <span className="block text-badge-rektorat-text">Cepat &amp; Terukur</span>
                  </h1>
                  <span className="font-headline text-[24px] lg:text-[28px] leading-snug font-bold text-text-muted">
                    Satu Klik
                  </span>
                </div>
                <p className="font-body text-[14px] text-text-muted max-w-lg">
                  Tinjau antrean peminjaman di bawah wewenang {unitLabel} yang telah divalidasi otomatis terhadap jadwal kuliah simulasi, dan terbitkan surat izin QR dalam satu klik.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    href="/verifikator"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amikom-purple text-white font-label text-[14px] font-semibold shadow-md hover:bg-amikom-purple-hover transition-colors"
                  >
                    <span>Proses Antrean Masuk ({verifierPendingCount})</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={`/api/export/excel?authority=${user.unit}`}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-mint-text bg-white text-mint-text font-label text-[14px] font-semibold hover:bg-mint-tint transition-colors"
                  >
                    <Table2 className="w-4 h-4" />
                    <span>Export Rekap Excel (.xlsx)</span>
                  </a>
                </div>
              </div>

              {/* Priority Card */}
              <div className="rounded-lg border border-light-outline-variant bg-white p-6 shadow-md flex flex-col gap-4">
                {recentBookings[0] ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-amikom-purple-tint text-amikom-purple text-[12px] font-semibold">
                        Antrean Prioritas • {recentBookings[0].bookingCode}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-mint-tint text-mint-text text-[12px] font-semibold">
                        Bebas Bentrok Simulasi
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <h2 className="font-headline text-[16px] font-bold text-light-on-surface">
                        {recentBookings[0].roomName} — {recentBookings[0].purposeTitle}
                      </h2>
                      <p className="font-body text-[13px] text-text-muted tabular-nums">
                        {recentBookings[0].userName} • {recentBookings[0].date} ({recentBookings[0].startTime}–{recentBookings[0].endTime})
                      </p>
                    </div>
                    <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-mint-tint text-mint-text text-[12px] font-medium">
                        <FileText className="w-3.5 h-3.5" />
                        <span>{recentBookings[0].attachmentName || 'Berkas Terlampir'}</span>
                      </span>
                      <Link
                        href="/verifikator"
                        className="text-[13px] font-semibold text-amikom-purple hover:underline"
                      >
                        Tinjau -&gt;
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="py-6 text-center text-text-muted text-[14px]">
                    Belum ada antrean menunggu untuk unit {user.unit}.
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </section>

        {/* Verifier Operational Metrics */}
        <section className="w-full max-w-300 mx-auto px-page-margin py-6 flex flex-col gap-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-headline text-[24px] font-bold text-light-on-surface">
                Ringkasan Operasional Unit {user.unit}
              </h2>
              <p className="font-body text-[14px] text-text-muted">
                Pemantauan antrean aktif dan kecepatan penerbitan surat izin ruangan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.15 }}>
              <Link
                href="/verifikator"
                className="h-full rounded-lg border border-light-outline-variant bg-white p-card-pad shadow-sm flex flex-col justify-between gap-4 hover:border-amikom-purple hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-3">
                  <span className="font-headline text-[44px] leading-none font-extrabold text-amikom-purple tabular-nums">
                    {String(verifierPendingCount).padStart(2, '0')}
                  </span>
                  <h3 className="font-headline text-[16px] font-bold">Menunggu Persetujuan</h3>
                  <p className="font-body text-[13px] text-text-muted">
                    Pengajuan aktif yang siap diproses satu klik oleh {user.name}.
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant text-[13px] font-semibold text-amikom-purple">
                  Buka Portal Antrean -&gt;
                </div>
              </Link>
            </motion.div>

            <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.15 }}>
              <Link
                href="/verifikator?tab=arsip"
                className="h-full rounded-lg border border-light-outline-variant bg-white p-card-pad shadow-sm flex flex-col justify-between gap-4 hover:border-amikom-purple hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-3">
                  <span className="font-headline text-[44px] leading-none font-extrabold text-amikom-purple tabular-nums">
                    {String(verifierApprovedCount).padStart(2, '0')}
                  </span>
                  <h3 className="font-headline text-[16px] font-bold">Surat Izin Terbit</h3>
                  <p className="font-body text-[13px] text-text-muted">
                    Jadwal ruangan terkunci permanen dengan nomor surat &amp; QR Code resmi.
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant text-[13px] font-semibold text-amikom-purple">
                  Lihat Arsip &amp; Export Excel -&gt;
                </div>
              </Link>
            </motion.div>

            <motion.div whileHover={{ y: -3 }} transition={{ duration: 0.15 }}>
              <Link
                href="/ruangan"
                className="h-full rounded-lg border border-light-outline-variant bg-white p-card-pad shadow-sm flex flex-col justify-between gap-4 hover:border-amikom-purple hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-3">
                  <span className="font-headline text-[44px] leading-none font-extrabold text-amikom-purple tabular-nums">
                    {counts.total}
                  </span>
                  <h3 className="font-headline text-[16px] font-bold">Total Ruangan Terdata</h3>
                  <p className="font-body text-[13px] text-text-muted">
                    Seluruh data kapasitas dan fasilitas diekstrak dari inventaris resmi kampus.
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant text-[13px] font-semibold text-amikom-purple">
                  Lihat Katalog Ruangan -&gt;
                </div>
              </Link>
            </motion.div>
          </div>
        </section>
      </main>
    );
  }

  // Mahasiswa & Dosen Dashboard
  return (
    <main className="flex-1 w-full">
      {/* Section 1: Signature Telkom-Style Interactive Hero Stage */}
      <section
        onMouseEnter={() => setHeroHovered(true)}
        onMouseLeave={() => setHeroHovered(false)}
        className="w-full max-w-300 mx-auto px-page-margin pt-8 pb-6"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="relative rounded-3xl border border-light-outline-variant bg-light-surface p-6 lg:p-8 shadow-sm overflow-hidden flex flex-col gap-6"
        >
          {/* Geometric Wave Line-Art Backdrop */}
          <svg
            aria-hidden="true"
            viewBox="0 0 720 360"
            fill="none"
            className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-80"
          >
            <path
              d="M160 360C250 245 365 210 495 224C595 234 660 155 720 45V360H160Z"
              fill="#EDE9FE"
              fillOpacity="0.55"
            />
            <path
              d="M90 360C205 225 340 170 485 186C595 198 665 122 720 12"
              stroke="#DDD6FE"
              strokeWidth="1.5"
            />
            <path
              d="M250 360C335 270 430 242 535 254C620 264 680 206 720 135"
              stroke="#C4B5FD"
              strokeWidth="1.25"
              strokeDasharray="5 5"
            />
            <circle cx="575" cy="108" r="5" fill="#EDE9FE" stroke="#8B5CF6" strokeWidth="1.5" />
            <circle cx="485" cy="186" r="3.5" fill="#8B5CF6" />
          </svg>

          {/* Top Row inside Hero */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-light-outline-variant bg-white shadow-sm">
              <span className="w-2 h-2 rounded-full bg-mint-dot shrink-0" />
              <span className="font-label text-[12px] font-medium text-light-on-surface">
                #SmartCampusAMIKOM • {isDosen ? 'Mode Dosen (Kelas Pengganti & Meeting)' : 'Jadwal Simulasi Mock Data'}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-light-outline-variant">
              <span className="font-mono text-[12px] text-amikom-purple tabular-nums">
                0{activeSlide + 1} / 04
              </span>
            </div>
          </div>

          {/* 2-Column Split Hero */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.22 }}
              className="relative z-10 grid grid-cols-1 lg:grid-cols-[11fr_9fr] gap-6 items-center"
            >
              {/* Left Column */}
              <div className="flex flex-col items-start gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-[36px] lg:text-[44px] leading-tight tracking-tight font-extrabold text-light-on-surface">
                    <span className="block">{currentSlide.line1}</span>
                    <span className="block text-badge-rektorat-text">{currentSlide.line2}</span>
                  </h1>
                  <span className="font-headline text-[24px] lg:text-[28px] leading-snug font-bold text-text-muted">
                    {currentSlide.lineNext}
                  </span>
                </div>

                <p className="font-body text-[14px] text-text-muted max-w-lg">
                  {currentSlide.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Link
                    href={currentSlide.href}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-amikom-purple text-white font-label text-[14px] font-semibold shadow-md hover:bg-amikom-purple-hover transition-colors whitespace-nowrap"
                  >
                    <span>
                      {isDosen && activeSlide === 0
                        ? '+ Ajukan Kelas Pengganti (2 SKS)'
                        : 'Pesan Ruangan Sekarang'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Right Column: Visual Card */}
            <div className="relative rounded-lg overflow-hidden border border-light-outline-variant bg-linear-to-br from-light-on-primary-container via-[#4C1D95] to-[#6D28D9] shadow-md aspect-16/10 flex items-center justify-center p-6">
              {currentSlide.image ? (
                <>
                  <Image
                    src={currentSlide.image}
                    alt={currentSlide.roomLabel}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/70 via-purple-950/20 to-black/15" />
                </>
              ) : (
                <div className="text-center text-white/90 flex flex-col items-center gap-2">
                  <Building2 className="w-12 h-12 text-white/80" />
                  <p className="font-headline text-[18px] font-bold">{currentSlide.roomLabel}</p>
                  <p className="font-body text-[12px] text-white/75">
                    Universitas AMIKOM Yogyakarta
                  </p>
                </div>
              )}

              <div className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-light-outline-variant shadow-sm">
                <span className="w-2 h-2 rounded-full bg-mint-dot shrink-0" />
                <span className="font-label text-[12px] font-medium text-light-on-surface">
                  {currentSlide.statusPill}
                </span>
              </div>

              <div className="absolute bottom-3.5 left-3.5 z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md border border-light-outline-variant shadow-sm">
                <MapPin className="w-4 h-4 text-amikom-purple" />
                <span className="font-label text-[12px] font-medium text-light-on-surface">
                  {currentSlide.roomLabel}
                </span>
              </div>
            </div>
            </motion.div>
          </AnimatePresence>

          {/* Bottom Hero 4-Tab Bar with Framer Motion Sliding Indicator */}
          <div
            role="tablist"
            aria-label="Kategori peminjaman cepat"
            className="relative z-10 w-full rounded-lg bg-white border border-light-outline-variant shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-light-outline-variant overflow-hidden"
          >
            {slides.map((s, idx) => {
              const active = idx === activeSlide;
              return (
                <button
                  key={s.tabTitle}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectHeroSlide(idx)}
                  className="relative text-left px-4 py-3 bg-white hover:bg-light-surface transition-colors"
                >
                  {active && (
                    <motion.span
                      layoutId="hero-tab-indicator"
                      className="absolute top-0 left-0 right-0 h-1 bg-amikom-purple"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span
                    className={`block font-label text-[13px] font-semibold ${
                      active ? 'text-amikom-purple' : 'text-light-on-surface'
                    }`}
                  >
                    {s.tabTitle}
                  </span>
                  <span className="block font-label text-[12px] text-text-muted">{s.tabSub}</span>
                </button>
              );
            })}
          </div>
        </motion.div>
      </section>

      {/* Section 2: Fasilitas Terpadu AMIKOM */}
      <section className="w-full max-w-300 mx-auto px-page-margin py-6 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-[24px] font-bold text-light-on-surface">
              Fasilitas Terpadu AMIKOM
            </h2>
            <p className="font-body text-[14px] text-text-muted">
              Seluruh data kapasitas dan spesifikasi {counts.total} ruangan terintegrasi dalam satu portal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'Semua Unit' },
              { id: 'DAAK', label: 'DAAK' },
              { id: 'UPT_LAB', label: 'UPT Lab' },
              { id: 'REKTORAT', label: 'Rektorat' },
            ].map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setUnitFilter(u.id as typeof unitFilter)}
                className={`px-4 py-1.5 rounded-full font-label text-[12px] font-medium transition-colors ${
                  unitFilter === u.id
                    ? 'bg-amikom-purple text-white'
                    : 'border border-light-outline-variant bg-white text-light-on-surface hover:border-amikom-purple hover:text-amikom-purple'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {(unitFilter === 'ALL' || unitFilter === 'DAAK') && (
            <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.15 }}>
              <Link
                href="/ruangan?category=KELAS"
                className="relative h-full rounded-lg border border-light-outline-variant bg-white p-card-pad shadow-sm overflow-hidden flex flex-col justify-between gap-5 hover:border-amikom-purple hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-3">
                  <span className="font-headline text-[44px] leading-none font-extrabold text-amikom-purple tabular-nums">
                    {counts.kelas}
                  </span>
                  <h3 className="font-headline text-[16px] font-bold text-light-on-surface">
                    Ruang Kelas Reguler
                  </h3>
                  <p className="font-body text-[13px] text-text-muted">
                    Tersebar di Unit III–VII. {isDosen ? 'Template baku 2 SKS (100 Menit) untuk kelas pengganti.' : 'Khusus acara resmi organisasi mahasiswa + Rundown.'}
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-amikom-purple-tint text-amikom-purple text-[11px] font-semibold">
                    Wewenang DAAK
                  </span>
                  <span className="text-[13px] font-semibold text-amikom-purple">Pilih -&gt;</span>
                </div>
              </Link>
            </motion.div>
          )}

          {(user.role !== 'MAHASISWA' && (unitFilter === 'ALL' || unitFilter === 'UPT_LAB')) && (
            <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.15 }}>
              <Link
                href="/ruangan?category=LAB_STUDIO"
                className="relative h-full rounded-lg border border-light-outline-variant bg-white p-card-pad shadow-sm overflow-hidden flex flex-col justify-between gap-5 hover:border-amikom-purple hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-3">
                  <span className="font-headline text-[44px] leading-none font-extrabold text-amikom-purple tabular-nums">
                    {counts.lab}
                  </span>
                  <h3 className="font-headline text-[16px] font-bold text-light-on-surface">
                    Laboratorium &amp; Studio
                  </h3>
                  <p className="font-body text-[13px] text-text-muted">
                    19 Lab PC, 6 Studio Arsitektur/Broadcasting/Mocap, Lab AI, FES, Studio PJJ, dan Sleman Pintar.
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-badge-upt-bg text-badge-upt-text text-[11px] font-semibold">
                    Wewenang UPT Lab
                  </span>
                  <span className="text-[13px] font-semibold text-amikom-purple">Pilih -&gt;</span>
                </div>
              </Link>
            </motion.div>
          )}

          {(unitFilter === 'ALL' || unitFilter === 'REKTORAT') && (
            <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.15 }}>
              <Link
                href="/ruangan?category=FASILITAS_UMUM"
                className="relative h-full rounded-lg border border-light-outline-variant bg-white p-card-pad shadow-sm overflow-hidden flex flex-col justify-between gap-5 hover:border-amikom-purple hover:shadow-md transition-all"
              >
                <div className="flex flex-col gap-3">
                  <span className="font-headline text-[44px] leading-none font-extrabold text-amikom-purple tabular-nums">
                    {counts.umum}
                  </span>
                  <h3 className="font-headline text-[16px] font-bold text-light-on-surface">
                    {isDosen ? 'Cinema, Citra & Meeting' : 'Cinema, Aula & Mini Soccer'}
                  </h3>
                  <p className="font-body text-[13px] text-text-muted">
                    {isDosen
                      ? 'Ruang Cinema, Citra 1 & 2, fasilitas umum, dan 4 Ruang Meeting khusus Dosen.'
                      : 'Ruang Cinema, Citra, aula, dan Lapangan Mini Soccer dapat dipesan melalui Rektorat.'}
                  </p>
                </div>
                <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full bg-badge-rektorat-bg text-badge-rektorat-text text-[11px] font-semibold">
                    Wewenang Rektorat
                  </span>
                  <span className="text-[13px] font-semibold text-amikom-purple">Pilih -&gt;</span>
                </div>
              </Link>
            </motion.div>
          )}
        </div>
      </section>

      {/* Section 3: Pengajuan Aktif Saya */}
      <section className="w-full max-w-300 mx-auto px-page-margin py-6 pb-12 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-[20px] font-bold text-light-on-surface">
            Pengajuan Terbaru Anda
          </h2>
          <Link
            href="/riwayat"
            className="font-label text-[13px] font-semibold text-amikom-purple hover:underline"
          >
            Lihat Semua Riwayat -&gt;
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recentBookings.map((b) => (
            <Link
              key={b.id}
              href={`/riwayat/${b.bookingCode}`}
              className="rounded-lg border border-light-outline-variant bg-white p-5 shadow-sm hover:border-amikom-purple transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] px-2 py-0.5 rounded bg-light-surface border border-light-outline-variant">
                  {b.bookingCode}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    b.status === 'APPROVED'
                      ? 'bg-mint-tint text-mint-text'
                      : b.status === 'REJECTED'
                      ? 'bg-red-tint text-red-text'
                      : 'bg-amber-tint text-amber-text'
                  }`}
                >
                  {b.status === 'APPROVED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {b.status === 'PENDING' && <Clock className="w-3.5 h-3.5" />}
                  {b.status === 'REJECTED' && <XCircle className="w-3.5 h-3.5" />}
                  <span>
                    {b.status === 'APPROVED'
                      ? 'Disetujui & Terkunci'
                      : b.status === 'REJECTED'
                      ? 'Ditolak'
                      : 'Menunggu Verifikasi'}
                  </span>
                </span>
              </div>
              <div>
                <h3 className="font-headline text-[15px] font-bold text-light-on-surface">
                  {b.roomName} — {b.purposeTitle}
                </h3>
                <p className="font-body text-[13px] text-text-muted tabular-nums">
                  {b.date} • {b.startTime}–{b.endTime} WIB • Rute: {b.authority}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
