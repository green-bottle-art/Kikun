import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import Image from 'next/image';
import QRCode from 'qrcode';
import { Building2, QrCode } from 'lucide-react';
import { formatIndonesianDate } from '@/lib/booking-utils';
import { getAuthorityLabel } from '@/lib/auth';

type CertificatePreviewProps = {
  bookingCode: string;
  letterNumber: string | null;
  authority: string;
  name: string;
  role: string;
  identifier: string;
  department: string;
  phone: string;
  roomName: string;
  building: string;
  floor: number;
  purposeTitle: string;
  date: string;
  startTime: string;
  endTime: string;
  eventCategory: string | null;
  courseClass: string | null;
  verifiedAt: Date | null;
};

export async function CertificatePreview({
  bookingCode,
  letterNumber,
  authority,
  name,
  role,
  identifier,
  department,
  phone,
  roomName,
  building,
  floor,
  purposeTitle,
  date,
  startTime,
  endTime,
  eventCategory,
  courseClass,
  verifiedAt,
}: CertificatePreviewProps) {
  const requestHeaders = await headers();
  const host = requestHeaders.get('x-forwarded-host') || requestHeaders.get('host') || 'localhost:3000';
  const protocol = requestHeaders.get('x-forwarded-proto') || 'http';
  const verifyUrl = `${protocol}://${host}/verify/${bookingCode}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 180, margin: 1, color: { dark: '#4C1D95', light: '#FFFFFF' } });
  const signatureHash = createHash('sha256')
    .update(`${bookingCode}|${verifiedAt?.toISOString() || ''}`)
    .digest('hex')
    .toUpperCase();
  const unitNumber = `${letterNumber?.split('/')[0] || '089'}/KIKUN-AMK/${authority}/XI/2026`;
  const dataRows = [
    ['Nama Pemohon', `${name} (${role})`],
    [role === 'DOSEN' ? 'NIDN / Fakultas' : 'NIM / Program Studi', `${identifier} / ${department}`],
    ['Kontak Penanggung Jawab', phone || '-'],
    ['Fasilitas / Ruangan', `${roomName} - ${building}${floor > 0 ? `, Lantai ${floor}` : ', Area Outdoor'}`],
    ['Nama Kegiatan', purposeTitle],
    ['Hari, Tanggal & Waktu', `${formatIndonesianDate(date)}, ${startTime}-${endTime} WIB`],
    ['Unit Penyetuju', getAuthorityLabel(authority)],
  ];

  return (
    <section className="mb-6 overflow-hidden rounded-xl border border-slate-200 bg-white p-5 shadow-sm print:break-inside-avoid">
      <div className="mb-5 flex items-center justify-between gap-4 border-b-4 border-double border-violet-800 pb-4">
        <Building2 className="h-12 w-12 shrink-0 text-violet-800" />
        <div className="flex-1 text-center">
          <p className="text-xs font-semibold tracking-widest text-slate-600">YAYASAN AMIKOM YOGYAKARTA</p>
          <h2 className="mt-1 text-base font-extrabold tracking-wide text-violet-900">UNIVERSITAS AMIKOM YOGYAKARTA</h2>
          <p className="mt-1 text-[11px] text-slate-600">Bagian Rumah Tangga &amp; Sarana Prasarana | Portal Layanan Kikun</p>
          <p className="text-[10px] text-slate-500">Jl. Ring Road Utara, Condong Catur, Sleman, Yogyakarta | Telp. (0274) 884201</p>
        </div>
      </div>
      <div className="text-center">
        <h3 className="text-sm font-extrabold underline decoration-2 underline-offset-4">SURAT PENGESAHAN PEMINJAMAN FASILITAS</h3>
        <p className="mt-2 font-mono text-xs text-slate-600">Nomor: {unitNumber}</p>
      </div>
      <dl className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
        {dataRows.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[150px_12px_minmax(0,1fr)] gap-2 py-2 text-xs">
            <dt className="text-slate-500">{label}</dt>
            <span className="text-slate-400">:</span>
            <dd className="font-medium text-slate-800">{value}</dd>
          </div>
        ))}
        {(courseClass || eventCategory) && (
          <div className="grid grid-cols-[150px_12px_minmax(0,1fr)] gap-2 py-2 text-xs">
            <dt className="text-slate-500">Mata Kuliah / Kategori</dt><span className="text-slate-400">:</span>
            <dd className="font-medium text-slate-800">{courseClass || eventCategory}</dd>
          </div>
        )}
      </dl>
      <div className="mt-5 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
          <Image src={qrDataUrl} alt="QR verifikasi surat" width={80} height={80} unoptimized className="h-20 w-20" />
          <div className="max-w-40">
            <p className="flex items-center gap-1 text-xs font-bold text-violet-900"><QrCode className="h-3.5 w-3.5" /> Dokumen Sah Elektronik (TTE)</p>
            <p className="mt-1 text-[10px] text-slate-600">ID: {bookingCode}</p>
            <p className="text-[10px] text-slate-600">{formatIndonesianDate(date)}</p>
          </div>
        </div>
        <div className="min-w-52 text-center text-xs text-slate-700">
          <p>Yogyakarta, {formatIndonesianDate(verifiedAt?.toISOString().slice(0, 10) || date)}</p>
          <p className="mt-1">Kepala Bagian Rumah Tangga &amp; Sarpras,</p>
          <div className="mx-auto my-2 flex h-12 w-12 items-center justify-center rounded-full border-2 border-violet-800 text-[9px] font-extrabold leading-tight text-violet-800">
            AMIKOM<br />YOGYA
          </div>
          <p className="font-bold">Drs. Hendra Wijaya, M.Kom.</p>
          <p className="text-[10px] text-slate-500">NIK. 198.382.118 | TTE: SHA256-{signatureHash.slice(0, 16)}</p>
        </div>
      </div>
    </section>
  );
}
