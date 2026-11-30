'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  FileText, Clock, CheckCircle, XCircle, AlertCircle,
  Download, Search, ChevronRight, Calendar, Building2
} from 'lucide-react';
import Link from 'next/link';
import { formatIndonesianDate } from '@/lib/booking-utils';

type BookingItem = {
  id: string;
  bookingCode: string;
  status: string;
  date: string;
  startTime: string;
  endTime: string;
  purposeTitle: string;
  eventCategory: string | null;
  courseClass: string | null;
  bookingType: string;
  createdAt: string;
  cancelReason: string | null;
  cancelledAt: string | null;
  room: { name: string; code: string; building: string; category: string };
  user: { name: string; role: string };
};

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  PENDING: {
    label: 'Menunggu',
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: <AlertCircle className="w-3.5 h-3.5" />,
  },
  APPROVED: {
    label: 'Disetujui',
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <CheckCircle className="w-3.5 h-3.5" />,
  },
  REJECTED: {
    label: 'Ditolak',
    color: 'bg-red-50 text-red-700 border-red-200',
    icon: <XCircle className="w-3.5 h-3.5" />,
  },
  CANCELLED: {
    label: 'Dibatalkan',
    color: 'bg-slate-100 text-slate-600 border-slate-300',
    icon: <XCircle className="w-3.5 h-3.5" />,
  },
};

const FILTER_TABS = ['Semua', 'Menunggu', 'Disetujui', 'Ditolak', 'Dibatalkan'];

export default function RiwayatClient() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Semua');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/bookings?scope=mine')
      .then((r) => r.json())
      .then((d) => {
        setBookings(d.bookings || []);
        setLoading(false);
      });
  }, []);

  const filtered = bookings.filter((b) => {
    const statusMatch =
      activeTab === 'Semua' ||
      (activeTab === 'Disetujui' && b.status === 'APPROVED') ||
      (activeTab === 'Menunggu' && b.status === 'PENDING') ||
      (activeTab === 'Ditolak' && b.status === 'REJECTED') ||
      (activeTab === 'Dibatalkan' && b.status === 'CANCELLED');
    const searchMatch =
      !search ||
      b.bookingCode.toLowerCase().includes(search.toLowerCase()) ||
      b.room.name.toLowerCase().includes(search.toLowerCase()) ||
      b.purposeTitle.toLowerCase().includes(search.toLowerCase());
    return statusMatch && searchMatch;
  });

  if (loading) {
    return (
      <div className="flex flex-col gap-4 py-12">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-24 bg-slate-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div>
      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="flex gap-1 p-1 bg-slate-100 rounded-lg flex-wrap">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                activeTab === tab
                  ? 'bg-white text-violet-700 shadow-sm font-semibold'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex-1 flex items-center gap-2 border border-slate-200 rounded-lg px-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kode, ruangan, keperluan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 py-2 text-sm text-slate-700 bg-transparent outline-none"
          />
        </div>
      </div>

      {/* Bookings List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Tidak ada pengajuan ditemukan.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b, i) => {
            const cfg = STATUS_CONFIG[b.status] || STATUS_CONFIG.PENDING;
            return (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <span className="font-mono text-xs font-semibold text-violet-700 bg-violet-50 border border-violet-200 rounded-full px-2.5 py-0.5">
                          {b.bookingCode}
                        </span>
                        <span className={`flex items-center gap-1 text-xs font-medium border rounded-full px-2.5 py-0.5 ${cfg.color}`}>
                          {cfg.icon}
                          {cfg.label}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 truncate">{b.room.name}</h3>
                      <p className="text-sm text-slate-500 truncate">{b.purposeTitle}</p>
                      {b.status === 'CANCELLED' && b.cancelReason && (
                        <p className="mt-1 text-xs text-slate-500">
                          Alasan pembatalan: {b.cancelReason}
                          {b.cancelledAt && ` • ${new Date(b.cancelledAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}`}
                        </p>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-xs text-slate-400 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatIndonesianDate(b.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {b.startTime} – {b.endTime} WIB
                        </span>
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" />
                          {b.room.building}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 items-end">
                      {b.status === 'APPROVED' && (
                        <a
                          href={`/api/bookings/${b.bookingCode}/pdf`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Unduh Surat Izin
                        </a>
                      )}
                      <Link
                        href={`/riwayat/${b.bookingCode}`}
                        className="flex items-center gap-1 text-xs text-violet-700 hover:text-violet-800 font-medium"
                      >
                        Lihat Detail
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
