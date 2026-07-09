// Build HTML Email — Case #5 Investment Thesis Tracker
// Mode: Run Once for All Items
// Output: { subject, htmlBody, checks_for_db }  ← checks_for_db preserved for Supabase

const synthItems  = $input.all();
const formatItems = $('Format for Claude1').all();

const todayISO = new Date().toISOString().split('T')[0];
const todayDisplay = new Date().toLocaleDateString('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  timeZone: 'America/Edmonton'
});

function safe(str) {
  return (str || '').toString()
    .replace(/`/g, "'")
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const statusColors = {
  confirmed:   { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0', label: 'CONFIRMED' },
  neutral:     { bg: '#f9fafb', color: '#6b7280', border: '#e5e7eb', label: 'NEUTRAL' },
  weakened:    { bg: '#fffbeb', color: '#d97706', border: '#fde68a', label: 'WEAKENED' },
  invalidated: { bg: '#fef2f2', color: '#dc2626', border: '#fecaca', label: 'INVALIDATED' }
};

const confidenceColors = {
  high:   '#16a34a',
  medium: '#d97706',
  low:    '#dc2626'
};

// ── Parse all thesis checks ───────────────────────────────────────────────────
const checks = synthItems.map(function(item, i) {
  const raw  = item.json;
  // Dual-path: .text OR .content[0].text
  const text = raw.text || (Array.isArray(raw.content) ? raw.content[0]?.text : null) || '';
  const meta = formatItems[i]?.json || {};

  const statusMatch   = text.match(/STATUS:\s*(CONFIRMED|WEAKENED|INVALIDATED|NEUTRAL)/i);
  const confMatch     = text.match(/CONFIDENCE:\s*(HIGH|MEDIUM|LOW)/i);
  const countMatch    = text.match(/NEWS COUNT:\s*(\d+)/i);
  const evidenceMatch = text.match(/KEY EVIDENCE:\s*([\s\S]*?)(?=\n\nANALYSIS:)/i);
  const analysisMatch = text.match(/ANALYSIS:\s*([\s\S]*?)$/i);

  return {
    ticker:      meta.ticker      || ('TICKER_' + i),
    thesis_id:   meta.thesis_id   || null,
    status:      statusMatch ? statusMatch[1].toLowerCase() : 'neutral',
    confidence:  confMatch   ? confMatch[1].toLowerCase()   : 'medium',
    newsCount:   countMatch  ? parseInt(countMatch[1])      : 0,
    keyEvidence: evidenceMatch ? evidenceMatch[1].trim()    : '',
    analysis:    analysisMatch ? analysisMatch[1].trim()    : ''
  };
});

const alerts    = checks.filter(c => c.status === 'weakened' || c.status === 'invalidated');
const hasAlerts = alerts.length > 0;

// ── Alert Banner (conditional) ────────────────────────────────────────────────
let alertBanner = '';
if (hasAlerts) {
  alertBanner = '<tr><td style="padding:0 28px 20px;">'
    + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
    + '<td style="background:#fef2f2;border:1px solid #fecaca;border-radius:6px;padding:14px 20px;">'
    + '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#dc2626;font-family:monospace;text-transform:uppercase;margin-bottom:4px;">'
    + '&#9888; Attention Required &mdash; '
    + alerts.length + ' thesis change' + (alerts.length > 1 ? 's' : '')
    + '</div>'
    + '<div style="font-size:14px;font-weight:700;color:#dc2626;font-family:monospace;">'
    + alerts.map(a => safe(a.ticker) + ': ' + a.status.toUpperCase()).join(' &nbsp;|&nbsp; ')
    + '</div>'
    + '</td></tr></table>'
    + '</td></tr>';
}

// ── Summary Table ─────────────────────────────────────────────────────────────
let summaryRows = '';
for (const c of checks) {
  const sc = statusColors[c.status] || statusColors['neutral'];
  const cc = confidenceColors[c.confidence] || confidenceColors['medium'];

  summaryRows += '<tr>'
    + '<td style="padding:9px 0;font-size:14px;font-weight:700;color:#0f172a;font-family:monospace;border-bottom:1px solid #f8fafc;">'
    + safe(c.ticker)
    + '</td>'
    + '<td style="padding:9px 8px;border-bottom:1px solid #f8fafc;">'
    + '<span style="display:inline-block;background:' + sc.bg + ';color:' + sc.color + ';border:1px solid ' + sc.border + ';'
    + 'font-size:9px;font-weight:700;letter-spacing:1px;padding:2px 8px;border-radius:3px;font-family:monospace;">'
    + sc.label + '</span>'
    + '</td>'
    + '<td style="padding:9px 0;text-align:right;font-size:11px;font-weight:700;color:' + cc + ';font-family:monospace;border-bottom:1px solid #f8fafc;">'
    + c.confidence.toUpperCase()
    + '</td>'
    + '</tr>';
}

const summarySection = '<tr><td style="padding:0 28px 24px;">'
  + '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;margin-bottom:12px;padding-bottom:5px;border-bottom:1px solid #f1f5f9;">Weekly Summary</div>'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0">' + summaryRows + '</table>'
  + '</td></tr>';

// ── Detail Cards ──────────────────────────────────────────────────────────────
let detailCards = '<tr><td style="padding:0 28px 16px;">'
  + '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;padding-bottom:5px;border-bottom:1px solid #f1f5f9;">Per-Position Detail</div>'
  + '</td></tr>';

for (const c of checks) {
  const sc = statusColors[c.status] || statusColors['neutral'];
  const cc = confidenceColors[c.confidence] || confidenceColors['medium'];

  const evidenceHtml = c.keyEvidence
    ? '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;margin:14px 0 6px;padding-bottom:4px;border-bottom:1px solid #f1f5f9;">Key Evidence</div>'
      + '<div style="font-size:13px;color:#334155;line-height:1.7;">' + safe(c.keyEvidence) + '</div>'
    : '';

  const analysisHtml = c.analysis
    ? '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;margin:14px 0 6px;padding-bottom:4px;border-bottom:1px solid #f1f5f9;">Analysis</div>'
      + '<div style="font-size:13px;color:#475569;line-height:1.7;padding:10px 14px;background:#f8fafc;border-left:3px solid ' + sc.border + ';border-radius:0 4px 4px 0;">' + safe(c.analysis) + '</div>'
    : '';

  detailCards += '<tr><td style="padding:16px 28px 20px;border-bottom:1px solid #f1f5f9;">'
    + '<table width="100%" cellpadding="0" cellspacing="0" border="0">'
    + '<tr>'
    + '<td style="vertical-align:top;">'
    + '<div style="font-size:17px;font-weight:700;color:#0f172a;font-family:monospace;">' + safe(c.ticker) + '</div>'
    + '<div style="font-size:10px;color:#94a3b8;font-family:monospace;margin-top:2px;">' + c.newsCount + ' items reviewed</div>'
    + '</td>'
    + '<td style="text-align:right;vertical-align:top;white-space:nowrap;">'
    + '<span style="display:inline-block;background:' + sc.bg + ';color:' + sc.color + ';border:1px solid ' + sc.border + ';'
    + 'font-size:9px;font-weight:700;letter-spacing:1px;padding:3px 10px;border-radius:3px;font-family:monospace;">' + sc.label + '</span>'
    + '&nbsp;<span style="font-size:9px;font-weight:700;color:' + cc + ';font-family:monospace;">' + c.confidence.toUpperCase() + '</span>'
    + '</td>'
    + '</tr>'
    + '<tr><td colspan="2">' + evidenceHtml + analysisHtml + '</td></tr>'
    + '</table>'
    + '</td></tr>';
}

// ── Subject ───────────────────────────────────────────────────────────────────
const subject = hasAlerts
  ? '[ALERT] Thesis change: ' + alerts.map(a => a.ticker).join(', ') + ' — ' + todayISO
  : '[OK] Thesis Check — All Clear — ' + todayISO;

// ── Assemble HTML ─────────────────────────────────────────────────────────────
const htmlBody = '<!DOCTYPE html><html><head><meta charset="UTF-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1.0"></head>'
  + '<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;">'
  + '<tr><td align="center" style="padding:32px 16px;">'
  + '<table width="620" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">'
  // Header
  + '<tr><td style="background:#0f172a;border-radius:10px 10px 0 0;padding:28px 28px 24px;">'
  + '<div style="font-size:9px;letter-spacing:3px;color:#475569;text-transform:uppercase;margin-bottom:8px;font-family:monospace;">Automated Digest &middot; Case #5</div>'
  + '<div style="font-size:22px;font-weight:700;color:#ffffff;font-family:monospace;">Investment Thesis Tracker</div>'
  + '<div style="font-size:11px;color:#64748b;margin-top:8px;font-family:monospace;">'
  + todayDisplay + ' &middot; Weekly thesis health check &middot; ' + checks.length + ' positions'
  + '</div>'
  + '</td></tr>'
  + '<tr><td style="height:24px;"></td></tr>'
  + alertBanner
  + summarySection
  + detailCards
  // Footer
  + '<tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;border-radius:0 0 10px 10px;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
  + '<td style="font-size:9px;color:#94a3b8;font-family:monospace;">n8n &middot; Claude API &middot; Supabase</td>'
  + '<td align="right" style="font-size:9px;color:#94a3b8;font-family:monospace;">Research only &middot; No buy/sell recommendations</td>'
  + '</tr></table></td></tr>'
  + '</table></td></tr></table></body></html>';

// ── Supabase payload (unchanged) ──────────────────────────────────────────────
const checksForDb = checks.map(c => ({
  check_date:   todayISO,
  ticker:       c.ticker,
  thesis_id:    c.thesis_id,
  status:       c.status,
  confidence:   c.confidence,
  news_count:   c.newsCount,
  key_evidence: c.keyEvidence,
  ai_analysis:  c.analysis
}));

return [{ json: { subject, htmlBody, checks_for_db: checksForDb } }];
