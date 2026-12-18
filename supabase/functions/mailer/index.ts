// קשת בגן: שליחת דיוור ללקוחות שאישרו קבלת דיוור.
// אבטחה: רק מנהלת מחוברת יכולה לשלוח; הנמענות נבדקות שוב בשרת (רק מי שאישרה דיוור).
// המפתח של Resend נשמר כסוד בשרת (RESEND_API_KEY) ולא מגיע לדפדפן אף פעם.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE = 'https://keshetbagan.online';
const FROM = 'קשת בגן <hello@keshetbagan.online>';
const REPLY_TO = 'keshetbagan@gmail.com';
const MAX = 100; // מגבלת התוכנית החינמית של Resend ליום
const URL_ = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const cors = {
  'Access-Control-Allow-Origin': SITE,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const esc = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const rnd = (n: number) => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => A[x % A.length]).join(''); };

function render(body: string, name: string, code: string | null, couponLine: string, unsub: string) {
  const fill = (t: string) => t.replaceAll('{{שם}}', name || '').replaceAll('{{קוד}}', code || '');
  const paras = fill(body).split(/\n{2,}/).map(p => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const box = code ? `<div style="margin:22px 0;padding:18px;border:2px dashed #e8673c;border-radius:16px;background:#fff6ef;text-align:center">
      <div style="font-size:14px;color:#6e665c">קוד הקופון שלך</div>
      <div style="font-size:28px;font-weight:700;letter-spacing:3px;color:#e8673c;direction:ltr">${esc(code)}</div>
      <div style="font-size:13px;color:#6e665c">${esc(couponLine)}</div></div>` : '';
  const html = `<!DOCTYPE html><html lang="he" dir="rtl"><body style="margin:0;background:#fdf6ec;font-family:Arial,Helvetica,sans-serif;color:#33302b">
  <div style="max-width:560px;margin:0 auto;padding:24px 14px">
    <div style="text-align:center;font-size:26px;font-weight:700;color:#3f5d48;margin-bottom:14px">🌈 קשת בגן</div>
    <div style="background:#ffffff;border-radius:20px;padding:26px 24px;font-size:16px;line-height:1.7;text-align:right">
      ${paras}${box}
      <div style="text-align:center;margin-top:20px"><a href="${SITE}" style="display:inline-block;background:#3f5d48;color:#ffffff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:700">לאתר קשת בגן</a></div>
    </div>
    <div style="font-size:12px;color:#8a8177;text-align:center;line-height:1.6;margin-top:16px">
      קיבלת את המייל כי אישרת קבלת עדכונים מקשת בגן · keshetbagan.online · ${REPLY_TO}<br>
      <a href="${unsub}" style="color:#8a8177">להסרה מרשימת התפוצה לחצי כאן</a>
    </div>
  </div></body></html>`;
  const text = `${fill(body)}\n\n${code ? `קוד הקופון שלך: ${code} (${couponLine})\n\n` : ''}${SITE}\n\nלהסרה מרשימת התפוצה: ${unsub}`;
  return { html, text };
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const url = new URL(req.url);

  // הסרה בלחיצה אחת מתוך תוכנת המייל (List-Unsubscribe-Post)
  const u = url.searchParams.get('u');
  if (u) {
    if (/^[0-9a-f-]{36}$/i.test(u)) await admin.from('profiles').update({ marketing_at: null }).eq('unsub_token', u);
    return new Response('הוסרת מרשימת התפוצה', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  // רק מנהלת מחוברת
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: ud } = await admin.auth.getUser(jwt);
  if (!ud?.user) return json({ error: 'auth' }, 401);
  const { data: me } = await admin.from('profiles').select('is_admin').eq('id', ud.user.id).single();
  if (!me?.is_admin) return json({ error: 'forbidden' }, 403);

  const KEY = Deno.env.get('RESEND_API_KEY');
  if (!KEY) return json({ error: 'not_configured' }, 503);

  let p: any; try { p = await req.json(); } catch { return json({ error: 'bad' }, 400); }
  const subject = String(p.subject || '').trim().slice(0, 150), body = String(p.body || '').trim().slice(0, 8000);
  const ids: string[] = Array.isArray(p.ids) ? p.ids.filter((x: unknown) => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x as string)) : [];
  if (!subject || !body || !ids.length) return json({ error: 'missing' }, 400);
  if (ids.length > MAX) return json({ error: 'too_many', max: MAX }, 400);

  // הנמענות: רק מי שאישרה דיוור, גם אם הדפדפן שלח אחרת
  const { data: people } = await admin.from('profiles').select('id,email,name,unsub_token').in('id', ids).not('marketing_at', 'is', null);
  const R = (people || []).filter(x => x.email);
  if (!R.length) return json({ error: 'no_recipients' }, 400);

  // קופון
  const c = p.coupon || {}, mode = ['shared', 'personal'].includes(c.mode) ? c.mode : 'none';
  const kind = c.kind === 'amount' ? 'amount' : 'percent', value = Math.max(1, Math.min(kind === 'percent' ? 100 : 10000, Math.round(+c.value || 0)));
  const days = Math.max(1, Math.min(365, Math.round(+c.days || 14))), minT = Math.max(0, Math.round(+c.min || 0));
  const exp = new Date(Date.now() + days * 864e5); exp.setHours(23, 59, 59);
  const couponLine = `${kind === 'percent' ? value + '% הנחה' : value + ' ש״ח הנחה'} · בתוקף עד ${exp.toLocaleDateString('he-IL', { timeZone: 'Asia/Jerusalem' })}${minT ? ` · בהזמנה מעל ${minT} ש״ח` : ''}`;
  const codes = new Map<string, string>();
  if (mode === 'shared') {
    const code = 'GIFT' + rnd(5);
    const { error } = await admin.from('coupons').insert({ code, kind, value, min_total: minT, max_uses: R.length, expires_at: exp.toISOString(), note: 'דיוור: ' + subject.slice(0, 50) });
    if (error) return json({ error: 'coupon' }, 500);
    R.forEach(r => codes.set(r.id, code));
  } else if (mode === 'personal') {
    const rows = R.map(r => { const code = 'KB' + rnd(6); codes.set(r.id, code); return { code, kind, value, min_total: minT, max_uses: 1, expires_at: exp.toISOString(), note: 'אישי: ' + (r.name || r.email).slice(0, 40) }; });
    const { error } = await admin.from('coupons').insert(rows);
    if (error) return json({ error: 'coupon' }, 500);
  }

  // שליחה בקבוצות של עד 100 (כל מייל נשלח בנפרד, אף אחת לא רואה כתובות של אחרות)
  const subj = subject.startsWith('פרסומת') ? subject : 'פרסומת: ' + subject; // חובה לפי חוק התקשורת
  let sent = 0, failed = 0;
  for (let i = 0; i < R.length; i += 100) {
    const batch = R.slice(i, i + 100).map(r => {
      const unsub = `${SITE}/unsubscribe.html?t=${r.unsub_token}`;
      const { html, text } = render(body, r.name || '', codes.get(r.id) || null, couponLine, unsub);
      return { from: FROM, to: [r.email], reply_to: REPLY_TO, subject: subj.replaceAll('{{שם}}', r.name || ''), html, text,
        headers: { 'List-Unsubscribe': `<${URL_}/functions/v1/mailer?u=${r.unsub_token}>, <mailto:${REPLY_TO}?subject=unsubscribe>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
    });
    const res = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(batch) });
    if (res.ok) sent += batch.length; else { failed += batch.length; console.error('resend', res.status, await res.text()); }
  }

  await admin.from('campaigns').insert({ subject, body, coupon_mode: mode, coupon_info: mode === 'none' ? null : couponLine, recipients: R.map(r => r.id), sent, failed });
  return json({ sent, failed, skipped: ids.length - R.length });
});
