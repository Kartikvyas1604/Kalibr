# Brand — Aegis Terminal (`KALIBR-1`)

_Status: active_
_Direction: Institutional Workstation Dense × Obsidian Restraint_

## 1. Visual Identity & Surfaces

Aegis Terminal is a non-custodial AI trading firewall and Passkey-guarded Smart Vault terminal. Its aesthetic communicates cryptographic certainty, quantitative precision, and zero-hype institutional reliability.

| Token | Hex | Role |
|---|---|---|
| `--bg-canvas` | `#07090D` | Primary obsidian terminal canvas (never pure `#000000`) |
| `--bg-surface` | `#0F141D` | Elevated card & panel surfaces |
| `--bg-elevated` | `#151C28` | Interactive hover surfaces, drawers, nested inspection trays |
| `--border-hairline` | `rgba(148, 163, 184, 0.14)` | Crisp 1px structural containment |
| `--text-primary` | `#F8FAFC` | Primary headings, active labels, key numeric readouts |
| `--text-secondary` | `#94A3B8` | Supporting labels, table headers, secondary metadata |
| `--text-muted` | `#64748B` | Captions, timestamps, inactive breadcrumbs |

## 2. Semantic Signal Palette (Strict Functional Use Only)

| Signal | Hex | Meaning |
|---|---|---|
| Armed / Fast Lane | `#10B981` | Vault armed, 0ms Pyth Fast Lane execution, invariant passed |
| Tier-2 Fallback / Caution | `#F59E0B` | Tier-2 on-chain Pyth fallback (50% cap), elevated volatility throttle |
| Blocked / Kill-Switch | `#EF4444` | Atomic revert, `REDUCE_ONLY` drawdown breach, honeypot/mint flag |
| Hardware Passkey | `#8B5CF6` | WebAuthn `secp256r1` FaceID/TouchID binding & biometric override |

## 3. Typography & Numeric Discipline

- **UI / Display Sans:** `Geist` (`--font-geist-sans`) — tight tracking (`-0.025em`) on headings, 3 weights max (`400`, `500`, `600`).
- **Telemetry / Crypto Mono:** `JetBrains Mono` / `Geist Mono` (`--font-geist-mono`) — mandatory `tabular-nums` on every price, balance, percentage, drawdown bps, byte offset, and address.
- **Number Spec:** Strictly follows zero-subscript (`0.0₄58`), no scientific notation, `--` for null/NaN, and raw precision clipboard copy.

## 4. Voice & Trust Principles

- **Show, don't promise:** Lead with interactive `KALIBR-1` math and atomic instruction proof before asking for wallet signatures.
- **Honest states:** Never fake confirmations, balances, or upstream feeds; surface exact error reasons and actionable recovery.
- **Attribution:** Display `Data powered by CoinGecko API` and `Pyth Network On-Chain Feeds` wherever external market telemetry renders.
