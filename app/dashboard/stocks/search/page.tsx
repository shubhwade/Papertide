"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useApi } from "@/hooks/use-api";
import { useQuotes } from "@/hooks/use-quotes";
import { api } from "@/lib/api";
import { formatINR } from "@/lib/format";
import Link from "next/link";
import { Search, TrendingUp, TrendingDown, ArrowLeft, Wallet } from "lucide-react";

export default function StockSearchTradePage() {
  // useSearchParams needs a Suspense boundary.
  return (
    <Suspense>
      <TradePanel />
    </Suspense>
  );
}

function TradePanel() {
  const { user, refreshUser } = useAuth();
  const symbolParam = useSearchParams().get("symbol")?.toUpperCase() ?? null;
  const stocks = useQuotes();
  const [searchQuery, setSearchQuery] = useState(symbolParam ?? "");
  const [selectedSymbol, setSelectedSymbol] = useState(symbolParam);
  const [qty, setQty] = useState(1);
  const [trading, setTrading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const { data: holdings, reload: reloadHoldings } = useApi("holdings", api.stocks.holdings);
  const quote = stocks.find((stock) => stock.symbol === selectedSymbol);
  const owned = holdings?.find((holding) => holding.stockSymbol === selectedSymbol)?.quantity ?? 0;

  const handleTrade = async (type: "BUY" | "SELL") => {
    if (!quote || !user) return;

    setTrading(true);
    setError("");
    setSuccess("");

    try {
      const order = await api.stocks.trade(quote.symbol, type, qty);
      setSuccess(
        `${type === "BUY" ? "Bought" : "Sold"} ${order.quantity} ${order.quantity === 1 ? "share" : "shares"} of ${order.symbol} at ${formatINR(order.price)}`
      );
      setQty(1);
      reloadHoldings();
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Trade failed");
    } finally {
      setTrading(false);
    }
  };

  const filteredStocks = stocks.filter(s =>
    s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const total = qty * (quote?.price ?? 0);
  const canBuy = user !== null && total <= user.virtualBalance;
  const canSell = owned >= qty;

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Please log in to trade stocks</p>
          <Link href="/login" className="btn-primary px-6 py-3">Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/stocks" className="p-2 hover:bg-background/40 rounded-lg transition-colors border border-transparent hover:border-border/40 bg-card">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </Link>
          <div>
            <h1 className="text-3xl font-bold font-display tracking-tight">Search & Trade</h1>
            <p className="text-muted-foreground mt-1">Select a stock to buy or sell</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border/40 bg-card">
          <Wallet className="w-4 h-4 text-success" />
          <span className="text-sm text-muted-foreground">Balance:</span>
          <span className="font-bold text-foreground font-mono">{formatINR(user.virtualBalance)}</span>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div role="alert" className="p-4 rounded-lg bg-error/10 border border-error/20 text-error font-mono text-sm">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="p-4 rounded-lg bg-success/10 border border-success/20 text-success font-mono text-sm">
          {success}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        {/* Stock Browser */}
        <div className="rounded-2xl border border-border/40 bg-card overflow-hidden">
          <div className="p-4 border-b border-border/40">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                aria-label="Search stocks"
                placeholder="Search stocks... (RELIANCE, TCS, INFY)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-background border border-border/40 rounded text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-border focus:ring-1 focus:ring-border"
              />
            </div>
          </div>
          <div className="max-h-[500px] overflow-y-auto divide-y divide-border/40">
            {filteredStocks.map((stock) => (
              <button
                key={stock.symbol}
                onClick={() => {
                  setSelectedSymbol(stock.symbol);
                  setError("");
                  setSuccess("");
                }}
                className={`w-full px-4 py-3 flex items-center justify-between border-b border-border/40 transition-colors ${selectedSymbol === stock.symbol ? 'bg-primary/10' : 'hover:bg-background/40'
                  }`}
              >
                <div className="text-left">
                  <p className="font-semibold text-foreground font-sans">{stock.symbol}</p>
                  <p className="text-sm text-muted-foreground font-sans">{stock.name}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-foreground font-mono">{formatINR(stock.price)}</p>
                  <p className="text-xs text-muted-foreground font-mono">{stock.sector}</p>
                </div>
              </button>
            ))}
            {stocks.length > 0 && filteredStocks.length === 0 && (
              <div className="p-8 text-center text-muted-foreground font-mono">
                No stocks found matching "{searchQuery}"
              </div>
            )}
          </div>
        </div>

        {/* Trade Panel */}
        <div className="rounded-2xl border border-border/40 bg-card overflow-hidden h-fit">
          {quote ? (
            <>
              {/* Quote Header */}
              <div className="p-6 border-b border-border/40 bg-background/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground font-display tracking-tight">{quote.symbol}</h2>
                    <p className="text-sm text-muted-foreground">{quote.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-foreground font-mono">{formatINR(quote.price)}</p>
                    <p className={`text-sm flex items-center gap-1 justify-end font-mono ${quote.changePercent >= 0 ? 'text-success' : 'text-error'
                      }`}>
                      {quote.changePercent >= 0 ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      {quote.changePercent >= 0 ? '+' : ''}{quote.changePercent.toFixed(2)}% today
                    </p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2 font-mono">{quote.sector}</p>
              </div>

              {/* Trade Form */}
              <div className="p-6 space-y-4">
                <div>
                  <label htmlFor="quantity" className="block text-sm text-muted-foreground mb-2">Quantity</label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setQty(Math.max(1, qty - 1))}
                      aria-label="One share fewer"
                      className="w-10 h-10 flex items-center justify-center rounded border border-border/40 hover:bg-accent text-foreground text-lg"
                    >
                      -
                    </button>
                    <input
                      id="quantity"
                      type="number"
                      min={1}
                      value={qty}
                      onChange={(e) => setQty(Math.min(1_000_000, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
                      className="flex-1 px-4 py-2 bg-background border border-border/40 rounded text-center text-foreground text-lg font-bold font-mono focus:outline-none focus:border-border focus:ring-1 focus:ring-border"
                    />
                    <button
                      onClick={() => setQty(qty + 1)}
                      aria-label="One share more"
                      className="w-10 h-10 flex items-center justify-center rounded border border-border/40 hover:bg-accent text-foreground text-lg"
                    >
                      +
                    </button>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground">
                  You own {owned} {owned === 1 ? "share" : "shares"}. Orders fill at the price when they arrive.
                </p>

                {/* Total */}
                <div className="p-4 rounded bg-background border border-border/40">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Total Value</span>
                    <span className="text-xl font-bold text-foreground font-mono">{formatINR(total)}</span>
                  </div>
                </div>

                {/* Insufficient Balance Warning */}
                {!canBuy && total > 0 && (
                  <p className="text-sm text-error font-mono">Insufficient balance for this purchase</p>
                )}

                {/* Trade Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handleTrade("BUY")}
                    disabled={!canBuy || trading}
                    className="py-3 bg-success text-background font-semibold rounded hover:brightness-110 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-success/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {trading ? "Placing Order..." : `Buy ${qty} ${qty === 1 ? 'Share' : 'Shares'}`}
                  </button>
                  <button
                    onClick={() => handleTrade("SELL")}
                    disabled={!canSell || trading}
                    className="py-3 bg-background text-foreground font-semibold rounded hover:bg-accent active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-foreground/50 transition-all border border-border disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {trading ? "Placing Order..." : `Sell ${qty} ${qty === 1 ? 'Share' : 'Shares'}`}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center bg-card">
              <Search className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">Search for a stock above, then select it to place an order</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
