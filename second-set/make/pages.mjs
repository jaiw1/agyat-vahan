// Draws each paper as a web page. One function per kind of paper.
// Every value that comes from cases.json sits in a span with data-f, so check.py can compare it.
// Everybody, every office and every number here is made up.

export const A4 = [794, 1123];

// ---------- small helpers ----------
export function rng(str) {
  let h = 2166136261;
  for (const c of str) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const veh = t => esc(t).replace(/ZZ \d\d [A-Z] \d{4}/g, m => `<span style="white-space:nowrap">${m}</span>`); // a vehicle number stays on one line
const splitName = v => { const i = v.indexOf(', '); return [v.slice(0, i), v.slice(i + 2)]; };
const bare = v => v.replace(/^[SDWC]\/o\s+/, '');
const town = ps => ps.replace(/ Police Station$/, '');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const dayOf = d => { const [a, b, c] = d.split('/').map(Number); return new Date(Date.UTC(c, b - 1, a)).getUTCDay(); };
const ymd = d => d.split('/').reverse().join('');

// Names in Hindi script, for some identity cards and signatures.
export const HI = { // the card shows the name in the script of the region as well
  'Harpreet Singh Gill': 'ਹਰਪ੍ਰੀਤ ਸਿੰਘ ਗਿੱਲ', 'Lakshmi Gowda': 'ಲಕ್ಷ್ಮಿ ಗೌಡ', 'Manjunath Gowda': 'ಮಂಜುನಾಥ ಗೌಡ', 'Murugesan Kandasamy': 'முருகேசன் கந்தசாமி',
  'Nirmal Chandra Das': 'নির্মল চন্দ্র দাস', 'Biplab Das': 'বিপ্লব দাস', 'Hetalben Jigneshbhai Patel': 'હેતલબેન જીગ્નેશભાઈ પટેલ',
  'Vikram Thakur': 'विक्रम ठाकुर', 'Bhanwar Lal Meghwal': 'भंवर लाल मेघवाल', 'Ramkhelawan Yadav': 'रामखेलावन यादव', 'Phoolmati Devi': 'फूलमती देवी',
  'Umesh Kushwaha': 'उमेश कुशवाहा', 'Geeta Kushwaha': 'गीता कुशवाहा', 'Zubeda Khatun': 'जुबेदा खातून',
};
const BANK_HI = { 'Jan Samriddhi Bank': 'जन समृद्धि बैंक', 'Gram Unnati Bank': 'ग्राम उन्नति बैंक', 'Sagarmitra Bank': 'सागरमित्र बैंक', 'Vishwasetu Bank': 'विश्वसेतु बैंक' };

// ---------- page shell ----------
const FONT_FILES = ['Kalam', 'PatrickHand', 'Handlee', 'ArchitectsDaughter', 'ShortStack', 'NothingYouCouldDo', 'HomemadeApple', 'SpecialElite', 'CutiveMono', 'CourierPrime', 'HerrVon', 'MrDeHaviland', 'Kristi', 'TiroHindi', 'Mukta'];
const HAND_SIZE = { Kalam: 1.13, PatrickHand: 1.2, Handlee: 1.1, ArchitectsDaughter: 1.05, Caveat: 1.36, ShortStack: 0.98, Gaegu: 1.28, NothingYouCouldDo: 1.0 };
export function shell({ body, s, line, seed, pageNo, css = '' }) {
  const faces = FONT_FILES.map(f => `@font-face{font-family:${f};src:url(FONTDIR/${f}.ttf)}`).join('') + '@font-face{font-family:Mukta;font-weight:700;src:url(FONTDIR/Mukta-Bold.ttf)}';
  const fam = { hand: `${s.hand},Kalam`, type: `${s.type},Kalam`, comp: `${s.comp || 'Arial'},Nirmala UI` };
  return `<!doctype html><html><head><meta charset="utf-8"><style>${faces}
*{box-sizing:border-box}html,body{margin:0;background:#fff}
.sheet{position:relative;width:${A4[0]}px;height:${A4[1]}px;overflow:hidden;background:#fff;color:#161616;font-family:${s.form},'Nirmala UI';font-size:var(--fs);line-height:var(--lh,1.32)}
.in{position:absolute;left:${s.ml || 66}px;right:52px;top:${s.mt || 44}px;bottom:40px}
.hand{font-family:${fam.hand};color:${s.ink};font-size:${HAND_SIZE[s.hand] || 1.15}em;line-height:1}
.type{font-family:${fam.type};color:#1d1d22;font-size:${s.type === 'SpecialElite' ? 0.98 : 0.97}em;line-height:1${s.type === 'CutiveMono' ? ';-webkit-text-stroke:.45px #1d1d22' : ''}}
.comp{font-family:${fam.comp};color:#111${s.compBold ? ';font-weight:700' : ''}}
.w{display:inline-block;white-space:nowrap;text-indent:0}.c{display:inline-block;text-indent:0}.zb{position:absolute;left:8%;right:4%;top:50%;height:1.3px;background:currentColor;transform:rotate(-7deg);border-radius:1px}.sig,.gap{text-indent:0}[data-f*=account_number] .c,[data-f*=ifsc] .c{margin-right:.05em}${s.dobGap ? `[data-f=item_3_date_of_birth] .c{margin-right:${s.dobGap}em}` : ''}
.dot{border-bottom:1px dotted #555;padding:0 .25em}
.gap{display:inline-block;border-bottom:1px dotted #555;height:.95em;vertical-align:baseline}
.ctr{text-align:center}.r{text-align:right}.b{font-weight:700}.sm{font-size:.86em}
table{border-collapse:collapse;width:100%}td,th{vertical-align:top;text-align:left}
.sig{position:absolute;white-space:nowrap;line-height:1}
.syn{position:absolute;left:0;right:0;bottom:13px;text-align:center;font:600 10px Arial;letter-spacing:.08em;color:#444}
.pno{position:absolute;right:26px;top:18px;width:30px;height:30px;border:1.6px solid #555;border-radius:50%;font:18px PatrickHand;color:#444;text-align:center;line-height:27px;transform:rotate(-6deg)}
.stamp{position:absolute;mix-blend-mode:multiply}
.st{position:relative}.strike{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
${css}</style></head><body><div class="sheet" id="sheet" style="--fs:${s.fs || 13}px">
<svg width="0" height="0" style="position:absolute"><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${Math.floor(rng(seed)() * 900)}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="${Math.floor(rng(seed + 'b')() * 900)}" result="m"/><feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.62" result="a"/><feComposite in="d" in2="a" operator="in"/></filter><filter id="ink2"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="1.5"/></filter></svg>
${body}${pageNo ? `<div class="pno">${pageNo}</div>` : ''}<div class="syn" data-f="page_line">${line}</div></div>
<script>${clientScript(seed)}</script></body></html>`;
}

// Runs in the page: small hand and typewriter wobble, struck-out paragraphs, shrink to fit, then report every value and where it sits.
function clientScript(seed) {
  return `const R=(${rng.toString()})(${JSON.stringify(seed)});
const DEV=/[\\u0900-\\u097F]/;
function wobble(el,hand){const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const ns=[];while(tw.nextNode())ns.push(tw.currentNode);
 for(const n of ns){const f=document.createDocumentFragment();for(const part of n.data.split(/(\\s+)/)){if(!part)continue;if(/^\\s+$/.test(part)){f.append(part);continue}
  const w=document.createElement('span');w.className='w';if(hand)w.style.transform='translateY('+((R()-.5)*1.6).toFixed(2)+'px) rotate('+((R()-.5)*1.6).toFixed(2)+'deg)';
  if(DEV.test(part))w.textContent=part;else for(const ch of part){const c=document.createElement('span');c.className='c';c.textContent=ch;
   c.style.transform=hand?'translateY('+((R()-.5)*1.1).toFixed(2)+'px) rotate('+((R()-.5)*4).toFixed(2)+'deg) scale('+(0.97+R()*.07).toFixed(3)+')':'translateY('+((R()-.5)*.9).toFixed(2)+'px) rotate('+((R()-.5)*1.1).toFixed(2)+'deg)';
   if(hand&&ch==='Z'&&/Kalam/.test(getComputedStyle(el).fontFamily)){const b=document.createElement('span');b.className='zb';c.style.position='relative';c.append(b)} // this pen's Z looks like a 2, so it gets the usual cross stroke
   if(!hand)c.style.opacity=(0.78+R()*.22).toFixed(2);w.append(c)}
  f.append(w)}n.replaceWith(f)}}
function strike(el){const k=el.dataset.struck,b=el.getBoundingClientRect(),col=el.dataset.ink||'#223';const rg=document.createRange();rg.selectNodeContents(el);
 let L=[];const j=()=> (R()-.5)*3;
 if(k==='lines'){const q=[];const tw=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(tw.nextNode()){const g=document.createRange();g.selectNodeContents(tw.currentNode);for(const r of g.getClientRects())if(r.width>2)q.push([r.left-b.left,r.right-b.left,r.top+r.height/2-b.top])}
  for(const g of el.querySelectorAll('.gap')){const r=g.getBoundingClientRect();q.push([r.left-b.left,r.right-b.left,r.bottom-b.top-5])}
  q.sort((a,c)=>a[2]-c[2]);const rows=[];for(const p of q){const o=rows.at(-1);if(o&&p[2]-o[3]<8){o[0]=Math.min(o[0],p[0]);o[1]=Math.max(o[1],p[1]);o[2].push(p[2])}else rows.push([p[0],p[1],[p[2]],p[2]])}
  for(const o of rows){const y=o[2].sort((a,c)=>a-c)[o[2].length>>1]+1;L.push([o[0]-3+j(),y+j()*.5,o[1]+4+j(),y+j()*.5])}}
 else if(k==='cross')L=[[4+j(),4+j(),b.width-6+j(),b.height-3+j()],[4+j(),b.height-3+j(),b.width-8+j(),4+j()]];
 else L=[[6+j(),b.height-4+j(),b.width-8+j(),5+j()]].concat(k==='diag2'?[[6+j(),b.height+3+j(),b.width-8+j(),12+j()]]:[]);
 const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','strike');s.setAttribute('width',b.width);s.setAttribute('height',b.height);
 s.innerHTML=L.map(l=>'<line x1="'+l[0].toFixed(1)+'" y1="'+l[1].toFixed(1)+'" x2="'+l[2].toFixed(1)+'" y2="'+l[3].toFixed(1)+'" stroke="'+col+'" stroke-width="'+(1.05+R()*.45).toFixed(2)+'" stroke-linecap="round" opacity=".9"/>').join('');el.append(s)}
window.done=(async()=>{await document.fonts.ready;
 const force=[...document.querySelectorAll('.hand,.type,.sig')];await Promise.all([...new Set(force.map(e=>getComputedStyle(e).fontFamily.split(',')[0]))].map(f=>document.fonts.load('20px '+f,'अA1')));await document.fonts.ready;
 document.querySelectorAll('.hand').forEach(e=>wobble(e,true));document.querySelectorAll('.type').forEach(e=>wobble(e,false));
 const sh=document.getElementById('sheet'),inn=document.querySelector('.in');let fs=parseFloat(getComputedStyle(sh).fontSize);
 if(inn){let k=0;while(inn.scrollHeight>inn.clientHeight+1&&k++<40){fs-=.15;sh.style.setProperty('--fs',fs+'px')}}
 document.querySelectorAll('[data-struck]').forEach(strike);
 document.querySelectorAll('canvas.thumb').forEach(thumb);
 const S=sh.getBoundingClientRect(),out=[];
 for(const e of document.querySelectorAll('[data-f]')){const rg=document.createRange();rg.selectNodeContents(e);const b=e.dataset.box?e.getBoundingClientRect():rg.getBoundingClientRect();out.push({f:e.dataset.f,t:(e.dataset.v||e.textContent).replace(/\\s+/g,' ').trim(),box:[b.left,b.top,b.right,b.bottom].map(v=>+v.toFixed(1)),font:getComputedStyle(e).fontFamily.split(',')[0].replace(/"/g,''),px:+parseFloat(getComputedStyle(e).fontSize).toFixed(1)})}
 let over=inn?inn.scrollHeight-inn.clientHeight:0,wide=[];for(const e of document.querySelectorAll('.in *')){const b=e.getBoundingClientRect();if(b.right>S.right-8&&b.width<790)wide.push((e.textContent||'').slice(0,40))}
 return {fields:out,overflow:over,wide:[...new Set(wide)].slice(0,5),fs}})();
function thumb(cv){const x=cv.getContext('2d'),W=cv.width,H=cv.height,im=x.createImageData(W,H);const ph=[R()*6,R()*6,R()*6];
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=(i/W-.5)*2,v=(j/H-.5)*2;let e=Math.hypot(u*1.05,v*.98);
  const cx=u-.06,cy=v+.12;let r=Math.hypot(cx*1.25,cy*(cy>0?.62:1.05));const a=Math.atan2(cy,cx);r+=.022*Math.sin(3*a+ph[0])+.018*Math.sin(5*u+4*v+ph[1])+.02*Math.sin(6*v+ph[2])+.03*a/6.28;
  let rd=Math.sin(r*78);let al=Math.max(0,Math.min(1,rd*1.7+.5));const edge=Math.max(0,Math.min(1,(1-e)*7));const blot=.55+.45*Math.sin(u*3+ph[0])*Math.sin(v*2.6+ph[1]);
  al*=edge*(.45+.55*blot)*(R()>.1?1:.35);const k=(j*W+i)*4;im.data[k]=52;im.data[k+1]=40;im.data[k+2]=120;im.data[k+3]=al*225}
 x.putImageData(im,0,0)}`;
}

// value from cases.json, in the way this file is filled in
const F = (s, f, v, cls) => `<span class="${cls || s.fill}" data-f="${f}">${esc(v)}</span>`;
const D = (s, f, v, cls) => `<span class="dot">${F(s, f, v, cls)}</span>`;
const gap = w => `<span class="gap" style="width:${w}px"></span>`;

// ---------- signatures, stamps ----------
export function signature(name, seed, { x, y, size = 1, ink = '#1b2f80', f = 'signature' }, hindi) {
  const r = rng('sig' + name);
  const p = name.replace(/\./g, '').split(' ');
  const ini = p.length > 2 ? `${p[0][0]}. ${p[1][0]}. ${p[p.length - 1]}` : name;
  const pick = Math.floor(r() * 5);
  let txt, fam, fs;
  if (hindi && HI[name]) { const q = HI[name].split(' '); txt = q[0] + ' ' + q[q.length - 1]; fam = 'Kalam'; fs = 25; }
  else [txt, fam, fs] = [[p[0] + ' ' + p[p.length - 1], 'NothingYouCouldDo', 24], [ini, 'HerrVon', 48], [p[0] + ' ' + p[p.length - 1], 'HomemadeApple', 22], [ini, 'MrDeHaviland', 50], [ini, 'Kristi', 42]][pick];
  const rot = -6 + r() * 7, w = 120 + r() * 60, rr = rng(seed + name);
  const y0 = 8 + rr() * 4;
  return `<div class="sig" data-f="${f}" data-v="SIGNED" data-box="1" style="${pos(x, y)};transform:rotate(${(rot + rr() * 1.5).toFixed(1)}deg) scale(${(size * (0.96 + rr() * 0.08)).toFixed(2)})"><span style="font-family:${fam};font-size:${fs}px;color:${ink}">${txt}</span><svg width="${w.toFixed(0)}" height="20" style="display:block;margin-top:-${fam === 'Kalam' ? 4 : 10}px;overflow:visible"><path d="M4 ${y0} Q ${w * .4} ${y0 - 9} ${w * .92} ${y0 - 3} Q ${w * 1.02} ${y0 + 1} ${w * .6} ${y0 + 5} L ${w * .3} ${y0 + 7}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/></svg></div>`;
}
const pos = (x, y) => Object.entries({ ...x, ...y }).map(([k, v]) => `${k}:${v}px`).join(';');
// an officer's or doctor's scrawl: a line only, no name in it
function scrawl(seed, style, ink = '#20347f') {
  const r = rng('scrawl' + seed), kind = Math.floor(r() * 3), rot = (-9 + r() * 9).toFixed(1);
  const tail = w => `<path d="M${w} 30 q ${20 + r() * 20} ${-12 - r() * 10} ${46 + r() * 20} -4 q -40 ${8 + r() * 8} ${-w * .9} ${10 + r() * 6}" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`;
  if (kind < 2) { // loose letters pressed together, not a readable name
    const cap = 'RSBKPDGMVAN', low = 'rnmuvlewszi'; let t = cap[Math.floor(r() * cap.length)]; for (let i = 0; i < 3 + r() * 3; i++) t += low[Math.floor(r() * low.length)];
    const fam = ['HerrVon', 'MrDeHaviland', 'Kristi'][Math.floor(r() * 3)];
    return `<svg class="sig" width="170" height="52" style="${style};overflow:visible;transform:rotate(${rot}deg) skewX(-14deg)"><text x="4" y="38" font-family="${fam}" font-size="${fam === 'Kristi' ? 46 : 52}" fill="${ink}" textLength="${62 + r() * 26 | 0}" lengthAdjust="spacingAndGlyphs">${t}</text>${tail(66)}</svg>`;
  }
  let x = 6, y = 28, d = `M${x} ${y} C ${x + 4} ${-6 - r() * 8} ${x + 22} ${-4} ${x + 12} ${y + 6}`; x += 12;
  const n = 3 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const w = 8 + r() * 14, h = 6 + r() * 16 * (1 - i / 8); d += ` C ${x + w * .3} ${y - h} ${x + w} ${y - h * (.6 + r() * .6)} ${x + w * .8} ${y + r() * 6}`; x += w; }
  return `<svg class="sig" width="170" height="52" style="${style};overflow:visible;transform:rotate(${rot}deg)"><path d="${d}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>${tail(x)}</svg>`;
}
function roundStamp(id, top, mid, bot, style, { d = 118, ink = '#4a3aa0', rot = -12, op = .72, filter = 'ink' } = {}) {
  const c = d / 2, rt = c - 15;
  const m = Array.isArray(mid) ? mid : [mid];
  const fit = t => Math.min(11.5, (Math.PI * rt * .92) / (t.length * .74)).toFixed(1);
  return `<svg class="stamp" width="${d}" height="${d}" style="${style};transform:rotate(${rot}deg);opacity:${op}" filter="url(#${filter})"><g fill="none" stroke="${ink}"><circle cx="${c}" cy="${c}" r="${c - 2}" stroke-width="2.4"/><circle cx="${c}" cy="${c}" r="${c - 21}" stroke-width="1.2"/></g>
<path id="${id}a" d="M ${c - rt} ${c} A ${rt} ${rt} 0 0 1 ${c + rt} ${c}" fill="none"/><path id="${id}b" d="M ${c - rt - 7} ${c} A ${rt + 7} ${rt + 7} 0 0 0 ${c + rt + 7} ${c}" fill="none"/>
<g fill="${ink}" font-family="Arial" font-weight="700" text-anchor="middle"><text font-size="${fit(top)}"><textPath href="#${id}a" startOffset="50%">${top}</textPath></text>${bot ? `<text font-size="${fit(bot)}"><textPath href="#${id}b" startOffset="50%">${bot}</textPath></text>` : ''}
${m.map((t, i) => `<text x="${c}" y="${c + 4 + (i - (m.length - 1) / 2) * 13}" font-size="${Math.min(13, 100 / Math.max(6, t.length)).toFixed(1)}">${t}</text>`).join('')}</g></svg>`;
}
const boxStamp = (html, style, { ink = '#3c3f9c', rot = -4, op = .75 } = {}) => `<div class="stamp" style="${style};transform:rotate(${rot}deg);opacity:${op};filter:url(#ink);border:2px solid ${ink};color:${ink};font:700 12px Arial;padding:4px 9px;text-align:center;line-height:1.3">${html}</div>`;

