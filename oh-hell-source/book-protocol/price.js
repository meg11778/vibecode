/* Pricing one decision for print (12 Dec 2026, Matt Glassman's project; the protocol asked for by the second outside
 * review, section 4).
 *
 *   node price.js <hand.txt> --seat <name> --trick <number> --a <card> --b <card>     a play:  --a 5D --b 6C
 *   node price.js <hand.txt> --seat <name> --bid <number> --vs <number>               a bid
 *   node price.js <hand.txt> --seat <name> --trick <number> --discover                every choice, to pick the pair
 *   node price.js <hand.txt> --seat <name> --discover                                  every bid
 *   options: --batches 24   --k 160 (layouts a batch; deals a batch for a bid: 150)   --seed 1   --threshold 0.25
 *
 * <hand.txt> is the game's "Copy as text" of a played hand. The decision is the named seat's play to that trick (or
 * its bid), priced from what that seat could see then. The two cards need not include the one actually played.
 *
 * WHY THIS IS NOT THE SAME AS THE REPORT IN THE GAME. The report prices every choice on one set of imagined layouts
 * and prints a margin that treats those layouts as independent. They are not (many are copies or near copies), the
 * report may read again if the clock allows, and the card that comes out on top is priced against itself. Good
 * enough for study; not for a figure in a book. Here:
 *   - the pair is NAMED BEFOREHAND (use --discover first, with its own seeds, to choose a challenger);
 *   - 24 complete, independent runs, each with fresh layouts from a fresh seed, a fixed budget, no clock;
 *   - each run gives one number, the average difference between the two choices on that run's layouts;
 *   - the answer is the mean of those 24 numbers, plus or minus t(23) x their spread / root 24.
 * Two further readings are printed when they apply: the same with a four times longer walk (does the answer depend
 * on how long the layouts were shuffled?), and the figure from listing every possible layout (late in a hand).
 * WHAT IT CANNOT TELL YOU: every figure assumes the other players bid and play like these bots, and that everyone
 * plays on as the plain network does. A narrow interval says the sampling is settled, not that the model is right.
 * Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.
 */
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const args = process.argv.slice(2), opt = {}; let file = null;
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) { const k = args[i].slice(2); if (i + 1 < args.length && !args[i + 1].startsWith('--')) opt[k] = args[++i]; else opt[k] = true; } else if (!file) file = args[i]; }
if (!file || !opt.seat) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 9).join('\n') + '\n */'); process.exit(1); }
const pagePath = process.env.OHHELL_PAGE || (fs.existsSync(path.join(__dirname, 'ohhell-play.html')) ? path.join(__dirname, 'ohhell-play.html') : path.join(__dirname, '..', '..', 'ohhell-play.html'));
const pageText = fs.readFileSync(pagePath, 'utf8'), page = pageText.split('\n'), a0 = page.findIndex(l => l.includes('===== cards:')), b0 = page.findIndex(l => l.startsWith('function bustStudy'));
if (a0 < 0 || b0 < 0) throw new Error('page layout not recognised');
let inScript = true; const body = page.slice(a0, b0).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
if (!body.includes('function dealCounts(')) throw new Error('this page is older than 12 Dec 2026 (no legal-deal fix): use the current ohhell-play.html');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({}); const parseCard = s => ["2","3","4","5","6","7","8","9","10","J","Q","K","A"].indexOf(s.slice(0,-1))+13*"SHDC".indexOf(s.slice(-1));\n';
const tmp = path.join(os.tmpdir(), '_ohhell_price_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={parseCard,cardText,assessSetup,assessLayouts,readLayouts,playOut,netCovers,legalCards,equivGroups,mirrorGroups,simulateBid,muFor,auctionFactor,bidAt,READ,ASSESS,mulberry32,suitOf,setKnown:k=>{KNOWN=k;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const beside = (name, ...elsewhere) => fs.existsSync(path.join(__dirname, name)) ? path.join(__dirname, name) : path.join(__dirname, ...elsewhere, name);   // in the zip the helpers sit beside this file
const record = require(beside('handtext.js', '..', 'engine', 'browser-tests'))(fs.readFileSync(file, 'utf8').replace(/\r/g, ''));
const seatIx = record.players.findIndex(x => x.toLowerCase() === String(opt.seat).toLowerCase()); if (seatIx < 0) throw new Error('no seat called ' + opt.seat + ' (seats: ' + record.players.join(', ') + ')');
const BATCHES = +(opt.batches || (opt.discover ? 8 : 24)), SEED = +(opt.seed || 1), THRESH = +(opt.threshold || 0.25), isBid = opt.trick === undefined;
const K = +(opt.k || (isBid ? 150 : M.ASSESS.samples));
const T = { 1: 12.71, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228, 11: 2.201, 15: 2.131, 19: 2.093, 23: 2.069, 31: 2.040, 47: 2.012 };
const tq = df => T[df] || (df < 15 ? 2.2 : 1.96 + 2.5 / df);
const stats = v => { const N = v.length, m = v.reduce((x, y) => x + y, 0) / N, sd = Math.sqrt(v.reduce((x, y) => x + (y - m) * (y - m), 0) / (N - 1)); return { m, sd, half: tq(N - 1) * sd / Math.sqrt(N), N }; };
const money = x => (x < 0 ? '-$' : '+$') + Math.abs(x).toFixed(2);
const card = s => { const t = String(s).toUpperCase().replace('♠', 'S').replace('♥', 'H').replace('♦', 'D').replace('♣', 'C'); return M.parseCard(t); };
const A = M.assessSetup(record, seatIx, true), me = seatIx, trump = A.trump, turned = A.turned;
const lines = [], say = s => { console.log(s); lines.push(s); };
const save = { file: path.basename(file), seat: record.players[me], page: path.basename(pagePath), pageSha256: crypto.createHash('sha256').update(pageText).digest('hex'), seed: SEED, batches: BATCHES, k: K, when: new Date().toISOString() };
M.READ.legal = true; M.READ.strict = !!M.ASSESS.fitOnly; M.READ.exact = Math.max(M.READ.exact || 0, M.ASSESS.exact || 0);
say('Hand: ' + path.basename(file) + '   ' + A.Pn + ' players, ' + A.n + ' cards, trump ' + (trump < 0 ? 'none' : 'SHDC'[trump]) + '.  Seat: ' + record.players[me] + '.  ' + BATCHES + ' independent runs' + (opt.discover ? ' (DISCOVERY: for choosing the pair only)' : '') + ', seed ' + SEED + '.');

function verdict(s, nameA, nameB) {
  const lo = s.m - s.half, hi = s.m + s.half;
  if (lo >= THRESH) return nameA + ' is better by at least ' + money(lo).slice(1) + ' (clear of the $' + THRESH.toFixed(2) + ' line).';
  if (hi <= -THRESH) return nameB + ' is better by at least ' + money(-hi).slice(1) + ' (clear of the $' + THRESH.toFixed(2) + ' line).';
  if (lo > -THRESH && hi < THRESH) return 'The two are within $' + THRESH.toFixed(2) + ' of each other: for practical purposes level.';
  if (lo > 0) return nameA + ' is better, but the gap could be under $' + THRESH.toFixed(2) + '.';
  if (hi < 0) return nameB + ' is better, but the gap could be under $' + THRESH.toFixed(2) + '.';
  return 'Cannot separate them: the interval includes zero and reaches past $' + THRESH.toFixed(2) + ' on at least one side. This is NOT the same as showing they are level.';
}

if (!isBid) {
  // ---------- a play ----------
  const D = A.decisions.find(d => d.trick === +opt.trick - 1); if (!D) throw new Error(record.players[me] + ' has no play in trick ' + opt.trick);
  const st = D.st, useNet = M.netCovers(A.Pn, A.n, trump), legal = M.legalCards(st.hand, st.led);
  const S0 = () => ({ Pn: A.Pn, n: A.n, trump, turned, bids: A.bids, order: A.order, hand: st.hand, seen: st.seen, voids: st.voids, lens: st.lens, turn: me, hist: st.hist });
  const name = c => M.cardText(c);
  say('Trick ' + opt.trick + ': ' + record.players[me] + ', holding ' + st.hand.map(name).join(' ') + (st.trick.length ? '; on the table ' + st.trick.map(name).join(' ') : '; on lead') + '. Played: ' + name(D.card) + '. Continuation: ' + (useNet ? 'plain network' : 'rules engine') + '.');
  const batch = (seed, cards, steps) => { M.setKnown(turned >= 0 ? [turned] : []); const rng = M.mulberry32(seed), was = M.READ.chainSteps; if (steps) M.READ.chainSteps = was * steps;
    const L = useNet ? M.readLayouts(S0(), rng, K * 4, K) : M.assessLayouts(Object.assign({}, A, { rng }), st, K); M.READ.chainSteps = was;
    const sums = cards.map(() => 0); for (const pk of L.picks) { const hands = pk.slice(); hands[me] = st.hand; cards.forEach((c, i) => { sums[i] += M.playOut(A, st, hands, c, useNet, me); }); }
    const uniq = new Set(L.picks.map(h => h.map((x, q) => q === me ? '' : x.slice().sort((p, q2) => p - q2).join('.')).join('|'))).size;
    return { vals: sums.map(x => x / L.picks.length), route: !useNet ? 'rules' : L.exact ? 'exact' : L.seats ? 'seat by seat' : L.chain ? 'walk' : 'old read', uniq, n: L.picks.length, fit: L.fit !== false }; };
  if (opt.discover) {
    const groups = M.mirrorGroups(M.equivGroups(legal, st.seen, st.trick, turned, st.winCard, trump), st.hand, st.seen, st.voids, trump, turned), cards = groups.map(g => g[0]);
    const runs = []; for (let b = 0; b < BATCHES; b++) runs.push(batch(SEED * 100000 + 50000 + b, cards));
    const means = cards.map((c, i) => stats(runs.map(r => r.vals[i])).m), order = cards.map((c, i) => i).sort((x, y) => means[y] - means[x]), top = order[0];
    say('Every choice (cards that are equivalent are shown together), against the one that came out on top. Discovery figures only:');
    for (const i of order) { const s = stats(runs.map(r => r.vals[i] - r.vals[top])); say('   ' + groups[i].map(name).join('=').padEnd(14) + (i === top ? 'top' : money(s.m) + ' ±' + s.half.toFixed(2)) + (groups[i].includes(D.card) ? '   <- played' : '')); }
    if (order.length > 1) say('To price the top two for print (fresh seeds are used automatically):\n   node price.js "' + file + '" --seat ' + record.players[me] + ' --trick ' + opt.trick + ' --a ' + name(cards[order[0]]).replace(/[♠♥♦♣]/, m => 'SHDC'['♠♥♦♣'.indexOf(m)]) + ' --b ' + name(cards[order[1]]).replace(/[♠♥♦♣]/, m => 'SHDC'['♠♥♦♣'.indexOf(m)]));
  } else {
    const ca = card(opt.a), cb = card(opt.b); for (const c of [ca, cb]) if (!legal.includes(c)) throw new Error(name(c) + ' is not a legal play there (legal: ' + legal.map(name).join(' ') + ')');
    const run = steps => { const r = []; for (let b = 0; b < BATCHES; b++) r.push(batch(SEED * 100000 + b + (steps ? 20000 : 0), [ca, cb], steps)); return r; };
    const main = run(0), s = stats(main.map(r => r.vals[0] - r.vals[1])), routes = {}; for (const r of main) routes[r.route] = (routes[r.route] || 0) + 1;
    say('\n' + name(ca) + ' minus ' + name(cb) + ':   ' + money(s.m) + ' ±' + s.half.toFixed(2) + '     (95% interval ' + money(s.m - s.half) + ' to ' + money(s.m + s.half) + '; spread between runs $' + s.sd.toFixed(2) + ')');
    say(verdict(s, name(ca), name(cb)));
    say('How the layouts were made: ' + Object.entries(routes).map(([k, v]) => k + ' in ' + v + ' runs').join(', ') + '; ' + K + ' layouts a run, on average ' + (main.reduce((x, r) => x + r.uniq, 0) / BATCHES).toFixed(0) + ' different' + (main.some(r => !r.fit) ? '; WARNING: ' + main.filter(r => !r.fit).length + ' runs found too few layouts that fit the bids' : '') + '.');
    save.result = { a: name(ca), b: name(cb), mean: +s.m.toFixed(4), half: +s.half.toFixed(4), sd: +s.sd.toFixed(4), runs: main.map(r => +(r.vals[0] - r.vals[1]).toFixed(4)), routes };
    if (routes.walk) { const long = run(4), s2 = stats(long.map(r => r.vals[0] - r.vals[1])), d = Math.abs(s2.m - s.m), tol = Math.sqrt(s.half * s.half + s2.half * s2.half);
      say('With a four times longer walk: ' + money(s2.m) + ' ±' + s2.half.toFixed(2) + (d > tol ? '   <- DIFFERS from the figure above by more than chance allows: the layouts are not well shuffled; do not print either figure.' : '   (agrees)')); save.longWalk = { mean: +s2.m.toFixed(4), half: +s2.half.toFixed(4) }; }
    try { process.env.OHHELL_PAGE = pagePath; const Kk = require(beside('key.js', '..', 'exact-endgame')), SS = Object.assign({ Pn: A.Pn, n: A.n, trump, turned, bids: A.bids, order: A.order, turn: me }, st);
      const key = Kk.answerKey(SS, [[ca], [cb]], Kk.M.mulberry32(SEED * 7919 + 3), { listAll: +(process.env.LISTALL || 200000), draws: 20000 });
      if (key) { const g = key.val[0] - key.val[1]; say((key.how === 'all' ? 'Every possible layout listed (' + key.layouts + '): ' + money(g) : '20,000 exact draws: ' + money(g) + ' ±' + (1.96 * Math.max(key.gapSe[0], key.gapSe[1])).toFixed(2)) + (Math.abs(g - s.m) > s.half + (key.how === 'all' ? 0.02 : 1.96 * Math.max(key.gapSe[0], key.gapSe[1])) ? '   <- OUTSIDE the interval above: look into this hand before printing.' : '   (inside the interval above)')); save.key = { how: key.how, layouts: key.layouts, gap: +g.toFixed(4) }; }
      else say('Listing every layout: not possible here (' + (Kk.answerKey.why || 'position too early in the hand') + ').');
    } catch (e) { say('Listing every layout: not run (' + e.message.split('\n')[0] + ').'); }
  }
} else {
  // ---------- a bid ----------
  const pos = record.bids.findIndex(b => b.seat === me), prior = record.bids.slice(0, pos).map(b => b.bid), hand = record.hands[me].map(M.parseCard).sort((x, y) => x - y), P = A.Pn, n = A.n, mine = record.bids[pos].bid;
  const banned = pos === P - 1 ? n - prior.reduce((x, y) => x + y, 0) : -1;
  say('Bid: ' + record.players[me] + ' is bidder ' + (pos + 1) + ' of ' + P + ', holding ' + hand.map(M.cardText).join(' ') + '; bids before: ' + (prior.join(', ') || 'none') + (banned >= 0 && banned <= n ? '; barred from ' + banned : '') + '. Bid made: ' + mine + '.');
  const batch = seed => { M.setKnown(turned >= 0 ? [turned] : []); const est = M.muFor(hand, trump, n, P, pos), claimed = prior.reduce((x, y) => x + y, 0), adj = Math.max(0, Math.min(n, est * M.auctionFactor(n, P, claimed, P - pos)));
    const r = M.simulateBid(hand, trump, turned, n, P, pos, prior, { bid: M.bidAt(adj, n, banned), est, adj }, seed, { samples: K, window: n, chain: true }); if (r.by !== 'simulation' || !r.table) throw new Error('the bid simulation gave up on this hand'); return r.table; };
  const edge = (t, b) => { const x = t.find(y => y.bid === b); if (!x) throw new Error('a bid of ' + b + ' is not possible there'); return x.edge; };
  if (opt.discover) {
    const runs = []; for (let b = 0; b < BATCHES; b++) runs.push(batch(SEED * 100000 + 50000 + b));
    const bidsAll = runs[0].map(x => x.bid), means = bidsAll.map(b => stats(runs.map(t => edge(t, b))).m), order = bidsAll.map((b, i) => i).sort((x, y) => means[y] - means[x]), top = bidsAll[order[0]];
    say('Every bid, against the one that came out on top. Discovery figures only:');
    for (const i of order.slice(0, 6)) { const b = bidsAll[i], s = stats(runs.map(t => edge(t, b) - edge(t, top))); say('   bid ' + String(b).padEnd(4) + (b === top ? 'top' : money(s.m) + ' ±' + s.half.toFixed(2)) + (b === mine ? '   <- made' : '')); }
    if (order.length > 1) say('To price the top two for print (fresh seeds are used automatically):\n   node price.js "' + file + '" --seat ' + record.players[me] + ' --bid ' + bidsAll[order[0]] + ' --vs ' + bidsAll[order[1]]);
  } else {
    const ba = +opt.bid, bb = +opt.vs; if (!(opt.vs !== undefined)) throw new Error('give the two bids: --bid 2 --vs 3');
    const runs = []; for (let b = 0; b < BATCHES; b++) runs.push(batch(SEED * 100000 + b)); const s = stats(runs.map(t => edge(t, ba) - edge(t, bb)));
    say('\nBid ' + ba + ' minus bid ' + bb + ':   ' + money(s.m) + ' ±' + s.half.toFixed(2) + '     (95% interval ' + money(s.m - s.half) + ' to ' + money(s.m + s.half) + '; spread between runs $' + s.sd.toFixed(2) + ')');
    say(verdict(s, 'Bid ' + ba, 'Bid ' + bb));
    say('Each run: ' + K + ' deals fitted to the bids before (walking sampler), the rest of the table bidding and playing as the bots do.');
    save.result = { a: ba, b: bb, mean: +s.m.toFixed(4), half: +s.half.toFixed(4), sd: +s.sd.toFixed(4), runs: runs.map(t => +(edge(t, ba) - edge(t, bb)).toFixed(4)) };
  }
}
say('\nAll figures assume the other players bid and play like these bots. Code: ' + save.page + ' sha256 ' + save.pageSha256.slice(0, 12) + '.');
if (!opt.discover) { save.text = lines; const out = file.replace(/\.txt$/i, '') + '.priced-' + (isBid ? 'bid' : 'trick' + opt.trick) + '.json'; fs.writeFileSync(out, JSON.stringify(save, null, 1)); console.log('Saved: ' + out); }
