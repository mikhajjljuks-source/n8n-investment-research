-- Case #5 — Investment Thesis Tracker
-- Seed data: original investment thesis for all 7 portfolio positions,
-- written as if recorded at the moment of position entry.

insert into investment_theses
  (ticker, thesis_text, moat_category, conviction_level, entry_rationale, key_metrics_to_watch)
values
(
  'AAPL',
  'Apple''s competitive advantage is not hardware — it is the iOS ecosystem lock-in and the accelerating Services revenue stream. As hardware margins compress industry-wide, Apple''s installed base of 2B+ devices becomes an annuity. Services (App Store, iCloud, Apple Pay, AppleTV+) now represent ~25% of revenue and carry 70%+ gross margins vs ~36% for hardware. The thesis is: installed base is sticky, Services attach rate grows with each device generation, and pricing power in Services remains strong. The moat is switching costs — leaving Apple means losing iMessage, AirDrop, Continuity, and a decade of App Store purchases.',
  'wide',
  'high',
  'Services revenue inflection + ecosystem deepening post-iPhone 15 supercycle',
  'Services revenue growth rate YoY, gross margin trajectory, installed base size, App Store take rate regulatory risk'
),
(
  'MSFT',
  'Microsoft holds the enterprise software stack and is the only hyperscaler with a credible AI monetization path today. Azure is growing at 28-31% with AI contributing 7+ points of incremental growth. Copilot is not vaporware — it is being embedded into M365 ($30/user/month premium tier) across 300M commercial seats. The thesis is: enterprise IT budgets are shifting from capex to AI-augmented SaaS, and MSFT is the default vendor for Fortune 500 AI adoption. The moat is enterprise integration depth — switching from M365 + Azure + Teams + GitHub + Copilot is a multi-year migration no CIO wants to undertake.',
  'wide',
  'high',
  'Copilot enterprise monetization + Azure AI workload growth',
  'Azure revenue growth rate, Copilot seat adoption, M365 commercial revenue per user, operating margin expansion'
),
(
  'GOOGL',
  'Alphabet''s thesis rests on two pillars: Search monopoly durability and Cloud catching up to Azure/AWS. Search still generates $175B+ annually with 90%+ market share and no credible near-term replacement despite AI threat narrative. Google Cloud growing at 28%+ with improving margins. The key risk is AI disruption of Search — if LLM-native search reduces query volume or monetization per query, the core thesis weakens. The moat is the query-ad feedback loop and YouTube''s video advertising dominance. Watching AI Overviews impact on click-through rates is the critical monitoring variable.',
  'wide',
  'medium',
  'Search durability + Cloud acceleration + Waymo optionality',
  'Search revenue per query, Google Cloud growth rate, AI Overviews click-through impact, regulatory antitrust outcomes'
),
(
  'NVDA',
  'NVIDIA owns the AI training and inference infrastructure stack at a moment of multi-year demand acceleration. The thesis is not just GPU dominance — it is the CUDA software moat that makes switching to AMD or Intel a multi-year re-engineering effort for any major AI lab or hyperscaler. Data center revenue is the core driver: $47B+ annualized, growing triple-digits YoY. The risk is that hyperscalers (MSFT, GOOGL, AMZN) are building custom silicon (TPUs, Trainium, Maia) to reduce NVDA dependency. The moat is CUDA ecosystem depth — 4M+ developers, all major AI frameworks optimized for CUDA first.',
  'wide',
  'high',
  'AI infrastructure supercycle + CUDA moat + data center demand',
  'Data center revenue growth, gross margin (watch for compression), hyperscaler custom silicon adoption rate, export restriction impact on China revenue'
),
(
  'JNJ',
  'Johnson & Johnson is a defensive anchor in the portfolio — wide-moat healthcare conglomerate with MedTech and Pharmaceutical divisions post-consumer split. The thesis is: predictable cash flows, 60+ year dividend growth history, and Innovative Medicine pipeline (oncology, immunology) providing growth above the defensive baseline. The talc litigation overhang has been the primary valuation discount for 3 years — resolution is the key catalyst. The moat is regulatory approval history, physician relationships, and global distribution infrastructure that generics cannot replicate quickly.',
  'wide',
  'medium',
  'Post-consumer spinoff focus + talc litigation resolution catalyst + pipeline optionality',
  'Innovative Medicine revenue growth, MedTech market share, talc litigation settlement progress, dividend growth rate, pipeline Phase 3 readouts'
),
(
  'LMT',
  'Lockheed Martin is a direct beneficiary of the structural shift in global defense spending. NATO''s 5% GDP target by 2035 represents a decade-long demand pull for advanced weapons systems. LMT is the primary contractor for F-35 (multi-decade program), Javelin missiles, PAC-3, and HIMARS — all systems seeing elevated demand post-Ukraine. The thesis is: geopolitical risk environment is structurally elevated, defense budgets are rising across NATO and Indo-Pacific, and LMT''s backlog ($160B+) provides revenue visibility that no other sector can match. The moat is the political and regulatory barrier to entry — defense primes take decades to build.',
  'wide',
  'high',
  'NATO spending supercycle + Ukraine conflict demand + F-35 program longevity',
  'F-35 delivery rate and unit cost, backlog growth, Pentagon budget allocation to advanced systems, international sales approvals'
),
(
  'V',
  'Visa is a toll booth on global commerce — earning a fee on every digital transaction regardless of who wins in banking, fintech, or crypto. The thesis is network effects at scale: 4.3B Visa cards, 100M+ merchant locations, processing 230B+ transactions annually. Revenue grows with consumer spending volumes and cross-border travel (highest-margin segment). The moat is the two-sided network — merchants accept Visa because consumers carry it, consumers carry it because merchants accept it. Disruption risk from real-time payments (RTP, FedNow) and BNPL is real but slow-moving. Visa''s cross-border volume is the most defensible segment.',
  'wide',
  'high',
  'Payment volume growth + cross-border recovery post-COVID + network moat',
  'Payment volume growth YoY, cross-border volume growth, take rate stability, new flows revenue (B2B, government), competitive threat from RTP networks'
);
