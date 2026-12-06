// A short slideshow shown the first time someone signs in.
// It can be replayed from the "How it works" page.
import { useEffect, useState } from 'react';
import { BellRing, ChevronLeft, ChevronRight, Plus, Smartphone, SplitSquareHorizontal, Wallet, type LucideIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TOUR, UI, useGuideLang, type TourSlide } from '../lib/guide';
import { Button, cn } from './ui';
import { LangToggle } from './LangToggle';

const ICONS: Record<TourSlide['icon'], LucideIcon> = {
  wallet: Wallet,
  split: SplitSquareHorizontal,
  plus: Plus,
  bell: BellRing,
  phone: Smartphone,
};

export function WelcomeTour() {
  const { user } = useAuth();
  const [lang] = useGuideLang();
  const key = `pfm:tourDone:${user?.id}`;
  const [open, setOpen] = useState(() => {
    try {
      return !localStorage.getItem(key);
    } catch {
      return false;
    }
  });
  const [i, setI] = useState(0);

  useEffect(() => {
    const show = () => {
      setI(0);
      setOpen(true);
    };
    window.addEventListener('pfm:open-tour', show);
    return () => window.removeEventListener('pfm:open-tour', show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
      if (e.key === 'ArrowRight') setI((x) => Math.min(TOUR.length - 1, x + 1));
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  function finish() {
    try {
      localStorage.setItem(key, '1');
    } catch {
      /* shown again next time */
    }
    setOpen(false);
  }

  if (!open) return null;
  const s = TOUR[i];
  const Icon = ICONS[s.icon];
  const last = i === TOUR.length - 1;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={s.title[lang]}>
      <div className="animate-fade-in absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={finish} />
      <div className="animate-sheet-up sm:animate-scale-in relative w-full overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-md sm:rounded-3xl dark:bg-slate-900">
        {/* picture area */}
        <div className="relative flex h-48 items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700">
          <div className="animate-float absolute -left-6 -top-8 h-32 w-32 rounded-full bg-white/10" />
          <div className="animate-float absolute -bottom-10 -right-4 h-36 w-36 rounded-full bg-white/10 [animation-delay:-2s]" />
          <div className="absolute right-3 top-3">
            <LangToggle onDark />
          </div>
          <div key={i} className="animate-pop relative rounded-3xl bg-white/20 p-6 shadow-xl backdrop-blur">
            <Icon className="h-12 w-12 text-white" />
          </div>
        </div>

        <div className="p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6">
          <div key={`${i}-${lang}`} className="animate-slide-up min-h-44">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              {i + 1} / {TOUR.length}
            </p>
            <h2 className="mt-1 text-xl font-bold">{s.title[lang]}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{s.text[lang]}</p>
            {s.example && (
              <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">{s.example[lang]}</p>
            )}
          </div>

          <div className="mt-5 flex items-center justify-center gap-1.5">
            {TOUR.map((_, n) => (
              <button
                key={n}
                aria-label={`Slide ${n + 1}`}
                onClick={() => setI(n)}
                className={cn('h-2 rounded-full transition-all duration-300', n === i ? 'w-6 bg-emerald-500' : 'w-2 bg-slate-300 dark:bg-slate-700')}
              />
            ))}
          </div>

          <div className="mt-5 flex items-center justify-between gap-2">
            {i === 0 ? (
              <Button variant="ghost" onClick={finish}>
                {UI.skip[lang]}
              </Button>
            ) : (
              <Button variant="ghost" icon={ChevronLeft} onClick={() => setI(i - 1)}>
                {UI.back[lang]}
              </Button>
            )}
            <Button onClick={() => (last ? finish() : setI(i + 1))}>
              {last ? UI.start[lang] : UI.next[lang]}
              {!last && <ChevronRight className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