// ---------- Form I (wording from G.S.R. 153(E), 2 March 2026; Hindi from the GI Council's Hindi form file) ----------
const REL = { 'S/o': 'son', 'D/o': 'daughter', 'W/o': 'spouse' };
function relWords(s, who, live) { // "son / daughter / spouse of", with the wrong words crossed out in some files
  const w = ['son', 'daughter', 'spouse'], keep = who && REL[who.slice(0, 3)];
  return w.map(t => live && s.strikeRel && keep && t !== keep ? `<span style="position:relative">${t}<span style="position:absolute;left:-1px;right:-1px;top:53%;border-top:1.6px solid ${s.fill === 'hand' ? s.ink : '#222'};transform:rotate(-2deg)"></span></span>` : t).join(' / ') + ' of';
}
const RELHI = 'पुत्र/पुत्री/पति/पत्नी';
function statements(p, s, hi) {
  const o = p.opening_statement, left = p.opening_statement_left;
  const [vn, vp] = splitName(o.injured_or_dead);
  const rel = v => s.strikeRel ? bare(v) : v;
  const on = (k, f, v, g) => left === k ? D(s, f, v) : gap(g);
  const inkL = s.fill === 'hand' ? s.ink : '#20242c';
  const st = (k, head, body) => `<div class="st" ${left === k ? 'data-f="opening_statement_left" data-v="' + k + '" data-box="1"' : `data-struck="${s.struck}" data-ink="${inkL}"`} style="margin-top:.45em"><div class="b" style="font-weight:${hi ? 700 : 600}">${head}</div><div style="text-align:justify">${body}</div></div>`;
  const A = 'opening_statement.', c = k => on(k, A + 'claimant', o.claimant, 190), cp = k => on(k, A + 'claimant_parent_or_spouse', rel(o.claimant_parent_or_spouse), 160), ad = k => on(k, A + 'address', o.address, 235), dt = k => on(k, A + 'accident_date', o.accident_date, 92), pl = k => on(k, A + 'accident_place', o.accident_place, 175), v = k => on(k, A + 'injured_or_dead#1', vn, 170), vq = k => on(k, A + 'injured_or_dead#2', rel(vp), 160);
  const rw = (k, who) => relWords(s, who, left === k);
  if (!hi) return st('HURT', 'For grievous hurt case:*', `I, ${c('HURT')} ${rw('HURT', o.claimant_parent_or_spouse)} ${cp('HURT')} residing at ${ad('HURT')} having been grievously injured in hit and run motor vehicle accident on ${dt('HURT')} at ${pl('HURT')} hereby apply for grant of compensation for the grievous injuries sustained from the Central Government's Motor Vehicle Accident Fund. Necessary particulars in respect of the injury sustained by me are given below:-`)
    + st('HURT THEN DEATH', 'For grievous hurt case (through legal representative):*', `I, ${c('HURT THEN DEATH')} ${rw('HURT THEN DEATH', o.claimant_parent_or_spouse)} ${cp('HURT THEN DEATH')} residing at ${ad('HURT THEN DEATH')} as a legal representative of ${v('HURT THEN DEATH')} ${rw('HURT THEN DEATH', vp)} ${vq('HURT THEN DEATH')} who sustained grievous injuries in hit and run motor vehicle accident on ${dt('HURT THEN DEATH')} at ${pl('HURT THEN DEATH')} and died due to cause unrelated to the accident, hereby apply for grant of compensation from the Central Government's Motor Vehicle Accident Fund. Necessary particulars in respect of the injury sustained by me are given below:`)
    + st('DEATH', 'For death case:', `I, ${c('DEATH')} ${rw('DEATH', o.claimant_parent_or_spouse)} ${cp('DEATH')} residing at ${ad('DEATH')}, as a legal representative of ${v('DEATH')} ${rw('DEATH', vp)} ${vq('DEATH')} who died / had sustained injuries in hit and run motor vehicle accident on ${dt('DEATH')} at ${pl('DEATH')}, hereby apply for the grant of compensation on account of death/injuries from the Motor Vehicle Accident Fund. Necessary particulars in respect of accident and other information are given below:-`);
  // two languages: only the grievous hurt statement is ever left in our bilingual file, so its Hindi has blanks shown as dots and the English carries the answers
  const g = w => gap(w);
  return st('HURT', 'गंभीर चोट के मामले में* / For grievous hurt case:*', `मैं, ${g(120)} ${RELHI} ${g(110)} निवासी ${g(130)} तारीख ${g(70)} को ${g(110)} पर हुई दुर्घटना में गंभीर रूप से घायल होने पर, केंद्रीय सरकार के मोटर यान दुर्घटना निधि से प्रतिकर की मांग करते हुए आवेदन करता/करती हूँ।<br>I, ${c('HURT')} ${rw('HURT', o.claimant_parent_or_spouse)} ${cp('HURT')} residing at ${ad('HURT')} having been grievously injured in hit and run motor vehicle accident on ${dt('HURT')} at ${pl('HURT')} hereby apply for grant of compensation for the grievous injuries sustained from the Central Government's Motor Vehicle Accident Fund. Necessary particulars in respect of the injury sustained by me are given below:-`)
    + st('HURT THEN DEATH', 'गंभीर चोट के मामले में (विधिक प्रतिनिधि के माध्यम से)* / For grievous hurt case (through legal representative):*', `मैं, ${g(130)} ${RELHI} ${g(120)} निवासी ${g(140)}, ${g(120)} के विधिक प्रतिनिधि के रूप में, जो तारीख ${g(70)} को ${g(110)} पर हुई दुर्घटना में गंभीर रूप से घायल हुए और जिनकी मृत्यु दुर्घटना से असंबंधित कारण से हुई, प्रतिकर के लिए आवेदन करता/करती हूँ।<br>I, ${g(150)} son / daughter / spouse of ${g(130)} residing at ${g(170)} as a legal representative of ${g(150)} who sustained grievous injuries in hit and run motor vehicle accident on ${g(80)} at ${g(130)} and died due to cause unrelated to the accident, hereby apply for grant of compensation from the Central Government's Motor Vehicle Accident Fund.`)
    + st('DEATH', 'मृत्यु के मामले में / For death case:', `मैं, ${g(130)} ${RELHI} ${g(120)} निवासी ${g(140)}, ${g(120)} के विधिक प्रतिनिधि के रूप में, जिनकी तारीख ${g(70)} को ${g(110)} पर हुई दुर्घटना में मृत्यु हुई, प्रतिकर के लिए आवेदन करता/करती हूँ।<br>I, ${g(150)} son / daughter / spouse of ${g(130)} residing at ${g(170)}, as a legal representative of ${g(150)} who died / had sustained injuries in hit and run motor vehicle accident on ${g(80)} at ${g(130)}, hereby apply for the grant of compensation on account of death/injuries from the Motor Vehicle Accident Fund.`);
}
const head = hi => `<div class="ctr"><div class="b" style="font-size:1.12em">${hi ? 'प्ररूप 1 / ' : ''}FORM I</div><div>${hi ? '[पैरा 20(1)] ' : ''}[Paragraph 20 (1)]</div><div class="b" style="margin:.25em 0">${hi ? 'टक्कर मारकर भागना मोटर यान दुर्घटना पीड़ित प्रतिकर स्कीम, 2022<br>' : ''}COMPENSATION TO VICTIMS OF HIT AND RUN MOTOR ACCIDENTS SCHEME, 2022</div><div>${hi ? 'आवेदन प्ररूप / ' : ''}Application Form</div></div>`;
const item = (n, label, val, note) => `<div style="margin-top:.34em;padding-left:1.75em;text-indent:-1.75em"><span style="display:inline-block;width:1.75em;text-indent:0">${n}.</span>${label} ${val || ''}${note ? `<div style="text-indent:0" class="sm">${note}</div>` : ''}</div>`;
function items1to7(p, s, hi) {
  const h = (a, b) => hi ? `${a} / ${b}` : b;
  const mob = p.item_6.replace('Mobile ', '').replace(', email left blank', '');
  return item(1, h('घायल/मृत व्यक्ति का नाम और पिता का नाम (विवाहित महिला या विधवा के मामले में पति का नाम)', "Name and father's name of person injured / dead (husband's name in case of married woman or widow)"), D(s, 'item_1', p.item_1), h('(घायल/मृत पीड़ित के पहचान पत्र की प्रति संलग्न करें)', '(attach copy of the ID proof of the victim, who is injured/dead)'))
    + item(2, h('घायल/मृत व्यक्ति का पता', 'Address of the person injured / dead'), D(s, 'item_2', p.item_2))
    + item(3, h('घायल/मृत व्यक्ति की जन्म की तारीख', 'Date of Birth of the person injured / dead'), D(s, 'item_3_date_of_birth', p.item_3_date_of_birth))
    + item(4, h('घायल/मृत व्यक्ति का लिंग', 'Gender of the person injured / dead'), D(s, 'item_4', p.item_4))
    + item(5, h('गंभीर चोट की स्थिति में दावेदार का या मृत्यु होने की स्थिति में विधिक प्रतिनिधि का आधार नंबर', 'Aadhaar Number of the claimant in case of grievous hurt or of legal representative in case of death'), D(s, 'item_5_claimant_aadhaar', p.item_5_claimant_aadhaar), h('(दावेदार के पहचान प्रमाण की एक प्रति संलग्न करें)', '(attach a copy of ID proof of the claimant)'))
    + item(6, h('दावेदार का संपर्क विवरण (मोबाइल नंबर, ईमेल आईडी)', 'Contact details of the claimant (mobile number, email ID)'), `${D(s, 'item_6', mob)} ${gap(120)}`)
    + item(7, h('घायल व्यक्ति / मृतक के विधिक प्रतिनिधि के बैंक खाते का विवरण', 'Bank account details of the person injured / legal representative of the deceased'), '')
    + `<div style="padding-left:3.6em;line-height:1.5">(i) ${h('बैंक का नाम', 'Name of bank')}: ${D(s, 'item_7_bank', p.item_7_bank)}<br>(ii) ${h('खाता संख्या', 'Account number')}: ${D(s, 'item_7_account_number', p.item_7_account_number)}<br>(iii) ${h('आईएफएससी', 'IFSC')}: ${D(s, 'item_7_ifsc', p.item_7_ifsc)}<br>(iv) ${h('दावेदारों की बैंक पासबुक/बैंक स्टेटमेंट की प्रति, जिसमें बैंक का नाम, IFSC, शाखा आदि का विवरण दिया गया हो।', 'Copy of Bank Passbook / Bank Statement of the claimants, which gives details regarding the name of the bank, IFSC, branch, etc.')}</div>`;
}
function items8to15(p, s, hi, seed) {
  const h = (a, b) => hi ? `${a} / ${b}` : b;
  const sg = p.signature === 'BLANK' ? '<div data-f="signature" data-v="BLANK" data-box="1" style="position:absolute;right:20px;top:-46px;width:210px;height:44px"></div>' : signature(p._claimant, seed, { x: { right: 24 }, y: { top: -47 }, size: s.sigSize || 1, ink: s.sigInk || (s.fill === 'hand' ? s.ink : '#1b2f80') }, s.sigHi);
  return item(8, h('दुर्घटना का स्थान, तारीख और समय', 'Place, date and time of the accident'), D(s, 'item_8', p.item_8), h('(एफआईआर की प्रति संलग्न करें)', '(attach copy of FIR)'))
    + item(9, h('प्राप्त चोटों की प्रकृति', 'Nature of injuries sustained'), D(s, 'item_9', p.item_9), h('(पोस्टमॉर्टम रिपोर्ट/चोट रिपोर्ट की प्रति संलग्न करें)', '(attach copy of Post Mortem Report/Injury Report)'))
    + item(10, h('पीड़ित की मृत्यु के कारण मृत्यु प्रमाण पत्र की प्रति', 'Copy of Death Certificate on account of death of victim'))
    + item(11, h('उस पुलिस स्टेशन का नाम और पता जिसकी अधिकारिता में दुर्घटना हुई या दर्ज की गई', 'Name and address of Police Station in whose jurisdiction accident took place or was registered'), D(s, 'item_11', p.item_11))
    + item(12, h('घायल/मृत व्यक्ति का उपचार करने वाले अस्पताल/चिकित्सा अधिकारी/चिकित्सक का नाम और पता', 'Name and address of the Hospital/Medical Officer/Practitioner who attended on the injured/dead'), D(s, 'item_12', p.item_12))
    + item(13, h('दावेदार/दावेदारों का नाम और पता', 'Name and address of the claimant/claimants') + ':', D(s, 'item_13', p.item_13))
    + item(14, h('मृतक के साथ संबंध', 'Relationship with the deceased') + ':', D(s, 'item_14', p.item_14))
    + item(15, h('दावे के निपटान में आवश्यक या सहायक समझी जाने वाली कोई अन्य जानकारी', 'Any other information that may be considered necessary or helpful in the disposal of the claim') + ':', gap(160))
    + `<div style="margin-top:.6em">${hi ? 'मैं शपथपूर्वक पुष्टि करता/करती हूँ कि ऊपर उल्लिखित सभी तथ्य मेरी जानकारी और विश्वास के अनुसार सत्य हैं।<br>' : ''}I hereby swear and affirm that all the facts noted above are true to the best of my knowledge and belief.</div>
<div style="margin-top:.75em">${h('तारीख', 'Date')}: ${F(s, 'signed_on', p.signed_on)}</div><div>${h('स्थान', 'Place')}: <span class="${s.fill}" data-f="x_place_signed">${town(p.item_11)}</span></div>
<div style="position:relative" class="r">${sg}${h('दावेदार के ई-हस्ताक्षर/हस्ताक्षर', 'e-signature / signature of the claimant')}</div>
<div>${hi ? '*जो भी लागू न हो उसे काट दें। / ' : ''}*Strike out whichever is not applicable.</div>
<div class="ctr" style="border-top:1px dashed #333;margin-top:.45em;padding-top:.3em"><span class="b">${h('कार्यालय के उपयोग हेतु', 'OFFICE USE')}</span></div><div class="r">${h('आवेदन सं.', 'Application No.')} ${gap(110)}</div>
<div>${hi ? `${gap(150)} का मोटर यान दुर्घटना निधि से प्रतिकर के लिए आवेदन अधोहस्ताक्षरी को प्राप्त हो गया है।<br>` : ''}The application of ${gap(190)} for compensation from Motor Vehicle Accident Fund has been received by the undersigned.</div>
<div style="display:flex;justify-content:space-between;margin-top:.7em"><span>${h('तारीख', 'Date')}:</span><span>${h('दावा जांच अधिकारी के हस्ताक्षर', 'Signature of the Claims Enquiry Officer')}</span></div>`;
}
export function form1(p, s, seed) {
  p._claimant = p.opening_statement ? p.opening_statement.claimant : splitName(p.item_13)[0];
  const hi = !!p.labels;
  if (hi && p.item_8) return `<div class="in"><div class="sm r">प्ररूप 1 / FORM I, page 2</div>${items8to15(p, s, true, seed)}</div>`;
  if (hi) return `<div class="in">${head(true)}${statements(p, s, true)}${items1to7(p, s, true)}</div>`;
  return `<div class="in">${head(false)}${statements(p, s, false)}${items1to7(p, s, false)}${items8to15(p, s, false, seed)}</div>`;
}

