// Pearson correlation on daily returns (not raw prices)
function pearsonCorrelation(pricesA, pricesB) {
  const n = Math.min(pricesA.length, pricesB.length);
  if (n < 3) return null;

  const a = pricesA.slice(-n);
  const b = pricesB.slice(-n);

  // Convert to daily returns
  const ra = [], rb = [];
  for (let i = 1; i < n; i++) {
    if (a[i-1] !== 0 && b[i-1] !== 0) {
      ra.push((a[i] - a[i-1]) / a[i-1]);
      rb.push((b[i] - b[i-1]) / b[i-1]);
    }
  }

  const m = ra.length;
  if (m < 2) return null;

  const meanA = ra.reduce((s, v) => s + v, 0) / m;
  const meanB = rb.reduce((s, v) => s + v, 0) / m;

  let numerator = 0, denomA = 0, denomB = 0;
  for (let i = 0; i < m; i++) {
    const dA = ra[i] - meanA;
    const dB = rb[i] - meanB;
    numerator += dA * dB;
    denomA += dA * dA;
    denomB += dB * dB;
  }

  const denom = Math.sqrt(denomA * denomB);
  if (denom === 0) return 0;
  return Math.round((numerator / denom) * 100) / 100;
}

// GICS mismatch annotations — the APEX insight
const gicsLabels = {
  'AAPL':  'Technology',
  'MSFT':  'Technology',
  'GOOGL': 'Communication Services',  // ← key mismatch
  'NVDA':  'Technology',
  'JNJ':   'Health Care',
  'LMT':   'Industrials',
  'V':     'Financials'
};

const { price_data, tickers, threshold, lookback_days } = $input.first().json;

// Calculate all pairs
const pairs = [];
for (let i = 0; i < tickers.length; i++) {
  for (let j = i + 1; j < tickers.length; j++) {
    const a = tickers[i];
    const b = tickers[j];
    const corr = pearsonCorrelation(price_data[a], price_data[b]);
    if (corr === null) continue;

    const isHigh = corr >= threshold;

    // Flag GICS mismatch when GOOGL pairs with Tech tickers
    const techTickers = ['AAPL', 'MSFT', 'NVDA'];
    const gicsMismatch = (
      (a === 'GOOGL' && techTickers.includes(b)) ||
      (b === 'GOOGL' && techTickers.includes(a))
    ) && isHigh;

    pairs.push({
      ticker_a: a,
      ticker_b: b,
      correlation: corr,
      is_high_correlation: isHigh,
      gics_label_a: gicsLabels[a] || 'Unknown',
      gics_label_b: gicsLabels[b] || 'Unknown',
      gics_mismatch: gicsMismatch
    });
  }
}

// Sort by correlation descending
pairs.sort((a, b) => b.correlation - a.correlation);

const highPairs = pairs.filter(p => p.is_high_correlation);

// Cluster detection via union-find style grouping
const clusterMap = {};
for (const pair of highPairs) {
  const existingKey = Object.keys(clusterMap).find(
    k => clusterMap[k].includes(pair.ticker_a) || clusterMap[k].includes(pair.ticker_b)
  );
  if (existingKey) {
    if (!clusterMap[existingKey].includes(pair.ticker_a)) clusterMap[existingKey].push(pair.ticker_a);
    if (!clusterMap[existingKey].includes(pair.ticker_b)) clusterMap[existingKey].push(pair.ticker_b);
  } else {
    const label = `Cluster_${Object.keys(clusterMap).length + 1}`;
    clusterMap[label] = [pair.ticker_a, pair.ticker_b];
  }
}

// Add unclustered tickers as singletons
const clustered = Object.values(clusterMap).flat();
const unclustered = tickers.filter(t => !clustered.includes(t));
for (const t of unclustered) {
  clusterMap[`Singleton_${t}`] = [t];
}

// Risk level
const riskLevel = highPairs.length >= 5 ? 'high'
                : highPairs.length >= 2 ? 'medium'
                : 'low';

const hasMismatch = pairs.some(p => p.gics_mismatch);

return [{
  json: {
    pairs,
    high_correlation_pairs: highPairs,
    clusters: clusterMap,
    risk_level: riskLevel,
    threshold,
    tickers,
    lookback_days,
    high_correlation_count: highPairs.length,
    total_pairs: pairs.length,
    has_gics_mismatch: hasMismatch,
    run_date: new Date().toISOString().split('T')[0]
  }
}];
