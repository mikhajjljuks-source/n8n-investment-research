const items = $input.all();
const constants = $('Set Constants').first().json;

const priceData = {};

for (const item of items) {
  const chart = item.json.chart?.result?.[0];
  if (!chart) continue;

  const ticker = chart.meta?.symbol;
  const closes = chart.indicators?.quote?.[0]?.close || [];

  // Filter out null values (market closed days)
  const prices = closes.filter(c => c != null);
  if (prices.length > 0) {
    priceData[ticker] = prices;
  }
}

return [{
  json: {
    price_data: priceData,
    tickers: Object.keys(priceData),
    threshold: parseFloat(constants.correlation_threshold),
    lookback_days: parseInt(constants.lookback_days)
  }
}];
