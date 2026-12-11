import { describe, expect, it } from 'vitest';
import { getCurrentWeekDaysWIB } from './week-strip';

describe('getCurrentWeekDaysWIB', () => {
  it('menghasilkan 7 hari Senin–Minggu dengan tepat satu hari aktif pada hari kerja', () => {
    // 2026-12-11 adalah hari Jumat di WIB
    const days = getCurrentWeekDaysWIB(new Date('2026-12-11T04:00:00Z'));

    expect(days).toHaveLength(7);
    expect(days.map((d) => d.label)).toEqual([
      'Sen',
      'Sel',
      'Rab',
      'Kam',
      'Jum',
      'Sab',
      'Min',
    ]);
    expect(days.map((d) => d.dayNumber)).toEqual([7, 8, 9, 10, 11, 12, 13]);
    expect(days.filter((d) => d.isToday).map((d) => d.key)).toEqual([
      '2026-12-11',
    ]);
  });

  it('menangani hari Minggu sebagai hari terakhir dalam minggu Senin–Minggu', () => {
    // 2026-12-13 adalah hari Minggu di WIB
    const days = getCurrentWeekDaysWIB(new Date('2026-12-13T05:00:00Z'));

    expect(days[0]?.key).toBe('2026-12-07');
    expect(days[6]?.key).toBe('2026-12-13');
    expect(days[6]?.isToday).toBe(true);
    expect(days.filter((d) => d.isToday)).toHaveLength(1);
  });
});
