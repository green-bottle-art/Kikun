import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { getDayOfWeekFromDate, hasTimeOverlap } from '@/lib/booking-utils';
import {
  FACILITY_FILTER_OPTIONS,
  hasFacility,
  type FacilityItem,
} from '@/lib/facilities';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const isMahasiswa = user?.role === 'MAHASISWA';
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || '2026-11-30';
    const startTime = searchParams.get('startTime') || '08:00';
    const endTime = searchParams.get('endTime') || '10:00';
    const category = searchParams.get('category') || 'ALL';
    const building = searchParams.get('building') || 'ALL';
    const floor = searchParams.get('floor') || 'ALL';
    const capacityPreset = searchParams.get('capacity') || 'ALL';
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const availableOnly = searchParams.get('availableOnly') === 'true';
    const requestedFacilities = searchParams.getAll('facility');
    const selectedFacilities = FACILITY_FILTER_OPTIONS.filter((facility) =>
      requestedFacilities.includes(facility)
    );

    if (
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
      endTime <= startTime
    ) {
      return NextResponse.json(
        { error: 'Rentang jam tidak valid. Jam selesai harus lebih besar dari jam mulai.' },
        { status: 400 }
      );
    }

    const dayOfWeek = getDayOfWeekFromDate(date);

    const rooms = await prisma.room.findMany({
      include: {
        schedules: {
          where: { dayOfWeek },
        },
        bookings: {
          where: {
            date,
            status: { in: ['PENDING', 'APPROVED'] },
          },
        },
      },
      orderBy: [{ category: 'asc' }, { code: 'asc' }],
    });

    const visibleRooms = rooms.filter((room) =>
      !isMahasiswa || (room.category !== 'LAB_STUDIO' && !room.isDosenOnly)
    );

    const enriched = visibleRooms.map((room) => {
      const mockConflict = room.schedules.find((s) =>
        hasTimeOverlap(startTime, endTime, s.startTime, s.endTime)
      );
      const bookingConflict = room.bookings.find((b) =>
        hasTimeOverlap(startTime, endTime, b.startTime, b.endTime)
      );
      const isAvailable = !mockConflict && !bookingConflict;
      const conflictReason = mockConflict
        ? `${mockConflict.startTime}–${mockConflict.endTime} ${mockConflict.title}`
        : bookingConflict
        ? `${bookingConflict.startTime}–${bookingConflict.endTime} (${bookingConflict.status})`
        : null;

      return {
        id: room.id,
        code: room.code,
        name: room.name,
        category: room.category,
        subCategory: room.subCategory,
        authority: room.authority,
        building: room.building,
        floor: room.floor,
        capacity: room.capacity,
        areaSqm: room.areaSqm,
        facilities: JSON.parse(room.facilitiesJson || '[]') as FacilityItem[],
        isDosenOnly: room.isDosenOnly || room.category === 'LAB_STUDIO',
        isAvailable,
        conflictReason,
      };
    });

    const filtered = enriched.filter((r) => {
      if (category !== 'ALL') {
        if (category === 'FASILITAS_UMUM') {
          if (r.category !== 'FASILITAS_UMUM' && r.category !== 'MEETING') return false;
        } else if (r.category !== category) {
          return false;
        }
      }
      if (building !== 'ALL' && r.building !== building) return false;
      if (floor !== 'ALL' && String(r.floor) !== floor) return false;
      if (availableOnly && !r.isAvailable) return false;
      if (selectedFacilities.some((facility) => !hasFacility(r.facilities, facility))) {
        return false;
      }

      if (capacityPreset === 'small' && (r.capacity < 15 || r.capacity > 30)) return false;
      if (capacityPreset === 'medium' && (r.capacity < 31 || r.capacity > 50)) return false;
      if (capacityPreset === 'large' && r.capacity < 51) return false;

      if (search) {
        const facText = (r.facilities as Array<{ label: string }>)
          .map((f) => f.label.toLowerCase())
          .join(' ');
        const match =
          r.code.toLowerCase().includes(search) ||
          r.name.toLowerCase().includes(search) ||
          r.building.toLowerCase().includes(search) ||
          r.subCategory.toLowerCase().includes(search) ||
          facText.includes(search);
        if (!match) return false;
      }

      return true;
    });

    return NextResponse.json({
      totalAll: enriched.length,
      counts: {
        ALL: enriched.length,
        KELAS: enriched.filter((r) => r.category === 'KELAS').length,
        LAB_STUDIO: enriched.filter((r) => r.category === 'LAB_STUDIO').length,
        FASILITAS_UMUM: enriched.filter((r) => r.category === 'FASILITAS_UMUM').length +
          enriched.filter((r) => r.category === 'MEETING').length,
      },
      rooms: filtered,
    });
  } catch (err) {
    console.error('Rooms GET error:', err);
    return NextResponse.json({ error: 'Gagal memuat data ruangan.' }, { status: 500 });
  }
}
