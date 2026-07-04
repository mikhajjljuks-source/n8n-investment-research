const constants = $input.first().json;
const tickers = constants.tickers.split(',').map(t => t.trim());

return tickers.map(ticker => ({
  json: {
    ticker,
    lookback_days: constants.lookback_days,
    threshold: constants.correlation_threshold,
    url: `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1mo`
  }
}));
