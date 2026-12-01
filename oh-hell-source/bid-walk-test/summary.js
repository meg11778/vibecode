/* Reads the walking-bid test:   node summary.js [results.jsonl] */
const fs = require('fs'), path = require('path'), file = process.argv[2] || path.join(__dirname, 'results.jsonl');
let rows = fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse); { const seen = new Set(); rows = rows.filter(r => { const k = r.P + '/' + r.n + '/' + r.seed; if (seen.has(k)) return false; seen.add(k); return true; }); }
const st = v => { const N = v.length; if (!N) return '-'; const m = v.reduce((x, y) => x + y, 0) / N, s2 = v.reduce((x, y) => x + (y - m) * (y - m), 0) / N; return (m >= 0 ? '+' : '') + m.toFixed(3) + ' ±' + (1.96 * Math.sqrt(s2 / N)).toFixed(3); }, pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
for (const sz of [...new Set(rows.map(r => r.P + 'p' + r.n))].sort()) {
  const R = rows.filter(r => r.P + 'p' + r.n === sz), P = R[0].P, n = R[0].n, A = [].concat(...R.map(r => r.A)), B = [].concat(...R.map(r => r.B)), C = [].concat(...R.map(r => r.C));
  const sum = k => R.reduce((a, r) => a + r[k][0], 0), sumW = k => R.reduce((a, r) => a + r[k][1], 0);
  console.log('\n=== ' + P + ' players, ' + n + ' cards: ' + A.length + ' deals, each bid three ways ===');
  console.log('today\'s simulation: gave up and took the plain network bid ' + pc(sum('fell'), sum('sims')) + ' of bids, rested on under 100 deals\' worth in another ' + pc(sum('thin'), sum('sims')) + '; ' + (sum('ms') / sum('sims') / 1000).toFixed(2) + ' s a bid.   walking: ' + pc(sumW('fell'), sumW('sims')) + ' and ' + pc(sumW('thin'), sumW('sims')) + '; ' + (sumW('ms') / sumW('sims') / 1000).toFixed(2) + ' s a bid');
  const over = X => pc(X.filter(x => x[0].reduce((a, b) => a + b, 0) > n).length, X.length), made = (X, s) => pc(X.filter(x => x[0][s] === x[1][s]).length, X.length);
  console.log('hands overbid: today ' + over(A) + ', walking ' + over(B) + '.   bids that differ between the two: ' + pc(A.reduce((a, x, i) => a + x[0].filter((b, s) => b !== B[i][0][s]).length, 0), A.length * P));
  console.log('EVERY SEAT WALKING against every seat as today (money a hand; the seats sum to zero in each):');
  for (let s = 0; s < P; s++) console.log('   seat ' + (s + 1) + (s === P - 1 ? ' (dealer)' : s === 0 ? ' (first)  ' : '         ') + ' today $' + st(A.map(x => x[2][s])) + '  makes ' + made(A, s) + '   walking $' + st(B.map(x => x[2][s])) + '  makes ' + made(B, s) + '   change $' + st(B.map((x, i) => x[2][s] - A[i][2][s])));
  console.log('ONLY THE DEALER WALKING (seats ahead as today): dealer $' + st(C.map(x => x[2])) + '  makes ' + pc(C.filter((x, i) => x[0] === x[1]).length, C.length) + '   change from today $' + st(C.map((x, i) => x[2] - A[i][2][P - 1])) + '   (its bid differs in ' + pc(C.filter((x, i) => x[0] !== A[i][0][P - 1]).length, C.length) + ' of deals)');
}
