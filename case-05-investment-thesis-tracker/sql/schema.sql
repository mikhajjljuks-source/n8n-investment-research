-- Case #5 — Investment Thesis Tracker
-- Two tables: the permanent thesis record (written once at entry) and the
-- weekly time-series of health checks against that thesis.

-- Stores the original investment thesis per ticker (written at entry)
create table investment_theses (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  ticker text not null unique,
  thesis_text text not null,
  moat_category text check (moat_category in ('wide', 'narrow', 'none')),
  conviction_level text check (conviction_level in ('high', 'medium', 'low')),
  entry_rationale text,
  key_metrics_to_watch text,
  is_active boolean default true
);

-- Stores weekly thesis health check results (time-series)
create table thesis_checks (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  check_date date not null,
  ticker text not null,
  thesis_id uuid references investment_theses(id),
  status text check (status in ('confirmed', 'weakened', 'invalidated', 'neutral')),
  confidence text check (confidence in ('high', 'medium', 'low')),
  news_count integer,
  key_evidence text,
  ai_analysis text
);

create index idx_thesis_checks_ticker on thesis_checks(ticker);
create index idx_thesis_checks_date on thesis_checks(check_date);
