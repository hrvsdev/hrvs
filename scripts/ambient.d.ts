declare module "opentype.js" {
  namespace opentype {
    export class Path {
      moveTo(x: number, y: number): void;
      lineTo(x: number, y: number): void;
      curveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number): void;
      close(): void;
    }

    export class Glyph {
      constructor(options: {
        name: string;
        unicode?: number;
        advanceWidth: number;
        path: Path;
      });
    }

    export class Font {
      tables: {
        os2: { usWeightClass: number };
        gpos?: Record<string, unknown>;
        gsub?: Record<string, unknown>;
      };
      constructor(options: {
        familyName: string;
        styleName: string;
        unitsPerEm: number;
        ascender: number;
        descender: number;
        copyright?: string;
        designer?: string;
        version?: string;
        glyphs: Glyph[];
      });
      toArrayBuffer(): ArrayBuffer;
    }
  }

  export default opentype;
}

declare module "wawoff2" {
  const wawoff2: {
    compress(src: Buffer | Uint8Array): Promise<Uint8Array>;
  };
  export default wawoff2;
}
