'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Search,
  Calendar,
  ArrowRight,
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

function getTimeFilterOptions(): Array<{ value: string; label: string }> {
  const options: Array<{ value: string; label: string }> = [];
  for (let minutes = 7 * 60; minutes <= 22 * 60; minutes += 30) {
    const time = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    options.push({ value: time, label: time });
  }
  return options;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0 text-xs font-medium text-slate-600">
      {label && <span className="mb-1 block">{label}</span>}
      <span className="relative block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3.5 pr-10 text-[13px] font-medium text-slate-800 focus:border-amikom-purple focus:outline-none focus:ring-2 focus:ring-amikom-purple/10"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      </span>
    </label>
  );
}

export function RoomCatalogClient({ user }: RoomCatalogClientProps) {
  const searchParams = useSearchParams();
  const isMahasiswa = user?.role === 'MAHASISWA';
  const requestedCategory = searchParams.get('category') || 'ALL';
  const initialCat = isMahasiswa && requestedCategory === 'LAB_STUDIO' ? 'ALL' : requestedCategory;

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
  const [counts, setCounts] = useState({ ALL: 0, KELAS: 0, LAB_STUDIO: 0, FASILITAS_UMUM: 0 });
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
        building,
        floor: building !== 'ALL' ? floor : 'ALL',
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
  const timeOptions = useMemo(() => getTimeFilterOptions(), []);
  const categoryTabs = [
    { id: 'ALL', label: `Semua Unit (${counts.ALL})` },
    { id: 'KELAS', label: `Ruang Kelas • DAAK (${counts.KELAS})` },
    ...(!isMahasiswa ? [{ id: 'LAB_STUDIO', label: `Lab & Studio • UPT Lab (${counts.LAB_STUDIO})` }] : []),
    { id: 'FASILITAS_UMUM', label: `Aula & Khusus • Rektorat (${counts.FASILITAS_UMUM})` },
  ];

  function resetFilters() {
    setDate('2026-11-30');
    setStartTime('08:00');
    setEndTime('10:00');
    setAvailableOnly(false);
    setCapacityPreset('ALL');
    setSearch('');
    setSelectedFacilities([]);
    setCategory('ALL');
    setBuilding('ALL');
    setFloor('ALL');
    setPage(1);
  }

  return (
    <main className="flex-1 w-full max-w-[1440px] mx-auto px-page-margin py-8 flex flex-col gap-6">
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

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="relative z-20">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-headline text-base font-bold text-light-on-surface">Filter Pencarian</h2>
        <button type="button" onClick={resetFilters} className="text-xs font-semibold text-amikom-purple hover:underline">Reset</button>
      </div>
      {/* Filter Sidebar */}
      <section
        aria-label="Filter pencarian"
        className="relative rounded-lg border border-light-outline-variant bg-white p-4 shadow-sm"
      >
        {/* Row 1: Date, Manual Time, Availability, Capacity, Facilities, Search */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3">
            <label className="block text-xs font-medium text-text-muted">
              Tanggal Pemakaian
              <span className="mt-1 flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5">
                <Calendar className="h-4 w-4 text-amikom-purple" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  aria-label="Tanggal pemakaian"
                  className="w-full bg-transparent text-[13px] font-medium text-slate-800 focus:outline-none"
                />
              </span>
            </label>

            <div>
              <p className="mb-1 text-xs font-medium text-slate-600">Rentang Jam (WIB)</p>
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <FilterSelect label="Mulai" value={startTime} options={timeOptions} onChange={setStartTime} />
                <span className="pb-3 text-sm text-slate-500">–</span>
                <FilterSelect label="Selesai" value={endTime} options={timeOptions} onChange={setEndTime} />
              </div>
            </div>

            <FilterSelect
              label="Kapasitas Peserta"
              value={capacityPreset}
              onChange={(value) => setCapacityPreset(value as typeof capacityPreset)}
              options={[
                { value: 'ALL', label: 'Semua Kapasitas' },
                { value: 'small', label: 'Kecil (15–30 Peserta)' },
                { value: 'medium', label: 'Sedang (31–50 Peserta)' },
                { value: 'large', label: 'Besar (51+ Peserta)' },
              ]}
            />

            <details className="relative">
              <summary className="relative flex h-11 w-full cursor-pointer list-none items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 pr-10 text-[13px] font-medium text-slate-800">
                <span>Fasilitas Utama{selectedFacilities.length > 0 ? ` (${selectedFacilities.length})` : ''}</span>
                <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              </summary>
              <div className="absolute left-0 top-full z-50 mt-1 grid max-h-80 min-w-full gap-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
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
              <span>Hanya Ruang Kosong</span>
            </button>
          </div>

        </div>

        <label className="mt-4 block text-xs font-medium text-text-muted">
          Lokasi Gedung
          <select
            value={building}
            onChange={(event) => {
              setBuilding(event.target.value);
              setFloor('ALL');
            }}
            className="mt-1 w-full rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2 text-[13px] font-medium text-light-on-surface focus:border-amikom-purple focus:outline-none"
          >
            {['ALL', 'Unit Utama', 'Unit II', 'Unit III', 'Unit IV', 'Unit V', 'Unit VI', 'Unit VII', 'Unit BSC'].map((value) => (
              <option key={value} value={value}>{value === 'ALL' ? 'Semua Gedung' : value}</option>
            ))}
          </select>
        </label>

        {building !== 'ALL' && availableFloors.length > 0 && (
          <label className="mt-3 block text-xs font-medium text-text-muted">
            Lantai ({building})
            <select
              value={floor}
              onChange={(event) => setFloor(event.target.value)}
              className="mt-1 w-full rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2 text-[13px] font-medium text-light-on-surface focus:border-amikom-purple focus:outline-none"
            >
              <option value="ALL">Semua Lantai</option>
              {availableFloors.map((value) => <option key={value} value={String(value)}>Lantai {value}</option>)}
            </select>
          </label>
        )}
      </section>

      {/* Results Summary */}
      </aside>
      <section className="min-w-0 space-y-5">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Ketik nama ruangan, kode gedung, atau alat..."
          aria-label="Cari nama ruangan, kode gedung, atau fasilitas"
          className="w-full rounded-xl border border-light-outline-variant bg-white py-3 pl-11 pr-4 text-sm text-light-on-surface shadow-sm placeholder:text-text-muted focus:border-amikom-purple focus:outline-none"
        />
      </div>
      <div className="flex items-center gap-2 overflow-x-auto border-b border-light-outline-variant">
        {categoryTabs.map((tab) => {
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
              className={`shrink-0 border-b-2 px-3 py-3 text-[13px] transition-colors ${
                active
                  ? 'border-amikom-purple font-semibold text-amikom-purple'
                  : 'border-transparent font-medium text-text-muted hover:text-light-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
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
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
        <section className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2">
          {paginatedRooms.map((room) => {
            const uniqueFacilities = deduplicateFacilities(room.facilities);
            const visibleTags = uniqueFacilities.slice(0, 4);
            const extraCount = Math.max(0, uniqueFacilities.length - 4);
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
                      {room.building} {room.floor > 0 ? `• Lt. ${room.floor}` : room.code === 'MINI-SOCCER-AMIKOM' ? '• Area Outdoor' : '• Basement'}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-[11px] font-semibold ${authBadgeClass}`}
                    >
                      {room.authority === 'UPT_LAB' ? 'UPT Lab' : room.authority}
                    </span>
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
                      {room.capacity} {room.code === 'MINI-SOCCER-AMIKOM' ? 'Peserta' : 'Kursi'}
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

                  <Link
                    href={`/booking/${encodeURIComponent(room.id)}?date=${date}&start=${startTime}&end=${endTime}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-amikom-purple text-white font-label text-[13px] font-semibold hover:bg-amikom-purple-hover transition-colors"
                  >
                    <span>Pesan Ruangan</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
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
      </section>
      </div>
    </main>
  );
}
