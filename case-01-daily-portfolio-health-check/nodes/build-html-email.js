// Build HTML Email — Case #1 Daily Portfolio Health Check
// Mode: Run Once for All Items
// Replaces plain-text Build Email node
// Output: { subject, htmlBody }

const newsItems = $input.all();
const priceItems = $('Extract Price Data').all();

// Price lookup
const prices = {};
for (const item of priceItems) {
  prices[item.json.ticker] = {
    price: item.json.price,
    prev_close: item.json.prev_close
  };
}

// Group news by ticker
const byTicker = {};
for (const item of newsItems) {
  const t = item.json.ticker;
  if (!byTicker[t]) byTicker[t] = [];
  byTicker[t].push(item.json);
}

// Date
const today = new Date().toLocaleDateString('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  timeZone: 'America/Edmonton'
});

// Escape function: prevents backticks from breaking template literals
// and escapes HTML special chars for safe insertion
function safe(str) {
  return (str || '')
    .replace(/`/g, "'")
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Badge styles per classification
const badge = {
  'market-moving':    { bg: '#fef2f2', color: '#dc2626', border: '#fecaca', label: 'MARKET-MOVING' },
  'earnings-related': { bg: '#fffbeb', color: '#d97706', border: '#fde68a', label: 'EARNINGS-RELATED' },
  'noise':            { bg: '#f9fafb', color: '#6b7280', border: '#e5e7eb', label: 'NOISE' }
};

// Build ticker sections
let tickerRows = '';
for (const ticker of Object.keys(byTicker)) {
  const p = prices[ticker] || {};
  const price = p.price ? '$' + Number(p.price).toFixed(2) : 'N/A';
  const pnlRaw = (p.price && p.prev_close)
    ? ((p.price - p.prev_close) / p.prev_close * 100)
    : null;
  const pnlStr = pnlRaw !== null
    ? (pnlRaw >= 0 ? '+' : '') + pnlRaw.toFixed(2) + '%'
    : '';
  const pnlColor = pnlRaw !== null ? (pnlRaw >= 0 ? '#16a34a' : '#dc2626') : '#94a3b8';

  let newsRows = '';
  for (const news of byTicker[ticker]) {
    const cls = (news.classification || 'noise').toLowerCase();
    const b = badge[cls] || badge['noise'];
    const safeTitle = safe(news.news_title);
    const safeSummary = safe(news.summary);

    const summaryRow = safeSummary
      ? `<tr><td style="padding:0 0 12px 12px;font-size:12px;color:#64748b;line-height:1.6;border-left:2px solid #e2e8f0;">${safeSummary}</td></tr>`
      : '';

    newsRows += `
      <tr><td style="padding:10px 0 4px 0;">
        <span style="display:inline-block;background:${b.bg};color:${b.color};border:1px solid ${b.border};
          font-size:9px;font-weight:700;letter-spacing:1.5px;padding:2px 8px;border-radius:3px;
          font-family:monospace;">${b.label}</span>
      </td></tr>
      <tr><td style="padding:0 0 6px 0;font-size:13px;color:#1e293b;font-weight:500;line-height:1.4;">
        &ldquo;${safeTitle}&rdquo;
      </td></tr>
      ${summaryRow}`;
  }

  tickerRows += `
    <tr><td style="padding:20px 28px;border-bottom:1px solid #f1f5f9;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td>
            <span style="font-size:17px;font-weight:700;color:#0f172a;font-family:monospace;">${ticker}</span>
            <span style="font-size:16px;color:#334155;margin-left:10px;font-family:monospace;">${price}</span>
            <span style="font-size:13px;font-weight:700;color:${pnlColor};margin-left:8px;font-family:monospace;">${pnlStr}</span>
          </td>
        </tr>
        ${newsRows}
      </table>
    </td></tr>`;
}

const positionCount = Object.keys(byTicker).length;

const htmlBody = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>Portfolio Health Check</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;">
<tr><td align="center" style="padding:32px 16px;">
  <table width="620" cellpadding="0" cellspacing="0" border="0"
    style="background:#ffffff;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">

    <!-- HEADER -->
    <tr><td style="background:#0f172a;border-radius:10px 10px 0 0;padding:28px 28px 24px;">
      <div style="font-size:9px;letter-spacing:3px;color:#475569;text-transform:uppercase;
        margin-bottom:8px;font-family:monospace;">Automated Digest &middot; Case #1</div>
      <div style="font-size:22px;font-weight:700;color:#ffffff;font-family:monospace;
        letter-spacing:0.5px;">Portfolio Health Check</div>
      <div style="font-size:11px;color:#64748b;margin-top:8px;font-family:monospace;">
        ${today} &middot; 07:00 MT &middot; ${positionCount} positions monitored
      </div>
    </td></tr>

    <!-- TICKER ROWS -->
    ${tickerRows}

    <!-- FOOTER -->
    <tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;
      border-radius:0 0 10px 10px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td style="font-size:9px;color:#94a3b8;font-family:monospace;letter-spacing:1px;">
            n8n &middot; Claude API &middot; IBKR
          </td>
          <td align="right" style="font-size:9px;color:#94a3b8;font-family:monospace;">
            Research only &middot; No buy/sell recommendations
          </td>
        </tr>
      </table>
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>`;

return [{ json: { subject: 'Portfolio Health Check — ' + today, htmlBody } }];
