OH HELL - DOES THE WALKING READ EARN MONEY IN BIG ROUNDS? (29 November 2026)

THIRD RUN. Use a NEW folder, and start it only after the second run
(ohhell-readmoney2) has finished and its results.jsonl has been sent.
One bot plays the same deals four ways: the game as it is today, today plus a
new "walking" read in the early tricks of big rounds, the walking read used
everywhere, and the game as it was on 26 November.

Running it (Windows)
  1. Unzip this folder.
  2. Open the folder in File Explorer, click in the address bar, type cmd and
     press Enter.
  3. Type this and press Enter (8 is the number of hours; any number works):
         node overnight.js 8
  4. Leave the computer on and awake.

Stopping and starting
  Ctrl+C once: it finishes the batches in progress and stops (a few minutes).
  Everything finished is saved; the same command carries on.

To look at progress, in a second command window in this folder:
         node summary.js

When done, send back the file results.jsonl from this folder.
