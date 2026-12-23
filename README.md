<div align="center">
  <br />
  <img src="public/images/kalibr-mark.svg" alt="Kalibr Sculptural K-Caliper Mark" width="72" height="72" />
  <h1>Kalibr</h1>
  <p><strong>Bots trade the alpha. Passkeys hold the keys.</strong></p>
  <p>
    Non-custodial AI trading &amp; copy-trading terminal powered by
    <strong>Flash-Guard Atomic Smart Vaults</strong>, browser <strong>WebAuthn (<code>secp256r1</code>)</strong> hardware co-signing, and the <strong><code>KALIBR-1</code></strong> fixed-point quantitative risk engine.
  </p>
  <p>
    <code>Next.js 16.5</code> · <code>React 19</code> · <code>TypeScript Strict</code> · <code>WebAuthn P-256</code> · <code>BigInt Risk Math</code>
  </p>
  <br />
  <img src="public/images/kalibr-quant-surface.jpg" alt="Kalibr Quantitative Risk Surface" width="100%" />
</div>

---

## The Thesis

Autonomous trading agents and copy-trading marketplaces face a structural custody impasse:

1. **Hot-wallet delegation is fatal:** Handing a trading bot an unconstrained private key exposes 100% of user capital to a single prompt injection, dependency compromise, or strategy bug—draining a wallet in 400 milliseconds.
2. **Static spend limits fail during volatility:** A fixed $10,000/hour trade limit lets an autonomous bot bet full size into violent flash crashes, thin illiquid pools, or active mint/freeze rug tokens.

**Kalibr resolves both problems at the protocol and terminal boundary.** Capital remains inside the user's non-custodial Smart Vault PDA (`zero admin withdrawal authority`). Bots can only construct atomic swaps that settle directly back into the vault's own destination token account, bounded continuously by **`KALIBR-1` fixed-point risk math** and hardware **FaceID / TouchID (`secp256r1`)** escalation.

<table>
  <tr>
    <td width="50%" align="center">
      <img src="public/images/kalibr-vault-cube.jpg" alt="Kalibr Flash-Guard Hardware Vault" width="100%" />
      <br />
      <sub><strong>Flash-Guard Smart Vault</strong> — Trade-only delegate scope with zero-skim atomicity and owner-only exit.</sub>
    </td>
    <td width="50%" align="center">
      <img src="public/images/kalibr-passkey-iris.jpg" alt="Kalibr WebAuthn secp256r1 Biometric Enclave" width="100%" />
      <br />
      <sub><strong>WebAuthn P-256 Enclave</strong> — Over-limit or flagged trades escalate to hardware FaceID / TouchID co-sign.</sub>
    </td>
  </tr>
</table>

---

## System Architecture

### 1. Single-Transaction Atomic Flash-Guard Pipeline

Every autonomous or strategy-delegated trade executes inside one atomic transaction. If even **1 base unit** is skimmed or `finalize_guarded_swap` is omitted, the entire transaction reverts before any funds leave the vault.

```mermaid
flowchart LR
    A["Delegate Bot<br/>Builds Swap Intent"] --> B{"KALIBR-1<br/>Dual-Lane Router"}

    B -->|"Blue-Chip ≤ S_max(t)<br/>Pyth ≤ 15s"| C["ix[0] Fast Lane<br/>0ms Off-Chain Latency"]
    B -->|"Long-Tail ≤ S_max(t)<br/>Quorum ≤ 30s"| D["ix[0] Ed25519SigVerify<br/>98B RiskAttestation"]
    B -->|"Over-Cap / Flagged<br/>HardwareBiometricRequired"| E["ix[0] Secp256r1SigVerify<br/>WebAuthn Low-S 64B"]

    C --> F["ix[1] begin_guarded_swap<br/>Introspects ix[3] + Snapshots Balance"]
    D --> F
    E --> F

    F --> G["ix[2..k] On-Chain SPL Swap<br/>Executor ATA → Vault Dest ATA"]
    G --> H["ix[k+1] finalize_guarded_swap<br/>Asserts Δ_dest ≥ min_out & 0 Dust"]
```

### 2. Dual-Lane Execution & 3-Tier Failover Posture

