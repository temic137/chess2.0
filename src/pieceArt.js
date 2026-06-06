const PALETTES = {
  w: { main: 0xf4dfb5, shade: 0xc99662, trim: 0xf1b84b, dark: 0x4a3044 },
  b: { main: 0x57456c, shade: 0x30243f, trim: 0xe86f3c, dark: 0x171020 },
};

const PIECE_SHAPES = {
  p: [
    [3, 0, 2, 2], [2, 2, 4, 2], [1, 4, 6, 2], [2, 6, 4, 5], [1, 11, 6, 2],
  ],
  r: [
    [1, 0, 2, 2], [4, 0, 2, 2], [7, 0, 2, 2], [1, 2, 8, 3],
    [2, 5, 6, 6], [1, 11, 8, 2],
  ],
  n: [
    [5, 0, 2, 2], [3, 1, 4, 2], [2, 3, 5, 3], [1, 5, 5, 3],
    [3, 7, 4, 4], [2, 11, 7, 2],
  ],
  b: [
    [4, 0, 2, 2], [3, 2, 4, 3], [2, 5, 6, 2], [3, 7, 4, 4], [1, 11, 8, 2],
  ],
  q: [
    [1, 0, 2, 2], [4, 0, 2, 2], [7, 0, 2, 2], [2, 2, 6, 3],
    [1, 5, 8, 2], [2, 7, 6, 4], [1, 11, 8, 2],
  ],
  k: [
    [4, 0, 2, 4], [3, 1, 4, 2], [2, 4, 6, 3], [3, 7, 4, 4], [1, 11, 8, 2],
  ],
};

export function createPieceTextures(scene) {
  Object.entries(PALETTES).forEach(([color, palette]) => {
    Object.entries(PIECE_SHAPES).forEach(([type, rectangles]) => {
      const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
      const scale = 5;

      graphics.fillStyle(0x000000, 0.28);
      graphics.fillRect(8, 66, 42, 7);

      rectangles.forEach(([x, y, width, height], index) => {
        graphics.fillStyle(index % 3 === 0 ? palette.trim : palette.main);
        graphics.fillRect(x * scale, y * scale, width * scale, height * scale);
      });

      graphics.fillStyle(palette.shade);
      graphics.fillRect(15, 28, 10, 20);
      graphics.fillRect(35, 38, 8, 18);
      graphics.fillStyle(palette.dark);
      graphics.fillRect(20, 18, 5, 5);
      graphics.fillRect(34, 18, 5, 5);
      graphics.lineStyle(2, palette.dark, 1);
      graphics.strokeRect(5, 0, 45, 65);

      graphics.generateTexture(`${type}-${color}`, 56, 76);
      graphics.destroy();
    });
  });
}
