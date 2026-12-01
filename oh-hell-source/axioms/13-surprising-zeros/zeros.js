/* Surprising zero bids (Matt, 1 Dec 2026). Five players, 7 cards, spades trump, second to bid, the first seat has bid 0.
   Hands that look like a one bid (several trumps, side aces, high cards) but are better bid zero.
   MODE=search : deal random hands to the second seat, ask the bidding network for its bid after a zero in front, and
                 print those it bids zero that look strong (3+ trumps, 2+ side aces, a trump honour, or 9+ high-card points).
   MODE=verify : for each hand in a file, play it out at bids 0, 1 and 2 on the same deals. The first seat's hand is
                 random but kept with the bidding network's probability of bidding 0 with it; the seats behind bid as
                 the bots do; the plain network plays every seat. Money = points minus the table's average.
   OHHELL_ENGINE=<folder> MODE=search node zeros.js <hands> <seed>          MODE=verify node zeros.js <deals> <seed> <file>
   Modified work under GPL v3; engine from ohhell-play.html (Jim Agniel's calculator, modified by Matt Glassman). */
const fs = require('fs'), path = require('path'), os = require('os'), ENG = process.env.OHHELL_ENGINE;
const page = fs.readFileSync(path.join(ENG, 'ohhell-play.html'), 'utf8').split('\n');
const a = page.findIndex(l => l.includes('===== cards:')), b = page.findIndex(l => l.startsWith('function bustStudy'));
let inScript = true; const body = page.slice(a, b).filter(l => { const t = l.trim(); if (t.startsWith('</script>')) { inScript = false; return false; } if (t.startsWith('<script')) { inScript = true; return false; } return inScript; }).join('\n');
const stubs = 'const document={getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){}} , window={}, localStorage={getItem:()=>null,setItem(){}}; const $=()=>({});\n';
const tmp = path.join(os.tmpdir(), '_zz_' + process.pid + '.js');
fs.writeFileSync(tmp, stubs + body + '\nmodule.exports={playHandNet,bidNetProbs,vienna,mulberry32,suitOf,setKnown:v=>{KNOWN=v;}};\n})();');
let M; try { M = require(tmp); } finally { fs.unlinkSync(tmp); }
const Pn = 5, n = 7, trump = 0, ME = 1, MODE = process.env.MODE || 'search', count = +process.argv[2], seed = +process.argv[3], rng = M.mulberry32(seed), ri = k => (rng() * k) | 0;
const show = h => h.slice().sort((p, q) => ((p / 13) | 0) - ((q / 13) | 0) || q - p).map(c => '23456789TJQKA'[c % 13] + 'SHDC'[(c / 13) | 0]).join(' ');
const parse = t => t.trim().split(/\s+/).map(x => 'SHDC'.indexOf(x.slice(-1).toUpperCase()) * 13 + '23456789TJQKA'.indexOf(x.slice(0, -1).toUpperCase().replace('10', 'T'))).sort((p, q) => p - q);
const shuffle = d => { for (let i = d.length - 1; i > 0; i--) { const j = ri(i + 1); const t = d[i]; d[i] = d[j]; d[j] = t; } return d; };
if (MODE === 'search') { const seenH = new Set();
  for (let i = 0; i < count; i++) { const turned = ri(13), deck = []; for (let c = 0; c < 52; c++) if (c !== turned) deck.push(c); shuffle(deck); M.setKnown([turned]);
    const hand = deck.slice(0, n).sort((p, q) => p - q), pb = M.bidNetProbs(Pn, n, turned, ME, hand, [0]); if (!(pb[0] >= 0.5)) continue;
    const T = hand.filter(c => c < 13), side = hand.filter(c => c >= 13), aces = side.filter(c => c % 13 === 12).length, kings = side.filter(c => c % 13 === 11).length, hcp = hand.reduce((s, c) => s + Math.max(0, c % 13 - 8), 0), topT = T.length ? T[T.length - 1] % 13 + 2 : 0;
    const tags = []; if (T.length >= 3) tags.push(T.length + ' trumps'); if (aces >= 2) tags.push(aces + ' side aces'); if (topT >= 11) tags.push('trump ' + 'JQKA'[topT - 11]); if (hcp >= 9) tags.push(hcp + ' points'); if (aces + kings >= 3) tags.push('3+ aces and kings');
    if (!tags.length) continue; const key = show(hand); if (seenH.has(key)) continue; seenH.add(key);
    console.log(JSON.stringify({ hand: key, p0: +pb[0].toFixed(2), p1: +pb[1].toFixed(2), trumps: T.length, topT, aces, kings, hcp, tags })); } }
else { const list = fs.readFileSync(process.argv[4], 'utf8').split('\n').map(l => l.split('#')[0].trim()).filter(Boolean);
  for (const line of list) { const mine = parse(line), spadesLeft = []; for (let c = 0; c < 13; c++) if (!mine.includes(c)) spadesLeft.push(c);
    const rec = { hand: show(mine), deals: 0, firstTries: 0, netBid: [0, 0, 0, 0], bid: [0, 1, 2].map(() => ({ m: 0, m2: 0, made: 0, over: 0, tricks: 0 })) };
    for (let d = 0; d < count; d++) { const turned = spadesLeft[ri(spadesLeft.length)]; M.setKnown([turned]); const used = new Set(mine); used.add(turned); const deck = []; for (let c = 0; c < 52; c++) if (!used.has(c)) deck.push(c);
      let first; for (;;) { shuffle(deck); first = deck.slice(0, n).sort((p, q) => p - q); rec.firstTries++; if (rng() < M.bidNetProbs(Pn, n, turned, 0, first, [])[0]) break; }
      const hands = [first, mine]; for (let q = 2; q < Pn; q++) hands.push(deck.slice((q - 1) * n, q * n).sort((p, q2) => p - q2)); const us = [0, 0, rng(), rng(), rng()];
      { const pb = M.bidNetProbs(Pn, n, turned, ME, mine, [0]); let best = 0; for (let z = 1; z <= n; z++) if (pb[z] > pb[best]) best = z; rec.netBid[Math.min(best, 3)]++; } rec.deals++;
      for (let mb = 0; mb <= 2; mb++) { const bids = [0, mb]; let B = mb; for (let q = 2; q < Pn; q++) { const pb = M.bidNetProbs(Pn, n, turned, q, hands[q], bids); let acc = 0, bb = n; for (let z = 0; z <= n; z++) { acc += pb[z]; if (us[q] < acc) { bb = z; break; } }
          if (q === Pn - 1 && bb === n - B) { let bp = -1; for (let z = 0; z <= n; z++) if (z !== n - B && pb[z] > bp) { bp = pb[z]; bb = z; } } bids.push(bb); B += bb; }
        const won = M.playHandNet(hands, bids, trump, Pn, n, turned); let tot = 0; for (let q = 0; q < Pn; q++) tot += M.vienna(bids[q], won[q], n); const money = M.vienna(mb, won[ME], n) - tot / Pn, s = rec.bid[mb];
        s.m += money; s.m2 += money * money; s.tricks += won[ME]; if (won[ME] === mb) s.made++; if (won[ME] > mb) s.over++; } }
    console.log(JSON.stringify(rec)); } }
