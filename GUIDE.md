# FinTrack ko online chalane ki mukammal guide

> **Aapki app ka address:** https://fintrack-plum-alpha.vercel.app
> Setup mukammal hai: Supabase (database), GitHub (Muneeb1214-UNSM/fintrack, private) aur Vercel (auto-deploy) teeno jur chuke hain. Neeche wale steps 1–4 ho chuke hain; rozana use ke liye step 5–7 dekhein.

Is guide ke baad:

- App ka apna web address hoga (jaise `https://fintrack-abc.vercel.app`), jo mobile aur computer dono par khulega.
- Mobile par yeh app ki tarah install ho jayegi (home screen par icon).
- Aap aur doosre log apna apna account bana sakenge. Har shakhs sirf apna data dekhega.
- Aap jab chahein app update kar sakenge, aur sab users ko naya version mil jayega.

Sab kuch **free** plans par chal jata hai. Kul waqt: takreeban 45–60 minute (pehli dafa).

---

## 0. Samajh lein: 3 hisse

| Hissa | Kaam | Service (free) |
|---|---|---|
| **Code** | App ka code mehfooz rakhna, updates ka record | GitHub |
| **Database** | Sab users ke accounts aur data | Supabase |
| **Website** | App ko internet par chalana | Vercel |

Flow: aap code badalte hain → GitHub par bhejte hain → Vercel khud naya version live kar deta hai.

> **Zaroori:** Project folder (`finance-manager`) apne computer par kisi pakki jagah rakhein, jaise `Documents\finance-manager`. Isi folder se aap aage updates karenge.

---

## 1. Supabase (database aur login)

1. https://supabase.com par jayen → **Start your project** → GitHub ya email se account banayen.
2. **New project** dabayen:
   - Name: `fintrack`
   - Database password: mazboot password banayen aur kahin mehfooz likh lein (yeh app mein nahi lagta).
   - Region: **Singapore** ya **Mumbai** (Pakistan se qareeb, app tez chalegi).
3. Project ban jaye to bayen menu se **SQL Editor** kholein → **New query**.
4. Project folder mein `supabase/schema.sql` file kholein, saara text copy karein, SQL Editor mein paste karein → **Run**.
   - "Success. No rows returned" aaye to theek hai.
5. **Project Settings → API** (ya **API Keys**) par jayen aur do cheezein copy karein:
   - **Project URL** (jaise `https://abcdxyz.supabase.co`)
   - **anon / public** key (ya **publishable** key, `sb_publishable_...`)

> ⚠️ **service_role** ya **secret** key kabhi bhi app mein, GitHub par ya kisi ko na dein. Woh key saari security bypass karti hai. App ko sirf **anon/publishable** key chahiye. Woh public hone ke liye hi bani hai, kyunki data ki hifazat database ke "Row Level Security" rules karte hain.

---

## 2. GitHub (code ka ghar)

Git is computer par pehle se install hai, aur project mein pehla commit bhi ho chuka hai.

1. https://github.com par account banayen (ya login karein).
2. Upar **+** → **New repository**:
   - Name: `fintrack`
   - **Private** select karein
   - "Add a README" waghera kuch **na** chunein
   - **Create repository**
3. PowerShell kholein aur project folder mein jayen (path apne hisaab se badlein):

```powershell
cd "$HOME\Documents\finance-manager"
```

4. Neeche wali commands chalayen. `YOUR-USERNAME` ki jagah apna GitHub username likhein:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/fintrack.git
```

```powershell
git push -u origin main
```

Pehli dafa ek browser window khulegi jahan GitHub mein sign in karke allow karna hoga. Phir GitHub page refresh karein, aapki files nazar aayengi.

> `.env.local` file (agar banayi ho) GitHub par **nahi** jati. Yeh `.gitignore` mein pehle se shamil hai.

---

## 3. Vercel (app ko online karna)

1. https://vercel.com → **Sign Up** → **Continue with GitHub**.
2. **Add New… → Project** → apni `fintrack` repository ke saath **Import**.
3. Framework khud **Vite** detect hoga. Build settings mat badlein.
4. **Environment Variables** khol kar yeh do add karein (step 1 wali values):

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | aapka Project URL |
| `VITE_SUPABASE_ANON_KEY` | aapki anon / publishable key |

5. **Deploy** dabayen. 1–2 minute baad aapko address milega, jaise `https://fintrack-abc.vercel.app`.

> Agar environment variables bhool gaye to app "Local mode" mein chalegi (data sirf us browser mein rahega). Aisa ho to Vercel → Project → **Settings → Environment Variables** mein add karein, phir **Deployments** → sab se upar wale par **⋯ → Redeploy**.

---

## 4. Supabase ko app ka address batana

Yeh zaroori hai, warna confirmation aur password-reset emails ke links kaam nahi karenge.

Supabase → **Authentication → URL Configuration**:

- **Site URL:** apna Vercel address, jaise `https://fintrack-abc.vercel.app`
- **Redirect URLs** mein **Add URL** se yeh dono daalein:
  - `https://fintrack-abc.vercel.app/**`
  - `http://localhost:5173/**` (computer par testing ke liye)

**Save** karein.

Ab app kholein → **Create an account** → email confirm karein → sign in. Settings page par "Storage: **Supabase cloud**" likha hona chahiye.

---

## 5. Mobile aur computer par install

**Android (Chrome):**
1. Chrome mein apna app address kholein.
2. Upar **⋮** menu → **Add to Home screen** ya **Install app**.
3. Home screen par green FinTrack icon aa jayega. Yeh alag app ki tarah poori screen par khulti hai.

