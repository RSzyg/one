import type { Container } from "pixi.js";

export class Camera {
  private target: { x: number; y: number } | null = null;
  private world: Container;
  private screenWidth: number;
  private screenHeight: number;

  public lerp: number = 0.1;

  constructor(world: Container, screenWidth: number, screenHeight: number) {
    this.world = world;
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
  }

  // public get viewBounds() {
  //   return {
  //     left: -this.world.x,
  //     top: -this.world.y,
  //     right: -this.world.x + this.screenWidth / this.world.scale.x,
  //     bottom: -this.world.y + this.screenHeight / this.world.scale.y,
  //   };
  // }

  public transitionTo(dx: number, dy: number) {
    this.target = {
      x: this.world.x - dx * this.screenWidth,
      y: this.world.y - dy * this.screenHeight,
    };
  }

  public update(dt: number) {
    if (!this.target) return;

    // Lerp, smooth
    // current = current + (target - current) * lerp
    this.world.x += (this.target.x - this.world.x) * this.lerp * dt;
    this.world.y += (this.target.y - this.world.y) * this.lerp * dt;
  }
}
