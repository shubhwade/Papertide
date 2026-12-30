// Signs up, buys a stock with virtual money and prints the portfolio.
// Start the app first (npm run dev), then: node examples/trade.mjs
const BASE = process.env.LEARNVESTX_URL ?? "http://localhost:3000";
let token;

async function api(path, body) {
  const response = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(`${path}: ${data.error}`);
  return data;
}

const account = { name: "Example", email: `example.${Date.now()}@gmail.com`, password: "example-password" };
token = (await api("/api/auth/signup", account)).accessToken;

const { price, total } = await api("/api/stocks/trade", { symbol: "TCS", type: "BUY", quantity: 5 });
console.log(`Bought 5 TCS at ₹${price} for ₹${total}`);

const { portfolio, holdings } = await api("/api/dashboard");
console.table(holdings);
console.log(`Cash ₹${portfolio.availableCash}, portfolio ₹${portfolio.totalValue}`);
