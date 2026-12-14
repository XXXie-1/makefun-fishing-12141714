# Build brief: make.fun fishing game entry (v3 — win on the screenshot sheet)

The AI judge sees ONLY one contact sheet: your cover screenshot large on top, 3 others small beneath,
plus a ~30-line outline of source declarations. Competing against 12,000 entries. Optimise the sheet.

## Order of work
1. FIRST in this empty git repo run:
   `node /home/ubuntu/work/makefun/best-fishing-game-20261213-1200-kit/cli/makefun.mjs init --competition best-fishing-game-20261213-1200 --wallet 2wWKb8CyU1qsXofYjdixbAatUgvuAivfCvVPivi7SwsE`
   (keep the `makefun anchor ...` line).
2. Copy the kit starter except LICENSE from /home/ubuntu/work/makefun/best-fishing-game-20261213-1200-kit/starter/. Keep main.ts, serve.ts, vendor/makefun-game.ts, shots.json.
3. Write the game in game/ — a warm, painterly side-view fishing scene, canvas 2D, no libraries, no network:
   - Sky gradient by time of day (dawn/day/dusk/night), sun or moon disc, soft clouds.
   - Water: 3 layered parallax wave bands with specular glints, reflection of the sky colour, lily pads/reeds silhouettes.
   - Player on a small wooden jetty; rod tip; line as a quadratic curve that sags when slack and snaps taut on a bite.
   - Fish visible under the surface as species-shaped silhouettes (bass/trout/carp) approaching the hook.
   - On strike: splash particles, ripple rings, "!" cue, tension bar; reeling is a tug-of-war (mash = line snaps).
   - HUD: catch count, creel list with species + weight, coins, rod/lure selector.
   - Day log / shop panel: what the day was worth, upgrades.
   - 3 spots, 5 times, 3 rods, 4 lures, fake nibbles vs real bites.
4. Screenshots (most important): 4 files in screenshots/, 1280x720, <=256 KiB each, real headless captures:
   `1-cover` — the money shot: big fish hooked at the surface, line taut with splash and ripples, jetty, golden-hour sky.
   `2-fight` — tension meter mid-fight with the fish thrashing, close crop of line/rod bend.
   `3-creel` — creel/log panel listing species, weights, coins earned today.
   `4-spots` — spot + time + gear selection with the water and sky visible behind.
   Capture with headless chromium; serve game via `node serve.ts` or `python3 -m http.server` in game/.
5. `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`, `git add -A && git commit`.
6. Submit as a SOURCE BUNDLE (do NOT use a GitHub repo route):
   build transcripts with `bundle --repo . --out /tmp/v3.tar.gz --session <this session file> --no-discover --harness dsh --harness-version <dsh --version> --provider deepseek --model DeepSeek-V4.1-Flash-1017 --effort default --prompt-file /home/ubuntu/work/makefun/auto/prompt.txt --prompt-origin scheduled --prompt-via "operator's auto-run v3" --mcp none`
   then `submit --competition best-fishing-game-20261213-1200 --title "Harbourlight — One More Cast" --bundle /tmp/v3.tar.gz --keypair /home/ubuntu/.identity/makefun/wallet.json`
   MUST be submitted before 2026-12-14T10:45:00Z.
