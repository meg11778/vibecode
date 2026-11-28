/* Matt's hand of 28 Nov 2026: 5 players, 9 cards, you deal, 3♥ turned (hearts trump). Bids ahead 1 2 2 2.
   You hold 7♥ 6♥ Q♠ 10♠ 8♠ 5♠ 3♠ Q♦ 6♦ and no club. Hooked off 2: zero or one?
   Real deals: your hand and the turned card fixed, the other 36 cards dealt at random from the 42 left, the four seats
   ahead bid by draws from the bidding network; a deal is kept only when they bid exactly 1 2 2 2. Every kept deal is
   then played with you bidding 0 and bidding 1 (network in every seat), and the busts of the zero bid are sorted.
   CLUB=1: on the first club lead (you are void) every sensible card is forced in turn on the same deals.
   RB=n: the game's card-reading bot at that club choice on n sampled positions of each kind.
   node matt_5p9_dealer_zero.js [deals kept] [seed]   (OHHELL_ENGINE = folder holding ohhell-play.html) */
const fs = require('fs'), path = require('path'), os = require('os'), ENG = process.env.OHHELL_ENGINE;
const page = fs.readFileSync(path.join(ENG, 'ohhell-play.html'), 'utf8').split('\n');
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_h4_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={readChoose,netChoose,legalCards,beatsCard,vienna,mulberry32,suitOf,READ,simulateBid,muFor,auctionFactor,bidAt,bidNetProbs,setKnown:v=>{KNOWN=v;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const C = s => { const m = s.match(/^(10|[2-9JQKA])(.)$/), r = { J: 11, Q: 12, K: 13, A: 14 }[m[1]] || +m[1]; return '♠♥♦♣'.indexOf(m[2]) * 13 + r - 2; };
const T = c => (['2','3','4','5','6','7','8','9','10','J','Q','K','A'][c % 13]) + '♠♥♦♣'[Math.floor(c / 13)];
const Pn = 5, n = 9, trump = 1, ME = 4, order = [0, 1, 2, 3, 4], turned = C('3♥'), AHEAD = (process.env.AHEAD || '1,2,2,2').split(',').map(Number);
const hand = (process.env.HAND || '7♥,6♥,Q♠,10♠,8♠,5♠,3♠,Q♦,6♦').split(',').map(C).sort((x, y) => x - y), KEEP = +(process.argv[2] || 3000), seed = +(process.argv[3] || 2811), rng = M.mulberry32(seed);
const SEATS = ['first seat (' + AHEAD[0] + ')', 'second seat (' + AHEAD[1] + ')', 'third seat (' + AHEAD[2] + ')', 'fourth seat (' + AHEAD[3] + ')', 'you'];
M.setKnown([turned]);
function playDeal(hands0, bids, forced) { const h = hands0.map(x => x.slice()), won = [0, 0, 0, 0, 0], seen = new Uint8Array(52), voids = h.map(() => [false, false, false, false]), hist = []; let myPlays = 0;
  let turn = 0, led = -1, winCard = -1, winner = 0, i = 0, trick = [];
  for (let left = Pn * n; left > 0; left--) { const lg = M.legalCards(h[turn], led); let c;
    if (turn === ME && forced && forced.at === myPlays && lg.includes(forced.card)) c = forced.card;
    else if (lg.length === 1) c = lg[0];
    else c = M.netChoose({ hand: h[turn], seen, voids, lens: h.map(x => x.length), bids, won, turn, led, winCard, winner, playedInTrick: i, trick, turned, trump, n, P: Pn }, true).card;
    if (turn === ME) myPlays++;
    h[turn].splice(h[turn].indexOf(c), 1); seen[c] = 1; trick.push(c); hist.push(c);
    if (i === 0) led = M.suitOf(c); else if (M.suitOf(c) !== led) voids[turn][led] = true;
    if (M.beatsCard(c, winCard, trump)) { winCard = c; winner = turn; }
    if (++i === Pn) { won[winner]++; turn = winner; i = 0; led = -1; winCard = -1; trick = []; } else turn = (turn + 1) % Pn; }
  let t = 0; for (let q = 0; q < Pn; q++) t += M.vienna(bids[q], won[q], n);
  return { won, money: M.vienna(bids[ME], won[ME], n) - t / Pn, hist }; }
// tricks of a played deal: leader, winner, your card, your position, the cards
const tricksOf = hist => { const out = []; let leader = 0; for (let t = 0; t < n; t++) { const cs = hist.slice(t * Pn, t * Pn + Pn); let w = 0; for (let j = 1; j < Pn; j++) if (M.beatsCard(cs[j], cs[w], trump)) w = j; const pos = (ME - leader + Pn) % Pn; out.push({ t, leader, winner: (leader + w) % Pn, mine: cs[pos], pos, cs, ledSuit: M.suitOf(cs[0]) }); leader = (leader + w) % Pn; } return out; };
const pool = []; for (let c = 0; c < 52; c++) if (c !== turned && !hand.includes(c)) pool.push(c);
const drawBid = (h, q, prior) => { const pb = M.bidNetProbs(Pn, n, turned, q, h, prior), u = rng(); let acc = 0; for (let x = 0; x <= n; x++) { acc += pb[x]; if (u < acc) return x; } return n; };
const rows = []; let dealt = 0; const t0 = Date.now();
while (rows.length < KEEP) { dealt++; const deck = pool.slice(); for (let i2 = deck.length - 1; i2 > deck.length - 37; i2--) { const j = (rng() * (i2 + 1)) | 0, t = deck[i2]; deck[i2] = deck[j]; deck[j] = t; }
  const hs = []; let ok = true, k = deck.length; const prior = [];
  for (let q = 0; q < 4 && ok; q++) { const h = deck.slice(k - n, k).sort((x, y) => x - y); k -= n; hs.push(h); const bb = drawBid(h, q, prior); if (bb !== AHEAD[q]) ok = false; prior.push(bb); }
  if (!ok) continue; hs.push(hand.slice()); rows.push({ hands: hs }); }
const N = rows.length, mean = v => v.reduce((s, x) => s + x, 0) / v.length, sd = v => { const m = mean(v); return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1) / v.length); };
console.log('hand ' + hand.map(T).join(' ') + ' | dealer, bids ahead ' + AHEAD.join(' ') + ' | ' + dealt + ' deals dealt, ' + N + ' kept (' + (100 * N / dealt).toFixed(2) + '%; ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)');
const banned = n - AHEAD.reduce((s, x) => s + x, 0), cand = (process.env.MYBIDS || '0,1').split(',').map(Number).filter(x => x !== banned);
for (const r of rows) { r.res = {}; for (const mb of cand) r.res[mb] = playDeal(r.hands, AHEAD.concat([mb])); }
console.log('\nyour bid   makes          worth            against bid ' + cand[0] + '      you take 0/1/2/3+          others busted: none/1/2/3/4   average   each seat busted');
for (const mb of cand) { const R = rows.map(r => r.res[mb]), p = R.filter(x => x.won[ME] === mb).length / N, d = rows.map(r => r.res[mb].money - r.res[cand[0]].money), nb = R.map(x => [0, 1, 2, 3].filter(q => x.won[q] !== AHEAD[q]).length);
  console.log('   ' + mb + '      ' + (100 * p).toFixed(1) + '% ±' + (100 * Math.sqrt(p * (1 - p) / N)).toFixed(1) + '   $' + mean(R.map(x => x.money)).toFixed(2).padStart(5) + ' ±' + sd(R.map(x => x.money)).toFixed(2) + '   ' + ((mean(d) >= 0 ? '+' : '') + mean(d).toFixed(2)).padStart(6) + ' ±' + sd(d).toFixed(2) + '     ' + [0, 1, 2, 3].map(t => (100 * R.filter(x => t < 3 ? x.won[ME] === t : x.won[ME] >= 3).length / N).toFixed(0).padStart(3) + '%').join(' ') + '          ' + [0, 1, 2, 3, 4].map(t => (100 * nb.filter(x => x === t).length / N).toFixed(0).padStart(3) + '%').join(' ') + '      ' + mean(nb).toFixed(2) + '     ' + [0, 1, 2, 3].map(q => (100 * R.filter(x => x.won[q] !== AHEAD[q]).length / N).toFixed(0) + '%').join(' ')); }
