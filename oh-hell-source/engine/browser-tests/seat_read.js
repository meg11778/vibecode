/* Middle of a hand: the seat-by-seat read (28 Nov 2026). Runs in node: node seat_read.js
   1. With more hidden cards than can be listed, readLayouts uses the seat-by-seat read (not the exact one, not the old one).
   2. Its layouts are legal: card counts right, shown-out suits respected, no card twice, own hand untouched.
   3. Nearly all the layouts it hands back are different ones (the old read often handed back copies of a few).
   4. Each seat's hand fits its bid better than a random hand does (the bidding network's probability, averaged).
   5. READ.seat=false gives the old read back. */
const path = require('path'), K = require(path.join(__dirname, '..', '..', 'exact-endgame', 'key.js')), M = K.M;
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
function positions(P, n, deals, seed, want) { const rng = M.mulberry32(seed), order = [...Array(P).keys()], out = [];
  for (let d = 0; d < deals; d++) { const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const h = []; for (let q = 0; q < P; q++) h.push(deck.slice(q * n, (q + 1) * n).sort((x, y) => x - y)); const turned = deck[P * n], trump = M.suitOf(turned);
    const bids = []; let B = 0; for (let q = 0; q < P; q++) { let b; if (M.bidNetCovers(P, n)) { const pb = M.bidNetProbs(P, n, turned, q, h[q], bids); b = pb.indexOf(Math.max(...pb)); if (q === P - 1 && b === n - B) { let bp = -1; for (let x = 0; x <= n; x++) if (x !== n - B && pb[x] > bp) { bp = pb[x]; b = x; } } } else { b = q === P - 1 && n - B === 1 ? 0 : 1; } bids.push(b); B += b; }
    const won = new Array(P).fill(0), seen = new Uint8Array(52), voids = h.map(() => [false, false, false, false]), hist = []; let turn = 0, led = -1, winCard = -1, winner = 0, i = 0, trick = [];
    for (let left = P * n; left > 0; left--) { const lg = M.legalCards(h[turn], led);
      if (lg.length > 1 && want(h, turn, left)) out.push({ S: { Pn: P, n, trump, turned, bids, order, hand: h[turn].slice(), seen: Uint8Array.from(seen), voids: voids.map(v => v.slice()), lens: h.map(x => x.length), won: won.slice(), turn, led, winCard, winner, playedInTrick: i, trick: trick.slice(), hist: hist.slice() }, truth: h.map(x => x.slice()) });
      const c = lg[(rng() * lg.length) | 0];
      h[turn].splice(h[turn].indexOf(c), 1); seen[c] = 1; trick.push(c); hist.push({ seat: turn, card: c });
      if (i === 0) led = M.suitOf(c); else if (M.suitOf(c) !== led) voids[turn][led] = true;
      if (M.beatsCard(c, winCard, trump)) { winCard = c; winner = turn; }
      if (++i === P) { won[winner]++; turn = winner; i = 0; led = -1; winCard = -1; trick = []; } else turn = (turn + 1) % P; } }
  return out; }
