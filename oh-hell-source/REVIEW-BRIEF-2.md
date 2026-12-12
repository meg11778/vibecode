# Oh Hell toolkit: second brief for an outside reviewer

Written 12 December 2026 for a second AI model asked to look over the project again. It stands on its own: you do
not need the first brief or any memory of the first review. Everything named here is in this repository
(`github.com/meg11778/vibecode`); paths are relative to `oh-hell-source/` unless they start at the root.

- Full lab notebook, every measurement with its date: `engine/README.md` (entries from 27 November are new since
  the first review).
- First brief: `REVIEW-BRIEF.md`. First review (GPT-Astra 6.2, 27 November): `outside-review/astra-review-2026-11-27.md`.

## What we would like from you

The first review read the code, found a real sampler bug with a ten-line reproduction, and proposed the test that
became our most useful tool. More of that, please. In rough order of value to us:

1. **Check the four new samplers** (section "What is new"). All were written after, and partly because of, the first
   review. One of them was published with a flaw that cost $0.56 a deal in 12-card rounds before a money run caught
   it. We would rather you found the next one. Wrong target distribution, a walk that does not mix, a fallback that
   fires more than we think, a standard error that does not mean what the code assumes.
2. **The card-play networks.** Training is parked after three plateaus. Two of your first-review tests on it were
   never run (section "What we did with the first review", point 4). Given what has been learned since, is there a
   training route worth a week of laptop nights, or is the honest answer that play-time search has taken what the
   networks could have learned?
3. **The bidding network as an opponent model.** It is now everyone's picture of everyone else's bids, and we know
   two places where it is a poor guide (section "Open questions", 3). What is the cheap test of whether that costs
   money?
4. **Our chain of reasoning on the dealer's deficit.** We reached the wrong conclusion twice before the right one
   (section "The hook"). Is the final account sound, or is there a third error?
5. **Anything stale or untested that we are treating as settled.** A list of what we know is stale is below; tell us
   what is missing from it.
6. Standard techniques from bridge, skat, hearts or spades programs that fit here and that we still are not using.