| Operational Tier | Trigger Condition | Autonomous Scope | Effective Spend Cap |
| :--- | :--- | :--- | :--- |
| **Tier 1 · Normal Quorum** | Risk Quorum `≤ 30s` & Pyth `≤ 15s` | Blue-Chip Fast Lane + Long-Tail Deep Risk Lane | `100%` of `S_max(t)` |
| **Tier 2 · Pyth Fallback** | Off-chain Risk Quorum stale (`> 30s`) | Long-tail blocked; Blue-chip stop-losses & `REDUCE_ONLY` live | `50%` of `S_max(t)` |
| **Tier 3 · Direct Owner Exit** | Any backend/oracle outage | Autonomous bots halted; Owner Wallet + Passkey exit 100% | Unlimited (Owner Only) |

---

## `KALIBR-1` Quantitative Risk Engine

Zero floating-point types (`f32`/`f64`) exist in core risk calculations. All equations run on deterministic `bigint` integer scales (`QUOTE_SCALE = 10^6`, `PRICE_SCALE = 10^9`, `BPS_SCALE = 10_000`) with strict **vault-favoring rounding**.

### Equation 1 — Dynamic Volatility & Uncertainty Spend Cap (Floor-Rounded)

$$
S_{\max}(t) = \operatorname{clamp}\!\left(\left\lfloor \frac{S_{\text{base}}}{1 + \lambda_1 \cdot \epsilon_t + \lambda_2 \cdot \left(\frac{\sigma_t}{\sigma_{\text{ref}}}\right)^2} \right\rfloor, \; S_{\text{floor}}, \; S_{\text{hard\_cap}}\right)
$$

### Equation 2 — Rolling 24-Hour Intraday Drawdown Kill-Switch (Ceiling-Rounded)

$$
\text{DrawdownBps}(t) = \left\lceil \frac{\max(0, \; \text{HWM}_{24h} - E_t) \cdot 10{,}000}{\max(1, \; \text{HWM}_{24h})} \right\rceil
$$

When `DrawdownBps(t) >= max_drawdown_bps` (default `300 bps` / `3.00%`), the vault trips atomically to `REDUCE_ONLY`, blocking all risk-increasing entries until the owner explicitly unlocks with a Passkey signature.

### Equation 4 — High-Water Mark Strategy Fee Split (Floor-Rounded)

$$
\text{PerfFee} = \left\lfloor \frac{\max(0, \; E_{\text{realized}} - \text{StrategyHWM}) \cdot \text{fee\_bps}}{10{,}000} \right\rfloor
$$

Accrues strictly on new net realized profit above the strategy's High-Water Mark, split atomically `75%` to the Strategy Creator and `25%` to the Kalibr Treasury.

### Reference BigInt Implementation (`lib/kalibr-math.ts`)

```ts
export function computeDynamicSpendCap(params: DynamicCapParams): bigint {
  const lambda1 = params.lambda1 ?? 4n;
  const lambda2 = params.lambda2 ?? 2n;
  const safeRef = params.sigmaRefBps > 0n ? params.sigmaRefBps : 1n;

  const refSq = safeRef * safeRef;
  const volSq = params.realizedVolBps * params.realizedVolBps;

  const denom =
    BPS_SCALE * refSq +
    lambda1 * params.uncertaintyBps * refSq +
    lambda2 * BPS_SCALE * volSq;

  const rawCap = (params.sBaseQuote * BPS_SCALE * refSq) / denom;

  let clamped = rawCap;
  if (clamped < params.sFloorQuote) clamped = params.sFloorQuote;
  if (clamped > params.sHardCapQuote) clamped = params.sHardCapQuote;

  if (params.tier === "TIER_2_PYTH_FALLBACK") {
    return mulDivFloor(clamped, 5_000n, BPS_SCALE);
  }
  if (params.tier === "TIER_3_OWNER_EXIT") {
    return 0n;
  }
  return clamped;
}

export function computeDrawdownBps(
  hwm24hQuote: bigint,
  currentEquityQuote: bigint,
  maxDrawdownBps: bigint
): DrawdownResult {
  const equityDropQuote =
    hwm24hQuote > currentEquityQuote ? hwm24hQuote - currentEquityQuote : 0n;
  const safeHwm = hwm24hQuote > 1n ? hwm24hQuote : 1n;
  const drawdownBps = mulDivCeil(equityDropQuote, BPS_SCALE, safeHwm);

  return {
    drawdownBps,
    killSwitchTripped: drawdownBps >= maxDrawdownBps,
    equityDropQuote,
  };
}
```

---

## Cryptographic Wire Contracts & WebAuthn `secp256r1`

### Binary Layouts (Little-Endian)

