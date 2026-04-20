import { Sprite, Texture } from "pixi.js";
import type { GRole, GRoleState } from "./GRole";

const whiteTexture = Texture.WHITE;

export class Reckie implements GRole {
  public state: GRoleState = "standing";
  public direction: number = 1;
  public sprite: Sprite;

  constructor(tint: string, width: number, height: number) {
    this.sprite = new Sprite(whiteTexture);
    this.sprite.tint = tint;
    this.sprite.width = width;
    this.sprite.height = height;

    this.sprite.anchor.set(0.5, 1); // Anchor at bottom center
  }

  public update(dt: number, vx: number = 0): void {
    // 1. Direction
    if (vx > 0.1) this.direction = 1;
    else if (vx < -0.1) this.direction = -1;

    // 2. Squash & Stretch

    // 3. Juice it! (Animation)
  }
}
