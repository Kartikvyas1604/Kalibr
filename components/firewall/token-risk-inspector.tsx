"use client";

import { useCallback, useState } from "react";
import { AlertCircle, RefreshCw, Search, ShieldAlert, ShieldCheck } from "lucide-react";
import { FormattedNumber } from "@/components/ui/formatted-number";
import { TOKEN_RISK_CATALOG } from "@/lib/aegis-data";
import type { TokenRiskProfile } from "@/lib/aegis-types";
import { cn } from "@/lib/utils";

const QUICK_TOKENS = ["SOL", "WBTC", "JUP", "BONK", "DEV-RISK"] as const;

export function TokenRiskInspector() {
  const [query, setQuery] = useState("BONK");
  const [simulateOutage, setSimulateOutage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<TokenRiskProfile | null>(
    () => TOKEN_RISK_CATALOG.find((t) => t.symbol === "BONK") ?? null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchRisk = useCallback(async (mintOrSymbol: string, outage: boolean) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs = outage ? "?simulateOutage=true" : "";
      const res = await fetch(`/api/token-risk/${encodeURIComponent(mintOrSymbol)}${qs}`);
      const data = (await res.json()) as {
        profile?: TokenRiskProfile;
        message?: string;
      };
      if (!res.ok || !data.profile) {
        setProfile(null);
        setErrorMsg(data.message ?? `Upstream oracle failed closed (HTTP ${res.status}).`);
        return;
      }
      setProfile(data.profile);
    } catch {
      setProfile(null);
      setErrorMsg("Network error reaching /api/token-risk. Fail-closed safety active.");
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <section className="rounded-2xl border border-white/10 bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            98-Byte RiskAttestation Token Inspector
          </h2>
          <p className="text-xs text-ink-secondary">
            Live lookup via <code className="font-mono text-[11px]">/api/token-risk/[mint]</code>{" "}
            · Data powered by CoinGecko API
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !simulateOutage;
            setSimulateOutage(next);
            void fetchRisk(query, next);
          }}
          className={cn(
            "rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors duration-100",
            simulateOutage
              ? "border-blocked/40 bg-blocked/15 text-blocked"
              : "border-white/15 bg-inset text-ink-secondary hover:text-ink"
          )}
        >
          {simulateOutage ? "503 Outage Active (Reset)" : "Simulate 503 Fail-Closed"}
        </button>
      </div>

      {/* Quick Tokens + Search */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_TOKENS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => {
                setQuery(sym);
                void fetchRisk(sym, simulateOutage);
              }}
              className={cn(
                "rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors duration-100",
                query.toUpperCase() === sym
                  ? "border-armed/40 bg-armed/10 text-ink"
                  : "border-white/10 bg-inset text-ink-secondary hover:text-ink"
              )}
            >
              {sym}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchRisk(query, simulateOutage);
          }}
          className="flex items-center gap-2"
        >
          <label htmlFor="risk-mint-input" className="sr-only">
            Token symbol or mint address
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-muted"
              aria-hidden="true"
            />
            <input
              id="risk-mint-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="SOL, BONK, or mint..."
              className="h-8 rounded-lg border border-white/15 bg-inset pl-8 pr-3 font-mono text-xs text-ink placeholder:text-ink-muted"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-8 rounded-lg bg-elevated px-3 text-xs font-medium text-ink hover:bg-white/10 disabled:opacity-50"
          >
            Inspect
          </button>
        </form>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-16 animate-pulse rounded-xl border border-white/10 bg-inset"
            />
          ))}
        </div>
      ) : errorMsg ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blocked/35 bg-blocked/10 p-4 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blocked" aria-hidden="true" />
            <div>
              <div className="font-mono font-semibold text-blocked">
                HTTP 503 / Fail-Closed Safety Triggered
              </div>
              <p className="mt-0.5 text-ink-secondary">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSimulateOutage(false);
              void fetchRisk(query, false);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 bg-surface px-3 font-mono text-xs text-ink hover:bg-elevated"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : profile ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-white/10 bg-inset p-3">
            <div className="text-[10px] font-mono uppercase text-ink-muted">
              {profile.symbol} Price
            </div>
            <div className="mt-1">
              <FormattedNumber
                value={profile.priceUsd}
                type="token_price"
                context="detailed"
                copyable
                className="text-sm font-semibold text-ink"
              />
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-inset p-3">
            <div className="text-[10px] font-mono uppercase text-ink-muted">Pool Liq</div>
            <div className="mt-1">
              <FormattedNumber
                value={profile.poolLiquidityUsd}
                type="fiat_value"
                context="compact"
                className="text-sm font-semibold text-ink"
              />
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-inset p-3">
            <div className="text-[10px] font-mono uppercase text-ink-muted">Top-10 Hold</div>
            <div className="mt-1 font-mono tnum text-sm font-semibold text-ink">
              {(profile.top10HolderBps / 100).toFixed(1)}%
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-inset p-3">
            <div className="text-[10px] font-mono uppercase text-ink-muted">Vol / Unc</div>
            <div className="mt-1 font-mono tnum text-sm font-semibold text-ink">
              {profile.realizedVolBps} / {profile.uncertaintyBps}
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-white/10 bg-inset p-3">
            <div className="text-[10px] font-mono uppercase text-ink-muted">Authorities</div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-xs">
              {profile.mintAuthorityActive || profile.freezeAuthorityActive ? (
                <>
                  <ShieldAlert className="h-3.5 w-3.5 text-blocked" aria-hidden="true" />
                  <span className="text-blocked">MINT/FREEZE</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-armed" aria-hidden="true" />
                  <span className="text-armed">CLEAN</span>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
