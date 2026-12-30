# Examples

| File | What it shows |
| --- | --- |
| [`trade.mjs`](trade.mjs) | Sign up, place an order and read the portfolio through the API |

Start the app with `npm run dev`, then run `node examples/trade.mjs`. Each run creates an account, so use a development database. Set `LEARNVESTX_URL` if the app isn't on `http://localhost:3000`.

Sign up and log in return an `accessToken`. Send it as `Authorization: Bearer <token>`. Errors come back as `{ "error": "message" }` with a matching status code.
