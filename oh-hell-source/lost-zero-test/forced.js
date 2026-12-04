/* Can a dealer who has lost its zero PLAY its way out? (3 Dec 2026, Matt Glassman's project.)
 *
 *   node forced.js <players> <cards> <deals> <seed>      -> one JSON line on stdout
 *
 * The hooked-dealer test: most of the hook's price is the dealer being barred from zero and having to bid one, which
 * the plain play network then makes only 36 to 50% of the time at six players. Is that the hand, or the play?
 * Each deal is bid as the game bids. It is then played twice on the same cards: every seat by the plain network, and
 * the dealer by the game's card reading (as published) with the others unchanged. Reading is known to be worth about
 * $0.29 a deal to any seat, so the question is whether it is worth MORE on the hands where zero was barred.
 * Reading is slow, so it is played on every deal where the hook took the wanted bid and on one deal in four of the rest.
 * Kinds: Z the hook barred zero; O it barred another wanted number; N it did not bite.
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.
 */
const M = require('./load.js')('simulateBid,muFor,auctionFactor,bidAt,readChoose,netChoose,legalCards,beatsCard,vienna,mulberry32,suitOf');
const [P, n, deals, seed] = process.argv.slice(2, 6).map(Number), rng = M.mulberry32(seed), D = P - 1;
const out = { test: 'forced', P, n, deals, seed, rows: [] }, t0 = Date.now();
for (let d = 0; d < deals; d++) {
  const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; const t = deck[i]; deck[i] = deck[j]; deck[j] = t; }
  const hands = []; for (let q = 0; q < P; q++) hands.push(deck.slice(q * n, (q + 1) * n).sort((x, y) => x - y)); const turned = P * n < 52 ? deck[P * n] : -1, trump = turned >= 0 ? M.suitOf(turned) : -1, order = [...Array(P).keys()];
  const sd = (seed * 1000 + d) >>> 0, known = () => M.setKnown(turned >= 0 ? [turned] : []);
  const sim = (pos, prior, free) => { known(); const est = M.muFor(hands[pos], trump, n, P, pos), claimed = prior.reduce((x, y) => x + y, 0), adj = Math.max(0, Math.min(n, est * M.auctionFactor(n, P, claimed, P - pos)));
    return M.simulateBid(hands[pos], trump, turned, n, P, pos, prior, { bid: M.bidAt(adj, n, pos === P - 1 && !free ? n - claimed : -1), est, adj }, (sd ^ Math.imul(pos + 1, 0x9e3779b1)) >>> 0, { chain: true, free }).bid; };
  const bids = []; for (let pos = 0; pos < D; pos++) bids.push(sim(pos, bids, false));
  const ban = n - bids.reduce((x, y) => x + y, 0), free = sim(D, bids, true); bids.push(sim(D, bids, false));
  const kind = free !== ban ? 'N' : ban === 0 ? 'Z' : 'O';
  const play = reading => { known(); const prng = M.mulberry32((sd ^ 0x51ed270b) >>> 0);
    const h = hands.map(x => x.slice()), won = new Array(P).fill(0), seen = new Uint8Array(52), voids = h.map(() => [false, false, false, false]), hist = [];
    let turn = 0, led = -1, winCard = -1, winner = 0, i = 0, trick = [];
    for (let left = P * n; left > 0; left--) { const lg = M.legalCards(h[turn], led); let c;
      if (lg.length === 1) c = lg[0];
      else if (reading && turn === D) c = M.readChoose({ Pn: P, n, trump, turned, bids, order, hand: h[turn], seen, voids, lens: h.map(x => x.length), won, turn, led, winCard, winner, playedInTrick: i, trick, hist }, prng).card;
      else c = M.netChoose({ hand: h[turn], seen, voids, lens: h.map(x => x.length), bids, won, turn, led, winCard, winner, playedInTrick: i, trick, turned, trump, n, P }, true).card;
      h[turn].splice(h[turn].indexOf(c), 1); seen[c] = 1; trick.push(c); hist.push({ seat: turn, card: c });
      if (i === 0) led = M.suitOf(c); else if (M.suitOf(c) !== led) voids[turn][led] = true;
      if (M.beatsCard(c, winCard, trump)) { winCard = c; winner = turn; }
      if (++i === P) { won[winner]++; turn = winner; i = 0; led = -1; winCard = -1; trick = []; } else turn = (turn + 1) % P; }
    let t = 0; for (let q = 0; q < P; q++) t += M.vienna(bids[q], won[q], n); return [+(M.vienna(bids[D], won[D], n) - t / P).toFixed(3), won[D]]; };
  const plain = play(false), read = kind !== 'N' || d % 4 === 0 ? play(true) : null;
  out.rows.push(read ? [kind, bids[D], plain[0], plain[1], read[0], read[1]] : [kind, bids[D], plain[0], plain[1]]);
}
out.seconds = +((Date.now() - t0) / 1000).toFixed(1);
console.log(JSON.stringify(out));
