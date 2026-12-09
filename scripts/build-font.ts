/**
 * Hand of Harsh (v6) — genuinely BAD, rushed, clumsy developer handwriting
 *
 * Zero high-frequency shaking/vibration — instead, authentic bad-handwriting traits:
 *   - Fast, steady, slightly angular clumsy strokes (like scribbling fast in tldraw or on a sticky note)
 *   - Wildly uneven letter sizes (tiny squashed r/e/o next to tall clumsy t/h/d/P/H)
 *   - Real baseline drift (-48 to +52 UPM) and clashing per-letter leans (-14° to +16°)
 *   - Clumsy lumpy shapes: triangular/squashed bowls, missed closures, detached/crooked crossbars,
 *     uneven mountain-peak m/n, lazy flattened s/e, awkward uneven spacing
 *   - Working OpenType GSUB `calt` (different H in "Hi" vs "Harsh", alternating double letters)
 *
 * Run: bun run build:font
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import opentype from "opentype.js";
import wawoff2 from "wawoff2";

type Pt = [number, number];

interface StrokeOpts {
  scale?: number;
  exitTaper?: number;
  exitLen?: number;
  tension?: number;
}

interface RawStroke {
  kind: "poly" | "dot" | "tick";
  pts: Pt[];
  scale: number;
  exitTaper: number;
  exitLen: number;
  tension: number;
}

interface GlyphSpec {
  char?: string;
  name: string;
  strokes: RawStroke[];
  lsb?: number;
  rsb?: number;
  /** Clashing per-letter lean (radians, e.g. -0.22 to +0.25) */
  tilt?: number;
  /** Visible messy baseline drift in UPM (-50 to +55) */
  yShift?: number;
  /** Uneven vertical scale (0.78 to 1.15) */
  yScale?: number;
  /** Uneven horizontal scale (0.82 to 1.18) */
  xScale?: number;
  advance?: number;
}

// ---------- Helpers ----------

/** Fast, clumsy smooth-ish stroke — ZERO artificial vibration! */
function s(pts: Pt[], opts: StrokeOpts = {}): RawStroke {
  return {
    kind: "poly",
    pts,
    scale: opts.scale ?? 1,
    exitTaper: opts.exitTaper ?? 0,
    exitLen: opts.exitLen ?? 0.2,
    tension: opts.tension ?? 0.52,
  };
}

/** Rushed stroke with softer, natural pen-rounded turns */
function sharp(pts: Pt[], opts: StrokeOpts = {}): RawStroke {
  return s(pts, { tension: 0.34, ...opts });
}

function jab(x: number, y: number, dx = 24, dy = -26, scale = 1.08): RawStroke {
  return {
    kind: "tick",
    pts: [
      [x - dx * 0.5, y - dy * 0.5],
      [x + dx * 0.5, y + dy * 0.5],
    ],
    scale,
    exitTaper: 0.15,
    exitLen: 0.3,
    tension: 0.1,
  };
}

function inkDot(x: number, y: number, scale = 1.35): RawStroke {
  return {
    kind: "dot",
    pts: [[x, y]],
    scale,
    exitTaper: 0,
    exitLen: 0,
    tension: 0,
  };
}

// ---------- Clean, non-vibrating spine & outline expansion ----------

function subdivideCatmullRom(pts: Pt[], tension = 0.52): Pt[] {
  if (pts.length <= 1) return pts;
  if (pts.length === 2) {
    const [a, b] = pts;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(4, Math.min(18, Math.ceil(len / 34)));
    const out: Pt[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return out;
  }

  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const pPrev = pts[Math.max(0, i - 1)];
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const pNext = pts[Math.min(pts.length - 1, i + 2)];

    // Round off sharp corners softly; only damp true stem-retrace reversals
    let localT = Math.max(tension, 0.36);
    if (i > 0) {
      const v1x = p0[0] - pPrev[0];
      const v1y = p0[1] - pPrev[1];
      const v2x = p1[0] - p0[0];
      const v2y = p1[1] - p0[1];
      const l1 = Math.hypot(v1x, v1y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const dot = (v1x * v2x + v1y * v2y) / (l1 * l2);
      if (dot < -0.55) localT *= 0.32;
    }

    const tScale = localT / 3;
    const c1: Pt = [p0[0] + (p1[0] - pPrev[0]) * tScale, p0[1] + (p1[1] - pPrev[1]) * tScale];
    const c2: Pt = [p1[0] - (pNext[0] - p0[0]) * tScale, p1[1] - (pNext[1] - p0[1]) * tScale];

    const segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const steps = Math.max(4, Math.min(16, Math.ceil(segLen / 26)));
    for (let k = i === 0 ? 0 : 1; k <= steps; k++) {
      const t = k / steps;
      const mt = 1 - t;
      const mt2 = mt * mt;
      const t2 = t * t;
      out.push([
        mt2 * mt * p0[0] + 3 * mt2 * t * c1[0] + 3 * mt * t2 * c2[0] + t2 * t * p1[0],
        mt2 * mt * p0[1] + 3 * mt2 * t * c1[1] + 3 * mt * t2 * c2[1] + t2 * t * p1[1],
      ]);
    }
  }
  return out;
}

function transformSpine(rawPts: Pt[], tension: number, tilt: number, xScale: number, yScale: number): Pt[] {
    // Softly round inner corners of our fast clumsy strokes (Chaikin corner-rounding pass)
    const softened =
      rawPts.length >= 3 && tension >= 0.15
        ? (() => {
            const r: Pt[] = [rawPts[0]];
            for (let i = 0; i < rawPts.length - 1; i++) {
              const a = rawPts[i];
              const b = rawPts[i + 1];
              if (i > 0) r.push([a[0] * 0.78 + b[0] * 0.22, a[1] * 0.78 + b[1] * 0.22]);
              if (i < rawPts.length - 2) r.push([a[0] * 0.22 + b[0] * 0.78, a[1] * 0.22 + b[1] * 0.78]);
            }
            r.push(rawPts[rawPts.length - 1]);
            return r;
          })()
        : rawPts;
    const dense = subdivideCatmullRom(softened, Math.max(tension, 0.48));
  const out: Pt[] = [];
  for (const [x0, y0] of dense) {
    const sx = x0 * xScale;
    const sy = y0 * yScale;
    const tx = sx + (sy - 180) * tilt;
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(tx - prev[0], sy - prev[1]) > 3) {
      out.push([tx, sy]);
    }
  }
  return out;
}

function signedArea(pts: Pt[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a[0] * b[1] - b[0] * a[1];
  }
  return sum * 0.5;
}

function splitAtRetraces(spine: Pt[]): Pt[][] {
  if (spine.length < 4) return [spine];
  const parts: Pt[][] = [];
  let start = 0;
  for (let i = 1; i < spine.length - 1; i++) {
    const v1x = spine[i][0] - spine[i - 1][0];
    const v1y = spine[i][1] - spine[i - 1][1];
    const v2x = spine[i + 1][0] - spine[i][0];
    const v2y = spine[i + 1][1] - spine[i][1];
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const dot = (v1x * v2x + v1y * v2y) / (l1 * l2);
    if (dot < -0.45 && i - start >= 2) {
      parts.push(spine.slice(start, i + 1));
      start = i;
    }
  }
  parts.push(spine.slice(start));
  return parts;
}

function cleanOffsetSide(side: Pt[], spine: Pt[]): Pt[] {
  const pts = side.map((p): Pt => [p[0], p[1]]);
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < pts.length - 1; i++) {
      const tx = spine[i + 1][0] - spine[i - 1][0];
      const ty = spine[i + 1][1] - spine[i - 1][1];
      const ex = pts[i + 1][0] - pts[i - 1][0];
      const ey = pts[i + 1][1] - pts[i - 1][1];
      if (tx * ex + ty * ey < 0) {
        pts[i] = [(pts[i - 1][0] + pts[i + 1][0]) * 0.5, (pts[i - 1][1] + pts[i + 1][1]) * 0.5];
      }
    }
  }
  return pts;
}

