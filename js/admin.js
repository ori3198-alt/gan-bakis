// ממשק מנהל. ההרשאות נאכפות בשרת (Row Level Security); הדף רק מציג.
(() => {
  const app = document.getElementById('app'), A = window.kbAuth;
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const d = t => t ? new Date(t).toLocaleDateString('he-IL') : '—';
  const show = h => app.innerHTML = h;
  if (!A || !A.enabled) { show('<div class="card center"><h2>ממשק המנהל עוד לא מחובר</h2><p>הוא יעבוד אחרי שנחבר את החשבונות (Supabase).</p></div>'); return; }
  const sb = A.sb;
  document.getElementById('out').onclick = async () => { await A.signOut(); location.href = './'; };
  const csv = rows => { const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"'; return '\ufeff' + rows.map(r => r.map(q).join(',')).join('\n'); };
  const download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };

  async function load() {
    const u = await A.user();
    if (!u) { show('<div class="card center"><h2>צריך להתחבר</h2><p>התחברי באזור האישי באתר, ואז חזרי לכאן.</p><a class="btn" href="./">לאתר</a></div>'); return; }
    document.getElementById('out').hidden = false;
    const pr = await A.profile();
    if (!pr || !pr.is_admin) { show('<div class="card center"><h2>אין הרשאה</h2><p>הדף הזה פתוח רק למנהלת האתר.</p></div>'); return; }
    const [{ data: coupons }, { data: users }] = await Promise.all([
      sb.from('coupons').select('*').order('created_at', { ascending: false }),
      sb.from('profiles').select('email,name,role,terms_at,marketing_at,created_at').order('created_at', { ascending: false })
    ]);
    const C = coupons || [], U = users || [];
    show(`
    <div class="stats"><div><b>${U.length}</b><span>משתמשות רשומות</span></div><div><b>${U.filter(x => x.marketing_at).length}</b><span>אישרו דיוור</span></div><div><b>${C.filter(x => x.active).length}</b><span>קופונים פעילים</span></div><div><b>${C.reduce((a, x) => a + x.uses, 0)}</b><span>שימושים בקופונים</span></div></div>
    <div class="card"><h2>🎟️ קופון חדש</h2>
      <form class="grid" id="cf" autocomplete="off">
        <div><label for="cc">קוד</label><input id="cc" dir="ltr" required maxlength="20" placeholder="GAN10" pattern="[A-Za-z0-9_\\-]{3,20}"></div>
        <div><label for="ck">סוג</label><select id="ck"><option value="percent">אחוז הנחה</option><option value="amount">סכום בש״ח</option></select></div>
        <div><label for="cv">גובה ההנחה</label><input id="cv" type="number" min="1" max="10000" step="1" required></div>
        <div><label for="cm">מינימום הזמנה (₪)</label><input id="cm" type="number" min="0" step="1" value="0"></div>
        <div><label for="cu">מקסימום שימושים</label><input id="cu" type="number" min="1" step="1" placeholder="ללא הגבלה"></div>
        <div><label for="ce">בתוקף עד</label><input id="ce" type="date"></div>
        <div><label for="cn">הערה (לך בלבד)</label><input id="cn" maxlength="80"></div>
        <div><button class="btn" type="submit">יצירת קופון</button></div>
      </form><p class="msg" id="cmsg" role="status"></p></div>
    <div class="card"><h2>הקופונים שלי</h2><div class="wrap"><table><thead><tr><th>קוד</th><th>הנחה</th><th>מינימום</th><th>שימושים</th><th>תוקף</th><th>הערה</th><th>מצב</th><th></th></tr></thead><tbody>
      ${C.map(c => `<tr><td dir="ltr"><b>${esc(c.code)}</b></td><td>${c.kind === 'percent' ? esc(c.value) + '%' : '₪' + esc(c.value)}</td><td>₪${esc(c.min_total)}</td><td>${c.uses}${c.max_uses ? ' / ' + c.max_uses : ''}</td><td>${d(c.expires_at)}</td><td>${esc(c.note)}</td>
      <td><button class="s ${c.active ? 'on' : 'off'}" data-tg="${esc(c.code)}" data-v="${c.active ? 0 : 1}">${c.active ? 'פעיל' : 'כבוי'}</button></td><td><button class="s off" data-del="${esc(c.code)}">מחיקה</button></td></tr>`).join('') || '<tr><td colspan="8">עוד אין קופונים</td></tr>'}
    </tbody></table></div></div>
    <div class="card"><h2>👩‍🏫 משתמשות</h2><p><button class="btn alt" id="exp">⬇ הורדת רשימת מי שאישרו דיוור (Excel)</button></p><div class="wrap"><table><thead><tr><th>שם</th><th>מייל</th><th>תפקיד</th><th>נרשמה</th><th>דיוור</th></tr></thead><tbody>
      ${U.map(x => `<tr><td>${esc(x.name)}</td><td dir="ltr">${esc(x.email)}</td><td>${esc(x.role)}</td><td>${d(x.created_at)}</td><td>${x.marketing_at ? '✅' : '—'}</td></tr>`).join('') || '<tr><td colspan="5">עוד אין משתמשות</td></tr>'}
    </tbody></table></div></div>`);
    const msg = (t, bad) => { const m = document.getElementById('cmsg'); m.textContent = t; m.className = 'msg' + (bad ? ' err' : ''); };
    document.getElementById('cf').onsubmit = async e => {
      e.preventDefault();
      const code = document.getElementById('cc').value.trim().toUpperCase(), kind = document.getElementById('ck').value, value = +document.getElementById('cv').value;
      if (!/^[A-Z0-9_-]{3,20}$/.test(code)) return msg('קוד: 3–20 אותיות באנגלית, מספרים, - או _', 1);
      if (!(value > 0) || (kind === 'percent' && value > 100)) return msg('גובה ההנחה לא תקין', 1);
      const ex = document.getElementById('ce').value, mu = document.getElementById('cu').value;
      const { error } = await sb.from('coupons').insert({ code, kind, value, min_total: +document.getElementById('cm').value || 0, max_uses: mu ? +mu : null, expires_at: ex ? new Date(ex + 'T23:59:59').toISOString() : null, note: document.getElementById('cn').value.trim() || null });
      if (error) return msg(/duplicate/i.test(error.message) ? 'כבר קיים קופון עם הקוד הזה' : 'לא הצלחנו ליצור את הקופון', 1);
      load();
    };
    app.querySelectorAll('[data-tg]').forEach(b => b.onclick = async () => { await sb.from('coupons').update({ active: b.dataset.v === '1' }).eq('code', b.dataset.tg); load(); });
    app.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { if (!confirm('למחוק את הקופון ' + b.dataset.del + '?')) return; await sb.from('coupons').delete().eq('code', b.dataset.del); load(); });
    document.getElementById('exp').onclick = () => download('keshet-bagan-mailing.csv', csv([['שם', 'מייל', 'תפקיד', 'אישור דיוור'], ...U.filter(x => x.marketing_at).map(x => [x.name, x.email, x.role, d(x.marketing_at)])]));
  }
  load();
})();
