
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

// Separate, stricter rate limit for the developer-info endpoint to slow brute-force guessing.
const hits = new Map<string, number[]>();
function limited(ip: string, max = 10, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > max;
}

function getClientIp(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  if (limited(ip)) {
    return NextResponse.json({ error: "محاولات كثيرة." }, { status: 429 });
  }

  const expected = process.env.DEV_ACCESS_CODE;
  const provided = req.nextUrl.searchParams.get("code") || "";

  // If no dev code is configured, or it doesn't match, respond as if this endpoint doesn't exist.
  if (!expected || provided !== expected) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const userAgent = req.headers.get("user-agent") || "unknown";

  try {
    const { data, error } = await supabaseAdmin()
      .from("visits")
      .select("phone, ip_address, user_agent, consented_at")
      .order("consented_at", { ascending: false })
      .limit(50);
    if (error) throw error;

    return NextResponse.json({
      self: { ip, userAgent },
      visits: data || []
    });
  } catch (e) {
    console.error("dev-info failed", e);
    return NextResponse.json({ error: "تعذر جلب البيانات." }, { status: 500 });
  }
}