// ---------- Form IV (wording of the 2022 scheme, unchanged) ----------
export function form4(p, s, seed) {
  const ink = s.sigInk || (s.fill === 'hand' ? s.ink : '#1b2f80');
  const sg = p.signature === 'THUMB MARK' ? '<canvas class="thumb" data-f="signature" data-v="THUMB MARK" data-box="1" width="190" height="250" style="position:absolute;right:120px;top:-118px;width:76px;height:100px;transform:rotate(9deg);mix-blend-mode:multiply"></canvas>'
    : p.signature === 'BLANK' ? '<div data-f="signature" data-v="BLANK" data-box="1" style="position:absolute;right:20px;top:-62px;width:240px;height:58px"></div>'
    : signature(p.name_of_person_promising, seed + 'iv', { x: { right: 90 }, y: { top: -64 }, size: s.sigSize || 1, ink }, s.sigHi);
  return `<div class="in" style="--fs:15.5px;font-size:15.5px;line-height:${s.fill === 'hand' ? 2.05 : 1.95};top:${s.f4top || 90}px"><div class="ctr"><div class="b" style="font-size:1.1em">FORM IV</div><div>[Paragraph 20(1)]</div><div class="b" style="margin-top:.5em">UNDERTAKING FOR REFUND OF CLAIM</div><div>(Under section 163 of the Motor Vehicles Act, 1988)</div></div>
<p style="text-align:justify;margin-top:2em">I/We ${D(s, 'name_of_person_promising', p.name_of_person_promising)} as legal representative(s) of the deceased/ injured ${D(s, 'name_of_victim', p.name_of_victim)} hereby give undertaking that I/we shall refund the amount of compensation that may be awarded to me/us under section 161 of the Act, to the Hit and Run Compensation Fund of the Motor Vehicle Accident Fund in case I/we am/are awarded any other compensation or amount in lieu of or by way of satisfaction of a claim for compensation in respect of death or grievous hurt to ${D(s, 'name_of_victim_again', p.name_of_victim_again)} under any other provisions of the Motor Vehicles Act, 1988 or any other law for the time being in force or otherwise.</p>
<div style="position:relative;margin-top:${p.signature === 'THUMB MARK' ? 150 : 110}px;line-height:1.4" class="r">${sg}Signature of the legal representative<br>of the deceased/injured person.</div></div>`;
}

