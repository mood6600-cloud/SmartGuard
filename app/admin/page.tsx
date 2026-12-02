 "use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";

type Visit = {id:string;phone:string;ip_address:string;user_agent:string;created_at:string;consented_at:string};
export default function Admin() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [session,setSession]=useState(false); const [visits,setVisits]=useState<Visit[]>([]);
  const [error,setError]=useState(""); const [loading,setLoading]=useState(false);

  async function load() {
    setLoading(true); setError("");
    const {data,error}=await supabaseBrowser.from("visits").select("id,phone,ip_address,user_agent,created_at,consented_at").order("created_at",{ascending:false}).limit(200);
    if(error) setError("تعذر تحميل الزيارات. تأكد من تسجيل الدخول وصلاحيات المدير.");
    else setVisits((data||[]) as Visit[]);
    setLoading(false);
  }
  useEffect(()=>{supabaseBrowser.auth.getSession().then(({data})=>{if(data.session){setSession(true);load();}})},[]);
  async function login(e:React.FormEvent){e.preventDefault();setError("");const {error}=await supabaseBrowser.auth.signInWithPassword({email,password});if(error){setError("بيانات الدخول غير صحيحة.");return;}setSession(true);load();}
  async function logout(){await supabaseBrowser.auth.signOut();setSession(false);setVisits([]);}
  if(!session) return <main className="admin"><h1>لوحة التحكم</h1><p className="muted">تسجيل دخول المدير عبر حساب Supabase Auth.</p><form onSubmit={login}><label>البريد الإلكتروني</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/><label>كلمة المرور</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/><button>تسجيل الدخول</button></form>{error&&<p className="error">{error}</p>}</main>;
  return <main className="admin"><div className="toolbar"><div><h1>لوحة الزيارات</h1><p className="muted">آخر 200 زيارة وافق أصحابها على مشاركة البيانات.</p></div><button style={{width:"auto",marginInlineStart:"auto"}} onClick={load}>تحديث</button><button style={{width:"auto"}} onClick={logout}>خروج</button></div>
    {error&&<p className="error">{error}</p>}{loading&&<p>جارٍ التحميل...</p>}
    <div className="tablewrap"><table><thead><tr><th>الهاتف</th><th>عنوان IP</th><th>وقت الزيارة</th><th>الجهاز / المتصفح</th></tr></thead><tbody>{visits.map(v=><tr key={v.id}><td>{v.phone}</td><td>{v.ip_address}</td><td>{new Date(v.created_at).toLocaleString("ar")}</td><td style={{maxWidth:300,overflow:"hidden",textOverflow:"ellipsis"}}>{v.user_agent}</td></tr>)}</tbody></table>{!loading&&visits.length===0&&<p className="muted">لا توجد زيارات حتى الآن.</p>}</div>
  </main>;
}