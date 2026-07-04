# Case #5 — Investment Thesis Tracker

> **Tagline:** "Your investment thesis shouldn't live in your head."

---

## The Problem

Portfolio managers form investment theses at entry — "bought NVDA because the AI infrastructure supercycle is multi-year," "bought JNJ for the defensive dividend plus talc litigation resolution catalyst." That reasoning is sharp on day one.

It is never systematically tracked again.

Six months later, the original rationale has faded into "I bought it because it's been going up" or "I bought it because everyone else owns it." News gets checked reactively — a headline crosses the terminal, gets a glance, gets forgotten. There is no system asking the one question that actually matters for an existing position: **does today's news confirm or challenge why we own this?**

**Result: the manager discovers the thesis has quietly broken only after the drawdown, not before it.**

---

## The Solution

A weekly n8n workflow that:

1. Reads the original investment thesis for each position from Supabase — written once, at entry, and never overwritten
2. Fetches the week's top news for each ticker via Yahoo Finance RSS
3. Has Claude compare this week's news against the original thesis: **confirmed / weakened / invalidated / neutral**
4. Delivers one digest email with thesis health per position
5. Writes weekly snapshots to Supabase — building a persistent thesis drift timeline over time

This is the only case in the portfolio with **true persistent memory**: the thesis is written once and referenced every week thereafter, and every weekly check becomes a permanent row in a time-series table. Memory → perception → judgment → report — the same loop that defines agent behavior, applied to portfolio monitoring instead of task execution.

**No buy/sell recommendations. No automated order execution. Research only.**

---

## The Moat-Case Insight

> *The moat you believed in when you bought may not be the moat that exists today. NVDA's moat in 2022 was gaming GPU dominance. By 2024 it was data center AI. By 2026 it was inference infrastructure. Same ticker, different thesis. Without tracking, you're managing a position whose rationale has silently evolved — or dissolved.*

Nobody updates their thesis document when the reason for owning a stock changes. They just keep holding it, because it's already in the portfolio and it's been fine. This workflow is the forcing function that keeps the thesis honest week over week, rather than letting it quietly drift out from under the position.

---

## Value Delivered

| Metric | Before | After |
|--------|--------|-------|
| Thesis documented per position | Rarely | Always (Supabase) |
| Weekly thesis health check | Never | Automated |
| Thesis drift detected | After drawdown | Proactively |
| Time to review all positions | 60+ min | 5 min digest |

**Positioning: "90% of Bloomberg Terminal at 2% of the cost."** Bloomberg gives you a news terminal and a memory-less analyst desk. It does not remember why you bought something six months ago, and it does not check that reasoning against this week's headlines. This workflow does both, for the cost of Claude API calls.

---

## Architecture

```
┌────────────────────────────────────────────────────────────────────┐
│           n8n Workflow — Investment Thesis Tracker                 │
│                                                                    │
│  [Schedule]              Sunday 19:00 America/Edmonton             │
│      │                                                              │
│      ▼                                                             │
│  [Fetch Theses]          Supabase: investment_theses                │
│      │                   WHERE is_active = true → 7 items          │
│      ▼                                                             │
│  [Fetch News]            HTTP Request per ticker (Yahoo Finance RSS)│
│      │                   Runs once per item automatically           │
│      ▼                                                             │
│  [Parse XML]             XML → json.rss.channel.item[]              │
│      │                                                              │
│      ▼                                                             │
│  [Format for Claude]     Code node: thesis + headlines → one string │
│      │                                                              │
│      ▼                                                             │
│  [Claude Thesis          Basic LLM Chain                             │
│   Analysis]              prompts/v01-thesis-analysis.md              │
│      │                                                              │
│      ▼                                                             │
│  [Build Email]           Aggregates all 7 analyses → one digest      │
│      │                                                              │
│      ├──▶ [Send Email]        Gmail SMTP, weekly digest              │
│      └──▶ [Split Checks       Code node → 7 rows                    │
│            for DB]                 │                                │
│                                     ▼                                │
│                              [Save Checks]                           │
│                              Supabase: thesis_checks                 │
│                              7 rows per weekly run                   │
└────────────────────────────────────────────────────────────────────┘
```

