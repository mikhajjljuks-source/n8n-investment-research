# v01-thesis-analysis.md

**Version:** 1.0  
**Node:** Claude Thesis Analysis (Basic LLM Chain)  
**Model:** claude-haiku-4-5-20251001  
**Date:** 2026-07-04  

---

## Architecture Note

Prompt is pre-formatted in a **"Format for Claude"** Code node upstream.  
The LLM receives one clean string (`formatted_prompt`) per ticker — no template expressions inside the LLM node itself.  
This is the same pre-formatted prompt pattern established in Case #4.

---

## Prompt (generated in "Format for Claude" Code node)

```javascript
const prompt = `You are an investment analyst tracking whether an investment thesis remains valid.

TICKER: ${ticker}
MOAT: ${thesis?.moat_category || 'unknown'} | CONVICTION: ${thesis?.conviction_level || 'unknown'}

INVESTMENT THESIS:
${thesis?.thesis_text || 'No thesis available.'}

KEY METRICS TO WATCH:
${thesis?.key_metrics_to_watch || 'None specified.'}

RECENT NEWS (last 48-72 hours):
${headlines}

Analyze whether this week's news CONFIRMS, WEAKENS, INVALIDATES, or is NEUTRAL to the thesis above.

Respond in this EXACT format:
STATUS: [CONFIRMED / WEAKENED / INVALIDATED / NEUTRAL]
CONFIDENCE: [HIGH / MEDIUM / LOW]
NEWS COUNT: ${items.length}
KEY EVIDENCE: [1-2 specific headlines that most directly support your assessment]
ANALYSIS: [2-3 sentences. Reference thesis pillars specifically. No buy/sell recommendations.]`;
```

---

## LLM Node Configuration

- **Node type:** Basic LLM Chain
- **Source for Prompt:** Define below
- **User Message:** `{{ $json.formatted_prompt }}`
- **Model sub-node:** Anthropic Chat Model (claude-haiku-4-5-20251001)

---

## Output Format (parsed by Build Email node)

```
STATUS: CONFIRMED / WEAKENED / INVALIDATED / NEUTRAL
CONFIDENCE: HIGH / MEDIUM / LOW
NEWS COUNT: [integer]
KEY EVIDENCE: [text with specific headlines]
ANALYSIS: [2-3 sentences, thesis-specific, no buy/sell]
```

Parsed via regex in Build Email:
- `/STATUS:\s*(CONFIRMED|WEAKENED|INVALIDATED|NEUTRAL)/i`
- `/CONFIDENCE:\s*(HIGH|MEDIUM|LOW)/i`
- `/NEWS COUNT:\s*(\d+)/i`
- `/KEY EVIDENCE:\s*([\s\S]*?)(?=\n\nANALYSIS:)/i`
- `/ANALYSIS:\s*([\s\S]*?)$/i`

---

## Status → Supabase Mapping

Supabase `thesis_checks.status` check constraint: `('confirmed', 'weakened', 'invalidated', 'neutral')`  
Supabase `thesis_checks.confidence` check constraint: `('high', 'medium', 'low')`  

All values stored as lowercase.

---

## Sample Output (2026-07-04)

```
AAPL:  NEUTRAL    [HIGH]     — No material news on Services/ecosystem pillars
MSFT:  WEAKENED   [MEDIUM]   — Meta Compute challenges "only AI monetization path" claim
GOOGL: CONFIRMED  [MEDIUM]   — FactSet/Google Cloud partnership + Argus Buy rating
NVDA:  NEUTRAL    [HIGH]     — No data center/CUDA news; macro AI narrative noise only
JNJ:   NEUTRAL    [HIGH]     — No talc/pipeline updates; obesity exit supports thesis focus
LMT:   CONFIRMED  [HIGH]     — $3.5B Ultra Maritime + Citi upgrade + defense budget visibility
V:     CONFIRMED  [MEDIUM]   — Piper Sandler OW initiation + Threat Intelligence Platform
```

Alert triggered: **MSFT WEAKENED** — subject `[ALERT] Thesis change: MSFT -- 2026-07-04`

---

## Key Design Decisions

1. **Pre-formatted prompt pattern** — template expressions in LLM nodes don't render reliably; Code node builds full string
2. **Structured output format** — exact keyword regex makes parsing deterministic
3. **Supabase enum constraint** — status/confidence stored lowercase to match check constraint
4. **Constitutional rule preserved** — "No buy/sell recommendations" explicit in every prompt

---

## Changelog

| Version | Date | Change |
|---------|------|--------|
| v01 | 2026-07-04 | Initial. 7-ticker portfolio. claude-haiku-4-5-20251001. |