Please say how confident you are in each point and what test would confirm it. We work on one 10-core laptop
overnight (a friend's faster desktop some nights), all in Node with a little NumPy, no GPU. A test that needs more than
about 100,000 bot deals with card reading in one seat is a multi-night job. Nothing is taken on trust, ours or yours.

## The game, as implemented

- Oh Hell, 3 to 6 players, rounds of 1 to 13 cards. The seat left of the dealer bids first and leads. Trump is the
  suit of a turned card, which is out of play. A round dealing the whole deck is no trump.
- The dealer is "hooked": the bids may not add up to the number of tricks.
- Vienna scoring: a made bid scores 10 + tricks; a made zero scores 5 + cards in the round; a missed bid scores the
  tricks taken.
- THE OBJECTIVE IS MONEY, not own points: $1 a point, each player paid their points minus the table average. So a
  trick is worth $1 to whoever takes it, your own made-bid bonus is worth 10 x (P-1)/P dollars, and each opponent you
  bust is worth 10/P dollars. Every bid and play is judged on this.
- Card = suit*13 + (rank-2); suits 0 spades, 1 hearts, 2 diamonds, 3 clubs. "4p10" below means 4 players, 10 cards.

## The two published pages (single HTML files, all computation in the browser)

- `ohhell.html` (repository root): bid calculator. Monte Carlo over deals weighted to fit the bids already made;
  each candidate bid is priced by playing the deals out.
- `ohhell-play.html` (root): play against the bots. Mistake report for your play, a review of every seat's bids and
  plays, "swap a card and compare", deal set-up, saved hands.
- Built from `engine/play_template.html` + `engine/simbid_block.js` + the calculator's engine section by
  `engine/build_play.py`. Tests: `engine/assertions.js` (58 checks, all passing on 12 December) and
  `engine/browser-tests/` (Playwright: `t19.js` to `t36.js`, plus `deal_rules.js`, `mirror_rules.js`,
  `equiv_rules.js`, `exact_late.js`, `seat_read.js`, `bid_walk.js`, and saved hands in `hands/`).

## How the bots work today

1. **Card-play networks** (unchanged since 15 November). Two feed-forward networks, 2 hidden layers of 128, 52
   outputs (a score per card), weights embedded in the pages as 16-bit base64. Network 1 (262 inputs,
   `engine/net_best.json`): 4 players with trump, 2 to 12 cards. Network 2 (291 inputs, `engine/net2_best.json`):
   4 players no trump, 5 and 6 players. Inputs are public state plus own hand (`engine/encode.js`). Trained by
   imitation of a best-response search, then self-play with a one-step rollout teacher (for each legal card, deal
   the hidden cards some number of times, play on with the network, average the result; train toward a softmax of
   those values), first on points, then on money. 3 players and 1-card rounds use hand-written rules; 1-card rounds
   are also solved exactly (`one-card/`).
2. **Bidding network** (`bid-network/bidnet.json`, unchanged since 17 November): a probability for each bid from
   hand, seat and bids ahead, trained on about a million bids made by the bid simulation. It is not the bidder. It
   is the *picture of the other bidders* inside the bid simulation and the card reading.
3. **Bid simulation** (what the bots bid with; `engine/simbid_block.js`): sample deals that fit the bids ahead, let
   the bidding network bid the seats behind, play each candidate bid out with the card-play network, take the best
   money. Since 2 December the deals come from a walk over whole deals (`simChainDeals`) instead of weighted
   independent draws.
4. **Card reading** (what the bots play with; `readChoose`, `readLayouts` in `engine/play_template.html`): at each
   decision, get about 30 layouts of the hidden cards distributed as
   P(layout) proportional to [bidding network's probability of each seat's bid] x [card-play network's probability
   of each opponent's plays so far, softmax sharpness 2, floor 0.02], play every legal card out on each with the
   plain network, take the best money. When the top two are within 2 standard errors it draws another batch, up to
   4. Cards that are the same play (touching cards, mirror-image suits) are grouped. *How* the layouts are obtained
   is what changed; see below.
5. **Mistake report**: the same calculation with more layouts, in dollars, with a margin on each figure.
6. The inherited bid formula (`muFor`, `auctionFactor`, `bidAt`) is a fallback only, except in the calculator
   page, where it is still the picture of the other bidders.

Current settings, for reference: `READ = { K:30, MF:12, beta:2, eps:0.02, bid:"net", strict:true, tries:30,
rounds:4, z:2, deal:"fair", touch:true, anyTouch:true, tieNet:true, exact:16000, seat:true, seatDraw:6, seatKeep:1,
seatFull:0.7, seatMix:0.9, chain:true, chainSteps:10, chainN:3, chainWarm:0.3 }`; `SIMBID_CHAIN = true`.

## What we did with the first review

| Your point | What happened |
|---|---|
| 1. Hidden-card deal uneven (75/25 where 50/50 is right) | Confirmed and fixed in the live reader the same day: exchanges of three and four cards added (`dealHidden`; test `deal_rules.js`). Frequency in real play and money effect never measured. **Not fixed** in the parked training code (`train-money-3/br.js` `determinize`). The last-resort deal that ignores voids after 12 failed tries is still there; how often it fires is still not measured. |
| 2. A thin read can stop early | Tested against the answer key (below). Late in a hand it is not the trouble; weight collapse was. We did not build the "second independent pool" reader. The early-stop rule itself is unchanged. |
| 3. Report picks and prices the best card on the same layouts | Measured against the key: no inflation late in a hand (+$0.007 +/-0.012); mid-hand it was +$0.07 to +$0.09 a decision, cut to +$0.02 by a better sampler, not by your batch A / batch B design, which we did not build. |
| 4. Teacher sees information the student cannot; softmax target versus value regression | **Not run.** Confirmed in the code (`train-money-3/table.js`, `selfplay.js`). Card-play training was parked on 26 November and neither your frozen-decision teacher comparison nor the regression-on-value-minus-mean test on saved records was done. |
| 5. Does an opening's value depend on who plays on? | Run (`train-money-3/continuation.js`). No: on the overbid 10-card hand a trump lead beats the heart ace by $0.53 to $0.87 under all four combinations of networks. The same test showed one "bot weakness" in the first brief (A-4-3-2 with a bid of one) was our error, not the network's. |
| 6. Price of the hook to the dealer | Run, five tests, about 300,000 deals in all. See "The hook". Your design was right; our first reading of its result was wrong. |
| 7. Human calibration on specific card reads | Not possible yet: we have no recorded human deals with cards. We do now have 9 nights of human *bids* (see "Open questions", 6). |
| Main recommendation: an exact reference for late positions | Built (`exact-endgame/key.js`, `exact-endgame/README.md`). It became the yardstick for everything in the next section. |

## What is new since 27 November (the part most worth checking)

**Answer key** (`exact-endgame/`). The weight of a layout is a product of one factor per seat, so every hand each
seat could hold is listed with its factor and layouts are drawn exactly, or all listed. It reaches positions with
about 5 or fewer hidden cards a hand. Results, 3,284 decisions: late in a hand the old reader gave up under a cent a
decision; MID-HAND it gave up $0.044 to $0.067 a decision and picked another card 8 to 12% of the time where the key
separated the best card by $0.25 or more, almost all in reads carried by fewer than 10 distinct layouts.

That led to three new ways of getting layouts. `readLayouts` tries them in this order:

1. **`readExact`** (27 Nov): when the other seats' possible hands total at most 16,000, draw layouts exactly, the
   key's way. Against the key on 110 late decisions: loss $0.008 -> $0.002 a decision, wrong card where it matters
   1.8% -> 0.5%. Money: +$0.044 +/-0.013 a deal (21,780 deals).
2. **`readSeats`** (28 Nov): each other seat gets its own sample of hands, kept by bid probability and weighed by
   its plays; a layout is one hand from each with no card twice. Against the key on 403 mid-hand decisions: loss
   $0.052 -> $0.022, wrong card 8.7% -> 3.6%. **Published too early**: where the other hands take nearly all the
   unseen cards it returned copies of one or two layouts, and lost $0.56 +/-0.17 a deal at 4p12. Now used only when
   the other hands need at most 70% of the unseen cards and at least 90% of its layouts differ.
3. **`readChain`** (30 Nov), the "walking read": a Metropolis walk over whole layouts. Two cards of different seats
   (or the undealt pile) change places, sometimes three go round; a move is kept with probability equal to the ratio
   of the weights. Three walks from random deals, 10 steps between kept layouts, 30% warm-up. Against the key
   mid-hand (199 decisions): loss $0.021 +/-0.005 a decision. Money, in big rounds where the seat read stands aside:
   +$0.176 +/-0.089 a deal (7,380 deals; 4p13 +0.42, 5p10 +0.36, others inside their error bars).
4. The old read (fit to bids by rejection, then resample by play weight) remains for 3 players, 1-card rounds and
   when the others find nothing.

Everything since 26 November together: +$0.254 +/-0.096 a deal on big rounds. All of these money figures are one
card-reading seat against plain-network opponents with simulation bidders.

**`simChainDeals`** (2 Dec): the same walk for the bid simulation. Found because the dealer's bid simulation at
6p8 rested on about 55 deals' worth of weight and gave up (took the bidding network's raw bid) on 52% of bids. The
walk removes the give-ups (10.4% of all bids at 6p8 -> 0%) and is 10 to 30% faster. Money: dealer +$0.028 +/-0.019
pooled (64,460 deals); every seat walking, nothing clear of zero. Switched on as a tidy-up.

Things we would check in these if we were you, and have not:
- Is the swap proposal in `readChain` and `simChainDeals` symmetric, including the moves with the undealt pile and
  the three-card rings, so that keeping by the weight ratio alone is right?
- Mixing: 3 walks, 10 steps, 30% warm-up were chosen by comparing seat-card frequencies with walks 40 times longer
  (0.016 apart) at a handful of openings. Nothing tests it late in a constrained hand, where a walk could be stuck.
- `readSeats` draws "a hand from each seat with no card twice": is the joint distribution really the product
  weights conditioned on disjoint hands, or is there an order effect of the kind you found in `dealHidden`?
- The key can only validate up to about 5 hidden cards a hand. The walking read is used exactly where the key
  cannot reach (openings of big rounds). Its only validation there is variety of layouts and one money run.
- `readChoose` still computes its standard error from the number of picks; with the walk the picks are correlated
  draws from three chains.

## The hook (closed, but please check the reasoning)

The dealer is the worst seat at every size, by $0.07 (4p10) to $0.55 (6p6) a deal. The account, in the order we got
there (`hook-test/`, `bid-walk-test/`, `lead-test/`, `hooked-dealer-test/`, `lost-zero-test/`):

1. First reading (1 Dec): "the dealer's value fell even with no hook, so it is a shift of money between seats."
   WRONG. The owner objected that an unhooked last bidder has the most information and cannot be the worst seat.
2. Second reading: "the dealer's simulation is nearly blind, so thin samples explain it." Half wrong: the blindness
   was real (fixed by `simChainDeals`) but worth two to four cents, not the deficit.
3. Final (2 to 4 Dec), with the walk on and the seats ahead bidding identically on the same deals:
   - Price of the hook: $0.19 +/-0.07 (4p10), $0.45 +/-0.09 (5p10), $0.71 +/-0.09 (6p6), $0.68 +/-0.09 (6p8). That
     is the whole deficit. Unhooked, bidding last is the best seat (+$0.08 to +$0.18).
   - It takes the wanted bid in 25 to 31% of deals. Two thirds to three quarters of the cost at 5 and 6 players is
     being barred from ZERO (about 10% of deals at six players, $3.8 to $4.8 each time; the forced bid of one makes
     36 to 60%).
   - Where the dealer can go one under or one over, its own choice beats always-under by $0.31 to $0.90 and
     always-over by $0.91 to $1.20, and its simulation's expectations match the real cards within about $0.2.
   - Better card play recovers about $0.30 +/-0.13 of a lost zero. The seat before the dealer loses $2.50 to $3.94
     a deal by bending its bid to bar zero.
   - Leading the first trick is worth +$0.14 to +$0.19; playing second, -$0.08 to -$0.11.
   Limits we know: the hook is priced at today's auctions (the other seats, and the bidding network's picture of
   them, still assume a hooked dealer and the usual lead); card play in most of these runs is the plain network.

