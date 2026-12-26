// The Thronglet sprite, drawn pixel-for-pixel from the reference:
// golden-yellow, big square-ish head, ears sticking out sideways with
// reddish-brown inner ears, pale antenna tuft, tall white eyes with low
// black pupils, tiny brown nose, blue tunic, small yellow arms and feet.
// One character = one sprite pixel.
export const SPRITE = [
  "..........AAA.................",
  "..........AAA.................",
  ".............AA...............",
  ".............AA...............",
  ".....BBBBBB..CCAA..BBBBBB.....",
  ".....BBBBBB..CCAA..BBBBBB.....",
  "...CCCCCCCCC.CCAA.CCCCCCCBB...",
  ".CCCCCCCCCCCCCCCCBBBBCCCCDDBB.",
  ".CCDDDDEECCCCCCCCBBBBDDDDDDBB.",
  ".CCDDDECCCCCCCCCCBBBBFFEDDDBB.",
  ".CCDDEECCCCCCCCCCCBBBBFEEDDBB.",
  ".CCDECCCCCCCCCCCCCBBBBBFFEDBB.",
  ".CCDCCCCCCCCCCCCCCBBBBBBFEEBB.",
  ".CCECCCCCCCCCCCCCCBBBBBBFBBBB.",
  "CCCGHCCCCCCCIIIICCBIIIIBFBBBBB",
  "CC..HCCCCCCCIIIICCBIIIIBFF..BB",
  "....HCCCCCCCIIJJCCBJJIIBFF....",
  ".....HHCCCCCIIJJCCBJJIIBFF....",
  ".....HHCCCCCIIJJCCCJJIIBFF....",
  ".....GGCCCCCIIJJCCCJJIIBFF....",
  ".....GGCCCCCCCCCCBBBBBBFF.....",
  ".....GGCCCCCCCCCCKKBBBBFF.....",
  ".....GGGGCCCCCCCCKKCCCCCC.....",
  ".......GGCCCCCCCCCCCCCCCC.....",
  "...CCCCCCCCCCCCCCCCCCCC.......",
  ".CCCCCCLLMMNNNNNNNNNOOOCCCC...",
  ".CCCCCCLLMMNNNNNNNNNOOOCCCC...",
  ".HHCCCCLLMMNNNNNNNNNNNOCCCC...",
  ".HHCCCCLLMMNNNNNNNNNNNOCCCC...",
  "...HH.LMMNNNNNNNNNNNNNO..HH...",
  "...HH.LMMNNNNNNNNNNNNNO..HH...",
  "........PPPPP....PPPPP........",
  "......QQCCCCC....CCCCCQQ......",
  "......QQCCCCC....CCCCCQQ......",
];
export const SPRITE_W = 30;
export const SPRITE_H = SPRITE.length;
export const PALETTE = {
  A: "#fae282", B: "#f4d364", C: "#e4b542", D: "#af491e",
  E: "#963f19", F: "#f4e584", G: "#a07228", H: "#bc8418",
  I: "#ffffff", J: "#000000", K: "#73501a", L: "#31749e",
  M: "#4485af", N: "#5d90bd", O: "#6aa6ce", P: "#534727",
  Q: "#a07e36",
};
// Gentle individual variation: only the tunic shade shifts a touch.
export const SHIRT_TINTS = ["#5d90bd", "#6398c4", "#5788b5", "#6a9cc6", "#5a8ab8", "#6192ba"];
export function shirtOf(tint) {
  return SHIRT_TINTS[((tint % SHIRT_TINTS.length) + SHIRT_TINTS.length) % SHIRT_TINTS.length];
}

/**
 * Draws the sprite as crisp pixels (no smoothing). Walking adds a bob
 * (applied by the caller), swinging arms/feet and flopping ear tips;
 * eyes blink and close in sleep. `px` is the on-screen size of one
 * sprite pixel; (sx, sy) is the ground point under the feet.
 */
