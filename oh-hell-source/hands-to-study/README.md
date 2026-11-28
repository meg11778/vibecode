# Interesting hands to study

Hands where the bots are probably not wrong, but their play or the report's verdict differs from how Matt would play
it at the table. The aim is to work out the logic on both sides: what the bot is counting on, and what Matt's habit
is counting on. (Hands where a bot looks plainly wrong are bugs, and go to the engine conversation and the test
suite. Rules of thumb tested over thousands of deals are in `../axioms/`.)

## How a hand is studied

1. Matt pastes the hand from the game ("Save or share" on the review gives the text) and says which decision puzzles
   him and what he would have played.
2. Claude replays that exact position in node, with the same code the game runs: a seat's choice depends only on its
   own cards and what has been played, so the position can be rebuilt exactly. It reports
   - how often the bot picks each card (the bots sample, so a close choice is not always the same card);
   - what each card is worth in dollars and how often it makes the bid, at Normal and at Very high precision;
   - what the bot believes about the hidden cards, grouped into the few cases that matter, and what each card does
     in each case. This is usually where the logic shows.
3. Say plainly what is the bot's belief (how these bots bid and play) and what would differ against people.
4. If the two views still disagree after that, test it as an axiom over many deals.
5. Save the hand in `../engine/browser-tests/hands/` and the replay script here, with a few lines in the list below.

Templates: `../read-calibration/north_t4.js` (one decision, belief table), `k_or_2.js` and `book1_replay.js` (Matt's
book hand), `lead_5p3.js` (opening lead), `east_truth.js` (what a seat would do with each possible holding).
`OHHELL_ENGINE` must point at a folder holding `ohhell-play.html`.

Points to remember:
- Check the bot's own figures against real play-outs of the same line when a hand type can be dealt many times.
  That is how the "layouts that ignore the bids" error was found (21 Nov 2026).
- When Matt quotes a verdict that looks wrong, first ask whether it is a stored report from before a fix (reports
  are version 8 since 21 Nov 2026).
- Everything is measured against these bots, never against people.

## Hands so far (studied in the main conversation before this list existed)

- Zero bid, 4 players 4 cards, throw the 10♦ or keep the 4♠ (`matt_4p4_discard.txt`): the report's "level" verdict
  was right for these bots; East's own 5♦ throw was a noise mistake, since reduced.
- Book hand 1, 5 players 4 cards, king or two of trumps at trick 3 (`matt_5p4_book_hand1.txt`): the two, by about
  $0.42; the king loses to a lone ace behind (17%), the two only to a low lead from the ace (13%).
- Opening lead with 9♦ 3♦ 2♣, bid 1, 5 players 3 cards, table over (`matt_5p3_trump_lead.txt`): a trump lead beats
  the club by about $1.17 by stripping lone trumps.
- Zero-bid discard, 6♠ 6♥ 9♣ 7♣ (`matt_5p4_zero_discard.txt`): singleton or top of the doubleton; became the
  discard study (`../zero-discard/`).
- North's duck with Q-4 of trumps needing one trick, 4 players 7 cards (`matt_4p7_north_duck.txt`): the 4, because
  after the queen wins the 4 is a second winner; the 4 works when the last player holds one middling trump (11%).

## Hands studied in the hands-to-study conversation (from 22 Nov 2026)

