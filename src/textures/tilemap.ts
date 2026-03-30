import { Texture } from "pixi.js";

export const tileSize = 10;

function createTileTexture(color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = tileSize;
  canvas.height = tileSize;
  const ctx = canvas.getContext("2d");

  if (!ctx) return Texture.EMPTY;

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, tileSize, tileSize);

  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.strokeRect(2, 2, tileSize - 4, tileSize - 4);

  return Texture.from(canvas);
}

export const tileTextures = {
  1: createTileTexture("#5d6d7e"),
  2: createTileTexture("#a569bd"),
};
