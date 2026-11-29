/* What if a card were different (29 Nov 2026, Matt Glassman).
   1. The changed hand is a proper hand: every card once, the two cards in each other's places, same bids, every play
      legal, as many tricks as cards, and the recorded play followed card for card up to the break.
   2. Swapping a card nobody's play depended on (two undealt-versus-held low cards that are never decisive) keeps the
      whole line; swapping with a card in the same hand, or two undealt cards, is refused.
   3. In the page: Study > Swap a card and compare; pick two cards; it reviews both hands, shows the result table, the
      side-by-side verdicts and what changed, and keeps it on the saved hand. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), parse = require('./handtext.js');
const URL = process.argv[2] || 'file://' + path.resolve(__dirname, '../../../ohhell-play.html');
const num = s => 'SHDC'.indexOf(s.slice(-1)) * 13 + '23456789TJQKA'.indexOf(s[0] === '1' ? 'T' : s[0]);
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1180, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e))); let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
  await pg.goto(URL); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const r = parse(fs.readFileSync(__dirname + '/hands/matt_4p7_zero.txt', 'utf8')); r.savedAt = 'a';
  const all = new Set(r.hands.flat()), deck = []; for (const s of 'SHDC') for (const k of '23456789TJQKA') deck.push(k + s);
  const undealt = deck.filter(c => !all.has(c) && c !== r.turned);
  // 1: a card West played early, for an undealt card of another suit
  const westFirst = r.tricks.flatMap(k => k.plays).find(p => p.seat === 1).card, other = undealt.find(c => c.slice(-1) !== westFirst.slice(-1) && c.slice(-1) !== r.trump);
  const V = await pg.evaluate(([r, A, B]) => window.__ohhell.variantRecord(r, A, B), [r, num(westFirst), num(other)]);
  const v = V.rec; console.log('swap ' + westFirst + ' (West) with ' + other + ' (not dealt): break ' + JSON.stringify(v.variantOf.breakAt) + ' ' + v.variantOf.why);
  const cards = v.hands.flat(); ok(cards.length === 28 && new Set(cards).size === 28 && v.hands[1].includes(other) && !cards.includes(westFirst), 'the changed hand has every card once and the two cards in each other\'s places');
  ok(JSON.stringify(v.bids.map(x => [x.seat, x.bid])) === JSON.stringify(r.bids.map(x => [x.seat, x.bid])), 'the bids are as they were');
  { const h = v.hands.map(x => x.slice()), tr = v.trump; let legal = true, wonOk = true; const won = [0, 0, 0, 0];
    for (const k of v.tricks) { let led = null, best = null, bs = -1; if (k.plays.length !== 4 || k.plays[0].seat !== k.leader) legal = false;
      for (const p of k.plays) { if (!h[p.seat].includes(p.card)) legal = false; if (led && p.card.slice(-1) !== led && h[p.seat].some(c => c.slice(-1) === led)) legal = false; h[p.seat].splice(h[p.seat].indexOf(p.card), 1); if (!led) led = p.card.slice(-1);
        const beats = best === null || (p.card.slice(-1) === best.slice(-1) ? num(p.card) > num(best) : p.card.slice(-1) === tr); if (beats) { best = p.card; bs = p.seat; } }
      if (bs !== k.winner) wonOk = false; won[k.winner]++; }
    ok(legal && wonOk && v.tricks.length === 7 && JSON.stringify(won) === JSON.stringify(v.won), 'every play is legal, each trick goes to the right seat, seven tricks'); }
  { const brk = v.variantOf.breakAt; let same = true, after = false; r.tricks.forEach((k, ti) => k.plays.forEach((p, i) => { const q = v.tricks[ti].plays[i], before = !brk || ti < brk.trick || (ti === brk.trick && i < brk.index);
      if (before) { const want = p.card === westFirst ? other : p.card === other ? westFirst : p.card; if (q.card !== want || q.seat !== p.seat || q.by !== 'set') same = false; } else if (q.by !== 'set') after = true; }));
    ok(same && (!brk || after), 'the recorded play is followed card for card up to the break; after it the bots play'); }
  // 2
  const two = r.hands[2].slice(0, 2), e1 = await pg.evaluate(([r, A, B]) => window.__ohhell.variantRecord(r, A, B), [r, num(two[0]), num(two[1])]), e2 = await pg.evaluate(([r, A, B]) => window.__ohhell.variantRecord(r, A, B), [r, num(undealt[0]), num(undealt[1])]);
  ok(e1.error && e2.error, 'two cards in the same hand, or two undealt cards, are refused');
  // 3
  const act = async () => { const bid = await pg.$$('#actions .bidbtn:not([disabled])'); if (bid.length) { await bid[Math.min(1, bid.length - 1)].click(); return true; } const cont = await pg.$('#cont'); if (cont && await cont.isVisible()) { await cont.click(); return true; }
    const cs = await pg.$$('#myhand button.card:not([disabled])'); if (cs.length) { await cs[0].click(); return true; } return false; };
  await pg.selectOption('#nPlayers', '4'); await pg.fill('#fromN', '4'); await pg.fill('#toN', '4'); await pg.selectOption('#speed', '250'); await pg.uncheck('#pause'); await pg.click('#start');
  let g = 0; while (g++ < 4000) { if (await pg.isVisible('#rvNew') || await pg.isVisible('#rvNext')) break; if (!(await act())) await pg.waitForTimeout(80); }
  for (let i = 0; i < 20; i++) { if (!(await pg.evaluate(() => document.getElementById('rvStudy').open))) await pg.click('#rvStudy > summary'); try { await pg.click('#rvWhatMenu', { timeout: 1500 }); break; } catch (e) {} }
  await pg.waitForSelector('#rvWhatGo', { state: 'visible' });
  const saved0 = (await pg.evaluate(() => window.__ohhell.loadHands()))[0], mine = saved0.hands[0][0], west = saved0.hands[1][0];
  await pg.selectOption('#rvWhatA', String(num(mine))); await pg.selectOption('#rvWhatB', String(num(west)));
  await pg.click('#rvWhatGo'); await pg.waitForTimeout(200);
  ok(await pg.isVisible('#rvWhatStop'), 'it starts and shows progress with a Stop button');
  await pg.waitForSelector('#rvWhatTable', { timeout: 400000 });
  const txt = await pg.textContent('#rvWhat');
  ok(/change places/.test(txt) && /Money, changed/.test(txt) && /As played/.test(txt) && /With the cards changed/.test(txt), 'it shows the swap, the result both ways and the verdicts side by side');
  ok((await pg.$$('#rvWhatTable tbody tr')).length >= 4, 'the side-by-side table has the bids and the shared plays');
  const saved = (await pg.evaluate(() => window.__ohhell.loadHands()))[0];
  ok(saved.whatif && saved.whatif.rec.hands[0].includes(west) && saved.whatif.rec.hands[1].includes(mine) && saved.whatif.review.seats.length === 4 && saved.review && saved.review.seats.length === 4, 'both reviews and the changed hand are kept on the saved hand');
  ok(await pg.evaluate(() => /every player/i.test(document.getElementById('rvAll').textContent) || document.querySelectorAll('[data-rvseat]').length === 4), 'the hand as played now has its every-player review too');
  if (errs.length) { console.log(errs); fail++; } console.log(fail ? 'FAILED' : 'all passed'); await b.close(); process.exit(fail ? 1 : 0); })();
