import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getDayOfWeekFromDate } from '@/lib/booking-utils';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ roomId: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Silakan login untuk melihat jadwal ruangan.' }, { status: 401 });
    }

    const { roomId } = await context.params;
    const date = request.nextUrl.searchParams.get('date') || '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00`))) {
      return NextResponse.json({ error: 'Tanggal jadwal tidak valid.' }, { status: 400 });
    }

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      select: {
        id: true,
        code: true,
        openingTime: true,
        closingTime: true,
        schedules: {
          where: { dayOfWeek: getDayOfWeekFromDate(date) },
          select: { startTime: true, endTime: true, title: true },
        },
        bookings: {
          where: { date, status: { in: ['PENDING', 'APPROVED'] } },
          select: {
            startTime: true,
            endTime: true,
            purposeTitle: true,
            courseClass: true,
            status: true,
          },
        },
      },
    });

    if (!room) {
      return NextResponse.json({ error: 'Ruangan tidak ditemukan.' }, { status: 404 });
    }

    const events = [
      ...room.schedules.map((schedule) => ({
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        title: room.code === 'MINI-SOCCER-AMIKOM'
          ? schedule.title.replace(/^Terisi\s+/, '')
          : schedule.title,
        label: room.code === 'MINI-SOCCER-AMIKOM' ? 'Terisi Latihan' : 'Terisi Kuliah',
      })),
      ...room.bookings.map((booking) => ({
        startTime: booking.startTime,
        endTime: booking.endTime,
        title: booking.courseClass || booking.purposeTitle,
        label: booking.status === 'APPROVED' ? 'Pemesanan Disetujui' : 'Pemesanan Menunggu',
      })),
    ].sort((a, b) => a.startTime.localeCompare(b.startTime));

    const freePeriods: Array<{ startTime: string; endTime: string }> = [];
    let cursor = room.openingTime;
    for (const event of events) {
      const eventStart = event.startTime < room.openingTime ? room.openingTime : event.startTime;
      const eventEnd = event.endTime > room.closingTime ? room.closingTime : event.endTime;
      if (eventStart > cursor) freePeriods.push({ startTime: cursor, endTime: eventStart });
      if (eventEnd > cursor) cursor = eventEnd;
    }
    if (cursor < room.closingTime) {
      freePeriods.push({ startTime: cursor, endTime: room.closingTime });
    }

    return NextResponse.json({
      events,
      freePeriods: freePeriods.filter((period) => period.startTime < period.endTime),
      operatingHours: { openingTime: room.openingTime, closingTime: room.closingTime },
    });
  } catch (error) {
    console.error('Room availability GET error:', error);
    return NextResponse.json({ error: 'Gagal memuat jadwal ruangan.' }, { status: 500 });
  }
}