// ---------- identity cards on one photocopied sheet ----------
function face(seed, sex, w = 74, h = 92) { // a plain grey outline, nobody's photograph
  const r = rng('face' + seed), g = 90 + r() * 50 | 0, hair = 40 + r() * 40 | 0;
  const f = sex === 'F';
  return `<svg width="${w}" height="${h}" viewBox="0 0 74 92" style="border:1px solid #777;background:#c9ccd0"><rect width="74" height="92" fill="rgb(${190 + r() * 30 | 0},${195 + r() * 25 | 0},200)"/>${f ? `<path d="M19 40 Q16 12 37 12 Q58 12 55 40 L58 66 L16 66 Z" fill="rgb(${hair},${hair},${hair})"/>` : ''}<path d="M8 92 Q8 66 28 63 L46 63 Q66 66 66 92 Z" fill="rgb(${g},${g + 6},${g + 14})"/><rect x="31" y="50" width="12" height="17" fill="rgb(150,128,112)"/><ellipse cx="37" cy="38" rx="14.5" ry="18" fill="rgb(168,143,125)"/>${f ? `<path d="M22 34 Q24 17 37 17 Q50 17 52 34 Q44 24 37 23 Q30 24 22 34Z" fill="rgb(${hair},${hair},${hair})"/>` : `<path d="M21 34 Q20 14 37 14 Q54 14 53 34 Q51 25 45 23 Q34 26 26 23 Q22 27 21 34Z" fill="rgb(${hair},${hair},${hair})"/>`}<ellipse cx="31.500" cy="37" rx="1.700" ry="1.200" fill="#333"/><ellipse cx="42.500" cy="37" rx="1.700" ry="1.200" fill="#333"/><path d="M32 47 Q37 49 42 47" stroke="#5a3b33" fill="none"/></svg>`;
}
const CARD = [
  { c: '#24507a', t: 'नागरिक पहचान पत्र', e: 'CITIZEN IDENTITY CARD', band: 'top' },
  { c: '#6a3b1f', t: 'निवासी पहचान पत्र', e: 'RESIDENT IDENTITY CARD', band: 'side' },
  { c: '#1f5f49', t: 'पहचान पत्र', e: 'IDENTITY CARD', band: 'line' },
];
function idCard(c, n, s, seed) {
  const k = CARD[s.idv % CARD.length], f = `card_${n}.`, sex = /^[WD]\/o/.test(c.parent) ? 'F' : 'M', hi = s.idHi && HI[c.name];
  const lab = (h, e) => `<span style="color:#444;font-size:10.5px">${s.idHi ? h + ' / ' : ''}${e}: </span>`;
  const txt = `<div style="flex:1;padding-left:12px;line-height:1.42">${hi ? `<div style="font-weight:700;font-size:15px">${HI[c.name]}</div>` : ''}<div style="font-size:15.5px"><b>${F(s, f + 'name', c.name, 'comp')}</b></div><div>${F(s, f + 'parent', c.parent, 'comp')}</div><div>${lab('जन्म तिथि', 'Date of birth')}${F(s, f + 'date_of_birth', c.date_of_birth, 'comp')}</div><div>${lab('लिंग', 'Sex')}<span class="comp">${sex === 'F' ? (s.idHi ? 'महिला / Female' : 'Female') : (s.idHi ? 'पुरुष / Male' : 'Male')}</span></div><div style="font-size:12px">${lab('पता', 'Address')}${F(s, f + 'address', c.address, 'comp')}</div></div>`;
  const num = `<div style="text-align:center;font-weight:700;font-size:20px;letter-spacing:.06em;color:#222">${F(s, f + 'number', c.number, 'comp')}</div>`;
  const body = k.band === 'side'
    ? `<div style="display:flex;height:100%"><div style="background:${k.c};color:#fff;width:46px;writing-mode:vertical-rl;transform:rotate(180deg);text-align:center;font-weight:700;font-size:13px;line-height:46px;letter-spacing:.04em">${k.e}</div><div style="flex:1;padding:9px 12px 6px;display:flex;flex-direction:column;justify-content:space-between"><div style="font-weight:700;color:${k.c};font-size:15px">${k.t}</div><div style="display:flex;font-size:13px">${face(seed + c.name, sex)}${txt}</div>${num}</div></div>`
    : `<div style="${k.band === 'top' ? `background:${k.c};color:#fff` : `color:${k.c};border-bottom:3px solid ${k.c}`};padding:6px 12px;display:flex;justify-content:space-between;font-weight:700;font-size:14.5px"><span>${k.t}</span><span>${k.e}</span></div><div style="padding:10px 12px 0;display:flex;font-size:13px">${face(seed + c.name, sex)}${txt}</div><div style="margin-top:8px;padding-top:4px;border-top:1px solid #aaa">${num}</div>`;
  return `<div style="width:408px;height:${hi ? 236 : 218}px;border:1.4px solid #555;border-radius:14px;overflow:hidden;background:#f6f6f2;font-family:Arial,'Nirmala UI';box-shadow:2px 2px 3px rgba(0,0,0,.35)">${body}</div>`;
}
export function idSheet(p, s, seed) {
  const r = rng('id' + seed); const two = !!p.card_2;
  const y1 = 105 + r() * 50, x1 = 110 + r() * 90, y2 = 480 + r() * 60, x2 = 130 + r() * 110;
  const at = (x, y, h) => `<div style="position:absolute;left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;transform:rotate(${((r() - .5) * 2.6).toFixed(2)}deg)">${h}</div>`;
  const signer = p.card_2 ? p.card_2.name : p.card_1.name;
  const att = s.attest === 'hand' ? `<div style="position:absolute;left:${(x1 + 30).toFixed(0)}px;top:${two ? 850 : 500}px" class="hand"><span style="font-size:21px">${s.sigHi ? 'स्वयं सत्यापित' : 'Self attested'}</span></div>` + signature(signer, seed + 'id', { x: { left: x1 + 30 }, y: { top: two ? 890 : 540 }, f: 'x_self_attested', ink: s.sigInk || s.ink }, s.sigHi)
    : s.attest === 'stamp' ? boxStamp('TRUE COPY', `left:${(x1 + 210).toFixed(0)}px;top:${two ? 870 : 520}px`, { rot: -8 }) + scrawl(seed + 'tc', `left:${(x1 + 230).toFixed(0)}px;top:${two ? 900 : 550}px`) : '';
  return (p.line_at_the_top ? `<div style="position:absolute;left:70px;top:52px;font-size:14.5px"><span class="type" data-f="line_at_the_top">${esc(p.line_at_the_top)}</span></div>` : '')
    + at(x1, y1, idCard(p.card_1, 1, s, seed)) + (two ? at(x2, y2, idCard(p.card_2, 2, { ...s, idv: s.idv + (s.idMix ? 1 : 0) }, seed)) : '') + att;
}

