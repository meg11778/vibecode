# Oh Hell play engine

A neural network that plays the cards in Oh Hell. Four seats, Vienna scoring,
trump rounds of 2 to 12 cards. It was trained first by imitating a
best-response search (rounds 2 to 7), then by self-play (rounds 2 to 12), and
it now plays the simulated deals inside `ohhell.html`. Bidding by the simulated
opponents still comes from the calculator's own bid model.

## Two networks

`net_best.json` (262 inputs) plays four seats with a trump suit, 2 to 12 cards.
`net2_best.json` (291 inputs, trained in `../ohhell-engine-2`) plays four seats
at no trump (2 to 13 cards), five seats (2 to 10) and six seats (2 to 8), with
or without trump. A trial of one network for everything cost 0.15 to 0.25
points a round at four seats with trump, and the second network is 0.1 to 0.5
worse than the first there, so each game goes to the network trained for it
(`netFor` in the calculator's engine). Three seats and one-card rounds are
played by the rules.

Second network against the rules engine in the same seat, generation 8 of its
run (2,500 deals per table; improvement over the previous generation was
+0.77, +0.10, +0.04, +0.04, then about zero):

| table | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4 seats, no trump | +0.22 | +0.49 | +0.63 | +0.92 | +1.24 | +1.49 | +1.39 | +1.74 | +1.78 | +1.97 | +1.79 | +1.72 |
| 5 seats | +0.18 | +0.24 | +0.37 | +0.53 | +0.76 | +1.13 | +1.13 | +1.52 | +1.74 | | | |
| 6 seats | +0.13 | +0.26 | +0.30 | +0.48 | +0.72 | +0.95 | +1.06 | | | | | |

## The twelve-spade hand, and what it changed

Matt Glassman entered every spade but the 3 plus a side deuce, 13 cards, no
trump, and the calculator (network playing) said bid 3 made 1% of the time. The
same hand in diamonds or clubs was fine. Cause: in the second network's input,
suit slot 0 is where trump sits in every trump deal, training shuffled only
slots 1 to 3, and at no trump spades were left in slot 0, so a very long spade
suit was played as if it were trumps. Ordinary deals are unaffected; it shows
from about eight spades and is severe at ten or more (`node freak.js 4 13 0 600`
and `../ohhell-engine-2/ntmap_test2.js`).

Two changes:

- `ntMap`: at no trump a player holding six or more spades has the suits
  relabelled with its shortest suit in slot 0. Long-spade hands recover
  (twelve spades: bids 2 to 10 make 99-100%) and ordinary no-trump deals are
  unchanged (-0.02 +/-0.03 points a round at 13 cards). The reference encoder in
  `../ohhell-engine-2/encode.js` does the same. Retraining with all four suits
  shuffled at no trump would make it unnecessary.
- Two-way pricing in the calculator: every candidate bid is played out with the
  network in the advised seat and again with the rules there (network
  elsewhere), and the better is reported. On ordinary hands it changes only
  hopeless rows; it is there for hands and bids the networks never practised.
  It costs about 1.75 times the playouts, so "Auto" now stops at 2,500
  effective deals.

Still true: the networks trained only at tables where each seat bid what the
bid model would bid on its hand, so play at bids far from a hand's worth, and
on freak distributions (ten-card suits and up), is weak. `freak.js` shows the
network level with or below the rules from a ten-card suit at no trump and an
eleven-card suit with trump.

## Robustness run (11 November 2026)

`net2_best.json` is now generation 11 of a third run (`../ohhell-engine-3`),
started from the previous network (kept as `net2_gen8.json`). Changes: at no
trump training shuffles all four suits (24 ways); on 40% of deals seats bid one
to three tricks off the bid model; on 15% one seat is dealt a long suit and
half the time bids anything. New against old, same seat and deals, 3,000 deals
(`../ohhell-engine-3/cmp.js`; hard = every deal off-bid, half with a long suit):

| table | ordinary deals | hard deals |
|---|---|---|
| 4 seats, 13 cards, no trump | -0.01 +/-0.18 | +0.38 +/-0.16 |
| 4 seats, 8 cards, no trump | -0.07 +/-0.12 | +0.05 +/-0.10 |
| 5 seats, 10 cards | +0.01 +/-0.14 | +0.07 +/-0.13 |
| 5 seats, 6 cards | +0.01 +/-0.09 | +0.02 +/-0.07 |
| 6 seats, 8 cards | -0.12 +/-0.12 | +0.01 +/-0.11 |

So: a clear gain on hard 13-card no-trump deals, nothing measurable elsewhere.
A seat holding a long suit at 13-card no trump, points for that seat with the
rules / old network / new network playing it (`../ohhell-engine-3/freak3.js`,
500 deals, spades, suits not relabelled):

| suit length | formula bid | any bid |
|---|---|---|
| 8 | 9.9 / 10.8 / 11.1 | 6.6 / 6.7 / 7.7 |
| 10 | 9.4 / 8.7 / 9.9 | 7.4 / 5.7 / 7.1 |
| 12 | 7.2 / 3.9 / 7.1 | 8.1 / 5.1 / 7.7 |

The spade fault is gone without `ntMap` (which stays, harmlessly). From an
eleven-card suit the network is level with the rules, not better, and at
"any bid" slightly behind, so two-way pricing stays in the calculator.
Twelve spades and a side deuce, network alone: bids 0 to 9 make 99-100%,
10 97%, 11 79%, 12 57%, 13 39%. Bids 12 and 13 are a guess about whether the
opponents throw all their hearts, so the two add to about 100%.

## Card reading (12-13 November 2026)

**The teacher.** `oh-hell-source/card-reading-test/reader.js` values each card
by playouts, like the rollout teacher, after weighting its imagined layouts of
the hidden cards by how likely the network would have been to make each
opponent's actual plays. One seat against three copies of the network, four
seats with trump, 30 playouts a card:

| scored in | cards | deals | reader over network | plain teacher over network |
|---|---|---|---|---|
| points | 8 | 5,400 | +0.15 +/-0.13 | -0.09 +/-0.13 |
| points | 11 | 2,160 | +0.30 +/-0.25 | -0.22 +/-0.25 |
| money | 6 | 8,000 | +0.18 +/-0.08 | -0.01 +/-0.08 |
| money | 10 | 1,800 | +0.27 +/-0.24 | +0.00 +/-0.22 |

**Distilling it into the network did not work.** A ten-hour run
(`train-network-1-reading`: 156 new inputs for who played what, this teacher,
money scoring, 8 generations) gave a network that was not measurably better
than the one it started from: new against old in one seat among old networks,
in money, +0.02 +/-0.04 (4 cards), -0.03 +/-0.07 (6), +0.05 +/-0.10 (8),
+0.01 +/-0.13 (10), +0.02 +/-0.17 (12), and -0.11 +/-0.08 on hard 8-card
deals. It did play more as a spoiler: a table of four of them makes 4 to 7
points fewer contracts than a table of the old network. Not installed; the
network is kept as `net_g8_reading_418.json`.

**So the game's bots use the teacher directly** (`readChoose` in
`play_template.html`; setting "Bot card play"). In the page, reading seat
against the network, 6 cards, formula bidders: +0.182 +/-0.069 with layouts
kept only when the formula makes exactly each bid (11,000 deals; test-only
setting, it reproduces the reference), +0.101 +/-0.055 with layouts kept in
proportion to each bid's likelihood (17,000 deals; what the game uses, since
its bots bid by simulation and the player bids freely). At 10 cards the looser
version scored +0.15 +/-0.26 (1,500 deals). A first version that weighed bids
and plays together, without drawing layouts to fit the bids first, scored
-0.08 +/-0.06: nearly all the weight fell on a handful of layouts. About 50 to
260 ms a decision in Chromium.

**A seat that has gone over its bid** (`bustStudy`; 3,000 deals, 8 cards,
network in every seat, the reading choice asked in the same positions). Spare
tricks = tricks left less the tricks needed by seats that can still make.

| seat | choice | n | network | reading |
|---|---|---|---|---|
| over, spare tricks remain | leads a boss card when it holds a non-boss | 93 | 94% | 25% |
| over, spare tricks remain | takes the lead in the trick when it could play under | 20 | 100% | 80% |
| over, spare tricks remain | cannot win: throws its highest card | 147 | 20% | 26% |
| over, no spare tricks | leads a boss card | 150 | 89% | 40% |
| over, no spare tricks | takes when it could play under | 37 | 97% | 54% |
| has exactly its bid | cannot win: throws its highest card | 803 | 75% | 42% |

Reading stops most of the cashing of winners that the money scoring makes
wrong. It does not make a busted seat discard like a seat protecting its bid,
and with no spare tricks it looks too reluctant to take. Both follow from the
playouts continuing with the network, which was trained on own points.

## Robustness run for the first network (12 November 2026)

`net_best.json` is now generation 13 of a run in `../ohhell-engine-4`, started
from generation 20 of the first run (kept as `net_gen20.json`): 40% of deals
with off-model bids, 15% with a long suit. New against old, same seat and
deals (`../ohhell-engine-4/cmp.js`; hard = every deal off-bid, half with a long
suit; long = every deal off-bid with a long suit):

| cards | ordinary (5,000) | hard (5,000) | long (4,000) |
|---|---|---|---|
| 5 | -0.04 +/-0.06 | +0.07 +/-0.05 | |
| 8 | -0.05 +/-0.10 | -0.03 +/-0.08 | +0.07 +/-0.07 |
| 10 | -0.03 +/-0.12 | +0.06 +/-0.10 | +0.12 +/-0.09 |
| 12 | +0.06 +/-0.13 | +0.09 +/-0.11 | +0.17 +/-0.10 |

A small gain on long-suit deals, nothing measurable on ordinary ones. The
tables below describe generation 20; the new network is within noise of them.

## Where the first network stands

`net_best.json` is generation 20 of an eight-hour self-play run. Against the
calculator's rules engine in the same seat, same deals and bids (last five
generations averaged, 4,000 deals each):

| cards | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| gain | +0.18 | +0.35 | +0.58 | +0.82 | +1.04 | +1.34 | +1.53 | +1.77 | +2.05 | +2.29 | +2.48 |

Improvement over the previous generation was +0.10, +0.07, +0.06, +0.03, +0.02
for generations 1 to 5 and indistinguishable from zero (each +/-0.025) for
generations 6 to 20.

It also beats the rules engine when its bid is shifted one or two tricks off
what the bid model would choose (`node probe.js`), which the calculator relies
on to price every candidate bid.

## Why self-play stopped improving

The self-play teacher values each card by playing the hand out with the network
(`rollout.js`). Put in one seat against the network alone, same deals and bids
(`node probe.js rollout:net_best.json net_best.json net_best.json <n> <deals> <seed> 0 <playouts>`):

| cards | 20 playouts per card | 100 playouts per card |
|---|---|---|
| 6  | -0.25 +/-0.15 | +0.03 +/-0.13 |
| 9  |               | -0.07 +/-0.23 |
| 10 | -0.26 +/-0.26 |               |
| 12 | +0.10 +/-0.28 |               |

The teacher is no better than the network at either setting, so one-card
lookahead has nothing left to teach it. More generations, a larger network or
more playouts will not move it; a different kind of teacher (deeper search, or
sampling hidden hands from how opponents have played) might.

## Bidding by simulation

`simbid_block.js` chooses a bid by playing candidate bids out with the network
on 150 deals sampled to fit the bids already made (about 0.06 s at 3 cards,
0.5 s at 12). `node simbid.js <n> <deals> <seed>` plays each deal twice, one
seat bidding once from the bid formula and once by simulation, everyone else
bidding from the formula and the network playing every card:

| cards | simulation minus formula | contracts made | bid changed |
|---|---|---|---|
| 3  | +0.13 +/-0.08 | 66.6% -> 69.0% | 14% of hands |
| 5  | +0.29 +/-0.12 | 61.9% -> 65.6% | 30% |
| 7  | +0.46 +/-0.15 | 61.6% -> 65.8% | 39% |
| 9  | +0.72 +/-0.20 | 61.3% -> 66.5% | 46% |
| 10 | +0.68 +/-0.22 | 60.9% -> 65.3% | 49% |
| 12 | +0.65 +/-0.20 | 63.6% -> 68.1% | 53% |

About three changed bids in four are to a lower bid. The bots in
`ohhell-play.html` bid this way.

## Studying hands in the game

`ohhell-play.html` (built by `build_play.py` from `play_template.html`):

- Assessment. After a hand, each of the player's choices is valued by playing
  every legal card out 160 times with the network in every seat, on layouts of
  the hidden cards drawn to fit the bids (weighted by bid likelihood), the
  cards played and shown voids. Cost under 0.25 points is fine, up to 1 minor,
  over 1 major, and a gap within twice its standard error is "too close to
  call". About 1 s for a 7-card hand, 6 s for 13 cards. Fed the network's own
  plays it faults roughly one decision in nine (69 decisions: 59 fine, 2 too
  close, 3 minor, 5 major), so a flag is an opinion, not a proof.
- Setting up a hand. The player picks cards, place in the bidding, trump, and
  optionally any bids and the opening lead. Other hands are dealt by rejection:
  a seat with a set bid must make exactly that bid by the bid formula, and the
  leader must hold the set lead and the play engine must choose it (or an
  equivalent card). Up to 60,000 layouts or 4 seconds.
- Any reviewed hand can be played again, with the same cards or with the same
  seat and hand against new opponents.

### 150 or 500 sampled deals for a bot's bid