for (const mb of cand) { const R = rows.map(r => r.res[mb]), mk = R.filter(x => x.won[ME] === mb), ms = R.filter(x => x.won[ME] !== mb), nbf = S2 => mean(S2.map(x => [0, 1, 2, 3].filter(q => x.won[q] !== AHEAD[q]).length)).toFixed(2);
  console.log('  bid ' + mb + ': own bonus worth $' + ((mb === 0 ? 5 + n : 10) * (Pn - 1) / Pn).toFixed(2) + ' | when you make: $' + mean(mk.map(x => x.money)).toFixed(2) + ', others busted ' + nbf(mk) + ' | when you miss: $' + (ms.length ? mean(ms.map(x => x.money)).toFixed(2) : '-') + ', others busted ' + (ms.length ? nbf(ms) : '-')); }

// the zero bid's busts: which card took the first trick, and how
{ const B = rows.filter(r => r.res[0] && r.res[0].won[ME] > 0), cat = {}, bySuit = {}, byTrick = {};
  for (const r of B) { const tr = tricksOf(r.res[0].hist), u = tr.find(x => x.winner === ME), su = M.suitOf(u.mine);
    let mine = hand.slice(); for (const x of tr) { if (x.t === u.t) break; mine.splice(mine.indexOf(x.mine), 1); }
    const legal = M.legalCards(mine, u.pos === 0 ? -1 : u.ledSuit), follow = u.pos > 0 && su === u.ledSuit, sameSuitLower = legal.filter(c => M.suitOf(c) === su && c < u.mine).length;
    const best = u.cs.slice(0, u.pos).reduce((bst, c) => bst < 0 || M.beatsCard(c, bst, trump) ? c : bst, -1), couldDuck = legal.some(c => u.pos > 0 && !M.beatsCard(c, best, trump));
    const how = u.pos === 0 ? 'on lead' : follow ? (su === trump ? 'a trump was led' : 'followed suit') : su === trump ? 'trumped' : 'threw it';
    const k2 = (su === trump ? 'a trump' : su === 2 ? 'a diamond' : su === 0 ? 'a spade' : 'a club') + ' (' + T(u.mine) + '), ' + how + (legal.length === 1 ? ', your only legal card' : u.pos > 0 && !couldDuck ? ', every legal card was above the trick so far' : u.pos > 0 ? ', had a card under the trick so far' : '') + (mine.length <= 2 ? ' [last two tricks]' : ''); cat[k2] = (cat[k2] || 0) + 1;
    const s2 = su === trump ? 'a trump' : su === 2 ? 'a diamond' : 'a spade'; bySuit[s2] = (bySuit[s2] || 0) + 1; const tk = 'trick ' + (u.t + 1); byTrick[tk] = (byTrick[tk] || 0) + 1; }
  console.log('\nbid 0 busts: ' + B.length + ' of ' + N + ' (' + (100 * B.length / N).toFixed(1) + '%). The first trick you took was: ' + Object.keys(bySuit).sort((x, y) => bySuit[y] - bySuit[x]).map(k2 => k2 + ' ' + (100 * bySuit[k2] / B.length).toFixed(1) + '% of busts (' + (100 * bySuit[k2] / N).toFixed(1) + '% of hands)').join(' | '));
  console.log('  at: ' + Object.keys(byTrick).sort().map(k2 => k2 + ' ' + (100 * byTrick[k2] / B.length).toFixed(0) + '%').join(', '));
  for (const k2 of Object.keys(cat).sort((x, y) => cat[y] - cat[x])) if (cat[k2] / B.length >= 0.01) console.log('  ' + (100 * cat[k2] / B.length).toFixed(1).padStart(5) + '% of busts (' + (100 * cat[k2] / N).toFixed(2) + '% of hands)  ' + k2);
  // what the opening lead was, and what you still held at the end of made hands
  const ol = {}; for (const r of rows) { const su = M.suitOf(r.res[0].hist[0]); (ol[su] = ol[su] || []).push(r); }
  console.log('  by opening lead: ' + [0, 1, 2, 3].filter(su => ol[su]).map(su => '♠♥♦♣'[su] + ' ' + (100 * ol[su].length / N).toFixed(0) + '% of hands, zero made ' + (100 * ol[su].filter(r => r.res[0].won[ME] === 0).length / ol[su].length).toFixed(1) + '%').join(' | ')); }