// ---------- bank passbook, first page ----------
const PB = {
  'Jan Samriddhi Bank': { c: '#1f5a6b', a: '#dce8eb', v: 0 }, 'Gram Unnati Bank': { c: '#7a4a12', a: '#f0e6d8', v: 1 },
  'Sagarmitra Bank': { c: '#1c3f7a', a: '#dde5f1', v: 2 }, 'Vishwasetu Bank': { c: '#6b1f4f', a: '#efdfe8', v: 3 },
};
export function passbook(p, s, seed) {
  const k = PB[p.bank], r = rng('pb' + seed), pf = s.pb || 'CourierPrime', W = 640, H = k.v % 2 ? 440 : 420;
  const v = (f, t, big) => `<span style="font-family:${pf};${pf === 'CutiveMono' ? '-webkit-text-stroke:.4px #1a1a26;' : ''}font-size:${big ? 18.5 : 16}px;font-weight:${pf === 'CourierPrime' ? 400 : 400};color:#1a1a26" data-f="${f}">${esc(t)}</span>`;
  const L = (h, e) => `<td style="color:${k.c};font-size:12px;padding:5px 10px 5px 0;width:${k.v === 2 ? 215 : 195}px;white-space:nowrap">${h} / ${e}</td>`;
  const opened = `${String(3 + Math.floor(r() * 24)).padStart(2, '0')}/${String(1 + Math.floor(r() * 12)).padStart(2, '0')}/${2012 + Math.floor(r() * 8)}`;
  const bd = k.v === 1 ? 'border-bottom:1px dotted #999' : k.v === 3 ? 'border-bottom:1px solid #bbb' : '';
  const row = (h, e, f, t, big) => `<tr style="${bd}">${L(h, e)}<td style="padding:4px 0">${v(f, t, big)}</td></tr>`;
  const rows = [
    row('शाखा', 'Branch', 'branch', p.branch), row('आईएफएससी', 'IFSC', 'ifsc', p.ifsc, true),
    row('खाता संख्या', 'Account No.', 'account_number', p.account_number, true), row('नाम', 'Name', 'account_holder', p.account_holder, true),
    row('पता', 'Address', 'address', p.address), row('खाते का प्रकार', 'Type', p.account_type ? 'account_type' : 'x_type', p.account_type || 'Savings, single'), row('खोलने की तिथि', 'Opened on', 'x_opened_on', opened)];
  const ord = s.pbOrd || [[0, 1, 2, 3, 4, 5, 6], [3, 4, 2, 5, 0, 1, 6], [2, 3, 4, 5, 6, 0, 1], [0, 1, 3, 2, 4, 6, 5]][k.v];
  const headH = `<div style="${k.v === 1 ? `color:${k.c};border-bottom:3px double ${k.c}` : `background:${k.c};color:#fff`};padding:11px 20px;display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:21px;font-weight:700"><span data-f="bank">${p.bank}</span></div><div style="font-size:14px">${BANK_HI[p.bank]}</div></div><div style="text-align:right;font-size:13px">बचत खाता पासबुक<br><b>SAVINGS ACCOUNT PASSBOOK</b></div></div>`;
  const st = s.stamp11 ? '' : roundStamp('b', p.bank.toUpperCase(), ['BRANCH', 'OFFICE'], p.branch.replace(' branch', '').toUpperCase(), `right:16px;bottom:14px`, { d: 112, rot: -20 + r() * 34, ink: ['#4a3aa0', '#2e4a9c', '#5a2f86'][Math.floor(r() * 3)] });
  const big = s.stamp11 ? `<div style="position:absolute;left:352px;top:104px;width:138px;height:138px" data-f="x_stamp" data-v="BRANCH COPY" data-box="1">${roundStamp('b', p.bank.toUpperCase(), ['BRANCH', 'COPY'], '', 'left:0;top:0', { d: 138, rot: -14, ink: '#5b35a3', op: .62, filter: 'ink2' })}</div>` : '';
  const x = 58 + r() * 28, y = s.line24 ? 120 : 110 + r() * 110;
  return `<div style="position:absolute;left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${W}px;height:${H}px;background:${k.a};border:1.5px solid #888;border-radius:7px;overflow:hidden;font-family:Arial,'Nirmala UI';transform:rotate(${((r() - .5) * 1.6).toFixed(2)}deg);box-shadow:3px 4px 7px rgba(0,0,0,.4)" id="book">${headH}
<div style="padding:14px 20px;position:relative">${k.v === 0 ? `<div style="position:absolute;right:26px;top:16px">${face(seed + p.account_holder, s.sexF ? 'F' : 'M', 82, 100)}</div>` : ''}<table style="width:auto">${ord.map(i => rows[i]).join('')}</table></div>
<div style="position:absolute;left:20px;bottom:12px;font-size:10.5px;color:#444">यह पासबुक सुरक्षित रखें। / Please keep this passbook safely.</div>${st}${big}
${scrawl(seed + 'bm', 'right:150px;bottom:20px')}<div style="position:absolute;right:170px;bottom:8px;font-size:10px;color:#333">Branch Manager</div></div>`
    + (p.line_near_the_bottom ? `<div style="position:absolute;left:80px;top:905px;width:640px;font-size:15px;line-height:1.5"><span class="type" data-f="line_near_the_bottom">${esc(p.line_near_the_bottom)}</span></div>` : '');
}

