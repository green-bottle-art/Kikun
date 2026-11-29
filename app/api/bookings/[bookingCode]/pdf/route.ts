import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import { prisma } from '@/lib/prisma';
import { formatDuration, formatIndonesianDate } from '@/lib/booking-utils';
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

    const purple = rgb(0.298, 0.114, 0.584); // #4C1D95
    const dark = rgb(0.059, 0.09, 0.165); // #0F172A
    const muted = rgb(0.392, 0.455, 0.545); // #64748B
    const lightBg = rgb(0.973, 0.98, 0.988); // #F8FAFC
    const mintText = rgb(0.024, 0.373, 0.275); // #065F46
    const mintBg = rgb(0.925, 0.992, 0.961); // #ECFDF5
    const borderCol = rgb(0.886, 0.91, 0.941); // #E2E8F0

    // Top Purple Accent Bar
    page.drawRectangle({
      x: 0,
      y: height - 12,
      width,
      height: 12,
      color: purple,
    });

    const logoY = height - 56;
    const kikunWidth = fontBold.widthOfTextAtSize('Kikun', 24);
    page.drawText('Kikun', {
      x: 50,
      y: logoY,
      size: 24,
      font: fontBold,
      color: dark,
    });
    const amikomWidth = fontBold.widthOfTextAtSize('AMIKOM', 11) + 16;
    const amikomX = 50 + kikunWidth + 10;
    page.drawRectangle({
      x: amikomX,
      y: logoY + 1,
      width: amikomWidth,
      height: 22,
      color: purple,
    });
    page.drawText('AMIKOM', {
      x: amikomX + 8,
      y: logoY + 7,
      size: 11,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    const dividerX = amikomX + amikomWidth + 18;
    page.drawLine({
      start: { x: dividerX, y: logoY },
      end: { x: dividerX, y: logoY + 24 },
      thickness: 1,
      color: borderCol,
    });
    page.drawText('Smart Scheduling', {
      x: dividerX + 12,
      y: logoY + 5,
      size: 14,
      font: fontRegular,
      color: muted,
    });

    // Official University Header (Kop Surat)
    page.drawText('UNIVERSITAS AMIKOM YOGYAKARTA', {
      x: 50,
      y: height - 83,
      size: 10,
      font: fontBold,
      color: purple,
    });
    page.drawText('SISTEM PEMINJAMAN RUANGAN & FASILITAS KAMPUS TERPADU', {
      x: 50,
      y: height - 97,
      size: 8.5,
      font: fontBold,
      color: dark,
    });
    page.drawText(
      'Jl. Ring Road Utara, Condong Catur, Sleman, Yogyakarta • Telp. (0274) 884201',
      {
        x: 50,
        y: height - 110,
        size: 8,
        font: fontRegular,
        color: muted,
      }
    );

    // Divider line
    page.drawLine({
      start: { x: 50, y: height - 119 },
      end: { x: width - 50, y: height - 119 },
      thickness: 2,
      color: purple,
    });

    // Title
    page.drawText('SURAT IZIN PENGGUNAAN RUANGAN KAMPUS', {
      x: 50,
      y: height - 151,
      size: 13.5,
      font: fontBold,
      color: dark,
    });
    page.drawText(`Nomor Surat : ${booking.letterNumber || '-'}`, {
      x: 50,
      y: height - 171,
      size: 10,
      font: fontMono,
      color: purple,
    });
    page.drawText(`Kode Booking: ${booking.bookingCode}`, {
      x: 50,
      y: height - 186,
      size: 10,
      font: fontMono,
      color: dark,
    });

    // Status Badge
    page.drawRectangle({
      x: width - 205,
      y: height - 185,
      width: 155,
      height: 24,
      color: mintBg,
      borderColor: mintText,
      borderWidth: 1,
    });
    page.drawText('DISETUJUI & TERKUNCI', {
      x: width - 191,
      y: height - 160,
      size: 9,
      font: fontBold,
      color: mintText,
    });

    // Details Box
    const boxTop = height - 212;
    const boxHeight = 310;
    page.drawRectangle({
      x: 50,
      y: boxTop - boxHeight,
      width: width - 100,
      height: boxHeight,
      color: lightBg,
      borderColor: borderCol,
      borderWidth: 1,
    });

    const rows: Array<[string, string]> = [
      ['Nama Pemohon', `${booking.user.name} (${booking.user.role})`],
      ['NIM / NIK', booking.user.identifier],
      ['Program Studi / Unit', booking.user.department],
      ['Ruangan Dipinjam', `${booking.room.name} (${booking.room.building}, Lt. ${booking.room.floor})`],
      ['Kapasitas / Luas', `${booking.room.capacity} Kursi • ${booking.room.areaSqm} m2`],
      ['Tanggal Peminjaman', formatIndonesianDate(booking.date)],
      [
        'Waktu & Durasi',
        `${booking.startTime} - ${booking.endTime} WIB (${formatDuration(booking.durationMinutes)})`,
      ],
      ['Keperluan / Agenda', booking.purposeTitle],
      ['Kelas / Kategori', booking.courseClass || booking.eventCategory || '-'],
      ['Unit Persetujuan', getAuthorityLabel(booking.authority)],
      ['Diverifikasi Oleh', booking.verifiedBy || 'Admin Unit'],
      ['Catatan Verifikator', booking.verifierNote || '-'],
    ];

    let cursorY = boxTop - 26;
    for (const [label, value] of rows) {
      page.drawText(label, {
        x: 68,
        y: cursorY,
        size: 9.5,
        font: fontRegular,
        color: muted,
      });
      page.drawText(':', {
        x: 195,
        y: cursorY,
        size: 9.5,
        font: fontRegular,
        color: muted,
      });
      const safeVal = value.length > 56 ? value.slice(0, 53) + '...' : value;
      page.drawText(safeVal, {
        x: 208,
        y: cursorY,
        size: 9.5,
        font: fontBold,
        color: dark,
      });
      cursorY -= 24;
    }

    // QR Code Verification Section
    const qrImage = await pdfDoc.embedPng(qrBytes);
    const qrY = boxTop - boxHeight - 165;

    page.drawRectangle({
      x: 50,
      y: qrY,
      width: width - 100,
      height: 140,
      borderColor: borderCol,
      borderWidth: 1,
    });

    page.drawImage(qrImage, {
      x: 68,
      y: qrY + 15,
      width: 110,
      height: 110,
    });

    page.drawText('VALIDASI KEASLIAN DOKUMEN (QR CODE)', {
      x: 196,
      y: qrY + 105,
      size: 10.5,
      font: fontBold,
      color: purple,
    });
    page.drawText(
      'Pindai QR Code di samping untuk memverifikasi status izin ruangan secara real-time',
      {
        x: 196,
        y: qrY + 86,
        size: 9,
        font: fontRegular,
        color: dark,
      }
    );
    page.drawText('melalui portal resmi Kikun Universitas AMIKOM Yogyakarta.', {
      x: 196,
      y: qrY + 72,
      size: 9,
      font: fontRegular,
      color: dark,
    });
    page.drawText(`URL Verifikasi: ${verifyUrl}`, {
      x: 196,
      y: qrY + 46,
      size: 8.5,
      font: fontMono,
      color: muted,
    });
    page.drawText('Dokumen ini diterbitkan secara elektronik dan sah tanpa tanda tangan basah.', {
      x: 196,
      y: qrY + 24,
      size: 8,
      font: fontRegular,
      color: muted,
    });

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
