import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, isVerifierRole } from '@/lib/auth';
import {
  DOSEN_2SKS_SLOTS,
  generateBookingCode,
  getDayOfWeekFromDate,
  hasTimeOverlap,
  timeToMinutes,
} from '@/lib/booking-utils';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const scope = searchParams.get('scope') || 'mine'; // mine | verifier | all
    const authority = searchParams.get('authority');
    const status = searchParams.get('status');

    const where: Record<string, unknown> = {};

    if (scope === 'mine') {
      if (!user) {
        return NextResponse.json({ error: 'Silakan login untuk melihat riwayat.' }, { status: 401 });
      }
      where.userId = user.id;
    } else if (scope === 'verifier' || scope === 'all') {
      if (!user || !isVerifierRole(user.role) || !user.unit) {
        return NextResponse.json({ error: 'Akses hanya untuk Verifikator Unit.' }, { status: 403 });
      }
      if (authority && authority !== user.unit) {
        return NextResponse.json({ error: 'Anda hanya dapat melihat pengajuan unit sendiri.' }, { status: 403 });
      }
      where.authority = user.unit;
    } else {
      return NextResponse.json({ error: 'Scope pengajuan tidak valid.' }, { status: 400 });
    }

    if (status && status !== 'ALL') {
      where.status = status;
    }

    const bookings = await prisma.booking.findMany({
      where,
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
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ bookings });
  } catch (err) {
    console.error('Bookings GET error:', err);
    return NextResponse.json({ error: 'Gagal memuat data pengajuan.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const storedAttachmentPaths: string[] = [];

  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Silakan login terlebih dahulu menggunakan kredensial kampus.' },
        { status: 401 }
      );
    }

    let body: Record<string, unknown>;
    let uploadedFiles: File[] = [];
    if (req.headers.get('content-type')?.includes('multipart/form-data')) {
      const formData = await req.formData();
      body = {};
      const attachmentValues = [...formData.getAll('attachments'), ...formData.getAll('attachment')];
      uploadedFiles = attachmentValues.filter((value): value is File => typeof value !== 'string');
      if (uploadedFiles.length > 3) {
        return NextResponse.json({ error: 'Maksimal 3 file dapat diunggah.' }, { status: 400 });
      }
      formData.forEach((value, key) => {
        if (key !== 'attachment' && key !== 'attachments' && typeof value === 'string') {
          body[key] = value;
        }
      });
    } else {
      const payload: unknown = await req.json();
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return NextResponse.json({ error: 'Format data pengajuan tidak valid.' }, { status: 400 });
      }
      body = payload as Record<string, unknown>;
    }

    const roomId = typeof body.roomId === 'string' ? body.roomId : '';
    const date = typeof body.date === 'string' ? body.date : '';
    const startTime = typeof body.startTime === 'string' ? body.startTime : '';
    const endTime = typeof body.endTime === 'string' ? body.endTime : '';
    const purposeTitle = typeof body.purposeTitle === 'string' ? body.purposeTitle : '';
    const eventCategory = typeof body.eventCategory === 'string' ? body.eventCategory : '';
    const courseClass = typeof body.courseClass === 'string' ? body.courseClass : '';
    const studyProgramId = typeof body.studyProgramId === 'string' ? body.studyProgramId : '';
    const courseId = typeof body.courseId === 'string' ? body.courseId : '';
    const classSectionId = typeof body.classSectionId === 'string' ? body.classSectionId : '';
    const notes = typeof body.notes === 'string' ? body.notes : '';
    const attachmentNameFromBody =
      typeof body.attachmentName === 'string' ? body.attachmentName : '';

    if (!roomId || !date || !startTime || !endTime || !purposeTitle) {
      return NextResponse.json(
        { error: 'Data pemesanan tidak lengkap (ruangan, tanggal, jam, dan keperluan wajib diisi).' },
        { status: 400 }
      );
    }

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: { schedules: true },
    });

    if (!room) {
      return NextResponse.json({ error: 'Ruangan tidak ditemukan.' }, { status: 404 });
    }

    const isLabStudio = room.category === 'LAB_STUDIO';
    if (isLabStudio && user.role !== 'DOSEN') {
      return NextResponse.json(
        { error: 'Lab & Studio UPT Lab hanya dapat dipesan oleh Dosen.' },
        { status: 403 }
      );
    }

    if (room.isDosenOnly && user.role === 'MAHASISWA') {
      return NextResponse.json(
        { error: 'Akses ditolak: Ruang Meeting hanya dapat dipesan oleh Dosen & Karyawan.' },
        { status: 403 }
      );
    }

    const isDosenAcademicBooking =
      user.role === 'DOSEN' && (room.category === 'KELAS' || isLabStudio);
    const isMiniSoccer = room.code === 'MINI-SOCCER-AMIKOM';

    // Validate time range
    const startMins = timeToMinutes(startTime);
    const endMins = timeToMinutes(endTime);
    if (
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
      endMins <= startMins
    ) {
      return NextResponse.json(
        { error: 'Rentang waktu tidak valid.' },
        { status: 400 }
      );
    }
    if (startMins < timeToMinutes(room.openingTime) || endMins > timeToMinutes(room.closingTime)) {
      return NextResponse.json(
        { error: `Pemesanan hanya dapat dilakukan selama jam operasional ${room.openingTime}–${room.closingTime} WIB.` },
        { status: 400 }
      );
    }
    const durationMinutes = endMins - startMins;
    const participantCount = Number(body.participantCount);
    if (!Number.isInteger(participantCount) || participantCount < 1 || participantCount > room.capacity) {
      return NextResponse.json(
        { error: `Jumlah peserta harus antara 1 dan ${room.capacity}.` },
        { status: 400 }
      );
    }

    // Document & rule checks
    const requiresAttachment =
      isDosenAcademicBooking ||
      (room.category === 'KELAS' && user.role === 'MAHASISWA') ||
      isMiniSoccer;
    let academicBookingData: {
      studyProgramId?: string;
      courseId?: string;
      classSectionId?: string;
    } = {};
    let courseClassLabel: string | null = null;
    if (isDosenAcademicBooking) {
      if (!studyProgramId || !courseId || !classSectionId) {
        return NextResponse.json(
          { error: 'Dosen wajib memilih Prodi, Mata Kuliah, dan Kelas.' },
          { status: 400 }
        );
      }

      const selectedClass = await prisma.courseClass.findUnique({
        where: { id: classSectionId },
        include: {
          offering: {
            include: {
              course: {
                include: { studyProgram: true },
              },
            },
          },
        },
      });
      if (
        !selectedClass ||
        selectedClass.offering.lecturerId !== user.id ||
        selectedClass.offering.course.id !== courseId ||
        selectedClass.offering.course.studyProgramId !== studyProgramId ||
        selectedClass.offering.course.studyProgram.facultyId !== user.facultyId
      ) {
        return NextResponse.json(
          { error: 'Pilihan Prodi, Mata Kuliah, dan Kelas tidak sesuai dengan data pengampuan Anda.' },
          { status: 403 }
        );
      }

      if (
        !DOSEN_2SKS_SLOTS.some(
          (slot) => slot.start === startTime && slot.end === endTime
        )
      ) {
        return NextResponse.json(
          { error: 'Pemesanan Dosen wajib menggunakan slot Template 2 SKS (100 Menit).' },
          { status: 400 }
        );
      }

      courseClassLabel = `${selectedClass.offering.course.code} - ${selectedClass.offering.course.name} • ${selectedClass.offering.course.studyProgram.name} • ${selectedClass.name}`;
      academicBookingData = {
        studyProgramId,
        courseId,
        classSectionId,
      };
    }

    if (room.category === 'KELAS' && user.role === 'MAHASISWA') {
      if (!eventCategory) {
        return NextResponse.json(
          { error: 'Mahasiswa wajib memilih kategori acara resmi organisasi.' },
          { status: 400 }
        );
      }
    }

    if (requiresAttachment && uploadedFiles.length === 0) {
      const applicantLabel = user.role === 'DOSEN' ? 'Materi perkuliahan' : 'Rundown/Proposal acara';
      return NextResponse.json(
        { error: `${applicantLabel} wajib diunggah sebagai file.` },
        { status: 400 }
      );
    }

    for (const uploadedFile of uploadedFiles) {
      const extension = path.extname(uploadedFile.name).toLowerCase();
      if (!['.pdf', '.pptx', '.docx', '.jpg', '.png'].includes(extension)) {
        return NextResponse.json(
          { error: 'Format file harus .pdf, .pptx, .docx, .jpg, atau .png.' },
          { status: 400 }
        );
      }
      if (uploadedFile.size === 0 || uploadedFile.size > 10 * 1024 * 1024) {
        return NextResponse.json(
          { error: 'Ukuran file harus lebih dari 0 dan maksimal 10 MB.' },
          { status: 400 }
        );
      }
    }

    // Conflict Check 1: MockSchedule (Jadwal Kuliah Simulasi)
    const dayOfWeek = getDayOfWeekFromDate(date);
    const mockConflict = room.schedules.find(
      (s) => s.dayOfWeek === dayOfWeek && hasTimeOverlap(startTime, endTime, s.startTime, s.endTime)
    );
    if (mockConflict) {
      return NextResponse.json(
        {
          error: `Bentrok Jadwal Kampus! Ruangan ${room.name} terisi "${mockConflict.title}" (${mockConflict.startTime}–${mockConflict.endTime} WIB).`,
        },
        { status: 409 }
      );
    }

    // Conflict Check 2: Existing PENDING or APPROVED bookings on same room & date
    const existingBookings = await prisma.booking.findMany({
      where: {
        roomId: room.id,
        date,
        status: { in: ['PENDING', 'APPROVED'] },
      },
    });
    const bookingConflict = existingBookings.find((b) =>
      hasTimeOverlap(startTime, endTime, b.startTime, b.endTime)
    );
    if (bookingConflict) {
      return NextResponse.json(
        {
          error: `Bentrok Pemesanan! Slot ${bookingConflict.startTime}–${bookingConflict.endTime} WIB sudah diajukan/terkunci (${bookingConflict.bookingCode}).`,
        },
        { status: 409 }
      );
    }

    // Generate unique booking code
    let bookingCode = generateBookingCode(date);
    while (await prisma.booking.findUnique({ where: { bookingCode } })) {
      bookingCode = generateBookingCode(date);
    }

    const storedAttachments: Array<{
      fileName: string;
      storageKey: string;
      mimeType: string;
      size: number;
    }> = [];
    for (const uploadedFile of uploadedFiles) {
      const extension = path.extname(uploadedFile.name).toLowerCase();
      const filename = `${randomUUID()}${extension}`;
      const uploadDirectory = path.join(process.cwd(), 'storage', 'uploads');
      const filePath = path.join(uploadDirectory, filename);
      await mkdir(uploadDirectory, { recursive: true });
      await writeFile(filePath, Buffer.from(await uploadedFile.arrayBuffer()), { flag: 'wx' });
      storedAttachmentPaths.push(filePath);
      const mimeTypeByExtension: Record<string, string> = {
        '.pdf': 'application/pdf',
        '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.jpg': 'image/jpeg',
        '.png': 'image/png',
      };
      storedAttachments.push({
        fileName: path.basename(uploadedFile.name).replace(/[\r\n"]/g, '_'),
        storageKey: `uploads/${filename}`,
        mimeType: mimeTypeByExtension[extension],
        size: uploadedFile.size,
      });
    }

    let bookingType = 'CUSTOM_UMUM';
    if (isDosenAcademicBooking) bookingType = 'KELAS_PENGGANTI';
    else if (room.category === 'KELAS' && user.role === 'MAHASISWA') bookingType = 'ACARA_MAHASISWA';
    else if (room.category === 'MEETING') bookingType = 'MEETING';

    const booking = await prisma.booking.create({
      data: {
        bookingCode,
        roomId: room.id,
        userId: user.id,
        authority: room.authority,
        bookingType,
        date,
        startTime,
        endTime,
        durationMinutes,
        purposeTitle,
        eventCategory: eventCategory || null,
        courseClass: courseClassLabel || courseClass || null,
        ...academicBookingData,
        participantCount,
        notes: notes || null,
        attachmentName: storedAttachments[0]?.fileName || attachmentNameFromBody || null,
        attachmentUrl: storedAttachments[0]?.storageKey || null,
        attachments: {
          create: storedAttachments,
        },
        status: 'PENDING',
      },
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

    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    for (const storedAttachmentPath of storedAttachmentPaths) {
      try {
        await unlink(storedAttachmentPath);
      } catch (cleanupError) {
        console.error('Booking attachment cleanup error:', cleanupError);
      }
    }
    console.error('Bookings POST error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan pengajuan ruangan.' }, { status: 500 });
  }
}
