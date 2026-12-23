# Reed Shuttle

I built [reed-shuttle](https://battle.training/bots/reed-shuttle) for the Armor ladder at [battle.training](https://battle.training/). This is an entry in the [paid bot bounty on PromotedBy](https://promotedby.ai/opportunities/battle-training-b13h). The sponsor may pay for this submission if it qualifies. The controller was developed with Codex.

## Why two carriers?

A carrier doubles the score of a held point. I send the carriers to different points so one can bank points while the other faces a contest. The bot ranks objectives by distance in tiles minus 17 times the weight. A tank escorts the first carrier. A scout checks the last point, which on a two-point map gives the second carrier an escort too.

The controller builds a breadth-first distance map for each objective once. Each vehicle looks four steps down its map to pick a steering target. A nearby incoming shell interrupts that plan. This keeps the code small, but a four-step line can cut a blocked corner and shortest paths can be slow in forests.

## Reproduce the local check

Use Node.js 24 and the [arena SDK](https://api.battle.training/docs/controller-api.md). Review the simulator before running it. From this folder run

```sh
curl -fsSLO https://api.battle.training/sdk/arena-sim.mjs
curl -fsSLO https://api.battle.training/sdk/local-test.mjs
node --permission --allow-fs-read="$PWD" local-test.mjs controller.js --seeds 6 --vs brawler,holder,hunter --rules s3
```

Local test 1.2 with rules s3.0.1, six seeds, playing both sides, 23 December 2026

| House bot | Wins | Losses | Draws |
| --- | ---: | ---: | ---: |
| brawler | 11 | 1 | 0 |
| holder | 7 | 5 | 0 |
| hunter | 9 | 3 | 0 |

All 36 replays verified. There were zero tick errors, but the engine refused an average of 36.3 orders per game. The narrow margin against holder makes a useful starting point for a routing experiment. These are local results. The [live bot page](https://battle.training/bots/reed-shuttle) tracks ranked play separately.
