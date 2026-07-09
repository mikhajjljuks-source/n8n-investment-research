# Case #2 — Earnings Call Analyst

> **Tagline:** "Know what matters before the market does."

---

## The Problem

Earnings season is the highest-risk, highest-opportunity window for any portfolio manager. A single call can move a stock 10–20% overnight. The problem:

- **Before earnings:** no structured view of what to watch for — estimates, historical beat rate, key metrics to track
- **After earnings:** transcript is 60+ pages. By the time the manager reads it, the market has already priced in the news
- **Result:** reactive decisions made on incomplete information, under time pressure

**This is exactly where AI provides asymmetric value.**

---

## The Solution

A two-phase n8n workflow triggered around earnings events for each portfolio position.

### Phase 1 — Pre-Earnings Brief (3 days before)
For each ticker with earnings in the next 3 days:
1. Fetches EPS estimate, revenue estimate, historical beat rate from Alpha Vantage
2. Claude generates a structured "what to watch" brief: key metrics, analyst consensus, risks
3. Delivers via email + saves to Supabase

### Phase 2 — Post-Earnings Analysis (within 6 hours of report)
For each ticker with earnings in the last 24 hours:
1. Fetches actual EPS vs estimate, revenue vs estimate from Alpha Vantage
2. Pulls post-earnings news coverage via Yahoo Finance RSS
3. Claude analyzes: beat/miss magnitude, guidance raised/lowered, management tone, key quotes
4. Delivers structured report via email + saves to Supabase

**No buy/sell recommendations. No automated order execution. Research only.**

---

## Value Delivered

| Metric | Before | After |
|--------|--------|-------|
| Time to process one earnings call | 45–90 min | 5 min review |
| Earnings events missed | Occasional | Near zero |
| Pre-earnings preparation | Ad hoc | Structured brief 3 days prior |
| Transcript coverage | 1–2 calls/day max | All portfolio positions |

**Positioning: Replaces a junior analyst for earnings season.**

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    n8n Workflow — Earnings Call Analyst          │
│                                                                 │
│  [Schedule]          Runs daily at 06:00 America/Edmonton       │
│      │                                                          │
│      ▼                                                          │
│  [Set Tickers]       AAPL, MSFT, GOOGL, NVDA, JNJ, LMT, V     │
│      │                                                          │
│      ▼                                                          │
│  [Split by Ticker]   Loop over each position                    │
│      │                                                          │
│      ▼                                                          │
│  [Alpha Vantage]     Earnings calendar + EPS estimates/actuals  │
│      │                                                          │
│      ▼                                                          │
│  [IF: Phase?]        Route to Pre-Earnings or Post-Earnings     │
│      │                          │                               │
│      ▼                          ▼                               │
│  [Pre-Earnings]          [Post-Earnings]                        │
│  Claude brief            Fetch RSS news → Claude analysis       │
│      │                          │                               │
│      └──────────┬───────────────┘                               │
│                 ▼                                               │
│           [Merge Results]                                       │
│                 │                                               │
│      ┌──────────┴──────────┐                                    │
│      ▼                     ▼                                    │
│  [Gmail SMTP]         [Supabase]                                │
│  Email report         earnings_events table                     │
└─────────────────────────────────────────────────────────────────┘
```

---

## Stack

| Component | Tool | Purpose |
|-----------|------|---------|
| Orchestration | n8n self-hosted (Docker) | Workflow automation |
| Earnings data | Alpha Vantage API (free) | EPS estimates, actuals, calendar |
| News coverage | Yahoo Finance RSS | Post-earnings news |
| AI analysis | Claude API (claude-sonnet-4-6) | Pre-brief + post-analysis |
| Delivery | Gmail SMTP | Email report |
| Persistence | Supabase (PostgreSQL) | Structured JSON / agent memory |
| Timezone | America/Edmonton | Correct 06:00 trigger |

---

## Prompt Files

```
prompts/
├── v01-pre-earnings-brief.md     # What to watch brief (3 days before)
├── v02-pre-earnings-brief.md     # Added explicit WATCH LEVEL criteria (HIGH/MEDIUM/LOW by days_to_earnings)
└── v01-post-earnings-analysis.md # Beat/miss + tone + key quotes analysis
```

---

## Supabase Schema

```sql
create table earnings_events (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  run_date date not null,
  ticker text not null,
  phase text check (phase in ('pre-earnings', 'post-earnings')),
  earnings_date date,
  eps_estimate numeric,
  eps_actual numeric,
  eps_surprise_pct numeric,
  revenue_estimate numeric,
  revenue_actual numeric,
  guidance text check (guidance in ('raised', 'lowered', 'maintained', 'unknown')),
  management_tone text check (management_tone in ('bullish', 'cautious', 'bearish', 'mixed', 'unknown')),
  ai_summary text,
  key_quotes jsonb,
  raw_payload jsonb
);
```

---

## Sample Output

### Pre-Earnings Brief (3 days before NVDA earnings)

```
📋 PRE-EARNINGS BRIEF — NVDA | Earnings in 3 days (Jul 23)

