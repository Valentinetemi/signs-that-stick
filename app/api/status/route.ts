import { NextResponse } from "next/server";
import { hasSignSpeakKey } from "@/lib/signspeak";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    configured: hasSignSpeakKey(),
    recognitionModel: "iris.5.glance",
    generationModel: "slg.3.md",
  });
}
