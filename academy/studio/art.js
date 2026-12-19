/* ספריית האיורים של האקדמיה – וקטורים שטוחים ורכים בפלטת האתר */
window.ART = (() => {
  const C = {sky:'#a8d8ea', sun:'#f9c846', orange:'#f39a4a', coral:'#e8673c', leaf:'#8dbb5a', sage:'#3f5d48', navy:'#24408f', lilac:'#cdb8e6', skin:'#f6d6bf', skin2:'#eebd9c', cheek:'#f3a99b', hair:'#8a5a3b', hair2:'#5b3a26', ink:'#33302b', wood:'#e9c99a', dwood:'#c9975e', cream:'#fffaf3'};
  const svg = (vb, body, cls = 'ic') => `<svg class="${cls}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

  /* חמשת החושים – כל אחד בעיגול צבעוני */
  const senseBg = (c) => `<circle cx="60" cy="60" r="56" fill="${c}"/><circle cx="60" cy="60" r="56" fill="url(#gl)" opacity=".5"/>`;
  const defs = `<defs><radialGradient id="gl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
  const eye = svg('0 0 120 120', defs + senseBg('#dff0f7') + `
    <path d="M18 60c12-20 27-29 42-29s30 9 42 29c-12 20-27 29-42 29S30 80 18 60z" fill="#fff" stroke="${C.ink}" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="60" cy="60" r="19" fill="${C.sky}"/><circle cx="60" cy="60" r="19" fill="none" stroke="#6fb3cc" stroke-width="3"/>
    <circle cx="60" cy="60" r="9" fill="${C.ink}"/><circle cx="54" cy="53" r="4.5" fill="#fff"/>
    <g stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"><path d="M36 37l-5-8M60 30v-9M84 37l5-8"/></g>`);
  const ear = svg('0 0 120 120', defs + senseBg('#fde7c7') + `
    <path d="M52 92c-9 0-14-6-14-13 0-6 4-9 4-15-1-5-6-9-6-20 0-15 11-26 25-26s25 11 25 25c0 13-8 18-12 24-3 5-2 9-6 15-3 6-9 10-16 10z" fill="${C.skin}" stroke="${C.skin2}" stroke-width="3"/>
    <path d="M52 44c0-7 5-11 11-11 7 0 11 5 11 11 0 8-8 9-9 16-1 5-5 7-9 5" fill="none" stroke="${C.skin2}" stroke-width="4.5" stroke-linecap="round"/>
    <g fill="none" stroke="${C.orange}" stroke-width="4" stroke-linecap="round"><path d="M92 46a18 18 0 010 26"/><path d="M100 38a30 30 0 010 42" opacity=".6"/></g>`);
  const hand = svg('0 0 120 120', defs + senseBg('#fcd9cc') + `
    <g fill="${C.skin}" stroke="${C.skin2}" stroke-width="3" stroke-linejoin="round">
      <rect x="39" y="26" width="11" height="40" rx="5.5"/><rect x="51" y="20" width="11" height="44" rx="5.5"/><rect x="63" y="23" width="11" height="42" rx="5.5"/><rect x="75" y="31" width="10" height="36" rx="5"/>
      <path d="M38 58c0-4 3-6 7-6h34c4 0 6 3 6 6v12c0 16-11 26-25 26S38 88 37 74l-9-13c-3-4-1-9 3-10 3-1 6 1 7 3z"/>
    </g>
    <g fill="${C.coral}" opacity=".9"><circle cx="96" cy="30" r="4"/><circle cx="24" cy="36" r="3"/><circle cx="100" cy="76" r="3"/></g>`);
  const handBare = svg('0 0 120 120', `<g fill="${C.skin}" stroke="${C.skin2}" stroke-width="3" stroke-linejoin="round">
      <rect x="39" y="26" width="11" height="40" rx="5.5"/><rect x="51" y="20" width="11" height="44" rx="5.5"/><rect x="63" y="23" width="11" height="42" rx="5.5"/><rect x="75" y="31" width="10" height="36" rx="5"/>
      <path d="M38 58c0-4 3-6 7-6h34c4 0 6 3 6 6v12c0 16-11 26-25 26S38 88 37 74l-9-13c-3-4-1-9 3-10 3-1 6 1 7 3z"/>
    </g>`);
  const nose = svg('0 0 120 120', defs + senseBg('#dcefd0') + `
    <path d="M56 26c-4 16-14 30-18 42-3 9 2 16 10 16 3 4 8 6 12 6s9-2 12-6c8 0 13-7 10-16-3-9-10-20-15-30" fill="${C.skin}" stroke="${C.skin2}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M50 80c2-4 6-4 7 0M63 80c1-4 5-4 7 0" fill="none" stroke="${C.skin2}" stroke-width="4" stroke-linecap="round"/>
    <g fill="none" stroke="${C.leaf}" stroke-width="4" stroke-linecap="round"><path d="M88 30c6 4 6 9 0 13s-6 9 0 13"/><path d="M100 40c5 3 5 7 0 10s-5 7 0 10" opacity=".6"/></g>`);
  const mouth = svg('0 0 120 120', defs + senseBg('#efe4f6') + `
    <path d="M24 54c10 6 22 9 36 9s26-3 36-9c-2 22-17 38-36 38S26 76 24 54z" fill="#b9474b"/>
    <path d="M40 80c4-10 12-14 20-14s16 4 20 14c-6 7-13 10-20 10s-14-3-20-10z" fill="#ef8a8a"/>
    <path d="M60 70v12" stroke="#d36a6c" stroke-width="3" stroke-linecap="round"/>
    <path d="M30 55c9 4 19 6 30 6s21-2 30-6v6c-9 4-19 6-30 6s-21-2-30-6z" fill="#fff"/>
    <path d="M22 53c11 7 24 10 38 10s27-3 38-10" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>
    <g transform="translate(78 14)"><path d="M10 6c8-2 14 4 12 12s-8 14-12 14S0 26-1 18 2 8 10 6z" fill="${C.coral}"/><path d="M6 4l4 4 5-5" fill="none" stroke="${C.leaf}" stroke-width="3.5" stroke-linecap="round"/><g fill="#fde7c7"><circle cx="8" cy="16" r="1.4"/><circle cx="14" cy="21" r="1.4"/><circle cx="9" cy="25" r="1.4"/><circle cx="16" cy="13" r="1.4"/></g></g>`);

  /* ראש של ילד/ה – וריאציות שיער וצבע */
  const kidHead = ({hair = C.hair, style = 'boy', shirt = C.leaf, mood = 'happy', cap = false} = {}) => {
    let h = '';
    if (style === 'girl') h = `<path d="M22 70c-6-30 10-52 38-52s44 22 38 52c-4-8-6-20-10-26-10 8-30 10-50 6-6 6-10 14-16 20z" fill="${hair}"/><circle cx="18" cy="62" r="13" fill="${hair}"/><circle cx="102" cy="62" r="13" fill="${hair}"/>`;
    else if (style === 'curly') h = `<g fill="${hair}">${[[30,40],[44,28],[60,24],[76,28],[90,40],[24,56],[96,56]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="15"/>`).join('')}</g>`;
    else h = `<path d="M24 60c-2-26 14-40 36-40s38 14 36 38c-8-10-20-14-34-14-14 0-28 4-38 16z" fill="${hair}"/>`;
    const capS = cap ? `<path d="M22 50c2-22 18-32 38-32s36 10 38 32z" fill="#e9cf9f"/><path d="M60 50c18 0 34 2 46 8-6 3-26 4-46 2z" fill="#dfbd83"/>` : '';
    const eyes = mood === 'shy' ? `<path d="M42 72q5-4 10 0M68 72q5-4 10 0" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`
      : mood === 'wow' ? `<circle cx="47" cy="70" r="5.5" fill="${C.ink}"/><circle cx="73" cy="70" r="5.5" fill="${C.ink}"/><circle cx="49" cy="68" r="2" fill="#fff"/><circle cx="75" cy="68" r="2" fill="#fff"/>`
      : `<circle cx="47" cy="70" r="4.5" fill="${C.ink}"/><circle cx="73" cy="70" r="4.5" fill="${C.ink}"/><circle cx="48.5" cy="68.5" r="1.6" fill="#fff"/><circle cx="74.5" cy="68.5" r="1.6" fill="#fff"/>`;
    const m = mood === 'shy' ? `<path d="M54 90q6-3 12 0" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`
      : mood === 'wow' ? `<ellipse cx="60" cy="90" rx="6" ry="7" fill="#b9474b"/>`
      : mood === 'think' ? `<path d="M53 90h12" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`
      : `<path d="M50 86q10 9 20 0" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`;
    return `<path d="M30 120c4-14 16-20 30-20s26 6 30 20z" fill="${shirt}"/>
      <rect x="53" y="94" width="14" height="10" fill="${C.skin2}"/>
      ${h}<ellipse cx="60" cy="68" rx="32" ry="33" fill="${C.skin}"/>
      <ellipse cx="28" cy="72" rx="6" ry="8" fill="${C.skin}"/><ellipse cx="92" cy="72" rx="6" ry="8" fill="${C.skin}"/>
      ${style === 'girl' ? `<path d="M30 58c8-16 22-22 34-22 10 0 20 4 26 12-14 2-34 4-60 10z" fill="${hair}"/>` : style === 'boy' && !cap ? `<path d="M30 56c10-12 24-16 36-14 8 1 16 4 22 10-16-2-36 0-58 4z" fill="${hair}"/>` : ''}
      ${capS}${eyes}<circle cx="38" cy="82" r="6" fill="${C.cheek}" opacity=".7"/><circle cx="82" cy="82" r="6" fill="${C.cheek}" opacity=".7"/>${m}`;
  };
  const kid = (o = {}, extra = '') => svg('0 0 120 120', kidHead(o) + extra);

  /* ילדים עם הקשר רגשי */
  const kidSeeker = kid({style:'curly', hair:'#3b2a20', shirt:C.orange, mood:'wow'},
    `<g fill="${C.navy}"><path d="M8 30v-18l12-3v18" stroke="${C.navy}" stroke-width="3" fill="none"/><circle cx="5" cy="31" r="5"/><circle cx="17" cy="28" r="5"/></g><g fill="${C.coral}"><path d="M104 20v-14" stroke="${C.coral}" stroke-width="3"/><circle cx="101" cy="21" r="5"/></g>`);
  const kidAvoid = kid({style:'girl', hair:C.hair, shirt:C.sky, mood:'shy'},
    `<g fill="${C.skin}" stroke="${C.skin2}" stroke-width="2.5"><ellipse cx="24" cy="70" rx="11" ry="15"/><ellipse cx="96" cy="70" rx="11" ry="15"/></g><g fill="none" stroke="#c9b9a6" stroke-width="3" stroke-linecap="round"><path d="M4 50l6 4M2 66h7M114 50l-6 4M116 66h-7"/></g>`);
  const kidCurious = kid({style:'boy', hair:C.hair2, shirt:C.leaf, mood:'happy', cap:true},
    `<g transform="translate(86 78) rotate(20)"><circle r="14" fill="#dff0f7" stroke="${C.navy}" stroke-width="4"/><path d="M0 14v22" stroke="${C.dwood}" stroke-width="7" stroke-linecap="round"/><circle cx="-4" cy="-4" r="4" fill="#fff"/></g>`);
  const kidThink = kid({style:'girl', hair:'#6b4430', shirt:C.lilac, mood:'think'},
    `<g fill="#fff" stroke="#e0d3c2" stroke-width="2"><circle cx="100" cy="30" r="5"/><circle cx="108" cy="16" r="8"/></g>`);
  const kidHappy = kid({style:'boy', hair:C.hair, shirt:C.sun, mood:'happy'});

  /* חפצים לקופסת המסתורין */
  const feather = svg('0 0 120 120', `<path d="M24 100C34 60 58 28 98 16c-6 40-30 72-74 84z" fill="${C.lilac}"/><path d="M98 16C80 30 60 50 46 72" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M24 100L80 34" stroke="#9c82c4" stroke-width="3.5" stroke-linecap="round"/><g stroke="#b59fd9" stroke-width="2.5" stroke-linecap="round"><path d="M48 72l-10-4M58 60l-10-6M68 48l-10-7M54 78l6 8M64 66l8 6M74 54l9 4"/></g>`);
  const stone = svg('0 0 120 120', `<ellipse cx="60" cy="98" rx="40" ry="6" fill="#00000012"/><path d="M18 70c0-22 20-38 46-38 22 0 38 12 38 30 0 20-20 34-46 34-22 0-38-10-38-26z" fill="#a7b3b8"/><path d="M30 60c4-12 18-20 32-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/>`);
  const sponge = svg('0 0 120 120', `<rect x="16" y="34" width="88" height="56" rx="14" fill="${C.sun}"/><rect x="16" y="34" width="88" height="20" rx="10" fill="${C.leaf}"/><g fill="#e5ad21">${[[34,68],[52,76],[72,66],[88,78],[46,62],[64,80],[84,64]].map(([x,y],i) => `<circle cx="${x}" cy="${y}" r="${3+i%3}"/>`).join('')}</g>`);
  const pinecone = svg('0 0 120 120', `<path d="M60 8v14" stroke="${C.leaf}" stroke-width="5" stroke-linecap="round"/><path d="M60 20c22 0 32 26 30 50-2 22-14 40-30 42-16-2-28-20-30-42-2-24 8-50 30-50z" fill="#7d4a28"/><g fill="#b07444" stroke="#7d4a28" stroke-width="2">${[[30,4],[44,5],[58,5],[72,5],[86,4],[98,3]].map(([y,n],r) => Array.from({length:n}, (_, i) => { const w = r<1||r>4 ? 12 : 13, x = 60 + (i - (n-1)/2) * w; return `<path d="M${x-w/2} ${y}q${w/2} ${w*.95} ${w} 0q-${w/2} ${w*.35} -${w} 0z"/>`; }).join('')).join('')}</g>`);
  const yarn = svg('0 0 120 120', `<circle cx="58" cy="60" r="38" fill="${C.coral}"/><g fill="none" stroke="#f6a185" stroke-width="4" stroke-linecap="round"><path d="M26 46c18 6 44 4 64-10"/><path d="M22 64c22 6 52 2 72-18"/><path d="M30 84c22 2 48-8 62-26"/><path d="M44 24c-8 20-8 50 6 72"/></g><path d="M92 76c10 8 14 16 8 24" fill="none" stroke="${C.coral}" stroke-width="4" stroke-linecap="round"/>`);
  const brush = svg('0 0 120 120', `<rect x="14" y="44" width="70" height="22" rx="11" fill="${C.dwood}"/><rect x="14" y="44" width="70" height="8" rx="4" fill="${C.wood}"/><g stroke="${C.navy}" stroke-width="3.5" stroke-linecap="round">${Array.from({length:9}, (_, i) => `<path d="M${22+i*7} 66v${18+(i%2)*5}"/>`).join('')}</g><rect x="84" y="50" width="26" height="10" rx="5" fill="${C.wood}"/>`);
  const sock = svg('0 0 120 120', `<path d="M40 10h36v52c0 8 4 12 12 18 10 8 10 24-2 30-10 5-20 2-30-6L34 86c-6-6-8-12-8-20V10z" fill="${C.sky}"/><rect x="26" y="10" width="50" height="16" rx="4" fill="#fff"/><g stroke="#fff" stroke-width="5" opacity=".7"><path d="M28 44h48M28 58h48"/></g>`);

  /* קופסת המסתורין: מצב 0 סגורה, 1 עם חור, 2 עם שרוול */
  const box = (stage = 2, q = true) => svg('0 0 300 240', `
    <ellipse cx="150" cy="226" rx="128" ry="10" fill="#00000014"/>
    <path d="M30 80h240v136a8 8 0 01-8 8H38a8 8 0 01-8-8z" fill="#d9a66c"/>
    <path d="M30 80h240l-14-26H44z" fill="#e8bd86"/>
    <path d="M20 62h260v28H20z" fill="#c98f52" rx="4"/><path d="M20 62h260v8H20z" fill="#d9a066"/>
    <rect x="96" y="150" width="108" height="26" rx="6" fill="#fff6" />
    ${q ? `<text x="150" y="171" text-anchor="middle" font-family="Varela Round,Rubik" font-size="22" fill="#8b5a2b">?  ?  ?</text>` : ''}
    ${stage >= 1 ? `<circle cx="150" cy="128" r="${stage>=2?0:26}" fill="#5a3a1e"/>` : ''}
    ${stage >= 2 ? `<ellipse cx="150" cy="128" rx="30" ry="22" fill="${C.sky}"/><ellipse cx="150" cy="128" rx="20" ry="14" fill="#5b8fa3"/><path d="M120 128c0-14 14-22 30-22s30 8 30 22" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>` : ''}
    <g fill="${C.sun}"><path d="M246 30l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M52 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" opacity=".8"/></g>`);

  /* מוח עם רשת חיבורים */
  const brain = svg('0 0 200 170', `
    <path d="M100 20c-10-10-34-8-40 8-18-2-32 12-28 30-16 8-18 32-2 42-4 18 12 32 30 28 6 14 26 18 40 8 14 10 34 6 40-8 18 4 34-10 30-28 16-10 14-34-2-42 4-18-10-32-28-30-6-16-30-18-40-8z" fill="#f7c6c0"/>
    <path d="M100 20v126" stroke="#e59b92" stroke-width="4" stroke-linecap="round"/>
    <g fill="none" stroke="#e59b92" stroke-width="4" stroke-linecap="round"><path d="M60 28c4 14 18 18 26 14M32 58c12 0 22 8 22 20M30 100c12-6 26-2 30 10M70 136c0-12 10-20 22-18M140 28c-4 14-18 18-26 14M168 58c-12 0-22 8-22 20M170 100c-12-6-26-2-30 10M130 136c0-12-10-20-22-18"/></g>`);

  const star = (c = C.sun) => svg('0 0 24 24', `<path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" fill="${c}"/>`);
  const arrow = (c = C.orange) => svg('0 0 80 40', `<path d="M74 20H10M26 6L10 20l16 14" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`);
  const check = (c = C.leaf) => svg('0 0 40 40', `<circle cx="20" cy="20" r="19" fill="${c}"/><path d="M11 21l6 6 12-13" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`);
  const glove = svg('0 0 120 120', `<path d="M34 104V54c0-6 8-6 8 0v-26c0-7 10-7 10 0V22c0-7 10-7 10 0v4c0-7 10-7 10 0v32l6-10c4-6 14-2 10 6L76 92c-4 8-10 12-18 12z" fill="${C.leaf}"/><rect x="30" y="98" width="50" height="14" rx="6" fill="#6f9c40"/>`);
  const scissors = svg('0 0 120 120', `<g fill="none" stroke="${C.coral}" stroke-width="7"><circle cx="34" cy="86" r="14"/><circle cx="70" cy="96" r="14"/></g><g stroke="#9aa6ad" stroke-width="7" stroke-linecap="round"><path d="M44 76L96 16M60 84L84 20"/></g>`);
  return {C, eye, ear, hand, handBare, nose, mouth, kid, kidSeeker, kidAvoid, kidCurious, kidThink, kidHappy, feather, stone, sponge, pinecone, yarn, brush, sock, box, brain, star, arrow, check, glove, scissors, svg};
})();
