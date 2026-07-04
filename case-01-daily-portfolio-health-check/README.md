# Case #1 — Daily Portfolio Health Check

> **Tagline:** "12 hours/month reclaimed. Zero missed events."

---

## The Problem

A portfolio manager with 10–30 positions spends 30–60 minutes every morning manually checking prices, news, and alerts — across multiple tabs, terminals, and feeds. Things get missed. By the time the market opens, the window for informed action has narrowed.

**This is a solved problem. It just hasn't been automated yet.**

---

## The Solution

An n8n workflow that runs every morning at 7:00 AM (America/Edmonton) and delivers a structured portfolio digest — before the market opens.

For each position it:
1. Pulls live prices + daily P&L from IBKR via MCP
2. Fetches news from RSS feeds (Reuters, Yahoo Finance)
3. Classifies each news item via Claude API: `market-moving` / `earnings-related` / `noise`
4. Assembles a Markdown digest: position → price → classified news → AI summary
5. Delivers via Email (Gmail SMTP)
6. Writes structured JSON to Supabase (agent memory for future use)

**No buy/sell recommendations. No automated order execution. Research only.**

---

## Value Delivered

| Metric | Before | After |
|--------|--------|-------|
| Morning research time | 30–60 min/day | 5 min review |
| Time saved/month | — | ~12 hours |
| Missed position events | Occasional | Near zero |
| Bloomberg Terminal cost | $25,000/yr | ~$500/yr (API costs) |

**Positioning: 90% of Bloomberg at 2% of the price.**

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    n8n Workflow                              │
│                                                             │
│  [Schedule]         Runs daily at 07:00 America/Edmonton    │
│      │                                                      │
│      ▼                                                      │
│  [IBKR MCP]         Fetch positions + prices + P&L          │
│      │                                                      │
│      ▼                                                      │
│  [Split by ticker]  Loop over each position                 │
│      │                                                      │
│      ▼                                                      │
│  [RSS Fetch]        Reuters + Yahoo Finance per ticker      │
│      │                                                      │
│      ▼                                                      │
│  [Claude API]       Classify + summarize news               │
│      │              prompts/v01-classify-news.md            │
│      ▼                                                      │
│  [Merge]            Assemble Markdown digest                │
│      │                                                      │
│      ├──▶ [Gmail SMTP]    Email delivery                    │
│      └──▶ [Supabase]      JSON → portfolio_events table     │
└─────────────────────────────────────────────────────────────┘
```

---

## Stack

| Component | Tool | Purpose |
|-----------|------|---------|
| Orchestration | n8n self-hosted (Docker) | Workflow automation |
| Portfolio data | IBKR MCP | Live prices, positions, P&L |
| News | RSS — Reuters, Yahoo Finance | Raw news feed |
| AI classification | Claude API (claude-sonnet-4-6) | News triage |
| Delivery | Gmail SMTP | Email digest |
| Persistence | Supabase (PostgreSQL) | Structured JSON / agent memory |
| Timezone | America/Edmonton | Correct 7:00 AM trigger |

---

## Prompt Files

All Claude prompts are versioned separately:

```
prompts/
└── v01-classify-news.md    # News classification + summary prompt
```

---

## Supabase Schema

```sql
create table portfolio_events (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  run_date date not null,
  ticker text not null,
  price numeric,
  daily_pnl numeric,
  news_title text,
  news_url text,
  classification text check (classification in ('market-moving', 'earnings-related', 'noise')),
  ai_summary text,
  raw_payload jsonb
);
```

---

## Sample Output (Digest)

```
📊 PORTFOLIO HEALTH CHECK — Mon Jun 29, 2026 | 07:00 MT

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

NVDA  $127.45  (+2.3% | +$284 today)
🔴 MARKET-MOVING: "NVIDIA wins $4B Pentagon AI contract"
   → Contract win expands government revenue stream. Watch for 
     analyst upgrades. Potential catalyst for gap-up at open.

AAPL  $213.10  (-0.4% | -$42 today)  
⚪ NOISE: "Apple releases minor iOS update"
   → Routine maintenance release, no material business impact.

GOOGL $178.30  (+0.8% | +$96 today)
🟡 EARNINGS-RELATED: "Alphabet Q2 earnings date confirmed July 29"
   → Earnings in 30 days. Begin monitoring analyst estimates.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total P&L today: +$614 | Portfolio: 7 positions monitored
```

---

## Setup Instructions

### Prerequisites

- Docker + Docker Compose installed
- n8n running at `http://localhost:5678`
- IBKR account with MCP access configured
- Supabase project created
- Gmail account with App Password enabled
- Claude API key

### 1. Clone / copy this folder into your n8n projects directory

### 2. Create Supabase table

Run the SQL from the **Supabase Schema** section above in your Supabase SQL Editor.

### 3. Import workflow into n8n

Import `workflow.json` via n8n UI → Workflows → Import.

### 4. Configure credentials in n8n

| Credential | Where to add |
|-----------|--------------|
| Claude API key | n8n → Credentials → Anthropic |
| Gmail App Password | n8n → Credentials → SMTP |
| Supabase URL + anon key | n8n → Credentials → Supabase |

### 5. Activate workflow

Toggle workflow to **Active** in n8n UI. First run: next morning at 07:00 MT.

---

## Eval / Golden Test Set

Before trusting AI output in production, validate against 25 test cases:

**5 tickers × 5 news types:**

| News Type | Expected Classification |
|-----------|------------------------|
| Earnings beat/miss | `earnings-related` |
| Regulatory action / lawsuit | `market-moving` |
| Product launch | `market-moving` |
| Analyst rating change | `market-moving` |
| Routine press release | `noise` |

Test set location: `evals/golden-test-set.json` (built in Step 6)

---

## Constitutional Rules

This system follows the APEX framework constraints:

- ❌ No buy/sell recommendations
- ❌ No automated order execution  
- ✅ Research, monitoring, alerts, analysis only

---

## Part of: n8n Portfolio Research Cases

| Case | Status |
|------|--------|
| #1 Daily Portfolio Health Check | 🔨 In Progress |
| #2 Earnings Call Analyst | 📋 Planned |
| #3 Multi-Source Sector Watch | 📋 Planned |
| #4 Correlation & Risk Monitor | 📋 Planned |
| #5 Investment Thesis Tracker | 📋 Planned |