function expandSingleSpine(
  spine: Pt[],
  stroke: RawStroke,
  baseRadius: number,
  isLastPart: boolean,
): Pt[] {
  const n = spine.length;
  if (n < 2) return [];

  const dists: number[] = [0];
  for (let i = 1; i < n; i++) {
    dists.push(dists[i - 1] + Math.hypot(spine[i][0] - spine[i - 1][0], spine[i][1] - spine[i - 1][1]));
  }
  const totalLen = dists[n - 1] || 1;

  const left: Pt[] = [];
  const right: Pt[] = [];
  const radii: number[] = [];
  const tangents: Pt[] = [];

  for (let i = 0; i < n; i++) {
    const pPrev = spine[Math.max(0, i - 1)];
    const pNext = spine[Math.min(n - 1, i + 1)];
    const dx = pNext[0] - pPrev[0];
    const dy = pNext[1] - pPrev[1];
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;
    tangents.push([tx, ty]);

    const u = dists[i] / totalLen;
    let exitMul = 1;
    if (isLastPart && stroke.exitTaper > 0 && stroke.exitLen > 0) {
      const startExit = 1 - stroke.exitLen;
      if (u > startExit) {
        const k = (u - startExit) / stroke.exitLen;
        exitMul = 1 - stroke.exitTaper * (k * k);
      }
    }
    const r = Math.max(9, baseRadius * stroke.scale * exitMul);
    radii.push(r);

    left.push([spine[i][0] + nx * r, spine[i][1] + ny * r]);
    right.push([spine[i][0] - nx * r, spine[i][1] - ny * r]);
  }

  const cleanL = cleanOffsetSide(left, spine);
  const cleanR = cleanOffsetSide(right, spine);

  const contour: Pt[] = [];
  for (const p of cleanL) contour.push(p);

  const capSteps = 5;
  const endP = spine[n - 1];
  const endR = radii[n - 1];
  const endAngle = Math.atan2(tangents[n - 1][1], tangents[n - 1][0]);
  for (let k = 1; k < capSteps; k++) {
    const a = endAngle + Math.PI / 2 - (k / capSteps) * Math.PI;
    contour.push([endP[0] + Math.cos(a) * endR, endP[1] + Math.sin(a) * endR]);
  }

  for (let i = cleanR.length - 1; i >= 0; i--) contour.push(cleanR[i]);

  const startP = spine[0];
  const startR = radii[0];
  const startAngle = Math.atan2(tangents[0][1], tangents[0][0]);
  for (let k = 1; k < capSteps; k++) {
    const a = startAngle - Math.PI / 2 - (k / capSteps) * Math.PI;
    contour.push([startP[0] + Math.cos(a) * startR, startP[1] + Math.sin(a) * startR]);
  }

  if (signedArea(contour) > 0) contour.reverse();
  return contour;
}

function expandStroke(
  stroke: RawStroke,
  baseRadius: number,
  tilt: number,
  xScale: number,
  yScale: number,
): Pt[][] {
  if (stroke.kind === "dot") {
    const [x0, y0] = stroke.pts[0];
    const sy = y0 * yScale;
    const cx = x0 * xScale + (sy - 180) * tilt;
    const cy = sy;
    const rx = baseRadius * stroke.scale * 1.1;
    const ry = baseRadius * stroke.scale * 0.9;
    const pts: Pt[] = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = -(i / n) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    if (signedArea(pts) > 0) pts.reverse();
    return [pts];
  }

  const spine = transformSpine(stroke.pts, stroke.tension, tilt, xScale, yScale);
  if (spine.length < 2) return [];

  const parts = splitAtRetraces(spine);
  const contours: Pt[][] = [];
  for (let i = 0; i < parts.length; i++) {
    const c = expandSingleSpine(parts[i], stroke, baseRadius, i === parts.length - 1);
    if (c.length >= 3) contours.push(c);
  }
  return contours;
}

function addContourToPath(otPath: opentype.Path, pts: Pt[], dx: number, dy: number) {
  const simp: Pt[] = [];
  for (const p of pts) {
    const prev = simp[simp.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 5) {
      simp.push(p);
    }
  }
  if (simp.length < 3) return;
  if (Math.hypot(simp[0][0] - simp[simp.length - 1][0], simp[0][1] - simp[simp.length - 1][1]) < 3.5) {
    simp.pop();
  }
  if (simp.length < 3) return;

  const n = simp.length;
  const shifted = simp.map(([x, y]): Pt => [Math.round(x + dx), Math.round(y + dy)]);

  otPath.moveTo(shifted[0][0], shifted[0][1]);
  for (let i = 0; i < n; i++) {
    const pPrev = shifted[(i - 1 + n) % n];
    const p0 = shifted[i];
    const p1 = shifted[(i + 1) % n];
    const pNext = shifted[(i + 2) % n];
    const t = 1 / 6;
    otPath.curveTo(
      Math.round(p0[0] + (p1[0] - pPrev[0]) * t),
      Math.round(p0[1] + (p1[1] - pPrev[1]) * t),
      Math.round(p1[0] - (pNext[0] - p0[0]) * t),
      Math.round(p1[1] - (pNext[1] - p0[1]) * t),
      p1[0],
      p1[1],
    );
  }
  otPath.close();
}


