// Pixel-art sprites as color-index grids. '.' = transparent.
// Each sprite is drawn scaled with smoothing off for crisp pixels.
const PALETTE = {
  ".": null,
  d: "#2e1a0c", // dark fur outline
  B: "#7a4a22", // fur brown
  t: "#e8b17a", // tan face
  s: "#c98a50", // snout / shadow tan
  w: "#fff8e0", // teeth / eye white
  r: "#ff3b3b", // evil red
  k: "#120a04", // black (pupils, nostrils)
  // hero
  H: "#ffcf9e", // skin
  h: "#5a3a1a", // hair
  G: "#2ec4ff", // goggles/visor
  C: "#1e7bd6", // shirt/cape
  c: "#0e4f8f", // shirt shadow
  b: "#3a2b6b", // boots/pants
  // friend
  F: "#ffd9b3", // friend skin
  f: "#8a5a2a", // friend hair
  P: "#ff5ec4", // friend shirt (pink)
  p: "#c93d97", // shirt shadow
  o: "#a06a2a", // ropes
  // pee
  y: "#fff27a", // pee bright
  Y: "#ffd23f", // pee deep
};

const SPRITES = {
  // Monkey-faced evil. 16x16.
  monkey: [
    "...dd......dd...",
    "..dBBd....dBBd..",
    ".dBttBd..dBttBd.",
    ".dBtsBddddBstBd.",
    "..dBBttttttBBd..",
    "..dBttttttttBd..",
    ".dBtdwwttwwdtBd.",
    ".dBtdrkttkrdtBd.",
    ".dBttttttttttBd.",
    "..dBttsssstttBd.",
    "..dBtskkkkstBd..",
    "..dBstwwwwtsBd..",
    "...dBtwkwkwtBd..",
    "...dBstwwwwsBd..",
    "....dBsttttsBd..",
    ".....dBBBBBBd...",
  ],
  // Hero peeing champion. 14x16.
  hero: [
    "...hhhhhhhh...",
    "..hhhhhhhhhh..",
    ".hhHHHHHHHHhh.",
    ".hHHHHHHHHHHh.",
    ".hHGGGGGGGGHh.",
    ".hHGGGGGGGGHh.",
    ".hHHHHHHHHHHh.",
    "..HHHHHHHHHH..",
    ".CCCCCCCCCCCC.",
    "CCcCCCCCCCCcCC",
    "CCcCCCCCCCCcCC",
    ".CcHHHHHHHHcC.",
    "..HHHH..HHHH..",
    "..bbbb..bbbb..",
    "..bbbb..bbbb..",
    ".bbbbb..bbbbb.",
  ],
  // Tied-up friend. 14x16.
  friend: [
    "...ffffffff...",
    "..ffffffffff..",
    ".fFFFFFFFFFFf.",
    ".fFFkFFFFkFFf.",
    ".fFFFFFFFFFFf.",
    ".fFFFooooFFFf.",
    ".fFFFFFFFFFFf.",
    "..FFFFFFFFFF..",
    ".oPPPPPPPPPPo.",
    "oPPpPPPPPPpPPo",
    "oPPpPPPPPPpPPo",
    ".oPpPPPPPPpPo.",
    "..PPPP..PPPP..",
    "..FFFF..FFFF..",
    "..bbbb..bbbb..",
    ".bbbbb..bbbbb.",
  ],
  // A single pee droplet. 6x6.
  drop: [
    "..yy..",
    ".yYYy.",
    ".yYYy.",
    "yYYYYy",
    "yYYYYy",
    ".yYy..",
  ],
};

// Validate every sprite is rectangular; throws early during testing if not.
for (const [name, grid] of Object.entries(SPRITES)) {
  const w = grid[0].length;
  grid.forEach((row, i) => {
    if (row.length !== w) {
      throw new Error(
        `Sprite "${name}" row ${i} has width ${row.length}, expected ${w}`
      );
    }
  });
}

function spriteSize(grid) {
  return { w: grid[0].length, h: grid.length };
}

// Draw a sprite grid centered at (cx, cy). scale = pixel size. flip mirrors X.
function drawSprite(ctx, grid, cx, cy, scale, flip = false) {
  const w = grid[0].length;
  const h = grid.length;
  const ox = cx - (w * scale) / 2;
  const oy = cy - (h * scale) / 2;
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const color = PALETTE[row[x]];
      if (!color) continue;
      const px = flip ? w - 1 - x : x;
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(ox + px * scale), Math.floor(oy + y * scale), scale, scale);
    }
  }
}
