OH HELL - THE DEALER'S LOST ZERO: TWO FOLLOW-UP TESTS (3 December 2026)

Most of what the hook costs the dealer is being barred from bidding zero.
Two questions are left, and this folder runs both at once:

 1. Can the dealer PLAY its way out? The same deals are played with the
    dealer using the plain play network and using the game's card reading.
    Does reading help more on the hands where zero was barred?

 2. Does the seat before the dealer gain by taking the dealer's zero away?
    Every bid that seat considers is tried for real, with the dealer
    replying and the cards played out.

Running it (Windows)
  1. Unzip this folder.
  2. Open the folder in File Explorer, click in the address bar, type cmd and
     press Enter.
  3. Type this and press Enter (16 is the number of hours; any number works):
         node overnight.js 16
  4. Leave the computer on and awake.

Stopping and starting
  Ctrl+C once: it finishes the batches in progress and stops (a few minutes).
  Everything finished is saved; the same command carries on.

To look at progress, in a second command window in this folder:
         node summary.js

When done, send back the file results.jsonl from this folder.