const GLYPHS: GlyphSpec[] = [
  { char: " ", name: "space", strokes: [], advance: 285 },

  {
    char: "a",
    name: "a",
    lsb: 14,
    rsb: 28,
    tilt: 0.14,
    yShift: -28,
    strokes: [
      s(
        [
          [342, 336],
          [176, 368],
          [52, 232],
          [92, 42],
          [268, 56],
          [364, 248],
          [368, 372],
          [344, 152],
          [372, -16],
          [452, -32],
        ],
        { tension: 0.28, exitTaper: 0.36, exitLen: 0.14 },
      ),
    ],
  },
  {
    char: "b",
    name: "b",
    lsb: 32,
    rsb: 14,
    tilt: -0.13,
    yShift: 26,
    strokes: [
      s([[96, 816], [62, 372], [84, -18]]),
      s(
        [
          [66, 268],
          [242, 378],
          [398, 286],
          [372, 74],
          [194, -14],
          [104, 34],
        ],
        { tension: 0.3 },
      ),
    ],
  },
  {
    char: "c",
    name: "c",
    lsb: 28,
    rsb: 8,
    tilt: 0.18,
    yShift: -34,
    strokes: [
      s([[326, 294], [148, 348], [56, 212], [96, 36], [348, 18]], { tension: 0.26, exitTaper: 0.3, exitLen: 0.2 }),
    ],
  },
  {
    char: "d",
    name: "d",
    lsb: 18,
    rsb: 34,
    tilt: -0.09,
    yShift: 22,
    strokes: [
      s([[346, 288], [164, 348], [52, 214], [108, 22], [324, 78]], { tension: 0.28 }),
      s([[414, 832], [358, 412], [336, 34], [388, -42]], { exitTaper: 0.28, exitLen: 0.14 }),
    ],
  },
  {
    char: "e",
    name: "e",
    lsb: 16,
    rsb: 16,
    tilt: -0.14,
    yShift: 34,
    strokes: [
      s(
        [
          [78, 162],
          [276, 228],
          [354, 298],
          [242, 374],
          [94, 312],
          [54, 142],
          [176, 4],
          [424, -18],
        ],
        { tension: 0.26, exitTaper: 0.38, exitLen: 0.22 },
      ),
    ],
  },
  {
    char: "f",
    name: "f",
    lsb: 6,
    rsb: 4,
    tilt: 0.19,
    yShift: -18,
    strokes: [
      s([[342, 724], [198, 822], [116, 612], [134, 232], [92, -98]], { tension: 0.3 }),
      s([[-12, 344], [198, 392], [386, 464]], { exitTaper: 0.42, exitLen: 0.3 }),
    ],
  },
  {
    char: "g",
    name: "g",
    lsb: 22,
    rsb: 24,
    tilt: -0.11,
    yShift: -20,
    strokes: [
      s([[348, 332], [186, 376], [56, 244], [108, 48], [296, 86], [354, 276]], { tension: 0.28 }),
      s([[368, 372], [356, 46], [312, -214], [174, -296], [16, -212]], { tension: 0.28, exitTaper: 0.38, exitLen: 0.2 }),
    ],
  },
  {
    char: "h",
    name: "h",
    lsb: 30,
    rsb: 14,
    tilt: 0.11,
    yShift: 18,
    strokes: [
      s([[58, 846], [96, 392], [58, -12]], { tension: 0.25 }),
      s([[66, 212], [218, 356], [336, 286], [342, 82], [392, -48]], { tension: 0.26 }),
    ],
  },
  {
    char: "i",
    name: "i",
    lsb: 24,
    rsb: 28,
    tilt: -0.17,
    yShift: 28,
    strokes: [
      s([[74, 348], [58, 148], [98, -14]]),
      jab(136, 548, 32, -28, 1.05),
    ],
  },
  {
    char: "j",
    name: "j",
    lsb: -4,
    rsb: 26,
    tilt: 0.14,
    yShift: -14,
    strokes: [
      s([[188, 356], [174, 62], [126, -212], [24, -268], [-22, -198]], { exitTaper: 0.34, exitLen: 0.18 }),
      jab(226, 562, 28, -22, 1.05),
    ],
  },
  {
    char: "k",
    name: "k",
    lsb: 28,
    rsb: 12,
    tilt: -0.12,
    yShift: 24,
    strokes: [
      s([[86, 824], [58, 382], [82, -22]]),
      sharp([[338, 398], [134, 198], [406, -42]], { exitTaper: 0.3, exitLen: 0.2 }),
    ],
  },
  {
    char: "l",
    name: "l",
    lsb: 20,
    rsb: 16,
    tilt: 0.14,
    yShift: -24,
    strokes: [
      s([[64, 852], [92, 396], [68, 22], [164, -18]], { exitTaper: 0.26, exitLen: 0.16 }),
    ],
  },
  {
    char: "m",
    name: "m",
    lsb: 24,
    rsb: 18,
    tilt: 0.09,
    yShift: -26,
    strokes: [
      sharp([
        [52, 392],
        [72, 12],
        [168, 412],
        [268, 344],
        [278, 72],
        [398, 298],
        [508, 246],
        [548, -56],
      ], { tension: 0.2 }),
    ],
  },
  {
    char: "n",
    name: "n",
    lsb: 18,
    rsb: 28,
    tilt: -0.14,
    yShift: 30,
    strokes: [
      sharp([
        [62, 356],
        [78, 18],
        [192, 368],
        [332, 304],
        [378, -58],
      ], { tension: 0.22 }),
    ],
  },
  {
    char: "o",
    name: "o",
    lsb: 16,
    rsb: 22,
    tilt: 0.18,
    yShift: -26,
    strokes: [
      s(
        [
          [294, 286],
          [148, 336],
          [48, 212],
          [82, 42],
          [242, 18],
          [344, 152],
          [326, 264],
        ],
        { tension: 0.28 },
      ),
    ],
  },
  {
    char: "p",
    name: "p",
    lsb: 26,
    rsb: 16,
    tilt: 0.1,
    yShift: -24,
    strokes: [
      s([[86, 412], [58, 62], [88, -286]]),
      s([[62, 336], [268, 392], [398, 268], [344, 62], [114, 24]], { tension: 0.28 }),
    ],
  },
  {
    char: "q",
    name: "q",
    lsb: 18,
    rsb: 22,
    tilt: -0.1,
    yShift: 18,
    strokes: [
      s([[336, 312], [164, 352], [52, 218], [108, 38], [326, 86]], { tension: 0.28 }),
      s([[364, 356], [338, -286], [462, -198]], { exitTaper: 0.3, exitLen: 0.18 }),
    ],
  },
  {
    char: "r",
    name: "r",
    lsb: 16,
    rsb: 4,
    tilt: 0.2,
    yShift: 36,
    strokes: [
      sharp([
        [68, 304],
        [52, -8],
        [136, 268],
        [296, 332],
      ], { tension: 0.22, exitTaper: 0.32, exitLen: 0.24 }),
    ],
  },
  {
    char: "s",
    name: "s",
    lsb: 16,
    rsb: 20,
    tilt: -0.17,
    yShift: -34,
    strokes: [
      s(
        [
          [328, 316],
          [164, 344],
          [66, 262],
          [138, 186],
          [348, 134],
          [376, 34],
          [194, -26],
          [34, 18],
        ],
        { tension: 0.22, exitTaper: 0.36, exitLen: 0.2 },
      ),
    ],
  },
  {
    char: "t",
    name: "t",
    lsb: 10,
    rsb: 8,
    tilt: -0.14,
    yShift: 20,
    strokes: [
      s([[158, 768], [126, 348], [148, 24], [254, -18]]),
      s([[64, 346], [238, 396], [412, 468]], { exitTaper: 0.42, exitLen: 0.3 }),
    ],
  },
  {
    char: "u",
    name: "u",
    lsb: 20,
    rsb: 14,
    tilt: 0.14,
    yShift: -26,
    strokes: [
      s([[52, 326], [78, 68], [218, -14], [358, 128], [386, 378], [364, 112], [442, -38]], {
        tension: 0.26,
        exitTaper: 0.3,
        exitLen: 0.14,
      }),
    ],
  },
  {
    char: "v",
    name: "v",
    lsb: 12,
    rsb: 12,
    tilt: -0.15,
    yShift: 32,
    strokes: [
      sharp([[36, 336], [192, -24], [418, 434]], { exitTaper: 0.3, exitLen: 0.2 }),
    ],
  },
  {
    char: "w",
    name: "w",
    lsb: 12,
    rsb: 10,
    tilt: 0.13,
    yShift: -24,
    strokes: [
      sharp([[32, 368], [144, -22], [286, 232], [398, -46], [596, 412]], { exitTaper: 0.28, exitLen: 0.16 }),
    ],
  },
  {
    char: "x",
    name: "x",
    lsb: 12,
    rsb: 14,
    tilt: -0.12,
    yShift: 18,
    strokes: [
      s([[42, 356], [428, -58]], { exitTaper: 0.32, exitLen: 0.2 }),
      s([[376, 394], [24, -18]], { exitTaper: 0.28, exitLen: 0.2 }),
    ],
  },
  {
    char: "y",
    name: "y",
    lsb: 10,
    rsb: 12,
    tilt: 0.16,
    yShift: 16,
    strokes: [
      s([[44, 352], [164, 52], [356, 384]], { tension: 0.22 }),
      s([[364, 388], [246, -42], [68, -288]], { exitTaper: 0.38, exitLen: 0.22 }),
    ],
  },
  {
    char: "z",
    name: "z",
    lsb: 16,
    rsb: 14,
    tilt: -0.14,
    yShift: -28,
    strokes: [sharp([[36, 338], [398, 376], [28, 12], [434, -18]], { exitTaper: 0.3, exitLen: 0.16 })],
  },
  {
    char: "é",
    name: "eacute",
    lsb: 16,
    rsb: 16,
    tilt: -0.14,
    yShift: 34,
    strokes: [
      s([[78, 162], [276, 228], [354, 298], [242, 374], [94, 312], [54, 142], [176, 4], [424, -18]], {
        tension: 0.26,
        exitTaper: 0.38,
        exitLen: 0.22,
      }),
      s([[178, 456], [344, 588]], { scale: 0.94, exitTaper: 0.3, exitLen: 0.3 }),
    ],
  },

  {
    char: "A",
    name: "A",
    lsb: 10,
    rsb: 12,
    tilt: 0.12,
    yShift: -26,
    strokes: [
      sharp([[28, -32], [238, 796], [492, 18]]),
      s([[52, 212], [296, 274], [528, 326]], { exitTaper: 0.42, exitLen: 0.28 }),
    ],
  },
  {
    char: "B",
    name: "B",
    lsb: 28,
    rsb: 18,
    tilt: -0.12,
    yShift: 24,
    strokes: [
      s([[86, 824], [58, 376], [78, -42]]),
      s([[46, 712], [268, 744], [356, 608], [286, 444], [98, 408], [362, 374], [468, 198], [354, 12], [86, 26]], {
        tension: 0.28,
      }),
    ],
  },
  {
    char: "C",
    name: "C",
    lsb: 24,
    rsb: 12,
    tilt: 0.15,
    yShift: -28,
    strokes: [
      s([[446, 646], [246, 774], [82, 578], [52, 264], [148, 22], [478, 62]], {
        tension: 0.28,
        exitTaper: 0.32,
        exitLen: 0.18,
      }),
    ],
  },
  {
    char: "D",
    name: "D",
    lsb: 28,
    rsb: 18,
    tilt: 0.09,
    yShift: 20,
    strokes: [
      s([[84, 792], [58, 368], [82, -32]]),
      s([[26, 742], [298, 722], [456, 496], [412, 152], [218, -12], [96, 34]], { tension: 0.3 }),
    ],
  },
  {
    char: "E",
    name: "E",
    lsb: 24,
    rsb: 14,
    tilt: -0.13,
    yShift: -20,
    strokes: [
      sharp([[412, 738], [62, 764], [78, -12], [468, 32]]),
      s([[48, 368], [368, 418]], { exitTaper: 0.34, exitLen: 0.28 }),
    ],
  },
  {
    char: "É",
    name: "Eacute",
    lsb: 24,
    rsb: 14,
    tilt: -0.13,
    yShift: -20,
    strokes: [
      sharp([[412, 738], [62, 764], [78, -12], [468, 32]]),
      s([[48, 368], [368, 418]], { exitTaper: 0.34, exitLen: 0.28 }),
      s([[178, 824], [336, 916]], { scale: 0.92, exitTaper: 0.28, exitLen: 0.3 }),
    ],
  },
  {
    char: "F",
    name: "F",
    lsb: 24,
    rsb: 10,
    tilt: 0.15,
    yShift: 22,
    strokes: [
      sharp([[424, 742], [68, 774], [82, -36]]),
      s([[52, 396], [358, 444]], { exitTaper: 0.36, exitLen: 0.28 }),
    ],
  },
  {
    char: "G",
    name: "G",
    lsb: 24,
    rsb: 20,
    tilt: -0.1,
    yShift: -24,
    strokes: [
      s([[446, 654], [254, 776], [78, 578], [52, 268], [156, 18], [368, 6], [468, 178], [456, 336]], { tension: 0.28 }),
      s([[244, 312], [516, 344]], { exitTaper: 0.32, exitLen: 0.26 }),
    ],
  },
  {
    char: "H",
    name: "H",
    lsb: 24,
    rsb: 18,
    tilt: -0.11,
    yShift: 22,
    strokes: [
      s([[54, 838], [88, 392], [58, -32]]),
      s([[438, 728], [408, 356], [448, 14]]),
      s([[18, 294], [268, 366], [528, 434]], { exitTaper: 0.44, exitLen: 0.28 }),
    ],
  },
  {
    char: "I",
    name: "I",
    lsb: 22,
    rsb: 20,
    tilt: 0.13,
    yShift: -24,
    strokes: [
      s([[34, 738], [198, 778]], { exitTaper: 0.28, exitLen: 0.24 }),
      s([[124, 756], [96, 368], [128, -52]], { exitTaper: 0.22, exitLen: 0.14 }),
      s([[24, -18], [218, 24]], { exitTaper: 0.28, exitLen: 0.24 }),
    ],
  },
  {
    char: "J",
    name: "J",
    lsb: 14,
    rsb: 22,
    tilt: 0.12,
    yShift: 18,
    strokes: [
      s([[128, 734], [398, 778]]),
      s([[296, 758], [278, 356], [248, 62], [124, -46], [12, 44]], { exitTaper: 0.3, exitLen: 0.18 }),
    ],
  },
  {
    char: "K",
    name: "K",
    lsb: 26,
    rsb: 14,
    tilt: -0.12,
    yShift: -22,
    strokes: [
      s([[86, 804], [58, 374], [82, -26]]),
      sharp([[436, 762], [116, 356], [486, -48]], { exitTaper: 0.34, exitLen: 0.18 }),
    ],
  },
  {
    char: "L",
    name: "L",
    lsb: 24,
    rsb: 12,
    tilt: 0.11,
    yShift: 20,
    strokes: [sharp([[84, 796], [58, -14], [448, 38]], { exitTaper: 0.32, exitLen: 0.18 })],
  },
  {
    char: "M",
    name: "M",
    lsb: 20,
    rsb: 20,
    tilt: -0.1,
    yShift: -18,
    strokes: [sharp([[46, -24], [88, 792], [278, 224], [496, 712], [556, -34]])],
  },
  {
    char: "N",
    name: "N",
    lsb: 22,
    rsb: 22,
    tilt: 0.12,
    yShift: 22,
    strokes: [sharp([[54, -22], [86, 784], [414, -12], [462, 816]])],
  },
  {
    char: "O",
    name: "O",
    lsb: 20,
    rsb: 20,
    tilt: -0.14,
    yShift: -26,
    strokes: [
      s([[354, 678], [164, 756], [52, 486], [88, 78], [284, -18], [446, 212], [412, 578]], { tension: 0.28 }),
    ],
  },
  {
    char: "P",
    name: "P",
    lsb: 26,
    rsb: 14,
    tilt: 0.13,
    yShift: 28,
    strokes: [
      s([[86, 816], [58, 368], [84, -46]]),
      s([[42, 742], [296, 788], [434, 618], [374, 386], [198, 326], [76, 378]], { tension: 0.28 }),
    ],
  },
  {
    char: "Q",
    name: "Q",
    lsb: 20,
    rsb: 18,
    tilt: -0.1,
    yShift: -18,
    strokes: [
      s([[354, 678], [164, 756], [52, 486], [88, 78], [284, -18], [446, 212], [412, 578]], { tension: 0.28 }),
      s([[286, 186], [528, -74]], { exitTaper: 0.36, exitLen: 0.28 }),
    ],
  },
  {
    char: "R",
    name: "R",
    lsb: 26,
    rsb: 14,
    tilt: 0.11,
    yShift: 18,
    strokes: [
      s([[84, 796], [58, 368], [78, -28]]),
      s([[46, 738], [286, 774], [418, 616], [364, 408], [186, 344], [96, 376], [246, 336], [478, -56]], {
        tension: 0.26,
        exitTaper: 0.32,
        exitLen: 0.18,
      }),
    ],
  },
  {
    char: "S",
    name: "S",
    lsb: 20,
    rsb: 20,
    tilt: -0.13,
    yShift: -26,
    strokes: [
      s([[398, 668], [234, 776], [86, 654], [116, 476], [316, 368], [446, 206], [336, 14], [134, -24], [38, 96]], {
        tension: 0.26,
        exitTaper: 0.34,
        exitLen: 0.18,
      }),
    ],
  },
  {
    char: "T",
    name: "T",
    lsb: 10,
    rsb: 10,
    tilt: 0.12,
    yShift: 22,
    strokes: [
      s([[12, 722], [254, 774], [496, 742]], { exitTaper: 0.36, exitLen: 0.24 }),
      s([[236, 756], [218, 356], [248, -42]]),
    ],
  },
  {
    char: "U",
    name: "U",
    lsb: 24,
    rsb: 24,
    tilt: -0.11,
    yShift: -22,
    strokes: [s([[54, 788], [78, 348], [126, 48], [268, -28], [408, 96], [446, 412], [468, 764]], { tension: 0.28 })],
  },
  {
    char: "V",
    name: "V",
    lsb: 12,
    rsb: 12,
    tilt: 0.14,
    yShift: 22,
    strokes: [sharp([[32, 774], [228, -28], [478, 804]])],
  },
  {
    char: "W",
    name: "W",
    lsb: 10,
    rsb: 12,
    tilt: -0.12,
    yShift: -18,
    strokes: [
      sharp([[32, 816], [148, -24], [268, 412], [408, -42], [588, 742]]),
    ],
  },
  {
    char: "X",
    name: "X",
    lsb: 14,
    rsb: 14,
    tilt: 0.1,
    yShift: 18,
    strokes: [
      s([[38, 774], [486, -92]], { exitTaper: 0.36, exitLen: 0.2 }),
      s([[438, 796], [28, 22]], { exitTaper: 0.28, exitLen: 0.18 }),
    ],
  },
  {
    char: "Y",
    name: "Y",
    lsb: 12,
    rsb: 12,
    tilt: -0.12,
    yShift: -22,
    strokes: [sharp([[36, 774], [234, 348], [456, 804]]), s([[234, 348], [218, -52]])],
  },
  {
    char: "Z",
    name: "Z",
    lsb: 18,
    rsb: 16,
    tilt: 0.11,
    yShift: 20,
    strokes: [sharp([[36, 738], [448, 776], [34, 6], [474, 36]], { exitTaper: 0.3, exitLen: 0.16 })],
  },

  {
    char: "0",
    name: "zero",
    lsb: 22,
    rsb: 22,
    tilt: 0.15,
    yShift: -20,
    strokes: [
      s([[308, 668], [136, 728], [52, 434], [98, 56], [268, -18], [398, 232], [356, 594]], { tension: 0.28 }),
      s([[376, 686], [68, 32]], { scale: 0.86, exitTaper: 0.32, exitLen: 0.24 }),
    ],
  },
  { char: "1", name: "one", lsb: 24, rsb: 24, tilt: -0.12, yShift: 24, strokes: [sharp([[76, 588], [212, 776], [192, -32]])] },
  {
    char: "2",
    name: "two",
    lsb: 20,
    rsb: 18,
    tilt: 0.13,
    yShift: -22,
    strokes: [
      s([[56, 592], [186, 768], [368, 678], [356, 474], [208, 232], [44, 8], [254, -4], [456, 36]], {
        tension: 0.26,
        exitTaper: 0.3,
        exitLen: 0.16,
      }),
    ],
  },
  {
    char: "3",
    name: "three",
    lsb: 20,
    rsb: 20,
    tilt: -0.12,
    yShift: 20,
    strokes: [
      s([[62, 654], [244, 768], [386, 616], [312, 424], [156, 376], [364, 336], [418, 152], [286, -18], [58, 56]], {
        tension: 0.26,
      }),
    ],
  },
  {
    char: "4",
    name: "four",
    lsb: 18,
    rsb: 20,
    tilt: 0.11,
    yShift: -18,
    strokes: [sharp([[316, 768], [38, 212], [478, 236]]), s([[334, 756], [308, -88]])],
  },
  {
    char: "5",
    name: "five",
    lsb: 20,
    rsb: 20,
    tilt: -0.12,
    yShift: 22,
    strokes: [
      s([[96, 734], [424, 764]], { exitTaper: 0.3, exitLen: 0.24 }),
      s([[102, 742], [74, 396], [268, 468], [412, 304], [376, 86], [218, -28], [46, 62]], {
        tension: 0.26,
        exitTaper: 0.3,
        exitLen: 0.16,
      }),
    ],
  },
  {
    char: "6",
    name: "six",
    lsb: 22,
    rsb: 22,
    tilt: 0.11,
    yShift: -20,
    strokes: [
      s([[356, 738], [164, 668], [68, 396], [62, 98], [214, -22], [386, 112], [356, 316], [198, 396], [76, 248]], {
        tension: 0.26,
      }),
    ],
  },
  { char: "7", name: "seven", lsb: 16, rsb: 16, tilt: -0.1, yShift: 18, strokes: [sharp([[36, 734], [438, 762], [128, -42]])] },
  {
    char: "8",
    name: "eight",
    lsb: 20,
    rsb: 20,
    tilt: 0.12,
    yShift: -20,
    strokes: [
      s([[248, 748], [92, 658], [104, 486], [278, 356], [404, 198], [312, 4], [148, -22], [58, 138], [176, 328], [348, 468], [362, 646], [248, 748]], {
        tension: 0.26,
      }),
    ],
  },
  {
    char: "9",
    name: "nine",
    lsb: 22,
    rsb: 20,
    tilt: -0.12,
    yShift: 18,
    strokes: [
      s([[386, 512], [264, 738], [86, 646], [68, 434], [204, 326], [378, 444], [398, 562], [356, 224], [268, 12], [118, -42]], {
        tension: 0.26,
      }),
    ],
  },

  { char: ".", name: "period", lsb: 34, rsb: 34, yShift: -10, strokes: [inkDot(54, 24, 1.4)] },
  {
    char: ",",
    name: "comma",
    lsb: 28,
    rsb: 28,
    strokes: [s([[72, 48], [62, -28], [14, -138]], { scale: 1.05, exitTaper: 0.36, exitLen: 0.45 })],
  },
  { char: ":", name: "colon", lsb: 36, rsb: 36, strokes: [inkDot(56, 32, 1.35), inkDot(78, 316, 1.35)] },
  {
    char: ";",
    name: "semicolon",
    lsb: 32,
    rsb: 32,
    strokes: [
      inkDot(78, 318, 1.35),
      s([[72, 48], [62, -28], [14, -138]], { scale: 1.05, exitTaper: 0.36, exitLen: 0.45 }),
    ],
  },
  { char: "!", name: "exclam", lsb: 32, rsb: 32, tilt: 0.14, strokes: [s([[84, 796], [62, 168]]), inkDot(74, 24, 1.4)] },
  {
    char: "?",
    name: "question",
    lsb: 22,
    rsb: 24,
    tilt: -0.12,
    strokes: [s([[52, 608], [186, 768], [358, 678], [336, 486], [198, 336], [184, 174]], { tension: 0.26 }), inkDot(196, 26, 1.4)],
  },
  { char: "'", name: "quotesingle", lsb: 16, rsb: 16, strokes: [s([[78, 774], [48, 568]], { scale: 0.98, exitTaper: 0.3, exitLen: 0.35 })] },
  { char: "\u2019", name: "quoteright", lsb: 16, rsb: 16, strokes: [s([[82, 768], [72, 654], [28, 562]], { scale: 0.98, exitTaper: 0.32, exitLen: 0.35 })] },
  { char: "\u2018", name: "quoteleft", lsb: 16, rsb: 16, strokes: [s([[86, 768], [44, 654], [64, 562]], { scale: 0.98, exitTaper: 0.32, exitLen: 0.35 })] },
  {
    char: '"',
    name: "quotedbl",
    lsb: 16,
    rsb: 16,
    strokes: [
      s([[64, 774], [44, 578]], { scale: 0.95, exitTaper: 0.28, exitLen: 0.35 }),
      s([[182, 792], [156, 588]], { scale: 0.95, exitTaper: 0.28, exitLen: 0.35 }),
    ],
  },
  {
    char: "\u201c",
    name: "quotedblleft",
    lsb: 16,
    rsb: 16,
    strokes: [
      s([[86, 772], [48, 656], [64, 568]], { scale: 0.94, exitTaper: 0.28, exitLen: 0.35 }),
      s([[208, 788], [168, 668], [186, 578]], { scale: 0.94, exitTaper: 0.28, exitLen: 0.35 }),
    ],
  },
  {
    char: "\u201d",
    name: "quotedblright",
    lsb: 16,
    rsb: 16,
    strokes: [
      s([[74, 772], [70, 656], [32, 568]], { scale: 0.94, exitTaper: 0.28, exitLen: 0.35 }),
      s([[198, 788], [192, 668], [152, 578]], { scale: 0.94, exitTaper: 0.28, exitLen: 0.35 }),
    ],
  },
  { char: "-", name: "hyphen", lsb: 24, rsb: 24, strokes: [s([[36, 204], [276, 232]], { exitTaper: 0.28, exitLen: 0.25 })] },
  { char: "\u2013", name: "endash", lsb: 24, rsb: 24, strokes: [s([[32, 204], [412, 232]], { exitTaper: 0.28, exitLen: 0.22 })] },
  { char: "\u2014", name: "emdash", lsb: 24, rsb: 24, strokes: [s([[28, 198], [648, 232]], { exitTaper: 0.28, exitLen: 0.2 })] },
  { char: "\u00b7", name: "periodcentered", lsb: 42, rsb: 42, strokes: [inkDot(58, 224, 1.7)] },
  { char: "\u2026", name: "ellipsis", lsb: 26, rsb: 26, strokes: [inkDot(54, 24, 1.3), inkDot(204, 42, 1.3), inkDot(358, 14, 1.3)] },
  {
    char: "@",
    name: "at",
    lsb: 18,
    rsb: 16,
    tilt: 0.1,
    yShift: -14,
    strokes: [
      s(
        [
          [424, 298],
          [304, 348],
          [194, 264],
          [204, 118],
          [342, 112],
          [432, 228],
          [444, 344],
          [428, 134],
          [518, 96],
          [644, 186],
          [598, 412],
          [374, 512],
          [116, 456],
          [34, 268],
          [86, 44],
          [286, -42],
          [538, -8],
          [624, 38],
        ],
        { tension: 0.28, scale: 0.94, exitTaper: 0.34, exitLen: 0.1 },
      ),
    ],
  },
  {
    char: "&",
    name: "ampersand",
    lsb: 20,
    rsb: 18,
    tilt: -0.11,
    strokes: [
      s([[488, -14], [286, 206], [136, 456], [182, 696], [336, 694], [326, 524], [126, 336], [46, 148], [164, -12], [344, 42], [478, 278]], {
        tension: 0.28,
        exitTaper: 0.3,
        exitLen: 0.14,
      }),
    ],
  },
  { char: "(", name: "parenleft", lsb: 24, rsb: 16, strokes: [s([[226, 788], [96, 476], [96, 142], [228, -128]])] },
  { char: ")", name: "parenright", lsb: 16, rsb: 24, strokes: [s([[56, 788], [184, 476], [184, 142], [52, -128]])] },
  { char: "[", name: "bracketleft", lsb: 24, rsb: 18, strokes: [sharp([[234, 782], [78, 768], [86, -118], [242, -98]])] },
  { char: "]", name: "bracketright", lsb: 18, rsb: 24, strokes: [sharp([[56, 782], [212, 768], [202, -118], [52, -98]])] },
  { char: "{", name: "braceleft", lsb: 24, rsb: 16, strokes: [s([[238, 782], [148, 718], [144, 434], [58, 326], [144, 218], [148, -62], [242, -118]])] },
  { char: "}", name: "braceright", lsb: 16, rsb: 24, strokes: [s([[58, 782], [152, 718], [156, 434], [242, 326], [156, 218], [152, -62], [56, -118]])] },
  { char: "/", name: "slash", lsb: 16, rsb: 16, strokes: [s([[334, 796], [42, -112]])] },
  { char: "\\", name: "backslash", lsb: 16, rsb: 16, strokes: [s([[46, 796], [336, -112]])] },
  { char: "_", name: "underscore", lsb: 16, rsb: 16, strokes: [s([[26, -98], [478, -86]], { exitTaper: 0.28, exitLen: 0.2 })] },
  { char: "+", name: "plus", lsb: 26, rsb: 26, strokes: [s([[232, 474], [212, 86]]), s([[36, 264], [424, 296]])] },
  { char: "=", name: "equal", lsb: 26, rsb: 26, strokes: [s([[42, 352], [416, 378]]), s([[46, 174], [418, 202]])] },
  {
    char: "*",
    name: "asterisk",
    lsb: 20,
    rsb: 20,
    strokes: [
      s([[186, 724], [172, 418]], { scale: 0.9 }),
      s([[58, 634], [304, 488]], { scale: 0.9 }),
      s([[298, 648], [62, 486]], { scale: 0.9 }),
    ],
  },
  {
    char: "#",
    name: "numbersign",
    lsb: 20,
    rsb: 20,
    strokes: [
      s([[202, 728], [126, 28]], { scale: 0.92 }),
      s([[388, 732], [312, 34]], { scale: 0.92 }),
      s([[46, 484], [472, 512]], { scale: 0.92 }),
      s([[28, 252], [454, 282]], { scale: 0.92 }),
    ],
  },
  {
    char: "$",
    name: "dollar",
    lsb: 22,
    rsb: 22,
    strokes: [
      s([[394, 628], [244, 732], [92, 632], [104, 468], [268, 374], [416, 238], [352, 58], [176, -4], [62, 96]], { scale: 0.94 }),
      s([[248, 804], [228, -82]], { scale: 0.9 }),
    ],
  },
  {
    char: "%",
    name: "percent",
    lsb: 20,
    rsb: 20,
    strokes: [
      s([[196, 654], [96, 678], [64, 578], [128, 496], [218, 558]], { scale: 0.88 }),
      s([[478, 738], [94, 4]], { scale: 0.92 }),
      s([[478, 224], [378, 246], [348, 142], [414, 62], [504, 126]], { scale: 0.88 }),
    ],
  },
  { char: "<", name: "less", lsb: 24, rsb: 24, strokes: [sharp([[384, 518], [58, 296], [388, 88]])] },
  { char: ">", name: "greater", lsb: 24, rsb: 24, strokes: [sharp([[58, 518], [388, 296], [54, 88]])] },
  { char: "|", name: "bar", lsb: 42, rsb: 42, strokes: [s([[78, 804], [68, -148]])] },
  { char: "~", name: "asciitilde", lsb: 22, rsb: 22, strokes: [s([[38, 268], [174, 384], [326, 198], [506, 312]])] },
  { char: "^", name: "asciicircum", lsb: 20, rsb: 20, strokes: [sharp([[54, 508], [216, 756], [374, 504]])] },
  {
    char: "\u2190",
    name: "arrowleft",
    lsb: 26,
    rsb: 26,
    strokes: [s([[592, 274], [62, 262]], { scale: 0.94 }), sharp([[218, 412], [58, 262], [228, 118]], { scale: 0.94 })],
  },
  {
    char: "\u2192",
    name: "arrowright",
    lsb: 26,
    rsb: 26,
    strokes: [s([[54, 262], [592, 274]], { scale: 0.94 }), sharp([[434, 412], [596, 274], [424, 118]], { scale: 0.94 })],
  },
  {
    char: "\u2191",
    name: "arrowup",
    lsb: 26,
    rsb: 26,
    strokes: [s([[226, 22], [234, 698]], { scale: 0.94 }), sharp([[84, 526], [234, 702], [378, 528]], { scale: 0.94 })],
  },
  {
    char: "\u2193",
    name: "arrowdown",
    lsb: 26,
    rsb: 26,
    strokes: [s([[234, 702], [226, 22]], { scale: 0.94 }), sharp([[84, 196], [226, 18], [378, 192]], { scale: 0.94 })],
  },
  {
    char: "\u00a9",
    name: "copyright",
    lsb: 26,
    rsb: 26,
    strokes: [
      s([[498, 568], [268, 634], [64, 444], [96, 134], [344, 64], [588, 224], [568, 496]], { scale: 0.85 }),
      s([[426, 444], [308, 512], [204, 386], [218, 206], [338, 168], [438, 232]], { scale: 0.85 }),
    ],
  },

  // ==================== CONTEXTUAL ALTERNATES (`calt`) ====================
  {
    name: "H.before_a",
    lsb: 22,
    rsb: 14,
    tilt: 0.14,
    yShift: -26,
    yScale: 0.92,
    strokes: [
      s([[64, 708], [76, 336], [62, -16]]),
      s([[364, 804], [382, 386], [372, -32]]),
      s([[46, 412], [224, 378], [432, 356]], { exitTaper: 0.38, exitLen: 0.26 }),
    ],
  },
  {
    name: "e.alt",
    lsb: 12,
    rsb: 22,
    tilt: 0.15,
    yShift: -28,
    yScale: 0.88,
    strokes: [
      s([[74, 178], [234, 212], [306, 268], [224, 344], [86, 296], [56, 134], [176, 12], [348, 24]], {
        tension: 0.26,
        exitTaper: 0.38,
        exitLen: 0.22,
      }),
    ],
  },
  {
    name: "l.alt",
    lsb: 14,
    rsb: 22,
    tilt: -0.12,
    yShift: 24,
    yScale: 0.88,
    strokes: [s([[78, 742], [68, 356], [84, 12], [116, -12]])],
  },
  {
    name: "r.alt",
    lsb: 14,
    rsb: 8,
    tilt: -0.14,
    yShift: -24,
    yScale: 0.9,
    strokes: [sharp([[68, 298], [74, -4], [156, 276], [318, 294]], { tension: 0.22 })],
  },
  {
    name: "t.alt",
    lsb: 12,
    rsb: 10,
    tilt: 0.14,
    yShift: -22,
    yScale: 0.9,
    strokes: [
      s([[124, 678], [142, 326], [128, 24], [218, -12]]),
      s([[24, 368], [174, 346], [316, 332]], { exitTaper: 0.38, exitLen: 0.28 }),
    ],
  },
  {
    name: "o.alt",
    lsb: 14,
    rsb: 18,
    tilt: -0.16,
    yShift: 26,
    yScale: 0.86,
    strokes: [s([[268, 278], [134, 318], [46, 198], [86, 36], [234, 18], [312, 152], [292, 244]], { tension: 0.26 })],
  },
  {
    name: "s.alt",
    lsb: 16,
    rsb: 16,
    tilt: 0.15,
    yShift: 26,
    yScale: 0.88,
    strokes: [s([[296, 304], [152, 336], [64, 248], [136, 174], [318, 122], [344, 26], [178, -18], [38, 24]], { tension: 0.22, exitTaper: 0.36, exitLen: 0.2 })],
  },
  {
    name: "n.alt",
    lsb: 20,
    rsb: 18,
    tilt: 0.13,
    yShift: -24,
    yScale: 0.9,
    strokes: [sharp([[58, 336], [74, 14], [198, 344], [344, 268], [388, -42]], { tension: 0.22 })],
  },
];


