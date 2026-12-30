# Security

Please report a vulnerability privately, not in a public issue: email learnvestx@gmail.com with the steps to reproduce it. Fixes go into the latest release.

## What the app does

- Passwords are stored as bcrypt hashes. Access tokens are signed, and the session cookie can't be read by scripts.
- The server validates every request, and works out prices, points and challenge progress itself.
- Orders and rewards run in database transactions, so simultaneous requests can't spend or earn twice.
- Sign-up, login and the AI Copilot are rate limited.
- Leaderboards show names, never email addresses.

## Known limits

- Email addresses are not verified, and there is no password reset yet.
- Rate limits are counted in memory by each server instance. They slow down guessing; they don't stop a large attack.
- The access token is kept in the browser's local storage, and logging out doesn't cancel a copy of it. It stops working when it expires.
- A certificate is public to anyone who has its link.
