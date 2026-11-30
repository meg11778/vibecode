/* Does an opening lead's value depend on who plays the rest of the hand? (30 Nov 2026; test 5 of the outside review.)
 *
 *   node continuation.js [deals=4000]
 *
 * Two fixed hands on opening lead, the rest dealt at random, opponents' bids drawn from the bidding network:
 *   H1  4♠ 3♠ 2♠ A♥ Q♥ J♥ A♣ 2♣ J♦ 4♦, spades trump, bid 3, table over by one (Matt's overbid 10-card hand)
 *   H2  A-4-3-2 of a side suit as the whole hand, 4 cards, bid 1
 * Each opening lead is forced on the SAME deals, and the hand is then played out four ways: the leader's later cards
 * by the installed network or by the careful-teacher network of 26 Nov (results/net_careful_g32.json, the one that
 * learned to open a trump on H1), and the three opponents by one or the other. Money for the leader, and the gap
 * between two leads, paired deal by deal.
 */
const T = require('./table.js'), E = require('./engine.js'), { bidNetProbs } = require('./bidnet.js');
const load = f => require('./net.js').loadNet(f).policy, OLD = load('net_weights.json'), NEW = load('results/net_careful_g32.json');
const C = s => { const m = s.match(/^(10|[2-9JQKA])(.)$/), r = { J: 11, Q: 12, K: 13, A: 14 }[m[1]] || +m[1]; return '♠♥♦♣'.indexOf(m[2]) * 13 + r - 2; };
const money = (bids, won, n) => { let t = 0; for (let p = 0; p < 4; p++) t += T.vienna(bids[p], won[p], n); return T.vienna(bids[0], won[0], n) - t / 4; };
function dealAround(rng, mine, n, turnedSuit) { const used = new Set(mine); let turned; do { turned = turnedSuit * 13 + ((rng() * 13) | 0); } while (used.has(turned)); used.add(turned);
  const deck = []; for (let c = 0; c < 52; c++) if (!used.has(c)) deck.push(c); for (let i = deck.length - 1; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const hands = [mine.slice().sort((a, b) => a - b)]; for (let p = 1; p < 4; p++) hands.push(deck.slice((p - 1) * n, p * n).sort((a, b) => a - b)); return { hands, turned, trump: turnedSuit, longSeat: -1 }; }
function bidsWith(rng, deal, n, myBid) { const bids = [myBid]; for (let p = 1; p < 4; p++) { const pb = bidNetProbs(4, n, deal.turned, p, deal.hands[p], bids), u = rng(); let acc = 0, b = n; for (let x = 0; x <= n; x++) { acc += pb[x]; if (u < acc) { b = x; break; } } bids.push(b); } return bids; }
const N = +(process.argv[2] || 4000), pm = (v, w) => { const d = v.map((x, i) => x - (w ? w[i] : 0)), m = d.reduce((a, b) => a + b, 0) / d.length, s = Math.sqrt(d.reduce((a, b) => a + (b - m) * (b - m), 0) / d.length / (d.length - 1)); return (m >= 0 ? '+' : '') + m.toFixed(2) + ' ±' + (1.96 * s).toFixed(2); };
function run(title, n, myBid, mineOf, leads, want, seed) {
  const rng = E.mulberry32(seed), res = {}, made = {}; let k = 0;
  const who = [['installed', OLD], ['careful-teacher', NEW]];
  while (k < N) { const mine = mineOf(k), deal = dealAround(rng, mine, n, 0), bids = bidsWith(rng, deal, n, myBid); if (want && !want(bids)) continue; k++;
    for (const [ln, lead] of leads(mine)) for (const [an, own] of who) for (const [on, opp] of who) { let first = true; const me = obs => { if (first) { first = false; return lead; } return own(obs); };
      const won = T.playDeal({ hands: deal.hands.map(h => h.slice()), turned: deal.turned, trump: deal.trump, longSeat: -1 }, bids, 4, n, [me, opp, opp, opp]), key = ln + '|' + an + '|' + on; (res[key] = res[key] || []).push(money(bids, won, n)); made[key] = (made[key] || 0) + (won[0] === myBid ? 1 : 0); } }
  console.log('\n' + title + '  (' + N + ' deals, the same for every row)');
  const L = leads(mineOf(0)).map(x => x[0]);
  for (const [an] of who) for (const [on] of who) { console.log('  leader plays on as the ' + an + ' network, opponents the ' + on + ' network:');
    for (const ln of L) { const key = ln + '|' + an + '|' + on; console.log('     lead ' + ln.padEnd(14) + ' $' + pm(res[key]) + '   makes ' + (100 * made[key] / N).toFixed(0) + '%'); }
    console.log('     ' + L[0] + ' minus ' + L[1] + ': $' + pm(res[L[0] + '|' + an + '|' + on], res[L[1] + '|' + an + '|' + on])); }
  for (const ln of L) console.log('  what the leader\'s own later play is worth after the ' + ln + ' lead (careful-teacher minus installed, opponents installed): $' + pm(res[ln + '|careful-teacher|installed'], res[ln + '|installed|installed']));
  for (const ln of L) console.log('  what the opponents\' play does after the ' + ln + ' lead (careful-teacher opponents minus installed, leader installed): $' + pm(res[ln + '|installed|careful-teacher'], res[ln + '|installed|installed']));
}
run('H1  overbid 10-card hand, bid 3', 10, 3, () => '4♠ 3♠ 2♠ A♥ Q♥ J♥ A♣ 2♣ J♦ 4♦'.split(' ').map(C), () => [['a trump (2♠)', C('2♠')], ['the A♥', C('A♥')], ['the A♣', C('A♣')], ['the J♦', C('J♦')]], b => b.reduce((x, y) => x + y, 0) === 11, 501);
run('H2  A-4-3-2 of a side suit, 4 cards, bid 1', 4, 1, k => { const s = 1 + (k % 3); return [s * 13 + 12, s * 13 + 2, s * 13 + 1, s * 13]; }, mine => [['the ace', mine[0]], ['the deuce', mine[3]]], null, 502);
