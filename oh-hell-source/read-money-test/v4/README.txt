OH HELL - DOES THE LEGAL-DEAL FIX CHANGE THE BOTS' MONEY? (12 December 2026)

The second outside review found that in tight positions the bots could be
dealt cards that break a void (a suit a player has shown out of). The fix is
already live in the hand reports. For the bots' own play it changes what they
imagine at about one decision in five in big rounds, so before switching it
on, one bot plays the same deals both ways here.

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
