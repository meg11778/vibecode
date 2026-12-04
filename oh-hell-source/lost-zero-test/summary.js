/* Reads results.jsonl from the lost-zero tests.   node summary.js [file]
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. */
const fs = require('fs'), path = require('path'), file = process.argv[2] || path.join(__dirname, 'results.jsonl');
const rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const st = v => { const N = v.length; if (N < 2) return 'too few'; const m = v.reduce((x, y) => x + y, 0) / N, s2 = v.reduce((x, y) => x + (y - m) * (y - m), 0) / N; return '$' + (m >= 0 ? '+' : '') + m.toFixed(3) + ' ±' + (1.96 * Math.sqrt(s2 / N)).toFixed(3); };
const pc = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : '-', sizes = t => [...new Set(rows.filter(r => r.test === t).map(r => r.P + '/' + r.n))];
console.log('################ 1. CAN THE DEALER PLAY ITS WAY OUT OF A LOST ZERO? (dealer by card reading against dealer by plain network, same deals)');
for (const sz of sizes('forced')) { const R = rows.filter(r => r.test === 'forced' && r.P + '/' + r.n === sz), all = [].concat(...R.map(r => r.rows));
  console.log('\n=== ' + R[0].P + ' players, ' + R[0].n + ' cards: ' + all.length + ' deals ===');
  for (const [k, name] of [['Z', 'hook barred ZERO        '], ['O', 'hook barred another bid '], ['N', 'hook did not bite       ']]) { const S = all.filter(x => x[0] === k), T = S.filter(x => x.length > 4);
    console.log('   ' + name + pc(S.length, all.length).padStart(6) + ' of deals; ' + String(T.length).padStart(5) + ' played both ways: plain ' + st(T.map(x => x[2])) + ' makes ' + pc(T.filter(x => x[3] === x[1]).length, T.length) + '   reading ' + st(T.map(x => x[4])) + ' makes ' + pc(T.filter(x => x[5] === x[1]).length, T.length) + '   READING GAINS ' + st(T.map(x => x[4] - x[2]))); } }
console.log('\n################ 2. DOES THE SEAT BEFORE THE DEALER GAIN BY TAKING THE DEALER\'S ZERO AWAY?');
for (const sz of sizes('squeeze')) { const R = rows.filter(r => r.test === 'squeeze' && r.P + '/' + r.n === sz), n = R[0].n, all = [].concat(...R.map(r => r.rows));
  console.log('\n=== ' + R[0].P + ' players, ' + n + ' cards: ' + all.length + ' deals ===');
  const mine = x => x[2].find(t => t[0] === x[1]), zb = x => x[2].find(t => t[0] === n - x[0]);       // its own choice; the bid that leaves zero barred
  const own = all.filter(x => mine(x)); console.log('   its own choice: expected ' + st(own.filter(x => mine(x)[1] != null).map(x => mine(x)[1])) + ', real ' + st(own.map(x => mine(x)[4])) + '   (it leaves zero barred in ' + pc(own.filter(x => x[1] === n - x[0]).length, own.length) + ' of deals)');
  const alt = all.filter(x => mine(x) && zb(x) && x[1] !== n - x[0] && mine(x)[1] != null);
  console.log('   deals where another bid in its table would leave zero barred: ' + alt.length + ' (' + pc(alt.length, all.length) + ').  That bid minus its own choice, real money: ' + st(alt.map(x => zb(x)[4] - mine(x)[4])) + '   (the dealer then: ' + st(alt.map(x => zb(x)[6] - mine(x)[6])) + ')');
  console.log('   by how much worse its simulation rated the zero-barring bid:');
  for (const [lo, hi] of [[0, 0.5], [0.5, 1], [1, 2], [2, 4], [4, 99]]) { const S = alt.filter(x => { const g = mine(x)[1] - zb(x)[1]; return g >= lo && g < hi; }); if (S.length > 1) console.log('      ' + ('$' + lo + (hi > 50 ? ' or more' : ' to $' + hi)).padEnd(14) + String(S.length).padStart(6) + ' deals   expected ' + st(S.map(x => zb(x)[1] - mine(x)[1])) + '   real ' + st(S.map(x => zb(x)[4] - mine(x)[4]))); }
  // and the other way: when it does bar zero, what would one less or one more have done
  const did = all.filter(x => mine(x) && x[1] === n - x[0]); for (const off of [-1, 1]) { const S = did.filter(x => x[2].find(t => t[0] === x[1] + off)); if (S.length > 1) console.log('   when it DID leave zero barred (' + did.length + '): bidding one ' + (off < 0 ? 'less' : 'more') + ' instead, real money ' + st(S.map(x => x[2].find(t => t[0] === x[1] + off)[4] - mine(x)[4]))); }
  // is the look-ahead honest: expected against real over every bid tried, by what it leaves barred
  const byBar = {}; for (const x of all) for (const t of x[2]) { if (t[1] == null) continue; const b = n - x[0] - t[0], k = b < 0 ? 'nothing' : b === 0 ? 'zero' : b === 1 ? 'one' : 'two or more'; (byBar[k] = byBar[k] || []).push(t[4] - t[1]); }
  console.log('   real minus expected, every bid tried, by what it leaves barred for the dealer: ' + ['zero', 'one', 'two or more', 'nothing'].filter(k => byBar[k]).map(k => k + ' ' + st(byBar[k]) + ' (' + byBar[k].length + ')').join(';  ')); }
