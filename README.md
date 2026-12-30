<p align="center">
  <img src="public/brand/mark-512.png" width="80" alt="Papertide logo" />
</p>

<h1 align="center">Papertide</h1>
<p align="center"><b>Learn the market on paper first.</b><br/>A practice account for the Indian stock market: ₹1,00,000 of virtual money, the figures an analyst would check, and the lessons to understand them.</p>

<p align="center">
  <a href="https://github.com/shubhwade/papertide/actions/workflows/ci.yml"><img src="https://github.com/shubhwade/papertide/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-1b1e9e" alt="MIT license" /></a>
  <a href="https://learnvestx.vercel.app"><img src="https://img.shields.io/badge/website-open-1b1e9e" alt="Website" /></a>
</p>

<p align="center">
  <img src="docs/images/home.png" alt="The home page: Learn the market on paper first, over a line drawing of a curling wave" width="900" />
</p>

Papertide was called LearnVestX until version 2.

## What you can do

| Page | What it does | Where |
| --- | --- | --- |
| **Market** | 24 well-known companies at simulated prices, with return against risk for each. | `/dashboard/stocks` |
| **A stock** | Price, trend, falls, beta and how much of its movement the market explains. The order form shows what a trade does to your risk before you place it. | `/dashboard/stocks/TCS` |
| **Portfolio** | Profit, which holding causes the risk, what moves together, stress tests and a mix you can try out. | `/dashboard/portfolio` |
| **SIP planner** | Runs a monthly plan through 1,000 possible futures and gives the chance of reaching a goal. | `/dashboard/sip` |
| **Compare plans** | What fees and returns do to different plans over the years. | `/dashboard/funds` |
| **Lessons** | 30 lessons in three levels, each linked to somewhere to try the idea. | `/dashboard/lessons` |
| **Labs** | Eight working models: company value, bonds, two-stock mixes, trading signals, options, futures, position size and tax. | `/dashboard/labs` |
| **Quizzes** | Passing one for the first time earns 100 points and a certificate. | `/dashboard/quiz` |
| **Copilot** | Answers questions about finance and your own account. | `/dashboard/ai` |
| **Guide** | How everything works, and a glossary in plain English. No account needed. | `/docs` |

There are also challenges and a leaderboard.

<p align="center">
  <img src="docs/images/portfolio.png" alt="The portfolio page: account figures, holdings, and each holding's share of the money beside its share of the risk" width="900" />
</p>

## Quick start

You need Node.js 22 or newer and a PostgreSQL database (local, [Neon](https://neon.tech), Supabase or similar).

```bash
git clone https://github.com/shubhwade/papertide.git
cd papertide
npm ci
cp .env.example .env
```

Fill in the "Required" part of `.env`; the comments there say how. Then create the tables, add the lessons and start the app:

```bash
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```

Open <http://localhost:3000>. Seeding creates 30 lessons, 5 quizzes and 6 challenges, and is safe to run again.

Everything under "Optional" in `.env` can stay empty. Without a Gemini key the Copilot answers from your account figures and the glossary, and says so. Without Google or GitHub keys, sign in with an email address and password.

## API

The pages use a JSON API that you can call too. [examples/](examples) has a script that signs up, buys a stock and prints the portfolio:

```bash
node examples/trade.mjs
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | Lint |
| `npm run typecheck` | Check types |
| `npm test` | Run the tests (no database needed) |
| `npm run test:smoke` | Check a running copy and its real database from end to end |
| `npm run prisma:seed` | Add or update lessons, quizzes and challenges |

## Project structure

```
app/                 Pages and API routes
  page.tsx           Home page
  dashboard/         The signed-in app
  docs/              Public guide and glossary
  api/               Route handlers (auth, stocks, portfolio, lessons, quiz, sip, chat)
components/
  app/, layout/      Page parts and the signed-in frame
  charts/            Line, scatter, heatmap and sparkline charts in plain SVG
  labs/              The eight labs
  visual/            The wave on the home page
lib/
  market.ts          The simulated market
  analytics.ts       Volatility, beta, risk shares, value at risk, stress tests
  plan.ts            The SIP simulation
  labs.ts            Models behind the labs
hooks/               Data fetching and live quotes
prisma/              Schema, lessons and quizzes
examples/            Using the API from a script
tests/               Unit and API tests, plus an end-to-end smoke test
docs/DESIGN.md       Colours, type and layout rules
```

## How the market works

Prices are simulated, and are not market quotes. Each company moves with the whole market, with its sector and on its own, through calm and stormy spells. The amounts are fixed by the stock and the time (`lib/market.ts`), so the browser and the server always agree on a price without a paid data feed. The server decides the price of every order; a price sent by the browser is ignored.

Risk is measured by asking how today's holdings would have moved on each day of the past year. The tests check the formulas against results worked out by hand and textbook examples.

## Built with

Next.js 16, TypeScript, Tailwind CSS, Prisma with PostgreSQL, NextAuth and the Vercel AI SDK.

## Contributing

Bug reports, lessons and code are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and see [CHANGELOG.md](CHANGELOG.md) for what has changed. Please report security problems privately, as [SECURITY.md](SECURITY.md) describes.

## Disclaimer

Papertide teaches investing. All money in it is virtual, all prices are simulated, the companies are not involved, and nothing in it is investment advice.

## License

[MIT](LICENSE)
