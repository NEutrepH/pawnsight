# Pawnsight

Free chess game review that runs entirely in the browser, rebuilt after the
game-review page of chessigma.com: same layout, same three tabs (Report,
Analysis, Insights), same 3D "key" buttons, same move classifications and the
same coach-style comments. Brand, logo, mascot and icon artwork are original to
this project.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173 (or the port Vite prints).

The game from the reference page is built in, at the same path:
http://localhost:5173/games/a51cc9d2-f30f-4a59-a6a5-ba948f5a1128?move=61

## Online

https://neutreph.github.io/pawnsight/

`npm run deploy` builds the site for the `/pawnsight/` path and pushes `dist/`
to the `gh-pages` branch (GitHub Pages serves it within a minute). A copy of
`index.html` is published as `404.html` so deep links such as
`/pawnsight/games/<id>?move=61` open the right page.

To send someone straight to their games, share
`https://neutreph.github.io/pawnsight/?username=<their chess.com name>`
(add `&site=lichess` for lichess). Their username is then remembered on their
device.

## What it does

- **Import games** from chess.com or lichess by username, or paste any PGN.
- **Full-game analysis** with Stockfish 19 (WebAssembly, single thread) at depth 16,
  about 30 seconds for a 30-move game. Results are cached in IndexedDB.
- **Report tab**: coach summary, evaluation graph with key moments, accuracy,
  move classifications (Sigma, Awesome, Best, Nice, Ok, Theoretical, Strange,
  Bad, Miss, Clown), game rating, 8 principles with win-chance cost, category
  ratings (Openings / Tactics / Conversion), "Start review" and
  "Learn from your mistakes".
- **Analysis tab**: coach comment for every move, best-move button, live engine
  (depth 20/25/30, 3 lines), clickable lines, best-move and threat arrows,
  free play on the board with a dashed "branch" strip.
- **Insights tab**: tactics found and missed, where you stand vs your rating
  band, accuracy per move, time per move.
- **Settings**: flip board, mute, recompute, share; live engine, best moves,
  engine depth, animations, threat arrows; board themes, piece sets, quality
  names (Fun / Common / Custom with rename).
- **Who's playing?**: the app opens on a screen with its two players
  (Homere25 and phneutree, listed in `src/lib/players.ts`). Picking one opens
  their games and makes them the active player; day streaks (and, later,
  lessons) are kept per player. The medal in the phone top bar and the switch
  key in the sidebar bring the screen back, "Someone else" leads to the usual
  home page, and Settings → Game turns the screen off. Browsing another
  player's games never changes the active player, and a review always takes
  the side of whichever of the two is in the game.
- **Phone app**: open the site in Safari, then Share → Add to Home Screen. It
  gets the Pawnsight icon and opens full screen on the players screen.
- Lessons, openings and puzzles: see *Learning* below.
- Analysis board, day streak, dark and light themes, phone layout, keyboard
  navigation (arrows, Home/End, `f` to flip).

## Learning (in French)

- **Leçons** (`/lessons`): 20 short lessons in 5 courses (basics, essential
  mates, tactics, opening principles, endgames), in the style of chess.com:
  the coach explains, then you solve positions on the board, with a hint,
  the solution, and the opponent's replies played for you. Content lives in
  `src/learn/lessons.ts`.
- **Ouvertures** (`/openings`): the White openings worth knowing, and for Black
  our advice against each White opening (1.e4, 1.d4, 1.c4, 1.Nf3, Italian,
  Spanish, Scotch, King's Gambit, Vienna, early queen, London) with the plans,
  the traps, master statistics from the lichess explorer, a trainer that plays
  the other side, and an explorer. Content lives in `src/learn/openings.ts`.
- **Parcours** (`/openings?tab=tree`, `/openings/parcours/:id`): an opening
  tree up to about move 8, "if he plays this, play that", with how often each
  reply is played at club level. Each tree is cut into 20 to 40 steps (discover
  each line with arrows and notes, replay it alone without a mistake, mixed
  reviews where the opponent picks replies by frequency, a final exam), plus a
  tree browser and free practice. Trees live in `src/learn/trees.ts` (format
  described in `src/learn/tree.ts`).
- **Puzzles** (`/puzzles`): puzzles from lichess (free database, CC0) by theme
  and difficulty, with a puzzle rating per player.
- Progress (lessons, lines learned, puzzle rating, day streak) is kept per
  player on each device (`src/lib/progress.ts`, key = `playerKey(account)`).

Checking the content after an edit:

```bash
npx vitest run src/learn            # every move is legal, mates are mates
ENGINE=1 npx vitest run src/learn   # Stockfish agrees with every answer (about 1 min)
```

## Board and pieces

- The pieces come from `public/pieces/`, made by `npm run pieces`. Outline widths, fills
  and size are the `LOOK` constants at the top of `tools/outline-pieces.mjs`.
- `src/lib/boardSize.ts` sizes every board: edge to edge under 900 px, otherwise the
  height of the window. Between 900 and 1360 px the menu folds by itself on pages with a
  board (its button opens it again), so the board keeps the room.
- The default board is "Bright Blue", mid-tone squares on which both colours stand out.
  The former "Dark Blue" is still in Settings → Style.

## How the numbers are computed

- Win chance from centipawns: `50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)`.
- Move accuracy: `103.17 * exp(-0.0435 * winLoss) - 3.17 (+1)`, per move.
- Game accuracy: average of a blended (volatility-weighted + plain) mean and a
  harmonic mean floored at 10. On the reference game this gives 59.9 / 56.1
  where chessigma shows 62.9 / 55.0.
- Classifications use the win-chance loss (Best = engine move, Nice ≤ 2, Ok ≤ 5,
  Strange ≤ 10, Bad ≤ 20, Clown > 20), plus Awesome (only move / mate),
  Sigma (sound sacrifice), Miss (failed to punish the opponent's mistake) and
  Theoretical (opening book).

## Credits and licenses

- [Stockfish.js](https://github.com/nmrugg/stockfish.js) – GPL-3.0
- [cm-chessboard](https://github.com/shaack/cm-chessboard) – MIT; "Staunty" pieces by
  sadsnake1, CC BY-NC-SA 4.0; standard pieces CC BY-SA 3.0
  Both sets are **modified** here (`tools/outline-pieces.mjs`): white pieces outlined in
  black, black pieces darker and outlined in white, Staunty drawn 8% bigger. The results
  in `public/pieces/` keep the licence of the originals.
- [chess.js](https://github.com/jhlywa/chess.js) – BSD-2-Clause
- Opening names: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) – CC0
- Fonts: Onest, Syne, Spline Sans Mono (Google Fonts, OFL)

Because the Stockfish build is GPL-3.0 and the Staunty pieces are
non-commercial, keep the source public if you publish the site and don't sell it.

`tools/build-openings.mjs` rebuilds `public/data/openings.json` from the lichess
TSV files; `tools/copy-vendor.mjs` copies the engine and board assets into
`public/vendor` (runs on `npm install`).
