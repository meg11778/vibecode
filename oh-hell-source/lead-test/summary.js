/* Reads results.jsonl from the first-lead test.   node summary.js [file]
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. */
const fs = require('fs'), path = require('path'), file = process.argv[2] || path.join(__dirname, 'results.jsonl');
const rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const st = v => { const N = v.length; if (!N) return '      -       '; const m = v.reduce((x, y) => x + y, 0) / N, s2 = v.reduce((x, y) => x + (y - m) * (y - m), 0) / N; return '$' + (m >= 0 ? '+' : '') + m.toFixed(3) + ' ±' + (1.96 * Math.sqrt(s2 / N)).toFixed(3); };
const sizes = [...new Set(rows.map(r => r.P + '/' + r.n))];
for (const sz of sizes) {
  const R = rows.filter(r => r.P + '/' + r.n === sz), P = R[0].P, n = R[0].n, T = [].concat(...R.map(r => r.T)), L = [].concat(...R.map(r => r.L));
  const name = s => 'bids ' + (s + 1) + (s === P - 1 ? ' (last)' : s === 0 ? ' (first)' : '       ');
  console.log('\n=== ' + P + ' players, ' + n + ' cards: ' + T.length + ' deals, each bid and played ' + (P + 1) + ' ways ===');
  console.log("TODAY'S GAME (dealer hooked, first bidder leads): money a deal by seat");
  for (let s = 0; s < P; s++) console.log('   ' + name(s) + '  ' + st(T.map(x => x[2][s])) + '   makes ' + (100 * T.filter(x => x[0][s] === x[1][s]).length / T.length).toFixed(1) + '%');
  console.log('NO HOOK, usual lead: last bidder ' + st(L.map(x => x[0][2][P - 1])) + '   (its change from today, same deals: ' + st(L.map((x, i) => x[0][2][P - 1] - T[i][2][P - 1])) + ')');
  console.log('NO HOOK, money a deal by WHEN YOU BID (down) and WHERE YOU PLAY TO THE FIRST TRICK (across):');
  console.log('   ' + ' '.repeat(15) + [...Array(P).keys()].map(t => ('plays ' + (t + 1) + (t === 0 ? ' (leads)' : t === P - 1 ? ' (last)' : '')).padEnd(18)).join(''));
  const byBid = [...Array(P)].map(() => []), byPlay = [...Array(P)].map(() => []);
  for (let s = 0; s < P; s++) { let line = '   ' + name(s) + ' ';
    for (let t = 0; t < P; t++) { const k = (s - t + P) % P, v = L.map(x => x[k][2][s]); line += st(v).padEnd(18); for (const x of v) { byPlay[t].push(x); } }
    console.log(line); }
  // one number a deal for each margin, so the error bars respect that the same deal is used for every lead
  for (const x of L) for (let s = 0; s < P; s++) { let m = 0; for (let k = 0; k < P; k++) m += x[k][2][s]; byBid[s].push(m / P); }
  console.log('BY WHEN YOU BID, averaged over every place in the first trick:');
  for (let s = 0; s < P; s++) console.log('   ' + name(s) + '  ' + st(byBid[s]) + '   makes ' + (100 * L.reduce((a, x) => a + x.filter(y => y[0][s] === y[1][s]).length, 0) / (L.length * P)).toFixed(1) + '%');
  console.log('BY WHERE YOU PLAY TO THE FIRST TRICK, averaged over every place in the bidding:');
  for (let t = 0; t < P; t++) { const v = L.map(x => { let m = 0; for (let k = 0; k < P; k++) m += x[k][2][(k + t) % P]; return m / P; }), mk = L.reduce((a, x) => { for (let k = 0; k < P; k++) { const s = (k + t) % P; if (x[k][0][s] === x[k][1][s]) a++; } return a; }, 0);
    console.log('   plays ' + (t + 1) + (t === 0 ? ' (leads)' : t === P - 1 ? ' (last) ' : '        ') + '  ' + st(v) + '   makes ' + (100 * mk / (L.length * P)).toFixed(1) + '%'); }
  console.log('THE LAST BIDDER, same deals: leading the first trick minus playing last to it: ' + st(L.map(x => x[P - 1][2][P - 1] - x[0][2][P - 1])));
  const fell = R.reduce((a, r) => a + r.fell, 0), sims = R.reduce((a, r) => a + r.sims, 0); console.log('(bid simulations that gave up: ' + (100 * fell / sims).toFixed(2) + '%)');
}
