# Book claims: tests and charts

Tests of the claims in Matt Glassman's Oh Hell book, one folder per claim, named by its ID in the claim catalog
(the Sheet "Oh Hell book: claim catalog"; the manuscript itself is not in this repository). Started 14 Dec 2026.
Built on Jim Agniel's Oh Hell bid calculator (GNU GPL v3), modified by Matt Glassman.

## A bid on a hand

1. Write a config like `C3-05/c3-05.json`: players, cards, trump, the hand (rank then suit letter: `AH`, `10S`),
   the bids to compare, the seats to test (0 = first to bid) and the number of deals a seat.
2. `node bidtest.js C3-05/c3-05.json` writes `c3-05.result.json` beside it (uses `ohhell-play.html` from the
   repository root; set `OHHELL_PAGE` to use another copy). About 2.5 minutes for 20,000 deals x 5 seats x 3 bids.
3. `python3 bidchart.py C3-05/c3-05.result.json --out C3-05/C3-05-bid-chart` draws the standard chart as SVG and
   PNG (needs `pip install cairosvg` for the PNG). Options, because the right comparison differs by claim (Matt, 14 Dec):
   - `--seats nondealer` (default) | `first` | `middle` (not first, not dealer: these never have to lead, which
     matters most for zero bids) | `dealer` | `all` | a seat number, for an example set in one seat.
   - several result files in a row are pooled, every seat of every file counting equally: the same hand at
     different numbers of players, or a holding tested at several round sizes. Give `--title` when the hands differ.
   - `--split` draws two bars a bid: tables that ended underbid and tables that ended overbid, each labelled with
     its share of deals (the share moves with the bid itself: a higher bid pushes more tables over).
   - `--note` replaces the seat sentence under the title.
   The line under the title is written from the seats and files actually used.

Method: the hand sits in one seat; all other cards are dealt at random (turned card a random trump not in the
hand); seats ahead bid as the bots do (drawn from the bidding network); each candidate bid is tried on the SAME
deal; seats behind bid as the bots do given that bid; every seat, the fixed hand included, plays as the plain
network. Vienna scoring; money = own points minus the table's average. Intervals are 95%, from independent deals.
For the dealer, a deal where the hook bars a bid is left out of that bid's figures.

Chart style (Matt, 14 Dec): thin black box round the figure; best bid dark blue, other bids light blue, a bid that
loses money red; the book prints in colour.

Limits to state with every figure: the opponents and the hand's own play are the project's bots, not people; the
plain network is known to play some stretching bids badly, so a losing higher bid is a lower bound for that bid.
For one decision in a played hand (a play, or a bid with a known auction) use `../book-protocol/price.js`.

## Results

- C3-05 (Ch 3: S - / H A432 / C A432 / D 2, five players, nine cards): TRUE in all five seats. Seats ahead of the
  dealer: bid 0 makes 99.8%, +$4.27; bid 1 makes 96%, +$1.42; bid 2 makes 61%, -$0.97 (money within $0.03).
  Dealer: +$4.53, +$1.66, -$0.65. Bid 2 fails by falling a trick short. Underbid / overbid tables: bid 0 +$4.31 / +$4.08;
  bid 1 +$1.60 / +$1.11; bid 2 +$0.14 (makes 72%) / -$1.81 (makes 54%); the table ends overbid 16%, 38%, 57% of the time.
- Chapter 3.5 (all seven claims, 15 Dec): see `ch3.5/README.md`. `lib.js` plays deals with scripted cards and mixed
  policies; `chartkit.py` is the house style for charts other than the bid chart.
