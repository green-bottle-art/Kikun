'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar, Clock, Users, FileText, Upload, CheckCircle, Trash2,
  AlertTriangle, ChevronRight, BookOpen, Layers,
  Info, Plus, RotateCcw, Building2, MapPin, Maximize2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { DOSEN_2SKS_SLOTS } from '@/lib/booking-utils';
import { deduplicateFacilities, getFacilityIcon, type FacilityItem } from '@/lib/facilities';

type Room = {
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
  facilitiesJson: string;
  isDosenOnly: boolean;
  openingTime: string;
  closingTime: string;
};

type User = {
  id: string;
  email: string;
  name: string;
  identifier: string;
  role: string;
  unit: string | null;
  department: string;
  phone: string;
  initials: string;
};

type AcademicProgram = {
  id: string;
  name: string;
  courses: Array<{
    id: string;
    code: string;
    name: string;
    classes: Array<{ id: string; name: string }>;
  }>;
};

interface BookingFormClientProps {
  room: Room;
  user: User;
  academicPrograms: AcademicProgram[];
  initialDate?: string;
  initialStartTime?: string;
  initialEndTime?: string;
}

type OccupiedEvent = {
  startTime: string;
  endTime: string;
  title: string;
  label: string;
};

type FreePeriod = { startTime: string; endTime: string };

function getTimeOptions(openingTime: string, closingTime: string): string[] {
  const options: string[] = [];
  for (let minutes = timeToMins(openingTime); minutes < timeToMins(closingTime); minutes += 30) {
    options.push(minsToTime(minutes));
  }
  return options;
}

function timeToMins(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}
function minsToTime(total: number): string {
  const clamped = Math.max(0, Math.min(24 * 60 - 1, total));
  return `${String(Math.floor(clamped / 60)).padStart(2, '0')}:${String(clamped % 60).padStart(2, '0')}`;
}
function overlapsOccupied(events: OccupiedEvent[], start: string, end: string): boolean {
  const startMinutes = timeToMins(start);
  const endMinutes = timeToMins(end);
  return events.some(
    (event) => startMinutes < timeToMins(event.endTime) && endMinutes > timeToMins(event.startTime)
  );
}
function maxAvailableMinutes(events: OccupiedEvent[], start: string, closingTime: string): number {
  const startMinutes = timeToMins(start);
  const nextEvent = events
    .map((event) => ({ start: timeToMins(event.startTime), end: timeToMins(event.endTime) }))
    .find((event) => startMinutes >= event.start && startMinutes < event.end);
  if (nextEvent) return 0;
  const nextStart = events
    .map((event) => timeToMins(event.startTime))
    .filter((eventStart) => eventStart > startMinutes)
    .sort((a, b) => a - b)[0] ?? timeToMins(closingTime);
  return Math.max(0, Math.min(nextStart, timeToMins(closingTime)) - startMinutes);
}

const EVENT_CATEGORIES = [
  'Rapat BEM / HMPS / UKM',
  'Seminar & Workshop Mahasiswa',
  'Latihan & Kompetisi Tim',
  'Acara Kebudayaan & Seni',
  'Kepanitian & Briefing Acara',
  'Lainnya (Organisasi Resmi)',
];

const authorityLabel: Record<string, string> = {
  DAAK: 'DAAK',
  UPT_LAB: 'UPT Lab',
  REKTORAT: 'Rektorat',
};