- Win the trump ace, then what? 5 players, 9 cards, spades trump (5♠ turned); third seat A♠ 2♠ A♥ 4♥ 3♥ 2♥ J♣ 4♣ 2♦,
  bids 0 0 2 4 2 (one under), a zero bidder leads the 4♠ (`matt_5p9_ace_then_what.js`; a described position, so there
  is no game text in `hands/`; bids and hand can be changed on the command line). 6,000 layouts fitted to the bids
  and the lead, network in every seat after the forced cards: A♠ then 2♦ $1.10 (makes 92%), A♠ then A♥ $1.00 (92%),
  A♠ then J♣ $0.95 (91%), duck with the 2♠ $0.75 (86%); 2♦ minus J♣ +$0.15 ±0.05, A♥ minus J♣ +$0.05 ±0.05, 2♦ minus
  A♥ +$0.09 ±0.05. The card-reading bot wins the ace 90% (100% at 10x precision) and then leads the 2♦ 70% (100% at
  10x). Why: the J♣ wins only 20% of the time (no layout has every higher club undealt), so it mostly gives up the lead
  and delays the A♥, which stands up 87% now and less later; the 2♦ keeps both chances and adds the 2♠ as a ruffing
  trick (it takes a trick on 20% of layouts, against 8% after the J♣ and 4% after the A♥). The differences are small.
  Failures (share of layouts, 2♦ / A♥ / J♣ / duck): one short 4.3 / 4.6 / 7.4 / 8.4%, over 4.0 / 3.5 / 2.0 / 5.3%. Short
  is the A♥ trumped (mostly by the seat that bid 4) or stranded: held to the last trick because you never regained
  the lead and no live heart was led (J♣ line 2.6% + 0.6% where the heart led was already trumped; 2♦ line 1.6% +
  0.5%). That is not a network misplay (`WHY=1` shows it). Over is mostly the J♣ winning a club trick when following.
  Split: J♣ wins trick 2 (20%): makes 98.5%; loses (80%): makes 88.6%. A♥ wins (87%): 96.3%; trumped (13%): 62.8%.
  Over-ducking opponents (`DUCK=1`): the bots beat the jack with a higher club while holding one below it on 55% of
  layouts. If such a seat ducks 25 / 50 / 75 / 100% of the time, the J♣ line is worth $1.09 / $1.21 / $1.34 / $1.52
  (makes 92.0 / 93.2 / 94.6 / 96.4%); it draws level with the 2♦ line ($1.10) at about 25% and leads by $0.12 ±0.05
  at 50%. Only the trick-2 club is changed; a table that ducks everywhere is not modelled.
  After the J♣ wins trick 2 (`T3=1`, 1,211 layouts): every lead but the A♥ makes 98 to 98.5% (±0.4) and loses trick 3
  (the 4♣ wins it 1.6%). By money: 4♣ $2.07, small heart $1.97 to $2.00, 2♦ $1.86, 2♠ $1.62 (4♣ minus 2♠ +$0.45
  ±0.07); the gap is opponents busted (1.50 after the 4♣, 1.36 after the 2♠). The A♥ wins 87% and makes 13%.
  The card-reading bot at that lead (`RB=1`, 12 sampled positions): 4♣ 80% at Normal (small heart 13%, 2♦ 7%), 92% at
  10x; never the 2♠ or A♥; its own figures (4♣ $2.14 to $2.24, small heart $1.91 to $1.97, 2♦ $1.82 to $1.88, 2♠ about
  $1.5) match the play-outs. The plain network alone earns $1.77 there, about $0.30 under the best lead.
  Who goes down after each trick-3 lead (a busted zero bidder is worth 14/5 = $2.80 here, another seat $2.00): zero
  bidders busted per hand 0.75 after the 4♣, 0.71 after a small heart, 0.69 after the 2♦, 0.54 after the 2♠; the
  other two seats 0.75 / 0.76 / 0.72 / 0.83. That accounts for the whole money gap (4♣ over 2♠: +$0.60 from zero
  bidders, -$0.15 from the others).
- Ruff or pitch at trick 1? 5 players, 4 cards, hearts trump (K♥ turned), bids 0 1 1 1 0 (one under); a zero bidder's
  8♦ is winning, you hold Q♥ 10♠ 6♠ 3♠ needing one, the other zero bidder (dealer) still to play
  (`matt_5p4_ruff_or_pitch.txt`, `matt_5p4_ruff_or_pitch.js`). The report is right: 4,000 layouts, ruff $2.63 (makes
  97.0%), throw the 10♠ or 6♠ $2.99 (makes 86.4%), +$0.36 ±0.06; the 3♠ $2.76. Throwing leaves the trick with one of
  the two zero bidders every time (NW 67%, West forced to win 33%): zero bidders busted per hand 1.12 against 0.42,
  worth +$1.25 at $1.80 each, against -$0.85 for your own bonus. The card-reading bot throws a spade 96% (100% at
  10x). The throw loses only when the A♥ is out (27% of layouts: makes 52 to 84% there, 92% otherwise).
- Ace or three with three tricks left, zero bid, 5 players 5 cards (`matt_5p5_ace_or_three.txt`, `matt_5p5_ace_or_three.js`;
  looked at in the engine conversation, 22 Nov): holding 3♣ A♦ 6♦ on a heart lead, the report put the 3♣ ahead of the A♦.
  It is a tie: zero made 99.83% after the A♦ and 99.92% after the 3♣ on 40,000 layouts, two cents apart. Only the 6♦
  is worse (97%, about 30 cents). The report naming a "best" between two level cards is the confusing part.
