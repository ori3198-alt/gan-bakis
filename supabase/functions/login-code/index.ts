// קשת בגן: שליחת קוד כניסה במייל (עובד גם בתוך האפליקציה באייפון, בלי לצאת לדפדפן).
// הקוד נוצר ע"י Supabase (generateLink) ונשלח דרך Resend בעיצוב בעברית. האימות נעשה בדפדפן עם verifyOtp.
import { createClient } from 'npm:@supabase/supabase-js@2';
const FROM = 'קשת בגן <hello@keshetbagan.online>';
const KEY = Deno.env.get('RESEND_API_KEY') ?? '';
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const ROLES = ['גננת', 'סייעת', 'הורה', 'אחר'];

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  let p: any = {}; try { p = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const email = String(p.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) return json({ error: 'bad_email' }, 400);
  if (!KEY) return json({ error: 'not_configured' }, 500);
  // הגבלות נגד שימוש לרעה: קוד אחד לדקה לכל כתובת, עד 5 בשעה לכתובת, ועד 60 בשעה לכל האתר
  const { data: lim } = await admin.rpc('login_code_allowed', { p_email: email });
  if (lim === false) return json({ error: 'rate' }, 429);
  const c = p.consent || {};
  const meta = c.terms ? { kb_terms: new Date().toISOString(), kb_mkt: !!c.mkt, kb_role: ROLES.includes(c.role) ? c.role : 'אחר' } : {};
  // משתמשת קיימת: magiclink. חדשה: רק אם אישרה תקנון
  const { data: exists } = await admin.rpc('email_exists', { p_email: email });
  let isNew = !exists;
  if (isNew && !c.terms) return json({ error: 'need_terms' }, 400);
  let r: any = isNew ? { error: true } : await admin.auth.admin.generateLink({ type: 'magiclink', email });
  if (r.error) {
    if (!c.terms) return json({ error: 'need_terms' }, 400);
    const pw = crypto.randomUUID() + crypto.randomUUID();
    r = await admin.auth.admin.generateLink({ type: 'signup', email, password: pw, options: { data: meta } });
    if (r.error) return json({ error: 'gen_failed' }, 500);
  }
  const code = (r.data as any).properties?.email_otp;
  if (!code) return json({ error: 'gen_failed' }, 500);
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:480px;margin:auto;background:#fdf6ec;border-radius:18px;padding:26px;color:#33302b;text-align:center">
<h2 style="color:#3f5d48;margin:0 0 8px">🌈 קשת בגן</h2><p style="font-size:17px;margin:0">${isNew ? 'ברוכים הבאים! ' : ''}קוד הכניסה שלך:</p>
<div dir="ltr" style="font-size:36px;letter-spacing:10px;font-weight:bold;background:#ffffff;border-radius:14px;padding:16px;margin:16px 0;color:#e8673c">${code}</div>
<p style="font-size:14px;color:#6e665c;margin:0">מקלידים את הקוד באתר או באפליקציה. הקוד תקף לשעה ולשימוש אחד.</p>
<p style="font-size:12px;color:#999;margin-top:18px">אם לא ביקשת להתחבר, אפשר פשוט להתעלם מהמייל.</p></div>`;
  const s = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [email], subject: `קוד הכניסה שלך לקשת בגן: ${code}`, html, text: `קוד הכניסה שלך לקשת בגן: ${code}\nהקוד תקף לשעה ולשימוש אחד.` }) });
  if (!s.ok) return json({ error: 'send_failed' }, 502);
  return json({ ok: true, type: isNew ? 'signup' : 'magiclink' });
});
