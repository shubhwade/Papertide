<p align="center">
  <img src="public/brand/mark-512.png" width="88" alt="LearnVestX logo" />
</p>

<h1 align="center">LearnVestX</h1>
<p align="center"><b>Learn the market. Risk nothing.</b><br/>A free financial-literacy platform: short lessons, quizzes and a stock-trading simulator with ₹1,00,000 of virtual money.</p>

<p align="center">
  <a href="https://github.com/shubhwade/learnvestx/actions/workflows/ci.yml"><img src="https://github.com/shubhwade/learnvestx/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111" alt="MIT license" /></a>
  <a href="https://learnvestx.vercel.app"><img src="https://img.shields.io/badge/website-learnvestx.vercel.app-111111" alt="Website" /></a>
</p>

<p align="center">
  <img src="docs/images/dashboard.png" alt="The dashboard: a virtual portfolio worth about ₹1,00,000, lessons done, challenges won and points earned" width="900" />
</p>

## What you can do

| Feature | What it does | Where |
| --- | --- | --- |
| **Trading simulator** | Buy and sell 24 real NSE companies with virtual cash. Prices are realistic simulations, not live quotes. | `/dashboard/stocks` |
| **Portfolio** | Holdings, average price, P&L and full transaction history. | `/dashboard/portfolio` |
| **SIP simulator** | See how a monthly investment grows with compounding. Save and compare scenarios. | `/dashboard/sip`, `/dashboard/funds` |
| **Lessons** | 30 lessons in three levels (Beginner, Intermediate, Advanced). | `/dashboard/lessons` |
| **Quizzes** | Multiple-choice quizzes. Passing one earns 100 points and a certificate. | `/dashboard/quiz` |
| **Challenges** | 6 self-tracking missions (First Trade → Profit Maker) worth 50–300 points. | `/dashboard/challenges` |
| **Leaderboard** | Rank by portfolio value, points or challenges. | `/dashboard/leaderboard` |
| **AI Copilot** | Ask money questions in plain English; it can see your virtual portfolio. | `/dashboard/ai` |
| **Docs** | A plain-English user guide and glossary for everyone. | `/docs` |

> **New user?** Read the in-app guide at **`/docs`** — it walks you through your first session step by step.

## Quick start (developers)

**Requirements:** Node.js 22 or newer and a PostgreSQL database (local, [Neon](https://neon.tech), Supabase or similar).

```bash
git clone https://github.com/shubhwade/learnvestx.git
cd learnvestx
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

Everything under "Optional" in `.env` can stay empty. Without a Gemini key the AI Copilot gives a few built-in answers and says so; without Google or GitHub keys, sign in with an email address and password.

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
| `npm run prisma:seed` | (Re)seed lessons, quizzes and challenges |

## Project structure

```
app/
  page.tsx                 Landing page
  (auth)/login, signup     Authentication
  dashboard/               Signed-in app (layout = sidebar + top bar + ⌘K search)
  docs/                    Public user guide & glossary
  api/                     Route handlers (auth, stocks, lessons, quiz, sip, ai…)
  icon.svg, favicon.ico,   Favicons & social images (Next.js file conventions)
  apple-icon.png, opengraph-image.tsx
components/
  brand/logo.tsx           Logo mark + wordmark (animated draw-in)
  motion/                  Motion primitives (Reveal, SplitText, Magnetic, CountUp, Spotlight…) + smooth scroll
  landing/                 Landing page sections
  layout/                  Sidebar, Topbar, MobileNav, CommandPalette, nav config
  auth/                    Auth page shell
  charts/live-line.tsx     Lightweight animated SVG line chart
hooks/                     Data fetching, live quotes, reduced motion
lib/                       Simulated market, portfolio and SIP maths, auth, API client
proxy.ts                   Sends signed-out visitors from /dashboard to /login
prisma/                    Schema and seed data (lessons, quizzes)
examples/                  Using the API from a script
tests/                     Tests against an in-memory database, plus an end-to-end smoke test
docs/DESIGN.md             Design system: colours, type, motion rules
```

## How the market works

Prices are simulated. Each one is a function of the stock and the time (`lib/market.ts`), so your browser and the server always agree on it without calling a paid data feed. The server decides the price of every order; a price sent by the browser is ignored.

## Tech

Next.js 16 (App Router) · TypeScript · Tailwind CSS · Framer Motion · Lenis · Prisma + PostgreSQL · NextAuth · Recharts · Vercel AI SDK

## Contributing

Bug reports, lessons and code are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and see [CHANGELOG.md](CHANGELOG.md) for what has changed. Please report security problems privately, as [SECURITY.md](SECURITY.md) describes.

## Disclaimer

LearnVestX is an educational simulator. All money is virtual and nothing on the platform is investment advice.

## License

[MIT](LICENSE)
