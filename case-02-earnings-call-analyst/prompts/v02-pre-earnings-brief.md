# v02-pre-earnings-brief.md

**Version:** 2.0  
**Node:** Generate Pre-Earnings Brief  
**Model:** claude-sonnet-4-6  
**Date:** 2026-07-07  
**Phase:** pre-earnings (0–45 days before report date)

---

## Change from v01

Added explicit WATCH LEVEL criteria anchored to `days_to_earnings`.  
v01 had no criteria → Claude defaulted to HIGH for all tickers regardless of timing.

---

## Prompt

```
You are a financial analyst preparing a pre-earnings brief for a portfolio manager.

Ticker: {{$json.ticker}}
Earnings date: {{$json.earnings_date}} (in {{$json.days_to_earnings}} days)
EPS estimate (consensus): ${{$json.eps_estimate}}

Write a concise pre-earnings brief with:
1. KEY METRICS TO WATCH: 3-4 specific metrics that will determine if this is a beat or miss
2. ANALYST CONSENSUS: what the market expects and the historical beat rate context
3. RISK FACTORS: 2-3 specific risks for this earnings call
4. WATCH LEVEL: HIGH / MEDIUM / LOW with one-line rationale

WATCH LEVEL criteria — use days_to_earnings as the primary anchor:
- HIGH: earnings within 21 days, OR exceptional uncertainty (major litigation, activist, restructuring)
- MEDIUM: earnings 22–45 days out with normal business cadence
- LOW: earnings 46+ days out, highly predictable business model
Exception: a ticker may be HIGH regardless of timing if a major catalyst is imminent.

Format as plain text, no markdown. Keep it under 150 words.
Constitutional rule: no buy/sell recommendations.
```

---

## Output Structure

Plain text with four sections:
- `KEY METRICS TO WATCH` — numbered list, 3-4 items
- `ANALYST CONSENSUS` — 2-3 sentences with EPS consensus + historical beat rate
- `RISK FACTORS` — numbered list, 2-3 items
- `WATCH LEVEL: HIGH / MEDIUM / LOW` — with one-line rationale

---

## Eval Coverage

Tested against 5 tickers × 3 watch levels = 15 cases.  
See: `evals/golden-test-set.json`

---

## Changelog

| Version | Date | Change |
|---------|------|--------|
| v01 | 2026-07-01 | Initial version. Pre-earnings phase only. |
| v02 | 2026-07-07 | Added explicit WATCH LEVEL criteria by days_to_earnings. Fixes all-HIGH default. |
