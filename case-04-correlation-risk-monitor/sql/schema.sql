-- Stores one row per ticker pair per run (21 rows/week for 7 tickers)
create table correlation_snapshots (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  run_date date not null,
  lookback_days integer default 30,
  ticker_a text not null,
  ticker_b text not null,
  correlation numeric not null,
  is_high_correlation boolean,
  cluster_label text
);

-- Stores one summary row per run
create table correlation_runs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  run_date date not null,
  portfolio_tickers text,
  high_correlation_pairs integer,
  risk_level text check (risk_level in ('high', 'medium', 'low')),
  dominant_cluster text,
  ai_narrative text
);

-- Index for time-series queries
create index idx_correlation_snapshots_run_date on correlation_snapshots(run_date);
create index idx_correlation_snapshots_pair on correlation_snapshots(ticker_a, ticker_b);
create index idx_correlation_runs_run_date on correlation_runs(run_date);
