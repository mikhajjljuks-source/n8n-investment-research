# n8n Investment Research Automation

> **90% of Bloomberg Terminal at 2% of the cost**

A portfolio of production-grade [n8n](https://n8n.io) automation workflows that turn scattered market data, news, and earnings feeds into structured, AI-synthesized research briefings — delivered on a schedule, straight to your inbox.

Built for **portfolio managers, financial advisors, and independent investors** who spend 30–90 minutes a day manually checking prices, news, and earnings across a dozen tabs and terminals — and still miss things. Each case here replaces that manual grind with a scheduled n8n workflow + Claude API analysis pipeline, so the research is done and waiting before the market opens.

This is **not** a trading bot. It does not place orders, size positions, or tell you what to buy or sell. It automates the research layer — the reading, triage, and synthesis — and leaves every decision to the human.

---

## Cases

| # | Case | Status | Description |
|---|------|--------|-------------|
| 1 | [Daily Portfolio Health Check](case-01-daily-portfolio-health-check/) | ✅ Complete | Morning digest of positions, prices, P&L, and AI-classified news |
| 2 | [Earnings Call Analyst](case-02-earnings-call-analyst/) | ✅ Complete | Pre-earnings "what to watch" brief + post-earnings beat/miss analysis |
| 3 | [Multi-Source Sector Watch](case-03-multi-source-sector-watch/) | ✅ Complete | Cross-source sector synthesis across Technology, Healthcare, Defense, Financials |
| 4 | [Correlation & Risk Monitor](case-04-correlation-risk-monitor/) | ✅ Complete | Cross-position correlation and concentration risk alerts |
| 5 | [Investment Thesis Tracker](case-05-investment-thesis-tracker/) | ✅ Complete | Weekly thesis health check — CONFIRMED/WEAKENED/INVALIDATED per position + Supabase drift log |

---

## Stack

| Component | Tool |
|-----------|------|
| Orchestration | n8n (self-hosted, Docker) |
| AI analysis | Claude API |
| Persistence | Supabase (PostgreSQL) |
| Market data | Alpha Vantage |
| News feeds | Yahoo Finance RSS, CNBC RSS |
| Delivery | Gmail SMTP |

---

## Constitutional Rules

Every workflow in this repo follows the same non-negotiable constraints:

- ❌ **No buy/sell recommendations**
- ❌ **No automated order execution**
- ✅ Research, monitoring, alerts, and analysis only

These rules are enforced at the prompt level in every case — see each case's `prompts/` folder and README.

---

## Repo Structure

Each case is self-contained with its own README (problem, solution, architecture, stack, setup instructions, sample output, and prompt files):

```
case-0X-name/
├── README.md
├── nodes/           # JavaScript Code nodes (build-html-email.js, etc.)
├── prompts/         # Versioned Claude prompts (v01-*, v02-*)
├── sql/             # Supabase schema + seed files (where applicable)
└── workflow.json    # n8n workflow export (where available)
```

---

## Built by

**Ruslan** — AI Automation Consultant, Edmonton, Alberta
