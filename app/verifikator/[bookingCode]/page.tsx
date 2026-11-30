import { redirect, notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';
import {
  ArrowLeft, CheckCircle, XCircle, AlertCircle,
  Calendar, User, Building2, Hash, FileText, Download, Shield
} from 'lucide-react';
import { formatIndonesianDate } from '@/lib/booking-utils';
import VerifierDecisionActions from '@/components/VerifierDecisionActions';

interface Props {
  params: Promise<{ bookingCode: string }>;
}

const STATUS_CONFIG = {
  PENDING: { label: 'Menunggu Verifikasi', color: 'text-amber-700 bg-amber-50 border-amber-200', icon: <AlertCircle className="w-5 h-5" /> },
  APPROVED: { label: 'Disetujui & Surat Diterbitkan', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', icon: <CheckCircle className="w-5 h-5" /> },
  REJECTED: { label: 'Ditolak', color: 'text-red-700 bg-red-50 border-red-200', icon: <XCircle className="w-5 h-5" /> },
  CANCELLED: { label: 'Dibatalkan Pemohon', color: 'text-slate-700 bg-slate-100 border-slate-300', icon: <XCircle className="w-5 h-5" /> },
};

const AUTHORITY_LABEL: Record<string, string> = {
  DAAK: 'DAAK',
  UPT_LAB: 'UPT Lab',
  REKTORAT: 'Rektorat',
};

export default async function VerifikatorDetailPage({ params }: Props) {
  const { bookingCode } = await params;
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const isVerifier = ['ADMIN_DAAK', 'ADMIN_UPT_LAB', 'ADMIN_REKTORAT'].includes(user.role);
  if (!isVerifier) redirect('/');

  const booking = await prisma.booking.findUnique({
    where: { bookingCode },
    include: {
      room: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          identifier: true,
          role: true,
          department: true,
          phone: true,
          initials: true,
        },
      },
      attachments: true,
    },
  });
  if (!booking) notFound();
  if (user.unit !== booking.authority) notFound();

  const statusCfg = STATUS_CONFIG[booking.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.PENDING;

  return (
    <>
      <Navbar user={user} />
      <main className="bg-[#F8FAFC] min-h-screen">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-6">
            <Link href="/verifikator" className="hover:text-violet-700">Portal Verifikator</Link>
            <span>/</span>
            <span className="font-mono text-slate-800">{bookingCode}</span>
          </div>

          <Link href="/verifikator" className="inline-flex items-center gap-2 text-sm text-violet-700 hover:text-violet-800 mb-4 group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            Kembali ke Portal
          </Link>
          <h1 className="text-2xl font-headline font-bold text-slate-900 mb-6">Detail Keputusan Verifikator</h1>

          {/* Status */}
          <div className={`flex items-center gap-3 p-4 rounded-xl border ${statusCfg.color} mb-5`}>
            {statusCfg.icon}
            <div>
              <p className="font-semibold">{statusCfg.label}</p>
              {booking.verifiedAt && (
                <p className="text-xs opacity-80">
                  Diproses oleh {booking.verifiedBy} pada {new Date(booking.verifiedAt).toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}
                </p>
              )}
              {booking.verifierNote && <p className="text-sm mt-0.5">Catatan: {booking.verifierNote}</p>}
            </div>
            {booking.status === 'APPROVED' && (
              <a
                href={`/api/bookings/${bookingCode}/pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Unduh Surat Izin
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Booking Code & Letter */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Hash className="w-4 h-4 text-violet-500" /> Identifikasi Dokumen
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Kode Pemesanan</span>
                  <span className="font-mono font-bold text-violet-800 text-base">{booking.bookingCode}</span>
                </div>
                {booking.letterNumber && (
                  <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                    <span className="text-slate-400">Nomor Surat</span>
                    <span className="font-mono text-emerald-700 font-semibold">{booking.letterNumber}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Authority */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Shield className="w-4 h-4 text-violet-500" /> Unit Verifikator
              </h2>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-violet-100 flex items-center justify-center">
                  <span className="text-violet-700 font-bold text-sm">{AUTHORITY_LABEL[booking.authority]}</span>
                </div>
                <div>
                  <p className="font-semibold text-slate-800">{AUTHORITY_LABEL[booking.authority]}</p>
                  <p className="text-xs text-slate-400">Ruangan di bawah wewenang unit ini</p>
                </div>
              </div>
            </div>

            {/* Room */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-violet-500" /> Ruangan
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-400">Nama</span><span className="font-medium text-slate-800">{booking.room.name}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Kode</span><span className="font-mono text-slate-700">{booking.room.code}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Gedung</span><span className="text-slate-700">{booking.room.building}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Lantai</span><span className="text-slate-700">Lantai {booking.room.floor}</span></div>
              </div>
            </div>

            {/* Schedule */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-violet-500" /> Jadwal
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-400">Tanggal</span><span className="font-medium text-slate-800">{formatIndonesianDate(booking.date)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Waktu</span><span className="text-slate-800">{booking.startTime} – {booking.endTime} WIB</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Durasi</span><span className="text-slate-800">{booking.durationMinutes} menit</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Peserta</span><span className="text-slate-800">{booking.participantCount} orang</span></div>
              </div>
            </div>

            {/* Applicant */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 md:col-span-2">
              <h2 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                <User className="w-4 h-4 text-violet-500" /> Pemohon
              </h2>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-slate-400 block mb-0.5">Nama</span><span className="font-semibold text-slate-800">{booking.user.name}</span></div>
                <div><span className="text-slate-400 block mb-0.5">ID</span><span className="font-mono text-slate-700">{booking.user.identifier}</span></div>
                <div><span className="text-slate-400 block mb-0.5">Departemen</span><span className="text-slate-700">{booking.user.department}</span></div>
                <div><span className="text-slate-400 block mb-0.5">Email</span><span className="text-slate-700 break-all">{booking.user.email}</span></div>
                <div className="col-span-2"><span className="text-slate-400 block mb-0.5">Keperluan</span><span className="font-medium text-slate-800">{booking.purposeTitle}</span></div>
                {booking.eventCategory && <div><span className="text-slate-400 block mb-0.5">Kategori</span><span className="text-slate-700">{booking.eventCategory}</span></div>}
                {booking.courseClass && <div><span className="text-slate-400 block mb-0.5">Mata Kuliah</span><span className="text-slate-700">{booking.courseClass}</span></div>}
              </div>
            </div>

            {/* Attachment */}
            {(booking.attachments.length > 0 || booking.attachmentName) && (
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 md:col-span-2">
                <h2 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-violet-500" /> Dokumen Terlampir
                </h2>
                <div className="space-y-2">
                  {booking.attachments.map((attachment) => (
                    <div key={attachment.id} className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
                      <FileText className="h-6 w-6 shrink-0 text-violet-400" />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{attachment.fileName}</span>
                      <a href={`/api/bookings/${bookingCode}/attachments/${attachment.id}?download=1`} className="text-sm font-medium text-violet-700 hover:underline">Unduh / Buka File</a>
                    </div>
                  ))}
                  {booking.attachments.length === 0 && booking.attachmentName && booking.attachmentUrl && (
                    <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
                      <FileText className="h-6 w-6 shrink-0 text-violet-400" />
                      <a href={`/api/bookings/${bookingCode}/attachment`} className="text-sm font-medium text-violet-700 hover:underline">{booking.attachmentName}</a>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          {booking.status === 'CANCELLED' && booking.cancelReason && (
            <section className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-2 text-sm font-semibold text-slate-800">Alasan Pembatalan Pemohon</h2>
              <p className="whitespace-pre-wrap text-sm text-slate-600">{booking.cancelReason}</p>
            </section>
          )}
          {booking.status === 'PENDING' && (
            <VerifierDecisionActions
              bookingCode={booking.bookingCode}
              roomName={booking.room.name}
              applicantName={booking.user.name}
            />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
