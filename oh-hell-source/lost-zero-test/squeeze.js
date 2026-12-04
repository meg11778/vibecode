/* Does the seat before the dealer gain by taking the dealer's zero away? (3 Dec 2026, Matt Glassman's project.)
 *
 *   node squeeze.js <players> <cards> <deals> <seed>      -> one JSON line on stdout
 *
 * If the bids before the dealer add up to exactly the number of tricks, the dealer cannot bid zero, which costs it
 * about $4 each time. The seat just before the dealer decides whether that happens. Its bid simulation already
 * looks ahead at the dealer's reply, but through the bidding network's picture of the dealer, not the dealer itself.
 * Each deal: the earlier seats bid as the game does. The seat before the dealer runs its simulation; then EVERY bid
 * in its table is tried for real: the dealer replies with its own simulation and the cards are played out by the
 * plain network. Kept for each bid: what the simulation expected, the dealer's reply, and the real money of both.
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.
 */
const M = require('./load.js')('simulateBid,muFor,auctionFactor,bidAt,playHandNet,playHand,netCovers,vienna,mulberry32,suitOf');
const [P, n, deals, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed), D = P - 1, S = P - 2;
const out = { test: 'squeeze', P, n, deals, seed, rows: [] }, t0 = Date.now();
for (let d = 0; d < deals; d++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const hands = []; for (let q = 0; q < P; q++) hands.push(deck.slice(q * n, (q + 1) * n).sort((x, y) => x - y)); const turned = P * n < 52 ? deck[P * n] : -1, trump = turned >= 0 ? M.suitOf(turned) : -1;
  const sd = (seed * 1000 + d) >>> 0;
  const sim = (pos, prior) => { M.setKnown(turned >= 0 ? [turned] : []); const est = M.muFor(hands[pos], trump, n, P, pos), claimed = prior.reduce((x, y) => x + y, 0), adj = Math.max(0, Math.min(n, est * M.auctionFactor(n, P, claimed, P - pos)));
    return M.simulateBid(hands[pos], trump, turned, n, P, pos, prior, { bid: M.bidAt(adj, n, pos === P - 1 ? n - claimed : -1), est, adj }, (sd ^ Math.imul(pos + 1, 0x9e3779b1)) >>> 0, { chain: true }); };
  const prior = []; for (let pos = 0; pos < S; pos++) prior.push(sim(pos, prior).bid);
  const claimed = prior.reduce((x, y) => x + y, 0), R = sim(S, prior), tries = [];
  for (const t of (R.table || [{ bid: R.bid, edge: null, makes: null }])) { const p2 = prior.concat([t.bid]), db = sim(D, p2).bid, bids = p2.concat([db]);
    const won = M.netCovers(P, n, trump) ? M.playHandNet(hands, bids, trump, P, n, turned) : M.playHand(hands, bids, trump, P, n); let tot = 0; const v = bids.map((x, s) => M.vienna(x, won[s], n)); for (const x of v) tot += x;
    // [my bid, expected money, expected % made, dealer's reply, my real money, my tricks, dealer's real money]
    tries.push([t.bid, t.edge, t.makes, db, +(v[S] - tot / P).toFixed(3), won[S], +(v[D] - tot / P).toFixed(3)]); }
  out.rows.push([claimed, R.bid, tries]);      // claimed: tricks bid before this seat; R.bid: its own choice
}
out.seconds = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