- Two aces and two deuces (in-depth study, started 24 Nov 2026): 5 players, 4 cards, spades trump, third seat A♠ A♥ 2♥
  2♣ bids 1, table one under (`matt_5p4_two_aces.js`: real deals, your hand fixed, a random spade turned, the other
  seats bid as the bots do, deals not totalling 3 thrown away). Baseline: makes 92.4% ±0.2, worth $2.75 ±0.02 (20,000
  deals, bids drawn from the bidding network, network play in every seat); every miss is a second trick, never zero.
  Card-reading bot in your seat: 93.1% ±1.0, $2.80 ±0.09 (650 deals). Simulation bidders: 91.1% ±2.1, $2.80 ±0.19 (180
  deals). The bids total 3 on about half of all deals; the bot in your seat bids 1 every time.
  By opening lead (20,000 deals): spade 46% of hands, makes 95.3% ±0.2, $3.11; diamond 19%, 99.0% ±0.2, $3.12; heart
  17%, 88.8% ±0.5, $2.36; club 18%, 82.1% ±0.6, $1.84.
  Busts (7.6% of hands) by Matt's definitions: eaten (someone else led) 59.8%, all of it the A♥ following a heart on
  the last trick; knuckled (on lead) 40.2%: the A♥ led at the last trick 19.7%, the 2♣ 8.7%, the 2♥ 6.7%, the A♠ after
  the A♥ had already won 5.0%. The A♥ is the unwanted trick in 79.5% of busts.
  Of the A♥ busts (6.0% of hands), 96.9% never had a trick on which the A♥ could be thrown as a sure loser; the other
  3% all trumped a diamond lead with the A♠ when the A♥ could have gone instead (0.18% of hands).
  Club at trick 1, then a club or diamond at trick 2 with you void (`Q2=1`; 3,693 hands of 80,000, 4.6%): throw the A♥
  makes 98.7% ±0.2, $3.18; trump with the A♠ and lead the 2♥ makes 96.4% ±0.3, $2.84 (-$0.34 ±0.04); throwing the 2♥ or
  trumping and leading the A♥ about 52%. EXCEPTION: when someone ahead has already trumped the trick (691 hands),
  overtrumping with the A♠ is worth +$0.44 ±0.12 more than the throw although it makes 91.0% against 99.4%: 1.69
  opponents busted against 1.15. The card-reading bot agrees both ways (`RB=150`: A♥ 73% when nobody has trumped, A♠
  78% when someone has); the plain network trumps 61% overall, which is wrong when nobody has trumped.
  Diamond opening lead, you are void (`Q3=1`; 14,675 hands of 80,000): when the second seat follows (91% of these),
  throw the A♥: $3.19 against $2.96 for trumping with the A♠ (-$0.23 ±0.02), both making 99%; the throw busts the first
  and fourth seats more. When the second seat has trumped (9%; it had bid 1 in 97% of them), overtrump and lead the
  2♣: $3.37 against $2.94 (+$0.43 ±0.07), making 96.7% against 98.6%; the second seat is busted 47% against 33% and the
  dealer 45% against 32%. After the A♠ lead the 2♣, not the 2♥ (99% against 97%; 97% against 90% after an overtrump).
  Card-reading bot: A♥ 63% when the second seat follows, A♠ 97% when it has trumped. This corrects the first reading
  ("the two are the same"), which compared the network's own choices and was not a forced, paired test.
- Hooked dealer, zero or one? (28 Nov 2026) 5 players, 9 cards, hearts trump (3♥ turned), bids ahead 1 2 2 2, dealer
  holds 7♥ 6♥ Q♠ 10♠ 8♠ 5♠ 3♠ Q♦ 6♦, no club (`matt_5p9_dealer_zero.js`: real deals, the four bids ahead drawn from the
  bidding network and kept only when they are exactly 1 2 2 2; 20,000 kept of 7 million; network play in every seat).
  Zero: makes 83.0% ±0.3, $2.91. One: makes 69.1% ±0.3, -$0.35. Zero is better by $3.26 ±0.04: about +$3.77 from your
  own bonus (easier to make, and 14 points against 10), -$0.80 from tricks, +$0.30 from busts (1.56 others busted
  against 1.41; two or more busted 49% against 37%).
  Zero's busts (17% of hands), by the first trick eaten: a trump 51% (8.5% of hands; nearly always the 6♥ as your last
  trump on a trump lead), a spade 32% (5.3%; the 3♠ or 5♠ late, when the others are out of spades), a diamond 18% (3.0%).
  Two thirds come at tricks 6 to 9.
  First club lead, nobody has trumped (`CLUB=1`, 1,226 hands): throw the Q♦ ($3.30, 86.3%), not the 6♦ (-$0.57 ±0.10)
  or the top spade (-$0.96 ±0.12). When someone ahead has trumped above your trumps (`UNDER=1`, 8.5% of hands, mostly
  tricks 4 to 8), under-trump: with a diamond and both trumps +$1.00 ±0.35 over throwing the diamond (91.5% against
  82.9%, 158 hands; +$2.2 ±0.6 holding Q♦ 6♦, level holding only the 6♦); with a diamond and one trump +$2.49 ±0.36
  (89.9% against 65.4%, 217 hands); with only spades and one trump +$3.64 ±0.16 (96.9% against 64.3%, 1,146 hands).
  Which of the two trumps makes no difference. The plain network under-trumps every time; the card-reading bot on the
  first club lead throws the Q♦ only 60% (60 positions) and is not tested on the under-trump.
  Same hand with spades Q-8-6-4-2 (`HAND='7♥,6♥,Q♠,8♠,6♠,4♠,2♠,Q♦,6♦'`, 20,000 deals): zero makes 87.6% ±0.2, $3.40; one
  74.3%, $0.08; zero better by $3.32 ±0.04. Zero's busts 12.4%: a trump 73% of them (9.1% of hands), a diamond 24%
  (3.0%), a spade 3% (0.3%). So the better spades are worth 4.6 points and $0.49, all of it the spade busts; trump and
  diamond busts do not move. First club lead: Q♦ $3.79 (91.1%), 6♦ -$0.75 ±0.05, top spade -$0.86 ±0.06. Under-trump
  over the best throw: +$1.6 ±0.33 with a diamond and both trumps (96.5% against 82.7%), +$2.19 ±0.31 with a diamond
  and one trump (96.0% against 74.3%), +$4.05 ±0.16 with spades and one trump (99.6% against 63.6%).
