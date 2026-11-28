# Answer key for late positions

Started 27 November 2026, on the recommendation of the outside review (`../outside-review/`).

The game's card reading and its mistake report both estimate one quantity by sampling: each legal card's average
money over every layout of the hidden cards, weighted by how well the layout explains the bids (bidding network) and
the cards played (card-play network, `READ.beta`, `READ.eps`), with the plain network playing on. `key.js` works that
quantity out without the game's sampler. The weight of a layout is a product of one factor per seat (each factor
depends only on that seat's hand and public information), so every hand each seat could hold is listed with its
factor, and layouts are then drawn exactly in proportion to weight, or all listed when few. No fitting budget, no
resampling of a few candidates, no dealing step.

    node key.js <players> <cards> <deals> <seed> [most cards hidden in one hand = 3] [reader seeds = 30] [report seeds = 10] > out.jsonl
    node summary.js out.jsonl ...

Deals are bid by draws from the bidding network and played by the plain network; one late decision a deal is taken
at random. Each line has the key, the live reader's pick on each seed, the report's sums on each seed for the card the
network played, and what every choice earns on the deal as it really lay.

Checks on the key itself: listing every layout and exact drawing (20,000) agree on 44 positions (largest difference
in a gap $0.064, mean $0.003). Against the real deal the key's values are unbiased (-$0.03 +/-0.29).

## First result, 27 November 2026 (`results/`, 109 decisions: 60 at 4 players 7 cards, 50 at 10 cards; 3 or fewer cards hidden in each hand)

- LIVE READER: gives up $0.008 +/-0.005 a late decision against the key (the plain network's own play: $0.155
  +/-0.125). Where the key separates the best card by $0.25 or more (half the decisions) it picks another card 1.8% of
  the time; the plain network 16%. The errors sit in thin reads: reads carried by under 10 layouts are wrong 6.1%
  ($0.043 given up), 10 to 30 layouts 2.5%, over 30 layouts 0.2%.
- REPORT: no inflation seen here (reported cost minus the key's +$0.007 +/-0.012; a play that is really best or level
  is charged $0.012 on average). Plays the key calls fine are flagged as mistakes 0.3% of the time. Plays the key
  calls mistakes are passed as fine 16% of the time and "too close to call" 13% (90 reports from 9 decisions: small).
  Worst case: 4p10 seed 12 deal 32, a $2.15 mistake reported as major 6 times in 10, close 3, fine once, with 4 to 12
  layouts carrying the read.
- So in late positions the sampler is close to its own target, and the trouble that exists is weight collapse (few
  layouts carrying the read), not the selection effect or the early stop the review suggested. Those two were not
  seen to matter HERE; decisions here mostly have two or three choices, and the selection effect grows with the number
  of near-equal choices, so earlier positions are not covered by this.

Limits: 109 decisions, 4 players only; run before the positions the project already knows are troublesome (openings,
mid-hand) because the key needs every possible hand of each seat listed: 3 cards hidden is about 5,000 hands a seat,
5 cards about 300,000. Exact for these beliefs and this continuation only; says nothing about play against people.

## 27 November 2026 (evening): the key's drawing put into the game for late positions. PUBLISHED

`readExact` in `play_template.html`: when the other seats' possible hands number at most `READ.exact` (16,000 for the
bots; `ASSESS.exact` 20,000 for the report), `readLayouts` returns layouts drawn exactly in proportion to weight in
place of the fit-then-resample read. Same 110 decisions, same seeds (`results/after_*.jsonl`, `summary-after-*.txt`):

| | before | after |
|---|---|---|
| reader: given up against the key, a decision | $0.008 +/-0.005 | $0.002 +/-0.002 |
| reader: another card where it matters | 1.8% | 0.5% |
| reads carried by under 30 layouts | 49% of reads | none |
| report: typical miss in a cost | $0.051 | $0.027 |
| report: real mistake passed as fine / "too close" | 16% / 13% | 4.4% / 2.2% |
| report: fine play flagged | 0.3% | 0.1% |

Time for a late read in the workspace: median 56 ms against 822 ms on 11 matched 10-card decisions (no fitting loop);
with three cards hidden a hand it is about level. NOT measured: money over whole deals (the reader's late loss was
under a cent a decision, so little is expected), 5 and 6 players, time on a phone. Test:
`engine/browser-tests/exact_late.js`.

## 28 November 2026: laptop run, 3,284 decisions (`results/laptop-2026-11-28.jsonl`, summary alongside)

Mid-hand (4 or 5 cards hidden a hand) and late 5- and 6-player positions, game as published 27 Nov.
- Late, 5 and 6 players: the exact drawing holds up. Reader gives up $0.003 +/-0.001 (5p8) and $0.007 +/-0.002 (6p6) a
  decision; wrong where it matters 0.4% and 1.2%.
- MID-HAND IS WHERE THE READER LOSES: $0.044 to $0.067 a decision (4p7 0.044 +/-0.005, 4p10 0.063 +/-0.011, 5p8 0.067
  +/-0.011, 6p6 0.063 +/-0.010; 4p12 0.028 +/-0.010), another card 7.6 to 12% of the time where it matters.
- Thin reads are the cause: under 10 layouts carrying the read, wrong 19%; 10 to 30, 9%; over 30, 2%. And 60% of the
  thinnest reads stopped after one batch (the review's point 2).
- The report inflates costs mid-hand (the review's point 3): +$0.072 +/-0.005 overall; with 4 or more choices a play
  that is really best or level is charged $0.14 (2 choices $0.03). Fine plays flagged 0.5%; real mistakes passed as
  fine 13%, "too close" 32%.

## 28 November 2026: the seat-by-seat read for mid-hand positions. PUBLISHED

`readSeats` in `play_template.html` (after `readExact`, before the old read; `READ.seat`, `seatDraw` 6, `seatKeep` 1):
for each other seat, 6M random hands, M of them kept in proportion to the bidding network's probability of its bid,
each weighed by that seat's own plays; layouts are one hand from each seat's sample, the seats taking turns to redraw
by weight among hands that share no card with the others. Same 403 mid-hand decisions as the laptop priced
(`rerun.js`, `compare.js`; `results/seatread-after-2026-11-28.jsonl`, `seatread-compare-2026-11-28.txt`):

| | before | after |
|---|---|---|
| reader: given up against the key, a decision | $0.052 +/-0.008 | $0.022 +/-0.005 |
| reader: another card where it matters | 8.7% | 3.6% |
| with 4 or more choices: given up | $0.077 +/-0.016 | $0.033 +/-0.007 |
| report: cost minus the key's | +$0.089 +/-0.016 | +$0.019 +/-0.010 |
| report: typical miss in a cost | $0.176 | $0.081 |
| report: real mistake passed as fine / "too close" | 16% / 35% | 9% / 16% |
| report: fine play flagged | 0.6% | 0.8% |

Better at every size (4p7, 4p10, 5p8, 6p6; level at 4p12, 41 decisions). Time a read in the workspace: the same or
less (12 matched decisions: 1,718 ms before, 1,076 ms after on average). NOT measured: money over whole deals
(`../read-money-test/`, packaged for the laptop), openings and the first tricks of big rounds (the key cannot reach
them), time on a phone. `exact` limits unchanged.
Seen on the way, not chased: on Matt's 5p3 zero-lead hand the page's own margin for a cost averages $0.11 to $0.13
while 40 repeat reports spread by $0.22, on the published page and the new one alike (in the node harness margin and
spread agree, 0.24 and 0.24), so something in the page's margin for that hand is too small.