## What has been tried and did NOT work

- Card-play self-play, every form: longer money runs (a few cents, then flat); retraining at tables bid the way
  today's bots bid (16 generations, +$0.000 +/-0.019); a teacher with ten times the samples (32 generations: it
  learned the trump opening it was aimed at, 72% against 0%, and plays the rest of that hand better, but money over
  all deals -$0.008 +/-0.020). Parked 26 November.
- Distilling the card-reading teacher into a network with 156 extra who-played-what inputs: no gain in ten hours.
- A second bidding network trained on the newer bots' bids: describes them better (85% agreement against 81%), no
  money gain (+$0.010 +/-0.011). Not installed.
- The bidding network as the calculator's picture of other bidders: +$0.04 +/-0.09. Not published.
- More thinking: up to 8 batches on close calls, nothing; double the layouts +$0.05 +/-0.03 at twice the time. The
  owner chose to leave play at the normal setting.
- Tighter or exact bid fitting; ten times the layout search budget: no gain.

## Open questions (where a fresh eye would help most)

1. **Is there anything left for the card-play networks to learn that matters?** Three plateaus. Our diagnosis of the
   first two (a 20-sample teacher whose top pick is near-random in close spots) was right as far as it went: the
   careful teacher learned a habit. It did not win money. Meanwhile play-time reading is worth about $0.29 +/-0.04 a
   deal over the plain network (25,880 deals, before the new samplers) and more since. Options we can see: (a) your
   point 4 tests, cheap, never run; (b) the answer key or the walking read as teacher, so the network learns from
   the same beliefs the reader uses; (c) a value head, so playouts could stop early; (d) a bigger network or better
   inputs; (e) accept the network as a rollout policy and stop. Which, and what would you measure first? Note the
   reading's likelihood (`READ.beta`) depends on the network's score scale, so a change of training target is not
   free.
