import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    product: "Kalibr",
    engine: "KALIBR-1",
    specVersion: "3.0",
    lanes: ["FAST_LANE", "DEEP_RISK_LANE", "PASSKEY_OVERRIDE"],
    timestamp: new Date().toISOString(),
  });
}
