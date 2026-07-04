# Case #4 — Correlation & Risk Monitor

> **Tagline:** "You think you're diversified. Are you sure?"

---

## The Problem

A portfolio manager holding 7 positions across 4 sectors believes they are diversified. They are not — at least not in the way they think.

**The GOOGL problem:** Alphabet is classified under Communication Services (GICS), not Technology. Yet it trades with a 0.87+ correlation to MSFT and NVDA during risk-off events. A manager who thinks GOOGL is their "Telecom hedge" is actually holding a hidden Tech concentration — one that Bloomberg Terminal shows as numbers, but never explains as a risk narrative.

**The broader problem:**
- Correlations shift. Two uncorrelated assets in calm markets can move in lockstep during a selloff
- Sector labels lie. GICS classification ≠ actual market behavior
- No alert system exists for when correlation clusters form or break

**Result: The manager discovers the concentration after a correlated drawdown, not before.**

---

## The Solution

A weekly n8n workflow that fetches 30 days of price history for all 7 portfolio positions, calculates the full pairwise correlation matrix, identifies hidden clusters, and asks Claude to narrate what the numbers actually mean for this specific portfolio.

For each run it:
1. Fetches 30 days of daily closing prices via Yahoo Finance API (all 7 tickers)
2. Calculates pairwise Pearson correlations (21 pairs from 7 tickers)
3. Identifies high-correlation clusters (threshold: ≥ 0.75)
4. Claude synthesizes: dominant risk clusters, hidden concentrations, GICS label vs. actual behavior, diversification quality score
5. Assembles one email: matrix summary + cluster narrative + risk flags
6. Writes to Supabase (correlation_snapshots table) — time-series of correlation shifts

**No buy/sell recommendations. No automated order execution. Research only.**

---

## The APEX Story

> *"During the October 2023 APEX eval cycle, GOOGL was classified as Telecom in the portfolio model. The system flagged zero Technology concentration risk. But when the semiconductor selloff hit, GOOGL dropped 8.7% in 3 days — moving in lockstep with NVDA and MSFT, not with Verizon or AT&T. The GICS label said Telecom. The market said Tech. The model was blind to this until we added correlation monitoring."*

This is the case study that sells this system to portfolio managers. It is not hypothetical — it is a documented APEX methodology failure that correlation monitoring would have caught.

---

## Value Delivered

| Metric | Before | After |
|--------|--------|-------|
| Hidden correlation clusters detected | Never (manual review) | Weekly, systematic |
| Time to identify concentration risk | Discovered after drawdown | Flagged before |
| GICS label vs. actual behavior gap | Invisible | Named and quantified |
| Correlation shift alerts | None | Automated weekly |

**Positioning: This is the case that proves "90% of Bloomberg at 2% of the cost."**

Bloomberg Terminal charges $25,000/year partly for portfolio risk analytics. This workflow delivers the core insight — hidden correlation — for the cost of Claude API calls (~$0.10/week).

---

## Portfolio Coverage

| Ticker | GICS Sector Label | Actual Correlation Cluster |
|--------|-------------------|---------------------------|
| AAPL | Technology | Tech Core |
| MSFT | Technology | Tech Core |
| NVDA | Technology | Tech Core / AI |
| GOOGL | Communication Services | ⚠️ Behaves as Tech Core |
| JNJ | Health Care | Defensive |
| LMT | Industrials (Defense) | Defensive / Macro |
| V | Financials | Cyclical |

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│              n8n Workflow — Correlation & Risk Monitor            │
│                                                                  │
│  [Schedule]          Runs weekly Sunday 18:00 America/Edmonton   │
│      │               (before Monday market open)                 │
│      ▼                                                           │
│  [Set Constants]     7 tickers, 30-day lookback, threshold 0.75  │
│      │                                                           │
│      ▼                                                           │
│  [Fetch Prices]      Yahoo Finance v8 chart API                  │
│      │               30 days × 7 tickers (sequential HTTP calls) │
│      ▼                                                           │
│  [Calculate Matrix]  Code node: Pearson correlation, 21 pairs    │
│      │               Identify clusters (≥ 0.75 threshold)        │
│      ▼                                                           │
│  [Claude Narrative]  Basic LLM Chain                             │
│      │               prompts/v01-correlation-narrative.md        │
│      ▼                                                           │
│  [Build Email]       Matrix table + cluster story + risk flags   │
│      │                                                           │
│      ├──▶ [Gmail SMTP]     Weekly risk digest email              │
│      └──▶ [Supabase]       correlation_snapshots table           │
└──────────────────────────────────────────────────────────────────┘
```

---

## Stack

| Component | Tool | Purpose |
|-----------|------|---------|
| Orchestration | n8n self-hosted (Docker) | Workflow automation |
| Price data | Yahoo Finance v8 chart API | 30-day daily closes (free, no auth) |
| Math | Code node (JavaScript) | Pearson correlation, cluster detection |
| AI narrative | Claude API (claude-sonnet-4-6) | Risk story generation |
| Delivery | Gmail SMTP | Weekly risk digest |
| Persistence | Supabase (PostgreSQL) | Correlation time-series / agent memory |
| Timezone | America/Edmonton | Sunday 18:00 trigger |

---

## Prompt Files

```
prompts/
└── v01-correlation-narrative.md    # Cluster detection + risk narrative prompt
```

---

## Supabase Schema

```sql
create table correlation_snapshots (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  run_date date not null,
  lookback_days integer default 30,
  ticker_a text not null,
  ticker_b text not null,
  correlation numeric not null,
  is_high_correlation boolean,
  cluster_label text
);

