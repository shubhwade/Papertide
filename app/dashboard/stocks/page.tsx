"use client";

import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { valuePortfolio } from "@/lib/portfolio";
import { useApi } from "@/hooks/use-api";
import { useQuotes } from "@/hooks/use-quotes";
import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Search,
  Wallet,
  PieChart,
  ArrowRight,
} from "lucide-react";

export default function StockSimulatorPage() {
  const { user } = useAuth();
  const quotes = useQuotes();
  const { data, loading } = useApi("stocks", () =>
    Promise.all([api.stocks.holdings(), api.stocks.transactions(5)])
  );
  const [holdings, transactions] = data ?? [[], []];

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-2 border-border/40 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  const portfolio = valuePortfolio(user.virtualBalance, holdings);
  const { currentValue: portfolioValue, availableCash: virtualBalance, totalValue, pnl, pnlPercent } = portfolio;

  return (
    <div className="space-y-8 font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold font-display tracking-tight">Stock Simulator</h1>
          <p className="text-muted-foreground mt-2">Simulated prices · virtual money</p>
        </div>
        <Link href="/dashboard/stocks/search" className="px-6 py-3 bg-foreground text-background font-semibold rounded hover:brightness-110 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-foreground/50 transition-all inline-flex items-center gap-2">
            <Search className="w-4 h-4" />
            Search & Trade
          </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:gap-6 grid-cols-2 lg:grid-cols-4">
        {/* Total Value */}
        <div className="col-span-2 p-6 rounded-2xl border border-border/40 bg-card bg-gradient-to-br from-primary/5 to-transparent">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Total Value</span>
            <PieChart className="w-5 h-5 text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground font-mono">₹{Math.round(totalValue).toLocaleString("en-IN")}</p>
          <div className={`flex items-center gap-1 mt-2 text-sm font-mono ${pnl >= 0 ? 'text-success' : 'text-error'}`}>
            {pnl >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
            <span>{pnl >= 0 ? '+' : '−'}₹{Math.abs(pnl).toLocaleString("en-IN", { maximumFractionDigits: 2 })} ({pnlPercent.toFixed(2)}%)</span>
          </div>
        </div>

        {/* Available Cash */}
        <div className="p-6 rounded-2xl border border-border/40 bg-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Available Cash</span>
            <Wallet className="w-5 h-5 text-foreground" />
          </div>
          <p className="text-2xl font-bold text-foreground font-mono">₹{virtualBalance.toLocaleString("en-IN")}</p>
          <p className="text-sm text-muted-foreground mt-2">Ready to invest</p>
        </div>

        {/* Portfolio */}
        <div className="p-6 rounded-2xl border border-border/40 bg-card">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">Portfolio</span>
            <TrendingUp className="w-5 h-5 text-foreground" />
          </div>
          <p className="text-2xl font-bold text-foreground font-mono">₹{Math.round(portfolioValue).toLocaleString("en-IN")}</p>
          <p className="text-sm text-muted-foreground mt-2 font-mono">{holdings.length} stocks</p>
        </div>
      </div>

      {/* Popular Stocks - Real-time */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold font-display tracking-tight">Market</h2>
            <span className="flex items-center gap-1 text-xs text-success bg-success/20 px-2 py-1 rounded-full font-mono">
              Simulated
            </span>
          </div>
          <Link href="/dashboard/stocks/search" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 font-medium">
            Trade <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          {quotes.slice(0, 10).map((stock) => {
            const isUp = stock.changePercent >= 0;

            return (
              <Link key={stock.symbol} href={`/dashboard/stocks/search?symbol=${stock.symbol}`}>
                <div className="p-4 rounded-2xl border border-border/40 bg-card hover:border-border transition-all cursor-pointer">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-foreground text-sm font-sans">{stock.symbol}</p>
                    {isUp ? (
                      <TrendingUp className="w-4 h-4 text-success" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-error" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mb-2 truncate font-sans">{stock.name}</p>
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-foreground text-sm font-mono">₹{stock.price.toLocaleString("en-IN")}</p>
                    <span className={`text-xs font-medium font-mono ${isUp ? 'text-success' : 'text-error'}`}>
                      {isUp ? '+' : ''}{stock.changePercent.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Holdings */}
      {holdings.length > 0 ? (
        <div className="rounded-2xl border border-border/40 bg-card overflow-hidden">
          <div className="p-6 border-b border-border/40 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold font-display tracking-tight">Your Holdings</h2>
              <p className="text-sm text-muted-foreground mt-1 font-mono">{holdings.length} stocks in portfolio</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b border-border/40">
                  <th className="px-6 py-4 font-medium">Symbol</th>
                  <th className="px-6 py-4 font-medium text-right">Qty</th>
                  <th className="px-6 py-4 font-medium text-right">Avg Price</th>
                  <th className="px-6 py-4 font-medium text-right">Value</th>
                  <th className="px-6 py-4 font-medium text-right">P&amp;L</th>
                  <th className="px-6 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.holdings.map(({ symbol, quantity, avgPrice, value, pnlPercent }) => {
                  return (
                    <tr key={symbol} className="border-b border-border/40 hover:bg-background/40 transition-colors">
                      <td className="px-6 py-4 font-semibold text-foreground">{symbol}</td>
                      <td className="px-6 py-4 text-right text-muted-foreground font-mono">{quantity}</td>
                      <td className="px-6 py-4 text-right text-muted-foreground font-mono">₹{avgPrice.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right font-medium text-foreground font-mono">₹{value.toLocaleString("en-IN")}</td>
                      <td className={`px-6 py-4 text-right font-mono ${pnlPercent >= 0 ? "text-success" : "text-error"}`}>
                        {pnlPercent >= 0 ? "+" : ""}{pnlPercent.toFixed(2)}%
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link href={`/dashboard/stocks/search?symbol=${symbol}`} className="inline-block px-3 py-1 text-xs bg-foreground text-background font-semibold rounded hover:brightness-110 active:scale-[0.97] transition-all">
                            Trade
                          </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : !loading && (
        <div className="p-12 rounded-2xl border border-border/40 bg-card text-center">
          <TrendingUp className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
          <h3 className="text-lg font-semibold font-display mb-2">You haven't bought any stocks yet</h3>
          <p className="text-muted-foreground mb-6">You have <span className="font-mono">₹{virtualBalance.toLocaleString("en-IN")}</span> in virtual cash ready to invest</p>
          <Link href="/dashboard/stocks/search" className="inline-block px-6 py-3 bg-foreground text-background font-semibold rounded hover:brightness-110 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-foreground/50 transition-all">
              Browse Stocks & Place First Order
            </Link>
        </div>
      )}

      {/* Transactions */}
      {transactions.length > 0 && (
        <div className="rounded-2xl border border-border/40 bg-card overflow-hidden">
          <div className="p-6 border-b border-border/40">
            <h2 className="text-xl font-semibold font-display tracking-tight">Recent Transactions</h2>
            <p className="text-sm text-muted-foreground mt-1 font-mono">Your latest trades</p>
          </div>
          <div className="divide-y divide-border/40">
            {transactions.map((tx) => (
              <div key={tx.id} className="px-6 py-4 flex items-center justify-between hover:bg-background/40 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'BUY' ? 'bg-success/20' : 'bg-error/20'
                    }`}>
                    {tx.type === 'BUY' ? (
                      <TrendingUp className="w-5 h-5 text-success" />
                    ) : (
                      <TrendingDown className="w-5 h-5 text-error" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{tx.stockSymbol}</p>
                    <p className="text-sm text-muted-foreground">
                      <span className={tx.type === 'BUY' ? 'text-success' : 'text-error'}>{tx.type}</span>
                      {' '}• <span className="font-mono">{tx.quantity}</span> shares
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-foreground font-mono">₹{(tx.price * tx.quantity).toLocaleString("en-IN")}</p>
                  <p className="text-sm text-muted-foreground font-mono">{new Date(tx.timestamp).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
