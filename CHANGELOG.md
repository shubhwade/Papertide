# Changelog

Notable changes, newest first. Versions follow [Semantic Versioning](https://semver.org).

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