// ---------- police report ----------
function law(accident) { // the old Code and the new one, by date. Sections for rash driving with hurt or death
  return ymd(accident) < '20240701' ? { act: 'Indian Penal Code, 1860', proc: 'Section 154 Cr.P.C.', prochi: 'धारा 154 दं.प्र.सं.', death: '279, 304A', hurt: '279, 338', simple: '279, 337' } : { act: 'Bharatiya Nyaya Sanhita, 2023', proc: 'Section 173 B.N.S.S.', prochi: 'धारा 173 बी.एन.एस.एस.', death: '281, 106(1)', hurt: '281, 125(b)', simple: '281, 125(a)' };
}
export function fir(p, s, seed, ctx) {
  const r = rng('fir' + seed), L = s.firLab, lw = law(p.accident_date);
  const T = (h, e) => L === 'both' ? `${h} / ${e}` : L === 'hifirst' ? `<span>${h}</span><br><span style="font-size:.86em">${e}</span>` : e;
  const T1 = (h, e) => L === 'en' ? e : `${h} / ${e}`;
  const v = (f, t) => `<span class="${s.firFill}" data-f="${f}">${veh(t)}</span>`;
  const district = p.place.split('District ')[1], year = p.registered_on.slice(6), st = town(p.police_station);
  const tm = ['10:20 AM', '11:05 AM', '09:40 AM', '12:15 PM'][Math.floor(r() * 4)];
  const R = (n, label, body) => `<tr><td style="width:2.4em">${n}</td><td>${label}${body ? ` ${body}` : ''}</td></tr>`;
  const names = p.injured_or_dead.match(/[\u0900-\u097F]/) ? p.injured_or_dead.split('in Hindi: ')[1] : p.injured_or_dead;
  const cont = /Continued on page 2/.test(p.story);
  const f = (h, e, val) => `<span style="white-space:nowrap">${T1(h, e)}: ${val}</span> &nbsp; `;
  const grid = s.firGrid ? 'td{border:1px solid #444;padding:4px 6px}' : 'td{padding:3.2px 4px}';
  const stamp = at => roundStamp('f', st.toUpperCase() + ' POLICE STATION', ['DUTY', 'OFFICER'], 'DISTRICT ' + district.toUpperCase(), at, { rot: -25 + r() * 40 });
  const verb = s.firIntro || 'The informant came to the police station and stated as follows.';
  const end = cont ? '' : ctx.known ? ' The case has been registered on this report.' : ' The case has been registered on this report. The search for the vehicle goes on.';
  return `<style>.fir ${grid.replace(/td/, 'td')}.fir td{line-height:1.42}</style><div class="in fir" style="bottom:${s.firBottom || 40}px"><div class="ctr"><div class="b" style="font-size:1.3em">${T1('प्रथम सूचना रिपोर्ट', '<span data-f="title">FIRST INFORMATION REPORT</span>')}</div><div>${L === 'en' ? '' : `(${lw.prochi} के तहत) / `}(Under ${lw.proc})</div></div>
<table style="margin-top:.7em">${R('1.', '', f('जिला', 'District', `<span class="${s.firFill}">${district}</span>`) + f('थाना', 'P.S.', v('police_station', p.police_station)) + f('वर्ष', 'Year', `<span class="${s.firFill}">${year}</span>`) + '<br>' + f('प्र.सू.रि. सं.', 'FIR No.', v('fir_number', p.fir_number)) + f('प्र.सू.रि. की तिथि और समय', 'Date and time of FIR', v('registered_on', p.registered_on) + ` <span class="${s.firFill}">${tm}</span>`))}
${R('2.', T('अधिनियम और धाराएँ', 'Acts and sections') + ':', `<span class="${s.firFill}">${lw.act}: ${ctx.death ? lw.death : ctx.simple ? lw.simple : lw.hurt}. Motor Vehicles Act, 1988: 134, 187.</span>`)}
${R('3.', '(a) ' + T1('अपराध की घटना', 'Occurrence of offence') + ':', `${f('दिन', 'Day', `<span class="${s.firFill}">${L === 'hifirst' ? DAYS_HI[dayOf(p.accident_date)] + ' ' : ''}${DAYS[dayOf(p.accident_date)]}</span>`)}${f('दिनांक', 'Date', v('accident_date', p.accident_date))}${f('समय', 'Time', v('time', p.time))}<br>(b) ${T1('थाना जहाँ सूचना प्राप्त हुई', 'Information received at P.S.')}: ${f('दिनांक', 'Date', `<span class="${s.firFill}">${p.registered_on}</span>`)}${f('समय', 'Time', `<span class="${s.firFill}">${tm}</span>`)}`)}
${R('4.', T('सूचना का प्रकार', 'Type of information') + ':', `<span class="${s.firFill}">${L === 'en' ? '' : 'मौखिक / '}Oral</span>`)}
${R('5.', T('घटनास्थल का पता', 'Place of occurrence') + ':', v('place', p.place))}
${R('6.', T('शिकायतकर्ता / सूचनाकर्ता', 'Complainant / informant') + ':', v('informant', p.informant))}
${R('6A.', T('घायल / मृत व्यक्ति का नाम और पिता / पति का नाम', "Injured / deceased person, with father's / husband's name") + ':', v('injured_or_dead', names))}
${R('7.', T('ज्ञात / संदिग्ध / अज्ञात अभियुक्त का पूरा विवरण', 'Details of known / suspected / unknown accused with full particulars') + ':', v('accused', p.accused))}
${R('8.', T('रिपोर्ट देरी से दर्ज कराने के कारण', 'Reasons for delay in reporting') + ':', `<span class="${s.firFill}">${ctx.delay ? 'The injured person was first taken to hospital.' : 'No delay.'}</span>`)}
${R('9.', T('संबंधित संपत्ति का विवरण', 'Particulars of properties of interest') + ':', `<span class="${s.firFill}">Nil</span>`)}
${R('10.', T('मृत्यु समीक्षा रिपोर्ट, यदि कोई हो', 'Inquest report, if any') + ':', `<span class="${s.firFill}">${ctx.death ? 'Attached to the case papers' : 'Not applicable'}</span>`)}
${R('11.', T('प्रथम सूचना तथ्य', 'First information contents') + ':', `<div style="margin-top:.3em;min-height:${s.firGrid ? 90 : 60}px"><span class="${s.firFill}">${verb} <span data-f="story">${veh(p.story)}</span>${end}</span></div>`)}
${cont ? '' : R('12.', T('की गई कार्यवाही', 'Action taken') + ':', `${T1('प्रकरण दर्ज किया गया और जाँच के लिए लिया गया', 'Registered the case and took up the investigation')}. ${T1('शिकायतकर्ता को पढ़कर सुनाया गया और एक प्रति निःशुल्क दी गई', 'Read over to the informant, admitted to be correctly recorded, and a copy given free of cost')}.`) + R('13.', T('अदालत में भेजने की तिथि और समय', 'Date and time of dispatch to the court') + ':', `<span class="${s.firFill}">${p.registered_on} 04:30 PM</span>`)}</table>
${cont ? `<div class="r" style="margin-top:14px">P.T.O. &nbsp; Page 1 of 2</div>` : `<div style="position:relative;height:96px;margin-top:44px"><div style="position:absolute;left:0;top:30px">${T1('सूचनाकर्ता के हस्ताक्षर / अंगूठे का निशान', 'Signature / thumb impression of the informant').replace(' / Signature', '<br>Signature')}</div>${scrawl(seed.split('p')[0] + 'inf', 'left:20px;top:-22px', '#222b55')}<div style="position:absolute;right:0;top:30px;text-align:right">${T1('थाना प्रभारी के हस्ताक्षर', 'Signature of officer in charge, police station').replace(' / ', '<br>')}</div>${scrawl(seed.split('p')[0] + 'sho', 'right:40px;top:-22px')}${stamp('right:210px;top:-34px')}</div>`}</div>`
    + (cont ? scrawl(seed.split('p')[0] + 'sho', 'right:70px;bottom:120px') + `<div style="position:absolute;right:70px;bottom:104px">Officer in charge</div>` + stamp('right:230px;bottom:70px') : '');

}
export function fir2(p, s, seed) {
  const st = town(p.police_station);
  return `<div class="in" style="line-height:1.6"><div class="ctr b" style="font-size:1.15em"><span data-f="title">${p.title}</span></div>
<div style="display:flex;justify-content:space-between;margin:1.2em 0;border-bottom:1px solid #444;padding-bottom:.5em"><span>P.S.: <span class="${s.firFill}" data-f="police_station">${p.police_station}</span></span><span>FIR No.: <span class="${s.firFill}" data-f="fir_number">${p.fir_number}</span></span></div>
<div>11. First information contents, continued:</div><div style="margin-top:.8em;line-height:1.75;font-size:1.04em"><span class="${s.firFill}" data-f="text">${veh(p.text)}</span></div>
<div style="margin-top:1.6em">12. Action taken: Registered the case and took up the investigation. Read over to the informant, admitted to be correctly recorded, and a copy given free of cost.</div>
<div style="position:relative;height:90px;margin-top:70px"><div style="position:absolute;left:0;top:30px">Signature / thumb impression of the informant</div>${scrawl(seed.split('p')[0] + 'inf', 'left:20px;top:-22px', '#222b55')}<div style="position:absolute;right:0;top:30px">Signature of officer in charge, police station</div>${scrawl(seed.split('p')[0] + 'sho', 'right:40px;top:-22px')}</div></div>`
    + roundStamp('f', st.toUpperCase() + ' POLICE STATION', ['DUTY', 'OFFICER'], 'CASE PAPERS', 'left:360px;top:560px', { rot: 9 });
}

