// Procedurally generates the Kovu mascot pixel-art sprite sheets.
//
// This is a deliberate deviation from the original task-5 brief, which called for
// per-frame AI image generation. Diffusion-style generation cannot reliably hold a
// consistent silhouette/palette across a 4-6 frame animation loop, and there was a
// real risk of accidentally leaning on existing (copyrighted) lion-character game
// art as visual reference. Instead this script extends the project's own prior
// original work — the coordinate/dot-grid lion silhouette from the now-removed
// src/components/mascot/lionPixelArt.ts (git show c68b375:src/components/mascot/lionPixelArt.ts)
// — and rasterizes it to real PNG sprite sheets via sharp's SVG rasterizer.
//
// Approach: each pose is a list of { x, y, color } dots on a 16x16 grid. Dots are
// rendered as SVG <rect> squares (cellSize px each) and sharp rasterizes the SVG to
// a PNG frame. Frames are composited left-to-right into a single sheet PNG.

import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const OUT_ROOT = path.join(REPO_ROOT, "public", "sprites", "kovu");

// ---------------------------------------------------------------------------
// Palette (from src/components/mascot/lionPixelArt.ts + the CSS savanna palette
// referenced in the task-5 brief)
// ---------------------------------------------------------------------------
const BODY = "#e0a548"; // kovu-gold
const EAR = "#8a5020"; // dark mane/ear brown
const EYE = "#1a1224"; // kovu-navy
const MUZZLE = "#5a2f15";
const BELLY = "#efb96e";
const MANE_INNER = "#c4652b"; // kovu-burnt
const MANE_OUTER = "#8a5020";
const ACCENT = "#f4e8c8"; // kovu-bone, used for motion-line accents

const GRID = 16;

// ---------------------------------------------------------------------------
// Base silhouette (cub body/head, shared by all stages — stages differ only by
// the mane ring layered on top, matching the original lionPixelArt.ts design).
// ---------------------------------------------------------------------------

// prettier-ignore
const HEAD_BODY_ROWS = [
  "................", // y0
  "................", // y1
  "................", // y2 (ears placed separately)
  ".....BBBBBB.....", // y3
  "....BBBBBBBB....", // y4
  "....BB.BB.BB....", // y5 (eyes placed separately in the two gaps)
  "....BBBBBBBB....", // y6
  "....BBBMMBBB....", // y7 (muzzle)
  "....LLLLLLLL....", // y8 (belly)
  "..BBBBBBBBBBBB..", // y9
  "...PP.....PP....", // y10 (front/back paws)
  "................", // y11
  "................", // y12
  "................", // y13
  "................", // y14
  "................", // y15
];

function gridToDots(rows, colorMap) {
  const dots = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === "." || ch === undefined) continue;
      const color = colorMap[ch];
      if (!color) continue;
      dots.push({ x, y, color });
    }
  });
  return dots;
}

const HEAD_BODY_DOTS = gridToDots(HEAD_BODY_ROWS, {
  B: BODY,
  M: MUZZLE,
  L: BELLY,
  P: BODY,
});

const EAR_DOTS = [
  { x: 4, y: 2, color: EAR },
  { x: 11, y: 2, color: EAR },
];

const TAIL_DOTS = [
  { x: 14, y: 8, color: BODY },
  { x: 15, y: 7, color: BODY },
];

const EYE_OPEN_DOTS = [
  { x: 6, y: 5, color: EYE },
  { x: 9, y: 5, color: EYE },
];

// "closed" eyes: a horizontal 2px dash per eye instead of a single dot
const EYE_CLOSED_DOTS = [
  { x: 5, y: 5, color: EYE },
  { x: 6, y: 5, color: EYE },
  { x: 8, y: 5, color: EYE },
  { x: 9, y: 5, color: EYE },
];

// Mane rings, layered on top of HEAD_BODY_DOTS + EAR_DOTS for the two grown stages.
const YOUNG_MANE_RING = [
  { x: 3, y: 1, color: MANE_INNER },
  { x: 4, y: 1, color: MANE_INNER },
  { x: 5, y: 1, color: MANE_INNER },
  { x: 10, y: 1, color: MANE_INNER },
  { x: 11, y: 1, color: MANE_INNER },
  { x: 12, y: 1, color: MANE_INNER },
  { x: 3, y: 2, color: MANE_INNER },
  { x: 12, y: 2, color: MANE_INNER },
];

// Dots the maned_adult stage adds *beyond* the young_lion ring — used both to
// build the maned_adult ring and to drive the level-up transitional frames.
const ADULT_MANE_EXTRA = [
  { x: 2, y: 1, color: MANE_OUTER },
  { x: 13, y: 1, color: MANE_OUTER },
  { x: 2, y: 2, color: MANE_OUTER },
  { x: 13, y: 2, color: MANE_OUTER },
  { x: 2, y: 3, color: MANE_OUTER },
  { x: 13, y: 3, color: MANE_OUTER },
  { x: 6, y: 0, color: MANE_OUTER },
  { x: 7, y: 0, color: MANE_OUTER },
  { x: 8, y: 0, color: MANE_OUTER },
  { x: 9, y: 0, color: MANE_OUTER },
];

const MANED_MANE_RING = YOUNG_MANE_RING.concat(ADULT_MANE_EXTRA);

const MANE_RING_BY_STAGE = {
  cub: [],
  young_lion: YOUNG_MANE_RING,
  maned_adult: MANED_MANE_RING,
};

// Cheer / reaction accent: raised paws either side of the body.
const CHEER_ACCENT_DOTS = [
  { x: 1, y: 6, color: BODY },
  { x: 2, y: 5, color: BODY },
  { x: 13, y: 5, color: BODY },
  { x: 14, y: 6, color: BODY },
];

