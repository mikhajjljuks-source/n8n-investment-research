# v01-correlation-narrative.md

**Version:** 1.0  
**Node:** Claude Narrative (Basic LLM Chain)  
**Model:** claude-3-5-sonnet-20240620  
**Date:** 2026-07-03  

---

## Architecture Note

Prompt is pre-formatted in a **"Format for Claude"** Code node upstream.
The LLM receives one clean string (`formatted_prompt`) — no template expressions inside the LLM node itself.
This pattern ensures Claude sees actual computed values, not undefined expressions.

---

## Prompt (generated in "Format for Claude" Code node)

```javascript
const d = $input.first().json;

const highPairsText = d.high_correlation_pairs.length > 0
  ? d.high_correlation_pairs.map(p =>
      `  ${p.ticker_a} ↔ ${p.ticker_b}: ${p.correlation}${p.gics_mismatch ? ' ⚠️ GICS mismatch' : ''}`
    ).join('\n')
  : '  None — all pairs below threshold';

const allPairsText = d.pairs.map(p =>
  `  ${p.ticker_a} ↔ ${p.ticker_b}: ${p.correlation}`
).join('\n');

const clustersText = Object.entries(d.clusters)
  .filter(([k]) => !k.startsWith('Singleton'))
  .map(([label, tickers]) => `  ${label}: ${tickers.join(', ')}`)
  .join('\n') || '  None detected';

const prompt = `You are a portfolio risk analyst reviewing a 30-day correlation analysis.

Portfolio: ${d.tickers.join(', ')}
Lookback: ${d.lookback_days} days | Threshold: ${d.threshold}
Risk level: ${d.risk_level.toUpperCase()}
High-correlation pairs found: ${d.high_correlation_count} of ${d.total_pairs}

HIGH-CORRELATION PAIRS (≥ ${d.threshold}):
${highPairsText}

ALL PAIRS (sorted by correlation):
${allPairsText}

CLUSTERS:
${clustersText}

Write a portfolio risk narrative with three sections:

CLUSTER ANALYSIS: Describe what the data actually shows. If there are zero high-correlation pairs, say so clearly. If GOOGL appears in a cluster with Tech tickers, flag the GICS mismatch. Base your analysis strictly on the numbers above.

DIVERSIFICATION QUALITY: Which tickers provide genuine diversification based on the actual correlation numbers? Name them specifically.

RISK FLAGS: 2-3 specific risks based on today's data. No buy/sell recommendations.

Plain text only. Under 200 words.`;

return [{ json: { ...d, formatted_prompt: prompt } }];
```

---

## LLM Node Configuration

- **Node type:** Basic LLM Chain
- **Source for Prompt:** Define below
- **User Message:** `{{ $json.formatted_prompt }}`
- **Chat Messages:** User → `{{ $json.formatted_prompt }}` (no System message)
- **Model sub-node:** Anthropic Chat Model (claude-3-5-sonnet-20240620)

---

## Key Design Decision

Template expressions (`{{ $json.field }}`) inside Basic LLM Chain system messages
do NOT render computed values reliably — Claude receives undefined/empty and
hallucinates from prior knowledge instead.

**Pattern that works:** pre-format all data as a plain string in a Code node,
pass only `{{ $json.formatted_prompt }}` to the LLM.

---

## Sample Output (2026-07-03, LOW risk period)

```
CLUSTER ANALYSIS
No high-correlation pairs exist in this portfolio. Zero of 21 pairs breach 
the 0.75 threshold, and no clusters were detected. The strongest relationship 
is AAPL↔MSFT at 0.65, which is notable but sub-threshold.

DIVERSIFICATION QUALITY
NVDA, JNJ, and LMT provide the strongest diversification. NVDA↔JNJ sits at 
-0.58, the most negative pairing in the portfolio, suggesting meaningful 
offsetting behavior.

RISK FLAGS
1. Window dependency. 30 days is a short lookback — stress-period correlations 
   historically compress toward 1.0.
2. AAPL↔MSFT proximity at 0.65. If this pair trends higher, combined weighting 
   could become a meaningful concentration risk.
3. Snapshot limitation. Rolling correlation monitoring is warranted before 
   drawing durable conclusions.
```

---

## Changelog

| Version | Date | Change |
|---------|------|--------|
| v01 | 2026-07-03 | Initial. Pre-formatted prompt pattern adopted after template expression failure. Deployed in Case #4 Correlation & Risk Monitor. |
