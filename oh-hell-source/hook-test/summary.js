/* Reads the hook test:   node summary.js [results.jsonl] */
const fs = require('fs'), path = require('path'), file = process.argv[2] || path.join(__dirname, 'results.jsonl');
let rows = fs.readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse); { const seen = new Set(); rows = rows.filter(r => { const k = r.P + '/' + r.n + '/' + r.seed; if (seen.has(k)) return false; seen.add(k); return true; }); }
const st = v => { const N = v.length; if (!N) return '-'; const m = v.reduce((x, y) => x + y, 0) / N, s2 = v.reduce((x, y) => x + (y - m) * (y - m), 0) / N; return (m >= 0 ? '+' : '') + m.toFixed(3) + ' ±' + (1.96 * Math.sqrt(s2 / N)).toFixed(3); }, pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-';
for (const sz of [...new Set(rows.map(r => r.P + 'p' + r.n))].sort()) {
  const R = rows.filter(r => r.P + 'p' + r.n === sz), n = R[0].n, O = [].concat(...R.map(r => r.old)), N = [].concat(...R.map(r => r.neu));
  console.log('\n=== ' + R[0].P + ' players, ' + n + ' cards: ' + O.length + ' deals, each bid both ways ===');
  for (const [name, D] of [['OLD picture (bid formula)', O], ['NEW picture (bidding network)', N]]) {
    // [bids ahead, forbidden bid, legal bid, free bid, dealer money legal, dealer money free, made legal, made free, first seat's money]
    const binds = D.filter(x => x[3] === x[1]), over = D.filter(x => x[0] + x[2] > n), cant = D.filter(x => x[1] < 0);
    console.log(name + ':');
    console.log('   dealer, as the game is played:      $' + st(D.map(x => x[4])) + '   makes ' + pc(D.filter(x => x[6]).length, D.length) + '   (first seat $' + st(D.map(x => x[8])) + ')');
    console.log('   dealer, if it could bid anything:   $' + st(D.map(x => x[5])) + '   makes ' + pc(D.filter(x => x[7]).length, D.length));
    console.log('   price of the hook (the gap):        $' + st(D.map(x => x[5] - x[4])));
    console.log('   the hook takes the bid it wanted:   ' + pc(binds.length, D.length) + ' of deals, costing $' + st(binds.map(x => x[5] - x[4])) + ' each time');
    console.log('   bids ahead of the dealer: ' + (D.reduce((a, x) => a + x[0], 0) / D.length).toFixed(2) + ' of ' + n + ' tricks; already more than ' + n + ' before the dealer ' + pc(cant.length, D.length) + '; hand overbid after the dealer ' + pc(over.length, D.length));
  }
  console.log('NEW minus OLD, same deals:');
  console.log('   dealer as played $' + st(N.map((x, i) => x[4] - O[i][4])) + ' | dealer if free $' + st(N.map((x, i) => x[5] - O[i][5])) + ' | price of the hook $' + st(N.map((x, i) => (x[5] - x[4]) - (O[i][5] - O[i][4]))));
}
