import { Texture } from "pixi.js";

const PALETTE: Record<string, string> = {
  H: "#455A64", // Hair
  F: "#FFD1B0", // Face
  E: "#3E2723", // Eye
  S: "#FFFFFF", // Shirt
  L: "#75e900", // Leg
  ".": "transparent", // Background
};

// --------- Idle ---------
const PIXEL_GIRL_IDLE = [
  [".", ".", ".", ".", ".", ".", ".", ".", "."],
  [".", ".", "H", "H", "H", "H", "H", "H", "."],
  [".", "H", "H", "H", "H", "H", "H", "H", "H"],
  [".", "H", "H", "F", "F", "H", "H", "F", "H"],
  [".", "H", "H", "F", "E", "F", "F", "E", "."],
  [".", "H", "H", "F", "F", "F", "F", "F", "."],
  [".", ".", "H", "S", "S", "S", "S", ".", "."],
  [".", ".", ".", "L", ".", ".", "L", ".", "."],
];
// --------- Idle ---------

// --------- Run ----------
const PIXEL_GIRL_RUN_1 = [
  [".", ".", ".", ".", ".", ".", ".", ".", "."],
  [".", ".", "H", "H", "H", "H", "H", "H", "."],
  [".", "H", "H", "H", "H", "H", "H", "H", "H"],
  [".", "H", "H", "F", "F", "F", "F", "F", "H"],
  [".", "H", "H", "F", "E", "F", "F", "E", "."],
  ["H", "H", "H", "F", "F", "F", "F", "F", "."],
  [".", ".", ".", "S", "S", "S", "S", ".", "."],
  [".", ".", "L", ".", ".", ".", ".", "L", "."],
];

const PIXEL_GIRL_RUN_2 = [
  [".", ".", "H", "H", "H", "H", "H", "H", "."],
  [".", "H", "H", "H", "H", "H", "H", "H", "H"],
  [".", "H", "H", "F", "F", "F", "F", "F", "."],
  ["H", "H", "H", "F", "E", "F", "F", "E", "."],
  ["H", "H", "H", "F", "F", "F", "F", "F", "."],
  [".", ".", ".", "S", "S", "S", "S", ".", "."],
  [".", ".", ".", ".", "L", "L", ".", ".", "."],
  [".", ".", ".", ".", ".", ".", ".", ".", "."],
];

const PIXEL_GIRL_RUN_3 = [
  [".", ".", ".", ".", ".", ".", ".", ".", "."],
  [".", ".", "H", "H", "H", "H", "H", "H", "."],
  [".", "H", "H", "H", "H", "H", "H", "H", "H"],
  [".", "H", "H", "F", "F", "F", "F", "F", "."],
  [".", "H", "H", "F", "E", "F", "F", "E", "."],
  [".", "H", "H", "F", "F", "F", "F", "F", "."],
  [".", "H", ".", "S", "S", "S", "S", ".", "."],
  [".", ".", "L", ".", ".", ".", "L", ".", "."],
];

const PIXEL_GIRL_RUN_4 = [
  [".", ".", "H", "H", "H", "H", "H", "H", "."],
  [".", "H", "H", "H", "H", "H", "H", "H", "H"],
  [".", "H", "H", "F", "F", "F", "F", "F", "H"],
  [".", "H", "H", "F", "E", "F", "F", "E", "."],
  [".", "H", "H", "F", "F", "F", "F", "F", "."],
  [".", ".", "H", "S", "S", "S", "S", ".", "."],
  [".", ".", ".", "L", "L", ".", ".", ".", "."],
  [".", ".", ".", ".", ".", ".", ".", ".", "."],
];
// --------- Run ----------

/**
 * Transform pixel matrix to texture
 */
function createTextureFromMatrix(pixelMatrix: string[][], pixelSize: number = 1): Texture {
  const rows = pixelMatrix.length;
  const cols = pixelMatrix[0].length;

  // Offscreen Canvas
  const canvas = document.createElement("canvas");
  canvas.width = cols * pixelSize;
  canvas.height = rows * pixelSize;
  const ctx = canvas.getContext("2d");

  if (!ctx) return Texture.EMPTY;

  pixelMatrix.forEach((line, y) => {
    [...line].forEach((char, x) => {
      const color = PALETTE[char];
      if (color && color !== "transparent") {
        ctx.fillStyle = color;
        ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
      }
    });
  });

  const texture = Texture.from(canvas);
  texture.source.scaleMode = "nearest";

  return texture;
}

export const pixelGirlIdleTexture = createTextureFromMatrix(PIXEL_GIRL_IDLE);

export const pixelGirlRun1Texture = createTextureFromMatrix(PIXEL_GIRL_RUN_1);
export const pixelGirlRun2Texture = createTextureFromMatrix(PIXEL_GIRL_RUN_2);
export const pixelGirlRun3Texture = createTextureFromMatrix(PIXEL_GIRL_RUN_3);
export const pixelGirlRun4Texture = createTextureFromMatrix(PIXEL_GIRL_RUN_4);
