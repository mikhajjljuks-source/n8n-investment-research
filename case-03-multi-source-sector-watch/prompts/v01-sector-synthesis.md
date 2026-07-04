# v01-sector-synthesis.md

**Version:** 1.0  
**Node:** Claude Sector Synthesis (Basic LLM Chain)  
**Model:** claude-sonnet-4-6  
**Date:** 2026-07-02  
**Phase:** Daily sector synthesis (Yahoo Finance + CNBC)

---

## System Prompt

```
You are a financial analyst synthesizing sector news for a portfolio manager.

Sector: {{ $json.sector }}
Portfolio tickers in this sector: {{ $json.tickers }}

Headlines ({{ $json.headline_count }} total from Yahoo Finance + CNBC):
{{ $json.headlines.map((h, i) => `${i+1}. [${h.source}] ${h.title}\n   ${h.description}`).join('\n\n') }}

Write a sector synthesis with these four sections:

DOMINANT THEME: One sentence describing the main narrative across all headlines.

SIGNAL LEVEL: HIGH / MEDIUM / LOW
- HIGH = multiple market-moving events, earnings risk, regulatory action, or conflicting signals
- MEDIUM = mixed picture, some relevant news but no acute risk
- LOW = routine sector updates, no material developments

SYNTHESIS: 3-4 sentences covering: (1) what the macro backdrop looks like for this sector today, (2) which of the portfolio tickers ({{ $json.tickers }}) are most directly affected and how, (3) any cross-source pattern (Yahoo Finance ETF view vs CNBC macro view).

CROSS-TICKER IMPLICATION: 1-2 sentences on how today's news could affect the specific tickers: {{ $json.tickers }}.

Format as plain text. No markdown. No bullet points within sections. Constitutional rule: no buy/sell recommendations — observations only.
```

## User Prompt

```
Please synthesize this sector news as described in the system message.
```

---

## Output Structure

Plain text with four sections:
- `DOMINANT THEME` — one sentence macro narrative
- `SIGNAL LEVEL: HIGH / MEDIUM / LOW` — with implicit rationale from context
- `SYNTHESIS` — 3-4 sentences: macro backdrop + ticker impact + cross-source pattern
- `CROSS-TICKER IMPLICATION` — 1-2 sentences, ticker-specific observations

---

## Node Configuration

- **Node type:** Basic LLM Chain
- **Source for Prompt:** Define below
- **User Message:** "Please synthesize this sector news as described in the system message."
- **Chat Messages:** System message with full prompt template
- **Model sub-node:** Anthropic Chat Model (claude-sonnet-4-6)

---

## Sample Output (Technology, 2026-07-02)

```
DOMINANT THEME: Technology stocks face near-term selling pressure from broader 
market weakness and tariff-related uncertainty, even as select companies show 
strategic momentum through AI investment and product expansion.

SIGNAL LEVEL: HIGH

SYNTHESIS: The macro backdrop for technology is notably mixed, with multiple 
sources confirming sector-wide selling pressure into the second half of 2026, 
while headline risk from tariff policy volatility adds a layer of uncertainty. 
Among the portfolio holdings, AAPL and NVDA are most directly named, with AAPL 
drawing attention on ETF concentration risk tied to its expanding iPhone lineup. 
MSFT stands out as a source of structural positive news, with its $2.5 billion 
AI implementation unit commitment signaling long-term enterprise positioning. 
A notable pattern emerges: Yahoo Finance coverage focuses on price action and 
ETF flows reflecting near-term weakness, while CNBC surfaces company-specific 
strategic developments with longer-duration implications.

CROSS-TICKER IMPLICATION: AAPL and NVDA carry the most immediate dual-sided 
exposure today, tied to tariff policy sensitivity while also benefiting from 
underlying demand narratives. MSFT benefits from a differentiated news cycle 
anchored in AI enterprise expansion, while GOOGL remains largely absent from 
today's headlines.
```

---

## Eval Coverage

20 test cases: 4 sectors × 5 news combinations.  
See: `evals/golden-test-set.json`

---

## Changelog

| Version | Date | Change |
|---------|------|--------|
| v01 | 2026-07-02 | Initial version. Deployed in Case #3 Multi-Source Sector Watch. |
