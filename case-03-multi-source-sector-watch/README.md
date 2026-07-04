# Case #3 — Multi-Source Sector Watch

> **Tagline:** "One briefing. Four sectors. Two sources. Zero noise."

---

## The Problem

A portfolio manager holding positions across multiple sectors faces a fragmented information landscape:

- Tech news from one source, healthcare from another, defense buried in political feeds
- No sector-level synthesis — just a pile of individual articles
- Yahoo Finance covers company news well, but misses macro sector themes that Reuters catches
- Result: sector blind spots. A regulatory shift affecting the entire healthcare sector gets missed because the manager only checked GOOGL news

**Cross-sector pattern recognition requires reading from multiple sources simultaneously — which no human can do efficiently at scale.**

---

## The Solution

A daily n8n workflow that pulls news from **Yahoo Finance RSS + Reuters RSS** for each of 4 portfolio sectors, then uses Claude to synthesize a sector-level narrative — not just a list of headlines.

For each sector it:
1. Fetches top 5 headlines from Yahoo Finance RSS (sector ETF feed)
2. Fetches top 5 headlines from Reuters RSS (sector-specific feed)
3. Claude synthesizes: dominant theme, key risks, cross-ticker implications, signal vs. noise ratio
4. Assembles one email with 4 sector sections
5. Writes to Supabase (sector_watch table)

**No buy/sell recommendations. No automated order execution. Research only.**

---

## Value Delivered

| Metric | Before | After |
|--------|--------|-------|
| Sources checked per morning | 1–2 | 8 (2 per sector × 4 sectors) |
| Sector synthesis time | 20–30 min | 2 min review |
| Cross-sector pattern detection | Rare | Systematic |
| Reuters macro context | Often missed | Always included |

---

## Sector → Ticker Mapping

