import type { Sprite } from "pixi.js";

export type GRoleState = "standing" | "run" | "jump" | "idle";

export interface GRole {
  state: GRoleState;
  direction: number;
  sprite: Sprite;

  update(dt: number): void;
}
