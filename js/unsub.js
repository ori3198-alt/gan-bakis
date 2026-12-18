(async () => {
  const set = (e, h, p) => { document.getElementById('e').textContent = e; document.getElementById('h').textContent = h; document.getElementById('p').textContent = p; };
  const t = new URLSearchParams(location.search).get('t') || '';
  const C = window.KB_CONFIG || {};
  if (!/^[0-9a-f-]{36}$/i.test(t) || !C.url || !window.supabase) return set('🤔', 'הקישור לא תקין', 'אפשר להפסיק את הדיוור גם מהאזור האישי באתר.');
  try {
    const sb = window.supabase.createClient(C.url, C.anonKey, { auth: { persistSession: false } });
    const { error } = await sb.rpc('unsubscribe', { p_token: t });
    if (error) throw error;
    set('💛', 'הוסרת מרשימת התפוצה', 'לא נשלח אלייך יותר דיוור. אפשר להצטרף שוב בכל רגע מהאזור האישי באתר.');
  } catch (e) { set('😕', 'משהו השתבש', 'נסי שוב מאוחר יותר, או כתבי לנו ל-keshetbagan@gmail.com'); }
})();
