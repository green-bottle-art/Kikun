import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import { prisma } from '@/lib/prisma';
import { formatIndonesianDate } from '@/lib/booking-utils';
import { getAuthorityLabel } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ bookingCode: string }> }
) {
  try {
    const { bookingCode } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { bookingCode },
      include: { room: true, user: true },
    });

    if (!booking) {
      return NextResponse.json({ error: 'Surat izin tidak ditemukan.' }, { status: 404 });
    }

    if (booking.status !== 'APPROVED') {
      return NextResponse.json(
        { error: 'Surat izin resmi hanya tersedia untuk pengajuan yang telah disetujui.' },
        { status: 400 }
      );
    }

    const origin = req.nextUrl.origin;
    const verifyUrl = `${origin}/verify/${booking.bookingCode}`;

    // Generate QR Code PNG buffer
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#4C1D95', light: '#FFFFFF' },
    });
    const qrBase64 = qrDataUrl.split(',')[1];
    const qrBytes = Buffer.from(qrBase64, 'base64');

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const { width, height } = page.getSize();

    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);
    const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const purple = rgb(0.298, 0.114, 0.584); // #4C1D95
    const dark = rgb(0.059, 0.09, 0.165); // #0F172A
    const muted = rgb(0.392, 0.455, 0.545); // #64748B
    const lightBg = rgb(0.973, 0.98, 0.988); // #F8FAFC
    const borderCol = rgb(0.886, 0.91, 0.941); // #E2E8F0

    page.drawRectangle({ x: 0, y: height - 10, width, height: 10, color: purple });

    // Letterhead
    page.drawRectangle({ x: 51, y: height - 73, width: 35, height: 34, borderColor: purple, borderWidth: 2 });
    page.drawRectangle({ x: 59, y: height - 68, width: 7, height: 8, color: purple });
    page.drawRectangle({ x: 71, y: height - 68, width: 7, height: 8, color: purple });
    page.drawRectangle({ x: 63, y: height - 73, width: 10, height: 14, color: purple });
    page.drawText('YAYASAN AMIKOM YOGYAKARTA', { x: 104, y: height - 44, size: 8.5, font: fontRegular, color: dark });
    page.drawText('UNIVERSITAS AMIKOM YOGYAKARTA', { x: 104, y: height - 59, size: 14, font: fontBold, color: purple });
    page.drawText('Bagian Rumah Tangga & Sarana Prasarana | Portal Layanan Kikun', { x: 104, y: height - 74, size: 8, font: fontRegular, color: dark });
    page.drawText('Jl. Ring Road Utara, Condong Catur, Sleman, Yogyakarta | Telp. (0274) 884201', { x: 104, y: height - 87, size: 7.5, font: fontRegular, color: muted });
    page.drawLine({ start: { x: 50, y: height - 101 }, end: { x: width - 50, y: height - 101 }, thickness: 2, color: purple });
    page.drawLine({ start: { x: 50, y: height - 105 }, end: { x: width - 50, y: height - 105 }, thickness: 0.7, color: purple });

    const title = 'SURAT PENGESAHAN PEMINJAMAN FASILITAS';
    const titleSize = 12;
    const titleWidth = fontBold.widthOfTextAtSize(title, titleSize);
    page.drawText(title, { x: (width - titleWidth) / 2, y: height - 137, size: titleSize, font: fontBold, color: dark });
    page.drawLine({ start: { x: (width - titleWidth) / 2, y: height - 140 }, end: { x: (width + titleWidth) / 2, y: height - 140 }, thickness: 1.5, color: dark });
    const sequence = booking.letterNumber?.split('/')[0] || '089';
    page.drawText(`Nomor: ${sequence}/KIKUN-AMK/${booking.authority}/XI/2026`, { x: 50, y: height - 158, size: 9, font: fontMono, color: purple });

    const rows: Array<[string, string]> = [
      ['Nama Pemohon', `${booking.user.name} (${booking.user.role})`],
      [booking.user.role === 'DOSEN' ? 'NIDN / Fakultas' : 'NIM / Program Studi', `${booking.user.identifier} / ${booking.user.department}`],
      ['Kontak Penanggung Jawab', booking.user.phone || '-'],
      ['Fasilitas / Ruangan', `${booking.room.name} - ${booking.room.building}${booking.room.floor > 0 ? `, Lantai ${booking.room.floor}` : ', Area Outdoor'}`],
      ['Nama Kegiatan', booking.purposeTitle],
      ['Hari, Tanggal & Waktu', `${formatIndonesianDate(booking.date)}, ${booking.startTime}-${booking.endTime} WIB`],
      ['Unit Penyetuju', getAuthorityLabel(booking.authority)],
    ];
    const tableTop = height - 180;
    const tableBottom = tableTop - 7 * 35 - 12;
    page.drawRectangle({ x: 50, y: tableBottom, width: width - 100, height: tableTop - tableBottom, color: lightBg, borderColor: borderCol, borderWidth: 1 });
    let cursorY = tableTop - 25;
    for (const [label, value] of rows) {
      page.drawText(label, { x: 64, y: cursorY, size: 8.5, font: fontRegular, color: muted });
      page.drawText(':', { x: 190, y: cursorY, size: 8.5, font: fontRegular, color: muted });
      const safeValue = value.length > 62 ? `${value.slice(0, 59)}...` : value;
      page.drawText(safeValue, { x: 204, y: cursorY, size: 8.5, font: fontBold, color: dark });
      page.drawLine({ start: { x: 64, y: cursorY - 11 }, end: { x: width - 64, y: cursorY - 11 }, thickness: 0.45, color: borderCol });
      cursorY -= 35;
    }

    const qrImage = await pdfDoc.embedPng(qrBytes);
    const qrY = 250;
    page.drawRectangle({ x: 50, y: qrY, width: 235, height: 128, borderColor: borderCol, borderWidth: 1 });
    page.drawImage(qrImage, { x: 62, y: qrY + 16, width: 96, height: 96 });
    page.drawText('DOKUMEN SAH ELEKTRONIK (TTE)', { x: 168, y: qrY + 94, size: 8, font: fontBold, color: purple });
    page.drawText(`ID Booking: ${booking.bookingCode}`, { x: 168, y: qrY + 73, size: 7.5, font: fontMono, color: dark });
    page.drawText(`Tanggal: ${formatIndonesianDate(booking.date)}`, { x: 168, y: qrY + 57, size: 7, font: fontRegular, color: muted });
    page.drawText('Pindai QR untuk verifikasi dokumen.', { x: 168, y: qrY + 39, size: 7, font: fontRegular, color: muted });

    const signatureHash = createHash('sha256')
      .update(`${booking.bookingCode}|${booking.verifiedAt?.toISOString() || ''}`)
      .digest('hex')
      .toUpperCase();
    page.drawText(`Yogyakarta, ${formatIndonesianDate(booking.verifiedAt?.toISOString().slice(0, 10) || booking.date)}`, { x: 330, y: qrY + 110, size: 8, font: fontRegular, color: dark });
    page.drawText('Kepala Bagian Rumah Tangga & Sarpras,', { x: 330, y: qrY + 95, size: 7.5, font: fontRegular, color: dark });
    page.drawEllipse({ x: 420, y: qrY + 60, xScale: 25, yScale: 25, borderColor: purple, borderWidth: 1.5 });
    page.drawText('AMIKOM', { x: 401, y: qrY + 60, size: 6.5, font: fontBold, color: purple });
    page.drawText('Hendra Wijaya', { x: 372, y: qrY + 36, size: 11, font: fontItalic, color: purple });
    page.drawText('Drs. Hendra Wijaya, M.Kom.', { x: 330, y: qrY + 20, size: 8, font: fontBold, color: dark });
    page.drawText(`NIK. 198.382.118 | TTE: SHA256-${signatureHash.slice(0, 16)}`, { x: 330, y: qrY + 7, size: 6.5, font: fontMono, color: muted });
    page.drawText(`Verifikasi: ${verifyUrl}`, { x: 50, y: 223, size: 6.5, font: fontMono, color: muted });

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Surat-Izin-${booking.bookingCode}.pdf"`,
      },
    });
  } catch (err) {
    console.error('PDF generation error:', err);
    return NextResponse.json({ error: 'Gagal membuat dokumen PDF.' }, { status: 500 });
  }
}