if (process.env.CLUB) { // the first club lead of the hand with bid 0 (you are void): force each card on the same deals
  const set = []; for (const r of rows) { const tr = tricksOf(r.res[0].hist); let mine = hand.slice(), took = 0, found = null;
      for (const x of tr) { if (x.ledSuit === 3 && x.pos > 0) { found = x; break; } if (x.winner === ME) took++; mine.splice(mine.indexOf(x.mine), 1); }
      if (!found || took > 0) continue; const before = found.cs.slice(0, found.pos), topTrump = before.filter(c => M.suitOf(c) === trump).reduce((m, c) => Math.max(m, c), -1), myTr = mine.filter(c => M.suitOf(c) === trump);
      if (!myTr.length) continue; const lowT = Math.min(...myTr), hiT = Math.max(...myTr), kind = topTrump < 0 ? 'nobody ahead has trumped' : topTrump > hiT ? 'trumped ahead, above both your trumps' : topTrump > lowT ? 'trumped ahead, between your trumps' : 'trumped ahead, below both your trumps';
      const opts = {}, add = (name, c) => { if (c != null && mine.includes(c) && !(name in opts)) opts[name] = c; }; const dia = mine.filter(c => M.suitOf(c) === 2), spd = mine.filter(c => M.suitOf(c) === 0);
      if (dia.length) { add('throw the top diamond', Math.max(...dia)); if (dia.length > 1) add('throw the low diamond', Math.min(...dia)); } if (spd.length) add('throw the top spade', Math.max(...spd));
      add('play the higher trump', hiT); if (myTr.length > 1) add('play the lower trump', lowT);
      const L = {}; for (const nm of Object.keys(opts)) { const x = playDeal(r.hands, AHEAD.concat([0]), { at: found.t, card: opts[nm] }); L[nm] = { money: x.money, won: x.won, wonIt: tricksOf(x.hist)[found.t].winner === ME }; }
      set.push({ r, kind, t: found.t, behind: Pn - 1 - found.pos, net: found.mine, mine, L, full: mine.includes(C('Q♦')) && mine.includes(C('6♦')) && myTr.length === 2, before, pos: found.pos }); }
  const show = (label, g) => { if (g.length < 25) return; console.log('\n' + label + ': ' + g.length + ' hands (' + (100 * g.length / N).toFixed(1) + '% of all)'); const names = Object.keys(g[0].L).filter(nm => g.every(x => nm in x.L)), base = names[0];
    for (const nm of names) { const m = g.map(x => x.L[nm].money), d = g.map(x => x.L[nm].money - x.L[base].money), p = g.filter(x => x.L[nm].won[ME] === 0).length / g.length;
      console.log('  ' + nm.padEnd(24) + ' zero made ' + (100 * p).toFixed(1).padStart(5) + '% ±' + (100 * Math.sqrt(p * (1 - p) / g.length)).toFixed(1) + ' | wins this trick ' + (100 * g.filter(x => x.L[nm].wonIt).length / g.length).toFixed(1).padStart(5) + '% | worth $' + mean(m).toFixed(2).padStart(5) + ' | against ' + base + ' ' + (mean(d) >= 0 ? '+' : '') + mean(d).toFixed(2) + ' ±' + sd(d).toFixed(2) + ' | others busted ' + mean(g.map(x => [0, 1, 2, 3].filter(q => x.L[nm].won[q] !== AHEAD[q]).length)).toFixed(2)); }
    const nc = {}; for (const x of g) { const k2 = M.suitOf(x.net) === trump ? 'a trump' : M.suitOf(x.net) === 2 ? (x.net === Math.max(...x.mine.filter(c => M.suitOf(c) === 2)) ? 'top diamond' : 'low diamond') : 'a spade'; nc[k2] = (nc[k2] || 0) + 1; } console.log('  the network itself plays: ' + Object.keys(nc).sort((x, y) => nc[y] - nc[x]).map(k2 => k2 + ' ' + (100 * nc[k2] / g.length).toFixed(0) + '%').join(', ')); };
  const full = set.filter(x => x.full); console.log('\nFIRST CLUB LEAD with no trick taken yet: ' + set.length + ' hands; still holding Q♦ 6♦ 7♥ 6♥: ' + full.length + ' (at trick ' + [0, 1, 2, 3].map(t => (t + 1) + ': ' + (100 * full.filter(x => x.t === t).length / full.length).toFixed(0) + '%').join(', ') + ')');
  show('all, still holding Q♦ 6♦ 7♥ 6♥', full); for (const kind of ['nobody ahead has trumped', 'trumped ahead, above both your trumps', 'trumped ahead, between your trumps', 'trumped ahead, below both your trumps']) show('  ' + kind, full.filter(x => x.kind === kind));
  show('  trumped ahead above both, and you are last to play', full.filter(x => x.kind === 'trumped ahead, above both your trumps' && x.behind === 0)); show('  trumped ahead above both, others still to play', full.filter(x => x.kind === 'trumped ahead, above both your trumps' && x.behind > 0));
  if (process.env.RB) { const prng = M.mulberry32(97); for (const kind of ['nobody ahead has trumped', 'trumped ahead, above both your trumps']) { const g = full.filter(x => x.kind === kind).slice(0, +process.env.RB), cnt = {}, sum = {}, nn = {}; let tot = 0;
      for (const x of g) { const tr = tricksOf(x.r.res[0].hist), seen = new Uint8Array(52), voids = order.map(() => [false, false, false, false]), hist = [], won = [0, 0, 0, 0, 0], lens = [n, n, n, n, n];
        for (const y of tr) { if (y.t === x.t) break; won[y.winner]++; y.cs.forEach((c, j) => { const q = (y.leader + j) % Pn; seen[c] = 1; hist.push({ seat: q, card: c }); lens[q]--; if (M.suitOf(c) !== y.ledSuit) voids[q][y.ledSuit] = true; }); }
        const y = tr[x.t]; let winCard = -1, winner = y.leader; x.before.forEach((c, j) => { const q = (y.leader + j) % Pn; seen[c] = 1; hist.push({ seat: q, card: c }); lens[q]--; if (M.suitOf(c) !== 3) voids[q][3] = true; if (j === 0 || M.beatsCard(c, winCard, trump)) { winCard = c; winner = q; } });
        M.setKnown([turned]); const o = M.readChoose({ Pn, n, trump, turned, bids: AHEAD.concat([0]), order, hand: x.mine.slice(), seen, voids, lens, won, turn: ME, led: 3, winCard, winner, playedInTrick: x.pos, trick: x.before.slice(), hist }, prng);
        const grp = c => M.suitOf(c) === trump ? (c === Math.max(...x.mine.filter(d => M.suitOf(d) === trump)) ? 'higher trump' : 'lower trump') : M.suitOf(c) === 2 ? (c === C('Q♦') ? 'Q♦' : '6♦') : c === Math.max(...x.mine.filter(d => M.suitOf(d) === 0)) ? 'top spade' : 'another spade';
        tot++; cnt[grp(o.card)] = (cnt[grp(o.card)] || 0) + 1; const got = {}; for (const a2 of o.alts) { const gk = grp(a2.card); if (got[gk]) continue; got[gk] = 1; sum[gk] = (sum[gk] || 0) + a2.score; nn[gk] = (nn[gk] || 0) + 1; } }
      console.log('card-reading bot, ' + kind + ' (' + tot + ' positions): ' + Object.keys(sum).sort((p, q) => sum[q] / nn[q] - sum[p] / nn[p]).map(k2 => k2 + ' chosen ' + (100 * (cnt[k2] || 0) / tot).toFixed(0) + '%, $' + (sum[k2] / nn[k2]).toFixed(2)).join(' | ')); } } }

