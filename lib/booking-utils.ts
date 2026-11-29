const SAFE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // Excludes 0, O, 1, I, L

export function generateBookingCode(dateStr?: string): string {
  const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');

  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += SAFE_CHARS[Math.floor(Math.random() * SAFE_CHARS.length)];
  }
  return `KKN-${yy}${mm}${dd}-${rand}`;
}

export function generateLetterNumber(sequence: number, refDate: Date = new Date()): string {
  const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const seqStr = String(sequence).padStart(3, '0');
  const romanMonth = romanMonths[refDate.getMonth()] || 'XI';
  const year = refDate.getFullYear();
  return `${seqStr}/KIKUN-AMK/${romanMonth}/${year}`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (isNaN(h) || isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function hasTimeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const sA = timeToMinutes(startA);
  const eA = timeToMinutes(endA);
  const sB = timeToMinutes(startB);
  const eB = timeToMinutes(endB);
  return sA < eB && eA > sB;
}

export function getDayOfWeekFromDate(dateStr: string): number {
  const d = new Date(dateStr + 'T00:00:00');
  return d.getDay(); // 0=Sun, 1=Mon..5=Fri, 6=Sat
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h} Jam ${m} Menit`;
  if (h > 0) return `${h} Jam`;
  return `${m} Menit`;
}

export function formatIndonesianDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export const DOSEN_2SKS_SLOTS = [
  { start: '07:00', end: '08:40', label: '07:00 – 08:40' },
  { start: '08:50', end: '10:30', label: '08:50 – 10:30' },
  { start: '10:40', end: '12:20', label: '10:40 – 12:20' },
  { start: '13:00', end: '14:40', label: '13:00 – 14:40' },
  { start: '15:30', end: '17:10', label: '15:30 – 17:10' },
] as const;
