// קשת בגן: מייל שבועי אוטומטי עם רעיון השבוע מהגננת.
// מופעל לבד כל יום ראשון בבוקר (pg_cron). נשלח רק למי שאישרה דיוור, ולכל אחת פעם אחת בשבוע.
// הרעיונות נלקחים מאותו קובץ שהאתר משתמש בו (js/tips.js), כך שהמייל והאתר תמיד מראים את אותו רעיון.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SITE = 'https://keshetbagan.online';
const FROM = 'קשת בגן <hello@keshetbagan.online>';
const REPLY_TO = 'keshetbagan@gmail.com';
const MAX = 100; // מגבלת Resend החינמית ליום; מי שלא קיבלה היום תקבל בהפעלה הבאה
const URL_ = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(URL_, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const esc = (t: string) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

function render(t: string[], name: string, unsub: string) {
  const [emo, title, desc, age, kit, mats, steps] = t;
  const M = (mats || '').split('|').filter(Boolean), S = (steps || '').split('|').filter(Boolean);
  const hi = name ? `היי ${esc(name)},` : 'היי,';
  const html = `<!DOCTYPE html><html lang="he" dir="rtl"><body style="margin:0;background:#fdf6ec;font-family:Arial,Helvetica,sans-serif;color:#33302b">
  <div style="max-width:560px;margin:0 auto;padding:24px 14px">
    <div style="text-align:center;font-size:26px;font-weight:700;color:#3f5d48;margin-bottom:14px">🌈 קשת בגן</div>
    <div style="background:#fff3c4;border-radius:20px 20px 0 0;padding:14px;text-align:center;font-size:18px;font-weight:700">💡 רעיון השבוע מהגננת</div>
    <div style="background:#ffffff;border-radius:0 0 20px 20px;padding:24px;font-size:16px;line-height:1.7;text-align:right">
      <p style="margin:0 0 12px">${hi}</p>
      <p style="margin:0 0 16px">הנה רעיון קטן לשבוע הזה, לגן או לבית:</p>
      <div style="font-size:40px;text-align:center">${esc(emo)}</div>
      <h1 style="margin:4px 0 6px;font-size:26px;text-align:center;color:#3f5d48">${esc(title)}</h1>
      <div style="text-align:center;color:#6e665c;font-size:14px;margin-bottom:14px">👧 גילאי ${esc(age)} · ⏱️ 15–20 דקות · 🏡 בגן ובבית</div>
      <p style="margin:0 0 16px">${esc(desc)}</p>
      ${M.length ? `<div style="background:#fffaf2;border-radius:14px;padding:12px 16px;margin-bottom:12px"><b>🧺 מה צריך?</b><ul style="margin:6px 0 0;padding-inline-start:20px">${M.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${S.length ? `<div style="background:#f1f8e8;border-radius:14px;padding:12px 16px;margin-bottom:16px"><b>👣 איך עושים?</b><ol style="margin:6px 0 0;padding-inline-start:20px">${S.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}
      <div style="text-align:center;margin-top:18px"><a href="${SITE}/#tip" style="display:inline-block;background:#e8673c;color:#ffffff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:700">לרעיון באתר${kit ? ' ולערכה שמתאימה' : ''}</a></div>
      <p style="margin:18px 0 0;text-align:center;color:#6e665c;font-size:14px">רעיון חדש מחכה לך כל יום ראשון 💛</p>
    </div>
    <div style="font-size:12px;color:#8a8177;text-align:center;line-height:1.6;margin-top:16px">
      קיבלת את המייל כי אישרת קבלת עדכונים מקשת בגן · keshetbagan.online · ${REPLY_TO}<br>
      <a href="${unsub}" style="color:#8a8177">להסרה מרשימת התפוצה לחצי כאן</a>
    </div>
  </div></body></html>`;
  const text = `${name ? 'היי ' + name : 'היי'},\nרעיון השבוע מהגננת: ${title} ${emo}\nגילאי ${age}\n\n${desc}\n\n${M.length ? 'מה צריך: ' + M.join(', ') + '\n' : ''}${S.length ? 'איך עושים:\n' + S.map((x, i) => `${i + 1}. ${x}`).join('\n') + '\n' : ''}\n${SITE}/#tip\n\nלהסרה מרשימת התפוצה: ${unsub}`;
  return { html, text };
}

Deno.serve(async req => {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  // רק התזמון האוטומטי (או בדיקה ידנית עם אותו מפתח) יכול להפעיל
  const key = Deno.env.get('CRON_KEY');
  if (!key || req.headers.get('x-cron-key') !== key) return json({ error: 'forbidden' }, 403);
  const KEY = Deno.env.get('RESEND_API_KEY');
  if (!KEY) return json({ error: 'not_configured' }, 503);
  const p = await req.json().catch(() => ({}));
  const testTo: string | null = typeof p.test_email === 'string' ? p.test_email : null;
  // בדיקת מצב מייל ששלחנו (לאבחון): מחזיר את הסטטוס מ-Resend
  if (typeof p.check_id === 'string' && /^[0-9a-f-]{36}$/i.test(p.check_id)) {
    const r = await fetch(`https://api.resend.com/emails/${p.check_id}`, { headers: { Authorization: `Bearer ${KEY}` } });
    const j = await r.json().catch(() => ({}));
    return json({ status: r.status, last_event: j.last_event, to: j.to, from: j.from, created_at: j.created_at, subject: j.subject });
  }

  // אותו חישוב שבוע כמו באתר (מתחלף ביום ראשון)
  const week = Math.floor((Date.now() - Date.UTC(2026, 0, 4)) / 6048e5) + 4; // same offset as the site
  const src = await (await fetch(`${SITE}/js/tips.js?w=${week}`)).text();
  const body = src.slice(src.indexOf('KB_TIPS=') + 8);
  const TIPS: string[][] = JSON.parse(body.slice(0, body.lastIndexOf(']') + 1));
  const tip = TIPS[((week % TIPS.length) + TIPS.length) % TIPS.length];
  const subject = `פרסומת: 💡 רעיון השבוע מהגננת – ${tip[1]}`; // "פרסומת" חובה לפי חוק התקשורת

  let R: { id: string; email: string; name: string | null; unsub_token: string }[];
  if (testTo) {
    const { data } = await admin.from('profiles').select('id,email,name,unsub_token').eq('email', testTo).not('marketing_at', 'is', null).limit(1);
    R = (data || []) as any;
  } else {
    const { data: done } = await admin.from('weekly_tip_log').select('profile_id').eq('week', week);
    const skip = new Set((done || []).map(x => x.profile_id));
    const { data } = await admin.from('profiles').select('id,email,name,unsub_token').not('marketing_at', 'is', null).not('email', 'is', null);
    R = ((data || []) as any[]).filter(x => x.email && !skip.has(x.id)).slice(0, MAX);
  }
  if (!R.length) return json({ week, tip: tip[1], sent: 0, note: 'nobody left this week' });

  const batch = R.map(r => {
    const unsub = `${SITE}/unsubscribe.html?t=${r.unsub_token}`;
    const { html, text } = render(tip, r.name || '', unsub);
    return { from: FROM, to: [r.email], reply_to: REPLY_TO, subject, html, text,
      headers: { 'List-Unsubscribe': `<${URL_}/functions/v1/mailer?u=${r.unsub_token}>, <mailto:${REPLY_TO}?subject=unsubscribe>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } };
  });
  const res = await fetch('https://api.resend.com/emails/batch', { method: 'POST', headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(batch) });
  const rj = await res.clone().json().catch(() => null);
  if (!res.ok) { const e = await res.text(); console.error('resend', res.status, e); return json({ error: 'send_failed', status: res.status, detail: e.slice(0, 300) }, 502); }
  if (!testTo) {
    await admin.from('weekly_tip_log').insert(R.map(r => ({ week, profile_id: r.id })));
    await admin.rpc('owner_push_service', { p_title: '📬 נשלח רעיון השבוע', p_msg: `"${tip[1]}" נשלח ל-${R.length} נמענות`, p_tags: 'email' });
  }
  return json({ week, tip: tip[1], sent: R.length, test: !!testTo, ids: testTo ? rj : undefined });
});