let n1 = 0, seats = 0, illegal = 0, distinct = 0, picksAll = 0, fitRead = 0, fitRand = 0, nf = 0, oldBack = 0;
for (const [P, n] of [[4, 7], [5, 8], [6, 6]]) for (const { S } of positions(P, n, 6, 100 + P, (h, turn, left) => left <= P * n - P && Math.max(...h.map((x, q) => q === turn ? 0 : x.length)) >= 4).slice(0, 14)) {
  n1++; const rr = M.mulberry32(n1 * 31), L = M.readLayouts(S, rr, 360, 60); if (L.exact) { n1--; continue; } if (L.seats) seats++;
  const keys = new Set();
  for (const hs of L.picks) { const used = new Set(S.hand); if (hs[S.turn].join() !== S.hand.join()) illegal++;
    for (let q = 0; q < P; q++) { if (q === S.turn) continue; if (hs[q].length !== S.lens[q]) illegal++; for (const c of hs[q]) { if (used.has(c) || S.seen[c] || c === S.turned || S.voids[q][M.suitOf(c)]) illegal++; used.add(c); } }
    keys.add(hs.map(x => x.join('.')).join('|')); }
  distinct += keys.size; picksAll += L.picks.length;
  // bid fit of the first seat to the left, against random hands for it
  const q = (S.turn + 1) % P, playedQ = S.hist.filter(e => e.seat === q).map(e => e.card), pos = S.order.indexOf(q), ahead = S.order.slice(0, pos).map(x => S.bids[x]), pr = hand => M.bidNetProbs(P, n, S.turned, pos, hand.concat(playedQ).sort((a, b) => a - b), ahead)[S.bids[q]];
  const mine = new Set(S.hand), pool = []; for (let c = 0; c < 52; c++) if (!S.seen[c] && !mine.has(c) && c !== S.turned && !S.voids[q][M.suitOf(c)]) pool.push(c);
  for (let t = 0; t < 30; t++) { fitRead += pr(L.picks[t][q]); for (let i2 = 0; i2 < S.lens[q]; i2++) { const j = i2 + ((rr() * (pool.length - i2)) | 0); [pool[i2], pool[j]] = [pool[j], pool[i2]]; } fitRand += pr(pool.slice(0, S.lens[q])); nf++; }
  M.READ.seat = false; const L0 = M.readLayouts(S, M.mulberry32(n1), 360, 60); M.READ.seat = true; if (!L0.seats && !L0.exact) oldBack++;
}
ok(n1 >= 30 && seats >= 0.9 * n1, 'mid-hand reads (4, 5 and 6 players) use the seat-by-seat read: ' + seats + ' of ' + n1);
ok(illegal === 0, 'every layout is legal');
ok(distinct / picksAll > 0.9, (100 * distinct / picksAll).toFixed(0) + '% of the layouts handed back are different ones');
ok(fitRead / nf > 1.5 * fitRand / nf, 'a seat\'s hands fit its bid: average probability ' + (fitRead / nf).toFixed(2) + ' against ' + (fitRand / nf).toFixed(2) + ' for random hands');
ok(oldBack === n1, 'READ.seat=false gives the old read back');
/* 29 Nov 2026: where the other hands take nearly every unseen card (early tricks of big rounds) the seats cannot change
   hands and the read came back as copies of one or two layouts (2% different at 4 players 12 cards; it lost $0.56 a
   deal there). The seat-by-seat read must stand aside, and whatever read is used must hand back varied layouts. */
{ let n2 = 0, used = 0, worstVar = 1;
  for (const [P, n] of [[4, 12], [6, 8], [5, 10]]) for (const { S } of positions(P, n, 3, 300 + n, (h, turn, left) => left > P * n - 5 * P).slice(0, 8)) {
    n2++; const L = M.readLayouts(S, M.mulberry32(n2 * 7), 360, 60); if (L.seats) used++; }
  ok(n2 >= 15 && used === 0, 'early tricks of 12-, 10- and 8-card rounds (' + n2 + ' positions): the seat-by-seat read stands aside');
  let n3 = 0; for (const [P, n] of [[4, 9], [5, 8], [4, 7]]) for (const { S } of positions(P, n, 4, 400 + n, (h, turn, left) => true).slice(0, 14)) { const L = M.readLayouts(S, M.mulberry32(n3 + 3), 360, 60); if (L.seats) { n3++; worstVar = Math.min(worstVar, new Set(L.picks.map(x => x.map(y => y.join('.')).join('|'))).size / 60); } }
  ok(n3 >= 10 && worstVar >= 0.9, 'wherever it is used (' + n3 + ' positions from the opening on), at least ' + (100 * worstVar).toFixed(0) + '% of its layouts are different ones'); }
/* 29 Nov 2026: the walking read (READ.chain), built for those big-round early tricks. Switched on 30 Nov after the money run. */
{ let n4 = 0, off = 0, on = 0, illegal2 = 0, vary = 1;
  for (const [P, n] of [[4, 12], [5, 10]]) for (const { S } of positions(P, n, 3, 500 + n, (h, turn, left) => left > P * n - 4 * P).slice(0, 6)) { n4++;
    M.READ.chain = false; if (!M.readLayouts(S, M.mulberry32(n4), 360, 60).chain) off++; M.READ.chain = true;
    const L = M.readLayouts(S, M.mulberry32(n4 + 9), 360, 60); if (L.chain) on++;
    for (const hs of L.picks) { const used = new Set(S.hand); if (hs[S.turn].join() !== S.hand.join()) illegal2++; for (let q = 0; q < P; q++) { if (q === S.turn) continue; if (hs[q].length !== S.lens[q]) illegal2++; for (const c of hs[q]) { if (used.has(c) || S.seen[c] || c === S.turned || S.voids[q][M.suitOf(c)]) illegal2++; used.add(c); } } }
    vary = Math.min(vary, new Set(L.picks.map(x => x.map(y => y.join('.')).join('|'))).size / 60); }
  ok(n4 >= 10 && off === n4, 'READ.chain=false gives the old read back (' + n4 + ' big-round positions)');
  ok(on === n4 && illegal2 === 0 && vary >= 0.9, 'as published, the walking read is used at all of them, every layout is legal and at least ' + (100 * vary).toFixed(0) + '% are different'); }
console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
