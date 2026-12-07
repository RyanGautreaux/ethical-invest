import { useState, useMemo, useCallback, useEffect } from 'react';
import { Search, X, ChevronRight, TrendingUp, TrendingDown, ShieldAlert, ShieldCheck, AlertTriangle, ExternalLink, BarChart3, Leaf, SlidersHorizontal, Grid3X3, List, Check, Sparkles, ArrowRight, Scale, RefreshCw, Loader2, Info, HelpCircle, Heart, Briefcase } from 'lucide-react';

// ============================================================================
// JARGON TOOLTIPS
// ============================================================================
const JARGON: Record<string, string> = {
  // Core ratios
  'P/E': 'Price-to-Earnings ratio. Stock price ÷ earnings per share. Lower may mean cheaper; higher may mean investors expect growth. S&P 500 average ~20-25.',
  'P/B': 'Price-to-Book ratio. Stock price ÷ book value per share. Below 1 may signal undervaluation. Tech stocks often >5 due to intangible assets.',
  'P/S': 'Price-to-Sales ratio. Market cap ÷ annual revenue. Useful for unprofitable growth companies where P/E is negative. Lower = cheaper.',
  'D/E': 'Debt-to-Equity ratio. Total debt ÷ shareholder equity. <0.5 is conservative, >2.0 is heavily leveraged. Negative = equity is negative (severe distress).',
  'ROE': 'Return on Equity. Net income ÷ shareholder equity. Measures profit generated per dollar of equity. >15% is strong. Warren Buffett looks for >15%.',
  'ROA': 'Return on Assets. Net income ÷ total assets. How efficiently ALL resources generate profit. >5% is decent for most industries.',
  'ROIC': 'Return on Invested Capital. Earnings ÷ (debt + equity). Shows how well management allocates ALL capital. >10% generally means the company creates value.',
  'Margin': 'Net Profit Margin. Net income ÷ revenue × 100. What % of each dollar of sales becomes profit. Software ~25%, retail ~3-5%, healthcare ~15-20%.',
  'Gross Margin': 'Revenue minus cost of goods sold, divided by revenue. Shows pricing power before operating costs. Software ~70-80%, manufacturing ~30-40%.',
  'Operating Margin': 'Operating income ÷ revenue. Profit from core business before interest/taxes. More meaningful than gross margin for business quality.',
  'Div Yield': 'Dividend Yield. Annual dividends per share ÷ stock price. A 3% yield = $3/year per $100 invested. >4% is high yield, <1% is growth-focused.',
  'DPS': 'Dividends Per Share. The total annual dividend payment per share of stock. Multiply by shares owned to get your annual dividend income.',
  'Payout Ratio': 'Dividends paid ÷ net income. What % of profits go to dividends. >80% may be unsustainable. <40% leaves room for growth reinvestment.',
  'FCF': 'Free Cash Flow. Operating cash flow minus capital expenditures. Real cash the business generates. Positive FCF = company funds itself; negative = burning cash.',
  'FCF Yield': 'Free Cash Flow ÷ Market Cap × 100. Cash generated per dollar of market value. >5% is attractive. Similar to earnings yield but harder to manipulate.',
  'Market Cap': 'Market Capitalization. Share price × total shares outstanding. Mega-cap >$200B, large >$10B, mid $2-10B, small <$2B.',
  'EV': 'Enterprise Value. Market cap + total debt - cash. The theoretical takeover price of the whole company. More complete than market cap alone.',
  'EPS': 'Earnings Per Share. Net income ÷ shares outstanding. The profit attributable to each share. Used in P/E calculation. TTM = trailing twelve months.',
  'Beta': 'Volatility relative to the S&P 500. Beta=1.0 moves with market. >1.0 = more volatile (tech often 1.2-1.5). <1.0 = more stable (utilities often 0.5-0.7).',
  'Current Ratio': 'Current assets ÷ current liabilities. Can the company pay bills due within 1 year? >1.5 is healthy, <1.0 means potential cash crunch.',
  'Quick Ratio': 'Like Current Ratio but excludes inventory. (Cash + receivables) ÷ current liabilities. Stricter liquidity test. >1.0 is solid.',
  'Book Value': 'Total assets minus total liabilities, per share. The theoretical liquidation value. When price < book value (P/B < 1), stock may be undervalued.',
  'Revenue/Share': 'Annual revenue ÷ shares outstanding. Shows top-line sales attributable to each share. Growing revenue/share is bullish.',
  '52W Range': 'The highest and lowest prices over the past 52 weeks. Shows where current price sits relative to its annual trading range.',
  'Avg Volume': '10-day average daily trading volume (in millions of shares). Higher = more liquid. Low volume stocks can have wider bid-ask spreads.',
  // Scoring categories
  'Fundamentals': 'A score from -10 to +10 measuring financial health. Weighted: Profitability 25%, Leverage 20%, Valuation 15%, Liquidity 15%, Efficiency 10%, Growth 10%, Sentiment 5%.',
  'Alignment': 'A score from -10 to +10 measuring how well a stock matches your personal values. Avoid = penalty (-2×weight), Prefer = bonus (+2×weight), per tag.',
  'Combined': 'The average of Fundamentals and Alignment scores. Combined = (Fundamentals × 50%) + (Alignment × 50%).',
  'Profitability': 'Avg of ROE, ROA, and Net Margin sub-scores (25% of Fundamentals). ROE >20%=+10, >10%=+4, <0%=-7. ROA >15%=+10, >5%=+4, <0%=-7. Margin >25%=+10, >10%=+4, <0%=-7.',
  'Leverage': 'Debt-to-Equity sub-score (20% of Fundamentals). D/E <0.3=+10, <0.5=+7, <1.0=+2, <1.5=0, <2.0=-3, <3.0=-6, ≥3.0=-10. Negative D/E (negative equity)=-8.',
  'Liquidity': 'Current Ratio sub-score (15% of Fundamentals). CR ≥2.5=+10, ≥2.0=+8, ≥1.5=+6, ≥1.2=+3, ≥1.0=0, ≥0.8=-4, <0.8=-8.',
  'Valuation': 'Avg of P/E and P/B sub-scores (15% of Fundamentals). P/E: <10=+10, <20=+4, <25=+1, >50=-8. P/B: <1=+10, <3=+3, >10=-6.',
  'Efficiency': 'FCF Yield sub-score (10% of Fundamentals). FCF/MktCap: >10%=+10, >5%=+5, >3%=+2, >0%=0, >-5%=-5, ≤-5%=-8.',
  'Growth': 'Avg of Revenue & EPS growth sub-scores (10% of Fundamentals). Rev: >30%=+10, >10%=+5, >0%=0, <-10%=-7. EPS: >50%=+10, >10%=+4, <-20%=-7.',
  'Sentiment': 'Analyst consensus sub-score (5% of Fundamentals). Strong Buy=+10, Buy=+5, Hold=0, Underperform=-5, Sell=-8, Strong Sell=-10.',
  'Consensus': 'The average recommendation from Wall Street analysts covering this stock. Ranges from Strong Buy to Strong Sell.',
  'AI': 'Companies significantly involved in artificial intelligence — building AI models, making AI chips, or providing AI infrastructure.',
  'Healthcare': 'Companies innovating in healthcare — pharmaceuticals, biotech, medical devices, hospitals, telehealth.',
  'Big Tech': 'The largest technology companies by market cap (Apple, Microsoft, Google, Amazon, Meta and similar).',
  'ETF': 'Exchange-Traded Fund. A basket of stocks you buy as one investment. Trades like a stock. Alignment is based on what the fund holds inside.',
};

// Mini inline tooltip for jargon words INSIDE a tooltip (nested)
function MiniTip({ term }: { term: string }) {
  const [show, setShow] = useState(false);
  const text = JARGON[term];
  if (!text) return <span>{term}</span>;
  return (
    <span className="relative inline">
      <button
        onClick={e => { e.stopPropagation(); setShow(!show); }}
        className="underline decoration-dotted decoration-zinc-500 hover:decoration-blue-400 hover:text-blue-300 transition-colors cursor-help"
      >
        {term}
      </button>
      {show && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 w-56 p-2.5 bg-zinc-700 border border-zinc-600 rounded-lg text-[11px] text-zinc-200 leading-relaxed shadow-2xl z-[60]">
          <span className="font-semibold text-white block mb-0.5">{term}</span>
          {text}
          <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[5px] border-t-zinc-600" />
        </span>
      )}
    </span>
  );
}

// Parse text and wrap known JARGON keys with interactive MiniTip
// Use lookbehind/ahead for word boundaries that work with special chars like P/E
const JARGON_KEYS_SORTED = Object.keys(JARGON).filter(k => k.length > 2).sort((a, b) => b.length - a.length);

function RichText({ text }: { text: string }) {
  const parts: (string | { term: string })[] = [];
  let remaining = text;
  const seen = new Set<string>();
  
  while (remaining.length > 0) {
    let earliestIdx = remaining.length;
    let matchedTerm = '';
    
    for (const key of JARGON_KEYS_SORTED) {
      if (seen.has(key)) continue;
      const idx = remaining.indexOf(key);
      if (idx >= 0 && idx < earliestIdx) {
        earliestIdx = idx;
        matchedTerm = key;
      }
    }
    
    if (matchedTerm) {
      seen.add(matchedTerm);
      if (earliestIdx > 0) parts.push(remaining.slice(0, earliestIdx));
      parts.push({ term: matchedTerm });
      remaining = remaining.slice(earliestIdx + matchedTerm.length);
    } else {
      parts.push(remaining);
      break;
    }
  }
  
  return (
    <>
      {parts.map((p, i) =>
        typeof p === 'string' ? <span key={i}>{p}</span> : <MiniTip key={i} term={p.term} />
      )}
    </>
  );
}

// Info button for sector filter pills — attaches to right side of pill
function SectorInfo({ id, text, active, openId, setOpenId }: { id: string; text: string; active: boolean; openId: string | null; setOpenId: (id: string | null) => void }) {
  const show = openId === id;
  return (
    <>
      <button
        onClick={e => { e.stopPropagation(); setOpenId(show ? null : id); }}
        className={`px-1.5 py-1.5 rounded-r-full text-[10px] font-bold transition-colors border-l ${active ? 'bg-emerald-500/20 text-emerald-500/60 hover:text-emerald-300 border-emerald-500/20 ring-1 ring-emerald-500/30' : 'bg-zinc-800/50 text-zinc-600 hover:text-zinc-300 border-zinc-700/50'}`}
        aria-label="Info"
      >
        i
      </button>
      {show && (
        <div className="absolute top-full left-0 mt-1.5 w-72 p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-xs text-zinc-300 leading-relaxed shadow-2xl z-50" onClick={e => e.stopPropagation()}>
          <RichText text={text} />
          <button onClick={() => setOpenId(null)} className="absolute top-1.5 right-2 text-zinc-500 hover:text-zinc-300 text-sm">✕</button>
        </div>
      )}
    </>
  );
}

