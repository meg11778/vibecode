/* Reads results.jsonl from the hooked-dealer test.   node summary.js [file]
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. */
const fs = require('fs'), path = require('path'), file = process.argv[2] || path.join(__dirname, 'results.jsonl');
const rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const st = v => { const N = v.length; if (N < 2) return 'too few'; const m = v.reduce((x, y) => x + y, 0) / N, s2 = v.reduce((x, y) => x + (y - m) * (y - m), 0) / N; return '$' + (m >= 0 ? '+' : '') + m.toFixed(3) + ' ±' + (1.96 * Math.sqrt(s2 / N)).toFixed(3); };
const pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-', mean = v => v.length ? v.reduce((x, y) => x + y, 0) / v.length : NaN;
for (const sz of [...new Set(rows.map(r => r.P + '/' + r.n))]) {
  const R = rows.filter(r => r.P + '/' + r.n === sz), P = R[0].P, n = R[0].n, all = [].concat(...R.map(r => r.rows));
  // deals where the hook takes the bid the dealer wanted, and both sides of it are possible bids
  const bite = all.filter(x => x.length > 3 && x[2] === x[0]), two = bite.filter(x => x[5] && x[6]);
  const res = x => x[1] === x[0] - 1 ? x[5] : x[1] === x[0] + 1 ? x[6] : x[8];        // the legal choice's real result
  const over = two.filter(x => x[1] === x[0] + 1), under = two.filter(x => x[1] === x[0] - 1), far = two.length - over.length - under.length;
  console.log('\n=== ' + P + ' players, ' + n + ' cards: ' + all.length + ' deals; the hook takes the wanted bid in ' + bite.length + ' (' + pc(bite.length, all.length) + ') ===');
  console.log('What the hook costs on those deals (wanted bid minus the bid made, real cards): ' + st(bite.map(x => x[7][0] - res(x)[0])) + '   = ' + st(all.map(x => x.length > 3 && x[2] === x[0] ? x[7][0] - res(x)[0] : 0)) + ' over all deals');
  // which number is barred: being kept off zero leaves no choice (the only neighbour is one)
  { const z = bite.filter(x => x[0] === 0), mid = bite.filter(x => x[0] > 0), c = S => S.map(x => x[7][0] - res(x)[0]), per = S => (S.reduce((a, x) => a + x[7][0] - res(x)[0], 0) / all.length).toFixed(3);
    console.log('  BARRED FROM ZERO: ' + pc(z.length, all.length) + ' of deals, cost each time ' + st(c(z)) + ' = $' + per(z) + ' a deal; zero would make ' + pc(z.filter(x => x[7][1] === 0).length, z.length) + ', the forced bid makes ' + pc(z.filter(x => res(x)[1] === x[1]).length, z.length));
    console.log('  BARRED FROM ONE OR MORE: ' + pc(mid.length, all.length) + ' of deals, cost each time ' + st(c(mid)) + ' = $' + per(mid) + ' a deal; the wanted bid would make ' + pc(mid.filter(x => x[7][1] === x[0]).length, mid.length) + ', the bid made makes ' + pc(mid.filter(x => res(x)[1] === x[1]).length, mid.length)); }
  console.log('Where both one under and one over are possible (' + two.length + ' deals): the dealer goes over ' + pc(over.length, two.length) + ', under ' + pc(under.length, two.length) + ', further away ' + pc(far, two.length));
  console.log('  THE SAME DEALS PLAYED EVERY WAY, dealer\'s money and how often it makes:');
  console.log('     its own choice   ' + st(two.map(x => res(x)[0])) + '   makes ' + pc(two.filter(x => res(x)[1] === x[1]).length, two.length));
  console.log('     always one under ' + st(two.map(x => x[5][0])) + '   makes ' + pc(two.filter(x => x[5][1] === x[0] - 1).length, two.length));
  console.log('     always one over  ' + st(two.map(x => x[6][0])) + '   makes ' + pc(two.filter(x => x[6][1] === x[0] + 1).length, two.length));
  console.log('     the barred bid   ' + st(two.map(x => x[7][0])) + '   makes ' + pc(two.filter(x => x[7][1] === x[0]).length, two.length));
  console.log('  always under minus its own choice: ' + st(two.map(x => x[5][0] - res(x)[0])) + '      always over minus its own choice: ' + st(two.map(x => x[6][0] - res(x)[0])));
  console.log('  when it chose OVER  (' + over.length + '): under would have been ' + st(over.map(x => x[5][0] - x[6][0])) + ' better.   Over made ' + pc(over.filter(x => x[6][1] === x[0] + 1).length, over.length) + ', under would have made ' + pc(over.filter(x => x[5][1] === x[0] - 1).length, over.length));
  console.log('  when it chose UNDER (' + under.length + '): over would have been  ' + st(under.map(x => x[6][0] - x[5][0])) + ' better.   Under made ' + pc(under.filter(x => x[5][1] === x[0] - 1).length, under.length) + ', over would have made ' + pc(under.filter(x => x[6][1] === x[0] + 1).length, under.length));
  // is the dealer's own simulation honest about what it will get?
  const exp = (x, bid) => { const t = x[3].find(y => y[0] === bid); return t || null; };
  for (const [name, set, k, off] of [['over', over, 6, 1], ['under', under, 5, -1]]) { const S = set.filter(x => exp(x, x[0] + off) && exp(x, x[0] - off)); if (S.length < 2) continue;
    console.log('  EXPECTED AGAINST REAL when it chose ' + name + ': its bid: expected $' + mean(S.map(x => exp(x, x[0] + off)[1])).toFixed(2) + ' and ' + mean(S.map(x => exp(x, x[0] + off)[2])).toFixed(0) + '% made, real $' + mean(S.map(x => x[k][0])).toFixed(2) + ' and ' + pc(S.filter(x => x[k][1] === x[0] + off).length, S.length)
      + ';   the other side: expected $' + mean(S.map(x => exp(x, x[0] - off)[1])).toFixed(2) + ' and ' + mean(S.map(x => exp(x, x[0] - off)[2])).toFixed(0) + '%, real $' + mean(S.map(x => x[11 - k][0])).toFixed(2) + ' and ' + pc(S.filter(x => x[11 - k][1] === x[0] - off).length, S.length)); }
  // by how sure the simulation was
  const gap = x => { const a = exp(x, x[0] + 1), b = exp(x, x[0] - 1); return a && b ? a[1] - b[1] : null; }, G = two.filter(x => gap(x) != null && (x[1] === x[0] + 1 || x[1] === x[0] - 1));
  console.log('  BY HOW MUCH BETTER ITS SIMULATION RATED OVER THAN UNDER (real over minus real under on those deals):');
  for (const [lo, hi] of [[-99, -2], [-2, -1], [-1, -0.5], [-0.5, 0], [0, 0.5], [0.5, 1], [1, 2], [2, 99]]) { const S = G.filter(x => gap(x) >= lo && gap(x) < hi); if (S.length > 1) console.log('     rated ' + (lo < -50 ? 'under by $2 or more' : hi > 50 ? 'over by $2 or more ' : (lo >= 0 ? 'over by $' + lo + ' to $' + hi + '   ' : 'under by $' + (-hi) + ' to $' + (-lo) + '  ')).padEnd(22) + String(S.length).padStart(6) + ' deals   real ' + st(S.map(x => x[6][0] - x[5][0]))); }
  console.log('(bid simulations that gave up: ' + R.reduce((a, r) => a + r.fell, 0) + ')');
}
