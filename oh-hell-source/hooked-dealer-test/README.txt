OH HELL - WHEN THE HOOK BARS ITS BID, DOES THE DEALER PICK THE RIGHT SIDE? (2 December 2026)

The first-lead test showed the dealer's whole deficit is the hook. When the
hook bars the bid the bots' dealer wants, it goes one over 61% of the time at
six players, and those deals cost it far more than the ones where it goes one
under. Here every such deal is played out both ways on the real cards (and
with the barred bid, for reference), to see whether the dealer's own choice
was the better one.

Running it (Windows)
  1. Unzip this folder.
  2. Open the folder in File Explorer, click in the address bar, type cmd and
     press Enter.
  3. Type this and press Enter (12 is the number of hours; any number works):
         node overnight.js 12
  4. Leave the computer on and awake.

Stopping and starting
  Ctrl+C once: it finishes the batches in progress and stops (a few minutes).
  Everything finished is saved; the same command carries on.

To look at progress, in a second command window in this folder:
         node summary.js

When done, send back the file results.jsonl from this folder.
