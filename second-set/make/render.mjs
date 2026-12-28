// Draws every page of every file as a clean picture and notes each printed value and its place.
// node render.mjs <out folder> [SS01,SS02p4,...]   Needs Chrome. Node 22 or later, no packages.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import * as P from './pages.mjs';
import { styleFor } from './profiles.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2]); const only = (process.argv[3] || '').split(',').filter(Boolean);
mkdirSync(out, { recursive: true });
const data = JSON.parse(readFileSync(path.join(here, '..', 'cases.json'), 'utf8'));
const fontDir = pathToFileURL(path.join(here, '..', '..', 'cases', 'make', 'fonts')).href; // the fonts of the first set
const SCALE = 200 / 96;

// Small slips in the "print" notes, put right on the page. The right answers ("truth") are untouched.
function mend(c, pg, p) {
  const notes = [];
  if (p.story && p.story.includes('It was getting dark and the number could not be seen.')) {
    p.story = p.story.replace('It was getting dark and the number could not be seen.', 'The light was poor and the number could not be seen.');
    notes.push(`The note said "It was getting dark" but the accident time is ${p.time}. The page says "The light was poor".`);
  }
  const ymd = d => d.split('/').reverse().join('');
  if (pg.truth.kind === 'FIR' && p.registered_on && ymd(p.registered_on) < ymd(p.accident_date)) {
    const [d, m, y] = p.accident_date.split('/').map(Number), n = new Date(Date.UTC(y, m - 1, d + 1));
    const v = [n.getUTCDate(), n.getUTCMonth() + 1].map(x => String(x).padStart(2, '0')).join('/') + '/' + n.getUTCFullYear();
    notes.push(`The note had the report registered on ${p.registered_on}, before the accident. The page says ${v}.`); p.registered_on = v;
  }
  return notes;
}
export function html(c, pg) {
  const id = `${c.id}p${pg.page}`, s = { ...styleFor(c.id, pg.page) }, p = JSON.parse(JSON.stringify(pg.print)), k = pg.truth.kind;
  const notes = mend(c, pg, p);
  const seed = id, f = c.facts || {};
  const kinds = c.pages.map(x => x.truth.kind);
  const day = d => d.split('/').reverse().join(''), died = c.pages.map(x => x.truth.death_date).find(Boolean);
  // the police report speaks of a death only if the person had died by the day it was registered
  const ctx = { death: !!died && !!p.registered_on && day(died) <= day(p.registered_on), simple: c.pages.some(x => x.truth.injury_grade === 'SIMPLE'), known: pg.truth.vehicle_status === 'KNOWN', delay: p.registered_on && p.accident_date && p.registered_on !== p.accident_date };
  const held = c.pages.flatMap(x => [x.print.card_1, x.print.card_2]).find(x => x && x.name === p.account_holder); if (held) s.sexF = /^[WD]/.test(held.parent); else if (k === 'PASSBOOK' && c.id.startsWith('SS')) s.sexF = !!pg.print.woman;
  let body, fs = 13;
  if (k === 'APPLICATION') { fs = p.labels ? 13.5 : 13.6; body = P.form1(p, s, seed); s.lhx = 1.27; }
  else if (k === 'UNDERTAKING') { fs = 15.5; body = P.form4(p, s, seed); }
  else if (k === 'ID PROOF') body = P.idSheet(p, s, seed);
  else if (k === 'PASSBOOK') body = P.passbook(p, s, seed);
  else if (k === 'FIR') { s.form = s.firLab === 'en' ? 'Times New Roman' : 'Mukta'; fs = s.firLab === 'en' ? 15.8 : 14.8; if (p.text) { fs = 15.5; s.form = 'Times New Roman'; body = P.fir2(p, s, seed); } else body = P.fir(p, s, seed, ctx); }
  else if (k === 'POST MORTEM') { fs = 15.5; body = P.postMortem(p, s, seed); }
  else if (k === 'INJURY REPORT') { fs = 15.5; body = P.injury(p, s, seed); }
  else if (k === 'DEATH CERTIFICATE') { fs = 14.8; s.form = 'TiroHindi'; body = P.deathCert(p, s, seed); }
  else body = P.bill(p, s, seed);
  s.fs = fs;
  const page = P.shell({ body, s, line: data.page_line, seed, pageNo: pg.page }).replaceAll('FONTDIR', fontDir).replace('--fs:', `--lh:${s.lhx || 1.35};--fs:`);
  return { page, notes, s };
}

const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
const prof = path.join(out, '_profile'); const port = 9400 + Math.floor(Math.random() * 400);
const ch = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--allow-file-access-from-files', '--disable-extensions', '--disable-background-networking', `--user-data-dir=${prof}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
let tabs; for (let i = 0; i < 80 && !tabs; i++) { await wait(250); tabs = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).catch(() => null); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const pend = new Map(), evs = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { pend.get(d.id)(d); pend.delete(d.id); } else evs.splice(0).forEach(f => f(d)); };
const cmd = (method, params = {}) => new Promise((res, rej) => { const id = ++n; pend.set(id, d => d.error ? rej(new Error(method + ' ' + d.error.message)) : res(d.result)); ws.send(JSON.stringify({ id, method, params })); });
await cmd('Page.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: P.A4[0], height: P.A4[1], deviceScaleFactor: SCALE, mobile: false });
const idx = existsSync(path.join(out, 'pages.json')) ? JSON.parse(readFileSync(path.join(out, 'pages.json'), 'utf8')) : {};
let bad = 0;
for (const c of [...data.cases, ...data.trials]) for (const pg of c.pages) {
  const id = `${c.id}p${pg.page}`; if (only.length && !only.includes(c.id) && !only.includes(id)) continue;
  const { page, notes, s } = html(c, pg); const file = path.join(out, id + '.html'); writeFileSync(file, page);
  await cmd('Page.navigate', { url: pathToFileURL(file).href });
  let r; for (let i = 0; i < 100; i++) { r = await cmd('Runtime.evaluate', { expression: `location.href.endsWith('/${id}.html')&&window.done?window.done:null`, awaitPromise: true, returnByValue: true }).catch(() => null); if (r?.exceptionDetails) throw new Error(id + ' ' + JSON.stringify(r.exceptionDetails).slice(0, 500)); if (r?.result?.value) break; await wait(60); }
  const v = r.result.value; await cmd('Runtime.evaluate', { expression: 'new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))', awaitPromise: true });
  const shot = await cmd('Page.captureScreenshot', { format: 'png' }); writeFileSync(path.join(out, id + '.png'), Buffer.from(shot.data, 'base64'));
  idx[id] = { ...v, notes, style: { fill: s.fill, form: s.form, struck: pg.truth.kind === 'APPLICATION' ? s.struck : undefined } };
  if (v.overflow > 1 || v.wide.length) { bad++; console.log('CHECK', id, 'overflow', v.overflow, v.wide); }
  rmSync(file);
}
writeFileSync(path.join(out, 'pages.json'), JSON.stringify(idx, null, 1));
console.log('drawn', Object.keys(idx).length, 'to look at', bad);
await cmd('Browser.close').catch(() => {}); ws.close(); await wait(400); ch.kill(); process.exit(0);
