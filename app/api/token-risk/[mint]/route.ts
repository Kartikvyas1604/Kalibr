import { NextResponse } from "next/server";
import { TOKEN_RISK_CATALOG } from "@/lib/aegis-data";
import { TokenRiskProfileSchema } from "@/lib/aegis-types";

export async function GET(
  request: Request,
  context: { params: Promise<{ mint: string }> }
) {
  const { mint } = await context.params;
  const url = new URL(request.url);

  if (url.searchParams.get("simulateOutage") === "true") {
    return NextResponse.json(
      {
        error: "RISK_ORACLE_UNAVAILABLE",
        message:
          "Deep Risk Lane failed closed (503). Tier 2 on-chain Pyth fallback remains active for blue-chip exits.",
        tierFallback: "TIER_2_PYTH_FALLBACK",
      },
      { status: 503 }
    );
  }

  const normalized = mint.trim();
  const profile = TOKEN_RISK_CATALOG.find(
    (item) =>
      item.mint.toLowerCase() === normalized.toLowerCase() ||
      item.symbol.toLowerCase() === normalized.toLowerCase()
  );

  if (!profile) {
    return NextResponse.json(
      {
        error: "TOKEN_PROFILE_NOT_FOUND",
        message: `No RiskAttestation profile indexed for mint "${normalized}". Autonomous entry blocked by policy.`,
      },
      { status: 404 }
    );
  }

  const validated = TokenRiskProfileSchema.parse(profile);
  return NextResponse.json({
    profile: validated,
    attestationBytes: 98,
    quorumThreshold: "3-of-5 Ed25519",
    fetchedAtIso: new Date().toISOString(),
  });
}