| Sector | Tickers | Yahoo Finance ETF | Reuters Feed |
|--------|---------|-------------------|--------------|
| Technology | AAPL, MSFT, GOOGL, NVDA | XLK | Technology News |
| Healthcare | JNJ | XLV | Health News |
| Defense | LMT | ITA | Politics / World News |
| Financials | V | XLF | Business News |

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                n8n Workflow — Multi-Source Sector Watch           │
│                                                                  │
│  [Schedule]          Runs daily at 07:15 America/Edmonton        │
│      │               (15 min after Case #1 to avoid overlap)     │
│      ▼                                                           │
│  [Set Sectors]       4 sectors with tickers + RSS URLs           │
│      │                                                           │
│      ▼                                                           │
│  [Split by Sector]   Loop over each sector                       │
│      │                                                           │
│      ├──▶ [Yahoo Finance RSS]   Sector ETF headlines             │
│      │                                                           │
│      ├──▶ [Reuters RSS]         Macro sector headlines           │
│      │                                                           │
│      ▼                                                           │
│  [Merge + Extract]   Top 5 from each source → 10 headlines       │
│      │                                                           │
│      ▼                                                           │
│  [Claude API]        Sector synthesis                            │
│      │               prompts/v01-sector-synthesis.md             │
│      ▼                                                           │
│  [Build Email]       4 sector sections → one digest              │
│      │                                                           │
│      ├──▶ [Gmail SMTP]     Email delivery                        │
│      └──▶ [Supabase]       sector_watch table                    │
└──────────────────────────────────────────────────────────────────┘
```

---

## Stack

| Component | Tool | Purpose |
|-----------|------|---------|
| Orchestration | n8n self-hosted (Docker) | Workflow automation |
| Source 1 | Yahoo Finance RSS (sector ETF) | Company-level sector news |
| Source 2 | Reuters RSS | Macro sector / geopolitical context |
| AI synthesis | Claude API (claude-sonnet-4-6) | Sector narrative generation |
| Delivery | Gmail SMTP | Email digest |
| Persistence | Supabase (PostgreSQL) | Structured JSON / agent memory |
| Timezone | America/Edmonton | 07:15 trigger |

---

## Prompt Files

```
prompts/
└── v01-sector-synthesis.md    # Multi-source sector synthesis prompt
```

---

## Supabase Schema

```sql
create table sector_watch (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  run_date date not null,
  sector text not null,
  tickers text,
  source_count integer,
  headline_count integer,
  dominant_theme text,
  signal_level text check (signal_level in ('high', 'medium', 'low')),
  ai_synthesis text,
  raw_headlines jsonb
);
```

---

## Sample Output

```
📡 SECTOR WATCH — Wed, Jul 1, 2026 | 07:15 MT
Sources: Yahoo Finance + Reuters | 4 sectors monitored
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🖥️  TECHNOLOGY  |  AAPL · MSFT · GOOGL · NVDA
Signal: 🔴 HIGH

Dominant theme: AI infrastructure spend acceleration
Reuters: "US semiconductor export controls under review ahead of G7" signals
potential near-term supply chain pressure for NVDA specifically. Yahoo Finance:
MSFT Azure and GOOGL Cloud both reporting enterprise AI contract wins in the same
week — unusual concurrent positive momentum. AAPL quiet ahead of July 30 earnings.

Cross-ticker implication: NVDA most exposed to export policy headline risk.
MSFT/GOOGL benefiting from same enterprise AI tailwind — correlated upside.

─────────────────────────────────────────────

🏥  HEALTHCARE  |  JNJ
Signal: 🟡 MEDIUM

Dominant theme: Biosimilar pricing pressure + regulatory pipeline
Reuters: FDA accelerating biosimilar approvals creating pricing headwinds for
branded therapeutics. JNJ earnings July 15 — talc litigation update expected.
Yahoo Finance: sector rotation into defensive healthcare noted as macro uncertainty rises.

Cross-ticker implication: JNJ defensive characteristics could attract flows if
tech volatility increases. Litigation overhang remains key variable.

─────────────────────────────────────────────

🛡️  DEFENSE  |  LMT
Signal: 🟡 MEDIUM

Dominant theme: NATO spending commitments + F-35 program updates
Reuters: European NATO members accelerating defense procurement commitments
following Brussels summit. Direct addressable market expansion for LMT.
Yahoo Finance: defense ETF (ITA) outperforming S&P 500 YTD by 8.3%.

Cross-ticker implication: Geopolitical backdrop structurally favorable.
LMT earnings July 28 — watch F-35 delivery guidance.

─────────────────────────────────────────────

💳  FINANCIALS  |  V
Signal: ⚪ LOW

Dominant theme: Consumer spending resilience amid rate uncertainty
Reuters: Fed commentary suggests rates on hold through Q3, supporting
payment volume stability. Yahoo Finance: cross-border travel data showing
continued strength — positive for Visa's premium-margin segment.

Cross-ticker implication: Steady macro backdrop = low variance earnings
environment for V. August 4 earnings likely in-line.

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
- No new API keys required

### 1. Create Supabase table

Run SQL from **Supabase Schema** section above.

### 2. Import workflow

Import `workflow.json` via n8n → Workflows → Import.

### 3. Activate workflow

Toggle to **Active**. Runs daily at 07:15 MT (after Case #1 at 07:00).

---

## Eval / Golden Test Set

20 test cases: 4 sectors × 5 news combinations:

| Scenario | Expected Signal |
|----------|----------------|
| 2+ negative macro headlines same sector | `high` |
| Positive + neutral mix | `medium` |
| No material news, routine updates | `low` |
| Reuters macro contradicts Yahoo ticker news | `high` (conflicting signals noted) |
| Single source dominant (other returns empty) | `medium` (flagged in synthesis) |

Test set location: `evals/golden-test-set.json`

---

## Constitutional Rules

- ❌ No buy/sell recommendations
- ❌ No automated order execution
- ✅ Sector narrative and theme identification only
- ✅ Cross-ticker implications = observational, not directional

---

## Part of: n8n Portfolio Research Cases

| Case | Status |
|------|--------|
| #1 Daily Portfolio Health Check | ✅ Complete |
| #2 Earnings Call Analyst | ✅ Complete (pre-earnings) |
| #3 Multi-Source Sector Watch | 🔨 In Progress |
| #4 Correlation & Risk Monitor | 📋 Planned |
| #5 Investment Thesis Tracker | 📋 Planned |
