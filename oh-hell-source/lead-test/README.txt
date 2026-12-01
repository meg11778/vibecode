OH HELL - IS THE DEALER'S PROBLEM BIDDING LAST OR PLAYING LAST? (1 December 2026)

At five and six players the bots' dealer finishes $0.50 to $0.65 a deal
behind the other seats. The dealer's seat is two things at once: it bids last
(and is hooked), and it plays last to the first trick. This test takes them
apart. Each deal is bid and played once as the game is today, and then, with
the hook switched off, once with each seat in turn leading the first trick.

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