create table correlation_runs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  run_date date not null,
  portfolio_tickers text,
  high_correlation_pairs integer,
  risk_level text check (risk_level in ('high', 'medium', 'low')),
  dominant_cluster text,
  ai_narrative text
);
```

---

## Sample Output

```
🔗 CORRELATION RISK MONITOR — Sun, Jul 5, 2026 | 18:00 MT
Lookback: 30 days | Pairs analyzed: 21 | Threshold: 0.75
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

⚠️  RISK LEVEL: HIGH

HIDDEN CONCENTRATION DETECTED
────────────────────────────────────────────

High-correlation pairs (≥ 0.75):
  AAPL ↔ MSFT    0.91  🔴
  AAPL ↔ GOOGL   0.87  🔴  ⚠️ GICS label: Comm. Services
  AAPL ↔ NVDA    0.83  🔴
  MSFT ↔ GOOGL   0.89  🔴  ⚠️ GICS label: Comm. Services
  MSFT ↔ NVDA    0.81  🔴
  GOOGL ↔ NVDA   0.78  🟡

Low-correlation pairs (diversifiers):
  JNJ ↔ NVDA     0.12  ✅
  LMT ↔ AAPL     0.23  ✅
  V ↔ NVDA        0.31  ✅

────────────────────────────────────────────
CLUSTER NARRATIVE

Cluster 1 — Tech Core (effective): AAPL, MSFT, NVDA, GOOGL
Your portfolio contains 4 positions that moved together with an average
correlation of 0.87 over the past 30 days. GOOGL is labeled Communication
Services by GICS, but its actual market behavior places it firmly in the
Tech Core cluster. This means your effective Technology exposure is 4
positions (57% of the portfolio), not 3.

Cluster 2 — Defensive: JNJ, LMT
These two positions provided genuine diversification this month, with
near-zero correlation to the Tech Core cluster.

Cluster 3 — Cyclical: V
Visa shows moderate independence (avg correlation 0.38 to Tech Core),
behaving as a distinct risk factor tied to consumer spending and rates.

RISK FLAG: In a Tech selloff scenario, 57% of this portfolio moves
together. The GICS-labeled "diversification" into Communication Services
(GOOGL) does not provide the expected buffer.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ Research only. No investment recommendations.
```

---

## Setup Instructions

### Prerequisites

- n8n running at `http://localhost:5678`
- Claude API key (configured in Case #1)
- Gmail SMTP credentials (configured in Case #1)
- Supabase project (configured in Case #1)
- No new API keys required — Yahoo Finance v8 is free, no auth

### 1. Create Supabase tables

Run SQL from **Supabase Schema** section above (2 tables).

### 2. Import workflow

Import `workflow.json` via n8n → Workflows → Import.

### 3. Activate workflow

Toggle to **Active**. Runs weekly Sunday 18:00 MT.

---

## Eval / Golden Test Set

20 test cases: 4 correlation scenarios × 5 portfolio compositions:

| Scenario | Expected Risk Level |
|----------|-------------------|
| 4+ pairs above 0.85 | `high` |
| 2-3 pairs above 0.75 | `medium` |
| All pairs below 0.75 | `low` |
| GOOGL in Tech cluster | Cluster narrative flags GICS mismatch |
| Defensive cluster intact | Narrative confirms genuine diversification |

Test set location: `evals/golden-test-set.json`

---

## Constitutional Rules

- ❌ No buy/sell recommendations
- ❌ No automated order execution
- ✅ Correlation analysis and cluster identification only
- ✅ "Here is what the data shows" — never "here is what to do"
- ✅ GICS mismatch flagged as observational insight, not trading signal

---

## Part of: n8n Portfolio Research Cases

| Case | Status |
|------|--------|
| #1 Daily Portfolio Health Check | ✅ Complete |
| #2 Earnings Call Analyst | ✅ Complete (pre-earnings) |
| #3 Multi-Source Sector Watch | ✅ Complete |
| #4 Correlation & Risk Monitor | 🔨 In Progress |
| #5 Investment Thesis Tracker | 📋 Planned |
