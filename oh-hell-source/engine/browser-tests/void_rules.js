/* No impossible layout may reach pricing (12 Dec 2026, Matt Glassman's project; from the second outside review).
   node void_rules.js [page]      - loads the engine out of ohhell-play.html (no browser needed).

   The reviewer's kind of position: four players, 13 cards, no trump, bids 8-2-2-2. South has won the first five tricks
   and holds J-10-9-8-7-6-5 of diamonds and the club 6. West has shown out of diamonds and clubs, North out of hearts
   and clubs, East out of spades and diamonds. Unseen: 8 spades, 8 hearts, 1 diamond, 7 clubs. Only North can hold the
   diamond and only East the clubs, so exactly 64 layouts are possible (which spade West holds, which heart East holds).
   Before the fix the dealing routine gave up on voids at its 13th attempt and handed out an impossible deal, and the
   read priced impossible layouts: both the game's and the report's budget put the gap between the two leads at $0.
   Checks:
   1. The dealing routines never give a seat a suit it has shown out of (this position, turned to every seat, with the
      suits swapped round).
   2. The read gives only possible layouts, and its price for diamond 5 against club 6 agrees with the price worked
      out from all 64 layouts.
   3. Random 4-player 13-card deals played out by the plain network: no impossible deal at any decision.
   Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. */
const fs = require('fs'), path = require('path'), os = require('os');
const page = fs.readFileSync(process.argv[2] || path.resolve(__dirname, '../../../ohhell-play.html'), 'utf8').split('\n'), a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let ins = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { ins = false; return false; } if (t.startsWith('<script')) { ins = true; return false; } return ins; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_ohhell_void_' + process.pid + '.js'); fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={suitOf,legalCards,beatsCard,readLayouts,mulberry32,dealFirstFit,dealHidden,bidNetProbs,seatPlayLL,playOut,netChoose,READ,ASSESS};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
M.READ.legal = true;      // the fix under test (off for the bots until the money run of 12 Dec 2026; always on in reports)
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
const C = x => { const su = 'SHDC'.indexOf(x.slice(-1)), v = { J: 11, Q: 12, K: 13, A: 14 }[x.slice(0, -1)] || +x.slice(0, -1); return su * 13 + v - 2; };
// the five tricks, South leading each; cards in seat order South, West, North, East
const TRICKS = [['AS', '2S', '3S', '2C'], ['AH', '2H', '2D', '3H'], ['AD', '4S', '3D', '4H'], ['AC', '5S', '4D', '3C'], ['KC', '5H', 'QD', '4C']].map(r => r.map(C));
const HAND = ['JD', '10D', '9D', '8D', '7D', '6D', '5D', '6C'].map(C);
// the position with the seats turned (South's place taken by seat `rot`) and the suits renamed by `perm`
function position(rot, perm) {
  const P = 4, map = c => perm[(c / 13) | 0] * 13 + c % 13, seat = s => (s + rot) % P;
  const hist = [], seen = new Uint8Array(52), voids = [0, 1, 2, 3].map(() => [false, false, false, false]), won = [0, 0, 0, 0];
  for (const row of TRICKS) { const led = M.suitOf(map(row[0])); row.forEach((c, s) => { const m = map(c); hist.push({ seat: seat(s), card: m }); seen[m] = 1; if (M.suitOf(m) !== led) voids[seat(s)][M.suitOf(m)] = voids[seat(s)][M.suitOf(m)]; if (M.suitOf(m) !== led) voids[seat(s)][led] = true; }); won[seat(0)]++; }
  const bids = [0, 0, 0, 0]; [8, 2, 2, 2].forEach((x, s) => { bids[seat(s)] = x; });
  const hand = HAND.map(map).sort((x, y) => x - y), me = seat(0);
  const S = { Pn: P, n: 13, order: [0, 1, 2, 3], turn: me, bids, turned: -1, trump: -1, hist, hand, seen, voids, lens: [8, 8, 8, 8], won, trick: [], led: -1, winCard: -1, winner: me, playedInTrick: 0 };
  const unseen = [...Array(52).keys()].filter(c => !seen[c] && !hand.includes(c));
  return { S, unseen, me, d5: map(C('5D')), c6: map(C('6C')), map };
}
const illegal = (h, voids, me) => h.some((cs, q) => q !== me && cs.some(c => voids[q][M.suitOf(c)]));
// every possible layout, with its weight (bids and plays), and the gap between the two leads on each
function truth(X) { const { S, unseen, me } = X, others = [1, 2, 3].map(k => (me + k) % 4);
  const pools = others.map(q => unseen.filter(c => !S.voids[q][M.suitOf(c)])), lays = [];
  const combos = (pool, k) => { const out = [], cur = []; (function rec(i) { if (cur.length === k) { out.push(cur.slice()); return; } for (let j = i; j <= pool.length - (k - cur.length); j++) { cur.push(pool[j]); rec(j + 1); cur.pop(); } })(0); return out; };
  // the two tight seats first, the third takes what is left
  const tight = others.map((q, i) => i).sort((x, y) => pools[x].length - pools[y].length);
  for (const h1 of combos(pools[tight[0]], 8)) for (const h2 of combos(pools[tight[1]], 8)) { if (h1.some(c => h2.includes(c))) continue;
    const rest = unseen.filter(c => !h1.includes(c) && !h2.includes(c)); if (rest.length !== 8 || rest.some(c => !pools[tight[2]].includes(c))) continue;
    const hands = [null, null, null, null]; hands[me] = S.hand; hands[others[tight[0]]] = h1; hands[others[tight[1]]] = h2; hands[others[tight[2]]] = rest; lays.push(hands); }
  let sum = 0, wt = 0; for (const hands of lays) { let w = 1; for (const q of others) { const full = hands[q].concat(S.hist.filter(e => e.seat === q).map(e => e.card)).sort((x, y) => x - y); w *= M.bidNetProbs(4, 13, -1, q, full, S.bids.slice(0, q))[S.bids[q]] * Math.exp(M.seatPlayLL(S, q, full)); }
    sum += w * (M.playOut(S, S, hands, X.d5, true, me) - M.playOut(S, S, hands, X.c6, true, me)); wt += w; }
  return { count: lays.length, gap: sum / wt }; }
