import { prisma } from '@/lib/prisma';
import { CheckCircle, XCircle, AlertCircle, Calendar, Clock, Building2, User, QrCode, Shield } from 'lucide-react';
import { formatIndonesianDate } from '@/lib/booking-utils';
import Link from 'next/link';
import { CertificatePreview } from '@/components/CertificatePreview';

interface Props {
  params: Promise<{ bookingCode: string }>;
}

const STATUS_CONFIG = {
  PENDING: { label: 'Menunggu Verifikasi', color: 'text-amber-700 bg-amber-50 border-amber-200', icon: <AlertCircle className="w-6 h-6" />, desc: 'Pengajuan ini masih dalam proses review. Surat Izin belum diterbitkan.' },
  APPROVED: { label: 'Surat Izin Sah & Terverifikasi', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: <CheckCircle className="w-6 h-6" />, desc: 'Dokumen ini resmi diterbitkan oleh sistem Kikun AMIKOM Yogyakarta.' },
  REJECTED: { label: 'Pengajuan Ditolak', color: 'text-red-700 bg-red-50 border-red-200', icon: <XCircle className="w-6 h-6" />, desc: 'Pengajuan ini tidak mendapat persetujuan dari unit berwenang.' },
};

const AUTHORITY_LABEL: Record<string, string> = {
  DAAK: 'DAAK (Administrasi Akademik & Kemahasiswaan)',
  UPT_LAB: 'UPT Lab (Unit Pelaksana Teknis Laboratorium)',
  REKTORAT: 'Rektorat (Sekretariat & Fasilitas Umum)',
};

export default async function VerifyPage({ params }: Props) {
  const { bookingCode } = await params;

  const booking = await prisma.booking.findUnique({
    where: { bookingCode },
    include: { room: true, user: true },
  });

  if (!booking) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-red-200 shadow-lg p-8 text-center">
          <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-xl font-headline font-bold text-slate-900 mb-2">Kode Tidak Valid</h1>
          <p className="text-sm text-slate-500 mb-4">Kode pemesanan <code className="font-mono text-red-600">{bookingCode}</code> tidak ditemukan dalam sistem Kikun AMIKOM.</p>
          <Link href="/" className="text-sm text-violet-700 hover:underline">Kembali ke Beranda</Link>
        </div>
      </div>
    );
  }

  const statusCfg = STATUS_CONFIG[booking.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.PENDING;

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4">
      {/* Header */}
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-violet-700 flex items-center justify-center">
              <QrCode className="w-6 h-6 text-white" />
            </div>
            <div className="text-left">
              <p className="text-xs text-slate-400 uppercase tracking-wider">Verifikasi Surat Izin</p>
              <h1 className="text-lg font-headline font-bold text-slate-900">Kikun AMIKOM Yogyakarta</h1>
            </div>
          </div>
          <p className="text-xs text-slate-400">Halaman ini diakses melalui QR Code pada dokumen Surat Izin</p>
        </div>

        {/* Status Card */}
        <div className={`flex items-start gap-4 p-5 rounded-2xl border-2 mb-5 ${statusCfg.color}`}>
          {statusCfg.icon}
          <div>
            <p className="font-bold text-base">{statusCfg.label}</p>
            <p className="text-sm opacity-80 mt-0.5">{statusCfg.desc}</p>
          </div>
          {booking.status === 'APPROVED' && (
            <CertificatePreview
              bookingCode={booking.bookingCode}
              letterNumber={booking.letterNumber}
              authority={booking.authority}
              name={booking.user.name}
              role={booking.user.role}
              identifier={booking.user.identifier}
              department={booking.user.department}
              phone={booking.user.phone}
              roomName={booking.room.name}
              building={booking.room.building}
              floor={booking.room.floor}
              purposeTitle={booking.purposeTitle}
              date={booking.date}
              startTime={booking.startTime}
              endTime={booking.endTime}
              eventCategory={booking.eventCategory}
              courseClass={booking.courseClass}
              verifiedAt={booking.verifiedAt}
            />
          )}
        </div>

        {/* Details */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-5">
          {/* Booking Identity */}
          <div className="p-5 border-b border-slate-100 bg-slate-50">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p className="text-xs text-slate-400 mb-0.5">Kode Pemesanan</p>
                <p className="font-mono text-xl font-bold text-violet-800 tracking-widest">{booking.bookingCode}</p>
              </div>
              {booking.letterNumber && (
                <div className="text-right">
                  <p className="text-xs text-slate-400 mb-0.5">Nomor Surat Izin</p>
                  <p className="font-mono text-sm font-semibold text-emerald-700">{booking.letterNumber}</p>
                </div>
              )}
            </div>
          </div>

          {/* Room & Schedule */}
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-b border-slate-100">
            <div className="flex items-start gap-3">
              <Building2 className="w-4 h-4 text-violet-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-400 text-xs mb-0.5">Ruangan</p>
                <p className="font-semibold text-slate-800">{booking.room.name}</p>
                <p className="text-slate-500 text-xs">{booking.room.building} · Lantai {booking.room.floor}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="w-4 h-4 text-violet-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-400 text-xs mb-0.5">Tanggal</p>
                <p className="font-semibold text-slate-800">{formatIndonesianDate(booking.date)}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-violet-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-400 text-xs mb-0.5">Waktu</p>
                <p className="font-semibold text-slate-800">{booking.startTime} – {booking.endTime} WIB</p>
                <p className="text-slate-500 text-xs">{booking.durationMinutes} menit</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <User className="w-4 h-4 text-violet-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-slate-400 text-xs mb-0.5">Pemohon</p>
                <p className="font-semibold text-slate-800">{booking.user.name}</p>
                <p className="font-mono text-xs text-slate-500">{booking.user.identifier}</p>
              </div>
            </div>
          </div>

          {/* Keperluan */}
          <div className="p-5 border-b border-slate-100">
            <p className="text-xs text-slate-400 mb-1">Keperluan</p>
            <p className="text-sm font-semibold text-slate-800">{booking.purposeTitle}</p>
            {booking.eventCategory && <p className="text-xs text-slate-500 mt-0.5">Kategori: {booking.eventCategory}</p>}
          </div>

          {/* Authority */}
          <div className="p-5">
            <div className="flex items-center gap-3">
              <Shield className="w-4 h-4 text-violet-400" />
              <div>
                <p className="text-xs text-slate-400 mb-0.5">Diverifikasi oleh</p>
                <p className="text-sm font-medium text-slate-700">{AUTHORITY_LABEL[booking.authority]}</p>
                {booking.verifiedAt && (
                  <p className="text-xs text-slate-400">{new Date(booking.verifiedAt).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <p className="text-center text-xs text-slate-400">
          Dokumen ini diterbitkan oleh sistem <strong>Kikun – Universitas AMIKOM Yogyakarta</strong>.<br />
          Verifikasi otomatis dilakukan saat halaman ini dibuka. Tanggal akses: {new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}.
        </p>
      </div>
    </div>
  );
}
