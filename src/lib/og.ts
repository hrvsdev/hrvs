import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

let cachedFonts: Promise<[Buffer, Buffer]> | null = null;

function loadFonts() {
  if (!cachedFonts) {
    const fontsDir = resolve(process.cwd(), "src/assets/fonts");
    cachedFonts = Promise.all([
      readFile(resolve(fontsDir, "hand-of-harsh-400.otf")),
      readFile(resolve(fontsDir, "hand-of-harsh-500.otf")),
    ]);
  }
  return cachedFonts;
}

const BG = "#141413";
const FG = "#eceae4";
const MUTED = "#96938b";
const NOTE = "#e57373";
const LINE = "#2d2c28";

type Node = { type: string; props: Record<string, unknown> };

const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

interface Card {
  eyebrow: string;
  title: string;
  subtitle?: string;
  footer?: string;
}

export async function renderCard({ eyebrow, title, subtitle, footer = "hrvs.dev" }: Card) {
  const [regular, medium] = await loadFonts();
  const titleSize = title.length > 42 ? 62 : title.length > 26 ? 76 : 92;

  const tree = h(
    "div",
    {
      width: "100%",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: 76,
      background: BG,
      color: FG,
      fontFamily: "Hand of Harsh",
    },
    [
      h("div", { display: "flex", justifyContent: "space-between", alignItems: "center" }, [
        h("div", { fontSize: 28, color: NOTE }, eyebrow),
        h("div", {
          width: 44,
          height: 44,
          borderRadius: 999,
          border: `3px solid ${FG}`,
        }),
      ]),
      h("div", { display: "flex", flexDirection: "column", gap: 22 }, [
        h("div", { fontSize: titleSize, fontWeight: 400, lineHeight: 1.05 }, title),
        subtitle
          ? h("div", { fontSize: 34, lineHeight: 1.35, color: MUTED, maxWidth: 920 }, subtitle)
          : null,
      ]),
      h(
        "div",
        {
          display: "flex",
          justifyContent: "space-between",
          borderTop: `2px solid ${LINE}`,
          paddingTop: 26,
          fontSize: 26,
          color: MUTED,
        },
        [h("div", {}, footer), h("div", { color: NOTE }, "no photo of self")],
      ),
    ],
  );

  const svg = await satori(tree as never, {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Hand of Harsh", data: regular, weight: 400, style: "normal" },
      { name: "Hand of Harsh", data: medium, weight: 500, style: "normal" },
    ],
  });

  return pngResponse(svg, 1200);
}

export function renderIcon(size: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">
    <rect width="32" height="32" fill="${BG}"/>
    <path d="M16.4 5.2C10.1 4.9 5.3 9.7 5.5 16.1C5.7 22.4 10.6 26.8 16.7 26.5C22.6 26.2 26.9 21.6 26.6 15.5C26.3 9.5 21.8 5.4 15.8 5.4" stroke="${FG}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  return pngResponse(svg, size);
}

function pngResponse(svg: string, width: number) {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
}
