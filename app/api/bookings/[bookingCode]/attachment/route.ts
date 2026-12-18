import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, isVerifierRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { readAttachment } from '@/lib/storage';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ bookingCode: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Silakan login untuk mengunduh dokumen.' }, { status: 401 });
    }

    const { bookingCode } = await context.params;
    const booking = await prisma.booking.findUnique({ where: { bookingCode } });
    if (!booking) {
      return NextResponse.json({ error: 'Pengajuan tidak ditemukan.' }, { status: 404 });
    }

    const canRead =
      booking.userId === user.id ||
      (isVerifierRole(user.role) && user.unit === booking.authority);
    if (!canRead) {
      return NextResponse.json({ error: 'Anda tidak berwenang mengakses dokumen ini.' }, { status: 403 });
    }

    const attachmentKey = booking.attachmentUrl;
    if (!attachmentKey || !booking.attachmentName) {
      return NextResponse.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
    }

    const file = await readAttachment(attachmentKey);
    if (!file) {
      return NextResponse.json({ error: 'Berkas tidak tersedia di penyimpanan.' }, { status: 404 });
    }

    const filename = attachmentKey.startsWith('blob:')
      ? path.basename(new URL(attachmentKey.slice(5)).pathname)
      : path.basename(attachmentKey);
    const extension = path.extname(filename).toLowerCase();
    const contentType =
      extension === '.pdf'
        ? 'application/pdf'
        : extension === '.pptx'
        ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    return new NextResponse(new Uint8Array(file), {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(booking.attachmentName)}`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (err) {
    console.error('Booking attachment GET error:', err);
    return NextResponse.json({ error: 'Gagal mengunduh dokumen pengajuan.' }, { status: 500 });
  }
}
