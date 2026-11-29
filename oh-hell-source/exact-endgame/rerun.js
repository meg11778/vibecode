/* Run the reader and report again on decisions already in a results file, with another build of the page.
 *   node rerun.js <results.jsonl> <page.html> <out.jsonl> <how many jobs> [reader seeds=12] [report seeds=4] [which: mid|late|all] [offset]
 * A job is one (players, cards, seed) run of four deals; the same decisions come out because the deals depend only on the seed. */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const [file, page, out, nJobs, rs, ps, which, off] = process.argv.slice(2), rows = fs.readFileSync(file, 'utf8').trim().split('\n').map(JSON.parse);
const jobs = new Map(); for (const r of rows) { const mid = r.hidden >= 4; if ((which || 'mid') === 'mid' && !mid) continue; if (which === 'late' && mid) continue; const k = r.P + '/' + r.n + '/' + r.seed; if (!jobs.has(k)) jobs.set(k, { P: r.P, n: r.n, seed: r.seed, lo: mid ? 4 : 0, hi: mid ? (r.P === 4 && r.n !== 7 ? 5 : 4) : 3 }); }
const only = process.env.SIZE;   // e.g. SIZE=4/12 for one table size
const list = [...jobs.values()].filter(j => !only || j.P + '/' + j.n === only).sort((a, b) => a.seed - b.seed).slice(+(off || 0)).filter((j, i) => true).slice(0, +nJobs);
for (const j of list) { const r = spawnSync(process.execPath, [path.join(__dirname, 'key.js'), j.P, j.n, 4, j.seed, j.hi, rs || 12, ps || 4], { env: Object.assign({}, process.env, { MINLEFT: String(j.lo), OHHELL_PAGE: path.resolve(page), REUSE: path.resolve(file) }), encoding: 'utf8', maxBuffer: 1 << 28 });
  const good = (r.stdout || '').split('\n').filter(l => l.startsWith('{')); if (good.length) fs.appendFileSync(out, good.join('\n') + '\n'); if (r.stderr) process.stderr.write(r.stderr.slice(0, 500)); }
