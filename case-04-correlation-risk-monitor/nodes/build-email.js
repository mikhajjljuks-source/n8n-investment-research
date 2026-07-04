const matrix = $('Calculate Correlation Matrix').first().json;
const synthesis = $input.first().json.text || '';

const riskEmoji  = { high: '🔴', medium: '🟡', low: '✅' };
const corrEmoji  = c => c >= 0.85 ? '🔴' : c >= 0.75 ? '🟡' : '✅';

const today = new Date().toLocaleDateString('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  timeZone: 'America/Edmonton'
});

let body = `🔗 CORRELATION RISK MONITOR — ${today} | 18:00 MT\n`;
body += `Lookback: ${matrix.lookback_days} days | Pairs analyzed: ${matrix.total_pairs} | Threshold: ${matrix.threshold}\n`;
body += `${'━'.repeat(50)}\n\n`;

body += `${riskEmoji[matrix.risk_level]} RISK LEVEL: ${matrix.risk_level.toUpperCase()}\n`;
body += `High-correlation pairs: ${matrix.high_correlation_count} of ${matrix.total_pairs}\n\n`;

// High correlation pairs
body += `HIGH-CORRELATION PAIRS (≥ ${matrix.threshold}):\n`;
if (matrix.high_correlation_pairs.length === 0) {
  body += `  None — portfolio well diversified\n`;
} else {
  for (const p of matrix.high_correlation_pairs) {
    const mismatch = p.gics_mismatch
      ? `  ⚠️ GICS mismatch: GOOGL labeled ${p.ticker_a === 'GOOGL' ? p.gics_label_a : p.gics_label_b} but trades as Tech`
      : '';
    body += `  ${p.ticker_a} ↔ ${p.ticker_b}   ${p.correlation.toFixed(2)}  ${corrEmoji(p.correlation)}${mismatch}\n`;
  }
}

// Low correlation pairs (genuine diversifiers)
const lowPairs = matrix.pairs.filter(p => p.correlation < 0.4).slice(0, 5);
body += `\nLOW-CORRELATION PAIRS (genuine diversifiers):\n`;
if (lowPairs.length === 0) {
  body += `  None below 0.40 — limited diversification this period\n`;
} else {
  for (const p of lowPairs) {
    body += `  ${p.ticker_a} ↔ ${p.ticker_b}   ${p.correlation.toFixed(2)}  ✅\n`;
  }
}

// Clusters
body += `\nCLUSTERS DETECTED:\n`;
for (const [label, tickers] of Object.entries(matrix.clusters)) {
  if (!label.startsWith('Singleton')) {
    body += `  ${label}: ${tickers.join(', ')}\n`;
  }
}

body += `\n${'─'.repeat(50)}\n`;
body += `NARRATIVE\n\n${synthesis}\n\n`;
body += `${'━'.repeat(50)}\n`;
body += `⚠️ Research only. No investment recommendations.`;

// Prepare DB payloads
const pairsForDb = matrix.pairs.map(p => {
  const clusterEntry = Object.entries(matrix.clusters).find(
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
    subject: `Correlation Risk Monitor — ${today} | ${matrix.risk_level.toUpperCase()} risk`,
    body,
    run_summary: {
      run_date: matrix.run_date,
      portfolio_tickers: matrix.tickers.join(','),
      high_correlation_pairs: matrix.high_correlation_count,
      risk_level: matrix.risk_level,
      dominant_cluster: Object.entries(matrix.clusters)
        .filter(([k]) => !k.startsWith('Singleton'))
        .sort((a, b) => b[1].length - a[1].length)[0]?.[1]?.join(',') || null,
      ai_narrative: synthesis
    },
    pairs_for_db: pairsForDb
  }
}];
