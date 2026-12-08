# KLIN

KLIN plans, prices and sources GPU jobs. Describe what you want to run, your deadline and your budget, and KLIN compares offers across 7 GPU clouds and gives you three priced plans.

Users plan a job, compare offers, and then rent directly from the provider (Runpod, Vast.ai, Lambda and others). KLIN never takes payment or holds money, and charges no fee. The wallet button only shows the connected address: it is not a login, and nothing on the site requires it. Prices are live from Vast.ai, Runpod and Akash (public feeds, refreshed every 10 minutes), plus published rates from Lambda, Crusoe, Vultr and Scaleway. Price history, open calls and run reports are stored in Postgres when `DATABASE_URL` is set.

## How renting works

1. A user describes a job or picks an offer in the market.
2. **Rent on <provider>** opens `/rent`, which shows the exact GPU, count, region and an estimated cost, with a copy button.
3. **Continue to <provider>** opens the provider's own site, where the user signs in, rents and pays.

## Token contract address

Set `NEXT_PUBLIC_TOKEN_CA` at launch and redeploy. Until then, the box on the home page and `/token` says "Not launched yet". All the variables are listed in `.env.example`.

## Pages

| Page | What it does |
| --- | --- |
| `/` | Home, with the job composer up front |
| `/compose` | Full job planner: what KLIN understood, three plans, every option and its cost |
| `/market` | All GPU offers, with filters and sorting |
| `/radar` | 60-day price history per GPU, cheapest weekday, price alerts (saved in the browser for now) |
| `/open-calls` | Post a job for suppliers to bid on. The budget is encrypted in the browser (AES-256-GCM) |
| `/providers` | Provider reliability scores from logged runs |
| `/rent` | What to pick on the provider, estimated cost, and a button to the provider's site |
| `/token` | Token contract address, with copy button and safety notes |
| `/docs` | Read-only API docs |
| `/api/v1/plan?q=...` | Price a job described in plain language |
| `/api/v1/offers` | List offers, filter with `gpu` and `maxPrice` |
| `/api/v1/providers` | Provider scores |

## Run it on your computer

You need Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Put it on GitHub and deploy to staging

1. Create a new **private** repository on GitHub, for example `kiln`.
2. In this folder:
   ```bash
   git init
   git add .
   git commit -m "KLIN step 1: brand and clickable site"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/kiln.git
   git push -u origin main
   git checkout -b staging
   git push -u origin staging
   ```
3. Go to [vercel.com/new](https://vercel.com/new), import the repository, and keep the default Next.js settings.
4. In the Vercel project, go to **Settings → Environments** and make sure **Production branch** is `main`. Every push to `staging` then gets its own preview URL, which is your staging site.
5. Add the token variables from `.env.example` in Vercel when the token launches.
6. Work on `staging`. When staging looks right, merge `staging` into `main` to go live.

The GitHub Action in `.github/workflows/ci.yml` checks types and builds on every push and pull request, so a broken change shows up before it reaches staging.

## Where things live

- `lib/data.ts`: providers, GPU models and listed prices (update a provider's `listedChecked` date when you re-check it; a weekly GitHub Action opens an issue after 30 days)
- `lib/live.ts`: live price feeds with a 10-minute cache
- `lib/db.ts`: Postgres tables for price history, open calls and run reports (created automatically)
- `lib/cost.ts`: the cost engine. Plain math, no AI: GPU-hours × rate, plus storage over a 730-hour month, plus download fees
- `lib/planner.ts`: reads a job description and builds plans (step 3 swaps the rule-based reader for an LLM that returns the same shape)
- `components/`: logo, navigation, composer, price chart
- `app/`: one folder per page, plus `app/api/v1` for the API

## Next steps

2. Live price data from the provider APIs, saved as price snapshots in Postgres
3. LLM job reading and email price alerts
4. Sign-in, real open calls with supplier bidding, run logs and provider scores
