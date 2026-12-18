// קשת בגן: התחברות, פרופיל וקופונים דרך Supabase
(() => {
  const C = window.KB_CONFIG || {};
  const enabled = !!(C.url && C.anonKey && window.supabase);
  const sb = enabled ? window.supabase.createClient(C.url, C.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
  }) : null;
  const home = location.origin + location.pathname.replace(/[^/]*$/, '');
  const ROLES = ['גננת', 'סייעת', 'הורה', 'אחר'];
  const api = {
    enabled, sb,
    async user() { if (!sb) return null; const { data } = await sb.auth.getUser(); return data.user || null; },
    google() { return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: home } }); },
    magic(email) { return sb.auth.signInWithOtp({ email, options: { emailRedirectTo: home, shouldCreateUser: true } }); },
    signUp(email, password) { return sb.auth.signUp({ email, password, options: { emailRedirectTo: home } }); },
    signIn(email, password) { return sb.auth.signInWithPassword({ email, password }); },
    reset(email) { return sb.auth.resetPasswordForEmail(email, { redirectTo: home }); },
    signOut() { return sb.auth.signOut(); },
    async profile() {
      const u = await api.user(); if (!u) return null;
      const { data } = await sb.from('profiles').select('name,role,terms_at,marketing_at,is_admin').eq('id', u.id).maybeSingle();
      return data;
    },
    async saveProfile({ name, role, terms, marketing }) {
      const u = await api.user(); if (!u) throw new Error('לא מחובר');
      const row = { id: u.id, email: u.email || null, name: String(name || '').trim().slice(0, 40), role: ROLES.includes(role) ? role : 'אחר' };
      if (terms) row.terms_at = new Date().toISOString();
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
    onChange(fn) { if (sb) sb.auth.onAuthStateChange(() => fn()); }
  };
  window.kbAuth = api;
})();
