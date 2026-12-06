import { Languages } from 'lucide-react';
import { useGuideLang } from '../lib/guide';
import { cn } from './ui';

/** English / Roman Urdu switch for the guide screens. */
export function LangToggle({ onDark }: { onDark?: boolean }) {
  const [lang, setLang] = useGuideLang();
  return (
    <div className={cn('inline-flex items-center gap-1 rounded-full p-1 text-xs font-medium', onDark ? 'bg-white/15' : 'bg-slate-100 dark:bg-slate-800')}>
      <Languages className={cn('ml-1.5 h-3.5 w-3.5', onDark ? 'text-white/80' : 'text-slate-400')} />
      {(['en', 'ur'] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={cn(
            'rounded-full px-2.5 py-1 transition-all',
            lang === l
              ? onDark ? 'bg-white text-emerald-700 shadow' : 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100'
              : onDark ? 'text-white/80' : 'text-slate-500',
          )}
        >
          {l === 'en' ? 'English' : 'Roman Urdu'}
        </button>
      ))}
    </div>
  );
}
