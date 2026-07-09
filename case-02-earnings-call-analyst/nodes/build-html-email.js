// Build HTML Email — Case #2 Pre-Earnings Brief
// Mode: Run Once for All Items
// Output: { subject, htmlBody }

const claudeItems = $input.all();
const sourceItems = $('Filter Active Earnings').all();

const today = new Date().toLocaleDateString('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  timeZone: 'America/Edmonton'
});

function safe(str) {
  return (str || '')
    .replace(/`/g, "'")
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const watchColors = {
  'HIGH':   { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  'MEDIUM': { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  'LOW':    { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' }
};

const sectionKeywords = ['KEY METRICS TO WATCH', 'ANALYST CONSENSUS', 'RISK FACTORS', 'WATCH LEVEL'];

function extractWatchLevel(text) {
  const m = text.match(/WATCH LEVEL:\s*(HIGH|MEDIUM|LOW)/i);
  return m ? m[1].toUpperCase() : 'HIGH';
}

function buildSubtitle(src, text) {
  // Try structured source fields first
  const date = src.reportDate || src.earnings_date || src.report_date || src.date || '';
  const days = src.days_out || src.daysOut || src.days_until_earnings || '';
  const eps  = src.estimate  || src.consensus_eps || src.eps_estimate || '';

  if (date) {
    let s = 'Reports ' + date;
    if (days) s += ' · ' + days + ' days out';
    if (eps)  s += ' · EPS Est: $' + Number(eps).toFixed(2);
    return s;
  }

  // Fall back: extract from first lines of Claude text
  const head = text.split('\n').slice(0, 5).join(' ');
  const dateM = head.match(/((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+\d+,?\s+\d{4}|\d{4}-\d{2}-\d{2})/i);
  const daysM = head.match(/Days Out:\s*(\d+)/i);
  let s = dateM ? 'Reports ' + dateM[1] : '';
  if (daysM) s += (s ? ' · ' : '') + daysM[1] + ' days out';
  return s;
}

function textToHtml(text) {
  const lines = text.split('\n');
  let html = '';
  let headerDone = false;
  let headerLineCount = 0;

  for (const line of lines) {
    const t = line.trim();

    // Skip dividers and blanks
    if (!t || t.match(/^[─━-]{3,}$/) || t === '---') {
      if (!t && headerDone) html += '<div style="height:6px;"></div>';
      continue;
    }

    // Skip disclaimer lines
    if (t.startsWith('Disclaimer:') || t.startsWith('Note:')) continue;

    const isSection = sectionKeywords.some(kw => t.toUpperCase().startsWith(kw));

    // Skip header area (ticker name + date line at top of each brief)
    if (!headerDone) {
      if (isSection) {
        headerDone = true;
        // fall through to section rendering
      } else {
        headerLineCount++;
        if (headerLineCount >= 2) headerDone = true;
        continue;
      }
    }

    if (isSection) {
      html += '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;'
            + 'text-transform:uppercase;margin:20px 0 8px;padding-bottom:5px;'
            + 'border-bottom:1px solid #f1f5f9;">' + safe(t) + '</div>';
    } else if (t.match(/^\d+\.\s/) || t.match(/^[-•]\s/)) {
      html += '<div style="font-size:13px;color:#334155;line-height:1.7;margin:4px 0 4px 4px;">' + safe(t) + '</div>';
    } else {
      html += '<div style="font-size:13px;color:#475569;line-height:1.7;margin:4px 0;">' + safe(t) + '</div>';
    }
  }

  return html;
}

// Build per-ticker cards
let tickerCards = '';
for (let i = 0; i < claudeItems.length; i++) {
  const raw  = claudeItems[i].json;
  const text = raw.text || (Array.isArray(raw.content) ? raw.content[0]?.text : null) || '';
  const src  = sourceItems[i]?.json || {};

  const ticker  = src.ticker || src.symbol || '';
  const daysNum = parseInt(src.days_out || src.daysOut || src.days_to_earnings || 0);

  // Extract Claude's judgment, then apply safety-net cap based on days_out
  let watchLevel = extractWatchLevel(text);
  if (daysNum > 0) {
    if (daysNum >= 46 && watchLevel === 'HIGH') watchLevel = 'MEDIUM';
    if (daysNum >= 60) watchLevel = 'LOW';
  }

  const wc = watchColors[watchLevel] || watchColors['HIGH'];
  const subtitle   = buildSubtitle(src, text);
  const briefHtml  = textToHtml(text);

  tickerCards += '<tr><td style="padding:24px 28px 28px;border-bottom:1px solid #f1f5f9;">'
    + '<table width="100%" cellpadding="0" cellspacing="0" border="0">'
    + '<tr>'
    + '<td style="vertical-align:top;padding-bottom:14px;">'
    + '<div style="font-size:18px;font-weight:700;color:#0f172a;font-family:monospace;">' + safe(ticker) + '</div>'
    + (subtitle ? '<div style="font-size:11px;color:#64748b;margin-top:3px;font-family:monospace;">' + safe(subtitle) + '</div>' : '')
    + '</td>'
    + '<td style="text-align:right;vertical-align:top;padding-bottom:14px;white-space:nowrap;">'
    + '<span style="display:inline-block;background:' + wc.bg + ';color:' + wc.color + ';border:1px solid ' + wc.border + ';'
    + 'font-size:9px;font-weight:700;letter-spacing:1.5px;padding:3px 10px;border-radius:3px;font-family:monospace;">WATCH: ' + watchLevel + '</span>'
    + '</td>'
    + '</tr>'
    + '<tr><td colspan="2">' + briefHtml + '</td></tr>'
    + '</table>'
    + '</td></tr>';
}

const positionCount = claudeItems.length;

const htmlBody = '<!DOCTYPE html><html><head><meta charset="UTF-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1.0"></head>'
  + '<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;">'
  + '<tr><td align="center" style="padding:32px 16px;">'
  + '<table width="660" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">'
  // Header
  + '<tr><td style="background:#0f172a;border-radius:10px 10px 0 0;padding:28px 28px 24px;">'
  + '<div style="font-size:9px;letter-spacing:3px;color:#475569;text-transform:uppercase;margin-bottom:8px;font-family:monospace;">Automated Digest &middot; Case #2</div>'
  + '<div style="font-size:22px;font-weight:700;color:#ffffff;font-family:monospace;">Pre-Earnings Brief</div>'
  + '<div style="font-size:11px;color:#64748b;margin-top:8px;font-family:monospace;">' + today + ' &middot; ' + positionCount + ' positions with active earnings window</div>'
  + '</td></tr>'
  // Ticker cards
  + tickerCards
  // Footer
  + '<tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;border-radius:0 0 10px 10px;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
  + '<td style="font-size:9px;color:#94a3b8;font-family:monospace;">n8n &middot; Claude API &middot; Alpha Vantage</td>'
  + '<td align="right" style="font-size:9px;color:#94a3b8;font-family:monospace;">Research only &middot; No buy/sell recommendations</td>'
  + '</tr></table></td></tr>'
  + '</table></td></tr></table></body></html>';

return [{ json: { subject: 'Pre-Earnings Briefs — ' + today, htmlBody } }];
