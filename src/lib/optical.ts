// Left side bearings of Geist Medium (weight 500), in em. Large type starts visibly to the
// right of small text because this built-in gap scales with font size; `optical()` cancels
// it for the first letter so display headings line up with the labels around them.
const bearings: Record<string, number> = {
  A: 0.02, B: 0.086, C: 0.044, D: 0.086, E: 0.086, F: 0.086, G: 0.044, H: 0.086, I: 0.086,
  J: 0.061, K: 0.086, L: 0.086, M: 0.086, N: 0.086, O: 0.044, P: 0.086, Q: 0.044, R: 0.086,
  S: 0.054, T: 0.012, U: 0.071, V: 0.02, W: 0.038, X: 0.014, Y: -0.006, Z: 0.028,
  a: 0.042, b: 0.075, c: 0.042, d: 0.042, e: 0.042, f: 0.055, g: 0.042, h: 0.075, i: 0.073,
  j: -0.004, k: 0.075, l: 0.075, m: 0.075, n: 0.075, o: 0.042, p: 0.075, q: 0.042, r: 0.075,
  s: 0.042, t: 0.05, u: 0.075, v: 0.022, w: 0.022, x: 0.047, y: 0.022, z: 0.051,
  "0": 0.048, "1": 0.039, "2": 0.059, "3": 0.048, "4": 0.028, "5": 0.059, "6": 0.048,
  "7": 0.02, "8": 0.038, "9": 0.038, "@": 0.044,
};

/** Style for an `.optical` element whose text starts with `text`. */
export const optical = (text: string) => ({ "--lsb": bearings[text.trimStart()[0]] ?? 0 });
