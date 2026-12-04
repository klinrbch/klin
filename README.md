# KLIN

KLIN plans, prices and sources GPU jobs. Describe what you want to run, your deadline and your budget, and KLIN compares offers across 8 GPU clouds and gives you three priced plans.

Users can plan a job, connect a wallet, and rent GPUs by paying in USDC. GPU prices and provider scores are still sample data from `lib/data.ts` until live feeds are connected.

## Payment modes

The site picks its mode from environment variables, and every page shows which mode it is in.

| Mode | When | What happens |
| --- | --- | --- |
| Demo | `NEXT_PUBLIC_TREASURY_ADDRESS` is empty | No payment. Orders are simulated. Safe default for a first deploy |
| Test | Treasury set, `NEXT_PUBLIC_KLIN_NETWORK=testnet` | Real wallet flow with **test USDC on Base Sepolia**. No real money moves. Get test USDC at https://faucet.circle.com |
| Live | Treasury set, `NEXT_PUBLIC_KLIN_NETWORK=mainnet` | **Real USDC on Base** goes to your treasury wallet |

How a paid order works:
1. The buyer connects a wallet (any browser wallet, or Coinbase Wallet with QR code or passkey).
2. They pay the quoted total in USDC straight to your treasury address.
3. `POST /api/orders` re-prices the order on the server and checks the transaction on-chain: it must succeed and move at least the total from the buyer to your treasury.
4. The order is confirmed, saved in the buyer's browser under My rentals, and sent to your `ORDER_WEBHOOK_URL` (Discord or Slack) with the buyer's email.
5. **You set up the GPUs** on the provider and email the access details. Automatic provisioning through provider APIs is the next step.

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
| `/checkout` | Rent an offer: pick nodes, hours and disk, connect a wallet, pay in USDC |
| `/rentals` | Orders placed from this browser |
| `/token` | Token contract address, with copy button and safety notes |
| `/docs` | Read-only API docs |
| `/api/v1/plan?q=...` | Price a job described in plain language |
| `/api/v1/offers` | List offers, filter with `gpu` and `maxPrice` |
| `/api/v1/providers` | Provider scores |

## Run it on your computer

You need Node.js 20.9 or newer.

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
5. Add the environment variables from `.env.example` in Vercel (start with none for demo mode).
6. Work on `staging`. When staging looks right, merge `staging` into `main` to go live.

The GitHub Action in `.github/workflows/ci.yml` checks types and builds on every push and pull request, so a broken change shows up before it reaches staging.

## Where things live

- `lib/data.ts`: sample providers, GPUs, offers and price history (replaced by live feeds in step 2)
- `lib/cost.ts`: the cost engine. Plain math, no AI: GPU-hours × rate, plus storage over a 730-hour month, plus download fees
- `lib/planner.ts`: reads a job description and builds plans (step 3 swaps the rule-based reader for an LLM that returns the same shape)
- `components/`: logo, navigation, composer, price chart
- `app/`: one folder per page, plus `app/api/v1` for the API

## Next steps

2. Live price data from the provider APIs, saved as price snapshots in Postgres
3. LLM job reading and email price alerts
4. Sign-in, real open calls with supplier bidding, run logs and provider scores
