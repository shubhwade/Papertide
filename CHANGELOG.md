# Changelog

Notable changes, newest first. Versions follow [Semantic Versioning](https://semver.org).

## Unreleased

### Fixed
- SIP planner: with inflation counted, "You pay in" and "Middle growth" compared future rupees with today's rupees, so a growing plan could look like a loss. Both are now in today's rupees.
- SIP planner: the "Smooth-line answer" left out money already saved and ignored inflation, so it could not be compared with the figures beside it.
- Amounts just under a crore read "₹100 lakh", losses read "₹-3.1 lakh", and tiny changes read "−0.0%" or "+0.0%".

### Changed
- The lesson list sends a summary and reading time instead of the full text of all 30 lessons, 9 KB instead of 52 KB. It loads on the Lessons page and with every lesson. `GET /api/lessons` therefore no longer has `content`; `GET /api/lessons/<id>` still does.
- When the leaderboard's 30-second copy expires, visitors who arrive together share one database query instead of each running their own.
- Search: the arrow keys moved the selection out of sight below the list. It now scrolls along, and screen readers hear the selected result and how many there are.
- Compare plans: a fourth plan had the same colour as the second, in the chart and the table.

## 2.1.0 - 2026-12-30

### Added
- More motion on the home page. The wave draws itself and follows the pointer, each key figure has a moving line drawing, the year in the market plays by itself, and one drawing of 24 lines changes as you scroll through the three steps.
- Play, pause and a day slider for the year in the market.

### Changed
- Public pages start further left on wide screens. The home page's large headings line up exactly with the logo and text.

## 2.0.0 - 2026-12-30

LearnVestX is now Papertide, with a new design and much more analysis.

### Changed
- New name, logo, colours and layout on every page. No emojis.
- The simulated market is rebuilt. Stocks now move with the market, with their sector and on their own, and have a history since January 2024. **Prices differ from those in version 1, so the value of existing holdings changes once.** Cash, shares and past orders stay as they are.
- Portfolio shows each holding's share of the risk, correlations, stress tests, gains locked in by sales, and a mix to try out.
- The order form shows what a trade does to volatility, beta and concentration, and can work out a size from the loss you accept.
- The SIP page runs 1,000 possible futures instead of drawing one line. Compare plans counts fees.
- The Copilot also sees the account's risk. Its built-in answers are worked out from the account.
- Quiz options appear in a new order each time.
- Lessons are drawn without inserting HTML into the page.

### Added
- Eight labs: company value, bonds, two-stock mixes, trading signals, options, futures, position size and tax.
- A page for each stock, and a longer glossary.

### Fixed
- Lessons and quizzes had out-of-date tax rates, lot sizes, expiry days and margin rules. Run `npm run prisma:seed` once to update an existing database.

### Removed
- Invented headlines and the health score on the Copilot page.
- Video links under lessons. The same few videos were listed under different titles.
- The `recharts` and `lenis` packages.

## 1.0.0 - 2026-12-30

First tagged release.

### Security
- Orders fill at the server's price and only for whole, positive quantities. Before, a negative quantity or an invented price created money.
- The leaderboard no longer publishes email addresses.
- Quiz answers are sent only after the quiz is submitted.
- Production refuses to sign people in when `JWT_SECRET`, `JWT_REFRESH_SECRET` or `NEXTAUTH_SECRET` is missing, instead of using a default from the source code.
- The AI Copilot needs a signed-in user. Sign-up, login and the Copilot are rate limited.
- New passwords need at least 8 characters.
- Dependencies updated, including Next.js 16 and React 19. `npm audit` reports no known vulnerabilities.

### Added
- Market prices that move, the same in the browser and on the server, so profit and loss are real.
- Certificate pages that can be opened, shared and printed.
- Continuous integration, unit tests, a smoke test against PostgreSQL, and an API example.
- MIT licence, contributing guide, security policy and code of conduct.

### Fixed
- Signed-out visitors to the dashboard are sent to the login page.
- Two orders sent at once can no longer spend the same cash or shares.
- Quiz, lesson and challenge rewards are paid once.
- Profit Maker and Quiz Master measure what they describe.
- The AI Copilot page asks the AI; it used to show canned text.
- The contact form opens your email app; it used to discard the message.
- SIP pages share one formula and show the same result.
- PostHog analytics, when set up, count the first page view of a visit.
- The home and login pages load without errors when the system asks for reduced motion.

### Removed
- The broker banner, which had placeholder referral links, and the blog, which had no articles. `/blog` now leads to `/docs`.
- API routes and helpers that nothing used.