2. **Playouts continue with the plain network**, in the reader, the report, the bid simulation and the calculator.
   Known blind spots: never opens a trump on overbid hands with side winners; leads a small trump into a lone top
   trump while still needing tricks (35 to 43%); rarely throws high cards after going over. The careful-teacher
   network (`train-money-3/results/net_careful_g32.json`) fixes the first and is level on money. It has never
   been tried as the continuation policy under the card reading.
3. **The bidding network is a poor guide in at least two places**, and it is the opponent model everywhere.
   (a) At the hook: on hands where a dealer wants the barred bid, it goes one over 39 to 46% of the time; the real
   bots (the simulation) go under about two times in three, and always-under is $0.17 to $0.44 a hand better
   (`axioms/06-dealer-hook/`). (b) A lone trump king, second to bid at 5p7: it bids zero about 92% of the time,
   where zero makes 24 to 33% and one is $2.2 to $2.5 better (`axioms/13-surprising-zeros/`). The simulation should
   catch both when it is the bidder, but the reader and the simulation *believe* other seats bid this way. Effect on
   money: not measured. It was trained on bids made before the walking sampler, so its late seats learned from a
   half-blind teacher.
4. **Reading bots against reading bots has never been measured.** Every money figure for the reader is one reading
   seat against plain-network opponents. The published game puts a reader in every seat. The reader's play
   likelihood assumes opponents choose by softmax over the plain network's scores; a calibration run on 17 November
   with readers in every seat said that fit was fine (best sharpness 1.9 against 2 used), before any of the new
   samplers.
