# Chapter 3.5 ("Bourbon"): the seven claims, tested (15 Dec 2026)

Claim IDs are from the claim catalog. Everything is the project's bots against each other, scored in money
(points minus the table's average, $1 a point). `python3 charts.py` redraws all seven charts from the result files.
Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.

The hand: four players, six cards, spades trump. First seat S6 HT H9 H8 CT DT bids 0; the next two seats bid 0; the
dealer, SA S2 HQ DA D3 D2, bids 2. First seat leads the S6. (The text says "under by three"; with six-card hands and
these bids the table is under by four.)

| Claim | Test | Result |
|---|---|---|
| C3.5-01 duck the S6, do not take the ace; "97%" | `randy.js`, 20,000 deals, the two unseen hands redealt to fit their zero bids, lines scripted, plain network otherwise | TRUE. Duck makes 71.4%, +$2.52 +/-0.04. After the ace no other trump is left 99.4% of the time (text: 97%), so the S2 is a certain trick; best line after the ace makes 29.4%, +$0.17 +/-0.05; as played 0.3%, -$3.35. |
| C3.5-02 at trick 2 lead the HQ, not the DA; "way better" | same run | TRUE IN MONEY, NOT FOR THE REASON GIVEN. HQ line -$2.06, as played -$3.35 (gap $1.29 +/-0.02), but the HQ wins a third trick 99.7% of the time: the gain is all from busting zero bidders (1.5 against 0.6 of them). Exiting the D2 at once is better than both: 29.4%, +$0.17. |
| C3.5-03 the zero bid "should be a 10% hand" | `dennis.js` (5,000 deals with the auction 0-0-0-2) and `../bidtest.js dennis-bids.json` (20,000 deals, all auctions) | TRUE, AND WORSE. 34.5% before anyone else bids; 4.3% +/-0.6 once the table bids 0, 0, 2; 6.3% on this deal if the dealer ducks; 99.5% as the dealer played it. Zero is still the hand's best bid (-$2.58; one -$2.97; two -$3.28). |
| C3.5-04 the 11-, 12- and 13-rounds give most room to outplay | `edge.js`, 6,000 deals a round, one seat stronger bot minus weaker bot on the same deals | TRUE FOR THE BOTS. Edge rises from $0.46 a hand (3 cards) to $2.35, $2.52, $2.26 (11, 12, 13 cards), each +/-0.15. Card play is most of it ($1.91, $2.06, $1.44); bidding $0.54, $0.67, $0.80. The 13-round (no trump) is level with the 10-round ($2.08). |
| C3.5-05 the dealer is routinely trapped by the hook | `../../hook-test/hook.js` at 4 and 7 cards (500 and 280 deals, 15 Dec) and the laptop run of 1 Dec at 10 and 12 cards (9,080 deals each); `hook.summary.json` | TRUE. The dealer is barred from the bid it wanted on 34% +/-4 (4 cards), 31% +/-5 (7), 25% +/-1 (10), 28% +/-1 (12) of deals; costs $2.09 +/-0.89 (4 cards), $1.18 +/-0.24 (10), $1.20 +/-0.23 (12) each time; the 7-card cost is not resolved ($0.64 +/-1.13). |
| C3.5-06 return the opening-lead suit when a zero bidder had his guard pulled | `target.js 4 7 300000`: winner of trick 1 leads the suit back against its own choice | ONLY WHEN THE READ IS RIGHT. When the zero bidder truly holds only cards above the trick-one winner (5% of cases) the return lifts his bust rate from 40% to 59% and is worth +$0.12 +/-0.17 to the leader (+$0.63 +/-0.34 when the leader has already made). When he is out of the suit (45%) it cuts the bust rate 25% to 18% and costs $0.61; as a habit it costs $0.51 +/-0.04. Even when he is seen to play the lowest card he could hold (ace not winning) he is stuck only 18% of the time. |
| C3.5-07 one night's graph is meaningless | `match.js`, 8,000 31-hand matches | TRUE. One night's money for an average bot: sd $25.8, nine nights in ten between -$44 and +$42. A +$44 night: 4% of nights. Someone opens 8 for 8 in 4.3% of matches; someone leads by 25 points after 11 hands in 12.8%. A player whose card play drops to the rules engine after hand 11 loses $23.1 +/-0.5 a night and still finishes ahead 18%; on every third hand, $7.7 +/-0.3 (about 44 nights to see it). |

Limits: plain-network bots throughout (no card reading); the weaker bot in C3.5-04 and -07 is the rules engine and the bid
formula, not a person; C3.5-06 is one table size and tests only "lead the lowest card of the suit back at once".
