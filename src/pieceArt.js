export const PIECE_NAMES = {
  p: 'pawn',
  r: 'rook',
  n: 'knight',
  b: 'bishop',
  q: 'queen',
  k: 'king',
};

export const TEAM_STYLES = {
  w: { tint: 0xffffff, base: 0xf1b84b },
  b: { tint: 0x9b7fc5, base: 0xe86f3c },
};

export function preloadPieceArt(scene) {
  Object.values(PIECE_NAMES).forEach((name) => {
    scene.load.image(`character-${name}`, `assets/characters/${name}.png`);
  });
}
