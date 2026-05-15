import type { Vector2 } from "../type";

export interface GPlatform {
  x: number;
  y: number;
  width: number;
  height: number;
  tint?: string;
}

export interface GLevelData {
  name: string;
  playerSpawn: Vector2;
  platforms: GPlatform[];
}
