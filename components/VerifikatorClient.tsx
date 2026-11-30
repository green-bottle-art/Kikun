'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import {
  CheckCircle, XCircle, AlertCircle, Search, Download,
  Clock, ChevronRight, FileText,
  RefreshCw, FileSpreadsheet
} from 'lucide-react';
import Link from 'next/link';
import { formatIndonesianDate } from '@/lib/booking-utils';
import DecisionConfirmationModal, { type VerifierAction } from '@/components/DecisionConfirmationModal';

type BookingItem = {
  id: string;
  bookingCode: string;
  status: string;
  date: string;
  startTime: string;
  endTime: string;
  purposeTitle: string;
  bookingType: string;
  createdAt: string;
  letterNumber: string | null;
  verifierNote: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  cancelReason: string | null;
  room: { name: string; code: string; building: string; category: string };
  user: { name: string; identifier: string; email: string; role: string; department: string };
};

type Props = {
  currentAuthority: string;
  initialTab: 'queue' | 'archive';
};

const STATUS_CONFIG: Record<string, { label: string; bg: string; icon: React.ReactNode }> = {
  PENDING: { label: 'Menunggu', bg: 'bg-amber-50 text-amber-700 border-amber-200', icon: <AlertCircle className="w-3.5 h-3.5" /> },
  APPROVED: { label: 'Disetujui', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  REJECTED: { label: 'Ditolak', bg: 'bg-red-50 text-red-700 border-red-200', icon: <XCircle className="w-3.5 h-3.5" /> },
  CANCELLED: { label: 'Dibatalkan Pemohon', bg: 'bg-slate-100 text-slate-700 border-slate-300', icon: <XCircle className="w-3.5 h-3.5" /> },
};

export default function VerifikatorClient({ currentAuthority, initialTab }: Props) {
  const router = useRouter();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'queue' | 'archive'>(initialTab);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [verifierNote, setVerifierNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [search, setSearch] = useState('');
  const [confirmation, setConfirmation] = useState<{ booking: BookingItem; action: VerifierAction } | null>(null);

  const fetchBookings = useCallback(() => {
    setLoading(true);
    fetch(`/api/bookings?scope=verifier&authority=${currentAuthority}`)
      .then((r) => r.json())
      .then((d) => {
        setBookings(d.bookings || []);
        setLoading(false);
      });
  }, [currentAuthority]);

  useEffect(() => {
    fetchBookings();
    setSelectedCode(null);
  }, [fetchBookings]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  function selectTab(tab: 'queue' | 'archive') {
    setActiveTab(tab);
    router.replace(tab === 'archive' ? '/verifikator?tab=archive' : '/verifikator', {
      scroll: false,
    });
  }

  const pending = bookings.filter((b) => b.status === 'PENDING');
  const archive = bookings.filter((b) => b.status !== 'PENDING');

  const selectedBooking = bookings.find((b) => b.bookingCode === selectedCode) || null;

  function requestAction(action: VerifierAction) {
    if (!selectedBooking) return;
    if (action === 'REJECT' && !verifierNote.trim()) {
      setActionMsg({ type: 'err', text: 'Catatan alasan penolakan wajib diisi.' });
      return;
    }
    setActionMsg(null);
    setConfirmation({ booking: selectedBooking, action });
  }

  async function doAction(code: string, action: 'APPROVE' | 'REJECT') {
    if (action === 'REJECT' && !verifierNote.trim()) {
      setActionMsg({ type: 'err', text: 'Catatan alasan penolakan wajib diisi.' });
      return;
    }
    setActionLoading(true);
    setActionMsg(null);
    try {
      const res = await fetch(`/api/bookings/${code}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, verifierNote: verifierNote.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionMsg({ type: 'err', text: data.error || 'Gagal memproses.' });
      } else {
        setActionMsg({ type: 'ok', text: action === 'APPROVE' ? 'Surat Izin berhasil diterbitkan!' : 'Pengajuan berhasil ditolak.' });
        setVerifierNote('');
        setSelectedCode(null);
        setConfirmation(null);
        fetchBookings();
      }
    } catch {
      setActionMsg({ type: 'err', text: 'Koneksi gagal.' });
    } finally {
      setActionLoading(false);
    }
  }

  const archiveFiltered = archive.filter((b) =>
    !search ||
    b.bookingCode.toLowerCase().includes(search.toLowerCase()) ||
    b.user.name.toLowerCase().includes(search.toLowerCase()) ||
    b.room.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-3 py-8">
        {[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />)}
      </div>
    );
  }

  return (
    <div>
      {actionMsg && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-3 p-4 rounded-xl border mb-4 ${
            actionMsg.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {actionMsg.type === 'ok' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="text-sm font-medium">{actionMsg.text}</span>
          <button onClick={() => setActionMsg(null)} className="ml-auto text-xs opacity-60 hover:opacity-100">✕</button>
        </motion.div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl mb-5 w-fit shadow-sm">
        <button
          onClick={() => selectTab('queue')}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'queue' ? 'bg-violet-700 text-white shadow' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Clock className="w-4 h-4" />
          Antrean
          {pending.length > 0 && (
            <span className={`text-xs rounded-full px-1.5 py-0.5 ${activeTab === 'queue' ? 'bg-white text-violet-700' : 'bg-amber-100 text-amber-700'}`}>
              {pending.length}
            </span>
          )}
        </button>
        <button
          onClick={() => selectTab('archive')}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'archive' ? 'bg-violet-700 text-white shadow' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          Arsip
          <span className={`text-xs rounded-full px-1.5 py-0.5 ${activeTab === 'archive' ? 'bg-white text-violet-700' : 'bg-slate-100 text-slate-600'}`}>
            {archive.length}
          </span>
        </button>
        <button onClick={fetchBookings} className="ml-2 p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Queue Tab */}
      {activeTab === 'queue' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Queue List */}
          <div className="lg:col-span-2 space-y-2">
            {pending.length === 0 ? (
              <div className="text-center py-16 text-slate-400">
                <CheckCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Semua antrean sudah diproses!</p>
              </div>
            ) : (
              pending.map((b) => (
                <button
                  key={b.id}
                  onClick={() => { setSelectedCode(b.bookingCode); setVerifierNote(''); setActionMsg(null); }}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    selectedCode === b.bookingCode
                      ? 'border-violet-500 bg-violet-50 shadow-md'
                      : 'border-slate-200 bg-white hover:border-violet-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <span className="font-mono text-xs font-semibold text-violet-700">{b.bookingCode}</span>
                    <span className="text-xs text-slate-400">{new Date(b.createdAt).toLocaleDateString('id-ID')}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900 truncate">{b.room.name}</p>
                  <p className="text-xs text-slate-500 truncate">{b.user.name} · {b.purposeTitle}</p>
                  <p className="text-xs text-slate-400 mt-1">{formatIndonesianDate(b.date)} · {b.startTime}–{b.endTime}</p>
                </button>
              ))
            )}
          </div>

          {/* Quick Approval Card */}
          <div className="lg:col-span-3">
            {!selectedBooking ? (
              <div className="h-full flex items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl min-h-[300px]">
                <div className="text-center">
                  <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">Pilih pengajuan dari daftar untuk mereview</p>
                </div>
              </div>
            ) : (
              <motion.div
                key={selectedBooking.bookingCode}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-xl border border-slate-200 shadow-sm"
              >
                <div className="p-5 border-b border-slate-100">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-sm font-bold text-violet-800">{selectedBooking.bookingCode}</span>
                    <span className="text-xs text-slate-400">{new Date(selectedBooking.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  </div>
                  <h3 className="text-lg font-headline font-bold text-slate-900">{selectedBooking.room.name}</h3>
                  <p className="text-sm text-slate-500">{selectedBooking.room.building} · Lantai {selectedBooking.room.code}</p>
                </div>

                <div className="p-5 grid grid-cols-2 gap-3 text-sm border-b border-slate-100">
                  <div><span className="text-slate-400 block text-xs mb-0.5">Pemohon</span><span className="font-medium text-slate-800">{selectedBooking.user.name}</span></div>
                  <div><span className="text-slate-400 block text-xs mb-0.5">ID / NIM</span><span className="font-mono text-slate-700">{selectedBooking.user.identifier}</span></div>
                  <div><span className="text-slate-400 block text-xs mb-0.5">Tanggal</span><span className="text-slate-800">{formatIndonesianDate(selectedBooking.date)}</span></div>
                  <div><span className="text-slate-400 block text-xs mb-0.5">Waktu</span><span className="text-slate-800">{selectedBooking.startTime}–{selectedBooking.endTime} WIB</span></div>
                  <div className="col-span-2"><span className="text-slate-400 block text-xs mb-0.5">Keperluan</span><span className="font-medium text-slate-800">{selectedBooking.purposeTitle}</span></div>
                  <div className="col-span-2"><span className="text-slate-400 block text-xs mb-0.5">Departemen</span><span className="text-slate-700">{selectedBooking.user.department}</span></div>
                  <div className="col-span-2">
                    <Link href={`/verifikator/${selectedBooking.bookingCode}`} className="text-xs text-violet-700 hover:underline flex items-center gap-1">
                      Lihat Detail Lengkap <ChevronRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Catatan Verifikator</label>
                    <textarea
                      value={verifierNote}
                      onChange={(e) => setVerifierNote(e.target.value)}
                      rows={2}
                      placeholder="Catatan alasan persetujuan / penolakan (wajib untuk Tolak)..."
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => requestAction('APPROVE')}
                      disabled={actionLoading}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-semibold rounded-lg transition-colors"
                    >
                      <CheckCircle className="w-4 h-4" />
                      {actionLoading ? 'Memproses...' : 'Setujui & Terbitkan Surat'}
                    </button>
                    <button
                      onClick={() => requestAction('REJECT')}
                      disabled={actionLoading}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 text-sm font-semibold rounded-lg transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      Tolak
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      )}

      {/* Archive Tab */}
      {activeTab === 'archive' && (
        <div>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2 bg-white flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Cari kode, nama, ruangan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 text-sm bg-transparent outline-none text-slate-700"
              />
            </div>
            <a
              href={`/api/export/excel?authority=${currentAuthority}`}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              Export Excel
            </a>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Kode Pemesanan', 'Ruangan', 'Pemohon', 'Tanggal', 'Waktu', 'Keperluan', 'Status', 'Surat', 'Detail'].map((h) => (
                    <th key={h} className="text-left text-xs font-semibold text-slate-500 px-4 py-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {archiveFiltered.map((b) => {
                  const cfg = STATUS_CONFIG[b.status] || STATUS_CONFIG.PENDING;
                  return (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/verifikator/${b.bookingCode}`} className="font-mono text-xs font-semibold text-violet-700 hover:underline">{b.bookingCode}</Link>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 max-w-[150px]">
                        <div className="truncate">{b.room.name}</div>
                        <div className="text-xs text-slate-400">{b.room.building}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-slate-800">{b.user.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{b.user.identifier}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">{formatIndonesianDate(b.date)}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">{b.startTime}–{b.endTime}</td>
                      <td className="px-4 py-3 text-slate-600 max-w-[160px]">
                        <div className="truncate">{b.purposeTitle}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`flex items-center gap-1 text-xs font-medium border rounded-full px-2 py-0.5 w-fit ${cfg.bg}`}>
                          {cfg.icon}
                          {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {b.status === 'APPROVED' ? (
                          <a href={`/api/bookings/${b.bookingCode}/pdf`} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs text-emerald-700 hover:underline">
                            <Download className="w-3 h-3" /> PDF
                          </a>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/verifikator/${b.bookingCode}`} className="text-xs font-semibold text-violet-700 hover:underline">Detail</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {archiveFiltered.length === 0 && (
              <div className="py-12 text-center text-slate-400 text-sm">
                Tidak ada data di arsip.
              </div>
            )}
          </div>
        </div>
      )}
      {confirmation && (
        <DecisionConfirmationModal
          action={confirmation.action}
          bookingCode={confirmation.booking.bookingCode}
          roomName={confirmation.booking.room.name}
          applicantName={confirmation.booking.user.name}
          loading={actionLoading}
          onCancel={() => setConfirmation(null)}
          onConfirm={() => doAction(confirmation.booking.bookingCode, confirmation.action)}
        />
      )}
    </div>
  );
}
