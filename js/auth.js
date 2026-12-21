// קשת בגן: התחברות, פרופיל וקופונים דרך Supabase
(() => {
  const C = window.KB_CONFIG || {};
  const enabled = !!(C.url && C.anonKey && window.supabase);
  const sb = enabled ? window.supabase.createClient(C.url, C.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
  }) : null;
  const home = location.origin + location.pathname.replace(/[^/]*$/, '');
  const ROLES = ['גננת', 'סייעת', 'הורה', 'אחר'];
  // ההסכמות שסומנו בטופס ההרשמה נשמרות עם החשבון, כך שהן תקפות גם אם הקישור נפתח במכשיר אחר
  const meta = c => c && c.terms ? { kb_terms: new Date().toISOString(), kb_mkt: !!c.mkt, kb_role: ROLES.includes(c.role) ? c.role : 'אחר' } : {};
  const api = {
    enabled, sb, TERMS_V: 'v2',
    async user() { if (!sb) return null; const { data } = await sb.auth.getUser(); return data.user || null; },
    google() { return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: home, queryParams: { prompt: 'select_account' } } }); },
    magic(email, c) { return sb.auth.signInWithOtp({ email, options: { emailRedirectTo: home, shouldCreateUser: true, data: meta(c) } }); },
    signUp(email, password, c) { return sb.auth.signUp({ email, password, options: { emailRedirectTo: home, data: meta(c) } }); },
    signIn(email, password) { return sb.auth.signInWithPassword({ email, password }); },
    reset(email) { return sb.auth.resetPasswordForEmail(email, { redirectTo: home }); },
    signOut() { return sb.auth.signOut(); },
    // כניסה עם קוד במייל: עובד גם בתוך האפליקציה באייפון
    async sendCode(email, c) {
      const { data, error } = await sb.functions.invoke('login-code', { body: { email, consent: c && c.terms ? { terms: true, mkt: !!c.mkt, role: c.role } : {} } });
      if (error) { let code = 'failed'; try { code = (await error.context.json()).error || code; } catch (e) {} return { error: code }; }
      return data;
    },
    async verifyCode(email, token, type) {
      const t = String(token || '').replace(/\D/g, '');
      let r = await sb.auth.verifyOtp({ email, token: t, type: type === 'signup' ? 'signup' : 'email' });
      if (r.error && type !== 'signup') r = await sb.auth.verifyOtp({ email, token: t, type: 'magiclink' });
      return r;
    },
    async profile() {
      const u = await api.user(); if (!u) return null;
      const { data } = await sb.from('profiles').select('name,role,terms_at,terms_version,marketing_at,is_admin,quiet').eq('id', u.id).maybeSingle();
      return data;
    },
    async saveProfile({ name, role, terms, marketing }) {
      const u = await api.user(); if (!u) throw new Error('לא מחובר');
      const row = { id: u.id, email: u.email || null, name: String(name || '').trim().slice(0, 40), role: ROLES.includes(role) ? role : 'אחר' };
      if (terms) { row.terms_at = new Date().toISOString(); row.terms_version = api.TERMS_V; }
      if (marketing !== undefined) row.marketing_at = marketing ? new Date().toISOString() : null;
      const { error } = await sb.from('profiles').upsert(row, { onConflict: 'id' });
      if (error) throw error;
    },
    async setMarketing(on) {
      const u = await api.user(); if (!u) return;
      const { error } = await sb.from('profiles').update({ marketing_at: on ? new Date().toISOString() : null }).eq('id', u.id);
      if (error) throw error;
    },
    async coupon(code, total) {
      if (!sb) return { ok: false, discount: 0, message: 'קודי קופון יופעלו אחרי חיבור החשבונות.' };
      const clean = String(code || '').trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,20}$/.test(clean)) return { ok: false, discount: 0, message: 'הקוד לא תקין' };
      const { data, error } = await sb.rpc('check_coupon', { p_code: clean, p_total: total });
      if (error || !data || !data[0]) return { ok: false, discount: 0, message: 'לא הצלחנו לבדוק את הקוד, נסו שוב' };
      return data[0];
    },
    async consents() { const u = await api.user(); if (!u) return []; const { data } = await sb.from('consent_log').select('kind,granted,doc_version,created_at').eq('user_id', u.id).order('created_at', { ascending: false }); return data || []; },
    onChange(fn) { if (sb) sb.auth.onAuthStateChange(() => fn()); }
  };
  window.kbAuth = api;
})();