EPS Estimate:    $0.64  (consensus)
Revenue Est:     $28.6B
Historical beat rate: 8/8 last quarters (100%)

⚠️  WHAT TO WATCH:
• Data center revenue guidance — key driver, watch for $30B+ to signal acceleration
• Gross margin trajectory — last Q was 78.4%, any compression = concern
• China export restrictions update — management commentary critical
• Blackwell ramp commentary — any supply constraint signals

RISK FACTORS:
• High valuation leaves no room for miss or guidance cut
• Consensus already pricing in strong beat

→ Classify: HIGH WATCH. Any miss on data center or margin = potential -10% move.
```

### Post-Earnings Analysis

```
📊 POST-EARNINGS ANALYSIS — MSFT | Reported Jul 30, after close

EPS:      $3.46 actual vs $3.10 estimate  → BEAT +11.6%
Revenue:  $69.1B actual vs $64.5B est     → BEAT +7.1%
Guidance: RAISED  (next Q revenue: $73-74B vs $71B est)

MANAGEMENT TONE: 🟢 BULLISH
Key quote: "Azure growth accelerated to 31% — AI is the primary driver"

KEY TAKEAWAYS:
• Cloud + AI momentum continues, no signs of deceleration
• Operating margin expanded 200bps YoY — cost discipline holding
• Copilot monetization beginning to show in commercial segment

RISK FLAGS: None material flagged in call.

→ Market reaction: +4.2% AH. Justified by beat magnitude and raised guide.
```

---

## Setup Instructions

### Prerequisites

- n8n running at `http://localhost:5678`
- Alpha Vantage API key (free at alphavantage.co)
- Claude API key (already configured from Case #1)
- Gmail SMTP credentials (already configured from Case #1)
- Supabase project (already configured from Case #1)

### 1. Get Alpha Vantage API key

Register free at [alphavantage.co](https://alphavantage.co) — 25 requests/day on free tier.

### 2. Create Supabase table

Run SQL from **Supabase Schema** section above.

### 3. Import workflow

Import `workflow.json` via n8n UI → Workflows → Import.

### 4. Add Alpha Vantage credential in n8n

n8n → Credentials → HTTP Header Auth → `X-RapidAPI-Key` or use as query param `apikey`.

### 5. Activate workflow

Toggle to **Active**. Runs daily at 06:00 MT.

---

## Eval / Golden Test Set

25 test cases validating AI analysis quality:

**5 tickers × 5 scenarios:**

| Scenario | Expected Output |
|----------|----------------|
| Large EPS beat + guidance raised | `bullish`, `raised` |
| EPS miss + guidance lowered | `bearish`, `lowered` |
| In-line results + no change | `mixed/cautious`, `maintained` |
| Beat on EPS, miss on revenue | `mixed`, `maintained` |
| Pre-earnings with analyst upgrade | High watch flag |

Test set location: `evals/golden-test-set.json`

---

## Constitutional Rules

This system follows the APEX framework constraints:

- ❌ No buy/sell recommendations
- ❌ No automated order execution
- ✅ Research, monitoring, alerts, analysis only
- ✅ "What happened and what it means" — never "what to do"

---

## Part of: n8n Portfolio Research Cases

| Case | Status |
|------|--------|
| #1 Daily Portfolio Health Check | ✅ Complete |
| #2 Earnings Call Analyst | ✅ Complete |
| #3 Multi-Source Sector Watch | ✅ Complete |
| #4 Correlation & Risk Monitor | ✅ Complete |
| #5 Investment Thesis Tracker | ✅ Complete |