export function drawThrongletSprite(ctx, sx, sy, px, opts) {
  const shirt = shirtOf(opts.tint);
  const swing = opts.moving ? Math.sin(opts.phase) : 0;
  ctx.save();
  ctx.translate(sx, sy);
  if (opts.flip) ctx.scale(-1, 1);
  const x0 = (-SPRITE_W / 2) * px;
  const y0 = -SPRITE_H * px;
  for (let y = 0; y < SPRITE_H; y++) {
    const row = SPRITE[y];
    let runStart = 0;
    let runChar = "";
    const flush = (endX) => {
      if (!runChar || runChar === ".") return;
      let dx = 0, dy = 0;
      const cx = (runStart + endX - 1) / 2;
      // Ear posture shows feelings: droop when sad/scared, perk when joyful.
      const ear = y >= 4 && y <= 15 && (cx <= 4 || cx >= 25);
      if (ear && (opts.feeling === "sad" || opts.feeling === "scared")) dy += 1.1;
      else if (ear && (opts.feeling === "joyful" || opts.feeling === "in love")) dy -= 0.55;
      if (opts.moving) {
        if (y >= 7 && y <= 15 && cx <= 3) dy = swing * 0.55;
        else if (y >= 7 && y <= 15 && cx >= 26) dy = -swing * 0.55;
        else if (y >= 25 && y <= 30 && cx <= 6) dy = swing * 0.8;
        else if (y >= 25 && y <= 30 && cx >= 23) dy = -swing * 0.8;
        else if (y >= 31 && cx < 15) { dx = swing * 0.7; dy = -Math.max(0, swing) * 0.45; }
        else if (y >= 31 && cx >= 15) { dx = -swing * 0.7; dy = -Math.max(0, -swing) * 0.45; }
        else if (y <= 3) dx = swing * 0.35;
      }
      ctx.fillStyle = runChar === "N" ? shirt : (PALETTE[runChar] || "#e4b542");
      // +0.6 overlap stops hairline gaps at fractional scales.
      ctx.fillRect(x0 + (runStart + dx) * px, y0 + (y + dy) * px,
        (endX - runStart) * px + 0.6, px + 0.6);
    };
    for (let x = 0; x <= SPRITE_W; x++) {
      const ch = x < SPRITE_W ? row[x] : ".";
      if (ch !== runChar) { flush(x); runStart = x; runChar = ch; }
    }
  }
  if (opts.lookUp) {
    // A tiny upward eye shift makes the whole colony visibly look toward the caretaker.
    ctx.fillStyle = "#e4b542";
    ctx.fillRect(x0 + 12 * px, y0 + 17 * px, 4 * px + 0.6, 3 * px);
    ctx.fillRect(x0 + 19 * px, y0 + 17 * px, 4 * px + 0.6, 3 * px);
    ctx.fillStyle = "#000000";
    ctx.fillRect(x0 + 13.5 * px, y0 + 15 * px, 2 * px, 2 * px);
    ctx.fillRect(x0 + 20.5 * px, y0 + 15 * px, 2 * px, 2 * px);
  } else if (opts.blink) {
    ctx.fillStyle = "#e4b542";
    ctx.fillRect(x0 + 12 * px, y0 + 14 * px, 4 * px + 0.6, 6 * px + 0.6);
    ctx.fillStyle = "#f4d364";
    ctx.fillRect(x0 + 19 * px, y0 + 14 * px, 4 * px + 0.6, 6 * px + 0.6);
    ctx.fillStyle = "#73501a";
    ctx.fillRect(x0 + 12 * px, y0 + 17 * px, 4 * px, Math.max(1, px * 0.7));
    ctx.fillRect(x0 + 19 * px, y0 + 17 * px, 4 * px, Math.max(1, px * 0.7));
  } else if (opts.feeling === "sad" || opts.feeling === "lonely") {
    // Heavy half-lids and a tear.
    ctx.fillStyle = "#e4b542";
    ctx.fillRect(x0 + 12 * px, y0 + 14 * px, 4 * px + 0.6, 2.4 * px);
    ctx.fillStyle = "#f4d364";
    ctx.fillRect(x0 + 19 * px, y0 + 14 * px, 4 * px + 0.6, 2.4 * px);
    ctx.fillStyle = "#7ec8f2";
    ctx.fillRect(x0 + 12.6 * px, y0 + 20 * px, 1.1 * px, 2 * px);
  } else if (opts.feeling === "in love") {
    ctx.fillStyle = "#ff5d85";
    ctx.fillRect(x0 + 13 * px, y0 + 15.4 * px, 2 * px, 2 * px);
    ctx.fillRect(x0 + 20 * px, y0 + 15.4 * px, 2 * px, 2 * px);
  } else if (opts.feeling === "scared") {
    // Wide eyes: pupils shrink to dots.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x0 + 14 * px, y0 + 16 * px, 2 * px, 4 * px);
    ctx.fillRect(x0 + 19 * px, y0 + 16 * px, 2 * px, 4 * px);
    ctx.fillStyle = "#000000";
    ctx.fillRect(x0 + 14.6 * px, y0 + 17.4 * px, 0.9 * px, 1.4 * px);
    ctx.fillRect(x0 + 19.6 * px, y0 + 17.4 * px, 0.9 * px, 1.4 * px);
  }
  ctx.restore();
}

/** The same sprite as crisp SVG pixels, for the panel and badge. */
export function portraitSVG(tint, blink) {
  const shirt = shirtOf(tint);
  let rects = "";
  for (let y = 0; y < SPRITE_H; y++) {
    const row = SPRITE[y];
    let x = 0;
    while (x < SPRITE_W) {
      const ch = row[x];
      let endX = x + 1;
      while (endX < SPRITE_W && row[endX] === ch) endX++;
      if (ch !== ".") {
        const fill = ch === "N" ? shirt : (PALETTE[ch] || "#e4b542");
        rects += `<rect x="${x}" y="${y}" width="${endX - x}" height="1" fill="${fill}"/>`;
      }
      x = endX;
    }
  }
  if (blink) {
    rects += `<rect x="12" y="14" width="4" height="6" fill="#e4b542"/>`
      + `<rect x="19" y="14" width="4" height="6" fill="#f4d364"/>`
      + `<rect x="12" y="17" width="4" height="0.8" fill="#73501a"/>`
      + `<rect x="19" y="17" width="4" height="0.8" fill="#73501a"/>`;
  }
  return `<svg viewBox="0 0 ${SPRITE_W} ${SPRITE_H}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}
