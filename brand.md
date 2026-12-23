# Brand — Kalibr (`KALIBR-1`)

_Status: active_
_Direction: Stark Minimal Pure Black & White × Swiss Precision Workstation_

## 1. Visual Identity & Pure Monochrome Surfaces

Kalibr is a non-custodial autonomous trading and Flash-Guard Smart Vault terminal. Its pure black-and-white visual language eliminates decorative noise so capital constraints, cryptographic proofs, and quantitative thresholds read with unmistakable clarity.

| Token | Hex | Role |
|---|---|---|
| `--bg-canvas` | `#000000` | Pure black primary canvas (requested explicitly by user) |
| `--bg-surface` | `#0A0A0A` | Elevated primary cards & terminal panels |
| `--bg-elevated` | `#141414` | Interactive hover states, drawers, nested inspection trays |
| `--bg-inset` | `#050505` | Recessed numeric inputs, code blocks, metric bays |
| `--border-hairline` | `rgba(255, 255, 255, 0.12)` | Crisp 1px structural containment |
| `--border-strong` | `rgba(255, 255, 255, 0.28)` | Active selection & focus boundaries |
| `--text-primary` | `#FFFFFF` | Primary headings, active labels, key numeric readouts, primary CTA fill |
| `--text-secondary` | `#A3A3A3` | Supporting labels, table headers, secondary descriptions |
| `--text-muted` | `#737373` | Captions, timestamps, inactive metadata |

## 2. Monochrome Signal Discipline

- **Primary Action:** Solid `#FFFFFF` fill with `#000000` text (`hover:bg-[#E5E5E5]`).
- **Active / Armed Indicator:** High-contrast white badge/border (`#FFFFFF`) with crisp geometric check or pulse dot.
- **Warning / Caution:** Subtle neutral dashed border + `#D4D4D4` contrast callout.
- **Blocked / Kill-Switch:** Inverted stark high-contrast alert badge or restrained micro-dot (`4px–6px`) so the page remains unmistakably pure black & white.

## 3. Editorial & Technical Typography

- **Editorial Display Accent:** `Instrument Serif` (`--font-display`) — reserved for signature hero contrast words so headlines feel authored, never generic SaaS.
- **UI Sans:** `Plus Jakarta Sans` (`--font-sans`) — clean geometric proportions, tight tracking (`-0.025em`) on headings.
- **Quantitative Mono:** `IBM Plex Mono` (`--font-mono`) — mandatory `tabular-nums` on every price, balance, percentage, drawdown bps, byte offset, and address.

## 4. Product Mark & Visual Assets

- **Kalibr Mark:** Precision geometric caliper-fulcrum SVG emblem (`KalibrLogo`) in crisp `#FFFFFF` / `#000000`.
- **Hardware & Architectural Visuals (`public/images/`):** Monochrome Swiss industrial renders of the Kalibr Vault monolith, Passkey biometric iris, and `KALIBR-1` calibration wave surface.