**Critical patterns (carried forward from Cases #1-4):**

1. Parallel branches from **Build Email**: Send Email and Split Checks for DB both connect *from* Build Email, not in sequence — a downstream node cannot re-read data an earlier sibling already consumed and mutated.
2. Cross-node reference: `$('Format for Claude').all()`, not `$node["Format for Claude"].all()` — the LLM node's output drops all input fields, so thesis metadata (ticker, moat, conviction) has to be recovered from the upstream node by name.
3. Pre-formatted LLM prompt: build the full prompt string in a Code node and pass only `{{ $json.formatted_prompt }}` into the LLM node. Complex expressions like `{{ $json.field.map(...) }}` do not render inside LLM nodes.
4. HTTP Request on 7 items runs automatically once per item — no explicit loop node needed.

---

## Stack

| Component | Tool | Purpose |
|-----------|------|---------|
| Orchestration | n8n self-hosted (Docker) | Workflow automation |
| Thesis memory | Supabase (PostgreSQL) | Permanent thesis storage + weekly check history |
| News data | Yahoo Finance RSS | Free, no-auth weekly headlines per ticker |
| AI analysis | Claude API (claude-haiku-4-5-20251001) | Thesis health assessment |
| Delivery | Gmail SMTP | Weekly digest email |
| Timezone | America/Edmonton | Sunday 19:00 trigger |

---

## Supabase Schema

### `investment_theses` — written once, at position entry

```sql
create table investment_theses (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  ticker text not null unique,
  thesis_text text not null,
  moat_category text check (moat_category in ('wide', 'narrow', 'none')),
  conviction_level text check (conviction_level in ('high', 'medium', 'low')),
  entry_rationale text,
  key_metrics_to_watch text,
  is_active boolean default true
);
```

### `thesis_checks` — one row per ticker, per weekly run (time-series)

```sql
create table thesis_checks (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  check_date date not null,
  ticker text not null,
  thesis_id uuid references investment_theses(id),
  status text check (status in ('confirmed', 'weakened', 'invalidated', 'neutral')),
  confidence text check (confidence in ('high', 'medium', 'low')),
  news_count integer,
  key_evidence text,
  ai_analysis text
);

create index idx_thesis_checks_ticker on thesis_checks(ticker);
create index idx_thesis_checks_date on thesis_checks(check_date);
```

Full DDL: [sql/schema.sql](sql/schema.sql). Seed data for all 7 positions: [sql/seed-theses.sql](sql/seed-theses.sql).

---

## Prompt Files

```
prompts/
└── v01-thesis-analysis.md    # Thesis-vs-news comparison prompt, status taxonomy, samples
```

---

## Sample Output

```
📋 INVESTMENT THESIS TRACKER — Sun, Jul 6, 2026 | 19:00 MT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Summary: ✅ 4 confirmed  🟡 2 weakened  🔴 0 invalidated  ⚪ 1 neutral
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ NVDA  🏰 wide moat  |  conviction: high
Status: CONFIRMED
Evidence: Microsoft's $2.5B AI implementation unit commitment signals continued
enterprise demand for NVIDIA compute. Quantum Systems' $1.2B defense drone raise
reinforces AI inference hardware demand across new verticals.
Implication: Data center demand thesis remains intact; new verticals extending
the addressable market beyond hyperscalers.
──────────────────────────────────────────────────
🟡 GOOGL  🏰 wide moat  |  conviction: medium
Status: WEAKENED
Evidence: No Search-specific headline this week, but Microsoft's AI unit
expansion suggests enterprise AI adoption is accelerating on Azure — potentially
at the margin competing with Google Cloud for enterprise AI workloads.
Implication: Cloud competition thesis risk is incrementally elevated; Search
durability remains untested by this week's news.
──────────────────────────────────────────────────
⚠️ Research only. No investment recommendations.
```

---

## Setup Instructions

### Prerequisites

- n8n running at `http://localhost:5678`
- Claude API key (configured in Case #1)
- Gmail SMTP credentials (configured in Case #1)
- Supabase project (configured in Case #1)
- No new API keys required — Yahoo Finance RSS is free, no auth

### 1. Create Supabase tables and seed theses

Run [sql/schema.sql](sql/schema.sql), then [sql/seed-theses.sql](sql/seed-theses.sql).

### 2. Import workflow

Import `workflow.json` via n8n → Workflows → Import.

### 3. Activate workflow

Toggle to **Active**. Runs weekly Sunday 19:00 MT.

---

## Constitutional Rules

- ❌ No buy/sell recommendations
- ❌ No automated order execution
- ✅ Research, monitoring, alerts, and analysis only
- ✅ "Here is what the data shows" — never "here is what to do"
- ✅ Analysis grounded strictly in the week's actual headlines, not Claude's prior knowledge of the ticker

---

## Part of: n8n Portfolio Research Cases

| Case | Status |
|------|--------|
| #1 Daily Portfolio Health Check | ✅ Complete |
| #2 Earnings Call Analyst | ✅ Complete |
| #3 Multi-Source Sector Watch | ✅ Complete |
| #4 Correlation & Risk Monitor | ✅ Complete |
| #5 Investment Thesis Tracker | ✅ Complete |
