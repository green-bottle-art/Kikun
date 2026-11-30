import { redirect, notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Link from 'next/link';
import {
  ArrowLeft, CheckCircle, XCircle, AlertCircle, Download,
  Calendar, Clock, Building2, FileText, User, Hash, QrCode
} from 'lucide-react';
import { formatIndonesianDate } from '@/lib/booking-utils';
import CancelBookingButton from '@/components/CancelBookingButton';
import { CertificatePreview } from '@/components/CertificatePreview';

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
  DAAK: 'DAAK (Direktorat Administrasi Akademik & Kemahasiswaan)',
  UPT_LAB: 'UPT Lab (Unit Pelaksana Teknis Laboratorium)',
  REKTORAT: 'Rektorat (Sekretariat & Fasilitas Umum)',
};

export default async function RiwayatDetailPage({ params }: Props) {
  const { bookingCode } = await params;
  const user = await getCurrentUser();
  if (!user) redirect('/login');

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

  // Non-verifier can only see their own bookings
  const isVerifier = ['ADMIN_DAAK', 'ADMIN_UPT_LAB', 'ADMIN_REKTORAT'].includes(user.role);
  if (!isVerifier && booking.userId !== user.id) notFound();
  if (isVerifier && user.unit !== booking.authority) notFound();

  const statusCfg = STATUS_CONFIG[booking.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.PENDING;

  const timeline = [
    { step: 'Pengajuan Dikirim', done: true, date: new Date(booking.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) },
    { step: booking.status === 'CANCELLED' ? 'Pembatalan oleh Pemohon' : 'Dalam Antrian Verifikasi', done: booking.status !== 'PENDING', active: booking.status === 'PENDING', date: booking.status === 'CANCELLED' && booking.cancelledAt ? new Date(booking.cancelledAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : booking.status === 'PENDING' ? 'Sedang diproses...' : '' },
    { step: booking.status === 'REJECTED' ? 'Pengajuan Ditolak' : booking.status === 'CANCELLED' ? 'Slot Ruangan Dibebaskan' : 'Surat Izin Diterbitkan', done: booking.status === 'APPROVED' || booking.status === 'REJECTED' || booking.status === 'CANCELLED', isRejected: booking.status === 'REJECTED' || booking.status === 'CANCELLED', date: booking.status === 'CANCELLED' && booking.cancelledAt ? new Date(booking.cancelledAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : booking.verifiedAt ? new Date(booking.verifiedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '' },
  ];

  return (
    <>
      <Navbar user={user} />
      <main className="bg-[#F8FAFC] min-h-screen">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-6">
            <Link href="/riwayat" className="hover:text-violet-700">Riwayat</Link>
            <span>/</span>
            <span className="font-mono text-slate-800">{bookingCode}</span>
          </div>

          <div className="mb-6">
            <Link href="/riwayat" className="inline-flex items-center gap-2 text-sm text-violet-700 hover:text-violet-800 mb-3 group">
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              Kembali ke Riwayat
            </Link>
            <h1 className="text-2xl font-headline font-bold text-slate-900">Detail Pengajuan</h1>
          </div>

          {/* Status Banner */}
          <div className={`flex items-center gap-3 p-4 rounded-xl border ${statusCfg.color} mb-6`}>
            {statusCfg.icon}
            <div>
              <p className="font-semibold">{statusCfg.label}</p>
              {booking.verifierNote && (
                <p className="text-sm mt-0.5 opacity-80">Catatan verifikator: {booking.verifierNote}</p>
              )}
            </div>
            {booking.status === 'APPROVED' && (
              <a
                href={`/api/bookings/${bookingCode}/pdf`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                Unduh Surat Izin PDF
              </a>
            )}
          </div>
          {!isVerifier && (booking.status === 'PENDING' || booking.status === 'APPROVED') && (
            <div className="mb-6 flex justify-end">
              <CancelBookingButton bookingCode={bookingCode} />
            </div>
          )}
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
          {booking.status === 'CANCELLED' && booking.cancelReason && (
            <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-800">Alasan Pembatalan</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{booking.cancelReason}</p>
              {booking.cancelledAt && (
                <p className="mt-2 text-xs text-slate-500">
                  Dibatalkan pada {new Date(booking.cancelledAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left: Details */}
            <div className="lg:col-span-2 space-y-4">
              {/* Booking Code */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                    <Hash className="w-4 h-4 text-violet-500" /> Kode Pemesanan
                  </h2>
                  <span className="font-mono text-lg font-bold text-violet-800 tracking-widest">{booking.bookingCode}</span>
                </div>
                {booking.letterNumber && (
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="text-sm text-slate-500">Nomor Surat Izin</span>
                    <span className="font-mono text-sm font-semibold text-emerald-700">{booking.letterNumber}</span>
                  </div>
                )}
              </div>

              {/* Room Info */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-violet-500" /> Informasi Ruangan
                </h2>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-slate-400 block mb-0.5">Nama Ruangan</span><span className="text-slate-800 font-medium">{booking.room.name}</span></div>
                  <div><span className="text-slate-400 block mb-0.5">Kode Ruang</span><span className="font-mono text-slate-800">{booking.room.code}</span></div>
                  <div><span className="text-slate-400 block mb-0.5">Gedung</span><span className="text-slate-800">{booking.room.building}</span></div>
                  <div><span className="text-slate-400 block mb-0.5">Lantai</span><span className="text-slate-800">Lantai {booking.room.floor}</span></div>
                  <div className="col-span-2"><span className="text-slate-400 block mb-0.5">Unit Verifikator</span><span className="text-slate-800">{AUTHORITY_LABEL[booking.authority]}</span></div>
                </div>
              </div>

              {/* Schedule */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-violet-500" /> Jadwal & Keperluan
                </h2>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-slate-400 block mb-0.5">Tanggal</span><span className="text-slate-800 font-medium">{formatIndonesianDate(booking.date)}</span></div>
                  <div><span className="text-slate-400 block mb-0.5">Waktu</span><span className="text-slate-800 font-medium">{booking.startTime} – {booking.endTime} WIB</span></div>
                  <div><span className="text-slate-400 block mb-0.5">Durasi</span><span className="text-slate-800">{booking.durationMinutes} menit</span></div>
                  <div><span className="text-slate-400 block mb-0.5">Peserta</span><span className="text-slate-800">{booking.participantCount} orang</span></div>
                  <div className="col-span-2"><span className="text-slate-400 block mb-0.5">Keperluan</span><span className="text-slate-800 font-medium">{booking.purposeTitle}</span></div>
                  {booking.eventCategory && <div className="col-span-2"><span className="text-slate-400 block mb-0.5">Kategori Acara</span><span className="text-slate-800">{booking.eventCategory}</span></div>}
                  {booking.courseClass && <div className="col-span-2"><span className="text-slate-400 block mb-0.5">Mata Kuliah</span><span className="text-slate-800">{booking.courseClass}</span></div>}
                  {booking.notes && <div className="col-span-2"><span className="text-slate-400 block mb-0.5">Catatan</span><span className="text-slate-800">{booking.notes}</span></div>}
                </div>
              </div>

              {/* Applicant */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <User className="w-4 h-4 text-violet-500" /> Data Pemohon
                </h2>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-slate-400 block mb-0.5">Nama</span><span className="text-slate-800 font-medium">{booking.user.name}</span></div>
                  <div><span className="text-slate-400 block mb-0.5">ID / NIM / NIDN</span><span className="font-mono text-slate-800">{booking.user.identifier}</span></div>
                  <div className="col-span-2"><span className="text-slate-400 block mb-0.5">Departemen</span><span className="text-slate-800">{booking.user.department}</span></div>
                  <div className="col-span-2"><span className="text-slate-400 block mb-0.5">Email</span><span className="text-slate-800 break-all">{booking.user.email}</span></div>
                </div>
              </div>

              {/* Attachment */}
              {(booking.attachments.length > 0 || booking.attachmentName) && (
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                  <h2 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-violet-500" /> Dokumen Terlampir
                  </h2>
                  <div className="space-y-2">
                    {booking.attachments.map((attachment) => (
                      <div key={attachment.id} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <FileText className="h-6 w-6 shrink-0 text-violet-400" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{attachment.fileName}</span>
                        <a href={`/api/bookings/${bookingCode}/attachments/${attachment.id}`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-violet-700 hover:underline">Unduh / Buka File</a>
                      </div>
                    ))}
                    {booking.attachments.length === 0 && booking.attachmentName && booking.attachmentUrl && (
                      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <FileText className="h-6 w-6 shrink-0 text-violet-400" />
                        <a href={`/api/bookings/${bookingCode}/attachment`} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-violet-700 hover:underline">{booking.attachmentName}</a>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Timeline & QR */}
            <div className="space-y-4">
              {/* Timeline */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                <h2 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-violet-500" /> Status Proses
                </h2>
                <div className="space-y-4">
                  {timeline.map((step, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                          step.done && !step.isRejected ? 'bg-emerald-500' :
                          step.isRejected ? 'bg-red-500' :
                          step.active ? 'bg-amber-400 animate-pulse' :
                          'bg-slate-200'
                        }`}>
                          {step.done && !step.isRejected ? <CheckCircle className="w-3.5 h-3.5 text-white" /> :
                           step.isRejected ? <XCircle className="w-3.5 h-3.5 text-white" /> :
                           <span className="w-2 h-2 bg-white rounded-full" />}
                        </div>
                        {i < timeline.length - 1 && (
                          <div className={`w-0.5 flex-1 mt-1 min-h-[20px] ${step.done ? 'bg-emerald-300' : 'bg-slate-200'}`} />
                        )}
                      </div>
                      <div className="pb-4">
                        <p className="text-sm font-medium text-slate-800">{step.step}</p>
                        {step.date && <p className="text-xs text-slate-400 mt-0.5">{step.date}</p>}
                        {step.active && <p className="text-xs text-amber-600 mt-0.5">Menunggu tindakan verifikator...</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* QR Verification */}
              {booking.status === 'APPROVED' && (
                <div className="bg-white rounded-xl border border-emerald-200 shadow-sm p-5 text-center">
                  <QrCode className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <h3 className="text-sm font-semibold text-slate-800 mb-1">QR Verifikasi Tersedia</h3>
                  <p className="text-xs text-slate-500 mb-3">QR Code ada di dokumen PDF Surat Izin. Scan untuk verifikasi keaslian.</p>
                  <a
                    href={`/verify/${bookingCode}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-violet-700 hover:underline"
                  >
                    Buka Halaman Verifikasi →
                  </a>
                </div>
              )}

              {/* Quick Nav */}
              <div className="bg-violet-50 rounded-xl border border-violet-200 p-4 text-center">
                <p className="text-xs text-violet-700 font-medium mb-2">Pesan Ruangan Lain?</p>
                <Link href="/ruangan" className="text-sm text-violet-800 font-semibold hover:underline">
                  Lihat Katalog Ruangan →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
