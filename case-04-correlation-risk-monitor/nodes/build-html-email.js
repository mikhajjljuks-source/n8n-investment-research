// Build HTML Email — Case #4 Correlation & Risk Monitor
// Mode: Run Once for All Items
// Output: { subject, htmlBody, run_summary, pairs_for_db }  ← Supabase payloads preserved

const matrix = $('Calculate Correlation Matrix').first().json;

// Dual-path: .text OR .content[0].text
const rawSynth = $input.first().json;
const synthesis = rawSynth.text
  || (Array.isArray(rawSynth.content) ? rawSynth.content[0]?.text : null)
  || '';

const today = new Date().toLocaleDateString('en-US', {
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

const riskColors = {
  high:   { bg: '#fef2f2', color: '#dc2626', border: '#fecaca', label: 'HIGH' },
  medium: { bg: '#fffbeb', color: '#d97706', border: '#fde68a', label: 'MEDIUM' },
  low:    { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0', label: 'LOW' }
};

function corrStyle(c) {
  if (c >= 0.85) return { bg: '#fef2f2', color: '#dc2626' };
  if (c >= 0.75) return { bg: '#fffbeb', color: '#d97706' };
  return { bg: '#f0fdf4', color: '#16a34a' };
}

const riskLevel = (matrix.risk_level || 'medium').toLowerCase();
const rc = riskColors[riskLevel] || riskColors['medium'];

function formatNarrative(text) {
  return (text || '').split('\n\n')
    .filter(p => p.trim())
    .map(p => '<div style="font-size:13px;color:#334155;line-height:1.7;margin:0 0 12px;">' + safe(p.trim()) + '</div>')
    .join('');
}

// ── Risk Banner ──────────────────────────────────────────────────────────────
const riskBanner = '<tr><td style="padding:0 28px 20px;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
  + '<td style="background:' + rc.bg + ';border:1px solid ' + rc.border + ';border-radius:6px;padding:16px 20px;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
  + '<td>'
  + '<div style="font-size:9px;letter-spacing:1.5px;color:' + rc.color + ';font-weight:700;font-family:monospace;text-transform:uppercase;">Portfolio Risk Level</div>'
  + '<div style="font-size:22px;font-weight:700;color:' + rc.color + ';font-family:monospace;margin-top:2px;">' + rc.label + '</div>'
  + '</td>'
  + '<td style="text-align:right;">'
  + '<div style="font-size:26px;font-weight:700;color:' + rc.color + ';font-family:monospace;">' + safe(matrix.high_correlation_count) + '</div>'
  + '<div style="font-size:9px;color:' + rc.color + ';font-family:monospace;white-space:nowrap;">of ' + safe(matrix.total_pairs) + ' pairs above threshold</div>'
  + '</td>'
  + '</tr></table>'
  + '</td></tr></table>'
  + '</td></tr>';

// ── Stats Row ─────────────────────────────────────────────────────────────────
function statCell(label, value) {
  return '<td style="text-align:center;padding:12px 8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;">'
    + '<div style="font-size:9px;color:#94a3b8;font-family:monospace;letter-spacing:1px;margin-bottom:4px;">' + label + '</div>'
    + '<div style="font-size:16px;font-weight:700;color:#0f172a;font-family:monospace;">' + value + '</div>'
    + '</td>';
}

const statsRow = '<tr><td style="padding:0 28px 20px;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
  + statCell('LOOKBACK', safe(matrix.lookback_days) + 'd')
  + '<td style="width:8px;"></td>'
  + statCell('PAIRS', safe(matrix.total_pairs))
  + '<td style="width:8px;"></td>'
  + statCell('THRESHOLD', safe(matrix.threshold))
  + '<td style="width:8px;"></td>'
  + statCell('HIGH CORR', safe(matrix.high_correlation_count))
  + '</tr></table>'
  + '</td></tr>';

// ── High-Correlation Pairs ────────────────────────────────────────────────────
let highPairsHtml = '';
if (!matrix.high_correlation_pairs || matrix.high_correlation_pairs.length === 0) {
  highPairsHtml = '<div style="font-size:13px;color:#16a34a;font-family:monospace;padding:12px;background:#f0fdf4;border-radius:4px;">None — portfolio well diversified this period</div>';
} else {
  for (const p of matrix.high_correlation_pairs) {
    const cs = corrStyle(p.correlation);
    const mismatchHtml = p.gics_mismatch
      ? '<div style="margin-top:6px;font-size:11px;color:#d97706;padding:5px 10px;background:#fffbeb;border-radius:3px;font-family:monospace;">'
        + '&#9888; GICS mismatch: ' + safe(p.ticker_a === 'GOOGL' ? p.gics_label_a : p.gics_label_b) + ' — reclassified as Tech for correlation purposes'
        + '</div>'
      : '';

    highPairsHtml += '<div style="margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid #f1f5f9;">'
      + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
      + '<td style="font-size:15px;font-weight:700;color:#0f172a;font-family:monospace;">'
      + safe(p.ticker_a) + ' &harr; ' + safe(p.ticker_b)
      + '</td>'
      + '<td style="text-align:right;">'
      + '<span style="display:inline-block;background:' + cs.bg + ';color:' + cs.color + ';'
      + 'font-size:14px;font-weight:700;padding:3px 12px;border-radius:4px;font-family:monospace;">'
      + p.correlation.toFixed(2)
      + '</span>'
      + '</td>'
      + '</tr></table>'
      + mismatchHtml
      + '</div>';
  }
}

const highPairsSection = '<tr><td style="padding:0 28px 20px;">'
  + '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;margin-bottom:12px;padding-bottom:5px;border-bottom:1px solid #f1f5f9;">'
  + 'High-Correlation Pairs (&ge;&nbsp;' + safe(matrix.threshold) + ')</div>'
  + highPairsHtml
  + '</td></tr>';

// ── Low-Correlation Pairs (Diversifiers) ─────────────────────────────────────
const lowPairs = (matrix.pairs || []).filter(p => p.correlation < 0.4).slice(0, 5);
let lowPairsHtml = '';
if (lowPairs.length === 0) {
  lowPairsHtml = '<div style="font-size:13px;color:#d97706;font-family:monospace;padding:12px;background:#fffbeb;border-radius:4px;">None below 0.40 — limited diversification this period</div>';
} else {
  for (const p of lowPairs) {
    lowPairsHtml += '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:8px;"><tr>'
      + '<td style="font-size:13px;font-weight:600;color:#0f172a;font-family:monospace;">'
      + safe(p.ticker_a) + ' &harr; ' + safe(p.ticker_b)
      + '</td>'
      + '<td style="text-align:right;font-size:13px;font-weight:700;color:#16a34a;font-family:monospace;">'
      + p.correlation.toFixed(2)
      + '</td>'
      + '</tr></table>';
  }
}

const lowPairsSection = '<tr><td style="padding:0 28px 20px;">'
  + '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;margin-bottom:12px;padding-bottom:5px;border-bottom:1px solid #f1f5f9;">Genuine Diversifiers (below 0.40)</div>'
  + lowPairsHtml
  + '</td></tr>';

// ── Clusters ──────────────────────────────────────────────────────────────────
const nonSingletons = Object.entries(matrix.clusters || {}).filter(([k]) => !k.startsWith('Singleton'));
let clustersHtml = nonSingletons.length === 0
  ? '<div style="font-size:13px;color:#64748b;">No clusters detected</div>'
  : nonSingletons.map(([label, tickers]) =>
      '<div style="margin-bottom:8px;font-size:12px;font-family:monospace;">'
      + '<span style="font-weight:700;color:#334155;">' + safe(label) + ': </span>'
      + '<span style="color:#64748b;">' + tickers.map(t => safe(t)).join(', ') + '</span>'
      + '</div>'
    ).join('');

const clustersSection = '<tr><td style="padding:0 28px 20px;">'
  + '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;margin-bottom:12px;padding-bottom:5px;border-bottom:1px solid #f1f5f9;">Clusters Detected</div>'
  + clustersHtml
  + '</td></tr>';

// ── AI Narrative ──────────────────────────────────────────────────────────────
const narrativeSection = '<tr><td style="padding:0 28px 28px;">'
  + '<div style="font-size:10px;font-weight:700;letter-spacing:1.5px;color:#0f172a;text-transform:uppercase;margin-bottom:12px;padding-bottom:5px;border-bottom:1px solid #f1f5f9;">AI Narrative</div>'
  + '<div style="padding:16px 18px;background:#f8fafc;border-left:3px solid #64748b;border-radius:0 6px 6px 0;">'
  + formatNarrative(synthesis)
  + '</div>'
  + '</td></tr>';

// ── Assemble HTML ─────────────────────────────────────────────────────────────
const htmlBody = '<!DOCTYPE html><html><head><meta charset="UTF-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1.0"></head>'
  + '<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;">'
  + '<tr><td align="center" style="padding:32px 16px;">'
  + '<table width="620" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,0.08);">'
  // Header
  + '<tr><td style="background:#0f172a;border-radius:10px 10px 0 0;padding:28px 28px 24px;">'
  + '<div style="font-size:9px;letter-spacing:3px;color:#475569;text-transform:uppercase;margin-bottom:8px;font-family:monospace;">Automated Digest &middot; Case #4</div>'
  + '<div style="font-size:22px;font-weight:700;color:#ffffff;font-family:monospace;">Correlation Risk Monitor</div>'
  + '<div style="font-size:11px;color:#64748b;margin-top:8px;font-family:monospace;">'
  + today + ' &middot; 18:00 MT &middot; Pearson ' + safe(matrix.lookback_days) + '-day window &middot; 7 positions'
  + '</div>'
  + '</td></tr>'
  + '<tr><td style="height:24px;"></td></tr>'
  + riskBanner
  + statsRow
  + highPairsSection
  + lowPairsSection
  + clustersSection
  + narrativeSection
  // Footer
  + '<tr><td style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;border-radius:0 0 10px 10px;">'
  + '<table width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
  + '<td style="font-size:9px;color:#94a3b8;font-family:monospace;">n8n &middot; Claude API &middot; IBKR</td>'
  + '<td align="right" style="font-size:9px;color:#94a3b8;font-family:monospace;">Research only &middot; No buy/sell recommendations</td>'
  + '</tr></table></td></tr>'
  + '</table></td></tr></table></body></html>';

// ── Supabase payloads (unchanged from original) ───────────────────────────────
const pairsForDb = (matrix.pairs || []).map(p => {
  const clusterEntry = Object.entries(matrix.clusters || {}).find(
    ([label, tickers]) => !label.startsWith('Singleton') &&
      tickers.includes(p.ticker_a) && tickers.includes(p.ticker_b)
  );
  return {
    run_date: matrix.run_date,
    lookback_days: matrix.lookback_days,
    ticker_a: p.ticker_a,
    ticker_b: p.ticker_b,
    correlation: p.correlation,
    is_high_correlation: p.is_high_correlation,
    cluster_label: clusterEntry ? clusterEntry[0] : null
  };
});

return [{
  json: {
    subject: 'Correlation Risk Monitor — ' + today + ' | ' + (matrix.risk_level || 'medium').toUpperCase() + ' risk',
    htmlBody,
    run_summary: {
      run_date: matrix.run_date,
      portfolio_tickers: (matrix.tickers || []).join(','),
      high_correlation_pairs: matrix.high_correlation_count,
      risk_level: matrix.risk_level,
      dominant_cluster: Object.entries(matrix.clusters || {})
        .filter(([k]) => !k.startsWith('Singleton'))
        .sort((a, b) => b[1].length - a[1].length)[0]?.[1]?.join(',') || null,
      ai_narrative: synthesis
    },
    pairs_for_db: pairsForDb
  }
}];
