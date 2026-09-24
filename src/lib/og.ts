import { readFile } from "node:fs/promises";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const fontsDir = "node_modules/@fontsource";

const fonts = Promise.all([
  readFile(`${fontsDir}/geist/files/geist-latin-500-normal.woff`),
  readFile(`${fontsDir}/geist-mono/files/geist-mono-latin-400-normal.woff`),
]);

const BG = "#0a0a0a";
const FG = "#ededed";
const MUTED = "#8a8a8a";

type Node = { type: string; props: Record<string, unknown> };

const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

const mono = (text: string, color = MUTED) =>
  h("div", { fontFamily: "Geist Mono", fontSize: 22, letterSpacing: 0.5, textTransform: "uppercase", color }, text);

interface Card {
  eyebrow: string;
  title: string;
  subtitle?: string;
  footer?: string;
}

export async function renderCard({ eyebrow, title, subtitle, footer = "hrvs.dev" }: Card) {
  const [sans, monoFont] = await fonts;

  const tree = h(
    "div",
    {
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: 72,
      background: BG,
      color: FG,
      fontFamily: "Geist",
    },
    [
      h("div", { display: "flex", justifyContent: "space-between" }, [mono("Harsh Vyas", FG), mono(eyebrow)]),
      h("div", { display: "flex", flexDirection: "column", gap: 24 }, [
        h("div", { fontSize: 104, letterSpacing: -5, lineHeight: 1 }, title),
        subtitle ? h("div", { fontSize: 38, letterSpacing: -1, lineHeight: 1.25, color: MUTED, maxWidth: 900 }, subtitle) : null,
      ]),
      h("div", { display: "flex", borderTop: "1px solid #262626", paddingTop: 28 }, [mono(footer)]),
    ],
  );

  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Geist", data: sans, weight: 500, style: "normal" },
      { name: "Geist Mono", data: monoFont, weight: 400, style: "normal" },
    ],
  });

  return pngResponse(svg, 1200);
}

export function renderIcon(size: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
    <rect width="32" height="32" fill="${BG}"/>
    <circle cx="16" cy="16" r="7" fill="#fafafa"/>
  </svg>`;
  return pngResponse(svg, size);
}

function pngResponse(svg: string, width: number) {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
}