5. **An unexplained difference**: card reading was worth +$0.66 +/-0.10 a deal to the dealer on ordinary hands in
   the lost-zero test (5 and 6 players, larger rounds), against +$0.29 +/-0.04 for a seat in general on 23 November.
   Different deals, sizes and sampler versions. Not followed up. Is the reader worth more in late seats, or in big
   rounds, or is this the new samplers?
6. **Human bids, no human cards.** The owner's league exported 9 nights from its scoring app: 287 hands, 1,441 bids
   with seats, dealer, tricks and scores, no cards (kept out of this public repository because it has first names).
   Against bids drawn from the bidding network at the same table sizes: overbid share is about the same (21 to 25%
   against 24 to 26% at 4 and 5 players), but people cluster at one under (58 / 53% against 43 / 41%) and bid zero
   less (22 / 32 / 37% of bids at 4 / 5 / 6 players against 29 / 41 / 49%). A league dealer barred from zero makes
   45% (33 hands) against 65% otherwise, the same picture as the bots. Many hands are a variant in which a bust
   sits out the next hand, so incentives differ. What can bids alone legitimately tell us about how the bots'
   opponent model differs from people, and is a "human-like" bidding picture worth building from this little data?
7. **Predictable bots.** They mix only between cards that are the same play, plus accidental mixing from sampling
   noise. Reads of "which card was chosen" are therefore sharper against them than against people. We make no claim
   about strength against humans and have no measure of it.
8. **The report where the key cannot reach.** Openings and early tricks of big rounds have no exact reference.
   The owner is writing a book and intends to check roughly 400 of its claims with these engines (about 120 of them
   specific plays on specific hands), so "can a single position be priced reliably enough to print" matters as
   much as average strength. The report's extra sampling on a thin read is still clock-limited (`play_template.html`, the `ASSESS.thin` line), so a figure is not reproducible to
   the cent across machines. How would you put honest error bars on an opening's verdict?

## Known to be stale (measured before a change and not re-measured)

- Seat-value maps (`seat-values/`, 13,500 deals a square): measured before the walking bid sampler and all the new
  reads, with plain-network play.
- The price of the hook was measured after the bid walk but with plain-network play in most runs.
- The calculator `ohhell.html` has its own bid simulation, with the formula picture and weighted independent draws;
  its late seats at 5 and 6 players are thin (6,000 deals can carry the weight of 74 to 366). Unchanged.
- The bidding network and bidding network 2 were trained on bids made before the walking sampler.
- The 17 November calibration of the play likelihood; the 21 November "close calls earn their time" result
  (+$0.17 +/-0.03); the 23 November "reading is worth $0.29": all before the new samplers.
- The rules of thumb in `axioms/README.md` (14 entries) mostly use plain-network play for every seat; entries say so.
- Not measured at all: speed on a phone; 3 players (rules only); the every-seat review's accuracy.

## How to check things yourself

- Node only, no dependencies for the engine. From the repository root:
  `node oh-hell-source/engine/assertions.js ohhell.html`
- The page's reading and bidding code runs in Node through `bid-network/bidder-test/arena_node.js`; the newer test
  folders (`read-money-test/`, `bid-walk-test/`, `lead-test/`, `hooked-dealer-test/`, `lost-zero-test/`) each have
  an `overnight.js` that shows how the page code is loaded, a `summary.js`, and the results files they produced.
- Answer key: `exact-endgame/README.md` gives the command line.
- Training code and its exam: `train-money-3/` (`README.txt`, `exam.js`, `teacher_check.js`, `careful.js`,
  `continuation.js`).
- Your first-review reproduction script still runs; since the fix the live reader gives 50 / 50 and the training
  `determinize` still gives 75 / 25.
- Licence: GPL v3, forked from Jim Agniel's calculator (`github.com/agniel/vibecode`); keep the notices in file
  headers.

## House rules for anything you propose

- Money, with error bars, on paired deals. Say what was not tested.
- Everything is bots against bots. Do not infer strength against people.
- A change to a sampler is checked where it was *not* validated (openings, big rounds) before it is published, and
  when it changes play it waits for a money run. We learned that one the hard way.