const KERN_PAIRS: Record<string, number> = {
  "I'": -20,
  "I\u2019": -20,
  "'m": -16,
  "\u2019m": -16,
  "'s": -14,
  "\u2019s": -14,
  "'t": -12,
  "\u2019t": -12,
  "Hi": -6,
  "Ha": -10,
  "Wa": -22,
  "We": -20,
  "Wr": -16,
  "To": -22,
  "Ta": -22,
  "Te": -20,
  "Tr": -18,
  "Pr": -14,
  "Va": -24,
  "Ya": -24,
  "r.": -24,
  "y.": -24,
  "P.": -32,
  "T.": -28,
  "W.": -26,
};

// ---------- Font assembly + GSUB `calt` + SFNT `kern` ----------

function buildNotdef(): opentype.Glyph {
  const otPath = new opentype.Path();
  const st = sharp([[60, 620], [420, 626], [414, 38], [66, 44], [60, 620]]);
  for (const c of expandStroke(st, 22, 0, 1, 1)) {
    addContourToPath(otPath, c, 0, 0);
  }
  return new opentype.Glyph({ name: ".notdef", unicode: 0, advanceWidth: 500, path: otPath });
}

function buildFontVariant(
  weight: 400 | 500,
  strokeRadius: number,
): { font: opentype.Font; kernEntries: [number, number, number][] } {
  const glyphs: opentype.Glyph[] = [buildNotdef()];
  const glyphIndexByChar = new Map<string, number>();
  const glyphIndexByName = new Map<string, number>();

  for (const spec of GLYPHS) {
    const otPath = new opentype.Path();

    if (spec.strokes.length === 0) {
      const idx = glyphs.length;
      if (spec.char) glyphIndexByChar.set(spec.char, idx);
      glyphIndexByName.set(spec.name, idx);
      glyphs.push(
        new opentype.Glyph({
          name: spec.name,
          unicode: spec.char?.codePointAt(0),
          advanceWidth: spec.advance ?? 285,
          path: otPath,
        }),
      );
      continue;
    }

    const tilt = spec.tilt ?? 0;
    const xScale = spec.xScale ?? 1;
    const yScale = spec.yScale ?? 1;
    const contours: Pt[][] = [];
    for (const st of spec.strokes) {
      contours.push(...expandStroke(st, strokeRadius, tilt, xScale, yScale));
    }

    let minX = Infinity;
    let maxX = -Infinity;
    for (const c of contours) {
      for (const [x] of c) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }

    const lsb = spec.lsb ?? 20;
    const rsb = spec.rsb ?? 20;
    const dx = lsb - minX;
    const dy = spec.yShift ?? 0;

    for (const c of contours) {
      addContourToPath(otPath, c, dx, dy);
    }

    const advanceWidth = Math.round(maxX - minX + lsb + rsb);
    const idx = glyphs.length;
    if (spec.char) glyphIndexByChar.set(spec.char, idx);
    glyphIndexByName.set(spec.name, idx);
    glyphs.push(
      new opentype.Glyph({
        name: spec.name,
        unicode: spec.char?.codePointAt(0),
        advanceWidth,
        path: otPath,
      }),
    );
  }

  const styleName = weight === 500 ? "Medium" : "Regular";
  const font = new opentype.Font({
    familyName: "Hand of Harsh",
    styleName,
    unitsPerEm: 1000,
    ascender: 880,
    descender: -290,
    copyright: "Harsh Vyas — custom bad handwriting font for hrvs.dev",
    designer: "Harsh Vyas",
    version: "Version 5.000",
    glyphs,
  });

  font.tables.os2.usWeightClass = weight;

  const altPairs: [string, string][] = [
    ["H", "H.before_a"],
    ["e", "e.alt"],
    ["l", "l.alt"],
    ["r", "r.alt"],
    ["t", "t.alt"],
    ["o", "o.alt"],
    ["s", "s.alt"],
    ["n", "n.alt"],
  ];

  const singleEntries = altPairs
    .map(([from, to]) => ({
      from: glyphIndexByName.get(from)!,
      to: glyphIndexByName.get(to)!,
    }))
    .filter((e) => e.from !== undefined && e.to !== undefined)
    .sort((a, b) => a.from - b.from);

  const gId = (name: string) => glyphIndexByName.get(name)!;

  const caltSubtables: Record<string, unknown>[] = [
    {
      substFormat: 3,
      backtrackCoverage: [],
      inputCoverage: [{ format: 1, glyphs: [gId("H")] }],
      lookaheadCoverage: [{ format: 1, glyphs: [gId("a")] }],
      lookupRecords: [{ sequenceIndex: 0, lookupListIndex: 0 }],
    },
    ...["e", "l", "r", "t", "o", "s", "n"].map((ch) => ({
      substFormat: 3,
      backtrackCoverage: [{ format: 1, glyphs: [gId(ch)] }],
      inputCoverage: [{ format: 1, glyphs: [gId(ch)] }],
      lookaheadCoverage: [],
      lookupRecords: [{ sequenceIndex: 0, lookupListIndex: 0 }],
    })),
  ];

  font.tables.gsub = {
    version: 1,
    scripts: [
      {
        tag: "DFLT",
        script: {
          defaultLangSys: { reserved: 0, reqFeatureIndex: 0xffff, featureIndexes: [0] },
          langSysRecords: [],
        },
      },
      {
        tag: "latn",
        script: {
          defaultLangSys: { reserved: 0, reqFeatureIndex: 0xffff, featureIndexes: [0] },
          langSysRecords: [],
        },
      },
    ],
    features: [{ tag: "calt", feature: { featureParams: 0, lookupListIndexes: [1] } }],
    lookups: [
      {
        lookupType: 1,
        lookupFlag: 0,
        subtables: [
          {
            substFormat: 2,
            coverage: { format: 1, glyphs: singleEntries.map((e) => e.from) },
            substitute: singleEntries.map((e) => e.to),
          },
        ],
      },
      {
        lookupType: 6,
        lookupFlag: 0,
        subtables: caltSubtables,
      },
    ],
  };

  const kernEntries: [number, number, number][] = [];
  for (const [pair, val] of Object.entries(KERN_PAIRS)) {
    const chars = Array.from(pair);
    if (chars.length !== 2) continue;
    const g1 = glyphIndexByChar.get(chars[0]);
    const g2 = glyphIndexByChar.get(chars[1]);
    if (g1 === undefined || g2 === undefined) continue;
    kernEntries.push([g1, g2, val]);
  }

  return { font, kernEntries };
}

