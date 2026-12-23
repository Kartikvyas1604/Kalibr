import { NextResponse } from "next/server";
import { CoSignRequestSchema } from "@/lib/aegis-types";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = CoSignRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_FAILED",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const nowSec = Math.floor(Date.now() / 1000);
  return NextResponse.json({
    accepted: true,
    cosignId: `cs-${nowSec}-${parsed.data.nonce}`,
    expiresAtTs: nowSec + 60,
    canonicalIntentBytes: 128,
    requiredPrecompile: "Secp256r1SigVerify1111111111111111111111111",
    payload: parsed.data,
  });
}
