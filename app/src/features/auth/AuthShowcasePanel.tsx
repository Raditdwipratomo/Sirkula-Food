import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Flame, HeartHandshake, Recycle, Sprout, X } from 'lucide-react';
import { PATHWAYS } from '@/domain/constants';
import { cn } from '@/lib/utils';
import { getCurrentWeekDaysWIB } from './week-strip';

interface AuthShowcasePanelProps {
  mode: 'login' | 'register';
}

const SHOWCASE_PHOTO_URL =
  'https://images.pexels.com/photos/7262910/pexels-photo-7262910.jpeg?auto=compress&cs=tinysrgb&w=1400';

const FEATURED_PATHWAYS = [
  {
    id: 'donasi_aman' as const,
    icon: HeartHandshake,
    bg: PATHWAYS.donasi_aman.bgColor,
    fg: PATHWAYS.donasi_aman.fgColor,
    title: PATHWAYS.donasi_aman.label,
  },
  {
    id: 'pupuk_kompos' as const,
    icon: Sprout,
    bg: PATHWAYS.pupuk_kompos.bgColor,
    fg: PATHWAYS.pupuk_kompos.fgColor,
    title: PATHWAYS.pupuk_kompos.label,
  },
  {
    id: 'pakan_maggot_bsf' as const,
    icon: Recycle,
    bg: PATHWAYS.pakan_maggot_bsf.bgColor,
    fg: PATHWAYS.pakan_maggot_bsf.fgColor,
    title: PATHWAYS.pakan_maggot_bsf.label,
  },
  {
    id: 'buang_prosedur' as const,
    icon: Flame,
    bg: PATHWAYS.buang_prosedur.bgColor,
    fg: PATHWAYS.buang_prosedur.fgColor,
    title: PATHWAYS.buang_prosedur.label,
  },
];

export function AuthShowcasePanel({ mode }: AuthShowcasePanelProps) {
  const weekDays = useMemo(() => getCurrentWeekDaysWIB(), []);

  return (
    <aside
      aria-label="Cuplikan alur pencatatan SirkulaFood"
      className="auth-showcase relative hidden min-h-[620px] overflow-hidden rounded-[24px] bg-[#163322] lg:block"
    >
      {/* Foto editorial dapur natural */}
      <img
        src={SHOWCASE_PHOTO_URL}
        alt="Pemilahan bahan makanan segar di meja dapur dengan pencahayaan alami"
        className="auth-photo-img absolute inset-0 size-full object-cover object-center"
        loading="eager"
      />

      {/* Scrim optik halus agar kartu tetap terbaca tanpa menggelapkan foto */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0b1f14]/22 via-transparent to-[#0b1f14]/34"
        aria-hidden="true"
      />

      {/* Tombol kembali ke beranda di pojok kanan atas */}
      <Link
        to="/"
        aria-label="Kembali ke beranda"
        title="Kembali ke beranda"
        className="absolute top-4 right-4 z-20 grid size-10 place-items-center rounded-full bg-white/95 text-[#14231A] shadow-[0_8px_20px_-6px_rgba(8,24,14,0.3)] transition-all duration-200 hover:scale-105 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <X className="size-4 stroke-[2]" aria-hidden="true" />
      </Link>

      {/* Widget 1 (Kiri-atas): Kartu aktivitas berlapis */}
      <div className="pointer-events-none absolute top-6 left-6 z-10 w-[236px] select-none">
        {/* Lapisan bawah gelap transparan */}
        <div className="ml-5 mt-9 rounded-[18px] border border-white/14 bg-[#102218]/72 px-4 pt-6 pb-2.5 text-white/85 shadow-[0_14px_30px_-14px_rgba(4,16,9,0.5)] backdrop-blur-md">
          <p className="text-[11px] font-medium tracking-[0.01em] text-white/85">
            {mode === 'register' ? 'Jalur: Pupuk Kompos' : 'Catatan harian tersinkron'}
          </p>
        </div>

        {/* Lapisan atas hijau lembut SirkulaFood */}
        <div className="absolute inset-x-0 top-0 rounded-[18px] border border-[#C6E6D0] bg-[#DFF3E5]/98 px-4 py-3 text-[#0E3520] shadow-[0_14px_30px_-12px_rgba(8,28,16,0.38)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[12.5px] font-semibold leading-snug tracking-[-0.01em]">
                {mode === 'register' ? 'Catat Sisa Dapur' : 'Pantau Pola Harian'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#355D45]">
                {mode === 'register'
                  ? 'Persiapan sayur • 08:30 WIB'
                  : 'Ringkasan 7 hari terakhir'}
              </p>
            </div>
            <span
              className="mt-1 size-2 shrink-0 rounded-full bg-[#16783F]"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Widget 2 (Tengah-kanan): Strip kalender mingguan frosted glass */}
      <div className="pointer-events-none absolute top-[45%] right-6 z-10 w-[294px] select-none">
        <div className="rounded-[20px] border border-white/22 bg-[#10251A]/38 px-3.5 py-3 text-white shadow-[0_16px_36px_-14px_rgba(6,22,12,0.42)] backdrop-blur-md">
          <div className="grid grid-cols-7 gap-1 text-center">
            {weekDays.map((day) => (
              <div
                key={day.key}
                className={cn(
                  'flex flex-col items-center rounded-xl py-1.5 transition-colors',
                  day.isToday
                    ? 'bg-white/24 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]'
                    : 'text-white/80'
                )}
              >
                <span className="text-[10px] font-medium tracking-[0.01em] opacity-85">
                  {day.label}
                </span>
                <span
                  className={cn(
                    'mt-1 text-[13px] leading-none tabular-nums',
                    day.isToday ? 'font-semibold' : 'font-normal'
                  )}
                >
                  {day.dayNumber}
                </span>
              </div>
            ))}
          </div>
          <div
            className="auth-calendar-hatch mt-2.5 h-5 rounded-lg border border-white/14"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Widget 3 (Kiri-bawah): Kartu jalur pengolahan sirkular */}
      <div className="pointer-events-none absolute bottom-6 left-6 z-10 w-[238px] select-none">
        <div className="rounded-[20px] border border-white/85 bg-white/95 p-4 text-[#14231A] shadow-[0_18px_40px_-14px_rgba(8,26,15,0.35)] backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold leading-snug tracking-[-0.01em] text-[#14231A]">
                Alur Pengolahan
              </p>
              <p className="mt-0.5 text-[11px] text-[#5B6B61]">
                7 jalur sirkular • Contoh tampilan
              </p>
            </div>
            <span
              className="mt-1 size-2 shrink-0 rounded-full bg-[#16783F]"
              aria-hidden="true"
            />
          </div>

          <div className="mt-3.5 flex items-center -space-x-1.5">
            {FEATURED_PATHWAYS.map((pathway) => {
              const Icon = pathway.icon;
              return (
                <span
                  key={pathway.id}
                  title={pathway.title}
                  className="grid size-7 place-items-center rounded-full ring-2 ring-white"
                  style={{ backgroundColor: pathway.bg, color: pathway.fg }}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
              );
            })}
            <span className="grid size-7 place-items-center rounded-full bg-[#EFF6F1] text-[10px] font-semibold text-[#0F4D2E] ring-2 ring-white">
              +3
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