function buildKernTable(entries: [number, number, number][]): Buffer {
  const sorted = [...entries].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const nPairs = sorted.length;
  const subtableLength = 14 + nPairs * 6;
  const buf = Buffer.alloc(4 + subtableLength);

  buf.writeUInt16BE(0, 0);
  buf.writeUInt16BE(1, 2);
  buf.writeUInt16BE(0, 4);
  buf.writeUInt16BE(subtableLength, 6);
  buf.writeUInt16BE(0x0001, 8);

  const pow2 = nPairs > 0 ? 1 << Math.floor(Math.log2(nPairs)) : 0;
  const searchRange = pow2 * 6;
  const entrySelector = nPairs > 0 ? Math.floor(Math.log2(nPairs)) : 0;
  const rangeShift = Math.max(0, nPairs * 6 - searchRange);

  buf.writeUInt16BE(nPairs, 10);
  buf.writeUInt16BE(searchRange, 12);
  buf.writeUInt16BE(entrySelector, 14);
  buf.writeUInt16BE(rangeShift, 16);

  let off = 18;
  for (const [l, r, val] of sorted) {
    buf.writeUInt16BE(l, off);
    buf.writeUInt16BE(r, off + 2);
    buf.writeInt16BE(val, off + 4);
    off += 6;
  }
  return buf;
}

