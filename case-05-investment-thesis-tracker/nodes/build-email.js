const synthItems = $input.all();
const thesisItems = $('Format for Claude').all();

const statusEmoji = {
  'CONFIRMED':   '✅',
  'WEAKENED':    '🟡',
  'INVALIDATED': '🔴',
  'NEUTRAL':     '⚪'
};
const moatEmoji = { 'wide': '🏰', 'narrow': '🏠', 'none': '⛺' };

const today = new Date().toLocaleDateString('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  timeZone: 'America/Edmonton'
});
const checkDate = new Date().toISOString().split('T')[0];

// Count statuses for summary
const statuses = synthItems.map(i => {
  const text = i.json.text || '';
  const match = text.match(/STATUS:\s*(CONFIRMED|WEAKENED|INVALIDATED|NEUTRAL)/i);
  return match ? match[1].toUpperCase() : 'NEUTRAL';
});

const confirmed   = statuses.filter(s => s === 'CONFIRMED').length;
const weakened    = statuses.filter(s => s === 'WEAKENED').length;
const invalidated = statuses.filter(s => s === 'INVALIDATED').length;
const neutral     = statuses.filter(s => s === 'NEUTRAL').length;

let body = `📋 INVESTMENT THESIS TRACKER — ${today} | 19:00 MT\n`;
body += `${'━'.repeat(50)}\n`;
body += `Summary: ✅ ${confirmed} confirmed  🟡 ${weakened} weakened  🔴 ${invalidated} invalidated  ⚪ ${neutral} neutral\n`;
body += `${'━'.repeat(50)}\n\n`;

const checksForDb = [];

for (let i = 0; i < synthItems.length; i++) {
  const text = synthItems[i]?.json?.text || '';
  const meta = thesisItems[i]?.json || {};

  const statusMatch = text.match(/STATUS:\s*(CONFIRMED|WEAKENED|INVALIDATED|NEUTRAL)/i);
  const evidenceMatch = text.match(/EVIDENCE:\s*(.+?)(?=\nIMPLICATION|$)/s);
  const implicationMatch = text.match(/IMPLICATION:\s*(.+?)$/s);

  const status = statusMatch ? statusMatch[1].toUpperCase() : 'NEUTRAL';
  const evidence = evidenceMatch ? evidenceMatch[1].trim() : '';
  const implication = implicationMatch ? implicationMatch[1].trim() : '';

  const sEmoji = statusEmoji[status] || '⚪';
  const mEmoji = moatEmoji[meta.moat_category] || '🏠';

  body += `${sEmoji} ${meta.ticker}  ${mEmoji} ${meta.moat_category || ''} moat  |  conviction: ${meta.conviction_level || ''}\n`;
  body += `Status: ${status}\n`;
  if (evidence) body += `Evidence: ${evidence}\n`;
  if (implication) body += `Implication: ${implication}\n`;
  body += `${'─'.repeat(50)}\n\n`;

  // Determine confidence from conviction + status alignment
  const confidence = (meta.conviction_level === 'high' && status === 'CONFIRMED') ? 'high'
                   : (status === 'INVALIDATED') ? 'high'
                   : 'medium';

  checksForDb.push({
    check_date: checkDate,
    ticker: meta.ticker,
    thesis_id: meta.thesis_id || null,
    status: status.toLowerCase(),
    confidence,
    news_count: meta.news_count || 0,
    key_evidence: evidence,
    ai_analysis: text
  });
}

body += `${'━'.repeat(50)}\n`;
body += `⚠️ Research only. No investment recommendations.`;

return [{
  json: {
    subject: `Thesis Tracker — ${today} | ${confirmed}✅ ${weakened}🟡 ${invalidated}🔴`,
    body,
    checks_for_db: checksForDb
  }
}];
