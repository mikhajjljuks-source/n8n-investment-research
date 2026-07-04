// CRITICAL PATTERN (learned in Case #4):
// Never use {{ $json.complex.expressions }} in LLM nodes — they don't render.
// Pre-format everything as a plain string here, pass formatted_prompt to LLM.

const thesisItem = $input.first().json;

// Get headlines from XML parse output
// XML node outputs to json.rss.channel (NOT json.data.rss.channel)
const channel = thesisItem.rss?.channel || thesisItem.data?.rss?.channel || {};
const rawItems = channel.item || [];
const items = Array.isArray(rawItems) ? rawItems : [rawItems];

const headlines = items.slice(0, 8).map((h, i) =>
  `${i + 1}. ${h.title || ''}\n   ${String(h.description || '').substring(0, 200)}`
).join('\n\n');

const prompt = `You are an investment analyst tracking whether an investment thesis remains valid.

TICKER: ${thesisItem.ticker}
MOAT CATEGORY: ${thesisItem.moat_category}
CONVICTION LEVEL: ${thesisItem.conviction_level}

ORIGINAL INVESTMENT THESIS:
${thesisItem.thesis_text}

KEY METRICS TO WATCH:
${thesisItem.key_metrics_to_watch}

THIS WEEK'S NEWS (${items.length} headlines from Yahoo Finance):
${headlines || 'No headlines available this week.'}

Based on the news above, assess the thesis health with these three sections:

STATUS: Choose exactly one of: CONFIRMED / WEAKENED / INVALIDATED / NEUTRAL
- CONFIRMED: News directly supports the original thesis narrative or moat
- WEAKENED: News introduces a credible challenge to the thesis assumptions
- INVALIDATED: News fundamentally contradicts a core thesis assumption
- NEUTRAL: News is unrelated to the thesis or no material news this week

EVIDENCE: 1-2 sentences citing specific headlines that drove your assessment.
Reference the actual news items above — do not invent evidence not in the headlines.

IMPLICATION: 1 sentence on what this means for the thesis going forward.

Constitutional rule: no buy/sell recommendations. Observations only.

Format: plain text, three labeled sections. Under 120 words total.`;

return [{
  json: {
    ticker: thesisItem.ticker,
    thesis_id: thesisItem.id,
    moat_category: thesisItem.moat_category,
    conviction_level: thesisItem.conviction_level,
    thesis_text: thesisItem.thesis_text,
    news_count: items.length,
    formatted_prompt: prompt
  }
}];