- **128-Byte Canonical Co-Sign Intent (`raw_128_bytes`):**
  `vault_pubkey (32B) || target_mint (32B) || quote_mint (32B) || amount_in (8B u64) || min_out (8B u64) || nonce (8B u64) || expires_at_ts (8B i64)`
- **98-Byte Oracle `RiskAttestation`:**
  `vault_pubkey (32B) || token_mint (32B) || quote_price_usd_e6 (8B u64) || pool_liquidity_usd_e6 (8B u64) || top10_bps (2B u16) || risk_flags (1B u8) || uncertainty_bps (2B u16) || realized_vol_bps (2B u16) || source_count (1B u8) || expires_at_ts (8B i64)`

### ASN.1 DER → Low-S Normalizer (`lib/webauthn.ts`)

Browser `navigator.credentials.get()` returns variable-length ASN.1 DER signatures that may carry high-$S$ values. Kalibr normalizes every signature to 64-byte raw `(r || s)` with $s \le N / 2$ for on-chain `Secp256r1SigVerify` verification:

```ts
export function derToLowSRaw64(der: Uint8Array): Uint8Array {
  if (der.length < 8 || der[0] !== 0x30) throw new Error("INVALID_DER_SEQUENCE");
  let idx = 2;
  if (der[idx] !== 0x02) throw new Error("INVALID_DER_R_TAG");
  const rLen = der[idx + 1];
  if (rLen === undefined) throw new Error("INVALID_DER_R_LEN");
  const rBytes = der.slice(idx + 2, idx + 2 + rLen);
  idx += 2 + rLen;

  if (der[idx] !== 0x02) throw new Error("INVALID_DER_S_TAG");
  const sLen = der[idx + 1];
  if (sLen === undefined) throw new Error("INVALID_DER_S_LEN");
  const sBytes = der.slice(idx + 2, idx + 2 + sLen);

  const r = bytesToBigInt(rBytes);
  let s = bytesToBigInt(sBytes);
  if (s > P256_HALF_N) {
    s = P256_N - s;
  }

  const out = new Uint8Array(64);
  out.set(bigIntToFixed32(r), 0);
  out.set(bigIntToFixed32(s), 32);
  return out;
}
```

---

## Terminal Surfaces & API Endpoints

| Surface / Endpoint | Responsibility |
| :--- | :--- |
| `/` | Interactive `KALIBR-1` Risk Calibrator, 4-step atomic instruction inspector, and live 3-Tier Posture switcher |
| `/vault` | 3-step Wallet + WebAuthn `secp256r1` Passkey + Vault PDA setup, `-3.5%` drawdown kill-switch drill, policy sliders, delegate manager |
| `/marketplace` | On-chain indexed strategy grid with SVG equity curves and **Delegate With Guardrails** HWM drawer |
| `/firewall` | Interactive Safe vs. Risky trade triggers, expandable `TxProofCard` proofs, `TokenRiskInspector`, and Passkey Co-Sign Modal |
| `GET /api/health` | Terminal engine & lane readiness telemetry |
| `GET /api/token-risk/[mint]` | Zod-validated token risk profile lookup with fail-closed `503` simulation |
| `POST /api/cosign` | Canonical 128-byte co-sign intent validation and expiry scheduling |

---

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Verify strict TypeScript, ESLint, and Next.js 16 production build
npm run typecheck && npm run lint && npm run build

# Start production server
npm run start
```

---

## Current Scope & Rollout Roadmap

- **Implemented in This Repository:** The complete Next.js 16.5.3 institutional web terminal (`/` sandbox, `/vault`, `/marketplace`, `/firewall`), deterministic `bigint` `KALIBR-1` risk engine, real browser WebAuthn ES256 (`secp256r1`) key registration & Low-S signing primitives, institutional number-formatting engine, and Zod-validated Route Handlers. Simulated trade execution scenarios on `/firewall` are explicitly marked as Devnet sandbox traces (`SIMULATED DEVNET TRACE`) without faked mainnet claims.
- **Protocol & Multi-Chain Expansion Roadmap:** Anchor on-chain `kalibr_vault` + Devnet AMM programs (`Gate 1–5`), 1M+ Trident/proptest invariant fuzzing, independent security audit with staged mainnet TVL caps, followed by Phase 2 EVM parity (`EIP-7951` P-256 precompile + `EIP-7702` + Circle CCTP V2) and Phase 3 decentralized oracle staking.

---

<div align="center">
  <sub>Kalibr · Non-Custodial Autonomous Trading Terminal · Data powered by CoinGecko API &amp; Pyth Network On-Chain Feeds</sub>
</div>
