import type { Container } from "pixi.js";
import { Obstacle } from "../Obstacle";
import type { Vector2 } from "../type";
import type { GLevelData } from "./GLevel";

export class Level {
  obstacles: Obstacle[] = [];
  playerSpawn: Vector2;

  constructor(data: GLevelData) {
    this.playerSpawn = { x: data.playerSpawn.x, y: data.playerSpawn.y };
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
}
