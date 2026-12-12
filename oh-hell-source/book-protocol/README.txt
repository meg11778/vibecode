OH HELL - PRICING ONE DECISION FOR PRINT (12 December 2026)

The report inside the game is for study. Its plus-or-minus is not a true
margin of error, and it picks the best card and prices it on the same imagined
layouts. For a figure that goes in the book, use this instead. It prices ONE
named pair of plays (or bids) with 24 complete, independent runs and gives an
honest interval.

What you need: this folder, and Node (already on your laptop).

STEP BY STEP (Windows)
  1. In the game, open the hand's review and use "Copy as text". Paste it
     into Notepad and save it in this folder, for example as  hand1.txt
  2. Open this folder in File Explorer, click in the address bar, type cmd
     and press Enter.
  3. FIRST, look at every choice, to decide which two to compare. For a play
     (here South's play to trick 3):
         node price.js hand1.txt --seat South --trick 3 --discover
     For a bid:
         node price.js hand1.txt --seat South --discover
     Use the seat's name exactly as it appears in the text (You, West, ...).
  4. It prints a line you can copy to price the top two. Or name your own
     pair. Cards are written rank then suit letter: 5D, 10H, QS, AC.
         node price.js hand1.txt --seat South --trick 3 --a 5D --b 6C
         node price.js hand1.txt --seat South --bid 2 --vs 3
  5. Read the answer. It also saves a file next to the hand
     (hand1.priced-trick3.json) with everything needed to repeat it.

HOW TO READ THE ANSWER
  "5D minus 6C:  +$1.25 +/-0.15" means the first is better by $1.25, and the
  true figure for these bots is very likely between $1.10 and $1.40.
  Then one of:
   - "better by at least $X (clear of the $0.25 line)": safe to say so.
   - "within $0.25 of each other: level": safe to say it does not matter.
   - "better, but the gap could be under $0.25": say which is better, not
     that it matters.
   - "Cannot separate them": do NOT write that they are equal. Run it again
     with more runs:  add  --batches 96
  Two cross-checks are printed when they apply. If either says DIFFERS or
  OUTSIDE, do not use the figure; send me the hand.

WHAT IT DOES NOT TELL YOU
  Every figure assumes the other players bid and play like these bots, and
  that play continues as the bots' plain network plays. It says nothing about
  human opponents.

Why discovery and pricing are separate: if you pick the best-looking card from
a set of runs and quote its lead from those same runs, the lead is flattered.
The pricing step always uses fresh runs.
