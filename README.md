# FinTrack — Personal Finance Manager

> **Live app:** https://fintrack-plum-alpha.vercel.app
>
> **Full technical documentation** (architecture, security, PWA, deployment, maintenance): [DOCUMENTATION.md](DOCUMENTATION.md)
>
> **Online chalana, mobile par install karna, doosron ko dena aur update karna:** [GUIDE.md](GUIDE.md) dekhein (Roman Urdu, step-by-step).

A personal finance app for recording income and expenses in **PKR**, planning monthly budgets, tracking savings, and producing monthly reports.

Built with **React + TypeScript**, **Tailwind CSS**, **Recharts**, and **Lucide** icons. Data is stored either in **your browser** (zero setup) or in **Supabase** (a cloud Postgres database).

---

## 1. Run it on your computer

You need **Node.js 20 or newer** ([nodejs.org](https://nodejs.org), pick "LTS"). Check with:

```powershell
node -v
```

Open a terminal **inside the `finance-manager` folder**, then:

```powershell
npm install
```

```powershell
npm run dev
```

Open **http://localhost:5173**, click **Create an account**, and start adding transactions.

Want to look around first? Go to **Settings → Sample data → Load sample data**. Sample records carry a purple **Sample** label, and **Remove sample data** deletes exactly those records and nothing else.

### Other commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server with live reload |
| `npm test` | Runs the unit tests for all financial calculations |
| `npm run typecheck` | Checks the TypeScript for errors |
| `npm run build` | Builds the production version into `dist/` |
| `npm run preview` | Serves the production build locally |

---

## 2. Two storage modes

| | **Local mode** (default) | **Supabase mode** |
|---|---|---|
| Setup | None | Create a free Supabase project (section 5) |
| Where data lives | This browser on this device | Postgres database in the cloud |
| Use on phone + laptop | ❌ | ✅ |
| Survives "clear browser data" | ❌ — keep backups | ✅ |
| Security | Password check on this device; data itself is **not encrypted** | Real accounts + Row Level Security |

The app picks the mode automatically: if the two Supabase values are set in `.env.local`, it uses Supabase; otherwise it uses local mode. **No UI code changes** between modes.

> **Local mode has no password reset.** If you forget your password, the app can't let you in. Your data is still in the browser, though, and any backup you downloaded can be restored into a new account. Download backups regularly (**Settings → Download backup**).

---

## 3. Folder structure

```
finance-manager/
├─ index.html               Page shell (also applies dark mode before load)
├─ .env.example             Template for Supabase settings
├─ supabase/schema.sql      Database tables + security rules (run once in Supabase)
└─ src/
   ├─ main.tsx              Starts React
   ├─ App.tsx               Providers + page routes
   ├─ types.ts              Shapes of all data (Transaction, Category, Budget…)
   ├─ index.css             Tailwind setup, dark mode, animations
   │
   ├─ data/                 ── HOW data is stored ──
   │  ├─ repository.ts      The interface every storage backend implements
   │  ├─ localRepository.ts Browser storage implementation
   │  ├─ supabaseRepository.ts  Supabase implementation (+ creates the client)
   │  └─ auth.ts            Sign up / sign in (local + Supabase)
   │
   ├─ lib/                  ── WHAT the numbers are (pure logic, unit-tested) ──
   │  ├─ calculations.ts    Totals, savings, budget %, alerts, chart series
   │  ├─ insights.ts        Rule-based "financial assistant"
   │  ├─ report.ts          Monthly report + plain-English overview
   │  ├─ recurring.ts       Creates due recurring transactions
   │  ├─ validation.ts      Form + backup-file validation
   │  ├─ exporters.ts       CSV, JSON backup, PDF
   │  ├─ format.ts          PKR formatting, safe money maths, dates
   │  ├─ defaults.ts        Default categories & colours
   │  ├─ sampleData.ts      Demo data (only when you ask for it)
   │  └─ finance.test.ts    Unit tests
   │
   ├─ context/              ── App-wide state ──
   │  ├─ AuthContext.tsx    Who is signed in
   │  ├─ DataContext.tsx    Your data + every action (add, edit, delete…)
   │  ├─ ThemeContext.tsx   Light / dark / system
   │  └─ ToastContext.tsx   Pop-up messages
   │
   ├─ components/           ── Reusable UI pieces ──
   │  ├─ ui.tsx             Button, Card, Modal, inputs, progress bar, month switcher…
   │  ├─ TransactionForm.tsx    Add/edit income or expense
   │  ├─ TransactionList.tsx    Search, filter, sort, edit, delete
   │  ├─ CategoryManager.tsx    Add/rename/recolour/delete categories & sources
   │  ├─ MonthTypePage.tsx      Shared layout of Income & Expenses pages
   │  ├─ StatCard.tsx, charts.tsx, ErrorBoundary.tsx
   │  └─ layout/Layout.tsx      Sidebar + mobile menu
   │
   └─ pages/                One file per screen
      AuthPage, DashboardPage, TransactionsPage, IncomePage, ExpensesPage,
      BudgetPage, RecurringPage, AnalyticsPage, ReportsPage, InsightsPage, SettingsPage
```

### How a click becomes saved data

```
Page (e.g. ExpensesPage)
  → TransactionForm validates input (lib/validation.ts)
    → DataContext.addTransaction()
      → Repository.saveTransactions()   (local or Supabase)
        → only if the save succeeds is the screen updated
  → Dashboard/Reports recalculate from data (lib/calculations.ts)
```

All totals are **calculated from your transactions every time**; nothing is stored as a separate total that could get out of sync.

---

## 4. Database design

Four tables, each with a `user_id` column linking it to the signed-in user:

| Table | Holds | Key columns |
|---|---|---|
| `categories` | Expense categories **and** income sources | `name`, `kind` (`income`/`expense`), `color`, `is_default` |
| `transactions` | Every income/expense | `type`, `title`, `amount`, `category_id`, `date`, `payment_method`, `notes`, `recurring_id`, `is_sample` |
| `budgets` | One row per user per month | `month` (`YYYY-MM`), `total`, `category_limits` (JSON: category id → limit) |
| `recurring_rules` | Templates for repeating items | `amount`, `day_of_month`, `start_month`, `end_month`, `active`, `generated_months` |

**Relationships**

- `transactions.category_id → categories.id`. A category **can't be deleted while transactions use it**; the app tells you how many use it.
- `recurring_rules.category_id → categories.id`
- `transactions.recurring_id → recurring_rules.id` (optional). Deleting a rule **keeps** the transactions it already created.
- `budgets` has a unique `(user_id, month)`, so each month has at most one budget.

**Security:** Row Level Security (RLS) is enabled on every table, with the rule `user_id = auth.uid()`. The database itself refuses to show or change another user's rows, even if someone tampers with the browser code.

**Previous months are never deleted automatically.** Each month's budget is separate, and "Reset" only clears the budget for the month you're viewing (transactions are untouched).

---

## 5. Switch to Supabase (cloud database)

1. Create a free account and project at [supabase.com](https://supabase.com).
2. In your project, open **SQL Editor → New query**, paste the full contents of `supabase/schema.sql`, and click **Run**.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. In the `finance-manager` folder, copy `.env.example` to `.env.local`:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Then edit `.env.local`:

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

5. Stop the dev server (Ctrl+C) and run `npm run dev` again. The sidebar now says **Cloud sync**.

**About keys:** the `anon` key is *meant* to be public, and RLS protects your data. **Never** put the `service_role` key in this app or any frontend code. `.env.local` is already in `.gitignore`, so it won't be committed.

**Email confirmation:** Supabase asks new users to confirm their email by default (it is turned off in the live FinTrack project). After signing up, click the link in the email, then sign in. (You can turn this off under Authentication → Providers → Email.)

**Moving local data to Supabase:** in local mode, go to **Settings → Download backup**. Switch to Supabase, sign up, then use **Settings → Restore backup**.

---

## 6. Deploy (put it online)

The app is a static website, so any static host works. With **Vercel** (free):

1. Push the `finance-manager` folder to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the repo.
3. Framework preset: **Vite**. Build command `npm run build`, output folder `dist`.
4. If you use Supabase, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Environment Variables**.
5. Deploy. Then, in Supabase → **Authentication → URL Configuration**, set the Site URL to your Vercel address.

Netlify and Cloudflare Pages work the same way. The app uses `#/` URLs, so no extra routing setup is needed.

> Deploy **with Supabase**. A deployed site in local mode still stores data only in each visitor's own browser.

---

## 7. How the numbers are calculated

| Value | Formula |
|---|---|
| Total income | Sum of income transactions in the month |
| Total expenses | Sum of expense transactions in the month |
| **Savings** | Income − Expenses (negative = you spent more than you earned) |
| **Remaining budget** | Monthly budget − Expenses |
| **Budget usage %** | Expenses ÷ Monthly budget × 100 |
| Average daily spending | Expenses ÷ days (all days for past months; days so far for the current month) |
| Category alerts | 75% → warning · 90% → critical · 100%+ → limit reached/exceeded |

Money is added in paisa (whole numbers) internally, so `0.1 + 0.2` errors can't creep into totals. Run `npm test` to see the checks, including your example: budget 50,000, income 60,000, expenses 32,000 → remaining 18,000, savings 28,000.

---

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `npm` is not recognized | Install Node.js, then close and reopen the terminal. |
| Port 5173 already in use | Another dev server is running. Close it, or run `npm run dev -- --port 5174`. |
| Blank page | Open the browser console (F12 → Console) and read the red error. Try `npm install` again. |
| "Could not save: browser storage is full" | Download a backup, remove sample data, or switch to Supabase. |
| Data disappeared (local mode) | Browser data was cleared, or you're in a private window / different browser. Restore your latest backup. |
| Supabase "Database error: … row-level security" | `schema.sql` wasn't run fully. Run it again (it's safe to re-run). |
| Supabase sign-up says check your email | Expected. Confirm the email, then sign in. |
| Changed `.env.local` but nothing happened | Restart `npm run dev`. Env values are read only at startup. |
| PDF shows missing characters | The PDF uses built-in fonts that only support basic Latin text, so Urdu or emoji in titles are left out. The CSV export keeps everything. |

---

## 9. Feature checklist & known limitations

**Working and tested:** sign up/in/out · dashboard with 6 cards + budget bar + month navigation · income & expense add/edit/delete · custom categories & sources · search, filters (type, category, payment method, date range), sorting · monthly & category budgets with 75/90/100% alerts, copy from last month, reset · recurring monthly rules · 7 analytics charts · monthly report with previous-month comparison, PDF & CSV export · rule-based insights · full transaction history + CSV · JSON backup & validated restore · sample data load/remove · light/dark/system theme · mobile layout.

**Limitations (honest list):**

- **Restore in Supabase mode** runs as several requests, not one database transaction. If your connection drops mid-restore, run the restore again with the same file.
- **Recurring rules** are monthly only, and transactions are created when you open the app (not in the background).
- **Local mode** doesn't encrypt data at rest and has no password reset (see section 2).
- Currency is fixed to PKR.
- The app records finances manually. It never connects to banks or moves money.
