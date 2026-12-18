import { NextResponse } from 'next/server';
import { getCurrentUser, isVerifierRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { readAttachment } from '@/lib/storage';

export async function GET(
  request: Request,
  context: { params: Promise<{ bookingCode: string; attachmentId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Silakan login untuk mengunduh dokumen.' }, { status: 401 });
    }

    const { bookingCode, attachmentId } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { bookingCode },
      include: { attachments: { where: { id: attachmentId } } },
    });
    if (!booking || booking.attachments.length === 0) {
      return NextResponse.json({ error: 'Lampiran tidak ditemukan.' }, { status: 404 });
    }

    const canRead =
      booking.userId === user.id ||
      (isVerifierRole(user.role) && user.unit === booking.authority);
    if (!canRead) {
      return NextResponse.json({ error: 'Anda tidak berwenang mengakses dokumen ini.' }, { status: 403 });
    }

    const attachment = booking.attachments[0];
    const file = await readAttachment(attachment.storageKey);
    if (!file) {
      return NextResponse.json({ error: 'Berkas tidak tersedia di penyimpanan.' }, { status: 404 });
    }

    const download = new URL(request.url).searchParams.get('download') === '1';
    const inline = attachment.mimeType === 'application/pdf' || attachment.mimeType.startsWith('image/');
    const disposition = download || !inline ? 'attachment' : 'inline';
    return new NextResponse(new Uint8Array(file), {
      headers: {
        'Content-Type': attachment.mimeType,
        'Content-Disposition': `${disposition}; filename*=UTF-8''${encodeURIComponent(attachment.fileName)}`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Booking attachment GET error:', error);
    return NextResponse.json({ error: 'Gagal mengunduh dokumen pengajuan.' }, { status: 500 });
  }
}
