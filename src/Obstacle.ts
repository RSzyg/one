import { Sprite, Texture } from "pixi.js";
import type { EntityType, ObstacleLike, Vector2 } from "./type";

export class Obstacle implements ObstacleLike {
  type: Extract<EntityType, "Obstacle"> = "Obstacle";
  position: Vector2 = { x: 0, y: 0 };
  velocity: Vector2 = { x: 0, y: 0 };

  sprite: Sprite;

  private width: number;
  private height: number;
  // private tint: string;

  constructor(x: number, y: number, width: number, height: number, tint: string) {
    this.position = { x, y };
    this.width = width;
    this.height = height;
    // this.tint = tint;

    this.sprite = new Sprite(Texture.WHITE);
    this.sprite.tint = tint;
    this.sprite.position.set(x, y);
    this.sprite.width = width;
    this.sprite.height = height;
  }

  getBounds() {
    return {
      left: this.position.x,
      right: this.position.x + this.width,
      top: this.position.y,
      bottom: this.position.y + this.height,
    };
  }
}
