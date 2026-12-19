/* האקדמיה של קשת בגן – מנוע אנימציה קטן.
   כל פרק מגדיר window.EPISODE = {num, course, scenes:[{d, html, chrome}]}.
   בתוך ה-html אפשר לסמן כל אלמנט:
     data-in="pop 1.2 [משך]"   כניסה, בזמן מקומי בשניות מתחילת הסצנה
     data-out="fadeOut 6 [משך]" יציאה
     data-loop="bob 3 [השהיה]"  לולאה (לשים על אלמנט פנימי, לא על אותו אלמנט עם כניסה)
   הזמן כולו נשלט מבחוץ דרך window.__seek(t), כך שאפשר לרנדר כל פריים בדיוק. */
(() => {
  const E = window.EPISODE, stage = document.getElementById('stage');
  const SW = E.w || 1280, SH = E.h || 720; stage.style.width = SW + 'px'; stage.style.height = SH + 'px';
  if (SH > SW) document.body.classList.add('vert');
  const EASE = {pop:'cubic-bezier(.3,1.5,.5,1)', draw:'cubic-bezier(.45,0,.2,1)', grow:'cubic-bezier(.5,0,.2,1)'};
  const DUR = {pop:.6, up:.7, down:.7, fade:.6, fromR:.8, fromL:.8, grow:.9, zoom:1.2, draw:1.6, fadeOut:.5, popOut:.4, upOut:.5};
  let t = 0; const cues = [];
  const deco = `<div class="deco">
    <div class="blob" style="width:520px;height:420px;background:#a8d8ea55;top:-230px;left:-170px"></div>
    <div class="blob" style="width:480px;height:420px;background:#f9c84640;top:-250px;right:-160px"></div>
    <div class="blob" style="width:640px;height:300px;background:#8dbb5a30;bottom:-210px;left:-120px"></div>
    <div class="blob" style="width:520px;height:280px;background:#f39a4a2e;bottom:-200px;right:-80px"></div>
  </div>`;
  const logo = `<svg viewBox="0 0 48 40"><g fill="none" stroke-linecap="round" stroke-width="4"><path d="M7 30a17 17 0 0134 0" stroke="#e8673c"/><path d="M12 30a12 12 0 0124 0" stroke="#f9c846"/><path d="M17 30a7 7 0 0114 0" stroke="#8dbb5a"/></g></svg>`;
  let html = deco;
  E.scenes.forEach((s, i) => {
    s.start = t; t += s.d;
    const out = Math.max(s.start + s.d - .45, s.start);
    html += `<section class="scene ${s.cls||''}" data-i="${i}" style="animation:sceneIn .45s ease ${s.start}s both, sceneOut .45s ease ${out}s forwards">${s.html}</section>`;
  });
  const total = t;
  // השלד (מיתוג + מספר פרק) מופיע רק בסצנות שלא מסומנות chrome:false
  const ch = E.scenes.filter(s => s.chrome !== false);
  const c0 = ch.length ? ch[0].start : 0, c1 = ch.length ? ch[ch.length - 1].start + ch[ch.length - 1].d : 0;
  html += `<div class="chrome" style="animation:sceneIn .5s ease ${c0+.3}s both, sceneOut .45s ease ${c1-.45}s forwards">
    <div class="brand">${logo}האקדמיה של קשת בגן</div>
    ${E.tag !== false ? `<div class="epi">${E.tag || E.course + ' · פרק ' + E.num}</div>` : ''}</div>
    <div class="prog"><i style="animation:grow ${total}s linear 0s both"></i></div>`;
  stage.innerHTML = html;

  // המרת data-in/out/loop לאנימציות CSS עם זמנים מוחלטים
  stage.querySelectorAll('.scene').forEach(sec => {
    const s0 = E.scenes[+sec.dataset.i].start;
    sec.querySelectorAll('[data-in],[data-out],[data-loop]').forEach(el => {
      const a = [];
      if (el.dataset.in) { const [n, at, d] = el.dataset.in.split(' '); const dur = +d || DUR[n] || .6;
        a.push(`${n} ${dur}s ${EASE[n]||'cubic-bezier(.25,.8,.3,1)'} ${s0 + +at}s both`);
        if (n === 'pop') cues.push({t: s0 + +at, k: 'pop'}); }
      if (el.dataset.out) { const [n, at, d] = el.dataset.out.split(' '); a.push(`${n} ${+d || DUR[n] || .5}s ease-in ${s0 + +at}s forwards`); }
      if (el.dataset.loop) { const [n, p, dl] = el.dataset.loop.split(' '); a.push(`${n} ${+p||3}s ease-in-out ${s0 + (+dl||0)}s infinite`); }
      el.style.animation = a.join(', ');
      if (el.matches('path,line,polyline,circle') && el.dataset.in && el.dataset.in.startsWith('draw')) {
        const L = Math.ceil(el.getTotalLength()); el.style.strokeDasharray = L; el.style.setProperty('--len', L);
      }
    });
  });
  E.scenes.forEach((s, i) => i && cues.push({t: s.start, k: 'scene'}));

  const seek = x => { t = Math.max(0, Math.min(total, x)); document.getAnimations().forEach(a => { a.pause(); a.currentTime = t * 1000; }); };
  window.__total = total; window.__cues = cues; window.__size = [SW, SH]; window.__bpm = E.bpm || 92; window.__seek = seek;
  window.__ready = document.fonts.ready.then(() => Promise.all([...stage.querySelectorAll('img')].map(i => i.decode().catch(() => {})))).then(() => { seek(0); return total; });

  if (new URLSearchParams(location.search).has('render')) { document.body.classList.add('render'); return; }
  // תצוגה מקדימה: נגן קטן עם גרירה
  const fit = () => stage.style.transform = `scale(${Math.min(innerWidth / SW, (innerHeight - 60) / SH)})`;
  addEventListener('resize', fit); fit();
  document.body.insertAdjacentHTML('beforeend', `<div id="ui"><button id="pp">⏸</button><input id="sc" type="range" min="0" max="${total}" step=".01" value="0"><span id="tm"></span></div>`);
  let playing = true, last = performance.now();
  const pp = document.getElementById('pp'), sc = document.getElementById('sc'), tm = document.getElementById('tm');
  const loop = now => { if (playing) { seek(t + (now - last) / 1000); if (t >= total) playing = false; } last = now;
    sc.value = t; tm.textContent = t.toFixed(1) + ' / ' + total.toFixed(1); pp.textContent = playing ? '⏸' : '▶'; requestAnimationFrame(loop); };
  window.__ready.then(() => requestAnimationFrame(loop));
  pp.onclick = () => { if (t >= total) t = 0; playing = !playing; };
  sc.oninput = () => { playing = false; seek(+sc.value); };
  addEventListener('keydown', e => { if (e.code === 'Space') { e.preventDefault(); pp.onclick(); } if (e.key === 'ArrowLeft') seek(t + 2); if (e.key === 'ArrowRight') seek(t - 2); });
})();
