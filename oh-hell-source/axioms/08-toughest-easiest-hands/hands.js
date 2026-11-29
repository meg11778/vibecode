/* Toughest and easiest hands (Matt, 29 Nov 2026). First to bid and lead, fixed hand, fixed trump suit.
   For each hand and each bid from 0 to the number of cards: the other cards are dealt at random (a random card of the
   trump suit not in the hand is turned), the other seats bid after ours as the bidding network says the game's bots
   do, and the hand is played out with the plain network in every seat. The same deals and the same bidding dice are
   used for every bid of a hand. Money = own points minus the table's average (Vienna scoring).
   READER=1 makes the game's card-reading bot play OUR seat (slow).  RANDOM=<k> adds k random hands for comparison.
   OHHELL_ENGINE=<folder with ohhell-play.html> node hands.js <P> <n> <trump: S|H|D|C> <deals> <seed> [hands.txt]
   hands.txt: one hand per line, e.g. "AH 2C 2D"  (# starts a comment). One JSON line per hand.
   Modified work under GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const fs = require('fs'), path = require('path'), os = require('os'), ENG = process.env.OHHELL_ENGINE;
const page = fs.readFileSync(path.join(ENG, 'ohhell-play.html'), 'utf8').split('\n');
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_hr_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={readChoose,netChoose,legalCards,beatsCard,bidNetProbs,vienna,mulberry32,suitOf,setKnown:v=>{KNOWN=v;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const Pn = +process.argv[2], n = +process.argv[3], trump = 'SHDC'.indexOf(process.argv[4]), deals = +process.argv[5], seed = +process.argv[6], file = process.argv[7];
const rng = M.mulberry32(seed), ri = k => (rng() * k) | 0, READER = !!process.env.READER, RANDOM = +(process.env.RANDOM || 0), SECS = +(process.env.SECS || 1e9), T0 = Date.now();
const parse = t => t.trim().split(/\s+/).map(x => 'SHDC'.indexOf(x.slice(-1).toUpperCase()) * 13 + '23456789TJQKA'.indexOf(x.slice(0, -1).toUpperCase().replace('10', 'T'))).sort((p, q) => p - q);
const show = h => h.slice().sort((p, q) => (((p / 13) | 0) === trump ? 0 : 1) - (((q / 13) | 0) === trump ? 0 : 1) || q - p).map(c => '23456789TJQKA'[c % 13] + 'SHDC'[(c / 13) | 0]).join(' ');
const list = file ? fs.readFileSync(file, 'utf8').split('\n').map(l => l.split('#')[0].trim()).filter(Boolean).map(l => ({ hand: parse(l), kind: 'listed' })) : [];
for (let i = 0; i < RANDOM; i++) { const d = [...Array(52).keys()]; for (let j = 51; j > 0; j--) { const k = ri(j + 1); [d[j], d[k]] = [d[k], d[j]]; } list.push({ hand: d.slice(0, n).sort((p, q) => p - q), kind: 'random' }); }
const play = (hands, bids, turned, hist0) => { const h = hands.map(z => z.slice()), won = new Array(Pn).fill(0), seen = new Uint8Array(52), voids = h.map(() => [false, false, false, false]), hist = [];
  let turn = 0, led = -1, winCard = -1, winner = 0, i = 0, trick = [];
  for (let left = Pn * n; left > 0; left--) { const lg = M.legalCards(h[turn], led); let c;
    if (lg.length === 1) c = lg[0];
    else if (READER && turn === 0) c = M.readChoose({ Pn, n, trump, turned, bids, order: [...Array(Pn).keys()], hand: h[turn], seen, voids, lens: h.map(z => z.length), won, turn, led, winCard, winner, playedInTrick: i, trick, hist }, rng).card;
    else c = M.netChoose({ hand: h[turn], seen, voids, lens: h.map(z => z.length), bids, won, turn, led, winCard, winner, playedInTrick: i, trick, turned, trump, n, P: Pn }, true).card;
    h[turn].splice(h[turn].indexOf(c), 1); seen[c] = 1; trick.push(c); hist.push({ seat: turn, card: c }); if (i === 0) led = M.suitOf(c); else if (M.suitOf(c) !== led) voids[turn][led] = true; if (M.beatsCard(c, winCard, trump)) { winCard = c; winner = turn; }
    if (++i === Pn) { won[winner]++; turn = winner; i = 0; led = -1; winCard = -1; trick = []; } else turn = (turn + 1) % Pn; }
  let tot = 0, oMade = 0; for (let q = 0; q < Pn; q++) { tot += M.vienna(bids[q], won[q], n); if (q && won[q] === bids[q]) oMade++; } return { money: M.vienna(bids[0], won[0], n) - tot / Pn, tricks: won[0], oMade }; };
for (const item of list) { if (Date.now() - T0 > SECS * 1000) break; const mine = item.hand, rec = { P: Pn, n, trump: 'SHDC'[trump], hand: show(mine), cards: mine, kind: item.kind, deals: 0, netBid: new Array(n + 1).fill(0), tricksDist: [], bid: [] };
  for (let z = 0; z <= n; z++) { rec.bid.push({ k: 0, m: 0, m2: 0, made: 0, over: 0, short: 0, tricks: 0, oMade: 0, tableOver: 0, tableUnder: 0, bySum: {} }); }
  const tr = mine.filter(c => M.suitOf(c) === trump), pool = []; for (let r = 0; r < 13; r++) if (!tr.includes(trump * 13 + r)) pool.push(trump * 13 + r);
  for (let d = 0; d < deals; d++) { const turned = pool[ri(pool.length)]; M.setKnown([turned]); const used = new Set(mine); used.add(turned); const deck = []; for (let c = 0; c < 52; c++) if (!used.has(c)) deck.push(c);
    for (let j = deck.length - 1; j > 0; j--) { const k = ri(j + 1); const t = deck[j]; deck[j] = deck[k]; deck[k] = t; }
    const hands = [mine]; for (let q = 1; q < Pn; q++) hands.push(deck.slice((q - 1) * n, q * n).sort((p, q2) => p - q2));
    const us = []; for (let q = 0; q < Pn; q++) us.push(rng());
    { const pb = M.bidNetProbs(Pn, n, turned, 0, mine, []); let best = 0; for (let z = 1; z <= n; z++) if (pb[z] > pb[best]) best = z; rec.netBid[best]++; }
    rec.deals++;
    for (let mb = 0; mb <= n; mb++) { const bids = [mb]; let B = mb;
      for (let q = 1; q < Pn; q++) { const pb = M.bidNetProbs(Pn, n, turned, q, hands[q], bids); let acc = 0, bb = n; for (let z = 0; z <= n; z++) { acc += pb[z]; if (us[q] < acc) { bb = z; break; } }
        if (q === Pn - 1 && bb === n - B) { let bp = -1; for (let z = 0; z <= n; z++) if (z !== n - B && pb[z] > bp) { bp = pb[z]; bb = z; } } bids.push(bb); B += bb; }
      const r = play(hands, bids, turned), s = rec.bid[mb]; s.k++; s.m += r.money; s.m2 += r.money * r.money; s.tricks += r.tricks; s.oMade += r.oMade; if (r.tricks === mb) s.made++; else if (r.tricks > mb) s.over++; else s.short++; if (B > n) s.tableOver++; if (B < n) s.tableUnder++; } }
  console.log(JSON.stringify(rec)); }
