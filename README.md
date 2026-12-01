<div align="center">

# CivicIntent

**Say what you need. CivicIntent finds the shortest path through every office and does it for you, on the real pages, with your approval.**

An intent-based public-services portal built for **SNH'26 · Web Development · SNH-WD-05 "WebIntentOS: Intent-Based Web Navigation"**.

![Next.js](https://img.shields.io/badge/Next.js-16-0d3b3b?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-0d3b3b?logo=typescript&logoColor=white)
![Languages](https://img.shields.io/badge/languages-English%20·%20हिन्दी%20·%20తెలుగు%20·%20தமிழ்-ffd23f)
![Accessibility](https://img.shields.io/badge/font-Atkinson%20Hyperlegible-7fd6c2)

<img src="docs/screenshots/home.png" alt="CivicIntent home page: an isometric town of public offices, a request box asking 'What do you need done?', and example requests" width="900">

</div>

---

## The problem

Government and public-service websites make people learn their menus first:

> Click menu → open page → search → filter → open form → fill 8 fields → attach 4 files → pay → submit

People don't think in menus. They think in goals: *"Apply for an income certificate and pay the fee."*
That gap hits hardest for elderly people, first-time internet users and anyone more comfortable in their own language.

## What CivicIntent does

You type or speak one sentence, in **English, Hindi, Telugu or Tamil**. CivicIntent:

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
| <img src="docs/screenshots/plan.png" alt="Task card listing a 6-step plan with an 'I'll ask you first' note on the payment step" width="440"> | <img src="docs/screenshots/working.png" alt="The application form with a document being attached, highlighted, while the task card shows ATTACHING." width="440"> |
| **It asks before paying** | **Done, with clicks saved** |
| <img src="docs/screenshots/ask.png" alt="Payment page open while the task card asks 'Shall I pay ₹30 now?'" width="440"> | <img src="docs/screenshots/done.png" alt="Task card showing Done, application number KR-2026-004501 and 27 clicks saved" width="440"> |
| **Asks when a request is ambiguous** | **Works in four languages** |
| <img src="docs/screenshots/clarify.png" alt="Officer asks to approve Ravi Kumar's application; the card asks which of two Ravi Kumars" width="440"> | <img src="docs/screenshots/telugu.png" alt="Home page in Telugu" width="440"> |

## How the engine works

```mermaid
flowchart LR
    A["Request<br/>(text or voice, 4 languages)"] --> B["Understand<br/>Gemini · rules backup"]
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
- **Pluggable.** `src/engine/core.ts` knows nothing about CivicIntent. Any site plugs in with a manifest of pages, actions and goals.

## SNH-WD-05 checklist

| The brief asks for | Where it lives |
|---|---|
| Intent interpretation | `src/app/api/intent/route.ts` (Gemini), `src/engine/civic/rules.ts` (4-language rules) |
| Workflow generation | `plan()` and `shortestPath()` in `src/engine/core.ts` |
| Permission validation | `deniedSteps()` before running, role check on every step in `runPlan()` |
| Application / API execution | actions in `src/engine/civic/manifest.ts` drive the real store and pages |
| State verification | every action has a `verify` postcondition, shown as ✓ in the task card |
| Failure handling | retry on retryable failures; "Try this step again"; clear reasons |
| Recover or ask for clarification | clarifying questions, Stop, Not now, Continue from here |
| Auditable action trail / action history | Activity page; every engine step is logged with who, role, intent and result |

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
| `నా కరెంటు బిల్లు కట్టు` · `மின் கட்டணத்தைச் செலுத்து` · `मेरा बिजली का बिल भर दो` | Same flows in Telugu, Tamil and Hindi |

Tip: tick **"Demo: next payment fails once"** in the footer to watch the engine recover from a payment-gateway timeout.

## Built for everyone

- **Atkinson Hyperlegible**, designed by the Braille Institute for low-vision readers; no text under 14px; high-contrast colours.
- **Four languages** with matching Indian-script fonts (Anek Devanagari, Anek Telugu, Anek Tamil) and voice input in each.
- **Read aloud** for every plan, question and result.
- Large touch targets, full keyboard use, visible focus rings, and all motion stops when the device asks for reduced motion.

## Run it locally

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

**Demo accounts:** use **Signed in as** in the top bar to switch between Meera (citizen), two citizens named Ravi Kumar, Anita (officer) and Kiran (admin). **Reset demo data** in the footer restores the starting state. All people, services and numbers are fictional.

## Project structure

```
src/
├── engine/
│   ├── core.ts              # site-independent: page graph, Dijkstra, planner, runner
│   └── civic/
│       ├── manifest.ts      # CivicIntent pages, actions and goals
│       ├── rules.ts         # rule-based intent parser (EN · HI · TE · TA)
│       └── run.ts           # connects the engine to the real UI and the task card
├── app/
│   ├── api/intent/route.ts  # Gemini intent understanding with rules fallback
│   └── …                    # portal pages: services, apply, applications, bills, schemes, complaints, officer, activity
├── components/              # TaskCard, IntentBar, IsoTown, KolamIcon, Ticker, FlipBoard, …
└── lib/                     # store (app state), seed data, i18n, eligibility
```

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Zustand · Zod · Google Gemini API (`@google/genai`) · Web Speech API (voice input and read-aloud) · Google Fonts: Atkinson Hyperlegible, Anek Devanagari / Telugu / Tamil · Lucide icons

## Roadmap

- [ ] Compare up to 3 schemes side by side ("compare these three products")
- [ ] Payment history with failed payments explained ("find why this payment failed")
- [ ] Monthly report as PDF and CSV ("prepare this report using last month's data")
- [ ] "How it works" page with the live page graph for judges
- [ ] Telugu and Tamil for form labels and scheme rules

---

<sub>A demonstration portal. All people, departments, services and numbers are fictional and not affiliated with any government body. Built by <a href="https://github.com/AmarSai01">AmarSai01</a>.</sub>
