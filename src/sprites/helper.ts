import { Texture, type Rectangle } from "pixi.js";

export function extractSpriteAnimations(base: Texture, rects: Rectangle[]) {
  return rects.map(
    (frame) =>
      new Texture({
        source: base.source,
        frame: frame,
      }),
  );
}
