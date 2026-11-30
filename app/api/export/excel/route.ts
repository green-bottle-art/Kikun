import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, isVerifierRole } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });
    }
    if (!isVerifierRole(user.role) || !user.unit) {
      return NextResponse.json({ error: 'Export hanya tersedia untuk Verifikator Unit.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const requestedAuthority = searchParams.get('authority');
    const status = searchParams.get('status');
    if (requestedAuthority && requestedAuthority !== user.unit) {
      return NextResponse.json({ error: 'Anda hanya dapat mengekspor data unit sendiri.' }, { status: 403 });
    }

    const authority = user.unit;
    const where: Record<string, unknown> = { authority };
    if (status && status !== 'ALL') {
      where.status = status;
    } else {
      where.status = { in: ['APPROVED', 'REJECTED', 'CANCELLED'] };
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: { room: true, user: true },
      orderBy: { date: 'desc' },
    });

    const rows = bookings.map((b, idx) => ({
      No: idx + 1,
      'Kode Booking': b.bookingCode,
      'No. Surat Izin': b.letterNumber || '-',
      Tanggal: b.date,
      'Jam Mulai': b.startTime,
      'Jam Selesai': b.endTime,
      'Durasi (Menit)': b.durationMinutes,
      Ruangan: b.room.name,
      Gedung: b.room.building,
      'Unit Verifikator': b.authority,
      Pemohon: b.user.name,
      'NIM / NIK': b.user.identifier,
      'Role Pemohon': b.user.role,
      Keperluan: b.purposeTitle,
      'Kelas / Kategori': b.courseClass || b.eventCategory || '-',
      'Status Keputusan': b.status,
      'Diverifikasi Oleh': b.verifiedBy || '-',
      Catatan: b.verifierNote || '-',
      'Alasan Pembatalan': b.cancelReason || '-',
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Peminjaman');

    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const filename = `Rekap-Peminjaman-Kikun-${authority || 'SEMUA'}.xlsx`;
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error('Excel export error:', err);
    return NextResponse.json({ error: 'Gagal mengekspor Excel.' }, { status: 500 });
  }
}
