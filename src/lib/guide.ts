// Text for the welcome tour, the getting-started checklist and the
// "How it works" page, in English and Roman Urdu.
import { useEffect, useState } from 'react';

export type GuideLang = 'en' | 'ur';
const KEY = 'pfm:guideLang';
const EVENT = 'pfm:guide-lang';

/** The chosen guide language, shared by every guide screen. */
export function useGuideLang(): [GuideLang, (l: GuideLang) => void] {
  const [lang, setLang] = useState<GuideLang>(() => {
    try {
      return localStorage.getItem(KEY) === 'ur' ? 'ur' : 'en';
    } catch {
      return 'en';
    }
  });
  useEffect(() => {
    const on = () => setLang(localStorage.getItem(KEY) === 'ur' ? 'ur' : 'en');
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return [
    lang,
    (l) => {
      try {
        localStorage.setItem(KEY, l);
      } catch {
        /* not remembered */
      }
      setLang(l);
      window.dispatchEvent(new Event(EVENT));
    },
  ];
}

/** Opens the welcome tour from anywhere (e.g. the Help page). */
export const openTour = () => window.dispatchEvent(new Event('pfm:open-tour'));

type T = Record<GuideLang, string>;

export interface TourSlide {
  icon: 'wallet' | 'split' | 'plus' | 'bell' | 'phone';
  title: T;
  text: T;
  example?: T;
}

export const TOUR: TourSlide[] = [
  {
    icon: 'wallet',
    title: { en: 'Welcome to FinTrack', ur: 'FinTrack mein khush aamdeed' },
    text: {
      en: 'Write down the money you receive and the money you spend. FinTrack does all the maths and shows you where every rupee goes.',
      ur: 'Jo paise milein aur jo kharch karein, bas woh likhte jayen. Saara hisaab FinTrack khud karega aur batayega ke har rupaya kahan gaya.',
    },
  },
  {
    icon: 'split',
    title: { en: 'Two accounts: Budget and Income', ur: 'Do accounts: Budget aur Income' },
    text: {
      en: 'Budget account = the limit you plan to spend this month. Income account = money you received. Every expense is paid from one of them, and each has its own calculation.',
      ur: 'Budget account = is mahine kharch karne ki had jo aap khud tay karte hain. Income account = jo paise aapko mile. Har kharcha in mein se kisi ek se hota hai, aur dono ka hisaab alag alag hota hai.',
    },
    example: {
      en: 'Budget 30,000 − food 8,000 = 22,000 budget left.  Salary 60,000 − rent 20,000 (paid from income) = 40,000 income left.',
      ur: 'Budget 30,000 − khana 8,000 = 22,000 budget baqi.  Salary 60,000 − kiraya 20,000 (income se) = 40,000 income baqi.',
    },
  },
  {
    icon: 'plus',
    title: { en: 'Adding is one tap', ur: 'Entry sirf ek tap mein' },
    text: {
      en: 'Tap the green + button (on phones it is at the bottom). Choose Expense from budget, Expense from income, or Income, then type the amount and save.',
      ur: 'Hara + button dabayen (phone par neeche beech mein hai). "Expense from budget", "Expense from income" ya "Income" chunein, raqam likhein aur Save kar dein.',
    },
  },
  {
    icon: 'bell',
    title: { en: 'Stay on track', ur: 'Had mein rahein' },
    text: {
      en: 'Set a monthly budget on the Budget page. FinTrack warns you at 75%, 90% and 100%, and the dashboard shows your balance, charts and tips.',
      ur: 'Budget page par mahine ka budget likhein. 75%, 90% aur 100% kharch hone par FinTrack aapko khabardar karega. Dashboard par balance, charts aur mashware nazar aate hain.',
    },
  },
  {
    icon: 'phone',
    title: { en: 'Use it on your phone', ur: 'Phone par istemal karein' },
    text: {
      en: 'Add FinTrack to your home screen and it works like a normal app. Your data is saved in the cloud, so the same account shows the same data on every device.',
      ur: 'FinTrack ko home screen par add kar lein, phir yeh aam app ki tarah chalegi. Data cloud mein save hota hai, is liye aik hi account se har device par wohi data nazar aata hai.',
    },
    example: {
      en: 'Android: Chrome ⋮ → Add to Home screen.  iPhone: Safari Share → Add to Home Screen.',
      ur: 'Android: Chrome ⋮ → Add to Home screen.  iPhone: Safari Share → Add to Home Screen.',
    },
  },
];

export const UI: Record<string, T> = {
  next: { en: 'Next', ur: 'Aage' },
  back: { en: 'Back', ur: 'Peeche' },
  skip: { en: 'Skip', ur: 'Chhor dein' },
  start: { en: "Let's start", ur: 'Shuru karein' },
  gsTitle: { en: 'Getting started', ur: 'Shuruaat kaise karein' },
  gsSub: { en: 'A few quick steps to set up FinTrack.', ur: 'FinTrack tayyar karne ke chand aasaan qadam.' },
  gsDone: { en: 'done', ur: 'mukammal' },
  hide: { en: 'Hide', ur: 'Chhupa dein' },
  helpTitle: { en: 'How FinTrack works', ur: 'FinTrack kaise kaam karti hai' },
  helpSub: { en: 'Everything explained simply. Tap a topic to open it.', ur: 'Sab kuch aasaan alfaaz mein. Kisi topic par tap karein.' },
  replay: { en: 'Replay welcome tour', ur: 'Welcome tour dobara dekhein' },
};

export interface Step {
  id: 'budget' | 'income' | 'expense' | 'install' | 'help';
  title: T;
  text: T;
}

export const STEPS: Step[] = [
  { id: 'budget', title: { en: "Set this month's budget", ur: 'Is mahine ka budget likhein' }, text: { en: 'How much do you plan to spend?', ur: 'Aap kitna kharch karna chahte hain?' } },
  { id: 'income', title: { en: 'Add your income', ur: 'Apni income likhein' }, text: { en: 'Salary, allowance or any money received.', ur: 'Salary, allowance ya jo bhi paise milein.' } },
  { id: 'expense', title: { en: 'Add your first expense', ur: 'Pehla kharcha likhein' }, text: { en: 'Use the green + button.', ur: 'Hara + button istemal karein.' } },
  { id: 'install', title: { en: 'Install on your phone', ur: 'Phone par install karein' }, text: { en: 'Open it like a normal app.', ur: 'Aam app ki tarah kholein.' } },
  { id: 'help', title: { en: 'Read "How it works"', ur: '"How it works" parhein' }, text: { en: 'Two minutes, everything explained.', ur: 'Do minute, sab samajh aa jayega.' } },
];

export interface HelpSection {
  id: string;
  icon: 'idea' | 'plus' | 'edit' | 'budget' | 'repeat' | 'chart' | 'phone' | 'lock' | 'faq';
  title: T;
  body: T[];
}

export const HELP: HelpSection[] = [
  {
    id: 'idea',
    icon: 'idea',
    title: { en: 'The idea in one minute', ur: 'Aik minute mein poora khayal' },
    body: [
      {
        en: 'FinTrack keeps two separate accounts for every month:',
        ur: 'FinTrack har mahine ke liye do alag accounts rakhti hai:',
      },
      {
        en: '• Budget account: the spending limit you set. Budget − expenses paid from budget = budget left.',
        ur: '• Budget account: kharch ki had jo aap tay karte hain. Budget − budget se kiye kharche = baqi budget.',
      },
      {
        en: '• Income account: the money you received. Income − expenses paid from income = income left.',
        ur: '• Income account: jo paise aapko mile. Income − income se kiye kharche = baqi income.',
      },
      {
        en: 'When you add an expense you choose "Paid from": Budget or Income. Every transaction carries a blue Budget or green Income label, so you always know which account it belongs to.',
        ur: 'Kharcha likhte waqt "Paid from" mein Budget ya Income chunein. Har transaction par neela Budget ya hara Income ka label hota hai, taake pata rahe ke kis account ka hai.',
      },
      {
        en: 'Balance on the dashboard = all income − all expenses for that month.',
        ur: 'Dashboard ka Balance = us mahine ki saari income − saare kharche.',
      },
    ],
  },
  {
    id: 'add',
    icon: 'plus',
    title: { en: 'Adding income and expenses', ur: 'Income aur kharche likhna' },
    body: [
      {
        en: 'Phone: tap the big green + at the bottom. Computer: use the Income / Expense buttons on the Dashboard or any page.',
        ur: 'Phone: neeche bada hara + dabayen. Computer: Dashboard ya kisi bhi page par Income / Expense ke buttons.',
      },
      {
        en: 'Fill in a title (e.g. "Lunch"), the amount in PKR, the date, a category and how you paid (Cash, JazzCash, Easypaisa, Bank…). Notes are optional.',
        ur: 'Title (maslan "Lunch"), PKR mein raqam, tareekh, category aur payment ka tareeqa (Cash, JazzCash, Easypaisa, Bank…) likhein. Notes zaroori nahi.',
      },
      {
        en: 'Need a new category? Tap "New category" inside the form.',
        ur: 'Nayi category chahiye? Form ke andar "New category" dabayen.',
      },
    ],
  },
  {
    id: 'edit',
    icon: 'edit',
    title: { en: 'Editing, deleting and searching', ur: 'Badalna, mitana aur dhoondna' },
    body: [
      {
        en: 'Open Transactions (History on phones). Use the pencil to edit or the bin to delete. Deleting asks you to confirm first.',
        ur: 'Transactions (phone par History) kholein. Pencil se badlein, dabbe (bin) se mitayen. Mitane se pehle tasdeeq poochi jati hai.',
      },
      {
        en: 'Search by title, notes or category, and filter by type, account, payment method or dates.',
        ur: 'Title, notes ya category se dhoondein, aur type, account, payment method ya tareekh se filter karein.',
      },
    ],
  },
  {
    id: 'budget',
    icon: 'budget',
    title: { en: 'Budgets and alerts', ur: 'Budget aur alerts' },
    body: [
      {
        en: 'On the Budget page, enter a monthly budget and (optionally) a limit for each category, then Save. "Copy last month" saves typing.',
        ur: 'Budget page par mahine ka budget aur (chahein to) har category ki had likh kar Save karein. "Copy last month" se pichle mahine wala budget aa jata hai.',
      },
      {
        en: 'Alerts appear at 75% (yellow), 90% (orange) and 100% (red). Only expenses paid from the budget count.',
        ur: '75% (peela), 90% (narangi) aur 100% (laal) par alerts aate hain. Sirf budget se kiye kharche gine jate hain.',
      },
      {
        en: 'Every month keeps its own budget. Past months are never changed automatically.',
        ur: 'Har mahine ka apna budget hota hai. Purane mahine kabhi khud nahi badalte.',
      },
    ],
  },
  {
    id: 'recurring',
    icon: 'repeat',
    title: { en: 'Things that repeat every month', ur: 'Har mahine dohrane wali cheezein' },
    body: [
      {
        en: 'Rent, salary, internet bill… Add them once on the Recurring page and FinTrack records them automatically on the chosen day each month.',
        ur: 'Kiraya, salary, internet bill… Recurring page par aik dafa likh dein, phir FinTrack har mahine usi din khud entry kar degi.',
      },
    ],
  },
  {
    id: 'reports',
    icon: 'chart',
    title: { en: 'Charts, reports and tips', ur: 'Charts, reports aur mashware' },
    body: [
      {
        en: 'Analytics shows charts by month and category. Reports makes a monthly report you can download as PDF or CSV (Excel). Insights gives simple tips based only on your own numbers.',
        ur: 'Analytics mein mahine aur category ke charts hain. Reports mein mahine ki report PDF ya CSV (Excel) mein download hoti hai. Insights sirf aapke apne hisaab se aasaan mashware deta hai.',
      },
    ],
  },
  {
    id: 'install',
    icon: 'phone',
    title: { en: 'Install on your phone', ur: 'Phone par install karna' },
    body: [
      {
        en: 'Android (Chrome): open the app link → ⋮ menu (top right) → "Add to Home screen" or "Install app".',
        ur: 'Android (Chrome): app ka link kholein → upar right ⋮ menu → "Add to Home screen" ya "Install app".',
      },
      {
        en: 'iPhone (Safari only): open the link → Share button (square with arrow) → "Add to Home Screen" → Add.',
        ur: 'iPhone (sirf Safari): link kholein → Share button (dabba jis se teer nikal raha hai) → "Add to Home Screen" → Add.',
      },
      {
        en: 'Sign in with the same account on your phone and computer; your data is the same on both.',
        ur: 'Phone aur computer dono par aik hi account se sign in karein; data dono par same hoga.',
      },
    ],
  },
  {
    id: 'privacy',
    icon: 'lock',
    title: { en: 'Your data, privacy and backup', ur: 'Aapka data, privacy aur backup' },
    body: [
      {
        en: 'Each person has their own account and can only see their own records. FinTrack never connects to your bank and never moves money; it only keeps the records you type in.',
        ur: 'Har shakhs ka apna account hai aur woh sirf apna data dekh sakta hai. FinTrack kabhi bank se nahi judti aur paise transfer nahi karti; sirf aapki likhi entries rakhti hai.',
      },
      {
        en: 'Settings → "Download backup" saves a copy of everything. "Restore backup" brings it back. Doing this once a month is a good habit.',
        ur: 'Settings → "Download backup" se sab kuch ki copy save hoti hai. "Restore backup" se wapas aa jata hai. Mahine mein aik dafa backup lena achi aadat hai.',
      },
    ],
  },
  {
    id: 'faq',
    icon: 'faq',
    title: { en: 'Common questions', ur: 'Aam sawal' },
    body: [
      {
        en: 'No internet? You can open the app and look around, but saving needs internet. An orange bar tells you when you are offline.',
        ur: 'Internet nahi? App khul jayegi aur aap dekh sakte hain, lekin save karne ke liye internet chahiye. Offline hone par narangi patti nazar aayegi.',
      },
      {
        en: 'Forgot your password? On the sign-in screen tap "Forgot password?", or change it any time in Settings.',
        ur: 'Password bhool gaye? Sign-in screen par "Forgot password?" dabayen, ya Settings se kabhi bhi badal lein.',
      },
      {
        en: 'Looking at another month? Use the ‹ › arrows next to the month name. "Today" brings you back.',
        ur: 'Doosra mahina dekhna hai? Mahine ke naam ke saath ‹ › teer dabayen. "Today" se wapas aa jayenge.',
      },
      {
        en: 'See "A new version is available"? Tap Update. Your data stays safe.',
        ur: '"A new version is available" nazar aaye? Update dabayen. Aapka data mehfooz rehta hai.',
      },
    ],
  },
];
