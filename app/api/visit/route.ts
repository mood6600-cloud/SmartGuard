import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

function getClientIp(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const phone = String(body.phone || "").trim();
    const code = String(body.code || "");
    const consent = body.consent === true;
    if (!consent) return NextResponse.json({error:"الموافقة مطلوبة."},{status:400});
    if (!/^[+0-9()\\-\\s]{7,20}$/.test(phone)) return NextResponse.json({error:"رقم الهاتف غير صالح."},{status:400});
    const expectedCode = process.env.VISITOR_ACCESS_CODE;
    if (expectedCode && code !== expectedCode) return NextResponse.json({error:"رمز دخول الموقع غير صحيح."},{status:401});

    const ip = getClientIp(req);
    const userAgent = req.headers.get("user-agent") || "unknown";
    const { error } = await supabaseAdmin().from("visits").insert({
      phone, ip_address: ip, user_agent: userAgent,
      consented_at: new Date().toISOString()
    });
    if (error) throw error;

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (botToken && chatId) {
      const message = [
        "🔔 زيارة جديدة بموافقة الزائر",
        `📱 الهاتف: ${phone}`,
        `🌐 IP: ${ip}`,
        `🧭 المتصفح/الجهاز: ${userAgent.slice(0,250)}`,
        `🕒 الوقت: ${new Date().toISOString()}`
      ].join("\\n");
      const tg = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({chat_id:chatId,text:message})
      });
      if (!tg.ok) console.error("Telegram notification failed", await tg.text());
    }
    return NextResponse.json({ok:true});
  } catch (e) {
    console.error("visit submission failed",e);
    return NextResponse.json({error:"تعذر حفظ الطلب حالياً. حاول لاحقاً."},{status:500});
  }
}