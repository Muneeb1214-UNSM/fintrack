# FinTrack: Technical Documentation

**Live app:** https://fintrack-plum-alpha.vercel.app
**Repository:** `Muneeb1214-UNSM/fintrack` (private)
**Version:** 1.0.0

| Document | For whom |
|---|---|
| **DOCUMENTATION.md** (this file) | Developers: architecture, data, security, deployment, maintenance |
| [README.md](README.md) | Quick start: run locally, folder overview, troubleshooting |
| [GUIDE.md](GUIDE.md) | Owner/users, in Roman Urdu: going online, installing on a phone, sharing, updating |
| In-app **"How it works"** page (`/help`) | End users, in English or Roman Urdu |

---

## Table of contents

1. [Overview](#1-overview)
2. [Features](#2-features)
3. [Tech stack](#3-tech-stack)
4. [Architecture](#4-architecture)
5. [Financial model and formulas](#5-financial-model-and-formulas)
6. [Data model](#6-data-model)
7. [Authentication and security](#7-authentication-and-security)
8. [Progressive Web App (mobile)](#8-progressive-web-app-mobile)
9. [User guidance system](#9-user-guidance-system)
10. [UI, animation and stability](#10-ui-animation-and-stability)
11. [Local development](#11-local-development)
12. [Configuration](#12-configuration)
13. [Deployment and releases](#13-deployment-and-releases)
14. [Testing](#14-testing)
15. [Browser storage keys](#15-browser-storage-keys)
16. [Maintenance tasks](#16-maintenance-tasks)
17. [Known limitations](#17-known-limitations)

---

## 1. Overview

FinTrack is a personal finance manager for recording income and expenses in **Pakistani Rupees (PKR)**. It is built for daily use on phones and computers.

Its central idea is **two separate accounts**:

- **Budget account:** the amount a user plans to spend in a month (food, transport, shopping…).
- **Income account:** money actually received (salary, freelancing, business…).

Every expense is marked as paid **from budget** or **from income**, so each account has its own remaining balance and the two are never mixed.

**What FinTrack does not do:** it never connects to a bank, never reads bank data and never moves money. Every number in the app is one the user typed in.

---

## 2. Features

| Area | Features |
|---|---|
| **Dashboard** | Animated hero card with the month's balance and a budget ring; Overview / Budget account / Income account tabs; stat cards; income-vs-expense and category charts; recent transactions; insights; month switcher |
| **Transactions** | Add / edit / delete income and expenses; title, amount, category or source, date, payment method (Cash, JazzCash, Easypaisa, Bank, Card, Other), paid-from, notes; search, filter (type, category, method, date range), sort; CSV export |
| **Income & Expenses pages** | Per-month lists and totals; manage categories and income sources (add, rename, recolour, delete, blocked while in use) |
| **Budget** | Monthly total and per-category limits; alerts at 75% (warning), 90% (critical) and 100% (reached/exceeded); "Copy last month"; reset for the current month only |
| **Recurring** | Monthly rules (day of month, start/end month, active toggle) that create transactions automatically when the app opens; a deleted generated transaction is not re-created |
| **Analytics** | Seven charts: monthly trend, daily, weekly, weekday, category split, and more |
| **Reports** | Monthly report with previous-month comparison and a plain-language summary; PDF and CSV export |
| **Insights** | Rule-based tips (no AI service, no data leaves the app) |
| **Settings** | Profile, theme (light / dark / system), change password (cloud), JSON backup and validated restore, optional sample data that is labelled and removable |
| **Guidance** | Welcome tour, "Getting started" checklist, "How it works" help page, all in English and Roman Urdu |
| **Mobile** | Installable PWA, bottom navigation with a "+" quick-add button, works offline (app shell), update prompt |

---

## 3. Tech stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 18.3 | UI components |
| TypeScript | 5.7 (strict) | Type safety |
| Vite | 6 | Dev server and production bundler |
| Tailwind CSS | 4 (`@tailwindcss/vite`) | Styling, dark mode (`@custom-variant dark`), keyframe animations (`@theme`) |
| React Router | 6.28 (`HashRouter`) | Routing via `#/` URLs, so static hosting needs no rewrites |
| Recharts | 2.15 | Charts |
| lucide-react | 0.468 | Icons |
| jsPDF + jspdf-autotable | 2.5 / 3.8 | PDF reports (lazy-loaded) |

### Backend
| Technology | Purpose |
|---|---|
| Supabase (PostgreSQL), region Mumbai (`ap-south-1`) | Cloud database |
| Supabase Auth (email + password, PKCE flow) | Accounts, sessions, password reset |
| Row Level Security | Per-user data isolation, enforced by the database |
| `@supabase/supabase-js` 2.x | Client library |

### Mobile / PWA
| Technology | Purpose |
|---|---|
| vite-plugin-pwa 1.3 (`generateSW`) | Manifest, service worker generation |
| Workbox 7 / workbox-window | Precaching, offline app shell, update detection |

### Tooling and hosting
| Technology | Purpose |
|---|---|
| Vitest 2 | Unit tests for all financial logic |
| GitHub | Source control |
| Vercel | Static hosting with auto-deploy from `main` |

---

## 4. Architecture

FinTrack is a **single-page application** with no custom server. The browser talks directly to Supabase, and the database's security rules decide what each user may see.

```
 ┌───────────────────────── Browser / installed PWA ─────────────────────────┐
 │                                                                           │
 │  pages/*  ──►  components/*                                               │
 │     │                                                                     │
 │     ▼                                                                     │
 │  context/DataContext ── lib/* (pure calculations, validation, reports)    │
 │     │                                                                     │
 │     ▼                                                                     │
 │  data/repository.ts  (interface)                                          │
 │     ├── localRepository.ts     → localStorage (offline / no-setup mode)   │
 │     └── supabaseRepository.ts  → HTTPS ──────────────┐                    │
 │                                                     │                    │
 │  Service worker (Workbox): caches the app shell      │                    │
 └──────────────────────────────────────────────────────┼────────────────────┘
                                                        ▼
                                   Supabase: Auth + PostgreSQL (RLS on)

 GitHub (main) ──push──► Vercel build (npm run build) ──► static files on CDN
```

### Layers

| Layer | Folder | Responsibility |
|---|---|---|
| **Pages** | `src/pages/` | One file per screen (Dashboard, Transactions, Income, Expenses, Budget, Recurring, Analytics, Reports, Insights, Settings, Help, Auth) |
| **Components** | `src/components/` | Reusable UI (`ui.tsx` primitives, forms, lists, charts, layout, tour, checklist) |
| **Context** | `src/context/` | App-wide state: `AuthContext`, `DataContext`, `ThemeContext`, `ToastContext` |
| **Logic** | `src/lib/` | Pure functions: `calculations.ts`, `insights.ts`, `report.ts`, `recurring.ts`, `validation.ts`, `exporters.ts`, `format.ts`, `guide.ts` (guide content) |
| **Data** | `src/data/` | Storage backends behind one `Repository` interface, plus `auth.ts` |

### Key design decisions

- **Repository pattern.** `repository.ts` defines one interface. The app chooses **Supabase mode** when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set, otherwise **local mode**. No UI code depends on which backend is used.
- **Totals are never stored.** Every total is recalculated from transactions, so stored totals can never drift out of sync.
- **Save first, then update the screen.** `DataContext` updates state only after the repository confirms the write; failures show a toast and leave the screen unchanged.
- **Money in paisa.** Sums are done in whole paisa, which avoids floating-point drift such as `0.1 + 0.2`.
- **Hash routing** (`/#/budget`) works on any static host and inside the installed PWA without server rewrites.

### Routes

| Path | Page |
|---|---|
| `/` | Dashboard |
| `/transactions` | All transactions |
| `/income`, `/expenses` | Monthly income / expense lists |
| `/budget` | Budget and category limits |
| `/recurring` | Recurring rules |
| `/analytics` | Charts |
| `/reports` | Monthly report and exports |
| `/insights` | Tips |
| `/settings` | Profile, theme, password, backup |
| `/help` | "How it works" (`?topic=<id>` opens a section) |

---

## 5. Financial model and formulas

All formulas live in `src/lib/calculations.ts` and apply to one calendar month.

| Value | Formula |
|---|---|
| Income | Sum of income transactions |
| Expenses | Sum of all expense transactions |
| **Balance / Savings** | Income − all expenses (negative = overspent) |
| Budget expenses | Expenses with `paidFrom = 'budget'` (missing = budget, for older records) |
| Income expenses | Expenses with `paidFrom = 'income'` |
| **Remaining budget** | Monthly budget − budget expenses |
| Budget usage % | Budget expenses ÷ monthly budget × 100 |
| **Remaining income** | Income − income expenses |
| Income used % | Income expenses ÷ income × 100 |
| Average daily spending | Expenses ÷ days (past months: all days; current month: days so far) |
| Category alert level | < 75% ok · ≥ 75% warning · ≥ 90% critical · ≥ 100% reached/exceeded |

Only **budget** expenses count against the monthly budget and category limits. Each month's budget is independent, and earlier months are never changed automatically.

---

## 6. Data model

The schema is in [`supabase/schema.sql`](supabase/schema.sql). It is safe to re-run and also upgrades older databases. Local mode stores the same shapes (`src/types.ts`) as JSON in `localStorage`.

```
auth.users 1 ──< categories ──< transactions >── recurring_rules
          1 ──< budgets  (unique per user + month)
          1 ──< recurring_rules
```

| Table | Key columns | Notes |
|---|---|---|
| `categories` | `name`, `kind` (`income`/`expense`), `color`, `is_default` | Unique name per user and kind (case-insensitive) |
| `transactions` | `type`, `title`, `amount > 0`, `category_id`, `date`, `payment_method`, `paid_from`, `notes`, `recurring_id`, `is_sample` | Category delete is `restrict`; rule delete sets `recurring_id` to null |
| `budgets` | `month` (`YYYY-MM`), `total`, `category_limits` (JSON) | One row per user per month |
| `recurring_rules` | `amount`, `day_of_month`, `start_month`, `end_month`, `active`, `paid_from`, `generated_months` | `generated_months` prevents duplicates |

Every table has `user_id` referencing `auth.users` with `on delete cascade`. Deleting a user in Supabase deletes all of that user's data.

---

## 7. Authentication and security

### Accounts
- **Supabase mode:** email + password, PKCE flow. Email confirmation is currently **off** in the live project, so users can sign in right after sign-up.
- **Password reset:** "Forgot password?" sends an email link. The link returns to the app, which shows a "Set new password" screen (`PASSWORD_RECOVERY` event). Signed-in users can change their password in Settings.
- **Local mode:** accounts exist only in that browser, and there is no password reset.

### Data protection
- **Row Level Security** is on for all four tables with one policy per table: `user_id = auth.uid()` for select, insert, update and delete.
- The `anon` role has **no** table access. Only `authenticated` users can reach the tables, and only their own rows.
- Isolation was verified against the live database: a second user could not read, insert into or delete the first user's rows, and anonymous requests were refused.

### Keys
- The frontend contains only the **publishable (anon) key**, which is designed to be public. RLS does the protecting.
- The **service_role / secret key must never** appear in this code, in `.env` files for the frontend, or in Vercel's `VITE_*` variables.
- `.env.local` is git-ignored.

### Supabase URL configuration
- Site URL: `https://fintrack-plum-alpha.vercel.app`
- Redirect URLs: `https://fintrack-plum-alpha.vercel.app/**`, `http://localhost:5173/**`

---

## 8. Progressive Web App (mobile)

Configured in `vite.config.ts` with `vite-plugin-pwa`:

- **Manifest:** name "FinTrack", theme colour `#059669`, standalone display, icons 192 / 512 / maskable 512 and an Apple touch icon (generated by `scripts/make-icons.mjs`).
- **Service worker:** Workbox `generateSW` precaches the built files (up to 3 MB each), with `navigateFallback` to `index.html`. The app opens offline; saving data still needs an internet connection in cloud mode.
- **Updates:** `registerType: 'prompt'`. When a new deploy is detected, `UpdatePrompt.tsx` shows "A new version of FinTrack is available". **Update** activates the new service worker and reloads, with a 1.5 s reload fallback.
- **Offline banner:** `Layout.tsx` shows an amber bar while the device is offline.

**Install:** on Android Chrome use the menu, then *Install app* / *Add to Home screen*. On iPhone Safari use Share, then *Add to Home Screen*.

---

## 9. User guidance system

All guide text is in `src/lib/guide.ts`, in English (`en`) and Roman Urdu (`ur`). The language choice is saved in `pfm:guideLang` and kept in sync across components with the `pfm:guide-lang` event.

| Piece | File | Behaviour |
|---|---|---|
| **Welcome tour** | `WelcomeTour.tsx` | 5 slides, auto-opens once per user (`pfm:tourDone:<userId>`); keyboard arrows; replay from the Help page (`openTour()` → `pfm:open-tour` event) |
| **Getting started** | `GettingStarted.tsx` | 5-step checklist ticked from **real data**: budget set, income added, expense added, app installed, help visited; can be hidden (`pfm:gsHidden:<userId>`) |
| **How it works** | `pages/HelpPage.tsx` | Two-accounts illustration and 9 accordion sections (idea, adding, editing, budget, recurring, reports, install, privacy, FAQ); `?topic=` deep links |
| **Quick add** | `QuickAddSheet.tsx` | The "+" button asks *Expense from budget / Expense from income / Income*, each with a one-line explanation |
| **Language toggle** | `LangToggle.tsx` | English ⇄ Roman Urdu pill |

To change guide wording, edit `src/lib/guide.ts` only. Each entry has both `en` and `ur` strings.

---

## 10. UI, animation and stability

- **Design system** (`src/components/ui.tsx`): gradient primary buttons, translucent blurred cards, modals that slide up as a bottom sheet on phones and scale in on desktop, empty states, skeleton loaders, month switcher.
- **Animations** (`src/index.css`): fade, slide-up, slide-in-left, sheet-up, scale-in, pop, float, shimmer, pulse-ring; `.stagger` delays list items; `.lift` adds hover lift.
- **Animated numbers** (`AnimatedNumber.tsx`): PKR amounts and percentages count up. A timer guarantees the **exact final value** even if the browser pauses animation frames.

**Stability safeguards**
- `prefers-reduced-motion` turns animations off.
- `main.tsx` checks that the browser is drawing frames. If not (hidden tab, battery saver, embedded viewers), it adds `html.no-anim`, which disables animations so no content stays faded out.
- `ErrorBoundary.tsx` catches render errors and shows a recovery screen instead of a blank page.
- Loading shows skeleton placeholders rather than an empty screen.

---

## 11. Local development

Requirements: **Node.js 20+**.

```powershell
npm install
```

```powershell
npm run dev
```

The app opens at http://localhost:5173.

| Script | Action |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm test` | Vitest unit tests |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | Type check, then production build to `dist/` (includes the service worker) |
| `npm run preview` | Serve the production build locally |

Without `.env.local`, the app runs in **local mode** (data in the browser). With it, it uses Supabase.

---

## 12. Configuration

| Variable | Where | Value |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env.local` and Vercel → Settings → Environment Variables | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | same | Supabase **publishable** key (`sb_publishable_…`) |

`VITE_*` variables are embedded in the public bundle at build time. Put **only** public values in them. After changing them in Vercel, redeploy.

---

## 13. Deployment and releases

**Pipeline:** push to `main` on GitHub → Vercel builds with `npm run build` → publishes `dist/` (about 30 seconds).

**Release checklist**
1. `npm test` passes.
2. `npm run build` succeeds.
3. Commit with a clear message, then `git push`.
4. Wait for Vercel to show the deploy as *Ready*.
5. Open the live site. Installed apps show the update prompt on their next open.

**Database changes:** edit `supabase/schema.sql` using additive, re-runnable statements (`add column if not exists`), then run it in Supabase → SQL Editor *before* deploying code that needs it.

**Rollback:** in Vercel → Deployments, choose an earlier deployment → *Promote to Production*. Or `git revert` the commit and push.

---

## 14. Testing

- **Unit tests:** `src/lib/finance.test.ts` has 28 tests covering PKR formatting and paisa-safe sums, monthly summaries, the budget/income split, alert levels and category limits, chart series, recurring generation, insights and reports, input validation (including CSV formula-injection protection), backup validation, and local-repository CRUD with user separation.
- **Manual checks done for the current release:** phone (375 px) and desktop (1280 px) layouts, dark mode, welcome tour in both languages, quick-add flow, help deep links, animated numbers reaching exact values, RLS isolation between two users, password-reset flow, PWA update prompt.
- **Not yet automated:** end-to-end browser tests.

---

## 15. Browser storage keys

| Key | Purpose |
|---|---|
| `pfm:theme` | Light / dark / system |
| `pfm:users`, `pfm:session` | Local-mode accounts and session |
| *(per-user data keys)* | Local-mode data (categories, transactions, budgets, recurring) |
| `pfm:dashTab` | Last dashboard tab |
| `pfm:guideLang` | Guide language (`en` / `ur`) |
| `pfm:tourDone:<userId>` | Welcome tour finished |
| `pfm:gsHidden:<userId>` | Getting-started card hidden |
| `pfm:installSeen`, `pfm:helpVisited` | Checklist progress |

In cloud mode, financial data is **not** kept in these keys. It lives in Supabase.

---

## 16. Maintenance tasks

| Task | How |
|---|---|
| Remove a user and their data | Supabase → Authentication → Users → delete user (cascades to all rows) |
| Clean up test accounts | Delete users named `fintrack.test.*@example.com` in Supabase → Authentication |
| Turn email confirmation on | Supabase → Authentication → Sign In / Providers → Email → *Confirm email* (users must then click the email link before signing in) |
| Change the live domain | Update Vercel domains **and** Supabase Site URL / Redirect URLs |
| Regenerate icons | `node scripts/make-icons.mjs` |
| User backups | Users: Settings → Download backup (JSON). Restore validates the file first |
| Supabase free plan | Projects pause after about a week of no activity. Open the dashboard to resume it |

---

## 17. Known limitations

- **Recurring rules are monthly only**, and they run when the app is opened, not in the background.
- **Restore in cloud mode** runs as several requests, not one database transaction. If the connection drops mid-restore, run it again with the same file.
- **Offline:** the app opens offline, but cloud-mode saves need a connection. There is no offline write queue yet.
- **Local mode** does not encrypt data and has no password reset.
- **PDF export** uses built-in Latin fonts, so Urdu script and emoji are dropped from PDFs. CSV keeps everything.
- **Currency** is fixed to PKR.
- **Email** uses Supabase's built-in sender, which is rate-limited. For many users, configure custom SMTP in Supabase.
- **No end-to-end test suite** yet.
