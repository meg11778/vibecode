OH HELL - WHAT DOES THE HOOK COST THE DEALER? (30 November 2026)

Each deal is bid twice by the bots: once with their old picture of the other
bidders and once with the new one. Each time the dealer's bid is worked out
twice: the legal bid, and the bid it would make if the hook did not exist. Both
are played out on the real cards. The gap is the price of the hook.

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
