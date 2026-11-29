'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Search,
  Calendar,
  Clock,
  ArrowRight,
  Lock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
} from 'lucide-react';
import { NavUser } from './Navbar';
import {
  FACILITY_FILTER_OPTIONS,
  deduplicateFacilities,
  getFacilityIcon,
} from '@/lib/facilities';

interface FacilityItem {
  label: string;
  count: number;
}

interface RoomItem {
  id: string;
  code: string;
  name: string;
  category: string;
  subCategory: string;
  authority: string;
  building: string;
  floor: number;
  capacity: number;
  areaSqm: number;
  facilities: FacilityItem[];
  isDosenOnly: boolean;
  isAvailable: boolean;
  conflictReason: string | null;
}

interface RoomCatalogClientProps {
  user: NavUser | null;
}

const ITEMS_PER_PAGE = 12;

export function RoomCatalogClient({ user }: RoomCatalogClientProps) {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get('category') || 'ALL';

  const [date, setDate] = useState('2026-11-30');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('10:00');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [capacityPreset, setCapacityPreset] = useState<'ALL' | 'small' | 'medium' | 'large'>('ALL');
  const [search, setSearch] = useState('');
  const [selectedFacilities, setSelectedFacilities] = useState<string[]>([]);
  const [category, setCategory] = useState<string>(initialCat);
  const [building, setBuilding] = useState<string>('ALL');
  const [floor, setFloor] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [counts, setCounts] = useState({ ALL: 91, KELAS: 52, LAB_STUDIO: 29, FASILITAS_UMUM: 10 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const startMinutes = Number(startTime.slice(0, 2)) * 60 + Number(startTime.slice(3, 5));
    const endMinutes = Number(endTime.slice(0, 2)) * 60 + Number(endTime.slice(3, 5));
    if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime) || endMinutes <= startMinutes) {
      setRooms([]);
      setLoadError('Jam selesai harus lebih besar dari jam mulai.');
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    async function fetchRooms() {
      setLoading(true);
      setLoadError('');
      const params = new URLSearchParams({
        date,
        startTime,
        endTime,
        category,
        building: category === 'KELAS' ? building : 'ALL',
        floor: category === 'KELAS' && building !== 'ALL' ? floor : 'ALL',
        capacity: capacityPreset,
        search,
        availableOnly: String(availableOnly),
      });
      selectedFacilities.forEach((facility) => params.append('facility', facility));

      try {
        const res = await fetch(`/api/rooms?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat katalog ruangan.');
        if (!cancelled) {
          setRooms(data.rooms || []);
          if (data.counts) setCounts(data.counts);
          setPage(1);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : 'Gagal memuat katalog ruangan.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchRooms();
    return () => {
      cancelled = true;
    };
  }, [date, startTime, endTime, category, building, floor, capacityPreset, search, availableOnly, selectedFacilities]);

  // Dynamic floors for selected building in Ruang Kelas
  const availableFloors = useMemo(() => {
    const map: Record<string, number[]> = {
      'Unit III': [3, 4],
      'Unit IV': [2, 3, 4],
      'Unit V': [2, 3, 4],
      'Unit VI': [2],
      'Unit VII': [1, 2],
    };
    return map[building] || [];
  }, [building]);

  const totalPages = Math.max(1, Math.ceil(rooms.length / ITEMS_PER_PAGE));
  const paginatedRooms = rooms.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);
  const isMahasiswa = user?.role === 'MAHASISWA';

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-page-margin py-8 flex flex-col gap-6">
      {/* Page Header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-[24px] font-bold text-light-on-surface">
            Eksplorasi &amp; Pilih Ruangan Kampus
          </h1>
          <p className="font-body text-[14px] text-text-muted">
            Saring {counts.ALL} ruangan berdasarkan waktu, kategori, gedung, dan lantai untuk pemesanan satu klik.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-light-outline-variant bg-white shrink-0 self-start md:self-auto">
          <span className="w-2 h-2 rounded-full bg-mint-dot shrink-0" />
          <span className="font-label text-[12px] font-medium text-light-on-surface whitespace-nowrap">
            Jadwal Kampus: Simulasi Mock Data
          </span>
        </div>
      </section>

      {/* 4-Row Cascading Filter Bar */}
      <section
        aria-label="Filter bertingkat 4 baris"
        className="rounded-lg border border-light-outline-variant bg-white shadow-sm overflow-hidden"
      >
        {/* Row 1: Date, Manual Time, Availability, Capacity, Facilities, Search */}
        <div className="p-4 border-b border-light-surface-container flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface">
              <Calendar className="w-4 h-4 text-amikom-purple" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Tanggal peminjaman"
                className="bg-transparent text-[13px] font-medium text-light-on-surface focus:outline-none"
              />
            </div>

            <div className="grid w-full grid-cols-[16px_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-lg border border-light-outline-variant bg-light-surface px-3 py-1.5 sm:w-auto">
              <Clock className="w-4 h-4 shrink-0 text-amikom-purple" />
              <label className="flex min-w-0 flex-col text-[10px] font-medium text-text-muted">
                Jam Mulai
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  aria-label="Jam mulai"
                  className="w-full min-w-0 bg-transparent text-[13px] font-medium text-light-on-surface focus:outline-none tabular-nums"
                />
              </label>
              <span className="pt-4 text-xs text-text-muted">–</span>
              <label className="flex min-w-0 flex-col text-[10px] font-medium text-text-muted">
                Jam Selesai
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  aria-label="Jam selesai"
                  className="w-full min-w-0 bg-transparent text-[13px] font-medium text-light-on-surface focus:outline-none tabular-nums"
                />
              </label>
            </div>

            <select
              value={capacityPreset}
              onChange={(e) => setCapacityPreset(e.target.value as typeof capacityPreset)}
              aria-label="Filter kapasitas ruangan"
              className="rounded-lg border border-light-outline-variant bg-light-surface px-3 py-1.5 text-[13px] font-medium text-light-on-surface focus:border-amikom-purple focus:outline-none"
            >
              <option value="ALL">Semua Kapasitas</option>
              <option value="small">Kecil (15–30 Kursi)</option>
              <option value="medium">Sedang (31–50 Kursi)</option>
              <option value="large">Besar (51+ Kursi)</option>
            </select>

            <details className="relative">
              <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-lg border border-light-outline-variant bg-light-surface px-3 py-1.5 text-[13px] font-medium text-light-on-surface">
                Fasilitas{selectedFacilities.length > 0 ? ` (${selectedFacilities.length})` : ''}
                <ChevronDown className="h-4 w-4 text-text-muted" />
              </summary>
              <div className="absolute left-0 top-full z-20 mt-2 grid min-w-[220px] gap-1 rounded-lg border border-light-outline-variant bg-white p-2 shadow-lg">
                {FACILITY_FILTER_OPTIONS.map((facility) => {
                  const selected = selectedFacilities.includes(facility);
                  const Icon = getFacilityIcon(facility);
                  return (
                    <button
                      key={facility}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setSelectedFacilities((current) =>
                          selected
                            ? current.filter((item) => item !== facility)
                            : [...current, facility]
                        )
                      }
                      className={`flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] ${
                        selected
                          ? 'bg-amikom-purple-tint text-amikom-purple'
                          : 'text-light-on-surface hover:bg-light-surface'
                      }`}
                    >
                      <Icon className="h-4 w-4 text-amikom-purple" />
                      <span className="flex-1">{facility}</span>
                      {selected && <Check className="h-4 w-4" />}
                    </button>
                  );
                })}
                {selectedFacilities.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedFacilities([])}
                    className="mt-1 border-t border-light-outline-variant px-2.5 pt-2 text-left text-xs font-medium text-text-muted"
                  >
                    Hapus semua filter fasilitas
                  </button>
                )}
              </div>
            </details>

            <button
              type="button"
              role="switch"
              aria-checked={availableOnly}
              onClick={() => setAvailableOnly(!availableOnly)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-light-outline-variant bg-light-surface text-[13px] font-medium text-light-on-surface"
            >
              <span
                className={`relative inline-flex items-center w-8 h-4 rounded-full transition-colors ${
                  availableOnly ? 'bg-amikom-purple' : 'bg-light-outline'
                }`}
              >
                <span
                  className={`inline-block w-3 h-3 rounded-full bg-white transition-transform ${
                    availableOnly ? 'translate-x-4' : 'translate-x-0.5'
                  }`}
                />
              </span>
              <span>Hanya yang Kosong</span>
            </button>
          </div>

          <div className="relative w-full sm:w-[240px]">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode / fasilitas..."
              aria-label="Cari kode ruang atau fasilitas"
              className="w-full pl-9 pr-3 py-1.5 rounded-full border border-light-outline-variant bg-light-surface text-[13px] text-light-on-surface placeholder:text-text-muted focus:border-amikom-purple focus:outline-none"
            />
          </div>
        </div>

        {/* Row 2: Category Authority Tabs */}
        <div className="px-4 border-b border-light-surface-container flex items-center gap-6 overflow-x-auto">
          {[
            { id: 'ALL', label: `Semua Ruangan (${counts.ALL})` },
            { id: 'KELAS', label: `Ruang Kelas • DAAK (${counts.KELAS})` },
            { id: 'LAB_STUDIO', label: `Lab & Studio • UPT Lab (${counts.LAB_STUDIO})` },
            {
              id: 'FASILITAS_UMUM',
              label: `Cinema, Aula & Meeting • Rektorat (${counts.FASILITAS_UMUM})`,
            },
          ].map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCategory(tab.id);
                  setBuilding('ALL');
                  setFloor('ALL');
                }}
                className={`py-3 border-b-2 text-[13px] whitespace-nowrap transition-colors ${
                  active
                    ? 'border-amikom-purple text-amikom-purple font-semibold'
                    : 'border-transparent text-text-muted hover:text-light-on-surface font-medium'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Row 3 (Dynamic when Category = KELAS): Building Pills */}
        {category === 'KELAS' && (
          <div className="px-4 py-2.5 border-b border-light-surface-container bg-light-surface/60 flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-semibold text-text-muted mr-1">Gedung:</span>
            {['ALL', 'Unit III', 'Unit IV', 'Unit V', 'Unit VI', 'Unit VII'].map((b) => {
              const active = building === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => {
                    setBuilding(b);
                    setFloor('ALL'); // Auto-reset floor when building changes
                  }}
                  className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors ${
                    active
                      ? 'bg-amikom-purple text-white'
                      : 'bg-white border border-light-outline-variant text-light-on-surface hover:border-amikom-purple'
                  }`}
                >
                  {b === 'ALL' ? 'Semua Gedung' : b}
                </button>
              );
            })}
          </div>
        )}

        {/* Row 4 (Dynamic when Building selected in KELAS): Floor Pills */}
        {category === 'KELAS' && building !== 'ALL' && availableFloors.length > 0 && (
          <div className="px-4 py-2.5 bg-lavender-tint/50 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-semibold text-text-muted mr-1">
                Lantai ({building}):
              </span>
              <button
                type="button"
                onClick={() => setFloor('ALL')}
                className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors ${
                  floor === 'ALL'
                    ? 'bg-amikom-purple text-white'
                    : 'bg-white border border-light-outline-variant text-light-on-surface'
                }`}
              >
                Semua Lantai
              </button>
              {availableFloors.map((f) => {
                const active = floor === String(f);
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFloor(String(f))}
                    className={`px-3 py-1 rounded-full text-[12px] font-medium transition-colors ${
                      active
                        ? 'bg-amikom-purple text-white'
                        : 'bg-white border border-light-outline-variant text-light-on-surface hover:border-amikom-purple'
                    }`}
                  >
                    Lantai {f}
                  </button>
                );
              })}
            </div>
            <span className="text-[12px] text-text-muted tabular-nums">
              {rooms.length} ruang ditemukan
            </span>
          </div>
        )}
      </section>

      {/* Results Summary */}
      <div className="flex items-center justify-between text-[13px] text-text-muted">
        <span>
          Menampilkan <strong className="text-light-on-surface">{paginatedRooms.length}</strong> dari{' '}
          <strong className="text-light-on-surface">{rooms.length}</strong> ruangan
        </span>
        <span className="tabular-nums">
          Halaman {page} dari {totalPages}
        </span>
      </div>

      {/* Room Grid */}
      {loadError && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      )}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-64 rounded-lg border border-light-outline-variant bg-white p-6 animate-pulse"
            />
          ))}
        </div>
      ) : paginatedRooms.length === 0 ? (
        <div className="rounded-lg border border-light-outline-variant bg-white p-12 text-center flex flex-col items-center gap-2">
          <p className="font-headline text-[16px] font-bold text-light-on-surface">
            Tidak ada ruangan yang cocok dengan filter
          </p>
          <p className="font-body text-[13px] text-text-muted">
            Coba ubah jam/sesi, nonaktifkan filter Hanya yang Kosong, atau reset pencarian.
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {paginatedRooms.map((room) => {
            const uniqueFacilities = deduplicateFacilities(room.facilities);
            const visibleTags = uniqueFacilities.slice(0, 4);
            const extraCount = Math.max(0, uniqueFacilities.length - 4);
            const blockedForMahasiswa =
              isMahasiswa && (room.isDosenOnly || room.category === 'LAB_STUDIO');

            const authBadgeClass =
              room.authority === 'DAAK'
                ? 'bg-amikom-purple-tint text-amikom-purple'
                : room.authority === 'UPT_LAB'
                ? 'bg-badge-upt-bg text-badge-upt-text'
                : 'bg-badge-rektorat-bg text-badge-rektorat-text';

            return (
              <motion.article
                key={room.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.15 }}
                className="h-full rounded-lg border border-light-outline-variant bg-white p-card-pad shadow-sm hover:border-amikom-purple transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-light-surface border border-light-outline-variant text-text-muted font-label text-[11px] font-medium tabular-nums">
                      {room.building} {room.floor > 0 ? `• Lt. ${room.floor}` : '• Basement'}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-[11px] font-semibold ${authBadgeClass}`}
                    >
                      {room.authority === 'UPT_LAB' ? 'UPT Lab' : room.authority}
                    </span>
                    {isMahasiswa && room.category === 'LAB_STUDIO' && (
                      <span className="rounded-full bg-amikom-purple-tint px-2.5 py-0.5 font-label text-[11px] font-semibold text-amikom-purple">
                        Khusus Dosen
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="font-headline text-[16px] font-bold text-light-on-surface">
                      {room.name}
                    </h2>
                    <p className="font-body text-[12px] text-text-muted tabular-nums">
                      {room.subCategory} • Luas {room.areaSqm} m²
                    </p>
                  </div>

                  {/* Real Facility Tags from Excel */}
                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded-md bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-[11px] font-medium tabular-nums">
                      {room.capacity} Kursi
                    </span>
                    {visibleTags.map((f) => (
                      <span
                        key={f.label}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-light-surface-container border border-light-outline-variant text-light-on-surface font-label text-[11px] tabular-nums"
                      >
                        {(() => {
                          const Icon = getFacilityIcon(f.label);
                          return <Icon className="h-3 w-3 shrink-0 text-amikom-purple" aria-hidden="true" />;
                        })()}
                        {(f.count ?? 0) > 1 ? `${f.count} ` : ''}
                        {f.label}
                      </span>
                    ))}
                    {extraCount > 0 && (
                      <span className="px-2 py-0.5 rounded-md bg-lavender-tint border border-amikom-purple/20 text-amikom-purple font-label text-[11px] font-medium tabular-nums">
                        +{extraCount} lainnya
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-3 border-t border-light-outline-variant">
                  {room.isAvailable ? (
                    <span className="inline-flex items-center gap-1.5 font-label text-[12px] font-medium text-mint-text">
                      <span className="w-2 h-2 rounded-full bg-mint-dot shrink-0" />
                      <span className="tabular-nums">
                        Tersedia • {startTime}–{endTime}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-label text-[12px] font-medium text-red-text truncate">
                      <span className="w-2 h-2 rounded-full bg-red-text shrink-0" />
                      <span className="truncate" title={room.conflictReason || ''}>
                        Terisi pada {startTime}–{endTime}: {room.conflictReason}
                      </span>
                    </span>
                  )}

                  {blockedForMahasiswa ? (
                    <button
                      type="button"
                      disabled
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-light-outline-variant bg-light-surface text-text-muted font-label text-[12px] font-semibold cursor-not-allowed"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>
                        {room.category === 'LAB_STUDIO'
                          ? 'Khusus Dosen'
                          : 'Hanya Dosen & Karyawan'}
                      </span>
                    </button>
                  ) : (
                    <Link
                      href={`/booking/${encodeURIComponent(room.id)}?date=${date}&start=${startTime}&end=${endTime}`}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-amikom-purple text-white font-label text-[13px] font-semibold hover:bg-amikom-purple-hover transition-colors"
                    >
                      <span>Pesan Ruangan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </motion.article>
            );
          })}
        </section>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-light-outline-variant bg-white text-[13px] font-medium disabled:opacity-40 hover:border-amikom-purple"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Sebelumnya</span>
          </button>

          {Array.from({ length: totalPages }).map((_, idx) => {
            const p = idx + 1;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`w-9 h-9 rounded-full text-[13px] font-semibold tabular-nums transition-colors ${
                  page === p
                    ? 'bg-amikom-purple text-white'
                    : 'border border-light-outline-variant bg-white text-light-on-surface hover:border-amikom-purple'
                }`}
              >
                {p}
              </button>
            );
          })}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-light-outline-variant bg-white text-[13px] font-medium disabled:opacity-40 hover:border-amikom-purple"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </main>
  );
}