export default function BookingFormClient({
  room,
  user,
  academicPrograms,
  initialDate,
  initialStartTime,
  initialEndTime,
}: BookingFormClientProps) {
  const router = useRouter();
  const facilities: FacilityItem[] = deduplicateFacilities(
    JSON.parse(room.facilitiesJson || '[]')
  );
  const isMiniSoccer = room.code === 'MINI-SOCCER-AMIKOM';
  const timeOptions = useMemo(
    () => getTimeOptions(room.openingTime, room.closingTime),
    [room.openingTime, room.closingTime]
  );
  const validDosenSlots = DOSEN_2SKS_SLOTS.filter(
    (slot) => timeToMins(slot.start) >= timeToMins(room.openingTime) &&
      timeToMins(slot.end) <= timeToMins(room.closingTime)
  );

  const isDosenAcademicBooking =
    user.role === 'DOSEN' &&
    (room.category === 'KELAS' || room.category === 'LAB_STUDIO');
  const isMahasiswaKelas = user.role === 'MAHASISWA' && room.category === 'KELAS';

  // Form State
  const initialStart =
    initialStartTime && timeOptions.includes(initialStartTime) ? initialStartTime : room.openingTime;
  const initialDuration = initialEndTime
    ? timeToMins(initialEndTime) - timeToMins(initialStart)
    : 60;
  const [date, setDate] = useState(initialDate || '');
  const [startTime, setStartTime] = useState(initialStart);
  const [durationMins, setDurationMins] = useState(
    initialDuration > 0 ? initialDuration : 60
  );
  const [occupiedEvents, setOccupiedEvents] = useState<OccupiedEvent[]>([]);
  const [freePeriods, setFreePeriods] = useState<FreePeriod[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(Boolean(initialDate));
  const [availabilityError, setAvailabilityError] = useState('');

  useEffect(() => {
    if (!date) {
      setOccupiedEvents([]);
      setFreePeriods([]);
      setAvailabilityError('');
      setAvailabilityLoading(false);
      return;
    }

    const controller = new AbortController();
    setAvailabilityLoading(true);
    setAvailabilityError('');
    setOccupiedEvents([]);
    fetch(`/api/rooms/${encodeURIComponent(room.id)}/availability?date=${encodeURIComponent(date)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Gagal memuat jadwal ruangan.');
        setOccupiedEvents(data.events || []);
        setFreePeriods(data.freePeriods || []);
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return;
        setAvailabilityError(error instanceof Error ? error.message : 'Gagal memuat jadwal ruangan.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setAvailabilityLoading(false);
      });

    return () => controller.abort();
  }, [date, room.id]);

  const availableStartOptions = useMemo(
    () => timeOptions.filter((time) => maxAvailableMinutes(occupiedEvents, time, room.closingTime) >= 30),
    [occupiedEvents, room.closingTime, timeOptions]
  );

  // Dosen-Kelas specific
  const [selectedSlot, setSelectedSlot] = useState<typeof DOSEN_2SKS_SLOTS[number] | null>(null);
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const selectedProgram = academicPrograms.find((program) => program.id === selectedProgramId);
  const availableCourses = selectedProgram?.courses ?? [];
  const selectedCourse = availableCourses.find((course) => course.id === selectedCourseId);
  const availableClasses = selectedCourse?.classes ?? [];

  useEffect(() => {
    if (!date || availabilityLoading || availabilityError) return;

    if (isDosenAcademicBooking) {
      if (selectedSlot && overlapsOccupied(occupiedEvents, selectedSlot.start, selectedSlot.end)) {
        setSelectedSlot(null);
      }
      return;
    }

    if (availableStartOptions.length === 0) {
      setStartTime('');
      return;
    }
    if (!availableStartOptions.includes(startTime)) {
      const nextStart = availableStartOptions[0];
      setStartTime(nextStart);
      setDurationMins(Math.min(60, maxAvailableMinutes(occupiedEvents, nextStart, room.closingTime)));
      return;
    }
    setDurationMins((current) => Math.min(current, maxAvailableMinutes(occupiedEvents, startTime, room.closingTime)));
  }, [
    date,
    availabilityLoading,
    availabilityError,
    isDosenAcademicBooking,
    selectedSlot,
    availableStartOptions,
    startTime,
    occupiedEvents,
    room.closingTime,
  ]);

  // Mahasiswa-Kelas specific
  const [eventCategory, setEventCategory] = useState('');

  // Common
  const [purposeTitle, setPurposeTitle] = useState('');
  const [participantCount, setParticipantCount] = useState(String(Math.min(30, room.capacity)));
  const [notes, setNotes] = useState('');
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<{ bookingCode: string } | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (attachmentFiles.length + files.length > 3) {
      setError('Maksimal 3 file dapat diunggah.');
      return;
    }
    const allowedExtensions = ['.pdf', '.pptx', '.docx', '.jpg', '.png'];
    const invalidFile = files.find((file) => !allowedExtensions.includes(file.name.slice(file.name.lastIndexOf('.')).toLowerCase()));
    if (invalidFile) {
      setError('Format file harus .pdf, .pptx, .docx, .jpg, atau .png.');
      return;
    }
    if (files.some((file) => file.size === 0 || file.size > 10 * 1024 * 1024)) {
      setError('Ukuran setiap file harus lebih dari 0 dan maksimal 10 MB.');
      return;
    }
    setError('');
    setAttachmentFiles((current) => [...current, ...files]);
  }

  function addDuration(mins: number) {
    setDurationMins((prev) => Math.min(prev + mins, maxAvailableMinutes(occupiedEvents, startTime, room.closingTime)));
  }
  function resetDuration() {
    const nextStart = availableStartOptions.includes(room.openingTime) ? room.openingTime : availableStartOptions[0] || '';
    setStartTime(nextStart);
    setDurationMins(Math.min(60, maxAvailableMinutes(occupiedEvents, nextStart, room.closingTime)));
  }

  function computedEndTime(): string {
    if (isDosenAcademicBooking && selectedSlot) return selectedSlot.end;
    return minsToTime(timeToMins(startTime) + Math.min(durationMins, maxAvailableMinutes(occupiedEvents, startTime, room.closingTime)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!date) { setError('Tanggal kegiatan wajib dipilih.'); return; }
    if (availabilityError || availabilityLoading) {
      setError(availabilityError || 'Tunggu sampai jadwal ruangan selesai dimuat.');
      return;
    }
    if (isDosenAcademicBooking && !selectedSlot) { setError('Pilih satu slot 2 SKS terlebih dahulu.'); return; }
    if (
      isDosenAcademicBooking &&
      (!selectedProgramId || !selectedCourseId || !selectedClassId)
    ) {
      setError('Pilih Prodi, Mata Kuliah, dan Kelas terlebih dahulu.');
      return;
    }
    if (isDosenAcademicBooking && attachmentFiles.length === 0) { setError('Unggah file materi perkuliahan wajib sebelum submit.'); return; }
    if (isMahasiswaKelas && !eventCategory) { setError('Pilih kategori acara resmi organisasi.'); return; }
    if (isMahasiswaKelas && attachmentFiles.length === 0) { setError('Unggah Rundown/Proposal acara wajib sebelum submit.'); return; }
    if (isMiniSoccer && attachmentFiles.length === 0) { setError('Unggah daftar pemain atau surat kegiatan sebelum submit.'); return; }
    if (!purposeTitle.trim()) { setError('Keperluan / judul kegiatan wajib diisi.'); return; }

    const finalStart = isDosenAcademicBooking && selectedSlot ? selectedSlot.start : startTime;
    const finalEnd = isDosenAcademicBooking && selectedSlot ? selectedSlot.end : computedEndTime();
    if (overlapsOccupied(occupiedEvents, finalStart, finalEnd)) {
      setError('Waktu yang dipilih bertabrakan dengan jadwal terisi. Pilih slot lain.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.set('roomId', room.id);
      formData.set('date', date);
      formData.set('startTime', finalStart);
      formData.set('endTime', finalEnd);
      formData.set('purposeTitle', purposeTitle.trim());
      formData.set('eventCategory', eventCategory);
      if (isDosenAcademicBooking) {
        formData.set('studyProgramId', selectedProgramId);
        formData.set('courseId', selectedCourseId);
        formData.set('classSectionId', selectedClassId);
      }
      formData.set('participantCount', participantCount);
      formData.set('notes', notes);
      attachmentFiles.forEach((file) => formData.append('attachments', file));

      const res = await fetch('/api/bookings', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal mengajukan pemesanan.');
      } else {
        setSuccess({ bookingCode: data.booking.bookingCode });
      }
    } catch {
      setError('Koneksi gagal. Periksa jaringan dan coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="min-h-[60vh] flex flex-col items-center justify-center gap-6 py-16"
      >
        <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center">
          <CheckCircle className="w-10 h-10 text-emerald-600" />
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-headline font-bold text-slate-900 mb-2">Pengajuan Berhasil!</h2>
          <p className="text-slate-500 mb-4">Pengajuan Anda telah diterima sistem dan menunggu verifikasi dari <strong>{authorityLabel[room.authority]}</strong>.</p>
          <div className="inline-flex items-center gap-2 bg-violet-50 border border-violet-200 rounded-xl px-6 py-3 mb-6">
            <span className="text-sm text-violet-600 font-medium">Kode Pemesanan:</span>
            <span className="font-mono text-lg font-bold text-violet-800">{success.bookingCode}</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => router.push('/riwayat')}
              className="px-6 py-2.5 bg-violet-700 hover:bg-violet-800 text-white rounded-full font-medium transition-colors"
            >
              Lihat Riwayat Pengajuan
            </button>
            <button
              onClick={() => router.push('/ruangan')}
              className="px-6 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-full font-medium transition-colors"
            >
              Kembali ke Katalog
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Left Panel: Room Info */}
      <div className="lg:col-span-2 space-y-4">
        {/* Room Card */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="bg-gradient-to-br from-violet-700 to-violet-900 p-5 text-white">
            <div className="flex items-start justify-between mb-3">
              <span className="text-xs font-medium bg-white/20 rounded-full px-3 py-0.5">
                {room.category === 'KELAS' ? 'Ruang Kelas' :
                  room.category === 'LAB_STUDIO' ? 'Lab / Studio' :
                  room.category === 'MEETING' ? 'Ruang Meeting' : 'Fasilitas Umum'}
              </span>
              <span className="text-xs bg-white/20 rounded-full px-3 py-0.5">{authorityLabel[room.authority]}</span>
            </div>
            <h2 className="text-xl font-headline font-bold">{room.name}</h2>
            <p className="text-violet-200 text-sm mt-1">{room.subCategory}</p>
          </div>
          <div className="p-5 grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-slate-600">
              <Building2 className="w-4 h-4 text-violet-500" />
              <span>{room.building}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <MapPin className="w-4 h-4 text-violet-500" />
              <span>{room.floor === 0 ? 'Area Outdoor' : `Lantai ${room.floor}`}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Users className="w-4 h-4 text-violet-500" />
              <span>{room.capacity} Orang</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Maximize2 className="w-4 h-4 text-violet-500" />
              <span>{room.areaSqm} m²</span>
            </div>
          </div>
        </div>

        {/* Facilities */}
        {facilities.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <Layers className="w-4 h-4 text-violet-500" />
              Fasilitas yang Didapatkan
            </h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {facilities.map((f, i) => (
                <div key={`${f.label}-${i}`} className="flex items-center justify-between gap-2 py-1.5 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-2 min-w-0">
                    {(() => {
                      const Icon = getFacilityIcon(f.label);
                      return <Icon className="w-4 h-4 shrink-0 text-violet-600" aria-hidden="true" />;
                    })()}
                    <span className="text-sm text-slate-700">{f.label}</span>
                  </div>
                  {f.count !== undefined && f.count > 0 && (
                    <span className="text-xs font-mono font-semibold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full">
                      ×{f.count}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Applicant Info */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Info className="w-4 h-4 text-violet-500" />
            Data Pemohon (Otomatis)
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Nama</span>
              <span className="text-slate-800 font-medium">{user.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">ID</span>
              <span className="font-mono text-slate-800">{user.identifier}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Departemen</span>
              <span className="text-slate-800 text-right max-w-[55%]">{user.department}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Email</span>
              <span className="text-slate-800 text-right max-w-[55%] break-all text-xs">{user.email}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-violet-500" />
            Jadwal Terisi pada Tanggal Dipilih
          </h3>
          {availabilityLoading ? (
            <p className="text-sm text-slate-500">Memuat jadwal ruangan...</p>
          ) : availabilityError ? (
            <p role="alert" className="text-sm text-red-700">{availabilityError}</p>
          ) : !date ? (
            <p className="text-sm text-slate-500">Pilih tanggal untuk melihat jadwal yang sudah terisi.</p>
          ) : occupiedEvents.length === 0 ? (
            <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
              Bebas Dipinjam Sepanjang Hari
            </p>
          ) : (
            <ul className="space-y-2">
              {occupiedEvents.map((event, index) => (
                <li key={`${event.startTime}-${event.endTime}-${index}`} className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="font-mono font-semibold text-slate-800">
                    {event.startTime} – {event.endTime} WIB
                    <span className="ml-2 font-sans font-medium text-violet-700">• {event.label}</span>
                  </p>
                  <p className="mt-0.5 text-slate-600">{event.title}</p>
                </li>
              ))}
            </ul>
          )}
          {date && !availabilityLoading && !availabilityError && freePeriods.length > 0 && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">Waktu Bebas Dipinjam</p>
              <ul className="space-y-1">
                {freePeriods.map((period) => (
                  <li key={`${period.startTime}-${period.endTime}`} className="text-sm text-emerald-700">
                    {period.startTime} – {period.endTime} WIB
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Booking Form */}
      <div className="lg:col-span-3 space-y-5">
        {/* Date */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-5">
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            <Calendar className="w-4 h-4 inline mr-1.5 text-violet-500" />
            Tanggal Kegiatan <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
            className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            required
          />
        </div>

        {/* Time Selection */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-violet-500" />
            Waktu Penggunaan
          </h3>

          {isDosenAcademicBooking ? (
            /* Dosen 2 SKS Slots */
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Pilih slot Template 2 SKS (100 Menit) sesuai jadwal kampus:</p>
              <div className="grid grid-cols-1 gap-2">
                {validDosenSlots.map((slot) => (
                  <button
                    key={slot.start}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    disabled={availabilityLoading || overlapsOccupied(occupiedEvents, slot.start, slot.end)}
                    className={`flex items-center justify-between px-4 py-3 rounded-lg border-2 transition-all text-sm ${
                      selectedSlot?.start === slot.start
                        ? 'border-violet-600 bg-violet-50 text-violet-800'
                        : 'border-slate-200 hover:border-violet-300 text-slate-700'
                    } disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    <span className="font-mono font-medium">{slot.label}</span>
                    <span className="text-xs text-slate-400">100 menit / 2 SKS</span>
                    {selectedSlot?.start === slot.start && (
                      <CheckCircle className="w-4 h-4 text-violet-600 ml-2" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Custom Time Builder */
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <label className="text-xs text-slate-500 mb-1 block">Jam Mulai</label>
                  <select
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setDurationMins(Math.min(durationMins, maxAvailableMinutes(occupiedEvents, e.target.value, room.closingTime)));
                    }}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    {availableStartOptions.map((t) => (
                      <option key={t} value={t}>{t} WIB</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-xs text-slate-500 mb-1 block">Jam Selesai (Otomatis)</label>
                  <div className="border border-slate-200 rounded-lg px-3 py-2.5 text-sm font-mono text-violet-800 bg-slate-50">
                    {computedEndTime()} WIB
                  </div>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-500 mb-2 block">Durasi: <strong>{Math.floor(durationMins / 60) > 0 ? `${Math.floor(durationMins / 60)} Jam ` : ''}{durationMins % 60 > 0 ? `${durationMins % 60} Menit` : ''}</strong></label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => addDuration(30)} disabled={durationMins + 30 > maxAvailableMinutes(occupiedEvents, startTime, room.closingTime)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-violet-200 bg-violet-50 text-violet-700 text-sm hover:bg-violet-100 transition-colors disabled:cursor-not-allowed disabled:opacity-40">
                    <Plus className="w-3.5 h-3.5" />30 Menit
                  </button>
                  <button type="button" onClick={() => addDuration(60)} disabled={durationMins + 60 > maxAvailableMinutes(occupiedEvents, startTime, room.closingTime)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-violet-200 bg-violet-50 text-violet-700 text-sm hover:bg-violet-100 transition-colors disabled:cursor-not-allowed disabled:opacity-40">
                    <Plus className="w-3.5 h-3.5" />1 Jam
                  </button>
                  <button type="button" onClick={resetDuration} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-600 text-sm hover:bg-slate-100 transition-colors">
                    <RotateCcw className="w-3.5 h-3.5" />Reset
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Event Details */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-violet-500" />
            Detail Kegiatan
          </h3>

          {/* Dosen: Mata Kuliah */}
          {isDosenAcademicBooking && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <label className="block text-sm font-medium text-slate-700">
                Pilih Prodi <span className="text-red-500">*</span>
                <select
                  value={selectedProgramId}
                  onChange={(e) => {
                    setSelectedProgramId(e.target.value);
                    setSelectedCourseId('');
                    setSelectedClassId('');
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-normal text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  required
                >
                  <option value="">-- Pilih Prodi --</option>
                  {academicPrograms.map((program) => (
                    <option key={program.id} value={program.id}>{program.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Pilih Mata Kuliah <span className="text-red-500">*</span>
                <select
                  value={selectedCourseId}
                  onChange={(e) => {
                    setSelectedCourseId(e.target.value);
                    setSelectedClassId('');
                  }}
                  disabled={!selectedProgramId}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-normal text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:bg-slate-50"
                  required
                >
                  <option value="">-- Pilih Mata Kuliah --</option>
                  {availableCourses.map((course) => (
                    <option key={course.id} value={course.id}>{course.code} · {course.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Pilih Kelas <span className="text-red-500">*</span>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  disabled={!selectedCourseId}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-normal text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 disabled:bg-slate-50"
                  required
                >
                  <option value="">-- Pilih Kelas --</option>
                  {availableClasses.map((courseClass) => (
                    <option key={courseClass.id} value={courseClass.id}>{courseClass.name}</option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {/* Mahasiswa: Event Category */}
          {isMahasiswaKelas && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Kategori Acara Resmi <span className="text-red-500">*</span>
              </label>
              <select
                value={eventCategory}
                onChange={(e) => setEventCategory(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="">-- Pilih Kategori --</option>
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          )}

          {/* Purpose Title */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {isDosenAcademicBooking ? 'Topik / Materi Kuliah' : isMiniSoccer ? 'Nama Kegiatan / Pertandingan' : 'Nama / Judul Kegiatan'}
              <span className="text-red-500"> *</span>
            </label>
            <input
              type="text"
              value={purposeTitle}
              onChange={(e) => setPurposeTitle(e.target.value)}
              placeholder={isDosenAcademicBooking ? 'cth. Pemrograman Berorientasi Objek – Pertemuan 7' : isMiniSoccer ? 'cth. Pertandingan Persahabatan UKM' : 'cth. Rapat Koordinasi BEM AMIKOM 2026'}
              className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          {/* Participant Count */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              {isMiniSoccer ? 'Estimasi Pemain / Peserta' : 'Jumlah Peserta'}
            </label>
            <input
              type="number"
              value={participantCount}
              onChange={(e) => setParticipantCount(e.target.value)}
              min={1}
              max={room.capacity}
              className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <p className="text-xs text-slate-400 mt-1">{isMiniSoccer ? 'Kapasitas lapangan: 14–20 pemain' : `Kapasitas ruangan: ${room.capacity} orang`}</p>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Catatan Tambahan <span className="text-xs text-slate-400">(opsional)</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Kebutuhan khusus, konfigurasi ruangan, dll."
              className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
            />
          </div>
        </div>

        {/* File Upload */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-5">
          <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Upload className="w-4 h-4 text-violet-500" />
            {isDosenAcademicBooking ? 'Upload Materi Perkuliahan' : isMahasiswaKelas ? 'Upload Rundown / Proposal' : isMiniSoccer ? 'Lampiran Daftar Pemain / Surat Kegiatan' : 'Upload Dokumen Pendukung'}
            {(isDosenAcademicBooking || isMahasiswaKelas || isMiniSoccer) && <span className="text-red-500">*</span>}
            {!isDosenAcademicBooking && !isMahasiswaKelas && !isMiniSoccer && <span className="text-xs text-slate-400 ml-1">(opsional)</span>}
          </label>
          <label className="flex flex-col items-center justify-center w-full border-2 border-dashed border-violet-200 rounded-xl py-6 cursor-pointer hover:border-violet-400 hover:bg-violet-50 transition-all">
            <Upload className="w-8 h-8 text-violet-300 mb-2" />
            <span className="text-sm text-slate-500">
              {attachmentFiles.length >= 3
                ? 'Batas 3 file sudah tercapai'
                : <>Klik untuk unggah file <span className="text-violet-600 font-medium">(.pdf, .pptx, .docx, .jpg, .png; maks. 3 file)</span></>}
            </span>
            <input
              type="file"
              accept=".pdf,.pptx,.docx,.jpg,.png"
              multiple
              disabled={attachmentFiles.length >= 3}
              className="hidden"
              onChange={handleFileChange}
            />
          </label>
          {attachmentFiles.length > 0 && (
            <ul className="mt-3 space-y-2">
              {attachmentFiles.map((file, index) => (
                <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className="min-w-0 truncate text-slate-700">{file.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachmentFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))}
                    aria-label={`Hapus ${file.name}`}
                    className="shrink-0 rounded-md p-1 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Error */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4"
          >
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-700">{error}</p>
          </motion.div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={loading || availabilityLoading || (isDosenAcademicBooking ? false : !startTime)}
          className="w-full flex items-center justify-center gap-2 bg-violet-700 hover:bg-violet-800 disabled:bg-violet-300 text-white font-semibold py-3.5 rounded-full transition-all shadow-md hover:shadow-lg"
        >
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Memproses...
            </span>
          ) : (
            <>
              <FileText className="w-5 h-5" />
              Ajukan Pemesanan Ruangan
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </button>
        <p className="text-xs text-center text-slate-400">
          Pengajuan akan diverifikasi oleh <strong>{authorityLabel[room.authority]}</strong> sebelum Surat Izin diterbitkan.
        </p>
      </div>
    </form>
  );
}
