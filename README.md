<div align="center">

# CivicIntent

**Say what you need. CivicIntent finds the shortest path through every office and does it for you, on the real pages, with your approval.**

An intent-based public-services portal built for **SNH'26 · Web Development · SNH-WD-05 "WebIntentOS: Intent-Based Web Navigation"**.

### [▶ Try it live: civicintent.amarsai.org](https://civicintent.amarsai.org)

[![Live site](docs/readme/badges/live-site.svg)](https://civicintent.amarsai.org)
[![85 tests passing](docs/readme/badges/tests.svg)](#run-it-locally)
[![MIT licence](docs/readme/badges/license.svg)](LICENSE)

![Next.js](docs/readme/badges/nextjs.svg)
![React](docs/readme/badges/react.svg)
![TypeScript](docs/readme/badges/typescript.svg)
![Tailwind CSS](docs/readme/badges/tailwind-css.svg)
![Zod](docs/readme/badges/zod.svg)
![Google Gemini](docs/readme/badges/gemini.svg)
![Groq](docs/readme/badges/groq.svg)
![Supabase](docs/readme/badges/supabase.svg)
![Vitest](docs/readme/badges/vitest.svg)
![Vercel](docs/readme/badges/vercel.svg)
![English, Hindi, Telugu, Tamil, Kannada](docs/readme/badges/languages.svg)

<img src="docs/screenshots/home.png" alt="CivicIntent home page: an isometric town of public offices, a request box asking 'What do you need done?', and example requests" width="900">

</div>

---

## The problem

Government and public-service websites make people learn their menus first:

> Click menu → open page → search → filter → open form → fill 8 fields → attach 4 files → pay → submit

People don't think in menus. They think in goals: *"Apply for an income certificate and pay the fee."*
That gap hits hardest for elderly people, first-time internet users and anyone more comfortable in their own language.

## What CivicIntent does

You type or speak one sentence, in **English, Hindi, Telugu, Tamil or Kannada**. CivicIntent:

1. **Understands** what you want (Gemini, with a rule-based backup that always works).
2. **Plans the shortest valid route** through the portal using a shortest-path search over a map of its pages and actions.
3. **Checks permissions** for every step before anything happens.
4. **Shows you the plan in plain words** and waits for your yes.
5. **Does the work on the real pages:** forms fill in, documents get attached, pages change in front of you.
6. **Asks again before money or decisions**, verifies every step, retries once if a payment gateway fails.
7. **Records everything** in an audit trail, and tells you how many clicks you saved.

It is **not a chatbot overlay**: the engine changes the actual application state, and you watch it happen.

| Your plan | Working on the real page |
|---|---|
| <img src="docs/screenshots/plan.png" alt="Task card listing a 6-step plan with an 'I'll ask you first' note on the payment step" width="440"> | <img src="docs/screenshots/working.png" alt="The real application form, highlighted, while the task card shows CHECKING. with the first three steps ticked" width="440"> |
| **It asks before paying** | **Done, with clicks saved** |
| <img src="docs/screenshots/ask.png" alt="Payment page open while the task card asks 'Shall I pay ₹30 now?'" width="440"> | <img src="docs/screenshots/done.png" alt="Application submitted with number KR-2026-004503 while the task card shows every step ticked" width="440"> |
| **Asks when a request is ambiguous** | **Works in five languages** |
| <img src="docs/screenshots/clarify.png" alt="Officer Anita asks to approve Ravi Kumar's application on the review queue; the card asks which of two Ravi Kumars" width="440"> | <img src="docs/screenshots/telugu.png" alt="Home page in Telugu" width="440"> |

## How the engine works

```mermaid
flowchart LR
    A["Request<br/>(text or voice, 5 languages)"] --> B["Understand<br/>Gemini · rules backup"]
    B -->|goal + details| C["Plan<br/>shortest path on the page graph"]
    C --> D["Permission check<br/>every step, by role"]
    D -->|plan in plain words| E["Your approval"]
    E --> F["Execute on real pages<br/>ask again before pay / send / decide"]
    F --> G["Verify each step<br/>retry once on gateway failure"]
    G --> H["Audit trail<br/>+ clicks saved"]
    B -.->|ambiguous| Q["Clarifying question<br/>'Which Ravi Kumar?'"]
    Q -.-> C
```

- **The AI never picks actions.** Gemini only extracts *what* you want (goal and details) as validated JSON. A deterministic planner decides *how*, so a plan is always valid and explainable.
- **Shortest valid workflow, literally.** Pages and actions form a graph. Each edge carries the clicks a person would need. Dijkstra's algorithm finds the route; a second search over menu-only edges measures the manual cost, which gives the **clicks saved** number.
- **Pluggable.** `src/engine/core.ts` knows nothing about CivicIntent. Any site plugs in with a manifest of pages, actions and goals. The engine tests prove it by running the same engine on a tiny made-up library site.
- **Role-aware.** The AI only reads the sentence; it does not know who is signed in. The run controller settles that with the role: an officer's *"send back KR-…, photo unclear"* becomes a decision with the reason saved for the citizen, and a request a role may not make (an officer paying a bill) is shown as **Not allowed** and logged.
- **Replayable.** The **How it works** page rebuilds every run from the activity log and replays it stage by stage: understand → plan → permission → run → verify → record, with the route drawn on the page graph.

## SNH-WD-05 checklist

| The brief asks for | Where it lives |
|---|---|
| Intent interpretation | `src/app/api/intent/route.ts` (Gemini), `src/engine/civic/rules.ts` (5-language rules) |
| Workflow generation | `plan()` and `shortestPath()` in `src/engine/core.ts` |
| Permission validation | `deniedSteps()` before running, role check on every step in `runPlan()` |
| Application / API execution | actions in `src/engine/civic/manifest.ts` drive the real store and pages |
| State verification | every action has a `verify` postcondition, shown as ✓ in the task card |
| Failure handling | retry on retryable failures; "Try this step again"; clear reasons |
| Recover or ask for clarification | clarifying questions, Stop, Not now, Continue from here |
| Auditable action trail / action history | Activity page; every engine step is logged with who, role, intent and result, and saved to the shared database, which stamps the signed-in account on every record |

The three example goals in the brief all work as written:

| Brief example | Request | Result |
|---|---|---|
| *"I need to compare these three products."* | `Compare old age pension, home repair aid and family health cover` | Side-by-side comparison, with the best one for this person explained |
| *"Find why this payment failed."* | `Why did my electricity payment fail?` | Opens payment history, finds the failed payment, explains the reason in plain words |
| *"Prepare this report using last month's data."* | `Prepare my report of last month's payments and applications` | Builds the monthly report, ready to download as PDF or CSV |

## Try these requests

| Request | What happens |
|---|---|
| `Apply for an income certificate and pay the fee` | Opens the form, fills 8 fields from the profile, attaches 4 documents, asks before paying ₹30, submits |
| `Pay my electricity bill` | Opens bills, asks, pays, receipt shown on the page |
| `Why was my application sent back? Fix it` | Reads the officer's note, swaps the unclear photo, asks, resubmits |
| `Which schemes can I get?` | Checks all 8 schemes against the profile |
| `The street light near Neem Lane is broken, please report it` | Fills the real complaint form and files it |
| `Approve Ravi Kumar's application` (as officer) | Asks which of the two Ravi Kumars, then approves |
| `Approve my own residence certificate` (as citizen) | **Blocked** by permissions, nothing changes, attempt logged |
| `Compare old age pension, home repair aid and family health cover` | Compares the three schemes and names the best fit |
| `Why did my electricity payment fail?` | Finds the failed payment and explains why; no money was taken |
| `Prepare my report of last month's payments and applications` | Builds last month's report as PDF or CSV |
| `Send back KR-2026-004390, the survey number is unclear` (as officer) | Sends it back with that reason, which the citizen sees |
| `Pay my electricity bill` (as officer) | **Not allowed**: only citizens pay bills; the attempt is logged |
| `Approve KR-2026-004402` (as admin) | **Not allowed**: admins see everything, but only officers decide |
| `నా కరెంటు బిల్లు కట్టు` · `மின் கட்டணத்தைச் செலுத்து` · `ನನ್ನ ವಿದ್ಯುತ್ ಬಿಲ್ ಪಾವತಿಸು` · `मेरा बिजली का बिल भर दो` | Same flows in Telugu, Tamil, Kannada and Hindi |

Tip: tick **"Demo: next payment fails once"** in the footer to watch the engine recover from a payment-gateway timeout.

## Three roles, three views

Log in on the **Log in** page with a role's email and password. Each person is a real account. Each role gets its own menu, home page, example requests, How it works view and permissions, and cannot open the other roles' pages.

<img src="docs/screenshots/login.png" alt="Log in page: email and password boxes, and cards explaining what a citizen, an officer and an admin can do" width="900">

| Role | Sample person | Home page shows | Can do | Cannot do |
|---|---|---|---|---|
| **Citizen** | Meera Sharma, Ravi Kumar (×2) | Applications that need a fix, bills due, services by life event | Apply, pay bills, fix and resubmit, check and compare schemes, file complaints, monthly reports | Approve or reject anything |
| **Officer** | Anita Nair | Review queue (oldest first), complaints in her town | Approve, send back with a reason, reject; update complaints with a note the citizen sees | Apply for services or pay bills |
| **Admin** | Kiran Joshi | Actions logged, clicks saved, failed payments, blocked actions, latest activity | See every action, payment and complaint on the portal | Decide on applications or complaints |

Citizens see only their own activity and engine runs; the admin sees everyone's.

## Shared across devices

A citizen on a phone and an officer on a laptop see the same records, live. File a complaint as Meera on one device and it appears in Anita's queue on the other within a second or two; her reply shows up on Meera's screen the same way.

- **Saves instantly, syncs in the background.** Every action is saved in the browser first, so the app never waits on the network. A sync module (`src/lib/sync.ts`) copies each change to Supabase and folds in changes from other devices as they happen.
- **Keeps working offline.** Changes made without a connection are queued and sent when it comes back. The dot next to the logged-in name shows *Saved to cloud*, *Saving…* or *Offline · saved on this device*.
- **Real login per role.** Each person has a Supabase account and logs in with email and password on `/login`. Before logging in, only Home, How it works, About, Help and Accessibility are open. After logging in, citizens, officers and admins each see only their own dashboard, menu and pages; opening another role's page sends you back to your own (`src/lib/access.ts`).
- **Locked down by the database.** Row level security lets only signed-in members read or change records in their workspace; without signing in there is no access at all. The database stamps who changed every record and when.
- **Reset demo data** resets the shared copy, and every open device reloads it.

## Built for everyone

- **Atkinson Hyperlegible**, designed by the Braille Institute for low-vision readers; no text under 14px; high-contrast colours.
- **Five languages** with matching Indian-script fonts (Anek Devanagari, Anek Telugu, Anek Tamil, Anek Kannada) and voice input in each.
- **Read aloud** for every plan, question and result.
- **Text size buttons (A− A A+)** that hold up to 200% browser zoom without breaking the layout.
- Large touch targets, full keyboard use, visible focus rings, and all motion stops when the device asks for reduced motion.
- Plain-language **Help**, **About** and **Accessibility** pages.

## Run it locally

The quickest way to try it is the live site: **https://civicintent.amarsai.org**. To run your own copy:

```bash
git clone https://github.com/AmarSai01/civicintent.git
cd civicintent
npm install
npm run dev
```

Open http://localhost:3000.

**Optional: AI understanding.** Without any key the rule-based parser handles every request above. To understand any sentence, add free keys in a `.env.local` file. Requests try **Gemini Lite → Gemini → Groq → rules** in that order; a model that is busy, rate-limited or slow is skipped for a minute, and repeated sentences are answered from a cache.

```bash
GEMINI_API_KEY=your-google-ai-studio-key
# optional: models tried in order (default shown)
GEMINI_MODELS=gemini-flash-lite-latest,gemini-flash-latest
# optional backup AI, free key from console.groq.com
GROQ_API_KEY=your-groq-key
GROQ_MODEL=openai/gpt-oss-20b
```

**Optional: shared database.** Without it, everything is saved only in your own browser. To share records across devices:

1. Create a Supabase project and run [`supabase/migrations/20261203000000_shared_records.sql`](supabase/migrations/20261203000000_shared_records.sql) in its SQL editor.
2. In **Authentication → Users**, add the five test accounts listed in [`supabase/link-test-accounts.sql`](supabase/link-test-accounts.sql), all with one password, then run that file.
3. Add to `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

The first visit fills the workspace with the starting demo data.

**Run the tests:**

```bash
npm test
```

85 tests (Vitest), in under a second:

- **Engine core** (`src/engine/core.test.ts`): shortest paths, planning, click counting, permission blocking before anything runs, ask-before-paying, retry once, verification failures, Stop. Runs on a made-up library site to show the engine is site-independent.
- **CivicIntent flows** (`src/engine/civic/flows.test.ts`): the real manifest and store, end to end: apply and pay, payment failure then retry, saying no, bills, fix and resubmit, the brief's three examples, citizen and admin blocked from deciding, "Which Ravi Kumar?", officer approve and send back, audit trail.
- **Rule reader** (`src/engine/civic/rules.test.ts`): every demo request in English, Hindi, Telugu, Tamil and Kannada, officer decisions, pages, and nonsense input.
- **Sync** (`src/lib/sync-core.test.ts`): finding changed records, merging records from other devices, newest-first loading, and the audit-log limit.
- **Who may open which page** (`src/lib/access.test.ts`): visitors see only the public pages, and citizens, officers and admins can each open only their own pages; unknown addresses still reach the "not found" page.

**Demo accounts:** five test accounts: Meera (citizen), two citizens named Ravi Kumar, Anita (officer) and Kiran (admin). Their logins are shared with the judges in the presentation, or pick anyone from **Try as** at the top of the page to step in without a password (on when `NEXT_PUBLIC_DEMO_LOGIN=on`; the server signs in with `DEMO_ACCOUNT_PASSWORD`, which never reaches the browser). **Reset demo data** in the footer restores the starting state. On the live site everyone shares one demo workspace, so you may see what other visitors did. All people, services and numbers are fictional.

## Project structure

```
src/
├── engine/
│   ├── core.ts              # site-independent: page graph, Dijkstra, planner, runner
│   ├── core.test.ts         # engine tests on a made-up library site
│   └── civic/
│       ├── manifest.ts      # CivicIntent pages, actions and goals
│       ├── rules.ts         # rule-based intent parser (EN · HI · TE · TA)
│       ├── run.ts           # connects the engine to the real UI; role-aware checks
│       ├── flows.test.ts    # end-to-end flows on the real manifest and store
│       └── rules.test.ts    # rule parser in five languages
├── app/
│   ├── api/intent/route.ts  # AI understanding: Gemini Lite → Gemini → Groq → rules
│   ├── login/               # email and password login; each role then sees only its own pages
│   ├── how-it-works/        # replay any run stage by stage, with the page graph
│   └── …                    # services, apply, applications, bills, payments, reports, schemes (+ compare),
│                            # complaints, documents, officer, activity, help, about, accessibility
├── components/              # TaskCard, IntentBar, StaffHome, IsoTown, KolamIcon, Ticker, FlipBoard, …
└── lib/
    ├── store.ts             # app state, saved in the browser
    ├── sync.ts              # shared database: sign-in, background saving, live updates
    ├── sync-core.ts         # the sync logic that needs no network (tested)
    ├── access.ts            # which pages each role may open (tested)
    └── …                    # seed data, i18n, eligibility, compare, report
supabase/
├── migrations/              # tables, row level security, live updates
└── link-test-accounts.sql   # links the five test accounts to their people
```

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Zustand · Zod · Google Gemini API (`@google/genai`) · Groq API (backup AI) · Supabase (Postgres with row level security, Auth, Realtime) · Web Speech API (voice input and read-aloud) · Vitest · Google Fonts: Atkinson Hyperlegible, Anek Devanagari / Telugu / Tamil · Lucide icons

## Roadmap

Done:

- [x] Compare up to 3 schemes side by side ("compare these three products")
- [x] Payment history with failed payments explained ("find why this payment failed")
- [x] Monthly report as PDF and CSV ("prepare this report using last month's data")
- [x] "How it works" page that replays real runs on the page graph
- [x] Telugu and Tamil for form labels
- [x] Separate home pages, menus and example requests for citizen, officer and admin
- [x] Officers update complaints with a note the citizen sees
- [x] Automated tests for the engine, the flows, the rule parser, sync and page access per role
- [x] Shared database (Supabase), so citizens and officers on different devices see the same records, live
- [x] Real sign-in for each role
- [x] Native-speaker review of the Telugu and Tamil text
- [x] Officer and admin pages in Hindi, Telugu and Tamil
- [x] Kannada across the whole site, voice input and the rule parser
- [x] Native-speaker review of the Kannada text

Next:

- [ ] Plug the engine into a second, different website end to end

## Licence

Released under the [MIT licence](LICENSE). You may use, change and share the code, as long as the copyright notice stays with it.

---

<sub>A demonstration portal. All people, departments, services and numbers are fictional and not affiliated with any government body. Built by <a href="https://github.com/AmarSai01">AmarSai01</a>.</sub>