// ---------- hospital papers ----------
const lab = (t, v, w = 210) => `<tr><td style="width:${w}px">${t}</td><td>${v}</td></tr>`;
export function postMortem(p, s, seed) {
  const [n, par] = splitName(p.name), m = f => (t => `<span class="${s.med}" data-f="${f}">${esc(t)}</span>`), r = rng('pm' + seed);
  const no = `${20 + Math.floor(r() * 300)}/${p.examined_on.slice(6)}`;
  const f = p.findings.split(/(?<=\.) /);
  return `<style>.pm td{border:1px solid #333;padding:7px 8px;line-height:1.45}</style><div class="in pm"><div class="ctr"><div class="b" style="font-size:1.25em">${m2(p.hospital, 'hospital')}</div><div>Department of Forensic Medicine</div><div class="b" style="font-size:1.12em;margin-top:.6em;text-decoration:underline"><span data-f="title">${p.title}</span></div>${s.medHi ? '<div>शव परीक्षण रिपोर्ट</div>' : ''}</div>
<div style="display:flex;justify-content:space-between;margin:1em 0 .5em"><span>P.M. No.: <span class="${s.med}">${no}</span></span><span>Examined on: ${m('examined_on')(p.examined_on)}</span></div>
<table>${lab('Name of the deceased', m('name#1')(n))}${lab("Father's / husband's name", m('name#2')(par))}${lab('Age and sex', m('age_and_sex')(p.age_and_sex))}${lab('Date of death', m('date_of_death')(p.date_of_death))}${lab('Body brought by', `<span class="${s.med}">Police constable on duty, with the inquest papers</span>`)}${lab('Build and rigor mortis', `<span class="${s.med}">Average build. Rigor mortis present.</span>`)}${lab('Findings, outside and inside', `<div style="min-height:150px;line-height:1.7"><span class="${s.med}" data-f="findings">${esc(p.findings)}</span></div>`)}${lab('Viscera kept', p.viscera ? m('viscera')(p.viscera) : `<span class="${s.med}">No</span>`)}${lab('<b>Opinion as to the cause of death</b>', `<div style="min-height:56px;line-height:1.6"><span class="${s.med}" data-f="cause_of_death">${esc(p.cause_of_death)}</span></div>`)}</table>
<div style="position:relative;height:100px;margin-top:64px" class="r">${scrawl(seed + 'dr', 'right:30px;top:-44px')}Medical Officer<br>${p.hospital}${roundStamp('h', p.hospital.split(',')[0].toUpperCase(), ['MEDICAL', 'OFFICER'], p.hospital.split(', ')[1].toUpperCase(), 'right:190px;top:-52px', { rot: -20 + r() * 30, ink: '#2e4a9c' })}</div></div>`;
}
const m2 = (t, f) => `<span data-f="${f}">${t}</span>`;
export function injury(p, s, seed) {
  const [n, par] = splitName(p.name), m = (f, t) => `<span class="${s.med}" data-f="${f}">${esc(t)}</span>`, r = rng('inj' + seed);
  const no = `${100 + Math.floor(r() * 700)}/${p.examined_on.slice(6)}`;
  const parts = p.injuries.split(/(?<=\.) /);
  const box = s.injv === 'lines';
  const rows = parts.map((t, i) => `<tr><td style="width:34px" class="ctr">${i + 1}</td><td><span class="${s.med}" data-f="injuries#${i + 1}">${esc(t)}</span></td></tr>`).join('') + '<tr><td>&nbsp;</td><td></td></tr>';
  const line = (t, v) => `<div style="margin-top:.75em">${t}: <span class="dot">${v}</span></div>`;
  return `<style>.ij td,.ij th{border:1px solid #333;padding:8px;line-height:1.45}</style><div class="in ij"><div class="ctr"><div class="b" style="font-size:1.25em">${m2(p.hospital, 'hospital')}</div><div>Casualty Department</div><div class="b" style="font-size:1.12em;margin-top:.6em;${box ? 'border:1.5px solid #333;display:inline-block;padding:3px 16px' : 'text-decoration:underline'}"><span data-f="title">${p.title}</span></div>${s.medHi ? '<div style="margin-top:${box ? 6 : 0}px">चोट रिपोर्ट</div>' : ''}</div>
<div style="display:flex;justify-content:space-between;margin:1.1em 0 .4em"><span>M.L.C. No.: <span class="${s.med}">${no}</span></span><span>Examined on: ${m('examined_on', p.examined_on)}</span></div>
${box ? line('Name of the patient', m('name#1', n)) + line("Father's / husband's name", m('name#2', par)) + line('Age and sex', m('age_and_sex', p.age_and_sex)) + line('History', m('history', p.history)) : `<table>${s.oneLine ? lab("Patient, with father's / husband's name", m('name#1', n) + `<span class="${s.med}">, </span>` + m('name#2', par)) : lab('Name of the patient', m('name#1', n)) + lab("Father's / husband's name", m('name#2', par))}${lab('Age and sex', m('age_and_sex', p.age_and_sex))}${lab('History', m('history', p.history))}</table>`}
<div style="margin-top:1.3em" class="b">Injuries found on examination</div><table style="margin-top:.4em"><tr><th class="ctr">No.</th><th>Injury</th></tr>${rows}</table>
<div style="margin-top:1.5em;font-size:1.08em"><b>Nature of injury:</b> <span class="dot">${m('nature_of_injury', p.nature_of_injury)}</span></div>
<div style="margin-top:.9em">General condition: <span class="${s.med}">Conscious, stable</span></div>
<div style="position:relative;height:90px;margin-top:80px" class="r">${scrawl(seed + 'dr', 'right:30px;top:-44px')}Signature of the Medical Officer<br>${p.hospital}${roundStamp('h', p.hospital.split(',')[0].toUpperCase(), ['CASUALTY'], p.hospital.split(', ')[1].toUpperCase(), `right:${(225 + r() * 90).toFixed(0)}px;top:${(-60 + r() * 24).toFixed(0)}px`, { rot: -20 + r() * 34, ink: ['#2e4a9c', '#4a3aa0', '#8a2b3c'][Math.floor(r() * 3)] })}</div></div>`;
}
export function deathCert(p, s, seed) {
  const m = (f, t) => `<span class="${s.dc}" data-f="${f}">${esc(t)}</span>`, r = rng('dc' + seed);
  const place = p.issued_by.split(', ')[1];
  const row = (h, e, v) => `<tr><td style="width:300px">${h} / ${e}</td><td>${v}</td></tr>`;
  return `<style>.dcx td{padding:9px 6px;line-height:1.4;${s.dcGrid ? 'border:1px solid #444' : 'border-bottom:1px dotted #777'}}</style><div class="in dcx" style="border:${s.dcGrid ? '1.5px solid' : '4px double'} #333;padding:22px 26px;bottom:${s.dcGrid ? 150 : 110}px">
<div class="ctr"><div class="sm">जन्म और मृत्यु रजिस्ट्रीकरण विभाग / DEPARTMENT OF REGISTRATION OF BIRTHS AND DEATHS</div><div class="b" style="font-size:1.5em;margin-top:.5em">मृत्यु प्रमाण पत्र</div><div class="b" style="font-size:1.35em"><span data-f="title">${p.title}</span></div><div class="sm" style="margin-top:.4em">(जन्म और मृत्यु रजिस्ट्रीकरण अधिनियम, 1969 की धारा 12/17 के अंतर्गत जारी)<br>(Issued under section 12/17 of the Registration of Births and Deaths Act, 1969)</div></div>
<p class="sm" style="line-height:1.5">यह प्रमाणित किया जाता है कि निम्नलिखित सूचना मृत्यु के मूल अभिलेख से ली गई है।<br>This is to certify that the following information has been taken from the original record of death.</p>
<table>${row('मृतक का नाम', 'Name of the deceased', m('name', p.name))}${row('पिता / पति का नाम', "Father's / husband's name", m('parent_or_spouse', p.parent_or_spouse))}${row('लिंग', 'Sex', m('sex', p.sex))}${row('मृत्यु की तिथि', 'Date of death', m('date_of_death', p.date_of_death))}${row('मृत्यु का स्थान', 'Place of death', m('place_of_death', p.place_of_death))}${row('पंजीकरण संख्या', 'Registration No.', m('registration_number', p.registration_number))}${row('पंजीकरण की तिथि', 'Date of registration', m('registered_on', p.registered_on))}${row('टिप्पणी', 'Remarks', `<span class="${s.dc}">Nil</span>`)}</table>
<div style="position:relative;margin-top:96px;height:90px" class="r">${scrawl(seed + 'rg', 'right:40px;top:-46px')}जारी करने वाले प्राधिकारी के हस्ताक्षर / Signature of the issuing authority<br><span data-f="issued_by">${p.issued_by}</span>${roundStamp('d', 'BIRTHS AND DEATHS', ['REGISTRAR'], place.toUpperCase(), `left:${(30 + r() * 60).toFixed(0)}px;top:-78px`, { rot: -22 + r() * 40 })}</div>
<div class="ctr sm" style="margin-top:10px">प्रत्येक जन्म और मृत्यु का पंजीकरण सुनिश्चित करें / Ensure registration of every birth and death</div></div>`;
}

