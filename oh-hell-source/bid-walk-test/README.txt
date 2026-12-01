OH HELL - DOES THE WALKING SAMPLER MAKE THE BOTS BID BETTER? (1 December 2026)

Late in the auction the bots' bid simulation rests on very few imagined
deals; the dealer at six players often gives up and takes a plain guess. A new
sampler draws deals that fit the bids ahead directly. Each deal here is bid
three ways (everyone as today, everyone with the new sampler, only the dealer
with it) and played out on the real cards.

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
