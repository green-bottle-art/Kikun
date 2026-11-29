import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, isVerifierRole } from '@/lib/auth';
import { generateLetterNumber } from '@/lib/booking-utils';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ bookingCode: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Silakan login untuk melihat detail pengajuan.' }, { status: 401 });
    }

    const { bookingCode } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { bookingCode },
      include: {
        room: true,
        user: true,
      },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Pengajuan tidak ditemukan.' }, { status: 404 });
    }
    const canRead =
      booking.userId === user.id ||
      (isVerifierRole(user.role) && user.unit === booking.authority);
    if (!canRead) {
      return NextResponse.json({ error: 'Anda tidak berwenang melihat pengajuan ini.' }, { status: 403 });
    }

    return NextResponse.json({ booking });
  } catch (err) {
    console.error('Booking detail GET error:', err);
    return NextResponse.json({ error: 'Gagal memuat detail pengajuan.' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ bookingCode: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || !isVerifierRole(user.role)) {
      return NextResponse.json(
        { error: 'Hanya Verifikator Unit yang berwenang memproses pengajuan.' },
        { status: 403 }
      );
    }

    const { bookingCode } = await context.params;
    const body = await req.json();
    const { action, verifierNote } = body; // action: 'APPROVE' | 'REJECT'

    const booking = await prisma.booking.findUnique({
      where: { bookingCode },
      include: { room: true, user: true },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Pengajuan tidak ditemukan.' }, { status: 404 });
    }

    if (user.unit !== booking.authority) {
      return NextResponse.json(
        {
          error: `Wewenang tidak cocok: pengajuan ini berada di bawah unit ${booking.authority}, sedangkan Anda masuk sebagai ${user.unit}.`,
        },
        { status: 403 }
      );
    }

    if (action === 'REJECT') {
      const note = String(verifierNote || '').trim();
      if (!note) {
        return NextResponse.json(
          { error: 'Catatan alasan penolakan wajib diisi.' },
          { status: 400 }
        );
      }

      const updated = await prisma.booking.update({
        where: { bookingCode },
        data: {
          status: 'REJECTED',
          verifierNote: note,
          verifiedBy: user.name,
          verifiedAt: new Date(),
        },
        include: { room: true, user: true },
      });
      return NextResponse.json({ booking: updated });
    }

    if (action === 'APPROVE') {
      const approvedCount = await prisma.booking.count({
        where: { status: 'APPROVED' },
      });
      const letterNumber =
        booking.letterNumber || generateLetterNumber(90 + approvedCount, new Date(booking.date + 'T00:00:00'));

      const updated = await prisma.booking.update({
        where: { bookingCode },
        data: {
          status: 'APPROVED',
          letterNumber,
          verifierNote:
            String(verifierNote || '').trim() ||
            `Izin resmi terbit dan slot ruangan terkunci oleh ${user.name}.`,
          verifiedBy: user.name,
          verifiedAt: new Date(),
        },
        include: { room: true, user: true },
      });

      return NextResponse.json({ booking: updated });
    }

    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (err) {
    console.error('Booking PATCH error:', err);
    return NextResponse.json({ error: 'Gagal memproses keputusan.' }, { status: 500 });
  }
}
