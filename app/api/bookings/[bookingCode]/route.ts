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
    if (!user) return NextResponse.json({ error: 'Silakan login terlebih dahulu.' }, { status: 401 });

    const { bookingCode } = await context.params;
    const payload: unknown = await req.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return NextResponse.json({ error: 'Format keputusan tidak valid.' }, { status: 400 });
    }
    const body = payload as Record<string, unknown>;
    const { action, verifierNote } = body;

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

    if (!booking) {
      return NextResponse.json({ error: 'Pengajuan tidak ditemukan.' }, { status: 404 });
    }

    if (action === 'CANCEL') {
      if (booking.userId !== user.id) {
        return NextResponse.json({ error: 'Anda hanya dapat membatalkan pengajuan sendiri.' }, { status: 403 });
      }
      if (booking.status !== 'PENDING' && booking.status !== 'APPROVED') {
        return NextResponse.json({ error: 'Pengajuan ini tidak dapat dibatalkan.' }, { status: 409 });
      }
      const cancelReason = typeof body.cancelReason === 'string' ? body.cancelReason.trim() : '';
      if (!cancelReason) {
        return NextResponse.json({ error: 'Alasan pembatalan wajib diisi.' }, { status: 400 });
      }

      const cancelled = await prisma.booking.updateMany({
        where: { id: booking.id, userId: user.id, status: { in: ['PENDING', 'APPROVED'] } },
        data: {
          status: 'CANCELLED',
          cancelReason,
          cancelledBy: user.name,
          cancelledAt: new Date(),
        },
      });
      if (cancelled.count !== 1) {
        return NextResponse.json({ error: 'Status pengajuan berubah. Muat ulang halaman dan coba lagi.' }, { status: 409 });
      }
      const updated = await prisma.booking.findUniqueOrThrow({
        where: { id: booking.id },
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
      return NextResponse.json({ booking: updated });
    }

    if (!isVerifierRole(user.role)) {
      return NextResponse.json({ error: 'Hanya Verifikator Unit yang berwenang memproses pengajuan.' }, { status: 403 });
    }

    if (user.unit !== booking.authority) {
      return NextResponse.json(
        {
          error: `Wewenang tidak cocok: pengajuan ini berada di bawah unit ${booking.authority}, sedangkan Anda masuk sebagai ${user.unit}.`,
        },
        { status: 403 }
      );
    }

    if (booking.status !== 'PENDING') {
      return NextResponse.json({ error: 'Keputusan hanya dapat diberikan pada pengajuan yang masih menunggu.' }, { status: 409 });
    }

    if (action === 'REJECT') {
      const note = String(verifierNote || '').trim();
      if (!note) {
        return NextResponse.json(
          { error: 'Catatan alasan penolakan wajib diisi.' },
          { status: 400 }
        );
      }

      const updatedCount = await prisma.booking.updateMany({
        where: { id: booking.id, status: 'PENDING' },
        data: {
          status: 'REJECTED',
          verifierNote: note,
          verifiedBy: user.name,
          verifiedAt: new Date(),
        },
      });
      if (updatedCount.count !== 1) {
        return NextResponse.json({ error: 'Pengajuan telah diproses oleh pengguna lain.' }, { status: 409 });
      }
      const updated = await prisma.booking.findUniqueOrThrow({
        where: { id: booking.id },
        include: { room: true, user: { select: { id: true, email: true, name: true, identifier: true, role: true, department: true, phone: true, initials: true } }, attachments: true },
      });
      return NextResponse.json({ booking: updated });
    }

    if (action === 'APPROVE') {
      const approvedCount = await prisma.booking.count({
        where: { status: 'APPROVED' },
      });
      const letterNumber =
        booking.letterNumber || generateLetterNumber(90 + approvedCount, new Date(booking.date + 'T00:00:00'));

      const updatedCount = await prisma.booking.updateMany({
        where: { id: booking.id, status: 'PENDING' },
        data: {
          status: 'APPROVED',
          letterNumber,
          verifierNote:
            String(verifierNote || '').trim() ||
            `Izin resmi terbit dan slot ruangan terkunci oleh ${user.name}.`,
          verifiedBy: user.name,
          verifiedAt: new Date(),
        },
      });
      if (updatedCount.count !== 1) {
        return NextResponse.json({ error: 'Pengajuan telah diproses oleh pengguna lain.' }, { status: 409 });
      }
      const updated = await prisma.booking.findUniqueOrThrow({
        where: { id: booking.id },
        include: { room: true, user: { select: { id: true, email: true, name: true, identifier: true, role: true, department: true, phone: true, initials: true } }, attachments: true },
      });

      return NextResponse.json({ booking: updated });
    }

    return NextResponse.json({ error: 'Aksi tidak valid.' }, { status: 400 });
  } catch (err) {
    console.error('Booking PATCH error:', err);
    return NextResponse.json({ error: 'Gagal memproses keputusan.' }, { status: 500 });
  }
}
