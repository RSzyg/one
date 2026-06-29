import type { Container } from "pixi.js";
import { lerp } from "./commons/tween";

export class Camera {
  private target: { x: number; y: number } | null = null;
  private world: Container;
  private viewportWidth: number;
  private viewportHeight: number;

  public fraction: number = 0.1;

  constructor(world: Container, viewportWidth: number, viewportHeight: number) {
    this.world = world;
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;

    // Start centered
    this.world.x = viewportWidth / 2;
    this.world.y = viewportHeight / 2;
  }

  public follow(x: number, y: number) {
    this.target = {
      x: this.viewportWidth / 2 - x,
      y: this.viewportHeight / 2 - y,
    };
  }

  public transitionTo(dx: number, dy: number) {
    this.target = {
      x: this.world.x - dx * this.viewportWidth,
      y: this.world.y - dy * this.viewportHeight,
    };
  }

  public update() {
    if (!this.target) return;

    this.world.x = lerp(this.world.x, this.target.x, this.fraction);
    this.world.y = lerp(this.world.y, this.target.y, this.fraction);

    // Snap to integer — eliminates sub-pixel rendering artifacts
    // (critical for mask alignment and pixel-art crispness)
    this.world.x = Math.round(this.world.x);
    this.world.y = Math.round(this.world.y);
  }
}
