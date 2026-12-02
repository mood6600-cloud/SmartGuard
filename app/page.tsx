"use client";
import { FormEvent, useEffect, useState } from "react";

type DevVisit = { phone: string; ip_address: string; user_agent: string; consented_at: string };

export default function Home() {
  const [phone,setPhone] = useState("");
  const [code,setCode] = useState("");
  const [consent,setConsent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [ok,setOk] = useState(false);

  const [devSelf,setDevSelf] = useState<{ip:string; userAgent:string} | null>(null);
  const [devVisits,setDevVisits] = useState<DevVisit[]>([]);
  const [devLoading,setDevLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const devCode = params.get("dev");
    if (!devCode) return;
    setDevLoading(true);
    fetch(`/api/dev-info?code=${encodeURIComponent(devCode)}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) { setDevSelf(data.self); setDevVisits(data.visits || []); }
      })
      .catch(() => {})
      .finally(() => setDevLoading(false));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault(); setMessage(""); setOk(false);
    if (!consent) { setMessage("يرجى الموافقة على إشعار الخصوصية للمتابعة."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/visit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone,code,consent})});
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "تعذر إرسال البيانات");
      setOk(true); setMessage("تم استلام طلبك بنجاح. شكراً لك!");
      setPhone(""); setCode("");
    } catch(err) { setMessage(err instanceof Error ? err.message : "حدث خطأ غير متوقع"); }
    finally { setBusy(false); }
  }

  return <main className="shell">
    <header className="top"><h1>مركز التواصل</h1><p>رسائل آمنة وسهلة الاستخدام</p></header>
    <section className="content">
      {devLoading && <div className="bubble">جارٍ تحميل لوحة المطور...</div>}
      {devSelf && (
        <div className="bubble" style={{textAlign:"right"}}>
          <strong>لوحة المطور</strong>
          <p>جهازك الحالي — IP: {devSelf.ip}</p>
          <p style={{wordBreak:"break-all"}}>المتصفح: {devSelf.userAgent}</p>
          <hr/>
          <strong>آخر {devVisits.length} زيارة</strong>
          <div style={{maxHeight:300, overflowY:"auto", fontSize:"0.85em"}}>
            {devVisits.length === 0 && <p>لا توجد زيارات مسجلة بعد.</p>}
            {devVisits.map((v,i) => (
              <div key={i} style={{borderBottom:"1px solid #ccc", padding:"6px 0"}}>
                <div>📱 {v.phone}</div>
                <div>🌐 {v.ip_address}</div>
                <div style={{wordBreak:"break-all"}}>🧭 {v.user_agent}</div>
                <div>🕒 {new Date(v.consented_at).toLocaleString("ar")}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="bubble">مرحباً بك 👋<br/>يسعدنا تواصلك معنا. أدخل رقم هاتفك للمتابعة.</div>
      <form onSubmit={submit}>
        <label htmlFor="phone">رقم الهاتف</label>
        <input id="phone" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="مثال: +974 XXXXXXXX" autoComplete="tel" required minLength={7} maxLength={20}/>
        {process.env.NEXT_PUBLIC_SHOW_ACCESS_CODE === "true" && <>
          <label htmlFor="code">رمز دخول الموقع</label>
          <input id="code" type="password" value={code} onChange={e=>setCode(e.target.value)} autoComplete="off" placeholder="أدخل رمز الموقع"/>
        </>}
        <label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>أوافق على إرسال رقم هاتفي وتسجيل عنوان IP العام ونوع المتصفح/الجهاز ووقت الزيارة لغرض التواصل وإدارة الزيارات. لن يتم جمع كلمة مرور الهاتف أو بياناته السرية.</span></label>
        <button disabled={busy}>{busy ? "جارٍ الإرسال..." : "متابعة"}</button>
      </form>
      {message && <div className={ok?"success":"error"} role="status">{message}</div>}
      <p className="notice">لا تدخل كلمة مرور هاتفك أو حساباتك الشخصية هنا. رمز الدخول، إن فُعّل، خاص بهذا الموقع فقط.</p>
    </section>
  </main>;
}
