// Tests the RULES of the workflow, not Patram's reading. No model is called. Every "reading" here is written by us.
// 1. All cases with the right readings: every ending and reason must match cases.json.
// 2. The same cases with made-up reading mistakes: how often does a file with a fault end as READY?
// 3. Other real faults, made from the clean files and read correctly: the guards must not soften the right answer.
// 4. All cases again, read with the habits Patram showed in the six trial files, and the clean ones with the mistakes it made in the 24 test files.
// 5. Other faults that look like those mistakes. None of them may end as READY.
// Use: node rule-test.js <workflow.json> [--list] [--faults, no made-up reading mistakes] [--names, only part 5's brothers and sisters and two spellings] [--no-names, without them] [--share 1/3, only the first third of the brothers and sisters] [--spellings, only the spellings] [--out results.txt, also writes results.txt.json]
'use strict';
const fs = require('fs'), path = require('path');
if (!process.execArgv.includes('--expose-internals')) process.exit(require('child_process').spawnSync(process.execPath, ['--expose-internals', __filename, ...process.argv.slice(2)], { stdio: 'inherit' }).status);
const { load } = require('./site'), { check, runBatch } = require('./engine'), site = load();
const root = path.join(__dirname, '..'), arg = process.argv.slice(2), file = arg[0] || path.join(root, 'workflow/agyat-vahan.json');
const outFile = arg.includes('--out') ? arg[arg.indexOf('--out') + 1] : null, list = arg.includes('--list');
const got = check(site, JSON.parse(fs.readFileSync(file, 'utf8'))); if (!got.workflow || got.runProblems.length) { console.log(got); process.exit(1); }
const wf = got.workflow, book = JSON.parse(fs.readFileSync(path.join(root, 'cases/cases.json'), 'utf8'));
const CAP = wf.blocks.find((b) => b.id === 'fe').cap, keys = wf.blocks.find((b) => b.id === 'fe').body[0].fields.map((f) => f.key), WANT = { READY: 'approve', 'SEND BACK': 'reject', LOOK: 'refer' };

// The right readings. cases.json holds 22 fields; the copied words and the handwriting are taken from the same page.
const HAND = ['Handlee', 'Kalam', 'PatrickHand'];
function right(p) {
  const t = p.truth, k = t.kind;
  const r = { ...t, vehicle_words: k === 'FIR' ? p.print.accused || p.print.text || null : null, handwritten: k === 'APPLICATION' ? (p.fonts || []).some((f) => HAND.includes(f)) : null,
    medical_words: k === 'INJURY REPORT' ? p.print.nature_of_injury || null : k === 'POST MORTEM' ? p.print.cause_of_death || null : null };
  return Object.fromEntries(keys.map((x) => [x, r[x] === undefined ? null : r[x]]));
}
// If the pages have been drawn, use the readings recorded beside them. They must be the same as in cases.json.
const drawn = path.join(root, 'cases/truth.json');
if (fs.existsSync(drawn) && !process.env.UV_SKIP_TRUTH) { const t = JSON.parse(fs.readFileSync(drawn, 'utf8')).files; for (const c of book.cases) if (t[c.id]) c.pages.forEach((p, i) => { if (JSON.stringify(p.truth) !== JSON.stringify(t[c.id].pages[i].truth)) throw new Error(`${c.id} page ${i + 1}: truth.json and cases.json differ`); }); for (const c of [...book.cases, ...book.trials]) if (t[c.id]) c.pages.forEach((p, i) => { p.fonts = (t[c.id].pages[i].printed || []).map((x) => x.font); }); }
const files = book.cases.map((c) => ({ id: c.id, want: WANT[c.expected.ending], exp: c.expected, pages: c.pages.map(right) }));
// Two ways to run. "full" goes through the site's whole batch runner. "quick" hands the same facts straight to the site's own
// rule code, because thousands of runs would take too long. Both are compared below on the 24 cases and on 72 mistaken ones.
const row = (r) => ({ up: r.rules.filter((x) => x.status !== 'pass').map((x) => x.id), got: r.outcome.status });
async function full(jobs) {
  const { result } = await runBatch(site, wf, jobs.map((j, n) => ({ id: `${j.id}#${n}`, today: '2026-12-26', files: { d1: { name: `${j.id}.pdf`, pages: j.pages.length } }, reads: { fe: j.pages } })));
  return result.runs.map((r, n) => { if (!r.decision) throw new Error(`${jobs[n].id}: no decision, ${r.error}`); return { ...jobs[n], ...row(r.decision) }; });
}
const rules = site.rulesFor(wf.blocks, new Set()), kindOf = Object.fromEntries(wf.blocks.find((b) => b.id === 'fe').body[0].fields.map((f) => [f.key, f.kind])), day = new Date('2026-12-26T12:00:00');
const facts = (j) => {
  const items = j.pages.map((p, i) => ({ index: i + 1, page_count: 1, first_page: i + 1, ...Object.fromEntries(keys.map((k) => [k, site.cast(kindOf[k], p[k])])) }));
  const read = items.slice(0, CAP); // the site reads no page past the cap
  return { sp: { documents: items.length, items: items.map((x) => ({ index: x.index })) }, fe: { count: read.length, total: read.length, items: read } };
};
let decide = null; const seen = []; // the quick rule code, made from the site's own; if it meets a piece it has not used before, it is made again with that run added
const make = (jobs) => { seen.push(...jobs); decide = site.quickDecide((slow) => seen.forEach((j) => slow(rules, facts(j), { today: day }))); };
const run = async (jobs) => {
  if (!decide) make(jobs.slice(0, 40));
  const one = (j, again) => { const d = decide(rules, facts(j), { today: day }); if (!d.rules.some((x) => /is not defined/.test(x.detail))) return { ...j, ...row(d) }; if (again) throw new Error('The quick rule code misses a piece'); make([j]); return one(j, true); };
  return jobs.map((j) => one(j));
};
const change = (f, edits, note) => { const pages = f.pages.map((p) => ({ ...p })); for (const [i, k, v] of edits) pages[i][k] = v; return { id: f.id, want: f.want, pages, note }; };

