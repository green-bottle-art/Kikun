//import { PrismaClient } from '@prisma/client';
import { prisma } from "../lib/prisma.ts";
import * as XLSX from 'xlsx';
import * as path from 'path';
import { hashPassword } from '../lib/password';

//const prisma = new PrismaClient();

function parseArea(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/m2/gi, '').replace(',', '.').trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }
  return 0;
}

function parseIntSafe(val: unknown, fallback = 0): number {
  if (typeof val === 'number') return Math.round(val);
  if (typeof val === 'string') {
    const num = parseInt(val.trim(), 10);
    return isNaN(num) ? fallback : num;
  }
  return fallback;
}

function parseRomanUnit(code: string): string {
  const prefix = code.split('.')[0]?.trim();
  const map: Record<string, string> = {
    III: 'Unit III',
    IV: 'Unit IV',
    V: 'Unit V',
    VI: 'Unit VI',
    VII: 'Unit VII',
    II: 'Unit II',
  };
  return map[prefix] || 'Unit Utama';
}

function parseFloorFromCode(code: string): number {
  const parts = code.split('.');
  if (parts.length >= 2) {
    const f = parseInt(parts[1], 10);
    if (!isNaN(f)) return f;
  }
  return 1;
}

async function main() {
  console.log('Clearing existing data...');
  await prisma.booking.deleteMany();
  await prisma.mockSchedule.deleteMany();
  await prisma.room.deleteMany();
  await prisma.courseClass.deleteMany();
  await prisma.courseOffering.deleteMany();
  await prisma.course.deleteMany();
  await prisma.studyProgram.deleteMany();
  await prisma.user.deleteMany();
  await prisma.faculty.deleteMany();

  const faculties = [
    { id: 'FIK', code: 'FIK', name: 'Fakultas Ilmu Komputer' },
    { id: 'FES', code: 'FES', name: 'Fakultas Ekonomi dan Sosial' },
    { id: 'FST', code: 'FST', name: 'Fakultas Sains dan Teknologi' },
  ];
  await prisma.faculty.createMany({ data: faculties });

  const studyPrograms = [
    { id: 'IF-S1', code: 'IF-S1', name: 'S1 Informatika', facultyId: 'FIK' },
    { id: 'MI-D3', code: 'MI-D3', name: 'D3 Manajemen Informatika', facultyId: 'FIK' },
    { id: 'SI-S1', code: 'SI-S1', name: 'S1 Sistem Informasi', facultyId: 'FIK' },
    { id: 'TI-S1', code: 'TI-S1', name: 'S1 Teknologi Informasi', facultyId: 'FIK' },
    { id: 'TK-S1', code: 'TK-S1', name: 'S1 Teknik Komputer', facultyId: 'FIK' },
    { id: 'AK-S1', code: 'AK-S1', name: 'S1 Akuntansi', facultyId: 'FES' },
    { id: 'MN-S1', code: 'MN-S1', name: 'S1 Manajemen', facultyId: 'FES' },
    { id: 'IK-S1', code: 'IK-S1', name: 'S1 Ilmu Komunikasi', facultyId: 'FES' },
    { id: 'AR-S1', code: 'AR-S1', name: 'S1 Arsitektur', facultyId: 'FST' },
    { id: 'GE-S1', code: 'GE-S1', name: 'S1 Geografi', facultyId: 'FST' },
  ];
  await prisma.studyProgram.createMany({ data: studyPrograms });

  console.log('Seeding 10 simulation accounts...');
  const accountDefinitions = [
    { email: 'budi.santoso45@dosen.amikom.ac.id', identifier: '190302415', password: 'simulasi-amikom-2069', name: 'Budi Santoso', role: 'DOSEN', department: 'Fakultas Ilmu Komputer', facultyId: 'FIK', initials: 'BS', phone: '0813-9876-5432' },
    { email: 'sumi.san57@dosen.amikom.ac.id', identifier: '193352642', password: 'simulasi-amikom-2069', name: 'Sumi Santika', role: 'DOSEN', department: 'Fakultas Ilmu Komputer', facultyId: 'FIK', initials: 'SS', phone: '0813-9876-5433' },
    { email: 'm.fitra387@students.amikom.ac.id', identifier: '25.02.1292', password: 'simulasi-amikom-2067', name: 'Muhammad Fitra Anom Sulistyo', role: 'MAHASISWA', department: 'D3 Manajemen Informatika', facultyId: null, initials: 'MF', phone: '0812-3456-7890' },
    { email: 't.cahyo67@students.amikom.ac.id', identifier: '24.02.1256', password: 'simulasi-amikom-2062', name: 'Tino Cahyono Judika', role: 'MAHASISWA', department: 'S1 Informatika', facultyId: null, initials: 'TC', phone: '0812-3456-7891' },
    { email: 'simon.ahmad67@amikom.ac.id', identifier: '190302676', password: 'simulasi-amikom-2025', name: 'Simon Ahmad Rafli', role: 'ADMIN_DAAK', unit: 'DAAK', department: 'Direktorat Administrasi Akademik & Kemahasiswaan', initials: 'SA', phone: '0274-884201' },
    { email: 'mai.munah56@amikom.ac.id', identifier: '192322374', password: 'simulasi-amikom-2029', name: 'Mai Maimunah', role: 'ADMIN_DAAK', unit: 'DAAK', department: 'Direktorat Administrasi Akademik & Kemahasiswaan', initials: 'MM', phone: '0274-884204' },
    { email: 'rika.takarada67@amikom.ac.id', identifier: '160203275', password: 'simulasi-amikom-2026', name: 'Rika Takarada', role: 'ADMIN_UPT_LAB', unit: 'UPT_LAB', department: 'UPT Laboratorium Komputer & Studio', initials: 'RT', phone: '0274-884202' },
    { email: 'rumi.rejo87@amikom.ac.id', identifier: '132224215', password: 'simulasi-amikom-2087', name: 'Rumi Rejodan', role: 'ADMIN_UPT_LAB', unit: 'UPT_LAB', department: 'UPT Laboratorium Komputer & Studio', initials: 'RR', phone: '0274-884205' },
    { email: 'santoso.cahyono67@amikom.ac.id', identifier: '193726172', password: 'simulasi-amikom-2027', name: 'Santoso Cahyono Reza', role: 'ADMIN_REKTORAT', unit: 'REKTORAT', department: 'Sekretariat Rektorat & Umum', initials: 'SC', phone: '0274-884203' },
    { email: 'santika.cahaya68@amikom.ac.id', identifier: '195336275', password: 'simulasi-amikom-2056', name: 'Santika Cahaya Menari', role: 'ADMIN_REKTORAT', unit: 'REKTORAT', department: 'Sekretariat Rektorat & Umum', initials: 'SC', phone: '0274-884206' },
  ];
  const users = [];
  for (const account of accountDefinitions) {
    const { password, ...userData } = account;
    users.push(await prisma.user.create({
      data: { ...userData, passwordHash: hashPassword(password), unit: 'unit' in account ? account.unit : null },
    }));
  }
  const mahasiswa = users.find((user) => user.identifier === '25.02.1292');
  const dosen = users.find((user) => user.identifier === '190302415');
  const dosenKedua = users.find((user) => user.identifier === '193352642');
  if (!mahasiswa || !dosen || !dosenKedua) throw new Error('Akun simulasi wajib tidak berhasil dibuat.');

  const courses = [
    { code: 'IF101', name: 'Algoritma dan Pemrograman', studyProgramId: 'IF-S1' },
    { code: 'IF204', name: 'Struktur Data', studyProgramId: 'IF-S1' },
    { code: 'MI201', name: 'Basis Data', studyProgramId: 'MI-D3' },
    { code: 'MI214', name: 'Pemrograman Web Lanjut', studyProgramId: 'MI-D3' },
    { code: 'SI102', name: 'Sistem Basis Data', studyProgramId: 'SI-S1' },
    { code: 'SI205', name: 'Analisis dan Perancangan Sistem', studyProgramId: 'SI-S1' },
    { code: 'TI205', name: 'Jaringan Komputer', studyProgramId: 'TI-S1' },
    { code: 'TI210', name: 'Keamanan Informasi', studyProgramId: 'TI-S1' },
    { code: 'TK201', name: 'Sistem Operasi', studyProgramId: 'TK-S1' },
    { code: 'TK215', name: 'Arsitektur Komputer', studyProgramId: 'TK-S1' },
    { code: 'AK101', name: 'Pengantar Akuntansi', studyProgramId: 'AK-S1' },
    { code: 'MN101', name: 'Pengantar Manajemen', studyProgramId: 'MN-S1' },
    { code: 'IK101', name: 'Dasar-Dasar Ilmu Komunikasi', studyProgramId: 'IK-S1' },
    { code: 'AR101', name: 'Pengantar Arsitektur', studyProgramId: 'AR-S1' },
    { code: 'GE101', name: 'Pengantar Geografi', studyProgramId: 'GE-S1' },
  ];
  await prisma.course.createMany({ data: courses });

  const taughtCourseCodes = courses
    .filter((course) => course.studyProgramId.startsWith('IF-') ||
      ['MI-D3', 'SI-S1', 'TI-S1', 'TK-S1'].includes(course.studyProgramId))
    .map((course) => course.code);
  for (const lecturer of [dosen, dosenKedua]) {
    for (const courseCode of taughtCourseCodes) {
      const course = await prisma.course.findUniqueOrThrow({ where: { code: courseCode } });
      await prisma.courseOffering.create({
        data: {
          courseId: course.id,
          lecturerId: lecturer.id,
          classes: {
            create: ['Kelas 01 (A)', 'Kelas 02 (B)', 'Kelas 03 (C)'].map((name) => ({ name })),
          },
        },
      });
    }
  }

  // Read Excel Workbook
  const excelPath = path.join(process.cwd(), 'Data Ruang dan Alat.xlsx');
  const wb = XLSX.readFile(excelPath);

  const roomsToCreate: Array<{
    code: string;
    name: string;
    category: string;
    subCategory: string;
    authority: string;
    building: string;
    floor: number;
    capacity: number;
    areaSqm: number;
    facilitiesJson: string;
    isDosenOnly: boolean;
    openingTime?: string;
    closingTime?: string;
    imageUrl?: string;
  }> = [];

  // 1. Parse 52 Ruang Kelas from "Ruang Kelas" sheet
  const rkRows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['Ruang Kelas'], {
    header: 1,
    defval: '',
  });
  for (let i = 2; i < rkRows.length; i++) {
    const r = rkRows[i];
    if (typeof r[0] !== 'number' || !r[1]) continue;
    const code = String(r[1]).trim();
    const capacity = parseIntSafe(r[2], 60);
    const facilities: Array<{ label: string; count: number }> = [];
    const facilityCols: Array<[number, string]> = [
      [3, 'Kursi Mahasiswa'],
      [4, 'Meja'],
      [5, 'Kursi Dosen'],
      [6, 'Papan Tulis Spidol'],
      [7, 'AC'],
      [8, 'LCD Projector'],
      [9, 'Screen Viewer'],
      [10, 'LCD Monitor'],
      [11, 'Komputer'],
      [12, 'Mixer & Mic'],
      [13, 'Amplifier'],
      [14, 'Speaker'],
      [15, 'CCTV'],
    ];
    for (const [colIdx, label] of facilityCols) {
      const qty = parseIntSafe(r[colIdx], 0);
      if (qty > 0) facilities.push({ label, count: qty });
    }
    const areaSqm = parseArea(r[16]) || 60;
    roomsToCreate.push({
      code,
      name: `Ruang Kelas ${code}`,
      category: 'KELAS',
      subCategory: 'Ruang Kelas Reguler',
      authority: 'DAAK',
      building: parseRomanUnit(code),
      floor: parseFloorFromCode(code),
      capacity,
      areaSqm,
      facilitiesJson: JSON.stringify(facilities),
      isDosenOnly: false,
    });
  }

  // 2. Parse 29 Laboratorium & Studio (19 Lab PC + 6 Studio + 4 Named Labs/Studios)
  const labPcCodes = [
    'Lab. L.2.2.1',
    'Lab. L.2.3.3',
    'Lab. L.2.4.1',
    'Lab. L.2.4.2',
    'Lab. L.2.4.3',
    'Lab. L.2.4.4',
    'Lab. L.2.4.5',
    'Lab. L.2.4.6',
    'Lab. L.6.2.1',
    'Lab. L.7.3.1',
    'Lab. L.7.3.2',
    'Lab. L.7.3.3',
    'Lab. L.7.4.1',
    'Lab. L.7.4.2',
    'Lab. L.7.5.1',
    'Lab. L.7.5.2',
    'Lab. L.7.5.3',
    'Lab. L.7.6.1',
    'Lab. L.7.6.2',
  ];

  for (const code of labPcCodes) {
    const numPart = code.replace('Lab. L.', '');
    const segs = numPart.split('.');
    const floor = parseInt(segs[0] || '2', 10) || 2;
    const building = floor === 2 ? 'Unit II' : floor === 6 ? 'Unit VI' : 'Unit VII';
    roomsToCreate.push({
      code,
      name: code,
      category: 'LAB_STUDIO',
      subCategory: 'Laboratorium PC',
      authority: 'UPT_LAB',
      building,
      floor,
      capacity: 40,
      areaSqm: 72,
      facilitiesJson: JSON.stringify([
        { label: 'PC Workstation', count: 40 },
        { label: 'PC Instruktur', count: 1 },
        { label: 'LCD Projector', count: 1 },
        { label: 'Screen Viewer', count: 1 },
        { label: 'AC', count: 2 },
        { label: 'Papan Tulis Spidol', count: 1 },
        { label: 'Switch & LAN Gigabit', count: 1 },
      ]),
      isDosenOnly: false,
    });
  }

  const studios = [
    { code: 'S.2.0.1', name: 'Studio Arsitektur 1 (S.2.0.1)', building: 'Unit II', floor: 2, cap: 36 },
    { code: 'S.2.3.1', name: 'Studio Broadcasting 1 (S.2.3.1)', building: 'Unit II', floor: 2, cap: 25 },
    { code: 'S.2.3.2', name: 'Studio Broadcasting 2 (S.2.3.2)', building: 'Unit II', floor: 2, cap: 25 },
    { code: 'S.4.4.1', name: 'Studio PWK (S.4.4.1)', building: 'Unit IV', floor: 4, cap: 36 },
    { code: 'S.4.4.2', name: 'Studio Arsitektur 2 (S.4.4.2)', building: 'Unit IV', floor: 4, cap: 36 },
    { code: 'S.7.6.3', name: 'Studio Motion Capture (S.7.6.3)', building: 'Unit VII', floor: 7, cap: 20 },
  ];

  for (const st of studios) {
    roomsToCreate.push({
      code: st.code,
      name: st.name,
      category: 'LAB_STUDIO',
      subCategory: 'Studio',
      authority: 'UPT_LAB',
      building: st.building,
      floor: st.floor,
      capacity: st.cap,
      areaSqm: 84,
      facilitiesJson: JSON.stringify([
        { label: 'Perangkat Studio Khusus', count: 1 },
        { label: 'Kursi Kerja', count: st.cap },
        { label: 'AC', count: 2 },
        { label: 'LCD Projector', count: 1 },
        { label: 'Audio System', count: 1 },
      ]),
      isDosenOnly: false,
    });
  }

  const namedLabs = [
    {
      code: 'LAB-AI',
      name: 'Laboratorium AI',
      subCategory: 'Laboratorium Riset',
      building: 'Unit II',
      floor: 2,
      capacity: 30,
      areaSqm: 75,
      facilities: [
        { label: 'GPU Workstation', count: 30 },
        { label: 'Smartboard', count: 1 },
        { label: 'AC', count: 2 },
        { label: 'CCTV', count: 1 },
      ],
    },
    {
      code: 'LAB-FES',
      name: 'Laboratorium FES',
      subCategory: 'Laboratorium Ekonomi & Sosial',
      building: 'Unit II',
      floor: 2,
      capacity: 36,
      areaSqm: 70,
      facilities: [
        { label: 'Komputer Simulasi', count: 36 },
        { label: 'LCD Projector', count: 1 },
        { label: 'AC', count: 2 },
        { label: 'Papan Tulis', count: 1 },
      ],
    },
    {
      code: 'STUDIO-PJJ',
      name: 'Studio PJJ (R. III.2.4)',
      subCategory: 'Studio Pembelajaran Jarak Jauh',
      building: 'Unit III',
      floor: 2,
      capacity: 15,
      areaSqm: 57,
      facilities: [
        { label: 'Kamera PTZ 4K', count: 2 },
        { label: 'Lighting Studio', count: 4 },
        { label: 'Mic Condenser & Mixer', count: 1 },
        { label: 'AC', count: 2 },
      ],
    },
    {
      code: 'LAB-SLEMAN-PINTAR',
      name: 'Laboratorium Sleman Pintar',
      subCategory: 'Laboratorium Kolaborasi',
      building: 'Unit II',
      floor: 2,
      capacity: 30,
      areaSqm: 80,
      facilities: [
        { label: 'Workstation', count: 30 },
        { label: 'Interactive Display', count: 1 },
        { label: 'AC', count: 2 },
        { label: 'CCTV', count: 1 },
      ],
    },
  ];

  for (const nl of namedLabs) {
    roomsToCreate.push({
      code: nl.code,
      name: nl.name,
      category: 'LAB_STUDIO',
      subCategory: nl.subCategory,
      authority: 'UPT_LAB',
      building: nl.building,
      floor: nl.floor,
      capacity: nl.capacity,
      areaSqm: nl.areaSqm,
      facilitiesJson: JSON.stringify(nl.facilities),
      isDosenOnly: false,
    });
  }

  // 3. Parse 10 Fasilitas Umum & Meeting (Cinema, Citra 1-2, Basement 3, Meeting 4)
  // Cinema
  const cinemaRows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['Cinema'], { header: 1, defval: '' });
  if (cinemaRows[2]) {
    const c = cinemaRows[2];
    roomsToCreate.push({
      code: 'Cinema',
      name: 'Ruang Cinema',
      category: 'FASILITAS_UMUM',
      subCategory: 'Auditorium & Screening',
      authority: 'REKTORAT',
      building: 'Unit VI',
      floor: 1,
      capacity: parseIntSafe(c[2], 250),
      areaSqm: parseArea(c[13]) || 410,
      facilitiesJson: JSON.stringify([
        { label: 'Kursi Auditorium', count: parseIntSafe(c[5], 250) },
        { label: 'Sofa VIP', count: parseIntSafe(c[4], 3) },
        { label: 'Meja', count: parseIntSafe(c[3], 2) },
        { label: 'Speaker', count: parseIntSafe(c[11], 16) },
        { label: 'Mixer Audio', count: parseIntSafe(c[8], 1) },
        { label: 'Mic Wireless', count: parseIntSafe(c[7], 4) },
        { label: 'LCD Projector', count: parseIntSafe(c[9], 1) },
        { label: 'Screen Viewer', count: parseIntSafe(c[10], 1) },
        { label: 'AC', count: parseIntSafe(c[6], 2) },
        { label: 'CCTV', count: parseIntSafe(c[12], 4) },
      ]),
      isDosenOnly: false,
    });
  }

  // Ruang Citra
  const citraRows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['Ruang Citra'], { header: 1, defval: '' });
  for (let i = 2; i < citraRows.length; i++) {
    const r = citraRows[i];
    if (!r[1]) continue;
    const name = String(r[1]).trim();
    const facilities: Array<{ label: string; count: number }> = [];
    const cols: Array<[number, string]> = [
      [5, 'Kursi'],
      [3, 'Meja'],
      [4, 'Meja Podium'],
      [6, 'Sekat'],
      [7, 'AC'],
      [8, 'TV'],
      [9, 'Screen Viewer'],
      [10, 'LCD Projector'],
      [11, 'Mic Wireless'],
      [12, 'Mic Meja'],
      [13, 'LCD Monitor'],
      [14, 'Komputer'],
      [15, 'CCTV'],
    ];
    for (const [idx, lbl] of cols) {
      const q = parseIntSafe(r[idx], 0);
      if (q > 0) facilities.push({ label: lbl, count: q });
    }
    roomsToCreate.push({
      code: name,
      name: `Ruang ${name}`,
      category: 'FASILITAS_UMUM',
      subCategory: 'Ruang Aula',
      authority: 'REKTORAT',
      building: 'Unit II',
      floor: 1,
      capacity: parseIntSafe(r[2], 165),
      areaSqm: parseArea(r[16]) || 190,
      facilitiesJson: JSON.stringify(facilities),
      isDosenOnly: false,
    });
  }

  // Basement
  const baseRows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['Basement'], { header: 1, defval: '' });
  for (let i = 2; i < baseRows.length; i++) {
    const r = baseRows[i];
    if (!r[1]) continue;
    const name = String(r[1]).trim();
    const building = name.includes('VII') ? 'Unit VII' : name.includes('V') ? 'Unit V' : 'Unit II';
    const facilities: Array<{ label: string; count: number }> = [];
    const mejaDiskusi = parseIntSafe(r[3], 0);
    const tenisMeja = parseIntSafe(r[4], 0);
    const cctv = parseIntSafe(r[5], 0);
    if (mejaDiskusi > 0) facilities.push({ label: 'Meja Diskusi', count: mejaDiskusi });
    if (tenisMeja > 0) facilities.push({ label: 'Lapangan Tenis Meja', count: tenisMeja });
    if (cctv > 0) facilities.push({ label: 'CCTV', count: cctv });
    if (facilities.length === 0) facilities.push({ label: 'Area Terbuka Mahasiswa', count: 1 });
    roomsToCreate.push({
      code: name,
      name,
      category: 'FASILITAS_UMUM',
      subCategory: 'Basement & Area Diskusi',
      authority: 'REKTORAT',
      building,
      floor: 0,
      capacity: parseIntSafe(r[2], 300),
      areaSqm: parseArea(r[6]) || 450,
      facilitiesJson: JSON.stringify(facilities),
      isDosenOnly: false,
    });
  }

  // Ruang Meeting (4 rooms, Dosen/Karyawan only)
  const meetRows = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets['Ruang Meeting'], { header: 1, defval: '' });
  for (let i = 2; i < meetRows.length; i++) {
    const r = meetRows[i];
    if (!r[1]) continue;
    const name = String(r[1]).trim();
    const building = name.includes('BSC')
      ? 'Unit BSC'
      : name.includes('IV')
      ? 'Unit IV'
      : 'Unit III';
    const facilities: Array<{ label: string; count: number }> = [];
    const cols: Array<[number, string]> = [
      [3, 'Meja Rapat'],
      [4, 'Kursi'],
      [5, 'Papan Tulis Spidol'],
      [6, 'AC'],
      [7, 'TV'],
      [8, 'LCD Projector'],
      [9, 'Screen Viewer'],
    ];
    for (const [idx, lbl] of cols) {
      const q = parseIntSafe(r[idx], 0);
      if (q > 0) facilities.push({ label: lbl, count: q });
    }
    roomsToCreate.push({
      code: name,
      name: `Ruang ${name}`,
      category: 'MEETING',
      subCategory: 'Ruang Meeting (Khusus Dosen/Karyawan)',
      authority: 'REKTORAT',
      building,
      floor: 1,
      capacity: parseIntSafe(r[2], 12),
      areaSqm: parseArea(r[10]) || 25,
      facilitiesJson: JSON.stringify(facilities),
      isDosenOnly: true,
    });
  }

  roomsToCreate.push({
    code: 'MINI-SOCCER-AMIKOM',
    name: 'Lapangan Mini Soccer AMIKOM',
    category: 'FASILITAS_UMUM',
    subCategory: 'Lapangan Rumput Sintetis (7v7)',
    authority: 'REKTORAT',
    building: 'Kompleks Olahraga AMIKOM',
    floor: 0,
    capacity: 20,
    areaSqm: 1200,
    facilitiesJson: JSON.stringify([
      { label: 'Rumput Sintetis Standar', count: 1 },
      { label: '2 Gawang & 3 Bola Latihan', count: 1 },
      { label: 'Lampu Sorot Malam LED', count: 1 },
      { label: '14 Rompi Tim (2 Warna)', count: 1 },
      { label: 'Bench Pemain, Papan Skor & Area Penonton', count: 1 },
      { label: 'Ruang Ganti & Toilet', count: 1 },
      { label: 'Kotak P3K & Area Parkir', count: 1 },
    ]),
    openingTime: '07:00',
    closingTime: '22:00',
    isDosenOnly: false,
  });

  console.log(`Total rooms parsed: ${roomsToCreate.length}`);
  const createdRooms: Record<string, string> = {};
  for (const rm of roomsToCreate) {
    const created = await prisma.room.create({
      data: {
        ...rm,
        isDosenOnly: rm.isDosenOnly || rm.category === 'LAB_STUDIO',
      },
    });
    createdRooms[rm.code] = created.id;
  }

  // 4. Seed MockSchedule (Jadwal Kuliah Simulasi DAAK & Lab)
  console.log('Seeding mock schedules...');
  const scheduleEntries: Array<{
    roomCode: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    title: string;
    lecturer: string;
  }> = [
    ...Array.from({ length: 7 }, (_, dayOfWeek) => ({
      roomCode: 'MINI-SOCCER-AMIKOM',
      dayOfWeek,
      startTime: '07:00',
      endTime: '15:00',
      title: 'Terisi Latihan UKM Sepak Bola',
      lecturer: 'UKM Sepak Bola AMIKOM',
    })),
    // IV.3.2 Senin pagi terisi 2 slot (matching HTML reference!)
    {
      roomCode: 'IV.3.2',
      dayOfWeek: 1,
      startTime: '07:00',
      endTime: '08:40',
      title: 'IF101 - Algoritma & Pemrograman',
      lecturer: 'Dr. Kusrini, M.Kom',
    },
    {
      roomCode: 'IV.3.2',
      dayOfWeek: 1,
      startTime: '08:50',
      endTime: '10:30',
      title: 'IF204 - Struktur Data',
      lecturer: 'Hanif Al Fatta, M.Kom',
    },
    // III.3.2 Senin & Selasa
    {
      roomCode: 'III.3.2',
      dayOfWeek: 1,
      startTime: '07:00',
      endTime: '08:40',
      title: 'SI102 - Sistem Basis Data',
      lecturer: 'Tonny Hidayat, M.Kom',
    },
    {
      roomCode: 'III.3.2',
      dayOfWeek: 2,
      startTime: '13:00',
      endTime: '14:40',
      title: 'IF301 - Rekayasa Perangkat Lunak',
      lecturer: 'Budi Santoso, M.Kom',
    },
    // V.2.1 Senin pagi
    {
      roomCode: 'V.2.1',
      dayOfWeek: 1,
      startTime: '07:00',
      endTime: '08:40',
      title: 'IF208 - Sistem Operasi',
      lecturer: 'Arief Setyanto, Ph.D',
    },
    // Lab. L.2.4.1 Senin pagi & Rabu siang
    {
      roomCode: 'Lab. L.2.4.1',
      dayOfWeek: 1,
      startTime: '07:00',
      endTime: '10:30',
      title: 'Praktikum Pemrograman Lanjut',
      lecturer: 'Tim Asisten UPT Lab',
    },
    {
      roomCode: 'Lab. L.2.4.1',
      dayOfWeek: 3,
      startTime: '13:00',
      endTime: '15:00',
      title: 'Praktikum Jaringan Komputer',
      lecturer: 'Tim Asisten UPT Lab',
    },
    // Cinema Senin pagi terisi Agenda Rektorat
    {
      roomCode: 'Cinema',
      dayOfWeek: 1,
      startTime: '08:00',
      endTime: '12:00',
      title: 'Agenda Rektorat & Rapat Senat',
      lecturer: 'Rektorat AMIKOM',
    },
  ];

  for (const sc of scheduleEntries) {
    const rId = createdRooms[sc.roomCode];
    if (rId) {
      await prisma.mockSchedule.create({
        data: {
          roomId: rId,
          dayOfWeek: sc.dayOfWeek,
          startTime: sc.startTime,
          endTime: sc.endTime,
          title: sc.title,
          lecturer: sc.lecturer,
        },
      });
    }
  }

  // 5. Seed initial Bookings
  console.log('Seeding initial bookings...');
  const initialBookings = [
    {
      bookingCode: 'KKN-261130-7X9M',
      letterNumber: '089/KIKUN-AMK/XI/2026',
      roomCode: 'Cinema',
      userId: mahasiswa.id,
      authority: 'REKTORAT',
      bookingType: 'CUSTOM_UMUM',
      date: '2026-11-30',
      startTime: '13:00',
      endTime: '15:30',
      durationMinutes: 150,
      purposeTitle: 'Screening Film & Diskusi Komunitas Multimedia',
      eventCategory: 'Acara Resmi Organisasi',
      courseCode: null,
      className: null,
      participantCount: 180,
      notes: 'Membutuhkan operator audio dan LCD Projector.',
      attachmentName: 'Rundown_Screening_Film.pdf',
      status: 'APPROVED',
      verifierNote: 'Izin resmi terbit dan slot ruangan terkunci.',
      verifiedBy: 'Admin Rektorat',
      verifiedAt: new Date('2026-11-28T10:15:00Z'),
    },
    {
      bookingCode: 'KKN-261202-4P2R',
      letterNumber: null,
      roomCode: 'Lab. L.2.4.1',
      userId: dosen.id,
      authority: 'UPT_LAB',
      bookingType: 'KELAS_PENGGANTI',
      date: '2026-12-02',
      startTime: '09:00',
      endTime: '10:40',
      durationMinutes: 100,
      purposeTitle: 'Praktikum Pemrograman Web Lanjut',
      eventCategory: 'Kelas Pengganti 2 SKS',
      courseCode: 'MI214',
      className: 'Kelas 01 (A)',
      courseClass: 'MI214 - Pemrograman Web Lanjut • D3 Manajemen Informatika • Kelas 01 (A)',
      participantCount: 38,
      notes: 'Materi praktikum untuk kelas paralel.',
      attachmentName: 'Materi_Pemrograman_Web.pdf',
      status: 'PENDING',
      verifierNote: null,
      verifiedBy: null,
      verifiedAt: null,
    },
    {
      bookingCode: 'KKN-261125-9K3W',
      letterNumber: null,
      roomCode: 'Citra 1',
      userId: mahasiswa.id,
      authority: 'REKTORAT',
      bookingType: 'CUSTOM_UMUM',
      date: '2026-11-25',
      startTime: '13:00',
      endTime: '16:00',
      durationMinutes: 180,
      purposeTitle: 'Seminar Nasional Kewirausahaan Digital',
      eventCategory: 'Seminar Nasional',
      courseCode: null,
      className: null,
      participantCount: 150,
      notes: 'Acara UKM Kewirausahaan.',
      attachmentName: 'Proposal_Semnas_2026.pdf',
      status: 'REJECTED',
      verifierNote: 'Jadwal bersamaan dengan Rapat Kerja Tahunan Fakultas.',
      verifiedBy: 'Admin Rektorat',
      verifiedAt: new Date('2026-11-24T14:20:00Z'),
    },
    {
      bookingCode: 'KKN-261130-8A2P',
      letterNumber: '091/KIKUN-AMK/XI/2026',
      roomCode: 'IV.3.2',
      userId: dosen.id,
      authority: 'DAAK',
      bookingType: 'KELAS_PENGGANTI',
      date: '2026-11-30',
      startTime: '10:40',
      endTime: '12:20',
      durationMinutes: 100,
      purposeTitle: 'IF214 Pemrograman Web Lanjut',
      eventCategory: 'Kelas Pengganti 2 SKS',
      courseCode: 'MI214',
      className: 'Kelas 02 (B)',
      courseClass: 'MI214 - Pemrograman Web Lanjut • D3 Manajemen Informatika • Kelas 02 (B)',
      participantCount: 65,
      notes: 'Mengganti pertemuan minggu ke-8.',
      attachmentName: 'Materi_Pertemuan08_API.pdf',
      status: 'APPROVED',
      verifierNote: 'Jadwal bebas bentrok, disetujui untuk kelas pengganti 2 SKS.',
      verifiedBy: 'Admin DAAK',
      verifiedAt: new Date('2026-11-28T09:45:00Z'),
    },
    {
      bookingCode: 'KKN-261201-5M8T',
      letterNumber: null,
      roomCode: 'VII.1.1',
      userId: mahasiswa.id,
      authority: 'DAAK',
      bookingType: 'ACARA_MAHASISWA',
      date: '2026-12-01',
      startTime: '13:00',
      endTime: '14:30',
      durationMinutes: 90,
      purposeTitle: 'Pelatihan Desain UI/UX Himmi',
      eventCategory: 'Pelatihan / Workshop',
      courseCode: null,
      className: null,
      participantCount: 55,
      notes: 'Kegiatan rutin divisi desain.',
      attachmentName: 'Rundown_UIUX_Himmi.pdf',
      status: 'PENDING',
      verifierNote: null,
      verifiedBy: null,
      verifiedAt: null,
    },
    {
      bookingCode: 'KKN-261203-2H6N',
      letterNumber: null,
      roomCode: 'Meeting BSC',
      userId: dosen.id,
      authority: 'REKTORAT',
      bookingType: 'MEETING',
      date: '2026-12-03',
      startTime: '14:00',
      endTime: '15:30',
      durationMinutes: 90,
      purposeTitle: 'Rapat Koordinasi Kurikulum Prodi D3MI',
      eventCategory: 'Rapat Internal Dosen',
      courseCode: null,
      className: null,
      participantCount: 14,
      notes: 'Persiapan akreditasi program studi.',
      attachmentName: 'Agenda_Rapat_D3MI.pdf',
      status: 'PENDING',
      verifierNote: null,
      verifiedBy: null,
      verifiedAt: null,
    },
  ];

  for (const b of initialBookings) {
    const rId = createdRooms[b.roomCode];
    if (!rId) continue;
    let academicData = {};
    if (b.courseCode && b.className) {
      const course = await prisma.course.findUniqueOrThrow({
        where: { code: b.courseCode },
        include: { studyProgram: true, offerings: { where: { lecturerId: dosen.id }, include: { classes: true } } },
      });
      const courseClass = course.offerings.flatMap((offering) => offering.classes)
        .find((section) => section.name === b.className);
      if (!courseClass) {
        throw new Error(`Kelas ${b.className} tidak ditemukan untuk mata kuliah ${course.code}.`);
      }
      academicData = {
        studyProgramId: course.studyProgramId,
        courseId: course.id,
        classSectionId: courseClass.id,
      };
    }
    await prisma.booking.create({
      data: {
        bookingCode: b.bookingCode,
        letterNumber: b.letterNumber,
        roomId: rId,
        userId: b.userId,
        authority: b.authority,
        bookingType: b.bookingType,
        date: b.date,
        startTime: b.startTime,
        endTime: b.endTime,
        durationMinutes: b.durationMinutes,
        purposeTitle: b.purposeTitle,
        eventCategory: b.eventCategory,
        courseClass: b.courseClass || null,
        ...academicData,
        participantCount: b.participantCount,
        notes: b.notes,
        attachmentName: b.attachmentName,
        status: b.status,
        verifierNote: b.verifierNote,
        verifiedBy: b.verifiedBy,
        verifiedAt: b.verifiedAt,
      },
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