function sfntChecksum(buf: Buffer): number {
  let sum = 0;
  const nLongs = Math.ceil(buf.length / 4);
  for (let i = 0; i < nLongs; i++) {
    const o = i * 4;
    const b0 = buf[o] ?? 0;
    const b1 = buf[o + 1] ?? 0;
    const b2 = buf[o + 2] ?? 0;
    const b3 = buf[o + 3] ?? 0;
    sum = (sum + (((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0)) >>> 0;
  }
  return sum >>> 0;
}

function finalizeSfnt(raw: Buffer, kernEntries: [number, number, number][]): Buffer {
  const sfntVersion = raw.subarray(0, 4);
  const numTables = raw.readUInt16BE(4);
  const records: { tag: string; data: Buffer }[] = [];

  for (let i = 0; i < numTables; i++) {
    const recOff = 12 + i * 16;
    const tag = raw.subarray(recOff, recOff + 4).toString("ascii");
    const offset = raw.readUInt32BE(recOff + 8);
    const length = raw.readUInt32BE(recOff + 12);
    if (tag === "ltag" || tag === "kern") continue;
    records.push({ tag, data: Buffer.from(raw.subarray(offset, offset + length)) });
  }

  if (kernEntries.length > 0) {
    records.push({ tag: "kern", data: buildKernTable(kernEntries) });
  }

  for (const rec of records) {
    if (rec.tag === "head" && rec.data.length >= 12) {
      rec.data.writeUInt32BE(0, 8);
    }
  }

  records.sort((a, b) => (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0));

  const n = records.length;
  const pow2 = 1 << Math.floor(Math.log2(n));
  const searchRange = pow2 * 16;
  const entrySelector = Math.floor(Math.log2(n));
  const rangeShift = n * 16 - searchRange;

  const headerSize = 12 + n * 16;
  let totalSize = headerSize;
  const offsets: number[] = [];
  for (const rec of records) {
    offsets.push(totalSize);
    totalSize += Math.ceil(rec.data.length / 4) * 4;
  }

  const out = Buffer.alloc(totalSize);
  sfntVersion.copy(out, 0);
  out.writeUInt16BE(n, 4);
  out.writeUInt16BE(searchRange, 6);
  out.writeUInt16BE(entrySelector, 8);
  out.writeUInt16BE(rangeShift, 10);

  let headOffset = -1;
  for (let i = 0; i < n; i++) {
    const rec = records[i];
    const recOff = 12 + i * 16;
    out.write(rec.tag, recOff, 4, "ascii");
    out.writeUInt32BE(sfntChecksum(rec.data), recOff + 4);
    out.writeUInt32BE(offsets[i], recOff + 8);
    out.writeUInt32BE(rec.data.length, recOff + 12);
    rec.data.copy(out, offsets[i]);
    if (rec.tag === "head") headOffset = offsets[i];
  }

  if (headOffset >= 0) {
    const adjustment = (0xb1b0afba - sfntChecksum(out)) >>> 0;
    out.writeUInt32BE(adjustment, headOffset + 8);
  }
  return out;
}

async function main() {
  const outDir = path.resolve("public/fonts");
  const ogFontDir = path.resolve("src/assets/fonts");
  mkdirSync(outDir, { recursive: true });
  mkdirSync(ogFontDir, { recursive: true });

  const variants: { weight: 400 | 500; radius: number }[] = [
    { weight: 400, radius: 22 },
    { weight: 500, radius: 30 },
  ];

  for (const { weight, radius } of variants) {
    const { font, kernEntries } = buildFontVariant(weight, radius);
    const rawOtf = Buffer.from(font.toArrayBuffer());
    const otfBuf = finalizeSfnt(rawOtf, kernEntries);
    const woff2Buf = Buffer.from(await wawoff2.compress(otfBuf));

    writeFileSync(path.join(outDir, `hand-of-harsh-${weight}.woff2`), woff2Buf);
    writeFileSync(path.join(ogFontDir, `hand-of-harsh-${weight}.otf`), otfBuf);

    console.log(
      `Built Hand of Harsh ${weight}: ${GLYPHS.length} glyphs, ${kernEntries.length} kern pairs, GSUB calt | OTF ${(otfBuf.length / 1024).toFixed(1)} KB | WOFF2 ${(woff2Buf.length / 1024).toFixed(1)} KB`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