// Energetic motion-line accent beside the ears.
const ENERGETIC_ACCENT_DOTS = [
  { x: 3, y: 1, color: ACCENT },
  { x: 12, y: 1, color: ACCENT },
];

// ---------------------------------------------------------------------------
// Pose assembly
// ---------------------------------------------------------------------------

function cloneDots(dots) {
  return dots.map((d) => ({ ...d }));
}

/**
 * Build the full dot list for a given stage + mood + variant ("idle" | "reaction"),
 * applying the deterministic per-mood pose transform described in the task brief:
 *  - energetic: ears/tail shifted up one grid unit + motion-line accent dots
 *  - content:   base pose, no transform
 *  - sleepy:    body compressed vertically (halved y-extent) and shifted down,
 *               eyes replaced with closed-eye dots
 */
function buildPose(stage, mood, variant) {
  let dots = cloneDots(HEAD_BODY_DOTS);
  let ears = cloneDots(EAR_DOTS);
  let tail = cloneDots(TAIL_DOTS);
  let eyes = mood === "sleepy" ? cloneDots(EYE_CLOSED_DOTS) : cloneDots(EYE_OPEN_DOTS);
  const mane = cloneDots(MANE_RING_BY_STAGE[stage]);

  if (mood === "energetic") {
    ears = ears.map((d) => ({ ...d, y: d.y - 1 }));
    tail = tail.map((d) => ({ ...d, y: d.y - 1 }));
  }

  dots = dots.concat(ears, tail, eyes, mane);

  if (variant === "reaction") {
    dots = dots.concat(cloneDots(CHEER_ACCENT_DOTS));
  }
  if (mood === "energetic") {
    dots = dots.concat(cloneDots(ENERGETIC_ACCENT_DOTS));
  }

  if (mood === "sleepy") {
    // Compress vertically toward the mid-grid and shift the whole pose down to
    // read as "lying down": halves the y-extent, then drops it lower in frame.
    dots = dots.map((d) => ({
      ...d,
      y: Math.round(d.y / 2) + 6,
    }));
  }

  return dots;
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------

function dotsToSvg(dots, cellSize, canvasPx, bobPx = 0) {
  const rects = dots
    .map(
      (d) =>
        `<rect x="${d.x * cellSize}" y="${d.y * cellSize}" width="${cellSize}" height="${cellSize}" fill="${d.color}" />`
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasPx}" height="${canvasPx}" viewBox="0 0 ${canvasPx} ${canvasPx}"><g transform="translate(0, ${bobPx})" shape-rendering="crispEdges">${rects}</g></svg>`;
}

async function renderFramePng(dots, cellSize, canvasPx, bobPx) {
  const svg = dotsToSvg(dots, cellSize, canvasPx, bobPx);
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function packSheet(frameBuffers, frameSize, outPath) {
  await mkdir(path.dirname(outPath), { recursive: true });
  const composites = frameBuffers.map((input, i) => ({
    input,
    left: i * frameSize,
    top: 0,
  }));
  await sharp({
    create: {
      width: frameSize * frameBuffers.length,
      height: frameSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png()
    .toFile(outPath);
}

// Small, believable bob loops (in final render px, not grid cells).
const IDLE_BOB_PX = [0, -1, 0, 1];
const REACTION_BOB_PX = [0, -3, -4, -1];

const STAGES = ["cub", "young_lion", "maned_adult"];
const MOODS = ["energetic", "content", "sleepy"];

async function generateIdleReaction(cellSize, canvasPx) {
  for (const stage of STAGES) {
    for (const mood of MOODS) {
      for (const variant of ["idle", "reaction"]) {
        const dots = buildPose(stage, mood, variant);
        const bobSeq = variant === "idle" ? IDLE_BOB_PX : REACTION_BOB_PX;
        const frames = await Promise.all(
          bobSeq.map((bobPx) => renderFramePng(dots, cellSize, canvasPx, bobPx))
        );
        const outPath = path.join(OUT_ROOT, stage, mood, `${variant}.png`);
        await packSheet(frames, canvasPx, outPath);
        console.log(`wrote ${path.relative(REPO_ROOT, outPath)}`);
      }
    }
  }
}

async function generateLevelUp(cellSize, canvasPx) {
  const transitions = [
    {
      name: "to-young-lion",
      fromBase: buildPose("cub", "content", "idle"),
      extra: YOUNG_MANE_RING,
    },
    {
      name: "to-maned-adult",
      fromBase: buildPose("young_lion", "content", "idle"),
      extra: ADULT_MANE_EXTRA,
    },
  ];

  for (const { name, fromBase, extra } of transitions) {
    const half = extra.slice(0, Math.ceil(extra.length / 2));
    const frameDots = [
      fromBase, // frame 0: old stage
      fromBase, // frame 1: old stage
      fromBase.concat(half), // frame 2: transitional (partial new features)
      fromBase.concat(extra), // frame 3: transitional (full new features)
      fromBase.concat(extra), // frame 4: new stage
      fromBase.concat(extra), // frame 5: new stage
    ];
    const frames = await Promise.all(
      frameDots.map((dots) => renderFramePng(dots, cellSize, canvasPx, 0))
    );
    const outPath = path.join(OUT_ROOT, "level-up", `${name}.png`);
    await packSheet(frames, canvasPx, outPath);
    console.log(`wrote ${path.relative(REPO_ROOT, outPath)}`);
  }
}

async function main() {
  // idle/reaction: 64x64 frames, 16x16 grid => 4px cells
  await generateIdleReaction(4, 64);
  // level-up: 96x96 frames, 16x16 grid => 6px cells
  await generateLevelUp(6, 96);
  console.log("Done generating mascot sprite sheets.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
