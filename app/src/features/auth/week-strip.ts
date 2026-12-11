const WIB_TZ = 'Asia/Jakarta';

const DAY_LABELS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export interface WeekStripDay {
  key: string;
  label: (typeof DAY_LABELS_ID)[number];
  dayNumber: number;
  isToday: boolean;
}

/**
 * Menghasilkan 7 hari dalam minggu berjalan (Senin–Minggu) menurut zona waktu WIB (Asia/Jakarta).
 * Deterministik dan dapat diuji dengan menyuntikkan objek Date tertentu.
 */
export function getCurrentWeekDaysWIB(now: Date = new Date()): WeekStripDay[] {
  const isoDate = new Intl.DateTimeFormat('sv-SE', { timeZone: WIB_TZ }).format(now);
  const [year, month, day] = isoDate.split('-').map(Number);

  const todayUtc = new Date(Date.UTC(year, month - 1, day));
  // JS getUTCDay(): 0 = Minggu, 1 = Senin, ..., 6 = Sabtu -> konversi ke offset Senin = 0
  const mondayOffset = (todayUtc.getUTCDay() + 6) % 7;

  return DAY_LABELS_ID.map((label, index) => {
    const d = new Date(Date.UTC(year, month - 1, day - mondayOffset + index));
    const key = d.toISOString().slice(0, 10);
    return {
      key,
      label,
      dayNumber: d.getUTCDate(),
      isToday: key === isoDate,
    };
  });
}
