// "How it works": a simple guide to the whole app, in English or Roman Urdu.
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BarChart3, ChevronDown, HelpCircle, Lightbulb, Lock, MessageCircleQuestion, Pencil, PiggyBank, PlayCircle, Plus, Repeat, Smartphone, Wallet,
  type LucideIcon,
} from 'lucide-react';
import { HELP, UI, openTour, useGuideLang, type HelpSection } from '../lib/guide';
import { Button, cn } from '../components/ui';
import { LangToggle } from '../components/LangToggle';

const ICONS: Record<HelpSection['icon'], LucideIcon> = {
  idea: Lightbulb,
  plus: Plus,
  edit: Pencil,
  budget: PiggyBank,
  repeat: Repeat,
  chart: BarChart3,
  phone: Smartphone,
  lock: Lock,
  faq: MessageCircleQuestion,
};

/** Visual of the two accounts, with example numbers. */
function TwoAccounts({ lang }: { lang: 'en' | 'ur' }) {
  const rows = [
    {
      title: lang === 'en' ? 'Budget account' : 'Budget account',
      icon: PiggyBank,
      tone: 'from-sky-500 to-blue-600',
      lines: [
        [lang === 'en' ? 'Monthly budget' : 'Mahine ka budget', '30,000'],
        [lang === 'en' ? '− Paid from budget' : '− Budget se kharche', '8,000'],
      ],
      result: [lang === 'en' ? 'Budget left' : 'Baqi budget', '22,000'],
    },
    {
      title: lang === 'en' ? 'Income account' : 'Income account',
      icon: Wallet,
      tone: 'from-emerald-500 to-teal-600',
      lines: [
        [lang === 'en' ? 'Income received' : 'Mili hui income', '60,000'],
        [lang === 'en' ? '− Paid from income' : '− Income se kharche', '20,000'],
      ],
      result: [lang === 'en' ? 'Income left' : 'Baqi income', '40,000'],
    },
  ];
  return (
    <div className="stagger grid gap-3 sm:grid-cols-2">
      {rows.map((r) => (
        <div key={r.title} className="lift rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2">
            <span className={cn('rounded-xl bg-gradient-to-br p-2 text-white shadow', r.tone)}>
              <r.icon className="h-4 w-4" />
            </span>
            <span className="font-semibold">{r.title}</span>
          </div>
          {r.lines.map(([a, b]) => (
            <div key={a} className="flex justify-between py-0.5 text-sm text-slate-600 dark:text-slate-300">
              <span>{a}</span>
              <span>PKR {b}</span>
            </div>
          ))}
          <div className="mt-2 flex justify-between border-t border-dashed border-slate-200 pt-2 text-sm font-semibold dark:border-slate-700">
            <span>= {r.result[0]}</span>
            <span className="text-emerald-600 dark:text-emerald-400">PKR {r.result[1]}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function HelpPage() {
  const [lang] = useGuideLang();
  const loc = useLocation();
  const topic = new URLSearchParams(loc.search).get('topic');
  const [open, setOpen] = useState<string | null>(topic ?? 'idea');

  useEffect(() => {
    try {
      localStorage.setItem('pfm:helpVisited', '1');
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    if (topic) {
      setOpen(topic);
      setTimeout(() => document.getElementById(`help-${topic}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
    }
  }, [topic]);

  return (
    <>
      <div className="animate-scale-in relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-violet-500 via-indigo-600 to-blue-700 p-6 text-white shadow-xl shadow-indigo-700/20 sm:p-8">
        <div className="animate-float pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="animate-float pointer-events-none absolute -bottom-14 right-28 h-32 w-32 rounded-full bg-white/10 [animation-delay:-3s]" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex rounded-2xl bg-white/20 p-2.5 backdrop-blur">
              <HelpCircle className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{UI.helpTitle[lang]}</h1>
            <p className="mt-1 text-sm text-white/80">{UI.helpSub[lang]}</p>
          </div>
          <LangToggle onDark />
        </div>
        <Button variant="secondary" icon={PlayCircle} onClick={openTour} className="relative mt-5 border-0 bg-white/95 text-indigo-700 hover:bg-white">
          {UI.replay[lang]}
        </Button>
      </div>

      <div className="mb-6">
        <TwoAccounts lang={lang} />
      </div>

      <div className="stagger space-y-3">
        {HELP.map((s) => {
          const Icon = ICONS[s.icon];
          const isOpen = open === s.id;
          return (
            <section key={s.id} id={`help-${s.id}`} className="scroll-mt-20 overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
              <button onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3 p-4 text-left">
                <span className={cn('rounded-xl p-2 transition-colors', isOpen ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="flex-1 font-semibold">{s.title[lang]}</span>
                <ChevronDown className={cn('h-5 w-5 text-slate-400 transition-transform duration-300', isOpen && 'rotate-180')} />
              </button>
              {/* grid-rows trick animates the height smoothly */}
              <div className={cn('grid transition-all duration-300 ease-out', isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                <div className="overflow-hidden">
                  <div className="space-y-2 px-4 pb-4 pl-[3.75rem] text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {s.body.map((p, n) => (
                      <p key={n}>{p[lang]}</p>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
