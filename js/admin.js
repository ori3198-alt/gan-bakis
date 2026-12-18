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
    const [{ data: coupons }, { data: users }, { data: camps }] = await Promise.all([
      sb.from('coupons').select('*').order('created_at', { ascending: false }),
      sb.from('profiles').select('id,email,name,role,terms_at,marketing_at,created_at').order('created_at', { ascending: false }),
      sb.from('campaigns').select('*').order('created_at', { ascending: false }).limit(30)
    ]);
    const [{ data: wset }, { data: spins }] = await Promise.all([
      sb.from('site_settings').select('value').eq('key', 'wheel').maybeSingle(),
      sb.from('wheel_spins').select('*').order('created_at', { ascending: false }).limit(20)
    ]);
    const W = (wset && wset.value) || { enabled: false, every_days: 30, coupon_days: 14, min_total: 0, prizes: [] }, S = spins || [];
    const C = coupons || [], U = users || [], K = camps || [];
    const M = U.filter(x => x.marketing_at);
    const lastMail = {}; K.forEach(k => (k.recipients || []).forEach(id => { if (!lastMail[id]) lastMail[id] = k.created_at; }));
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
    <div class="card" id="wheel"><h2>🎡 גלגל ההפתעות</h2>
      <p class="hint">הגלגל מופיע באתר רק כשהוא פתוח. כל סיבוב זוכה בקוד הנחה אישי לשימוש אחד. רק משתמשות מחוברות שאישרו דיוור יכולות לסובב, וההגרלה נעשית בשרת.</p>
      <div class="bar"><button type="button" class="s ${W.enabled ? 'on' : 'off'}" id="wtog" style="font-size:15px;padding:8px 18px">${W.enabled ? '🟢 פתוח באתר · ללחוץ לסגירה' : '⚪ סגור · ללחוץ לפתיחה'}</button></div>
      <div class="grid4">
        <div><label for="wed">סיבוב אחד כל (ימים)</label><input id="wed" type="number" min="1" max="365" value="${W.every_days}"></div>
        <div><label for="wcd">תוקף הקוד (ימים)</label><input id="wcd" type="number" min="1" max="365" value="${W.coupon_days}"></div>
        <div><label for="wmt">מינימום הזמנה לקוד (₪)</label><input id="wmt" type="number" min="0" value="${W.min_total}"></div>
      </div>
      <h3>הפרסים</h3><p class="hint">"סיכוי" הוא משקל יחסי: פרס עם 30 יוצא פי 3 יותר מפרס עם 10.</p>
      <div class="wrap"><table><thead><tr><th>מה כתוב על הגלגל</th><th>סוג</th><th>גובה</th><th>סיכוי</th><th>באחוזים</th><th></th></tr></thead><tbody id="wpr"></tbody></table></div>
      <div class="bar"><button type="button" class="btn alt sm" id="wadd">+ פרס</button><button type="button" class="btn" id="wsave">שמירה</button><span class="msg" id="wmsg2" role="status"></span></div>
      <h3>סיבובים אחרונים</h3><div class="wrap"><table><thead><tr><th>מתי</th><th>מי</th><th>זכתה ב</th><th>קוד</th></tr></thead><tbody>
      ${S.map(x => `<tr><td>${d(x.created_at)}</td><td dir="ltr">${esc(x.email)}</td><td>${esc(x.prize)}</td><td dir="ltr">${esc(x.coupon_code || '—')}</td></tr>`).join('') || '<tr><td colspan="4">עוד אין סיבובים</td></tr>'}
      </tbody></table></div>
    </div>
    <div class="card" id="mail"><h2>📣 דיוור ללקוחות</h2>
      <p class="hint">רק מי שאישרה דיוור מופיעה כאן. כל מייל נשלח אישית לכל אחת (אף אחת לא רואה כתובות של אחרות), עם קישור הסרה ועם המילה "פרסומת" בכותרת, כנדרש בחוק.</p>
      <h3>1. למי שולחים?</h3>
      <div class="grid4">
        <div><label for="mq">חיפוש</label><input id="mq" placeholder="שם או מייל"></div>
        <div><label for="mr">תפקיד</label><select id="mr"><option value="">הכול</option><option>גננת</option><option>סייעת</option><option>הורה</option><option>אחר</option></select></div>
        <div><label for="mj">הצטרפו</label><select id="mj"><option value="">מתי שהוא</option><option value="7">בשבוע האחרון</option><option value="30">בחודש האחרון</option><option value="90">ב-3 החודשים האחרונים</option></select></div>
        <div><label for="ml">קיבלו דיוור</label><select id="ml"><option value="">לא משנה</option><option value="never">אף פעם עוד לא</option><option value="14">לא קיבלו ב-14 יום</option><option value="30">לא קיבלו ב-30 יום</option></select></div>
      </div>
      <div class="bar"><button type="button" class="btn alt sm" id="mall">בחירת כל המסוננות</button><button type="button" class="btn alt sm" id="mnone">ניקוי בחירה</button>
        <span class="rnd">בחירה אקראית של <input id="mn" type="number" min="1" max="100" value="10"> <button type="button" class="btn alt sm" id="mrand">🎲 בחירה</button></span>
        <b class="cnt" id="mcnt">נבחרו 0</b></div>
      <div class="wrap list"><table><thead><tr><th></th><th>שם</th><th>מייל</th><th>תפקיד</th><th>הצטרפה</th><th>דיוור אחרון</th></tr></thead><tbody id="mlist"></tbody></table></div>
      <h3>2. מה שולחים?</h3>
      <div class="tpl"><button type="button" data-t="gift">🎁 קופון מתנה</button><button type="button" data-t="new">✨ ערכה חדשה</button><button type="button" data-t="holiday">🎉 ברכת חג</button><button type="button" data-t="free">💛 מתנה חינמית</button><button type="button" data-t="welcome">👋 ברוכה הבאה</button><button type="button" data-t="miss">🌷 התגעגענו</button></div>
      <label for="ms">כותרת המייל</label><input id="ms" maxlength="120" placeholder="למשל: מתנה קטנה בשבילך 🎁">
      <label for="mb" style="margin-top:10px">התוכן</label><textarea id="mb" rows="8" maxlength="6000" placeholder="היי {{שם}}, ..."></textarea>
      <p class="hint">אפשר לכתוב <b>{{שם}}</b> וזה יתחלף בשם של כל אחת, ו-<b>{{קוד}}</b> יתחלף בקוד הקופון. שורה ריקה = פסקה חדשה.</p>
      <h3>3. קופון (לא חובה)</h3>
      <div class="grid4">
        <div><label for="mcm">סוג</label><select id="mcm"><option value="none">בלי קופון</option><option value="personal">קוד אישי לכל אחת (חד-פעמי)</option><option value="shared">קוד אחד משותף לכולן</option></select></div>
        <div><label for="mck">הנחה</label><select id="mck"><option value="percent">באחוזים</option><option value="amount">בש״ח</option></select></div>
        <div><label for="mcv">גובה ההנחה</label><input id="mcv" type="number" min="1" max="10000" value="10"></div>
        <div><label for="mcd">בתוקף (ימים)</label><input id="mcd" type="number" min="1" max="365" value="14"></div>
      </div>
      <h3>4. תצוגה מקדימה ושליחה</h3>
      <div class="prev" id="mprev"></div>
      <div class="bar"><button type="button" class="btn" id="msend">📨 שליחה</button><span class="msg" id="mmsg" role="status"></span></div>
    </div>
    <div class="card"><h2>📬 דיוורים שנשלחו</h2><div class="wrap"><table><thead><tr><th>תאריך</th><th>כותרת</th><th>נשלחו</th><th>קופון</th></tr></thead><tbody>
      ${K.map(k => `<tr><td>${d(k.created_at)}</td><td>${esc(k.subject)}</td><td>${k.sent}${k.failed ? ` <span class="err">(${k.failed} נכשלו)</span>` : ''}</td><td>${k.coupon_mode === 'none' ? '—' : (k.coupon_mode === 'personal' ? 'אישי · ' : 'משותף · ') + esc(k.coupon_info)}</td></tr>`).join('') || '<tr><td colspan="4">עוד לא נשלח דיוור</td></tr>'}
    </tbody></table></div></div>
    <div class="card"><h2>👩‍🏫 משתמשות</h2><p class="bar"><button class="btn alt" id="exp">⬇ רשימת מי שאישרו דיוור (Excel)</button><button class="btn alt" id="expc">📄 כל האסמכתאות להסכמות (Excel)</button></p><div class="wrap"><table><thead><tr><th>שם</th><th>מייל</th><th>תפקיד</th><th>נרשמה</th><th>דיוור</th><th>אסמכתא</th></tr></thead><tbody>
      ${U.map(x => `<tr><td>${esc(x.name)}</td><td dir="ltr">${esc(x.email)}</td><td>${esc(x.role)}</td><td>${d(x.created_at)}</td><td>${x.marketing_at ? '✅' : '—'}</td><td><button class="s on" data-cons="${esc(x.id)}">📄 הצגה</button></td></tr>`).join('') || '<tr><td colspan="6">עוד אין משתמשות</td></tr>'}
    </tbody></table></div><div id="consbox"></div></div>`);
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
    // ---- גלגל ----
    let WP = (W.prizes || []).map(x => ({ ...x }));
    const drawW = () => { const tot = WP.reduce((a, x) => a + (+x.weight || 0), 0) || 1;
      document.getElementById('wpr').innerHTML = WP.map((x, i) => `<tr><td><input data-wf="label" data-wi="${i}" value="${esc(x.label)}" maxlength="18"></td>
        <td><select data-wf="kind" data-wi="${i}"><option value="percent"${x.kind === 'percent' ? ' selected' : ''}>אחוז</option><option value="amount"${x.kind === 'amount' ? ' selected' : ''}>₪</option></select></td>
        <td><input type="number" min="1" max="100" data-wf="value" data-wi="${i}" value="${esc(x.value)}" style="width:70px"></td>
        <td><input type="number" min="0" max="1000" data-wf="weight" data-wi="${i}" value="${esc(x.weight)}" style="width:70px"></td>
        <td>${Math.round((+x.weight || 0) / tot * 100)}%</td><td><button type="button" class="s off" data-wdel="${i}">הסרה</button></td></tr>`).join('');
      document.querySelectorAll('[data-wf]').forEach(el => el.oninput = () => { const x = WP[+el.dataset.wi], f = el.dataset.wf; x[f] = f === 'label' || f === 'kind' ? el.value : +el.value; if (f === 'weight') drawW(); });
      document.querySelectorAll('[data-wdel]').forEach(b => b.onclick = () => { WP.splice(+b.dataset.wdel, 1); drawW(); }); };
    drawW();
    document.getElementById('wadd').onclick = () => { if (WP.length >= 8) return; WP.push({ label: '5% הנחה', kind: 'percent', value: 5, weight: 10 }); drawW(); };
    const saveW = async enabled => { const wm = document.getElementById('wmsg2');
      const clean = WP.filter(x => x.label && +x.value > 0).map(x => ({ label: String(x.label).slice(0, 18), kind: x.kind === 'amount' ? 'amount' : 'percent', value: Math.min(x.kind === 'amount' ? 1000 : 100, Math.round(+x.value)), weight: Math.max(0, Math.round(+x.weight || 0)) }));
      if (clean.length < 2) { wm.textContent = 'צריך לפחות 2 פרסים'; wm.className = 'msg err'; return false; }
      const value = { enabled, every_days: Math.max(1, +document.getElementById('wed').value || 30), coupon_days: Math.max(1, +document.getElementById('wcd').value || 14), min_total: Math.max(0, +document.getElementById('wmt').value || 0), prizes: clean };
      const { error } = await sb.from('site_settings').upsert({ key: 'wheel', value, updated_at: new Date().toISOString() });
      if (error) { wm.textContent = 'השמירה נכשלה'; wm.className = 'msg err'; return false; }
      wm.textContent = '✓ נשמר'; wm.className = 'msg'; return true; };
    document.getElementById('wsave').onclick = () => saveW(W.enabled);
    document.getElementById('wtog').onclick = async () => { if (await saveW(!W.enabled)) load(); };
    // ---- דיוור ----
    const sel = new Set(), $ = id => document.getElementById(id);
    const now = Date.now(), daysAgo = t => (now - new Date(t)) / 864e5;
    const filtered = () => { const q = $('mq').value.trim().toLowerCase(), r = $('mr').value, j = +$('mj').value, l = $('ml').value;
      return M.filter(x => (!q || (x.name || '').toLowerCase().includes(q) || (x.email || '').toLowerCase().includes(q)) && (!r || x.role === r) && (!j || daysAgo(x.created_at) <= j)
        && (!l || (l === 'never' ? !lastMail[x.id] : (!lastMail[x.id] || daysAgo(lastMail[x.id]) > +l)))); };
    const drawList = () => { const F = filtered();
      $('mlist').innerHTML = F.map(x => `<tr><td><input type="checkbox" data-id="${esc(x.id)}" ${sel.has(x.id) ? 'checked' : ''} aria-label="בחירת ${esc(x.name || x.email)}"></td><td>${esc(x.name)}</td><td dir="ltr">${esc(x.email)}</td><td>${esc(x.role)}</td><td>${d(x.created_at)}</td><td>${d(lastMail[x.id])}</td></tr>`).join('') || '<tr><td colspan="6">אין לקוחות שמתאימות לסינון</td></tr>';
      $('mlist').querySelectorAll('[data-id]').forEach(c => c.onchange = () => { c.checked ? sel.add(c.dataset.id) : sel.delete(c.dataset.id); count(); });
      count(); };
    const count = () => { $('mcnt').textContent = `נבחרו ${sel.size} מתוך ${M.length}`; $('mcnt').className = 'cnt' + (sel.size > 100 ? ' err' : ''); prev(); };
    ['mq', 'mr', 'mj', 'ml'].forEach(i => $(i).oninput = drawList);
    $('mall').onclick = () => { filtered().forEach(x => sel.add(x.id)); drawList(); };
    $('mnone').onclick = () => { sel.clear(); drawList(); };
    $('mrand').onclick = () => { const F = filtered().slice(), n = Math.min(+$('mn').value || 0, F.length); sel.clear();
      for (let i = F.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [F[i], F[k]] = [F[k], F[i]]; } F.slice(0, n).forEach(x => sel.add(x.id)); drawList(); };
    const T = {
      gift: ['מתנה קטנה בשבילך 🎁', 'היי {{שם}},\n\nרצינו לפנק אותך: הנה קוד הנחה אישי לקנייה הבאה בקשת בגן.\n\nבוחרים ערכה, מקלידים את הקוד בסל, וזהו. מחכים לראות מה תבחרי 💛', 'personal'],
      new: ['ערכה חדשה הגיעה לגן ✨', 'היי {{שם}},\n\nיש לנו ערכה חדשה ואנחנו ממש מתרגשות לשתף!\n\n[כאן כותבים כמה מילים על הערכה]\n\nהיא כבר מחכה לך באתר, מוכנה להדפסה.', 'none'],
      holiday: ['חג שמח מקשת בגן 🎉', 'היי {{שם}},\n\nמאחלות לך ולילדים חג שמח ומלא צבע!\n\nכל ערכות החג מחכות באתר, ולכבוד החג קוד הנחה מיוחד בשבילך.', 'shared'],
      free: ['מתנה חינמית בשבילך 💛', 'היי {{שם}},\n\nהעלינו דפים חדשים להורדה חינם: דפי צביעה, משחקי התאמה ועוד.\n\nנכנסים לאתר, לוחצים ומדפיסים. בלי התחייבות.', 'none'],
      welcome: ['ברוכה הבאה לקשת בגן 👋', 'היי {{שם}},\n\nכיף שהצטרפת! בקשת בגן תמצאי ערכות מוכנות להדפסה לכל עונה וחג, ותכנים חינמיים להתחלה.\n\nכמתנת הצטרפות, הנה קוד הנחה לקנייה הראשונה.', 'personal'],
      miss: ['התגעגענו אלייך 🌷', 'היי {{שם}},\n\nמזמן לא התראינו! מאז הביקור האחרון שלך נוספו לאתר ערכות חדשות.\n\nבשביל לחזור בכיף, הנה קוד הנחה אישי.', 'personal']
    };
    app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const [s1, b1, c1] = T[b.dataset.t]; $('ms').value = s1; $('mb').value = b1; $('mcm').value = c1; prev(); });
    const prev = () => { const first = M.find(x => sel.has(x.id)), nm = first ? first.name || '' : 'דנה', mode = $('mcm').value;
      const code = mode === 'none' ? '' : (mode === 'shared' ? 'GIFTXXXXX' : 'KBXXXXXX'), kind = $('mck').value, v = $('mcv').value;
      const body = esc($('mb').value.replaceAll('{{שם}}', nm).replaceAll('{{קוד}}', code)).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
      const s0 = $('ms').value.replaceAll('{{שם}}', nm);
      $('mprev').innerHTML = `<div class="ph">מאת: קשת בגן · כותרת: <b>${esc(s0 && !s0.startsWith('פרסומת') ? 'פרסומת: ' + s0 : s0)}</b></div><div class="pb"><div class="pl">🌈 קשת בגן</div>${body || '<p class="hint">כאן יופיע התוכן…</p>'}
        ${code ? `<div class="pc"><small>קוד הקופון שלך</small><b dir="ltr">${code}</b><small>${kind === 'percent' ? esc(v) + '% הנחה' : esc(v) + ' ש״ח הנחה'} · בתוקף ${esc($('mcd').value)} ימים</small></div>` : ''}<p class="pf">להסרה מרשימת התפוצה לחצי כאן</p></div>`; };
    ['ms', 'mb', 'mcm', 'mck', 'mcv', 'mcd'].forEach(i => $(i).oninput = prev);
    const mm = (t, bad) => { $('mmsg').textContent = t; $('mmsg').className = 'msg' + (bad ? ' err' : ''); };
    $('msend').onclick = async () => {
      const subject = $('ms').value.trim(), body = $('mb').value.trim(), mode = $('mcm').value;
      if (!sel.size) return mm('לא נבחרו לקוחות', 1);
      if (sel.size > 100) return mm('אפשר לשלוח עד 100 מיילים ביום בתוכנית החינמית', 1);
      if (!subject || !body) return mm('חסרים כותרת או תוכן', 1);
      if (mode !== 'none' && !body.includes('{{קוד}}') && !confirm('הקוד יופיע בתיבה מעוצבת בתוך המייל. להמשיך?')) return;
      if (!confirm(`לשלוח את המייל ל-${sel.size} לקוחות?`)) return;
      $('msend').disabled = true; mm('שולחת…');
      const { data, error } = await sb.functions.invoke('mailer', { body: { subject, body, ids: [...sel], coupon: { mode, kind: $('mck').value, value: +$('mcv').value, days: +$('mcd').value } } });
      $('msend').disabled = false;
      if (error) { let code = ''; try { code = (await error.context.json()).error; } catch (e) {}
        return mm(code === 'not_configured' ? 'שליחת המיילים עוד לא הופעלה: נשאר לחבר את Resend (שירות השליחה).' : code === 'too_many' ? 'יותר מדי נמענות בבת אחת (עד 100)' : 'השליחה נכשלה. נסי שוב בעוד רגע.', 1); }
      mm(`✅ נשלח ל-${data.sent} לקוחות${data.failed ? `, ${data.failed} נכשלו` : ''}`); setTimeout(load, 2500);
    };
    drawList();
    const dt = t => t ? new Date(t).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' }) : '';
    const KN = { terms: 'אישור תקנון ומדיניות פרטיות', marketing: 'הסכמה לדיוור' };
    app.querySelectorAll('[data-cons]').forEach(b => b.onclick = async () => {
      const u0 = U.find(x => x.id === b.dataset.cons), box = document.getElementById('consbox');
      const { data, error } = await sb.from('consent_log').select('*').eq('user_id', b.dataset.cons).order('created_at');
      if (error) { box.innerHTML = '<p class="err">לא הצלחנו לטעון</p>'; return; }
      box.innerHTML = `<div class="cons"><h3>📄 אסמכתא: ${esc(u0.name || '')} · <span dir="ltr">${esc(u0.email)}</span></h3>
        <table><thead><tr><th>מתי</th><th>מה</th><th>החלטה</th><th>גרסה</th><th>IP</th><th>דפדפן</th></tr></thead><tbody>
        ${(data || []).map(c => `<tr><td>${dt(c.created_at)}</td><td>${KN[c.kind]}</td><td>${c.granted ? '✅ אישרה' : '❌ ביטלה'}</td><td>${esc(c.doc_version)}${c.doc_url ? `<br><small>${esc(c.doc_url).split(' | ').map(l => `<a href="${l}" target="_blank" rel="noopener">${l.includes('terms') ? 'התקנון שאושר' : 'מדיניות הפרטיות שאושרה'}</a>`).join(' · ')}</small>` : ''}</td><td dir="ltr">${esc(c.ip || '—')}</td><td><small>${esc((c.user_agent || '—').slice(0, 60))}</small></td></tr>`).join('') || '<tr><td colspan="6">אין רשומות</td></tr>'}
        </tbody></table><p class="hint">הרשומות נוצרות אוטומטית בשרת ברגע האישור, ואי אפשר לערוך או למחוק אותן מהאתר.</p></div>`;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    document.getElementById('expc').onclick = async () => {
      const { data } = await sb.from('consent_log').select('*').order('created_at');
      download('keshet-bagan-consents.csv', csv([['תאריך ושעה', 'מייל', 'מה', 'החלטה', 'גרסה', 'קישור לנוסח', 'טביעת אצבע (SHA-256)', 'IP', 'דפדפן'], ...(data || []).map(c => [dt(c.created_at), c.email, KN[c.kind], c.granted ? 'אישרה' : 'ביטלה', c.doc_version, c.doc_url, c.doc_sha256, c.ip, c.user_agent])]));
    };
    document.getElementById('exp').onclick = () => download('keshet-bagan-mailing.csv', csv([['שם', 'מייל', 'תפקיד', 'אישור דיוור'], ...U.filter(x => x.marketing_at).map(x => [x.name, x.email, x.role, d(x.marketing_at)])]));
  }
  load();
})();
