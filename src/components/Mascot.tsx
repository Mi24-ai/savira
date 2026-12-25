import type { ReactNode } from 'react';
import { BRAND_ASSETS } from '../lib/brand';

/** Maskot SAVIRA dengan gerakan mengambang halus. Atur ukuran lewat className (lebar). */
export function Mascot({ className = 'w-40', still = false }: { className?: string; still?: boolean }) {
  return (
    <span className={`relative block shrink-0 select-none ${className}`}>
      <span
        aria-hidden="true"
        className={`absolute left-[16%] right-[18%] -bottom-[2%] h-[6%] rounded-[50%] bg-navy-deep/35 ${still ? '' : 'mascot-shadow'}`}
      />
      <img
        src={BRAND_ASSETS.mascot}
        alt="Maskot SAVIRA, robot berjubah biru yang mengacungkan jempol"
        width={556}
        height={649}
        draggable={false}
        className={`relative w-full h-auto ${still ? '' : 'mascot-float'}`}
      />
    </span>
  );
}

const TAIL = {
  right: 'left-full top-1/2 -translate-x-1/2 -translate-y-1/2',
  left: 'right-full top-1/2 translate-x-1/2 -translate-y-1/2',
  bottom: 'top-full left-1/2 -translate-x-1/2 -translate-y-1/2',
};

/** Balon ucapan. `tail` = sisi tempat maskot berada. */
export function SpeechBubble({
  children,
  tail,
  className = '',
}: {
  children: ReactNode;
  tail: keyof typeof TAIL;
  className?: string;
}) {
  return (
    <div className={`relative bg-white text-navy rounded-2xl px-4 py-3 text-sm font-semibold leading-snug shadow-card ${className}`}>
      <span aria-hidden="true" className={`absolute w-3 h-3 rotate-45 bg-white ${TAIL[tail]}`} />
      <span className="relative">{children}</span>
    </div>
  );
}