if (process.env.UNDER) { // the first time (bid 0, no trick taken) a suit you are void in is led and someone ahead has trumped above every trump you hold: under-trump or throw?
  const set = []; for (const r of rows) { const tr = tricksOf(r.res[0].hist); let mine = hand.slice(), found = null;
      for (const x of tr) { if (x.winner === ME && x.t < n) { /* took a trick before any chance */ } if (x.pos > 0 && x.ledSuit !== trump && !mine.some(c => M.suitOf(c) === x.ledSuit)) { const before = x.cs.slice(0, x.pos), top = before.filter(c => M.suitOf(c) === trump).reduce((m, c) => Math.max(m, c), -1), myTr = mine.filter(c => M.suitOf(c) === trump);
          if (top >= 0 && myTr.length && top > Math.max(...myTr) && mine.length > myTr.length) { found = { x, mine: mine.slice(), myTr }; break; } }
        if (x.winner === ME) break; mine.splice(mine.indexOf(x.mine), 1); }
      if (!found) continue; const { x, myTr } = found, mn = found.mine, dia = mn.filter(c => M.suitOf(c) === 2), spd = mn.filter(c => M.suitOf(c) === 0), opts = {};
      if (dia.length) opts['throw the top diamond'] = Math.max(...dia); if (spd.length) opts['throw the top spade'] = Math.max(...spd); if (spd.length > 1) opts['throw the lowest spade'] = Math.min(...spd);
      opts['under-trump with the higher trump'] = Math.max(...myTr); if (myTr.length > 1) opts['under-trump with the lower trump'] = Math.min(...myTr);
      const L = {}; for (const nm of Object.keys(opts)) { const y = playDeal(r.hands, AHEAD.concat([0]), { at: x.t, card: opts[nm] }); L[nm] = { money: y.money, won: y.won, first: (tricksOf(y.hist).find(z => z.winner === ME) || {}).mine }; }
      set.push({ r, t: x.t, L, dia, spd, myTr, net: x.mine, behind: Pn - 1 - x.pos, led: x.ledSuit }); }
  const show = (label, g) => { if (g.length < 30) return; console.log('\n' + label + ': ' + g.length + ' hands (' + (100 * g.length / N).toFixed(1) + '% of all)'); const names = Object.keys(g[0].L).filter(nm => g.every(x => nm in x.L)), base = names[0];
    for (const nm of names) { const m = g.map(x => x.L[nm].money), d = g.map(x => x.L[nm].money - x.L[base].money), p = g.filter(x => x.L[nm].won[ME] === 0).length / g.length, bs = g.filter(x => x.L[nm].won[ME] > 0), fs = su => (100 * bs.filter(x => M.suitOf(x.L[nm].first) === su).length / g.length).toFixed(1) + '%';
      console.log('  ' + nm.padEnd(34) + ' zero made ' + (100 * p).toFixed(1).padStart(5) + '% ±' + (100 * Math.sqrt(p * (1 - p) / g.length)).toFixed(1) + ' | worth $' + mean(m).toFixed(2).padStart(5) + ' | against ' + base + ' ' + (mean(d) >= 0 ? '+' : '') + mean(d).toFixed(2) + ' ±' + sd(d).toFixed(2) + ' | later eats: a trump ' + fs(1) + ', a diamond ' + fs(2) + ', a spade ' + fs(0) + ' | others busted ' + mean(g.map(x => [0, 1, 2, 3].filter(q => x.L[nm].won[q] !== AHEAD[q]).length)).toFixed(2)); }
    const nc = {}; for (const x of g) { const k2 = M.suitOf(x.net) === trump ? 'a trump' : M.suitOf(x.net) === 2 ? 'a diamond' : 'a spade'; nc[k2] = (nc[k2] || 0) + 1; } console.log('  the network itself plays: ' + Object.keys(nc).sort((x, y) => nc[y] - nc[x]).map(k2 => k2 + ' ' + (100 * nc[k2] / g.length).toFixed(0) + '%').join(', ')); };
  console.log('\nUNDER-TRUMP OR THROW: a suit you are void in is led, someone ahead has trumped above all your trumps, you have taken no trick: ' + set.length + ' hands (' + (100 * set.length / N).toFixed(1) + '%); at trick ' + [1, 2, 3, 4, 5, 6, 7].map(t => (t + 1) + ': ' + (100 * set.filter(x => x.t === t).length / set.length).toFixed(0) + '%').join(', '));
  const QD = C('Q♦'), D6 = C('6♦');
  show('you hold a diamond and both trumps', set.filter(x => x.dia.length && x.myTr.length === 2));
  show('  ... Q♦ and 6♦, both trumps', set.filter(x => x.dia.length === 2 && x.myTr.length === 2));
  show('  ... Q♦ alone, both trumps', set.filter(x => x.dia.length === 1 && x.dia[0] === QD && x.myTr.length === 2));
  show('  ... 6♦ alone, both trumps', set.filter(x => x.dia.length === 1 && x.dia[0] === D6 && x.myTr.length === 2));
  show('you hold a diamond and one trump', set.filter(x => x.dia.length && x.myTr.length === 1));
  show('you hold no diamond, both trumps (spades to throw)', set.filter(x => !x.dia.length && x.myTr.length === 2));
  show('you hold no diamond, one trump', set.filter(x => !x.dia.length && x.myTr.length === 1)); }
