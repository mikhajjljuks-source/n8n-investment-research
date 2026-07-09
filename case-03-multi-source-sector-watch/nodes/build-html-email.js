// Build HTML Email — Case #3 Multi-Source Sector Watch
// Mode: Run Once for All Items
// Output: { subject, htmlBody, sectors[] }  ← sectors[] preserved for Supabase node

const synthItems  = $input.all();
const sectorItems = $('Extract & Combine Headlines').all();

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

const signalColors = {
  'HIGH':   { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
  'MEDIUM': { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  'LOW':    { bg: '#f9fafb', color: '#6b7280', border: '#e5e7eb' }
};

// Sector accent color — used for Cross-Ticker left border
const sectorAccent = {
  'Technology': '#3b82f6',
  'Healthcare': '#16a34a',
  'Defense':    '#64748b',
  'Financials': '#7c3aed'
};

let sectorCards = '';
const sectorsData = [];

for (let i = 0; i < 4; i++) {
  const raw  = synthItems[i]?.json || {};
  // Dual-path: .text OR .content[0].text (n8n Anthropic node format varies)
  const text = raw.text || (Array.isArray(raw.content) ? raw.content[0]?.text : null) || '';
  const meta = sectorItems[i]?.json || {};

  const sector  = meta.sector || '';
  const tickers = (meta.tickers || '').split(',').map(t => t.trim()).join(' · ');
  const accent  = sectorAccent[sector] || '#64748b';

  // Extract signal level
  const signalMatch = text.match(/SIGNAL LEVEL:\s*(HIGH|MEDIUM|LOW)/i);
  const signal = signalMatch ? signalMatch[1].toUpperCase() : 'MEDIUM';
  const sc = signalColors[signal] || signalColors['MEDIUM'];

  // Extract sections via regex
  const themeMatch = text.match(/DOMINANT THEME:\s*(.+?)(?=\n\nSIGNAL|\nSIGNAL|\n\nSYNTHESIS|\nSYNTHESIS)/s);
  const synthMatch  = text.match(/SYNTHESIS:\s*(.+?)(?=\n\nCROSS-TICKER|\nCROSS-TICKER|$)/s);
  const crossMatch  = text.match(/CROSS-TICKER IMPLICATION:\s*(.+?)(?=\n\nSIGNAL|$)/s);

  const theme     = themeMatch ? safe(themeMatch[1].trim()) : '';
  const synthesis = synthMatch  ? safe(synthMatch[1].trim())  : safe(text);
  const cross     = crossMatch  ? safe(crossMatch[1].trim())  : '';

  // Build card content
  let contentHtml = '';

  if (theme) {
    contentHtml += '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;'
      + 'text-transform:uppercase;margin:16px 0 6px;padding-bottom:4px;border-bottom:1px solid #f1f5f9;">Dominant Theme</div>'
      + '<div style="font-size:13px;color:#334155;line-height:1.7;">' + theme + '</div>';
  }

  if (synthesis) {
    contentHtml += '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;'
      + 'text-transform:uppercase;margin:16px 0 6px;padding-bottom:4px;border-bottom:1px solid #f1f5f9;">Synthesis</div>'
      + '<div style="font-size:13px;color:#334155;line-height:1.7;">' + synthesis + '</div>';
  }

  if (cross) {
    contentHtml += '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;'
      + 'text-transform:uppercase;margin:16px 0 6px;padding-bottom:4px;border-bottom:1px solid #f1f5f9;">Cross-Ticker Implication</div>'
      + '<div style="font-size:13px;color:#475569;line-height:1.7;padding:10px 14px;'
      + 'background:#f8fafc;border-left:3px solid ' + accent + ';border-radius:0 4px 4px 0;">' + cross + '</div>';
  }

  sectorCards += '<tr><td style="padding:24px 28px 28px;border-bottom:1px solid #f1f5f9;">'
    + '<table width="100%" cellpadding="0" cellspacing="0" border="0">'
    // Sector header row
    + '<tr>'
    + '<td style="vertical-align:top;padding-bottom:12px;">'
    + '<div style="font-size:16px;font-weight:700;color:#0f172a;font-family:monospace;">' + safe(sector.toUpperCase()) + '</div>'
    + '<div style="font-size:11px;color:#64748b;margin-top:3px;font-family:monospace;">' + safe(tickers) + '</div>'
    + '</td>'
    + '<td style="text-align:right;vertical-align:top;padding-bottom:12px;white-space:nowrap;">'
    + '<span style="display:inline-block;background:' + sc.bg + ';color:' + sc.color + ';border:1px solid ' + sc.border + ';'
    + 'font-size:9px;font-weight:700;letter-spacing:1.5px;padding:3px 10px;border-radius:3px;font-family:monospace;">SIGNAL: ' + signal + '</span>'
    + '</td>'
    + '</tr>'
    // Content
    + '<tr><td colspan="2">' + contentHtml + '</td></tr>'
    + '</table>'
    + '</td></tr>';

  // Preserve for Supabase
  sectorsData.push({
    sector,
    tickers: meta.tickers,
    signal_level: signal.toLowerCase(),
    headline_count: meta.headline_count,
    ai_synthesis: text
  });
}

const htmlBody = '<!DOCTYPE html><html><head><meta charset="UTF-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1.0"></head>'
  + '<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;">'
  + '<tr><td align="center" style="padding:32px 16px;">'
  + '<table width="640" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">'
  // Header
  + '<tr><td style="background:#0f172a;border-radius:10px 10px 0 0;padding:28px 28px 24px;">'
  + '<div style="font-size:9px;letter-spacing:3px;color:#475569;text-transform:uppercase;margin-bottom:8px;font-family:monospace;">Automated Digest &middot; Case #3</div>'
  + '<div style="font-size:22px;font-weight:700;color:#ffffff;font-family:monospace;">Sector Watch</div>'
  + '<div style="font-size:11px;color:#64748b;margin-top:8px;font-family:monospace;">'
  + today + ' &middot; 07:15 MT &middot; Yahoo Finance + CNBC &middot; 4 sectors'
  + '</div>'
  + '</td></tr>'
  // Sector cards
  + sectorCards
  // Footer
  + '<tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;border-radius:0 0 10px 10px;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
  + '<td style="font-size:9px;color:#94a3b8;font-family:monospace;">n8n &middot; Claude API &middot; Yahoo Finance &middot; CNBC</td>'
  + '<td align="right" style="font-size:9px;color:#94a3b8;font-family:monospace;">Research only &middot; No buy/sell recommendations</td>'
  + '</tr></table></td></tr>'
  + '</table></td></tr></table></body></html>';

return [{ json: { subject: 'Sector Watch — ' + today, htmlBody, sectors: sectorsData } }];