const PERMS = [[0, 1, 2, 3], [1, 0, 3, 2], [2, 3, 0, 1], [3, 2, 1, 0], [1, 2, 3, 0]];
// 1. dealing
{ let bad1 = 0, bad2 = 0, n = 0; const rng = M.mulberry32(1);
  for (let rot = 0; rot < 4; rot++) for (const perm of PERMS) { const X = position(rot, perm); for (let i = 0; i < 100; i++) { n++; bad1 += illegal(M.dealFirstFit(X.unseen, X.S.lens, X.S.voids, 4, rng, X.me), X.S.voids, X.me); bad2 += illegal(M.dealHidden(X.unseen, X.S.lens, X.S.voids, 4, rng, X.me), X.S.voids, X.me); } }
  ok(bad1 === 0, 'the starting deal never breaks a void (' + bad1 + ' of ' + n + ' did)'); ok(bad2 === 0, 'the finished deal never breaks a void (' + bad2 + ' of ' + n + ' did)'); }
// 1b. and the deal stays even: each of the 64 possible layouts comes up equally often
{ const X = position(0, PERMS[0]), rng = M.mulberry32(5), cnt = {}, N = 16000; for (let i = 0; i < N; i++) { const h = M.dealHidden(X.unseen, X.S.lens, X.S.voids, 4, rng, X.me), k = h.map((x, q) => q === X.me ? '' : x.slice().sort((p, q) => p - q).join('.')).join('|'); cnt[k] = (cnt[k] || 0) + 1; }
  const v = Object.values(cnt), worst = Math.max(...v.map(x => Math.abs(x - N / 64) / Math.sqrt(N / 64)));
  ok(v.length === 64 && worst < 4.5, 'the deal is even over the possible layouts: ' + v.length + ' different ones, largest departure ' + worst.toFixed(1) + ' standard errors'); }
