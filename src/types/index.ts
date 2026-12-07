export interface KeyMetrics {
  peRatio: number | null;
  pbRatio: number | null;
  debtEquity: number | null;
  currentRatio: number | null;
  roe: number | null;
  roa: number | null;
  profitMargin: number | null;
  revenueGrowth: number | null;
  earningsGrowth: number | null;
  freeCashFlow: number | null;
  marketCap: number | null;
  beta: number | null;
  dividendYield: number | null;
}

export type AlignmentLevel = 'STRONG_ALIGNMENT' | 'GOOD_ALIGNMENT' | 'NEUTRAL' | 'POOR_ALIGNMENT' | 'STRONG_CONCERN';

export const ALIGNMENT_CONFIG: Record<AlignmentLevel, { label: string; color: string; }> = {
  STRONG_ALIGNMENT: { label: 'Strong Alignment', color: '#22c55e' },
  GOOD_ALIGNMENT: { label: 'Good Alignment', color: '#84cc16' },
  NEUTRAL: { label: 'Neutral', color: '#eab308' },
  POOR_ALIGNMENT: { label: 'Poor Alignment', color: '#f97316' },
  STRONG_CONCERN: { label: 'Strong Concern', color: '#ef4444' },
};

export const LEGAL_DISCLAIMER = `This tool provides educational analysis based on publicly available financial data and user-defined ethical preferences.

**This is NOT financial advice.**

• Fundamentals Score: Financial health based on proven metrics
• Alignment Score: How well the company matches YOUR values

Always consult a qualified financial advisor before investing.`;
