/* The report on a whole game (15 Dec 2026, Matt Glassman).
   A short game is played in the page (four players, rounds of 2 and 3 cards). Then:
   1. the final review offers "Game report"; it runs and shows the four-line table, the list of mistakes and the hand by
      hand table, with one row for every hand of the game;
   2. the sums hold: line 1 less the cost of the bids is line 2; line 2 plus the news is line 3; line 3 plus the rest is
      what you got; and what you got is your money on the saved hands;
   3. the bid is chosen on one sample and priced on another (a bid equal to the best costs exactly nothing);
   4. "Open hand" opens that hand's review; the report is kept, so opening it again is immediate; the saved-hands list
      has a Game report button on the game's last hand and its first button is still Review.
   5. the report says what precision its play figures used and can be worked out again at another.
   Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman. */
const { chromium } = require('playwright'), path = require('path');
const URL = process.argv[2] || 'file://' + path.resolve(__dirname, '../../../ohhell-play.html');
(async () => { const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1180, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e))); let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
  await pg.goto(URL); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const act = async () => { const bid = await pg.$$('#actions .bidbtn:not([disabled])'); if (bid.length) { await bid[Math.min(1, bid.length - 1)].click(); return true; } const cont = await pg.$('#cont'); if (cont && await cont.isVisible()) { await cont.click(); return true; }
    const cards = await pg.$$('#myhand button.card:not([disabled])'); if (cards.length) { await cards[0].click(); return true; } return false; };
  await pg.selectOption('#nPlayers', '4'); await pg.fill('#fromN', '2'); await pg.fill('#toN', '3'); await pg.selectOption('#speed', '250'); await pg.uncheck('#pause'); await pg.click('#start');
  let g = 0; while (g++ < 9000) { if (await pg.isVisible('#rvNew')) break; if (await pg.isVisible('#rvNext')) { await pg.click('#rvNext'); continue; } if (!(await act())) await pg.waitForTimeout(80); }
  const hands = await pg.evaluate(() => JSON.parse(localStorage.getItem('ohhell-play-hands-v1')));
  ok(await pg.isVisible('#rvNew') && hands.length >= 2 && hands.every(h => h.game.of === hands.length), 'a game of ' + hands.length + ' hands was played to the end');
  // 1
  ok(await pg.isVisible('#rvGame'), 'the final review offers a Game report');
  const t0 = Date.now(); await pg.click('#rvGame'); await pg.waitForSelector('#grLadder', { timeout: 280000 }); const sec = (Date.now() - t0) / 1000;
  console.log('     (the report took ' + sec.toFixed(0) + 's for ' + hands.length + ' hands)');
  const txt = await pg.textContent('#gamerep');
  ok(/1 · With your best bid/.test(txt) && /2 · With the bid you made/.test(txt) && /3 · After the opening lead/.test(txt) && /4 · What you actually got/.test(txt), 'the four lines are there');
  ok(/Mistakes, dearest first/.test(txt) && /How to read this/.test(txt), 'so are the list of mistakes and the explanation');
  ok(await pg.$$eval('#grHands tbody tr', x => x.length) === hands.length, 'one row for every hand');
  // 2
  const rep = await pg.evaluate(() => Object.values(window.__ohhell.loadGameReports())[0]), T = rep.totals, tol = 0.011 * hands.length + 0.011;
  const money = hands.reduce((s, h) => s + h.points[0] - h.points.reduce((x, y) => x + y, 0) / h.points.length, 0);
  ok(rep.rows.length === hands.length && T.priced === hands.length, 'every hand is priced');
  ok(Math.abs(T.s1 - T.bidCost - T.s2) < tol, 'line 1 less the cost of the bids is line 2 (' + T.s1 + ' - ' + T.bidCost + ' = ' + T.s2 + ')');
  ok(Math.abs(T.s2 + T.news - T.s3) < tol, 'line 2 plus the news is line 3 (' + T.s2 + ' + ' + T.news + ' = ' + T.s3 + ')');
  ok(Math.abs(T.s3 + T.after - T.actual) < tol, 'line 3 plus the rest is what you got (' + T.s3 + ' + ' + T.after + ' = ' + T.actual + ')');
  ok(Math.abs(T.actualAll - money) < tol, 'what you got is your money on the saved hands ($' + money.toFixed(2) + ')');
  ok(rep.rows.every(x => x.l && typeof x.l.v === 'number' && x.l.se >= 0 && typeof x.l.led === 'boolean'), 'every hand has its worth after the opening lead');
  ok(rep.rows.every(x => x.l.led === (hands.find(h => h.game.hand === x.hand).tricks[0].plays[0].seat === 0)), 'and knows whether you led');
  // 3
  ok(rep.rows.every(x => x.b.best !== x.b.bid || (x.b.cost === 0 && x.b.s1 === x.b.s2)), 'a bid that is the best bid costs exactly nothing');
  ok(rep.rows.every(x => ['ok', 'close', 'minor', 'major'].includes(x.b.verdict)), 'every bid has a verdict');
  // 4
  await pg.click('#grHands .grOpen'); ok(await pg.isVisible('#review') && /Hand 1 of/.test(await pg.textContent('#review h2')), '"Open hand" opens that hand\'s review');
  await pg.click('#grClose'); ok(!(await pg.isVisible('#gamerep')), 'Close shuts the report');
  await pg.evaluate(() => { document.querySelector('#history details').open = true; });
  ok(await pg.$$eval('#histBody button.grHist', x => x.length) === 1, 'the saved-hands list has one Game report button, on the last hand');
  ok(await pg.$eval('#histBody button', x => x.textContent) === 'Review', 'and its first button is still Review');
  const t1 = Date.now(); await pg.click('#histBody button.grHist'); await pg.waitForSelector('#grLadder', { timeout: 5000 });
  ok(Date.now() - t1 < 4000 && await pg.isVisible('#grAgain'), 'opening the report again is immediate (it was kept), with a button to work it out again');
  // 5. precision
  ok(/Play figures at Normal precision \(160 imagined layouts/.test(await pg.textContent('#grPrecLine')), 'the report says what precision it used (Normal, 160 layouts)');
  await pg.selectOption('#grPrec', '4'); await pg.click('#grAgain'); await pg.waitForFunction(() => { const r = Object.values(window.__ohhell.loadGameReports())[0]; return r && r.prec === 4 && document.querySelector('#grLadder'); }, null, { timeout: 280000 });
  const rep4 = await pg.evaluate(() => Object.values(window.__ohhell.loadGameReports())[0]), T4 = rep4.totals;
  ok(rep4.prec === 4 && rep4.layouts === 640 && /Play figures at High precision \(640/.test(await pg.textContent('#grPrecLine')) && await pg.$eval('#grPrec', x => x.value) === '4', 'worked out again at High: 640 layouts, and the report says so');
  ok(Math.abs(T4.s1 - T.s1) < 0.011 && Math.abs(T4.s2 - T.s2) < 0.011 && Math.abs(T4.actual - T.actual) < 0.011, 'the bid figures and the result do not depend on the precision');
  ok(Math.abs(T4.s3 + T4.after - T4.actual) < tol, 'and the sums still hold');
  const kept = await pg.evaluate(() => JSON.parse(localStorage.getItem('ohhell-play-hands-v1')).map(h => h.assessment && h.assessment.prec));
  ok(kept.every(x => x === 4), 'each hand keeps the finer report on your play');
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ').slice(0, 300) : ''));
  console.log(fail ? fail + ' FAILED' : 'all passed'); await b.close(); process.exit(fail ? 1 : 0); })();