`node simbid2.js <n> <deals> <seed> 150 500`: same deals, the test seat bids
once from 150 sampled deals and once from 500; scored in money (points less
the table's average). 12 November 2026:

| cards | deals | 500 over 150, dollars a hand | bids differ | seconds per bid, 150 / 500 |
|---|---|---|---|---|
| 6 | 4,800 | +0.049 +/-0.061 | 12% | 0.17 / 0.56 |
| 10 | 2,100 | +0.017 +/-0.117 | 19% | 0.38 / 1.24 |

No measurable gain, three times the wait: the bots stay at 150. (In money the
formula scored -0.03 and +0.09 a hand on these deals and the 150-deal
simulation +0.23 and +0.67.) The figures shown for the player's own bid use
600, since they are worked out once after the hand.

## In the calculator

`node embed.js net_best.json > netdata.js` and
`node embed.js net2_best.json NET2 > netdata2.js` pack the weights (16-bit,
base64, about 160 KB each); `netblock.js` is the in-page player for both. All
three sit inside the engine section of `ohhell.html`. `node equiv.js` checks
the in-page player against the reference implementations: 98.6% to 100% of
deals end identically, the rest differing through 16-bit rounding on
near-ties. `node assertions.js ohhell.html` runs the calculator's test suite,
58 checks, rules and both networks.

## First network: imitation, rounds 2 to 7

Paired test against the calculator's heuristic: same deals, same bids, the
network swapped into two seats. Gain is Vienna points per round over what the
heuristic scored in the same seats. 20,000 deals per round size.

| cards | gain  | contracts made |
|-------|-------|----------------|
| 2     | +0.16 | 70% -> 72%     |
| 3     | +0.24 | 65% -> 68%     |
| 4     | +0.32 | 62% -> 65%     |
| 5     | +0.49 | 59% -> 64%     |
| 6     | +0.76 | 56% -> 64%     |
| 7     | +0.94 | 54% -> 63%     |

The network matches its teacher within noise and plays a deal in about
0.3 milliseconds; the teacher needs about 200 at seven cards.

## Checks on the network

Single seat, paired, same deals and bids (`node check.js table`, `node check.js exploit ...`).

| cards | net over heuristic, other 3 seats heuristic | net over heuristic, other 3 seats net | best-response search over the net, at a table of nets | same search over the heuristic, at a table of heuristics |
|---|---|---|---|---|
| 2 | +0.21 | +0.14 | +0.04 | +0.21 |
| 3 | +0.35 | +0.21 | +0.06 | +0.42 |
| 4 | +0.52 | +0.55 | +0.15 | +0.74 |
| 5 | +0.71 | +0.70 | -0.08 | +0.84 |
| 6 | +0.95 | +0.86 | +0.02 | +1.20 |
| 7 | +1.12 | +0.95 | -0.06 | +1.46 |

The last two columns are a lower bound on how exploitable each player is: they
show what this particular search can take, not what the best possible opponent
could. At six and seven cards the network column is good to about +/-0.3 and
+/-0.5.

## Self-play

    node overnight.js          # 8 hours; Ctrl+C to stop, run again to resume

Each generation plays rounds of 2 to 12 cards with rollouts from the current
network, trains a new network on the values, and keeps it only if it is not
worse on fresh deals. Progress is in `gens/log.txt`; the best network so far is
`net_best.json`. Needs Node.js and Python with NumPy.

Two short generations run while building this (8,000 decisions per round size):

| cards | generation 1 over heuristic | generation 2 over heuristic | generation 2 over generation 1 |
|---|---|---|---|
| 2-7  | +0.19 to +1.20 | +0.13 to +1.19 | about 0 |
| 8    | +1.41 | +1.32 | +0.14 |
| 9    | +1.40 | +1.48 | +0.16 |
| 10   | +1.67 | +1.66 | +0.36 |
| 11   | +1.67 | +1.94 | +0.30 |
| 12   | +1.76 | +1.98 | +0.33 |

`net_weights.json` is where a new run starts; it is currently a copy of
`net_best.json`. `net_imitation.json` is the first network. The 13-card
no-trump round and other table sizes are not covered.

## Files

| file | what it is |
|------|------------|
| `engine.js` | rules and heuristic, extracted verbatim from `ohhell.html` |
| `table.js` | dealing, bidding and the trick loop, one policy per seat |
| `br.js` | best-response search with inference from the auction (the teacher) |
| `encode.js` | what a seat can see -> 262 network inputs |
| `gen.js` | plays the teacher and writes training data |
| `train.py` | trains the network (NumPy only) |
| `net.js` | runs the trained network in plain JavaScript |
| `net_best.json` | network 1: four seats with trump, rounds 2-12 |
| `net2_best.json` | network 2: four seats no trump, five and six seats |
| `net_weights.json` | starting point for the next self-play run (a copy of `net_best.json`) |
| `net_imitation.json` | the first network, trained on the best-response teacher |
| `evaluate.js` | the paired head-to-head test |
| `check.js` | net-among-nets test and the exploitability probe |
| `rollout.js` | values a card by playing the hand out on sampled deals |
| `selfplay.js` | plays one batch of self-play deals and records the values |
| `arena.js` | paired single-seat match between any two players |
| `overnight.js` | the self-play loop: play, train, test, repeat |
| `probe.js` | paired test with the seat's bid shifted, or with the rollout teacher in the seat |
| `embed.js`, `netblock.js` | pack the weights and play them inside `ohhell.html` |
| `equiv.js` | checks the in-page network against `net.js` |
| `assertions.js` | the calculator's test suite |
| `ohhell.html` | the calculator with the network built in |
| `simbid_block.js`, `simbid.js` | bidding by simulation, and its test against the formula |
| `freak.js` | network against rules for a seat holding a long suit, at and away from the formula bid |
| `ohhell-play.html` | play against three to five bots; built by `build_play.py` from `play_template.html` and the calculator's engine section |

## Reproduce

    node gen.js 7 3260 107 40 data/n7.bin     # one per round size, ~13 min in all
    OUT=net_imitation.json python3 train.py 40   # ~1 min
    node evaluate.js net net_imitation.json   # the table above
    node evaluate.js br 30                    # the teacher, for comparison

`engine.js` is rebuilt from the HTML, never edited: take the lines between the
`===== cards:` and `===== UI =====` markers and append the `module.exports` line.

## Limits

- Every opponent in training and in every test is one of this project's own
  engines, bidding from the calculator's model. Nothing here measures the
  network against people.
- Four to six seats. The calculator falls back to the rules engine for three
  seats and one-card rounds.
- It plays cards. It does not bid; the calculator prices each bid by playing it
  out with the network in every seat.

## 13 November 2026 (evening): card reading at other tables, bid fit, report margins

All figures are dollars per deal for one card-reading seat against the network alone on the same deals, 95% error bars. Measured in the page (`readArena`, `readArena2`), never against people.

**Other tables, opponents bidding by formula** (`readArena`, soft bid fit)

| Table | Deals | Reading over network |
|---|---|---|
| 5 players, 6 cards | 9,900 | +0.05 ± 0.07 |
| 6 players, 5 cards | 9,900 | +0.04 ± 0.05 |
| 5 players, 9 cards | 2,700 | −0.05 ± 0.17 |
| 4 players, 13 cards, no trump | 1,620 | +1.22 ± 0.25 |

The no-trump gain is not yet split between reading the cards and simply playing each choice out (200 deals gave ±0.73, no answer).

**Bid fit with every seat bidding by simulation** (`readArena2`, 6 cards)

| Setting | 4 players (2,100 deals) | 5 players (1,120 deals) |
|---|---|---|
| current (soft) | +0.02 ± 0.15 | +0.06 ± 0.20 |
| soft, only layouts that fit (`strict`) | +0.04 ± 0.16 | −0.03 ± 0.21 |
| twice as tight (`sig:0.5`) | −0.04 ± 0.16 | −0.04 ± 0.22 |
| exact formula bid | −0.15 ± 0.16 | −0.28 ± 0.23 |
| bids only (`noPlay`) | −0.10 ± 0.15 | +0.06 ± 0.21 |

Nothing beats the current setting; the exact fit is worse at 5 players (−0.35 ± 0.23 paired). Simulation bids differ from the formula on about a third of bids. The layout search runs out of tries on about 60% of decisions at 4 players and 80% at 5, then tops up with layouts that ignore the bids. The live game is unchanged. The gain from reading against simulation bidders is not resolved at this sample size.

**Report.** "Worth" levels were being read from trick to trick, which they do not support: each trick draws its own layouts, and late in a hand the weight can sit on about ten of them (Matt's 5-player 8-card hand, tricks 5 and 6: the level swung between −0.4 and +1.9 from run to run while the ranking held). The report (assessment version 4) now shows a ± margin on each level using the effective number of layouts, marks a decision "rough" below 30, draws up to four times the candidates when that happens (capped at about 1.5 s a decision), and adds "as the cards lay": the result on the actual deal if every seat plays on as the bots do after each card played. Both of Matt's hands are in `browser-tests/` (`t19.js`).

## 13 November 2026 (late): reading against simulation bidders, and the no-trump split

Same method (`readArena2`, one card-reading seat against the network on the same deals, dollars per deal, 95% error bars). "Bids only" (`noPlay`) still draws layouts to fit the bids and plays every choice out, but ignores what the opponents have played.

| Table | Deals | Reading over network | Bids only over network | Reading over bids only (paired) |
|---|---|---|---|---|
| 4 players, 6 cards, every seat bidding by simulation | 6,600 | +0.12 ± 0.09 | −0.10 ± 0.09 | +0.22 ± 0.08 |
| 4 players, 13 cards, no trump, formula bids | 2,200 | +1.03 ± 0.22 | +0.51 ± 0.22 | +0.52 ± 0.21 |

So the gain against simulation bidders is real at 4 players and 6 cards (about 12 cents a deal), and it comes from weighing layouts by the opponents' plays: playing out on bid-fitted layouts alone is, if anything, slightly worse than the network. At 13 cards with no trump about half the gain comes from playing each choice out and half from reading the play. The layout search ran out of tries on about 60% of decisions in both. Not measured: 5 and 6 players with simulation bidders at this sample size.

## 14 November 2026: money-scored run of both networks; network 1 replaced

Training: `train-money` (the existing 262- and 291-input networks trained on, every position scored in dollars: $1 a point, each seat paid its points less the table average), five hours each on Matt's laptop. Network 1 ran 5 generations, network 2 ran 6; every generation was accepted, each within a cent or two of the one before, so the logs alone did not settle it. Final against start, one seat swapped, same deals and bids (`arena.js`, dollars a deal, 95%):

| Network | Deals | Other seats | Ordinary deals | Hard deals (off-model bids, long suits) |
|---|---|---|---|---|
| 1 (4 players, trump, 2 to 12 cards) | 330,000 each | previous network | +0.058 ± 0.010 | +0.022 ± 0.009 |
| 1 | 330,000 each | new network | +0.082 ± 0.011 | +0.046 ± 0.009 |
| 2, 4 players no trump (2 to 13) | 180,000 each | previous network | +0.028 ± 0.014 | +0.007 ± 0.011 |
| 2, 5 players (2 to 10) | 135,000 each | previous network | +0.020 ± 0.014 | −0.007 ± 0.011 |
| 2, 6 players (2 to 8) | 105,000 each | previous network | +0.006 ± 0.012 | +0.009 ± 0.010 |

Network 1's gain grows with the round: about 3 cents at 2 cards, 6 at 4 to 9, 8 at 10 to 12. It makes its own bid about half a percentage point less often than the previous network in the same seat; a whole table of it makes 58% of contracts at 7 cards where the previous network's table made 67% (rules 55%). It passes every fixed hand in `assertions.js`.

Network 2 was **not installed**: the gain is one to three cents, and it fails the twelve-spades no-trump hand (bid 3 made 36.5%, bid 5 90.5%, long hearts bid 3 45.5%; the installed network makes each at least 95%).

**A seat that has gone over its bid, with the money network** (`bustStudy`, 3,000 deals, 8 cards, the money network in every seat; compare the table of 13 November):

| seat | choice | n | network | reading |
|---|---|---|---|---|
| over, spare tricks remain | leads a boss card when it holds a non-boss | 117 | 52% (was 94%) | 32% (was 25%) |
| over, spare tricks remain | takes the lead in the trick when it could play under | 32 | 81% | 47% |
| over, spare tricks remain | cannot win: throws its highest card | 304 | 17% | 25% |
| over, no spare tricks | leads a boss card | 184 | 68% (was 89%) | 47% (was 40%) |
| over, no spare tricks | takes when it could play under | 63 | 90% | 76% (was 54%) |
| has exactly its bid | cannot win: throws its highest card | 680 | 74% | 42% |

So the network itself now cashes winners far less after going over, and reading with it is less reluctant to take when a trick must break someone. Discarding high cards after going over has not moved.

**Card reading with the new network 1** (in the page, 4 players, 6 cards, formula bids, 4,200 deals per row; old and new weights in one test page):

| Other seats | new net − old net | reading(old) − old net | reading(new) − new net | reading(new) − reading(old) |
|---|---|---|---|---|
| previous network | +0.08 ± 0.08 | +0.10 ± 0.11 | −0.05 ± 0.11 | −0.07 ± 0.10 |
| new network | +0.02 ± 0.08 | +0.03 ± 0.11 | +0.06 ± 0.11 | +0.05 ± 0.11 |

Reading with the new network is not measurably different from reading with the old one (combined about −0.01 ± 0.07). The pattern, each reading doing better against the network it assumes, is suggestive but inside the error bars. Not measured: reading bots against reading bots, simulation bidding with the new network, and the calculator's bid ranking with it.

Installed: `net_best.json` is the money network (previous kept as `net_gen13_points.json`); `netdata.js`, `ohhell.html`, `ohhell-play.html` rebuilt. The "weights intact" check now asks only that a network table makes more contracts than a rules table (58.2% against 55.0%).

## 14 November 2026 (later): equal results in card reading go to the network's choice

Found by Matt: 5 players, 3 cards, trump hearts. West bid 1 against four zero bids, won trick 1 with the J♠, then led the A♠ holding A♠ and 7♥. The ace cannot lose the trick; the low trump can. On 8,000 layouts the trump lead is worth $0.14 more (West makes 1.9% against 0%; the layouts give a zero bidder a higher trump only 2.8% of the time). With the game's 30 layouts usually none held a higher trump, both leads came out exactly equal, and the equal result went to whichever card came first in card order: the ace, 63 times in 100. `readChoose` now gives equal results to the card the network prefers (`READ.tieNet`, on). The hand is `browser-tests/t22.js` (trump led 100 of 100; 37 of 100 before). New against old on the same deals: +0.002 ± 0.010 (5 players, 3 cards, 4,800 deals), +0.013 ± 0.039 (4 players, 6 cards, 1,000 deals), so no measurable change in results overall.

Also from Matt's hands today (`t21.js`): bid 0 on lead with 2♠ 2♥ and one diamond, 5 players, 3 cards, bids two under. Zero made when leading the diamond / a deuce, 6,000 to 12,000 layouts: 6♦ 97.0 / 95.6%, 7♦ 95.0 / 93.3, 8♦ 92.5 / 90.9, 9♦ 86.3 / 87.5, 10♦ 83.6 / 84.7, J♦ 75.6 / 81.2, A♦ 52.3 / 71.1. The middle diamond is best led at once up to the 8; from the 9 up a deuce is better. `t20.js` checks that "as the cards lay" ends at the actual result.

## 14 November 2026 (midday): more layouts when playouts are short; a Precision setting

`readChoose` played 30 layouts for every decision. It now holds the work (layouts x choices x cards still to be played) near `READ.budget` = 2880, so 30 stays the count when many cards are left and it rises to at most `READ.kMax` = 300 when few are (Matt's West hand, two cards each at five players: 144). The 360 candidates drawn and weighed are unchanged, so there is no extra reading. New against fixed 30 on the same deals, each over the network: +0.015 ± 0.026 (5 players, 3 cards, 13,500 deals), +0.013 ± 0.085 (4 players, 6 cards, 2,700 deals): no measurable difference in results. Time per decision in Chromium, fixed / adaptive: 124 / 128 ms (4 players, 8 cards), 212 / 210 (4 players, 12), 41 / 51 (5 players, 3), 185 / 192 (6 players, 8).

Precision setting (`READ.prec`: Normal 1, High 4, Very high 10; remembered in the browser): multiplies the candidates and layouts of the bots' card reading and the layouts of the report (160, 640, 1,600 per decision). A report made at a lower setting offers "Assess again at the current Precision". At High a bot's decision took 190 to 930 ms in the same timings. Not measured: whether High or Very high plays better. Tests: `browser-tests/t23.js`.

One-card rounds solved for 4, 5 and 6 players: see `../one-card`.

## 14 November 2026 (afternoon): seat values, and the formula's dealer

`../seat-values` (script, data, chart): every seat's average result at every round size, 4 to 6 players, 120,000 deals a square, formula bids, network card play. The dealer is the worst seat everywhere (4 players: -2.15 at 1 card, about -0.35 at 7 to 8, -0.69 at 12), the first seat the best from about 6 cards up, and in the big rounds each later seat does worse than the one before. At one card the bots are within about 0.1 of the solved game (`../one-card`).

The dealer result is largely the bid formula's doing. `auctionFactor` scales a later bidder's estimate by the tricks left over: at 4 players and 10 cards the dealer's average bid is 2.67 against 2.26 for the first seat, and it makes 50%. One seat changed, same deals, seats ahead bidding by formula (`../seat-values/dealer.js`):

| Table | Deals | Dealer, formula | Dealer, no adjustment for bids ahead | Dealer, simulation bid |
|---|---|---|---|---|
| 4 players, 10 cards | 1,200 | -0.46 ± 0.27 | -0.12 (+0.33 ± 0.23 over formula) | +0.20 (+0.66 ± 0.24) |
| 5 players, 10 cards | 700 | -0.68 ± 0.37 | -0.31 (+0.37 ± 0.26) | +0.08 (+0.76 ± 0.30) |
| 4 players, 6 cards | 1,500 | -0.32 ± 0.23 | -0.30 (+0.02 ± 0.17) | +0.12 (+0.44 ± 0.16) |
| 5 players, 6 cards | 1,200 | -0.60 ± 0.26 | -0.57 (+0.03 ± 0.16) | -0.20 (+0.40 ± 0.17) |

With the adjustment halved or removed in every seat at 4 players and 10 cards (30,000 deals): seats +0.45 / +0.01 / 0.00 / -0.46 as it is, +0.32 / -0.05 / -0.02 / -0.25 halved, +0.26 / -0.10 / -0.01 / -0.16 removed. Not yet done: every seat bidding by simulation (`../seat-values-overnight`, running on Matt's laptop), and any change to the formula itself, which is also the opponent model in the calculator, the bid simulation and the card reading.

## 14 November 2026: Jim Agniel's current bid tables against the fork's

Jim's current `ohhell.html` (agniel/vibecode, last changed 26 September 2026) and the fork use the same 13 hand features, the same bid rule and the identical `auctionFactor`. They differ in the coefficient tables (the fork's were refitted in September 2026 to its own card play, 40,000 hands a round size; Jim's are fitted to about 310,000 hands under his play policy) and in the fork's handling of the turned card. One seat bidding from Jim's tables instead of the fork's, same deals, every card played by the fork's networks, 40,000 deals each, dollars a deal:

4 players: 2 cards -0.00 ± 0.01, 3 -0.03 ± 0.01, 4 -0.05 ± 0.01, 5 -0.10 ± 0.02, 6 -0.16 ± 0.02, 7 -0.18 ± 0.03, 8 -0.15 ± 0.03, 10 -0.15 ± 0.04. 5 players: 3 cards -0.01 ± 0.01, 6 -0.12 ± 0.02, 10 -0.36 ± 0.04. 6 players: 4 cards -0.02 ± 0.01, 8 -0.20 ± 0.03.

Jim's tables bid higher (2.60 against 2.43 a hand at 4 players and 10 cards) and differ from the fork's on 2% to 34% of hands. This judges his tables with the fork's card play, which they were not fitted to; it says nothing about his calculator with his own play policy. Script: `../seat-values/jim_cmp.js` (needs a clone of agniel/vibecode).

## 14 November 2026: the report gives Worth at every trick

Matt's choice for the whole-hand view: keep "As the cards lay" and make Worth readable from trick to trick. Assessment version 5: every card of yours is played out, including tricks with one legal card, equivalent cards or a card set in the setup (greyed rows now carry Worth ± margin). The note under the table says what each column answers (Cost: was this the right card; Worth: how was I doing on what I could know; As the cards lay: what actually decided the hand) and points to the Precision setting for comparing Worth across tricks.

Spread of Worth over five repeat reports (standard deviation, dollars), Normal against Very high Precision:

| Hand | Normal (160 layouts) | Very high (1,600) |
|---|---|---|
| Matt's 4 players, 7 cards | 0.38, 0.21, 0.12, 0.09, 0.06, 0, 0 (3 s) | 0.09, 0.08, 0.09, 0.06, 0.02, 0, 0 (18 s) |
| Matt's 5 players, 8 cards | 0.46, 0.40, 0.52, 0.54, 0.39, 0.55, 0.09, 0 (6 s) | 0.07, 0.07, 0.15, 0.29, 0.35, 0.59, 0.01, 0 (39 s) |

So Very high makes the line trustworthy to about 10 cents where the layouts fit the auction, and leaves tricks 4 to 6 of the second hand rough (90 to 200 effective layouts: one seat's bid there fits few layouts). Also fixed: on a phone the saved-hand list in the deal setup made the page 50 px too wide.

## 15 November 2026: second money run installed; seat values with simulation bidding; first bidding network

**Network 1, second money run** (`../train-money-2`, Bagley's desktop: 72 generations at about 12 minutes each, 60,000 records and 8,000 test deals a generation; log in `bagley-log.txt`). The log is flat: gain over the rules averaged in blocks of 12 generations +1.147, +1.152, +1.158, +1.159, +1.160, +1.157; the per-generation gains over the current network sum to +0.08 ± 0.13; 71 of 72 accepted. Final against the installed network, one seat, 330,000 deals a row:

| Other seats | Ordinary deals | Hard deals |
|---|---|---|
| installed network | +0.036 ± 0.010 | +0.037 ± 0.009 |
| the new network | +0.031 ± 0.010 | +0.035 ± 0.008 |

Installed (`net_best.json`; the 14 November network is kept as `net_money_gen5.json`). All 58 assertions pass. Not rerun with it: the over-bid study, the card-reading comparison. The training has levelled off; more generations of the same run are not expected to help.

**Seat values with simulation bidding** (`../seat-values/posmap_sim.json`, `sim_results.jsonl`; Matt's laptop, 18 hours, 7,100 deals a square, each figure ±0.10 to ±0.12). Dealer at 4 players: -2.09, -1.39, -0.75, -0.44, -0.31, -0.17, -0.07, +0.05, +0.04, -0.12, -0.01, -0.25, -0.36 (1 to 13 cards); the formula had -0.35 to -0.69 from 7 cards up. First seat +0.13 to +0.25 from 3 cards up; second seat -0.11 to -0.20 at 7 to 10 cards. At 5 players and 10 cards the dealer is -0.08, at 6 players and 8 cards -0.31. So good bidding removes most of the dealer's big-round loss; the dealer does not measurably pass the first seat. The heat map shows both layers.

**Bidding network** (`../bid-network`, trained on the 957,300 simulated bids that run saved; 102 inputs, 2 x 128, 30 epochs, a few minutes). On 40,000 held-out bids: same bid as the simulation 88.2% (formula 66.4%); gives up $0.050 a bid by the simulation's own prices (formula $0.491); dealer's bids 86.4% and $0.074 (formula 69.1%, $0.535); 4 players 82.6%, 5 players 89.9%, 6 players 92.6%. As a bidder in one seat against the formula, same deals, formula bidders elsewhere, network card play (`evalbid.js`, 24,000 deals a row, about ±0.10 a seat), average over seats: 4 players +0.19 (3 cards), +0.35 (6), +0.45 (8), +0.53 (10), +0.68 (12), +0.88 (13, no trump); 5 players +0.31 (5), +0.51 (8), +0.77 (10); 6 players +0.29 (4), +0.65 (8). Positive in every seat of every row; the dealer bids about 0.3 of a trick lower than the formula. Not yet done: against simulation bidders, and in any of the formula's jobs in the pages.

## 15 November 2026 (later): the twelve-spades hand in money; network 2's money version installed; bidding network wired in

**The twelve-spades "failure" was the test, not the network.** The money-trained network 2 was set aside on 14 November because it made bid 3 only 36% of the time on Matt's twelve-spades no-trump hand. Measured in money (600 deals, that hand in the lead seat, other seats formula bids and the previous network): bid 3, previous network $1.90 ± 0.16 a deal (makes 100%, 1.35 of 3 others broken), money network $4.44 ± 0.29 (makes 45%, takes 8.1 tricks, 2.02 others broken); bid 5, $3.58 against $3.81; bid 8, $6.76 against $6.70. Holding the whole suit and a low bid, running it earns more than making the bid. The calculator's own figures agree (bid 3: $5.24 against $2.10). `assertions.js` now judges bids 2, 3 and 5 on that hand by a money floor (what making the bid exactly earns) and keeps the make-rate checks for bids 6, 8 and 10; both the previous and the new page pass all 58.

**Network 2 replaced** by generation 6 of its money run (`net2_best.json`; previous kept as `net2_gen11_points.json`). Gains measured 14 November: +0.028 ± 0.014 (4 players no trump), +0.020 ± 0.014 (5 players), +0.006 ± 0.012 (6 players); no change on hard deals. The "more contracts than a rules table" margins in `assertions.js` are lowered to 3, 3 and 2 points. Browser tests pass, including full games at 4, 5 and 6 players. A second leg of this run is packaged as `../train-money-2-net2`.

**Bidding network in the engine** (`bidnet_block.js`, built into the game page; both uses are switched off): `simulateBid` with `opt.model:"net"`, card reading with `READ.bid:"net"`. First measurements, all inside their margins: in one seat against today's simulation the network alone is +0.06 ± 0.12 (4 players, 8 cards, 1,800 deals) and +0.05 ± 0.12 (5 players, 8 cards, 1,500); the simulation with the network as its picture of the others +0.08 ± 0.14 and +0.04 ± 0.14 at about 75% more time a bid; the formula -0.31 ± 0.19 and -0.50 ± 0.20. Card reading at a table of simulation bidders, network picture over formula picture: +0.06 ± 0.20 (4 players, 6 cards, 1,000 deals), +0.26 ± 0.25 (5 players, 6 cards, 600); the layout search runs out of tries on 43% of decisions against 58%, and 68% against 82%. The deciding runs are `../bid-network/bidder-test` on a second machine.

## 15 November 2026 (afternoon): network 2, second leg of the money run: flat, not installed

Matt's laptop, five generations (about 47 minutes each). Per-generation gains over the current network: -0.01, -0.01, +0.01, +0.01, -0.01 (each ±0.016). Final against the installed network, one seat, 15,000 deals a round size: 4 players no trump +0.004 ± 0.013 (180,000 deals), 5 players +0.030 ± 0.013 (135,000), 6 players +0.003 ± 0.012 (105,000). Not installed; the run was stopped. With network 1's second leg (+0.04 after 72 generations) this says the money self-play has levelled off for both networks. Log: `../train-money-2-net2/laptop-log.txt`.

## 16 November 2026: mirror-image suits are one choice

Found by Matt: 5 players, 4 cards, on lead at trick 3 with J♠ and J♦, no spade or diamond yet played. The two leads are the same play, but the report priced them a few cents apart. Causes: each of the 160 layouts treats the two suits differently, so the averages differ by chance (on 8,000 layouts: $1.681 against $1.669, margin ±0.055); and the network itself is not exactly suit-symmetric (its scores for the two jacks are -1.78 and -1.83). `mirrorGroups` now joins two side suits when no card of either has been played or turned, nobody has shown out of either, and the seat holds the same ranks in both; the report and the card-reading bots then treat twin cards as one choice. Test `browser-tests/t24.js`.

## 16 November 2026 (later): cards separated only by a card in the current trick

Found by Matt: 5 players, 7 cards, trump diamonds. The 5♦ is led, the ace goes on it, and he holds 6♦ and 4♦. The two are the same play (both lose the trick, and the 5 is then gone), but `equivGroups` kept apart any two cards with a card of the current trick between them, so the report priced them separately and preferred the 4. The rule now also joins them when the higher of the two cannot beat the card winning the trick. It still keeps them apart when the higher one would win (5 led, holding 6 and 4, nothing higher played; or a 5 of trumps ruffing and you hold the 6 and 4 of trumps). Applies to the report, the card-reading bots and the hover figures. Tests: `browser-tests/equiv_rules.js` (13 cases, node) and `t25.js` (the hand).

## 17 November 2026: the bidding network becomes the bots' picture of the other bidders

Bagley's desktop, `../bid-network/bidder-test`, 8 hours, 431,800 deals (results in `../bid-network/bidder-test/results-2026-11-16.jsonl`).

**Bidders in one seat, dollars a deal against the simulation with the formula picture; other seats bid from the bidding network; 29,800 deals a row.**

| Table | Formula | Bidding network alone | Simulation, network picture |
|---|---|---|---|
| 4 players, 3 cards | -0.167 ± 0.027 | -0.003 ± 0.017 | +0.040 ± 0.020 |
| 4 players, 5 cards | -0.288 ± 0.039 | +0.004 ± 0.023 | +0.018 ± 0.026 |
| 4 players, 7 cards | -0.339 ± 0.044 | +0.018 ± 0.028 | +0.027 ± 0.032 |
| 4 players, 9 cards | -0.394 ± 0.048 | +0.009 ± 0.030 | +0.047 ± 0.036 |
| 4 players, 11 cards | -0.515 ± 0.051 | +0.015 ± 0.034 | +0.049 ± 0.039 |
| 4 players, 13 cards | -0.797 ± 0.056 | -0.023 ± 0.037 | +0.419 ± 0.046 |
| 5 players, 4 cards | -0.219 ± 0.033 | +0.021 ± 0.018 | +0.027 ± 0.022 |
| 5 players, 7 cards | -0.354 ± 0.043 | +0.026 ± 0.025 | +0.055 ± 0.031 |
| 5 players, 10 cards | -0.518 ± 0.051 | +0.031 ± 0.029 | +0.130 ± 0.038 |
| 6 players, 4 cards | -0.300 ± 0.033 | +0.002 ± 0.016 | +0.034 ± 0.020 |
| 6 players, 8 cards | -0.476 ± 0.047 | +0.028 ± 0.025 | +0.112 ± 0.035 |

The two simulations chose the same bid on 78% of deals; a bid took 239 ms with the formula picture and 418 ms with the network picture on that machine.

**Card reading in one seat at a table of simulation bidders (formula picture), dollars a deal over the plain network.**

| Table | Deals | Formula picture | Network picture | Network over formula | Layout search out of tries |
|---|---|---|---|---|---|
| 4 players, 4 cards | 14,900 | +0.034 ± 0.034 | +0.065 ± 0.036 | +0.030 ± 0.035 | 35% -> 20% |
| 4 players, 6 cards | 14,850 | +0.074 ± 0.054 | +0.143 ± 0.055 | +0.069 ± 0.055 | 58% -> 42% |
| 4 players, 9 cards | 14,850 | -0.067 ± 0.075 | +0.129 ± 0.074 | +0.196 ± 0.075 | 80% -> 67% |
| 4 players, 12 cards | 14,850 | +0.257 ± 0.088 | +0.433 ± 0.087 | +0.176 ± 0.085 | 86% -> 73% |
| 5 players, 5 cards | 14,850 | +0.072 ± 0.045 | +0.133 ± 0.045 | +0.061 ± 0.045 | 69% -> 52% |
| 5 players, 8 cards | 14,850 | +0.026 ± 0.067 | +0.075 ± 0.067 | +0.049 ± 0.069 | 91% -> 76% |
| 6 players, 5 cards | 14,800 | -0.020 ± 0.043 | +0.081 ± 0.042 | +0.101 ± 0.043 | 82% -> 66% |

Note the formula-picture column: at a table of simulation bidders, card reading with the formula picture is not clearly better than the plain network at 5 and 6 players or at 9 cards. With the network picture it is positive in every row.

**Switched on in the game page:** `SIMBID_MODEL="net"` (the bid simulation weighs deals, bids the seats behind and centres its candidates with the bidding network; where the simulation has nothing to go on the network's own bid stands in) and `READ.bid="net"` (card reading and the report keep a layout with the probability the bidding network gives each seat's bid). Tables the network does not cover (three players, one-card rounds) use the formula as before. In Chromium a dealer's bid at 4 players and 10 cards takes about 0.6 s, up from 0.3 s. Matt's zero-bid hand (first to bid at 5 players with A♥ Q♥ A♦) now bids 1: `browser-tests/t26.js`. Not done: the calculator (`ohhell.html`) still uses the formula as its picture of the bids. Not measured: the two switches together at a table where every seat uses them; the bidding network was trained on bids made with the formula picture, so it should be retrained on the new bids.

## 17 November 2026 (later): hidden cards were dealt unevenly once a seat had shown out of a suit

Found from Matt's hand (4 players, 4 cards, trump hearts, a zero bid): at trick 3 he threw the 10♦ and kept the 4♠, and the report mildly preferred throwing the 4♠. West had shown out of spades and East out of hearts.

**The bug.** `dealHidden` dealt the unseen cards seat by seat, most-restricted seat first, each seat taking the first cards in a shuffled pile that it was allowed to hold. That is not an even draw from the deals that fit: a seat dealt later gets more than its share of the cards the earlier seats could not take. In this hand East was given a spade as its last card 47% of the time; an even deal gives 30%. It only matters once somebody has shown out of a suit.

**The fix.** The first-fit deal is now only a starting point. It is followed by `8 x (cards dealt)` random exchanges, each swapping a seat's card with another seat's card or with an undealt card, and made only if both cards are allowed where they land. Every exchange is its own reverse, so the deals that fit all come up equally often. With no voids the old deal was already even and the exchanges are skipped. `READ.deal="first"` gives the old deal for comparison. Applies to the card-reading bots, the report and the hover figures.

**Checks.** `browser-tests/deal_rules.js` (node): on this hand's position the share of each suit in East's last card matches the exact count; no voids are broken; hand sizes hold. `browser-tests/t27.js`: on Matt's hand, throwing the 10♦ is not marked a mistake in six reports, and at Very high precision costs at most a few cents. Browser tests t9 and t18 to t26 pass.

**Effect on the bots' card play: not measurable at this sample.** One seat reading with each deal against the plain network, bidding-network bidders, same deals: new deal minus old +$0.13 ± 0.26 (4 players, 7 cards, 300 deals) and +$0.04 ± 0.29 (5 players, 6 cards, 300 deals). That rules out a large loss and nothing more.

**Still open on this hand: the reading of East's discard is too confident.** With the even deal the two throws come out level (97.5% against 97.7% of the zero bid made), where bids alone say the 10♦ is right by about 68 cents. The reading puts East's last card at a diamond 3% of the time (bids alone: 34%), because East threw the 5♦ at trick 2 and the network, holding 5♦ 6♣ and another diamond, much prefers to throw the 6♣. The real East held 10♠ 6♣ 5♦ and threw the 5♦, which the network on its own ranks last of the three. The sharpness of the reading (`beta` 2, `eps` 0.02) was tuned against opponents that play the plain network; the game's bots also read cards and stray from it. `readCalib` (a test hook) records what card-reading bots actually choose beside the network's scores, so the sharpness can be fitted to them. Matt's guidance: a seat that has shown out is a certainty and should be used fully; inferences from which card someone chose are probabilities and must be calibrated, and the report should need to be quite sure before preferring to keep a 10 over a 4.

## 17 November 2026 (evening): the sharpness of the card reading, measured. It was not the problem

The entry above guessed that the reading of East's 5♦ discard was over-confident because its sharpness had been tuned against plain-network opponents. Three measurements, all with card-reading bots in every seat and bids drawn from the bidding network (`oh-hell-source/read-calibration/`), say otherwise.

**1. How well the network's scores predict a card-reading bot's play** (`calib_node.js`, `fit.js`). 9,039 choices (4 players, 4 and 6 cards). The bot played the network's first choice 76% of the time. Best fit of `P(card) = (1-eps) softmax(beta x score) + eps/legal`: beta 1.9 (1.7 to 2.0), eps 0.04 (0.03 to 0.05). The published setting is beta 2, eps 0.02: log-likelihood per choice -0.6512 against -0.6485 at the best fit. By kind of choice (754 choices from the second run): leads are less predictable (best beta 1.2), follows more (2.3), throws 1.8. The setting stays.

**2. Is the picture of the hidden cards right, end to end?** (`post_calib.js`, `post_sum.js`). Before each choice the reading's chance that each other seat still holds each suit it has not shown out of was written beside the truth: 7,618 cases at 4 players, 4 and 5 cards.

| The reading said | The seat held the suit | cases |
|---|---|---|
| 1% | 4% ± 2 | 475 |
| 10% | 14% ± 4 | 346 |
| 22% | 25% ± 3 | 881 |
| 40% | 43% ± 3 | 1,447 |
| 60% | 59% ± 2 | 2,040 |
| 76% | 73% ± 2 | 1,541 |
| 89% | 86% ± 3 | 529 |
| 98% | 99% ± 1 | 359 |

Log score -0.553 for the reading, -0.582 for the bids alone. In the 910 cases where the seat had earlier thrown a card of that suit (Matt's case), the reading said 48.3% on average, the truth was 49.6%, and the bids alone said 59.6%; log score -0.545 against -0.631. The reading is a little too sure at the ends there (said 1%: held 8% ± 5; said 90%: held 80% ± 11).

**3. Matt's hand replayed** (`east_truth.js`, `east_truth.txt`). East's choices depend only on East's cards and what everyone has seen, so they can be replayed exactly. For each of the 30 cards East might still hold, a card-reading bot was put in East's seat 200 times at each of East's three turns.

- Holding the 5♦, the 6♣ and **any other diamond**, the bot threw the 5♦ **0 times in 200, for each of the 11 diamonds**. With a lower diamond it throws the 6♣; with a higher one it throws that.
- With a spade as the third card it threw the 5♦ about 20% of the time (the real East, with the 10♠: 22%). With a club from the 7 up: 89 to 100%.
- With an even chance for each card beforehand, East's last card is a club 83.5%, a spade 16.5%, a diamond 0.0%, the 2♠ 2.2%. The reading's own formula on the same footing gives clubs 74.7%, spades 21.2%, diamonds 4.1%.

So against these bots the read is sound and, on this hand, not sure enough: once East throws the 5♦ it holds no other diamond, the 10♦ cannot lose the last trick, and the 4♠ loses it only to the 2♠ (about 2%, and then only if West has no trump and North no higher spade). The report's "level" is right for this table.

**What it does mean.** The bots are predictable. Each one plays the card its own sums rate best, with no mixing, and within a run of touching cards it always plays the one the network prefers (holding 6♦ 5♦ it never plays the 5). A reader gains from that, and the report prices Matt's plays against these bots, not against people: a person in East's seat could throw the 5♦ from 5♦ 2♦ 6♣ and the report's certainty would be wrong. Not done: bots mixing between plays that are close or the same (which would make them harder to read and the reading honestly less sure); a separate, looser reading for study against human-like opponents.

**East's own throw at trick 2 (Matt's follow-up question).** `read-calibration/east_t2.js` replays East's real choice (10♠ 6♣ 5♦, zero bid, hearts led). Priced on many layouts (Very high precision, 40 runs) the throws are worth: 6♣ +$0.29, 5♦ -$0.17, 10♠ -$1.71. Throwing the 6♣ leaves East out of clubs, so the 10♠ can go on a club lead. So the 5♦ was a mistake of about 45 cents by the bot's own sums. It happened because at Normal precision each figure moves about $0.40 from run to run: the bot chose the 5♦ in 24% of 300 runs (the 6♣ 76%, the 10♠ never); at Very high precision 3%. Same cause as the NE queen lead of 16 Nov. Not done: drawing more layouts only when the two best choices are close.

## 17 November 2026 (night): close calls get more layouts

The card-reading bot priced every choice on one batch of layouts. When its two best cards were close, noise decided: East's 5♦ throw above (45 cents worse than the 6♣) came out 24% of the time. `readChoose` now compares its two best choices layout by layout after each batch, and while the gap is under `READ.z` (2) standard errors it reads and plays another batch, up to `READ.rounds` (4) in all. Clear choices cost nothing extra. `READ.rounds=1` is the old behaviour.

**East's throw** (300 runs, node): the 5♦ chosen 24% with one batch, 11% with up to two, 7% with up to four. In Chromium (`browser-tests/t28.js`, 150 runs): 23% to 8%; that choice takes 485 ms on average instead of 162 (longest 757).

**Cost of noise by the bot's own sums** (`read-calibration/regret.js`, `regret_sum.js`, `r_4x4.txt`, `r_4x7.txt`). Card-reading bots in every seat; each choice priced once at 10x precision as the reference, then each setting chooses four times; cost = reference worth of the best card minus that of the card chosen. Times are node on a busy 2-core machine.

| | 4 players, 4 cards (154 choices) | 4 players, 7 cards (116 choices) |
|---|---|---|
| one batch: cost per choice | $0.039 ± 0.016, 278 ms | $0.098 ± 0.036, 439 ms |
| up to 2 batches: saves | $0.018 ± 0.011, 389 ms | $0.018 ± 0.028, 693 ms |
| up to 4 batches: saves | $0.025 ± 0.015, 544 ms (longest 2.6 s) | $0.046 ± 0.035, 1,123 ms (longest 3.0 s) |
| Precision x2 on every choice: saves | $0.018 ± 0.012, 546 ms | $0.034 ± 0.026, 875 ms |

About half of all choices have their two best cards within 50 cents. Small samples: the saving is real at 4 cards and likely at 7; it is not shown to beat simply doubling the Precision for the same time. The reference is the bot's own pricing, so this says the bot follows its own sums better, not that it wins more money: **not measured against opponents** (a few cents a choice would need tens of thousands of deals). Switched on in the game (`READ.rounds=4`); the report's own pricing is unchanged. Phone speed not measured.

## 18 November 2026: seat values with the new bidding; bidding network 2

**Seat values again** (Matt's laptop, 8 hours, `seat-values-overnight-2/results-2026-11-18.jsonl`; 2,000 to 2,200 deals a square, each figure ±$0.15 to ±$0.23; table in `seat-values/posmap_sim2.json`, made by `seat-values/aggregate.js`). Every seat bids by the simulation with the bidding network as its picture. Against the 14 November run (formula picture, 7,100 deals a square):

- The dealer is not lifted. Four players, 7 to 12 cards: −$0.16 a hand on average (squares from −$0.35 to +$0.15). The dealer is ahead of the first seat only at 8 cards (+$0.13, inside the margin).
- Five and six players, big rounds: the dealer is worse. Five players, 7 to 10 cards: −$0.35 on average against −$0.20; six players, 6 to 8 cards: −$0.52 against −$0.39. Pooled over 5 players 9 and 10 cards and 6 players 8 cards the change is about −$0.34 ± 0.14.
- The tables bid more in those rounds: bids add up to more than the tricks in 23% of hands at 5 players 10 cards (11% before), 24% at 6 players 8 cards (11%). Contracts made fall a point or two.
- The first seat stays positive at almost every size.
- Heat map artifact "Oh Hell Seat Values" has this as a third layer, shown first.

**Bidding network 2** (`bid-network/bidnet2.json`; trained on Matt's laptop from 254,250 of the 282,500 bids of that run). Trainer's held-out figures: same bid as the simulation 86.2%, gives up $0.063 a bid (4 players 80.6% / $0.087; 5 players 87.2% / $0.056; 6 players 91.8% / $0.042; dealer 86.2% / $0.082).

Both networks scored on 2,328 fresh bids made here by the game's simulation as published, ten table sizes (`bid-network/fresh-bids-2026-11-18.jsonl`, `bid-network/score_bids.py`):

| | same bid as the simulation | gives up, a bid |
|---|---|---|
| network 1 (installed) | 81.1% | $0.125 |
| network 2 | 85.4% | $0.063 |
| formula | 64.2% | $0.498 |

The two networks choose the same bid 85.1% of the time. So network 2 is the better description of how the bots bid now (the target moved when network 1 became the picture). Whether using it as the picture wins money is **not measured**: `bid-network/network-2-test/` (zip `ohhell-bid2` for Bagley's machine) runs the simulation in one seat with each network as its picture at a table bidding as published, and one card-reading seat with each picture. The same run compares one batch of layouts with up to four on close calls (17 November's change) against opponents. Network 2 is not installed.

## 18 November 2026 (later): cards that are the same play

Matt's choice, after the finding that a bot holding touching cards always played the one the network preferred (holding 6♦ 5♦ it never played the 5, so a reader could rule the 6 out).

- **Bots** (`botPlay`, both card-play settings): the chosen card's group of same-play cards (`equivGroups`, and twin suits under `mirrorGroups` for reading bots) is picked from at random. `READ.anyTouch=false` restores the old habit. By construction the cards in a group play the same, so this should cost a bot nothing; not measured.
- **Card reading** (`readLayouts`): the chance of an opponent's play is now the chance of its group, shared evenly among the group's cards (`READ.touch`). On Matt's discard hand the picture of East's last card is unchanged (diamond 2.9%, club 74.7%). Effect on results not measured; the arenas' opponents play the plain network, which still plays one fixed card of a group, so only live play matches the new reading exactly.
- Not done (Matt undecided): mixing between plays that are close but not the same.
- Test `browser-tests/t29.js`; t19 to t28 and the two play-through tests pass.

**Late seat against second seat** (Matt: at six players seat 5 should be better than seat 2). Pooling the two simulation runs: seat 5 minus seat 2 at six players is +$0.18, +0.17, +0.29, +0.21, +0.11, +0.05, +0.09, −0.00 from 1 to 8 cards (each about ±$0.07 to ±$0.14), +$0.16 ± 0.04 over all sizes. Five players, seat 4 minus seat 2: +$0.15 ± 0.04 over all sizes, positive at every size but 10 cards (−$0.03 ± 0.16). The squares in the 18 November layer that showed the reverse (six players, 7 and 8 cards) are inside its ±$0.20.

## 18 November 2026: Matt's book hand 1, king or two; old reports marked

5 players, 4 cards, spades trump (`hands/matt_5p4_book_hand1.txt`, `browser-tests/t30.js`, `read-calibration/k_or_2.js`). Trick 3: NW (bid 2, has 1) leads the 4♠, NE and East show out, You (bid 1, none) hold K♠ 2♠, West (bid 1, none) plays last with two cards. Matt played the king and lost it to West's lone ace; he remembered the analysis calling the king clearly right and doubted it.

- **Today's method prefers the two**, by about $0.42: 2♠ +$0.94 ± 0.18, K♠ +$0.52 ± 0.21 at Very high precision (network alone: 2♠ −0.88, K♠ −1.19). The two loses only when NW holds the ace (13% in the reading); the king loses when West holds the ace alone (17%).
- **The method before 17 November preferred the king by about $2** (K♠ +$1.71, 2♠ −$0.26 with the uneven deal and the formula picture; +$1.40 against +$0.65 with the uneven deal alone; +$1.35 against +$0.06 with the formula picture alone). With two seats out of spades the uneven deal gave West two spades 57% of the time (even deal: 19%) and the lone ace 9% (17%).
- **At Normal precision the report cannot settle it**: five runs gave the two ahead by $0.40 to $0.68 four times and the king ahead by $0.70 once, each figure ±$0.6.
- **Stored reports**: new reports are version 6. A stored version-5 report is still shown, with a line saying it predates the correction and a button "Assess again with the current method".

**Matt's trump-lead question (18 Nov 2026)**: 5 players, 3 cards, on lead with 9♦ 3♦ 2♣, bid 1, bids 1 0 1 1 1 (`hands/matt_5p3_trump_lead.txt`, `read-calibration/lead_5p3.js`). He led the club; the report preferred a trump. At 10x precision: 3♦ $2.49, 9♦ $2.48, 2♣ $1.32. On 4,000 layouts fitted to the bids, network in every seat after the lead: own bid made 83.5% (3♦), 81.0% (9♦), 77.5% (2♣); opponents busted per hand 1.55, 1.62, 1.21. Where no opponent holds two trumps (62% of layouts) a trump lead makes 92% against about 80% for the club; where someone does (38%) the three leads are within a few points. The 9♦ lead fails outright in the 4.5% of layouts where it wins and no opponent has a second trump (the 3♦ is then a forced second trick). Not a bug; the report stands.

## 18 November 2026: the report shows how often each choice makes your bid

Asked for by Matt for Bust Out (a player who busts sits out the next hand, so the safest line can matter more than the dollars). The report (assessment version 7) has a **Makes** column: the share of the same playouts in which you make your own bid after the card you played. Under "Every choice" each card's make % follows its worth, and a card that makes at least 3 points more often than the card worth most is marked "safest". Cost and the verdict are unchanged (money). A stored version-6 report is shown as it is with a button to assess again and add the figures. `playOut` reports whether its seat made (`playOut.made`). Test `browser-tests/t31.js` (on the trump-lead hand: 3♦ 82%, 9♦ 82%, 2♣ 79% at High precision). Not done: a Bust Out setting that would price the missed hand into bids and plays.

## 19 November 2026: seat values with the new bidding, full sample

Matt's laptop carried the 17 November run on for a second night: 2,236 batches, about 7,200 deals a square (`seat-values-overnight-2/results-2026-11-19.jsonl`, which contains the 18 November file; `seat-values/posmap_sim2.json`). Each figure ±$0.08 to ±$0.13.

- **Later seats do better among the seats that are not dealing** (Matt's point of 18 November). Averages over all sizes, six players: +0.22, +0.14, +0.15, +0.23, +0.32, dealer −1.06; five players: +0.18, +0.12, +0.21, +0.28, dealer −0.79; four players: +0.15, +0.10, +0.22, dealer −0.47. Seat 5 minus seat 2 at six players is positive at every size, +$0.20 ± 0.04 overall, falling from +0.38 at 3 cards to +0.01 ± 0.16 at 8 cards. Five players, seat 4 minus seat 2: +$0.17 ± 0.04, positive at every size. Four players, seat 3 minus seat 2: +$0.10 ± 0.04.
- The first seat is above the second everywhere on average (it leads).
- The dealer: four players 7 to 12 cards −$0.08 on average (earlier bidding −$0.06), best square +$0.06 at 8 cards; five players 7 to 10 cards −$0.35 (−$0.19); six players 6 to 8 cards −$0.49 (−$0.39). The dealer does not pass the first seat at any size.
- With the new bidding the biggest five- and six-player rounds are over-bid about twice as often (23% against 11% at 5 players 10 cards and at 6 players 8 cards) and the dealer is $0.2 to $0.3 worse there (5 players 10 cards −$0.42 against −$0.08; 6 players 8 cards −$0.53 against −$0.31). Four-player rounds are unchanged. Not explained yet.
- The heat map's first layer now uses this sample.

## 19 November 2026: the game page tidied (no engine change)

Asked for by Matt. Nothing under the hood changed; `browser-tests/t32.js` covers the layout.

- **Explanations only on request.** The notes under the report, the bidding figures, the hover figures and the two study set-ups sit behind "Explain this" links (`details.explain`), closed by default.
- **Two menus on every review** in place of nine loose buttons: "Study this hand" (Edit this deal, Play this deal again, Same hand new opponents, then Watch the hand and Open in bid calculator for a chosen seat) and "Save or share" (Copy as text, Save full record, Save for diagram maker). Saved hands has a "Files" menu. Menus close on a choice, a click elsewhere or Escape; on a phone they open as a sheet at the bottom.
- **Edit this deal is always there.** Before, Edit / Play again / New opponents were left out whenever a game was in progress (between hands, or when a saved hand was opened during a game), which is why they came and went. Now they are always offered; during a game the menu says they leave it (finished hands stay saved) and they do.
- **No choice of bot bidding or card play.** The bots always bid by simulation and play with card reading. `bidMode` and `playMode` are hidden inputs, so the engine paths for "formula" and "net" remain for tests.
- **Precision labels**: "Normal: best for just playing", "High: about 4× slower", "Very high: 10× slower, best for study".
- Shorter line under the title.

## 19 November 2026 (later): back to your game after studying; a precision choice inside the report

Both asked for by Matt after the tidy-up. No engine change. Test `browser-tests/t33.js`.

- **A game is set aside, not ended, when you study a hand.** Choosing Edit this deal, Play this deal again or Same hand, new opponents during a game parks the whole game (`parkGame`), wherever it stands: between hands or in the middle of one. "Back to your game" then appears on the start screen (with "End that game"), beside the table while a study hand is played, and on every review. `resumeGame` puts back the review of the hand just finished, or the table with the same cards and whoever was to act. The parked game's timers hand their next step to it instead of running; tokens come from a counter that is never reused (`epoch`), so nothing from a study hand can fire into the game. Starting another game with Deal leaves the parked one waiting.
- **"Precision of this report"** under each report (Normal / High / Very high) re-does that one report at the chosen level (`ASSESS.prec`) and leaves the game's Precision alone, so the bots can play at Normal while a hand is studied at Very high. The start-screen Precision still sets the bots' level and the level of new reports.

## 20 November 2026: seat values with the new bidding, three nights

3,464 batches, about 11,200 deals a square (`seat-values-overnight-2/results-2026-11-20.jsonl`, which contains the earlier files). Each figure ±$0.06 to ±$0.10. The picture of 19 November holds and is smoother:

- Seat averages over all sizes: four players +0.16 +0.10 +0.21, dealer −0.47; five players +0.17 +0.12 +0.21 +0.29, dealer −0.78; six players +0.22 +0.13 +0.15 +0.24 +0.33, dealer −1.07.
- Six players, seat 5 minus seat 2: +0.18 +0.26 +0.33 +0.25 +0.22 +0.17 +0.12 +0.04 from 1 to 8 cards (±0.06 to ±0.13), +$0.21 ± 0.03 overall. Five players, seat 4 minus seat 2: positive at every size, +$0.18 ± 0.03. Four players, seat 3 minus seat 2: +$0.10 ± 0.03.
- Dealer minus first seat is negative at every size: at four players −0.23 −0.16 −0.28 −0.30 −0.08 −0.35 from 7 to 12 cards (±0.14); at five players −0.44 to −0.65 from 7 to 10 cards; at six players −0.64 to −0.80 from 6 to 8 cards.
- The dealer against the table: four players 7 to 12 cards −$0.07 on average (+$0.01 at 8 cards); five players 7 to 10 cards −$0.35 (earlier bidding −$0.19); six players 6 to 8 cards −$0.49 (−$0.39). Over-bid hands at 5 players 10 cards 24% (11%), at 6 players 8 cards 23% (11%); four-player rounds unchanged (22% against 23% at 10 cards).

## 20 November 2026: zero bid, singleton or top of the doubleton? (`oh-hell-source/zero-discard/`)

Matt's question from a hand (5 players, 4 cards; holding a lone 6♥ and ♣9-7 with a zero bid he threw the 6; `hands/matt_5p4_zero_discard.txt`): when is throwing the singleton right?

**The test** (`discard.js`, summary `discard_sum.js`). A round of n cards; you hold a singleton of rank s in one side suit and a doubleton h, l in another, have bid 0, and the first trick is led in a suit you do not hold. All 1,014 holdings (13 singleton ranks x 78 doubletons), 400 deals each: other hands, trump, your seat and the other bids (drawn from the bidding network) at random; the seats before you play the network's card; deals led in one of your suits are thrown away. Each of your three throws is then played out on the real deal with the network in every seat. At n = 4 the fourth card is the 2 of a third side suit, so the lead is always a trump.

**Results** (dollars gained by throwing the singleton rather than the top of the doubleton; each table 405,600 deals):

| table | singleton makes 0 | top of doubleton | low card | singleton minus top |
|---|---|---|---|---|
| 4 players, 3 cards | 90.0% | 79.0% | 68.9% | +$0.69 |
| 5 players, 3 cards | 92.4% | 84.2% | 75.3% | +$0.54 |
| 4 players, 4 cards | 83.8% | 66.8% | 52.8% | +$1.20 |
| 5 players, 4 cards | 88.3% | 75.8% | 62.7% | +$0.91 |

- The singleton's rank decides almost everything. From a 6 up, throwing it is right against every doubleton at every table tested (a lone 6: +$0.0 to +$0.6; a lone 10: about +$1; a lone ace: +$1.5 to +$3.5).
- Throwing the top of the doubleton is right only with a very small singleton and a high doubleton: at five players a lone 2, 3 or 4 against a doubleton headed by the 9 or better (lone 5 against the queen or better), at four players a lone 2 or 3 against the jack or better. The gain is never more than about $0.40.
- The doubleton's low card hardly matters to the choice (touching +$0.49, wide +$0.56 at 5 players 3 cards), though a low second card makes every line safer. Throwing the low card is never right.
- Matt's holding, lone 6 against 9-7: +$0.14 ± 0.20 (5 players, 3 cards), +$0.32 ± 0.19 (4 players, 3 cards), +$0.01 ± 0.21 (5 players, 4 cards), +$0.30 ± 0.27 (4 players, 4 cards); its neighbours in the grid put it at about +$0.2. On his actual hand at trick 2 (`make_path.js`): throw 6♥ 72%, 7♣ 68%, 9♣ 66%.
- Not covered: a throw later than the first trick, rounds of five cards and more (the design wastes too many deals there), a card-reading bot in your seat, opponents other than these bots.

**The Makes column on that hand** (`make_path.js`: the chance of making 0 from his seat after each card, 3,000 layouts, network in every seat): 93% after East's ♠9, 89% when NW won trick 1, 77% after NW led the ♦A, 72% after East threw the ♣10, 73% after his ♥6, 70% after West's ♥Q. The fall came from the lead and the other seats' throws, not from his card: the hand is under-bid by one, NW had its two tricks after the ace, and the unwanted trick then had to fall on one of four seats ducking.

## 20 November 2026 (afternoon): seat values with the new bidding, 13,500 deals a square

4,185 batches (`seat-values-overnight-2/results-2026-11-20b.jsonl`, which contains the earlier files). Each figure ±$0.04 to ±$0.09. Nothing moved by more than a few cents from the morning's table:

- Seat averages over all sizes: four players +0.16 +0.10 +0.21, dealer −0.47; five players +0.17 +0.11 +0.21 +0.29, dealer −0.79; six players +0.21 +0.13 +0.16 +0.24 +0.33, dealer −1.06.
- Six players, seat 5 minus seat 2: +0.18 +0.30 +0.30 +0.26 +0.21 +0.16 +0.09 +0.08 from 1 to 8 cards, +$0.21 ± 0.03 overall. Five players, seat 4 minus seat 2: +$0.18 ± 0.03, positive at every size. Four players, seat 3 minus seat 2: +$0.10 ± 0.03.
- Four-player dealer from 7 to 13 cards: −0.09 −0.01 −0.11 −0.10 −0.03 −0.11 −0.23; second seat: −0.15 −0.16 −0.14 −0.05 −0.05 −0.11 −0.07. Dealer minus first seat is negative at every size (closest: −$0.07 ± 0.13 at 11 cards).
- Five players 10 cards: dealer −$0.41 ± 0.08 (earlier bidding −$0.08), over-bid hands 24% (11%). Six players 8 cards: −$0.55 (−$0.31), 23% (11%).

## 21 November 2026: Bagley's run on bidding network 2 and close calls

240,800 deals on Bagley's desktop (`bid-network/network-2-test/results-bagley-2026-11-21.jsonl`).
Up to four batches of layouts on close calls (`READ.rounds=4`) against one batch, one reading seat, same deals:
+$0.174 +/-0.026 a deal (51,600 deals), positive at every size, larger in longer rounds. Kept.
Bidding network 2 against network 1: +$0.010 +/-0.011 as the simulation's picture (189,200 deals), +$0.027 +/-0.029
as the reader's picture. No measurable difference; not installed. Opponents were the project's own engines.

## 21 November 2026: "how much thinking is enough" test sent to Bagley (`oh-hell-source/thinking-test/`)

One card-reading seat, same deals, four settings: today (Normal, up to 4 batches on close calls), up to 8 batches,
double precision, four times precision. `node overnight.js <hours>`, results in `results.jsonl`, `node summary.js`.
The folder needs a copy of `ohhell-play.html` beside the scripts (the zip sent to Bagley has one). Also
`seat-values/seat-values-by-seat.png` (`seat_bar_chart.js`): seat averages over all round sizes as a bar chart.

## 21 November 2026: bidding network as the calculator's picture of the bidders: BUILT, NOT PUBLISHED

`oh-hell-source/calculator-bidnet-test/ohhell_candidate.html` is `ohhell.html` with the bidding network weighing
deals by the bids ahead and bidding the seats behind (`initSim`: `bidNet`, `netSeat`; `runChunk`). It stays on the
formula when no turned card is entered, at no trump short of the whole deck, for a seat with a custom profile, and
when `cfg.bidModel==="formula"`. The network block sits after the `===== UI =====` marker so the game page's build
does not get two copies. `assertions.js` (58 pass) still pins the formula path, because it loads the engine section
alone. Browser check `ui.js`: three setups run with no errors; the no-turned-card setup gives the same figures as before.
Money test `calccmp.js` (calculator best bid under each picture, 400 deals, one seat at a table of the game's
simulation bidders) takes about 5 seconds a deal at 7 cards, so it is packaged for Matt's laptop
(`node overnight.js 8`, send back `results.jsonl`). Publish only if not negative. The live `ohhell.html` and
`ohhell-play.html` are unchanged; the engine folder's working `ohhell.html` is the candidate, the published one is
`ohhell_before_bidnet.html` there.

## 21 November 2026: most imagined layouts ignore the bids on big or overbid deals (found through Matt's axiom 3)

`readLayouts` looks for layouts that fit the bids (each kept with the probability the bidding network gives every
seat's bid) with a budget of `READ.tries`=30 tries a layout; when the budget runs out the rest are filled with layouts
that ignore the bids. Measured share of the 360 candidates that fit (`layout-fit-test/fit_prev.js`, plain-network
games, one seat's real choices): 4 players 7 cards 71% (first trick 53%, over by 2+ 40%); 4 players 10 cards 54%
(first trick 28%, over by 2+ 18%); 5 players 8 cards 43% (first trick 13%); 6 players 6 cards 51% (first trick 19%).
Effect on Matt's 10-card hand, table over by 1 (`fit_diag.js`): the bot prices the trump opening at +$1.39 to +$1.71
and the A♥ at +$1.16 to +$1.49; with only fitted layouts (`READ.strict`, same time) -$0.32 to +$0.17 and -$0.93 to
-$0.62; with ten times the tries +$0.14 to +$0.35 and -$0.73 (four times the time). Played out on real deals the
truth is +$0.03 and -$0.69. So the fill-up layouts make an overbid table look about $1.50 softer than it is and
shrink the gaps between plays.
Candidate fix, NOT published: `play_template_candidate.html` adds `READ.minFit` and `READ.extra` (with `READ.strict`:
use only fitted layouts; if fewer than minFit fit, keep searching to extra x the budget). Defaults leave play unchanged.
Money test packaged (`layout-fit-test/`, `node overnight.js 8`): one reading seat, A today, B strict, C strict +
minFit 60 + extra 10, D tries 300. Publish the best of B/C if it beats A. The report (`ASSESS`) uses the same layouts
and will need the same setting.

## 21 November 2026 (evening): the mistake report prices only on layouts that fit the bids. PUBLISHED

`ASSESS.fitOnly` (on): the report's two `readLayouts` calls run with `READ.strict`, so the fill-up layouts that ignore
the bids are no longer used. Reports are version 8; stored version 5 to 7 reports are shown marked as made before
21 November with "Assess again with the current method". At the report's sizes (640 candidates, 160 kept) on Matt's
10-card hand, table over by 1, 28 deals: before, trump opening +$1.72 and A♥ +$1.33; now +$0.23 and -$0.48; real
deals +$0.03 and -$0.69. Bot play is unchanged (`READ.strict` stays false; `READ.minFit` and `READ.extra` exist for the
money test). The laptop's first 1,800 deals of that test: fitted only minus today +$0.05 +/-0.14, so not settled;
`ohhell-fit2.zip` (A against B only) is for Bagley's machine. All browser tests t19 to t33, the three rule checks and
58 assertions pass. Checked on one hand type at four players only.

## 21 November 2026 (night): the bots read only from layouts that fit the bids. PUBLISHED (`READ.strict` true)

Matt's laptop, 8 hours, 4,320 deals (`layout-fit-test/results-laptop-2026-11-21.jsonl`), one reading seat against the
plain network, simulation bidders: fitted only minus fill-up +$0.115 +/-0.092 a deal (8-card rounds and up
+$0.18 +/-0.16, 5 and 6 cards +$0.05 +/-0.09); "at least 60 fitted" the same (+$0.116); ten times the search
+$0.069 +/-0.093 at 2.9 times the time. Fitted only takes about 1.2 times the time (1.4 at 6 players). By size the
bars are wide: 4p6 +0.11 +/-0.14, 4p8 +0.25 +/-0.24, 4p10 -0.02 +/-0.32, 5p5 -0.05 +/-0.12, 5p8 +0.32 +/-0.28,
6p6 +0.08 +/-0.19. The result differs on 27% of deals. Just clear of zero overall, so it is on, with the correct-by-
construction argument behind it; `ohhell-fit2.zip` on Bagley's machine is to tighten the figure.
After the change, Matt's 10-card hand over by 1 (211 deals): the bot's sums are 2♠ +$0.06, 4♦ -$0.22, J♦ -$0.57,
A♥ -$0.69, A♣ -$1.16; real deals give +$0.03, -$0.29, -$0.57, -$0.69, -$1.17. It opens a trump 55% (was 40%) and the
A♥ 6% (was 14%). All browser tests, rule checks and 58 assertions pass.

## 22 November 2026: calculator with the bidding-network picture: NO GAIN, NOT PUBLISHED

Matt's laptop, 35,860 deals (`calculator-bidnet-test/results-laptop-2026-11-22.jsonl`, `node summary.js`), calculator's
top bid at 400 weighted deals, one seat at a table of the game's simulation bidders. Network picture minus formula
picture: +$0.019 +/-0.032 a deal over all sizes. By size: 4p3 +0.01, 4p5 +0.06 +/-0.08, 4p7 -0.01, 4p10 +0.14 +/-0.12,
4p13 +0.16 +/-0.13, 5p4 +0.01, 5p7 -0.01, 5p10 -0.17 +/-0.13, 6p4 +0.07 +/-0.07, 6p8 -0.08 +/-0.12. The network
picture bids higher in 72 to 74% of the differing deals at 5p10 and 6p8 and loses there: the same direction as the
unexplained over-bidding and dealer loss in big 5- and 6-player rounds since the bidding network went into the game.
SECOND FINDING: the calculator's top bid (network picture) against the game bot's own quick bid (`simulateBid`, 150
deals): -$0.089 +/-0.030 a deal; 5p10 -$0.26 +/-0.11, 6p8 -$0.30 +/-0.11; level at four players. So at 400 deals the
calculator recommends worse bids than the bot makes. NOT KNOWN whether this holds at the calculator's real sample size
(it runs until about 2,500 effective deals); the test used 400 to be affordable. Candidate stays in
`calculator-bidnet-test/ohhell_candidate.html`; live `ohhell.html` unchanged.

## 22 November 2026 (later): the first calculator test was too thin at 5 and 6 players; second test packaged

Diagnostics (`calculator-bidnet-test/calcdiag.js`, `calcdiag2.js`, small samples): the calculator's top bid at 400 and
at 2,000 deals is the same in 33 of 37 decisions, and its "better of two ways of playing" pricing changes the bid in
1 of 91, so neither explains the gap to the bot. But with bids ahead the weighted deals collapse: at 5 players 10
cards, 400 deals carried the weight of 5 to 25 for the last two seats, and 6,000 deals still only 74 to 366. The
bot's own simulation draws up to 6,000 and falls back to the bidding network below 25. So the first test's 5- and
6-player figures (the calculator trailing the bot, and the network picture bidding higher and losing) are NOT
reliable. Second test (`calccmp2.js`, `overnight2.js`, `summary2.js`; zip `ohhell-calc2` with a page built from the
candidate calculator): calculator draws until 400 deals carry weight or 6,000 are drawn, both pictures, against the
bot's bid, by seat, at 5p10 and 6p8. About 100 seconds a deal in the workspace.
Live calculator note: Auto stops at 2,500 effective deals or 20,000 drawn; by these figures a 5-player 10-card
dealer gets a few hundred effective deals.

## 23 November 2026: second calculator test (enough deals behind each decision): the calculator's bid is level with the bot's

Matt's laptop, 4,110 deals (`calculator-bidnet-test/results2-laptop-2026-11-23.jsonl`, `node summary2.js`). The
calculator drew until 400 deals carried weight or 6,000 were drawn; one seat at a table of the game's bidders.
- Calculator (network picture) minus the bot's own bid: -$0.04 +/-0.10 (6 players 8 cards), -$0.02 +/-0.12
  (5 players 10 cards). Calculator (formula picture, the live one) minus bot: -$0.18 +/-0.13 and +$0.04 +/-0.14.
  So the -$0.26 / -$0.30 of the first test was the thin sample, as suspected.
- Network picture minus formula picture: +$0.14 +/-0.13 (6p8), -$0.06 +/-0.13 (5p10); together +$0.04 +/-0.09.
  No overall gain; NOT published. By seat (wide bars): first two seats at 6p8 +$0.26 +/-0.28 and +$0.41 +/-0.31;
  third and fourth seats at 5p10 -$0.28 +/-0.31 and -$0.24 +/-0.27.
- The formula picture bids about 0.2 of a trick lower than the bots in the early seats (6p8 mean bid 0.98 against
  1.16; 5p10 1.63 against 1.82); the network picture matches the bots' level.
- Even 6,000 deals leave the late seats thin: fewer than 400 effective deals in 57 to 100% of decisions for the last
  three seats (formula picture), and more often with the network picture (83 to 100%), whose weights are sharper.
This line is closed unless a reason appears: the live calculator stays on the formula picture.

## 23 November 2026: Bagley's think2 run (25,880 deals): the layout fix is money-neutral; double precision earns a little, mostly in long rounds

One card-reading seat against the plain network, simulation bidders, same deals five ways
(`thinking-test/v2/results-bagley-2026-11-23.jsonl`, `node summary.js`). A = the game today.
- A over the plain network: +$0.293 +/-0.040 a deal (rounds of 8 and 9 cards +$0.44 +/-0.09, shorter +$0.22 +/-0.04).
- B, old fill-up layouts, minus A: -$0.010 +/-0.032. So "fitted layouts only" (published 21 Nov on +$0.115 +/-0.092
  from 4,320 laptop deals) is NOT a measurable money gain; it is neutral, costs no time (A is about 10% faster), and
  makes the bot's and the report's sums match real play-outs. Kept for that reason.
- C, up to 8 batches on close calls, minus A: +$0.006 +/-0.029 at 1.5 times the time. No.
- D, double precision, minus A: +$0.053 +/-0.032 at 1.9 times the time. Long rounds (4p9, 5p8) +$0.116 +/-0.078;
  shorter rounds +$0.022 +/-0.029.
- E, four times precision, minus A: +$0.072 +/-0.032 at 3.6 times the time. Long +$0.147 +/-0.079, shorter
  +$0.034 +/-0.029. E minus D: +$0.019 +/-0.029, so four times is not shown to beat double.
By size, D / E: 4p4 +0.04/+0.04, 4p6 +0.03/+0.03, 4p9 +0.11/+0.19, 5p5 +0.02/+0.05, 5p8 +0.12/+0.11, 6p5 0.00/+0.02
(each +/-0.04 to 0.12). Opponents were the plain network; not tested against other card-reading bots.

## 23 November 2026: the report says "level" when two cards are within the noise. PUBLISHED

Display only (`assessmentHtml`): when a play is judged fine and its gap to the top card is no more than twice the
standard error of that gap, the Best column shows "level" where it used to show the other card. Bigger gaps that are
still inside the noise keep their card and the "too close to call" verdict. Works on stored version-8 reports, no
re-assessment needed. From Matt's ace-or-three hand (A♦ and 3♣ two cents apart had read as "it wants the 3♣").
Test `t34.js`; t19, t20, t30 to t33 and the 58 assertions pass. `assessmentHtml` is now on `window.__ohhell` for tests.

## 23 November 2026: card-play network 1 retraining in today's bidding world: PACKAGED (`oh-hell-source/train-money-3/`)

Why: the installed network was trained (`train-money-2/`) at tables bid by the bid formula, and its teacher filled up
with deals that ignored the bids when its search ran out. Seat by seat the formula's bids match today's bots (bids
drawn from the bidding network) only 61% (4p5), 53% (4p7), 45% (4p10), 42% (4p12) of the time; overbid tables are
47 / 43 / 42 / 42% under the formula against 29 / 24 / 24 / 24% today.
Changes from `train-money-2`: `table.js` draws each training bid from the bidding network (`bidnet.js` loads the
page's `bidnet_block.js`) and `makeBidCheck` returns the probability of the bid made (within the seat's slack on
perturbed deals); `rollout.js` keeps a sampled deal with that probability and uses fitted deals only (budget 60 tries
a deal, earlier fitted deals reused when it runs out: all 20 fitted in 88% of decisions at 4 and 7 cards, 71% at 10,
63% at 12; none fitted 0 to 4%). Self-play is about 1.6 times slower at 10 cards. Side suits were already shuffled
in training (the `perms` in `encode.js`), so that needed no change. Starts from `engine/net_best.json`.
`exam.js <weights>`: trump opening on Matt's overbid 10-card hand, A-4-3-2 bid 1 on lead, a zero bidder's highest
losing card, and money against the installed network at today's tables (all deals and overbid deals).
Baseline, installed network: opens a trump 0% (A♥ 74%), earning -$0.77 a deal there; A-4-3-2 makes 36%; highest
losing card 95%. Smoke-tested with one tiny generation (play, train, test). Install only on a money gain.

## 24 November 2026: train-money-3 after 16 generations (Matt's laptop, about 70 minutes each): NO GAIN; the teacher's noise is the likely reason training plateaus

`train-money-3/results/` (`net_g16.json`, `log_g16.txt`, `exam_g16.txt`). Generation by generation the log reads
+0.015, +0.008, +0.008, -0.008, +0.007, (rejected -0.018), -0.003, +0.001, -0.001, -0.001, +0.001, -0.001, +0.005,
+0.011, -0.003, +0.008, each +/-0.015.
Exam, generation 16 against the installed network at today's tables (30,000 deals a size, one seat):
all deals +$0.000 +/-0.019; overbid deals -$0.050 +/-0.039 (12 cards overbid -$0.186 +/-0.101). Matt's overbid
10-card hand: opens a trump 0% (generation 2: 6%), the A♥ 25% (installed 74%), mostly a diamond now; earns -$0.53
a deal (installed -$0.77). A-4-3-2 bid 1 on lead still makes 36%; highest losing card 95%. Not installed.
WHY (`teacher_check.js`): on that hand the teacher's AVERAGE values are right (trump leads +$0.02 to +$0.17,
4♦ -$0.24, J♦ -$0.40, A♥ -$0.75 to -$0.86), but with 20 imagined deals a decision its TOP PICK is close to random:
a trump card is top 11 to 18% each, the A♥ 10 to 11%, the 2♣ 6 to 9%. `train.py` turns each decision's values into
a target that puts nearly all its weight on that decision's best card (TAU 0.25 points), so in close or hard spots
the network is taught mostly noise, and three touching trumps split what signal there is. Also only 8.6 of the 20
deals fit the bids on that hand. This fits every card-play run so far gaining a cent or two and then stalling.
Tried quickly, NOT conclusive (15,300 decisions from overbid 10-card deals, fine-tuning generation 16; far too little
data): the same target, and softer targets (TAU 1 and 2), all left it leading an ace. Added for such experiments:
`OVERSHARE` (share of deals redrawn until overbid, `table.js`) and `TAU` (`train.py`) as environment settings.
What a real attempt would need: a teacher with far less noise per decision (ten times the deals, ten times the
cost) or a network trained on the teacher's average value for each card instead of each decision's winner; the
second changes the scale of the network's scores, which the card reading (`READ.beta`) depends on.

## 25 November 2026: the careful-teacher test, packaged (`train-money-3/careful.js`, zip `ohhell-train4`)

One change from `overnight.js`: `SAMPLES` 200 (imagined deals a decision) in place of 20; to keep a generation near
an hour on Matt's laptop only 7- and 10-card rounds are played, 20,000 decisions each. `teacher_check.js` on Matt's
overbid 10-card hand, 120 deals at 200 samples: a trump is the teacher's top pick 65% (2♠ 26%, 4♠ 21%, 3♠ 18%), 4♦
17%, J♦ 8%, A♥ 7%, 2♣ 0%; at 20 samples it was about 40% for the trumps together, A♥ 10 to 11%, 2♣ 6 to 9%. Only 89
of the 200 deals fit the bids on that hand, the rest reuse fitted ones. A test of the idea, not a network to install:
other round sizes are not practised. Judge with `exam.js` (the 10-card hand, and money at 7 and 10 cards).
Cloud note (for Matt's question): a 96-thread machine rents for about $4.28 an hour on demand and roughly $1.10 to
$2.30 at interruptible rates (AWS c7i.24xlarge, US East, mid-2026 listings), enough to run this teacher on every
round size at about an hour a generation. Not started; depends on this test.

## 25 November 2026: "Every player's play": a review of each seat's bid and plays from what that seat could see

Asked for by Matt for hands typed in whole from "Set up a deal" (studying them, and checking that hands written for
the book are realistic). The ordinary report judges seat 0 only and leaves alone any card entered in a set-up, so a
typed-in hand got almost no judging. Now: Study this hand > Review every player, or the new "Every player's play" part
of a hand's review.
- `assessSetup(r, seat, judgeSet)`, `assessLayouts`, `assessBid(r, seat)`, `assessHand(r, onProgress, onDone, {seat,
  judgeSet, bid})` and `assessmentHtml(r, a)` take a seat; with none they behave as before (assessment version still 8).
  `judgeSet` judges cards marked `by:"set"`.
- `reviewBid(r, seat)` prices each seat's bid afresh on 600 simulated deals (`simulateBid`, the same pricing as the
  bid help); seat 0 keeps the verdict its own report gave when it has one.
- `reviewAll(r, prec, onProgress, onDone)` runs the seats in turn; kept on the saved hand as
  `r.review = { version:1, prec, seats:[assessment per seat] }`.
- Shown: a line per player (bid verdict, count of mistakes, dollars given up), a list in order of play of every bid and
  play costing $0.50 or more (`REVIEW_LINE`), then seat buttons for each player's full table.
Time: Matt's 4-player 7-card hand, all four seats at Normal precision, 32 to 34 seconds in the 2-core workspace.
Limits, not tested further: each seat is judged against opponents who bid and play as these bots do, so a play that is
right against a particular human can show as a mistake; other seats' figures have the same noise as your own report
(use High or Very high for study). Found while testing, left as it is: a report is not repeatable figure for figure,
because a thin read draws extra layouts only when the clock allows (first run on a cold page differed by $0.10 on one
card). Test `browser-tests/t35.js` (16 checks).

## 26 November 2026: careful-teacher test after 32 generations (Matt's laptop, 50 minutes each): learns the trump opening, NO MONEY GAIN

`train-money-3/results/net_careful_g32.json`, `log_careful_g32.txt`, `exam_careful_g32.txt`. The log's "vs current
network" figure never left its error bar in 32 generations (largest +0.070 ±0.042, most within ±0.03).
Exam against the installed network (30,000 deals a round size for the money part):
- Overbid 10-card hand: opens a trump 72% (installed 0%, 20-sample run 0%), earns -$0.09 a deal there (installed
  -$0.77, 20-sample run -$0.53). So the diagnosis was right: a teacher with 200 imagined deals does teach this.
- A-4-3-2 bid 1 on lead: unchanged (makes 36%). Highest losing card: 94% (installed 95%).
- Money, one seat against three installed: 7 cards -$0.009 ±0.032, 10 cards -$0.003 ±0.045 (the two sizes it
  practised); 5 cards -$0.016 ±0.024, 12 cards -$0.005 ±0.052; all -$0.008 ±0.020; overbid deals -$0.026 ±0.040.
Reading: the careful teacher fixes the habit it was aimed at, but that spot is too rare, or is paid for elsewhere, to
show in money, even on overbid deals. Not installed. No case for renting cloud time on this design. Card-play
training parked. Not tested: this network under the card reading (the reading already opens the trump 55% there).

## 27 November 2026: outside review (GPT-Astra 6.2); hidden-card deal fixed for three- and four-way exchanges. PUBLISHED

Matt gave `REVIEW-BRIEF.md` and the repository to a second model; its review is `outside-review/astra-review-2026-11-27.md`.
1. CONFIRMED AND FIXED (live reader). Three seats with one card each, unseen cards the three deuces, each seat out of a
   different suit: two deals fit, and `dealHidden` gave them 75% and 25% (reproduced: 75,176 and 24,824 of 100,000).
   The 17 Nov repair exchanged two cards at a time, and those two deals differ by a three-way exchange, so the uneven
   first-fit start was never corrected. Now cards are also passed round rings of three and four places (enough with
   four suits), with at least 600 moves a deal. `deal_rules.js` adds that case (50.1 / 49.9), a four-way case (50.0 /
   50.0) and 30 small random cases counted in full (every fitting deal comes up, largest departure 2.9 standard
   errors). Time for the every-player review of a 7-card hand: 42 s against 40 s for the old page the same hour (no
   clear change). NOT measured: how often real positions are affected, or any money effect (the 17 Nov repair itself
   showed none at 300 deals). NOT fixed: the same greedy deal in training (`train-money-3/br.js` `determinize`;
   training is parked) and the last-resort deal that ignores voids after 12 failed tries (frequency not measured).
2. CONFIRMED IN THE CODE, NOT YET TESTED: `readChoose` works out its standard error from the number of picks, and the
   picks can be many copies of a few heavy layouts, so a thin read can look decisive and stop early (se 0 stops too).
   A candidate cause of the reading bot taking the weaker of two close plays.
3. RIGHT IN PRINCIPLE, SIZE UNKNOWN: the report picks the best card and prices the gap on the same layouts, so among
   several equal cards the luckiest looks better than the one played. Fits the old note that the report faults the
   network's own plays about 1 time in 8.
4. CONFIRMED IN THE CODE, EFFECT UNKNOWN: the training teacher is told each seat's bid slack (`table.js`), which the
   student cannot see. Also proposed: train on each card's value less the mean, on the records already saved.
5 to 7. Proposed tests, not run: opening leads priced with each network playing the rest of the hand; the price of
   the hook to the dealer under old and new bidding; calibration on recorded human deals (none exist yet).
Its main recommendation, accepted as the next piece of work: an exact reference for late positions (list every deal
that fits, apply the same weights, price each card) to check the reader and the report against.

## 27 November 2026 (later): answer key for late positions (`oh-hell-source/exact-endgame/`): the reader and report are close to their own target late in a hand

`key.js` computes what the reader and the report estimate, without their sampler (every possible hand of each seat
listed with its bid and play weight; layouts drawn exactly in proportion, or all listed). 109 late decisions (4 players,
7 and 10 cards, 3 or fewer cards hidden a hand; 30 reader seeds and 10 report seeds each):
- Reader: gives up $0.008 +/-0.005 a decision against the key; picks another card 1.8% where the key separates the
  best by $0.25 or more (plain network 16%). Thin reads are where it errs: under 10 layouts carrying the read, wrong
  6.1%; over 30, 0.2%.
- Report: no inflation here (+$0.007 +/-0.012); false mistake flags 0.3%; real mistakes passed as fine 16%, "too close"
  13% (9 decisions, small sample), again in thin reads.
- The review's points 2 (early stop) and 3 (selection) are not seen to matter in these positions; weight collapse is.
Not covered: earlier positions (more choices, more hidden cards), 5 and 6 players. Candidate from this, not built:
late in a hand, draw the reader's layouts the key's way (seat tables, exact draws), which removes the collapse.

## 27 November 2026 (evening): late in a hand the reader and the report draw their layouts exactly. PUBLISHED

`readExact` (called first by `readLayouts`): each other seat's possible hands are listed with their bid and play
weight, and layouts are drawn in exact proportion (a hand from each seat's list, redrawn on a shared card). Used when
the lists total at most `READ.exact` = 16,000 hands (three cards hidden a hand at four players) or `ASSESS.exact` =
20,000 for the report; otherwise the ordinary read. Against the answer key on the same 110 late decisions: reader's
loss $0.008 -> $0.002 a decision, wrong card where it matters 1.8% -> 0.5%, no read carried by under 30 layouts (was
49%); report's typical miss $0.051 -> $0.027, real mistakes passed as fine 16% -> 4.4%, "too close" 13% -> 2.2%.
Late reads are faster, not slower (median 56 ms against 822 ms on matched 10-card decisions in the workspace); the
every-player review of the 7-card test hand took 31 s (40 to 42 s earlier the same day). Table details in
`exact-endgame/README.md`. NOT measured: money over whole deals, 5 and 6 players, phone speed. Tests:
`browser-tests/exact_late.js` (5 checks), all others pass.

## 28 November 2026: answer-key run on the laptop (3,284 decisions) and the seat-by-seat read for mid-hand. PUBLISHED

Laptop run of `exact-endgame/` on the 27 Nov game: late positions at 5 and 6 players are sound (reader gives up
$0.003 to $0.007 a decision), but MID-HAND the reader gave up $0.044 to $0.067 a decision and picked another card 8 to
12% of the time where it mattered, almost all in reads carried by few layouts (under 10: wrong 19%; over 30: 2%); the
report inflated costs by $0.07 (with 4+ choices a level play was charged $0.14) and passed 13% of real mistakes.
Fix: `readSeats` (`READ.seat`): each other seat gets its own sample of hands (random, kept by bid probability,
weighed by its plays) and a layout is one hand from each, drawn by weight with no card twice. On the same 403 mid-hand
decisions: reader's loss $0.052 -> $0.022 a decision, another card 8.7% -> 3.6%; report's inflation +$0.089 -> +$0.019,
typical miss $0.176 -> $0.081, real mistakes passed 16% -> 9%. No slower. Tables in `exact-endgame/README.md`.
`READ` now adds `seat:true, seatDraw:6, seatKeep:1`. Tests: `browser-tests/seat_read.js` (5 checks); `t21.js` now
allows one "minor" flag in eight on the zero-lead hand (never held except by luck of fixed seeds: 2 in 40 on the old
page, 0 in 40 on the new). Money over whole deals NOT yet measured: `read-money-test/` (`node overnight.js 8`, send
`results.jsonl`; A today, B no seat read, C neither).

## 29 November 2026: money test of the new reads (laptop, 21,780 deals); the seat-by-seat read LOST in 12-card rounds; fixed. PUBLISHED

`read-money-test/results-laptop-2026-11-29.jsonl` (one reading seat, plain-network opponents, simulation bidders,
3,630 deals a size). A = game of 28 Nov, B = without the seat-by-seat read, C = with neither (26 Nov).
- Exact late reads (B minus C): +$0.044 +/-0.013 a deal; +$0.057 +/-0.023 in rounds of 8+ cards. A real, small gain.
- Seat-by-seat read (A minus C): 4p6 +$0.115 +/-0.091, 4p9 +$0.206 +/-0.137, 5p5 +$0.084 +/-0.070, 6p6 +$0.104
  +/-0.086, 5p8 +$0.013 +/-0.131, and 4p12 -$0.557 +/-0.168. All sizes -$0.006 +/-0.049.
- CAUSE OF THE 12-CARD LOSS (my error: published with openings and big rounds untested): where the other hands take
  nearly every unseen card, hardly any hand in a seat's sample is free of the cards the others hold, so the seats
  cannot change hands and the read came back as copies of one or two layouts. Different layouts among 60: 4p12 with
  9 to 6 cards hidden 2% to 13%; 5p8 opening 7%; 4p9 opening 56%; 100% where it had been checked against the key.
- FIX: the seat-by-seat read is used only when the other hands need at most 70% of the unseen cards
  (`READ.seatFull`) and at least 90% of its layouts are different (`READ.seatMix`); otherwise the old read. After the
  fix it is not used at all at 4p12, or at the 4p9 and 5p8 openings; where used, 93% or more different.
  `seat_read.js` has both checks. Its money effect is NOT yet measured: `ohhell-readmoney2.zip` (A today, B no seat
  read, C neither, D as on 28 Nov; sizes 4p12, 4p11, 4p9, 5p10, 5p8, 6p8, 4p6).
- Reading is also about twice as fast as on 26 Nov in these runs (A 1.3 s a choice in node on the laptop; C 2.0x).
Lesson: closeness to the answer key was measured only where the key reaches (5 or fewer cards hidden); a sampler
change must also be checked where it was not validated, at least for the variety of what it returns, before publishing.

## 29 November 2026 (later): the walking read for big-round early tricks: BUILT, SWITCHED OFF, waiting for a money run

`readChain` (`READ.chain` false; `chainSteps` 10, `chainN` 3, `chainWarm` 0.3), tried after the exact and seat-by-seat
reads: keeps a whole layout and changes it a step at a time (two cards of different seats or the undealt pile change
places, sometimes three go round), each change kept with a chance equal to the ratio of how well the new hands explain
those seats' bids and plays. Same target as the answer key. Three walks from random deals, a seat's factor remembered
per hand. No effect on the published game while off (tests in `seat_read.js` check both states).
- Against the key, mid-hand, seat read switched off (199 decisions): gives up $0.021 +/-0.005 a decision, another
  card 4.2% where it matters (old read $0.045 and 8.9%; seat read $0.023 on the same decisions), and faster (749 ms
  against 1,081 ms for the seat read in the workspace).
- Against the key at 4p12 with 4 or 5 hidden, where the seat read stands aside (142 decisions): $0.010 +/-0.005
  against $0.018 +/-0.008 for the old read.
- Early tricks of big rounds (no key there): every layout different at 4p12, 5p10, 5p8, 4p9 openings on; 124 to 452 ms
  against 332 to 573 ms for the old read; the average of 30 ordinary reads gives the same seat-card chances as walks
  40 times longer (0.016 apart; two long walks differ by 0.022).
- NOT measured: money. `read-money-test/v3/` (`ohhell-readmoney3.zip`: A today, B today + walking read, C walking
  read with no seat read, D as on 26 Nov; 4p12, 4p10, 5p10, 6p8, 5p8, 4p7, 4p13). Switch on only if B or C beats A.

## 29 November 2026 (afternoon): "What if a card were different": swap a card and compare. PUBLISHED

Matt's second study feature (the first, "Every player's play", he confirmed is what he wanted). In a hand's review:
Study this hand > Swap a card and compare, or the "What if a card were different" part.
- `variantRecord(r, A, B)`: the two cards change places (either may be undealt or the turned card; swapping the turned
  card can change trumps), bids kept, and the recorded play followed card for card until it cannot be: the seat due to
  play is not the one that played then, its card is gone, or it is no longer legal. From that break the bots finish
  the hand (card reading where the networks cover the table, rules otherwise; repeatable for the same swap).
- Both hands are reviewed for every seat (`reviewAll`; the hand as played is reviewed first if it has not been) and
  `whatifHtml` shows: where the play broke and why; tricks and money for each player both ways; every bid and play
  the two hands share with its verdict in each, rows marked "changed" when a verdict moves between fine, minor and
  major or a different card becomes the better one; and how the bots played it from the break.
- Kept on the saved hand as `r.whatif = { version:1, a, b, prec, rec, review }` (one swap at a time).
Limits: after the break the continuation is the bots' play, not the people's; costs in the two columns carry the
report's usual noise, so only verdict changes are flagged; the same limits as the report on what "they knew".
Test `browser-tests/t36.js` (10 checks). `t33.js` failed once in the full run and passed alone (a timing flake in the
test's clicking, seen before).

## 30 November 2026: second money test (laptop, 10,140 deals): the 12-card fix holds; today's reads +$0.07 a deal over 26 Nov

`read-money-test/results2-laptop-2026-11-30.jsonl` (one reading seat, plain-network opponents, simulation bidders,
about 1,450 deals a size). A = game of 29 Nov (seat read standing aside), B = no seat read, C = neither (26 Nov),
D = game of 28 Nov (seat read everywhere).
- A minus C: all sizes +$0.074 +/-0.047. 4p11 +0.164 +/-0.118, 4p9 +0.162 +/-0.202, 5p8 +0.144 +/-0.147, 5p10 +0.037
  +/-0.075, 6p8 +0.021 +/-0.058, 4p12 -0.003 +/-0.064, 4p6 -0.010 +/-0.129. Not behind anywhere.
- A minus B (the seat read where it is used): +$0.048 +/-0.043. B minus C (exact late reads): +$0.026 +/-0.022.
- D (28 Nov) is confirmed bad in big rounds: A minus D +0.470 +/-0.251 at 4p12, +0.497 +/-0.245 at 5p10, +0.314
  +/-0.249 at 4p11; level elsewhere (6p8 -0.048 +/-0.201, so the hint at 8 hours that D was better there is gone).
- Time a choice in this harness: A 2.14 s, B 2.42 s, C 2.72 s.
Settings stay as published. The two runs disagree on 4p6 (first run +0.115 +/-0.091, this one -0.010 +/-0.129): taken
together about +$0.07, not clearly different from zero. Next: `v3/` (the walking read in big rounds).

## 30 November 2026: third money test (laptop, 7,380 deals): the walking read earns $0.18 a deal. SWITCHED ON AND PUBLISHED

`read-money-test/v3/results3-laptop-2026-11-30.jsonl` (34 repeated batches dropped: the package listed 4p12 twice
with the same seeds). One reading seat, plain-network opponents, simulation bidders, about 1,050 deals a size.
A = game of 29 Nov, B = A + walking read where the seat read stands aside, C = walking read with no seat read,
D = game of 26 Nov.
- B minus A: all sizes +$0.176 +/-0.089 (first half of the batches +0.223 +/-0.128, second half +0.129 +/-0.124).
  4p13 +0.417 +/-0.299, 5p10 +0.361 +/-0.266, 4p12 +0.228 +/-0.279, 6p8 +0.182 +/-0.221, 5p8 +0.110 +/-0.212,
  4p10 -0.051 +/-0.254, 4p7 0 (not used there). No size clearly negative; no single size clear of zero except 4p13
  and 5p10.
- C minus B: +$0.008 +/-0.047, so the walking read is no better than the seat read where both can be used; the seat
  read stays for mid-hand.
- B minus D (everything since 26 Nov): +$0.254 +/-0.096 a deal on these mostly big rounds.
- Seconds a choice in this harness: A 2.30, B 1.81, C 1.76, D 2.72.
`READ.chain` is now true. Order in `readLayouts`: exact (few possible hands) -> seat by seat (other hands need at
most 70% of the unseen cards) -> walking -> old read (3 players, 1-card rounds, or when a read cannot find layouts).
Not measured: reading bots against reading bots; 3 players; time on a phone; the report's accuracy in big-round early
tricks (the answer key cannot reach them).

## 30 November 2026 (later): two loose ends closed

1. THE REPORT'S MARGIN IS NOT TOO SMALL. On Matt's 5p3 zero-lead hand the page's margin averaged $0.11 while repeat
   reports spread by $0.24. Cause: when the card played comes out on top, cost and margin are both 0, and those
   reports were in the average. Over the 14 of 30 reports where it did not come out on top the margin averaged $0.23.
   Nothing to fix.
2. DOES AN OPENING'S VALUE DEPEND ON WHO PLAYS ON? (the outside review's test 5; `train-money-3/continuation.js`,
   `results/continuation-2026-11-30.txt`; 4,000 deals a hand, every lead forced on the same deals, the leader's later
   cards and the opponents each played by the installed network or by the careful-teacher network of 26 Nov.)
   - Overbid 10-card hand, bid 3: a trump lead beats the A♥ in all four combinations: +$0.66 +/-0.19 (both
     installed), +0.53 +/-0.19 (leader careful-teacher), +0.87 +/-0.20 (opponents careful-teacher), +0.81 +/-0.19
     (both). Order of the four leads is the same every time: trump, then J♦, A♥, A♣ (J♦ and A♥ swap within the noise).
     So the advice does not depend on the follow-up. The careful-teacher network also plays the REST of this hand
     better than the installed one after every lead (+$0.16 +/-0.13 after the trump, +0.29 +/-0.16 after the A♥,
     +0.56 +/-0.16 after the A♣): its gain on this hand was part lead, part later play.
   - A-4-3-2 as the whole hand, bid 1: the ace beats the deuce by $2.13 to $2.32 in every combination, and the ace
     lead makes the bid only 35 to 37% whoever plays on. So the earlier note that "simply leading the ace makes 58%"
     and the network "plays this hand badly at 36%" is NOT reproduced: 36% is about what the hand is worth with a bid
     of one. That item is taken off the list of bot weaknesses. (Axiom 4 itself stands: the hand is a zero.)

## 30 November 2026 (evening): the hook test, packaged (`oh-hell-source/hook-test/`, `ohhell-hook.zip`)

The outside review's test 6, for the open puzzle of the dealer's fall in big 5- and 6-player rounds under the new
bidding. `hook.js`: each deal is bid by the game's simulation with the old picture (formula) and the new (network);
after the seats ahead, the dealer's bid is found with the hook and with the forbidden bid allowed (one line of
`simulateBid` patched in the test), and both are played out on the real deal by the plain network. Reported for each
picture: dealer's money as played and if free, the gap (price of the hook), how often the hook takes the wanted bid
and what that costs, bids ahead of the dealer, overbid share; and new minus old on the same deals. Limits: the seats
ahead bid as in the real game, so this prices the hook at those auctions, not a game without a hook; card play is
the plain network. Not run yet.

## 1 December 2026: the hook test (laptop, 54,440 deals): the dealer's fall is NOT the hook. Puzzle closed

`hook-test/results-laptop-2026-12-01.jsonl`, `summary-laptop-2026-12-01.txt`. Every deal bid with the old picture
(formula) and the new (network); the dealer's legal bid and its bid with no hook both played on the real deal.
- The puzzle reproduces: dealer as played, new minus old, -$0.280 +/-0.084 at 5p10 and -$0.227 +/-0.080 at 6p8;
  4p10 -0.143 +/-0.107, 4p12 +0.054 +/-0.116. Overbid hands 12.5% -> 23.3% (5p10), 10.8% -> 23.3% (6p8).
- The price of the hook did not rise: +$0.017 +/-0.049 at 5p10 (0.351 -> 0.368), and it FELL at 6p8 (0.293 -> 0.070,
  -$0.224 +/-0.041). What fell is the dealer's value with the hook taken away: -$0.263 +/-0.081 (5p10) and -$0.450
  +/-0.080 (6p8). So the dealer's hands are worth less whatever it may bid.
- Why: the seats ahead bid nearly a trick more between them (6.26 -> 7.19 of 10; 4.89 -> 5.80 of 8), and they gain.
  The dealer makes its bid exactly as often (63.6% both ways at 5p10; 66.9% and 67.0% at 6p8); its money falls
  because money is points less the table average and the others score more. The first seat gains +$0.08 (5p10) and
  +$0.04 (6p8); the same for each seat ahead would sum to the dealer's loss (4 x 0.07 = 0.28; 5 x 0.045 = 0.23).
  A shift of money between seats when everyone bids better for itself, not an error in anyone's bid.
- THE PRICE OF THE HOOK, new bidding: $0.29 +/-0.06 a hand (4p10), $0.33 +/-0.07 (4p12), $0.37 +/-0.04 (5p10),
  $0.07 +/-0.02 (6p8). It takes the bid the dealer wanted in 25% / 28% / 18.5% / 5% of deals and costs $1.18 / $1.21 /
  $1.99 / $1.35 each time. With no hook the dealer would be about even or ahead at four players (+$0.12, +$0.24)
  and still behind at five and six (-$0.09, -$0.43).
Limits: the seats ahead bid as in the real game (this is the hook's price at those auctions, not a game without a
hook); plain-network card play; the seats between first and dealer were not recorded one by one.

## 1 December 2026 (later): CORRECTION to the hook-test reading. The dealer's bid simulation is nearly blind late in the auction

Matt's objection to this morning's entry: a dealer with no hook has more information than any seat, so it cannot be
the worst-off seat (it came out -$0.09 at 5p10 and -$0.43 at 6p8 with no hook). He is right, and "a shift between
seats, not an error" was wrong.
MEASURED (25 deals a size, `hook-test` with logging): how many deals' worth of weight each seat's bid simulation
rests on, and how often it gives up (under 25) and takes the bidding network's plain bid:
- 6p8, new picture: seats 1 to 3 rest on 150 / 474 / 460; seat 4 on 249; seat 5 on 104 (gives up 12%); the DEALER on
  55, and gives up 52% of the time. Old picture: dealer 43, gives up 32%.
- 5p10, new: seat 4 on 138 (gives up 4%); DEALER on 53, gives up 20%. Old: dealer 145, gives up 8%.
So the later a seat bids, the thinner its sample, and the network picture (sharper weights) made the dealer's worse.
When it gives up, the hooked dealer takes the bidding network's bid, which axiom 6 showed is a poor guide at the hook.
This is the weight collapse the card reading had, in the bidding. It probably accounts for much of the dealer's fall
under the new bidding and for the "no hook" dealer being negative; how much is not yet measured.
FIX BUILT, SWITCHED OFF (`SIMBID_CHAIN=false` in `simbid_block.js`): `simChainDeals` keeps a whole deal and changes it
a swap at a time, kept by the ratio of the bidding network's probabilities for the seats that have bid (the same walk
as `readChain`); every deal returned counts. Check against a 400,000-deal weighted sample at 14 dealer positions
(5p10; only positions where that sample was solid, so the easy ones): typical error in a bid's gap to the best
$0.25 for the walk, $0.44 for today's simulation; both chose the yardstick's best bid 13 times in 14. About the same
time a bid (0.6 s in node). MONEY TEST packaged: `bid-walk-test/` (`ohhell-bidwalk.zip`): every seat as today, every
seat walking, only the dealer walking; every seat's bid, tricks and money; 5p10, 6p8, 4p10, 6p6, 5p8, 4p7.
The seat-value maps and every bidding result since 17 Nov were measured with this weakness in the late seats.

### 1 Dec 2026 (afternoon): walking-bid test, two partial readings; first-lead test built

Walking-bid test (`bid-walk-test/`), partial at 1,700 batches (about 5,670 deals a size; full file still to come):
- Today's bid simulation gives up on 10.3% of bids at 6p8, 4.5% at 6p6, 4.3% at 5p10, 2.3% at 5p8, under 0.3% at 4
  players. The walking sampler: 0%, and 10-30% faster.
- Only the dealer walking, dealer's change: -$0.009 ±0.072 (4p10), +$0.041 ±0.056 (4p7), +$0.057 ±0.070 (5p10),
  +$0.006 ±0.063 (5p8), +$0.054 ±0.047 (6p6), -$0.003 ±0.063 (6p8); pooled +$0.024 ±0.025 (34,000 deals).
  At 1,023 batches the pooled figure was +$0.038 ±0.032: it shrank with more deals.
- Every seat walking: no seat's change clear of zero; dealer pooled -$0.004 ±0.048.
- The dealer's deficit is untouched: about -$0.4 to -$0.5 (5p10), -$0.24 (5p8), -$0.5 (6p6), -$0.7 (6p8); makes
  its bid 6-8 points less often than other seats. So thin samples were a real flaw worth about two cents, and do
  NOT explain the dealer's deficit. The earlier guess that they would was wrong.
- Clue only (selected hands, not a cause): dealer bidding above the barred number (20-22% of deals) makes 57-59%
  and nets -$1.4 (5p10) / -$2.1 (6p8); below it, -$0.34 / -$0.39, missing by taking too many 27-31%.
- `SIMBID_CHAIN` stays false until the full file is in.

First-lead test (`lead-test/`: `lead.js`, `overnight.js`, `summary.js`): separates bidding last from playing last to
the first trick. Each deal: T = today's game; L[k] = no hook, seat k+1 (bidding order) leads the first trick. The
first leader is changed inside both play-out routines, so each bidder's simulation knows it; checked that lead k
equals lead 0 with seats rotated (0 mismatches in 1,360 play-outs). All bids use the walking sampler. Not covered:
the bidding network's picture of the other seats still assumes the usual lead and a hooked dealer. Sizes 5p10, 6p8,
6p6, 4p10; seeds 88000000+k. Package `ohhell-leadtest.zip` sent to Matt.

### 2 Dec 2026: walking-bid test, full run (64,460 deals) - walking bid sampler SWITCHED ON

`bid-walk-test/results-laptop-2026-12-01.jsonl` (3,223 batches, no duplicates; about 10,740 deals a size),
`summary-laptop-2026-12-01.txt`.
- Give-ups (today's simulation takes the plain network bid): 10.4% of bids at 6p8, 4.5% at 6p6, 4.3% at 5p10, 2.3% at
  5p8, 0.1-0.3% at 4 players; another 3-21% rested on under 100 deals' worth. Walking: 0% and 0%, and quicker
  (6p6 0.63 s against 0.91 s a bid; 5p10 1.00 against 1.10).
- Only the dealer walking, dealer's change a deal: -$0.019 ±0.051 (4p10), +$0.040 ±0.040 (4p7), +$0.059 ±0.052
  (5p10), +$0.023 ±0.045 (5p8), +$0.043 ±0.036 (6p6), +$0.020 ±0.046 (6p8). Pooled +$0.028 ±0.019; five and six
  players +$0.036 ±0.023.
- Every seat walking: dealer pooled +$0.003 ±0.035. The seat before the dealer gains at the two biggest sizes
  (+$0.105 ±0.090 at 5p10, +$0.101 ±0.081 at 6p8) but not at 5p8 or 6p6; 30 seat-by-size comparisons, so two just
  clear of zero is not evidence by itself. Nothing clearly worse.
- The dealer's deficit is unchanged: -$0.46/-0.49 (5p10), -$0.31/-0.29 (5p8), -$0.50/-0.49 (6p6), -$0.62/-0.67
  (6p8) as today/walking; makes its bid 6-8 points less often than the other seats. Four players: -$0.04 to -$0.18.
- DECISION: `SIMBID_CHAIN=true` in `simbid_block.js`, published. Reasons: removes a known failure, quicker, small
  measured gain for the dealer, nothing worse. It is a tidy-up worth two to four cents to the dealer, not the answer
  to the dealer puzzle. Test `browser-tests/bid_walk.js` (walks with bids ahead, never gives up, first bidder does
  not walk, dealer never makes the barred bid, `{chain:false}` gives the old way back).
- NOT re-measured after the switch: seat-value maps, the hook's price, the calculator (`ohhell.html` has its own
  simulation and is unchanged). The reports' bid verdicts use the same simulation, so they change with it.

### 2 Dec 2026 (morning): first-lead test, partial (1,060 batches, about 2,650 deals a size) - the dealer's deficit IS the hook

- With no hook and the usual lead, the last bidder is not behind: +$0.18 ±0.17 (4p10), -$0.01 ±0.18 (5p10),
  +$0.21 ±0.15 (6p6), +$0.13 ±0.17 (6p8). Its change from today's game on the same deals (seats ahead bid
  identically in 100% of deals): +$0.19 ±0.11, +$0.36 ±0.13, +$0.75 ±0.13, +$0.70 ±0.13. That is the price of the
  hook, and it accounts for the whole dealer deficit (6p8: -$0.57 today = +$0.13 - $0.70).
- CORRECTION to the 1 Dec hook test: its price at 6p8 ($0.07) was an artefact of the half-blind dealer. There the
  hook changed the dealer's bid in only 5.1% of deals; with the walking sampler it is 24%, worth $2.9 each time
  (dealer makes 52% hooked against 79% free in those deals). The 4p10 and 5p10 prices hold ($0.29, $0.37 then).
- By when you bid (no hook, averaged over every first-trick place): last bidder +$0.21 ±0.12 (4p10), +$0.02 ±0.11
  (5p10), +$0.14 ±0.10 (6p6), +$0.10 ±0.11 (6p8); other seats within ±0.10 of zero. Matt's argument holds: an
  unhooked last bidder does at least as well as the seats before it.
- By where you play to the first trick: leading +$0.11 to +$0.16 (clear at every size); second to play -$0.10 ±0.05
  at six players; the rest near zero. A real but smaller effect, and the dealer never leads.
- Partial run; full file to come. Caveat as built: the bidding network's picture of the other seats assumes the
  usual lead and a hooked dealer.

### 2 Dec 2026 (midday): first-lead test at 1,820 batches; hooked-dealer test built

First-lead test, about 4,550 deals a size (still partial): price of the hook $0.21 ±0.08 (4p10), $0.42 ±0.10 (5p10),
$0.74 ±0.10 (6p6), $0.66 ±0.10 (6p8); unhooked last bidder +$0.13 ±0.13, +$0.02 ±0.14, +$0.19 ±0.12, +$0.20 ±0.13.
The hook takes the wanted bid in 25-27% of deals at every size, costing $0.84, $1.53, $2.81, $2.61 each time.
Leading the first trick +$0.13 to +$0.19; playing second or third -$0.07 to -$0.11.
When barred the bots' dealer goes one over 41% (4p10), 49% (5p10), 61% (6p6, 6p8); cost when over $1.26, $2.71,
$3.54, $3.73, when under $0.55, $0.39, $1.69, $0.90. Not evidence of a wrong choice (different hands).

Hooked-dealer test (`hooked-dealer-test/`: `hooked.js`, `overnight.js`, `summary.js`): on every deal the dealer's
legal and free bids are found; the real cards are then played with the dealer bidding one under the barred number,
one over, the barred number, and its own choice. Also kept: the dealer's simulation table, to compare what it
expected with what happened. Sizes 6p6 and 6p8 (twice as often), 5p10, 4p10, 5p8, 6p5; seeds 89000000+k. Reads out:
its own choice against always-under and always-over on the same deals; what the other side would have made when it
chose over, and when under; real over-minus-under by how strongly the simulation preferred one. Package
`ohhell-hookeddealer.zip` sent to Matt.

### 2 Dec 2026 (afternoon): first-lead test, FINAL (2,351 batches, about 5,880 deals a size, no duplicates)

`lead-test/results-laptop-2026-12-02.jsonl`, `summary-laptop-2026-12-02.txt`. DEALER PUZZLE ANSWERED: it is the hook.
- Price of the hook (no hook minus today, same deals, seats ahead bidding identically): $0.19 ±0.07 (4p10),
  $0.45 ±0.09 (5p10), $0.71 ±0.09 (6p6), $0.68 ±0.09 (6p8). Dealer today: -$0.07, -$0.42, -$0.55, -$0.49.
  Unhooked last bidder, usual lead: +$0.12 ±0.12, +$0.02 ±0.12, +$0.17 ±0.10, +$0.19 ±0.11.
- The hook takes the wanted bid in 25-27% of deals at every size; cost each time $0.75 ±0.30, $1.62 ±0.30,
  $2.70 ±0.31, $2.68 ±0.33. In those deals the dealer makes 51/58/46/53% hooked against 63/74/78/80% free.
- By when you bid, no hook, averaged over first-trick places: the last bidder is the best seat: +$0.18 ±0.08 (4p10),
  +$0.08 ±0.08 (5p10), +$0.12 ±0.07 (6p6), +$0.13 ±0.07 (6p8); all other seats within $0.08 of zero.
- By where you play to the first trick: leading +$0.19 ±0.05, +$0.14 ±0.05, +$0.17 ±0.03, +$0.17 ±0.04; second
  -$0.08 to -$0.11; third -$0.03 to -$0.09; later places within $0.04 of zero.
- When barred the dealer goes one over 41/51/59/62%; cost when over $1.13, $2.74, $3.52, $3.67, when under $0.49,
  $0.45, $1.52, $1.12 (different hands; the hooked-dealer test, now running, plays both sides of each).
- SUPERSEDED: the 1 Dec hook test's 6p8 price ($0.07) and everything built on "the unhooked dealer's value fell".
- Limits: prices the hook at today's auctions (other seats still bid expecting a hooked dealer and the usual lead);
  bots against bots only.

### 3 Dec 2026: hooked-dealer test (4,771 batches, 95,420 deals, no duplicates) - the dealer picks the right side; the cost is losing ZERO

`hooked-dealer-test/results-laptop-2026-12-03.jsonl`, `summary-laptop-2026-12-03.txt`.
- Price of the hook, six sizes: $0.29 ±0.05 (4p10), $0.45 ±0.06 (5p8), $0.56 ±0.06 (5p10), $0.80 ±0.07 (6p5),
  $0.69 ±0.05 (6p6), $0.65 ±0.04 (6p8); it takes the wanted bid in 25-31% of deals.
- THE DEALER'S CHOICE OF SIDE IS RIGHT. Where both one under and one over are possible, its own choice beats always
  under by $0.31 ±0.15 (4p10), $0.44 (5p8), $0.45 (5p10), $0.90 (6p5), $0.75 ±0.12 (6p6), $0.65 ±0.13 (6p8), and
  always over by $0.91 to $1.20. When it chose over, under would have been $1.0 to $2.6 worse; when under, over $1.3
  to $1.9 worse. Its simulation's expectations match the real cards within about $0.2 for the bid it makes (the side
  it rejects when going under turns out $0.4-0.5 better than expected, not enough to change the choice). Close
  calls (rated within $0.50) show no usable bias, all sizes pooled: +$0.34 ±0.37 and +$0.52 ±0.38 for over.
- It goes UNDER about two times in three (65-68%) when it has the choice. The "61% over at six players" in the
  first-lead reading was mostly deals where ZERO was barred and one is the only neighbour.
- WHERE THE MONEY GOES: barred from zero in 3.3% of deals (4p10), 7.1% (5p8), 8.7% (5p10), 12.4% (6p5), 10.5%
  (6p6), 10.2% (6p8), costing $3.8 to $4.8 each time (zero would make 76-88%; the forced one makes 55/52/60/36/40/50%)
  = $0.13, $0.29, $0.42, $0.52, $0.46, $0.49 a deal. Barred from one or more: 15-22% of deals at $0.7 to $1.6 each =
  $0.14 to $0.29 a deal. So at five and six players two thirds to three quarters of the hook's price is losing zero.
- No change to the game: nothing to fix in the dealer's bidding. Untested: whether a dealer forced off zero could
  PLAY the hand better than the plain network (it makes its forced one only 36-50% at six players); whether the seat
  before the dealer gains by bidding to leave zero barred. Bots against bots only.

### 3 Dec 2026 (evening): lost-zero tests built (`lost-zero-test/`), package `ohhell-lostzero.zip` sent

Two follow-ups to the hooked-dealer result, run together by `overnight.js` (sizes 6p6, 6p8, 5p10, 5p8, 4p10; seeds
90000000+k; `summary.js` reads both):
1. `forced.js`: can the dealer play its way out of a lost zero? Each deal bid as the game bids, then played with the
   dealer by the plain network and by the published card reading (others plain). Deals sorted Z (hook barred zero),
   O (barred another wanted bid), N (did not bite); reading played on all Z and O and one N in four. Question: is
   reading worth more on Z than on N (it is worth about $0.29 a deal to a seat in general)?
2. `squeeze.js`: does the seat before the dealer gain by leaving zero barred? Every bid in that seat's simulation
   table is tried for real (dealer replies with its own simulation, plain-network play-out). Reads out: the
   zero-barring bid against its own choice, by how much worse the simulation rated it; and real minus expected by
   what each bid leaves barred (whether the look-ahead through the bidding network is honest about the dealer).
Trial run of 108 deals in the workspace only (scripts work; no result).

### 4 Dec 2026: lost-zero tests, FINAL (3,174 batches, no duplicates; 31,720 + 31,760 deals)

`lost-zero-test/results-laptop-2026-12-04.jsonl`, `summary-laptop-2026-12-04.txt`.
1. PLAY AFTER A LOST ZERO (dealer by card reading minus dealer by plain network, same deals, all sizes pooled):
   hook barred zero +$0.30 ±0.13 (2,518 deals; makes 50.3% -> 53.2%); barred another wanted bid +$0.76 ±0.11
   (5,796; 52.9% -> 60.8%); hook did not bite +$0.66 ±0.10 (5,857; 66.7% -> 73.4%). By players, barred zero against
   no bite: 4p +0.25 ±0.48 / +0.74 ±0.25; 5p +0.40 ±0.24 / +0.81 ±0.17; 6p +0.23 ±0.14 / +0.46 ±0.13.
   So better play recovers about 30 cents of a loss of about $4, less than half what it gains on an ordinary hand:
   the lost zero is mostly the hand, not the play. (Reading is worth more to the dealer here than the $0.29 a deal
   measured for a seat in general on 23 Nov; different deals and sizes, not followed up.)
2. THE SEAT BEFORE THE DEALER: switching to the bid that leaves zero barred costs it $2.50 ±0.30 (4p10), $3.37
   (5p8), $3.39 (5p10), $3.94 (6p6), $3.81 (6p8) a deal on the deals where its table offers one. It leaves zero
   barred by its own choice in 5.5 / 9.4 / 10.1 / 13.7 / 12.4% of deals, and one less or one more would then have
   been $1.5 to $4.1 worse. Close calls (simulation rated the zero-barring bid within $0.50; 604 deals, 1.9%): real
   +$0.04 ±0.50, no lean. Real minus expected by what the bid leaves barred: within about $0.2 everywhere except a
   general optimism of $0.1 to $0.3 (its own choice: expected +$0.30 to +$0.44, real -$0.01 to +$0.22), the usual
   price of picking the top of a noisy table.
CONCLUSION: nothing to change. The hook thread is closed: the dealer's deficit is the hook; most of it is the lost
zero; the dealer picks the right side when it has a choice; better play recovers little; the seat before the dealer
should not bend its bid to inflict it. Bots against bots; "play" means the bots' two ways of playing.

### 12 Dec 2026: second outside review received (`outside-review/second-review-2026-12-12.md`)

Checked so far BY READING THE CODE ONLY (its reproduction script has not been run here yet):
- CONFIRMED: `dealFirstFit` (play_template.html) gives up on voids on its 13th attempt and returns a deal that
  ignores them; `dealHidden`'s walk then only checks the cards it moves, so an impossible layout can reach pricing.
  The review's fixture (4p13 no trump, 64 legal layouts, a $4.86 gap both budgets price at $0) and its rate in
  natural play (5 of 158,652 direct calls at 4p13) are the reviewer's figures, not yet reproduced.
- CONFIRMED: `exact-endgame/key.js` line 160: CHECK passes `listAll: 0`, and line 86 reads `opt.listAll || 6000`, so
  the cross-check enumerated again instead of drawing. Line 81 drops hands under a millionth of the seat's best
  weight before checking that hands are disjoint (the game's `readExact` does not). Line 113 counts distinct layouts
  by array identity.
- CONFIRMED: `bidnet_block.js` always masks the dealer's barred bid, so in the hook tests the "free" dealer's menu
  was centred on a hooked bid; the reviewer counts the barred number missing from the free table in about 10% of
  in-range deals. If anything this understates the hook's price.
- ACCEPTED as wording corrections to my own conclusions: (a) "reading recovers 30 cents of a lost zero" compared
  different groups of hands; the right test is forced-bid gain minus free-zero gain on the same deals (not run);
  (b) "the dealer picks the right side" shows useful discrimination, not an optimal threshold; (c) "bidding last is
  the best seat without the hook" is supported at 4 and 6 players, not at 5p10 (+$0.02 ±0.12 at the usual lead);
  (d) error bars inside one report treat resampled layouts as independent and are not calibrated intervals.
- Nothing changed in the game yet.

### 12 Dec 2026 (afternoon): second review, items 1 and 2 - impossible deals fixed (reports now, bots after a money run); answer key repaired

ITEM 1, REPRODUCED with my own test (`browser-tests/void_rules.js`; the reviewer's script was not run). Position of
the reviewer's kind: 4 players, 13 cards, no trump, bids 8-2-2-2, South has won five tricks and holds seven diamonds
and the club 6; 64 layouts are possible. On the published page: the starting deal broke a void in 1,943 of 2,000
calls and the finished deal in 1,376; the game's read was built on ONE impossible layout and priced diamond 5 against
club 6 at -$5.00 (three of four seat rotations) where all 64 layouts give +$3.31 to +$4.97; the report's read priced
it at $0.00 to $2.50.
CAUSE: `dealFirstFit` gave up on voids at its 13th attempt. In big rounds with no undealt pile its first-come
attempts fail often, not rarely: about one decision in five at 4p13, 5p10 and 6p8 got a different read once the
start was made legal (94 of 496, 62 of 299, 40 of 264; mostly the walking read starting from another deal). The
walk repairs the start as it goes, so finished impossible layouts are rare (none in 23,778 calls on 300 random
13-card deals), but the starts were not even.
FIX (`play_template.html`): `dealCounts` (how many cards of each suit each seat takes in some deal that fits; a small
flow problem) gives the last attempt a deal that fits; `suitBounds` (least and most of each suit a seat can hold)
lets `readExact` list only hands that can be part of a whole deal (19,314 hands by the old count, 80 by the new one
here) and retry that way when exact drawing keeps clashing. After: no impossible deal; game read $3.11 to $5.00
against $3.31 to $4.97 over all layouts; report read $3.20 to $4.95; the deal is even over the 64 layouts (largest
departure 2.6 standard errors). All behind `READ.legal`.
PUBLISHED: reports always use it (`assessHand` sets `READ.legal` for its reads). The bots' own play is UNCHANGED
(`READ.legal:false`; checked: with the switch off the new page gives the same layouts as the old at every one of
280 decisions), because it changes a fifth of big-round reads and my rule holds such changes for a money run.
Package `ohhell-legaldeal.zip` (`read-money-test/v4/`: A today, B `{legal:true}`; 4p13, 5p10, 6p8, 4p12, 4p10, 5p8,
6p6, 4p7; seeds 91000000+). The report's version number was not raised, so saved reports are not redone
automatically. Not done: the same repair in the parked training code (`train-money-3/br.js`).
Tests run: void_rules, deal_rules, t21, t34, t35, t36, exact_late, seat_read, assertions (58).

ITEM 2, `exact-endgame/key.js`:
- `opt.listAll ?? 6000` (zero now means zero). CHECK really draws, fails loudly if it does not, and records how,
  how many draws and its best choice. First real cross-check, 70 late 4p7 decisions, 27 listed in full and checked
  by 8,000 exact draws each: 23 gaps compared, standardised differences mean 0.01, spread 0.93 (1 expected), two
  beyond 2, none beyond 3; the best choice differed once. The listing and the drawing agree.
- Pruning is OFF by default (`PRUNE=1e-6` restores it). On the 27 decisions listed in full both ways no value
  changed ($0.0000); on 50 drawn decisions the largest change was $0.014, inside the drawing noise. So the old
  results are unlikely to have been moved by it, on a small sample. With pruning off fewer positions fit under
  LISTALL, so more are drawn.
- Distinct layouts are counted by their cards. Positions left out are counted by reason and printed to the error
  stream (`too many hands to list`, `no hand fits a seat`, `no whole deal fits`, `draws kept clashing`).
- NOT redone: the laptop key run of 28 Nov under the repaired key; the report thresholds; coverage of omitted
  positions in that run.

### 12 Dec 2026 (evening): second review, item 3 - pricing one decision for print (`book-protocol/`)

`book-protocol/price.js` (+ `README.txt`; package `ohhell-bookprice.zip` with the page, `handtext.js` and `key.js`
beside it). Input: the game's "Copy as text" of a hand, a seat, and a trick (or the seat's bid).
- `--discover`: every choice (equivalent cards together) over 8 runs with their own seeds, to pick the pair.
- `--a X --b Y` / `--bid A --vs B`: 24 complete independent runs (fresh seed, fresh layouts, fixed budget of 640
  tried / 160 kept a run for plays, 150 deals for bids, no clock-dependent second read, `READ.legal` on); one number
  a run (the mean paired difference); answer = mean ± t(23) x spread / root 24. Verdict against a $0.25 line: clear,
  level, better-but-maybe-small, or cannot separate (which is said to be different from level).
- Cross-checks printed when they apply: the same 24 runs with a four times longer walk; every possible layout
  listed, or 20,000 exact draws, through the repaired answer key. A disagreement is flagged "do not print".
- Saves a JSON beside the hand with the runs, seeds, routes and the page's sha256.
Tried: Matt's 5p3 trump-lead hand, 3♦ against the 2♣ played: +$1.25 ±0.15 (exact draws +$1.15 ±0.07); thirteen
seeds gave +$1.03 to +$1.32 and every interval contained the exact figure (about $1.18). 5p8 opening A♦ against 2♠:
discovery had A♦ -$0.38 ±0.25, the named-pair pricing -$0.07 ±0.17 (longer walk -$0.03 ±0.15): the flattering
effect of choosing and pricing on the same runs, in one example. About 16 to 35 seconds a pricing in the workspace.
NOT done: coverage of the interval measured over many positions; a second continuation model (the careful network)
as a sensitivity arm; simultaneous intervals for "best of all" claims; the 20 book hands plus 20 controls the
review suggests.

### 13 Dec 2026: money run for the legal-deal fix (15,570 deals, 519 batches, no duplicates) - SWITCHED ON for the bots

`read-money-test/v4/results-laptop-2026-12-13.jsonl`, `summary-laptop-2026-12-13.txt`. One reading bot, same deals,
today (A) against `READ.legal` on (B):
- B minus A: 4p12 -$0.003 ±0.038, 4p13 +$0.015 ±0.065, 5p10 -$0.007 ±0.046, 6p8 +$0.010 ±0.027; those four pooled
  +$0.004 ±0.023 (7,800 deals); all eight sizes +$0.002 ±0.012. The deal came out differently in 2.1 to 7.2% of
  deals at those four sizes.
- Exactly zero difference in every deal at 4p7, 4p10, 5p8 and 6p6 (7,770 deals), as the workspace check predicted.
- Time: 4 to 9% more per decision at the four big sizes, none elsewhere.
- For reference, this run's reading bot against a plain-network seat: +$0.73 ±0.07 a deal over these sizes.
DECISION: `READ.legal:true` published. Money-neutral, removes impossible layouts and uneven starts, small cost in
time in the biggest rounds. Tests rerun: void_rules, deal_rules, bid_walk, t21, t35, exact_late, seat_read,
assertions (58).

### 15 Dec 2026: the report on a whole game (Matt's request)

In the review of a game's last hand (and on that hand in the saved-hands list): "Game report". It goes through every
hand of the game and shows, for your seat, in dollars against the table's average:
  1  your best bid, when you bid      2  the bid you made, when you bid      3  after the opening lead
  4  what you got
with the three steps between them (what your bids cost; what the later bids and the opening lead told you; your play
after the lead and the luck of the cards), every bid and play the hand report calls minor or major, dearest first,
each with a button to open that hand, and a hand-by-hand table. Kept in the browser (`ohhell-play-gamereports-v1`,
last 40 games); "Work it out again" redoes it.
- Line 3 is Matt's definition: every bid known and the FIRST CARD ON THE TABLE. When another seat led, layouts are
  read from the bids and that lead and played out from the next seat (`playOut` can now start at any seat). When you
  led, it is the worth of your actual lead from the hand report, and the report says how much of the step from line
  2 is your own leads.
- Line 1 is not flattered: the best bid is chosen on one set of 600 imagined deals and both bids are priced on a
  fresh 600 (`simulateBid` gains `cmpWith`, a comparison against a bid named beforehand, and a spread for each bid).
  So a bid's cost can come out slightly below zero.
- Every total carries a margin (root of the summed squares of the hands' sampling errors). The margins inside each
  hand are the report's own, which the second review showed are not calibrated intervals; they are a guide.
- "Worth" assumes every seat, yours included, plays on as the plain network does. Measured against these bots only.
Code: `gameBidStep`, `gameLeadStep`, `gameRow`, `gameTotals`, `runGameReport`, `gameReportHtml`, `showGameReport`
in `play_template.html`. Test `browser-tests/t37.js` (a two-hand game played in the page; the three sums hold, what
you got equals your money on the saved hands, a best bid costs nothing, Open hand, kept report, list button).
Time: about 40 seconds a hand in the workspace on five mixed test hands of 3 to 8 cards; not measured on a laptop or
a phone. Not done: a figure for the bots' seats; the same report for games with hands missing from the saved list.

### 15 Dec 2026 (later): game report - precision shown and selectable

The report now says what precision its play figures used ("Play figures at Normal precision (160 imagined layouts
...)") and has a Precision choice (Normal, High 4x, Very high 10x) beside "Work it out again". The first run uses
the page's own Precision setting. Precision applies to your plays and to line 3; the bid figures always use 600 +
600 imagined deals. `runGameReport(hands, onProgress, onDone, prec, fresh)`: a report kept with a hand is reused
only if it was made at the same precision; "Work it out again" redoes every hand; the hand keeps the new report on
your play unless the one it had was finer. Test t37 part 5 (High gives 640 layouts, bid figures unchanged, sums
hold, hands keep the finer report).
