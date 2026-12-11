import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { PathwayBadge } from '@/components/shared/PathwayBadge';
import type { PathwayType } from '@/domain/constants';

interface AuthShowcasePanelProps {
  mode: 'login' | 'register';
}

const SHOWCASE_PHOTO_URL =
  'https://images.pexels.com/photos/7262910/pexels-photo-7262910.jpeg?auto=compress&cs=tinysrgb&w=1400';

const CIRCULAR_PATHWAYS: PathwayType[] = [
  'donasi_aman',
  'recycle_dapur',
  'pakan_ternak',
  'pakan_maggot_bsf',
  'pupuk_kompos',
  'pupuk_cair_ecoenzyme',
  'buang_prosedur',
];

export function AuthShowcasePanel({ mode }: AuthShowcasePanelProps) {
  return (
    <aside
      aria-label="Ringkasan jalur pengolahan sirkular SirkulaFood"
      className="auth-showcase relative hidden min-h-[620px] overflow-hidden rounded-[24px] bg-[#163322] lg:block"
    >
      {/* Foto editorial dapur natural tanpa hambatan di area utama */}
      <img
        src={SHOWCASE_PHOTO_URL}
        alt="Pemilahan bahan makanan segar di meja dapur dengan pencahayaan alami"
        className="auth-photo-img absolute inset-0 size-full object-cover object-[50%_36%]"
        loading="eager"
      />

      {/* Gradasi bawah halus untuk membingkai kartu ringkasan */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-[#0b1f14]/10 to-[#0a1d13]/52"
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

      {/* Kartu editorial tunggal di bagian bawah */}
      <div className="pointer-events-none absolute inset-x-5 bottom-5 z-10 select-none">
        <div className="rounded-[22px] border border-white/85 bg-white/94 p-5 text-[#14231A] shadow-[0_22px_48px_-16px_rgba(8,26,15,0.38)] backdrop-blur-md">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[14.5px] font-semibold leading-snug tracking-[-0.015em] text-[#14231A]">
                Alur Pengolahan Sirkular
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#52645A]">
                {mode === 'register'
                  ? 'Catat sisa makanan harian dan arahkan ke jalur penanganan yang aman.'
                  : 'Pantau catatan harianmu dan dokumentasikan penyaluran ke 7 jalur aman.'}
              </p>
            </div>
            <span
              className="mt-1.5 size-2 shrink-0 rounded-full bg-[#16783F]"
              aria-hidden="true"
            />
          </div>

          <div className="my-3.5 h-px bg-[#E4EEE7]" aria-hidden="true" />

          <div className="flex flex-wrap gap-1.5">
            {CIRCULAR_PATHWAYS.map((pathway) => (
              <PathwayBadge
                key={pathway}
                pathway={pathway}
                className="px-2.5 py-1 text-[11px] font-medium"
              />
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