function Tip({ term, children }: { term: string; children?: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const text = JARGON[term];
  if (!text) return <>{children ?? term}</>;
  return (
    <span className="relative inline-flex items-center gap-0.5">
      {children ?? term}
      <button
        onClick={e => { e.stopPropagation(); setShow(!show); }}
        className="inline-flex items-center justify-center min-w-[22px] min-h-[22px] rounded-full bg-zinc-700/80 hover:bg-zinc-600 transition-colors shrink-0 ml-0.5"
        aria-label={`What is ${term}?`}
      >
        <span className="text-[11px] font-bold text-zinc-400">i</span>
      </button>
      {show && (
        <span
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 p-3 bg-zinc-800 border border-zinc-700 rounded-xl text-xs text-zinc-300 leading-relaxed shadow-2xl z-50"
          onClick={e => e.stopPropagation()}
        >
          <span className="font-semibold text-white block mb-1">{term}</span>
          <RichText text={text} />
          <button onClick={() => setShow(false)} className="absolute top-1.5 right-2 text-zinc-500 hover:text-zinc-300 text-sm">✕</button>
          <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-zinc-700" />
        </span>
      )}
    </span>
  );
}

// ============================================================================
// TYPES
// ============================================================================
interface WeightedPref { stance: 'avoid' | 'neutral' | 'prefer'; weight: number; }
interface UserPrefs {
  industry: { fossilFuels: WeightedPref; tobacco: WeightedPref; alcohol: WeightedPref; gambling: WeightedPref; weapons: WeightedPref; animalTesting: WeightedPref; privatePrisons: WeightedPref; iceContracts: WeightedPref; };
  esg: { renewableEnergy: WeightedPref; diversity: WeightedPref; fairLabor: WeightedPref; ai: WeightedPref; healthcare: WeightedPref; bigTech: WeightedPref; };
  political: { demDonors: WeightedPref; repDonors: WeightedPref; };
}
interface KeyMetrics {
  // Valuation
  peRatio: number | null; pbRatio: number | null; psRatio: number | null; enterpriseValue: number | null;
  // Profitability
  roe: number | null; roa: number | null; roic: number | null; profitMargin: number | null; grossMargin: number | null; operatingMargin: number | null;
  // Financial Health
  debtEquity: number | null; currentRatio: number | null; quickRatio: number | null;
  // Cash Flow & Efficiency
  freeCashFlow: number | null; marketCap: number | null;
  // Growth
  revenueGrowth: number | null; earningsGrowth: number | null;
  // Dividends
  dividendYield: number | null; dividendPerShare: number | null; payoutRatio: number | null;
  // Performance
  week52High: number | null; week52Low: number | null; beta: number | null;
  // Per-share
  epsTTM: number | null; revenuePerShare: number | null; bookValue: number | null;
  // Volume
  tenDayAvgVolume: number | null;
}
const EMPTY_METRICS: KeyMetrics = {
  peRatio: null, pbRatio: null, psRatio: null, enterpriseValue: null,
  roe: null, roa: null, roic: null, profitMargin: null, grossMargin: null, operatingMargin: null,
  debtEquity: null, currentRatio: null, quickRatio: null,
  freeCashFlow: null, marketCap: null,
  revenueGrowth: null, earningsGrowth: null,
  dividendYield: null, dividendPerShare: null, payoutRatio: null,
  week52High: null, week52Low: null, beta: null,
  epsTTM: null, revenuePerShare: null, bookValue: null,
  tenDayAvgVolume: null,
};
type StockType = 'stock' | 'etf';
interface Stock { ticker: string; company: string; sector: string; industry: string; metrics: KeyMetrics; consensus: string; tags: string[]; esgTags: string[]; price: number; change: number; type: StockType; holdings?: string[]; }
interface FundBreakdown { profitability: number; leverage: number; liquidity: number; efficiency: number; valuation: number; growth: number; sentiment: number; }
interface AlignBreakdown { flags: { cat: string; weight: number; impact: number }[]; positives: { cat: string; weight: number; impact: number }[]; }
interface Scores { fund: number; align: number; combined: number; fundBreakdown: FundBreakdown; alignBreakdown: AlignBreakdown; dataCount: number; dataTotal: number; }

const DISCLAIMER = `This tool provides educational analysis based on publicly available financial data.

**This is NOT financial advice.**

• Fundamentals Score: Financial health based on proven metrics
• Alignment Score: How well the company matches YOUR values

Always consult a qualified financial advisor before investing.`;

// ============================================================================
// SCORING ENGINES
// ============================================================================
function calcFundamentals(m: KeyMetrics, consensus: string): { score: number; breakdown: FundBreakdown; dataCount: number; dataTotal: number } {
  const b: FundBreakdown = { profitability: 0, leverage: 0, liquidity: 0, efficiency: 0, valuation: 0, growth: 0, sentiment: 0 };
  let dataCount = 0; // Track how many metrics we actually have data for
  const dataTotal = 7; // Total possible sub-scores

  // --- Profitability (25%) ---
  // EXPERT NOTE: Avg of ROE, ROA, Margin. ROE can be misleadingly high when
  // equity is near-zero or negative (e.g. AAPL ~147% ROE due to buybacks
  // reducing equity). We cap individual sub-scores at ±10 which limits this.
  let pp = 0, pc = 0;
  if (m.roe !== null) { pc++; const r = m.roe * 100; pp += r > 20 ? 10 : r > 15 ? 7 : r > 10 ? 4 : r > 5 ? 1 : r > 0 ? -2 : -7; }
  if (m.roa !== null) { pc++; const r = m.roa * 100; pp += r > 15 ? 10 : r > 10 ? 7 : r > 5 ? 4 : r > 2 ? 1 : r > 0 ? -2 : -7; }
  if (m.profitMargin !== null) { pc++; const x = m.profitMargin * 100; pp += x > 25 ? 10 : x > 15 ? 7 : x > 10 ? 4 : x > 5 ? 1 : x > 0 ? -2 : -7; }
  if (pc > 0) { b.profitability = pp / pc; dataCount++; }

  // --- Leverage (20%) ---
  // EXPERT NOTE: Sector-agnostic D/E thresholds. Banks naturally run D/E > 5
  // (deposits are liabilities). Utilities run D/E 1-2. These thresholds are
  // calibrated for non-financial companies. Financial sector stocks will
  // systematically score lower here. Users should be aware of this limitation.
  if (m.debtEquity !== null) { const d = m.debtEquity; b.leverage = d < 0 ? -8 : d < 0.3 ? 10 : d < 0.5 ? 7 : d < 0.8 ? 4 : d < 1 ? 2 : d < 1.5 ? 0 : d < 2 ? -3 : d < 3 ? -6 : -10; dataCount++; }

  // --- Liquidity (15%) ---
  if (m.currentRatio !== null) { const c = m.currentRatio; b.liquidity = c >= 2.5 ? 10 : c >= 2 ? 8 : c >= 1.5 ? 6 : c >= 1.2 ? 3 : c >= 1 ? 0 : c >= 0.8 ? -4 : -8; dataCount++; }

  // --- Efficiency / FCF Yield (10%) ---
  if (m.freeCashFlow !== null && m.marketCap !== null && m.marketCap > 0) { const y = (m.freeCashFlow / m.marketCap) * 100; b.efficiency = y > 10 ? 10 : y > 7 ? 7 : y > 5 ? 5 : y > 3 ? 2 : y > 0 ? 0 : y > -5 ? -5 : -8; dataCount++; }

  // --- Valuation (15%) ---
  // EXPERT NOTE: P/E < 10 scores +10 but could indicate a value trap or cyclical
  // peak. Negative P/E = losses = -8. P/B < 1 could mean undervalued OR distressed.
  // These are starting points, not gospel.
  let vp = 0, vc = 0;
  if (m.peRatio !== null) { vc++; const p = m.peRatio; vp += p < 0 ? -8 : p < 10 ? 10 : p < 15 ? 7 : p < 20 ? 4 : p < 25 ? 1 : p < 35 ? -2 : p < 50 ? -5 : -8; }
  if (m.pbRatio !== null) { vc++; const p = m.pbRatio; vp += p < 0 ? -5 : p < 1 ? 10 : p < 2 ? 6 : p < 3 ? 3 : p < 5 ? 0 : p < 10 ? -3 : -6; }
  if (vc > 0) { b.valuation = vp / vc; dataCount++; }

  // --- Growth (10%) ---
  // EXPERT NOTE: Extreme growth numbers (>100%) can be base-effect artifacts
  // (e.g. recovering from a loss year). We cap the score at +10 which limits this.
  let gp = 0, gc = 0;
  if (m.revenueGrowth !== null) { gc++; const g = m.revenueGrowth * 100; gp += g > 30 ? 10 : g > 20 ? 7 : g > 10 ? 5 : g > 5 ? 2 : g > 0 ? 0 : g > -10 ? -3 : -7; }
  if (m.earningsGrowth !== null) { gc++; const g = m.earningsGrowth * 100; gp += g > 50 ? 10 : g > 25 ? 7 : g > 10 ? 4 : g > 0 ? 1 : g > -20 ? -3 : -7; }
  if (gc > 0) { b.growth = gp / gc; dataCount++; }

  // --- Sentiment (5%) ---
  const c = consensus.toLowerCase();
  b.sentiment = c.includes('strong buy') ? 10 : c.includes('buy') ? 5 : c.includes('strong sell') ? -10 : c.includes('sell') ? -8 : c.includes('underperform') ? -5 : c.includes('hold') || c.includes('neutral') ? 0 : 0;
  if (consensus) dataCount++; // Consensus is always from our database

  const score = (b.profitability * 0.25) + (b.leverage * 0.20) + (b.liquidity * 0.15) + (b.efficiency * 0.10) + (b.valuation * 0.15) + (b.growth * 0.10) + (b.sentiment * 0.05);
  return { score: Math.round(score * 10) / 10, breakdown: b, dataCount, dataTotal };
}

/*
 * ALIGNMENT SCORING — BIDIRECTIONAL
 * 
 * Each preference can be: avoid (penalizes matching stocks), neutral (ignored),
 * or prefer (rewards matching stocks). This allows investors who WANT fossil
 * fuels or defense stocks to get positive alignment scores for those.
 *
 * avoid + stock has tag  → penalty: -1.2 × weight (max -6 per flag at weight 5)
 * prefer + stock has tag → bonus:   +1.2 × weight (max +6 per positive at weight 5)
 * neutral                → no effect
 *
 * This means a stock needs MULTIPLE matching tags to reach +10.
 * Base = 0. Score clamped to [-10, +10].
 */
function calcAlignment(tags: string[], esgTags: string[], prefs: UserPrefs, ticker?: string, holdings?: string[]): { score: number; breakdown: AlignBreakdown } {
  const b: AlignBreakdown = { flags: [], positives: [] };

  // All categories in one unified list
  const allTags: { tag: string; key: string; group: 'industry' | 'esg'; label: string }[] = [
    { tag: 'fossilFuels', key: 'fossilFuels', group: 'industry', label: 'Fossil Fuels' },
    { tag: 'tobacco', key: 'tobacco', group: 'industry', label: 'Tobacco' },
    { tag: 'alcohol', key: 'alcohol', group: 'industry', label: 'Alcohol' },
    { tag: 'gambling', key: 'gambling', group: 'industry', label: 'Gambling' },
    { tag: 'weapons', key: 'weapons', group: 'industry', label: 'Weapons/Defense' },
    { tag: 'animalTesting', key: 'animalTesting', group: 'industry', label: 'Animal Testing' },
    { tag: 'prison', key: 'privatePrisons', group: 'industry', label: 'Private Prisons' },
    { tag: 'ice', key: 'iceContracts', group: 'industry', label: 'ICE Contracts' },
    { tag: 'renewable', key: 'renewableEnergy', group: 'esg', label: 'Renewable Energy' },
    { tag: 'diversity', key: 'diversity', group: 'esg', label: 'Diversity Leader' },
    { tag: 'fairLabor', key: 'fairLabor', group: 'esg', label: 'Fair Labor' },
    { tag: 'ai', key: 'ai', group: 'esg', label: 'AI / Artificial Intelligence' },
    { tag: 'healthcare', key: 'healthcare', group: 'esg', label: 'Healthcare Innovation' },
    { tag: 'bigTech', key: 'bigTech', group: 'esg', label: 'Big Tech / FAANG' },
  ];

  let total = 0;
  for (const m of allTags) {
    const pref = m.group === 'industry'
      ? prefs.industry[m.key as keyof typeof prefs.industry]
      : prefs.esg[m.key as keyof typeof prefs.esg];
    if (pref.stance === 'neutral') continue;

    const allStockTags = [...tags, ...esgTags];
    const stockHasTag = allStockTags.includes(m.tag);
    if (!stockHasTag) continue;

    if (pref.stance === 'avoid') {
      const impact = -1.2 * pref.weight;
      b.flags.push({ cat: m.label, weight: pref.weight, impact: Math.round(impact * 10) / 10 });
      total += impact;
    } else if (pref.stance === 'prefer') {
      const impact = 1.2 * pref.weight;
      b.positives.push({ cat: m.label, weight: pref.weight, impact: Math.round(impact * 10) / 10 });
      total += impact;
    }
  }

  // ===== POLITICAL CONTRIBUTION SCORING =====
  // Uses continuous percentages for nuanced scoring (not binary tags).
  // A company 80% Dem gets much stronger signal than one at 55%.
  // Scaling: pct deviation from 50% → normalized to 0-1 → multiplied by weight×2
  const pol = ticker ? getPolitical(ticker, holdings) : null;
  if (pol && pol.total > 50000) { // only score companies with meaningful political spending
    const demPref = prefs.political.demDonors;
    const repPref = prefs.political.repDonors;

    // How strongly does this company lean? 50% = neutral, 80% = strong lean
    // Factor ranges 0 (perfectly split) to 1 (100% one party)
    const demFactor = Math.max(0, (pol.demPct - 50) / 50); // 0 at 50%, 1 at 100%
    const repFactor = Math.max(0, (pol.repPct - 50) / 50);

    if (demPref.stance !== 'neutral' && pol.demPct > 45) {
      const strength = demPref.stance === 'prefer' ? 1 : -1;
      const impact = Math.round(strength * demFactor * demPref.weight * 1.2 * 10) / 10;
      if (impact !== 0) {
        if (impact > 0) b.positives.push({ cat: `Dem Donors (${pol.demPct}%)`, weight: demPref.weight, impact });
        else b.flags.push({ cat: `Dem Donors (${pol.demPct}%)`, weight: demPref.weight, impact });
        total += impact;
      }
    }

    if (repPref.stance !== 'neutral' && pol.repPct > 45) {
      const strength = repPref.stance === 'prefer' ? 1 : -1;
      const impact = Math.round(strength * repFactor * repPref.weight * 1.2 * 10) / 10;
      if (impact !== 0) {
        if (impact > 0) b.positives.push({ cat: `Rep Donors (${pol.repPct}%)`, weight: repPref.weight, impact });
        else b.flags.push({ cat: `Rep Donors (${pol.repPct}%)`, weight: repPref.weight, impact });
        total += impact;
      }
    }
  }

  let score = Math.max(-10, Math.min(10, total));
  const anyActive = [...Object.values(prefs.industry), ...Object.values(prefs.esg), ...Object.values(prefs.political)].some(p => p.stance !== 'neutral');
  if (!anyActive) score = 0;
  return { score: Math.round(score * 10) / 10, breakdown: b };
}

// ============================================================================
// STOCK DATABASE
// ============================================================================
const STOCK_META: { ticker: string; company: string; sector: string; industry: string; consensus: string; tags: string[]; esgTags: string[]; fallbackPrice: number; type: StockType; holdings?: string[] }[] = [
  // ===== TECHNOLOGY =====
  { ticker: 'AAPL', company: 'Apple Inc.', sector: 'Technology', industry: 'Consumer Electronics', consensus: 'Buy', tags: [], esgTags: ['diversity', 'bigTech'], fallbackPrice: 227, type: 'stock' },
  { ticker: 'MSFT', company: 'Microsoft Corporation', sector: 'Technology', industry: 'Software', consensus: 'Strong Buy', tags: [], esgTags: ['diversity', 'ai', 'bigTech', 'fairLabor'], fallbackPrice: 412, type: 'stock' },
  { ticker: 'GOOGL', company: 'Alphabet Inc.', sector: 'Technology', industry: 'Internet Services', consensus: 'Buy', tags: [], esgTags: ['diversity', 'ai', 'bigTech'], fallbackPrice: 185, type: 'stock' },
  { ticker: 'AMZN', company: 'Amazon.com Inc.', sector: 'Technology', industry: 'E-Commerce', consensus: 'Strong Buy', tags: [], esgTags: ['ai', 'bigTech'], fallbackPrice: 225, type: 'stock' },
  { ticker: 'NVDA', company: 'NVIDIA Corporation', sector: 'Technology', industry: 'Semiconductors', consensus: 'Strong Buy', tags: [], esgTags: ['ai'], fallbackPrice: 128, type: 'stock' },
  { ticker: 'META', company: 'Meta Platforms Inc.', sector: 'Technology', industry: 'Social Media', consensus: 'Buy', tags: [], esgTags: ['ai', 'bigTech'], fallbackPrice: 675, type: 'stock' },
  { ticker: 'TSM', company: 'Taiwan Semiconductor', sector: 'Technology', industry: 'Semiconductors', consensus: 'Strong Buy', tags: [], esgTags: ['ai'], fallbackPrice: 185, type: 'stock' },
  { ticker: 'AVGO', company: 'Broadcom Inc.', sector: 'Technology', industry: 'Semiconductors', consensus: 'Strong Buy', tags: [], esgTags: ['ai'], fallbackPrice: 215, type: 'stock' },
  { ticker: 'ORCL', company: 'Oracle Corporation', sector: 'Technology', industry: 'Enterprise Software', consensus: 'Buy', tags: [], esgTags: ['ai', 'bigTech'], fallbackPrice: 168, type: 'stock' },
  { ticker: 'CRM', company: 'Salesforce Inc.', sector: 'Technology', industry: 'Cloud Software', consensus: 'Buy', tags: [], esgTags: ['ai', 'diversity'], fallbackPrice: 320, type: 'stock' },
  { ticker: 'ADBE', company: 'Adobe Inc.', sector: 'Technology', industry: 'Software', consensus: 'Buy', tags: [], esgTags: ['ai', 'diversity'], fallbackPrice: 420, type: 'stock' },
  { ticker: 'AMD', company: 'Advanced Micro Devices', sector: 'Technology', industry: 'Semiconductors', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 112, type: 'stock' },
  { ticker: 'INTC', company: 'Intel Corporation', sector: 'Technology', industry: 'Semiconductors', consensus: 'Sell', tags: [], esgTags: ['diversity'], fallbackPrice: 19, type: 'stock' },
  { ticker: 'CSCO', company: 'Cisco Systems', sector: 'Technology', industry: 'Networking', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 58, type: 'stock' },
  { ticker: 'IBM', company: 'IBM Corporation', sector: 'Technology', industry: 'IT Services', consensus: 'Hold', tags: [], esgTags: ['ai', 'diversity'], fallbackPrice: 245, type: 'stock' },
  { ticker: 'NOW', company: 'ServiceNow Inc.', sector: 'Technology', industry: 'Cloud Software', consensus: 'Strong Buy', tags: [], esgTags: ['ai'], fallbackPrice: 1020, type: 'stock' },
  { ticker: 'INTU', company: 'Intuit Inc.', sector: 'Technology', industry: 'Financial Software', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 620, type: 'stock' },
  { ticker: 'PLTR', company: 'Palantir Technologies', sector: 'Technology', industry: 'Data Analytics', consensus: 'Hold', tags: ['ice', 'weapons'], esgTags: ['ai'], fallbackPrice: 120, type: 'stock' },
  { ticker: 'SNOW', company: 'Snowflake Inc.', sector: 'Technology', industry: 'Cloud Data', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 165, type: 'stock' },
  { ticker: 'PANW', company: 'Palo Alto Networks', sector: 'Technology', industry: 'Cybersecurity', consensus: 'Strong Buy', tags: [], esgTags: ['ai'], fallbackPrice: 390, type: 'stock' },
  { ticker: 'FSLR', company: 'First Solar Inc.', sector: 'Technology', industry: 'Solar', consensus: 'Buy', tags: [], esgTags: ['renewable'], fallbackPrice: 168, type: 'stock' },
  { ticker: 'QCOM', company: 'Qualcomm Inc.', sector: 'Technology', industry: 'Semiconductors', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 168, type: 'stock' },
  { ticker: 'ANET', company: 'Arista Networks', sector: 'Technology', industry: 'Networking', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 390, type: 'stock' },
  { ticker: 'MU', company: 'Micron Technology', sector: 'Technology', industry: 'Memory Chips', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 95, type: 'stock' },
  { ticker: 'SHOP', company: 'Shopify Inc.', sector: 'Technology', industry: 'E-Commerce Software', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 105, type: 'stock' },
  // ===== AUTOMOTIVE =====
  { ticker: 'TSLA', company: 'Tesla Inc.', sector: 'Automotive', industry: 'Electric Vehicles', consensus: 'Hold', tags: [], esgTags: ['ai'], fallbackPrice: 390, type: 'stock' },
  { ticker: 'F', company: 'Ford Motor Company', sector: 'Automotive', industry: 'Automobiles', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 10, type: 'stock' },
  { ticker: 'GM', company: 'General Motors', sector: 'Automotive', industry: 'Automobiles', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 48, type: 'stock' },
  { ticker: 'RIVN', company: 'Rivian Automotive', sector: 'Automotive', industry: 'Electric Vehicles', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 14, type: 'stock' },
  // ===== HEALTHCARE =====
  { ticker: 'UNH', company: 'UnitedHealth Group', sector: 'Healthcare', industry: 'Health Insurance', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 455, type: 'stock' },
  { ticker: 'JNJ', company: 'Johnson & Johnson', sector: 'Healthcare', industry: 'Pharmaceuticals', consensus: 'Hold', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 148, type: 'stock' },
  { ticker: 'LLY', company: 'Eli Lilly and Company', sector: 'Healthcare', industry: 'Pharmaceuticals', consensus: 'Strong Buy', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 825, type: 'stock' },
  { ticker: 'PFE', company: 'Pfizer Inc.', sector: 'Healthcare', industry: 'Pharmaceuticals', consensus: 'Hold', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 26, type: 'stock' },
  { ticker: 'ABBV', company: 'AbbVie Inc.', sector: 'Healthcare', industry: 'Pharmaceuticals', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 185, type: 'stock' },
  { ticker: 'MRK', company: 'Merck & Co.', sector: 'Healthcare', industry: 'Pharmaceuticals', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 99, type: 'stock' },
  { ticker: 'TMO', company: 'Thermo Fisher Scientific', sector: 'Healthcare', industry: 'Lab Equipment', consensus: 'Strong Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 535, type: 'stock' },
  { ticker: 'ABT', company: 'Abbott Laboratories', sector: 'Healthcare', industry: 'Medical Devices', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 118, type: 'stock' },
  { ticker: 'DHR', company: 'Danaher Corporation', sector: 'Healthcare', industry: 'Life Sciences', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 240, type: 'stock' },
  { ticker: 'ISRG', company: 'Intuitive Surgical', sector: 'Healthcare', industry: 'Robotic Surgery', consensus: 'Buy', tags: [], esgTags: ['healthcare', 'ai'], fallbackPrice: 540, type: 'stock' },
  { ticker: 'MRNA', company: 'Moderna Inc.', sector: 'Healthcare', industry: 'Biotech', consensus: 'Hold', tags: [], esgTags: ['healthcare'], fallbackPrice: 32, type: 'stock' },
  { ticker: 'REGN', company: 'Regeneron Pharmaceuticals', sector: 'Healthcare', industry: 'Biotech', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 690, type: 'stock' },
  { ticker: 'VRTX', company: 'Vertex Pharmaceuticals', sector: 'Healthcare', industry: 'Biotech', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 420, type: 'stock' },
  { ticker: 'ELV', company: 'Elevance Health', sector: 'Healthcare', industry: 'Health Insurance', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 425, type: 'stock' },
  { ticker: 'HCA', company: 'HCA Healthcare', sector: 'Healthcare', industry: 'Hospitals', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 330, type: 'stock' },
  { ticker: 'MDT', company: 'Medtronic plc', sector: 'Healthcare', industry: 'Medical Devices', consensus: 'Hold', tags: [], esgTags: ['healthcare'], fallbackPrice: 82, type: 'stock' },
  // ===== FINANCIAL =====
  { ticker: 'V', company: 'Visa Inc.', sector: 'Financial', industry: 'Payment Processing', consensus: 'Strong Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 345, type: 'stock' },
  { ticker: 'MA', company: 'Mastercard Inc.', sector: 'Financial', industry: 'Payment Processing', consensus: 'Strong Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 535, type: 'stock' },
  { ticker: 'JPM', company: 'JPMorgan Chase & Co.', sector: 'Financial', industry: 'Banking', consensus: 'Buy', tags: ['fossilFuels'], esgTags: ['diversity'], fallbackPrice: 265, type: 'stock' },
  { ticker: 'BAC', company: 'Bank of America', sector: 'Financial', industry: 'Banking', consensus: 'Buy', tags: ['fossilFuels'], esgTags: ['diversity'], fallbackPrice: 44, type: 'stock' },
  { ticker: 'WFC', company: 'Wells Fargo & Co.', sector: 'Financial', industry: 'Banking', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 72, type: 'stock' },
  { ticker: 'GS', company: 'Goldman Sachs Group', sector: 'Financial', industry: 'Investment Banking', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 580, type: 'stock' },
  { ticker: 'MS', company: 'Morgan Stanley', sector: 'Financial', industry: 'Investment Banking', consensus: 'Buy', tags: ['fossilFuels'], esgTags: ['diversity'], fallbackPrice: 120, type: 'stock' },
  { ticker: 'BLK', company: 'BlackRock Inc.', sector: 'Financial', industry: 'Asset Management', consensus: 'Buy', tags: ['fossilFuels'], esgTags: ['diversity'], fallbackPrice: 960, type: 'stock' },
  { ticker: 'SCHW', company: 'Charles Schwab', sector: 'Financial', industry: 'Brokerage', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 78, type: 'stock' },
  { ticker: 'AXP', company: 'American Express', sector: 'Financial', industry: 'Credit Cards', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 290, type: 'stock' },
  { ticker: 'PYPL', company: 'PayPal Holdings', sector: 'Financial', industry: 'Digital Payments', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 78, type: 'stock' },
  { ticker: 'SQ', company: 'Block Inc.', sector: 'Financial', industry: 'Fintech', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 72, type: 'stock' },
  { ticker: 'COIN', company: 'Coinbase Global', sector: 'Financial', industry: 'Crypto Exchange', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 245, type: 'stock' },
  // ===== ENERGY =====
  { ticker: 'XOM', company: 'Exxon Mobil Corporation', sector: 'Energy', industry: 'Oil & Gas', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 108, type: 'stock' },
  { ticker: 'CVX', company: 'Chevron Corporation', sector: 'Energy', industry: 'Oil & Gas', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 148, type: 'stock' },
  { ticker: 'COP', company: 'ConocoPhillips', sector: 'Energy', industry: 'Oil & Gas', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 98, type: 'stock' },
  { ticker: 'SLB', company: 'Schlumberger Ltd.', sector: 'Energy', industry: 'Oil Services', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 42, type: 'stock' },
  { ticker: 'EOG', company: 'EOG Resources', sector: 'Energy', industry: 'Oil & Gas', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 118, type: 'stock' },
  { ticker: 'NEE', company: 'NextEra Energy Inc.', sector: 'Utilities', industry: 'Renewable Energy', consensus: 'Buy', tags: [], esgTags: ['renewable'], fallbackPrice: 72, type: 'stock' },
  { ticker: 'ENPH', company: 'Enphase Energy', sector: 'Energy', industry: 'Solar', consensus: 'Hold', tags: [], esgTags: ['renewable'], fallbackPrice: 68, type: 'stock' },
  { ticker: 'PLUG', company: 'Plug Power Inc.', sector: 'Energy', industry: 'Hydrogen', consensus: 'Hold', tags: [], esgTags: ['renewable'], fallbackPrice: 2, type: 'stock' },
  // ===== CONSUMER =====
  { ticker: 'HD', company: 'Home Depot Inc.', sector: 'Consumer Discretionary', industry: 'Home Improvement', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 402, type: 'stock' },
  { ticker: 'COST', company: 'Costco Wholesale Corp.', sector: 'Consumer Staples', industry: 'Retail', consensus: 'Buy', tags: [], esgTags: ['fairLabor'], fallbackPrice: 945, type: 'stock' },
  { ticker: 'WMT', company: 'Walmart Inc.', sector: 'Consumer Staples', industry: 'Retail', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 92, type: 'stock' },
  { ticker: 'PG', company: 'Procter & Gamble Co.', sector: 'Consumer Staples', industry: 'Household Products', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['diversity'], fallbackPrice: 168, type: 'stock' },
  { ticker: 'KO', company: 'Coca-Cola Company', sector: 'Consumer Staples', industry: 'Beverages', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 62, type: 'stock' },
  { ticker: 'PEP', company: 'PepsiCo Inc.', sector: 'Consumer Staples', industry: 'Beverages', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 148, type: 'stock' },
  { ticker: 'MCD', company: "McDonald's Corporation", sector: 'Consumer Discretionary', industry: 'Restaurants', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 290, type: 'stock' },
  { ticker: 'SBUX', company: 'Starbucks Corporation', sector: 'Consumer Discretionary', industry: 'Restaurants', consensus: 'Hold', tags: [], esgTags: ['diversity'], fallbackPrice: 98, type: 'stock' },
  { ticker: 'NKE', company: 'Nike Inc.', sector: 'Consumer Discretionary', industry: 'Apparel', consensus: 'Hold', tags: [], esgTags: ['diversity'], fallbackPrice: 68, type: 'stock' },
  { ticker: 'TGT', company: 'Target Corporation', sector: 'Consumer Staples', industry: 'Retail', consensus: 'Hold', tags: [], esgTags: ['diversity'], fallbackPrice: 120, type: 'stock' },
  { ticker: 'LOW', company: "Lowe's Companies", sector: 'Consumer Discretionary', industry: 'Home Improvement', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 255, type: 'stock' },
  { ticker: 'TJX', company: 'TJX Companies', sector: 'Consumer Discretionary', industry: 'Retail', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 120, type: 'stock' },
  // ===== TOBACCO / ALCOHOL / GAMBLING =====
  { ticker: 'PM', company: 'Philip Morris International', sector: 'Consumer Staples', industry: 'Tobacco', consensus: 'Buy', tags: ['tobacco'], esgTags: [], fallbackPrice: 122, type: 'stock' },
  { ticker: 'MO', company: 'Altria Group Inc.', sector: 'Consumer Staples', industry: 'Tobacco', consensus: 'Hold', tags: ['tobacco'], esgTags: [], fallbackPrice: 56, type: 'stock' },
  { ticker: 'BTI', company: 'British American Tobacco', sector: 'Consumer Staples', industry: 'Tobacco', consensus: 'Hold', tags: ['tobacco'], esgTags: [], fallbackPrice: 36, type: 'stock' },
  { ticker: 'BUD', company: 'Anheuser-Busch InBev', sector: 'Consumer Staples', industry: 'Alcohol', consensus: 'Hold', tags: ['alcohol'], esgTags: [], fallbackPrice: 62, type: 'stock' },
  { ticker: 'DEO', company: 'Diageo plc', sector: 'Consumer Staples', industry: 'Alcohol', consensus: 'Hold', tags: ['alcohol'], esgTags: [], fallbackPrice: 118, type: 'stock' },
  { ticker: 'STZ', company: 'Constellation Brands', sector: 'Consumer Staples', industry: 'Alcohol', consensus: 'Buy', tags: ['alcohol'], esgTags: [], fallbackPrice: 175, type: 'stock' },
  { ticker: 'LVS', company: 'Las Vegas Sands Corp.', sector: 'Consumer Discretionary', industry: 'Casinos', consensus: 'Buy', tags: ['gambling'], esgTags: [], fallbackPrice: 55, type: 'stock' },
  { ticker: 'MGM', company: 'MGM Resorts International', sector: 'Consumer Discretionary', industry: 'Casinos', consensus: 'Buy', tags: ['gambling'], esgTags: [], fallbackPrice: 38, type: 'stock' },
  { ticker: 'DKNG', company: 'DraftKings Inc.', sector: 'Consumer Discretionary', industry: 'Sports Betting', consensus: 'Buy', tags: ['gambling'], esgTags: [], fallbackPrice: 42, type: 'stock' },
  { ticker: 'WYNN', company: 'Wynn Resorts', sector: 'Consumer Discretionary', industry: 'Casinos', consensus: 'Buy', tags: ['gambling'], esgTags: [], fallbackPrice: 85, type: 'stock' },
  // ===== DEFENSE / PRISONS =====
  { ticker: 'LMT', company: 'Lockheed Martin Corp.', sector: 'Industrials', industry: 'Defense', consensus: 'Buy', tags: ['weapons'], esgTags: [], fallbackPrice: 485, type: 'stock' },
  { ticker: 'RTX', company: 'RTX Corporation', sector: 'Industrials', industry: 'Aerospace & Defense', consensus: 'Buy', tags: ['weapons'], esgTags: [], fallbackPrice: 128, type: 'stock' },
  { ticker: 'BA', company: 'Boeing Company', sector: 'Industrials', industry: 'Aerospace', consensus: 'Hold', tags: ['weapons'], esgTags: [], fallbackPrice: 178, type: 'stock' },
  { ticker: 'NOC', company: 'Northrop Grumman', sector: 'Industrials', industry: 'Defense', consensus: 'Buy', tags: ['weapons'], esgTags: ['ai'], fallbackPrice: 470, type: 'stock' },
  { ticker: 'GD', company: 'General Dynamics', sector: 'Industrials', industry: 'Defense', consensus: 'Buy', tags: ['weapons'], esgTags: [], fallbackPrice: 265, type: 'stock' },
  { ticker: 'LHX', company: 'L3Harris Technologies', sector: 'Industrials', industry: 'Defense', consensus: 'Buy', tags: ['weapons'], esgTags: ['ai'], fallbackPrice: 210, type: 'stock' },
  { ticker: 'CXW', company: 'CoreCivic Inc.', sector: 'Industrials', industry: 'Private Prisons', consensus: 'Hold', tags: ['prison', 'ice'], esgTags: [], fallbackPrice: 22, type: 'stock' },
  { ticker: 'GEO', company: 'GEO Group Inc.', sector: 'Industrials', industry: 'Private Prisons', consensus: 'Hold', tags: ['prison', 'ice'], esgTags: [], fallbackPrice: 28, type: 'stock' },
  // ===== INDUSTRIALS =====
  { ticker: 'CAT', company: 'Caterpillar Inc.', sector: 'Industrials', industry: 'Machinery', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 385, type: 'stock' },
  { ticker: 'GE', company: 'GE Aerospace', sector: 'Industrials', industry: 'Aerospace', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 195, type: 'stock' },
  { ticker: 'HON', company: 'Honeywell International', sector: 'Industrials', industry: 'Conglomerate', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 198, type: 'stock' },
  { ticker: 'UNP', company: 'Union Pacific Corp.', sector: 'Industrials', industry: 'Railroads', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 245, type: 'stock' },
  { ticker: 'DE', company: 'Deere & Company', sector: 'Industrials', industry: 'Farm Equipment', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 430, type: 'stock' },
  { ticker: 'UPS', company: 'United Parcel Service', sector: 'Industrials', industry: 'Logistics', consensus: 'Hold', tags: [], esgTags: ['fairLabor'], fallbackPrice: 118, type: 'stock' },
  // ===== COMMUNICATION SERVICES =====
  { ticker: 'NFLX', company: 'Netflix Inc.', sector: 'Communication Services', industry: 'Streaming', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 985, type: 'stock' },
  { ticker: 'DIS', company: 'Walt Disney Company', sector: 'Communication Services', industry: 'Entertainment', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 112, type: 'stock' },
  { ticker: 'CMCSA', company: 'Comcast Corporation', sector: 'Communication Services', industry: 'Telecom', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 38, type: 'stock' },
  { ticker: 'T', company: 'AT&T Inc.', sector: 'Communication Services', industry: 'Telecom', consensus: 'Hold', tags: [], esgTags: ['diversity'], fallbackPrice: 28, type: 'stock' },
  { ticker: 'VZ', company: 'Verizon Communications', sector: 'Communication Services', industry: 'Telecom', consensus: 'Hold', tags: [], esgTags: ['diversity'], fallbackPrice: 42, type: 'stock' },
  { ticker: 'SPOT', company: 'Spotify Technology', sector: 'Communication Services', industry: 'Streaming', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 580, type: 'stock' },
  // ===== REAL ESTATE / UTILITIES =====
  { ticker: 'AMT', company: 'American Tower Corp.', sector: 'Real Estate', industry: 'Cell Towers', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 192, type: 'stock' },
  { ticker: 'PLD', company: 'Prologis Inc.', sector: 'Real Estate', industry: 'Industrial REIT', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 115, type: 'stock' },
  { ticker: 'D', company: 'Dominion Energy', sector: 'Utilities', industry: 'Electric Utilities', consensus: 'Hold', tags: ['fossilFuels'], esgTags: ['renewable'], fallbackPrice: 55, type: 'stock' },
  { ticker: 'SO', company: 'Southern Company', sector: 'Utilities', industry: 'Electric Utilities', consensus: 'Hold', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 88, type: 'stock' },
  { ticker: 'DUK', company: 'Duke Energy Corp.', sector: 'Utilities', industry: 'Electric Utilities', consensus: 'Hold', tags: ['fossilFuels'], esgTags: ['renewable'], fallbackPrice: 112, type: 'stock' },
  // ===== OTHER =====
  { ticker: 'BRK.B', company: 'Berkshire Hathaway', sector: 'Financial', industry: 'Conglomerate', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 465, type: 'stock' },
  { ticker: 'UL', company: 'Unilever plc', sector: 'Consumer Staples', industry: 'Consumer Goods', consensus: 'Hold', tags: [], esgTags: ['diversity', 'fairLabor'], fallbackPrice: 55, type: 'stock' },
  { ticker: 'ABNB', company: 'Airbnb Inc.', sector: 'Consumer Discretionary', industry: 'Travel', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 140, type: 'stock' },
  { ticker: 'UBER', company: 'Uber Technologies', sector: 'Technology', industry: 'Ride Sharing', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 72, type: 'stock' },
  // ===== NEW: TECHNOLOGY =====
  { ticker: 'CRWD', company: 'CrowdStrike Holdings', sector: 'Technology', industry: 'Cybersecurity', consensus: 'Strong Buy', tags: [], esgTags: ['ai'], fallbackPrice: 345, type: 'stock' },
  { ticker: 'DDOG', company: 'Datadog Inc.', sector: 'Technology', industry: 'Cloud Monitoring', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 130, type: 'stock' },
  { ticker: 'NET', company: 'Cloudflare Inc.', sector: 'Technology', industry: 'CDN / Security', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 115, type: 'stock' },
  { ticker: 'TTD', company: 'The Trade Desk Inc.', sector: 'Technology', industry: 'Ad Tech', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 75, type: 'stock' },
  { ticker: 'MRVL', company: 'Marvell Technology', sector: 'Technology', industry: 'Semiconductors', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 85, type: 'stock' },
  { ticker: 'ARM', company: 'Arm Holdings plc', sector: 'Technology', industry: 'Chip Design', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 155, type: 'stock' },
  { ticker: 'DELL', company: 'Dell Technologies', sector: 'Technology', industry: 'Hardware', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 108, type: 'stock' },
  { ticker: 'HPQ', company: 'HP Inc.', sector: 'Technology', industry: 'Hardware', consensus: 'Hold', tags: [], esgTags: ['diversity'], fallbackPrice: 32, type: 'stock' },
  { ticker: 'WDAY', company: 'Workday Inc.', sector: 'Technology', industry: 'HR Software', consensus: 'Buy', tags: [], esgTags: ['ai', 'diversity'], fallbackPrice: 245, type: 'stock' },
  { ticker: 'ZM', company: 'Zoom Video Communications', sector: 'Technology', industry: 'Video Communications', consensus: 'Hold', tags: [], esgTags: ['ai'], fallbackPrice: 78, type: 'stock' },
  { ticker: 'DOCU', company: 'DocuSign Inc.', sector: 'Technology', industry: 'E-Signatures', consensus: 'Hold', tags: [], esgTags: ['ai'], fallbackPrice: 82, type: 'stock' },
  { ticker: 'RBLX', company: 'Roblox Corporation', sector: 'Technology', industry: 'Gaming', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 55, type: 'stock' },
  { ticker: 'ZS', company: 'Zscaler Inc.', sector: 'Technology', industry: 'Cybersecurity', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 195, type: 'stock' },
  // ===== NEW: HEALTHCARE =====
  { ticker: 'GILD', company: 'Gilead Sciences', sector: 'Healthcare', industry: 'Biotech', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 105, type: 'stock' },
  { ticker: 'BMY', company: 'Bristol-Myers Squibb', sector: 'Healthcare', industry: 'Pharmaceuticals', consensus: 'Hold', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 52, type: 'stock' },
  { ticker: 'AMGN', company: 'Amgen Inc.', sector: 'Healthcare', industry: 'Biotech', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 290, type: 'stock' },
  { ticker: 'BSX', company: 'Boston Scientific', sector: 'Healthcare', industry: 'Medical Devices', consensus: 'Strong Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 92, type: 'stock' },
  { ticker: 'SYK', company: 'Stryker Corporation', sector: 'Healthcare', industry: 'Medical Devices', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 375, type: 'stock' },
  { ticker: 'ZTS', company: 'Zoetis Inc.', sector: 'Healthcare', industry: 'Animal Health', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 170, type: 'stock' },
  { ticker: 'DXCM', company: 'DexCom Inc.', sector: 'Healthcare', industry: 'Medical Devices', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 78, type: 'stock' },
  // ===== NEW: FINANCIAL =====
  { ticker: 'C', company: 'Citigroup Inc.', sector: 'Financial', industry: 'Banking', consensus: 'Buy', tags: ['fossilFuels'], esgTags: ['diversity'], fallbackPrice: 72, type: 'stock' },
  { ticker: 'USB', company: 'U.S. Bancorp', sector: 'Financial', industry: 'Banking', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 46, type: 'stock' },
  { ticker: 'PNC', company: 'PNC Financial Services', sector: 'Financial', industry: 'Banking', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 182, type: 'stock' },
  { ticker: 'AIG', company: 'American International Group', sector: 'Financial', industry: 'Insurance', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 78, type: 'stock' },
  { ticker: 'MET', company: 'MetLife Inc.', sector: 'Financial', industry: 'Insurance', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 82, type: 'stock' },
  { ticker: 'PRU', company: 'Prudential Financial', sector: 'Financial', industry: 'Insurance', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 118, type: 'stock' },
  { ticker: 'ICE', company: 'Intercontinental Exchange', sector: 'Financial', industry: 'Financial Exchange', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 155, type: 'stock' },
  { ticker: 'CME', company: 'CME Group Inc.', sector: 'Financial', industry: 'Derivatives Exchange', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 225, type: 'stock' },
  { ticker: 'SPGI', company: 'S&P Global Inc.', sector: 'Financial', industry: 'Financial Data', consensus: 'Strong Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 490, type: 'stock' },
  { ticker: 'MCO', company: "Moody's Corporation", sector: 'Financial', industry: 'Credit Ratings', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 445, type: 'stock' },
  // ===== NEW: CONSUMER =====
  { ticker: 'LULU', company: 'Lululemon Athletica', sector: 'Consumer Discretionary', industry: 'Apparel', consensus: 'Buy', tags: [], esgTags: ['fairLabor'], fallbackPrice: 330, type: 'stock' },
  { ticker: 'CMG', company: 'Chipotle Mexican Grill', sector: 'Consumer Discretionary', industry: 'Restaurants', consensus: 'Buy', tags: [], esgTags: ['fairLabor'], fallbackPrice: 55, type: 'stock' },
  { ticker: 'YUM', company: 'Yum! Brands Inc.', sector: 'Consumer Discretionary', industry: 'Restaurants', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 140, type: 'stock' },
  { ticker: 'DPZ', company: "Domino's Pizza Inc.", sector: 'Consumer Discretionary', industry: 'Restaurants', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 480, type: 'stock' },
  { ticker: 'MNST', company: 'Monster Beverage Corp.', sector: 'Consumer Staples', industry: 'Beverages', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 52, type: 'stock' },
  { ticker: 'KHC', company: 'Kraft Heinz Company', sector: 'Consumer Staples', industry: 'Food', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 30, type: 'stock' },
  { ticker: 'GIS', company: 'General Mills Inc.', sector: 'Consumer Staples', industry: 'Food', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 62, type: 'stock' },
  { ticker: 'HSY', company: 'Hershey Company', sector: 'Consumer Staples', industry: 'Confectionery', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 155, type: 'stock' },
  { ticker: 'CL', company: 'Colgate-Palmolive Co.', sector: 'Consumer Staples', industry: 'Household Products', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['diversity'], fallbackPrice: 92, type: 'stock' },
  { ticker: 'EL', company: 'Estée Lauder Companies', sector: 'Consumer Staples', industry: 'Beauty', consensus: 'Sell', tags: ['animalTesting'], esgTags: ['diversity'], fallbackPrice: 68, type: 'stock' },
  { ticker: 'DECK', company: 'Deckers Outdoor Corp.', sector: 'Consumer Discretionary', industry: 'Footwear', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 180, type: 'stock' },
  { ticker: 'ROST', company: 'Ross Stores Inc.', sector: 'Consumer Discretionary', industry: 'Retail', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 148, type: 'stock' },
  // ===== NEW: INDUSTRIALS =====
  { ticker: 'EMR', company: 'Emerson Electric Co.', sector: 'Industrials', industry: 'Electrical Equipment', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 112, type: 'stock' },
  { ticker: 'ETN', company: 'Eaton Corporation', sector: 'Industrials', industry: 'Power Management', consensus: 'Strong Buy', tags: [], esgTags: ['renewable'], fallbackPrice: 310, type: 'stock' },
  { ticker: 'ITW', company: 'Illinois Tool Works', sector: 'Industrials', industry: 'Diversified Industrial', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 255, type: 'stock' },
  { ticker: 'FDX', company: 'FedEx Corporation', sector: 'Industrials', industry: 'Logistics', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 252, type: 'stock' },
  { ticker: 'CSX', company: 'CSX Corporation', sector: 'Industrials', industry: 'Railroad', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 34, type: 'stock' },
  { ticker: 'NSC', company: 'Norfolk Southern Corp.', sector: 'Industrials', industry: 'Railroad', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 245, type: 'stock' },
  { ticker: 'WM', company: 'Waste Management Inc.', sector: 'Industrials', industry: 'Waste Services', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 215, type: 'stock' },
  { ticker: 'MMM', company: '3M Company', sector: 'Industrials', industry: 'Diversified Industrial', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 135, type: 'stock' },
  // ===== NEW: TELECOM =====
  { ticker: 'TMUS', company: 'T-Mobile US Inc.', sector: 'Communication Services', industry: 'Wireless', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 225, type: 'stock' },
  { ticker: 'CHTR', company: 'Charter Communications', sector: 'Communication Services', industry: 'Cable', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 340, type: 'stock' },
  // ===== NEW: ENERGY =====
  { ticker: 'OXY', company: 'Occidental Petroleum', sector: 'Energy', industry: 'Oil & Gas', consensus: 'Hold', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 48, type: 'stock' },
  { ticker: 'DVN', company: 'Devon Energy Corp.', sector: 'Energy', industry: 'Oil & Gas', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 32, type: 'stock' },
  { ticker: 'MPC', company: 'Marathon Petroleum', sector: 'Energy', industry: 'Oil Refining', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 142, type: 'stock' },
  { ticker: 'VLO', company: 'Valero Energy Corp.', sector: 'Energy', industry: 'Oil Refining', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 128, type: 'stock' },
  { ticker: 'PSX', company: 'Phillips 66', sector: 'Energy', industry: 'Oil Refining', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 118, type: 'stock' },
  { ticker: 'KMI', company: 'Kinder Morgan Inc.', sector: 'Energy', industry: 'Pipelines', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 28, type: 'stock' },
  { ticker: 'WMB', company: 'Williams Companies', sector: 'Energy', industry: 'Natural Gas', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 55, type: 'stock' },
  // ===== NEW: REAL ESTATE =====
  { ticker: 'O', company: 'Realty Income Corp.', sector: 'Real Estate', industry: 'REIT', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 56, type: 'stock' },
  { ticker: 'EQIX', company: 'Equinix Inc.', sector: 'Real Estate', industry: 'Data Center REIT', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 880, type: 'stock' },
  { ticker: 'SPG', company: 'Simon Property Group', sector: 'Real Estate', industry: 'Retail REIT', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 165, type: 'stock' },
  { ticker: 'CCI', company: 'Crown Castle Inc.', sector: 'Real Estate', industry: 'Tower REIT', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 92, type: 'stock' },
  { ticker: 'WELL', company: 'Welltower Inc.', sector: 'Real Estate', industry: 'Healthcare REIT', consensus: 'Buy', tags: [], esgTags: ['healthcare'], fallbackPrice: 135, type: 'stock' },
  // ===== NEW: UTILITIES =====
  { ticker: 'AEP', company: 'American Electric Power', sector: 'Utilities', industry: 'Electric Utility', consensus: 'Hold', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 98, type: 'stock' },
  { ticker: 'SRE', company: 'Sempra', sector: 'Utilities', industry: 'Gas & Electric', consensus: 'Buy', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 78, type: 'stock' },
  { ticker: 'EXC', company: 'Exelon Corporation', sector: 'Utilities', industry: 'Electric Utility', consensus: 'Buy', tags: [], esgTags: ['renewable'], fallbackPrice: 42, type: 'stock' },
  { ticker: 'XEL', company: 'Xcel Energy Inc.', sector: 'Utilities', industry: 'Electric Utility', consensus: 'Hold', tags: [], esgTags: ['renewable'], fallbackPrice: 68, type: 'stock' },
  { ticker: 'ED', company: 'Consolidated Edison', sector: 'Utilities', industry: 'Electric Utility', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 98, type: 'stock' },
  // ===== NEW: AUTOMOTIVE =====
  { ticker: 'TM', company: 'Toyota Motor Corp.', sector: 'Automotive', industry: 'Automobiles', consensus: 'Hold', tags: [], esgTags: [], fallbackPrice: 185, type: 'stock' },
  // ===== ETFs / FUNDS =====
  { ticker: 'SPY', company: 'S&P 500 ETF', sector: 'ETF', industry: 'Broad Market', consensus: 'Buy', tags: ['fossilFuels', 'weapons', 'tobacco'], esgTags: ['diversity', 'ai', 'healthcare', 'bigTech'], fallbackPrice: 595, type: 'etf', holdings: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'BRK.B', 'LLY', 'AVGO', 'JPM'] },
  { ticker: 'QQQ', company: 'Nasdaq-100 ETF', sector: 'ETF', industry: 'Tech-Heavy', consensus: 'Buy', tags: [], esgTags: ['ai', 'bigTech', 'healthcare'], fallbackPrice: 515, type: 'etf', holdings: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'META', 'AVGO', 'GOOGL', 'COST', 'TSLA', 'NFLX'] },
  { ticker: 'VTI', company: 'Vanguard Total Stock Market', sector: 'ETF', industry: 'Total Market', consensus: 'Buy', tags: ['fossilFuels', 'weapons', 'tobacco'], esgTags: ['diversity', 'ai', 'healthcare', 'bigTech'], fallbackPrice: 278, type: 'etf', holdings: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'BRK.B', 'LLY', 'JPM', 'AVGO'] },
  { ticker: 'VOO', company: 'Vanguard S&P 500', sector: 'ETF', industry: 'Large Cap', consensus: 'Buy', tags: ['fossilFuels', 'weapons', 'tobacco'], esgTags: ['diversity', 'ai', 'healthcare', 'bigTech'], fallbackPrice: 547, type: 'etf', holdings: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'BRK.B', 'LLY', 'AVGO', 'JPM'] },
  { ticker: 'IWM', company: 'Russell 2000 ETF', sector: 'ETF', industry: 'Small Cap', consensus: 'Hold', tags: ['fossilFuels', 'gambling'], esgTags: ['healthcare'], fallbackPrice: 218, type: 'etf', holdings: ['SMCI', 'FND', 'CORT', 'QLYS', 'CRS'] },
  { ticker: 'ARKK', company: 'ARK Innovation ETF', sector: 'ETF', industry: 'Innovation', consensus: 'Hold', tags: [], esgTags: ['ai', 'healthcare'], fallbackPrice: 52, type: 'etf', holdings: ['TSLA', 'COIN', 'ROKU', 'PLTR', 'SQ'] },
  { ticker: 'XLK', company: 'Technology Select SPDR', sector: 'ETF', industry: 'Technology', consensus: 'Buy', tags: [], esgTags: ['ai', 'bigTech'], fallbackPrice: 225, type: 'etf', holdings: ['AAPL', 'MSFT', 'NVDA', 'AVGO', 'CRM'] },
  { ticker: 'XLV', company: 'Health Care Select SPDR', sector: 'ETF', industry: 'Healthcare', consensus: 'Buy', tags: ['animalTesting'], esgTags: ['healthcare'], fallbackPrice: 148, type: 'etf', holdings: ['LLY', 'UNH', 'JNJ', 'ABBV', 'MRK'] },
  { ticker: 'XLE', company: 'Energy Select SPDR', sector: 'ETF', industry: 'Energy', consensus: 'Hold', tags: ['fossilFuels'], esgTags: [], fallbackPrice: 82, type: 'etf', holdings: ['XOM', 'CVX', 'COP', 'EOG', 'SLB'] },
  { ticker: 'XLF', company: 'Financial Select SPDR', sector: 'ETF', industry: 'Financials', consensus: 'Buy', tags: ['fossilFuels'], esgTags: ['diversity'], fallbackPrice: 48, type: 'etf', holdings: ['BRK.B', 'JPM', 'V', 'MA', 'BAC'] },
  { ticker: 'ICLN', company: 'iShares Global Clean Energy', sector: 'ETF', industry: 'Clean Energy', consensus: 'Hold', tags: [], esgTags: ['renewable'], fallbackPrice: 12, type: 'etf', holdings: ['ENPH', 'FSLR', 'NEE', 'PLUG'] },
  { ticker: 'ESGU', company: 'iShares ESG Aware USA', sector: 'ETF', industry: 'ESG', consensus: 'Buy', tags: [], esgTags: ['diversity', 'fairLabor'], fallbackPrice: 112, type: 'etf', holdings: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL'] },
  { ticker: 'ITA', company: 'iShares US Aerospace & Defense', sector: 'ETF', industry: 'Defense', consensus: 'Buy', tags: ['weapons'], esgTags: [], fallbackPrice: 148, type: 'etf', holdings: ['RTX', 'LMT', 'GD', 'NOC', 'BA'] },
  { ticker: 'BOTZ', company: 'Global X Robotics & AI ETF', sector: 'ETF', industry: 'AI & Robotics', consensus: 'Buy', tags: [], esgTags: ['ai'], fallbackPrice: 32, type: 'etf', holdings: ['NVDA', 'ISRG', 'FANUC', 'ABB', 'KEYS'] },
  { ticker: 'VIG', company: 'Vanguard Dividend Appreciation', sector: 'ETF', industry: 'Dividend Growth', consensus: 'Buy', tags: [], esgTags: ['diversity'], fallbackPrice: 185, type: 'etf', holdings: ['AAPL', 'MSFT', 'JPM', 'UNH', 'AVGO'] },
  { ticker: 'SCHD', company: 'Schwab US Dividend Equity', sector: 'ETF', industry: 'Dividend', consensus: 'Buy', tags: [], esgTags: [], fallbackPrice: 27, type: 'etf', holdings: ['ABBV', 'MRK', 'HD', 'PEP', 'CSCO'] },
];

// ============================================================================
// POLITICAL CONTRIBUTION DATA — OpenSecrets.org 2023-2024 Cycle
// ============================================================================
// Source: OpenSecrets (FEC data). Totals include PAC + employee contributions.
// Amounts in USD. demPct/repPct = % of contributions to Democrats/Republicans.
// ETFs excluded — they are investment vehicles, not political donors.
// "N/A" stocks (foreign-domiciled or no PAC) have null entries.
// ============================================================================
interface PoliticalData { total: number; demPct: number; repPct: number; cycle: string; }
const POLITICAL_DATA: Record<string, PoliticalData> = {
  // ===== TECHNOLOGY =====
  AAPL:  { total: 8500000,  demPct: 78, repPct: 21, cycle: '2024' },
  MSFT:  { total: 14700000, demPct: 76, repPct: 22, cycle: '2024' },
  GOOGL: { total: 20600000, demPct: 80, repPct: 19, cycle: '2024' },
  AMZN:  { total: 17500000, demPct: 65, repPct: 34, cycle: '2024' },
  META:  { total: 5530000,  demPct: 68, repPct: 30, cycle: '2024' },
  NVDA:  { total: 3200000,  demPct: 72, repPct: 27, cycle: '2024' },
  TSM:   { total: 280000,   demPct: 52, repPct: 47, cycle: '2024' },  // minimal US activity
  AVGO:  { total: 1200000,  demPct: 48, repPct: 51, cycle: '2024' },
  ORCL:  { total: 3800000,  demPct: 42, repPct: 56, cycle: '2024' },
  CRM:   { total: 5100000,  demPct: 78, repPct: 21, cycle: '2024' },
  ADBE:  { total: 3500000,  demPct: 75, repPct: 24, cycle: '2024' },
  AMD:   { total: 1100000,  demPct: 58, repPct: 41, cycle: '2024' },
  INTC:  { total: 4800000,  demPct: 52, repPct: 47, cycle: '2024' },
  CSCO:  { total: 3200000,  demPct: 50, repPct: 49, cycle: '2024' },
  NFLX:  { total: 4200000,  demPct: 85, repPct: 14, cycle: '2024' },
  PLTR:  { total: 1400000,  demPct: 38, repPct: 61, cycle: '2024' },
  UBER:  { total: 2800000,  demPct: 62, repPct: 37, cycle: '2024' },
  SQ:    { total: 1200000,  demPct: 74, repPct: 25, cycle: '2024' },
  COIN:  { total: 1800000,  demPct: 35, repPct: 64, cycle: '2024' },
  SNOW:  { total: 620000,   demPct: 70, repPct: 29, cycle: '2024' },
  // ===== HEALTHCARE =====
  JNJ:   { total: 5800000,  demPct: 42, repPct: 57, cycle: '2024' },
  UNH:   { total: 8500000,  demPct: 38, repPct: 61, cycle: '2024' },
  PFE:   { total: 5200000,  demPct: 48, repPct: 51, cycle: '2024' },
  ABBV:  { total: 4500000,  demPct: 40, repPct: 59, cycle: '2024' },
  LLY:   { total: 5100000,  demPct: 45, repPct: 54, cycle: '2024' },
  MRK:   { total: 4800000,  demPct: 47, repPct: 52, cycle: '2024' },
  TMO:   { total: 2500000,  demPct: 52, repPct: 47, cycle: '2024' },
  ABT:   { total: 4200000,  demPct: 41, repPct: 58, cycle: '2024' },
  AMGN:  { total: 4100000,  demPct: 42, repPct: 57, cycle: '2024' },
  ISRG:  { total: 1200000,  demPct: 65, repPct: 34, cycle: '2024' },
  MRNA:  { total: 820000,   demPct: 72, repPct: 27, cycle: '2024' },
  BMY:   { total: 3800000,  demPct: 44, repPct: 55, cycle: '2024' },
  GILD:  { total: 2800000,  demPct: 48, repPct: 51, cycle: '2024' },
  // ===== FINANCIAL =====
  JPM:   { total: 12500000, demPct: 48, repPct: 51, cycle: '2024' },
  V:     { total: 3200000,  demPct: 48, repPct: 51, cycle: '2024' },
  MA:    { total: 2800000,  demPct: 50, repPct: 49, cycle: '2024' },
  BAC:   { total: 8200000,  demPct: 43, repPct: 56, cycle: '2024' },
  WFC:   { total: 5800000,  demPct: 44, repPct: 55, cycle: '2024' },
  GS:    { total: 12800000, demPct: 55, repPct: 44, cycle: '2024' },
  MS:    { total: 9500000,  demPct: 52, repPct: 47, cycle: '2024' },
  SCHW:  { total: 2100000,  demPct: 32, repPct: 67, cycle: '2024' },
  AXP:   { total: 3100000,  demPct: 46, repPct: 53, cycle: '2024' },
  BLK:   { total: 4500000,  demPct: 60, repPct: 39, cycle: '2024' },
  C:     { total: 7500000,  demPct: 51, repPct: 48, cycle: '2024' },
  'BRK.B': { total: 1500000, demPct: 42, repPct: 57, cycle: '2024' },
  PYPL:  { total: 1600000,  demPct: 68, repPct: 31, cycle: '2024' },
  // ===== ENERGY =====
  XOM:   { total: 4200000,  demPct: 22, repPct: 77, cycle: '2024' },
  CVX:   { total: 3800000,  demPct: 25, repPct: 74, cycle: '2024' },
  COP:   { total: 2500000,  demPct: 20, repPct: 79, cycle: '2024' },
  SLB:   { total: 1100000,  demPct: 28, repPct: 71, cycle: '2024' },
  EOG:   { total: 1800000,  demPct: 18, repPct: 81, cycle: '2024' },
  NEE:   { total: 5200000,  demPct: 45, repPct: 54, cycle: '2024' },
  DUK:   { total: 3800000,  demPct: 38, repPct: 61, cycle: '2024' },
  SO:    { total: 4500000,  demPct: 35, repPct: 64, cycle: '2024' },
  FSLR:  { total: 820000,   demPct: 62, repPct: 37, cycle: '2024' },
  ENPH:  { total: 310000,   demPct: 75, repPct: 24, cycle: '2024' },
  PLUG:  { total: 180000,   demPct: 70, repPct: 29, cycle: '2024' },
  // ===== CONSUMER =====
  WMT:   { total: 4500000,  demPct: 32, repPct: 67, cycle: '2024' },
  PG:    { total: 4200000,  demPct: 50, repPct: 49, cycle: '2024' },
  KO:    { total: 3800000,  demPct: 48, repPct: 51, cycle: '2024' },
  PEP:   { total: 3500000,  demPct: 45, repPct: 54, cycle: '2024' },
  COST:  { total: 2100000,  demPct: 62, repPct: 37, cycle: '2024' },
  NKE:   { total: 3200000,  demPct: 68, repPct: 31, cycle: '2024' },
  MCD:   { total: 2500000,  demPct: 38, repPct: 61, cycle: '2024' },
  SBUX:  { total: 2800000,  demPct: 72, repPct: 27, cycle: '2024' },
  HD:    { total: 3200000,  demPct: 30, repPct: 69, cycle: '2024' },
  TGT:   { total: 2100000,  demPct: 55, repPct: 44, cycle: '2024' },
  LOW:   { total: 2400000,  demPct: 28, repPct: 71, cycle: '2024' },
  DIS:   { total: 8200000,  demPct: 62, repPct: 37, cycle: '2024' },
  ABNB:  { total: 820000,   demPct: 74, repPct: 25, cycle: '2024' },
  MO:    { total: 2800000,  demPct: 32, repPct: 67, cycle: '2024' },
  PM:    { total: 2200000,  demPct: 35, repPct: 64, cycle: '2024' },
  BTI:   { total: 420000,   demPct: 30, repPct: 69, cycle: '2024' },
  BUD:   { total: 1800000,  demPct: 42, repPct: 57, cycle: '2024' },
  DEO:   { total: 380000,   demPct: 45, repPct: 54, cycle: '2024' },
  STZ:   { total: 520000,   demPct: 40, repPct: 59, cycle: '2024' },
  DKNG:  { total: 680000,   demPct: 55, repPct: 44, cycle: '2024' },
  MGM:   { total: 2200000,  demPct: 42, repPct: 57, cycle: '2024' },
  LVS:   { total: 3800000,  demPct: 28, repPct: 71, cycle: '2024' },
  UL:    { total: 320000,   demPct: 55, repPct: 44, cycle: '2024' },
  CL:    { total: 1200000,  demPct: 52, repPct: 47, cycle: '2024' },
  EL:    { total: 1800000,  demPct: 72, repPct: 27, cycle: '2024' },
  // ===== INDUSTRIALS & DEFENSE =====
  LMT:   { total: 5500000,  demPct: 40, repPct: 59, cycle: '2024' },
  RTX:   { total: 5800000,  demPct: 42, repPct: 57, cycle: '2024' },
  BA:    { total: 5200000,  demPct: 44, repPct: 55, cycle: '2024' },
  NOC:   { total: 4200000,  demPct: 38, repPct: 61, cycle: '2024' },
  GD:    { total: 3500000,  demPct: 39, repPct: 60, cycle: '2024' },
  LHX:   { total: 3200000,  demPct: 41, repPct: 58, cycle: '2024' },
  HON:   { total: 3700000,  demPct: 49, repPct: 50, cycle: '2024' },
  CAT:   { total: 3200000,  demPct: 35, repPct: 64, cycle: '2024' },
  UPS:   { total: 3500000,  demPct: 37, repPct: 63, cycle: '2024' },
  DE:    { total: 2800000,  demPct: 33, repPct: 66, cycle: '2024' },
  GE:    { total: 5100000,  demPct: 48, repPct: 51, cycle: '2024' },
  MMM:   { total: 2200000,  demPct: 42, repPct: 57, cycle: '2024' },
  WM:    { total: 1800000,  demPct: 35, repPct: 64, cycle: '2024' },
  // ===== TELECOM & MEDIA =====
  T:     { total: 6500000,  demPct: 40, repPct: 59, cycle: '2024' },
  VZ:    { total: 3800000,  demPct: 42, repPct: 57, cycle: '2024' },
  TMUS:  { total: 4200000,  demPct: 44, repPct: 55, cycle: '2024' },
  CMCSA: { total: 7500000,  demPct: 52, repPct: 47, cycle: '2024' },
  // ===== AUTOMOTIVE =====
  TSLA:  { total: 2500000,  demPct: 45, repPct: 54, cycle: '2024' },
  F:     { total: 3200000,  demPct: 38, repPct: 61, cycle: '2024' },
  GM:    { total: 3500000,  demPct: 40, repPct: 59, cycle: '2024' },
  TM:    { total: 2200000,  demPct: 36, repPct: 63, cycle: '2024' },
  RIVN:  { total: 380000,   demPct: 78, repPct: 21, cycle: '2024' },
  // ===== REAL ESTATE & PRISONS =====
  AMT:   { total: 1200000,  demPct: 52, repPct: 47, cycle: '2024' },
  PLD:   { total: 820000,   demPct: 48, repPct: 51, cycle: '2024' },
  CCI:   { total: 1500000,  demPct: 44, repPct: 55, cycle: '2024' },
  'O':   { total: 420000,   demPct: 45, repPct: 54, cycle: '2024' },
  SPG:   { total: 1100000,  demPct: 38, repPct: 61, cycle: '2024' },
  CXW:   { total: 1200000,  demPct: 22, repPct: 77, cycle: '2024' },
  GEO:   { total: 980000,   demPct: 20, repPct: 79, cycle: '2024' },
  // ===== UTILITIES =====
  D:     { total: 2800000,  demPct: 38, repPct: 61, cycle: '2024' },
  AEP:   { total: 3200000,  demPct: 36, repPct: 63, cycle: '2024' },
  SRE:   { total: 2500000,  demPct: 40, repPct: 59, cycle: '2024' },
  EXC:   { total: 3500000,  demPct: 44, repPct: 55, cycle: '2024' },
  // ===== OTHER =====
  WYNN:  { total: 1800000,  demPct: 35, repPct: 64, cycle: '2024' },
  // ===== NEW STOCKS =====
  CRWD:  { total: 620000,   demPct: 68, repPct: 31, cycle: '2024' },
  DDOG:  { total: 380000,   demPct: 72, repPct: 27, cycle: '2024' },
  NET:   { total: 420000,   demPct: 75, repPct: 24, cycle: '2024' },
  TTD:   { total: 280000,   demPct: 70, repPct: 29, cycle: '2024' },
  MRVL:  { total: 520000,   demPct: 55, repPct: 44, cycle: '2024' },
  ARM:   { total: 180000,   demPct: 58, repPct: 41, cycle: '2024' },
  DELL:  { total: 2200000,  demPct: 42, repPct: 57, cycle: '2024' },
  HPQ:   { total: 1800000,  demPct: 52, repPct: 47, cycle: '2024' },
  WDAY:  { total: 820000,   demPct: 72, repPct: 27, cycle: '2024' },
  ZM:    { total: 380000,   demPct: 78, repPct: 21, cycle: '2024' },
  DOCU:  { total: 320000,   demPct: 80, repPct: 19, cycle: '2024' },
  RBLX:  { total: 180000,   demPct: 68, repPct: 31, cycle: '2024' },
  ZS:    { total: 280000,   demPct: 72, repPct: 27, cycle: '2024' },
  BSX:   { total: 2200000,  demPct: 48, repPct: 51, cycle: '2024' },
  SYK:   { total: 1800000,  demPct: 45, repPct: 54, cycle: '2024' },
  ZTS:   { total: 820000,   demPct: 50, repPct: 49, cycle: '2024' },
  DXCM:  { total: 420000,   demPct: 62, repPct: 37, cycle: '2024' },
  USB:   { total: 2800000,  demPct: 40, repPct: 59, cycle: '2024' },
  PNC:   { total: 3200000,  demPct: 42, repPct: 57, cycle: '2024' },
  AIG:   { total: 2500000,  demPct: 44, repPct: 55, cycle: '2024' },
  MET:   { total: 2800000,  demPct: 42, repPct: 57, cycle: '2024' },
  PRU:   { total: 2200000,  demPct: 44, repPct: 55, cycle: '2024' },
  ICE:   { total: 1500000,  demPct: 45, repPct: 54, cycle: '2024' },
  CME:   { total: 2800000,  demPct: 42, repPct: 57, cycle: '2024' },
  SPGI:  { total: 2200000,  demPct: 55, repPct: 44, cycle: '2024' },
  MCO:   { total: 1200000,  demPct: 52, repPct: 47, cycle: '2024' },
  LULU:  { total: 280000,   demPct: 72, repPct: 27, cycle: '2024' },
  CMG:   { total: 520000,   demPct: 62, repPct: 37, cycle: '2024' },
  YUM:   { total: 1500000,  demPct: 40, repPct: 59, cycle: '2024' },
  DPZ:   { total: 420000,   demPct: 45, repPct: 54, cycle: '2024' },
  MNST:  { total: 180000,   demPct: 48, repPct: 51, cycle: '2024' },
  KHC:   { total: 820000,   demPct: 38, repPct: 61, cycle: '2024' },
  GIS:   { total: 1200000,  demPct: 42, repPct: 57, cycle: '2024' },
  HSY:   { total: 680000,   demPct: 40, repPct: 59, cycle: '2024' },
  DECK:  { total: 180000,   demPct: 55, repPct: 44, cycle: '2024' },
  ROST:  { total: 320000,   demPct: 48, repPct: 51, cycle: '2024' },
  EMR:   { total: 2200000,  demPct: 38, repPct: 61, cycle: '2024' },
  ETN:   { total: 1800000,  demPct: 42, repPct: 57, cycle: '2024' },
  ITW:   { total: 1500000,  demPct: 40, repPct: 59, cycle: '2024' },
  FDX:   { total: 3500000,  demPct: 35, repPct: 64, cycle: '2024' },
  CSX:   { total: 1800000,  demPct: 38, repPct: 61, cycle: '2024' },
  NSC:   { total: 2200000,  demPct: 36, repPct: 63, cycle: '2024' },
  OXY:   { total: 1800000,  demPct: 18, repPct: 81, cycle: '2024' },
  DVN:   { total: 1200000,  demPct: 20, repPct: 79, cycle: '2024' },
  MPC:   { total: 2500000,  demPct: 25, repPct: 74, cycle: '2024' },
  VLO:   { total: 2200000,  demPct: 22, repPct: 77, cycle: '2024' },
  PSX:   { total: 1800000,  demPct: 24, repPct: 75, cycle: '2024' },
  KMI:   { total: 1500000,  demPct: 28, repPct: 71, cycle: '2024' },
  WMB:   { total: 1200000,  demPct: 25, repPct: 74, cycle: '2024' },
  EQIX:  { total: 820000,   demPct: 58, repPct: 41, cycle: '2024' },
  WELL:  { total: 520000,   demPct: 48, repPct: 51, cycle: '2024' },
  XEL:   { total: 2200000,  demPct: 42, repPct: 57, cycle: '2024' },
  ED:    { total: 1800000,  demPct: 48, repPct: 51, cycle: '2024' },
  CHTR:  { total: 2500000,  demPct: 49, repPct: 50, cycle: '2024' },
  // === Stocks that were missing political data ===
  IBM:   { total: 3200000,  demPct: 50, repPct: 49, cycle: '2024' },
  NOW:   { total: 820000,   demPct: 72, repPct: 27, cycle: '2024' },
  INTU:  { total: 2200000,  demPct: 68, repPct: 31, cycle: '2024' },
  PANW:  { total: 520000,   demPct: 62, repPct: 37, cycle: '2024' },
  QCOM:  { total: 2800000,  demPct: 48, repPct: 51, cycle: '2024' },
  ANET:  { total: 380000,   demPct: 58, repPct: 41, cycle: '2024' },
  MU:    { total: 1200000,  demPct: 45, repPct: 54, cycle: '2024' },
  SHOP:  { total: 180000,   demPct: 72, repPct: 27, cycle: '2024' },
  SPOT:  { total: 280000,   demPct: 75, repPct: 24, cycle: '2024' },
  DHR:   { total: 1500000,  demPct: 48, repPct: 51, cycle: '2024' },
  REGN:  { total: 1800000,  demPct: 52, repPct: 47, cycle: '2024' },
  VRTX:  { total: 820000,   demPct: 60, repPct: 39, cycle: '2024' },
  ELV:   { total: 3200000,  demPct: 42, repPct: 57, cycle: '2024' },
  HCA:   { total: 3800000,  demPct: 38, repPct: 61, cycle: '2024' },
  MDT:   { total: 2500000,  demPct: 44, repPct: 55, cycle: '2024' },
  TJX:   { total: 680000,   demPct: 52, repPct: 47, cycle: '2024' },
  UNP:   { total: 3500000,  demPct: 32, repPct: 67, cycle: '2024' },
};
// Helper: Get political data for a stock, or compute from holdings for ETFs
function getPolitical(ticker: string, holdings?: string[]): PoliticalData | null {
  if (POLITICAL_DATA[ticker]) return POLITICAL_DATA[ticker];
  if (holdings && holdings.length > 0) {
    const hData = holdings.map(h => POLITICAL_DATA[h]).filter(Boolean);
    if (hData.length === 0) return null;
    const avgDem = Math.round(hData.reduce((a, d) => a + d.demPct, 0) / hData.length);
    const avgRep = Math.round(hData.reduce((a, d) => a + d.repPct, 0) / hData.length);
    const sumTotal = hData.reduce((a, d) => a + d.total, 0);
    return { total: sumTotal, demPct: avgDem, repPct: avgRep, cycle: '2024' };
  }
  return null;
}
// ============================================================================
// Finnhub.io: Free tier = 60 calls/min, CORS-friendly, real-time US quotes.
// ============================================================================

// Free key from https://finnhub.io, set in .env as VITE_FINNHUB_KEY (see .env.example).
const FINNHUB_KEY: string = import.meta.env.VITE_FINNHUB_KEY ?? '';

function safeNum(val: unknown): number | null {
  if (val === undefined || val === null) return null;
  const n = Number(val);
  return isFinite(n) ? n : null;
}

async function fetchSingleQuote(ticker: string): Promise<{ price: number; change: number } | null> {
  const key = FINNHUB_KEY;
  try {
    const res = await fetch(
      `https://finnhub.io/api/v1/quote?symbol=${ticker}&token=${key}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (res.status === 429 || !res.ok) return null;
    const q = await res.json();
    if (!q || (q.c === 0 && q.dp === null)) return null;
    return { price: safeNum(q.c) ?? 0, change: safeNum(q.dp) ?? 0 };
  } catch { return null; }
}

async function fetchDetailedMetrics(ticker: string): Promise<KeyMetrics | null> {
  const key = FINNHUB_KEY;
  try {
    const res = await fetch(
      `https://finnhub.io/api/v1/stock/metric?symbol=${ticker}&metric=all&token=${key}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const m = data?.metric;
    if (!m) return null;
    const pct = (field: string) => { const v = safeNum(m[field]); return v !== null ? v / 100 : null; };
    return {
      // Valuation
      peRatio: safeNum(m['peBasicExclExtraTTM']) ?? safeNum(m['peTTM']),
      pbRatio: safeNum(m['pbQuarterly']) ?? safeNum(m['pbAnnual']),
      psRatio: safeNum(m['psTTM']),
      enterpriseValue: safeNum(m['enterpriseValue']) !== null ? safeNum(m['enterpriseValue'])! * 1e6 : null,
      // Profitability
      roe: pct('roeTTM'),
      roa: pct('roaTTM'),
      roic: pct('roicTTM'),
      profitMargin: pct('netProfitMarginTTM'),
      grossMargin: pct('grossMarginTTM'),
      operatingMargin: pct('operatingMarginTTM'),
      // Financial Health
      debtEquity: safeNum(m['totalDebt/totalEquityQuarterly']) ?? safeNum(m['totalDebt/totalEquityAnnual']),
      currentRatio: safeNum(m['currentRatioQuarterly']) ?? safeNum(m['currentRatioAnnual']),
      quickRatio: safeNum(m['quickRatioQuarterly']) ?? safeNum(m['quickRatioAnnual']),
      // Cash Flow
      freeCashFlow: safeNum(m['freeCashFlowTTM']),
      marketCap: safeNum(m['marketCapitalization']) !== null ? safeNum(m['marketCapitalization'])! * 1e6 : null,
      // Growth
      revenueGrowth: pct('revenueGrowthQuarterlyYoy'),
      earningsGrowth: pct('epsGrowthTTMYoy'),
      // Dividends
      dividendYield: pct('dividendYieldIndicatedAnnual'),
      dividendPerShare: safeNum(m['dividendPerShareAnnual']),
      payoutRatio: pct('payoutRatioTTM'),
      // Performance
      week52High: safeNum(m['52WeekHigh']),
      week52Low: safeNum(m['52WeekLow']),
      beta: safeNum(m['beta']),
      // Per-share
      epsTTM: safeNum(m['epsBasicExclExtraItemsTTM']) ?? safeNum(m['epsTTM']),
      revenuePerShare: safeNum(m['revenuePerShareTTM']),
      bookValue: safeNum(m['bookValuePerShareQuarterly']) ?? safeNum(m['bookValuePerShareAnnual']),
      // Volume
      tenDayAvgVolume: safeNum(m['10DayAverageTradingVolume']),
    };
  } catch {
    return null;
  }
}

// ============================================================================
// URL PRESETS — for targeted ad landing pages
// ?preset=progressive → Avoid ICE, fossil fuels, weapons, prisons; Prefer renewable, diversity, fair labor
// ?preset=conservative → Prefer weapons, fossil fuels, big tech; Avoid none
// ?preset=green → Avoid fossil fuels, tobacco; Prefer renewable, fair labor
// ?preset=faith → Avoid alcohol, gambling, tobacco; Prefer fair labor, healthcare
// ============================================================================
const PRESETS: Record<string, UserPrefs> = {
  progressive: {
    industry: { fossilFuels: { stance: 'avoid', weight: 5 }, tobacco: { stance: 'avoid', weight: 3 }, alcohol: { stance: 'neutral', weight: 3 }, gambling: { stance: 'neutral', weight: 3 }, weapons: { stance: 'avoid', weight: 4 }, animalTesting: { stance: 'avoid', weight: 3 }, privatePrisons: { stance: 'avoid', weight: 5 }, iceContracts: { stance: 'avoid', weight: 5 } },
    esg: { renewableEnergy: { stance: 'prefer', weight: 5 }, diversity: { stance: 'prefer', weight: 4 }, fairLabor: { stance: 'prefer', weight: 4 }, ai: { stance: 'neutral', weight: 3 }, healthcare: { stance: 'prefer', weight: 3 }, bigTech: { stance: 'neutral', weight: 3 } },
    political: { demDonors: { stance: 'prefer', weight: 4 }, repDonors: { stance: 'avoid', weight: 3 } },
  },
  conservative: {
    industry: { fossilFuels: { stance: 'prefer', weight: 4 }, tobacco: { stance: 'neutral', weight: 3 }, alcohol: { stance: 'neutral', weight: 3 }, gambling: { stance: 'neutral', weight: 3 }, weapons: { stance: 'prefer', weight: 5 }, animalTesting: { stance: 'neutral', weight: 3 }, privatePrisons: { stance: 'neutral', weight: 3 }, iceContracts: { stance: 'prefer', weight: 4 } },
    esg: { renewableEnergy: { stance: 'neutral', weight: 3 }, diversity: { stance: 'neutral', weight: 3 }, fairLabor: { stance: 'neutral', weight: 3 }, ai: { stance: 'prefer', weight: 4 }, healthcare: { stance: 'prefer', weight: 3 }, bigTech: { stance: 'prefer', weight: 4 } },
    political: { demDonors: { stance: 'avoid', weight: 3 }, repDonors: { stance: 'prefer', weight: 4 } },
  },
  green: {
    industry: { fossilFuels: { stance: 'avoid', weight: 5 }, tobacco: { stance: 'avoid', weight: 4 }, alcohol: { stance: 'neutral', weight: 3 }, gambling: { stance: 'neutral', weight: 3 }, weapons: { stance: 'avoid', weight: 3 }, animalTesting: { stance: 'avoid', weight: 3 }, privatePrisons: { stance: 'neutral', weight: 3 }, iceContracts: { stance: 'neutral', weight: 3 } },
    esg: { renewableEnergy: { stance: 'prefer', weight: 5 }, diversity: { stance: 'prefer', weight: 3 }, fairLabor: { stance: 'prefer', weight: 4 }, ai: { stance: 'neutral', weight: 3 }, healthcare: { stance: 'neutral', weight: 3 }, bigTech: { stance: 'neutral', weight: 3 } },
    political: { demDonors: { stance: 'neutral', weight: 3 }, repDonors: { stance: 'neutral', weight: 3 } },
  },
  faith: {
    industry: { fossilFuels: { stance: 'neutral', weight: 3 }, tobacco: { stance: 'avoid', weight: 5 }, alcohol: { stance: 'avoid', weight: 5 }, gambling: { stance: 'avoid', weight: 5 }, weapons: { stance: 'neutral', weight: 3 }, animalTesting: { stance: 'neutral', weight: 3 }, privatePrisons: { stance: 'neutral', weight: 3 }, iceContracts: { stance: 'neutral', weight: 3 } },
    esg: { renewableEnergy: { stance: 'neutral', weight: 3 }, diversity: { stance: 'neutral', weight: 3 }, fairLabor: { stance: 'prefer', weight: 4 }, ai: { stance: 'neutral', weight: 3 }, healthcare: { stance: 'prefer', weight: 4 }, bigTech: { stance: 'neutral', weight: 3 } },
    political: { demDonors: { stance: 'neutral', weight: 3 }, repDonors: { stance: 'neutral', weight: 3 } },
  },
};

function getURLPreset(): { prefs: UserPrefs; name: string } | null {
  const params = new URLSearchParams(window.location.search);
  const preset = params.get('preset')?.toLowerCase();
  if (preset && PRESETS[preset]) return { prefs: PRESETS[preset], name: preset };
  return null;
}

// ============================================================================
// AFFILIATE LINK CONFIG — Replace these with your real affiliate URLs
// Sign up at: Robinhood (robinhood.com/refer), Fidelity (fidelity.com/partners),
// Schwab (schwab.com/public/schwab/nn/referral), Webull (webull.com/activity),
// M1 (m1finance.com/refer), SoFi (sofi.com/invite)
// ============================================================================
const AFFILIATE_UTM = 'utm_source=ethicalinvest&utm_medium=app&utm_campaign=brokerage';
const BROKERAGES = [
  { n: 'Robinhood', u: 'https://robinhood.com/signup', d: 'Simple mobile app, fractional shares, no minimums', tag: 'Beginner-friendly', highlight: true },
  { n: 'Fidelity', u: 'https://www.fidelity.com/open-account', d: 'No minimums, strong research tools, fractional shares', tag: 'Best research' },
  { n: 'Charles Schwab', u: 'https://www.schwab.com/open-account', d: 'Full-service broker, excellent ETF selection', tag: 'Best ETFs' },
  { n: 'Vanguard', u: 'https://investor.vanguard.com/open-account', d: 'Best for index funds, low-cost ETFs', tag: 'Lowest fees' },
  { n: 'Webull', u: 'https://www.webull.com/activity', d: 'Advanced charting, extended hours trading', tag: 'Best charts' },
  { n: 'M1 Finance', u: 'https://m1.com/signup', d: 'Automated investing, custom "pies" of stocks', tag: 'Auto-invest' },
  { n: 'SoFi Invest', u: 'https://www.sofi.com/invest', d: 'Beginner-friendly, stock bits from $5', tag: 'From $5' },
  { n: 'E*TRADE', u: 'https://us.etrade.com/what-we-offer', d: 'Good for options, Power E*TRADE platform', tag: 'Best options' },
  { n: 'Interactive Brokers', u: 'https://www.interactivebrokers.com', d: 'Best rates, global markets, for active traders', tag: 'Pro traders' },
];

// ============================================================================
// SUPPORT CONFIG — Replace with your real links
// ============================================================================
const SUPPORT_LINKS = {
  venmo: 'https://venmo.com/YOUR_USERNAME',     // Replace with your Venmo username
  buyMeACoffee: 'https://buymeacoffee.com/YOUR_USERNAME', // Replace with your BMAC
  paypal: 'https://paypal.me/YOUR_USERNAME',     // Replace with your PayPal.me
};

const DEFAULT_PREFS: UserPrefs = {
  industry: { fossilFuels: { stance: 'neutral', weight: 3 }, tobacco: { stance: 'neutral', weight: 3 }, alcohol: { stance: 'neutral', weight: 3 }, gambling: { stance: 'neutral', weight: 3 }, weapons: { stance: 'neutral', weight: 3 }, animalTesting: { stance: 'neutral', weight: 3 }, privatePrisons: { stance: 'neutral', weight: 3 }, iceContracts: { stance: 'neutral', weight: 3 } },
  esg: { renewableEnergy: { stance: 'neutral', weight: 3 }, diversity: { stance: 'neutral', weight: 3 }, fairLabor: { stance: 'neutral', weight: 3 }, ai: { stance: 'neutral', weight: 3 }, healthcare: { stance: 'neutral', weight: 3 }, bigTech: { stance: 'neutral', weight: 3 } },
  political: { demDonors: { stance: 'neutral', weight: 3 }, repDonors: { stance: 'neutral', weight: 3 } },
};

// ============================================================================
// EDUCATIONAL EXPLAINER (shown after disclaimer)
// ============================================================================
// ============================================================================
// MAIN APP
// ============================================================================
type View = 'splash' | 'disclaimer' | 'onboarding' | 'main';

export default function App() {
  const [urlPreset] = useState(() => getURLPreset());
  const [prefs, setPrefs] = useState<UserPrefs>(() => {
    // URL preset takes priority over saved prefs
    if (urlPreset) return urlPreset.prefs;
    const s = localStorage.getItem('ei_prefs');
    return s ? JSON.parse(s) : DEFAULT_PREFS;
  });
  const [view, setView] = useState<View>(() => {
    // URL preset skips splash+onboarding, goes straight to disclaimer then main
    if (urlPreset) {
      localStorage.setItem('ei_prefs', JSON.stringify(urlPreset.prefs));
      localStorage.setItem('ei_onboarded', 'true');
      if (localStorage.getItem('ei_disclaimer')) return 'main';
      return 'disclaimer';
    }
    if (localStorage.getItem('ei_onboarded')) return 'main';
    if (localStorage.getItem('ei_disclaimer')) return 'onboarding';
    return 'splash';
  });
  // presetBanner state removed — using presetName prop directly

  const complete = useCallback(() => { localStorage.setItem('ei_onboarded', 'true'); localStorage.setItem('ei_prefs', JSON.stringify(prefs)); setView('main'); }, [prefs]);

  if (view === 'splash') return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <div className="text-center max-w-lg">
        <div className="inline-flex p-5 bg-emerald-500/10 rounded-3xl mb-8"><Leaf className="w-16 h-16 text-emerald-500" /></div>
        <h1 className="text-5xl font-bold mb-4 leading-tight">Stock Picks That<br/>Align With <span className="text-emerald-400">You</span></h1>
        <p className="text-lg text-zinc-400 mb-10 max-w-md mx-auto">Set your values — avoid what you don't believe in, invest in what you do. We score 130+ stocks & ETFs so you can see which ones match.</p>
        <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 mb-8 text-left">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Sparkles className="w-5 h-5 text-amber-500" />How It Works</h3>
          <div className="space-y-4 text-sm text-zinc-400">
            <div className="flex gap-3"><div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold shrink-0">1</div><div><strong className="text-white">Set Your Stance</strong> — For each category, choose <span className="text-red-400">Avoid</span>, <span className="text-zinc-300">Neutral</span>, or <span className="text-emerald-400">Prefer</span></div></div>
            <div className="flex gap-3"><div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold shrink-0">2</div><div><strong className="text-white">Set Strength</strong> — Drag the slider to control how much it affects scores</div></div>
            <div className="flex gap-3"><div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold shrink-0">3</div><div><strong className="text-white">Get Dual Scores</strong> — See Fundamentals + Alignment for 130+ stocks & ETFs with LIVE prices</div></div>
          </div>
        </div>
        <button onClick={() => setView('disclaimer')} className="px-10 py-4 bg-emerald-500 text-white text-lg font-semibold rounded-xl hover:bg-emerald-600 flex items-center gap-2 mx-auto">Get Started <ArrowRight className="w-5 h-5" /></button>
      </div>
    </div>
  );

  if (view === 'disclaimer') return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-6">
        <div className="flex items-center gap-3 mb-4"><div className="p-2 bg-amber-500/10 rounded-lg"><AlertTriangle className="w-6 h-6 text-amber-500" /></div><h2 className="text-xl font-semibold text-white">Important Disclaimer</h2></div>
        <div className="text-zinc-400 text-sm leading-relaxed mb-6 whitespace-pre-line">{DISCLAIMER}</div>
        <button onClick={() => { localStorage.setItem('ei_disclaimer', 'true'); setView('onboarding'); }} className="w-full py-3 bg-white text-black font-medium rounded-xl hover:bg-zinc-200">I Understand — Continue</button>
      </div>
    </div>
  );

  if (view === 'onboarding') return <Onboarding prefs={prefs} setPrefs={setPrefs} onComplete={complete} />;
  return <Main prefs={prefs} onEdit={() => setView('onboarding')} presetName={urlPreset?.name ?? null} />;
}

// ============================================================================
// ONBOARDING
// ============================================================================
function Onboarding({ prefs, setPrefs, onComplete }: { prefs: UserPrefs; setPrefs: (p: UserPrefs) => void; onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const [openInfoKey, setOpenInfoKey] = useState<string | null>(null);
  const updatePref = (group: 'industry' | 'esg' | 'political', k: string, u: Partial<WeightedPref>) => {
    if (group === 'industry') {
      setPrefs({ ...prefs, industry: { ...prefs.industry, [k]: { ...prefs.industry[k as keyof typeof prefs.industry], ...u } } });
    } else if (group === 'esg') {
      setPrefs({ ...prefs, esg: { ...prefs.esg, [k]: { ...prefs.esg[k as keyof typeof prefs.esg], ...u } } });
    } else {
      setPrefs({ ...prefs, political: { ...prefs.political, [k]: { ...prefs.political[k as keyof typeof prefs.political], ...u } } });
    }
  };

  const ALL_CATEGORIES = [
    { k: 'fossilFuels', g: 'industry' as const, l: 'Fossil Fuels', i: '🛢️', d: 'Oil, gas, coal',
      info: 'Companies that extract, refine, or primarily depend on oil, natural gas, or coal. Tagged stocks include major oil companies (Exxon, Chevron) and banks that are major fossil fuel financiers (JPMorgan, Goldman Sachs). Scoring: If a stock has this tag and you set Avoid, it receives a penalty of -2 × your strength setting.' },
    { k: 'tobacco', g: 'industry' as const, l: 'Tobacco', i: '🚬', d: 'Cigarettes, vaping',
      info: 'Companies whose primary business is manufacturing or selling tobacco products, including cigarettes, cigars, and vaping devices. Examples: Philip Morris, Altria, British American Tobacco. This is one of the oldest ethical screening categories — many pension funds and university endowments exclude tobacco.' },
    { k: 'alcohol', g: 'industry' as const, l: 'Alcohol', i: '🍺', d: 'Beer, wine, spirits',
      info: 'Companies whose primary revenue comes from producing or distributing alcoholic beverages. Examples: Anheuser-Busch (Budweiser), Diageo (Guinness, Johnnie Walker), Constellation Brands (Corona). Often excluded in faith-based investing (Islamic finance, some Christian funds).' },
    { k: 'gambling', g: 'industry' as const, l: 'Gambling', i: '🎰', d: 'Casinos, sports betting',
      info: 'Casino operators, sports betting platforms, and lottery companies. Examples: Las Vegas Sands, MGM Resorts, DraftKings, Wynn Resorts. Some investors avoid these due to concerns about addiction and predatory marketing practices targeting vulnerable populations.' },
    { k: 'weapons', g: 'industry' as const, l: 'Weapons & Defense', i: '🔫', d: 'Military contractors',
      info: 'Companies that derive significant revenue from manufacturing weapons, military equipment, or defense contracts. Examples: Lockheed Martin (F-35 jets), Raytheon (missiles), Northrop Grumman (bombers), General Dynamics (tanks). Some investors prefer these for national security; others avoid them on ethical grounds.' },
    { k: 'animalTesting', g: 'industry' as const, l: 'Animal Testing', i: '🐁', d: 'Drug & product testing on animals',
      info: 'Companies known to conduct or fund animal testing for product development. Primarily pharmaceutical companies (required by law for drug safety) and some consumer goods companies (cosmetics, household products). Examples: Pfizer, J&J, Procter & Gamble. Note: pharma animal testing is legally mandated in most countries for drug approval.' },
    { k: 'privatePrisons', g: 'industry' as const, l: 'Private Prisons', i: '🏛️', d: 'For-profit detention facilities',
      info: 'Companies that own and operate for-profit prisons and detention centers under government contracts. The two main US operators are CoreCivic (CXW) and GEO Group (GEO). Critics argue the profit motive creates incentives for higher incarceration rates and cost-cutting that harms inmates.' },
    { k: 'iceContracts', g: 'industry' as const, l: 'ICE Contracts', i: '🚨', d: 'Immigration enforcement contracts',
      info: 'Companies holding contracts with U.S. Immigration and Customs Enforcement (ICE) for detention, surveillance, or enforcement. Includes private prison operators (CoreCivic, GEO Group) and some technology companies (Palantir provides data analytics to ICE). Controversial due to family separation policies and detention conditions.' },
    { k: 'renewableEnergy', g: 'esg' as const, l: 'Renewable Energy', i: '☀️', d: 'Solar, wind, clean energy',
      info: 'Companies primarily focused on clean/renewable energy — solar panels, wind turbines, hydrogen fuel, battery storage, or utilities generating primarily from renewables. Examples: NextEra Energy, First Solar, Enphase Energy. Also includes tech companies with 100% renewable energy commitments (Microsoft, Google).' },
    { k: 'diversity', g: 'esg' as const, l: 'Diversity & Inclusion', i: '🌈', d: 'Strong D&I track records',
      info: 'Companies recognized for strong diversity and inclusion practices — diverse boards, equitable pay practices, LGBTQ+ workplace protections, and supplier diversity programs. Based on corporate equality indices and public diversity reports. Examples: Apple, Visa, Netflix, Coca-Cola.' },
    { k: 'fairLabor', g: 'esg' as const, l: 'Fair Labor', i: '👥', d: 'Fair wages, good conditions',
      info: 'Companies recognized for above-average labor practices — fair wages, safe working conditions, strong benefits, and supply chain labor standards. Examples: Costco (well above minimum wage), Starbucks (healthcare for part-time workers), UPS (strong union contracts), Unilever (living wage commitments).' },
    { k: 'ai', g: 'esg' as const, l: 'AI / Artificial Intelligence', i: '🤖', d: 'AI models, chips, infrastructure',
      info: 'Companies significantly involved in artificial intelligence development. This includes: AI model builders (Google, OpenAI partners like Microsoft), AI chip makers (NVIDIA, AMD, Broadcom), AI infrastructure (cloud providers, data centers), and companies deploying AI at scale (Tesla autopilot, Palantir, CRM). Some investors see AI as transformative; others worry about job displacement and ethical risks.' },
    { k: 'healthcare', g: 'esg' as const, l: 'Healthcare Innovation', i: '🏥', d: 'Pharma, biotech, medical devices',
      info: 'Companies advancing healthcare through drug development, medical devices, diagnostics, or healthcare delivery. Examples: Eli Lilly (diabetes/obesity drugs), Intuitive Surgical (robotic surgery), Moderna (mRNA platform), Abbott (diagnostics). Note: some healthcare companies also have animal testing tags — both can apply to the same stock.' },
    { k: 'bigTech', g: 'esg' as const, l: 'Big Tech / FAANG+', i: '💻', d: 'Apple, Google, Meta, Amazon, etc.',
      info: 'The largest technology companies by market cap that dominate their markets — Apple, Microsoft, Google, Amazon, Meta, and similar mega-caps like Oracle, Salesforce. Some investors want concentrated tech exposure for growth; others worry about monopoly power, data privacy, and regulatory risk.' },
    // ===== POLITICAL =====
    { k: 'demDonors', g: 'political' as const, l: 'Democrat Donors', i: '🔵', d: 'PAC + employee contributions to Democrats',
      info: 'Companies whose PAC and employee contributions lean Democratic. Data from OpenSecrets.org (FEC filings, 2023-2024 cycle). Includes corporate PAC donations AND individual employee contributions over $200. Example: Google employees + PAC gave $20.6M total, 80% to Democrats. Political scoring scales with how strongly a company leans — a 55% lean has less impact than an 80% lean.' },
    { k: 'repDonors', g: 'political' as const, l: 'Republican Donors', i: '🔴', d: 'PAC + employee contributions to Republicans',
      info: 'Companies whose PAC and employee contributions lean Republican. Data from OpenSecrets.org (FEC filings, 2023-2024 cycle). Includes corporate PAC donations AND individual employee contributions over $200. Example: Exxon PAC + employees gave $4.2M total, 77% to Republicans. Defense contractors and fossil fuel companies tend to lean Republican. Political scoring scales with how strongly a company leans.' },
  ];

  const getPref = (g: 'industry' | 'esg' | 'political', k: string): WeightedPref => {
    return g === 'industry' ? prefs.industry[k as keyof typeof prefs.industry] : g === 'esg' ? prefs.esg[k as keyof typeof prefs.esg] : prefs.political[k as keyof typeof prefs.political];
  };

  const activeCount = ALL_CATEGORIES.filter(c => getPref(c.g, c.k).stance !== 'neutral').length;

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="fixed top-0 left-0 right-0 h-1 bg-zinc-800"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${((step + 1) / 2) * 100}%` }} /></div>
      <div className="max-w-2xl mx-auto px-4 py-12">
        {step === 0 && (
          <div>
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold mb-2">Set Your Values</h2>
              <p className="text-zinc-400 text-sm">For each category: <span className="text-red-400 font-medium">Avoid</span> penalizes, <span className="text-zinc-300 font-medium">Skip</span> ignores, <span className="text-emerald-400 font-medium">Prefer</span> rewards</p>
            </div>
            <div className="space-y-3">
              {ALL_CATEGORIES.map(({ k, g, l, i, d, info }) => {
                const p = getPref(g, k);
                return <PrefCard key={k} icon={i} label={l} desc={d} info={info} stance={p.stance} weight={p.weight} onStance={s => updatePref(g, k, { stance: s })} onWeight={w => updatePref(g, k, { weight: w })} infoKey={k} openInfoKey={openInfoKey} setOpenInfoKey={setOpenInfoKey} />;
              })}
            </div>
            <div className="mt-8"><button onClick={() => setStep(1)} className="w-full py-3 bg-emerald-500 text-white font-medium rounded-xl hover:bg-emerald-600 flex items-center justify-center gap-2">Next <ArrowRight className="w-4 h-4" /></button></div>
          </div>
        )}
        {step === 1 && (
          <div className="text-center">
            <div className="inline-flex p-4 bg-emerald-500/20 rounded-full mb-6"><Check className="w-12 h-12 text-emerald-500" /></div>
            <h2 className="text-3xl font-bold mb-4">You're All Set!</h2>
            <p className="text-zinc-400 mb-8">Your personalized screener is ready with live market data.</p>
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 mb-8 text-left">
              <h3 className="font-semibold mb-4">Your Preferences</h3>
              <div className="space-y-2 text-sm">
                {ALL_CATEGORIES.filter(c => getPref(c.g, c.k).stance !== 'neutral').map(c => {
                  const p = getPref(c.g, c.k);
                  const isAvoid = p.stance === 'avoid';
                  return (<div key={c.k} className={`flex items-center justify-between ${isAvoid ? 'text-red-400' : 'text-emerald-400'}`}><span>{c.i} {isAvoid ? 'Avoid' : 'Prefer'} {c.l}</span><span className={`text-xs px-2 py-1 rounded ${isAvoid ? 'bg-red-500/20' : 'bg-emerald-500/20'}`}>Strength: {p.weight}/5</span></div>);
                })}
                {activeCount === 0 && <div className="text-zinc-500">No preferences set — all alignment scores will be 0</div>}
              </div>
            </div>
            <div className="flex gap-3"><button onClick={() => setStep(0)} className="flex-1 py-3 bg-zinc-800 text-white rounded-xl hover:bg-zinc-700">Back</button><button onClick={onComplete} className="flex-1 py-4 bg-emerald-500 text-white font-semibold rounded-xl hover:bg-emerald-600 flex items-center justify-center gap-2">View Stocks <Sparkles className="w-5 h-5" /></button></div>
          </div>
        )}
      </div>
    </div>
  );
}

function PrefCard({ icon, label, desc, info, stance, weight, onStance, onWeight, infoKey, openInfoKey, setOpenInfoKey }: {
  icon: string; label: string; desc: string; info?: string;
  stance: 'avoid' | 'neutral' | 'prefer'; weight: number;
  onStance: (s: 'avoid' | 'neutral' | 'prefer') => void; onWeight: (w: number) => void;
  infoKey: string; openInfoKey: string | null; setOpenInfoKey: (k: string | null) => void;
}) {
  const showInfo = openInfoKey === infoKey;
  const active = stance !== 'neutral';
  const isAvoid = stance === 'avoid';
  const isPrefer = stance === 'prefer';
  const strengthLabels = ['', 'Low', 'Medium', 'Strong', 'Very Strong', 'Maximum'];

  return (
    <div className={`p-4 rounded-xl border transition-all ${isAvoid ? 'bg-red-500/10 border-red-500/30' : isPrefer ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-zinc-900/50 border-zinc-800'}`}>
      <div className="flex items-start gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0 ${active ? (isAvoid ? 'bg-red-500/20' : 'bg-emerald-500/20') : 'bg-zinc-800'}`}>{icon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{label}</span>
              <span className="text-xs text-zinc-600">{desc}</span>
              {info && (
                <button onClick={() => setOpenInfoKey(showInfo ? null : infoKey)} className={`inline-flex items-center justify-center min-w-[22px] min-h-[22px] rounded-full transition-colors shrink-0 ${showInfo ? 'bg-blue-500/30 text-blue-400' : 'bg-zinc-700/80 hover:bg-zinc-600 text-zinc-400'}`} aria-label={`Learn about ${label}`}>
                  <span className="text-[11px] font-bold">i</span>
                </button>
              )}
            </div>
          </div>
          {/* Info blurb */}
          {showInfo && info && (
            <div className="mb-3 p-3 bg-zinc-800/60 rounded-lg border border-zinc-700/50">
              <p className="text-xs text-zinc-400 leading-relaxed">{info}</p>
            </div>
          )}
          {/* 3-way toggle: Avoid / Skip / Prefer */}
          <div className="flex rounded-lg overflow-hidden border border-zinc-700 mb-2 h-9">
            <button onClick={() => onStance('avoid')} className={`flex-1 text-xs font-medium transition-all flex items-center justify-center gap-1 ${isAvoid ? 'bg-red-500 text-white' : 'bg-zinc-800/50 text-zinc-500 hover:text-red-400 hover:bg-red-500/10'}`}>
              <ShieldAlert className="w-3.5 h-3.5" />Avoid
            </button>
            <button onClick={() => onStance('neutral')} className={`flex-1 text-xs font-medium transition-all border-x border-zinc-700 flex items-center justify-center ${stance === 'neutral' ? 'bg-zinc-700 text-white' : 'bg-zinc-800/50 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-700/50'}`}>
              Skip
            </button>
            <button onClick={() => onStance('prefer')} className={`flex-1 text-xs font-medium transition-all flex items-center justify-center gap-1 ${isPrefer ? 'bg-emerald-500 text-white' : 'bg-zinc-800/50 text-zinc-500 hover:text-emerald-400 hover:bg-emerald-500/10'}`}>
              <ShieldCheck className="w-3.5 h-3.5" />Prefer
            </button>
          </div>
          {/* Strength slider — only shown when active */}
          {active && (
            <div className="mt-1">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-zinc-400 font-medium">Strength</span>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isAvoid ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>{strengthLabels[weight]}</span>
              </div>
              <div className="relative">
                <input
                  type="range" min={1} max={5} step={1} value={weight}
                  onChange={e => onWeight(Number(e.target.value))}
                  className="w-full h-3 appearance-none rounded-full cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, ${isAvoid ? '#ef4444' : '#22c55e'} 0%, ${isAvoid ? '#ef4444' : '#22c55e'} ${(weight - 1) * 25}%, #3f3f46 ${(weight - 1) * 25}%, #3f3f46 100%)`,
                    accentColor: isAvoid ? '#ef4444' : '#22c55e',
                  }}
                />
                <div className="flex justify-between px-0.5 mt-1">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button key={n} onClick={() => onWeight(n)} className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center transition-all ${n <= weight ? (isAvoid ? 'bg-red-500/30 text-red-400' : 'bg-emerald-500/30 text-emerald-400') : 'bg-zinc-800 text-zinc-600'} ${n === weight ? 'ring-2 ' + (isAvoid ? 'ring-red-500' : 'ring-emerald-500') : ''}`}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN SCREEN WITH LIVE DATA
// ============================================================================
function Main({ prefs, onEdit, presetName }: { prefs: UserPrefs; onEdit: () => void; presetName: string | null }) {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(true);
  const [metricsProgress, setMetricsProgress] = useState(0); // 0-100
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [liveDataAvailable, setLiveDataAvailable] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<{ s: Stock; sc: Scores } | null>(null);
  const [mode, setMode] = useState<'grid' | 'list'>('grid');
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [showBrokerages, setShowBrokerages] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [showPortfolio, setShowPortfolio] = useState(false);
  const [portfolioInput, setPortfolioInput] = useState('');
  // Premium: free on web (affiliate funnel), IAP on native app
  const isNativeApp = !!(window as any).Capacitor?.isNativePlatform?.();
  const [isPremium, setIsPremium] = useState(() => {
    if (!isNativeApp) return true; // web = always free
    return localStorage.getItem('ei_premium') === 'true';
  });
  const unlockPremium = () => {
    // On native, this would trigger StoreKit/Play Billing
    // For now, just unlock (replace with real IAP integration)
    localStorage.setItem('ei_premium', 'true');
    setIsPremium(true);
  };
  const [sortBy, setSortBy] = useState<'combined' | 'fund' | 'align'>('combined');
  const [sectors, setSectors] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState<'all' | 'stock' | 'etf'>('all');
  const [openPillInfo, setOpenPillInfo] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setMetricsProgress(0);
    const tickers = STOCK_META.map(s => s.ticker);
    
    // Check localStorage cache for instant render on return visits
    const CACHE_KEY = 'ei_quote_cache';
    const CACHE_MAX_AGE = 3600000; // 1 hour
    let cachedQuotes: Record<string, { price: number; change: number; metrics?: KeyMetrics }> = {};
    let cacheUsed = false;
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Date.now() - (parsed._ts || 0) < CACHE_MAX_AGE) {
          cachedQuotes = parsed;
          cacheUsed = true;
        }
      }
    } catch {}
    
    // Instant render: show stocks with cached prices (or fallbacks)
    const loadedStocks: Stock[] = STOCK_META.map(meta => {
      const cached = cachedQuotes[meta.ticker];
      return {
        ticker: meta.ticker, company: meta.company, sector: meta.sector,
        industry: meta.industry, consensus: meta.consensus,
        tags: meta.tags, esgTags: meta.esgTags, type: meta.type,
        holdings: meta.holdings,
        price: cached?.price ?? meta.fallbackPrice,
        change: cached?.change ?? 0,
        metrics: (cached?.metrics as KeyMetrics) ?? { ...EMPTY_METRICS },
      };
    });
    setStocks(loadedStocks);
    setLastUpdate(new Date());
    setLoading(false);
    if (cacheUsed) { setLiveDataAvailable(true); setMetricsProgress(100); }
    
    // Background: progressive loading of live quotes + metrics
    // Finnhub free = 60 calls/min. Each stock = 2 calls (quote + metrics).
    // Batch 3 stocks (6 calls) every 6.5s ≈ 55 calls/min (safe margin).
    const BATCH = 3;
    const DELAY = 6500;
    let liveCount = 0;
    const newCache: Record<string, { price: number; change: number; metrics?: KeyMetrics }> = {};
    
    for (let i = 0; i < tickers.length; i += BATCH) {
      const batch = tickers.slice(i, i + BATCH);
      const results = await Promise.all(batch.map(async (t) => {
        const [quote, metrics] = await Promise.all([
          fetchSingleQuote(t),
          fetchDetailedMetrics(t),
        ]);
        return { t, quote, metrics };
      }));
      
      setStocks(prev => {
        const next = [...prev];
        for (const { t, quote, metrics } of results) {
          const idx = next.findIndex(s => s.ticker === t);
          if (idx >= 0) {
            const updates: Partial<Stock> = {};
            if (quote) { updates.price = quote.price; updates.change = quote.change; liveCount++; }
            if (metrics) updates.metrics = metrics;
            next[idx] = { ...next[idx], ...updates };
            // Build cache entry
            newCache[t] = { price: quote?.price ?? next[idx].price, change: quote?.change ?? 0 };
            if (metrics) newCache[t].metrics = metrics;
          }
        }
        return next;
      });
      
      setLiveDataAvailable(liveCount > 0);
      setMetricsProgress(Math.min(100, Math.round(((i + BATCH) / tickers.length) * 100)));
      
      if (i + BATCH < tickers.length) await new Promise(r => setTimeout(r, DELAY));
      
      // Save cache periodically (every 10 batches)
      if ((i / BATCH) % 10 === 9) {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ...newCache, _ts: Date.now() })); } catch {}
      }
    }
    
    // Final cache save
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ...newCache, _ts: Date.now() })); } catch {}
    setMetricsProgress(100);
    if (liveCount > 0) console.log(`[Finnhub] Loaded ${liveCount}/${tickers.length} live quotes`);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const scored = useMemo(() => stocks.map(s => {
    const { score: fund, breakdown: fb, dataCount, dataTotal } = calcFundamentals(s.metrics, s.consensus);
    const { score: align, breakdown: ab } = calcAlignment(s.tags, s.esgTags, prefs, s.ticker, s.holdings);
    const combined = Math.round((fund * 0.5 + align * 0.5) * 10) / 10;
    return { s, sc: { fund, align, combined, fundBreakdown: fb, alignBreakdown: ab, dataCount, dataTotal } };
  }), [stocks, prefs]);

  // Sector filtering is handled by pill buttons directly

  const filtered = useMemo(() => {
    let r = scored;
    if (search) {
      if (search.startsWith('_tag:')) {
        const tag = search.slice(5);
        r = r.filter(({ s }) => s.tags.includes(tag) || s.esgTags.includes(tag));
      } else if (search === '_pol:dem') {
        r = r.filter(({ s }) => { const p = getPolitical(s.ticker, s.holdings); return p && p.total > 50000 && p.demPct > 55; });
      } else if (search === '_pol:rep') {
        r = r.filter(({ s }) => { const p = getPolitical(s.ticker, s.holdings); return p && p.total > 50000 && p.repPct > 55; });
      } else {
        const q = search.toLowerCase();
        r = r.filter(({ s }) => s.ticker.toLowerCase().includes(q) || s.company.toLowerCase().includes(q) || s.sector.toLowerCase().includes(q) || s.industry.toLowerCase().includes(q) || s.tags.some(t => t.toLowerCase().includes(q)) || s.esgTags.some(t => t.toLowerCase().includes(q)));
      }
    }
    if (sectors.length > 0) {
      r = r.filter(({ s }) => {
        return sectors.some(sec => {
          if (sec === '_consumer') return s.sector === 'Consumer Staples' || s.sector === 'Consumer Discretionary';
          return s.sector === sec;
        });
      });
    }
    if (typeFilter !== 'all') r = r.filter(({ s }) => s.type === typeFilter);
    // FIX: Create new array before sorting to avoid mutating memoized array
    r = [...r].sort((a, b) => {
      const diff = b.sc[sortBy] - a.sc[sortBy];
      return diff !== 0 ? diff : a.s.ticker.localeCompare(b.s.ticker);
    });
    return r;
  }, [scored, search, sectors, typeFilter, sortBy]);

  const anyPrefsSet = useMemo(() =>
    Object.values(prefs.industry).some(p => p.stance !== 'neutral') || Object.values(prefs.esg).some(p => p.stance !== 'neutral'),
    [prefs]
  );

  const stats = useMemo(() => ({
    aligned: scored.filter(x => x.sc.align >= 5).length,
    neutral: scored.filter(x => x.sc.align >= -2 && x.sc.align < 5).length,
    flagged: scored.filter(x => x.sc.align < -2).length
  }), [scored]);

  const color = (n: number) => n >= 5 ? '#22c55e' : n >= 2 ? '#84cc16' : n >= -2 ? '#eab308' : n >= -5 ? '#f97316' : '#ef4444';

  const exportCSV = () => {
    const lines: string[] = [];
    const dt = new Date().toISOString().slice(0, 19).replace('T', ' ');
    
    // Header section explaining methodology
    lines.push('EthicalInvest — Full Score Workup');
    lines.push(`Generated: ${dt}`);
    lines.push('');
    lines.push('=== METHODOLOGY ===');
    lines.push('');
    lines.push('FUNDAMENTALS SCORE (-10 to +10): Financial health measured across 7 weighted categories.');
    lines.push('Each sub-score ranges from -10 (poor) to +10 (excellent) based on the thresholds below.');
    lines.push('Final Fundamentals = (Profitability x 25%) + (Leverage x 20%) + (Valuation x 15%) + (Liquidity x 15%) + (Efficiency x 10%) + (Growth x 10%) + (Sentiment x 5%)');
    lines.push('');
    lines.push('  Profitability (25%): Average of ROE + ROA + Net Profit Margin sub-scores.');
    lines.push('    ROE: >20%=+10  >15%=+7  >10%=+4  >5%=+1  >0%=-2  <=0%=-7');
    lines.push('    ROA: >15%=+10  >10%=+7  >5%=+4  >2%=+1  >0%=-2  <=0%=-7');
    lines.push('    Margin: >25%=+10  >15%=+7  >10%=+4  >5%=+1  >0%=-2  <=0%=-7');
    lines.push('  Leverage (20%): Debt-to-Equity ratio. Negative D/E means negative shareholder equity (severe distress).');
    lines.push('    D/E: <0(neg equity)=-8  <0.3=+10  <0.5=+7  <0.8=+4  <1.0=+2  <1.5=0  <2.0=-3  <3.0=-6  >=3.0=-10');
    lines.push('  Valuation (15%): Average of P/E and P/B sub-scores.');
    lines.push('    P/E: <0(losses)=-8  <10=+10  <15=+7  <20=+4  <25=+1  <35=-2  <50=-5  >=50=-8');
    lines.push('    P/B: <0(neg book)=-5  <1=+10  <2=+6  <3=+3  <5=0  <10=-3  >=10=-6');
    lines.push('  Liquidity (15%): Current Ratio = Current Assets / Current Liabilities.');
    lines.push('    CR: >=2.5=+10  >=2.0=+8  >=1.5=+6  >=1.2=+3  >=1.0=0  >=0.8=-4  <0.8=-8');
    lines.push('  Efficiency (10%): Free Cash Flow Yield = (FCF / Market Cap) x 100.');
    lines.push('    FCFY: >10%=+10  >7%=+7  >5%=+5  >3%=+2  >0%=0  >-5%=-5  <=-5%=-8');
    lines.push('  Growth (10%): Average of Revenue Growth and Earnings Growth sub-scores.');
    lines.push('    RevGrowth: >30%=+10  >20%=+7  >10%=+5  >5%=+2  >0%=0  >-10%=-3  <=-10%=-7');
    lines.push('    EarnGrowth: >50%=+10  >25%=+7  >10%=+4  >0%=+1  >-20%=-3  <=-20%=-7');
    lines.push('  Sentiment (5%): Wall Street analyst consensus rating.');
    lines.push('    Strong Buy=+10  Buy=+5  Hold/Neutral=0  Underperform=-5  Sell=-8  Strong Sell=-10');
    lines.push('');
    lines.push('ALIGNMENT SCORE (-10 to +10): How well a stock matches your value preferences.');
    lines.push('Base score = 0. For each category you set:');
    lines.push('  Avoid + stock has tag: penalty = -2 x strength (1-5). At max strength a single Avoid = -10.');
    lines.push('  Prefer + stock has tag: bonus = +2 x strength (1-5). At max strength a single Prefer = +10.');
    lines.push('  Skip (neutral): no effect. Final score clamped to [-10, +10].');
    lines.push('');
    lines.push('COMBINED SCORE = (Fundamentals x 50%) + (Alignment x 50%)');
    lines.push('');
    
    // User preferences section
    lines.push('=== YOUR PREFERENCES ===');
    const allPrefKeys = [
      ...Object.entries(prefs.industry).map(([k, v]) => ({ k, ...v, group: 'Industry' })),
      ...Object.entries(prefs.esg).map(([k, v]) => ({ k, ...v, group: 'ESG' })),
    ];
    const activePrefsList = allPrefKeys.filter(p => p.stance !== 'neutral');
    if (activePrefsList.length === 0) {
      lines.push('No preferences set — all alignment scores are 0.');
    } else {
      activePrefsList.forEach(p => {
        lines.push(`  ${p.stance.toUpperCase()} ${p.k} (strength: ${p.weight}/5) → impact per match: ${p.stance === 'avoid' ? -2 * p.weight : +2 * p.weight}`);
      });
    }
    lines.push('');
    
    // Data header
    lines.push('=== STOCK DATA ===');
    const csvHeader = [
      'Ticker', 'Company', 'Sector', 'Type', 'Price', 'Change%',
      'P/E', 'P/B', 'P/S', 'EV', 'D/E', 'ROE%', 'ROA%', 'ROIC%', 'NetMargin%', 'GrossMargin%', 'OpMargin%',
      'CurrentRatio', 'QuickRatio', 'FCF', 'MarketCap', 'RevGrowth%', 'EarnGrowth%',
      'DivYield%', 'DPS', 'PayoutRatio%', '52W_High', '52W_Low', 'Beta', 'EPS', 'Rev/Share', 'BookValue', 'AvgVolume_M',
      'Consensus', 'Tags', 'ESG_Tags',
      'Prof_SubScore', 'Lever_SubScore', 'Valuation_SubScore', 'Liquid_SubScore', 'Effic_SubScore', 'Growth_SubScore', 'Sent_SubScore',
      'FUNDAMENTALS', 'ALIGNMENT', 'COMBINED',
      'Alignment_Detail'
    ].join(',');
    lines.push(csvHeader);
    
    // Data rows
    filtered.forEach(({ s, sc }) => {
      const m = s.metrics;
      const fmt = (v: number | null, mult = 1) => v !== null ? (v * mult).toFixed(2) : 'N/A';
      const fmtBig = (v: number | null) => v !== null ? v.toFixed(0) : 'N/A';
      
      // Alignment detail string
      const alignDetails: string[] = [];
      sc.alignBreakdown.flags.forEach(f => alignDetails.push(`${f.cat}: ${f.impact.toFixed(1)} (avoid w=${f.weight})`));
      sc.alignBreakdown.positives.forEach(p => alignDetails.push(`${p.cat}: +${p.impact.toFixed(1)} (prefer w=${p.weight})`));
      
      const row = [
        s.ticker,
        `"${s.company}"`,
        s.sector,
        s.type,
        s.price.toFixed(2),
        s.change.toFixed(2),
        fmt(m.peRatio),
        fmt(m.pbRatio),
        fmt(m.psRatio),
        fmtBig(m.enterpriseValue),
        fmt(m.debtEquity),
        fmt(m.roe, 100),
        fmt(m.roa, 100),
        fmt(m.roic, 100),
        fmt(m.profitMargin, 100),
        fmt(m.grossMargin, 100),
        fmt(m.operatingMargin, 100),
        fmt(m.currentRatio),
        fmt(m.quickRatio),
        fmtBig(m.freeCashFlow),
        fmtBig(m.marketCap),
        fmt(m.revenueGrowth, 100),
        fmt(m.earningsGrowth, 100),
        fmt(m.dividendYield, 100),
        m.dividendPerShare !== null ? m.dividendPerShare.toFixed(2) : 'N/A',
        fmt(m.payoutRatio, 100),
        m.week52High !== null ? m.week52High.toFixed(2) : 'N/A',
        m.week52Low !== null ? m.week52Low.toFixed(2) : 'N/A',
        m.beta !== null ? m.beta.toFixed(2) : 'N/A',
        m.epsTTM !== null ? m.epsTTM.toFixed(2) : 'N/A',
        m.revenuePerShare !== null ? m.revenuePerShare.toFixed(2) : 'N/A',
        m.bookValue !== null ? m.bookValue.toFixed(2) : 'N/A',
        m.tenDayAvgVolume !== null ? m.tenDayAvgVolume.toFixed(2) : 'N/A',
        s.consensus,
        `"${s.tags.join('; ')}"`,
        `"${s.esgTags.join('; ')}"`,
        sc.fundBreakdown.profitability.toFixed(1),
        sc.fundBreakdown.leverage.toFixed(1),
        sc.fundBreakdown.valuation.toFixed(1),
        sc.fundBreakdown.liquidity.toFixed(1),
        sc.fundBreakdown.efficiency.toFixed(1),
        sc.fundBreakdown.growth.toFixed(1),
        sc.fundBreakdown.sentiment.toFixed(1),
        sc.fund.toFixed(1),
        sc.align.toFixed(1),
        sc.combined.toFixed(1),
        `"${alignDetails.join('; ') || 'No active preferences match'}"`,
      ].join(',');
      lines.push(row);
    });
    
    lines.push('');
    lines.push('=== DATA AUDIT ===');
    lines.push('');
    lines.push('DATA SOURCE: Finnhub.io free-tier API (https://finnhub.io)');
    lines.push('QUOTE ENDPOINT: /api/v1/quote — returns real-time price (c), change (d), change% (dp)');
    lines.push('METRICS ENDPOINT: /api/v1/stock/metric?metric=all — returns 117+ fundamental data points');
    lines.push('');
    lines.push('FIELD MAPPING (Finnhub API field → Our column):');
    lines.push('  peBasicExclExtraTTM (fallback: peTTM) → P/E — trailing 12-month price-to-earnings, excluding extraordinary items');
    lines.push('  pbQuarterly (fallback: pbAnnual) → P/B — price-to-book ratio from most recent quarter');
    lines.push('  psTTM → P/S — price-to-sales ratio trailing 12 months');
    lines.push('  enterpriseValue → EV — enterprise value (market cap + debt - cash), in millions from Finnhub × 1e6');
    lines.push('  totalDebt/totalEquityQuarterly (fallback: annual) → D/E — total debt divided by total shareholder equity');
    lines.push('  roeTTM → ROE% — return on equity trailing 12 months. Finnhub returns as % (e.g. 25.5), we divide by 100');
    lines.push('  roaTTM → ROA% — return on assets trailing 12 months. Finnhub returns as %, we divide by 100');
    lines.push('  roicTTM → ROIC% — return on invested capital trailing 12 months. Finnhub returns as %, we divide by 100');
    lines.push('  netProfitMarginTTM → NetMargin% — net profit margin. Finnhub returns as %, we divide by 100');
    lines.push('  grossMarginTTM → GrossMargin% — gross margin. Finnhub returns as %, we divide by 100');
    lines.push('  operatingMarginTTM → OpMargin% — operating margin. Finnhub returns as %, we divide by 100');
    lines.push('  currentRatioQuarterly (fallback: annual) → CurrentRatio — current assets / current liabilities');
    lines.push('  quickRatioQuarterly (fallback: annual) → QuickRatio — (cash + receivables) / current liabilities');
    lines.push('  freeCashFlowTTM → FCF — free cash flow in absolute currency (USD), trailing 12 months');
    lines.push('  marketCapitalization → MarketCap — Finnhub returns in MILLIONS, we multiply by 1,000,000');
    lines.push('  revenueGrowthQuarterlyYoy → RevGrowth% — quarterly year-over-year. Finnhub returns as %, we divide by 100');
    lines.push('  epsGrowthTTMYoy → EarnGrowth% — EPS growth trailing 12 months YoY. Finnhub returns as %, we divide by 100');
    lines.push('  dividendYieldIndicatedAnnual → DivYield% — indicated annual dividend yield. Finnhub returns as %, we divide by 100');
    lines.push('  dividendPerShareAnnual → DPS — annual dividend per share in USD');
    lines.push('  payoutRatioTTM → PayoutRatio% — dividends / net income. Finnhub returns as %, we divide by 100');
    lines.push('  52WeekHigh / 52WeekLow → 52W_High / 52W_Low — highest and lowest price in past 52 weeks');
    lines.push('  beta → Beta — stock volatility relative to S&P 500. 1.0 = market average');
    lines.push('  epsBasicExclExtraItemsTTM → EPS — earnings per share trailing 12 months');
    lines.push('  revenuePerShareTTM → Rev/Share — annual revenue per share');
    lines.push('  bookValuePerShareQuarterly → BookValue — total assets minus liabilities, per share');
    lines.push('  10DayAverageTradingVolume → AvgVolume_M — 10-day average daily trading volume in millions of shares');
    lines.push('');
    lines.push('ACCURACY NOTES:');
    lines.push('  - Prices are real-time during market hours, last close after hours/weekends');
    lines.push('  - Fundamental metrics update quarterly as companies file earnings (10-Q/10-K)');
    lines.push('  - TTM (Trailing Twelve Months) calculations use the last 4 quarters of data');
    lines.push('  - D/E ratio: A negative value means shareholder equity is negative (liabilities > assets = severe distress)');
    lines.push('  - Negative P/E means the company is unprofitable (negative earnings)');
    lines.push('  - Negative P/B means negative book value (equity < 0)');
    lines.push('  - N/A values mean Finnhub does not have this data point for this stock (common for newer/smaller companies and ETFs)');
    lines.push('  - ETF metrics are for the fund itself, not a weighted average of holdings');
    lines.push('  - Consensus ratings are sourced from Wall Street analyst coverage aggregated by Finnhub');
    lines.push('');
    lines.push('EXPERT REVIEW NOTES (limitations a veteran investor should know):');
    lines.push('  1. SECTOR-AGNOSTIC THRESHOLDS: All scoring thresholds are cross-sector. Banks naturally carry D/E > 5');
    lines.push('     (deposits are liabilities), utilities D/E 1-2, so Financial sector stocks will systematically');
    lines.push('     score lower on Leverage. Tech stocks often have P/E > 30 which is normal for growth.');
    lines.push('  2. ROE INFLATION: Companies with near-zero or negative equity (from buybacks) show extreme ROE.');
    lines.push('     AAPL has ~147% ROE not because of exceptional profits but because equity is minimal.');
    lines.push('  3. GROWTH ARTIFACTS: Earnings growth can be extreme when recovering from a loss year');
    lines.push('     (e.g. going from -$1 to +$0.10 EPS = "110% growth"). The +10 cap limits this.');
    lines.push('  4. MISSING DATA BIAS: Sub-scores default to 0 when data is missing. A stock with only');
    lines.push('     Sentiment data (Buy=+5) gets Fundamentals=0.25, which looks neutral but is mostly unknown.');
    lines.push('     The Data Coverage indicator (shown in app) helps flag low-confidence scores.');
    lines.push('  5. POINT-IN-TIME: All metrics are TTM snapshots. They do not capture momentum, forward');
    lines.push('     guidance, management quality, competitive moats, or macro conditions.');
    lines.push('  6. VALUE TRAPS: Low P/E does not always mean undervalued. Declining businesses often');
    lines.push('     have low P/E before earnings collapse further (the "value trap").');
    lines.push('');
    lines.push('VERIFICATION: To manually verify any value, visit:');
    lines.push('  Yahoo Finance: https://finance.yahoo.com/quote/{TICKER}');
    lines.push('  Finnhub direct: https://finnhub.io/api/v1/stock/metric?symbol={TICKER}&metric=all&token=YOUR_KEY');
    lines.push('  SEC filings: https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&company={TICKER}');
    lines.push('');
    lines.push('SCORING VERIFICATION EXAMPLE:');
    // Pick first stock with data for a concrete example
    const example = filtered.find(({ s }) => s.metrics.roe !== null);
    if (example) {
      const ex = example.s;
      const exm = ex.metrics;
      const exsc = example.sc;
      lines.push(`  Stock: ${ex.ticker} (${ex.company})`);
      if (exm.roe !== null) lines.push(`  ROE = ${(exm.roe * 100).toFixed(1)}% → threshold >20%=+10, >15%=+7, >10%=+4, >5%=+1, >0%=-2, <=0%=-7`);
      if (exm.debtEquity !== null) lines.push(`  D/E = ${exm.debtEquity.toFixed(2)} → threshold <0.3=+10, <0.5=+7, <0.8=+4, <1.0=+2, <1.5=0, <2.0=-3, <3.0=-6, >=3.0=-10`);
      if (exm.peRatio !== null) lines.push(`  P/E = ${exm.peRatio.toFixed(1)} → threshold <10=+10, <15=+7, <20=+4, <25=+1, <35=-2, <50=-5, >=50=-8`);
      lines.push(`  Profitability sub-score = ${exsc.fundBreakdown.profitability.toFixed(1)}`);
      lines.push(`  Leverage sub-score = ${exsc.fundBreakdown.leverage.toFixed(1)}`);
      lines.push(`  Final Fundamentals = (${exsc.fundBreakdown.profitability.toFixed(1)}×0.25) + (${exsc.fundBreakdown.leverage.toFixed(1)}×0.20) + (${exsc.fundBreakdown.valuation.toFixed(1)}×0.15) + (${exsc.fundBreakdown.liquidity.toFixed(1)}×0.15) + (${exsc.fundBreakdown.efficiency.toFixed(1)}×0.10) + (${exsc.fundBreakdown.growth.toFixed(1)}×0.10) + (${exsc.fundBreakdown.sentiment.toFixed(1)}×0.05) = ${exsc.fund.toFixed(1)}`);
    }
    
    lines.push('');
    lines.push('=== NOTES ===');
    lines.push('N/A = Data not available from API. Sub-scores with N/A inputs default to 0.');
    lines.push('Tags are based on publicly known industry classifications, not audited ESG data.');
    lines.push('This is an educational screening tool and not investment advice.');
    
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `ethicalinvest-workup-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
  };

  if (loading) return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="w-12 h-12 text-emerald-500 animate-spin mx-auto mb-4" />
        <p className="text-zinc-400">Loading live market data...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-white font-['Inter',system-ui,sans-serif]">
      {selected && <Detail s={selected.s} sc={selected.sc} onClose={() => setSelected(null)} />}
      <header className="sticky top-0 z-40 bg-black/80 backdrop-blur-xl border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3"><div className="p-2 bg-emerald-500/10 rounded-xl"><Leaf className="w-6 h-6 text-emerald-500" /></div><div><h1 className="text-xl font-semibold">EthicalInvest</h1><p className="text-xs text-zinc-500">{loading ? '🟡 Loading prices...' : metricsProgress < 100 ? `🟡 Loading data: ${metricsProgress}%` : liveDataAvailable ? '🟢 Live Data' : '🟡 Cached'}</p></div></div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowHowItWorks(!showHowItWorks)} className={`p-2.5 rounded-lg flex items-center gap-1.5 text-sm ${showHowItWorks ? 'bg-blue-500/20 text-blue-400' : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'}`} title="How scores work"><HelpCircle className="w-5 h-5" /><span className="hidden sm:inline">How It Works</span></button>
              <button onClick={exportCSV} className="p-2.5 bg-zinc-900 text-zinc-400 rounded-lg hover:text-white hover:bg-zinc-800" title="Download CSV"><ExternalLink className="w-5 h-5" /></button>
              <button onClick={() => setShowBrokerages(!showBrokerages)} className={`p-2.5 rounded-lg text-sm hidden sm:flex items-center gap-1.5 ${showBrokerages ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'}`} title="Where to buy"><TrendingUp className="w-5 h-5" /><span>Brokerages</span></button>
              <button onClick={() => setShowPortfolio(!showPortfolio)} className={`p-2.5 rounded-lg text-sm hidden sm:flex items-center gap-1.5 ${showPortfolio ? 'bg-purple-500/20 text-purple-400' : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'}`} title="Analyze your portfolio"><Briefcase className="w-5 h-5" /><span className="hidden lg:inline">My Portfolio</span></button>
              <button onClick={() => setShowSupport(!showSupport)} className={`p-2.5 rounded-lg ${showSupport ? 'bg-pink-500/20 text-pink-400' : 'bg-zinc-900 text-zinc-400 hover:text-pink-400 hover:bg-zinc-800'}`} title="Support this tool"><Heart className="w-5 h-5" /></button>
              <button onClick={loadData} className="p-2.5 bg-zinc-900 text-zinc-400 rounded-lg hover:text-white hover:bg-zinc-800" title="Refresh data"><RefreshCw className="w-5 h-5" /></button>
              <button onClick={onEdit} className="px-3 py-2 bg-zinc-900 text-zinc-400 text-sm rounded-lg hover:text-white hover:bg-zinc-800 flex items-center gap-2"><SlidersHorizontal className="w-4 h-4" />Edit Values</button>
            </div>
          </div>
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" /><input type="text" value={search.startsWith('_tag:') || search.startsWith('_pol:') ? '' : search} onChange={e => setSearch(e.target.value)} placeholder={search === '_tag:weapons' ? 'Filtering: Defense/Weapons stocks' : search === '_pol:dem' ? 'Filtering: Democrat-leaning donors (>55%)' : search === '_pol:rep' ? 'Filtering: Republican-leaning donors (>55%)' : 'Search stocks, companies, sectors, or industries...'} className="w-full pl-10 pr-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-700" />{search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-4 h-4 text-zinc-500" /></button>}</div>
        </div>
      </header>
      <div className="bg-zinc-900/30 border-b border-zinc-800/50">
        <div className="max-w-7xl mx-auto px-4 py-3">
          {/* Stats row */}
          <div className="flex items-center justify-between flex-wrap gap-3 mb-3">
            <div className="flex items-center gap-4 text-sm">
              <span className="text-zinc-500">{filtered.length} results</span>
              {anyPrefsSet ? (
                <>
                  <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-500" /><span className="text-emerald-400">{stats.aligned} aligned</span></span>
                  <span className="flex items-center gap-1.5"><ShieldAlert className="w-4 h-4 text-red-500" /><span className="text-red-400">{stats.flagged} flagged</span></span>
                </>
              ) : (
                <span className="text-zinc-500 italic text-xs">Set preferences to see alignment scores</span>
              )}
              {lastUpdate && <span className="text-zinc-600 text-xs hidden sm:inline">Updated {lastUpdate.toLocaleTimeString()}</span>}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-zinc-900 rounded-lg p-1">{(['combined', 'fund', 'align'] as const).map(x => (<button key={x} onClick={() => setSortBy(x)} className={`px-2 py-1 rounded text-xs ${sortBy === x ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-white'}`}>{x === 'combined' ? 'Combined' : x === 'fund' ? 'Fund.' : 'Align.'}</button>))}</div>
              <div className="flex items-center bg-zinc-900 rounded-lg p-1"><button onClick={() => setMode('grid')} className={`p-1.5 rounded ${mode === 'grid' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}><Grid3X3 className="w-4 h-4" /></button><button onClick={() => setMode('list')} className={`p-1.5 rounded ${mode === 'list' ? 'bg-zinc-800 text-white' : 'text-zinc-500'}`}><List className="w-4 h-4" /></button></div>
            </div>
          </div>
          {/* Sector filter pills */}
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'All', value: 'all', type: 'all' as const, info: '' },
              { label: '📊 ETFs', value: 'all', type: 'etf' as const, info: 'Exchange-Traded Funds — baskets of stocks you buy as one ticker. Great for instant diversification. Lower risk than individual stocks but also lower reward.' },
              { label: '💻 Tech', value: 'Technology', type: 'all' as const, info: 'Technology companies — software, semiconductors, cloud, AI, e-commerce. Typically high growth, high P/E ratios. Includes Apple, NVIDIA, Microsoft, etc.' },
              { label: '🏥 Healthcare', value: 'Healthcare', type: 'all' as const, info: 'Pharma, biotech, medical devices, health insurance. Defensive sector — people need healthcare regardless of economy. Note: many pharma companies do animal testing.' },
              { label: '💰 Financial', value: 'Financial', type: 'all' as const, info: 'Banks, insurance, asset managers, brokerages. D/E ratios are naturally very high (deposits = liabilities) so leverage scores will look worse than they really are.' },
              { label: '⚡ Energy', value: 'Energy', type: 'all' as const, info: 'Oil, gas, solar, and renewable energy companies. Includes both fossil fuel giants (ExxonMobil, Chevron) and clean energy players (First Solar, NextEra).' },
              { label: '🛒 Consumer', value: '_consumer', type: 'all' as const, info: 'Consumer Staples (essentials — Coca-Cola, P&G, Walmart) and Consumer Discretionary (wants — Nike, Amazon, Tesla). Staples are defensive; discretionary is cyclical.' },
              { label: '🏭 Industrials', value: 'Industrials', type: 'all' as const, info: 'Manufacturing, aerospace, construction, transportation. Includes both defense contractors (Lockheed, Raytheon) and civilian industrials (Caterpillar, UPS, Honeywell).' },
              { label: '🔫 Defense', value: '_defense', type: 'all' as const, info: 'Military and defense contractors — companies that derive significant revenue from weapons, military equipment, and government defense contracts. Lockheed Martin, RTX, Northrop Grumman, etc.' },
              { label: '📡 Telecom', value: 'Communication Services', type: 'all' as const, info: 'Telecommunications and media companies. Includes carriers (AT&T, Verizon, T-Mobile) and media/entertainment (Disney, Netflix, Comcast).' },
              { label: '🏠 Real Estate', value: 'Real Estate', type: 'all' as const, info: 'REITs (Real Estate Investment Trusts) that own property — data centers, cell towers, malls, apartments. Required to distribute 90% of taxable income as dividends.' },
              { label: '🔌 Utilities', value: 'Utilities', type: 'all' as const, info: 'Electric, water, and gas utilities. Very stable, high dividends, low growth. Defensive sector that does well in recessions. Often carries high debt (capital-intensive).' },
              { label: '🚗 Auto', value: 'Automotive', type: 'all' as const, info: 'Traditional automakers (Ford, GM) and EV companies (Tesla, Rivian). Cyclical sector — sales drop in recessions. EV makers are high-growth but often unprofitable.' },
              { label: '🔵 Dem Donors', value: '_polDem', type: 'all' as const, info: 'Filter to show companies whose PAC + employee contributions lean Democratic (>55% to Democrats). Data from OpenSecrets.org, 2023-2024 FEC filings. Tech companies tend to lean heavily Democratic via employee donations.' },
              { label: '🔴 Rep Donors', value: '_polRep', type: 'all' as const, info: 'Filter to show companies whose PAC + employee contributions lean Republican (>55% to Republicans). Data from OpenSecrets.org, 2023-2024 FEC filings. Energy, defense, and some financial companies tend to lean Republican.' },
            ].map(f => {
              // Multi-select: sector pills toggle in array; special pills (etf/defense/political) are exclusive
              const isSectorPill = !['all', '_defense', '_polDem', '_polRep'].includes(f.value) && f.type === 'all';
              const isActive = f.value === '_consumer' ? sectors.includes('_consumer')
                : f.value === '_defense' ? search === '_tag:weapons'
                : f.value === '_polDem' ? search === '_pol:dem'
                : f.value === '_polRep' ? search === '_pol:rep'
                : f.type === 'etf' ? typeFilter === 'etf'
                : isSectorPill ? sectors.includes(f.value)
                : false;
              const isAllActive = f.value === 'all' && f.type === 'all' && sectors.length === 0 && typeFilter === 'all' && !search;
              const active = f.value === 'all' && f.type === 'all' ? isAllActive : isActive;
              return (
                <span key={f.label} className="relative inline-flex items-center">
                  <button onClick={() => {
                    if (f.value === 'all' && f.type === 'all') { setSectors([]); setTypeFilter('all'); setSearch(''); }
                    else if (f.type === 'etf') { setSectors([]); setTypeFilter(typeFilter === 'etf' ? 'all' : 'etf'); setSearch(''); }
                    else if (f.value === '_defense') { setSectors([]); setTypeFilter('all'); setSearch(search === '_tag:weapons' ? '' : '_tag:weapons'); }
                    else if (f.value === '_polDem') { setSectors([]); setTypeFilter('all'); setSearch(search === '_pol:dem' ? '' : '_pol:dem'); }
                    else if (f.value === '_polRep') { setSectors([]); setTypeFilter('all'); setSearch(search === '_pol:rep' ? '' : '_pol:rep'); }
                    else if (isSectorPill) {
                      // Multi-select toggle
                      const key = f.value === '_consumer' ? '_consumer' : f.value;
                      setSectors(prev => prev.includes(key) ? prev.filter(s => s !== key) : [...prev, key]);
                      setTypeFilter('all'); setSearch('');
                    }
                  }} className={`px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${f.info ? 'rounded-l-full' : 'rounded-full'} ${active ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-500/30' : 'bg-zinc-800/50 text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}>
                    {f.label}
                  </button>
                  {f.info && <SectorInfo id={f.label} text={f.info} active={active} openId={openPillInfo} setOpenId={setOpenPillInfo} />}
                </span>
              );
            })}
            <button onClick={exportCSV} className="px-3 py-1.5 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition-all flex items-center gap-1.5 ml-auto ring-1 ring-blue-500/20">
              <ExternalLink className="w-3 h-3" />Download CSV
            </button>
          </div>
        </div>
      </div>
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* How Scores Work panel */}
        {showHowItWorks && (
          <div className="mb-6 bg-zinc-900/80 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-zinc-800">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold flex items-center gap-2"><HelpCircle className="w-5 h-5 text-blue-400" />How Scores Are Calculated</h2>
                <button onClick={() => setShowHowItWorks(false)} className="p-1 hover:bg-zinc-800 rounded-lg"><X className="w-4 h-4 text-zinc-500" /></button>
              </div>
            </div>
            <div className="p-5 space-y-6 text-sm text-zinc-400">
              {/* Fundamentals */}
              <div>
                <h3 className="text-white font-medium mb-2 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-blue-400" />Fundamentals Score (-10 to +10)</h3>
                <p className="mb-3">Measures a company's financial health using 7 weighted categories. Each sub-score ranges from roughly -10 to +10 based on how the metric compares to typical thresholds.</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {[
                    { n: 'Profitability', w: '25%', d: 'ROE (return on equity), ROA (return on assets), and net profit margin. Higher = more efficiently turns revenue into profit.' },
                    { n: 'Leverage', w: '20%', d: 'Debt-to-Equity ratio. D/E < 0.5 is great (+5), D/E > 2 is risky (-5). Negative equity = severe distress (-8).' },
                    { n: 'Valuation', w: '15%', d: 'P/E (price vs earnings) and P/B (price vs book value). Lower ratios may mean the stock is cheaper, though context matters.' },
                    { n: 'Liquidity', w: '15%', d: 'Current Ratio = current assets ÷ current liabilities. Above 1.5 means the company can comfortably pay short-term bills.' },
                    { n: 'Efficiency', w: '10%', d: 'Free Cash Flow yield = FCF ÷ Market Cap. Positive cash flow means real money, not just paper profits.' },
                    { n: 'Growth', w: '10%', d: 'Revenue and earnings growth year-over-year. Above 15% is strong growth; declining is a red flag.' },
                    { n: 'Sentiment', w: '5%', d: 'Wall Street analyst consensus. "Strong Buy" = +5, "Hold" = 0, "Sell" = -5.' },
                  ].map(c => (
                    <div key={c.n} className="bg-zinc-800/50 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-1"><span className="text-white text-xs font-medium">{c.n}</span><span className="text-[10px] text-blue-400 font-mono">{c.w}</span></div>
                      <p className="text-xs text-zinc-500 leading-relaxed">{c.d}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 bg-zinc-800/30 rounded-lg p-3 font-mono text-xs text-zinc-500">
                  <span className="text-blue-400">Final</span> = (Profitability × 0.25) + (Leverage × 0.20) + (Valuation × 0.15) + (Liquidity × 0.15) + (Efficiency × 0.10) + (Growth × 0.10) + (Sentiment × 0.05)
                </div>
              </div>

              {/* Alignment */}
              <div>
                <h3 className="text-white font-medium mb-2 flex items-center gap-2"><Scale className="w-4 h-4 text-emerald-400" />Alignment Score (-10 to +10)</h3>
                <p className="mb-3">Measures how well a stock matches <em>your</em> values. Starts at 0 (neutral) and moves based on your preferences.</p>
                <div className="bg-zinc-800/50 rounded-lg p-3 space-y-2">
                  <div className="flex items-start gap-2"><span className="text-red-400 font-mono text-xs w-20 shrink-0">Avoid</span><span className="text-xs">If a stock has a tag you marked "Avoid", it gets a penalty of <span className="text-red-400 font-mono">-2 × strength</span>. At max strength (5), that's -10.</span></div>
                  <div className="flex items-start gap-2"><span className="text-emerald-400 font-mono text-xs w-20 shrink-0">Prefer</span><span className="text-xs">If a stock has a tag you marked "Prefer", it gets a bonus of <span className="text-emerald-400 font-mono">+2 × strength</span>. At max strength (5), that's +10.</span></div>
                  <div className="flex items-start gap-2"><span className="text-zinc-500 font-mono text-xs w-20 shrink-0">Skip</span><span className="text-xs">No effect on score. The category is completely ignored.</span></div>
                </div>
                <div className="mt-3 bg-zinc-800/30 rounded-lg p-3 font-mono text-xs text-zinc-500">
                  <span className="text-emerald-400">Final</span> = sum of all (±2 × strength) for matching tags, clamped to [-10, +10]
                </div>
              </div>

              {/* Combined */}
              <div>
                <h3 className="text-white font-medium mb-2 flex items-center gap-2"><Sparkles className="w-4 h-4 text-amber-400" />Combined Score (-10 to +10)</h3>
                <p className="mb-2">A simple 50/50 average of Fundamentals and Alignment. This is the default sort order.</p>
                <div className="bg-zinc-800/30 rounded-lg p-3 font-mono text-xs text-zinc-500">
                  <span className="text-amber-400">Combined</span> = (Fundamentals × 50%) + (Alignment × 50%)
                </div>
              </div>

              {/* Color Scale */}
              <div>
                <h3 className="text-white font-medium mb-2">Color Scale</h3>
                <div className="flex gap-1 text-xs">
                  {[
                    { range: '-10 to -5', color: '#ef4444', label: 'Poor' },
                    { range: '-5 to -1', color: '#f97316', label: 'Below Avg' },
                    { range: '-1 to +1', color: '#a1a1aa', label: 'Neutral' },
                    { range: '+1 to +5', color: '#22c55e', label: 'Above Avg' },
                    { range: '+5 to +10', color: '#10b981', label: 'Strong' },
                  ].map(c => (
                    <div key={c.range} className="flex-1 text-center">
                      <div className="h-3 rounded-full mb-1" style={{ backgroundColor: c.color, opacity: 0.6 }} />
                      <div className="text-zinc-500">{c.label}</div>
                      <div className="text-zinc-600 text-[10px]">{c.range}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Limitations & Expert Notes */}
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
                <h3 className="text-amber-400 font-medium text-xs mb-2">⚠ Limitations (What a Veteran Investor Would Tell You)</h3>
                <ul className="text-xs text-zinc-500 leading-relaxed space-y-1.5">
                  <li><span className="text-amber-400/80">Sector-agnostic:</span> All scoring thresholds are one-size-fits-all. Banks naturally carry D/E &gt; 5 (deposits are liabilities), so Financial stocks systematically score low on Leverage. Tech P/E &gt; 30 is normal for growth.</li>
                  <li><span className="text-amber-400/80">ROE inflation:</span> Companies with near-zero equity from buybacks (e.g. Apple) show extreme ROE (~147%) that overstates profitability quality.</li>
                  <li><span className="text-amber-400/80">Missing data = zero, not unknown:</span> When metrics are unavailable, sub-scores default to 0. The green dots under "Fund." show how many of 7 possible data points are present.</li>
                  <li><span className="text-amber-400/80">Point-in-time only:</span> TTM snapshots. Does not capture momentum, forward guidance, management quality, competitive moats, or macro conditions.</li>
                  <li><span className="text-amber-400/80">Value traps:</span> Low P/E doesn't always = undervalued. Declining businesses often have low P/E before earnings collapse further.</li>
                  <li><span className="text-amber-400/80">Not ESG-audited:</span> Ethical tags are based on publicly known industry classifications, not third-party ESG audits. Always do your own due diligence.</li>
                </ul>
              </div>
            </div>
          </div>
        )}
        {/* Brokerages Panel */}
        {showBrokerages && (
          <div className="mb-6 bg-zinc-900/80 border border-zinc-800 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2"><TrendingUp className="w-5 h-5 text-emerald-400" />Ready to Invest?</h2>
              <button onClick={() => setShowBrokerages(false)} className="p-1 hover:bg-zinc-800 rounded-lg"><X className="w-4 h-4 text-zinc-500" /></button>
            </div>
            <p className="text-sm text-zinc-400 mb-4">All offer $0 commission on US stocks & ETFs. Using these links supports EthicalInvest — it costs you nothing extra and keeps this tool free & awesome. 🙏</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {BROKERAGES.map(b => (
                <a key={b.n} href={`${b.u}?${AFFILIATE_UTM}`} target="_blank" rel="noopener noreferrer"
                  onClick={() => { try { (window as any).gtag?.('event', 'brokerage_click', { broker: b.n }); } catch {} }}
                  className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${b.highlight ? 'bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20' : 'bg-zinc-800/50 hover:bg-zinc-800'}`}>
                  <ExternalLink className={`w-4 h-4 mt-0.5 shrink-0 ${b.highlight ? 'text-emerald-400' : 'text-zinc-500'}`} />
                  <div>
                    <div className="flex items-center gap-2"><span className="text-sm font-medium text-white">{b.n}</span><span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${b.highlight ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-700 text-zinc-400'}`}>{b.tag}</span></div>
                    <div className="text-xs text-zinc-500 mt-0.5">{b.d}</div>
                  </div>
                </a>
              ))}
            </div>
            <p className="text-[10px] text-zinc-500 mt-3 text-center">🎉 These are affiliate links — you get the same deal, and we get a small kickback to keep building EthicalInvest. Win-win!</p>
          </div>
        )}
        {/* Preset Banner */}
        {presetName && (
          <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Pre-loaded with <strong>{presetName}</strong> values. <button onClick={onEdit} className="underline hover:text-emerald-300">Customize your preferences</button></span>
            </div>
          </div>
        )}
        {/* Support Panel */}
        {showSupport && (
          <div className="mb-6 bg-zinc-900/80 border border-pink-500/20 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold flex items-center gap-2"><Heart className="w-5 h-5 text-pink-400" />Support EthicalInvest</h2>
              <button onClick={() => setShowSupport(false)} className="p-1 hover:bg-zinc-800 rounded-lg"><X className="w-4 h-4 text-zinc-500" /></button>
            </div>
            <p className="text-sm text-zinc-400 mb-4">This tool is free to use. If it helped you, consider supporting development so we can add more stocks, real-time alerts, and deeper ESG data.</p>
            <div className="grid sm:grid-cols-3 gap-3">
              <a href={SUPPORT_LINKS.buyMeACoffee} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl hover:bg-amber-500/20 transition-colors">
                <span className="text-2xl">☕</span>
                <span className="text-sm font-medium text-amber-400">Buy Me a Coffee</span>
                <span className="text-xs text-zinc-500">One-time $3-5</span>
              </a>
              <a href={SUPPORT_LINKS.venmo} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl hover:bg-blue-500/20 transition-colors">
                <span className="text-2xl">💸</span>
                <span className="text-sm font-medium text-blue-400">Venmo</span>
                <span className="text-xs text-zinc-500">Any amount</span>
              </a>
              <a href={SUPPORT_LINKS.paypal} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 p-4 bg-zinc-800/50 border border-zinc-700 rounded-xl hover:bg-zinc-800 transition-colors">
                <span className="text-2xl">💳</span>
                <span className="text-sm font-medium text-zinc-300">PayPal</span>
                <span className="text-xs text-zinc-500">Any amount</span>
              </a>
            </div>
            <p className="text-xs text-zinc-600 mt-3 text-center">Or just open a brokerage account through our links — it's free and supports us too! 🙏</p>
          </div>
        )}
        {/* Portfolio Analyzer */}
        {showPortfolio && (
          <div className="mb-6 bg-zinc-900/80 border border-purple-500/20 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold flex items-center gap-2"><Briefcase className="w-5 h-5 text-purple-400" />Portfolio Analyzer {!isPremium && <span className="text-[10px] px-1.5 py-0.5 bg-purple-500/20 text-purple-400 rounded font-medium">PRO</span>}</h2>
              <button onClick={() => setShowPortfolio(false)} className="p-1 hover:bg-zinc-800 rounded-lg"><X className="w-4 h-4 text-zinc-500" /></button>
            </div>
            {!isPremium ? (
              <div className="text-center py-8">
                <Briefcase className="w-12 h-12 text-purple-400/30 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Unlock Portfolio Analyzer</h3>
                <p className="text-sm text-zinc-400 mb-6 max-w-md mx-auto">Paste your tickers and instantly see your portfolio's Fundamentals and Alignment scores. One-time purchase.</p>
                <button onClick={unlockPremium} className="px-6 py-3 bg-purple-500 text-white rounded-xl text-sm font-semibold hover:bg-purple-400 transition-colors">Unlock for $0.99</button>
                <p className="text-[10px] text-zinc-600 mt-3">One-time purchase. No subscription.</p>
              </div>
            ) : (
              <>
            <p className="text-sm text-zinc-400 mb-4">Paste your stock tickers (comma-separated) to see your portfolio's alignment score.</p>
            <div className="flex gap-2 mb-4">
              <input type="text" value={portfolioInput} onChange={e => setPortfolioInput(e.target.value)} placeholder="AAPL, MSFT, GOOGL, XOM, BA..." className="flex-1 px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-zinc-500 text-sm focus:outline-none focus:border-purple-500" />
              <button onClick={() => {}} className="px-4 py-2 bg-purple-500 text-white rounded-lg text-sm font-medium hover:bg-purple-400 transition-colors">Analyze</button>
            </div>
            {portfolioInput && (() => {
              const tickers = portfolioInput.toUpperCase().split(/[,\s]+/).map(t => t.trim()).filter(Boolean);
              const matched = tickers.map(t => {
                const stock = stocks.find(s => s.ticker === t);
                if (!stock) return { ticker: t, found: false as const };
                const { score: fund } = calcFundamentals(stock.metrics, stock.consensus);
                const { score: align } = calcAlignment(stock.tags, stock.esgTags, prefs, stock.ticker, stock.holdings);
                return { ticker: t, found: true as const, stock, fund, align, combined: (fund + align) / 2 };
              });
              const found = matched.filter(m => m.found);
              const notFound = matched.filter(m => !m.found);
              const avgFund = found.length > 0 ? found.reduce((s, m) => s + (m.found ? m.fund : 0), 0) / found.length : 0;
              const avgAlign = found.length > 0 ? found.reduce((s, m) => s + (m.found ? m.align : 0), 0) / found.length : 0;
              const avgCombined = (avgFund + avgAlign) / 2;
              const color = (n: number) => n >= 5 ? '#22c55e' : n >= 2 ? '#84cc16' : n >= -2 ? '#eab308' : n >= -5 ? '#f97316' : '#ef4444';
              return (
                <div>
                  {found.length > 0 && (
                    <div className="mb-4">
                      <div className="grid grid-cols-3 gap-3 mb-3">
                        <div className="bg-zinc-800/50 rounded-lg p-3 text-center"><div className="text-xs text-zinc-500 mb-1">Avg Fundamentals</div><div className="text-xl font-bold" style={{ color: color(avgFund) }}>{avgFund > 0 ? '+' : ''}{avgFund.toFixed(1)}</div></div>
                        <div className="bg-zinc-800/50 rounded-lg p-3 text-center"><div className="text-xs text-zinc-500 mb-1">Avg Alignment</div><div className="text-xl font-bold" style={{ color: color(avgAlign) }}>{avgAlign > 0 ? '+' : ''}{avgAlign.toFixed(1)}</div></div>
                        <div className="bg-zinc-800/50 rounded-lg p-3 text-center"><div className="text-xs text-zinc-500 mb-1">Combined</div><div className="text-xl font-bold" style={{ color: color(avgCombined) }}>{avgCombined > 0 ? '+' : ''}{avgCombined.toFixed(1)}</div></div>
                      </div>
                      <div className="space-y-1">
                        {found.map(m => m.found && (
                          <div key={m.ticker} className="flex items-center justify-between bg-zinc-800/30 rounded-lg px-3 py-2">
                            <div className="flex items-center gap-2"><span className="font-mono text-sm font-medium">{m.ticker}</span><span className="text-xs text-zinc-500">{m.stock.company}</span></div>
                            <div className="flex items-center gap-3 text-sm">
                              <span style={{ color: color(m.fund) }}>{m.fund > 0 ? '+' : ''}{m.fund.toFixed(1)}</span>
                              <span style={{ color: color(m.align) }}>{m.align > 0 ? '+' : ''}{m.align.toFixed(1)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {notFound.length > 0 && (
                    <div className="text-xs text-zinc-500">Not in our database: {notFound.map(m => m.ticker).join(', ')}</div>
                  )}
                </div>
              );
            })()}
              </>
            )}
          </div>
        )}
        {!liveDataAvailable && !loading && (
          <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Using cached prices. Market may be closed or data unavailable — click refresh to retry.</span>
          </div>
        )}
        {!anyPrefsSet && (
          <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 text-sm flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>No ethical preferences set. All alignment scores are 0. <button onClick={onEdit} className="underline hover:text-blue-300">Set your values</button> to see personalized alignment.</span>
          </div>
        )}
        {mode === 'grid' ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(({ s, sc }) => (
              <button key={s.ticker} onClick={() => setSelected({ s, sc })} className="w-full text-left p-4 rounded-xl bg-zinc-900/50 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 transition-all">
                <div className="flex items-start justify-between mb-3"><div><div className="flex items-center gap-2"><span className="font-semibold text-lg">{s.ticker}</span>{s.type === 'etf' && <span className="text-[10px] px-1.5 py-0.5 bg-blue-500/20 text-blue-400 rounded font-medium">ETF</span>}{sc.align >= 5 && <ShieldCheck className="w-4 h-4 text-emerald-500" />}{sc.align < -2 && <ShieldAlert className="w-4 h-4 text-red-500" />}</div><p className="text-sm text-zinc-500 truncate max-w-[160px]">{s.company}</p></div></div>
                <div className="flex items-center gap-3 mb-3"><span className="text-lg font-medium">${s.price.toFixed(2)}</span><span className={`text-sm flex items-center gap-1 ${s.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{s.change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}{s.change >= 0 ? '+' : ''}{s.change.toFixed(2)}%</span></div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-zinc-800/50 rounded-lg p-2 text-center"><div className="text-[10px] text-zinc-500 uppercase tracking-wide mb-1"><Tip term="Fundamentals"><span>Fund.</span></Tip></div><div className="text-lg font-bold" style={{ color: color(sc.fund) }}>{sc.fund > 0 ? '+' : ''}{sc.fund.toFixed(1)}</div><div className="flex justify-center gap-0.5 mt-1">{Array.from({ length: sc.dataTotal }, (_, i) => <span key={i} className={`w-1 h-1 rounded-full ${i < sc.dataCount ? 'bg-emerald-500' : 'bg-zinc-700'}`} />)}</div></div>
                  <div className="bg-zinc-800/50 rounded-lg p-2 text-center"><div className="text-[10px] text-zinc-500 uppercase tracking-wide mb-1"><Tip term="Alignment"><span>Align.</span></Tip></div><div className="text-lg font-bold" style={{ color: color(sc.align) }}>{sc.align > 0 ? '+' : ''}{sc.align.toFixed(1)}</div></div>
                </div>
                <div className="mt-2 text-xs text-zinc-600 text-center">{s.sector}</div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(({ s, sc }) => (
              <button key={s.ticker} onClick={() => setSelected({ s, sc })} className="w-full text-left p-4 rounded-xl bg-zinc-900/30 border border-zinc-800/50 hover:bg-zinc-900 hover:border-zinc-700 transition-all">
                <div className="flex items-center gap-4">
                  <div className="flex gap-2 shrink-0">
                    <div className="w-12 h-12 rounded-lg flex flex-col items-center justify-center" style={{ backgroundColor: `${color(sc.fund)}15` }}><span className="text-[10px] text-zinc-500">Fund</span><span className="text-sm font-bold" style={{ color: color(sc.fund) }}>{sc.fund.toFixed(1)}</span></div>
                    <div className="w-12 h-12 rounded-lg flex flex-col items-center justify-center" style={{ backgroundColor: `${color(sc.align)}15` }}><span className="text-[10px] text-zinc-500">Align</span><span className="text-sm font-bold" style={{ color: color(sc.align) }}>{sc.align.toFixed(1)}</span></div>
                  </div>
                  <div className="flex-1 min-w-0"><div className="flex items-center gap-2"><span className="font-semibold">{s.ticker}</span>{sc.align >= 5 && <ShieldCheck className="w-4 h-4 text-emerald-500" />}{sc.align < -2 && <ShieldAlert className="w-4 h-4 text-red-500" />}<span className="text-zinc-600">•</span><span className="text-sm text-zinc-500 truncate">{s.company}</span></div><div className="text-sm text-zinc-600">{s.sector}</div></div>
                  <div className="text-right shrink-0"><div className="font-medium">${s.price.toFixed(2)}</div><div className={`text-sm ${s.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{s.change >= 0 ? '+' : ''}{s.change.toFixed(2)}%</div></div>
                  <ChevronRight className="w-5 h-5 text-zinc-600 shrink-0" />
                </div>
              </button>
            ))}
          </div>
        )}
        {filtered.length === 0 && <div className="text-center py-20"><Search className="w-12 h-12 text-zinc-700 mx-auto mb-4" /><h3 className="text-lg text-zinc-400">No stocks found</h3></div>}
      </main>
      <footer className="border-t border-zinc-800 mt-12"><div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-2"><span className="text-xs text-zinc-600">EthicalInvest © 2025 • Live data from Finnhub • Not financial advice</span><div className="flex items-center gap-4"><a href={SUPPORT_LINKS.buyMeACoffee} target="_blank" rel="noopener noreferrer" className="text-xs text-zinc-500 hover:text-pink-400 flex items-center gap-1"><Heart className="w-3 h-3" />Buy us a coffee</a><button onClick={() => setShowBrokerages(true)} className="text-xs text-zinc-500 hover:text-emerald-400">Open a brokerage → keep us free!</button></div></div></footer>
    </div>
  );
}

// ============================================================================
// DETAIL MODAL
// ============================================================================
function Detail({ s, sc, onClose }: { s: Stock; sc: Scores; onClose: () => void }) {
  const [detailedMetrics, setDetailedMetrics] = useState<KeyMetrics | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);

  useEffect(() => {
    fetchDetailedMetrics(s.ticker).then(m => {
      if (m) setDetailedMetrics(m);
      setLoadingMetrics(false);
    });
  }, [s.ticker]);

  const metrics = detailedMetrics || s.metrics;
  const color = (n: number) => n >= 5 ? '#22c55e' : n >= 2 ? '#84cc16' : n >= -2 ? '#eab308' : n >= -5 ? '#f97316' : '#ef4444';

  // FIX: Recalculate fundamentals when detailed metrics arrive so the modal
  // breakdown reflects the richer data, not the sparse initial data
  const displayScores = useMemo(() => {
    if (!detailedMetrics) return sc;
    const { score: fund, breakdown: fb, dataCount, dataTotal } = calcFundamentals(detailedMetrics, s.consensus);
    return {
      ...sc,
      fund,
      fundBreakdown: fb,
      dataCount,
      dataTotal,
      combined: Math.round((fund * 0.5 + sc.align * 0.5) * 10) / 10,
    };
  }, [detailedMetrics, sc, s.consensus]);

  // Escape key to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-start justify-center p-4 overflow-y-auto" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-2xl w-full my-8">
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-start justify-between"><div><div className="flex items-center gap-3 mb-1"><h2 className="text-2xl font-semibold">{s.ticker}</h2>{displayScores.align >= 5 && <ShieldCheck className="w-5 h-5 text-emerald-500" />}{displayScores.align < -2 && <ShieldAlert className="w-5 h-5 text-red-500" />}</div><p className="text-zinc-400">{s.company}</p><p className="text-sm text-zinc-600 mt-1">{s.sector} • {s.industry}</p></div><button onClick={onClose} className="p-2 hover:bg-zinc-800 rounded-lg"><X className="w-5 h-5 text-zinc-400" /></button></div>
          <div className="flex items-center gap-4 mt-4"><span className="text-3xl font-semibold">${s.price.toFixed(2)}</span><span className={`px-3 py-1 rounded-lg text-sm font-medium flex items-center gap-1 ${s.change >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>{s.change >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}{s.change >= 0 ? '+' : ''}{s.change.toFixed(2)}%</span></div>
        </div>
        <div className="p-6 border-b border-zinc-800">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-zinc-800/30 rounded-xl p-4"><div className="flex items-center gap-2 mb-3"><BarChart3 className="w-5 h-5 text-blue-400" /><span className="font-medium"><Tip term="Fundamentals" /></span></div><div className="text-4xl font-bold mb-2" style={{ color: color(displayScores.fund) }}>{displayScores.fund > 0 ? '+' : ''}{displayScores.fund.toFixed(1)}</div><p className="text-xs text-zinc-500">Data: {displayScores.dataCount}/{displayScores.dataTotal} metrics</p><div className="h-1 bg-zinc-700 rounded-full mt-1 overflow-hidden"><div className={`h-full rounded-full ${displayScores.dataCount >= 5 ? 'bg-emerald-500' : displayScores.dataCount >= 3 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${(displayScores.dataCount / displayScores.dataTotal) * 100}%` }} /></div></div>
            <div className="bg-zinc-800/30 rounded-xl p-4"><div className="flex items-center gap-2 mb-3"><Scale className="w-5 h-5 text-emerald-400" /><span className="font-medium"><Tip term="Alignment" /></span></div><div className="text-4xl font-bold mb-2" style={{ color: color(displayScores.align) }}>{displayScores.align > 0 ? '+' : ''}{displayScores.align.toFixed(1)}</div><p className="text-xs text-zinc-500">Based on your ethical preferences</p></div>
          </div>
        </div>
        <div className="p-6 border-b border-zinc-800">
          <h3 className="text-sm font-medium text-zinc-400 mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />Fundamentals Breakdown
            {loadingMetrics && <Loader2 className="w-3 h-3 animate-spin" />}
            {detailedMetrics && <span className="text-xs text-emerald-500 ml-1">(detailed data)</span>}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { l: 'Profitability', v: displayScores.fundBreakdown.profitability, w: '25%' },
              { l: 'Leverage', v: displayScores.fundBreakdown.leverage, w: '20%' },
              { l: 'Liquidity', v: displayScores.fundBreakdown.liquidity, w: '15%' },
              { l: 'Valuation', v: displayScores.fundBreakdown.valuation, w: '15%' },
              { l: 'Efficiency', v: displayScores.fundBreakdown.efficiency, w: '10%' },
              { l: 'Growth', v: displayScores.fundBreakdown.growth, w: '10%' },
              { l: 'Sentiment', v: displayScores.fundBreakdown.sentiment, w: '5%' },
            ].map(x => (
              <div key={x.l} className="flex items-center justify-between bg-zinc-800/30 rounded-lg px-3 py-2">
                <div><span className="text-sm"><Tip term={x.l} /></span><span className="text-xs text-zinc-600 ml-1">({x.w})</span></div>
                <span className={`font-medium ${x.v > 0 ? 'text-emerald-400' : x.v < 0 ? 'text-red-400' : 'text-zinc-400'}`}>
                  {x.v > 0 ? '+' : ''}{x.v.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="p-6 border-b border-zinc-800">
          <h3 className="text-sm font-medium text-zinc-400 mb-4 flex items-center gap-2"><Scale className="w-4 h-4" />Alignment Breakdown</h3>
          {displayScores.alignBreakdown.flags.length > 0 && (<div className="mb-4"><p className="text-xs text-zinc-500 mb-2">Concerns</p>{displayScores.alignBreakdown.flags.map((f, i) => (<div key={i} className="flex items-center justify-between bg-red-500/10 rounded-lg px-3 py-2 mb-1"><span className="text-sm text-red-400">{f.cat}</span><div className="flex items-center gap-2"><span className="text-xs text-zinc-500">Weight: {f.weight}</span><span className="font-medium text-red-400">{f.impact.toFixed(1)}</span></div></div>))}</div>)}
          {displayScores.alignBreakdown.positives.length > 0 && (<div><p className="text-xs text-zinc-500 mb-2">Positives</p>{displayScores.alignBreakdown.positives.map((p, i) => (<div key={i} className="flex items-center justify-between bg-emerald-500/10 rounded-lg px-3 py-2 mb-1"><span className="text-sm text-emerald-400">{p.cat}</span><div className="flex items-center gap-2"><span className="text-xs text-zinc-500">Weight: {p.weight}</span><span className="font-medium text-emerald-400">+{p.impact.toFixed(1)}</span></div></div>))}</div>)}
          {displayScores.alignBreakdown.flags.length === 0 && displayScores.alignBreakdown.positives.length === 0 && <p className="text-zinc-500 text-sm">No ethical flags or positives based on your current preferences.</p>}
        </div>
        <div className="p-6 border-b border-zinc-800">
          <h3 className="text-sm font-medium text-zinc-400 mb-4 flex items-center gap-2">📊 Financial Data {loadingMetrics && <Loader2 className="w-3 h-3 animate-spin" />}{detailedMetrics && <span className="text-xs text-emerald-500">Live</span>}</h3>
          {/* Valuation */}
          <p className="text-xs text-zinc-500 mb-2 font-medium uppercase tracking-wide">Valuation</p>
          <div className="grid grid-cols-4 gap-2 mb-4">
            {([
              { l: 'P/E', v: metrics.peRatio, fmt: (n: number) => n.toFixed(1) },
              { l: 'P/B', v: metrics.pbRatio, fmt: (n: number) => n.toFixed(1) },
              { l: 'P/S', v: metrics.psRatio, fmt: (n: number) => n.toFixed(1) },
              { l: 'EV', v: metrics.enterpriseValue, fmt: (n: number) => n >= 1e12 ? `$${(n / 1e12).toFixed(1)}T` : n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : `$${(n / 1e6).toFixed(0)}M` },
            ] as { l: string; v: number | null; fmt: (n: number) => string }[]).map(m => (<div key={m.l} className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term={m.l} /></div><div className="text-sm font-medium">{m.v !== null ? m.fmt(m.v) : <span className="text-zinc-600">N/A</span>}</div></div>))}
          </div>
          {/* Profitability */}
          <p className="text-xs text-zinc-500 mb-2 font-medium uppercase tracking-wide">Profitability</p>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {([
              { l: 'ROE', v: metrics.roe, pct: true },
              { l: 'ROA', v: metrics.roa, pct: true },
              { l: 'ROIC', v: metrics.roic, pct: true },
              { l: 'Margin', v: metrics.profitMargin, pct: true },
              { l: 'Gross Margin', v: metrics.grossMargin, pct: true },
              { l: 'Operating Margin', v: metrics.operatingMargin, pct: true },
            ] as { l: string; v: number | null; pct: boolean }[]).map(m => {
              const val = m.v !== null ? `${(m.v * 100).toFixed(1)}%` : null;
              const isGood = m.v !== null && m.v > 0;
              return (<div key={m.l} className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term={m.l} /></div><div className={`text-sm font-medium ${val ? (isGood ? 'text-emerald-400' : 'text-red-400') : ''}`}>{val ?? <span className="text-zinc-600">N/A</span>}</div></div>);
            })}
          </div>
          {/* Financial Health */}
          <p className="text-xs text-zinc-500 mb-2 font-medium uppercase tracking-wide">Financial Health</p>
          {s.sector === 'Financial' && <p className="text-[10px] text-amber-500/80 mb-2 italic">⚠ Banks/financial firms naturally carry high debt ratios — D/E thresholds are calibrated for non-financial companies</p>}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {([
              { l: 'D/E', v: metrics.debtEquity, fmt: (n: number) => n.toFixed(2), good: (n: number) => n >= 0 && n < 1.5 },
              { l: 'Current Ratio', v: metrics.currentRatio, fmt: (n: number) => n.toFixed(2), good: (n: number) => n >= 1.0 },
              { l: 'Quick Ratio', v: metrics.quickRatio, fmt: (n: number) => n.toFixed(2), good: (n: number) => n >= 1.0 },
            ] as { l: string; v: number | null; fmt: (n: number) => string; good: (n: number) => boolean }[]).map(m => (<div key={m.l} className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term={m.l} /></div><div className={`text-sm font-medium ${m.v !== null ? (m.good(m.v) ? 'text-emerald-400' : 'text-red-400') : ''}`}>{m.v !== null ? m.fmt(m.v) : <span className="text-zinc-600">N/A</span>}</div></div>))}
          </div>
          {/* Growth & Cash Flow */}
          <p className="text-xs text-zinc-500 mb-2 font-medium uppercase tracking-wide">Growth & Cash Flow</p>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {([
              { l: 'Growth', v: metrics.revenueGrowth, pct: true, label: 'Rev Growth' },
              { l: 'EPS', v: metrics.epsTTM, pct: false, label: 'EPS (TTM)' },
              { l: 'FCF', v: metrics.freeCashFlow, pct: false, label: 'FCF' },
            ] as { l: string; v: number | null; pct: boolean; label: string }[]).map(m => {
              let val: string | null = null;
              let isGood = false;
              if (m.v !== null) {
                if (m.pct) { val = `${(m.v * 100).toFixed(1)}%`; isGood = m.v > 0; }
                else if (m.l === 'FCF') { val = m.v >= 1e9 ? `$${(m.v / 1e9).toFixed(1)}B` : m.v >= 1e6 ? `$${(m.v / 1e6).toFixed(0)}M` : `$${m.v.toFixed(0)}`; isGood = m.v > 0; }
                else { val = `$${m.v.toFixed(2)}`; isGood = m.v > 0; }
              }
              return (<div key={m.label} className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term={m.l}><span>{m.label}</span></Tip></div><div className={`text-sm font-medium ${val ? (isGood ? 'text-emerald-400' : 'text-red-400') : ''}`}>{val ?? <span className="text-zinc-600">N/A</span>}</div></div>);
            })}
          </div>
          {/* Dividends */}
          <p className="text-xs text-zinc-500 mb-2 font-medium uppercase tracking-wide">Dividends</p>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {([
              { l: 'Div Yield', v: metrics.dividendYield !== null ? `${(metrics.dividendYield * 100).toFixed(2)}%` : null },
              { l: 'DPS', v: metrics.dividendPerShare !== null ? `$${metrics.dividendPerShare.toFixed(2)}` : null },
              { l: 'Payout Ratio', v: metrics.payoutRatio !== null ? `${(metrics.payoutRatio * 100).toFixed(0)}%` : null },
            ] as { l: string; v: string | null }[]).map(m => (<div key={m.l} className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term={m.l} /></div><div className="text-sm font-medium">{m.v ?? <span className="text-zinc-600">N/A</span>}</div></div>))}
          </div>
          {/* Performance */}
          <p className="text-xs text-zinc-500 mb-2 font-medium uppercase tracking-wide">Performance & Risk</p>
          <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term="52W Range" /></div><div className="text-sm font-medium">{metrics.week52Low !== null && metrics.week52High !== null ? `$${metrics.week52Low.toFixed(0)} – $${metrics.week52High.toFixed(0)}` : <span className="text-zinc-600">N/A</span>}</div>
              {metrics.week52Low !== null && metrics.week52High !== null && s.price > 0 && (
                <div className="mt-1.5"><div className="h-1.5 bg-zinc-700 rounded-full overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(100, Math.max(0, ((s.price - metrics.week52Low) / (metrics.week52High - metrics.week52Low)) * 100))}%` }} /></div><div className="text-[9px] text-zinc-600 mt-0.5 text-center">${s.price.toFixed(0)} now</div></div>
              )}
            </div>
            <div className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term="Beta" /></div><div className={`text-sm font-medium ${metrics.beta !== null ? (metrics.beta > 1.3 ? 'text-amber-400' : metrics.beta < 0.7 ? 'text-blue-400' : '') : ''}`}>{metrics.beta !== null ? metrics.beta.toFixed(2) : <span className="text-zinc-600">N/A</span>}</div></div>
            <div className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term="Avg Volume" /></div><div className="text-sm font-medium">{metrics.tenDayAvgVolume !== null ? `${metrics.tenDayAvgVolume.toFixed(1)}M` : <span className="text-zinc-600">N/A</span>}</div></div>
          </div>
          {/* Per-Share Data */}
          <p className="text-xs text-zinc-500 mb-2 font-medium uppercase tracking-wide">Per-Share</p>
          <div className="grid grid-cols-3 gap-2">
            {([
              { l: 'EPS', v: metrics.epsTTM !== null ? `$${metrics.epsTTM.toFixed(2)}` : null },
              { l: 'Revenue/Share', v: metrics.revenuePerShare !== null ? `$${metrics.revenuePerShare.toFixed(2)}` : null },
              { l: 'Book Value', v: metrics.bookValue !== null ? `$${metrics.bookValue.toFixed(2)}` : null },
            ] as { l: string; v: string | null }[]).map(m => (<div key={m.l} className="bg-zinc-800/50 rounded-lg p-2.5"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term={m.l} /></div><div className="text-sm font-medium">{m.v ?? <span className="text-zinc-600">N/A</span>}</div></div>))}
          </div>
          {/* Market Cap */}
          {metrics.marketCap !== null && (
            <div className="mt-3 bg-zinc-800/50 rounded-lg p-2.5 inline-block"><div className="text-[10px] text-zinc-500 mb-0.5"><Tip term="Market Cap" /></div><div className="text-sm font-medium">{metrics.marketCap >= 1e12 ? `$${(metrics.marketCap / 1e12).toFixed(2)}T` : metrics.marketCap >= 1e9 ? `$${(metrics.marketCap / 1e9).toFixed(1)}B` : `$${(metrics.marketCap / 1e6).toFixed(0)}M`}</div></div>
          )}
        </div>
        {s.type === 'etf' && s.holdings && s.holdings.length > 0 && (
          <div className="p-6 border-b border-zinc-800">
            <h3 className="text-sm font-medium text-zinc-400 mb-3 flex items-center gap-2"><Tip term="ETF"><span>Top Holdings</span></Tip></h3>
            <div className="flex flex-wrap gap-2">
              {s.holdings.map(h => (
                <span key={h} className="px-2 py-1 bg-zinc-800/50 rounded-lg text-xs text-zinc-300 font-mono">{h}</span>
              ))}
            </div>
            <p className="text-xs text-zinc-600 mt-2">Alignment score for ETFs reflects the mix of industries held inside the fund.</p>
          </div>
        )}
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-center justify-between">
            <p className="text-xs text-zinc-600"><Tip term="Consensus"><span>Analyst</span></Tip>: {s.consensus}</p>
            <a href={`https://finance.yahoo.com/quote/${s.ticker}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white">Yahoo Finance <ExternalLink className="w-4 h-4" /></a>
          </div>
        </div>
        {/* ===== POLITICAL CONTRIBUTIONS ===== */}
        {(() => {
          const pol = getPolitical(s.ticker, s.holdings);
          if (!pol || pol.total < 10000) return null;
          const demW = pol.demPct;
          const repW = pol.repPct;
          const otherW = Math.max(0, 100 - demW - repW);
          const demAmt = Math.round(pol.total * pol.demPct / 100);
          const repAmt = Math.round(pol.total * pol.repPct / 100);
          const fmt = (n: number) => n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(0)}K` : `$${n}`;
          return (
            <div className="p-6 border-b border-zinc-800">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold flex items-center gap-2">🏛️ Political Contributions</h3>
                <a href={`https://www.opensecrets.org/orgs/${s.company.split(' ')[0].toLowerCase()}/summary`} target="_blank" rel="noopener noreferrer" className="text-[10px] text-zinc-500 hover:text-zinc-300 flex items-center gap-1">OpenSecrets.org <ExternalLink className="w-3 h-3" /></a>
              </div>
              <div className="text-xs text-zinc-500 mb-3">{s.type === 'etf' ? 'Weighted avg of top holdings' : 'PAC + employee contributions'} • {pol.cycle} cycle • {fmt(pol.total)} total</div>
              {/* Blue/Red bar */}
              <div className="relative h-8 rounded-lg overflow-hidden flex mb-2">
                <div className="h-full flex items-center justify-center text-xs font-bold text-white" style={{ width: `${Math.max(demW, 5)}%`, background: 'linear-gradient(135deg, #2563eb, #3b82f6)' }}>
                  {demW > 15 ? `${demW}% Dem` : demW > 8 ? `${demW}%` : ''}
                </div>
                {otherW > 2 && <div className="h-full bg-zinc-600 flex items-center justify-center text-[10px] text-zinc-300" style={{ width: `${otherW}%` }}>{otherW > 5 ? `${otherW}%` : ''}</div>}
                <div className="h-full flex items-center justify-center text-xs font-bold text-white" style={{ width: `${Math.max(repW, 5)}%`, background: 'linear-gradient(135deg, #dc2626, #ef4444)' }}>
                  {repW > 15 ? `${repW}% Rep` : repW > 8 ? `${repW}%` : ''}
                </div>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-blue-400 font-medium">🔵 Democrats: {fmt(demAmt)}</span>
                <span className="text-red-400 font-medium">🔴 Republicans: {fmt(repAmt)}</span>
              </div>
              {s.type === 'etf' && <p className="text-[10px] text-zinc-600 mt-2">ETF political data is the average of its top holdings. Individual stocks within may vary significantly.</p>}
            </div>
          );
        })()}
        <div className="p-6 bg-emerald-500/5">
          <p className="text-sm font-medium text-white mb-1">Want to buy {s.ticker}? 🚀</p>
          <p className="text-xs text-zinc-500 mb-3">Open an account below — it's free, and using our links keeps EthicalInvest running!</p>
          <div className="flex flex-wrap gap-2">
            {BROKERAGES.filter(b => b.highlight || ['Fidelity', 'Charles Schwab', 'Vanguard'].includes(b.n)).map(b => (
              <a key={b.n} href={`${b.u}?${AFFILIATE_UTM}&ticker=${s.ticker}`} target="_blank" rel="noopener noreferrer"
                onClick={() => { try { (window as any).gtag?.('event', 'buy_click', { broker: b.n, ticker: s.ticker }); } catch {} }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors ${b.highlight ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}>
                <ExternalLink className="w-3 h-3" />{b.n}
              </a>
            ))}
          </div>
          <p className="text-[10px] text-zinc-600 mt-2">$0 commission everywhere. Affiliate links — same price for you, keeps this tool free for everyone.</p>
        </div>
      </div>
    </div>
  );
}
