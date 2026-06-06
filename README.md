# Chess 2.0

A playable local two-player pixel-art chess game with animated movement, battle
captures, procedural sound, promotion, castling, en passant, check, checkmate,
draw detection, and move history.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local address printed by Vite, usually `http://localhost:5173`.

## Production build

```powershell
npm.cmd run build
npm.cmd run preview
```

The deployable site is generated in `dist/`. Upload that folder to Netlify,
Cloudflare Pages, Vercel, GitHub Pages, or zip it for an itch.io HTML project.

## Controls

- Click a piece, then click a highlighted destination.
- Red rings indicate captures; green dots indicate normal legal moves.
- Use **Undo Move** to take back the last move.
- Promotion opens a choice of queen, rook, bishop, or knight.

## Replacing the procedural art

The current characters are generated in `src/pieceArt.js`, so the project works
without external assets. To use sprite sheets later, place them under
`public/assets/sprites/`, preload them in `GameScene`, and replace the generated
image objects with Phaser sprites and your idle/walk/attack/death animations.