**iPhone (Safari zaroori hai):**
1. Safari mein address kholein.
2. Neeche **Share** button (⬆️ wala dabba) → **Add to Home Screen** → **Add**.

**Computer (Chrome / Edge):**
- Address bar ke right mein install icon (🖥️⬇) par click karein, ya menu → **Install FinTrack**.

Aik hi account se mobile aur computer dono par sign in karein. Data dono jagah same hoga, kyunki woh Supabase mein hai.

> Internet ke baghair app ki screens khul jati hain, lekin data load ya save karne ke liye internet chahiye.

---

## 6. Doosre logon ko dena

- Bas apna app address (link) share karein. Har shakhs **Create an account** se apna account banaye.
- Har user ka data alag hai. Database rules (RLS) ki wajah se koi doosre ka data nahi dekh sakta.
- **Imandari ki baat:** Supabase project ke malik hone ki wajah se *aap* Supabase dashboard mein sab ka data dekh sakte hain. Logon ko yeh bata dein.

**Email ki had (zaroori):** Supabase ki free email service ghante mein sirf chand emails bhejti hai. Agar zyada log sign up karein to kuch logon ko confirmation email nahi milegi. Is ke do hal hain:
1. **Asaan:** Supabase → **Authentication → Sign In / Providers → Email** → **Confirm email** band kar dein. Phir log foran sign in kar sakenge (lekin ghalat email se bhi account ban sakega).
2. **Behtar:** Apni email service (jaise Resend ya Brevo, dono ka free plan hai) ko **Authentication → Emails → SMTP Settings** mein jorein.

**Password bhool gaye?** Sign-in page par **Forgot password?** → email → link isi device aur browser mein kholein → naya password. Sign in hone ke baad **Settings → Change password** se bhi badal sakte hain.

---

## 7. App update karna (jab bhi chahein)

1. Code badlein: khud, ya Claude se kahein. Project folder kholein aur badlao bata dein.
2. Computer par check karein:

```powershell
npm run dev
```

Browser mein http://localhost:5173 kholein aur dekh lein ke sab theek hai. Band karne ke liye PowerShell mein `Ctrl + C`.

3. Tests aur build check karein:

```powershell
npm test
```

```powershell
npm run build
```

4. GitHub par bhejein (message apne hisaab se likhein):

```powershell
git add -A
```

```powershell
git commit -m "Naya feature: ..."
```

```powershell
git push
```

5. Vercel khud 1–2 minute mein naya version live kar deta hai (Vercel dashboard → **Deployments** mein dekh sakte hain).
6. Jin logon ne app khuli rakhi hai, unhein neeche **"A new version of FinTrack is available → Update"** nazar aayega. Baqi logon ko agli dafa app kholne par naya version mil jayega.

**Database mein badlao wala update:** Agar kisi update mein `supabase/schema.sql` badli ho (naya column ya table), to `git push` se **pehle** Supabase SQL Editor mein nayi `schema.sql` dobara chalayen. Yeh file dobara chalane par purana data nahi mitata.

**Ghalti ho jaye to:** Vercel → **Deployments** → pichla theek version → **⋯ → Promote to Production**. Purana version foran wapas aa jata hai.

---

## 8. Computer par cloud mode test karna (optional)

Project folder mein `.env.example` ki copy banayen aur naam `.env.local` rakhein. Is mein apni dono values bharein:

```
VITE_SUPABASE_URL=https://abcdxyz.supabase.co
VITE_SUPABASE_ANON_KEY=aapki-anon-ya-publishable-key
```

Phir `npm run dev` chalayen. Ab local app bhi Supabase se juri hogi. Yeh file GitHub par nahi jati.

---

## 9. Purana (local) data cloud mein le jana

Agar aapne pehle Local mode mein entries ki hain:
1. Purani app (local) mein **Settings → Download backup** (JSON file).
2. Nayi online app mein sign in → **Settings → Restore backup** → woh file chunein.

---

## 10. Data ki hifazat aur limits

- Har mahine **Settings → Download backup** kar ke file mehfooz rakhein.
- Supabase free plan: agar project **7 din tak bilkul use na ho** to "pause" ho jata hai. Dashboard se **Restore** dabane par wapas chal parta hai, data nahi mitata. Rozana use mein yeh masla nahi hoga.
- Free plan mein 500 MB database hai, jo hazaron users ki transactions ke liye kaafi hai.
- App kisi bank se nahi judti aur koi paisa transfer nahi karti. Yeh sirf aapki likhi hui entries ka hisaab hai.

---

## Masle aur hal

| Masla | Hal |
|---|---|
| Settings mein "This browser only" likha hai | Vercel mein environment variables add karke **Redeploy** karein (step 3) |
| "Email link is invalid or has expired" | Naya link mangwayen. Link usi device/browser mein kholein jahan se mangwaya tha |
| Confirmation email nahi aayi | Spam folder dekhein. Email ki had ke liye step 6 dekhein |
| "Database error: ..." | Supabase mein `schema.sql` dobara chalayen. Project paused ho to Restore karein |
| Mobile par "Install" ka option nahi | Android par Chrome, iPhone par Safari istemal karein. Address `https://` se shuru ho |
| Update ke baad bhi purana version | App band karke dobara kholein, ya "Update" banner dabayen |
| `git push` par login error | `git push` dobara chalayen aur browser mein GitHub sign-in allow karein |
