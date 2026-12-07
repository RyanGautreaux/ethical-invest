# EthicalInvest

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24955543.svg)](https://doi.org/10.5281/zenodo.24955543)

Values-based stock screening for individual investors. For each of 16 categories (fossil fuels, tobacco, weapons, private prisons, ICE contracts, renewable energy, fair labor, political donations and more), you choose **Avoid**, **Neutral** or **Prefer** and set how much it matters. EthicalInvest then scores about 200 US stocks and ETFs on two separate axes, so financial health and fit with your values are never blended into one opaque number.

**Live app:** https://ethicalinvest.netlify.app/

## Why two scores

Commercial ESG ratings disagree with each other far more than credit ratings do (Berg, Kölbel & Rigobon, 2022), and investors respond strongly to simple sustainability labels (Hartzmark & Sussman, 2019). EthicalInvest takes a different route: it does not decide what "ethical" means. Users state their own values, the app shows exactly which company tags drive the result, and the fundamentals score stays separate.

## How scoring works

**Fundamentals (-10 to +10)**, from Finnhub company metrics:

| Component | Weight | Inputs |
|---|---|---|
| Profitability | 25% | ROE, ROA, profit margin |
| Leverage | 20% | Debt to equity |
| Liquidity | 15% | Current ratio |
| Valuation | 15% | P/E, P/B |
| Efficiency | 10% | Free cash flow yield |
| Growth | 10% | Revenue and earnings growth |
| Sentiment | 5% | Analyst consensus |

Each sub-score is capped at plus or minus 10, and the app reports how many of the seven components had data. Known limitation: debt-to-equity thresholds are calibrated for non-financial firms, so banks score lower on leverage by design.

**Alignment (-10 to +10)** comes from hand-coded company tags matched against your stances and weights. Political donation tags link to the company's OpenSecrets profile so you can check the source.

## Run it locally

```bash
npm install
cp .env.example .env    # then paste a free key from https://finnhub.io/register
npm run dev
```

Without a key the app still loads, but live prices and metrics will be missing. Preferences are stored only in your browser (localStorage).

## Deploy

```bash
npm run build
```

Drag the `dist/` folder onto https://app.netlify.com/drop, or connect this repository to Netlify or Vercel. Because this is a browser-only app, the Finnhub key is included in the built JavaScript. Use a free-tier key and treat it as public.

`capacitor.config.ts` is included for packaging as an iOS or Android app with Capacitor.

## Stack

React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Finnhub API.

## References

Berg, F., Kölbel, J. F., & Rigobon, R. (2022). Aggregate confusion: The divergence of ESG ratings. *Review of Finance, 26*(6), 1315–1344. https://doi.org/10.1093/rof/rfac033

Hartzmark, S. M., & Sussman, A. B. (2019). Do investors value sustainability? A natural experiment examining ranking and fund flows. *Journal of Finance, 74*(6), 2789–2837. https://doi.org/10.1111/jofi.12841

## Disclaimer

EthicalInvest is an educational screening tool, not financial advice. Scores reflect public metrics and the preferences you set, not buy or sell recommendations. Company tags are maintained by hand and can be out of date.

## Author and license

Ryan J. Gautreaux ([ORCID 0000-0002-2804-4668](https://orcid.org/0000-0002-2804-4668)). Released under the MIT License.

To cite: Gautreaux, R. J. (2026). *EthicalInvest: Values-based stock screening application* [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.24955543