// 2. the read against all 64 layouts
{ const keep = M.READ.exact;
  for (const [rot, perm] of [[0, PERMS[0]], [1, PERMS[1]], [2, PERMS[4]], [3, PERMS[2]]]) { const X = position(rot, perm), T = truth(X);
    ok(T.count === 64, 'seat ' + rot + ': ' + T.count + ' layouts are possible (64 expected); diamond 5 beats club 6 by $' + T.gap.toFixed(3) + ' over all of them');
    for (const [Mn, K, lim, who] of [[360, 45, keep, 'game'], [640, 160, M.ASSESS.exact, 'report']]) { M.READ.exact = lim; const S = Object.assign({}, X.S), L = M.readLayouts(S, M.mulberry32(1), Mn, K), nBad = L.picks.filter(h => illegal(h, X.S.voids, X.me)).length;
      const gap = L.picks.reduce((s, h) => s + M.playOut(X.S, X.S, h, X.d5, true, X.me) - M.playOut(X.S, X.S, h, X.c6, true, X.me), 0) / L.picks.length, uniq = new Set(L.picks.map(h => h.map(x => x.slice().sort((p, q) => p - q).join('.')).join('|'))).size;
      ok(nBad === 0, '  ' + who + ' read: no impossible layout among its ' + L.picks.length + ' (' + nBad + ' were)' + (L.exact ? ' [drawn exactly]' : L.seats ? ' [seat by seat]' : L.chain ? ' [walk]' : ' [old read]'));
      ok(Math.abs(gap - T.gap) < 0.6, '  ' + who + ' read: prices the gap at $' + gap.toFixed(2) + ' (all layouts: $' + T.gap.toFixed(2) + '); ' + uniq + ' different layouts'); } }
  M.READ.exact = keep; }
// 3. ordinary play
{ const rng = M.mulberry32(777), rnd = M.mulberry32(778); let calls = 0, bad = 0; const DEALS = +(process.env.DEALS || 300);
  for (let d = 0; d < DEALS; d++) { const deck = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = (rng() * (i + 1)) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const h = [0, 1, 2, 3].map(q => deck.slice(q * 13, q * 13 + 13).sort((x, y) => x - y)), bids = []; for (let q = 0; q < 4; q++) { const p = M.bidNetProbs(4, 13, -1, q, h[q], bids); let u = rng(), bb = 13; for (let x = 0; x <= 13; x++) { u -= p[x]; if (u < 0) { bb = x; break; } } bids.push(bb); }
    let turn = 0; const won = [0, 0, 0, 0], seen = new Uint8Array(52), voids = h.map(() => [false, false, false, false]);
    for (let t = 0; t < 13; t++) { let led = -1, winCard = -1, winner = turn; const trick = [];
      for (let i = 0; i < 4; i++) { const hand = h[turn], lens = h.map(x => x.length), legal = M.legalCards(hand, led);
        if (legal.length > 1 && voids.some((v, q) => q !== turn && v.some(Boolean))) { const unseen = []; h.forEach((x, q) => { if (q !== turn) unseen.push(...x); }); unseen.sort((x, y) => x - y);
          for (let j = 0; j < 3; j++) { calls++; if (illegal(M.dealHidden(unseen, lens, voids, 4, rnd, turn), voids, turn)) bad++; } }
        const c = legal.length === 1 ? legal[0] : M.netChoose({ hand, seen, voids, lens, bids, won, turn, led, winCard, winner, playedInTrick: i, trick, turned: -1, trump: -1, n: 13, P: 4 }, true).card;
        hand.splice(hand.indexOf(c), 1); seen[c] = 1; trick.push(c); if (i === 0) led = M.suitOf(c); else if (M.suitOf(c) !== led) voids[turn][led] = true;
        if (M.beatsCard(c, winCard, -1)) { winCard = c; winner = turn; } turn = (turn + 1) % 4; }
      turn = winner; won[turn]++; } }
  ok(bad === 0, DEALS + ' random 13-card deals played out: no impossible deal in ' + calls + ' calls (' + bad + ' were)'); }
console.log(fail ? fail + ' FAILED' : 'all passed'); process.exit(fail ? 1 : 0);
