import type { Container } from "pixi.js";
import { Obstacle } from "../Obstacle";
import type { Rect, Vector2 } from "../type";
import type { LightSource } from "../types/lighting";
import type { GLevelData } from "./GLevel";

export class Level {
  obstacles: Obstacle[] = [];
  playerSpawn: Vector2;
  lightSources: LightSource[];

  constructor(data: GLevelData) {
    this.playerSpawn = { x: data.playerSpawn.x, y: data.playerSpawn.y };
    this.lightSources = data.lightSources ?? [];
    for (const p of data.platforms) {
      this.obstacles.push(new Obstacle(p.x, p.y, p.width, p.height, p.tint ?? "#000"));
    }
  }

  load(world: Container) {
    for (const obs of this.obstacles) {
      world.addChild(obs.sprite);
    }
  }

  unload(world: Container) {
    for (const obs of this.obstacles) {
      world.removeChild(obs.sprite);
    }
  }

  /** Collect all axis-aligned bounds that cast shadows this frame */
  getShadowCasters(playerBounds?: Rect): Rect[] {
    const rects: Rect[] = this.obstacles.map((o) => o.getBounds());
    if (playerBounds) {
      rects.push(playerBounds);
    }
    return rects;
  }
}
