"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useApi } from "@/hooks/use-api";
import { api, type SavedSip } from "@/lib/api";
import { formatWholeINR } from "@/lib/format";
import { SIP_LIMITS, simulateSip } from "@/lib/sip";
import Link from "next/link";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, History, Calculator, ArrowRight } from "lucide-react";

export default function SIPPage() {
  const { user } = useAuth();
  const [amount, setAmount] = useState(5000);
  const [months, setMonths] = useState(60);
  const [expected, setExpected] = useState(12);
  const [fundName, setFundName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { data: savedSimulations = [], reload } = useApi("sip", api.sip.list);

  const { fv, series, totalInvested: invested, profit } = useMemo(
    () => simulateSip(amount, months, expected),
    [amount, months, expected]
  );

  const handleSave = async () => {
    if (!user || !fundName.trim()) return;

    setSaving(true);
    setError("");
    try {
      await api.sip.simulate(fundName, amount, months, expected);
      setFundName("");
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this projection.");
    } finally {
      setSaving(false);
    }
  };

  const loadSimulation = (sim: SavedSip) => {
    setFundName(sim.fundName);
    setAmount(sim.sipAmount);
    setMonths(sim.durationMonths);
    setExpected(sim.expectedReturn);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">SIP Calculator</h1>
          <p className="text-muted-foreground mt-2">Plan your wealth creation journey</p>
        </div>
        {!user && (
          <Link href="/login" className="btn-primary px-6 py-3">
              Login to Save
            </Link>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        {/* Calculator */}
        <div className="space-y-6">
          <div className="p-6 rounded-2xl border border-border/40 bg-card">
            <div className="flex items-center gap-2 mb-6">
              <Calculator className="w-5 h-5 text-foreground" />
              <h2 className="text-xl font-semibold">Configuration</h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Name (needed to save)</label>
                <input
                  value={fundName}
                  onChange={(e) => setFundName(e.target.value)}
                  placeholder="e.g., Nifty 50 Index Fund"
                  className="w-full px-4 py-3 bg-card border border-border/40 rounded-lg text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-border focus:ring-1 focus:ring-border transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Monthly Investment (₹)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(Math.min(SIP_LIMITS.maxAmount, Math.max(0, Number(e.target.value))))}
                  className="w-full px-4 py-3 bg-card border border-border/40 rounded-lg text-foreground font-bold font-mono focus:outline-none focus:border-border focus:ring-1 focus:ring-border transition-all"
                />
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Duration (Months)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="12"
                    max="360"
                    step="12"
                    value={months}
                    onChange={(e) => setMonths(Number(e.target.value))}
                    className="flex-1 accent-foreground cursor-pointer"
                  />
                  <span className="w-16 text-right font-medium text-foreground">{months}m</span>
                </div>
              </div>
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Expected Return (% p.a)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="5"
                    max="30"
                    step="0.5"
                    value={expected}
                    onChange={(e) => setExpected(Number(e.target.value))}
                    className="flex-1 accent-foreground cursor-pointer"
                  />
                  <span className="w-16 text-right font-medium text-foreground">{expected}%</span>
                </div>
              </div>
            </div>

            {/* Chart */}
            <div className="mt-8 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <XAxis
                    dataKey="month"
                    stroke="rgba(255,255,255,0.2)"
                    tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }}
                    type="number"
                    domain={["dataMin", "dataMax"]}
                    ticks={Array.from({ length: Math.floor(months / 12) + 1 }, (_, i) => i * 12).filter((_, i, a) => a.length <= 11 || i % Math.ceil(a.length / 10) === 0)}
                    tickFormatter={(v) => `${Math.round(v / 12)}y`}
                  />
                  <YAxis
                    stroke="rgba(255,255,255,0.2)"
                    tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }}
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#10100F', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                    labelStyle={{ color: 'rgba(255,255,255,0.5)' }}
                    itemStyle={{ color: '#EDEAE3' }}
                    formatter={(v: number) => [`₹${v.toFixed(0)}`, 'Value']}
                    labelFormatter={(v) => `Month ${v}`}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#EDEAE3"
                    strokeWidth={3}
                    dot={false}
                    activeDot={{ r: 6, fill: '#EDEAE3', stroke: '#080808', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Helper Text */}
          <div className="p-5 rounded-2xl bg-card border border-border/40 text-muted-foreground text-sm flex items-start gap-3">
            <TrendingUp className="w-5 h-5 text-foreground shrink-0 mt-0.5" />
            <p>
              Investing <strong className="text-foreground font-mono">{formatWholeINR(amount)}</strong> monthly for <strong className="text-foreground font-mono">{(months / 12).toFixed(0)} years</strong> at <strong className="text-foreground font-mono">{expected}%</strong> a year would grow to <strong className="text-foreground font-mono">{formatWholeINR(fv)}</strong>. The return is an assumption, not a promise.
            </p>
          </div>
        </div>

        {/* Results & History */}
        <div className="space-y-6">
          {/* Results Card */}
          <div className="p-6 rounded-xl border border-border/40 bg-gradient-to-br from-success/10 to-transparent">
            <h2 className="text-xl font-semibold mb-6">Projection</h2>
            <div className="space-y-6">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Investment</p>
                <p className="text-2xl font-bold text-foreground font-mono">{formatWholeINR(invested)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Estimated Returns</p>
                <p className="text-2xl font-bold text-success font-mono">{formatWholeINR(profit)}</p>
              </div>
              <div className="pt-4 border-t border-border/40">
                <p className="text-sm text-muted-foreground mb-1">Maturity Value</p>
                <p className="text-4xl font-bold text-foreground font-mono">{formatWholeINR(fv)}</p>
              </div>
            </div>

            {user && (
              <button
                onClick={handleSave}
                disabled={saving || !fundName.trim()}
                className="btn-primary w-full mt-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : "Save Projection"}
              </button>
            )}
            {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
          </div>

          {/* History List */}
          {user && (
            <div className="rounded-xl border border-border/40 overflow-hidden">
              <div className="p-4 border-b border-border/40 flex items-center gap-2 bg-card">
                <History className="w-4 h-4 text-muted-foreground" />
                <h3 className="font-medium">Saved Simulations</h3>
              </div>
              <div className="max-h-[300px] overflow-y-auto">
                {savedSimulations.length > 0 ? (
                  savedSimulations.map((sim) => (
                    <button
                      type="button"
                      key={sim.id}
                      onClick={() => loadSimulation(sim)}
                      className="block w-full p-4 text-left border-b border-border/40 hover:bg-background/40 transition-colors group"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-foreground">{sim.fundName}</p>
                        <ArrowRight className="w-4 h-4 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
                      </div>
                      <p className="text-xs text-muted-foreground font-mono">
                        ₹{sim.sipAmount}/m • {sim.durationMonths}m • {sim.expectedReturn}%
                      </p>
                    </button>
                  ))
                ) : (
                  <div className="p-8 text-center text-muted-foreground/70 text-sm">
                    No saved simulations yet
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