// ---------- the wrong paper: an electricity bill ----------
export function bill(p, s, seed) {
  const m = (f, t, st = '') => `<span class="comp" style="${st}" data-f="${f}">${esc(t)}</span>`;
  const [ti, co] = p.title.split(', ');
  const bars = [62, 71, 80, 95, 90, 86], mon = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];
  const td = (a, b) => `<tr><td style="border:1px solid #888;padding:7px 9px;width:46%">${a}</td><td style="border:1px solid #888;padding:7px 9px">${b}</td></tr>`;
  return `<div class="in" style="font-family:Arial,'Nirmala UI'"><div style="display:flex;justify-content:space-between;border-bottom:4px solid #b3541e;padding-bottom:8px"><div><div style="font-size:24px;font-weight:700;color:#b3541e"><span data-f="title#2">${co}</span></div><div>ग्रामज्योति विद्युत सेवा</div></div><div class="r" style="font-size:19px;font-weight:700"><span data-f="title#1">${ti}</span><div style="font-size:13px;font-weight:400">बिजली बिल</div></div></div>
<div style="display:flex;gap:22px;margin-top:18px"><table style="font-size:14px;flex:1.5">${td('उपभोक्ता का नाम / Consumer name', m('consumer_name', p.consumer_name, 'font-weight:700'))}${td('उपभोक्ता खाता संख्या / Consumer account number', m('consumer_account_number', p.consumer_account_number, 'font-weight:700;font-size:16px'))}${td('बिल माह / Billing month', m('billing_month', p.billing_month))}${td('Connection', 'Home use, single phase')}</table>
<div style="flex:1;border:1px solid #888;padding:8px"><div class="sm">Units used, last six months</div><svg width="210" height="130">${bars.map((b, i) => `<rect x="${10 + i * 33}" y="${108 - b}" width="20" height="${b}" fill="#b98a68"/><text x="${20 + i * 33}" y="124" font-size="10" text-anchor="middle" font-family="Arial">${mon[i]}</text>`).join('')}</svg></div></div>
<table style="margin-top:22px;font-size:14px">${td('Units used this month', m('units', p.units))}${td('Fixed charge', 'Rs 110.00')}${td('Energy charge', 'Rs 473.00')}${td('Duty and other charges', 'Rs 29.00')}${td('<b>कुल देय राशि / Amount to pay</b>', m('amount', p.amount, 'font-weight:700;font-size:19px'))}${td('<b>अंतिम तिथि / Due date</b>', m('due_date', p.due_date, 'font-weight:700'))}</table>
<div style="margin-top:22px;border:1px dashed #888;padding:10px;font-size:12px;line-height:1.5">Pay at any collection counter before the due date. A late fee applies after that. Report loose wires to the village office at once.<br>कृपया अंतिम तिथि से पहले भुगतान करें।</div>
<div style="border-top:1.5px dashed #555;margin-top:60px;padding-top:10px;font-size:13px;display:flex;justify-content:space-between"><span>Counter slip</span><span>${esc(p.billing_month)}</span><span>${esc(p.amount)}</span></div></div>`;
}