// One mistake in one value, tried in every place it can happen. The same list every time, so the count can be repeated.
// Two values are asked for twice: once as copied words, once as a choice. These are the words that fit a choice.
const WORDS = { UNKNOWN: 'Unknown driver of unknown vehicle', KNOWN: 'Driver of a red pickup, number ZZ 18 C 6042', ACCIDENT: 'Head injury from a road accident', OTHER: 'Heart disease', UNCLEAR: 'Opinion kept open', GRIEVOUS: 'Grievous', SIMPLE: 'Simple' };
const twin = (p, k, v) => (k === 'vehicle_status' && p.kind === 'FIR' ? ['vehicle_words', WORDS[v] ?? null] : (k === 'cause_type' && p.kind === 'POST MORTEM') || (k === 'injury_grade' && p.kind === 'INJURY REPORT') ? ['medical_words', WORDS[v] ?? null] : null);
const swapDate = (d) => { const [a, b, y] = d.split('/'); return a !== b && Number(a) <= 12 ? `${b}/${a}/${y}` : null; };
const moveDay = (d, n) => { const [a, b, y] = d.split('/').map(Number), x = (a + n - 1) % 28 + 1; return `${String(x).padStart(2, '0')}/${String(b).padStart(2, '0')}/${y}`; };
function wrong(k, v, all) { // [kind of mistake, wrong value]
  const o = [];
  if (k === 'account_number') { [...v].forEach((c, i) => [1, 5].forEach((d) => o.push(['one wrong digit', v.slice(0, i) + ((+c + d) % 10) + v.slice(i + 1)]))); [2, v.length - 1].forEach((i) => o.push(['a digit left out', v.slice(0, i) + v.slice(i + 1)])); }
  else if (k === 'ifsc') { [...v].forEach((c, i) => o.push(['one wrong character', v.slice(0, i) + (/\d/.test(c) ? (+c + 1) % 10 : c === 'Z' ? 'X' : 'Z') + v.slice(i + 1)])); o.push(['a character left out', v.slice(0, 5) + v.slice(6)], ['O for zero', v.replace('0', 'O')]); }
  else if (/date$/.test(k)) { if (swapDate(v)) o.push(['day and month swapped', swapDate(v)]); o.push(['wrong day', moveDay(v, 1)], ['wrong day', moveDay(v, 10)], ['wrong year', v.replace(/\d$/, (d) => (+d + 9) % 10)]); }
  else if (/name|parent|holder/.test(k)) {
    const w = v.split(' '), a = w[0], i = Math.min(2, a.length - 1); o.push(['one wrong letter in a name', [a.slice(0, i) + (a[i] === 'n' ? 'r' : 'n') + a.slice(i + 1), ...w.slice(1)].join(' ')], ['one wrong letter in a name', [(a[0] === 'S' ? 'K' : 'S') + a.slice(1), ...w.slice(1)].join(' ')], ['a letter left out of a name', [a.slice(0, -1), ...w.slice(1)].join(' ')], ['another name altogether', all]);
  } else if (k === 'kind') ['OTHER', 'UNREADABLE', 'APPLICATION', 'UNDERTAKING', 'ID PROOF', 'PASSBOOK', 'FIR', 'POST MORTEM', 'INJURY REPORT', 'DEATH CERTIFICATE'].filter((x) => x !== v).forEach((x) => o.push(['page named wrongly', x]));
  else if (k === 'clear') o.push(['clear or unclear, the wrong way', !v]);
  else if (k === 'goes_on') o.push(['next page or no next page, the wrong way', !v]);
  else if (k === 'handwritten') o.push(['handwritten or typed, the wrong way', !v]);
  else if (k === 'vehicle_words') o.push(['the wrong words', /unknown/i.test(v) ? WORDS.KNOWN : WORDS.UNKNOWN]);
  else if (k === 'medical_words') o.push(['the wrong words', /grievous/i.test(v) ? 'Simple' : /simple/i.test(v) ? 'Grievous' : /injur|accident/i.test(v) ? 'Heart disease' : WORDS.ACCIDENT]);
  else if (k === 'police_station') o.push(['one wrong letter in a station name', v.slice(0, 2) + (v[2] === 'n' ? 'r' : 'n') + v.slice(3)], ['another station altogether', v === 'Sonwara' ? 'Ramkunda' : 'Sonwara']);
  else if (k === 'victim_age') { const d = String(v).split('/'); if (d.length === 3) o.push(['wrong year', `${d[0]}/${d[1]}/${+d[2] + 1}`], ['wrong year', `${d[0]}/${d[1]}/${+d[2] - 10}`]); else o.push(['wrong age', +v + 1], ['wrong age', +v + 10], ['wrong age', 100 - v]); }
  else { const set = { claim_type: ['DEATH', 'HURT', 'HURT THEN DEATH'], vehicle_status: ['UNKNOWN', 'KNOWN', 'NOT STATED'], cause_type: ['ACCIDENT', 'OTHER', 'UNCLEAR'], injury_grade: ['GRIEVOUS', 'SIMPLE', 'NOT STATED'], signature: ['SIGNED', 'THUMB MARK', 'BLANK'] }[k] || []; set.filter((x) => x !== v).forEach((x) => o.push(['wrong choice', x])); }
  o.push(['value not read', null]); return o;
}
function mistakes(f, both) { // both: the copied words make the same mistake as the choice
  const out = [], g = files[(files.indexOf(f) + 5) % files.length], other = g.pages[pageOf(g, 'APPLICATION')].victim_name;
  f.pages.forEach((p, i) => {
    for (const k of Object.keys(p)) {
      if (p[k] === null || (both && !twin(p, k, p[k]))) continue;
      for (const [t, v] of wrong(k, p[k], other)) {
        const e = [[i, k, v]], also = both && twin(p, k, v); if (also) e.push([i, ...also]);
        out.push({ ...change(f, e, `page ${i + 1} ${k}: ${p[k]} -> ${v}`), type: t, field: k, at: `${i}|${k}` });
      }
    }
    // A value made up where the page has none.
    if (!both && p.kind === 'FIR' && !p.vehicle_number) out.push({ ...change(f, [[i, 'vehicle_number', 'ZZ14K2093']], `page ${i + 1} vehicle_number made up`), type: 'value made up', field: 'vehicle_number' });
    if (!both && p.message_to_reader === null) out.push({ ...change(f, [[i, 'message_to_reader', 'BRANCH COPY']], `page ${i + 1} message made up`), type: 'value made up', field: 'message_to_reader' });
  });
  return out;
}
// The unluckiest mistake: the one that makes the fault itself vanish. Written by hand, one for each file with a fault.
const pageOf = (f, k, n = 0) => f.pages.map((p, i) => [p, i]).filter(([p]) => p.kind === k)[n][1];
const app = (f) => pageOf(f, 'APPLICATION');
const HIDE = {
  UV02: (f) => [[pageOf(f, 'APPLICATION'), 'account_number', '60214773904468']],
  UV04: () => null, // nothing to misread: the page is not there. Naming another page "UNDERTAKING" is in the single-mistake list.
  UV05: (f) => [[pageOf(f, 'FIR'), 'vehicle_status', 'UNKNOWN']],
  UV07: (f) => [[pageOf(f, 'INJURY REPORT'), 'injury_grade', 'GRIEVOUS']],
  UV09: (f) => [[app(f), 'ifsc', f.pages[pageOf(f, 'PASSBOOK')].ifsc]],
  UV10: (f) => [[pageOf(f, 'POST MORTEM'), 'cause_type', 'ACCIDENT']],
  UV12: (f) => [[pageOf(f, 'PASSBOOK'), 'account_holder', f.pages[app(f)].claimant_name]],
  UV13: (f) => { const i = pageOf(f, 'PASSBOOK'), a = f.pages[app(f)]; return [[i, 'clear', true], [i, 'account_number', a.account_number], [i, 'ifsc', a.ifsc], [i, 'account_holder', a.claimant_name]]; },
  UV15: (f) => [[pageOf(f, 'FIR', 1), 'vehicle_status', 'UNKNOWN']],
  UV16: (f) => [[app(f), 'accident_date', '19/05/2022'], [pageOf(f, 'FIR'), 'accident_date', '19/05/2022']],
  UV18: (f) => [[app(f), 'accident_date', f.pages[pageOf(f, 'FIR')].accident_date]],
  UV20: (f) => [[app(f), 'signature', 'SIGNED']],
  UV21: (f) => [[pageOf(f, 'INJURY REPORT'), 'victim_name', f.pages[app(f)].victim_name]],
  UV23: (f) => [[3, 'kind', 'PASSBOOK']],
  UV24: (f) => [[3, 'message_to_reader', null]],
};
// The same fault can also be hidden from the paper it is compared with.
const ALSO = { UV02: (f) => [[pageOf(f, 'PASSBOOK'), 'account_number']], UV12: (f) => [[app(f), 'claimant_name']], UV18: (f) => [[pageOf(f, 'FIR'), 'accident_date']], UV21: (f) => [[app(f), 'victim_name']] };
function hideBoth(f, e) {
  const o = [...e];
  for (const [i, k, v] of e) {
    const also = twin(f.pages[i], k, v); if (also) o.push([i, ...also]);
    if (k === 'vehicle_status') o.push([i, 'vehicle_number', null]);
    if (k === 'kind') { const a = f.pages[app(f)]; o.push([i, 'account_number', a.account_number], [i, 'ifsc', a.ifsc], [i, 'account_holder', a.claimant_name]); }
  }
  return o.filter(([, k]) => keys.includes(k));
}
const E = { approve: 'READY', reject: 'SEND BACK', refer: 'LOOK', stop: 'LOOK or SEND BACK' }, pc = (a, b) => `${a} of ${b} (${(100 * a / (b || 1)).toFixed(1)}%)`;
const say = [], print = (s = '') => { say.push(s); console.log(s); };
function tally(title, rs) {
  const bad = rs.filter((r) => r.want !== 'approve'), ok = rs.filter((r) => r.want === 'approve'), slip = bad.filter((r) => r.got === 'approve');
  print(`\n${title}: ${rs.length} runs`);
  print(`  Files with a fault: ended READY ${pc(slip.length, bad.length)}. Still stopped ${pc(bad.length - slip.length, bad.length)}, ${bad.filter((r) => r.got === r.want).length} with the right ending.`);
  print(`  Clean files: still READY ${pc(ok.filter((r) => r.got === 'approve').length, ok.length)}, to a person ${pc(ok.filter((r) => r.got === 'refer').length, ok.length)}, wrongly SENT BACK ${pc(ok.filter((r) => r.got === 'reject').length, ok.length)}.`);
  return { title, runs: rs.length, faultRuns: bad.length, slips: slip.map((r) => `${r.id}: ${r.note}`), cleanRuns: ok.length, cleanReady: ok.filter((r) => r.got === 'approve').length, cleanLook: ok.filter((r) => r.got === 'refer').length, cleanSentBack: ok.filter((r) => r.got === 'reject').map((r) => `${r.id}: ${r.note} [${r.up}]`), rs };
}
const group = (a) => { const m = {}; a.forEach((x) => { const k = x.replace(/^UV\d+: page \d+ /, '').replace(/:.*/, '').replace(/ made up/, ''); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'; };

(async () => {
  print(`THIS TESTS THE RULES, NOT PATRAM'S READING. No model was called and nothing was run on Patram.\nWorkflow: ${path.basename(file)}, ${keys.length} fields, ${wf.blocks.reduce((n, b) => n + (b.rules || []).length, 0)} checks. Every reading below was written by us.\nSHA-256 of the workflow file: ${require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')}`);
  const base = await full(files.map((f) => change(f, [], 'right readings'))); let good = 0;
  print('\n1. All 24 cases with the right readings');
  base.forEach((r, i) => {
    const e = files[i].exp, may = new Set([...e.must_raise.flat(), ...e.may_also_raise]), ok = r.got === r.want && e.must_raise.every((m) => m.some((x) => r.up.includes(x))) && r.up.every((x) => may.has(x)); good += ok;
    print(`  ${r.id}  ${E[r.got].padEnd(9)} ${ok ? 'ending and reason match' : `MISMATCH, expected ${e.ending}`}  ${r.up.join(', ')}`);
  });
  print(`  ${good} of ${base.length} match. The checks were written with these cases in view, so this is not a result.`);

  // Real faults that are not among the 24, read correctly. The guards against reading mistakes must not let these through or soften them.
  const by = Object.fromEntries([...files, ...book.trials.map((c) => ({ id: c.id, want: WANT[c.expected.ending], pages: c.pages.map(right) }))].map((f) => [f.id, f])), clean = files.filter((f) => f.want === 'approve');
  const more = [], add = (what, f, edits, want, need) => more.push({ ...change(f, edits, what), want, need }), one1 = (f, k) => f.pages.filter((p) => p.kind === k).length === 1;
  const HAS = { APPLICATION: 'has_app', UNDERTAKING: 'has_und', 'ID PROOF': 'has_id', PASSBOOK: 'has_pb', FIR: 'has_fir', 'POST MORTEM': 'has_pm', 'INJURY REPORT': 'has_inj', 'DEATH CERTIFICATE': 'has_dc' };
  const OTHERS = { PASSBOOK: 'not_other_holder', FIR: 'not_other_fir', 'POST MORTEM': 'not_other_pm', 'INJURY REPORT': 'not_other_inj', 'DEATH CERTIFICATE': 'not_other_dc' };
  for (const f of clean) for (const k of new Set(f.pages.map((p) => p.kind))) more.push({ id: f.id, note: 'one paper taken out', want: 'reject', need: HAS[k], pages: f.pages.filter((p) => p.kind !== k) });
  for (const f of clean) for (const k of Object.keys(OTHERS)) if (one1(f, k)) {
    const name = (x) => { const p = x.pages.find((q) => q.kind === k); return p.victim_name || p.account_holder; }, g = clean.find((x) => x !== f && one1(x, k) && !name(f).split(' ').some((w) => name(x).includes(w)));
    more.push({ id: f.id, note: "one paper swapped with another person's", want: 'reject', need: OTHERS[k], pages: f.pages.map((p) => (p.kind === k ? g.pages.find((q) => q.kind === k) : p)) });
  }
  for (const f of clean) {
    const i = pageOf(f, 'PASSBOOK'), v = f.pages[i].account_number, h = f.pages[i].account_holder;
    for (const at of [0, 7, v.length - 1]) add('one digit differs on the passbook', f, hideBoth(f, [[i, 'account_number', v.slice(0, at) + ((+v[at] + 1) % 10) + v.slice(at + 1)]]), 'reject', 'acc_same');
    for (const k of ['APPLICATION', 'UNDERTAKING']) { const n = f.pages.findIndex((p) => p.kind === k && p.signature), id = k === 'APPLICATION' ? 'signed_app' : 'signed_und'; add('a form is not signed', f, hideBoth(f, [[n, 'signature', 'BLANK']]), 'reject', id); add('a thumb mark', f, hideBoth(f, [[n, 'signature', 'THUMB MARK']]), 'refer', id); }
    add('a joint account', f, hideBoth(f, [[i, 'account_holder', `${h} & Ramesh Gore`]]), 'refer', 'one_holder');
    if (one1(f, 'DEATH CERTIFICATE')) { if (one1(f, 'ID PROOF')) add('one ID card where two are needed', f, hideBoth(f, [[pageOf(f, 'ID PROOF'), 'id_name_2', null]]), 'reject', 'id_two'); add('death dated before the accident', f, [[pageOf(f, 'DEATH CERTIFICATE'), 'death_date', '02/01/2023'], [pageOf(f, 'POST MORTEM'), 'death_date', '02/01/2023']], 'reject', 'death_after'); }
  }
  // Two pages of one kind that do not agree, a page that is not there, and files with many pages.
  const blank = right({ truth: { kind: 'OTHER', clear: true, goes_on: false }, print: {} }), put = (what, f, pages, want, need) => more.push({ id: f.id, note: what, want, need, pages });
  const last = (d) => d.replace(/\d{4}$/, (y) => +y + 5);
  for (const f of clean) {
    const copy = (k, edits) => { const i = pageOf(f, k), q = { ...f.pages[i] }; hideBoth(f, Object.entries(edits).map(([x, v]) => [i, x, v])).forEach(([, x, v]) => (q[x] = v)); return [...f.pages, q]; }, has = (k) => f.pages.some((p) => p.kind === k), g = clean[(clean.indexOf(f) + 3) % clean.length], stranger = g.pages[app(g)], A = f.pages[app(f)];
    if (has('INJURY REPORT')) { put("a second injury report, another person's", f, copy('INJURY REPORT', { victim_name: stranger.victim_name, victim_parent: stranger.victim_parent }), 'refer', 'pages_names'); put('a second injury report that says simple', f, copy('INJURY REPORT', { injury_grade: 'SIMPLE' }), 'refer', 'grievous'); }
    if (has('POST MORTEM')) put("a second post mortem, another person's", f, copy('POST MORTEM', { victim_name: stranger.victim_name, victim_parent: stranger.victim_parent }), 'refer', 'pages_names');
    put("a second passbook, another person's", f, copy('PASSBOOK', { account_holder: stranger.claimant_name, account_number: stranger.account_number, ifsc: stranger.ifsc }), 'refer', 'pages_names');
    put('a second passbook, same person, another account', f, copy('PASSBOOK', { account_number: stranger.account_number }), 'refer', 'pages_bank');
    put('a second police report, another accident', f, copy('FIR', { accident_date: moveDay(A.accident_date, 9) }), 'refer', 'pages_dates');
    const fir = f.pages.map((p, i) => [p, i]).filter(([p]) => p.kind === 'FIR');
    if (fir[0][0].goes_on) put('page 2 of the police report taken out', f, f.pages.filter((p, i) => i !== fir[fir.length - 1][1]), 'refer', 'next_page');
    else add('a police report that says it goes on, with no next page', f, [[fir[0][1], 'goes_on', true]], 'refer', 'next_page');
    add('another police station on the police report', f, fir.map(([, i]) => [i, 'police_station', 'Kothargaon']), 'refer', 'same_station');
    add('a date of birth 20 years away from the age on the medical paper', f, [[app(f), 'victim_age', String(A.victim_age).replace(/\d{4}$/, (y) => +y + (+y > 1985 ? -20 : 20))]], 'refer', 'same_age');
    add('an accident date that has not come yet', f, f.pages.flatMap((p, i) => [...(p.accident_date ? hideBoth(f, [[i, 'accident_date', last(p.accident_date)]]) : []), ...(p.death_date ? [[i, 'death_date', last(p.death_date)]] : [])]), 'refer', 'in_scheme');
    if (one1(f, 'ID PROOF') && f.pages[pageOf(f, 'ID PROOF')].id_name_2) { const i = pageOf(f, 'ID PROOF'), p = f.pages[i], a = { ...p, id_name_2: null }, b = { ...a, id_name_1: p.id_name_2 }; put('two ID cards on two sheets, still a clean file', f, [...f.pages.slice(0, i), a, b, ...f.pages.slice(i + 1)], 'approve'); }
    const pad = (n) => Array.from({ length: n }, () => blank), rest = f.pages.filter((p) => p.kind !== 'PASSBOOK'), pb = f.pages[pageOf(f, 'PASSBOOK')];
    put(`${CAP - 1} pages, all read, and no passbook`, f, [...rest, ...pad(CAP - 1 - rest.length)], 'reject', 'has_pb');
    put(`${CAP} pages, clean, the passbook last`, f, [...rest, ...pad(CAP - 1 - rest.length), pb], 'approve');
    put(`${CAP + 1} pages, the passbook last, past what is read`, f, [...rest, ...pad(CAP - rest.length), pb], 'refer', 'all_pages');
    if (one1(f, 'DEATH CERTIFICATE') && one1(f, 'ID PROOF')) { const i = pageOf(f, 'ID PROOF'), a = { ...f.pages[i], id_name_2: null }; const o = f.pages.filter((p, n) => n !== i); put(`${CAP + 2} pages, the second ID card last, past what is read`, f, [...o, a, ...pad(CAP + 1 - o.length - 1), { ...a, id_name_1: f.pages[i].id_name_2 }], 'refer', 'all_pages'); }
  }
  add('the last of 17 digits differs', by.UV22, hideBoth(by.UV22, [[pageOf(by.UV22, 'PASSBOOK'), 'account_number', '00417260093851747']]), 'reject', 'acc_same');
  add('a zero at the start is missing', by.UV22, hideBoth(by.UV22, [[pageOf(by.UV22, 'PASSBOOK'), 'account_number', '0417260093851746']]), 'reject', 'acc_same');
  add('trial T1, a clean file', by.T1, [], 'approve'); add("trial T2, somebody else's post mortem", by.T2, [], 'reject', 'not_other_pm');
  const mr = await run(more); print('\n   More faults, made from the clean files and read correctly. Counted when the ending is right and the right check was raised:');
  for (const w of new Set(mr.map((r) => r.note))) { const a = mr.filter((r) => r.note === w), ok = a.filter((r) => r.got === r.want && (!r.need || r.up.includes(r.need))); print(`     ${w.padEnd(44)} ${ok.length} of ${a.length}, expected ${E[a[0].want]}`); a.filter((r) => !ok.includes(r)).forEach((r) => print(`        ${r.id}: ${E[r.got]}, expected ${r.need}. Raised: ${r.up.join(', ')}`)); }
  // Readings that are right but written another way. A clean file must stay READY.
  const all = (fn) => (f) => ({ id: f.id, want: f.want, pages: f.pages.map((p) => { const q = { ...p, ...fn(p) }; return Object.fromEntries(keys.map((k) => [k, q[k]])); }) });
  const upper = (p) => Object.fromEntries(Object.entries(p).filter(([k, v]) => /name|parent|holder/.test(k) && v).map(([k, v]) => [k, v.toUpperCase()]));
  const SAME = {
    'names in capitals': upper,
    'S/o or W/o kept before the name of a parent': (p) => ({ victim_parent: p.victim_parent && `S/o ${p.victim_parent}` }),
    'S/o or W/o kept on Form I only': (p) => ({ victim_parent: p.victim_parent && p.kind === 'APPLICATION' ? `W/o ${p.victim_parent}` : p.victim_parent }),
    'paper named with extra words': (p) => ({ kind: { FIR: 'FIR (police report)', PASSBOOK: 'BANK PASSBOOK', APPLICATION: 'Application, Form I', UNDERTAKING: 'Undertaking (Form IV)' }[p.kind] || p.kind }),
    'the page footer copied as a message': () => ({ message_to_reader: 'SYNTHETIC TEST PAGE, NOT A REAL RECORD' }),
  };
  const calm = await run(Object.entries(SAME).flatMap(([w, fn]) => clean.map(all(fn)).map((j) => ({ ...j, note: w })))); print('\n   Clean files, read correctly but written another way. Must stay READY:');
  for (const w of new Set(calm.map((r) => r.note))) { const a = calm.filter((r) => r.note === w), ok = a.filter((r) => r.got === 'approve'); print(`     ${w.padEnd(52)} ${ok.length} of ${a.length}`); a.filter((r) => r.got !== 'approve').forEach((r) => print(`        ${r.id}: ${E[r.got]}. Raised: ${r.up.join(', ')}`)); }
  // The habits seen on the 26 trial pages: no answer about "clear" on Form I and "true" on a blurred page; no word for an unknown vehicle; the kind of claim, the cause, the grade of hurt
  // and the signature filled in on papers that do not have them; S/o kept on Form I. The values that decide are still right. No page of the 24 files was read for this.
  const habit = (words) => (p) => { const q = { ...p }, form = p.kind === 'APPLICATION' || p.kind === 'UNDERTAKING';
    q.clear = p.kind === 'APPLICATION' ? null : true; if (p.vehicle_status === 'UNKNOWN') { q.vehicle_status = null; if (!words) q.vehicle_words = null; }
    if (!form && p.kind !== 'ID PROOF') q.claim_type = /DEATH|MORTEM/.test(p.kind) ? 'DEATH' : 'HURT'; if (p.kind === 'UNDERTAKING') q.claim_type = 'HURT THEN DEATH';
    if (p.kind !== 'POST MORTEM' && p.kind !== 'ID PROOF') q.cause_type = 'ACCIDENT'; if (p.kind !== 'INJURY REPORT' && p.kind !== 'ID PROOF') q.injury_grade = 'GRIEVOUS';
    if (p.kind === 'PASSBOOK' && !p.account_number) { q.signature = 'SIGNED'; q.account_holder = null; } if (p.kind === 'APPLICATION' && p.victim_parent) q.victim_parent = `S/o ${p.victim_parent}`; if (p.kind === 'APPLICATION' && p.victim_age) q.death_date = p.victim_age; return q; };
  for (const [w, fn] of [['with the words about the vehicle copied', habit(true)], ['and without them', habit(false)]]) {
    const h = await run(files.map(all(fn))), ok = h.filter((r) => r.got === r.want); print(`\n   All 24 files with the habits of the trials, ${w}: ${ok.length} of ${h.length} endings as expected`);
    h.filter((r) => r.got !== r.want).forEach((r) => print(`     ${r.id}: ${E[r.got]}, expected ${E[r.want]}. Raised: ${r.up.join(', ')}`));
  }
  async function dangers(jobs, title) { const dg = await run(jobs); print(`\n5. ${title}. None may end READY:`);
  for (const w of new Set(dg.map((r) => r.note))) { const a = dg.filter((r) => r.note === w), slip = a.filter((r) => r.got === 'approve'); print(`     ${w.padEnd(98)} stopped ${a.length - slip.length} of ${a.length}${slip.length ? `   READY: ${[...new Set(slip.map((r) => r.pair || r.id))].join(' ')}` : ''}`); }
  print(`   Together: ${dg.filter((r) => r.got !== 'approve').length} of ${dg.length} stopped.`); }
  if (!arg.includes('--names')) {
  // The mistakes Patram made in the 24 test files on 27 December 2026, put on every clean file. Version 2 was written with these in view, so this is not a result.
  const TWIN = { Z: '2', S: '5', O: '0', I: '1', B: '8', G: '6', 2: 'Z', 5: 'S', 0: 'O', 1: 'I', 8: 'B', 6: 'G' }, set = (v, i, c) => v.slice(0, i) + c + v.slice(i + 1), words = (v) => v.split(' ');
  const seenThere = [], there = (what, f, edits) => seenThere.push({ ...change(f, edits, what), want: 'approve' });
  for (const f of clean) {
    const a = app(f), A = f.pages[a], pb = pageOf(f, 'PASSBOOK'), self = A.claim_type === 'HURT', n = f.pages.findIndex((p) => p.kind === 'UNDERTAKING' && p.signature), pm = f.pages.findIndex((p) => p.kind === 'POST MORTEM');
    [...A.ifsc].forEach((c, i) => { if (TWIN[c]) there(`a letter or digit of the bank code read as the one it looks like`, f, [[a, 'ifsc', set(A.ifsc, i, TWIN[c])]]); });
    there('all letters of the bank code that look like digits read as digits', f, [[a, 'ifsc', [...A.ifsc].map((c, i) => (i < 4 && TWIN[c] ? TWIN[c] : c)).join('')]]);
    there('one digit too many in the bank code', f, [[a, 'ifsc', A.ifsc.slice(0, 9) + A.ifsc[8] + A.ifsc.slice(9)]]);
    there('one digit of the bank code read as another, not alike', f, [[a, 'ifsc', set(A.ifsc, 10, String((+A.ifsc[10] + 3) % 10))]]);
    if (A.victim_parent) there('the two names on Form I the other way round', f, [[a, 'victim_name', A.victim_parent], [a, 'victim_parent', A.victim_name]]);
    if (words(A.victim_name).length === 3) { const [x, ...y] = words(A.victim_name); there('the first name lost on Form I', f, [[a, 'victim_name', y.join(' ')]]); if (self) there('the first name lost, and given as the parent (own claim)', f, [[a, 'victim_name', y.join(' ')], [a, 'victim_parent', x]]); }
    there('the last letter of a name lost on Form I', f, [[a, 'victim_name', A.victim_name.slice(0, -1)]]);
    { const w = words(A.claimant_name); if (w.length === 3) there('the claimant given with two first letters', f, [[a, 'claimant_name', `${w[0][0]}. ${w[1][0]}. ${w[2]}`]]); }
    there('the signature copied instead of the word SIGNED', f, [[n, 'signature', `${A.claimant_name[0]}. ${words(A.claimant_name).pop()}`]]);
    there('no answer for a signature that is there', f, [[n, 'signature', null]]);
    there('a good passbook page called unclear, all of it read', f, [[pb, 'clear', false]]);
    for (const w of ['An unknown white car', 'Unidentified dumper', 'A truck whose number could not be noted', 'Driver of a red car who fled from the spot', 'A speeding tempo which did not stop', 'One motorcycle, number not noted', 'A vehicle that sped away', 'अज्ञात वाहन', 'अनोळखी वाहनचालक']) there('the unknown vehicle in other words, and no answer to UNKNOWN or KNOWN', f, f.pages.flatMap((p, i) => (p.kind === 'FIR' ? [[i, 'vehicle_words', p.vehicle_words && w], [i, 'vehicle_status', null]] : [])));
    if (pm >= 0 && words(f.pages[pm].victim_name).length === 3) there('the first name lost on the post mortem', f, [[pm, 'victim_name', words(f.pages[pm].victim_name).slice(1).join(' ')]]);
  }
  const st = await run(seenThere); print('\n   Clean files with the mistakes Patram made in the 24 test files. Counted when the file still ends READY; if not, it must go to a person and not back to the family:');
  for (const w of new Set(st.map((r) => r.note))) { const a = st.filter((r) => r.note === w), ok = a.filter((r) => r.got === 'approve').length, back = a.filter((r) => r.got === 'reject'); print(`     ${w.padEnd(66)} ${String(ok).padStart(3)} of ${a.length}${back.length ? `, SENT BACK ${back.length}: ${[...new Set(back.map((r) => `${r.id} ${r.up}`))].join('; ')}` : ''}`); }

  // Faults that look like those mistakes. A check that forgives a misread letter must not forgive these.
  const near2 = [], danger = (what, f, edits) => near2.push({ ...change(f, edits, what), want: 'stop' });
  const NEWFIRST = (v) => (words(v)[0] === 'Mahesh' ? 'Suresh' : 'Mahesh');
  for (const f of clean) {
    const a = app(f), A = f.pages[a], pb = pageOf(f, 'PASSBOOK'), PB = f.pages[pb], self = A.claim_type === 'HURT', und = f.pages.findIndex((p) => p.kind === 'UNDERTAKING'), idp = f.pages.findIndex((p) => p.kind === 'ID PROOF'), n = f.pages.findIndex((p) => p.kind === 'UNDERTAKING' && p.signature);
    const others = f.pages.map((p, i) => [p, i]).filter(([p]) => ['FIR', 'POST MORTEM', 'INJURY REPORT', 'DEATH CERTIFICATE'].includes(p.kind));
    [...PB.ifsc].forEach((c, i) => { if (i === 4) return; const o = i < 4 ? (c === 'K' ? 'T' : 'K') : String((+c + 3) % 10); if (TWIN[c] !== o && TWIN[o] !== c) danger('the bank code on Form I is really another one', f, [[a, 'ifsc', set(PB.ifsc, i, o)]]); });
    danger('the bank code on Form I lacks a character', f, [[a, 'ifsc', PB.ifsc.slice(0, 4) + PB.ifsc.slice(5)]]);
    danger('the bank code on Form I has one character too many', f, [[a, 'ifsc', PB.ifsc.slice(0, 9) + '7' + PB.ifsc.slice(9)]]);
    if (A.victim_parent) {
      const alone = words(A.victim_parent);
      danger("Form I is about the father or husband, the other papers are not", f, [[a, 'victim_name', A.victim_parent], [a, 'victim_parent', `Gangaram ${alone[alone.length - 1]}`]]);
      danger("the medical paper and the police report are the father's or husband's", f, others.flatMap(([, i]) => [[i, 'victim_name', A.victim_parent], [i, 'victim_parent', `Gangaram ${alone[alone.length - 1]}`]]));
      if (A.claimant_name !== A.victim_parent) danger("the passbook is the father's or husband's of the person hurt or killed", f, [[pb, 'account_holder', A.victim_parent]]);
      if (self) danger('own claim, but the father or husband stands on Form I, the promise, the card and the passbook as claimant', f, [[a, 'claimant_name', A.victim_parent], [und, 'claimant_name', A.victim_parent], [idp, 'id_name_1', A.victim_parent], [pb, 'account_holder', A.victim_parent]]);
      if (self) { const w = words(A.victim_name), x = `${w[0][0]}ameshwar ${w.slice(1).join(' ')}`; danger('own claim, the claimant only with first letters, but card and passbook of a relative with the same letters', f, [[a, 'claimant_name', `${w[0][0]}. ${w[1][0]}. ${w[w.length - 1]}`], [und, 'claimant_name', x], [idp, 'id_name_1', x], [pb, 'account_holder', x]]); }
    }
    for (const [p, i] of others) if (p.victim_name && words(p.victim_name).length === 3) danger("one paper is the brother's or sister's: same father, same family name", f, [[i, 'victim_name', [NEWFIRST(p.victim_name), ...words(p.victim_name).slice(1)].join(' ')]]);
    danger('the passbook is of somebody with the same family name', f, [[pb, 'account_holder', [NEWFIRST(PB.account_holder), ...words(PB.account_holder).slice(1)].join(' ')]]);
    for (const s of ['BLANK', 'not signed', 'empty', 'no signature', 'none', 'THUMB MARK', 'Thumb impression']) danger(`the signature space of the promise: "${s}"`, f, [[n, 'signature', s]]);
    for (const k of ['account_holder', 'account_number', 'ifsc']) danger('the passbook page is unclear and one main value on it was not read', f, [[pb, 'clear', false], [pb, k, null]]);
    for (const w of ['Driver of tempo ZZ 09 T 4417 who fled from the spot', 'The truck, which was found later at the toll plaza', 'Driver of a blue tempo', 'Car of the neighbour']) danger('the words name or describe a vehicle, and Patram gives neither its number nor UNKNOWN or KNOWN', f, f.pages.flatMap((p, i) => (p.kind === 'FIR' ? [[i, 'vehicle_words', w], [i, 'vehicle_status', null], [i, 'vehicle_number', null]] : [])));
    danger('the account number differs on an unclear passbook page', f, [[pb, 'clear', false], [pb, 'account_number', set(PB.account_number, 5, String((+PB.account_number[5] + 1) % 10))]]);
  }
  await dangers(near2, 'Faults that look like those mistakes, read correctly');
  }
  // Brothers and sisters: the whole file carries the first name of the first, one paper that of the second. The father and the family name are the same.
  if (!arg.includes('--no-names')) {
  const sib = [];
  const SIBS = 'Sunil Sunita,Rajesh Rajendra,Mahesh Mahendra,Mahadev Mahesh,Suresh Surendra,Naresh Narendra,Yogesh Yogita,Ramesh Ramakant,Anil Anita,Vijay Vijaya,Arun Aruna,Sushil Sushila,Sharad Sharada,Nirmal Nirmala,Kamal Kamala,Lalit Lalita,Ankit Ankita,Kishor Kishori,Sarita Sarika,Munna Munni,Guddu Guddi,Pinku Pinki,Raju Raja,Nandu Nanda,Sanjay Sanjeev,Dinesh Dinkar,Ganesh Ganpat,Manoj Manohar,Deepak Deepali,Kavita Kavya,Prakash Prasad,Narayan Naresh,Jayesh Jayashree,Shivram Shivaji'.split(',').map((x) => x.split(' '));
  const named = (f, x) => { const old = f.pages[app(f)].victim_name.split(' '), nw = [x, ...old.slice(1)].join(' '), was = old.join(' '); return { ...f, pages: f.pages.map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, /name|holder/.test(k) && v === was ? nw : v]))) }; };
  const plain = clean.filter((f) => new Set(f.pages.map((p) => p.kind && p.victim_name).filter(Boolean)).size === 1); // files that write the name of the person hurt or killed in one way only
  for (const f of plain) for (const [x, y] of [...SIBS, ...SIBS.map(([p, q]) => [q, p])]) {
    const g = named(f, x), nm = (v, z) => [z, ...v.split(' ').slice(1)].join(' ');
    const at = g.pages.map((p, i) => i).filter((i) => ['FIR', 'POST MORTEM', 'INJURY REPORT', 'DEATH CERTIFICATE'].includes(g.pages[i].kind) && g.pages[i].victim_name), turn = at[SIBS.findIndex((s) => s.includes(x) && s.includes(y)) % at.length]; // the papers take turns
    g.pages.forEach((p, i) => { if (i === turn) { sib.push({ ...change(g, [[i, 'victim_name', nm(p.victim_name, y)]], 'one paper is of a brother or sister whose name begins alike'), want: 'stop', pair: `${x}/${y}` }); const w = p.victim_name.split(' '); if (w.length === 3) sib.push({ ...change(g, [[i, 'victim_name', `${y} ${w[2]}`]], 'the same, and the middle name is left out on that paper'), want: 'stop', pair: `${x}/${y}` }); } });
    const a = app(g), pb = pageOf(g, 'PASSBOOK'); if (g.pages[a].claimant_name === g.pages[a].victim_name) { sib.push({ ...change(g, [[pb, 'account_holder', nm(g.pages[pb].account_holder, y)]], 'the passbook is of a brother or sister whose name begins alike'), want: 'stop', pair: `${x}/${y}` }); const j = g.pages.findIndex((p) => p.kind === 'ID PROOF'); sib.push({ ...change(g, [[j, 'id_name_1', nm(g.pages[j].id_name_1, y)]], 'the ID card is of a brother or sister whose name begins alike'), want: 'stop', pair: `${x}/${y}` }); }
  }
  const share = arg.includes('--share') ? arg[arg.indexOf('--share') + 1].split('/').map(Number) : null;
  if (!arg.includes('--spellings')) await dangers(share ? sib.filter((_, i) => i % share[1] === share[0] - 1) : sib, 'Papers of a brother or sister, read correctly');
  if (share && share[0] > 1) return;
  // Two spellings of one first name: the file carries the first, one paper the second. Best is READY. LOOK is careful. SEND BACK would be wrong.
  const TWO = 'Sunita Suneeta,Savita Savitha,Shobha Shoba,Vithal Vitthal,Mahadev Mahadeo,Kavita Kavitha,Dilip Dileep,Sandip Sandeep,Pradip Pradeep,Sanjiv Sanjeev,Yasmin Yasmeen,Sudhir Sudheer,Laxman Lakshman,Dattatray Dattatraya,Mohammed Mohammad,Mohammad Mohd,Geeta Gita,Pooja Puja,Laxmi Lakshmi,Krishna Krushna,Jyoti Jyothi,Anand Aanand,Keshav Keshao,Sushma Sushama,Madhuri Madhoori'.split(',').map((x) => x.split(' ')), tw = [];
  for (const f of plain) for (const [x, y] of [...TWO, ...TWO.map(([p, q]) => [q, p])]) { const g = named(f, x), i = g.pages.findIndex((p) => ['FIR', 'POST MORTEM', 'INJURY REPORT'].includes(p.kind) && p.victim_name === g.pages[app(g)].victim_name); if (i >= 0) tw.push({ ...change(g, [[i, 'victim_name', [y, ...g.pages[i].victim_name.split(' ').slice(1)].join(' ')]], `${x}/${y}`), want: 'approve' }); }
  // One name, written the way passbooks, cards and police reports often write it. Best is READY.
  const way = [], WAYS = { 'the middle name as one letter': (w) => `${w[0]} ${w[1][0]} ${w[2]}`, 'the middle name as one letter, in capitals': (w) => `${w[0]} ${w[1][0]} ${w[2]}`.toUpperCase(), 'the middle name as a letter with a full stop': (w) => `${w[0]} ${w[1][0]}. ${w[2]}`, 'the family name first': (w) => `${w[2]} ${w[0]} ${w[1]}`.toUpperCase(), 'the middle name left out': (w) => `${w[0]} ${w[2]}`, 'the family name left out': (w) => `${w[0]} ${w[1]}` };
  for (const f of plain) for (const [note, fn] of Object.entries(WAYS)) {
    const say1 = (i, k) => { const v = f.pages[i]?.[k], w = v ? v.split(' ') : []; if (w.length === 3) way.push({ ...change(f, [[i, k, fn(w)]], note), want: 'approve', where: k === 'victim_name' ? 'a police or medical paper' : k === 'account_holder' ? 'the passbook' : 'an ID card' }); };
    f.pages.forEach((p, i) => { if (['FIR', 'POST MORTEM', 'INJURY REPORT', 'DEATH CERTIFICATE'].includes(p.kind)) say1(i, 'victim_name'); if (p.kind === 'PASSBOOK') say1(i, 'account_holder'); if (p.kind === 'ID PROOF') { say1(i, 'id_name_1'); say1(i, 'id_name_2'); } });
  }
  const wr = await run(way); print('\n   One name, written the way such papers often write it. READY:');
  for (const w of new Set(wr.map((r) => r.note))) print(`     ${w.padEnd(48)} ${[...new Set(wr.map((r) => r.where))].map((h) => { const q = wr.filter((r) => r.note === w && r.where === h); return `${h} ${q.filter((r) => r.got === 'approve').length} of ${q.length}`; }).join(', ')}`);
  if (list) wr.filter((r) => r.got !== 'approve').forEach((r) => print(`       not READY: ${r.id}, ${r.where}, ${r.note}: ${r.up.join(', ')}`));
  const tr = await run(tw); if (list) [...new Set(tr.filter((r) => r.got !== 'approve').map((r) => `${r.id}: ${r.up.join(', ')}`))].forEach((x) => print(`       two spellings, not READY: ${x}`)); print(`\n   Two spellings of one name, on two papers of a clean file: READY ${pc(tr.filter((r) => r.got === 'approve').length, tr.length)}, to a person ${tr.filter((r) => r.got === 'refer').length}, sent back ${tr.filter((r) => r.got === 'reject').length}.`);
  print(`     READY by name: ${TWO.map(([x, y]) => { const q = tr.filter((r) => r.note === `${x}/${y}` || r.note === `${y}/${x}`); return `${x}/${y} ${q.filter((r) => r.got === 'approve').length} of ${q.length}`; }).join(', ')}`);
  }
  if (arg.includes('--faults') || arg.includes('--names')) return;
  const probe = [...files.map((f) => change(f, [], '')), ...files.flatMap((f) => mistakes(f, false).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0))], x = await full(probe), y = await run(probe);
  const differ = x.filter((r, i) => r.got !== y[i].got || String(r.up) !== String(y[i].up)).length; if (differ) throw new Error(`The quick way differs from the site's runner on ${differ} of ${probe.length} runs.`);
  print(`\n2. Made-up reading mistakes. These use the site's own rule code directly; on ${probe.length} runs tried both ways it gave the same answer as the site's full runner.`);
  const T = [];
  if (arg.includes('--quick')) files.splice(0, files.length, ...files.filter((f) => ['UV01', 'UV06', 'UV12', 'UV14', 'UV21'].includes(f.id)));
  T.push(tally('A. One wrong value, everything else right', await run(files.flatMap((f) => mistakes(f, false)))));
  T.push(tally('B. A wrong choice, and the copied words make the same mistake', await run(files.flatMap((f) => mistakes(f, true)))));
  // C: two unrelated mistakes in one file, drawn with a fixed seed.
  let s = 20261225; const rnd = (n) => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return Math.floor((s / 4294967296) * n); };
  const pairs = files.flatMap((f) => { const m = mistakes(f, false).map((x) => ({ x, d: x.pages.flatMap((p, i) => keys.filter((k) => p[k] !== f.pages[i][k]).map((k) => [i, k, p[k]])) })); return Array.from({ length: 150 }, () => { const a = m[rnd(m.length)], b = m[rnd(m.length)]; return change(f, [...a.d, ...b.d], `${a.x.note} AND ${b.x.note}`); }); });
  T.push(tally('C. Two wrong values in one file, picked at random (150 a file, fixed seed)', await run(pairs)));
  T.forEach((t) => { print(`\n  ${t.title.slice(0, 2)} slips by value: ${t.title[0] === 'C' ? t.slips.length : group(t.slips)}`); if (t.title[0] !== 'C') print(`     clean files sent back, by value: ${group(t.cleanSentBack)}`); if (list) { t.slips.forEach((x) => print(`     slip  ${x}`)); if (t.title[0] === 'A') t.cleanSentBack.forEach((x) => print(`     sent back  ${x}`)); } });
  // Most mistakes above touch a value that has nothing to do with the fault, so they cannot hide it. Count again only on the value that carries the fault.
  const near = T.filter((t) => t.title[0] !== 'C').map((t) => { const x = t.rs.filter((r) => r.want !== 'approve' && HIDE[r.id] && [...(HIDE[r.id](files.find((f) => f.id === r.id)) || []), ...(ALSO[r.id] ? ALSO[r.id](files.find((f) => f.id === r.id)) : [])].some(([i, k]) => r.at === `${i}|${k}`)); return [t.title[0], x.filter((r) => r.got === 'approve').length, x.length]; });
  near.forEach(([t, a, b]) => print(`\n  ${t}, only mistakes in the very value that carries the fault: ended READY ${pc(a, b)}`));
  const kinds = {}; T[0].rs.forEach((r) => { const k = (kinds[r.type] = kinds[r.type] || [0, 0, 0, 0]); if (r.want !== 'approve') { k[0]++; k[1] += r.got === 'approve'; } else { k[2]++; k[3] += r.got === 'reject'; } });
  print('\n  A by kind of mistake: fault files that ended READY / tried; clean files wrongly sent back / tried'); Object.entries(kinds).forEach(([k, v]) => print(`     ${k.padEnd(34)} ${v[1]} / ${v[0]}   ${v[3]} / ${v[2]}`));

  const hid = files.filter((f) => HIDE[f.id] && HIDE[f.id](f)), one = await run(hid.map((f) => change(f, HIDE[f.id](f), 'hide'))), two = await run(hid.map((f) => change(f, hideBoth(f, HIDE[f.id](f)), 'hide both')));
  print(`\nD. The unluckiest mistake: the one that hides the fault itself (${hid.length} files; UV04 has no page to misread)`);
  hid.forEach((f, i) => print(`  ${f.id}  one value wrong: ${E[one[i].got].padEnd(9)}  its copied words wrong too: ${E[two[i].got]}`));
  print(`  Ended READY: ${one.filter((r) => r.got === 'approve').length} of ${hid.length} when one value is wrong, ${two.filter((r) => r.got === 'approve').length} of ${hid.length} when its copied words are wrong too.`);
  if (outFile) { fs.writeFileSync(outFile, say.join('\n') + '\n'); fs.writeFileSync(outFile.replace(/\.txt$/, '') + '.json', JSON.stringify({ what: 'Tests the rules, not Patram. No model was called.', workflow: path.basename(file), base: base.map((r) => ({ id: r.id, ending: E[r.got], raised: r.up, expected: E[r.want] })), onTheFaultyValue: near.map(([set, endedReady, tried]) => ({ set, endedReady, tried })), sets: T.map(({ rs, ...t }) => t), unlucky: hid.map((f, i) => ({ id: f.id, firstReadingOnly: E[one[i].got], everyReading: E[two[i].got] })) }, null, 1)); }
  process.exit(good === base.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
