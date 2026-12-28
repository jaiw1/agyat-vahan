// Puts readings that Patram really gave (the batch JSON files in results/downloads) through the checks of a workflow, offline.
// The model is not asked again: this shows what other CHECKS would have said about the SAME readings.
//   node replay.js <workflow.json> <downloads folder or file...> [--quiet]
// First use: with the workflow that made the readings. Then every ending and every raised check must come out as on the site.
'use strict';
const fs = require('fs'), path = require('path');
if (!process.execArgv.includes('--expose-internals')) process.exit(require('child_process').spawnSync(process.execPath, ['--expose-internals', __filename, ...process.argv.slice(2)], { stdio: 'inherit' }).status);
const { load } = require('./site'), { check } = require('./engine'), site = load();
const arg = process.argv.slice(2).filter((a) => !a.startsWith('--')), quiet = process.argv.includes('--quiet');
const got = check(site, JSON.parse(fs.readFileSync(arg[0], 'utf8'))); if (!got.workflow || got.runProblems.length) { console.log(got); process.exit(1); }
const rules = site.rulesFor(got.workflow.blocks, new Set());
const root = path.join(__dirname, '..'), read = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const book = read(path.join(root, 'cases/cases.json')), WANT = { READY: 'approve', 'SEND BACK': 'reject', LOOK: 'refer' }, SAY = { approve: 'READY', reject: 'SEND BACK', refer: 'LOOK' };
const truth = Object.fromEntries([...book.cases, ...(fs.existsSync(path.join(root, 'second-set/cases.json')) ? read(path.join(root, 'second-set/cases.json')).cases : [])].map((c) => [c.id, c]));
const files = arg.slice(1).flatMap((p) => fs.statSync(p).isDirectory() ? fs.readdirSync(p).filter((f) => /^(batch|fresh).*\.json$/.test(f)).sort().map((f) => path.join(p, f)) : [p]);
let same = 0, all = 0, right = 0, both = 0; const by = { clean: [0, 0, 0], problem: [0, 0, 0, 0] };
for (const f of files) for (const x of read(f)) {
  const id = x.file.replace(/\.pdf$/i, '').toUpperCase(), c = truth[id];
  const facts = { sp: x.facts.sp, fe: x.facts.fe }, d = site.quickDecide ? null : null;
  const r = decide(facts, new Date(x.log.startedAt));
  const up = r.rules.filter((q) => q.status !== 'pass').map((q) => q.id).sort(), was = x.decision.rules.filter((q) => q.status !== 'pass').map((q) => q.id).sort();
  const equal = r.outcome.status === x.decision.outcome.status && JSON.stringify(up) === JSON.stringify(was);
  all++; if (equal) same++;
  let mark = '';
  if (c) {
    const want = c.expected.ending, end = SAY[r.outcome.status], must = c.expected.must_raise || [], may = c.expected.may_also_raise || [], flat = must.flat();
    const named = must.every((m) => (Array.isArray(m) ? m : [m]).some((q) => up.includes(q))), extra = up.filter((q) => !flat.includes(q) && !may.includes(q));
    if (end === want) { right++; if (named && !extra.length) both++; }
    if (c.family === 'clean') { by.clean[0]++; if (end !== 'READY') by.clean[1]++; if (end === 'SEND BACK') by.clean[2]++; }
    else { by.problem[0]++; if (end !== 'READY') by.problem[1]++; if (named) by.problem[2]++; if (end === want) by.problem[3]++; }
    mark = `${c.family.padEnd(8)}want ${want.padEnd(10)}got ${end.padEnd(10)}${end === want ? 'right' : 'WRONG'}${c.family === 'problem' ? (named ? '  fault named' : '  FAULT NOT NAMED') : ''}${extra.length ? '  extra: ' + extra.join(' ') : ''}`;
  }
  if (!quiet) console.log(id.padEnd(5), equal ? 'as on the site ' : 'other than then', mark || up.join(' '));
}
function decide(facts, day) { return site.decide ? site.decide(rules, facts, { today: day }) : slow(facts, day); }
function slow(facts, day) { let out; site.quickDecide((s) => { out = s(rules, facts, { today: day }); }); return out; }
console.log(`${all} files. The same ending and the same raised checks as on the site: ${same}`);
console.log(`faulty files: ${by.problem[0]}, stopped ${by.problem[1]}, planned fault named ${by.problem[2]}, right ending ${by.problem[3]}`);
console.log(`clean files: ${by.clean[0]}, stopped ${by.clean[1]}, of those sent back ${by.clean[2]}`);
console.log(`right ending ${right} of ${all}, and nothing extra raised ${both} of ${all}`);
